// Works out how the sheet is set. The browser lays out the text (that way every script, long word and direction is
// its business); this only decides the size of the type, the width of the columns and how many lines each band gets.

export const BASE = 20 // px: the size all microtext is laid out at. The poster, the lens and the reading view only scale it.
export const GAP = 0.5 // em between columns
export const LEAD = 1 // line height on the poster, in em
export const OPEN = 1.38 // the same lines opened up for reading
export const OPEN_GAP = 1.2 // and the same gaps
export const TURNS = 3 // orders the statements of a band can come in, so that columns side by side differ
const WIDEST = 23 // em: about 46 letters, one column of which fits a phone at reading size

// box: { w, h } px of the space for the text; probe(width, f) -> for each band the lines it needs in a column that wide
export function solve(box, probe, { dense }) {
  const max = 4 // px: its capitals are three pixels high. The brief allows 5, but the figure is ragged then.
  const min = dense ? 4 : 2.5
  let f = max
  for (let i = 0; ; i++) {
    const wide = box.w / f
    const cols = Math.max(1, Math.ceil((wide + GAP) / (WIDEST + GAP)))
    const colW = Math.floor(((wide - (cols - 1) * GAP) / cols) * BASE * 64) / 64
    const need = probe(colW, f)
    const sum = need.reduce((a, b) => a + b, 0)
    const room = Math.floor(box.h / (f * LEAD) + 0.02)
    const last = f <= min || i > 14
    if (sum <= room || last) {
      const rows = Math.max(sum, room)
      const width = colW * cols + (cols - 1) * GAP * BASE
      return { f, cols, colW, need, rows, width, height: rows * LEAD * f, grown: sum > room }
    }
    f = Math.max(min, Math.min(f * 0.985, box.h / (sum * LEAD)))
  }
}

// Shares out the lines nobody needs: each band gets its part, larger bands more, and the split before and after the
// skills is nudged so that the skills lie across a wide part of the figure. The first `fixed` bands keep what they have.
export function share(all, rows, fixed, skillsBand, inkOfRow) {
  const held = all.slice(0, fixed)
  const above = held.reduce((a, b) => a + b, 0)
  const need = all.slice(fixed)
  const skills = skillsBand - fixed
  const sum = need.reduce((a, b) => a + b, 0)
  const spare = rows - above - sum
  const deal = (list, n) => {
    const total = list.reduce((a, b) => a + b, 0)
    if (!total) return []
    const out = list.map((x) => Math.floor((x * n) / total))
    let left = n - out.reduce((a, b) => a + b, 0)
    const order = list.map((x, i) => [((x * n) / total) % 1, i]).sort((a, b) => b[0] - a[0])
    for (let i = 0; left > 0; i++, left--) out[order[i % order.length][1]]++
    return out
  }
  if (skills <= 0 || spare < 4) {
    const extra = deal(need, spare)
    return [...held, ...need.map((x, i) => x + (extra[i] || 0))]
  }
  const before = need.slice(0, skills)
  const after = need.slice(skills)
  const sumBefore = before.reduce((a, b) => a + b, 0)
  const even = Math.round((spare * sumBefore) / sum)
  let best = even
  let most = -1
  for (let n = Math.ceil(even * 0.65); n <= Math.min(spare, Math.floor(even * 1.35)); n++) {
    let ink = 0
    for (let k = 0; k < need[skills]; k++) ink += inkOfRow((above + sumBefore + n + k + 0.5) / rows)
    ink = ink / need[skills] - Math.abs(n - even) * 0.002
    if (ink > most) [most, best] = [ink, n]
  }
  const extra = [...deal(before, best), ...deal(after, spare - best)]
  return [...held, ...need.map((x, i) => x + (extra[i] || 0))]
}
