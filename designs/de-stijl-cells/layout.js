// The composition. Nothing here knows about React or the page: it turns "how much does each
// part hold" into lines on a grid, and moves those same lines when a cell is opened.
//
// A plan is a set of named lines. Every cell names the four lines around it, so a cell can never
// leave its neighbours: moving a line moves every cell that touches it. '0' and '1' are the edges.

export const SECTIONS = ['about', 'experience', 'projects', 'skills', 'education', 'contact']

// cell: [left, right, top, bottom]
const WIDE = [
  {
    void1: ['0', 'A', '0', 'P'], about: ['A', 'B', '0', 'P'], skills: ['B', '1', '0', 'P'],
    experience: ['0', 'C', 'P', '1'], projects: ['C', 'B', 'P', 'Q'], void2: ['C', 'B', 'Q', '1'],
    education: ['B', '1', 'P', 'R'], contact: ['B', '1', 'R', '1'],
  },
  {
    void1: ['0', 'A', '0', 'S'], experience: ['0', 'A', 'S', '1'], about: ['A', 'B', '0', 'P'],
    skills: ['B', '1', '0', 'T'], education: ['B', '1', 'T', 'P'], projects: ['A', 'C', 'P', '1'],
    void2: ['C', '1', 'P', 'Q'], contact: ['C', '1', 'Q', '1'],
  },
  {
    about: ['0', 'B', '0', 'P'], skills: ['B', '1', '0', 'S'], void1: ['B', '1', 'S', 'P'],
    experience: ['0', 'C', 'P', '1'], projects: ['C', 'B', 'P', 'Q'], void2: ['C', 'B', 'Q', '1'],
    education: ['B', '1', 'P', 'R'], contact: ['B', '1', 'R', '1'],
  },
  {
    skills: ['0', 'A', '0', 'S'], void1: ['0', 'A', 'S', 'P'], about: ['A', '1', '0', 'P'],
    education: ['0', 'C', 'P', 'Q'], void2: ['C', 'B', 'P', 'Q'], experience: ['0', 'B', 'Q', '1'],
    projects: ['B', '1', 'P', 'R'], contact: ['B', '1', 'R', '1'],
  },
]
const TALL = [
  {
    void1: ['0', 'B', '0', 'S'], skills: ['B', '1', '0', 'S'], about: ['0', '1', 'S', 'P'],
    experience: ['0', 'A', 'P', 'R'], void2: ['0', 'A', 'R', '1'], projects: ['A', '1', 'P', 'Q'],
    education: ['A', 'C', 'Q', '1'], contact: ['C', '1', 'Q', '1'],
  },
  {
    void1: ['0', 'A', '0', 'S'], education: ['0', 'A', 'S', 'P'], about: ['A', '1', '0', 'P'],
    experience: ['0', 'B', 'P', 'R'], skills: ['B', '1', 'P', 'Q'], void2: ['B', '1', 'Q', 'R'],
    projects: ['0', 'C', 'R', '1'], contact: ['C', '1', 'R', '1'],
  },
  {
    about: ['0', 'B', '0', 'P'], skills: ['B', '1', '0', 'S'], void1: ['B', '1', 'S', 'P'],
    experience: ['0', 'A', 'P', 'R'], projects: ['A', '1', 'P', 'Q'], education: ['A', '1', 'Q', 'R'],
    void2: ['0', 'C', 'R', '1'], contact: ['C', '1', 'R', '1'],
  },
  {
    skills: ['0', 'A', '0', 'S'], void1: ['A', '1', '0', 'S'], about: ['0', '1', 'S', 'P'],
    experience: ['0', 'B', 'P', 'R'], projects: ['B', '1', 'P', 'Q'], education: ['B', '1', 'Q', 'R'],
    void2: ['0', 'C', 'R', '1'], contact: ['C', '1', 'R', '1'],
  },
]

