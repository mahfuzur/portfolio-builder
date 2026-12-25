// Hanging the sheets. The wall is a grid of narrow rows; each sheet goes to the column with the most room.
// The first guess is made from the length of the texts, so that the page is right before any script runs;
// the browser then measures the real sheets and hangs them again.
export const UNIT = 8
const GAP = 36

export function hang(heights, spans, cols) {
  const foot = Array(cols).fill(0)
  return heights.map((h, i) => {
    const wide = Math.min(cols, spans[i])
    let best = 0
    let low = Infinity
    for (let c = 0; c + wide <= cols; c++) {
      const y = Math.max(...foot.slice(c, c + wide))
      // the next sheet to the left wins unless another column is clearly emptier
      if (y < low - 6) [best, low] = [c, y]
    }
    const rows = Math.ceil((h + GAP) / UNIT)
    for (let c = best; c < best + wide; c++) foot[c] = low + rows
    return { c: best + 1, r: low + 1, n: rows, w: wide }
  })
}

const lines = (text, px, per) => Math.max(1, Math.ceil((text.length * per) / px + 0.35))
function sheetHeight(x, wide) {
  const inner = wide - 36
  let h = 52 + lines(x.head, inner, 9.6) * 23 + (x.sub || x.dates ? lines(`${x.sub} ${x.dates}`, inner, 7) * 20 : 0)
  const n = x.shots.length
  const small = (inner - 12) / 2
  const note = (t, w) => (t ? lines(t, w, 7) * 21 + 6 : 0)
  let i = 0
  if (n % 2) {
    h += (inner * 9) / 16 + note(x.shots[0].note, inner) + 14
    i = 1
  }
  for (; i < n; i += 2) h += (small * 9) / 16 + Math.max(...x.shots.slice(i, i + 2).map((y) => note(y.note, small))) + 14
  h += 46 + (x.keywords?.length ? lines(x.keywords.join(' · '), inner, 6.4) * 17 + 6 : 0) + (x.url ? 24 : 0) + (x.links ? x.links.length * 48 : 0) + 22
  return h
}
export function guess(cell, sheets, wide) {
  if (cell.kind === 'title') {
    const inner = wide - 48
    const [first, ...row] = sheets[0].shots
    const big = (inner - 32) * 0.62
    const one = (inner - 16 * (row.length - 1)) / Math.max(1, row.length)
    const under = row.length ? 14 + one * 0.5625 + Math.max(...row.map((x) => lines(x.note, one, 6.2))) * 22 + 5 : 0
    return 70 + big * 0.5625 + lines(first.note, big, 9.2) * 29 + 5 + under + 46
  }
  if (cell.kind === 'list') return 90 + cell.groups.reduce((n, g) => n + 46 + g.items.reduce((k, x) => k + lines(x, wide - 60, 7.4) * 27, 0), 0)
  if (cell.kind === 'stack') return 60 + cell.sheets.length * 66 + sheetHeight(sheets[cell.sheets[0]], wide)
  let h = 0
  for (const i of cell.sheets) h += sheetHeight(sheets[i], wide) + 12
  for (const i of cell.pinned || []) h += sheetHeight(sheets[i], wide * 0.92) + 14
  return h
}
