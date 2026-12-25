// Draws up the map: where each stop stands, how each line runs, and where each name can be written without
// touching a line, a mark or another name. Pure: the same model always gives the same sheet.
//
// 1. Every stop gets a column (columns).
// 2. The columns are threaded on a spine, a path of level, upright and slanting stretches (thread).
// 3. A line keeps to a lane beside the spine and comes in to a narrow track next to another line where the two
//    share a stop (track). Lanes keep their order, so lines that share a stop lie side by side and never on top
//    of each other.
// 4. Names are tried in every place around their mark (settle). If one finds no room, the stops around it are
//    moved apart and the sheet is drawn up again, at most PASSES times.
import { widthOf, wrap } from './text.js'

const R = Math.SQRT1_2
// eight directions, clockwise from east
const DIR = [[1, 0], [R, R], [0, 1], [-R, R], [-1, 0], [-R, -R], [0, -1], [R, -R]]
const E = 0
const SE = 1
const S = 2
const N = 6
const NE = 7
const turned = (d, by) => (d + by + 8) % 8

export const TURN = 12 // stops in a row before the line turns
export const THICK = 8
const SLOT = 13 // from line to line where they run side by side
const LANES = [-1, 1, 2, -2]
const PASSES = 9
const CLEAR = 5 // bare paper between a name and a line

const FORMS = {
  desktop: { ahead: E, next: S, side: 1, size: 15, row: 18, max: 164, lane: 146, pitch: 172, jog: NE, slope: 118, title: 21 },
  tablet: { ahead: S, next: E, side: -1, size: 15, row: 18, max: 160, lane: 214, pitch: 100, jog: SE, slope: 104, title: 21 },
  phone: { ahead: S, next: E, side: -1, size: 15, row: 18, max: 146, lane: 192, pitch: 92, jog: SE, slope: 66, title: 19 },
}

/* ------------------------------------------------------------------ 1. columns */

function columns(model) {
  const { stops, lines, trunk } = model
  const col = {}
  const main = stops.filter((x) => !['here', 'contact', 'next'].includes(x.id))
  const last = lines.map(() => -1)
  for (const x of main) {
    col[x.id] = Math.max(...x.lines.map((i) => last[i])) + 1
    for (const i of x.lines) last[i] = col[x.id]
  }
  const here = Math.max(-1, ...last) + 1
  col.here = here
  // stops that wait for their line's first ring stand just before it, not far off at the edge of the sheet
  for (const l of lines) {
    if (l.i === trunk) continue
    const mine = l.stops.filter((id) => id in col)
    let k = mine.findIndex((id) => id === 'here' || model.byId[id].lines.length > 1)
    let at = col[mine[k]]
    while (--k >= 0) col[mine[k]] = --at
  }
  return col
}

/* ------------------------------------------------------------------ 2. the spine */

