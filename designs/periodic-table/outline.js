// The stepped outline: tall columns at both edges, a wide low block between them, and the notch above it.
// Every column stands on the same floor, so an outline is a list of column heights that adds up to the
// number of cells. At ninety cells and eighteen columns it is the familiar one: 7 6 | 4 x10 | 6 6 6 6 6 7.

const sum = (list) => list.reduce((a, b) => a + b, 0)

// `notch` is how many rows deep the notch is.
function build(n, w, notch, right) {
  const mid = w - 2 - right
  for (let b = 1; b < 60; b++) {
    const top = b + notch
    const h = [top, top - 1, ...Array(mid).fill(b), ...Array(right - 1).fill(top - 1), top]
    let over = sum(h) - n
    if (over < 0) continue
    // take the surplus from the inner edge columns first, the ones beside the notch, then from one corner, then the other
    const inner = [1]
    for (let i = w - right; i < w - 1; i++) inner.push(i)
    const lower = (cols, floor) => {
      while (over > 0) {
        const tallest = Math.max(...cols.map((i) => h[i]))
        if (tallest <= floor) return
        h[cols.find((i) => h[i] === tallest)]--
        over--
      }
    }
    lower(inner, b)
    const cut = over
    lower([w - 1], b)
    lower([0], b)
    if (over > 0) continue
    return { h, cut }
  }
  return null
}

// kind: 'wide' for a desktop, 'upright' for a tablet
export function outline(n, kind) {
  const deep = kind === 'wide' ? 3 : 4
  const small = kind === 'wide' ? 10 : 8
  if (n < 14) {
    // too few for a block: one column, then a foot running out from under it
    const tall = Math.min(n, deep + 1)
    const h = [tall, ...Array(n - tall).fill(1)]
    const w = Math.max(small, h.length)
    // no foot: the column hangs beside the words, and they may run on below it
    if (n === tall) return place(h, w, n, { from: 1, to: w, rows: n + 1 }, true)
    return place(h, w, deep + 1, { from: 1, to: w, rows: deep })
  }
  if (kind !== 'wide') {
    const { h } = build(n, 10, deep, 2)
    return place(h, 10, Math.max(...h), { from: 2, to: 8, rows: Math.max(...h) - h[4] })
  }
  let best = null
  for (let w = 11; w <= 18; w++) {
    const right = Math.max(2, Math.round((w - 8) * 0.6))
    const made = build(n, w, deep, right)
    if (!made) continue
    const score = Math.abs(w - (10 + n / 11.25)) + made.cut * 2
    if (!best || score < best.score) best = { ...made, w, right, score }
  }
  const { h, w, right } = best
  const top = Math.max(...h)
  return place(h, w, top, { from: 2, to: w - right, rows: top - h[2] })
}

// Seats in filling order: down each column, left to right.
function place(h, cols, rows, notch, hang = false) {
  const seats = []
  h.forEach((tall, col) => {
    for (let i = 0; i < tall; i++) seats.push({ col, row: hang ? i : rows - tall + i })
  })
  return { cols, rows, notch, seats, hang }
}

// Gives every cell its seat. Studies take the top corners first; the families then fill down the columns.
export function seat(cells, plan) {
  const isTop = (c) => c.kind === 'education'
  const byHeight = [...plan.seats].sort((a, b) => a.row - b.row || edge(a, plan.cols) - edge(b, plan.cols))
  const tops = new Set(byHeight.slice(0, cells.filter(isTop).length))
  const others = plan.seats.filter((x) => !tops.has(x))
  const queue = [...tops]
  const out = new Map()
  for (const c of cells) out.set(c.id, isTop(c) ? queue.shift() : others.shift())
  return out
}
const edge = (s, cols) => Math.min(s.col, cols - 1 - s.col)