// cols x rows, the narrowest and lowest the name's cell may be, and the least a labelled cell
// (sliver), a missing part (missing) and a plain rectangle (rest) keep of the width and height while another cell is open
export const FORMATS = {
  d: { cols: 12, rows: 8, plans: WIDE, nameW: 6, nameH: 3, sliver: [0.1, 0.1], missing: [0.07, 0.07], rest: [0.045, 0.05] },
  t: { cols: 8, rows: 12, plans: TALL, nameW: 6, nameH: 3, sliver: [0.12, 0.072], missing: [0.085, 0.052], rest: [0.06, 0.036] },
  p: { cols: 4, rows: 10, plans: TALL, nameW: 4, nameH: 3, strip: 56 },
}

const PARTS = SECTIONS.filter((k) => k !== 'about')
const isVoid = (k) => k.startsWith('void')
const order = (id) => (id === '0' ? -1 : id === '1' ? 1 : 0)

// a small seeded generator: the same person always gets the same picture
function seeded(text) {
  let h = 2166136261
  for (const ch of String(text)) h = Math.imul(h ^ ch.codePointAt(0), 16777619)
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507)
    h = Math.imul(h ^ (h >>> 13), 3266489909)
    h ^= h >>> 16
    return (h >>> 0) / 4294967296
  }
}

// How large each cell would like to be, as a share of the whole field.
// weights: { experience, projects, … } where 0 means the part is missing.
function targets(weights, longName) {
  const about = longName ? 0.32 : 0.27
  const share = { about, void1: 0.055, void2: 0.055 }
  const filled = SECTIONS.filter((k) => k !== 'about' && weights[k] > 0)
  const missing = SECTIONS.filter((k) => k !== 'about' && !weights[k])
  for (const k of missing) share[k] = 1 / 12
  const free = 1 - about - 0.11 - missing.length / 12
  const pull = (k) => Math.pow(weights[k], 0.8)
  const sum = filled.reduce((n, k) => n + pull(k), 0)
  for (const k of filled) share[k] = Math.min(1 / 3, Math.max(1 / 12, (free * pull(k)) / sum))
  return share
}

const WEIGHT = { experience: 1, projects: 0.95, skills: 0.55, education: 0.3 }

function score(plan, pos, f, want, longName, has) {
  const units = f.cols * f.rows
  let bad = 0
  let mass = 0
  let mx = 0
  let my = 0
  const w = {}
  const areas = {}
  for (const k in plan) {
    const [l, r, t, b] = plan[k]
    const cw = pos.x[r] - pos.x[l]
    const ch = pos.y[b] - pos.y[t]
    if (cw < 1 || ch < 1) return Infinity
    w[k] = cw
    areas[k] = cw * ch
    const area = (cw * ch) / units
    bad += (isVoid(k) ? 0.7 : k === 'experience' ? 4 : 3) * Math.abs(Math.log(area / want[k]))
    if (!isVoid(k)) {
      if (cw * ch < Math.floor(units / 12)) bad += 14 // a twelfth, in whole squares
      if (area > 1 / 3 + 1e-9) bad += 6
      const ratio = Math.max((cw / f.cols) / (ch / f.rows), (ch / f.rows) / (cw / f.cols))
      if (k !== 'about' && ratio > 3) bad += ratio - 3
    }
    const g = has[k] ? WEIGHT[k] || 0 : 0
    mass += g * area
    mx += g * area * (pos.x[l] + cw / 2) / f.cols
    my += g * area * (pos.y[t] + ch / 2) / f.rows
  }
  // a part that holds more should never get a smaller cell than one that holds less
  for (const a of PARTS) {
    for (const b of PARTS) {
      if (has[a] && has[b] && want[a] > want[b] * 1.12) bad += areas[a] < areas[b] ? 6 : areas[a] === areas[b] ? 1.1 : 0
    }
  }
  bad += 20 * Math.max(0, f.nameW - w.about)
  bad += 20 * Math.max(0, f.nameH + (longName ? 1 : 0) - (pos.y[plan.about[3]] - pos.y[plan.about[2]]))
  // the name has the widest cell
  for (const k in w) if (k !== 'about' && w[k] > w.about) bad += 1.5
  // nothing sits on the middle
  for (const id in pos.x) if (order(id) === 0 && pos.x[id] * 2 === f.cols) bad += f.cols > 4 ? 0.9 : 0.2
  for (const id in pos.y) if (order(id) === 0 && pos.y[id] * 2 === f.rows) bad += 0.6
  // but the colours still balance: their common weight stays near the middle
  if (mass) bad += 3 * Math.max(0, Math.abs(mx / mass - 0.5) - 0.14) + 2 * Math.max(0, Math.abs(my / mass - 0.5) - 0.2)
  return bad
}

