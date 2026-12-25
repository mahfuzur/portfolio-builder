// The outlines, in units where 1000 is the box a shape turns inside, with the turning point at 0,0.
export const rad = (deg) => (deg * Math.PI) / 180
export const ring = { r: 46, row: 44, gap: 34 } // the dial, in pixels: radius, height of a link, distance to the links

const at = (r, deg) => [r * Math.sin(rad(deg)), -r * Math.cos(rad(deg))]
// n corners; with `up` the first side lies along the top, otherwise along the bottom
const corners = (n, up) => Array.from({ length: n }, (_, k) => at(500, (up ? 0 : 180) - 180 / n + (360 / n) * k))

const HALF = 460.3 // radius of the half-circle whose corners just reach the box
const DROP = 195.4 // how far its straight edge lies below the turning point

export function outline(shape) {
  if (shape.kind === 'circle') return { d: 'M0-500A500 500 0 1 1 0 500A500 500 0 1 1 0-500Z', left: 500, top: 500, bottom: 500, base: 0 }
  if (shape.kind === 'half') return { d: `M${-HALF} ${DROP}A${HALF} ${HALF} 0 0 1 ${HALF} ${DROP}Z`, left: HALF, top: HALF - DROP, bottom: DROP, base: DROP }
  const up = shape.kind === 'poly'
  const pts = corners(shape.sides, up)
  const xs = pts.map((p) => p[0])
  const ys = pts.map((p) => p[1])
  return {
    d: `M${pts.map((p) => p.map((v) => v.toFixed(1)).join(' ')).join('L')}Z`,
    pts,
    left: Math.max(...xs),
    top: -Math.min(...ys),
    bottom: Math.max(...ys),
    base: up ? Math.min(...ys) : Math.max(...ys),
    edge: 1000 * Math.sin(Math.PI / shape.sides),
    apothem: 500 * Math.cos(Math.PI / shape.sides),
  }
}

// 0 in the middle, 1 on the outline. x, y are in the shape's own turned frame.
export function reach(shape, o, x, y) {
  const r = Math.hypot(x, y)
  if (shape.kind === 'circle') return r / 500
  if (shape.kind === 'half') return Math.max(y / DROP, Math.hypot(x, y - DROP) / HALF)
  const first = shape.kind === 'poly' ? 0 : 180
  let most = 0
  for (let k = 0; k < shape.sides; k++) {
    const [nx, ny] = at(1, first + (360 / shape.sides) * k)
    most = Math.max(most, (x * nx + y * ny) / o.apothem)
  }
  return most
}

// Where the links of the dial stand, from its centre, and the angle that points at each.
export const linkY = (i, n) => (i - (n - 1) / 2) * ring.row
export const linkAngle = (i, n) => (Math.atan2(-(ring.r + ring.gap), -linkY(i, n)) * 180) / Math.PI

// The angle at which face i is level, for a poster read left to right. A right-to-left poster turns the other way.
export function levelAngle(shape, i) {
  if (shape.kind === 'ring') return linkAngle(i, shape.faces.length)
  if (shape.kind === 'poly' || shape.kind === 'tri') return (360 / shape.sides) * i
  if (shape.kind === 'circle') return (360 / shape.faces.length) * i
  return 0
}

// The largest text, within limits, that keeps `text` on `lines` lines of `width`. All in the same units.
const wide = /[\u1100-\u11ff\u2e80-\u9fff\uac00-\ud7af\uff00-\uff60]/
const ems = (t) => [...t].reduce((n, c) => n + (wide.test(c) ? 1.05 : /[mwMW@]/.test(c) ? 0.82 : /[ilIjft.,:' ]/.test(c) ? 0.3 : 0.56), 0)
function rows(text, size, width) {
  let n = 1
  let x = 0
  for (const word of text.split(/\s+/)) {
    const w = ems(word) * size
    if (x && x + size * 0.27 + w > width) {
      n += 1
      x = 0
    }
    x += (x ? size * 0.27 : 0) + w
    if (x > width) {
      n += Math.ceil(x / width) - 1
      x %= width
    }
  }
  return n
}
export function fitText(text, width, lines, min, max) {
  for (let size = max; size > min; size -= 0.001) if (rows(text, size * 1.05, width) <= lines) return size
  return min
}
export { ems }