function thread(plan, extra) {
  const { form, rows, pitch, lanesAt, jogAfter, depth, ends, lead } = plan
  const f = FORMS[form]
  const segs = []
  let d = f.ahead
  let [x, y, s] = [0, 0, 0]
  let seg = { s0: 0, x, y, d }
  const go = (len) => {
    x += DIR[d][0] * len
    y += DIR[d][1] * len
    s += len
  }
  const turn = (to) => {
    segs.push({ ...seg, s1: s })
    d = to
    seg = { s0: s, x, y, d }
  }
  const pos = {}
  const room = {} // the straight stretch after a column, and before it, for a line to change track in
  const ahead = {}
  rows.forEach((row, r) => {
    if (r) go(plan.before + (extra[row[0] - 1] || 0))
    row.forEach((c, k) => {
      pos[c] = s
      ahead[c] = k ? room[c - 1] : pitch + (extra[c - 1] || 0)
      const gap = pitch + (extra[c] || 0)
      room[c] = gap
      if (k === row.length - 1) return
      if (jogAfter === c) {
        const reach = Math.max(lanesAt(c) * 0.42 + 44, (gap - f.slope * Math.SQRT2) / 2)
        go(reach)
        turn(f.jog)
        go(f.slope * Math.SQRT2)
        turn(f.ahead)
        go(reach)
      } else go(gap)
    })
    if (r === rows.length - 1) return
    const c = row[row.length - 1]
    go(Math.max(pitch, depth.along) + (extra[c] || 0))
    const inner = f.next === turned(d, 2) ? 1 : -1
    go(plan.bend(r, inner))
    const back = turned(d, 4)
    turn(f.next)
    go(plan.between(r, inner))
    turn(back)
    go(plan.bend(r, inner))
  })
  // after the main interchange all lines run on together
  const c = rows[rows.length - 1][rows[rows.length - 1].length - 1]
  const more = extra[c] || 0
  const by = d === f.next || f.next === turned(d, 2) ? 1 : -1
  if (d === f.ahead && form !== 'desktop') {
    go(lead + more)
    turn(SE)
    go(f.slope * Math.SQRT2)
    turn(S)
    go(90)
  } else {
    go(lead + more)
    turn(turned(d, by))
    go(form === 'desktop' ? 190 : 130)
    turn(turned(d, by))
    go(d === S ? 90 : 130)
  }
  if (ends.contact) {
    pos.contact = s
    go((d === S ? 118 : 190) + (extra.contact || 0))
  } else go(d === S ? 40 : 70)
  pos.next = s
  if (!ends.next) go(20)
  segs.push({ ...seg, s1: s })
  return { segs, pos, room, ahead, swing: Math.min(136, pitch - 40) }
}

// from the spine's own measure (how far along, how far to the right of it) to the sheet
function surveyor(segs, flip) {
  const w = (p) => (flip ? [-p[0], p[1]] : p)
  const at = (s) => segs.find((g) => s <= g.s1 + 0.001) || segs[segs.length - 1]
  return {
    seg: at,
    dir: (s) => w(DIR[at(s).d]),
    side: (s) => w(DIR[turned(at(s).d, 2)]),
    point: (s, n) => {
      const g = at(s)
      const [a, b] = [DIR[g.d], DIR[turned(g.d, 2)]]
      return w([g.x + a[0] * (s - g.s0) + b[0] * n, g.y + a[1] * (s - g.s0) + b[1] * n])
    },
    // where a track beside the spine turns the corner at the end of stretch k
    corner: (k, n) => {
      const [p, q] = [DIR[turned(segs[k].d, 2)], DIR[turned(segs[k + 1].d, 2)]]
      const m = n / (1 + p[0] * q[0] + p[1] * q[1])
      const turnBy = (segs[k + 1].d - segs[k].d + 12) % 8 - 4
      const at0 = [segs[k + 1].x + (p[0] + q[0]) * m, segs[k + 1].y + (p[1] + q[1]) * m]
      const tau = Math.sign(turnBy)
      const round = Math.abs(n) <= 3 * SLOT ? Math.max(14, 40 - tau * n) : 28
      if (Math.abs(turnBy) < 2) return [{ p: w(at0), r: round }]
      const cut = Math.max(24, 74 - 0.586 * n * tau)
      const [a, b] = [DIR[segs[k].d], DIR[segs[k + 1].d]]
      return [
        { p: w([at0[0] - a[0] * cut, at0[1] - a[1] * cut]), r: round },
        { p: w([at0[0] + b[0] * cut, at0[1] + b[1] * cut]), r: round },
      ]
    },
  }
}

/* ------------------------------------------------------------------ 3. the run of one line */

// Where a line changes from its lane to the track beside another line, and back.
function moves(line, lane, col, level) {
  const out = []
  const list = line.stops.filter((id) => id in col)
  for (let k = 1; k < list.length; k++) {
    const [a, b] = [list[k - 1], list[k]]
    const [p, q] = [level(a), level(b)]
    const away = [p !== lane, q !== lane]
    if (away[0] && away[1] && col[b] - col[a] < 2) {
      if (p !== q) out.push({ c: col[a], leave: true, from: p, to: q })
      continue
    }
    if (away[0]) out.push({ c: col[a], leave: true, from: p, to: lane })
    if (away[1]) out.push({ c: col[b], leave: false, from: lane, to: q })
  }
  return out
}