const linesOf = (plan) => {
  const x = new Set()
  const y = new Set()
  for (const [l, r, t, b] of Object.values(plan)) {
    for (const id of [l, r]) if (order(id) === 0) x.add(id)
    for (const id of [t, b]) if (order(id) === 0) y.add(id)
  }
  return { x: [...x], y: [...y] }
}

// The resting composition for one format: try every plan from several starts, push single lines
// one track at a time while that helps, and keep the best.
export function compose(format, weights, name, longName) {
  const f = FORMATS[format]
  const want = targets(weights, longName)
  const has = { ...weights, about: 1 }
  const rnd = seeded(name + format)
  let best = null
  for (const plan of f.plans) {
    const ids = linesOf(plan)
    const taste = rnd() * 0.8 // two people with alike careers still get their own plan
    for (let start = 0; start < 10; start++) {
      let pos = null
      let now = Infinity
      for (let i = 0; i < 300 && now === Infinity; i++) {
        pos = { x: { 0: 0, 1: f.cols }, y: { 0: 0, 1: f.rows } }
        for (const id of ids.x) pos.x[id] = 1 + Math.floor(rnd() * (f.cols - 1))
        for (const id of ids.y) pos.y[id] = 1 + Math.floor(rnd() * (f.rows - 1))
        now = score(plan, pos, f, want, longName, has)
      }
      for (let moved = now < Infinity; moved; ) {
        moved = false
        for (const axis of ['x', 'y']) {
          for (const id of ids[axis]) {
            for (const step of [-2, -1, 1, 2]) {
              pos[axis][id] += step
              const next = score(plan, pos, f, want, longName, has)
              if (next < now - 1e-6) {
                now = next
                moved = true
              } else pos[axis][id] -= step
            }
          }
        }
      }
      const total = Math.round((now + taste) * 1e6) / 1e6
      if (now < Infinity && (!best || total < best.total)) best = { total, plan, pos: { x: { ...pos.x }, y: { ...pos.y } } }
    }
  }
  return { format, plan: best.plan, pos: best.pos }
}

// The black lines of a resting composition, verticals first, each as [x0, y0, x1, y1] in shares.
export function strokes({ format, plan, pos }) {
  const { cols, rows } = FORMATS[format]
  const cells = Object.values(plan).map(([l, r, t, b]) => [pos.x[l], pos.x[r], pos.y[t], pos.y[b]])
  const run = (n, m, edge) => {
    const found = []
    for (let i = 1; i < n; i++) {
      for (let j = 0, from = -1; j <= m; j++) {
        const on = j < m && cells.some((c) => edge(c, i, j))
        if (on && from < 0) from = j
        if (!on && from >= 0) {
          found.push([i / n, from / m, j / m])
          from = -1
        }
      }
    }
    return found
  }
  const v = run(cols, rows, (c, i, j) => c[0] === i && c[2] <= j && j < c[3])
  const h = run(rows, cols, (c, i, j) => c[2] === i && c[0] <= j && j < c[1])
  return [...v.map(([x, a, b]) => [x, a, x, b]), ...h.map(([y, a, b]) => [a, y, b, y])]
}

