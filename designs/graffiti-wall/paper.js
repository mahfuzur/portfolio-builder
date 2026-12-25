// Paper and card: the stencils, the paste-ups and the stickers. All of it is shape and colour; the words are set by the page.
import { TAU, blend, mix, randomFrom, rgba, sheet } from './draw'

export const EDGE = 26 // room round a card for its tape, its shadow and a ragged edge

// a rectangle with edges cut by hand
function ragged(x, w, h, rnd, wobble = 1.6, step = 34, corner = null) {
  const p = []
  const run = (ax, ay, bx, by) => {
    const n = Math.max(2, Math.round(Math.hypot(bx - ax, by - ay) / step))
    for (let i = 0; i < n; i++) p.push([mix(ax, bx, i / n) + (rnd() - 0.5) * wobble * 2, mix(ay, by, i / n) + (rnd() - 0.5) * wobble * 2])
  }
  run(0, 0, w, 0)
  run(w, 0, w, h - (corner || 0))
  if (corner) for (let i = 0; i <= 6; i++) p.push([w - (corner * i) / 6 + (rnd() - 0.5) * 7, h - corner + (corner * i) / 6 + (rnd() - 0.5) * 7])
  run(w - (corner || 0), h, 0, h)
  run(0, h, 0, 0)
  x.beginPath()
  p.forEach(([a, b], i) => x[i ? 'lineTo' : 'moveTo'](a, b))
  x.closePath()
}

function tape(x, cx, cy, turn, rnd, len = 74) {
  x.save()
  x.translate(cx, cy)
  x.rotate(turn)
  x.shadowColor = 'rgba(0,0,0,.28)'
  x.shadowBlur = 3
  x.shadowOffsetY = 1
  x.fillStyle = 'rgba(240,227,184,.93)'
  x.beginPath()
  x.moveTo(-len / 2, -11)
  x.lineTo(len / 2, -11 + rnd() * 2)
  for (let i = 0; i <= 5; i++) x.lineTo(len / 2 + (i % 2 ? 3 : 0), -10 + i * 4.2)
  x.lineTo(-len / 2, 11)
  for (let i = 0; i <= 5; i++) x.lineTo(-len / 2 - (i % 2 ? 3 : 0), 11 - i * 4.2)
  x.fill()
  x.shadowColor = 'transparent'
  x.strokeStyle = 'rgba(150,125,70,.22)'
  x.lineWidth = 1
  for (let i = 0; i < 6; i++) {
    const a = (rnd() - 0.5) * len * 0.9
    x.beginPath()
    x.moveTo(a, -10)
    x.lineTo(a + (rnd() - 0.5) * 6, 10)
    x.stroke()
  }
  x.restore()
}

// Every word of an element, as the browser has set it: where it stands and in which font.
export function readWords(el) {
  const out = []
  const home = el.getBoundingClientRect()
  const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT)
  const range = document.createRange()
  const probe = document.createElement('canvas').getContext('2d')
  while (walk.nextNode()) {
    const node = walk.currentNode
    const css = getComputedStyle(node.parentElement)
    const font = `${css.fontStyle} ${css.fontWeight} ${css.fontSize} ${css.fontFamily}`
    const up = css.textTransform === 'uppercase'
    probe.font = font
    const rise = probe.measureText('x').fontBoundingBoxAscent
    const add = (from, to) => {
      range.setStart(node, from)
      range.setEnd(node, to)
      const boxes = range.getClientRects()
      const text = node.data.slice(from, to)
      if (boxes.length > 1 && to - from > 1) {
        // the word was broken over two lines: take it letter by letter
        let i = from
        for (const c of text) {
          add(i, i + c.length)
          i += c.length
        }
        return
      }
      const b = boxes[0]
      if (b?.width) out.push({ text: up ? text.toUpperCase() : text, x: b.left - home.left, y: b.top - home.top + rise, w: b.width, h: b.height, font, way: css.direction })
    }
    for (const hit of node.data.matchAll(/\S+/g)) add(hit.index, hit.index + hit[0].length)
  }
  // the square bullets are cut out too
  for (const el2 of el.querySelectorAll('i')) {
    const b = el2.getBoundingClientRect()
    out.push({ dot: true, x: b.left - home.left, y: b.top - home.top, w: b.width, h: b.height })
  }
  return out
}