function track(line, lambda, shifts, first, endAt, geo, ground) {
  const { segs, pos, room, ahead } = geo
  const local = [{ s: pos[first.c], n: first.n }]
  for (const m of shifts) {
    const gap = m.leave ? room[m.c] : ahead[m.c]
    const nudge = (Math.max(1, Math.abs(lambda)) - 1) * 16
    const mid = m.leave ? pos[m.c] + gap / 2 - nudge : pos[m.c] - gap / 2 + nudge
    const far = Math.abs(m.to - m.from)
    const sign = Math.sign(m.to - m.from)
    // no longer than `swing`: when stops are moved apart, the room goes to the names beside the ring
    // and one slant where that is nearly enough: a tiny step between two slants would look like a mistake
    const most = Math.max(36, Math.min(gap - 44, geo.swing))
    const h = (far <= most || (far - most < 44 && far < gap - 24) ? far : far - most < 44 ? Math.max(20, far - 44) : most) / 2
    local.push({ s: mid - h, n: m.from })
    if (far > 2 * h + 1) local.push({ s: mid, n: m.from + sign * h }, { s: mid, n: m.to - sign * h })
    local.push({ s: mid + h, n: m.to })
  }
  const lastLevel = local[local.length - 1].n
  local.push({ s: endAt, n: lastLevel })
  const pts = []
  let k = 0
  let level = local[0].n
  while (k < segs.length - 1 && segs[k].s1 <= local[0].s) k++
  for (const q of local) {
    while (k < segs.length - 1 && segs[k].s1 < q.s) pts.push(...ground.corner(k++, level))
    pts.push({ p: ground.point(q.s, q.n), r: 24 })
    level = q.n
  }
  return pts.filter((q, i) => !i || Math.hypot(q.p[0] - pts[i - 1].p[0], q.p[1] - pts[i - 1].p[1]) > 0.5)
}

// Rounds the corners. Gives the drawing command, the length, and the length at any point of the straight parts.
export function rounded(pts) {
  const len = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1])
  const f = (v) => +v.toFixed(2)
  const straight = []
  let d = `M${f(pts[0].p[0])} ${f(pts[0].p[1])}`
  let total = 0
  let from = pts[0].p
  for (let i = 1; i < pts.length; i++) {
    const p = pts[i].p
    let to = p
    let arc = null
    if (i < pts.length - 1) {
      const [a, b] = [pts[i - 1].p, pts[i + 1].p]
      const [la, lb] = [len(a, p), len(p, b)]
      const [u, v] = [[(p[0] - a[0]) / la, (p[1] - a[1]) / la], [(b[0] - p[0]) / lb, (b[1] - p[1]) / lb]]
      const cross = u[0] * v[1] - u[1] * v[0]
      const angle = Math.atan2(Math.abs(cross), u[0] * v[0] + u[1] * v[1])
      if (angle > 0.01) {
        const t = Math.min(pts[i].r * Math.tan(angle / 2), la / 2, lb / 2)
        const r = t / Math.tan(angle / 2)
        to = [p[0] - u[0] * t, p[1] - u[1] * t]
        arc = { end: [p[0] + v[0] * t, p[1] + v[1] * t], r, sweep: cross > 0 ? 1 : 0, len: r * angle }
      }
    }
    const l = len(from, to)
    straight.push({ a: from, b: to, at: total, len: l })
    d += `L${f(to[0])} ${f(to[1])}`
    total += l
    if (arc) {
      d += `A${f(arc.r)} ${f(arc.r)} 0 0 ${arc.sweep} ${f(arc.end[0])} ${f(arc.end[1])}`
      total += arc.len
      from = arc.end
    } else from = to
  }
  const measure = (p) => {
    let best = [Infinity, 0]
    for (const g of straight) {
      const k = g.len ? Math.min(1, Math.max(0, ((p[0] - g.a[0]) * (g.b[0] - g.a[0]) + (p[1] - g.a[1]) * (g.b[1] - g.a[1])) / (g.len * g.len))) : 0
      const off = Math.hypot(g.a[0] + (g.b[0] - g.a[0]) * k - p[0], g.a[1] + (g.b[1] - g.a[1]) * k - p[1])
      if (off < best[0] - 0.01) best = [off, g.at + g.len * k]
    }
    return best[1]
  }
  return { d, len: total, measure }
}

