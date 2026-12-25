// What a flock can spell: twelve characters a line, two lines.
// Every answer is { lines, whole }: the ways the words can be set (the sky picks the one that comes out
// largest), and whether the birds say everything or only a part of it.
const MAX = 12
const WIDE = /[\u1100-\u115f\u2e80-\ua4cf\uac00-\ud7a3\uf900-\ufaff\ufe30-\ufe4f\uff00-\uff60]/
const JOINED = /[\u0600-\u08ff\ufb50-\ufdff\ufe70-\ufeff\u0900-\u0dff]/

const size = (t) => [...t].reduce((n, c) => n + (WIDE.test(c) ? 2 : 1), 0)
const fits = (t) => size(t) <= MAX
const words = (t) => t.split(/\s+/).filter(Boolean)

function settings(text) {
  const w = words(text)
  if (w.length === 1 && WIDE.test(text) && !fits(text)) {
    const c = [...text]
    const half = Math.ceil(c.length / 2)
    return half <= MAX / 2 ? [[c.slice(0, half).join(''), c.slice(half).join('')]] : []
  }
  const out = fits(w.join(' ')) ? [[w.join(' ')]] : []
  const cuts = w.slice(1).map((_, i) => [w.slice(0, i + 1).join(' '), w.slice(i + 1).join(' ')]).filter((l) => l.every(fits))
  if (cuts.length) out.push(cuts.sort((a, b) => Math.max(...a.map(size)) - Math.max(...b.map(size)))[0])
  return out
}

const initials = (text) =>
  words(text)
    .map((w) => [...w].find((c) => /[\p{L}\p{N}]/u.test(c)))
    .filter(Boolean)
    .slice(0, 3)
    .join('')
    .toUpperCase()

// the first word, or the initials when even that is too long
function reduce(text) {
  const [first = ''] = words(text)
  if (WIDE.test(first)) return [[[...first].slice(0, MAX / 2).join('')]]
  if (fits(first) || JOINED.test(first)) return [[first]]
  return [[initials(text) || [...text].slice(0, 2).join('')]]
}

export function spellName(name) {
  const all = settings(name)
  return all.length ? { lines: all, whole: true } : { lines: reduce(name), whole: false }
}

// A role in two words at most: the part before "of", "and", a comma or a bracket, and of that the first word and the last.
export function spellRole(role, other) {
  const [head = ''] = role.split(/[,;:/|()[\]–—]|\s-\s|\s(?:of|and|with|for|at|to|in)\s|\s&\s/i)
  const w = words(head)
  const two = w.length > 2 ? [w[0], w[w.length - 1]].join(' ') : w.join(' ')
  const all = two ? settings(two) : []
  if (all.length) return { lines: all, whole: two === role }
  if (w[0] && fits(w[0])) return { lines: [[w[0]]], whole: false }
  if (w.length > 1 && fits(w[w.length - 1])) return { lines: [[w[w.length - 1]]], whole: false }
  return other ? { lines: spellName(other).lines, whole: false } : { lines: reduce(role), whole: false }
}
