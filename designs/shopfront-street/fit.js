// How large a name can be lettered on its board, worked out from rough letter widths before anything is measured.
const widthOf = (text) => {
  let w = 0
  for (const c of text.toUpperCase()) {
    if (/[IJ.,:;'’!|()[\]\-·]/.test(c)) w += 0.42
    else if (/[MWÆŒ]/.test(c)) w += 0.94
    else if (c === ' ') w += 0.32
    else if (/[\u2e80-\u9fff\uac00-\ud7af\uff00-\uffef]/.test(c)) w += 1.02
    else w += 0.71
  }
  return w
}

// a name in two lines, broken where the longer line is shortest
function halves(text) {
  const words = text.split(/\s+/)
  let best = [text]
  let least = Infinity
  for (let i = 1; i < words.length; i++) {
    const pair = [words.slice(0, i).join(' '), words.slice(i).join(' ')]
    const w = Math.max(...pair.map(widthOf))
    if (w < least) [least, best] = [w, pair]
  }
  return best
}

const TIGHT = 0.74 // as far as letters are condensed before the name takes a second line
// First smaller, then condensed, then on two lines.
export function fitBoard(text, box, big, small, floor = 11) {
  const one = widthOf(text)
  if (one * big <= box) return { lines: [text], size: big, sx: 1 }
  const mid = Math.max(small, big * 0.8)
  if (one * mid * TIGHT <= box) return { lines: [text], size: mid, sx: Math.min(1, box / (one * mid)) }
  const lines = halves(text)
  const w = Math.max(...lines.map(widthOf))
  const size = Math.max(floor, Math.min(small, box / (w * TIGHT)))
  return { lines, size, sx: Math.max(0.6, Math.min(1, box / (w * size))) }
}

// How many letters a line should hold, so that the longest word still fits and there are few enough lines.
export function measureOf(text, lines, least) {
  const longest = Math.max(...text.split(/[\s-]+/).map((w) => [...w].length))
  return Math.min(30, Math.max(least, longest + 1, Math.ceil([...text].length / lines) + 2))
}
