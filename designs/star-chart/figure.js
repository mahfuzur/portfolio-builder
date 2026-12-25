// The shape of one group of stars, worked out around its own middle: where the stars stand, where their labels go,
// and where the name is lettered. A box is [left, top, right, bottom].
import { rng } from './seed'
import { caps, hasCaps, isForeign, wrap } from './text'

export const RADIUS = [0, 4.6, 6.4, 9.5, 13, 22]

const hits = (a, b, pad = 0) => a[0] < b[2] + pad && a[2] > b[0] - pad && a[1] < b[3] + pad && a[3] > b[1] - pad
export const join = (boxes) => boxes.reduce((a, b) => [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])])
const move = (b, x, y) => [b[0] + x, b[1] + y, b[2] + x, b[3] + y]
export { hits, move }

const cross = (o, a, b) => (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x)
const cuts = (a, b, c, d) => cross(a, b, c) * cross(a, b, d) < 0 && cross(c, d, a) * cross(c, d, b) < 0
function offLine(p, a, b) {
  const dx = b.x - a.x
  const dy = b.y - a.y
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy || 1)))
  return Math.hypot(p.x - a.x - dx * t, p.y - a.y - dy * t)
}
export function lineInBox(a, b, r) {
  // the part of the line that runs through the box, 0 to 1
  let t0 = 0
  let t1 = 1
  for (const [p, d, lo, hi] of [[a.x, b.x - a.x, r[0], r[2]], [a.y, b.y - a.y, r[1], r[3]]]) {
    if (!d) {
      if (p < lo || p > hi) return 0
      continue
    }
    const u = (lo - p) / d
    const v = (hi - p) / d
    t0 = Math.max(t0, Math.min(u, v))
    t1 = Math.min(t1, Math.max(u, v))
  }
  return Math.max(0, t1 - t0) * Math.hypot(b.x - a.x, b.y - a.y)
}

// ---- lettering ----
// A block of text: its lines, where the first baseline is, and which way it is set.
export function letter(text, { font: face, size, max, track = 0, lh = 1.22, rows = 2, upper = false }, measure) {
  const plain = hasCaps(text)
  const t = upper ? caps(text) : text
  const font = face === 'ital' && !plain ? 'note' : face // no made-up slant for a script that has no italic
  const gap = plain ? track * size : 0
  const width = (s) => measure(s, size, font) + [...s].length * gap - gap
  let lines = wrap(t, max, width)
  if (lines.length > rows) {
    lines = lines.slice(0, rows)
    let end = lines[rows - 1].replace(/…$/, '')
    while (end && width(`${end}…`) > max) end = [...end].slice(0, -1).join('')
    lines[rows - 1] = `${end.trim()}…`
  }
  // two lines of a label read better when they are about as long as each other
  if (lines.length === 2 && !isForeign(t)) {
    const lo = Math.max(...t.split(/\s+/).map(width), max * 0.4)
    for (let w = lo; w < max; w += 8) {
      const tight = wrap(lines.join(' '), w, width)
      if (tight.length === 2) {
        lines = tight
        break
      }
    }
  }
  const w = Math.max(...lines.map(width))
  return { lines, widths: lines.map(width), font, size, gap, lh: lh * size, w, h: lines.length * lh * size, align: 'center', x: 0, y: 0 }
}
// puts a block with its box at l, t
const put = (b, l, t, align) => ({ ...b, align, x: align === 'left' ? l : align === 'right' ? l + b.w : l + b.w / 2, y: t + b.lh * 0.5 + b.size * 0.33, box: [l, t, l + b.w, t + b.h] })
export { put }

// ---- where a label goes round its star ----
function sides(star, b) {
  const g = star.r + 7
  const { x, y } = star
  const flat = [
    ['left', x + g, y - b.h / 2, 0],
    ['right', x - g - b.w, y - b.h / 2, 1],
    ['center', x - b.w / 2, y + g, 2],
    ['center', x - b.w / 2, y - g - b.h + 2, 2],
    ['left', x + g * 0.7, y + g * 0.5, 2],
    ['left', x + g * 0.7, y - g * 0.5 - b.h, 2],
    ['right', x - g * 0.7 - b.w, y + g * 0.5, 3],
    ['right', x - g * 0.7 - b.w, y - g * 0.5 - b.h, 3],
  ]
  return flat.map(([align, l, t, cost]) => ({ b: put(b, l, t, align), cost }))
}

