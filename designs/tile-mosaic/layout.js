// Where everything sits, counted in whole tiles. Nothing here touches the page.

const up = Math.ceil

// The wall for a window of w by h: size of a tile, how many across, how far the first one hangs outside.
export function wallFor(w, h) {
  if (w < 600) {
    const t = up(w / 6)
    return { kind: 'phone', w, h, t, cols: 6, x0: (w - 6 * t) / 2, home: 6, field: 6 }
  }
  if (w < 1000 && h > w * 0.75) {
    const t = up(w / 11)
    return { kind: 'tablet', w, h, t, cols: 11, x0: (w - 11 * t) / 2, home: 9, field: 9 }
  }
  // 16 across when the window is tall enough to hold twelve rows, more and smaller ones when it is not
  const byWidth = up(w / 16)
  const byHeight = Math.max(60, Math.floor(h / 12))
  const t = Math.min(byWidth, byHeight)
  const cols = Math.max(16, 2 * up(w / t / 2))
  return { kind: 'desktop', w, h, t, cols, x0: (w - cols * t) / 2, home: 8, field: 10 }
}

const box = (x, y, w, h) => ({ x, y, w, h })

// The opening wall: the name's field and a medallion for every section around it.
// A medallion is its pattern with one row of plain tiles under it for the caption.
export function homeFor(g, keys, need) {
  const n = keys.length
  const F = Math.max(4, need)
  const at = {}
  const inView = up((g.h - 0.5) / g.t)

  if (g.kind !== 'desktop') {
    const big = g.kind === 'tablet'
    const size = big ? 3 : 2 // tiles across one medallion
    const step = big ? 4 : 2
    const top = n > 3 ? up(n / 2) : 0
    const tall = size + 1
    const rows = (top ? tall + 1 : 0) + F + (n ? 1 + tall : 0)
    const pad = Math.max(0, Math.floor((inView - rows) / 2))
    const place = (list, y) => {
      const wide = (list.length - 1) * step + size
      const x = Math.floor((g.cols - wide) / 2)
      list.forEach((k, i) => (at[k] = box(x + i * step, y, size, tall)))
    }
    place(keys.slice(0, top), pad)
    const fy = pad + (top ? tall + 1 : 0)
    place(keys.slice(top), fy + F + 1)
    return { field: box((g.cols - g.home) / 2, fy, g.home, F), at, y0: 0, must: rows * g.t }
  }

  const each = Math.floor(n / 2) // medallions on each side; an odd one goes under the name
  const odd = n % 2
  const extra = Math.max(0, F - 4)
  const high = 12 + (odd ? extra : Math.max(0, extra - 4))
  const spare = Math.max(0, (g.h - high * g.t) / 2)
  const k = up(spare / g.t)
  const y0 = spare - k * g.t
  const fy = k + (odd ? 3 : Math.max(0, Math.floor((high - F) / 2)))
  const side = (g.cols - 8) / 2
  const mid = fy + Math.floor((F - 4) / 2)
  const ys = { 0: [], 1: [mid], 2: odd ? [k + 1, k + 6] : [k + 1, k + 7], 3: [k, mid, k + high - 4] }[each]
  const near = side - 3
  const far = Math.max(0, side === 4 ? 0 : side - 5)
  ys.forEach((y, i) => {
    const x = each === 3 && i !== 1 ? near : each === 3 ? far : Math.max(0, near - 1)
    at[keys[i]] = box(x, y, 3, 4)
    // the right side is read after the left, top to bottom
    at[keys[each + i]] = box(g.cols - 3 - x, y, 3, 4)
  })
  if (odd) at[keys[n - 1]] = box(g.cols / 2 - 2, fy + F + 1, 4, 4)
  return { field: box((g.cols - 8) / 2, fy, 8, F), at, y0, must: high * g.t }
}

// The same wall with one section open: the name and the other captions along the top, the field below.
export function openFor(g, keys, open, home) {
  const others = keys.filter((k) => k !== open)
  const at = {}
  let name
  let y
  if (g.kind === 'phone') {
    ;['name', ...others].forEach((k, i) => (at[k] = box((i % 3) * 2, Math.floor(i / 3), 2, 1)))
    const rows = up((others.length + 1) / 3)
    y = rows + (g.h / g.t > 11.5 ? 2 : 1)
  } else if (g.kind === 'tablet') {
    at.name = box(0, 0, 5, 1)
    others.slice(0, 2).forEach((k, i) => (at[k] = box(5 + 3 * i, 0, 3, 1)))
    const rest = others.slice(2)
    let x = 0
    rest.forEach((k, i) => {
      const w = rest.length === 3 && i !== 1 ? 4 : 3
      at[k] = box(x, 1, w, 1)
      x += w
    })
    y = (rest.length ? 2 : 1) + 2
  } else {
    const first = home.y0 < -4 ? 1 : 0 // the first row that is whole
    const lead = g.x0 < -4 ? 1 : 0
    at.name = box(lead, first, 4, 1)
    others.forEach((k, i) => (at[k] = box(g.cols - lead - 2 * (others.length - i), first, 2, 1)))
    y = first + 2
  }
  name = at.name
  delete at.name
  return { name, at, y, x: (g.cols - g.field) / 2, w: g.field }
}
