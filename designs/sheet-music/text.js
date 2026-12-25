// Words: how a text is cut into them, and how wide they set. The widths are worked out from letter
// shapes, not measured, so the page built on a computer without a screen has the same bar lines.

const JOINED = /[\u3040-\u30ff\u3400-\u9fff\uf900-\ufaff\uac00-\ud7af]/u // scripts written without spaces, or in blocks
const RTL = /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufefc]/u
export const letters = (text) => [...String(text).normalize('NFC').toLowerCase()].filter((c) => /[\p{L}\p{N}]/u.test(c))

// "Hard & fast rules" -> ["Hard &", "fast", "rules"]. Signs without letters stay with a neighbour.
export function words(text) {
  const out = []
  let lead = ''
  for (const part of String(text || '').split(/\s+/).filter(Boolean)) {
    if (!letters(part).length) {
      if (out.length) out[out.length - 1] += ` ${part}`
      else lead += `${part} `
      continue
    }
    const chars = [...part]
    if (chars.filter((c) => JOINED.test(c)).length > 2) {
      let bit = ''
      for (const c of chars) {
        if (letters(bit).length >= 2 && letters(c).length) {
          out.push(lead + bit)
          lead = ''
          bit = ''
        }
        bit += c
      }
      if (bit) out.push(lead + bit)
    } else out.push(lead + part)
    lead = ''
  }
  return out
}

const NARROW = /[iljtfrI.,;:'’!|()[\]\-/ ]/
const WIDE = /[mwMW@&—%]/
function em(c) {
  if (/\p{M}/u.test(c)) return 0
  if (JOINED.test(c) || c.codePointAt(0) > 0xffff) return 1
  if (NARROW.test(c)) return 0.29
  if (WIDE.test(c)) return 0.8
  if (/\p{Lu}/u.test(c)) return 0.66
  if (c.codePointAt(0) > 0x24f) return 0.56
  return 0.46
}
export const widthOf = (text, size) => [...text].reduce((sum, c) => sum + em(c), 0) * size * 1.02
// Cinzel has capitals only; its small letters are small capitals.
export const titleWidth = (text, size) => [...text].reduce((sum, c) => sum + (JOINED.test(c) ? 1 : /[iIjJ.,'’\- ]/.test(c) ? 0.38 : /[mwMW]/.test(c) ? 1 : /\p{Lu}/u.test(c) ? 0.8 : 0.68), 0) * size

// How many lines a text takes in a column, and how wide the widest is. A word too long for a line is broken.
export function wrap(text, size, max, width = widthOf) {
  let lines = 1
  let x = 0
  let widest = 0
  for (const part of String(text || '').split(/(?<=-)|\s+/).filter(Boolean)) {
    const w = width(part, size)
    const space = x && width(' ', size)
    if (x && x + space + w > max) [lines, x] = [lines + 1, 0]
    else x += space
    x += w
    while (x > max) [lines, x, widest] = [lines + 1, x - max, max]
    widest = Math.max(widest, x)
  }
  return { lines: text ? lines : 0, widest }
}

// Cuts a text to a width, never between a letter and the mark that sits on it.
export function clip(text, size, max) {
  if (widthOf(text, size) <= max) return text
  const chars = [...text]
  while (chars.length > 1 && (widthOf(chars.join(''), size) > max - size * 0.8 || /\p{M}/u.test(chars[chars.length]) || /\s/.test(chars[chars.length - 1]))) chars.pop()
  return `${chars.join('')}…`
}

// The direction of a whole text: that of its first letter with one.
export const isRtl = (text) => {
  const first = [...String(text || '')].find((c) => /\p{L}/u.test(c))
  return Boolean(first && RTL.test(first))
}