function settle(stars, edges, blocks, half, extra = []) {
  const taken = [...extra]
  const marks = stars.map((s) => [s.x - s.r, s.y - s.r, s.x + s.r, s.y + s.r])
  let total = 0
  const out = stars.map(() => null)
  // the stars with the most lines round them choose first
  const order = stars.map((_, i) => i).sort((a, b) => Number(b > 0 && b < stars.length - 1) - Number(a > 0 && a < stars.length - 1) || a - b)
  for (const i of order) {
    if (!blocks[i]) continue
    let best = null
    for (const { b, cost } of sides(stars[i], blocks[i])) {
      let c = cost
      for (const t of taken) if (hits(b.box, t, 4)) c += 400
      marks.forEach((m, n) => n !== i && hits(b.box, m, 3) && (c += 300))
      for (const [p, q] of edges) c += lineInBox(p, q, b.box) * 2.6
      c += (Math.max(0, -half - b.box[0]) + Math.max(0, b.box[2] - half)) * 9
      if (!best || c < best.c) best = { b, c }
    }
    if (best.c >= 300) {
      total += 260
      continue // no room: the words are in the note
    }
    total += best.c
    out[i] = best.b
    taken.push(best.b.box)
  }
  return { labels: out, cost: total, taken }
}

// ---- a run of stars, joined in order ----
function shapes(n, rand) {
  if (n === 1) return [[{ x: 0, y: 0 }]]
  const good = []
  for (let k = 0; k < 520; k++) {
    const pts = []
    for (let i = 0; i < n; i++) pts.push({ x: rand(), y: rand() })
    let cost = 0
    const near = 0.62 / Math.sqrt(n)
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) cost += Math.max(0, near - Math.hypot(pts[i].x - pts[j].x, pts[i].y - pts[j].y)) * 14
    for (let i = 0; i + 1 < n; i++) {
      const len = Math.hypot(pts[i + 1].x - pts[i].x, pts[i + 1].y - pts[i].y)
      cost += Math.max(0, len - 0.62) * (n > 3 ? 4 : 1)
      for (let j = i + 2; j + 1 < n; j++) if (cuts(pts[i], pts[i + 1], pts[j], pts[j + 1])) cost += 9
      for (let j = 0; j < n; j++) if (j !== i && j !== i + 1) cost += Math.max(0, 0.2 - offLine(pts[j], pts[i], pts[i + 1])) * 16
      if (i + 2 < n) {
        const a = Math.atan2(pts[i].y - pts[i + 1].y, pts[i].x - pts[i + 1].x) - Math.atan2(pts[i + 2].y - pts[i + 1].y, pts[i + 2].x - pts[i + 1].x)
        const open = Math.abs(Math.atan2(Math.sin(a), Math.cos(a)))
        cost += Math.max(0, 1.15 - open) * 3 + Math.max(0, open - 2.95) * 6
      }
    }
    // it reads from left to right, on the whole
    cost += Math.max(0, 0.45 - (pts[n - 1].x - pts[0].x)) * 3
    const xs = pts.map((p) => p.x)
    const ys = pts.map((p) => p.y)
    const w = Math.max(...xs) - Math.min(...xs)
    const h = Math.max(...ys) - Math.min(...ys)
    cost += Math.max(0, 0.75 - w) * 5 + Math.max(0, (n === 2 ? 0.3 : 0.62) - h) * 5
    if (n === 2) cost += Math.max(0, h - 0.6) * 6
    good.push({ cost, pts, box: [Math.min(...xs), Math.min(...ys), w || 1, h || 1] })
  }
  good.sort((a, b) => a.cost - b.cost)
  return good.slice(0, 14).map(({ pts, box }) => pts.map((p) => ({ x: (p.x - box[0]) / box[2] - 0.5, y: ((p.y - box[1]) / box[3] - 0.5) * Math.min(1, box[3] / 0.7) })))
}

