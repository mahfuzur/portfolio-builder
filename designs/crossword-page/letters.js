// Turning names into squares: one grapheme to a square, in any script.

const segmenter = (granularity) => (typeof Intl !== 'undefined' && Intl.Segmenter ? new Intl.Segmenter(undefined, { granularity }) : null)
const bySquare = segmenter('grapheme')
const byWord = segmenter('word')

export const graphemes = (text) => (bySquare ? [...bySquare.segment(text)].map((x) => x.segment) : Array.from(text))

const PLAIN = { Ø: 'O', Đ: 'D', Ð: 'D', Ł: 'L', Æ: 'AE', Œ: 'OE', Þ: 'TH', ı: 'I', İ: 'I' }
const ACCENTED = /[\p{Script=Latin}\p{Script=Greek}]/u

// "Café" -> C A F E. Accents go, as in a printed crossword, but only where a script can lose them:
// Latin and Greek accents, Arabic and Hebrew vowel points. Marks in other scripts are part of the letter.
export const squares = (text) => {
  const up = String(text)
    .replace(/[\u0610-\u061a\u0640\u064b-\u065f\u0670\u0591-\u05c7]/g, '')
    .toUpperCase()
  return graphemes(up)
    .flatMap((g) => (ACCENTED.test(g) ? graphemes(PLAIN[g] || g.normalize('NFD').replace(/[\u0300-\u036f]/g, '')) : [g.normalize('NFC')]))
    .filter((g) => /[\p{L}\p{N}]/u.test(g))
}

const loose = (g) => g.replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي')
export const same = (a, b) => Boolean(a) && Boolean(b) && loose(a) === loose(b)

// Scripts typed through an input method: a square waits for the finished character.
export const COMPOSED = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]/u
// Letters built from several keys (a consonant and its vowel sign): the square stays open until the next letter starts.
export const STACKED = /\p{M}|[\p{Script=Devanagari}\p{Script=Bengali}\p{Script=Tamil}\p{Script=Thai}\p{Script=Telugu}\p{Script=Gujarati}]/u

// Scripts with marks above the letters need more room between lines.
export const isTall = (text) => /[\p{Script=Arabic}\p{Script=Devanagari}\p{Script=Bengali}\p{Script=Tamil}\p{Script=Telugu}\p{Script=Gujarati}\p{Script=Thai}]/u.test(text)

const RTL = /[\p{Script=Arabic}\p{Script=Hebrew}\p{Script=Syriac}\p{Script=Thaana}]/gu
export const isRtl = (text) => {
  const letters = text.match(/\p{L}/gu) || []
  return letters.length > 0 && (text.match(RTL) || []).length > letters.length / 2
}

const NOSPACE = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Thai}]/u

// The words of a name, each with its place in the text, so one can be blanked out of it.
// Each text is split once and the answer kept: writing the clues asks about the same sentences once for every
// skill, and splitting is the slow part. Callers read the list; they must not change it.
const split = new Map()
export function words(name) {
  if (split.has(name)) return split.get(name)
  const out = []
  split.set(name, out)
  for (const m of name.matchAll(/[\p{L}\p{N}\p{M}'’]+/gu)) {
    const add = (text, start) => {
      const cells = squares(text)
      if (cells.length) out.push({ text, cells, start, end: start + text.length })
    }
    if (byWord && NOSPACE.test(m[0]) && squares(m[0]).length > 13) for (const w of byWord.segment(m[0])) add(w.segment, m.index + w.index)
    else add(m[0], m.index)
  }
  return out
}

const SMALL = new Set('a an and as at by de del der des di do du el en et for from i in la le los las my no of og on or our the to und van von with y'.split(' '))
const COMMON = new Set(
  'agency architecture art arts associates bureau center centre city club co college company consulting council department design education engineering faculty foundation group high house inc institute international labs lab limited ltd management national office partners practice project projects public school science sciences service services society software solutions studio studios system systems team technology technologies trust university work works'.split(' ')
)
export const LONGEST = 13
export const BLANK = '\ue000'

// Every way a name could go into the grid: whole, one word of it, or two words that stand together.
// `w` says how good an answer it makes; `rest` is the name with the answer blanked, empty when it is whole.
export function candidates(name, frequency = {}) {
  const list = words(name)
  const out = []
  const add = (i, j, w) => {
    const part = list.slice(i, j + 1)
    const cells = part.flatMap((x) => x.cells)
    if (cells.length < 3 || cells.length > LONGEST) return
    const whole = i === 0 && j === list.length - 1
    out.push({
      cells,
      lengths: part.map((x) => x.cells.length),
      w,
      from: i,
      to: j,
      rest: whole ? '' : name.slice(0, list[i].start) + BLANK + name.slice(list[j].end),
    })
  }
  if (list.length > 1) add(0, list.length - 1, 1.05)
  let first = true
  list.forEach((x, i) => {
    const key = x.text.toLowerCase()
    if (list.length > 1 && (SMALL.has(key) || /^\p{N}+$/u.test(key))) return
    const dull = list.length > 1 && (COMMON.has(key) || frequency[key] > 1)
    add(i, i, (dull ? 0.4 : first ? 1 : 0.9) * (0.8 + Math.min(x.cells.length, 8) / 40))
    if (!dull) first = false
    const next = list[i + 1]
    if (next && list.length > 2 && !SMALL.has(next.text.toLowerCase())) add(i, i + 1, 0.62)
  })
  return out
}
