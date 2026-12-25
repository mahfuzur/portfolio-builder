// Pieces the quilt: puts patches on a grid of 6, 4 or 2 columns, and moves them aside for an open one.
// No browser here: the same positions are worked out during the build and in the page.

const random = (seed) => () => {
  seed = (seed + 0x6d2b79f5) | 0
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}

class Cells {
  constructor(cols) {
    this.cols = cols
    this.at = new Map()
  }
  get = (x, y) => this.at.get(y * this.cols + x)
  free(x, y, w, h) {
    if (x < 0 || x + w > this.cols) return false
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (this.get(x + i, y + j) !== undefined) return false
    return true
  }
  put(id, x, y, w, h) {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.at.set((y + j) * this.cols + x + i, id)
    return { x, y, w, h }
  }
  // what is left over becomes plain sashing, two cells at a time where it can
  holes(rows, from = 0) {
    const out = []
    for (let y = from; y < rows; y++)
      for (let x = 0; x < this.cols; x++)
        if (this.free(x, y, 1, 1)) {
          const w = this.free(x, y, 2, 1) ? 2 : 1
          this.put('-', x, y, w, 1)
          out.push({ x, y, w, h: 1 })
        }
    return out
  }
}

// One try at piecing: walk the free cells in reading order and choose what goes there.
function attempt(items, name, cols, rows, small, rnd) {
  const cells = new Cells(cols)
  const pos = {}
  const kindOf = {}
  const set = (it, x, y, w = it.w) => {
    pos[it.id] = cells.put(it.id, x, y, w, it.h)
    kindOf[it.id] = it.kind
  }
  const middle = cols > 2 && !small
  set(name, middle ? cols / 2 - 1 : 0, middle && rows >= 4 ? 1 : 0)
  let rest = items
  const pin = (it, x, y) => {
    if (!it || !cells.free(x, y, it.w, it.h)) return
    set(it, x, y)
    rest = rest.filter((o) => o !== it)
  }
  pin(items.find((i) => i.kind === 'contact'), cols - 2, rows - 1)
  if (middle) pin(items.find((i) => i.kind === 'school' && !i.scraps), cols - 1, 0)

  const queues = {}
  for (const it of rest) (queues[it.kind] ||= []).push(it)
  const total = Object.fromEntries(Object.entries(queues).map(([k, q]) => [k, q.length]))
  let slack = cols * rows - [name, ...items].reduce((n, i) => n + i.w * i.h, 0)
  const few = items.length < 9
  let cost = 0
  for (let y = 0; y < rows; y++)
    for (let x = 0; x < cols; x++) {
      if (!cells.free(x, y, 1, 1)) continue
      const beside = [kindOf[cells.get(x - 1, y)], kindOf[cells.get(x, y - 1)], kindOf[cells.get(x + 1, y - 1)]]
      if (x === 0) beside[0] = undefined
      const can = []
      for (const [kind, q] of Object.entries(queues)) {
        const it = q[0]
        if (!it || !cells.free(x, y, it.w, it.h) || y + it.h > rows) continue
        const same = beside.filter((k) => k === kind).length
        can.push({ it, same, weight: (0.2 + q.length / total[kind]) * (same ? 0.12 : 1) })
      }
      if (!can.length) {
        cost += 5
        continue
      }
      let r = rnd() * can.reduce((n, c) => n + c.weight, 0)
      const pick = can.find((c) => (r -= c.weight) <= 0) || can[can.length - 1]
      const { it } = pick
      queues[it.kind].shift()
      cost += pick.same * 2
      // a note is cut double when the row would otherwise have a hole; in a small quilt so is a job
      const wide = slack > 0 && (it.wide || (few && it.w === 1)) && cells.free(x, y, 2, 1) && rnd() < 0.6
      if (wide) slack--
      set(it, x, y, wide ? 2 : it.w)
      if (it.id === 'work-1' || it.id === 'project-1') cost += y * 2 + x * 0.4
    }
  const left = Object.values(queues).reduce((n, q) => n + q.length, 0)
  return { cost: cost + left * 1000, left, pos, cells, rows, cols }
}