export function layFigure(g, k, measure) {
  const n = g.stars.length
  const rand = rng(`${g.name}|${g.kind}|${n}`)
  const grow = [0, 0, 0.6, 0.74, 0.86, 0.94, 1, 1.06][n] * k.span * (g.kind === 'project' ? 0.84 : 1)
  const half = k.half
  const blocks = g.stars.map((s) => (s.label ? letter(s.label, { font: 'ital', size: k.label, max: k.labelMax, rows: 2, lh: 1.12 }, measure) : null))
  const name = letter(g.name, { font: 'caps', size: g.kind === 'project' ? k.name * 0.86 : k.name, max: k.nameMax, track: 0.2, rows: 3, upper: true, lh: 1.24 }, measure)
  const dated = g.kind === 'job' ? g.when : g.sub // a job's role is lettered beside its star already
  const sub = dated ? letter(dated, { font: 'ital', size: k.label, max: k.nameMax, rows: 2, lh: 1.16 }, measure) : null
  const title = { w: Math.max(name.w, sub?.w || 0), h: name.h + (sub ? sub.h + 2 : 0) }

  let best = null
  for (const pts of shapes(n, rand)) {
    const stars = pts.map((p, i) => ({ x: p.x * grow, y: p.y * grow * k.tall, r: RADIUS[g.stars[i].size] * k.star }))
    const edges = stars.slice(1).map((s, i) => [stars[i], s])
    const set = settle(stars, edges, blocks, half)
    const body = join([...stars.map((s) => [s.x - s.r, s.y - s.r, s.x + s.r, s.y + s.r]), ...set.labels.filter(Boolean).map((l) => l.box)])
    const mid = (body[0] + body[2]) / 2
    const spots = [
      [mid - title.w / 2, body[3] + 16, 0],
      [mid - title.w / 2, body[1] - 16 - title.h, 6],
      [mid - title.w / 2, body[3] - title.h * 0.5, 0],
      [body[0], body[3] - title.h * 0.6, 0],
      [body[2] - title.w, body[3] - title.h * 0.6, 0],
      [body[0], body[3] - title.h, 0],
      [body[2] - title.w, body[3] - title.h, 0],
      [body[2] - title.w, body[1], 4],
      [body[0], body[1], 4],
    ]
    for (const [l, t, c0] of spots) {
      const box = [l, t, l + title.w, t + title.h]
      let c = c0 + set.cost
      for (const b of set.taken) if (hits(box, b, 10)) c += 900
      for (const s of stars) if (hits(box, [s.x - s.r, s.y - s.r, s.x + s.r, s.y + s.r], 8)) c += 900
      for (const [p, q] of edges) c += lineInBox(p, q, [box[0] - 6, box[1] - 6, box[2] + 6, box[3] + 6]) * 8
      const all = join([body, box])
      c += (all[2] - all[0]) * 0.12 + (all[3] - all[1]) * 0.22 + Math.max(0, all[2] - all[0] - half * 2) * 3
      if (!best || c < best.c) best = { c, stars, labels: set.labels, l, t, all }
    }
  }
  const { stars, labels, l, t, all } = best
  const dx = -(all[0] + all[2]) / 2
  const dy = -(all[1] + all[3]) / 2
  const shift = (b) => b && { ...b, x: b.x + dx, y: b.y + dy, box: move(b.box, dx, dy) }
  const top = put(name, l + (title.w - name.w) / 2, t, 'center')
  const under = sub && put(sub, l + (title.w - sub.w) / 2, t + name.h + 2, 'center')
  return { stars: stars.map((s, i) => ({ ...s, x: s.x + dx, y: s.y + dy, label: shift(labels[i]) })), name: shift(top), sub: shift(under), box: move(all, dx, dy) }
}

