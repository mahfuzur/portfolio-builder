// Cut paper: a pen that fills shapes with a soft shadow under them and a pale cut edge,
// and the few outlines everything in the scenery is made of.

export function seeded(text) {
  let h = 2166136261
  for (const c of String(text)) h = Math.imul(h ^ c.codePointAt(0), 16777619)
  return () => {
    h = (h + 0x6d2b79f5) | 0
    let t = Math.imul(h ^ (h >>> 15), 1 | h)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
export const between = (r, a, b) => a + (b - a) * r()
export const pick = (r, list) => list[Math.floor(r() * list.length) % list.length]
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v))
export const smooth = (a, b, x) => {
  const t = clamp((x - a) / (b - a), 0, 1)
  return t * t * (3 - 2 * t)
}

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
export function mix(a, b, t) {
  const [x, y] = [rgb(a), rgb(b)]
  return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join('')
}
export const light = (c, t) => mix(c, '#fffaf0', t)
export const dark = (c, t) => mix(c, '#1d2832', t)

export function poly(points) {
  const p = new Path2D()
  points.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y)))
  p.closePath()
  return p
}
export const box = (x, y, w, h) => poly([[x, y], [x + w, y], [x + w, y + h], [x, y + h]])
// A box cut by hand: no corner is quite where it should be
export const slab = (r, x, y, w, h, off = 1.6) => {
  const o = () => (r() - 0.5) * 2 * off
  return poly([[x + o(), y + o()], [x + w + o(), y + o()], [x + w + o(), y + h + o()], [x + o(), y + h + o()]])
}
export function disc(x, y, a, b = a) {
  const p = new Path2D()
  p.ellipse(x, y, a, b, 0, 0, 7)
  return p
}
// A closed curve through the middles of the given points
export function curve(pts) {
  const p = new Path2D()
  const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]
  p.moveTo(...mid(pts[pts.length - 1], pts[0]))
  pts.forEach((a, i) => p.quadraticCurveTo(a[0], a[1], ...mid(a, pts[(i + 1) % pts.length])))
  p.closePath()
  return p
}
export const blob = (r, x, y, a, b, n = 11) =>
  curve(Array.from({ length: n }, (_, i) => {
    const t = (i / n) * Math.PI * 2
    const k = 1.03 + (r() - 0.5) * 0.2
    return [x + Math.cos(t) * a * k, y + Math.sin(t) * b * k]
  }))

let grain
function makeGrain() {
  const c = document.createElement('canvas')
  c.width = c.height = 256
  const g = c.getContext('2d')
  const r = seeded('grain')
  const d = g.createImageData(256, 256)
  for (let i = 0; i < d.data.length; i += 4) {
    const v = r() < 0.5 ? 0 : 255
    d.data[i] = d.data[i + 1] = d.data[i + 2] = v
    d.data[i + 3] = r() * (v ? 19 : 13)
  }
  g.putImageData(d, 0, 0)
  // a few fibres pressed into the sheet
  for (let i = 0; i < 46; i++) {
    const [x, y, a] = [r() * 256, r() * 256, r() * 7]
    g.strokeStyle = r() < 0.6 ? 'rgba(255,255,255,.2)' : 'rgba(40,40,40,.11)'
    g.lineWidth = 0.8
    g.beginPath()
    g.moveTo(x, y)
    g.quadraticCurveTo(x + Math.cos(a) * 6, y + Math.sin(a) * 6, x + Math.cos(a + 0.6) * 13, y + Math.sin(a + 0.6) * 13)
    g.stroke()
  }
  return c
}

// Everything already drawn on this canvas gets the paper's grain
export function press(c) {
  grain ||= makeGrain()
  c.save()
  c.setTransform(1, 0, 0, 1, 0, 0)
  c.globalCompositeOperation = 'source-atop'
  c.fillStyle = c.createPattern(grain, 'repeat')
  c.fillRect(0, 0, c.canvas.width, c.canvas.height)
  c.restore()
}

