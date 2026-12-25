// Lays the whole sky out on one flat sheet: the dotted path of the years, the person under the middle of it, the jobs
// along it, the projects above and below, and the hazy band of skills across the foot.
import { hits, join, layCluster, layFigure, layPerson, letter, lineInBox, move, put } from './figure'
import { timeOf } from './model'
import { rng } from './seed'

// sizes that belong to each screen, in CSS pixels
const KINDS = {
  desktop: { span: 330, tall: 0.72, half: 300, star: 1, label: 17.5, labelMax: 168, name: 23, nameMax: 420, person: 62, personLeast: 42, personMax: 700, personRows: 2, sentence: 23, sentenceMax: 500, round: 66, first: -8, tuck: 1, under: 30, sway: 24, gap: 110, pad: 46, drop: 74, wide: 1.5, clusterMax: 220, rise: 230, step: 200, edge: [230, 180], mx: 1.7, my: 1.35 },
  tablet: { span: 300, tall: 0.8, half: 260, star: 1, label: 17, labelMax: 156, name: 21, nameMax: 380, person: 50, personLeast: 34, personMax: 540, personRows: 2, sentence: 22, sentenceMax: 430, round: 46, first: -8, tuck: 1, under: 30, sway: 16, gap: 90, pad: 42, drop: 84, wide: 1.25, clusterMax: 210, rise: 200, step: 190, edge: [170, 270], mx: 1.9, my: 1.25 },
  phone: { span: 222, tall: 0.95, half: 172, star: 0.92, label: 16, labelMax: 124, name: 17.5, nameMax: 300, person: 36, personLeast: 25, personMax: 288, personRows: 3, sentence: 18.5, sentenceMax: 286, round: 24, first: -84, tuck: 1.12, under: 48, sway: 5, gap: 64, pad: 30, drop: 66, wide: 0.95, clusterMax: 190, rise: 150, step: 150, edge: [90, 210], mx: 2.2, my: 1.35 },
}