export function piece(items, name, widest, seed) {
  const area = [name, ...items].reduce((n, i) => n + i.w * i.h, 0)
  // a quilt can be any size: with few patches it has fewer columns
  const small = area <= 8
  const cols = small && widest > 2 ? widest - 2 : widest
  const rnd = random(seed + cols)
  let best
  for (let rows = Math.max(2, Math.ceil(area / cols)), tries = 0; tries < 4; rows++, tries++) {
    for (let i = 0; i < 260; i++) {
      const a = attempt(items, name, cols, rows, small, rnd)
      if (!best || a.cost < best.cost) best = a
    }
    if (!best.left) break
  }
  const { pos, cells, rows } = best
  return { cols, rows, pos, fill: cells.holes(rows) }
}

// The border strip: small squares in rows, as even as they can be.
export function strip(squares, widest) {
  let cols = widest
  const n = squares.length
  if (widest > 2) {
    const least = widest === 12 ? 8 : 5
    let bare = Infinity
    for (let c = widest; c >= least; c--) {
      const over = (c - (n % c)) % c
      if (over < bare) [bare, cols] = [over, c]
    }
    if (n < least) cols = n // a few words share the width
  }
  const cells = new Cells(cols)
  const pos = {}
  squares.forEach((q, i) => (pos[q.id] = cells.put(q.id, i % cols, Math.floor(i / cols), 1, 1)))
  const rows = Math.ceil(n / cols)
  return { cols, rows, pos, fill: cells.holes(rows) }
}

const overlaps = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h

// The same quilt with one patch opened to `tall` rows. It opens where it lies: the rows above stay as they
// are, the name block steps to the side, and the others take the next free place in their old order.
export function opened(base, id, tall, last, broad = 4) {
  const { cols, pos } = base
  const home = pos[id]
  if (!home) return base
  // in a very small quilt the name lies at the side and stays there
  const beside = cols === 4 && id !== 'name' && pos.name?.x === 0 && base.rows === 2
  const w = beside ? 2 : Math.min(broad, cols)
  const panel = { x: Math.min(home.x, cols - w), y: home.y, w, h: tall }
  const name = id !== 'name' && pos.name
  // the name block may not be cut in two
  if (name && name.y < panel.y && overlaps(name, panel)) panel.y = name.y
  const cells = new Cells(cols)
  const out = { [id]: cells.put(id, panel.x, panel.y, w, tall) }
  const move = []
  for (const [k, p] of Object.entries(pos)) {
    if (k === id) continue
    if (p.y < panel.y && !overlaps(p, panel)) out[k] = cells.put(k, p.x, p.y, p.w, p.h)
    else move.push([k, p])
  }
  if (name && !out.name) {
    let near
    for (let y = panel.y; y <= panel.y + tall; y++)
      for (let x = 0; x + 2 <= cols; x++) {
        const far = Math.abs(x - name.x) + Math.abs(y - name.y) * 1.5
        if (cells.free(x, y, 2, 2) && (!near || far < near.far)) near = { x, y, far }
      }
    out.name = cells.put('name', near.x, near.y, 2, 2)
  }
  const order = (k, p) => (k === last ? 1e6 : p.y * cols + p.x)
  move.sort((a, b) => order(...a) - order(...b))
  let rows = Math.max(...Object.values(out).map((p) => p.y + p.h))
  for (const [k, p] of move) {
    if (out[k]) continue
    if (k === last) {
      // the maker's label stays in the bottom corner
      const y = cells.free(cols - p.w, rows - 1, p.w, p.h) ? rows - 1 : rows
      out[k] = cells.put(k, cols - p.w, y, p.w, p.h)
    } else
      for (let i = panel.y * cols; !out[k]; i++) {
        const x = i % cols
        const y = Math.floor(i / cols)
        if (cells.free(x, y, p.w, p.h)) out[k] = cells.put(k, x, y, p.w, p.h)
      }
    rows = Math.max(rows, out[k].y + p.h)
  }
  return { cols, rows, pos: out, fill: cells.holes(rows) }
}
