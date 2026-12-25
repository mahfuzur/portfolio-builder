// How wide a line of lettering will be. The plan is worked out before any font is loaded, and must
// come out the same on the server and in every browser, so the widths of the lettering font
// (Architects Daughter, in hundredths of its size) are kept here.
const WIDE = {}
const put = (chars, widths) => [...chars].forEach((c, i) => (WIDE[c] = widths[i]))
put('0123456789', [63, 13, 57, 51, 68, 71, 63, 62, 65, 57])
put(' !"#$%&\'()*+,-./:;<=>?@', [40, 13, 24, 64, 56, 52, 67, 16, 30, 35, 51, 52, 18, 31, 14, 46, 17, 12, 48, 49, 47, 51, 104])
put('ABCDEFGHIJKLMNOPQRSTUVWXYZ', [64, 71, 71, 65, 59, 69, 69, 61, 15, 53, 61, 69, 83, 63, 67, 64, 71, 71, 64, 62, 56, 63, 94, 60, 53, 78])
put('ßÆŒ–—’‘“”…·', [71, 88, 95, 31, 41, 16, 16, 24, 24, 42, 14])

const FULL = /[\u1100-\u11ff\u2e80-\ua4cf\uac00-\ud7af\uf900-\ufaff\uff00-\uff60]/
const foreign = (c) => (FULL.test(c) ? 100 : /[\u0590-\u05ff]/.test(c) ? 62 : /[\u0600-\u08ff\ufb50-\ufefc]/.test(c) ? 56 : /\p{M}/u.test(c) ? 0 : 74)

export function widthOf(text, size) {
  let sum = 0
  for (const c of text) sum += WIDE[c] ?? WIDE[c.normalize('NFD')[0]] ?? foreign(c)
  return (sum * size) / 100
}

export const capitals = (t) => t.toUpperCase()

// the places a line may be turned: after a space or a hyphen, and between Chinese or Japanese signs
function pieces(text) {
  const out = []
  for (const word of text.split(/\s+/).filter(Boolean)) {
    let bit = ''
    for (const c of word) {
      if (FULL.test(c) && bit) {
        out.push([bit, false])
        bit = ''
      }
      bit += c
      if (c === '-' || c === '/') {
        out.push([bit, false])
        bit = ''
      }
    }
    if (bit) out.push([bit, true])
    else if (out.length) out.at(-1)[1] = true
  }
  return out
}

// Breaks a text into lines no wider than `room`. A word that is too long on its own is cut.
export function wrap(text, size, room, most = Infinity) {
  const lines = []
  let line = ''
  let gap = false
  const push = () => {
    if (line) lines.push(line)
    line = ''
    gap = false
  }
  for (let [bit, space] of pieces(text)) {
    if (line && widthOf(line + (gap ? ' ' : '') + bit, size) > room) push()
    while (widthOf(bit, size) > room && bit.length > 1) {
      let n = [...bit].length
      while (n > 1 && widthOf([...bit].slice(0, n).join(''), size) > room) n--
      lines.push([...bit].slice(0, n).join(''))
      bit = [...bit].slice(n).join('')
    }
    line += (gap ? ' ' : '') + bit
    gap = space
  }
  push()
  if (lines.length > most) {
    const cut = [...lines.slice(0, most)]
    let last = [...cut[most - 1]]
    while (last.length > 1 && widthOf(`${last.join('')}…`, size) > room) last.pop()
    cut[most - 1] = `${last.join('').trimEnd()}…`
    return cut
  }
  return lines
}

// the same number of lines, but of more even length
export function even(text, size, room, most) {
  const lines = wrap(text, size, room, most)
  if (lines.length < 2 || longestWord(text, size) > room) return lines
  for (let less = room * 0.97; less > room * 0.45; less *= 0.97) {
    const next = longestWord(text, size) > less ? [] : wrap(text, size, less)
    if (next.length !== lines.length) break
    lines.splice(0, lines.length, ...next)
  }
  return lines
}

export const longestWord = (text, size) => Math.max(0, ...pieces(text).map(([b]) => widthOf(b, size)))
