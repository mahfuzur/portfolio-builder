// Everything that is drawn on the canvas. The sheet is printed in one ink on one blue; gold is for the constellation
// in the middle of the view, terracotta for the path of the years.

import { isRtl } from './text'

const TAU = Math.PI * 2
const clamp = (t) => Math.max(0, Math.min(1, t))

export const rgb = (hex) => {
  const h = hex.length === 4 ? [...hex.slice(1)].map((c) => c + c).join('') : hex.slice(1)
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16))
}
export const blend = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t))
const css = (c, a = 1) => `rgba(${c[0]},${c[1]},${c[2]},${a})`

// ---- star marks, cut as an engraver would ----
function points(ctx, x, y, r, n, inner, turn = 0, short = 1) {
  ctx.beginPath()
  for (let i = 0; i < n * 2; i++) {
    const a = turn - Math.PI / 2 + (i * Math.PI) / n
    const d = i % 2 ? r * inner : (i / 2) % 2 ? r * short : r
    ctx.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d)
  }
  ctx.closePath()
}
function facets(ctx, x, y, r, n, short, color) {
  ctx.beginPath()
  for (let i = 0; i < n; i++) {
    const a = -Math.PI / 2 + (i * TAU) / n
    const d = (i % 2 ? r * short : r) * 0.94
    ctx.moveTo(x, y)
    ctx.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d)
  }
  ctx.strokeStyle = color
  ctx.lineWidth = Math.max(0.7, r * 0.055)
  ctx.stroke()
}

export function star(ctx, mark, x, y, r, ink, sky) {
  ctx.fillStyle = ink
  if (mark === 'glory') {
    ctx.strokeStyle = ink
    ctx.lineWidth = 1
    ctx.beginPath()
    for (let i = 0; i < 48; i++) {
      const a = (i * TAU) / 48
      const from = r * 1.08
      const to = r * (i % 6 === 0 ? 1.62 : i % 2 ? 1.24 : 1.42)
      ctx.moveTo(x + Math.cos(a) * from, y + Math.sin(a) * from)
      ctx.lineTo(x + Math.cos(a) * to, y + Math.sin(a) * to)
    }
    ctx.stroke()
    points(ctx, x, y, r * 0.8, 8, 0.44, Math.PI / 8)
    ctx.fill()
    points(ctx, x, y, r * 1.06, 8, 0.36, 0, 0.8)
    ctx.fillStyle = sky
    ctx.lineWidth = 2.4
    ctx.strokeStyle = sky
    ctx.stroke()
    ctx.fillStyle = ink
    ctx.fill()
    facets(ctx, x, y, r * 1.04, 8, 0.8, sky)
    ctx.beginPath()
    ctx.arc(x, y, r * 0.2, 0, TAU)
    ctx.fillStyle = sky
    ctx.fill()
    ctx.beginPath()
    ctx.arc(x, y, r * 0.11, 0, TAU)
    ctx.fillStyle = ink
    ctx.fill()
    return
  }
  if (mark === 'ring') {
    ctx.beginPath()
    ctx.arc(x, y, r * 0.82, 0, TAU)
    ctx.strokeStyle = ink
    ctx.lineWidth = 1.5
    ctx.stroke()
    ctx.beginPath()
    ctx.arc(x, y, r * 0.3, 0, TAU)
    ctx.fill()
    return
  }
  if (mark === 'six') {
    points(ctx, x, y, r * 1.1, 6, 0.4, 0, 0.86)
    ctx.fill()
    if (r > 8) facets(ctx, x, y, r, 6, 0.86, sky)
    return
  }
  points(ctx, x, y, r * 1.12, 4, 0.36)
  ctx.fill()
  if (r > 8) facets(ctx, x, y, r, 4, 1, sky)
}