export function writeWords(x, words, color) {
  x.fillStyle = color
  x.textBaseline = 'alphabetic'
  x.textAlign = 'left'
  for (const w of words) {
    if (w.dot) {
      x.fillRect(w.x, w.y, w.w, w.h)
      continue
    }
    x.font = w.font
    x.direction = w.way
    x.fillText(w.text, w.x, w.y)
  }
}

// A stencil card with its letters cut out. Returns the card alone, ready to be laid over the wall.
export function paintCard(s, mask, { w, h, seed, look }, c) {
  const rnd = randomFrom(`${seed}/card`)
  const card = sheet(s.w, s.h, s.dpr)
  const x = card.x
  x.translate(EDGE, EDGE)
  ragged(x, w, h, rnd, 1.2, 60)
  x.fillStyle = look === 'plaque' ? '#e4cb95' : ['#ecd9a9', '#e8d2a0', '#eedcb2'][Math.floor(rnd() * 3)]
  x.fill()
  x.globalCompositeOperation = 'source-atop'
  // handled card: soft stains, a darker rim, and paint left from other days
  for (let i = 0; i < 9; i++) {
    const [px, py, pr] = [rnd() * w, rnd() * h, 40 + rnd() * 110]
    const f = x.createRadialGradient(px, py, 0, px, py, pr)
    f.addColorStop(0, rnd() < 0.6 ? 'rgba(176,132,62,.13)' : 'rgba(255,250,232,.3)')
    f.addColorStop(1, 'rgba(176,132,62,0)')
    x.fillStyle = f
    x.fillRect(px - pr, py - pr, pr * 2, pr * 2)
  }
  x.strokeStyle = 'rgba(140,98,38,.3)'
  x.lineWidth = 5
  ragged(x, w, h, randomFrom(`${seed}/card`), 1.2, 60)
  x.stroke()
  for (let i = 0; i < 170; i++) {
    const side = Math.floor(rnd() * 4)
    const d = rnd() * rnd() * 34
    const [px, py] = side < 2 ? [rnd() * w, side ? h - d : d] : [side === 2 ? d : w - d, rnd() * h]
    x.fillStyle = rgba([c.ink, c.pink, c.teal, c.yellow][Math.floor(rnd() * 4)], 0.5 + rnd() * 0.3)
    x.beginPath()
    x.arc(px, py, 0.5 + rnd() * rnd() * 2.4, 0, TAU)
    x.fill()
  }
  for (let i = 0; i < 2; i++) {
    const [px, py, pr] = [rnd() < 0.5 ? 0 : w, rnd() * h, 34 + rnd() * 44]
    const f = x.createRadialGradient(px, py, 0, px, py, pr)
    const k = [c.pink, c.teal, c.yellow][Math.floor(rnd() * 3)]
    f.addColorStop(0, rgba(k, 0.42))
    f.addColorStop(1, rgba(k, 0))
    x.fillStyle = f
    x.fillRect(px - pr, py - pr, pr * 2, pr * 2)
  }
  x.globalCompositeOperation = 'destination-out'
  // the hole it hangs from
  x.beginPath()
  x.arc(w / 2, 13, 5, 0, TAU)
  x.fill()
  x.setTransform(1, 0, 0, 1, 0, 0)
  x.drawImage(mask.c, 0, 0)

  // on the wall: what shows through the letters is damp and in shadow
  s.x.save()
  s.x.fillStyle = blend(c.damp, c.ink, 0.14)
  s.x.fillRect(EDGE + 4, EDGE + 4, w - 8, h - 8)
  s.x.shadowColor = 'rgba(10,8,4,.7)'
  s.x.shadowBlur = 5 * s.dpr
  s.x.shadowOffsetX = 1.5 * s.dpr
  s.x.shadowOffsetY = 3 * s.dpr
  s.x.drawImage(card.c, 0, 0, s.w, s.h)
  s.x.restore()
  s.x.save()
  s.x.translate(EDGE, EDGE)
  const long = Math.min(74, w * 0.2)
  tape(s.x, 6, 8, -0.72 + rnd() * 0.2, rnd, long)
  tape(s.x, w - 6, 8, 0.66 + rnd() * 0.2, rnd, long)
  tape(s.x, 8, h - 6, 0.6 + rnd() * 0.3, rnd, long)
  tape(s.x, w - 8, h - 7, -0.8 + rnd() * 0.3, rnd, long)
  s.x.restore()
}

