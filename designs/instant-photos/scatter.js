// Where everything lies: a careless scatter that still leaves every caption readable.
// The same seed on the same size of table always gives the same scatter. Lengths are table pixels, angles radians.
import { random } from './scenes'

export const LIMIT = { phone: 8, tablet: 14, desktop: 14 }
const DEG = Math.PI / 180

// Which prints get a place on the table; the others wait in the pack. Taken in rounds, so each part is represented.
export function onTable(prints, limit) {
  const of = (f) => prints.filter(f)
  const jobs = of((p) => p.kind === 'job').map((j) => [j, ...of((p) => p.clip?.to === j.id)])
  const lines = [jobs, of((p) => p.kind === 'moment').map((p) => [p]), of((p) => p.kind === 'project' && !p.clip).map((p) => [p]), of((p) => p.kind === 'school').map((p) => [p])]
  const out = of((p) => p.kind === 'name')
  for (let i = 0; lines.some((l) => l[i]) && out.length < limit; i++) for (const l of lines) for (const p of l[i] || []) if (out.length < limit) out.push(p)
  return new Set(out.map((p) => p.id))
}

// A clipped print hangs from the top corner of the job in front of it and swings outwards.
export function hang(parent, child, side) {
  const a = -side * 12 * DEG
  const qx = side * child.w * 0.36
  const qy = child.h / 2 - parent.h * 0.05
  const px = side * parent.w * 0.4
  const py = -parent.h / 2 + parent.h * 0.035
  return { x: px + qx * Math.cos(a) - qy * Math.sin(a), y: py + qx * Math.sin(a) + qy * Math.cos(a), a, clip: { x: px, y: py - parent.h * 0.012, a: side * 3 * DEG } }
}

const spread = (w, h, a) => [Math.abs(w * Math.cos(a)) + Math.abs(h * Math.sin(a)), Math.abs(w * Math.sin(a)) + Math.abs(h * Math.cos(a))]
const cross = (a, b) => Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1]))

