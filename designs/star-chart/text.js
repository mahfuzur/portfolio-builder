// Small things to do with letters: which script a text is in, and how to shorten or break it.

const RTL = /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufefc]/
const letters = (t) => String(t || '').replace(/[^\p{L}]/gu, '')

export const isRtl = (t) => RTL.test(letters(t).slice(0, 1))
// Capitals and wide spacing are only right for scripts that have capitals.
export const hasCaps = (t) => {
  const l = letters(t)
  return !l || !/[^\p{Script=Latin}\p{Script=Greek}\p{Script=Cyrillic}]/u.test(l)
}
// Letters the two main faces do not carry.
export const isForeign = (t) => /[^\u0000-\u024f\u0300-\u036f\u1e00-\u1eff\u2000-\u206f\u20ac\u2122]/.test(String(t || ''))

export const caps = (t) => (hasCaps(t) ? t.toUpperCase() : t)

export const firstSentence = (t) => {
  const line = String(t || '').split(/\n\s*\n/)[0].replace(/\s+/g, ' ').trim()
  return (line.match(/^.*?[.!?。！？](?=\s|$)/u) || [line])[0].trim()
}

// The opening words of a text, for the label of a star. The whole text is in the star's note.
export function opening(t, max) {
  const line = String(t || '').replace(/\s+/g, ' ').trim()
  const all = [...line]
  if (all.length <= max) return line.replace(/[.。]$/, '')
  const cut = all.slice(0, max).join('')
  const comma = cut.search(/[,;:](?=\s)[^,;:]*$/)
  if (comma > max * 0.5) return `${cut.slice(0, comma)}…`
  const word = cut.replace(/\s+\S*$/, '')
  const kept = word.length > max * 0.4 ? word : cut
  // never end on a little word that leads nowhere
  return `${kept.replace(/(\s+(a|an|the|of|to|in|on|at|so|and|or|for|with|by|from|as|is|was|that|which|every|its|their))+$/i, '').replace(/[\s,;:.–-]+$/, '')}…`
}

// Breaks a text into lines no wider than max. A word that is wider than a line is broken inside.
export function wrap(t, max, width) {
  const lines = []
  let cur = ''
  const words = String(t || '').split(/\s+/).filter(Boolean).flatMap((w) => {
    if (width(w) <= max) return [w]
    const out = []
    let part = ''
    for (const ch of w) {
      if (part && width(part + ch) > max) {
        out.push(part)
        part = ''
      }
      part += ch
    }
    return part ? [...out, part] : out
  })
  for (const w of words) {
    if (cur && width(`${cur} ${w}`) > max) {
      lines.push(cur)
      cur = w
    } else cur = cur ? `${cur} ${w}` : w
  }
  return cur ? [...lines, cur] : lines
}

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
// "2021-03" -> "March 2021"
export function longDate(d) {
  const [y, m] = String(d || '').split('-')
  return m && MONTHS[m - 1] ? `${MONTHS[m - 1]} ${y}` : y
}

// "Baker, 2016–2021". In a right-to-left line the years are kept in their own order.
export const pair = (a, b) => (a && b ? `${a}, ${isRtl(a) ? `\u2066${b}\u2069` : b}` : a || b)
