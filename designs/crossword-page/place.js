// The placement routine: crosses as many of the supplied words as it can and blacks out the rest.
// It starts from the words themselves, so the same résumé always gives the same grid. It runs when the
// page is built; the finished grid is written into the page, so a browser does not search again.

const RUNS = 12
const TRIES = 1500

function random(seed) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function hash(text) {
  let h = 2166136261
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619)
  return h >>> 0
}

// `pool`: [{ weight, dir: 'a' | 'd' | '', cands: [{ cells, w }] }]
// Returns [{ p, c, row, col, d }]: which word, in which form, and where.
export function place(pool, size, most) {
  const rnd = random(hash(pool.map((p) => p.cands.map((c) => c.cells.join('')).join()).join('|')))
  const area = size * size
  const cellsOf = (e) => pool[e.p].cands[e.c].cells

  // lays the words of `keep` down again, then adds as many others as will cross them
  const fill = (keep) => {
    const grid = new Array(area).fill('')
    const runs = new Uint8Array(area) // 1: part of an Across word, 2: part of a Down word
    const put = []
    const done = new Set()
    const used = []
    let crossings = 0

    const lay = (e) => {
      const step = e.d === 'a' ? 1 : size
      cellsOf(e).forEach((g, n) => {
        const k = e.row * size + e.col + n * step
        if (grid[k]) crossings++
        grid[k] = g
        runs[k] |= e.d === 'a' ? 1 : 2
      })
      used.push(cellsOf(e).join(''))
      done.add(e.p)
      put.push(e)
    }
    // how many letters a word would share with the grid there, or -1 when it cannot stand there
    const fits = (cells, row, col, d) => {
      const n = cells.length
      const step = d === 'a' ? 1 : size
      const side = d === 'a' ? size : 1
      const at = row * size + col
      const along = d === 'a' ? col : row
      const across = d === 'a' ? row : col
      if (along > 0 && grid[at - step]) return -1
      if (along + n < size && grid[at + n * step]) return -1
      let crossed = 0
      for (let i = 0; i < n; i++) {
        const k = at + i * step
        if (grid[k]) {
          if (grid[k] !== cells[i] || runs[k] & (d === 'a' ? 1 : 2)) return -1
          crossed++
        } else if ((across > 0 && grid[k - side]) || (across < size - 1 && grid[k + side])) return -1
      }
      return crossed
    }
    // the same word twice, or a word and its plural
    const twin = (cells) => {
      const w = cells.join('')
      return used.some((u) => u === w || (!/\d/.test(w) && w.length > 5 && u.length > 5 && (u.startsWith(w.slice(0, -1)) || w.startsWith(u.slice(0, -1)))))
    }

    keep.forEach(lay)
    const order = pool.map((p, i) => [i, p.weight * (0.55 + rnd() * 0.9)]).sort((a, b) => b[1] - a[1])
    // the first two rounds keep each kind to its own direction; the third places what is left either way
    for (let round = 0; round < 3; round++) {
      for (const [i] of order) {
        if (done.has(i) || put.length >= most) continue
        const p = pool[i]
        if (round === 2 && !p.must && p.dir && put.length >= 5) continue
        let spot = null
        p.cands.forEach((cand, c) => {
          const n = cand.cells.length
          if (n > size || twin(cand.cells)) return
          for (const d of p.dir && round < 2 ? [p.dir] : ['a', 'd']) {
            const rows = d === 'a' ? size : size - n + 1
            const cols = d === 'a' ? size - n + 1 : size
            if (!put.length) {
              const v = cand.w + rnd()
              if (!spot || v > spot.v) spot = { c, row: Math.floor(rnd() * rows), col: Math.floor(rnd() * cols), d, v }
              continue
            }
            for (let row = 0; row < rows; row++)
              for (let col = 0; col < cols; col++) {
                const x = fits(cand.cells, row, col, d)
                if (x < 1) continue
                const v = x * 1.1 + cand.w * 2 + rnd() * 1.8
                if (!spot || v > spot.v) spot = { c, row, col, d, v }
              }
          }
        })
        if (spot) lay({ p: i, c: spot.c, row: spot.row, col: spot.col, d: spot.d })
      }
    }
    // fuller pages look better, and a short word is needed for the pencilled-in answer
    let score = crossings * 1.6 + grid.filter(Boolean).length * 0.16
    for (const e of put) {
      const p = pool[e.p]
      score += 1.5 + p.weight * p.cands[e.c].w - (p.dir && p.dir !== e.d ? 2 : 0)
    }
    if (put.some((e) => cellsOf(e).length < 6)) score += 3
    return { score, put }
  }

  // is every word still tied to the others by its crossings?
  const whole = (put) => {
    if (put.length < 2) return true
    const at = put.map((e) => new Set(cellsOf(e).map((_, n) => (e.d === 'a' ? e.row * size + e.col + n : (e.row + n) * size + e.col))))
    const seen = new Set([0])
    const next = [0]
    while (next.length) {
      const i = next.pop()
      at.forEach((s, j) => {
        if (seen.has(j)) return
        for (const k of s)
          if (at[i].has(k)) {
            seen.add(j)
            next.push(j)
            return
          }
      })
    }
    return seen.size === put.length
  }

  // a few fresh grids; the best of them is then improved by lifting out some words and filling again
  let best = { score: -1, put: [] }
  for (let run = 0; run < RUNS; run++) {
    let now = fill([])
    for (let t = 0; t < TRIES; t++) {
      const lift = 1 + Math.floor(rnd() * 5)
      const keep = [...now.put]
      for (let n = 0; n < lift && keep.length > 1; n++) keep.splice(Math.floor(rnd() * keep.length), 1)
      if (!whole(keep)) continue
      const next = fill(keep)
      if (next.score >= now.score) now = next
    }
    if (now.score > best.score) best = now
  }
  if (!best.put.length) return []

  // slide the finished shape to the middle of the grid
  const shift = (key, d) => {
    const lo = Math.min(...best.put.map((e) => e[key]))
    const hi = Math.max(...best.put.map((e) => e[key] + (e.d === d ? cellsOf(e).length : 1)))
    return Math.floor((size - (hi - lo)) / 2) - lo
  }
  const dr = shift('row', 'd')
  const dc = shift('col', 'a')
  return best.put.map((e) => ({ ...e, row: e.row + dr, col: e.col + dc }))
}