// ---- lettering ----
export function makePen(ctx, faces) {
  const font = (b) => {
    ctx.font = `${faces[b.font][0]}${b.size}px ${faces[b.font][1]}`
    ctx.direction = isRtl(b.text || b.lines[0]) ? 'rtl' : 'ltr'
  }
  // one line, letter by letter when it is spaced; part of it when it is still being written
  const line = (s, b, x, y, w, upTo, halo) => {
    let cx = b.align === 'left' ? x : b.align === 'right' ? x - w : x - w / 2
    if (!b.gap) {
      if (halo) ctx.strokeText(s, cx, y)
      ctx.fillText(s, cx, y)
      return
    }
    const at = []
    for (const ch of [...s].slice(0, upTo)) {
      at.push([ch, cx])
      cx += ctx.measureText(ch).width + b.gap
    }
    // the clear edge first, so that no letter's edge eats into its neighbour
    if (halo) for (const [ch, px] of at) ctx.strokeText(ch, px, y)
    for (const [ch, px] of at) ctx.fillText(ch, px, y)
  }
  return {
    block(b, ox, oy, color, { part = 1, halo } = {}) {
      font(b)
      ctx.textAlign = 'left'
      ctx.fillStyle = color
      if (halo) {
        ctx.strokeStyle = halo
        ctx.lineWidth = 5
        ctx.lineJoin = 'round'
      }
      const all = b.lines.reduce((n, l) => n + [...l].length, 0)
      let left = Math.ceil(all * part)
      b.lines.forEach((l, i) => {
        if (left <= 0) return
        const n = [...l].length
        const x = ox + b.x
        const y = oy + b.y + i * b.lh
        if (b.gap || part >= 1) line(l, b, x, y, b.widths[i], left, halo)
        else {
          // a script that cannot be taken apart is uncovered instead
          ctx.save()
          ctx.beginPath()
          const x0 = b.align === 'left' ? x : b.align === 'right' ? x - b.widths[i] : x - b.widths[i] / 2
          ctx.rect(x0 - 4, y - b.size * 1.3, (b.widths[i] + 8) * clamp(left / n), b.size * 2)
          ctx.clip()
          line(l, b, x, y, b.widths[i], left, halo)
          ctx.restore()
        }
        left -= n
      })
    },
    curve(b, ox, oy, color, halo) {
      font(b)
      ctx.textAlign = 'center'
      ctx.fillStyle = color
      ctx.strokeStyle = halo
      ctx.lineWidth = 7
      ctx.lineJoin = 'round'
      const cy = oy + b.y + b.R
      let s = -b.w / 2
      const chars = [...b.text]
      const widths = chars.map((c) => ctx.measureText(c).width)
      // letters are placed by their pairs, so that the spacing keeps its kerning
      chars.forEach((c, i) => {
        const pair = i + 1 < chars.length ? ctx.measureText(c + chars[i + 1]).width - widths[i + 1] : widths[i]
        const a = (s + widths[i] / 2) / b.R
        ctx.save()
        ctx.translate(ox + b.x + Math.sin(a) * b.R, cy - Math.cos(a) * b.R)
        ctx.rotate(a)
        if (halo) ctx.strokeText(c, 0, 0)
        ctx.fillText(c, 0, 0)
        ctx.restore()
        s += pair + b.gap
      })
      ctx.textAlign = 'left'
    },
  }
}