/* ------------------------------------------------------------------ 4. names */

// Shapes are lists of corners. Two of them touch unless some edge direction keeps them apart.
const box = (cx, cy, w, h, rot = 0) => {
  const [c, s] = [Math.cos((rot * Math.PI) / 180), Math.sin((rot * Math.PI) / 180)]
  return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => [cx + (i * w * c) / 2 - (j * h * s) / 2, cy + (i * w * s) / 2 + (j * h * c) / 2])
}
const strip = (a, b, half) => {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1])
  if (l < 0.01) return box(a[0], a[1], 2 * half, 2 * half)
  const [u, v] = [((b[0] - a[0]) / l) * half, ((b[1] - a[1]) / l) * half]
  return [[a[0] - u - v, a[1] - v + u], [b[0] + u - v, b[1] + v + u], [b[0] + u + v, b[1] + v - u], [a[0] - u + v, a[1] - v - u]]
}
const bounds = (q) => [Math.min(...q.map((p) => p[0])), Math.min(...q.map((p) => p[1])), Math.max(...q.map((p) => p[0])), Math.max(...q.map((p) => p[1]))]
const shape = (q) => ({ q, b: bounds(q) })
export function touch(m, n) {
  if (m.b[0] >= n.b[2] || n.b[0] >= m.b[2] || m.b[1] >= n.b[3] || n.b[1] >= m.b[3]) return false
  for (const q of [m.q, n.q])
    for (let i = 0; i < 2; i++) {
      const ax = [q[i][1] - q[i + 1][1], q[i + 1][0] - q[i][0]]
      const [p1, p2] = [m.q, n.q].map((z) => z.map((p) => p[0] * ax[0] + p[1] * ax[1]))
      if (Math.max(...p1) <= Math.min(...p2) || Math.max(...p2) <= Math.min(...p1)) return false
    }
  return true
}

const META = 17
const SYMBOL = 17

// What is written beside a stop, and how much room that takes.
function lettering(stop, f, crowded, short, twins) {
  if (stop.id === 'here') {
    const rows = wrap(stop.name, { max: f.max + 50, size: f.title, rows: 3 })
    const w = Math.max(...rows.map((t) => widthOf(t, f.title)), 118)
    return { rows, meta: '', symbols: [], w: w + 4, h: 30 + rows.length * (f.title + 3) + 2 }
  }
  const rows = wrap(stop.name, { max: short ? f.max * 0.62 : f.max, size: f.size, rows: short ? 1 : 2, crowded })
  // two posts at one place are told apart by their titles
  const meta = twins.has(stop.id) && stop.role ? wrap(stop.role, { max: f.max * 0.9, size: 13, rows: 1, crowded: true })[0] : stop.when
  const symbols = (stop.skills || []).map((k) => k.symbol).filter((k) => k >= 0)
  const below = widthOf(meta, 13, true) + (meta && symbols.length ? 7 : 0) + symbols.length * SYMBOL
  return { rows, meta, symbols, w: Math.max(...rows.map((t) => widthOf(t, f.size, crowded)), below) + 4, h: rows.length * f.row + (meta || symbols.length ? META : 0) }
}