/* ---------- paste-ups ---------- */

const ART = {
  sun(x, w, h, c, rnd) {
    x.fillStyle = c.teal
    x.fillRect(0, 0, w, h)
    const [cx, cy, r] = [w * (0.36 + rnd() * 0.3), h, h * 0.62]
    x.fillStyle = c.yellow
    for (let i = 0; i < 15; i++) {
      const a = Math.PI + (Math.PI * i) / 14
      x.beginPath()
      x.moveTo(cx, cy)
      x.lineTo(cx + Math.cos(a - 0.055) * w * 1.2, cy + Math.sin(a - 0.055) * w * 1.2)
      x.lineTo(cx + Math.cos(a + 0.055) * w * 1.2, cy + Math.sin(a + 0.055) * w * 1.2)
      x.fill()
    }
    x.beginPath()
    x.arc(cx, cy, r + 9, 0, TAU)
    x.fillStyle = c.ink
    x.fill()
    x.beginPath()
    x.arc(cx, cy, r, 0, TAU)
    x.fillStyle = c.pink
    x.fill()
    dots(x, cx - r, cy - r, r * 2, r, (px, py) => (Math.hypot(px - cx, py - cy) < r - 4 ? (py - cy + r) / r : 0), c.ink, 9)
  },
  rays(x, w, h, c) {
    x.fillStyle = c.yellow
    x.fillRect(0, 0, w, h)
    x.fillStyle = c.pink
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * (Math.PI / 2)
      x.beginPath()
      x.moveTo(0, h)
      x.lineTo(Math.cos(a) * w * 1.4, h - Math.sin(a) * w * 1.4)
      x.lineTo(Math.cos(a + 0.09) * w * 1.4, h - Math.sin(a + 0.09) * w * 1.4)
      x.fill()
    }
    x.beginPath()
    x.arc(0, h, h * 0.55, 0, TAU)
    x.fillStyle = c.ink
    x.fill()
  },
  waves(x, w, h, c) {
    x.fillStyle = c.yellow
    x.fillRect(0, 0, w, h)
    ;[c.teal, c.ink, c.pink, c.teal].forEach((k, i) => {
      x.fillStyle = k
      x.beginPath()
      const y = h * (0.24 + i * 0.2)
      x.moveTo(-40, h + 4)
      x.lineTo(-40, y)
      for (let px = -40 + (i % 2) * 20; px < w + 40; px += 40) x.arc(px + 20, y, 20, Math.PI, 0)
      x.lineTo(w + 60, h + 4)
      x.fill()
    })
  },
  steps(x, w, h, c) {
    x.fillStyle = c.pink
    x.fillRect(0, 0, w, h)
    const n = 6
    for (let i = 0; i < n; i++) {
      x.fillStyle = c.ink
      x.fillRect((w * i) / n - 1, h - (h * (i + 0.6)) / n, w / n + 7, h)
      x.fillStyle = i % 2 ? c.yellow : '#fff8e6'
      x.fillRect((w * i) / n + 5, h - (h * (i + 0.6)) / n + 5, w / n - 4, h)
    }
  },
  rings(x, w, h, c, rnd) {
    x.fillStyle = c.pink
    x.fillRect(0, 0, w, h)
    const cx = w * (0.55 + rnd() * 0.25)
    ;[1.15, 0.92, 0.7, 0.48, 0.24].forEach((k, i) => {
      x.beginPath()
      x.arc(cx, h * 0.55, h * k, 0, TAU)
      x.fillStyle = [c.ink, c.teal, '#fff8e6', c.ink, c.yellow][i]
      x.fill()
    })
  },
  arrow(x, w, h, c) {
    x.fillStyle = c.teal
    x.fillRect(0, 0, w, h)
    for (let i = -1; i < 7; i++) {
      const px = i * h * 0.62
      x.fillStyle = [c.yellow, c.ink, '#fff8e6'][(i + 3) % 3]
      x.beginPath()
      x.moveTo(px, 0)
      x.lineTo(px + h * 0.3, 0)
      x.lineTo(px + h * 0.8, h / 2)
      x.lineTo(px + h * 0.3, h)
      x.lineTo(px, h)
      x.lineTo(px + h * 0.5, h / 2)
      x.fill()
    }
  },
}

