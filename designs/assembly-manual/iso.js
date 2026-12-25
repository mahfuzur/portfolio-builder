// A very small isometric pen. Everything drawn in this design goes through iso(): x runs right and down the
// page, y runs left and down, z runs up, all at the same fixed 30 degrees. A shape is { d, f, w }: an SVG path,
// what it is filled with (a class name in the stylesheet) and which of the two stroke weights it gets.
const COS = Math.cos(Math.PI / 6)
const round = (n) => Math.round(n * 10) / 10

export const iso = (x, y, z = 0) => [(x - y) * COS, (x + y) / 2 - z]
export const at = (x, y, z = 0) => {
  const p = iso(x, y, z)
  return `translate(${round(p[0])} ${round(p[1])})`
}
export const line = (points, close = false) => 'M' + points.map((p) => `${round(p[0])} ${round(p[1])}`).join('L') + (close ? 'Z' : '')
export const poly = (points) => line(points, true)

export const shape = (d, f = 'face', w = 1) => ({ d, f, w })
export const stroke = (points, w = 1) => shape(line(points), 'none', w)

// The smallest convex outline around some points: the silhouette of a round solid.
function hull(points) {
  const p = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1])
  const turn = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])
  const half = (list) => {
    const out = []
    for (const q of list) {
      while (out.length > 1 && turn(out[out.length - 2], out[out.length - 1], q) <= 0) out.pop()
      out.push(q)
    }
    return out.slice(0, -1)
  }
  return [...half(p), ...half(p.reverse())]
}

// A circle facing along one axis: 'x', 'y' or 'z'.
export function ring([x, y, z], axis, r, n = 28) {
  return Array.from({ length: n }, (_, i) => spoke([x, y, z], axis, r, (i / n) * 360))
}
// One point on that circle, by angle in degrees.
export function spoke([x, y, z], axis, r, deg) {
  const a = (deg * Math.PI) / 180
  const u = Math.cos(a) * r
  const v = Math.sin(a) * r
  return axis === 'z' ? iso(x + u, y + v, z) : axis === 'x' ? iso(x, y + u, z + v) : iso(x + u, y, z + v)
}

// A block: top, front (the side turned to the lower left) and right side, inside one heavy outline.
export function box(x, y, z, w, d, h, { f = 'face', side = 'side', weight = 2 } = {}) {
  const top = poly([iso(x, y, z + h), iso(x + w, y, z + h), iso(x + w, y + d, z + h), iso(x, y + d, z + h)])
  const front = poly([iso(x, y + d, z), iso(x + w, y + d, z), iso(x + w, y + d, z + h), iso(x, y + d, z + h)])
  const right = poly([iso(x + w, y, z), iso(x + w, y + d, z), iso(x + w, y + d, z + h), iso(x + w, y, z + h)])
  return [shape(top, f), shape(front, f), shape(right, side), outline(x, y, z, w, d, h, weight)]
}
export function outline(x, y, z, w, d, h, weight = 2) {
  return shape(poly([iso(x, y + d, z), iso(x + w, y + d, z), iso(x + w, y, z), iso(x + w, y, z + h), iso(x, y, z + h), iso(x, y + d, z + h)]), 'none', weight)
}

// A solid turned on a lathe along any axis: sections [from, radius, to, radius], far end first.
export function turned([x, y, z], axis, sections, { f = 'face', weight = 2 } = {}) {
  const on = (t) => (axis === 'z' ? [x, y, z + t] : axis === 'x' ? [x + t, y, z] : [x, y + t, z])
  return sections.flatMap(([a, ra, b, rb]) => [shape(poly(hull([...ring(on(a), axis, ra), ...ring(on(b), axis, rb)])), f, weight), shape(poly(ring(on(b), axis, rb)), f, 1)])
}

// An upright pot, vase or bowl: a profile of [radius, height] from the bottom up, drawn as one smooth outline.
export function pot([x, y, z], profile, { f = 'face', open = true, weight = 2 } = {}) {
  const [cx, cy] = iso(x, y, z)
  const rx = (r) => r * 1.2247
  const ry = (r) => r * 0.7071
  const [r0, h0] = profile[0]
  const [r1, h1] = profile[profile.length - 1]
  const left = profile.map(([r, h]) => `${round(cx - rx(r))} ${round(cy - h)}`)
  const right = profile.map(([r, h]) => `${round(cx + rx(r))} ${round(cy - h)}`).reverse()
  const body = `M${left.join('L')}A${round(rx(r1))} ${round(ry(r1))} 0 0 1 ${right[0]}L${right.join('L')}A${round(rx(r0))} ${round(ry(r0))} 0 0 1 ${round(cx - rx(r0))} ${round(cy - h0)}Z`
  return [shape(body, f, weight), shape(oval(cx, cy - h1, rx(r1), ry(r1)), open ? 'in' : f, 1)]
}
export const oval = (cx, cy, rx, ry = rx) => `M${round(cx - rx)} ${round(cy)}a${round(rx)} ${round(ry)} 0 1 0 ${round(rx * 2)} 0a${round(rx)} ${round(ry)} 0 1 0 ${round(-rx * 2)} 0Z`