// Every place around a mark where its name could stand, with what each costs.
function places(m, t, crowded, rtl) {
  const out = []
  const half = m.ring ? 11 : THICK / 2
  const level = Math.abs(m.dir[1]) < 0.1
  const upright = Math.abs(m.dir[0]) < 0.1
  const reach = (d) => {
    const along = Math.max(...m.ends.map((e) => (e[0] - m.p[0]) * d[0] + (e[1] - m.p[1]) * d[1]))
    const straight = Math.abs(d[0] * m.side[0] + d[1] * m.side[1]) > 0.9
    return along + half + (straight && !m.ring ? 9 : 0) + (m.id === 'here' ? 12 : 0) + (level && !d[0] ? 7 : 11)
  }
  const add = (cx, cy, rot, align, cost, face) => out.push({ cx, cy, w: t.w, h: t.h, rot, align, cost, face })
  const [w, h] = [t.w, t.h]
  // the side a name would rather stand on: away from the main line, and to the right (or left) of an upright one
  const out1 = m.home ? [m.side[0] * m.home, m.side[1] * m.home] : null
  const wish = (d) => {
    if (level) return out1 ? (d[1] * out1[1] > 0.1 ? 0 : 1.6) : d[1] < 0 ? 0 : 1.2
    return (rtl ? -d[0] : d[0]) > 0.1 ? 0 : 1.4
  }
  const lead = rtl ? 'right' : 'left'
  for (const v of [-1, 1]) {
    const y = m.p[1] + v * (reach([0, v]) + h / 2)
    const c = wish([0, v]) + (level ? 0 : 2.4) + (crowded ? 1.4 : 0)
    add(m.p[0], y, 0, 'center', c, [0, v])
    add(m.p[0] + (rtl ? -1 : 1) * (w / 2 - 9), y, 0, lead, c + 0.5, [0, v])
    add(m.p[0] - (rtl ? -1 : 1) * (w / 2 - 9), y, 0, rtl ? 'left' : 'right', c + 0.7, [0, v])
    // written on a slant where stops stand close
    if (level && m.id !== 'here') {
      const turn = rtl ? 45 : -45
      const u = [rtl ? -R : R, -R]
      const off = reach([0, v]) + 0.354 * h - 3
      add(m.p[0] - v * u[0] * (w / 2), m.p[1] + v * off - v * u[1] * (w / 2), turn, v < 0 ? lead : rtl ? 'left' : 'right', wish([0, v]) + (crowded ? 0 : 3), [0, v])
    }
  }
  for (const v of [-1, 1]) {
    const x = m.p[0] + v * (reach([v, 0]) + w / 2)
    const c = wish([v, 0]) + (upright ? 0 : 1.8)
    const align = v > 0 ? 'left' : 'right'
    for (const [dy, more] of [[0, 0], [-h / 2 + 10, 0.8], [h / 2 - 10, 0.8]]) add(x, m.p[1] + dy, 0, align, c + more, [v, 0])
    for (const vy of [-1, 1]) add(m.p[0] + v * (14 + w / 2), m.p[1] + vy * (reach([0, vy]) + h / 2 - 6), 0, align, c + 1.3, [v * R, vy * R])
  }
  return out
}

/* ------------------------------------------------------------------ the sheet */

