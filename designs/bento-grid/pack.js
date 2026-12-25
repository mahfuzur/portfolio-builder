// The tray: tiles on a grid of 2, 3 or 4 columns. A tile is { id, x, y, w, h } in cells.
// Nothing here knows about pixels or about the résumé.

const hits = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h
const free = (t, set) => !set.some((o) => hits(t, o))
export const rowsOf = (tiles) => tiles.reduce((n, t) => Math.max(n, t.y + t.h), 0)
const reading = (a, b) => a.y - b.y || a.x - b.x

const area = (t) => t.w * t.h
const holes = (tiles, cols) => rowsOf(tiles) * cols - tiles.reduce((n, t) => n + area(t), 0)

// The first slot, read row by row, in which a tile fits.
function firstSlot(t, set, cols) {
  for (let y = 0; ; y++) for (let x = 0; x + t.w <= cols; x++) if (free({ ...t, x, y }, set)) return { ...t, x, y }
}

// The free slot nearest to where the tile is now, without making the tray longer than `rows`.
function nearestSlot(t, set, cols, rows) {
  let best = null
  let score = Infinity
  for (let y = 0; y + t.h <= rows; y++)
    for (let x = 0; x + t.w <= cols; x++) {
      const d = (x - t.x) ** 2 + (y - t.y) ** 2
      if (d < score && free({ ...t, x, y }, set)) {
        score = d
        best = { ...t, x, y }
      }
    }
  return best
}

// Packs tiles in the order given, each into the first slot that takes it.
export function pack(list, cols, fixed = []) {
  const set = [...fixed]
  for (const t of list) set.push(firstSlot({ ...t, w: Math.min(t.w, cols) }, set, cols))
  return set
}

// Moves the tiles up over rows nothing stands in.
function squeeze(tiles) {
  for (let y = 0; y < rowsOf(tiles); y++) {
    if (tiles.some((t) => t.y <= y && y < t.y + t.h)) continue
    tiles = tiles.map((t) => (t.y > y ? { ...t, y: t.y - 1 } : t))
    y--
  }
  return tiles
}

// Puts one tile at a slot, at a size, and makes room around it. Two ways are tried: moving only
// the tiles in its way, and packing all the others again. The shorter, fuller, calmer tray wins.
export function place(tiles, id, want, cols) {
  const old = tiles.find((t) => t.id === id)
  const w = Math.min(want.w ?? old.w, cols)
  const h = want.h ?? old.h
  const others = tiles.filter((t) => t.id !== id)
  const last = Math.max(0, Math.max(rowsOf(tiles), area(old) < w * h ? old.y + h : 0) - h)
  const pin = { id, w, h, x: Math.max(0, Math.min(want.x ?? old.x, cols - w)), y: Math.max(0, Math.min(want.y ?? old.y, last)) }

  const stay = others.filter((t) => !hits(t, pin))
  const out = others.filter((t) => hits(t, pin)).sort((a, b) => area(b) - area(a) || reading(a, b))
  let shuffle = [pin, ...stay]
  const rows = rowsOf(tiles)
  for (const t of out) shuffle.push(nearestSlot(t, shuffle, cols, rows) || nearestSlot(t, shuffle, cols, rows + 1) || firstSlot(t, shuffle, cols))

  const tries = [squeeze(shuffle), squeeze(pack([...others].sort(reading), cols, [pin]))]
  const cost = (set) => {
    const moved = set.reduce((n, t) => {
      const o = tiles.find((q) => q.id === t.id)
      return t.id === id ? n : n + Math.abs(o.x - t.x) + Math.abs(o.y - t.y)
    }, 0)
    return rowsOf(set) * 1000 + holes(set, cols) * 100 + moved
  }
  return cost(tries[0]) <= cost(tries[1]) ? tries[0] : tries[1]
}

// Closes what gaps are left: the last tile that can stretch over a gap does so. The tray keeps the
// size each tile was given; this only decides how it is drawn.
export function fill(tiles, cols, keep) {
  let set = tiles.map((t) => ({ ...t }))
  const rows = rowsOf(set)
  for (let go = true; go; ) {
    go = false
    const order = [...set].sort(reading).reverse()
    const grown = (t) => [
      { ...t, w: t.w + 1 },
      { ...t, h: t.h + 1 },
      { ...t, x: t.x - 1, w: t.w + 1 },
      { ...t, y: t.y - 1, h: t.h + 1 },
    ]
    search: for (let way = 0; way < 4; way++)
      for (const t of order) {
        if (t.id === keep) continue
        const g = grown(t)[way]
        if (g.x < 0 || g.y < 0 || g.x + g.w > cols || g.y + g.h > rows) continue
        if (!free(g, set.filter((o) => o !== t))) continue
        set = set.map((o) => (o === t ? g : o))
        go = true
        break search
      }
  }
  return set
}

// A remembered tray is used only if it still fits the tiles this résumé has.
export function valid(saved, ids, cols) {
  if (!Array.isArray(saved) || saved.length !== ids.length) return false
  const whole = (n, min, max) => Number.isInteger(n) && n >= min && n <= max
  for (const t of saved) {
    if (!t || !ids.includes(t.id) || !whole(t.w, 1, 2) || !whole(t.h, 1, 2) || !whole(t.x, 0, cols - t.w) || !whole(t.y, 0, 60)) return false
  }
  return new Set(saved.map((t) => t.id)).size === ids.length && saved.every((t) => free(t, saved.filter((o) => o !== t)))
}