// ---- the sheet: ground, grid, band, dust, path, border ----
export function drawSheet(ctx, w, v, c, state) {
  const { W, H, pole, k } = w
  ctx.fillStyle = css(c.deep)
  ctx.fillRect(v.x, v.y, v.w, v.h)
  ctx.save()
  ctx.beginPath()
  ctx.rect(0, 0, W, H)
  ctx.clip()
  ctx.fillStyle = css(c.sky)
  ctx.fillRect(Math.max(0, v.x), Math.max(0, v.y), v.w, v.h)

  if (w.haze?.mist) ctx.drawImage(w.haze.mist, 0, 0, W, H)

  // hairline grid: circles round a pole below the sheet, and the lines that run to it
  const corners = [[v.x, v.y], [v.x + v.w, v.y], [v.x, v.y + v.h], [v.x + v.w, v.y + v.h]]
  const far = Math.max(...corners.map(([x, y]) => Math.hypot(x - pole.x, y - pole.y)))
  const near = Math.max(1, pole.y - v.y - v.h)
  const mid = pole.y - H / 2
  const turn = Math.atan2(k.step * 1.24, mid)
  ctx.strokeStyle = css(c.grid)
  for (let i = Math.floor(near / k.step); i * k.step <= far; i++) {
    ctx.beginPath()
    ctx.globalAlpha = i % 4 === 0 ? 1 : 0.68
    ctx.lineWidth = i % 4 === 0 ? 1.1 : 0.8
    ctx.arc(pole.x, pole.y, i * k.step, -Math.PI * 0.99, -Math.PI * 0.01)
    ctx.stroke()
  }
  const angles = corners.map(([x, y]) => Math.atan2(x - pole.x, pole.y - y))
  const a0 = Math.floor(Math.min(...angles) / turn)
  const a1 = Math.ceil(Math.max(...angles) / turn)
  for (let i = a0; i <= a1; i++) {
    const a = i * turn
    ctx.beginPath()
    ctx.globalAlpha = i % 4 === 0 ? 1 : 0.68
    ctx.lineWidth = i % 4 === 0 ? 1.1 : 0.8
    ctx.moveTo(pole.x + Math.sin(a) * near * 0.98, pole.y - Math.cos(a) * near * 0.98)
    ctx.lineTo(pole.x + Math.sin(a) * far, pole.y - Math.cos(a) * far)
    ctx.stroke()
  }
  // every fourth circle carries a scale
  ctx.globalAlpha = 0.9
  ctx.lineWidth = 0.8
  ctx.beginPath()
  for (let i = Math.ceil(near / k.step / 4) * 4; i * k.step <= far; i += 4) {
    const R = i * k.step
    const da = turn / 10
    for (let n = Math.floor(Math.min(...angles) / da); n * da <= Math.max(...angles); n++) {
      const a = n * da
      const x = pole.x + Math.sin(a) * R
      const y = pole.y - Math.cos(a) * R
      if (x < v.x - 9 || x > v.x + v.w + 9 || y < v.y - 9 || y > v.y + v.h + 9) continue
      const t = n % 5 === 0 ? 9 : 5
      ctx.moveTo(x, y)
      ctx.lineTo(x + Math.sin(a) * t, y - Math.cos(a) * t)
    }
  }
  ctx.stroke()
  ctx.globalAlpha = 1

  const seen = (p, m = 4) => p.x > v.x - m && p.x < v.x + v.w + m && p.y > v.y - m && p.y < v.y + v.h + m
  // the band, stippled
  if (w.haze) {
    ctx.fillStyle = css(c.ink, 0.5)
    ctx.beginPath()
    for (let i = Math.max(0, Math.floor(v.x / w.haze.col)); i < w.haze.cells.length && i * w.haze.col < v.x + v.w; i++) {
      const q = w.haze.cells[i]
      for (let n = 0; n < q.length; n += 3) if (q[n + 1] > v.y && q[n + 1] < v.y + v.h) ctx.rect(q[n] - q[n + 2] / 2, q[n + 1] - q[n + 2] / 2, q[n + 2], q[n + 2])
    }
    ctx.fill()
  }
  ctx.fillStyle = css(c.ink, 0.72)
  ctx.beginPath()
  for (const p of w.dust) {
    if (!seen(p)) continue
    ctx.moveTo(p.x + p.r, p.y)
    ctx.arc(p.x, p.y, p.r, 0, TAU)
  }
  ctx.fill()

  // the path of the years
  ctx.fillStyle = css(c.path)
  ctx.beginPath()
  for (const p of w.dots) {
    if (!seen(p) || (p.under && state(p.under).lines > 0.4)) continue
    ctx.moveTo(p.x + 2, p.y)
    ctx.arc(p.x, p.y, 2, 0, TAU)
  }
  ctx.fill()
  ctx.restore()
}