function attempt(model, plan, extra, short, twins) {
  const { form, crowded, col, lambda, lane, home, rtl } = plan
  const f = FORMS[form]
  const { lines, stops } = model
  const geo = thread(plan, extra)
  const ground = surveyor(geo.segs, rtl)
  const { pos } = geo
  const level = (i) => (id) => plan.level(i, id)
  const place = (id) => (id === 'contact' || id === 'next' ? pos[id] : pos[col[id]])

  const endAt = 'contact' in pos ? pos.contact : pos[col.here]
  const slots = lines.map((l) => f.side * lambda[l.i] * SLOT)
  const middle = slots.length ? (Math.min(...slots) + Math.max(...slots)) / 2 : 0

  const runs = lines.map((l) => {
    const first = l.stops[0]
    const pts = track(l, lambda[l.i], moves(l, lane[l.i], col, level(l.i)), { c: col[first], n: plan.level(l.i, first) }, endAt, geo, ground)
    return { pts, ...rounded(pts) }
  })
  // beyond the last stop the way is only planned
  const dash = track(null, 0, [], { c: 'end', n: middle }, pos.next, { ...geo, pos: { ...pos, end: endAt } }, ground)
  const beyond = { pts: dash, ...rounded(dash) }

  const marks = stops.map((x) => {
    const s = place(x.id)
    const levels = x.id === 'next' ? [middle] : x.lines.length ? x.lines.map((i) => plan.level(i, x.id)) : [0]
    const [lo, hi] = [Math.min(...levels), Math.max(...levels)]
    const h = home(x)
    return {
      id: x.id,
      p: ground.point(s, (lo + hi) / 2),
      ends: [ground.point(s, lo), ground.point(s, hi)],
      spots: x.id === 'next' ? [] : x.lines.map((i) => ({ line: i, p: ground.point(s, plan.level(i, x.id)) })),
      dir: ground.dir(s),
      side: ground.side(s),
      ring: x.ring || ['here', 'contact', 'next'].includes(x.id),
      home: Math.sign(f.side * h),
      first: x.lines.length === 1 && lines[x.lines[0]].stops[0] === x.id,
      col: x.id === 'contact' || x.id === 'next' ? x.id : col[x.id],
    }
  })

  const copper = [...runs, beyond].flatMap((r, i) => r.pts.slice(1).map((q, k) => ({ ...shape(strip(r.pts[k].p, q.p, THICK / 2 + CLEAR)), line: i })))
  const pads = marks.map((m) => ({ ...shape(strip(m.ends[0], m.ends[1], m.id === 'here' ? 24 : m.ring ? 13 : 7)), id: m.id }))

  const jobs = marks.map((m, i) => {
    const t = lettering(stops[i], f, crowded, short.has(m.id), twins)
    const spots = places(m, t, crowded, rtl)
      .map((c) => ({ ...c, z: shape(box(c.cx, c.cy, c.w + 6, c.h + 4, c.rot)) }))
      .filter((c) => !copper.some((k) => touch(c.z, k)) && !pads.some((k) => k.id !== m.id && touch(c.z, k)))
      .sort((p, q) => p.cost - q.cost)
    return { m, t, spots, at: null }
  })
  const free = (j, c, skip) => !jobs.some((k) => k !== j && k !== skip && k.at && touch(k.at.z, c.z))
  const order = [...jobs].sort((p, q) => (q.m.id === 'here') - (p.m.id === 'here') || p.spots.length - q.spots.length)
  const stuck = []
  for (const j of order) {
    j.at = j.spots.find((c) => free(j, c)) || null
    if (j.at) continue
    // another name may be able to make way
    for (const c of j.spots) {
      const inWay = jobs.filter((k) => k !== j && k.at && touch(k.at.z, c.z))
      if (inWay.length !== 1) continue
      const other = inWay[0].spots.find((o) => !touch(o.z, c.z) && free(inWay[0], o))
      if (!other) continue
      inWay[0].at = other
      j.at = c
      break
    }
    if (!j.at) stuck.push(j)
  }
  return { geo, ground, runs, beyond, marks, copper, pads, jobs, stuck }
}

