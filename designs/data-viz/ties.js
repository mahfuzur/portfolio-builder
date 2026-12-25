// Which chords a focus draws, and the two arcs each one joins.
import { angle, arcLength, clamp, toDegrees } from './geometry'

// Returns { key, kind, lane, ra, a0, a1, rb, b0, b1, b, room, tone }: from [a0, a1] at radius ra to [b0, b1] at rb
export function ties(m, v, g, focus) {
  const widest = g.R < 200 ? 52 : 96
  const f = focus ? m.byId[focus] : null
  if (!f) return []
  const to = (x) => angle(v, g.a, x)
  const out = []
  const around = (r, a, px) => [a - toDegrees(r, px / 2), a + toDegrees(r, px / 2)]

  if (f.ring === 'inner') {
    const { r1 } = g.inner[f.id]
    const [a0, a1] = [to(f.v0), to(f.v1)]
    // the slice is shared out: a project takes the part nearest its dot, skill areas take the parts left over
    const n = f.skills.length + f.projects.length
    const part = (a1 - a0) / n
    const free = Array.from({ length: n }, (_, i) => a0 + (i + 0.5) * part)
    const take = (a) => free.splice(free.reduce((b, x, i) => (Math.abs(x - a) < Math.abs(free[b] - a) ? i : b), 0), 1)[0]
    const ends = [
      ...f.projects.map((p) => ({ p, b: g.dots[p.id].a, slot: take(g.dots[p.id].a) })),
      ...f.skills.map((k) => ({ k, b: free[0], slot: free.shift() })),
    ]
    ends.forEach(({ k, p, b, slot }) => {
      const from = around(r1, b + clamp(slot - b, -9, 9), Math.min(arcLength(r1, part) * 0.72, k ? widest : widest * 0.6))
      if (k) {
        const l = g.lanes[k.id]
        const rb = l.r - l.width / 2
        const [b0, b1] = around(rb, b, 16)
        out.push({ key: k.id, kind: 'names', lane: k.id, ra: r1 + 1.5, a0: from[0], a1: from[1], rb, b0, b1, b, room: part, tone: k.id })
      } else {
        const d = g.dots[p.id]
        const [b0, b1] = around(d.r, b, 6)
        out.push({ key: p.id, kind: 'made', ra: r1 + 1.5, a0: from[0], a1: from[1], rb: d.r, b0, b1, b, tone: 'ink' })
      }
    })
  }

  if (f.kind === 'skill') {
    const l = g.lanes[f.id]
    const ra = l.r - l.width / 2
    const spans = f.spans.map(([p, q]) => [to(p), to(q)])
    const longest = spans.reduce((b, s) => (!b || s[1] - s[0] > b[1] - b[0] ? s : b), null)
    const node = longest ? (longest[0] + longest[1]) / 2 : 90
    for (const x of f.uses) {
      const job = x.ring === 'inner'
      const rb = job ? g.inner[x.id].r1 + 1.5 : g.dots[x.id].r
      const b = job ? (to(x.v0) + to(x.v1)) / 2 : g.dots[x.id].a
      const a = b + clamp((node - b) * 0.3, -13, 13)
      const [a0, a1] = around(ra, a, 16)
      const [b0, b1] = around(rb, b, job ? Math.min(arcLength(rb, to(x.v1) - to(x.v0)) * 0.6, widest) : 6)
      out.push({ key: x.id, kind: 'uses', lane: f.id, ra, a0, a1, rb, b0, b1, b, tone: f.id })
    }
    if (longest) out.push({ key: 'own', kind: 'own', lane: f.id, b: node, room: longest[1] - longest[0] })
  }

  if (f.kind === 'project') {
    const d = g.dots[f.id]
    for (const j of f.jobs) {
      const x = g.inner[j.id]
      const [j0, j1] = [to(j.v0), to(j.v1)]
      const half = Math.min((j1 - j0) * 0.35, toDegrees(x.r1, 46))
      const b = clamp(d.a, j0 + half, j1 - half)
      const [a0, a1] = around(d.r, d.a, 6)
      out.push({ key: j.id, kind: 'made', ra: d.r, a0, a1, rb: x.r1 + 1.5, b0: b - half, b1: b + half, b, tone: 'ink' })
    }
    const n = f.skills.length
    const spread = Math.min(30, 150 / Math.max(1, n))
    f.skills.forEach((k, i) => {
      const l = g.lanes[k.id]
      const rb = l.r - l.width / 2
      const b = d.a + (n === 1 ? 14 : (i - (n - 1) / 2) * spread)
      const [a0, a1] = around(d.r, d.a, 6)
      const [b0, b1] = around(rb, b, 40)
      out.push({ key: k.id, kind: 'names', lane: k.id, ra: d.r, a0, a1, rb, b0, b1, b, room: spread, tone: k.id })
    })
  }
  return out
}