export function drawYears(ctx, w, v, c, faces) {
  ctx.font = `${w.kind === 'phone' ? 15 : 16}px ${faces.note[1]}`
  ctx.textAlign = 'center'
  ctx.fillStyle = css(blend(c.path, c.ink, 0.42))
  ctx.strokeStyle = css(blend(c.path, c.ink, 0.2))
  ctx.lineWidth = 1.2
  for (const y of w.years) {
    if (y.x < v.x - 40 || y.x > v.x + v.w + 40 || y.y < v.y - 40 || y.y > v.y + v.h + 40) continue
    ctx.beginPath()
    ctx.moveTo(y.x, y.y - 7)
    ctx.lineTo(y.x, y.y + 7)
    ctx.stroke()
    if (y.side) ctx.fillText(y.year, y.x, y.side < 0 ? y.y - 14 : y.y + 26)
  }
  ctx.textAlign = 'left'
}

// a ruled border with a scale, printed round the edge of the sheet
export function drawBorder(ctx, w, c) {
  const { W, H, kind } = w
  const m = kind === 'phone' ? 14 : 22
  ctx.fillStyle = css(c.sky)
  ctx.fillRect(0, 0, W, m)
  ctx.fillRect(0, H - m, W, m)
  ctx.fillRect(0, 0, m, H)
  ctx.fillRect(W - m, 0, m, H)
  ctx.strokeStyle = css(c.ink, 0.92)
  ctx.lineWidth = 3
  ctx.strokeRect(1.5, 1.5, W - 3, H - 3)
  ctx.lineWidth = 1
  ctx.strokeRect(6.5, 6.5, W - 13, H - 13)
  ctx.strokeRect(m + 0.5, m + 0.5, W - m * 2 - 1, H - m * 2 - 1)
  ctx.beginPath()
  const run = (len, put) => {
    const n = Math.round(len / 14)
    for (let i = 1; i < n; i++) put((i * len) / n, i % 10 === 0 ? 1 : i % 5 === 0 ? 0.66 : 0.36)
  }
  const d = m - 6.5
  run(W, (x, s) => {
    if (x < m || x > W - m) return
    ctx.moveTo(x, m)
    ctx.lineTo(x, m - d * s)
    ctx.moveTo(x, H - m)
    ctx.lineTo(x, H - m + d * s)
  })
  run(H, (y, s) => {
    if (y < m || y > H - m) return
    ctx.moveTo(m, y)
    ctx.lineTo(m - d * s, y)
    ctx.moveTo(W - m, y)
    ctx.lineTo(W - m + d * s, y)
  })
  ctx.stroke()
}

export function drawKey(ctx, w, c, pen) {
  const q = w.key
  if (!q) return
  const x = q.x - q.w / 2
  const y = q.y - q.h / 2
  ctx.fillStyle = css(c.sky, 0.9)
  ctx.fillRect(x, y, q.w, q.h)
  ctx.strokeStyle = css(c.ink, 0.85)
  ctx.lineWidth = 1.6
  ctx.strokeRect(x, y, q.w, q.h)
  ctx.lineWidth = 0.8
  ctx.strokeRect(x + 6, y + 6, q.w - 12, q.h - 12)
  pen.block(q.head, q.x, y + 22, css(c.ink))
  const R = { glory: 9, six: 13, six3: 9.5, four3: 9.5, four2: 6.4, four1: 4.6, ring: 6.4 }
  q.rows.forEach((row, i) => {
    const cy = y + 56 + q.lh * (i + 0.5)
    const sx = q.rtl ? x + q.w - 40 : x + 40
    star(ctx, row.mark.replace(/\d/, ''), sx, cy, R[row.mark], css(c.ink), css(c.sky))
    pen.block({ ...row.block, align: q.rtl ? 'right' : 'left', x: 0, y: 0 }, q.rtl ? x + q.w - 68 : x + 68, cy + q.size * 0.32, css(c.ink))
  })
}

