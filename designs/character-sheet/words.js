// Finding one text inside another, forgiving about endings.

const plain = (text) =>
  String(text || '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
const UNSPACED = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Thai}]/u
const split = (text) => String(text || '').match(/[\p{L}\p{N}\p{M}]+/gu) || []

// "Drawings", "drawing" and "draw" are one word, and so are "waterfront" and "waterfronts"
export function stem(word) {
  let w = plain(word)
  if (w.length > 3 && w.endsWith('s') && !w.endsWith('ss')) w = w.slice(0, -1)
  const cut = w.replace(/(ing|ed|er)$/, '')
  return cut.length >= 4 ? cut.replace(/([bdgklmnprt])\1$/, '$1') : w
}
export const stems = (text) => split(text).map(stem)

// "Grading and drainage" may be named by either half
const halves = (term) => {
  const bits = term.split(/\s+(?:and|&)\s+|\s*[,/]\s*/i).filter((b) => b.length > 2)
  return bits.length > 1 ? [term, ...bits] : [term]
}

// Do any of these lines name the term, all its words side by side? A term of three letters or fewer has to match
// capitals and all ("CAD", "Go"); one with signs in it ("C++", "Node.js") has to match sign for sign.
export function names(lines, term) {
  return halves(term).some((t) => {
    if (UNSPACED.test(t)) return lines.some((l) => l.includes(t))
    if (/[+#.]/.test(t)) {
      const safe = plain(t).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
      return lines.some((l) => new RegExp(`(^|[^\\p{L}\\p{N}])${safe}(?![\\p{L}\\p{N}+#])`, 'u').test(plain(l)))
    }
    const own = split(t)
    if (!own.length) return false
    const exact = own.length === 1 && own[0].length <= 3
    const want = exact ? own : own.map(stem)
    return lines.some((l) => {
      const have = exact ? split(l) : stems(l)
      return have.some((_, i) => want.every((w, j) => have[i + j] === w))
    })
  })
}
