// Lettering for spines and the cover. Sizes are worked out from the letters themselves, without
// measuring the page, so the shelf is already right in the printed HTML.

const STACKED = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]/u
const RTL = /[\p{Script=Arabic}\p{Script=Hebrew}\p{Script=Syriac}\p{Script=Thaana}\p{Script=Nko}]/u

// Scripts written downwards stand upright on a spine.
export const stands = (text) => STACKED.test(text)

// The direction of the first letter that has one.
export function direction(...texts) {
  const letter = texts.join(' ').match(/\p{L}/u)?.[0] || ''
  return RTL.test(letter) ? 'rtl' : 'ltr'
}

// About how wide a text is in Playfair Display SC bold, in ems.
export function ems(text) {
  let n = 0
  for (const c of String(text)) {
    if (STACKED.test(c)) n += 1.05
    else if (/\s/.test(c)) n += 0.26
    else if (/[.,:;'’!|()\-]/.test(c)) n += 0.34
    else if (/[iIjJ1]/.test(c)) n += 0.42
    else if (/[MWmw]/.test(c)) n += c < 'a' ? 1.02 : 0.88
    else if (/\d/.test(c)) n += 0.52
    else if (/[OQohqGD]/.test(c)) n += 0.8
    else if (/\p{Lu}/u.test(c)) n += 0.75
    else if (/[dgknpruz]/.test(c)) n += 0.71
    else if (/\p{M}/u.test(c)) n += 0
    else n += 0.66
  }
  return n
}

// Cuts at a word where it can: "A side project with a name that goes on…"
export function cut(text, max) {
  const chars = Array.from(text)
  if (chars.length <= max) return text
  const head = chars.slice(0, max - 1).join('')
  const word = head.replace(/\s+\S*$/, '')
  return (word.length > max * 0.6 ? word : head).replace(/[\s,;:.–-]+$/, '') + '…'
}

// Splits a text into exactly n lines as even as they can be, or fewer when it has fewer words.
// A line may also end after a hyphen.
export function lines(text, n) {
  const bits = String(text).trim().split(/(?<=-)(?=\p{L})|(?<=\s)/u)
  if (n <= 1 || bits.length === 1) return [bits.join('').trim()]
  let best = null
  for (let i = 1; i < bits.length; i++) {
    const tail = lines(bits.slice(i).join(''), n - 1)
    const all = [bits.slice(0, i).join('').trim(), ...tail]
    const width = Math.max(...all.map(ems))
    if (!best || width < best.width) best = { all, width }
  }
  return best.all
}

// The name on the cover: one, two or three lines, whichever lets the letters be largest.
export function nameLines(name) {
  let best = null
  for (const n of [1, 2, 3]) {
    const all = lines(name, n)
    const width = Math.max(...all.map(ems))
    // lines share the height too, so a third line has to earn its place
    const size = Math.min(5.2 / width, n === 3 ? 0.9 : 1)
    if (!best || size > best.size + 0.02) best = { all, width, size }
  }
  return best
}

export function firstSentence(text) {
  const first = String(text || '').trim().split(/\n\s*\n/)[0].replace(/\s+/g, ' ')
  const m = first.match(/^.{12,}?[.!?。！？](?=\s|$|[^\x00-\x7f])/u)
  return cut(m ? m[0] : first, 170)
}