export function layChart({ m, kind, view, now, measure, withKey }) {
  const k = { ...KINDS[kind] }
  k.half = Math.min(k.half, view.w / 2 - 12)
  k.half2 = Math.min(560, view.w / 2 - (kind === 'phone' ? 20 : 34)) // how far the stars round the name may stand out
  k.personMax = Math.min(k.personMax, view.w - 60)
  const laid = {}
  for (const g of m.groups) laid[g.id] = { g, ...(g.kind === 'person' ? layPerson : g.kind === 'skills' ? layCluster : layFigure)(g, k, measure) }
  const person = laid.person
  const boxes = []
  const set = (it, x, y) => {
    it.x = x
    it.y = y
    boxes.push(move(it.box, x, y))
  }

  // ---- along the path ----
  const line = [m.study, ...m.jobs].filter(Boolean).map((g) => laid[g.id])
  const half = (it) => it.box[2]
  // The path runs clear over the name, with jobs to either side. A single one stands straight above it instead.
  const split = line.length > 1 ? Math.ceil(line.length / 2) : 0
  let x = 0
  let cx = 0
  line.forEach((it, i) => {
    if (split && i === split) {
      x += k.gap * 0.7
      cx = x + half(person)
      x += half(person) * 2 + k.gap * 0.7
    } else if (i) x += k.gap
    it.px = x + half(it)
    x += half(it) * 2
  })
  if (!split) cx = line.length ? line[0].px : 0
  const span = Math.max(cx, x - cx, view.w * 0.6)
  const arc = Math.min(k.rise, span * 0.16)
  const pathY = (px) => {
    const u = (px - cx) / span
    return arc * u * u * (u < 0 ? 1 : 0.55) + 14 * Math.sin(u * 5.2)
  }
  const jig = rng(m.person.name)
  for (const it of line) set(it, it.px, pathY(it.px) + (split ? (jig() - 0.5) * 50 : 0))
  const above = split || !line.length ? pathY(cx) : line[0].y + line[0].box[3]
  set(person, cx, above + (line.length ? k.drop : 0) - person.box[1])

  // ---- the hazy band ----
  const clusters = m.clusters.map((g) => laid[g.id])
  let band = null
  if (clusters.length) {
    const tallest = Math.max(...clusters.map((c) => c.box[3]))
    const by = person.y + person.box[3] + tallest * 0.8 + 34
    const lift = Math.min(k.rise * 1.1, span * 0.14)
    band = { half: Math.max(k.step * 0.78, tallest * 0.95), y: (px) => {
      const u = (px - cx) / span
      return by + (u < 0 ? 0.42 * u * u : -0.9 * u * u) * lift + 26 * Math.sin(u * 4.1)
    } }
    const widest = Math.max(...clusters.map((c) => half(c)))
    const pitch = Math.max(widest * 2 + k.gap, Math.min((span * 1.75) / clusters.length, view.w * 0.8))
    clusters.forEach((c, i) => {
      const tx = cx + (i - (clusters.length - 1) / 2) * pitch
      const spot = seek(c.box, [[tx, band.y(tx)]], { k, boxes, cost: (px, py) => Math.abs(py - band.y(px)) * 2.4 })
      set(c, spot[0], spot[1])
    })
  }

  // ---- projects, near the job they came from ----
  const tallest = Math.max(0, ...m.projects.map((g) => laid[g.id].box[3]))
  const roof = Math.min(...boxes.map((b) => b[1])) - tallest * 2 - k.pad
  const floor = Math.max(...boxes.map((b) => b[3]))
  let side = 0
  const free = m.projects.filter((g) => !g.tie)
  m.projects.forEach((g) => {
    const it = laid[g.id]
    const from = g.tie ? laid[g.tie] : null
    const n = free.indexOf(g)
    const tx = from ? from.x : cx + ((n + 0.5) / free.length - 0.5) * 2 * span * 0.92
    const y0 = from ? from.y : pathY(tx)
    const reach = (from ? half({ box: [0, 0, from.box[3]] }) : k.span * 0.5) + it.box[3] + k.pad
    const up = side++ % 2 === 0
    const spot = seek(it.box, [[tx, y0 - reach, up ? 0 : 90], [tx, y0 + reach, up ? 90 : 0]], { k, boxes, cost: (px, py) => Math.max(0, roof - (py + it.box[1])) * 3 + Math.max(0, py + it.box[3] - floor) * 3 })
    set(it, spot[0], spot[1])
  })

  // ---- the sheet itself ----
  let all = join(boxes)
  const key = withKey ? layKey(m, k, measure) : null
  if (key) {
    const spot = seek(key.box, [[all[0] + key.box[2] - 30, all[3] - key.box[3] + 30]], { k, boxes, cost: () => 0 })
    key.x = spot[0]
    key.y = spot[1]
    all = join([all, move(key.box, key.x, key.y)])
  }
  const pad = (lo, hi, want) => {
    const more = Math.max(0, want - (hi - lo)) / 2
    return [lo - more, hi + more]
  }
  const [l, r] = pad(Math.min(all[0] - k.edge[0], cx - view.w * 0.56), Math.max(all[2] + k.edge[0], cx + view.w * 0.56), view.w * k.mx)
  const [t, b] = pad(Math.min(all[1] - k.edge[1], person.y - view.h * 0.5), Math.max(all[3] + k.edge[1], person.y + view.h * 0.56), view.h * k.my)
  const W = r - l
  const H = b - t

  // everything is counted from the corner of the sheet; a right-to-left chart is turned over here
  const fx = (px) => (m.rtl ? r - px : px - l)
  const flip = (b2) => (m.rtl ? [-b2[2], b2[1], -b2[0], b2[3]] : b2)
  const turn = (b2) => b2 && (m.rtl ? { ...b2, x: -b2.x, align: b2.align === 'left' ? 'right' : b2.align === 'right' ? 'left' : b2.align, box: flip(b2.box) } : b2)
  const groups = m.groups.map((g) => {
    const it = laid[g.id]
    return {
      g,
      id: g.id,
      kind: g.kind,
      x: fx(it.x),
      y: it.y - t,
      box: flip(it.box),
      text: it.text && flip(it.text),
      stars: it.stars.map((s, i) => ({ ...s, x: m.rtl ? -s.x : s.x, label: turn(s.label), data: g.stars[i] })),
      name: turn(it.name),
      sub: turn(it.sub),
      line: turn(it.line),
      loop: it.loop && it.loop.map((p) => ({ x: m.rtl ? -p.x : p.x, y: p.y })),
    }
  })
  const by = Object.fromEntries(groups.map((g) => [g.id, g]))

  // ties: from a star of the job to one of the project, the shortest way that keeps off the lettering
  const letters = groups.flatMap((g) => [g.name, g.sub, g.line, ...g.stars.map((s) => s.label)].filter(Boolean).map((q) => Object.assign(move(q.box, g.x, g.y), { id: g.id, always: g.kind === 'person' || g.kind === 'skills' })))
  const ties = m.projects.filter((g) => g.tie).map((g) => {
    const p = by[g.id]
    const j = by[g.tie]
    const near = letters.filter((q) => [p, j].some((it) => hits(q, move(it.box, it.x, it.y))))
    let best = null
    for (const a of p.stars) for (const s of j.stars) {
      const from = { x: j.x + s.x, y: j.y + s.y, r: s.r }
      const to = { x: p.x + a.x, y: p.y + a.y, r: a.r }
      const d = Math.hypot(to.x - from.x, to.y - from.y) + near.reduce((n, q) => n + (lineInBox(from, to, q) > 2 ? 400 : 0), 0)
      if (!best || d < best.d) best = { d, a: from, b: to }
    }
    return { id: g.id, ...best }
  })

  // the dots of the path, from one edge of the sheet to the other, with a gap wherever there is lettering
  const marks = groups.flatMap((g) => g.stars.map((s) => [g.x + s.x - s.r, g.y + s.y - s.r, g.x + s.x + s.r, g.y + s.y + s.r]))
  const clear = (box, gap) => !letters.some((q) => hits(q, box, gap)) && !marks.some((q) => hits(q, box, gap))
  const onSheet = (px) => ({ x: fx(px), y: pathY(px) - t })
  const dots = []
  for (let px = l + 30, last = null; px < r - 24; px += 1) {
    const p = onSheet(px)
    if (last && Math.hypot(p.x - last.x, p.y - last.y) < 11) continue
    last = p
    // under lettering that is not there yet the path runs on, and makes room when the pen arrives
    const spot = [p.x, p.y, p.x, p.y]
    const under = letters.find((q) => hits(q, spot, 5))
    if (under?.always || marks.some((q) => hits(q, spot, 5))) continue
    dots.push(under ? { ...p, under: under.id } : p)
  }

  // the first of January of each year, where the dates of the jobs put it
  const years = []
  const knots = []
  line.forEach((it, i) => {
    const g = it.g
    const from = g.start && timeOf(g.start)
    if (from && (!knots.length || from > knots[knots.length - 1][0])) knots.push([from, it.x + it.box[0] - k.gap * 0.4])
    if (i === line.length - 1 && knots.length) {
      const end = g.end ? timeOf(g.end) + (g.end.length === 4 ? 1 : 0) : now
      if (end > knots[knots.length - 1][0]) knots.push([end, it.x + it.box[2] + k.gap * 0.3])
    }
  })
  if (knots.length > 1) {
    // a year is not printed where a constellation's line will run through it
    const lines = line.flatMap((it) => by[it.g.id].stars.slice(1).map((q, i) => [by[it.g.id].stars[i], q].map((e) => ({ x: e.x + by[it.g.id].x, y: e.y + by[it.g.id].y }))))
    const open = (box) => clear(box, 4) && !lines.some(([a, b2]) => lineInBox(a, b2, box))
    const [a, z] = [knots[0], knots[knots.length - 1]]
    const per = (z[1] - a[1]) / (z[0] - a[0])
    const every = [1, 2, 5, 10].find((n) => n * per > 74) || 20
    for (let y = Math.ceil(a[0]); y <= z[0]; y++) {
      const n = knots.findIndex((q) => q[0] >= y)
      const [p, q] = [knots[Math.max(0, n - 1)], knots[Math.max(1, n)]]
      const px = p[1] + ((y - p[0]) / (q[0] - p[0])) * (q[1] - p[1])
      const at = onSheet(px)
      const tick = { x: at.x, y: at.y, year: String(y) }
      const prev = years.findLast((v) => v.side)
      if (y % every === 0 && (!prev || Math.abs(prev.x - at.x) > 56)) {
        tick.side = [-1, 1].find((d) => open([at.x - 20, at.y + (d < 0 ? -32 : 10), at.x + 20, at.y + (d < 0 ? -8 : 34)])) || 0
      }
      if (tick.side || clear([at.x - 2, at.y - 8, at.x + 2, at.y + 8], 3)) years.push(tick)
    }
  }

  // ---- what is only sky: a scatter of the smallest dots, and the grain of the band ----
  const rand = rng(`${m.person.name}|dust`)
  const dust = []
  for (let i = 0, n = Math.round((W * H) / (kind === 'phone' ? 9000 : 13000)); i < n; i++) {
    const p = { x: rand() * W, y: rand() * H, r: 0.7 + rand() ** 3 * 1.7 }
    if (clear([p.x, p.y, p.x, p.y], 6)) dust.push(p)
  }
  const haze = band && { y: (sx) => band.y(m.rtl ? r - sx : sx + l) - t, half: band.half }
  if (haze) grain(haze, W, H, letters, rand)

  const pole = { x: W / 2 + W * 0.07 * (m.rtl ? -1 : 1), y: H + Math.max(W * 0.6, H * 1.1) }
  const mids = groups.map((g) => [g.x, g.y, g.x, g.y])
  return {
    kind,
    k,
    W,
    H,
    groups,
    by,
    ties,
    dots,
    years,
    dust,
    haze,
    pole,
    limits: join(key ? [...mids, [fx(key.x), key.y - t, fx(key.x), key.y - t]] : mids),
    key: key && { ...key, x: fx(key.x), y: key.y - t, rtl: m.rtl },
    rtl: m.rtl,
  }
}