// ---- constellations ----
// Where the pen is after a share of the whole run, with a hand's uneven speed along each line.
function runOf(it) {
  if (it.run) return it.run
  const s = it.stars
  const edges = []
  for (let i = 0; i + 1 < s.length; i++) {
    const a = s[i]
    const b = s[i + 1]
    const d = Math.hypot(b.x - a.x, b.y - a.y) || 1
    const ux = (b.x - a.x) / d
    const uy = (b.y - a.y) / d
    const ga = Math.min(a.r * (i ? 1.05 : 1.12) + (i === 0 && it.kind === 'person' ? a.r * 0.62 : 5), d * 0.4)
    const gb = Math.min(b.r + 6, d * 0.4)
    // ruled by hand: each line bends by a hair
    const bend = Math.sin(a.x * 3.1 + b.y * 1.7) * Math.min(3, d * 0.012)
    edges.push({ x0: a.x + ux * ga, y0: a.y + uy * ga, x1: b.x - ux * gb, y1: b.y - uy * gb, mx: (a.x + b.x) / 2 - uy * bend, my: (a.y + b.y) / 2 + ux * bend, d, w: Math.sin(i * 2.4 + a.x) })
  }
  const total = edges.reduce((n, e) => n + e.d, 0) || 1
  let at = 0
  for (const e of edges) {
    e.from = at / total
    at += e.d
    e.to = at / total
  }
  return (it.run = edges)
}

export function drawTie(ctx, tie, c, p) {
  const dx = tie.b.x - tie.a.x
  const dy = tie.b.y - tie.a.y
  const d = Math.hypot(dx, dy) || 1
  const from = (tie.a.r + 10) / d
  const to = 1 - (tie.b.r + 10) / d
  if (to <= from) return
  const end = from + (to - from) * p
  ctx.beginPath()
  ctx.setLineDash([2, 7])
  ctx.moveTo(tie.a.x + dx * from, tie.a.y + dy * from)
  ctx.lineTo(tie.a.x + dx * end, tie.a.y + dy * end)
  ctx.strokeStyle = css(c.ink, 0.5)
  ctx.lineWidth = 1.1
  ctx.stroke()
  ctx.setLineDash([])
}

