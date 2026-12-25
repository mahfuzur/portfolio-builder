// The bowl, seen from straight above, cut into shards. The cracks are made first, each one once, and a shard is
// whatever they enclose: so two neighbours always share the very same line, and the gold has one line to follow.
// Units: the rim is 500 from the middle. Angles are degrees clockwise from the top.

export const RIM = 500
export const FOOT = 185
const INNER = 292 // outer edge of the shards beside the foot
export const BAND = [350, 424]

// a small repeatable random source: the same résumé always gives the same bowl
export function dice(text) {
  let h = 2166136261
  for (const c of String(text)) h = Math.imul(h ^ c.codePointAt(0), 16777619)
  return () => {
    h = (h + 0x6d2b79f5) | 0
    let t = Math.imul(h ^ (h >>> 15), 1 | h)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const rad = (d) => (d * Math.PI) / 180
const round = (n) => Math.round(n * 10) / 10
const mod = (a) => ((a % 360) + 360) % 360

export function inside(loops, x, y) {
  let hit = false
  for (const pts of loops)
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const [xi, yi] = pts[i]
      const [xj, yj] = pts[j]
      if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) hit = !hit
    }
  return hit
}

const signedArea = (pts) => {
  let a = 0
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) a += pts[j][0] * pts[i][1] - pts[i][0] * pts[j][1]
  return a / 2
}
function middle(pts) {
  let x = 0
  let y = 0
  const a = signedArea(pts) || 1
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const c = pts[j][0] * pts[i][1] - pts[i][0] * pts[j][1]
    x += (pts[j][0] + pts[i][0]) * c
    y += (pts[j][1] + pts[i][1]) * c
  }
  return [x / (6 * a), y / (6 * a)]
}

export const pathOf = (loops) => loops.map((l) => `M${l.map((p) => p.join(' ')).join('L')}Z`).join('')