// The free place that costs least, looking outward from one or two wished-for ones.
function seek(box, wishes, { k, boxes, cost }) {
  const step = 26
  for (let reach = 420; reach < 9000; reach *= 1.7) {
    let best = null
    for (const [tx, ty, bias = 0] of wishes) {
      for (let dx = -reach; dx <= reach; dx += step) {
        for (let dy = -reach; dy <= reach; dy += step) {
          const c = Math.hypot(dx, dy * 1.25) + bias + cost(tx + dx, ty + dy)
          if (best && c >= best[2]) continue
          const b = move(box, tx + dx, ty + dy)
          if (boxes.some((q) => hits(b, q, k.pad))) continue
          best = [tx + dx, ty + dy, c]
        }
      }
    }
    if (best) return best
  }
  return wishes[0]
}

// Stipple, as an engraver would lay it: thick along the middle of the band, thinning to nothing at its edges.
function grain(haze, W, H, letters, rand) {
  const col = 256
  haze.col = col
  haze.cells = []
  for (let c = 0; c * col < W; c++) {
    const pts = []
    const near = letters.filter((b) => b[0] < (c + 1) * col + 8 && b[2] > c * col - 8)
    for (let i = 0, n = haze.half * 3.2; i < n; i++) {
      const x = (c + rand()) * col
      const g = (rand() + rand() + rand() - 1.5) / 1.5
      // the band is broken by darker lanes
      const lane = Math.sin(x * 0.0061 + g * 2.2) * Math.sin(x * 0.0023 + 1.7)
      if (lane > 0.35 && rand() < lane) continue
      const y = haze.y(x) + g * haze.half * 1.25
      if (y < 24 || y > H - 24 || x > W - 24 || x < 24 || near.some((b) => x > b[0] - 5 && x < b[2] + 5 && y > b[1] - 2 && y < b[3] + 2)) continue
      pts.push(x, y, 0.7 + rand() * 0.8)
    }
    haze.cells.push(pts)
  }
}

