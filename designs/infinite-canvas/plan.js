// Where everything stands on the board. CSS lays out the inside of each cluster; this puts the clusters at their
// compass points round the name, routes the arrows between them and finds a clear spot for every arrow's label.
// Units are board pixels. E is one em of body text on the board; the name is at 0,0.
import { at, box, cubic, head, loop, smooth, waver } from './ink.js'

export const E = 80
const MIN_READ = 12.5 // the smallest body text, in screen pixels, a stop may end at

const right = (r) => r.x + r.w
const foot = (r) => r.y + r.h
const midX = (r) => r.x + r.w / 2
const midY = (r) => r.y + r.h / 2
const clamp = (v, a, b) => Math.max(a, Math.min(b, v))
const grow = (r, d) => ({ x: r.x - d, y: r.y - d, w: r.w + 2 * d, h: r.h + 2 * d })
const hits = (a, b) => a.x < right(b) && b.x < right(a) && a.y < foot(b) && b.y < foot(a)
export function around(list) {
  const x = Math.min(...list.map((r) => r.x))
  const y = Math.min(...list.map((r) => r.y))
  return { x, y, w: Math.max(...list.map(right)) - x, h: Math.max(...list.map(foot)) - y }
}

/* ------------------------------------------------------------------ clusters */

// Desktop: skills west, work east, projects south, education and contact on the upper corners, the rest south-west.
function placeWide(me, size, W, H) {
  const G = 9.5 * E
  const V = 7.5 * E
  const at = {}
  const half = me.w / 2
  const column = (top, bottom, x) => {
    const a = size[top]
    const b = size[bottom]
    if (a && b) {
      const all = a.h + b.h + V * 0.8
      at[top] = { ...a, x: x(a.w), y: -all / 2 }
      at[bottom] = { ...b, x: x(b.w), y: -all / 2 + a.h + V * 0.8 }
    } else if (b) at[bottom] = { ...b, x: x(b.w), y: -b.h / 2 }
    else if (a) at[top] = { ...a, x: x(a.w), y: Math.min(me.y - a.h * 0.3, -a.h / 2) }
  }
  column('education', 'skills', (w) => -half - G - w)
  column('contact', 'work', () => half + G)

  const set = [me, ...Object.values(at)]
  const top = (x, w) => Math.max(...set.filter((r) => r.x < x + w + G * 0.4 && x - G * 0.4 < right(r)).map(foot), me.h / 2 - V * 0.4) + V
  const { projects, also } = size
  if (!projects && !also) return at
  let best = null
  for (let shift = -44; shift <= 44; shift += 4) {
    const low = {}
    if (projects) low.projects = { ...projects, x: shift * E - projects.w / 2 }
    if (also) low.also = { ...also, x: projects ? low.projects.x - G * 0.7 - also.w : -half * 0.4 - also.w + shift * E }
    for (const r of Object.values(low)) r.y = top(r.x, r.w)
    const b = around([...set, ...Object.values(low)])
    const score = Math.min(W / b.w, H / b.h) * (1 - Math.abs(shift) * 0.0025) - Math.abs(b.x + b.w / 2) / b.w / 400
    if (!best || score > best.score) best = { score, low }
  }
  return { ...at, ...best.low }
}

// Tablet and phone: the board stands upright. West stays left and east stays right, but they stand below the name instead of beside it.
function placeTall(me, size, kind) {
  const G = (kind === 'phone' ? 3.6 : 6) * E
  const V = (kind === 'phone' ? 6 : 7) * E
  const pairs = [
    ['education', 'contact'],
    ['skills', 'work'],
    ['also', 'projects'],
  ]
  const wide = Math.max(me.w, ...pairs.map(([a, b]) => (size[a]?.w || 0) + (size[b]?.w || 0) + (size[a] && size[b] ? G : 0)))
  const at = {}
  const row = ([a, b], y, up) => {
    const l = size[a]
    const r = size[b]
    if (!l && !r) return 0
    const h = Math.max(l?.h || 0, r?.h || 0)
    const drop = (s) => (up ? y - s.h : y)
    if (l && r) {
      const gap = Math.min(wide - l.w - r.w, G * 3)
      const x = -(l.w + r.w + gap) / 2
      at[a] = { ...l, x, y: drop(l) }
      at[b] = { ...r, x: x + l.w + gap, y: drop(r) }
    } else {
      const s = l || r
      const lean = Math.min((wide - s.w) / 2, E * 6)
      at[l ? a : b] = { ...s, x: -s.w / 2 + (l ? -lean : lean), y: drop(s) }
    }
    return h
  }
  row(pairs[0], me.y - V, true)
  let y = foot(me) + V
  for (const p of pairs.slice(1)) {
    const h = row(p, y, false)
    if (h) y += h + V
  }
  return at
}

