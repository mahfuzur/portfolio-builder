// A sheet of paper that can be folded flat, in plain numbers.
// The sheet is a list of facets, bottom layer first. Each facet keeps its shape on the unfolded sheet
// and a matrix that says where it lies now. A fold cuts the facets a line crosses, mirrors the ones on
// one side of it and puts them on another layer. Every state is kept, so the sheet can be run backwards,
// and what was cut along the way is the crease pattern.

// matrices are [a, b, c, d, e, f] as in canvas and SVG: x' = ax + cy + e, y' = bx + dy + f
export const I = [1, 0, 0, 1, 0, 0]
export const mul = (m, n) => [
  m[0] * n[0] + m[2] * n[1],
  m[1] * n[0] + m[3] * n[1],
  m[0] * n[2] + m[2] * n[3],
  m[1] * n[2] + m[3] * n[3],
  m[0] * n[4] + m[2] * n[5] + m[4],
  m[1] * n[4] + m[3] * n[5] + m[5],
]
export const at = (m, [x, y]) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]]
export const det = (m) => m[0] * m[3] - m[1] * m[2]
export const inverse = (m) => {
  const k = 1 / det(m)
  return [m[3] * k, -m[1] * k, -m[2] * k, m[0] * k, (m[2] * m[5] - m[3] * m[4]) * k, (m[1] * m[4] - m[0] * m[5]) * k]
}
// the mirror image across the line through p and q
export const mirror = (p, q) => {
  const dx = q[0] - p[0]
  const dy = q[1] - p[1]
  const l = dx * dx + dy * dy
  const a = (dx * dx - dy * dy) / l
  const b = (2 * dx * dy) / l
  return [a, b, b, -a, p[0] - a * p[0] - b * p[1], p[1] - b * p[0] + a * p[1]]
}

const EPS = 1e-6
const area = (poly) => {
  let s = 0
  for (let i = 0; i < poly.length; i++) {
    const [x1, y1] = poly[i]
    const [x2, y2] = poly[(i + 1) % poly.length]
    s += x1 * y2 - x2 * y1
  }
  return s / 2
}
export const centre = (poly) => {
  const k = poly.length
  return [poly.reduce((s, p) => s + p[0], 0) / k, poly.reduce((s, p) => s + p[1], 0) / k]
}
// Cuts a shape in two along a line. The first piece is the one where the cross product with p -> q is positive.
function cut(poly, p, q) {
  const n = Math.hypot(q[0] - p[0], q[1] - p[1])
  const side = (v) => ((q[0] - p[0]) * (v[1] - p[1]) - (q[1] - p[1]) * (v[0] - p[0])) / n
  const plus = []
  const minus = []
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i]
    const b = poly[(i + 1) % poly.length]
    const sa = side(a)
    const sb = side(b)
    if (sa > -EPS) plus.push(a)
    if (sa < EPS) minus.push(a)
    if ((sa > EPS && sb < -EPS) || (sa < -EPS && sb > EPS)) {
      const t = sa / (sa - sb)
      const c = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]
      plus.push(c)
      minus.push(c)
    }
  }
  const real = (s) => (s.length > 2 && Math.abs(area(s)) > EPS ? s : null)
  return [real(plus), real(minus)]
}

export class Sheet {
  constructor(poly) {
    this.next = 1
    this.poly = new Map([[0, poly]])
    this.list = [{ id: 0, m: I }]
    this.states = []
    this.keep()
  }

  // remember how the sheet lies now
  keep() {
    this.states.push(this.list.map((l) => ({ ...l })))
    return this
  }

  split(id, parts) {
    const ids = parts.map((poly) => {
      this.poly.set(this.next, poly)
      return this.next++
    })
    this.poly.delete(id)
    const swap = (list) => list.flatMap((l) => (l.id === id ? ids.map((n) => ({ ...l, id: n })) : [l]))
    this.states = this.states.map(swap)
    this.list = swap(this.list)
    return ids
  }

  // Cuts along the line through p and q, given as the paper lies now, and returns the ids on the side
  // where the point `on` is. only(centre on the sheet, tag) narrows it to some of the paper.
  side(p, q, on, only = () => true) {
    if ((q[0] - p[0]) * (on[1] - p[1]) < (q[1] - p[1]) * (on[0] - p[0])) [p, q] = [q, p]
    const got = new Set()
    for (const { id, m, tag } of [...this.list]) {
      const back = inverse(m)
      const flip = det(m) < 0
      let [plus, minus] = cut(this.poly.get(id), at(back, p), at(back, q))
      if (flip) [plus, minus] = [minus, plus]
      if (!plus || !only(centre(plus), tag)) continue
      got.add(minus ? this.split(id, [plus, minus])[0] : id)
    }
    return got
  }

  // One simple fold: the paper on the side of the point `on` turns over the line, to the top or the bottom.
  // A tag is a name for what was moved, for a later fold to ask for.
  fold(p, q, on, { only, under = false, tag } = {}) {
    const ids = this.side(p, q, on, only)
    const r = mirror(p, q)
    const moved = this.list.filter((l) => ids.has(l.id)).map((l) => ({ id: l.id, m: mul(r, l.m), tag: tag || l.tag })).reverse()
    const rest = this.list.filter((l) => !ids.has(l.id))
    this.list = under ? [...moved, ...rest] : [...rest, ...moved]
    return this
  }