// ink: { lines: 0 to 1, name: 0 to 1, heat: 0 cream to 1 gold }
export function drawGroup(ctx, it, ink, c, pen, picked) {
  const { x, y } = it
  const col = blend(c.ink, c.chosen, ink.heat)
  const halo = css(c.sky, 0.9)
  if (it.loop) {
    const n = Math.floor(it.loop.length * ink.lines)
    ctx.fillStyle = css(col, 0.95)
    ctx.beginPath()
    for (let i = 0; i < n; i++) {
      const p = it.loop[i]
      ctx.moveTo(x + p.x + 1.1, y + p.y)
      ctx.arc(x + p.x, y + p.y, 1.1 + ink.heat * 0.2, 0, TAU)
    }
    ctx.fill()
  } else if (it.stars.length === 1 && it.kind !== 'person') {
    // a star on its own is ringed instead of joined
    ctx.beginPath()
    ctx.arc(x + it.stars[0].x, y + it.stars[0].y, it.stars[0].r + 9, -Math.PI / 2, -Math.PI / 2 + TAU * ink.lines)
    ctx.strokeStyle = css(col)
    ctx.lineWidth = 1.5
    if (ink.lines > 0) ctx.stroke()
  } else if (ink.lines > 0) {
    ctx.strokeStyle = css(col)
    ctx.lineWidth = 1.5 + ink.heat * 0.4
    ctx.lineCap = 'round'
    for (const e of runOf(it)) {
      let t = clamp((ink.lines - e.from) / (e.to - e.from))
      if (!t) continue
      if (t < 1) t = clamp(t + 0.07 * Math.sin(t * TAU + e.w) - 0.07 * Math.sin(e.w) * (1 - t))
      // the first part of the bent line
      const ax = e.x0 + (e.mx - e.x0) * t
      const ay = e.y0 + (e.my - e.y0) * t
      const bx = e.mx + (e.x1 - e.mx) * t
      const by = e.my + (e.y1 - e.my) * t
      ctx.beginPath()
      ctx.moveTo(x + e.x0, y + e.y0)
      ctx.quadraticCurveTo(x + ax, y + ay, x + ax + (bx - ax) * t, y + ay + (by - ay) * t)
      ctx.stroke()
    }
    ctx.lineCap = 'butt'
  }

  const run = runOf(it)
  it.stars.forEach((s, i) => {
    const lit = it.loop ? clamp(ink.lines * 1.4 - 0.2) : i === 0 ? clamp(ink.lines * 8) : run[i - 1] ? clamp((ink.lines - run[i - 1].to + 0.12) * 9) : 1
    const sc = blend(c.ink, c.chosen, ink.heat * lit * (it.kind === 'person' && !i ? 0 : 1))
    star(ctx, s.data.mark, x + s.x, y + s.y, s.r, css(sc), css(c.sky))
    if (picked === s.data.id) {
      ctx.beginPath()
      ctx.arc(x + s.x, y + s.y, s.r * (s.data.mark === 'glory' ? 1.7 : 1) + 5, 0, TAU)
      ctx.strokeStyle = css(c.chosen)
      ctx.lineWidth = 1.6
      ctx.stroke()
    }
    // the small stars of the band always carry their names; the others are lettered when the pen gets there
    const a = it.loop ? 0.74 + 0.26 * lit : lit
    if (s.label && a > 0) pen.block(s.label, x, y, css(c.ink, a), { halo: a > 0.5 ? halo : '' })
  })

  if (it.kind === 'person') {
    if (it.name.curve) pen.curve(it.name, x, y, css(c.ink), halo)
    else pen.block(it.name, x, y, css(c.ink), { halo })
    if (it.sub) pen.block(it.sub, x, y, css(c.ink, 0.86), { halo })
    if (it.line) pen.block(it.line, x, y, css(c.ink), { halo })
  } else if (ink.name > 0) {
    pen.block(it.name, x, y, css(col), { part: ink.name, halo })
    if (it.sub) pen.block(it.sub, x, y, css(c.ink, 0.86 * clamp(ink.name * 2 - 1)), { halo: ink.name > 0.8 ? halo : '' })
  }
}

// the soft ground of the band, worked out once at an eighth of its size
export function makeMist(w, c) {
  const S = 10
  const el = document.createElement('canvas')
  el.width = Math.ceil(w.W / S)
  el.height = Math.ceil(w.H / S)
  const g = el.getContext('2d')
  const img = g.createImageData(el.width, el.height)
  const col = blend(c.grid, c.ink, 0.3)
  for (let x = 0; x < el.width; x++) {
    const mid = w.haze.y(x * S)
    for (let y = 0; y < el.height; y++) {
      const d = (y * S - mid) / w.haze.half
      if (Math.abs(d) > 1.7) continue
      const cloud = 0.78 + 0.22 * Math.sin(x * 0.11 + y * 0.07) * Math.cos(y * 0.19 - x * 0.035)
      const i = (y * el.width + x) * 4
      img.data[i] = col[0]
      img.data[i + 1] = col[1]
      img.data[i + 2] = col[2]
      img.data[i + 3] = 74 * Math.exp(-d * d * 1.9) * cloud * (1 - (Math.abs(d) / 1.7) ** 4)
    }
  }
  g.putImageData(img, 0, 0)
  return el
}