function dots(x, ox, oy, w, h, size, color, step) {
  x.fillStyle = color
  for (let j = 0; j * step * 0.87 < h; j++)
    for (let i = 0; i * step < w; i++) {
      const [px, py] = [ox + i * step + (j % 2 ? step / 2 : 0), oy + j * step * 0.87]
      const r = size(px, py) * step * 0.46
      if (r < 0.5) continue
      x.beginPath()
      x.arc(px, py, r, 0, TAU)
      x.fill()
    }
}

export function paintPoster(s, { w, h, seed, look, art }, c) {
  const { x } = s
  const rnd = randomFrom(`${seed}/poster`)
  x.save()
  x.translate(EDGE, EDGE)
  // paste that ran out from under the edges
  x.save()
  x.shadowColor = rgba(blend(c.damp, c.ink, 0.25), 0.8)
  x.shadowBlur = 13 * s.dpr
  ragged(x, w, h, randomFrom(`${seed}/edge`), 2.4, 26, 40)
  x.fillStyle = '#ece4d0'
  x.fill()
  x.restore()
  ragged(x, w, h, randomFrom(`${seed}/edge`), 2.4, 26, 40)
  x.save()
  x.clip()
  x.fillStyle = '#f8f2e2'
  x.fillRect(-9, -9, w + 18, h + 18)
  // the printed sheet: a white margin, the picture, and room for the words
  x.save()
  x.beginPath()
  x.rect(12, 12, w - 24, art - 12)
  x.clip()
  x.translate(12, 12)
  ART[look]?.(x, w - 24, art - 12, c, rnd)
  x.restore()
  x.fillStyle = c.ink
  x.fillRect(12, art, w - 24, 5)
  // creases and air under the paper
  for (let i = 0; i < 7; i++) {
    let [px, py] = [rnd() * w, rnd() * h]
    const a = (rnd() < 0.5 ? 0.1 : 1.45) + (rnd() - 0.5) * 0.7
    const n = 4 + rnd() * 6
    const pts = [[px, py]]
    for (let k = 0; k < n; k++) pts.push([(px += Math.cos(a + (rnd() - 0.5) * 0.7) * 22), (py += Math.sin(a + (rnd() - 0.5) * 0.7) * 22)])
    for (const [d, color, lw] of [[0, 'rgba(60,45,20,.16)', 1.6], [1.5, 'rgba(255,255,255,.75)', 1.5]]) {
      x.beginPath()
      pts.forEach(([a2, b2], k) => x[k ? 'lineTo' : 'moveTo'](a2 + d, b2 + d))
      x.strokeStyle = color
      x.lineWidth = lw
      x.lineJoin = 'round'
      x.stroke()
    }
  }
  for (let i = 0; i < 5; i++) {
    const [px, py, pr] = [rnd() * w, rnd() * h, 50 + rnd() * 90]
    const f = x.createRadialGradient(px, py, 0, px, py, pr)
    f.addColorStop(0, 'rgba(150,130,90,.12)')
    f.addColorStop(1, 'rgba(150,130,90,0)')
    x.fillStyle = f
    x.fillRect(px - pr, py - pr, pr * 2, pr * 2)
  }
  x.restore()
  // the torn edge shows the paper's white core
  ragged(x, w, h, randomFrom(`${seed}/edge`), 2.4, 26, 40)
  x.strokeStyle = 'rgba(255,255,255,.9)'
  x.lineWidth = 2
  x.stroke()
  x.restore()
}