// Places the lines of one axis so that `open` is as long as the others' smallest sizes allow.
// The remaining lines stay where they rest unless they are pushed.
function push(plan, rest, open, side, least) {
  const at = { 0: 0, 1: 1 }
  const spans = Object.entries(plan).map(([k, c]) => [c[side], c[side + 1], least(k)])
  const lo = (id) => (id in at ? at[id] : Math.max(...spans.filter((s) => s[1] === id).map((s) => lo(s[0]) + s[2])))
  const hi = (id) => (id in at ? at[id] : Math.min(...spans.filter((s) => s[0] === id).map((s) => hi(s[1]) - s[2])))
  const a = plan[open][side]
  const b = plan[open][side + 1]
  at[a] = lo(a)
  at[b] = hi(b)
  const ids = Object.keys(rest).filter((id) => !(id in at)).sort((m, n) => rest[m] - rest[n])
  for (const id of ids) {
    const from = lo(id)
    const to = hi(id)
    at[id] = Math.min(to, Math.max(from, rest[id]))
  }
  return at
}

const pct = (n) => `${Math.round(n * 1e4) / 100}%`

// Where every cell is: { x, y, w, h } as CSS lengths, and which sides lie on the edge of the field.
// open: a section or null. nudge: a section whose lines give a little, or null.
// len(k): how long the label of k is, used to share out the strip on a phone.
export function place(composition, { open = null, nudge = null, has, len }) {
  const { format, plan, pos } = composition
  const f = FORMATS[format]
  const rest = { x: {}, y: {} }
  for (const id in pos.x) rest.x[id] = pos.x[id] / f.cols
  for (const id in pos.y) rest.y[id] = pos.y[id] / f.rows

  if (open && f.strip) {
    // phone: the open cell takes everything above one strip of slivers
    const out = {}
    const others = [...SECTIONS.filter((k) => k !== open), 'void1', 'void2']
    const size = (k) => (isVoid(k) ? 0 : has[k] ? len(k) + 1.6 : 1.5)
    const sum = others.reduce((n, k) => n + size(k), 0)
    let x = 0
    for (const k of others) {
      const w = size(k) / sum
      out[k] = { x: pct(x), w: pct(w), y: `calc(100% - ${f.strip}px)`, h: `${f.strip}px`, edge: [x === 0, x + w > 0.9999, false, true], gone: w === 0 }
      x += w
    }
    out[open] = { x: '0%', w: '100%', y: '0%', h: `calc(100% - ${f.strip}px)`, edge: [true, true, true, false] }
    return out
  }

  let at = rest
  if (open) {
    const least = (side) => (k) => (isVoid(k) ? f.rest : has[k] ? f.sliver : f.missing)[side]
    at = { x: push(plan, rest.x, open, 0, least(0)), y: push(plan, rest.y, open, 2, least(1)) }
  } else if (nudge) {
    // the cell under the pointer pushes its own lines a third of a track, never the name's
    at = { x: { ...rest.x }, y: { ...rest.y } }
    const [l, r, t, b] = plan[nudge]
    const free = (id) => order(id) === 0 && (nudge === 'about' || !plan.about.includes(id))
    if (free(l)) at.x[l] -= 0.33 / f.cols
    if (free(r)) at.x[r] += 0.33 / f.cols
    if (free(t)) at.y[t] -= 0.33 / f.rows
    if (free(b)) at.y[b] += 0.33 / f.rows
  }
  const out = {}
  for (const k in plan) {
    const [l, r, t, b] = plan[k]
    out[k] = {
      x: pct(at.x[l]), w: pct(at.x[r] - at.x[l]), y: pct(at.y[t]), h: pct(at.y[b] - at.y[t]),
      edge: [l === '0', r === '1', t === '0', b === '1'],
    }
  }
  return out
}