/* ------------------------------------------------------------------ arrows */

// an S from the edge of one box to the edge of another
function connect(a, b, { axis, from = 0.5, to = 0.5, bow = 0 } = {}) {
  const gapX = Math.max(b.x - right(a), a.x - right(b))
  const gapY = Math.max(b.y - foot(a), a.y - foot(b))
  const off = Math.min(0.55 * E, Math.max(gapX, gapY) * 0.14)
  if ((axis || (gapX >= gapY ? 'x' : 'y')) === 'x') {
    const dir = midX(b) >= midX(a) ? 1 : -1
    const lo = Math.max(a.y, b.y)
    const hi = Math.min(foot(a), foot(b))
    const shared = hi - lo > 2 * E
    const ya = shared ? lo + (hi - lo) * from : clamp(midY(b), a.y + a.h * 0.2, foot(a) - a.h * 0.2)
    const yb = shared ? ya + bow * 0.4 : clamp(ya, b.y + Math.min(b.h * to, 4 * E), foot(b) - Math.min(b.h * (1 - to), 4 * E))
    const p = [(dir > 0 ? right(a) : a.x) + dir * off, ya]
    const q = [(dir > 0 ? b.x : right(b)) - dir * off, yb]
    const reach = Math.abs(q[0] - p[0]) * 0.45
    return cubic(p, [p[0] + dir * reach, p[1] - bow], [q[0] - dir * reach, q[1] - bow], q)
  }
  const dir = midY(b) >= midY(a) ? 1 : -1
  const p = [a.x + a.w * from, (dir > 0 ? foot(a) : a.y) + dir * off]
  const q = [b.x + b.w * to, (dir > 0 ? b.y : foot(b)) - dir * off]
  const reach = Math.max(Math.abs(q[1] - p[1]) * 0.5, 1.2 * E)
  return cubic(p, [p[0] + bow, p[1] + dir * reach], [q[0] + bow, q[1] - dir * reach], q)
}

// a few corners turned into a flowing line (Catmull-Rom, sampled)
function round(pts) {
  const out = [pts[0]]
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] || pts[i]
    const p1 = pts[i]
    const p2 = pts[i + 1]
    const p3 = pts[i + 2] || p2
    out.push(...cubic(p1, [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6], [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6], p2, 8).slice(1))
  }
  return out
}

/* ------------------------------------------------------------------ the whole plan */

