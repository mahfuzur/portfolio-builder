// Paints the sheet, folded or on its way, on a flat canvas. No three-dimensional models: a flap that turns
// is a polygon narrowed to a line and widened again with its other face showing.
import { at, det, mul } from './fold'
import { mix } from './content'

const lerp = (a, b, t) => a + (b - a) * t
const lerpM = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t)
const same = (m, n) => m.every((v, i) => Math.abs(v - n[i]) < 1e-6)
// the width of a flap that swings half a turn at an even pace
const swing = (t) => (1 - Math.cos(Math.PI * t)) / 2
const alpha = (hex, a) => `${hex}${Math.round(a * 255).toString(16).padStart(2, '0')}`

// A few fibres and specks, the same on every visit.
function fibres(ctx, S, colour) {
  let n = 7
  const rnd = () => ((n = (n * 16807) % 2147483647) - 1) / 2147483646
  ctx.lineCap = 'round'
  for (let i = 0; i < 150; i++) {
    const [x, y, a, l] = [rnd() * S, rnd() * S, rnd() * 6.3, (0.004 + rnd() * 0.02) * S]
    ctx.strokeStyle = alpha(colour, 0.05 + rnd() * 0.08)
    ctx.lineWidth = Math.max(0.6, S * 0.0011)
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.quadraticCurveTo(x + Math.cos(a) * l, y + Math.sin(a) * l, x + Math.cos(a + 0.7) * l * 1.7, y + Math.sin(a + 0.7) * l * 1.7)
    ctx.stroke()
  }
}

function lines(ctx, model, S, dpr, colour, valley, mountain) {
  ctx.strokeStyle = colour
  ctx.lineCap = 'butt'
  for (const c of model.creases) {
    ctx.setLineDash((c.valley ? valley : mountain).map((v) => v * dpr))
    ctx.beginPath()
    ctx.moveTo(c.p[0] * S, c.p[1] * S)
    ctx.lineTo(c.q[0] * S, c.q[1] * S)
    ctx.stroke()
  }
  ctx.setLineDash([])
}

const blank = (S) => {
  const c = document.createElement('canvas')
  c.width = S
  c.height = S
  return c
}

// Reads the words of a printed sheet from the page: where each stands, and how it is set.
export function readPrint(node) {
  const home = node.getBoundingClientRect()
  const words = []
  const walk = document.createTreeWalker(node, NodeFilter.SHOW_TEXT)
  const range = document.createRange()
  for (let t = walk.nextNode(); t; t = walk.nextNode()) {
    const el = t.parentElement
    if (!t.data.trim() || el.closest('[data-off]')) continue
    const style = getComputedStyle(el)
    if (style.display === 'none' || style.visibility === 'hidden') continue
    const clip = el.closest('[data-region]')?.getBoundingClientRect()
    const right = el.closest('[dir]') && style.direction === 'rtl'
    for (const m of t.data.matchAll(/\S+/g)) {
      range.setStart(t, m.index)
      range.setEnd(t, m.index + m[0].length)
      const rects = range.getClientRects()
      const put = (text, r) => {
        if (!r || r.width < 0.5 || (clip && (r.bottom < clip.top + 2 || r.top > clip.bottom - 2))) return
        words.push({ text, x: r.left - home.left, y: r.top - home.top, w: r.width, h: r.height, font: `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`, colour: style.color, right })
      }
      if (rects.length <= 1) put(m[0], rects[0])
      else
        // a word broken over lines goes letter by letter
        [...m[0]].reduce((i, ch) => {
          range.setStart(t, i)
          range.setEnd(t, i + ch.length)
          put(ch, range.getClientRects()[0])
          return i + ch.length
        }, m.index)
    }
  }
  return { words, size: home.width }
}

// The two faces of one sheet: the white one with its creases, the same creases on the coloured one,
// and the writing on its own so that it can come and go.
export function makeFaces({ model, colours, S, dpr, print }) {
  const W = Math.round(S * dpr)
  const white = blank(W)
  const back = blank(W)
  const text = blank(W)
  const w = white.getContext('2d')
  w.fillStyle = colours.paper
  w.fillRect(0, 0, W, W)
  fibres(w, W, colours.ink)
  w.lineWidth = 0.9 * dpr
  lines(w, model, W, dpr, alpha(colours.ink, 0.3), [6, 4], [9, 3, 1.5, 3])
  // creases stop short of the writing, as in a printed diagram
  if (print) {
    const k = W / print.size
    w.save()
    w.shadowColor = colours.paper
    w.shadowBlur = 5 * dpr
    w.fillStyle = colours.paper
    for (const p of print.words) w.fillRect((p.x - 3) * k, (p.y + p.h * 0.14) * k, (p.w + 6) * k, p.h * 0.74 * k)
    w.restore()
    const c = text.getContext('2d')
    c.scale(k, k)
    c.textBaseline = 'alphabetic'
    for (const p of print.words) {
      c.font = p.font
      c.fillStyle = p.colour
      c.direction = p.right ? 'rtl' : 'ltr'
      c.textAlign = 'left'
      const m = c.measureText(p.text)
      const up = m.fontBoundingBoxAscent / (m.fontBoundingBoxAscent + m.fontBoundingBoxDescent)
      c.fillText(p.text, p.x, p.y + p.h * up)
    }
  }
  const b = back.getContext('2d')
  fibres(b, W, colours.paper)
  b.lineWidth = 0.9 * dpr
  lines(b, model, W, dpr, alpha(colours.ink, 0.22), [1, 0], [1, 0])
  return { white, back, text }
}