  // An inside reverse fold: the end of a two-sided flap is pushed in between its own halves.
  // back and front say which paper belongs to the lower and to the upper half.
  tuck(p, q, on, back, front) {
    const ids = this.side(p, q, on, (c) => back(c) || front(c))
    const r = mirror(p, q)
    const half = (is) =>
      this.list.filter((l) => ids.has(l.id) && is(centre(this.poly.get(l.id)))).map((l) => ({ id: l.id, m: mul(r, l.m) })).reverse()
    const inner = [...half(back), ...half(front)]
    const rest = this.list.filter((l) => !ids.has(l.id))
    const i = rest.findIndex((l) => front(centre(this.poly.get(l.id))))
    this.list = [...rest.slice(0, i), ...inner, ...rest.slice(i)]
    return this
  }

  // For folds that move several facets at once in different ways: turn(name) gives the mirrors to apply,
  // and layers the new order, bottom first.
  collapse(name, turns, layers) {
    const of = (l) => name(centre(this.poly.get(l.id)))
    const moved = this.list.map((l) => ({ id: l.id, m: (turns[of(l)] || []).reduce((m, r) => mul(r, m), l.m) }))
    this.list = moved.map((l, i) => [layers.indexOf(of(l)), i, l]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).map((x) => x[2])
    return this
  }

  // Cuts without folding, along a line given on the sheet itself.
  score(p, q, only = () => true) {
    for (const { id } of [...this.list]) {
      const poly = this.poly.get(id)
      const [a, b] = cut(poly, p, q)
      if (a && b && only(centre(poly))) this.split(id, [a, b])
    }
    return this
  }
}

const near = (a, b) => Math.abs(a[0] - b[0]) < 1e-4 && Math.abs(a[1] - b[1]) < 1e-4
const same = (m, n) => m.every((v, i) => Math.abs(v - n[i]) < 1e-5)

// Gives every facet a corner wherever a neighbour has one along its edge, so that shared edges match.
function jointed(facets) {
  const points = facets.flat()
  return facets.map((f) =>
    f.flatMap((p, i) => {
      const q = f[(i + 1) % f.length]
      const l = Math.hypot(q[0] - p[0], q[1] - p[1])
      const along = points
        .map((v) => [((v[0] - p[0]) * (q[0] - p[0]) + (v[1] - p[1]) * (q[1] - p[1])) / l, Math.abs((v[0] - p[0]) * (q[1] - p[1]) - (v[1] - p[1]) * (q[0] - p[0])) / l, v])
        .filter(([t, off]) => off < 1e-4 && t > 1e-3 && t < l - 1e-3)
        .sort((a, b) => a[0] - b[0])
        .filter(([t], k, all) => !k || t - all[k - 1][0] > 1e-4)
      return [p, ...along.map((x) => x[2])]
    })
  )
}

// Turns a folded sheet into what the page needs. `frame` maps the page's sheet (a square from 0 to 1) onto
// the coordinates the model was folded in.
export function finish(sheet, frame, views, extra = []) {
  const back = inverse(frame)
  const ids = [...sheet.poly.keys()]
  const index = new Map(ids.map((id, i) => [id, i]))
  const facets = jointed(ids.map((id) => sheet.poly.get(id).map((p) => at(back, p))))
  const states = sheet.states.map((list) => {
    const m = []
    list.forEach((l) => {
      m[index.get(l.id)] = mul(back, mul(l.m, frame))
    })
    return { order: list.map((l) => index.get(l.id)), m }
  })

  // creases: edges two facets share, where in some state they do not lie flat to each other
  const creases = []
  const shared = facets.map(() => [])
  for (let i = 0; i < facets.length; i++)
    for (let j = i + 1; j < facets.length; j++)
      for (let a = 0; a < facets[i].length; a++)
        for (let b = 0; b < facets[j].length; b++) {
          const p = facets[i][a]
          const q = facets[i][(a + 1) % facets[i].length]
          if (!near(p, facets[j][(b + 1) % facets[j].length]) || !near(q, facets[j][b])) continue
          shared[i].push([a, j])
          shared[j].push([b, i])
          const s = states.findLast((x) => !same(x.m[i], x.m[j]))
          if (!s) continue
          const over = s.order.indexOf(j) > s.order.indexOf(i)
          creases.push({ p, q, valley: over === det(s.m[i]) > 0 })
        }
  extra.forEach(([p, q]) => creases.push({ p: at(back, p), q: at(back, q), valley: true }))

  // how the camera sees each state: turned by rot, and moved and enlarged so that the model fills the scene
  states.forEach((s, i) => {
    const { rot = 0, fill = 1, max = 1 } = views[i] || views[views.length - 1]
    const r = [Math.cos(rot), Math.sin(rot), -Math.sin(rot), Math.cos(rot), 0, 0]
    const pts = facets.flatMap((f, k) => f.map((p) => at(mul(r, s.m[k]), p)))
    const xs = pts.map((p) => p[0])
    const ys = pts.map((p) => p[1])
    const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]
    const zoom = i ? Math.min(max, fill / Math.max(x1 - x0, y1 - y0)) : 1
    const [x, y] = at(inverse(r), [(x0 + x1) / 2, (y0 + y1) / 2])
    s.view = { rot, zoom, x, y }
    s.size = [(x1 - x0) * zoom, (y1 - y0) * zoom]
  })
  return { facets, states, creases, shared, steps: states.length - 1 }
}
