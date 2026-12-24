// Dealing the ads out into columns.

// `units` are the ads in page order, each { ad, h }. The columns come out as even as they can be without
// changing that order. Each category starts with a bar, and a column that begins in the middle of one
// gets a smaller "cont." bar, so both take room.
export function deal(units, cols, bar, cont) {
  const n = units.length
  const k = Math.min(cols, n)
  if (!k) return []
  const height = (i, j) => {
    let h = i && units[i].ad.cat === units[i - 1].ad.cat ? cont : bar
    for (let x = i; x < j; x++) h += units[x].h + (x > i && units[x].ad.cat !== units[x - 1].ad.cat ? bar : 0)
    return h
  }
  // the least sum of squares, which is the most even set of columns
  let best = Array.from({ length: n + 1 }, (_, j) => (j ? height(0, j) ** 2 : Infinity))
  const from = []
  for (let c = 1; c < k; c++) {
    const next = Array(n + 1).fill(Infinity)
    const back = Array(n + 1).fill(0)
    for (let j = c + 1; j <= n; j++)
      for (let i = c; i < j; i++) {
        const v = best[i] + height(i, j) ** 2
        if (v < next[j]) {
          next[j] = v
          back[j] = i
        }
      }
    from.push(back)
    best = next
  }
  const cuts = [n]
  for (let c = k - 1; c > 0; c--) cuts.unshift(from[c - 1][cuts[0]])
  cuts.unshift(0)

  const columns = []
  for (let c = 0; c < k; c++) {
    const [i, j] = [cuts[c], cuts[c + 1]]
    const parts = []
    for (let x = i; x < j; x++) {
      const { ad } = units[x]
      if (!parts.length || parts[parts.length - 1].cat !== ad.cat)
        parts.push({ cat: ad.cat, cont: x === i && x > 0 && units[x - 1].ad.cat === ad.cat, ads: [] })
      parts[parts.length - 1].ads.push(ad)
    }
    columns.push({ parts, n: j - i, h: height(i, j) })
  }
  // Feathering, as a compositor would: a short column is let out a little between its ads, and what is
  // still left over is a blank filled with an ornament.
  const tall = Math.max(...columns.map((c) => c.h))
  for (const col of columns) {
    const spare = tall - col.h
    const each = Math.min(spare / col.n, 14)
    const left = spare - each * col.n
    col.pad = left > 0 && left < 26 ? spare / col.n : each
    col.blank = left >= 26 ? left : 0
  }
  return columns
}

// How many columns, from the room there is and how much there is to print.
export function columnsFor(width, rem, touch, ads, jobs) {
  if (width < 35 * rem) return 1
  const room = Math.floor(width / ((touch ? 14 : 12.4) * rem))
  const want = jobs <= 2 && ads < 20 ? 3 : ads < 26 ? 5 : ads < 40 ? 6 : 7
  return Math.max(2, Math.min(room, want))
}

// A name broken over `k` lines so that the widest line is as narrow as it can be.
function breakInto(pieces, k, measure) {
  let best = { at: [], ems: Infinity }
  const walk = (start, at) => {
    if (at.length === k - 1) {
      const stops = [0, ...at, pieces.length]
      const ems = Math.max(...stops.slice(1).map((e, i) => measure(pieces.slice(stops[i], e).join('').trim())))
      if (ems < best.ems - 0.001) best = { at, ems }
      return
    }
    for (let i = start; i < pieces.length; i++) walk(i + 1, [...at, i])
  }
  walk(1, [])
  return best
}

// Pieces a name may be broken into: at spaces and after hyphens.
export const pieces = (name) => name.match(/[^\s-]+(?:-+|\s*)|-+\s*/gu) || [name]

// The line breaks for the three shapes the display ad comes in.
export function setName(name, measure) {
  const all = pieces(name).slice(0, 12)
  if (pieces(name).length > 12) all[11] = pieces(name).slice(11).join('')
  const fit = (limit, most) => {
    let set
    for (let k = 1; k <= Math.min(most, all.length); k++) {
      set = breakInto(all, k, measure)
      if (set.ems <= limit) break
    }
    return set
  }
  return { all, wide: fit(9.6, 2), narrow: fit(3.7, 3), tall: fit(4.6, 3) }
}

// before the real letters can be measured
export const guess = (text) => [...text].reduce((n, c) => n + (/[\u2e80-\u9fff\uac00-\ud7af]/.test(c) ? 1 : /[\s'’.,-]/.test(c) ? 0.3 : 0.6), 0)