// `seen` is what was measured: { me, clusters: { id: { w, h, title, cards: [{ id, x, y, w, h }] } }, notes: [{ id, home, rect }],
// sketches: [{ id, home, parts: [rect], title: rect }] }, with every inner rect relative to its own cluster.
export function makePlan({ seen, model, kind, W, H, inkOf }) {
  const wide = kind === 'wide'
  const me = { x: -seen.me.w / 2, y: -seen.me.h / 2, w: seen.me.w, h: seen.me.h }
  const size = Object.fromEntries(Object.entries(seen.clusters).map(([id, c]) => [id, { w: c.w, h: c.h }]))
  const zones = wide ? placeWide(me, size, W, H) : placeTall(me, size, kind)
  zones.me = me
  const move = (r, home) => ({ ...r, x: r.x + zones[home].x, y: r.y + zones[home].y })

  const cards = {}
  const titles = {}
  for (const [id, c] of Object.entries(seen.clusters)) {
    titles[id] = move(c.title, id)
    for (const r of c.cards) cards[r.id] = { ...move(r, id), home: id }
  }
  const notes = seen.notes.map((n) => ({ id: n.id, home: n.home, rect: move(n.rect, n.home) }))
  const bounds = around(Object.values(zones))
  const far = Math.min((W - 40) / bounds.w, (H - 40) / bounds.h) * E // body text, in screen pixels, with the whole board in view
  const pen = clamp(2.1 / far, 0.24, 0.36) * E
  const size_ = clamp(15.5 / far, 1.7, kind === 'phone' ? 2.5 : 3) * E

  const under = [] // behind the cards
  const over = [] // on the cards
  const labels = []
  const order = model.clusters.map((c) => c.id)

  /* ---------- outlines ---------- */
  for (const id of order) {
    const z = zones[id]
    const base = { round: 2.4 * E, shake: 0.5 * E, step: 8 * E, seed: `zone-${id}` }
    under.push({ d: box(z, base), tone: id, w: pen, kind: 'zone' })
    if (id === 'contact') under.push({ d: box(grow(z, 0.75 * E), { ...base, seed: 'zone-contact-2', round: 3 * E }), tone: id, w: pen, kind: 'zone' })
  }

  /* ---------- arrows ---------- */
  const lines = []
  const add = (pts, tone, text, opt = {}) => {
    // routes given by a few corners are rounded first, then drawn by hand
    const line = pts.length < 10 ? round(pts) : pts
    lines.push({ pts: waver(line, { shake: 0.6 * E, step: 3.4 * E, seed: `${tone}-${lines.length}` }), tone, text, ...opt })
  }
  const half = me.w / 2
  const used = {}
  const slot = (id, side) => (used[`${id}/${side}`] = (used[`${id}/${side}`] || 0) + 1) - 1

  for (const c of model.clusters) {
    const z = zones[c.id]
    const up = foot(z) <= me.y
    const side = z.x >= half || right(z) <= -half
    if (side && !(foot(z) < me.y + E || z.y > foot(me) - E)) add(connect(me, z, { axis: 'x', from: c.id === 'work' ? 0.62 : 0.5, to: 0.4, bow: 0.9 * E }), 'ink', c.verb, { first: true })
    else if (side && wide) {
      // from the corner of the name out to a cluster that stands above or below it
      const dir = z.x > 0 ? 1 : -1
      const p = [dir * (half + 0.3 * E), (z.y + z.h / 2 < 0 ? me.y : foot(me)) + (z.y + z.h / 2 < 0 ? 2 : -2) * E]
      const q = [(dir > 0 ? z.x : right(z)) - dir * 0.7 * E, clamp(p[1], z.y + z.h * 0.35, foot(z) - z.h * 0.3)]
      add(cubic(p, [p[0] + dir * 5 * E, p[1]], [q[0] - dir * 4 * E, q[1]], q), 'ink', c.verb, { first: true })
    } else {
      const lo = Math.max(z.x, me.x)
      const hi = Math.min(right(z), right(me))
      const x = hi > lo ? lo + (hi - lo) * (c.id === 'projects' && wide ? 0.4 : 0.5) : clamp(midX(z), me.x, right(me))
      // a cluster two rows down is reached past the edge of the one between, never through it
      const between = Object.entries(zones).some(([id, r]) => id !== 'me' && id !== c.id && r.x < Math.max(x, z.x + 2 * E) && right(r) > Math.min(x, right(z) - 2 * E) - E && (up ? r.y > foot(z) && foot(r) < me.y : r.y > foot(me) && foot(r) < z.y))
      if (between) continue
      const p = [x, up ? me.y - 0.5 * E : foot(me) + 0.5 * E]
      const q = [clamp(x + (up ? 1.5 : -1.5) * E, z.x + 2 * E, right(z) - 2 * E), up ? foot(z) + 0.6 * E : z.y - 0.6 * E]
      add(cubic(p, [p[0], (p[1] + q[1]) / 2], [q[0], (p[1] + q[1]) / 2], q), 'ink', c.verb, { first: true })
    }
  }

  let lane = 0
  for (const l of model.links) {
    const a = cards[l.a]
    const b = cards[l.b]
    if (!a || !b) continue
    if (l.kind === 'then') {
      const level = Math.min(foot(a), foot(b)) - Math.max(a.y, b.y) > 0
      if (level) add(connect(a, b, { axis: 'x', from: 0.5, bow: 0.5 * E }), 'blue', l.says, { inside: true })
      else add(connect(a, b, { axis: 'y', from: midX(b) < a.x ? 0.4 : 0.5, to: 0.5, bow: Math.abs(midX(a) - midX(b)) < E ? 0.5 * E : 0 }), 'blue', l.says, { inside: true })
    } else if (l.kind === 'school') {
      if (!wide) continue // upright, the name stands between the two; the notes on both still say it
      const y = me.y - 2.6 * E
      add([[right(a) + 0.6 * E, midY(a)], [me.x + me.w * 0.12, Math.min(y, (midY(a) + y) / 2)], [me.x + me.w * 0.75, y], [half + 3.4 * E, (y + b.y) / 2 + E], [b.x - 0.6 * E, clamp(b.y + 2.4 * E, b.y, foot(b) - E)]], 'blue', l.says)
    } else if (l.kind === 'project') {
      const n = slot(l.b, 'foot')
      add(connect(a, b, { axis: 'y', from: 0.74, to: clamp(0.3 + n * 0.22, 0, 0.9) }), 'red', l.says)
    } else if (!wide) {
      const n = slot(l.b, b.home === 'work' ? 'left' : 'top')
      if (b.home === 'work' && b.x < zones.work.x + 6 * E) add(connect(a, b, { axis: 'x', to: clamp(0.5 + n * 0.2, 0, 0.9) }), 'blue', l.says)
      else if (b.home === 'work') {
        // under the row of jobs and up into the one that is meant
        const floor = Math.max(foot(zones.work) + (1.8 + n) * E, 0)
        const x = b.x + b.w * clamp(0.62 + n * 0.14, 0, 0.9)
        add([[right(a) + 0.5 * E, midY(a)], [zones.work.x - 1.4 * E, (midY(a) + floor) / 2], [zones.work.x + 4 * E, floor], [x - 3 * E, floor], [x, foot(b) + 0.6 * E]], 'blue', l.says)
      } else add(connect(a, b, { axis: 'y', from: 0.6, to: clamp(0.25 + n * 0.2, 0, 0.9) }), 'blue', l.says)
    } else {
      // under the name along its own lane, then up into the job or down onto the project
      const y = foot(me) + (2.2 + (lane % 3) * 1.7) * E
      const start = foot(a) < y - E ? [[midX(a) + E, foot(a) + 0.5 * E], [midX(a) + 5 * E, (foot(a) + y) / 2 + E]] : [[right(a) + 0.5 * E, midY(a)], [me.x - 5.5 * E, (midY(a) + y) / 2]]
      const pts = [...start, [me.x + 2 * E, y]]
      lane++
      if (b.home === 'work') {
        pts.push([half - 4 * E, y])
        const first = b.x < zones.work.x + 6 * E
        const floor = foot(zones.work) + 2.4 * E
        const n = slot(l.b, first ? 'left' : 'foot')
        if (first) pts.push([half + 4 * E, (y + midY(b)) / 2], [b.x - 0.6 * E, clamp(midY(b) + (1 + n) * E, b.y, foot(b) - 0.5 * E)])
        else pts.push([half + 4.5 * E, (y + floor) / 2], [b.x - 2 * E, floor], [b.x + b.w * (0.4 + n * 0.16), (floor + foot(b)) / 2 + E], [b.x + b.w * (0.42 + n * 0.16), foot(b) + 0.6 * E])
      } else {
        const x = b.x + b.w * clamp(0.22 + slot(l.b, 'top') * 0.18, 0, 0.9)
        if (x > me.x + 8 * E) pts.push([(me.x + 2 * E + x) / 2, y + 0.4 * E])
        pts.push([x - 0.6 * E, (y + b.y) / 2 + E], [x, b.y - 0.6 * E])
      }
      // several of these share the way out: their labels stand near the far ends, where they have parted
      add(pts, 'blue', l.says, { late: true })
    }
  }

  /* ---------- labels: the first clear spot along the line ---------- */
  const solid = [grow(me, 0.2 * E), ...Object.values(cards), ...Object.values(titles)]
  const zonesOnly = order.map((id) => grow(zones[id], 0.3 * E))
  const taken = []
  for (const l of lines) {
    if (!l.text) continue
    const size = l.inside ? Math.min(size_ * 0.86, 1.8 * E) : size_
    const rows = l.inside || inkOf(l.text, size) < 13.5 * E ? [l.text] : split(l.text, (t) => inkOf(t, size))
    const w = Math.max(...rows.map((t) => inkOf(t, size))) + 0.3 * E
    const h = rows.length * size * 0.95
    let pick = null
    // first a spot no other line runs through, then one clear of the clusters, then any that covers no words
    const crossing = (r) => lines.some((o) => o !== l && o.pts.some((p) => p[0] > r.x && p[0] < right(r) && p[1] > r.y && p[1] < foot(r)))
    for (const [walls, open] of [[l.inside ? solid : [...solid, ...zonesOnly], true], [l.inside ? solid : [...solid, ...zonesOnly], false], [solid, false]]) {
      for (const t of l.late ? [0.84, 0.78, 0.9, 0.7, 0.62, 0.5, 0.4, 0.3] : [0.5, 0.4, 0.6, 0.3, 0.7, 0.22, 0.78, 0.14, 0.86]) {
        const [x, y] = at(l.pts, t)
        const [x2, y2] = at(l.pts, Math.min(1, t + 0.04))
        const flat = Math.abs(x2 - x) > Math.abs(y2 - y)
        const beside = [[w / 2 + 0.5 * E, 0], [-w / 2 - 0.5 * E, 0]]
        const above = [[0, -h / 2 - 0.45 * E], [0, h / 2 + 0.5 * E]]
        const spots = flat ? [...above, ...beside, [0, 0]] : [...beside, [0, 0]]
        for (const [dx, dy] of spots) {
          const r = { x: x + dx - w / 2, y: y + dy - h / 2, w, h }
          if (walls.some((o) => hits(r, o)) || taken.some((o) => hits(r, o)) || (open && crossing(r))) continue
          pick = r
          break
        }
        if (pick) break
      }
      if (pick) break
    }
    if (!pick) continue // no room at all: the line stays, and the note says what it means
    taken.push(pick)
    labels.push({ x: midX(pick), y: pick.y, rows, size, tone: l.tone })
  }
  for (const l of lines) {
    // a very short arrow is drawn lighter, or it would be a blot
    const long = Math.hypot(l.pts[0][0] - l.pts[l.pts.length - 1][0], l.pts[0][1] - l.pts[l.pts.length - 1][1])
    const w = Math.min(pen * (l.first ? 1.1 : 0.9), long * 0.13)
    under.push({ d: smooth(l.pts), tone: l.tone, w, kind: 'arrow' }, { d: head(l.pts, Math.min(1.25 * E, long * 0.45)), tone: l.tone, w, kind: 'arrow' })
  }

  /* ---------- loops round the skills, and the marks on the cards ---------- */
  for (const r of seen.clusters.skills?.cards || []) under.push({ d: loop(grow(cards[r.id], 0.2 * E), { shake: 0.35 * E, seed: r.id }), tone: 'skills', w: pen, kind: 'loop' })
  for (const k of seen.sketches) {
    const title = move(k.title, k.home)
    const parts = k.parts.map((p) => move(p, k.home))
    over.push({ d: box(title, { round: 0.5 * E, shake: 0.14 * E, step: 4 * E, seed: `${k.id}-t` }), tone: 'ink', w: 0.13 * E, kind: 'sketch' })
    parts.forEach((p, i) => {
      over.push({ d: box(p, { round: 0.4 * E, shake: 0.14 * E, step: 3 * E, seed: `${k.id}-${i}` }), tone: 'red', w: 0.12 * E, kind: 'sketch' })
      const x = clamp(title.x + title.w * ((i + 1) / (parts.length + 1)), title.x + E, right(title) - E)
      const pts = [[midX(p), foot(p) + 0.15 * E], [(midX(p) * 2 + x) / 3 + 0.1 * E, (foot(p) + title.y) / 2], [x, title.y - 0.2 * E]]
      // a part in the upper of two rows points down between the ones below, so its line stops short of them
      if (parts.some((o) => o !== p && o.y > foot(p) && o.x < Math.max(x, midX(p)) + 0.3 * E && right(o) > Math.min(x, midX(p)) - 0.3 * E)) return
      over.push({ d: smooth(pts), tone: 'red', w: 0.12 * E, kind: 'sketch' }, { d: head(pts, 0.5 * E), tone: 'red', w: 0.12 * E, kind: 'sketch' })
    })
  }
  for (const n of notes) over.push({ d: loop(grow(n.rect, 0.22 * E), { shake: 0.1 * E, seed: `note-${n.id}`, square: 4.5, turns: 1.05 }), tone: 'red', w: 0.07 * E, kind: 'ring' })

  /* ---------- where the "next" button goes ---------- */
  const stops = [{ id: 'me', rect: me, part: 1, of: 1 }]
  for (const id of order) {
    const z = id === 'contact' ? grow(zones[id], 0.8 * E) : zones[id]
    const b = Math.min((W - 24) / z.w, H / z.h) * E
    if (b >= MIN_READ) {
      stops.push({ id, rect: z, part: 1, of: 1 })
      continue
    }
    // too much to read at once: go down it a screenful of rows at a time
    const room = (H / Math.max(MIN_READ, Math.min(17, ((W - 24) / z.w) * E))) * E
    const rows = []
    for (const r of Object.values(cards).filter((c) => c.home === id).sort((a, b) => a.y - b.y)) {
      const last = rows[rows.length - 1]
      if (last && r.y < last.y1 - E) last.y1 = Math.max(last.y1, foot(r))
      else rows.push({ y0: r.y, y1: foot(r) })
    }
    rows[0].y0 = z.y
    const pages = []
    for (const r of rows) {
      const p = pages[pages.length - 1]
      if (p && r.y1 - p.y0 <= room) p.y1 = r.y1
      else pages.push({ ...r })
    }
    pages.forEach((p, i) => stops.push({ id, rect: { x: z.x, y: p.y0 - 0.6 * E, w: z.w, h: p.y1 - p.y0 + 1.6 * E }, part: i + 1, of: pages.length }))
  }

  return { zones, titles, cards, notes, bounds, far, under, over, labels, lettering: size_, stops, order }
}