/* ---------- stickers ---------- */

function outline(x, shape, w, h, grow = 0) {
  x.beginPath()
  const [l, t, r, b] = [-grow, -grow, w + grow, h + grow]
  if (shape === 1) x.roundRect(l, t, r - l, b - t, (b - t) / 2)
  else if (shape === 2) {
    // a label with a pointed end
    const n = 26
    x.moveTo(l + 10, t)
    x.lineTo(r - n, t)
    x.lineTo(r, (t + b) / 2)
    x.lineTo(r - n, b)
    x.lineTo(l + 10, b)
    x.quadraticCurveTo(l, b, l, b - 10)
    x.lineTo(l, t + 10)
    x.quadraticCurveTo(l, t, l + 10, t)
  } else if (shape === 3) {
    // scalloped all round
    const nx = Math.round((r - l) / 20)
    const ny = Math.max(2, Math.round((b - t) / 20))
    const [sx, sy] = [(r - l) / nx, (b - t) / ny]
    x.moveTo(l, t)
    for (let i = 0; i < nx; i++) x.quadraticCurveTo(l + (i + 0.5) * sx, t - 9, l + (i + 1) * sx, t)
    for (let i = 0; i < ny; i++) x.quadraticCurveTo(r + 9, t + (i + 0.5) * sy, r, t + (i + 1) * sy)
    for (let i = 0; i < nx; i++) x.quadraticCurveTo(r - (i + 0.5) * sx, b + 9, r - (i + 1) * sx, b)
    for (let i = 0; i < ny; i++) x.quadraticCurveTo(l - 9, b - (i + 0.5) * sy, l, b - (i + 1) * sy)
  } else x.roundRect(l, t, r - l, b - t, 12)
  x.closePath()
}

// one corner has come away from the wall and shows its white back
function curl(x, w, h, r) {
  x.save()
  x.globalCompositeOperation = 'destination-out'
  x.beginPath()
  x.moveTo(w + 14, h + 14)
  x.lineTo(w - r, h + 14)
  x.lineTo(w - r, h + 5)
  x.lineTo(w + 5, h - r)
  x.lineTo(w + 14, h - r)
  x.fill()
  x.restore()
  x.save()
  x.shadowColor = 'rgba(0,0,0,.45)'
  x.shadowBlur = 5
  x.shadowOffsetX = -1
  x.shadowOffsetY = -1
  const f = x.createLinearGradient(w - r * 0.8, h - r * 0.8, w - r * 0.18, h - r * 0.18)
  f.addColorStop(0, '#d8d4ca')
  f.addColorStop(0.45, '#ffffff')
  f.addColorStop(1, '#c9c4b8')
  x.fillStyle = f
  x.beginPath()
  x.moveTo(w - r, h + 5)
  x.quadraticCurveTo(w - r * 0.86, h - r * 0.72, w - r * 0.7, h - r * 0.86)
  x.quadraticCurveTo(w - r * 0.5, h - r * 0.86, w + 5, h - r)
  x.closePath()
  x.fill()
  x.restore()
}

