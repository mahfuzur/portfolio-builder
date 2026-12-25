// Works out how large a headline can be from its longest word, before the page reaches a browser,
// so nothing changes size after it loads. Letter widths are those of Bodoni Moda at its display size, in hundredths of an em.
const BY_WIDTH = {
  20: ".:'",
  22: ',;’',
  25: ' ',
  28: 'i',
  29: 'j',
  31: 'l',
  32: '!',
  34: 't',
  36: 'I-()',
  37: '"',
  38: 'f',
  41: '“”',
  42: 'rJ',
  44: '1s',
  46: 'z',
  50: '57',
  51: 'c',
  52: '3a/',
  53: 'e+',
  54: '–',
  55: '28ovyZ?',
  56: '69xFS',
  57: 'L',
  58: 'ghnuE',
  59: 'k',
  60: '4bdpq',
  62: '0P',
  63: 'BT',
  67: 'C',
  68: 'K',
  70: 'DRUY',
  71: 'G',
  72: 'OQ',
  73: 'NX',
  74: 'AHV',
  77: 'w',
  80: '&',
  83: 'M',
  84: 'm',
  97: 'W',
}
const WIDTHS = {}
for (const [w, letters] of Object.entries(BY_WIDTH)) for (const c of letters) WIDTHS[c] = w / 100
const wide = /[\u1100-\u11ff\u2e80-\u9fff\uac00-\ud7af\uf900-\ufaff\uff00-\uff60]/

// signs outside the table: Cyrillic and Greek run wider than Latin, and a few of their letters much wider
const other = (c) => {
  if (wide.test(c)) return 1
  if (/[\u0370-\u052f]/.test(c)) return /[жмфшщыюωψ]/i.test(c) ? 0.92 : /\p{Lu}/u.test(c) ? 0.77 : 0.63
  return /\p{Lu}/u.test(c) ? 0.72 : 0.56
}

const width = (text) => {
  let w = 0
  for (const c of text.normalize('NFD').replace(/\p{M}/gu, '')) w += WIDTHS[c] ?? other(c)
  return w - [...text].length * 0.018 // the headline is set a little tight
}

// A line may turn at a space, after a hyphen, or between two Chinese or Japanese signs.
const pieces = (text) => text.match(/[\u2e80-\u9fff\uf900-\ufaff]|[^\s\-\u2e80-\u9fff\uf900-\ufaff]+-*\s*|-+\s*/g) || [text]

function lines(list, size, box) {
  let n = 1
  let x = 0
  for (const [word, full] of list) {
    if (x && x + word * size > box) {
      n++
      x = 0
    }
    x += full * size
  }
  return n
}

// width of the headline's box and its largest and smallest size, all in vw
const BOXES = {
  wide: { box: 63, max: 14, min: 4 },
  tablet: { box: 88, max: 14, min: 5.5 },
  phone: { box: 86, max: 17, min: 8 },
}
const SPECIAL = {
  about: { wide: { box: 68, max: 14, min: 6 }, tablet: { box: 88, max: 14, min: 7 }, phone: { box: 87, max: 17, min: 9 } },
  also: { wide: { box: 32, max: 14, min: 4 } },
  skills: { wide: { box: 40, max: 14, min: 4 } },
  education: { wide: { box: 44, max: 10, min: 4 }, tablet: { box: 88, max: 12, min: 5.5 } },
  contact: { wide: { box: 82, max: 8.5, min: 4 }, tablet: { box: 88, max: 10.5, min: 5.5 }, phone: { box: 86, max: 13, min: 8 } },
}

export function fit(text, kind) {
  const list = pieces(text).map((p) => [width(p.trimEnd()), width(p)])
  const longest = Math.max(...list.map(([w]) => w))
  const out = {}
  for (const key of Object.keys(BOXES)) {
    const { box, max, min } = SPECIAL[kind]?.[key] || BOXES[key]
    // three lines at most, as large as that allows; then the smallest size, with as many lines as it takes
    let size = Math.min(max, box / longest)
    while (size > min && lines(list, size, box) > 3) size -= 0.1
    out[key] = { size: Math.max(size, Math.min(min, max)).toFixed(2), lines: lines(list, size, box) }
  }
  return out
}