export function scatter({ W, H, mode, bodies, holds, centre, corner, seed }) {
  const r = random(seed + W * 7 + H)
  const limit = LIMIT[mode]
  const out = new Map()
  const shown = onTable(bodies, limit)
  const byId = new Map(bodies.map((b) => [b.id, b]))
  // a narrow table has no room for a job with a project on either side
  const clippedTo = (b) => (b.clip && (mode !== 'phone' || b.clip.side > 0) && shown.has(b.id) && shown.has(b.clip.to) ? byId.get(b.clip.to) : null)

  // going round the name: each job with the loose projects done there, then the rest
  const free = bodies.filter((b) => shown.has(b.id) && b.kind !== 'name' && !clippedTo(b))
  const beside = (p) => p.kind === 'project' && p.near && shown.has(p.near)
  const roots = [
    ...free.filter((b) => b.kind === 'job').flatMap((j) => [j, ...free.filter((p) => beside(p) && p.near === j.id)]),
    ...['project', 'moment', 'school'].flatMap((kind) => free.filter((b) => b.kind === kind && !beside(b))),
  ]
  const name = byId.get('me')

  // each root with the rectangles it covers, relative to its middle
  const group = (b) => {
    const a = (r() - 0.5) * 2 * (b.kind === 'name' ? 2.5 : 8.5) * DEG + (r() > 0.86 && b.kind !== 'name' ? (r() > 0.5 ? 6 : -6) * DEG : 0)
    const parts = [{ x: 0, y: 0, w: b.w, h: b.h, a: 0 }]
    for (const c of bodies) if (clippedTo(c) === b) parts.push({ ...hang(b, c, c.clip.side), w: c.w, h: c.h })
    const rects = parts.map((p) => {
      const [w, h] = spread(p.w * 0.97, p.h * 0.97, a + p.a)
      const x = p.x * Math.cos(a) - p.y * Math.sin(a)
      const y = p.x * Math.sin(a) + p.y * Math.cos(a)
      return [x - w / 2, y - h / 2, x + w / 2, y + h / 2]
    })
    return { b, a, rects, area: b.w * b.h }
  }
  const list = [name, ...roots].map(group)
  const over = list.length > 4 ? list[list.length - 1] : null // the one that has slid over the edge
  const k = list.length - 1
  // places round the name, each as wide as what will lie there
  const wide = list.map((g) => Math.sqrt(g.rects.reduce((n, q) => n + (q[2] - q[0]) * (q[3] - q[1]), 0)))
  const round = wide.slice(1).reduce((n, v) => n + v, 0) || 1
  let gone = 0
  list.forEach((g, i) => {
    if (!i) return Object.assign(g, { x: centre.x, y: centre.y, tx: centre.x, ty: centre.y })
    const turn = (-178 + ((gone + wide[i] / 2) / round) * 360 + (r() - 0.5) * 10) * DEG
    gone += wide[i]
    if (mode === 'phone') {
      // two uneven columns down the table, starting beside and under the name
      const row = Math.floor((i - 1) / 2)
      const rows = Math.max(1, Math.ceil(k / 2))
      g.tx = W * (k === 1 ? 0.62 : i % 2 ? 0.27 : 0.73)
      g.ty = centre.y + name.h * 0.62 + Math.min(((row + 0.6) / rows) * (H - centre.y - name.h * 0.62 - 40), (row + 0.5) * g.b.h * 1.25)
    } else {
      g.tx = centre.x + Math.cos(turn) * W * 0.36
      g.ty = centre.y + Math.sin(turn) * H * (mode === 'tablet' ? 0.38 : 0.33)
    }
    if (k < 3 && mode !== 'phone') {
      // one or two prints lie close by, under the corners of the first
      g.tx = centre.x + (i === 1 ? 1 : -1) * (name.w * 0.5 + g.b.w * 0.4)
      g.ty = centre.y + name.h * (i === 1 ? 0.2 : -0.1)
    }
    if (g === over) {
      g.side = mode === 'phone' ? 1 : -1
      g.tx = g.side < 0 ? g.b.w * 0.3 : W - g.b.w * 0.4
      if (mode !== 'phone') g.ty = centre.y + H * 0.08
    }
    g.x = g.tx
    g.y = g.ty
  })

  const box = (g, i) => g.rects[i].map((v, j) => v + (j % 2 ? g.y : g.x))
  const cost = (g) => {
    let c = (((g.x - g.tx) / W) ** 2 + ((g.y - g.ty) / H) ** 2) * 9
    for (let i = 0; i < g.rects.length; i++) {
      const q = box(g, i)
      const size = (q[2] - q[0]) * (q[3] - q[1])
      const inside = cross(q, [0, 0, W, H])
      const out = 1 - inside / size
      if (g !== over) c += out > 0.015 ? 0.6 + out * 44 : 0
      else c += Math.abs(out - (mode === 'phone' ? 0.08 : 0.17)) * 40 + (q[1] < 0 || q[3] > H ? 3 : 0)
      for (const h of holds) c += (cross(q, h) / size) * 34
      for (const o of list) {
        if (o === g) continue
        for (let j = 0; j < o.rects.length; j++) {
          const p = box(o, j)
          const share = cross(q, p) / Math.min(size, (p[2] - p[0]) * (p[3] - p[1]))
          if (!share) continue
          c += Math.max(0, share - 0.09) * 4 + share * share * 15
          // the higher of two prints on the table lies over the other; the name lies over all
          const top = g.b.kind === 'name' || (o.b.kind !== 'name' && g.y < o.y)
          const low = top ? p : q
          const cap = [low[0], low[3] - (low[3] - low[1]) * 0.27, low[2], low[3]]
          const hidden = cross(top ? q : p, cap) / ((cap[2] - cap[0]) * (cap[3] - cap[1]))
          c += hidden * 12 + (hidden > 0.03 ? 0.7 : 0)
        }
      }
    }
    return c
  }
  const steps = 1500 * k
  for (let s = 0; s < steps; s++) {
    const g = list[1 + Math.floor(r() * k)]
    const heat = 1 - s / steps
    const before = cost(g)
    const x = g.x
    const y = g.y
    const far = r() < 0.12 * heat
    g.x = far ? r() * W : x + (r() - 0.5) * W * 0.24 * (heat + 0.04)
    g.y = far ? r() * H : y + (r() - 0.5) * H * 0.24 * (heat + 0.04)
    if (cost(g) > before + 0.05 * heat * r()) {
      g.x = x
      g.y = y
    }
  }

  // lower on the table lies lower in the scatter, the name on top
  const stack = [...list.slice(1)].sort((a, b) => b.y - a.y).concat(list[0])
  const under = bodies.length - shown.size
  stack.forEach((g, i) => out.set(g.b.id, { x: g.x, y: g.y, a: g.a, z: under + i + 1 }))
  for (const b of bodies) {
    const p = clippedTo(b)
    if (p) out.set(b.id, { on: p.id, z: out.get(p.id).z })
  }
  // everything else, squared off in the corner
  const rest = bodies.filter((b) => !out.has(b.id))
  rest.forEach((b, i) => {
    const deep = rest.length - 1 - i // 0 is at the bottom of the pack
    const lift = Math.min(deep, 14) * 0.8
    out.set(b.id, { x: corner.x - lift * 0.7, y: corner.y - lift, a: corner.a + (r() - 0.5) * 1.6 * DEG, z: i + 1, pack: i })
  })
  return { at: out, pack: rest.length }
}