// ---- a cluster of skills: small stars with their names, and a dotted line round the lot ----
export function layCluster(g, k, measure) {
  const rand = rng(`${g.name}|cluster`)
  const name = letter(g.name, { font: 'caps', size: k.name * 0.7, max: k.clusterMax, track: 0.22, rows: 2, upper: true, lh: 1.24 }, measure)
  const head = put(name, -name.w / 2, -name.h / 2, 'center')
  const taken = [[head.box[0] - 6, head.box[1] - 6, head.box[2] + 6, head.box[3] + 6]]
  const r = RADIUS[1] * k.star
  const stars = g.stars.map((s) => {
    const b = s.label ? letter(s.label, { font: 'ital', size: k.label, max: k.labelMax, rows: 2, lh: 1.08 }, measure) : null
    const w = r * 2 + (b ? 6 + b.w : 0)
    const h = Math.max(b?.h || 0, r * 2 + 4)
    let best = null
    for (let reach = 60; !best && reach < 1600; reach += 34) {
      for (let i = 0; i < 46; i++) {
        const a = rand() * Math.PI * 2
        const d = Math.sqrt(rand()) * reach
        const x = Math.cos(a) * d * k.wide - w / 2
        const y = Math.sin(a) * d * 0.8 - h / 2
        const box = [x, y, x + w, y + h]
        if (Math.max(-box[0], box[2]) > k.half * 0.96 || taken.some((t) => hits(box, t, b ? 9 : 5))) continue
        const c = Math.hypot((x + w / 2) / k.wide, (y + h / 2) / 0.8) + rand() * 22
        if (!best || c < best.c) best = { c, box }
      }
    }
    const box = best ? best.box : [0, 0, w, h]
    taken.push(box)
    return { x: box[0] + r, y: (box[1] + box[3]) / 2, r, label: b && put(b, box[0] + r * 2 + 6, (box[1] + box[3]) / 2 - b.h / 2, 'left') }
  })
  // the dotted boundary: a loose curve round every box
  const pts = []
  for (const t of taken) for (const [x, y] of [[t[0], t[1]], [t[2], t[1]], [t[0], t[3]], [t[2], t[3]]]) pts.push({ x, y })
  pts.sort((a, b) => a.x - b.x || a.y - b.y)
  const half = (list) => {
    const h = []
    for (const p of list) {
      while (h.length > 1 && cross(h[h.length - 2], h[h.length - 1], p) <= 0) h.pop()
      h.push(p)
    }
    return h.slice(0, -1)
  }
  const hull = [...half(pts), ...half([...pts].reverse())]
  const all = join(taken)
  const cx = (all[0] + all[2]) / 2
  const cy = (all[1] + all[3]) / 2
  let ring = hull.map((p) => {
    const d = Math.hypot(p.x - cx, p.y - cy) || 1
    return { x: p.x + ((p.x - cx) / d) * 26 - cx, y: p.y + ((p.y - cy) / d) * 22 - cy }
  })
  // corners are cut four times over, which leaves a loose round line
  for (let i = 0; i < 4; i++) {
    ring = ring.flatMap((p, n) => {
      const q = ring[(n + 1) % ring.length]
      const f = i ? 0.25 : 0.2
      return [
        { x: p.x + (q.x - p.x) * f, y: p.y + (q.y - p.y) * f },
        { x: q.x + (p.x - q.x) * f, y: q.y + (p.y - q.y) * f },
      ]
    })
  }
  const loop = []
  let over = 0
  ring.forEach((p, i) => {
    const q = ring[(i + 1) % ring.length]
    const d = Math.hypot(q.x - p.x, q.y - p.y)
    let t = over
    for (; t < d; t += 7) loop.push({ x: p.x + ((q.x - p.x) * t) / d, y: p.y + ((q.y - p.y) * t) / d })
    over = t - d
  })
  const shift = (b) => b && { ...b, x: b.x - cx, y: b.y - cy, box: move(b.box, -cx, -cy) }
  return {
    stars: stars.map((s) => ({ ...s, x: s.x - cx, y: s.y - cy, label: shift(s.label) })),
    name: shift(head),
    sub: null,
    loop,
    box: join(loop.map((p) => [p.x, p.y, p.x, p.y])),
  }
}

