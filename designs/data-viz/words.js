// Does a piece of writing name a skill? A résumé does not say which job used which skill, so the texts are read.

const plain = (text) =>
  String(text || '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
const LOOSE = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Thai}]/u // written without spaces
const split = (text) => String(text || '').match(/[\p{L}\p{N}\p{M}]+/gu) || []

// "Drawings", "drawing" and "draw" are one word; so are "waterfront" and "waterfronts"
function stem(word) {
  let w = plain(word)
  if (w.length > 3 && w.endsWith('s') && !w.endsWith('ss')) w = w.slice(0, -1)
  const cut = w.replace(/(ing|ed|er)$/, '')
  if (cut.length >= 4) w = cut.replace(/([bdgklmnprt])\1$/, '$1')
  return w
}

export const ready = (texts) => {
  const lines = texts.filter(Boolean)
  return { lines, plain: lines.map(plain), stems: lines.map((t) => split(t).map(stem)), exact: lines.map(split) }
}

// All of the term's words, side by side. A term of three letters or fewer must match its capitals too, and one
// with signs in it ("C++", "Node.js") must match sign for sign.
function names(text, term) {
  if (LOOSE.test(term)) return text.lines.some((t) => t.includes(term))
  if (/[+#.]/.test(term)) {
    const safe = plain(term).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    const re = new RegExp(`(^|[^\\p{L}\\p{N}])${safe}(?![\\p{L}\\p{N}+#])`, 'u')
    return text.plain.some((t) => re.test(t))
  }
  const own = split(term)
  if (!own.length) return false
  const short = own.length === 1 && own[0].length <= 3
  const want = short ? own : own.map(stem)
  return (short ? text.exact : text.stems).some((line) => line.some((_, i) => want.every((w, j) => line[i + j] === w)))
}

// "Grading and drainage" is named by either half
const halves = (term) => {
  const bits = term.split(/\s+(?:and|&)\s+|\s*[,/]\s*/i).filter(Boolean)
  return bits.length > 1 ? [term, ...bits] : [term]
}

export const termsOf = (area) => [area.name, ...area.keywords.flatMap(halves)]
export const namesAny = (text, terms) => terms.some((t) => names(text, t))
export const mentions = (text, name) => name.length > 3 && text.plain.some((t) => t.includes(plain(name)))