// How light falls on a face: by the way the paper is turned, so that neighbours differ.
const tone = (m, rot) => 0.5 + 0.5 * Math.sin((Math.atan2(m[1], m[0]) + rot) * 2 + (det(m) < 0 ? 1.1 : 2.6))

// Draws one sheet. level is how many folds are in it, print how strong the writing is, turn is 1 when it
// lies on its face. size is the side of the open sheet in the canvas's own pixels and room how far a folded model may
// grow beyond it.
export function drawSheet(ctx, { model, faces, colour, deep, colours, level, print = 1, turn = 0, size, cx, cy, room = 1, fade = 1, dpr = 1 }) {
  const n = model.states.length - 1
  const i = Math.min(n - 1, Math.max(0, Math.floor(level)))
  const part = Math.min(1, Math.max(0, level - i))
  const t = swing(part)
  const A = model.states[i]
  const B = model.states[i + 1]
  const order = (t < 0.5 ? A : B).order

  const grow = (s, k) => (k ? s.view.zoom * lerp(1, room, Math.min(1, k / 3)) : 1)
  const zoom = lerp(grow(A, i), grow(B, i + 1), t) * size
  const rot = lerp(A.view.rot, B.view.rot, t)
  // a low model rests nearer to its title than to the top of the scene
  const low = (s, k) => (k ? (1 - Math.min(1, s.size[1] * room)) * 0.2 : 0)
  const drop = lerp(low(A, i), low(B, i + 1), t) * size
  const [c, s] = [Math.cos(rot) * zoom, Math.sin(rot) * zoom]
  let view = [c, s, -s, c, 0, 0]
  const mid = at(view, [lerp(A.view.x, B.view.x, t), lerp(A.view.y, B.view.y, t)])
  view[4] = cx - mid[0]
  view[5] = cy - mid[1] + drop
  const flip = 1 - 2 * swing(turn)
  if (turn) view = mul([flip, 0, 0, 1, cx - flip * cx, 0], view)

  // facets that lie on each other's edge and move together are one piece of paper
  const panels = []
  for (const k of order) {
    const last = panels[panels.length - 1]
    if (last && same(A.m[last.of], A.m[k]) && (!part || same(B.m[last.of], B.m[k]))) last.ids.add(k)
    else panels.push({ of: k, ids: new Set([k]), a: A.m[k], b: B.m[k] })
  }

  const px = size / 620
  ctx.save()
  ctx.globalAlpha = fade
  for (const p of panels) {
    const m = mul(view, lerpM(p.a, p.b, t))
    const d = det(m)
    if (Math.abs(d) < 1) continue
    const showsBack = d < 0
    const moving = !same(p.a, p.b)
    const lift = moving ? Math.sin(Math.PI * part) : turn > 0 && turn < 1 ? Math.sin(Math.PI * turn) : 0
    const base = showsBack ? (turn ? mix(colour, deep, turn) : colour) : colours.paper
    const shade = lerp(tone(p.a, A.view.rot), tone(p.b, B.view.rot), t)

    const path = new Path2D()
    const edge = new Path2D()
    for (const k of p.ids) {
      const f = model.facets[k].map((v) => at(m, v))
      f.forEach((v, j) => (j ? path.lineTo(v[0], v[1]) : path.moveTo(v[0], v[1])))
      path.closePath()
      const inner = new Set(model.shared[k].filter(([, j]) => p.ids.has(j)).map(([e]) => e))
      f.forEach((v, j) => {
        if (inner.has(j)) return
        const q = f[(j + 1) % f.length]
        edge.moveTo(v[0], v[1])
        edge.lineTo(q[0], q[1])
      })
    }
    ctx.shadowColor = alpha(colours.ink, 0.2 + lift * 0.14)
    ctx.shadowBlur = (7 + lift * 26) * px
    ctx.shadowOffsetY = (2 + lift * 14) * px
    ctx.fillStyle = base
    ctx.fill(path)
    ctx.shadowColor = 'transparent'

    ctx.save()
    ctx.clip(path)
    if (faces) {
      ctx.save()
      ctx.transform(...m)
      ctx.imageSmoothingQuality = 'high'
      if (showsBack) ctx.drawImage(faces.back, 0, 0, 1, 1)
      else {
        ctx.drawImage(faces.white, 0, 0, 1, 1)
        if (print > 0.01) {
          ctx.globalAlpha = print * fade
          ctx.drawImage(faces.text, 0, 0, 1, 1)
        }
      }
      ctx.restore()
    }
    const flat = level < 0.001 ? 0 : Math.min(1, level)
    const dark = (showsBack ? 0.03 + shade * 0.2 : 0.02 + shade * 0.07) * flat + lift * (showsBack ? 0.16 : 0.1)
    if (dark > 0.004) {
      // the shade deepens a little across the face, towards the bottom right
      const box = [...p.ids].flatMap((k) => model.facets[k].map((v) => at(m, v)))
      const x0 = Math.min(...box.map((v) => v[0]))
      const y0 = Math.min(...box.map((v) => v[1]))
      const x1 = Math.max(...box.map((v) => v[0]))
      const y1 = Math.max(...box.map((v) => v[1]))
      const g = ctx.createLinearGradient(x0, y0, x1, y1)
      g.addColorStop(0, alpha(colours.ink, dark * 0.55))
      g.addColorStop(1, alpha(colours.ink, Math.min(1, dark * 1.4)))
      ctx.fillStyle = g
      ctx.fillRect(x0 - 1, y0 - 1, x1 - x0 + 2, y1 - y0 + 2)
    }
    ctx.restore()
    ctx.strokeStyle = alpha(colours.ink, showsBack ? 0.34 : 0.26)
    ctx.lineWidth = 0.8 * dpr
    ctx.stroke(edge)
  }
  ctx.restore()
}
