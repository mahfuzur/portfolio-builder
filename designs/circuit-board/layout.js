// Places every part on the board and has the wires routed. All positions are worked out in
// cells of 12px, so pads, pins and copper share one grid, and turned into pixels at the end.
import { nameLines, widthOf } from './model.js'
import { routeAll } from './router.js'

export const U = 12
const TRUNK = 5 // the column of the main bus
const LETTER = 0.54 // width of one letter of the legend face, in ems

export const FORMS = {
  desktop: { jobs: 8, bankCols: 2, chip: 24, legend: 42, name: 58, stacked: false, banksWide: 179 },
  tablet: { jobs: 3, bankCols: 2, chip: 22, legend: 37, name: 46, stacked: false, banksWide: 92, w: 110 },
  phone: { jobs: 2, bankCols: 1, chip: 18, legend: 29, name: 35, stacked: true, banksWide: 50, w: 64 },
}

const sum = (list) => list.reduce((a, b) => a + b, 0)
const clamp = (v, a, b) => Math.min(b, Math.max(a, v))
const even = (n) => n + (n % 2)
const chunk = (list, n) => Array.from({ length: Math.ceil(list.length / n) }, (_, i) => list.slice(i * n, (i + 1) * n))

// Sets boxes of width w as near as possible to where each wants to be, in order, inside a..b.
function spread(items, a, b, gap) {
  const x = []
  items.forEach((it, i) => x.push(Math.max(a, Math.round(it.want - it.w / 2), i ? x[i - 1] + items[i - 1].w + gap : a)))
  let edge = b
  for (let i = items.length - 1; i >= 0; i--) {
    x[i] = Math.min(x[i], edge - items[i].w)
    edge = x[i] - gap
  }
  return x
}

// corners cut at forty-five degrees
function chamfer(pts, c) {
  const p = pts.filter((q, i) => !i || q[0] !== pts[i - 1][0] || q[1] !== pts[i - 1][1])
  const out = [p[0]]
  for (let i = 1; i < p.length - 1; i++) {
    const [a, b, d] = [p[i - 1], p[i], p[i + 1]]
    const k = Math.min(c, Math.hypot(b[0] - a[0], b[1] - a[1]) / 2, Math.hypot(d[0] - b[0], d[1] - b[1]) / 2)
    const toward = (q) => {
      const l = Math.hypot(q[0] - b[0], q[1] - b[1])
      return [b[0] + ((q[0] - b[0]) / l) * k, b[1] + ((q[1] - b[1]) / l) * k]
    }
    out.push(toward(a), toward(d))
  }
  out.push(p[p.length - 1])
  return out
}

// drops the points in the middle of a straight run
function straighten(pts) {
  return pts.filter((p, i) => {
    if (!i || i === pts.length - 1) return true
    const a = pts[i - 1]
    const b = pts[i + 1]
    if (p[2] !== a[2] || p[2] !== b[2]) return true
    return Math.abs((p[0] - a[0]) * (b[1] - p[1]) - (p[1] - a[1]) * (b[0] - p[0])) > 1e-6
  })
}

export const lengthOf = (pts) => pts.reduce((n, p, i) => (i ? n + Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]) : 0), 0)
export const pathOf = (pts) => pts.map((p, i) => `${i ? 'L' : 'M'}${+p[0].toFixed(1)} ${+p[1].toFixed(1)}`).join('')

const cache = new Map()
export function makeBoard(model, opt) {
  const key = `${opt.form}/${opt.w}/${opt.h}`
  let mine = cache.get(model)
  if (!mine) {
    cache.clear() // one résumé at a time is enough to remember
    cache.set(model, (mine = {}))
  }
  return (mine[key] ||= build(model, opt))
}

