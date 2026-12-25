// What a word is made of: letters, the script they belong to, and where a long one may break.

const LATIN = /^[\p{Script=Latin}\p{Script=Common}\p{Script=Inherited}]*$/u
const CASED = /[\p{Script=Latin}\p{Script=Greek}\p{Script=Cyrillic}\p{Script=Armenian}]/u
const RTL = /[\p{Script=Arabic}\p{Script=Hebrew}\p{Script=Syriac}\p{Script=Thaana}\p{Script=Nko}]/u
// scripts whose letters are drawn joined together: a word of these is moved as one piece
const JOINED =
  /[\p{Script=Arabic}\p{Script=Syriac}\p{Script=Mongolian}\p{Script=Nko}\p{Script=Devanagari}\p{Script=Bengali}\p{Script=Gurmukhi}]/u

export const isRtl = (text) => RTL.test(text)
export const isLatin = (text) => LATIN.test(text)

// Capitals where the script has them.
export function caps(text) {
  if (!CASED.test(text)) return text
  return /\p{Script=Greek}/u.test(text) ? text.toLocaleUpperCase('el') : text.toUpperCase()
}

let segmenter
export function letters(text) {
  if (typeof Intl !== 'undefined' && Intl.Segmenter) {
    segmenter = segmenter || new Intl.Segmenter(undefined, { granularity: 'grapheme' })
    return Array.from(segmenter.segment(text), (x) => x.segment)
  }
  return text.match(/\P{M}\p{M}*/gu) || Array.from(text)
}

// The pieces of one line. `bars` is how many black bars a piece becomes between two words.
export function pieces(line) {
  if (JOINED.test(line)) {
    return line.split(/(\s+)/).filter(Boolean).map((t) => (t.trim() ? { t, bars: letters(t).length } : { t: ' ', bars: 0 }))
  }
  return letters(line).map((t) => (t.trim() ? { t, bars: 1 } : { t: ' ', bars: 0 }))
}

// The best place to break a line in two: after a space or a hyphen, as evenly as the words allow.
export function breakInTwo(text) {
  let best = null
  for (const m of text.matchAll(/\s+|(?<=\S)[-‐–](?=\S)/g)) {
    const a = text.slice(0, m.index + (m[0].trim() ? m[0].length : 0))
    const b = text.slice(m.index + m[0].length)
    const longest = Math.max(letters(a).length, letters(b).length)
    if (a && b && (!best || longest < best.longest)) best = { longest, lines: [a, b] }
  }
  return best ? best.lines : null
}