// ---- the person: the name on a gentle curve, the brightest star over it, the rest drawn round it ----
export function layPerson(g, k, measure) {
  const n = g.stars.length
  const rand = rng(`${g.name}|person`)
  const T = 0.1
  const word = caps(g.name)
  const wide = (size) => measure(word, size, 'caps') + ([...word].length - 1) * T * size
  let size = k.person
  while (size > k.personLeast && wide(size) > k.personMax) size -= 1
  const curved = hasCaps(g.name) && wide(size) <= k.personMax
  let name
  let bottom
  let drop = () => 0 // how far the curve has fallen at a distance from its middle
  if (curved) {
    const w = wide(size)
    const R = w * 1.55
    drop = (x) => R - Math.sqrt(R * R - Math.min(x, w / 2) ** 2) + size * 0.12
    const sag = drop(w / 2)
    name = { curve: true, text: word, size, gap: T * size, font: 'caps', w, R, x: 0, y: 0, box: [-w / 2 - size * 0.2, -size * 0.76, w / 2 + size * 0.2, sag] }
    bottom = size * 0.12
  } else {
    // a long name leaves the curve: a straight block of two lines, three on a phone
    size = k.person
    let b
    do {
      b = letter(g.name, { font: 'caps', size, max: k.personMax, track: 0.06, rows: 9, upper: true, lh: 1.16 }, measure)
      size -= 1
    } while (size > k.personLeast * 0.72 && (b.lines.length > k.personRows || g.name.split(/\s+/).some((w) => measure(caps(w), size + 1, 'caps') + [...w].length * 0.06 * size > k.personMax)))
    name = put(b, -b.w / 2, -b.h / 2, 'center')
    bottom = b.h / 2 + 4
  }
  const parts = [name.box]
  let sub = null
  let line = null
  if (g.sub) {
    sub = letter(g.sub, { font: 'caps', size: k.label * 0.84, max: k.personMax * 0.86, track: 0.2, rows: 3, upper: true, lh: 1.34 }, measure)
    sub = put(sub, -sub.w / 2, Math.max(bottom, drop(sub.w / 2)) + 12, 'center')
    parts.push(sub.box)
    bottom = sub.box[3]
  }
  if (g.sentence) {
    line = letter(g.sentence, { font: 'ital', size: k.sentence, max: k.sentenceMax, rows: 6, lh: 1.26 }, measure)
    line = put(line, -line.w / 2, Math.max(bottom + 12, drop(line.w / 2) + 10), 'center')
    parts.push(line.box)
  }
  const text = join(parts)
  const a = Math.min(Math.max(-text[0], text[2]) + k.round, k.half2)
  const top = text[1]
  const base = text[3]
  const R0 = RADIUS[5] * k.star
  const first = { x: 0, y: top - R0 * 1.55 - 8, r: R0 }
  // every line keeps to the outside of the lettering
  const far = [
    [],
    [[-0.86, 'top']],
    [[-1, 'top'], [-0.84, 'base']],
    [[-1, 'top'], [-0.84, 'base'], [0.5, 'low']],
    [[-1, 'top'], [-0.84, 'base'], [0.3, 'low'], [1, 'high']],
    [[-1, 'top'], [-0.84, 'base'], [-0.12, 'low'], [0.86, 'base'], [1, 'high']],
  ][n - 1]
  const h = { top: top + k.first + rand() * 12, high: top - (34 + rand() * 26) * k.star, base: base + k.under, low: base + k.under + 52 * k.star }
  const stars = [first, ...far.map(([u, v], i) => ({ x: a * (v === 'base' ? u * k.tuck : u) + Math.sign(u) * rand() * k.sway, y: h[v] + (rand() - 0.5) * 18, r: RADIUS[g.stars[i + 1].size] * k.star }))]
  const edges = stars.slice(1).map((s, i) => [stars[i], s])
  const blocks = g.stars.map((s, i) => (i && s.label ? letter(s.label, { font: 'ital', size: k.label, max: k.labelMax, rows: 2, lh: 1.12 }, measure) : null))
  const set = settle(stars, edges, blocks, k.half2 + 6, parts)
  const all = join([text, ...stars.map((s, i) => [s.x - s.r * (i ? 1 : 1.5), s.y - s.r * (i ? 1 : 1.5), s.x + s.r, s.y + s.r]), ...set.labels.filter(Boolean).map((l) => l.box)])
  const dy = -(all[1] + all[3]) / 2
  const shift = (b) => b && { ...b, y: b.y + dy, box: move(b.box, 0, dy) }
  return { stars: stars.map((s, i) => ({ ...s, y: s.y + dy, label: shift(set.labels[i]) })), name: shift(name), sub: shift(sub), line: shift(line), text: move(text, 0, dy), box: move(all, 0, dy) }
}