// two lines, as even as the words allow
function split(text, widthOf) {
  const w = text.split(' ')
  let best = [text]
  let least = widthOf(text)
  for (let i = 1; i < w.length; i++) {
    const rows = [w.slice(0, i).join(' '), w.slice(i).join(' ')]
    const most = Math.max(...rows.map(widthOf))
    if (most < least) {
      least = most
      best = rows
    }
  }
  return best
}

/* ------------------------------------------------------------------ right to left */

// For right-to-left scripts the plan is worked out as if from left to right, then turned over.
const turnRect = (r) => ({ ...r, x: -r.x - r.w })
export const turnInner = (r, w) => ({ ...r, x: w - r.x - r.w })
export function turnPlan(p) {
  const all = (o) => Object.fromEntries(Object.entries(o).map(([k, r]) => [k, turnRect(r)]))
  // the numbers in a path come in pairs, so every first one changes sign
  const path = (l) => ({ ...l, d: l.d.replace(/(-?\d+) (-?\d+)/g, (_, x, y) => `${-x} ${y}`) })
  return {
    ...p,
    zones: all(p.zones),
    titles: all(p.titles),
    cards: all(p.cards),
    notes: p.notes.map((n) => ({ ...n, rect: turnRect(n.rect) })),
    bounds: turnRect(p.bounds),
    under: p.under.map(path),
    over: p.over.map(path),
    labels: p.labels.map((l) => ({ ...l, x: -l.x })),
    stops: p.stops.map((s) => ({ ...s, rect: turnRect(s.rect) })),
  }
}