export function makeMap(model, form = 'desktop') {
  const f = FORMS[form] || FORMS.desktop
  const { lines, stops, trunk, rtl } = model
  const col = columns(model)
  const count = col.here + 1

  /* rows of twelve; a last row of one or two takes a few from the row before */
  const rows = []
  for (let c = 0; c < count; c += TURN) rows.push(Array.from({ length: Math.min(TURN, count - c) }, (_, k) => c + k))
  if (rows.length > 1 && rows[rows.length - 1].length < 3) {
    const short = 3 - rows[rows.length - 1].length
    rows[rows.length - 1].unshift(...rows[rows.length - 2].splice(-short))
  }
  const crowded = form === 'desktop' && count > 9
  const roomy = count <= 2 ? 2 : count <= 3 ? 1.6 : count <= 5 ? 1.2 : 1
  const pitch = (crowded ? 108 : f.pitch) * (form === 'desktop' ? roomy : 1 + (roomy - 1) / 2)
  const laneWidth = crowded ? 196 : f.lane

  const lambda = lines.map(() => 0)
  lines.filter((l) => l.i !== trunk).forEach((l, k) => (lambda[l.i] = LANES[k]))
  const lane = lambda.map((x) => f.side * x * laneWidth)
  // a stop that several lines share lies on the main line if that is one of them, otherwise on the lane nearest to it
  const home = (x) => (['here', 'contact', 'next'].includes(x.id) || !x.lines.length ? 0 : x.lines.map((i) => lambda[i]).reduce((a, b) => (Math.abs(b) < Math.abs(a) ? b : a)))
  const homes = Object.fromEntries(stops.map((x) => [x.id, home(x)]))
  const level = (i, id) => {
    const h = homes[id]
    return h === lambda[i] ? lane[i] : f.side * (h * laneWidth + (lambda[i] - h) * SLOT)
  }

  // how far out lines run after each column, and whether one of them changes its track there
  const shifts = lines.map((l) => moves(l, lane[l.i], col, (id) => level(l.i, id)))
  const spans = lines.map((l) => [col[l.stops[0]], count])
  const busy = new Set(shifts.flat().map((m) => (m.leave ? m.c : m.c - 1)))
  const lanesAt = (c) => Math.max(0, ...lines.map((l) => (spans[l.i][0] <= c ? Math.abs(lane[l.i]) : 0)))
  const outer = (r, sign) => Math.max(0, ...lines.filter((l) => spans[l.i][0] <= rows[r][rows[r].length - 1] && Math.sign(lane[l.i]) === sign).map((l) => Math.abs(lane[l.i])))
  // paper kept free for names between one row and the next, on the side of each that faces the other
  const flat = form === 'desktop'
  const facing = (r, sign, later) => {
    const o = outer(r, sign)
    if (flat) return o + (later || o ? (crowded ? 172 : 84) : 44)
    return o + (later ? 40 : f.max + 34)
  }
  let jogAfter = -1
  if (rows.length === 1) {
    // a slant takes room from every lane it moves over, so it is left out where the lanes lie far apart
    const open = Array.from({ length: count - 1 }, (_, c) => c).filter((c) => !busy.has(c) && lanesAt(c) <= 160)
    const want = (count - 2) / 2
    open.sort((a, b) => lanesAt(a) - lanesAt(b) || Math.abs(a - want) - Math.abs(b - want))
    if (open.length) jogAfter = open[0]
  }

  const names = {}
  for (const x of stops) (names[x.name.toLowerCase()] ||= []).push(x.id)
  const twins = new Set(Object.values(names).filter((l) => l.length > 1).flat())

  const plan = {
    form,
    rows,
    pitch,
    crowded,
    col,
    lambda,
    lane,
    home,
    level,
    lanesAt,
    jogAfter,
    rtl,
    ends: { contact: stops.some((x) => x.id === 'contact'), next: stops.some((x) => x.id === 'next') },
    depth: { along: crowded ? 60 : form === 'desktop' ? 100 : 60 },
    before: pitch * 0.9,
    lead: form === 'desktop' ? 116 : 84,
    // the innermost lane turns first: every stop and change of track has to be done with by then
    bend: (r, inner) => {
      const o = Math.max(outer(r, inner), outer(r + 1, inner))
      return Math.max(74 + 0.42 * o, 24 + o) + 24
    },
    between: (r, inner) => Math.max(facing(r, inner, false) + facing(r + 1, inner, true) + 30, outer(r, inner) + outer(r + 1, inner) + 200),
  }

  const extra = {}
  const short = new Set()
  let sheet
  let pass = 0
  for (; pass < PASSES; pass++) {
    sheet = attempt(model, plan, extra, short, twins)
    if (!sheet.stuck.length) break
    for (const j of sheet.stuck) {
      const c = j.m.col
      if (pass > 3) short.add(j.m.id)
      const more = pitch * (form === 'desktop' ? 0.28 : 0.35)
      if (typeof c === 'number') {
        extra[c - 1] = (extra[c - 1] || 0) + more
        extra[c] = (extra[c] || 0) + more
      } else extra[c] = (extra[c] || 0) + 50
    }
  }
  // Should a name still find no room, it is left off the sheet: its tick, its card and the list have it.
  const { runs, beyond, marks, jobs, copper, pads, stuck } = sheet

  /* ---------- the name of each line, on a tab where its line has room for one ---------- */

  const written = jobs.filter((j) => j.at).map((j) => j.at.z)
  const tabs = []
  for (const l of lines) {
    const text = wrap(l.name, { max: 150, size: 15, rows: 1, crowded: true })[0]
    const [w, h] = [widthOf(text, 15, true) + 22, 26]
    const tries = []
    const start = marks.find((m) => m.id === l.stops[0])
    const flat = Math.abs(start.dir[1]) < 0.1
    tries.push({ cx: start.p[0] - start.dir[0] * ((flat ? w : h) / 2 + 25), cy: start.p[1] - start.dir[1] * ((flat ? w : h) / 2 + 25), off: true })
    const pts = runs[l.i].pts
    pts.slice(1).forEach((q, k) => {
      const [a, b] = [pts[k].p, q.p]
      const len = Math.hypot(b[0] - a[0], b[1] - a[1])
      const slant = Math.abs(a[0] - b[0]) > 1 && Math.abs(a[1] - b[1]) > 1
      const keep = (Math.abs(a[1] - b[1]) < 1 ? w : h) / 2 + 24 // bare line on both sides of the tab
      // the middle of a stretch first, then further and further from it
      for (let i = 0; i < 24; i++) {
        const at = len / 2 + (i % 2 ? -1 : 1) * Math.ceil(i / 2) * (len / 24)
        if (at < keep || at > len - keep) continue
        tries.push({ cx: a[0] + ((b[0] - a[0]) * at) / len, cy: a[1] + ((b[1] - a[1]) * at) / len, slant })
      }
    })
    tries.sort((p, q) => Boolean(p.slant) - Boolean(q.slant)) // on a slanting stretch only when nothing else is free
    const spot = tries.find((t) => {
      const z = shape(box(t.cx, t.cy, w + 12, h + 6))
      return !copper.some((k) => (t.off || k.line !== l.i) && touch(z, k)) && !pads.some((k) => touch(z, k)) && !written.some((k) => touch(z, k))
    })
    if (!spot) continue
    const z = shape(box(spot.cx, spot.cy, w, h))
    written.push(z)
    tabs.push({ line: l.i, text, x: spot.cx, y: spot.cy, w, h, z })
  }

  /* ---------- where one line passes over another without a stop: the lower one is broken there ---------- */

  const side = (a, b, p) => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0])
  const legs = runs.flatMap((r, i) => r.pts.slice(1).map((q, k) => ({ i, a: r.pts[k].p, b: q.p })))
  const crossings = []
  for (const m of legs)
    for (const n of legs) {
      if (n.i <= m.i) continue
      const [p, q] = [side(m.a, m.b, n.a), side(m.a, m.b, n.b)]
      if (p * q >= -1 || side(n.a, n.b, m.a) * side(n.a, n.b, m.b) >= -1) continue
      const t = p / (p - q)
      const at = [n.a[0] + (n.b[0] - n.a[0]) * t, n.a[1] + (n.b[1] - n.a[1]) * t]
      const over = m.i === trunk ? m : n // the main line is drawn last, and the others in their order
      const l = Math.hypot(over.b[0] - over.a[0], over.b[1] - over.a[1])
      const d = [((over.b[0] - over.a[0]) / l) * 8, ((over.b[1] - over.a[1]) / l) * 8]
      crossings.push({ line: over.i, a: [at[0] - d[0], at[1] - d[1]], b: [at[0] + d[0], at[1] + d[1]] })
    }

  /* ---------- the edges of the sheet ---------- */

  const all = [...copper.map((k) => k.b), ...pads.map((k) => k.b), ...written.map((k) => k.b)]
  const edge = [Math.min(...all.map((b) => b[0])), Math.min(...all.map((b) => b[1])), Math.max(...all.map((b) => b[2])), Math.max(...all.map((b) => b[3]))]

  return {
    form,
    crowded,
    crossings,
    edge,
    passes: pass,
    left: stuck.map((j) => j.m.id),
    lines: lines.map((l) => ({ d: runs[l.i].d, len: runs[l.i].len, at: Object.fromEntries(marks.filter((m) => m.spots.some((q) => q.line === l.i)).map((m) => [m.id, runs[l.i].measure(m.spots.find((q) => q.line === l.i).p)])) })),
    beyond: { d: beyond.d, len: beyond.len },
    trunk,
    tabs,
    stops: jobs.map(({ m, t, at }) => ({ id: m.id, p: m.p, ends: m.ends, spots: m.spots, dir: m.dir, side: m.side, ring: m.ring, first: m.first, text: t, label: at && { cx: at.cx, cy: at.cy, w: at.w, h: at.h, rot: at.rot, align: at.align, face: at.face } })),
    // for the checks only
    shapes: { copper, pads, labels: jobs.filter((j) => j.at).map((j) => ({ ...j.at.z, id: j.m.id })) },
  }
}