// ---- the key: what each size of star stands for, naming only what is on this chart ----
function layKey(m, k, measure) {
  const has = (f) => m.groups.some((g) => g.stars.some((s) => f(g, s)))
  const rows = [
    ['glory', 'The person', true],
    ['six', 'A role or a course of study', m.jobs.length > 0 && m.study],
    ['six', 'A role', m.jobs.length > 0 && !m.study],
    ['six', 'A course of study', !m.jobs.length && m.study],
    ['six3', 'A project', m.projects.length > 0],
    ['four3', 'Something that was done', has((g, s) => s.text && g.kind !== 'person')],
    ['four1', 'A skill or a subject', m.clusters.length > 0 || has((g, s) => s.keyword)],
    ['four2', 'The year it ended', has((g, s) => s.mark === 'four' && s.size === 2 && (g.kind === 'job' || g.kind === 'project' || g.kind === 'study') && !s.text)],
    ['ring', 'Still going on', has((g, s) => s.mark === 'ring')],
  ].filter((q) => q[2])
  if (rows.length < 3) return null
  const size = k.label
  const lh = size * 1.72
  const texts = rows.map(([mark, t]) => ({ mark, block: letter(t, { font: 'note', size, max: 240, rows: 1 }, measure) }))
  const w = Math.max(...texts.map((q) => q.block.w)) + 92
  const h = rows.length * lh + 74
  const title = letter('Magnitudes', { font: 'caps', size: k.name * 0.68, max: 260, track: 0.24, rows: 1, upper: true }, measure)
  const head = put(title, -title.w / 2, 0, 'center')
  return { w, h, lh, rows: texts, head, size, box: [-w / 2, -h / 2, w / 2, h / 2] }
}
