// Which family a text is set in, and the size it is set at.
// Sizes are worked out from the letters' widths, not by measuring the page, so the
// sheet is already right in the built HTML and a size label is true without scripts.

// Regular expressions for each script, the family that carries it, and the weights that family has.
const FAMILIES = [
  [/\p{Script=Arabic}/gu, { name: 'Noto Naskh Arabic', min: 400, max: 700, rtl: true }],
  [/\p{Script=Hebrew}/gu, { name: 'Noto Serif Hebrew', min: 100, max: 900, rtl: true }],
  [/[\p{Script=Cyrillic}\p{Script=Greek}]/gu, { name: 'Noto Serif', min: 100, max: 900, italic: true }],
  [/\p{Script=Devanagari}/gu, { name: 'Noto Serif Devanagari', min: 100, max: 900 }],
  [/\p{Script=Bengali}/gu, { name: 'Noto Serif Bengali', min: 100, max: 900 }],
  [/\p{Script=Tamil}/gu, { name: 'Noto Serif Tamil', min: 100, max: 900 }],
  [/\p{Script=Telugu}/gu, { name: 'Noto Serif Telugu', min: 100, max: 900 }],
  [/\p{Script=Gujarati}/gu, { name: 'Noto Serif Gujarati', min: 100, max: 900 }],
  [/\p{Script=Gurmukhi}/gu, { name: 'Noto Serif Gurmukhi', min: 100, max: 900 }],
  [/\p{Script=Kannada}/gu, { name: 'Noto Serif Kannada', min: 100, max: 900 }],
  [/\p{Script=Malayalam}/gu, { name: 'Noto Serif Malayalam', min: 100, max: 900 }],
  [/\p{Script=Thai}/gu, { name: 'Noto Serif Thai', min: 100, max: 900 }],
  [/\p{Script=Georgian}/gu, { name: 'Noto Serif Georgian', min: 100, max: 900 }],
  [/\p{Script=Armenian}/gu, { name: 'Noto Serif Armenian', min: 100, max: 900 }],
  [/\p{Script=Ethiopic}/gu, { name: 'Noto Serif Ethiopic', min: 100, max: 900 }],
  // the web fonts for these run to hundreds of files, so the reader's own serif is used and the label says so
  [/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]/gu, { name: 'Device serif', min: 400, max: 700, wide: true }],
]
const FRAUNCES = { name: 'Fraunces', min: 100, max: 900, italic: true, latin: true }
const DEVICE = { name: 'Device serif', min: 400, max: 700 }

const count = (text, re) => (String(text).match(re) || []).length

// The family for most of the letters in a text.
export function familyOf(text) {
  const letters = count(text, /\p{L}/gu)
  if (!letters) return FRAUNCES
  const latin = count(text, /\p{Script=Latin}/gu)
  if (latin * 2 >= letters) return FRAUNCES
  let best = DEVICE
  let most = 0
  for (const [re, family] of FAMILIES) {
    const n = count(text, re)
    if (n > most) [best, most] = [family, n]
  }
  return best
}

const WEIGHTS = { 100: 'Thin', 200: 'Extralight', 300: 'Light', 400: 'Regular', 500: 'Medium', 600: 'Semibold', 700: 'Bold', 800: 'Extrabold', 900: 'Black' }

// A style as asked for, brought back to what the family really has, with the name its label prints.
export function styleOf(text, weight, italic = false) {
  const family = familyOf(text)
  const w = Math.min(family.max, Math.max(family.min, weight))
  const slant = italic && Boolean(family.italic)
  const words = [family.latin ? '' : family.name, slant && w === 400 ? '' : WEIGHTS[w], slant ? 'Italic' : '', w]
  return { family, weight: w, italic: slant, label: words.filter(Boolean).join(' ') }
}

