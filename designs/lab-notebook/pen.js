// Lines as a hand draws them. Everything is seeded, so the same line comes out the same on the server and
// in the browser, and every number is rounded before it is written.

export function hash(text) {
  let h = 2166136261
  for (const c of String(text)) h = Math.imul(h ^ c.codePointAt(0), 16777619)
  return h >>> 0
}

export function dice(seed) {
  let t = seed >>> 0
  return () => {
    t = (t + 0x6d2b79f5) | 0
    let r = Math.imul(t ^ (t >>> 15), 1 | t)
    r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296
  }
}

const f = (n) => String(Math.round(n * 100) / 100)

// a smooth path through points, and how long it is
export function through(points, closed = false) {
  const P = points
  const at = (i) => (closed ? P[(i + P.length) % P.length] : P[Math.max(0, Math.min(P.length - 1, i))])
  let d = `M${f(P[0][0])} ${f(P[0][1])}`
  let len = 0
  for (let i = 0; i < P.length - (closed ? 0 : 1); i++) {
    const [a, b, c, e] = [at(i - 1), at(i), at(i + 1), at(i + 2)]
    d += `C${f(b[0] + (c[0] - a[0]) / 6)} ${f(b[1] + (c[1] - a[1]) / 6)} ${f(c[0] - (e[0] - b[0]) / 6)} ${f(c[1] - (e[1] - b[1]) / 6)} ${f(c[0])} ${f(c[1])}`
    len += Math.hypot(c[0] - b[0], c[1] - b[1])
  }
  return { d, len }
}

// points along a straight line that wanders by `by`
export function stray(x1, y1, x2, y2, rnd, by, every) {
  const len = Math.hypot(x2 - x1, y2 - y1) || 0.01
  const n = Math.max(1, Math.round(len / every))
  const [nx, ny] = [-(y2 - y1) / len, (x2 - x1) / len]
  return Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n
    const o = (rnd() - 0.5) * 2 * by
    return [x1 + (x2 - x1) * t + nx * o, y1 + (y2 - y1) * t + ny * o]
  })
}

// one unbroken line round a box, begun near the top corner and run on past its own start
export function boxPath(w, h, seed) {
  const r = dice(seed)
  const j = (n) => (r() - 0.5) * 2 * n
  const m = 3
  const [l, t, R, b] = [m, m, w - m, h - m]
  const side = (x1, y1, x2, y2) => stray(x1, y1, x2, y2, r, 1.1, 90).slice(1, -1)
  const turn = (x, y, dx, dy, ex, ey) => [[x - dx * 7, y - dy * 7], [x - dx * 1.6 + ex * 1.6, y - dy * 1.6 + ey * 1.6], [x + ex * 7, y + ey * 7]]
  const pts = [
    [l + 9, t - 1.5],
    ...side(l + 9, t, R, t),
    ...turn(R, t + j(1.5), 1, 0, 0, 1),
    ...side(R, t, R + j(1.5), b),
    ...turn(R, b, 0, 1, -1, 0),
    ...side(R, b, l, b),
    ...turn(l, b + j(1), -1, 0, 0, -1),
    ...side(l, b, l, t),
    ...turn(l, t + 1.5, 0, -1, 1, 0),
    [l + 22, t + 2.4],
    [l + 40, t + 1.2],
  ]
  return through(pts).d
}

// a ring: a little over one turn, not quite meeting itself
export function ringPath(w, h, seed) {
  const r = dice(seed)
  const [cx, cy] = [w / 2, h / 2]
  const [rx, ry] = [w / 2 - 3, h / 2 - 3]
  const long = Math.min(4, Math.max(2, w / h / 1.6)) // the longer the ring, the squarer its ends
  const n = 26
  const pts = []
  for (let i = 0; i <= n + 3; i++) {
    const a = -2.2 + (i / n) * Math.PI * 2
    const grow = 1 - (i / n) * 0.03 + (r() - 0.5) * 0.02
    const c = Math.cos(a)
    const s = Math.sin(a)
    pts.push([cx + Math.sign(c) * Math.abs(c) ** (2 / long) * rx * grow, cy + Math.sign(s) * Math.abs(s) ** (2 / 2.4) * ry * (grow - (i > n ? 0.12 : 0))])
  }
  return through(pts).d
}

// A pad of strokes in units of one square of the paper. Each call adds a stroke in the order it is drawn.
export function pad(seed) {
  const r = dice(seed)
  const strokes = []
  const add = (pts, { closed, kind = 'ink', rest = true } = {}) => {
    const { d, len } = through(pts, closed)
    // the pen rests where a stroke stops, and leaves a little more ink there
    const end = pts[pts.length - 1]
    strokes.push({ d, len, kind, dot: kind === 'ink' && rest && !closed ? [f(end[0]), f(end[1])] : null })
  }
  const api = {
    strokes,
    line: (x1, y1, x2, y2, o = {}) => (add(stray(x1, y1, x2, y2, r, o.by ?? 0.05, 2.5), o), api),
    curve: (pts, o) => (add(pts, o), api),
    // straight sides, corner to corner, without lifting the pen
    path: (pts, o = {}) => {
      for (let i = 0; i < pts.length - 1; i++) api.line(...pts[i], ...pts[i + 1], { rest: i === pts.length - 2, ...o })
      return api
    },
    box: (x, y, w, h, o) => api.path([[x, y], [x + w, y], [x + w, y + h], [x, y + h], [x, y]], o),
    arc: (cx, cy, rx, ry, from = 0, to = 360, o = {}) => {
      const n = Math.max(4, Math.round(Math.abs(to - from) / 24))
      const pts = Array.from({ length: n + 1 }, (_, i) => {
        const a = ((from + ((to - from) * i) / n) * Math.PI) / 180
        const g = 1 + (r() - 0.5) * 0.025
        return [cx + Math.cos(a) * rx * g, cy + Math.sin(a) * ry * g]
      })
      add(pts, { rest: false, ...o })
      return api
    },
    arrow: (x1, y1, x2, y2, o) => {
      api.line(x1, y1, x2, y2, { rest: false, ...o })
      return api.head(x1, y1, x2, y2, o)
    },
    head: (x1, y1, x2, y2, o) => {
      const l = Math.hypot(x2 - x1, y2 - y1) || 1
      const [ux, uy] = [(x2 - x1) / l, (y2 - y1) / l]
      const s = 0.55
      add([[x2 - ux * s - uy * s * 0.6, y2 - uy * s + ux * s * 0.6], [x2, y2], [x2 - ux * s + uy * s * 0.6, y2 - uy * s - ux * s * 0.6]], { rest: false, ...o })
      return api
    },
    // slanting strokes that fill a box
    hatch: (x, y, w, h, gap = 0.5, o = {}) => {
      for (let t = gap; t < w + h; t += gap) {
        const a = [x + Math.max(0, t - h), y + Math.min(h, t)]
        const b = [x + Math.min(w, t), y + Math.max(0, t - w)]
        add([a, b], { rest: false, kind: 'fine', ...o })
      }
      return api
    },
  }
  return api
}