// A pen for one canvas. `k` is how many of its pixels one unit of the world takes.
export class Pen {
  constructor(c, k) {
    this.c = c
    this.k = k
  }
  // lift: how far the sheet stands off the one behind it
  cut(path, fill, lift = 1, edge = 0.34) {
    const { c, k } = this
    if (lift) {
      c.save()
      c.shadowColor = 'rgba(24,34,44,.34)'
      c.shadowBlur = 5 * lift * k
      c.shadowOffsetX = 1.4 * lift * k
      c.shadowOffsetY = 2.2 * lift * k
      c.fillStyle = fill
      c.fill(path)
      c.restore()
    } else {
      c.fillStyle = fill
      c.fill(path)
    }
    if (edge) {
      c.save()
      c.clip(path)
      c.strokeStyle = `rgba(255,252,244,${edge})`
      c.lineWidth = 1.7
      c.stroke(path)
      c.restore()
    }
  }
  // A fold: part of a sheet turned away from the light
  shade(path, alpha = 0.13, inside) {
    const { c } = this
    c.save()
    if (inside) c.clip(inside)
    c.fillStyle = `rgba(24,34,44,${alpha})`
    c.fill(path)
    c.restore()
  }
  // A hole: what is behind shows, and the sheet's own shadow falls into it
  hole(path, fill) {
    const { c, k } = this
    c.save()
    c.fillStyle = fill
    c.fill(path)
    c.clip(path)
    c.shadowColor = 'rgba(20,28,36,.55)'
    c.shadowBlur = 3 * k
    c.shadowOffsetX = 1.2 * k
    c.shadowOffsetY = 1.8 * k
    c.strokeStyle = 'rgba(20,28,36,.35)'
    c.lineWidth = 1
    c.stroke(path)
    c.restore()
  }
  line(points, color, width) {
    const { c } = this
    c.beginPath()
    points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)))
    c.strokeStyle = color
    c.lineWidth = width
    c.lineCap = c.lineJoin = 'round'
    c.stroke()
  }
}

// Breaks a text into at most `most` lines of a width, the last one shortened if need be
export function lines(c, text, width, most) {
  const out = []
  let line = ''
  const parts = []
  for (const w of text.split(/\s+/).filter(Boolean)) {
    if (c.measureText(w).width <= width) parts.push([w, true])
    else {
      let bit = ''
      let first = true
      for (const ch of w) {
        if (bit && c.measureText(bit + ch).width > width) {
          parts.push([bit, first])
          first = false
          bit = ''
        }
        bit += ch
      }
      parts.push([bit, first])
    }
  }
  for (const [w, gap] of parts) {
    const next = line ? line + (gap ? ' ' : '') + w : w
    if (!line || c.measureText(next).width <= width) line = next
    else {
      out.push(line)
      line = w
    }
  }
  if (line) out.push(line)
  if (out.length <= most) return out
  // drop whole words until the dots fit; only a word longer than the line is cut inside
  const kept = out.slice(0, most)
  let last = kept[most - 1].replace(/[\s,.;:]+$/, '')
  while (last && c.measureText(last + '…').width > width) last = last.includes(' ') ? last.slice(0, last.lastIndexOf(' ')) : [...last].slice(0, -1).join('')
  kept[most - 1] = last + '…'
  return kept
}

// A label for a plank: the whole text if it fits a little smaller, or else its first words
export function label(c, text, face, width, height, size) {
  const longest = (s) => Math.max(...text.split(/\s+/).map((w) => ((c.font = `700 ${s}px ${face}`), c.measureText(w).width)))
  const rows = (s) => Math.max(1, Math.floor(height / (s * 1.02)))
  let s = size
  for (; s >= size * 0.78; s -= 0.5) {
    if (longest(s) > width) continue
    const whole = lines(c, text, width, 99)
    if (whole.length <= rows(s)) return { rows: whole, size: s }
  }
  s = size * (longest(size * 0.94) > width ? 0.8 : 0.94)
  c.font = `700 ${s}px ${face}`
  return { rows: lines(c, text, width, Math.min(2, rows(s))), size: s }
}