export function paintSticker(s, { w, h, shape, seed }, c) {
  const { x } = s
  const rnd = randomFrom(`${seed}/sticker`)
  const color = [c.pink, c.yellow, c.teal, '#fff8e6'][shape]
  x.save()
  x.translate(EDGE, EDGE)
  x.save()
  x.shadowColor = 'rgba(0,0,0,.42)'
  x.shadowBlur = 4 * s.dpr
  x.shadowOffsetY = 2 * s.dpr
  outline(x, shape, w, h, 5)
  x.fillStyle = '#fdfaf2'
  x.fill()
  x.restore()
  outline(x, shape, w, h, 0)
  x.save()
  x.clip()
  x.fillStyle = color
  x.fillRect(-12, -12, w + 24, h + 24)
  if (shape === 0) {
    x.fillStyle = c.ink
    x.fillRect(-12, h - 13, w + 24, 30)
    x.fillStyle = c.yellow
    for (let i = 0; i < w / 16 + 2; i++) x.fillRect(i * 22 - 8, h - 13, 11, 30)
  } else if (shape === 1) {
    x.strokeStyle = c.ink
    x.lineWidth = 3
    x.setLineDash([7, 6])
    outline(x, shape, w, h, -7)
    x.stroke()
    x.setLineDash([])
  } else if (shape === 2) {
    x.fillStyle = blend(c.teal, '#ffffff', 0.3)
    for (let i = -2; i < w / 26; i += 2) {
      x.beginPath()
      x.moveTo(i * 26, h + 10)
      x.lineTo(i * 26 + 26, h + 10)
      x.lineTo(i * 26 + 66, -10)
      x.lineTo(i * 26 + 40, -10)
      x.fill()
    }
  } else {
    x.strokeStyle = c.pink
    x.lineWidth = 5
    x.strokeRect(9, 9, w - 18, h - 18)
  }
  // scuffs
  for (let i = 0; i < 5; i++) {
    x.strokeStyle = 'rgba(255,255,255,.35)'
    x.lineWidth = 1
    const [px, py] = [rnd() * w, rnd() * h]
    x.beginPath()
    x.moveTo(px, py)
    x.lineTo(px + 20 + rnd() * 30, py + (rnd() - 0.5) * 12)
    x.stroke()
  }
  x.restore()
  if (shape !== 1) curl(x, w, h, 24 + rnd() * 8)
  x.restore()
}

/* ---------- small things with no words on them ---------- */