// Widths in hundredths of an em, measured from Fraunces with kerning off.
const LETTERS = ' abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789-.,&’\'()'
const table = (widths) => Object.fromEntries([...LETTERS].map((c, i) => [c, widths[i] / 100]))
const BLACK = table([15, 50, 55, 45, 55, 48, 32, 54, 57, 28, 28, 57, 29, 85, 57, 52, 55, 55, 45, 42, 34, 56, 47, 74, 50, 50, 46, 67, 71, 66, 76, 63, 58, 71, 80, 39, 45, 75, 60, 86, 68, 75, 69, 77, 73, 59, 67, 68, 64, 99, 68, 64, 60, 66, 41, 61, 56, 62, 57, 61, 53, 59, 62, 25, 26, 27, 76, 20, 20, 33, 33])
const REGULAR = table([17, 44, 49, 41, 50, 42, 26, 47, 50, 23, 23, 49, 23, 78, 50, 49, 51, 49, 37, 38, 29, 50, 44, 67, 44, 45, 40, 61, 62, 63, 70, 58, 53, 69, 74, 32, 37, 67, 54, 80, 68, 73, 60, 74, 64, 56, 60, 66, 60, 90, 63, 60, 56, 59, 36, 53, 49, 54, 51, 55, 46, 52, 55, 25, 18, 18, 72, 14, 13, 31, 30])

// How much wider or narrower than Regular each style runs, from the same measurements.
const styleFactor = ({ weight, italic }) =>
  italic ? (weight < 300 ? 0.86 : 0.96) : weight >= 700 ? 1.11 : weight >= 600 ? 1.05 : weight < 400 ? 0.97 : weight > 400 ? 1.03 : 1.01

// Fraunces has optical sizes: the smaller the type, the wider its cut. Pixels, then the width next to 96 pixels.
const CUTS = [[24, 1.22], [48, 1.19], [64, 1.145], [96, 1], [128, 0.985]]
function cutFactor(px) {
  if (px <= CUTS[0][0]) return CUTS[0][1]
  for (let i = 1; i < CUTS.length; i++) {
    const [a, wide] = CUTS[i - 1]
    const [b, narrow] = CUTS[i]
    if (px <= b) return wide + ((narrow - wide) * (px - a)) / (b - a)
  }
  return CUTS.at(-1)[1]
}

function letter(c, widths) {
  if (widths[c]) return widths[c]
  if (/\p{M}/u.test(c)) return 0
  const plain = c.normalize('NFKD')[0]
  if (widths[plain]) return widths[plain]
  if (/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]/u.test(c)) return 1.02
  if (/[\p{Script=Arabic}\p{Script=Hebrew}]/u.test(c)) return 0.56
  return 0.72
}

// The width of a text in ems at a size. The Black is only used for the name, always in its display cut.
export const emWidth = (text, style, px) => {
  const black = style.weight === 900 && !style.italic
  const widths = black ? BLACK : REGULAR
  let sum = 0
  for (const c of text) sum += letter(c, widths)
  return black || !style.family.latin ? sum : sum * styleFactor(style) * cutFactor(px)
}

// How many lines a text takes at a size in a column `width` pixels wide. Infinity when one word alone is too wide.
function linesIn(text, style, px, width) {
  const room = width / px
  const space = emWidth(' ', style, px)
  let lines = 1
  let at = 0
  for (const word of text.split(/\s+/)) {
    const w = emWidth(word, style, px)
    if (style.family.wide) {
      // these scripts break between any two characters
      at += w
      while (at > room) (lines++, (at -= room))
      continue
    }
    if (w > room) return Infinity
    if (at && at + space + w > room) (lines++, (at = w))
    else at += (at ? space : 0) + w
  }
  return lines
}

const PX = 96 / 72 // CSS pixels in a point
export const WIDTHS = ['d', 't', 'p'] // desk, tablet, phone

// The largest whole point size, from `from` down to `floor`, at which the text keeps to `lines` lines.
export function stepDown(text, style, { from, floor, width, lines }) {
  let size = Math.round(from)
  while (size > floor && linesIn(text, style, size * PX, width * 0.985) > lines) size--
  return size
}

// The name: broken at spaces into the lines that let it stand largest within a height.
// Returns the breaks (after which words) and the widest line in ems.
export function fitName(name, style, { width, height, leading }) {
  const words = name.split(/\s+/)
  let best = null
  const split = (from, breaks) => {
    const starts = [0, ...breaks]
    const widest = Math.max(...starts.map((a, i) => emWidth(words.slice(a, starts[i + 1]).join(' '), style)))
    const cap = height / (starts.length * leading)
    const size = Math.min((width * 0.985) / widest, cap)
    // nearly the same size in fewer lines is better
    if (!best || size > best.size * 1.02 || (size > best.size * 0.98 && breaks.length < best.breaks.length)) best = { size, breaks, widest: widest / 0.985, cap }
    if (breaks.length < 4) for (let i = from; i < words.length; i++) split(i + 1, [...breaks, i])
  }
  split(1, [])
  return best
}