function build(model, opt) {
  const F = FORMS[opt.form]
  const wide = opt.form === 'desktop'
  const { me, jobs, boxes, side, banks, studies, contact, wires, home } = model
  const wiresOf = (id) => wires.filter((w) => (w.kind === 'used' || w.kind === 'belongs') && (w.a === id || w.b === id)).length

  /* ---------- how large is each part? ---------- */
  const chips = jobs.map((j) => {
    const links = wiresOf(j.id)
    // a pin for each point, four to sixteen, and more only when the wiring needs them
    const pins = even(Math.max(4, Math.min(16, j.points.length), links ? links + 2 : 0))
    return { id: j.id, w: Math.max(18, pins + 2), h: 10, pins, points: Math.min(16, j.points.length) }
  })
  const lids = [...boxes, ...side].map((p) => ({ id: p.id, w: Math.max(18, wiresOf(p.id) + 2), h: 8, home: home[p.id] }))
  const trays = banks.map((b) => {
    const cols = F.bankCols === 2 && b.items.length > 2 ? 2 : 1
    const rows = Math.ceil(b.items.length / cols)
    return { bank: b, cols, rows, w: cols * 20 + 1, h: rows * 4 + 4 }
  })

  /* ---------- the width of the board ---------- */
  const studyW = 30
  const studyCols = wide ? (studies.length > 4 ? 2 : 1) : Math.max(1, Math.floor(((F.w || 0) - 17) / studyW))
  const left = wide ? (studies.length ? 13 + studyCols * studyW + 2 : 14) : 10
  const jobRows = chunk(chips, F.jobs)
  const trayRows = []
  for (const t of trays) {
    const row = trayRows[trayRows.length - 1]
    if (row && sum(row.map((x) => x.w)) + t.w + row.length * 5 <= F.banksWide) row.push(t)
    else trayRows.push([t])
  }
  const W = Math.max(
    opt.w,
    F.w || 0,
    ...jobRows.map((r) => left + sum(r.map((c) => c.w)) + r.length * 6 + 4),
    ...trayRows.map((r) => 18 + sum(r.map((t) => t.w)) + (r.length - 1) * 5),
    contact.length * 5 + 22
  )
  const right = W - 5

  /* ---------- the legend beside the central chip ---------- */
  const name = nameLines(me.name)
  const nameSize = Math.round(F.name * name.scale)
  const room = (F.legend * U) / LETTER
  const lines = (text, size) => (text ? Math.ceil((widthOf(text) * 1.08 * size) / room) : 0)
  const role = me.role || me.where
  const legendH = Math.ceil((Math.max(1, lines(role, 18)) * 24 + name.lines.length * nameSize * 1.08 + 14 + lines(me.line, 18) * 25 + 48) / U)
  const coreW = F.stacked ? F.legend : F.chip + 3 + F.legend
  const coreH = F.stacked ? F.chip + 3 + legendH : Math.max(F.chip, legendH)

  /* ---------- top to bottom ---------- */
  const above = jobRows.length <= 2 ? jobRows.length : Math.ceil(jobRows.length / 2)
  const blocks = jobRows.map((row) => ({ row, lids: lids.filter((l) => row.some((c) => c.id === l.home)) }))
  const strays = lids.filter((l) => !l.home)
  const upper = blocks.slice(0, above).reverse()
  if (strays.length) {
    if (!upper.length) upper.push({ row: [], lids: [] })
    upper[0].lids.push(...strays)
  }
  const lower = blocks.slice(above)
  const busy = wires.filter((w) => w.kind === 'used').length

  const plan = (slack) => {
    const at = {} // id -> x, y, w, h in cells
    const titles = []
    const seats = []
    let y = 6
    let gaps = 0
    const gap = (n) => {
      gaps++
      y += n + slack
    }

    // education: the supply corner
    const inletH = Math.max(9, studies.length * 2 + 3)
    const inlet = { x: 1, y: 10, w: 8, h: inletH }
    if (studies.length) titles.push({ text: 'Education', x: 14, y: 6 })
    studies.forEach((e, i) => {
      at[e.id] = { x: 14 + (i % studyCols) * studyW, y: 10 + Math.floor(i / studyCols) * 13, w: 11, h: 11 }
    })
    const supplyEnd = 10 + Math.max(inletH, Math.ceil(studies.length / studyCols) * 13)
    if (!wide) y = supplyEnd + 3

    const layBlock = (b) => {
      if (b.row.length) {
        const span = right - left
        const n = b.row.length
        const pitch = wide ? clamp(span / n, Math.max(...b.row.map((c) => c.w)) + 6, 31) : span / n
        const mid = wide ? clamp(W / 2, left + (pitch * n) / 2, right - (pitch * n) / 2) : (left + right) / 2
        b.row.forEach((c, i) => (c.want = mid + (i - (n - 1) / 2) * pitch))
      }
      const xs = spread(b.row, left, right, 5)
      if (b.lids.length) {
        const homes = Object.fromEntries(b.row.map((c, i) => [c.id, xs[i] + c.w / 2]))
        const free = b.lids.filter((l) => !l.home)
        const alone = free.length === b.lids.length
        free.forEach((l, i) => (l.want = alone && !b.row.length ? left + ((i + 0.5) * (right - left)) / free.length : right - 9))
        for (const l of b.lids) if (l.home) l.want = homes[l.home]
        const cap = Math.max(1, Math.floor((right - left + 5) / (Math.max(...b.lids.map((l) => l.w)) + 5)))
        const count = Math.ceil(b.lids.length / cap)
        const sorted = [...b.lids].sort((p, q) => p.want - q.want)
        titles.push({ text: 'Projects', x: 0, y, row: sorted.filter((_, i) => i % count === 0).map((l) => l.id) })
        y += 4
        for (let r = 0; r < count; r++) {
          const row = sorted.filter((_, i) => i % count === r)
          if (alone) row.forEach((l, i) => (l.want = left + ((i + 0.5) * (right - left)) / row.length))
          spread(row, left, right, 5).forEach((x, i) => (at[row[i].id] = { x, y, w: row[i].w, h: 8 }))
          y += 8
          if (r < count - 1) y += 6
        }
        gap(b.row.length ? 6 + Math.min(6, Math.round(b.lids.length * 0.7)) : 6)
      }
      if (b.row.length) {
        titles.push({ text: 'Work', x: 0, y, row: b.row.map((c) => c.id) })
        y += 4
        b.row.forEach((c, i) => (at[c.id] = { x: xs[i], y, w: c.w, h: 10 }))
        y += 10
      }
    }

    upper.forEach((b, i) => {
      layBlock(b)
      gap(i === upper.length - 1 ? 7 + Math.min(8, Math.round(busy * 0.35)) : 4 + Math.min(6, Math.round(busy * 0.2)))
    })
    const coreX = Math.round((W - coreW) / 2)
    if (!upper.length) y += 4
    if (wide && coreX < left) y = Math.max(y, supplyEnd + 3)
    const core = { x: F.stacked ? coreX + Math.round((F.legend - F.chip) / 2) : coreX, y: F.stacked ? y : y + Math.round((coreH - F.chip) / 2), w: F.chip, h: F.chip }
    const legend = F.stacked ? { x: coreX, y: y + F.chip + 3, w: F.legend, h: legendH } : { x: coreX + F.chip + 3, y: y + Math.round((coreH - legendH) / 2), w: F.legend, h: legendH }
    at.me = core
    y += coreH

    for (const row of trayRows) {
      gap(5 + Math.min(6, Math.round(busy * 0.3)))
      const free = right - left0(wide) - sum(row.map((t) => t.w))
      const between = free / (row.length + 1)
      let x = left0(wide) + between
      row.forEach((t, i) => {
        // the pads of a single column face the nearer edge of the board
        const flip = t.cols === 1 && i >= row.length / 2
        seats.push({ ...t, x: Math.round(x), y, flip })
        t.bank.items.forEach((s, k) => {
          const c = t.cols === 2 ? k % 2 : flip ? 1 : 0
          const r = t.cols === 2 ? k >> 1 : k
          at[s.id] = { x: Math.round(x) + 1 + (t.cols === 2 && c ? 20 : 0), y: y + 3 + r * 4, w: 19, h: 4, right: Boolean(c) }
        })
        x += t.w + between
      })
      y += Math.max(...row.map((t) => t.h))
    }

    lower.forEach((b) => {
      gap(5 + Math.min(6, Math.round(busy * 0.2)))
      layBlock(b)
    })

    let edge = null
    if (contact.length) {
      gap(6)
      const pitch = clamp(Math.floor((W - 22) / contact.length), 5, 10)
      const span = pitch * (contact.length - 1) + 4
      const x0 = Math.round((W - span) / 2)
      titles.push({ text: 'Contact', x: x0, y: y - 3, w: 10 })
      contact.forEach((c, i) => (at[c.id] = { x: x0 + i * pitch, y, w: 4, h: 12 }))
      y += 12
      edge = { x0: x0 - 3, x1: x0 + span + 3, step: 4 }
    } else gap(5)
    return { at, titles, seats, inlet, core, legend, edge, supplyEnd, H: y, gaps }
  }
  let p = plan(0)
  if (p.H < opt.h) p = plan(Math.min(9, Math.floor((opt.h - p.H) / p.gaps)))
  const { at, titles, seats, inlet, core, legend, edge } = p
  const H = Math.max(p.H, inlet.y + inlet.h + 8)
  const floor = edge ? H - edge.step : H // where the board ends beside the edge connector

  for (const t of titles)
    if (t.row) {
      t.x = Math.min(...t.row.map((id) => at[id].x))
      t.y = Math.min(...t.row.map((id) => at[id].y)) - 4
    }

  /* ---------- what is in the way ---------- */
  const cols = W + 1
  const rows = H + 1
  const N = cols * rows
  const block = new Uint8Array(N * 2)
  const soft = new Float32Array(N * 2)
  const cell = (x, y, l = 0) => y * cols + x + l * N
  const fill = (table, layers, x0, y0, x1, y1, v, add) => {
    for (const l of layers)
      for (let y = Math.max(0, y0); y <= Math.min(rows - 1, y1); y++)
        for (let x = Math.max(0, x0); x <= Math.min(cols - 1, x1); x++) table[cell(x, y, l)] = add ? table[cell(x, y, l)] + v : v
  }
  const wall = (x0, y0, x1, y1, layers = [0]) => fill(block, layers, x0, y0, x1, y1, 1)
  const slow = (x0, y0, x1, y1, v, layers = [0]) => fill(soft, layers, x0, y0, x1, y1, v, true)
  const BOTH = [0, 1]

  wall(0, 0, 1, H, BOTH)
  wall(W - 1, 0, W, H, BOTH)
  wall(0, 0, W, 1, BOTH)
  if (edge) {
    wall(0, floor - 1, edge.x0 + 1, H, BOTH)
    wall(edge.x1 - 1, floor - 1, W, H, BOTH)
  } else wall(0, H - 1, W, H, BOTH)
  const holes = [
    [4, 4],
    [W - 4, 4],
    [4, floor - 4],
    [W - 4, floor - 4],
  ]
  for (const [x, y] of holes) wall(x - 3, y - 3, x + 3, y + 3, BOTH)

  const pins = {} // id -> cells a wire may end on
  const pads = {} // id -> the same as points, for drawing
  const setPins = (id, list, through = true) => {
    pads[id] = list
    pins[id] = list.flatMap(([x, y]) => (through ? [cell(x, y), cell(x, y, 1)] : [cell(x, y)]))
  }
  const rowOf = (x, w, n) => Array.from({ length: n }, (_, i) => x + Math.round(w / 2 - (n - 1)) + i * 2)

  for (const c of chips) {
    const a = at[c.id]
    wall(a.x, a.y, a.x + a.w, a.y + a.h)
    slow(a.x, a.y, a.x + a.w, a.y + a.h, 3, [1])
    slow(a.x - 1, a.y - 2, a.x + a.w + 1, a.y + a.h + 2, 0.6)
    const xs = rowOf(a.x, a.w, c.pins / 2)
    // counted as chips are: down one long side and back along the other
    setPins(c.id, [...xs.map((x) => [x, a.y + a.h + 1]), ...[...xs].reverse().map((x) => [x, a.y - 1])])
  }
  for (const l of lids) {
    const a = at[l.id]
    wall(a.x, a.y, a.x + a.w, a.y + a.h)
    slow(a.x, a.y, a.x + a.w, a.y + a.h, 3, [1])
    slow(a.x - 1, a.y - 2, a.x + a.w + 1, a.y + a.h + 2, 0.6)
    const xs = rowOf(a.x, a.w, Math.max(5, Math.ceil(wiresOf(l.id) / 2)))
    setPins(l.id, [...xs.map((x) => [x, a.y + a.h + 1]), ...xs.map((x) => [x, a.y - 1])])
  }
  for (const t of seats) {
    slow(t.x, t.y, t.x + t.w, t.y + t.h, 1, [1])
    slow(t.x, t.y, t.x + t.w, t.y + t.h, 5)
    slow(t.x - 1, t.y - 1, t.x + t.w + 1, t.y + t.h + 1, 0.4)
    for (const s of t.bank.items) {
      const a = at[s.id]
      const pad = a.right ? a.x + a.w - 1 : a.x + 1
      wall(a.right ? pad - 4 : pad, a.y + 1, a.right ? pad : pad + 4, a.y + 3)
      setPins(s.id, [[pad, a.y + 2]], false)
    }
  }
  {
    wall(core.x, core.y, core.x + core.w, core.y + core.h)
    slow(core.x, core.y, core.x + core.w, core.y + core.h, 3, [1])
    slow(legend.x - 1, legend.y, legend.x + legend.w, legend.y + legend.h, 9)
    slow(legend.x - 1, legend.y, legend.x + legend.w, legend.y + legend.h, 2.5, [1])
    const n = Math.floor((core.w - 2) / 2)
    const xs = rowOf(core.x, core.w, n)
    const ys = rowOf(core.y, core.h, n)
    const mid = core.y + core.h / 2
    setPins('me', [
      ...xs.map((x) => [x, core.y + core.h + 1]),
      ...ys.map((y) => [core.x + core.w + 1, y]),
      ...xs.map((x) => [x, core.y - 1]),
      ...ys.filter((y) => Math.abs(y - mid) > 2).map((y) => [core.x - 1, y]),
    ])
  }
  wall(inlet.x, inlet.y - 1, inlet.x + inlet.w, inlet.y + inlet.h, BOTH)
  setPins('inlet', studies.map((_, i) => [inlet.x + inlet.w + 1, inlet.y + 1 + i * 2]))
  for (const e of studies) {
    const a = at[e.id]
    wall(a.x, a.y, a.x + a.w, a.y + a.h)
    slow(a.x, a.y, a.x + a.w, a.y + a.h, 1.5, [1])
    slow(a.x + a.w, a.y, a.x + 29, a.y + a.h, 6)
    setPins(e.id, [
      [a.x - 1, a.y + 6],
      [a.x + 6, a.y + a.h + 1],
    ])
  }
  for (const c of contact) {
    const a = at[c.id]
    wall(a.x, a.y + 1, a.x + a.w, H)
    setPins(c.id, [[a.x + 2, a.y]], false)
  }
  for (const t of titles) slow(t.x - 1, t.y, t.x + (t.w || 10), t.y + 2, 6)
  for (const list of Object.values(pads)) for (const [x, y] of list) wall(x, y, x, y, BOTH)

  /* ---------- the main bus ---------- */
  const midY = core.y + core.h / 2
  const rails = [[[core.x + 2, midY], [TRUNK, midY], [TRUNK, inlet.y + inlet.h - 2]]]
  const lastOf = (row) => at[row[row.length - 1].id]
  for (const r of jobRows) {
    const a = lastOf(r)
    rails.push([[TRUNK, inlet.y + inlet.h - 2], [TRUNK, a.y + 5], [a.x + a.w - 2, a.y + 5]], [[TRUNK, midY], [TRUNK, a.y + 5], [a.x + a.w - 2, a.y + 5]])
  }
  for (const pts of rails)
    for (let i = 1; i < pts.length; i++) {
      const [a, b] = [pts[i - 1], pts[i]]
      wall(Math.min(a[0], b[0]) - 1, Math.min(a[1], b[1]) - 1, Math.max(a[0], b[0]) + 1, Math.max(a[1], b[1]) + 1)
    }

  /* ---------- the wires ---------- */
  const nets = []
  const far = (a, b) => Math.hypot(at[a].x - at[b].x, at[a].y - at[b].y)
  for (const s of banks.flatMap((b) => b.items)) {
    const ends = wires.filter((w) => w.a === s.id).map((w) => w.b)
    if (ends.length) nets.push({ id: s.id, from: pins[s.id], ends })
  }
  for (const l of lids) if (l.home) nets.push({ id: l.id, from: pins[l.id], ends: [l.home] })
  for (const c of contact) nets.push({ id: c.id, from: pins[c.id], ends: ['me'] })
  for (const e of studies) nets.push({ id: e.id, from: pins[e.id], ends: ['inlet'] })
  at.inlet = inlet
  for (const n of nets) {
    n.ends.sort((a, b) => far(n.id, a) - far(n.id, b))
    n.to = n.ends.map((id) => ({ id, cells: pins[id] }))
    n.reach = sum(n.ends.map((e) => far(n.id, e)))
  }
  nets.sort((a, b) => a.reach - b.reach)
  const laid = routeAll({ cols, rows, block, soft, nets })

  /* ---------- into pixels, and mirrored for scripts read from the right ---------- */
  const flip = model.rtl
  const X = (x) => (flip ? W - x : x) * U
  const pt = ([x, y, l = 0]) => [X(x), y * U, l]
  const box = (r) => ({ x: flip ? (W - r.x - r.w) * U : r.x * U, y: r.y * U, w: r.w * U, h: r.h * U })

  const copper = []
  const vias = new Map()
  const pairs = {}
  const addPair = (a, b, pts) => {
    const p = straighten(pts)
    pairs[`${a}~${b}`] = { id: `${a}~${b}`, a, b, pts: p, d: pathOf(p), len: lengthOf(p) }
  }
  const used = {} // id -> the pins that carry a wire
  laid.nets.forEach((n, i) => {
    const net = nets[i]
    const drawn = new Set()
    const runs = [[], []]
    for (const [end, chain] of Object.entries(n.ends)) {
      const pts = chain.map(pt)
      ;(used[end] ||= []).push(pts[pts.length - 1])
      ;(used[net.id] ||= []).push(pts[0])
      let run = null
      for (let k = 1; k < chain.length; k++) {
        const key = chain[k].join()
        const flat = chain[k][2] === chain[k - 1][2]
        if (!flat) vias.set(`${pts[k][0]},${pts[k][1]}`, [pts[k][0], pts[k][1]])
        if (!flat || drawn.has(key)) run = null
        else {
          if (!run) runs[pts[k][2]].push((run = [pts[k - 1]]))
          run.push(pts[k])
        }
        drawn.add(key)
      }
      if (end === 'inlet') {
        const rail = chamfer([[core.x + 2, midY], [TRUNK, midY], [TRUNK, chain[chain.length - 1][1]], [inlet.x + inlet.w + 1, chain[chain.length - 1][1]]], 1).map(pt)
        addPair('me', net.id, [...rail, ...[...pts].reverse()])
      } else if (end === 'me') addPair('me', net.id, [...pts].reverse())
      else addPair(net.id, end, pts)
    }
    const d = runs.map((r) => r.map((q) => pathOf(straighten(q))).join(''))
    copper.push({ id: net.id, top: d[0], under: d[1], width: 3 + Math.min(4, net.ends.length - 1) * 0.6 })
  })
  for (const c of chips) {
    const a = at[c.id]
    addPair('me', c.id, chamfer([[core.x + 2, midY], [TRUNK, midY], [TRUNK, a.y + 5], [a.x + a.w / 2, a.y + 5]], 1).map(pt))
  }

  const spots = {}
  for (const [id, r] of Object.entries(at)) spots[id] = { ...box(r), right: flip ? !r.right : Boolean(r.right), pads: (pads[id] || []).map(pt) }
  for (const c of chips) spots[c.id].points = c.points

  // light runs from the supply along the bus, and into the middle last
  const power = [
    ...jobRows.map((r) => {
      const a = lastOf(r)
      return chamfer([[TRUNK, inlet.y + 4], [TRUNK, a.y + 5], [a.x + a.w / 2, a.y + 5]], 1).map(pt)
    }),
    chamfer([[TRUNK, inlet.y + 4], [TRUNK, midY], [core.x + 2, midY]], 1).map(pt),
  ].map((pts) => ({ d: pathOf(pts), len: lengthOf(pts) }))

  // the outline: round corners, and a tongue at the bottom for the edge connector
  const r = 26
  const [w, h, f] = [W * U, H * U, floor * U]
  const t0 = edge && Math.min(X(edge.x0), X(edge.x1))
  const t1 = edge && Math.max(X(edge.x0), X(edge.x1))
  const foot = edge ? `H${t1}V${h - 10}l-10 10H${t0 + 10}l-10 -10V${f}` : ''
  const outline = `M${r} 0H${w - r}a${r} ${r} 0 0 1 ${r} ${r}V${f - r}a${r} ${r} 0 0 1 ${-r} ${r}${foot}H${r}a${r} ${r} 0 0 1 ${-r} ${-r}V${r}a${r} ${r} 0 0 1 ${r} ${-r}Z`

  return {
    form: opt.form,
    w,
    h,
    spots,
    outline,
    floor: f,
    holes: holes.map(pt),
    copper,
    vias: [...vias.values()],
    used,
    pairs,
    power,
    rails: rails.map((q) => pathOf(chamfer(q, 1).map(pt))).join(''),
    banks: seats.map((t) => ({ ...box(t), title: t.bank.title, spare: Boolean(t.bank.spare) })),
    titles: titles.map((t) => ({ text: t.text, ...box({ x: t.x, y: t.y, w: t.w || 16, h: 3 }) })),
    legend: { ...box(legend), nameSize, lines: name.lines },
    view: { x: X(F.stacked ? core.x + core.w / 2 : W / 2), y: (F.stacked ? core.y + coreH / 2 : core.y + core.h / 2) * U, w: coreW * U, h: coreH * U },
    clashes: laid.clashes,
    missing: nets.reduce((n, net, i) => n + net.ends.filter((e) => !laid.nets[i].ends[e]).length, 0),
  }
}

const left0 = (wide) => (wide ? 10 : 9)
