// How wide a name will be, and where it breaks. The map is laid out before any browser has seen it, so the
// widths are worked out from a table: the advance widths of Barlow SemiBold, in thousandths of the type size.
const CLASS = [
  [225, " .,:;'|!ijlI"],
  [330, 'ft()[]/-"*'],
  [360, 'r'],
  [500, 'ckszxyvJ?'],
  [570, 'abdeghnopquLFETZ'],
  [600, '0123456789_+=<>~^$#SPBRXYKVA'],
  [650, 'CDGHNOQU&'],
  [790, 'Mw'],
  [860, 'mW%@'],
]
const WIDTHS = Object.fromEntries(CLASS.flatMap(([w, chars]) => [...chars].map((c) => [c, w])))
// letters of a wide script fill a whole square of the system face
const WIDE = /[\p{sc=Han}\p{sc=Hiragana}\p{sc=Katakana}\p{sc=Hangul}\u3000-\u303f\uff00-\uffef]/u
const MARK = /\p{M}|\p{Cf}/u
const LATIN = /\p{sc=Latin}/u

const chars = (t) => Array.from(t)

function advance(c, crowded) {
  if (MARK.test(c)) return 0
  if (WIDE.test(c)) return 1020
  const plain = c.normalize('NFD')[0]
  const w = WIDTHS[plain] ?? (LATIN.test(c) ? 620 : 700) // another script: the system face, on the wide side
  return crowded && WIDTHS[plain] !== undefined ? w * 0.84 : w
}

// px, a little more than the browser will need
export const widthOf = (text, size, crowded = false) => (chars(text).reduce((n, c) => n + advance(c, crowded), 0) * size * 1.03) / 1000

const trimEnd = (t) => t.replace(/[\s,;:·&–-]+$/u, '')

function cut(text, max, size, crowded) {
  let head = ''
  for (const c of chars(text)) {
    if (widthOf(`${head}${c}…`, size, crowded) > max) break
    head += c
  }
  const word = head.replace(/\s+\S*$/u, '')
  return `${trimEnd(word.length > head.length * 0.55 ? word : head)}…`
}

// At most `rows` lines, none wider than `max` px. What does not fit ends in three dots; the card has it all.
export function wrap(text, { max, size, rows = 2, crowded = false }) {
  const fits = (t) => widthOf(t.trimEnd(), size, crowded) <= max
  const bits = text.trim().split(/(?<=[\s\-/])/u)
  const lines = []
  let line = ''
  for (let i = 0; i < bits.length; i++) {
    let bit = bits[i]
    if (line && !fits(line + bit)) {
      if (lines.length === rows - 1) return [...lines, cut(line + bits.slice(i).join(''), max, size, crowded)]
      lines.push(line.trimEnd())
      line = ''
    }
    // one word wider than the line is broken where the line ends
    while (!fits(bit)) {
      if (lines.length === rows - 1) return [...lines, cut(bit + bits.slice(i + 1).join(''), max, size, crowded)]
      let head = ''
      for (const c of chars(bit)) {
        if (!fits(head + c)) break
        head += c
      }
      if (!head) return [...lines, cut(bit, max, size, crowded)]
      lines.push(head)
      bit = bit.slice(head.length)
    }
    line += bit
  }
  if (line.trim()) lines.push(line.trimEnd())
  return lines
}

// The first sentence of a text, for the title block.
export function firstSentence(text) {
  const line = String(text || '').split(/\n/)[0].trim()
  return (line.match(/^.*?(?:[.!?؟](?=\s|$)|[。！？])/u) || [line])[0].trim()
}