// The round locator: the whole sheet folded into a disc, as the old hemispheres were.
export function toDisc(u, v) {
  return [u * Math.sqrt(1 - (v * v) / 2), v * Math.sqrt(1 - (u * u) / 2)]
}
export function fromDisc(p, q) {
  let u = p
  let v = q
  for (let i = 0; i < 12; i++) {
    u = p / Math.sqrt(Math.max(0.1, 1 - (v * v) / 2))
    v = q / Math.sqrt(Math.max(0.1, 1 - (u * u) / 2))
  }
  return [Math.max(-1, Math.min(1, u)), Math.max(-1, Math.min(1, v))]
}
export function drawLocator(ctx, size, w, v, c, state) {
  const R = size / 2 - 5
  const mid = size / 2
  const at = (x, y) => {
    const [p, q] = toDisc(Math.max(-1, Math.min(1, (x / w.W) * 2 - 1)), Math.max(-1, Math.min(1, (y / w.H) * 2 - 1)))
    return [mid + p * R, mid + q * R]
  }
  const curve = (pts) => {
    ctx.beginPath()
    pts.forEach(([x, y]) => ctx.lineTo(...at(x, y)))
  }
  ctx.clearRect(0, 0, size, size)
  ctx.beginPath()
  ctx.arc(mid, mid, R + 4, 0, TAU)
  ctx.fillStyle = css(c.deep, 0.94)
  ctx.fill()
  ctx.strokeStyle = css(c.ink, 0.9)
  ctx.lineWidth = 1.6
  ctx.stroke()
  ctx.beginPath()
  ctx.arc(mid, mid, R, 0, TAU)
  ctx.lineWidth = 0.7
  ctx.stroke()
  ctx.strokeStyle = css(c.grid, 0.75)
  const steps = [...Array(21)].map((_, i) => i / 20)
  for (const f of [0.2, 0.4, 0.6, 0.8]) {
    curve(steps.map((s) => [w.W * f, w.H * s]))
    ctx.stroke()
    curve(steps.map((s) => [w.W * s, w.H * f]))
    ctx.stroke()
  }
  ctx.fillStyle = css(c.path)
  const every = Math.max(1, Math.round(w.dots.length / (size * 0.5)))
  w.dots.forEach((p, i) => {
    if (i % every) return
    const [x, y] = at(p.x, p.y)
    ctx.fillRect(x - 0.6, y - 0.6, 1.2, 1.2)
  })
  for (const it of w.groups) {
    const ink = state(it.id)
    const on = ink.lines > 0
    const col = blend(c.ink, c.chosen, ink.heat)
    if (on && !it.loop) {
      ctx.beginPath()
      it.stars.forEach((s) => ctx.lineTo(...at(it.x + s.x, it.y + s.y)))
      ctx.strokeStyle = css(col, 0.95)
      ctx.lineWidth = 1
      ctx.stroke()
    }
    ctx.fillStyle = css(col, on ? 1 : 0.6)
    const q = it.kind === 'person' ? 2 : 0.8
    ctx.beginPath()
    for (const s of it.kind === 'person' ? it.stars.slice(0, 1) : it.stars) {
      const [x, y] = at(it.x + s.x, it.y + s.y)
      ctx.moveTo(x + q, y)
      ctx.arc(x, y, q, 0, TAU)
    }
    ctx.fill()
  }
  // what the window shows
  const [l, t, r, b] = [v.x, v.y, v.x + v.w, v.y + v.h]
  curve([...steps.map((s) => [l + (r - l) * s, t]), ...steps.map((s) => [r, t + (b - t) * s]), ...steps.map((s) => [r - (r - l) * s, b]), ...steps.map((s) => [l, b - (b - t) * s])])
  ctx.closePath()
  ctx.fillStyle = css(c.chosen, 0.16)
  ctx.fill()
  ctx.strokeStyle = css(c.chosen)
  ctx.lineWidth = 1.3
  ctx.stroke()
}

export { css }
