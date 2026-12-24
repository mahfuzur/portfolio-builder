// Fits the title and the author's name to the cover by arithmetic, so the cover is
// already right in the built HTML. One unit is a hundredth of the cover's width.

const table = (text) => Object.fromEntries(text.split(' ').map((t) => [t[0], Number(t.slice(1)) / 100]))
// advance widths of the capitals, in ems
const TITLE = { ' ': 0.35, ...table(`!39 "63 &89 '39 (41 )41 ,36 -42 .38 /39 071 177 271 371 470 572 671 771 871 971 :38 ?55 A80 B77 C76 D80 E64 F62 G82 H81 I41 J68 K80 L62 M107 N84 O80 P75 Q80 R76 S72 T64 U79 V76 W104 X78 Y74 Z68`) }
const NARROW = { ' ': 0.24, ...table(`!23 "32 &59 '15 (32 )30 ,21 -31 .22 /40 053 138 250 350 450 549 652 741 851 952 :24 ?48 A52 B56 C54 D56 E43 F41 G56 H59 I28 J33 K53 L42 M68 N55 O56 P53 Q56 R56 S49 T43 U57 V52 W71 X50 Y49 Z43`) }

const WIDE = /[\u1100-\u11ff\u2e80-\u9fff\uac00-\ud7af\uf900-\ufaff\uff00-\uff60]/
const plainLetter = (c) => c.normalize('NFD')[0]
const measure = (text, widths, other) => [...text].reduce((n, c) => n + (widths[c] ?? widths[plainLetter(c)] ?? (WIDE.test(c) ? 1 : other)), 0)

export const isLatin1 = (text) => /^[\u0000-\u00ff\u2013\u2014\u2018\u2019\u201c\u201d\u2026]*$/.test(text)
const caps = (text) => text.toLocaleUpperCase('en')

// the fewest-surprises split of words over n lines: the widest line is as narrow as it can be
function split(words, widths, space, n) {
  const at = [0]
  words.forEach((_, i) => at.push(at[i] + widths[i] + space))
  const span = (a, b) => at[b] - at[a] - space
  let best = words.map((_, i) => ({ w: span(0, i + 1), cuts: [] }))
  for (let line = 1; line < n; line++) {
    best = words.map((_, i) => {
      let pick = { w: Infinity, cuts: [] }
      for (let c = line; c <= i; c++) {
        const w = Math.max(best[c - 1].w, span(c, i + 1))
        if (w < pick.w) pick = { w, cuts: [...best[c - 1].cuts, c] }
      }
      return pick
    })
  }
  const { w, cuts } = best[words.length - 1]
  if (!Number.isFinite(w)) return null
  const marks = [0, ...cuts, words.length]
  return { w, lines: marks.slice(1).map((m, i) => words.slice(marks[i], m).join(' ')) }
}

const WIDTH = 82
const HEIGHT = 52
const LEADING = 0.95
const LARGEST = 25
const TOO_SMALL = 8 // under this a title may take more than three lines

export function setTitle(title) {
  const latin = isLatin1(title)
  const text = caps(title)
  // a script without spaces breaks between any two characters
  const spaceless = !/\s/.test(text) && WIDE.test(text)
  const words = spaceless ? [...text] : text.split(/\s+/).flatMap((w) => (w.length > 20 ? w.match(/.{1,14}/gu) : [w]))
  const widths = words.map((w) => measure(w, TITLE, 0.74) * (latin ? 1 : 0.92))
  const space = spaceless ? 0 : 0.35
  const fits = []
  for (let n = 1; n <= Math.min(7, words.length); n++) {
    const s = split(words, widths, space, n)
    if (!s) break
    // the slant leans the first and last letters out by about a fifth of the size
    fits.push({ lines: spaceless ? s.lines.map((l) => l.replace(/ /g, '')) : s.lines, size: Math.min(LARGEST, WIDTH / (s.w + 0.2), HEIGHT / (n * LEADING)) })
  }
  const largest = (list) => list.reduce((a, b) => (b.size > a.size * 1.04 ? b : a))
  const three = largest(fits.slice(0, 3))
  const pick = three.size >= TOO_SMALL ? three : largest(fits)
  return { ...pick, size: Math.round(pick.size * 100) / 100, latin }
}

// The author line stays one line: first it is condensed, then it shrinks.
export function setAuthor(name) {
  const text = caps(name)
  const ems = measure(text, NARROW, 0.6) + [...text].length * 0.06
  const room = 80 / (ems * 8.4)
  const squeeze = Math.min(1, Math.max(0.68, room))
  return { text, size: Math.round(Math.min(8.4, (8.4 * room) / squeeze) * 100) / 100, squeeze: Math.round(squeeze * 1000) / 1000 }
}
