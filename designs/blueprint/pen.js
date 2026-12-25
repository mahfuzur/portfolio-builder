// The drafting pen: collects strokes on named layers and hands back one SVG path per layer.
// Each layer also remembers its longest stroke, which is what lets all of its lines draw themselves at once.
const r = (n) => Math.round(n * 10) / 10
const rad = (deg) => (deg * Math.PI) / 180

export function pen() {
  const layers = {}
  const put = (layer, d, len) => {
    const l = (layers[layer] ||= { d: '', n: 0 })
    l.d += d
    if (len > l.n) l.n = len
  }
  const p = {
    layers,
    poly(layer, pts, closed = false) {
      let len = 0
      const all = closed ? [...pts, pts[0]] : pts
      for (let i = 1; i < all.length; i++) len += Math.hypot(all[i][0] - all[i - 1][0], all[i][1] - all[i - 1][1])
      put(layer, 'M' + pts.map((q) => `${r(q[0])} ${r(q[1])}`).join('L') + (closed ? 'Z' : ''), len)
      return p
    },
    line: (layer, x1, y1, x2, y2) => p.poly(layer, [[x1, y1], [x2, y2]]),
    rect: (layer, x, y, w, h) => p.poly(layer, [[x, y], [x + w, y], [x + w, y + h], [x, y + h]], true),
    // angles in degrees, clockwise from three o'clock
    arc(layer, cx, cy, rr, a0, a1) {
      const big = Math.abs(a1 - a0) > 180 ? 1 : 0
      const dir = a1 > a0 ? 1 : 0
      const at = (a) => `${r(cx + rr * Math.cos(rad(a)))} ${r(cy + rr * Math.sin(rad(a)))}`
      put(layer, `M${at(a0)}A${r(rr)} ${r(rr)} 0 ${big} ${dir} ${at(a1)}`, Math.abs(rad(a1 - a0)) * rr)
      return p
    },
    circle: (layer, cx, cy, rr) => {
      put(layer, `M${r(cx + rr)} ${r(cy)}A${r(rr)} ${r(rr)} 0 1 1 ${r(cx - rr)} ${r(cy)}A${r(rr)} ${r(rr)} 0 1 1 ${r(cx + rr)} ${r(cy)}`, 2 * Math.PI * rr)
      return p
    },
    // fills a polygon with parallel lines
    hatch(layer, pts, gap = 12, deg = 45) {
      const c = Math.cos(rad(-deg))
      const s = Math.sin(rad(-deg))
      const q = pts.map(([x, y]) => [x * c - y * s, x * s + y * c])
      const ys = q.map((a) => a[1])
      for (let y = Math.ceil(Math.min(...ys) / gap) * gap + 0.01; y < Math.max(...ys); y += gap) {
        const xs = []
        q.forEach((a, i) => {
          const b = q[(i + 1) % q.length]
          if (a[1] > y !== b[1] > y) xs.push(a[0] + ((y - a[1]) / (b[1] - a[1])) * (b[0] - a[0]))
        })
        xs.sort((a, b) => a - b)
        for (let i = 0; i + 1 < xs.length; i += 2) p.line(layer, xs[i] * c + y * s, -xs[i] * s + y * c, xs[i + 1] * c + y * s, -xs[i + 1] * s + y * c)
      }
      return p
    },
    box: (layer, x, y, w, h, gap, deg) => p.hatch(layer, [[x, y], [x + w, y], [x + w, y + h], [x, y + h]], gap, deg),
    // a dimension line's end: a short slanted tick
    tick: (layer, x, y, z = 11) => p.line(layer, x - z, y + z, x + z, y - z),
  }
  return p
}

// a small repeatable source of variety, so the same résumé always gives the same sheet
export function dice(seed) {
  let a = seed * 2654435761 + 1
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