export function cut(m) {
  const rnd = dice(`${m.name}/${m.periods.length}/${m.chips.length}`)
  const flip = m.rtl ? -1 : 1
  const P = (r, a) => [round(flip * r * Math.sin(rad(a))), round(-r * Math.cos(rad(a)))]

  // a ring that is nearly round, with small steps in it where the clay gave
  const ring = (r, slow, fast) => {
    const [p1, p2] = [rnd() * 6.3, rnd() * 6.3]
    const steps = Array.from({ length: 61 }, () => (rnd() - 0.5) * 2 * fast)
    return (a) => {
      const t = mod(a) / 6
      const i = Math.floor(t) % 60
      const f = t - Math.floor(t)
      const noise = steps[i] * (1 - f) + steps[(i + 1) % 60] * f
      return r + slow * (0.6 * Math.sin(2 * rad(a) + p1) + 0.4 * Math.sin(5 * rad(a) + p2)) + noise
    }
  }
  const foot = ring(FOOT, 5, 2.6)
  const inner = ring(INNER, 11, 5)
  const rim = ring(RIM, 1.6, 0.3)

  // ---- who is where
  const outers = m.jobs.length || m.more ? [...m.jobs, m.more].filter(Boolean) : m.courses
  const beside = outers === m.courses ? [] : m.courses
  const n = outers.length
  const chipsOf = (id) => m.chips.filter((c) => c.into === id)

  const weight = outers.map((o) => {
    if (o.kind !== 'more') return 0.88 + rnd() * 0.24
    return Math.min(m.jobs.length / 2 + 0.6, 5, Math.max(0.6, chipsOf('more').length * 0.45))
  })
  const total = weight.reduce((a, b) => a + b, 0) || 1
  const at = [] // where crack i meets the rim: it runs before shard i
  let sum = 0
  outers.forEach((_, i) => {
    at.push((sum / total) * 360)
    sum += weight[i]
  })
  at.push(360)
  const width = (i) => at[i + 1] - at[i]
  // where it starts, further in: a little round from there, so that the cracks do not all aim at the middle
  const from = at.map((a, i) => (i === 0 || i === n ? a : a + (rnd() - 0.5) * 0.5 * Math.min(width(i - 1), width(i), 60)))

  // ---- the shards beside the foot lie just before the crack of the job that came next
  const zones = [] // { start, end, ids }
  const groups = new Map()
  beside.forEach((c) => {
    const next = m.periods.slice(m.periods.indexOf(c) + 1).find((p) => p.kind === 'job')
    const k = next ? outers.indexOf(next) || n : 'last'
    groups.set(k, [...(groups.get(k) || []), c])
  })
  const each = (count) => [0, 66, 52, 46][count] || 40
  for (const [k, list] of groups) {
    if (k === n || k === 'last') continue
    const room = (from[k] - from[k - 1]) * 0.76
    const w = Math.min(each(list.length) * list.length, room)
    zones.push({ start: from[k] - w, end: from[k], ids: list.map((c) => c.id) })
  }
  const late = groups.get('last') || []
  const early = groups.get(n) || []
  if (late.length + early.length) {
    const floor = Math.max(0, ...zones.map((z) => z.end)) + 5
    const list = [...late, ...early]
    // a course after the last job has to reach that job
    const room = Math.min(360 - floor, n === 1 ? 300 : late.length ? Math.max(360 - from[n - 1] - 6, 15 * list.length) : 300)
    const w = Math.min(each(list.length) * list.length, room)
    zones.push({ start: 360 - w, end: 360, ids: list.map((c) => c.id) })
  }
  // no crack may come down right beside the corner of such a shard
  for (const z of zones)
    for (let i = 1; i < n; i++) {
      const gap = Math.min(8, 0.3 * Math.min(width(i - 1), width(i)))
      if (Math.abs(from[i] - z.start) < gap && from[i] !== z.end) from[i] = z.start + (from[i] < z.start ? -gap : gap)
    }

  const zoneAt = (a) => zones.find((z) => a > z.start && a < z.end)
  const outerAt = (a) => {
    let i = 0
    while (i < n - 1 && a > from[i + 1]) i++
    return outers[i].id
  }

  // ---- the cracks
  const edges = []
  const add = (pts, a, b, kind, more = {}) => a !== b && edges.push({ id: `e${edges.length}`, pts, a, b, kind, ...more })

  const crack = (r0, a0, r1, a1, amp) => {
    const knots = [0, 0.24 + rnd() * 0.12, 0.5 + rnd() * 0.12, 0.76 + rnd() * 0.1, 1]
    const sign = rnd() < 0.5 ? -1 : 1
    const off = [0, sign * (0.35 + rnd() * 0.65) * amp, -sign * (rnd() * 0.8) * amp, sign * (rnd() - 0.3) * amp, 0]
    const steps = Math.max(3, Math.ceil(Math.abs(r1 - r0) / 8))
    return Array.from({ length: steps + 1 }, (_, i) => {
      const t = i / steps
      let k = 0
      while (k < 3 && t > knots[k + 1]) k++
      const f = (t - knots[k]) / (knots[k + 1] - knots[k])
      const o = off[k] + (off[k + 1] - off[k]) * f + (i && i < steps ? (rnd() - 0.5) * 3 : 0)
      const r = r0 + (r1 - r0) * t
      return P(r, a0 + (a1 - a0) * t + (o / r) * 57.3)
    })
  }
  const arc = (fn, a0, a1) => {
    const steps = Math.max(2, Math.ceil((a1 - a0) / 2.4))
    return Array.from({ length: steps + 1 }, (_, i) => P(fn(a0 + ((a1 - a0) * i) / steps), a0 + ((a1 - a0) * i) / steps))
  }
  // runs once round a ring, from node to node
  const round360 = (fn, nodes, sides, kind) => {
    const list = [...new Set(nodes.map(mod))].sort((a, b) => a - b)
    if (!list.length) list.push(0)
    list.forEach((a, i) => {
      const b = i + 1 < list.length ? list[i + 1] : list[0] + 360
      add(arc(fn, a, b), ...sides(mod((a + b) / 2)), kind, { arc: true })
    })
  }

  const chips = []
  if (n) {
    const footNodes = []
    const rimNodes = []
    // between two large shards, from the foot (or from the shard that lies there) to the rim
    for (let i = 1; i <= n; i++) {
      if (n === 1) break
      const a = from[i]
      const over = zones.some((z) => a > z.start + 0.01 && a <= z.end + 0.01)
      const r0 = over ? inner(a) : foot(a)
      if (!over) footNodes.push(a)
      rimNodes.push(at[i])
      const w = Math.min(width(i - 1), width(i % n))
      add(crack(r0, a, rim(at[i]), at[i], Math.min(30, w * 1.5)), outers[i - 1].id, outers[i % n].id, 'large', { angle: at[i] })
    }
    for (const z of zones) {
      const w = (z.end - z.start) / z.ids.length
      for (let i = 0; i <= z.ids.length; i++) {
        const a = z.start + w * i
        const left = i ? z.ids[i - 1] : outerAt(a - 0.01)
        const right = i < z.ids.length ? z.ids[i] : outerAt((a + 0.01) % 360)
        footNodes.push(a)
        add(crack(foot(a), a, inner(a), a, Math.min(13, w * 0.5)), left, right, 'small')
      }
      // over the top of them
      const cuts = [...Array(z.ids.length + 1).keys()].map((i) => z.start + w * i)
      for (let i = 1; i <= n && n > 1; i++) if (from[i] > z.start && from[i] < z.end - 0.01) cuts.push(from[i])
      cuts.sort((a, b) => a - b)
      for (let i = 1; i < cuts.length; i++) {
        const mid = (cuts[i - 1] + cuts[i]) / 2
        add(arc(inner, cuts[i - 1], cuts[i]), z.ids[Math.min(z.ids.length - 1, Math.floor((mid - z.start) / w))], outerAt(mid), 'small', { arc: true })
      }
    }

    // ---- chips out of the rim, each in the edge of its own shard
    outers.forEach((o, i) => {
      const mine = chipsOf(o.id)
      if (!mine.length) return
      const pad = Math.min(6, width(i) * 0.16)
      const free = width(i) - 2 * pad
      const fit = Math.max(1, Math.min(mine.length, Math.floor(free / 5.2)))
      const step = free / fit
      for (let k = 0; k < fit; k++) {
        const w = Math.min(15, step * (0.66 + rnd() * 0.2))
        const deep = Math.min(52, rad(w) * RIM * (0.62 + rnd() * 0.34))
        const mid = at[i] + pad + step * (k + 0.5) + (rnd() - 0.5) * (step - w) * 0.7
        const [a0, a1] = [mid - w / 2, mid + w / 2]
        const lean = (rnd() - 0.5) * 0.5
        const mineToo = k === fit - 1 ? mine.slice(k) : [mine[k]]
        const id = mineToo[0].id
        const bottom = rim(mid) - deep
        const shape = [
          [rim(a0), a0],
          [rim(a0) - deep * (0.42 + rnd() * 0.2), a0 + w * (0.08 + rnd() * 0.08)],
          [bottom, mid + w * (lean - 0.14)],
          [bottom + deep * rnd() * 0.16, mid + w * (lean + 0.14)],
          [rim(a1) - deep * (0.42 + rnd() * 0.2), a1 - w * (0.08 + rnd() * 0.08)],
          [rim(a1), a1],
        ]
        const pts = []
        shape.forEach(([r, a], s) => {
          if (s) {
            const [pr, pa] = shape[s - 1]
            for (const t of [0.34, 0.67]) pts.push(P(pr + (r - pr) * t + (rnd() - 0.5) * 2, pa + (a - pa) * t))
          }
          pts.push(P(r, a))
        })
        rimNodes.push(a0, a1)
        add(pts, id, o.id, 'chip', { arc: true })
        chips.push({ id, a0, a1, ids: mineToo.map((c) => c.id) })
      }
    })

    round360(foot, footNodes, (a) => ['foot', zoneAt(a)?.ids[Math.floor(((a - zoneAt(a).start) / (zoneAt(a).end - zoneAt(a).start)) * zoneAt(a).ids.length)] ?? outerAt(a)], 'foot')
    round360(rim, rimNodes, (a) => {
      const chip = chips.find((c) => a > c.a0 && a < c.a1)
      if (chip) return [chip.id, null]
      let i = 0
      while (i < n - 1 && a > at[i + 1]) i++
      return [outers[i].id, null]
    }, 'rim')
  }

  // ---- the shards: every edge a shard has, joined end to end
  const key = (p) => p.join()
  const shardFrom = (id) => {
    const mine = edges.filter((e) => e.a === id || e.b === id).map((e) => e.pts)
    const loops = []
    while (mine.length) {
      const loop = [...mine.pop()]
      for (;;) {
        const end = key(loop[loop.length - 1])
        if (end === key(loop[0])) break
        const i = mine.findIndex((p) => key(p[0]) === end || key(p[p.length - 1]) === end)
        if (i < 0) break
        const next = mine.splice(i, 1)[0]
        loop.push(...(key(next[0]) === end ? next : [...next].reverse()).slice(1))
      }
      if (key(loop[loop.length - 1]) === key(loop[0])) loop.pop()
      loops.push(loop)
    }
    return loops.sort((a, b) => Math.abs(signedArea(b)) - Math.abs(signedArea(a)))
  }

  const shards = {}
  const place = (item, members) => {
    const loops = shardFrom(item.id)
    if (!loops.length) return
    const c = loops.length > 1 ? [0, 0] : middle(loops[0]).map(round)
    const xs = loops[0].map((p) => p[0])
    const ys = loops[0].map((p) => p[1])
    shards[item.id] = { id: item.id, kind: item.kind, loops, c, box: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)], area: Math.abs(signedArea(loops[0])), ids: members || [item.id], hollow: loops.length > 1 }
  }
  ;[...beside, ...outers].forEach((o) => place(o))
  chips.forEach((c) => place({ id: c.id, kind: 'chip' }, c.ids))
  const shardOf = {}
  Object.values(shards).forEach((x) => x.ids.forEach((id) => (shardOf[id] = x.id)))

  // the foot, and the whole bowl
  const footLoop = n ? shardFrom('foot')[0] : arc(foot, 0, 360).slice(0, -1)
  const rimLoop = arc(rim, 0, 360).slice(0, -1)

  // ---- the seams that can be read, each on the crack its two periods share
  const taken = []
  const seams = m.seams.map((s) => {
    const mine = edges.filter((e) => (e.a === s.a && e.b === s.b) || (e.a === s.b && e.b === s.a))
    const large = mine.find((e) => e.kind === 'large')
    const best = large || mine.sort((a, b) => b.pts.length - a.pts.length)[0] || edges.find((e) => e.kind !== 'rim' && e.kind !== 'foot' && e.kind !== 'chip' && (e.a === s.b || e.b === s.b)) || edges.find((e) => e.a === s.b || e.b === s.b)
    let spot = large ? P(RIM + 16, large.angle) : best.pts[Math.floor(best.pts.length / 2)]
    if (!large) {
      // its year stands on the seam itself: in the middle, or wherever the other years leave the most room
      const own = (mine.length ? mine : [best]).flatMap((e) => e.pts.slice(2, -2))
      const free = (p) => Math.min(84, ...taken.map((q) => Math.hypot((p[0] - q[0]) * 0.7, (p[1] - q[1]) * 1.3)))
      for (const p of own) if (free(p) > free(spot) + 1) spot = p
      taken.push(spot)
    }
    return { id: s.id, a: s.a, b: s.b, edges: mine.length ? mine.map((e) => e.id) : [best.id], spot, out: large ? [flip * Math.sin(rad(large.angle)), -Math.cos(rad(large.angle))].map((v) => Math.round(v * 100) / 100) : null }
  })

  // ---- where on the glaze something can be written: the widest free part of a shard, between foot and band
  const spots = {}
  const outer = {} // and beyond the band
  outers.forEach((o, i) => {
    const [a0, a1] = [n === 1 ? 0 : from[i], n === 1 ? 360 : from[i + 1]]
    let parts = [[a0, a1]]
    zones.forEach((z) => {
      parts = parts.flatMap(([p, q]) => [[p, Math.min(q, z.start)], [Math.max(p, z.end), q]].filter(([x, y]) => y - x > 1))
    })
    const best = parts.sort((p, q) => q[1] - q[0] - p[1] + p[0])[0]
    const big = best && best[1] - best[0] > 13
    const [x, y] = big ? best : [a0, a1]
    // a single shard is written on under the foot
    const mid = n === 1 && !zones.length ? 180 : (x + y) / 2
    const half = Math.min((y - x) / 2, 75)
    outer[o.id] = { mid: (at[i] + at[i + 1]) / 2, half: width(i) / 2, r0: BAND[1] + 6, r1: RIM - 8 }
    spots[o.id] = { mid, half, r0: (big ? FOOT : INNER) + 12, r1: BAND[0] - 6 }
  })
  zones.forEach((z) => {
    const w = (z.end - z.start) / z.ids.length
    z.ids.forEach((id, i) => (spots[id] = { mid: z.start + w * (i + 0.5), half: w / 2, r0: FOOT + 10, r1: INNER - 12 }))
  })
  for (const k of Object.keys(spots)) spots[k].c = P((spots[k].r0 + spots[k].r1) / 2, spots[k].mid)

  return { edges, shards, shardOf, seams, spots, outer, footLoop, rimLoop, flip, point: P, order: m.shards.map((x) => shardOf[x.id]).filter((id, i, l) => id && l.indexOf(id) === i) }
}

// Is a point on the free part of a shard, clear of its cracks?
export function clear(spot, flip, x, y) {
  const r = Math.hypot(x, y)
  if (r < spot.r0 || r > spot.r1) return false
  const a = (Math.atan2(flip * x, -y) * 180) / Math.PI
  const d = Math.abs(((a - spot.mid + 540) % 360) - 180)
  return rad(spot.half - d) * r > 12
}
