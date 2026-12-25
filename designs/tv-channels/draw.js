// Pencil and ruler for the pictures on the tube. Every picture is 800 by 600, and every straight edge is
// drawn as the bulging glass would show it: bowed outward, more so toward the corners.
const BULGE = 0.045
const r1 = (n) => Math.round(n * 10) / 10

export function bow(x, y) {
  const u = (x - 400) / 400
  const v = (y - 300) / 300
  return [r1(400 + 400 * u * (1 - BULGE * v * v)), r1(300 + 300 * v * (1 - BULGE * u * u))]
}

// a path through points, each stretch cut short enough to bend
export function path(points, closed = true) {
  const out = []
  const n = points.length
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const [ax, ay] = points[i]
    const [bx, by] = points[(i + 1) % n]
    const steps = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) / 80))
    for (let k = 0; k < steps; k++) out.push(bow(ax + ((bx - ax) * k) / steps, ay + ((by - ay) * k) / steps))
  }
  if (!closed) out.push(bow(...points[n - 1]))
  return `M${out.map((p) => p.join(' ')).join('L')}${closed ? 'Z' : ''}`
}
export const box = (x, y, w, h) => path([[x, y], [x + w, y], [x + w, y + h], [x, y + h]])
export const line = (x1, y1, x2, y2) => path([[x1, y1], [x2, y2]], false)

// a slice of a disc, from one angle to another (degrees, 0 is up, clockwise)
export function slice(cx, cy, r, from, to) {
  const at = (a) => [r1(cx + r * Math.sin((a * Math.PI) / 180)), r1(cy - r * Math.cos((a * Math.PI) / 180))]
  return `M${cx} ${cy}L${at(from).join(' ')}A${r} ${r} 0 ${to - from > 180 ? 1 : 0} 1 ${at(to).join(' ')}Z`
}

// ---- lettering that fits ----

const broad = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]/u
const wide = (text) => [...text].reduce((n, c) => n + (broad.test(c) ? 1 : /[ilI.,'’|!:;\-\s]/.test(c) ? 0.32 : /[mwMW@]/.test(c) ? 0.9 : 0.61), 0)

// The largest size, in hundredths of the screen's width, at which a text takes no more than `rows` rows
// of `width`. Words are not broken unless even the smallest size cannot hold them.
export function size(text, { max, min, width, rows }) {
  const parts = String(text).split(/\s+/)
  for (let s = max; s > min; s -= 0.2) {
    let used = 1
    let x = 0
    let ok = true
    for (const p of parts) {
      const w = wide(p) * s
      if (w > width) {
        ok = false
        break
      }
      if (x && x + 0.32 * s + w > width) {
        used++
        x = w
      } else x += (x ? 0.32 * s : 0) + w
    }
    if (ok && used <= rows) return `${r1(s)}cqw`
  }
  return `${min}cqw`
}