export function paintBit(s, { w, h, kind, seed }, c) {
  const { x } = s
  const rnd = randomFrom(`${seed}/bit`)
  const [cx, cy, r] = [w / 2, h / 2, Math.min(w, h) / 2 - 10]
  x.lineJoin = x.lineCap = 'round'
  if (kind === 'bolt' || kind === 'drop' || kind === 'star') {
    const path = (k) => {
      x.beginPath()
      if (kind === 'bolt') [[0.15, -1], [-0.62, 0.14], [-0.08, 0.14], [-0.28, 1], [0.62, -0.26], [0.08, -0.26], [0.5, -1]].forEach(([a, b], i) => x[i ? 'lineTo' : 'moveTo'](cx + a * r * k, cy + b * r * k))
      else if (kind === 'drop') {
        x.moveTo(cx, cy - r * k)
        x.bezierCurveTo(cx + r * 0.3 * k, cy - r * 0.35 * k, cx + r * 0.72 * k, cy, cx + r * 0.72 * k, cy + r * 0.32 * k)
        x.arc(cx, cy + r * 0.3 * k, r * 0.72 * k, 0, Math.PI)
        x.bezierCurveTo(cx - r * 0.72 * k, cy, cx - r * 0.3 * k, cy - r * 0.35 * k, cx, cy - r * k)
      } else
        for (let i = 0; i < 10; i++) {
          const a = (i * TAU) / 10 - TAU / 4
          const q = (i % 2 ? 0.5 : 1) * r * k
          x[i ? 'lineTo' : 'moveTo'](cx + Math.cos(a) * q, cy + Math.sin(a) * q)
        }
      x.closePath()
    }
    x.save()
    x.shadowColor = 'rgba(0,0,0,.45)'
    x.shadowBlur = 4 * s.dpr
    x.shadowOffsetY = 2 * s.dpr
    path(0.88)
    x.lineWidth = 15
    x.strokeStyle = x.fillStyle = '#fdfaf2'
    x.stroke()
    x.fill()
    x.restore()
    path(0.86)
    x.fillStyle = { bolt: c.yellow, drop: c.teal, star: c.pink }[kind]
    x.fill()
    x.lineWidth = 4
    x.strokeStyle = c.ink
    x.stroke()
    x.strokeStyle = 'rgba(255,255,255,.9)'
    x.lineWidth = 3.5
    x.beginPath()
    if (kind === 'drop') x.arc(cx, cy + r * 0.26, r * 0.4, 2.4, 3.6)
    else if (kind === 'star') {
      x.moveTo(cx - r * 0.12, cy - r * 0.42)
      x.lineTo(cx - r * 0.24, cy - r * 0.2)
    } else {
      x.moveTo(cx + r * 0.16, cy - r * 0.66)
      x.lineTo(cx - r * 0.12, cy - r * 0.26)
    }
    x.stroke()
    return
  }
  // painted straight on the concrete
  const color = c[kind === 'arrow' ? 'ink' : ['pink', 'teal', 'yellow'][Math.floor(rnd() * 3)]]
  const mist = (px, py, pr, a) => {
    const f = x.createRadialGradient(px, py, 0, px, py, pr)
    f.addColorStop(0, rgba(color, a))
    f.addColorStop(1, rgba(color, 0))
    x.fillStyle = f
    x.fillRect(px - pr, py - pr, pr * 2, pr * 2)
  }
  const draw = (build, lw) => {
    // a sprayed line: a soft body under a firm core
    for (const [k, a] of [[2.3, 0.1], [1.7, 0.16], [1.25, 0.4], [1, 0.95]]) {
      x.strokeStyle = rgba(color, a)
      x.lineWidth = lw * k
      x.beginPath()
      build()
      x.stroke()
    }
  }
  if (kind === 'arrow') {
    draw(() => {
      x.moveTo(w * 0.08, h * 0.3)
      x.bezierCurveTo(w * 0.3, h * 0.02, w * 0.5, h * 0.95, w * 0.86, h * 0.55)
      x.moveTo(w * 0.7, h * 0.4)
      x.lineTo(w * 0.88, h * 0.54)
      x.lineTo(w * 0.74, h * 0.82)
    }, 9)
  } else if (kind === 'swirl') {
    draw(() => {
      for (let i = 0; i < 60; i++) {
        const a = i * 0.24
        const q = r * 0.92 * (1 - i / 66)
        x[i ? 'lineTo' : 'moveTo'](cx + Math.cos(a) * q, cy + Math.sin(a) * q)
      }
    }, 8)
  } else if (kind === 'rings') {
    draw(() => {
      for (const k of [0.86, 0.5]) {
        x.moveTo(cx + r * k, cy)
        x.arc(cx, cy, r * k, 0, TAU)
      }
    }, 9)
    mist(cx, cy, r * 0.4, 0.9)
  } else if (kind === 'zig') {
    draw(() => {
      for (let i = 0; i < 8; i++) x[i ? 'lineTo' : 'moveTo'](w * (0.08 + i * 0.12), h * (i % 2 ? 0.72 : 0.3))
    }, 8)
  } else {
    // a burst: somebody tested a cap here
    mist(cx, cy, r, 0.85)
    mist(cx, cy, r * 0.6, 0.7)
    x.fillStyle = rgba(color, 0.8)
    for (let i = 0; i < 90; i++) {
      const [a, q] = [rnd() * TAU, r * (0.3 + rnd() * 0.75)]
      x.beginPath()
      x.arc(cx + Math.cos(a) * q, cy + Math.sin(a) * q, 0.5 + rnd() * rnd() * 2.6, 0, TAU)
      x.fill()
    }
    for (let i = 0; i < 3; i++) x.fillRect(cx + (rnd() - 0.5) * r, cy + r * 0.2, 2.6, r * (0.4 + rnd() * 0.5))
  }
}
