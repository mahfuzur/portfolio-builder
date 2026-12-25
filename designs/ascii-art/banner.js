// The name in block letters. Two alphabets drawn for this design: five rows built from hashes, and three rows
// built from strokes for longer names. A name neither can spell is sampled from a system font (sampleName).

const FIVE = {
  A: [' #### ', '##  ##', '######', '##  ##', '##  ##'],
  B: ['##### ', '##  ##', '##### ', '##  ##', '##### '],
  C: [' #####', '##    ', '##    ', '##    ', ' #####'],
  D: ['##### ', '##  ##', '##  ##', '##  ##', '##### '],
  E: ['#####', '##   ', '#### ', '##   ', '#####'],
  F: ['#####', '##   ', '#### ', '##   ', '##   '],
  G: [' #####', '##    ', '## ###', '##  ##', ' #####'],
  H: ['##  ##', '##  ##', '######', '##  ##', '##  ##'],
  I: ['##', '##', '##', '##', '##'],
  J: ['   ##', '   ##', '   ##', '## ##', ' ### '],
  K: ['##  ##', '## ## ', '####  ', '## ## ', '##  ##'],
  L: ['##   ', '##   ', '##   ', '##   ', '#####'],
  M: ['##   ##', '### ###', '#######', '## # ##', '##   ##'],
  N: ['##  ##', '### ##', '######', '## ###', '##  ##'],
  O: [' #### ', '##  ##', '##  ##', '##  ##', ' #### '],
  P: ['##### ', '##  ##', '##### ', '##    ', '##    '],
  Q: [' #### ', '##  ##', '##  ##', '## ## ', ' ## ##'],
  R: ['##### ', '##  ##', '##### ', '## ## ', '##  ##'],
  S: [' #####', '##    ', ' #### ', '    ##', '##### '],
  T: ['######', '  ##  ', '  ##  ', '  ##  ', '  ##  '],
  U: ['##  ##', '##  ##', '##  ##', '##  ##', ' #### '],
  V: ['##  ##', '##  ##', '##  ##', ' #### ', '  ##  '],
  W: ['##   ##', '## # ##', '#######', '### ###', '##   ##'],
  X: ['##  ##', ' #### ', '  ##  ', ' #### ', '##  ##'],
  Y: ['##  ##', '##  ##', ' #### ', '  ##  ', '  ##  '],
  Z: ['######', '   ## ', '  ##  ', ' ##   ', '######'],
  Ø: [' #####', '## ###', '######', '### ##', '##### '],
  Ł: [' ##   ', ' #### ', '###   ', ' ##   ', ' #####'],
  Đ: [' #### ', ' ## ##', '######', ' ## ##', ' #### '],
  Þ: ['##    ', '##### ', '##  ##', '##### ', '##    '],
  0: [' #### ', '## ###', '######', '### ##', ' #### '],
  1: [' ## ', '### ', ' ## ', ' ## ', '####'],
  2: ['##### ', '    ##', ' #### ', '##    ', '######'],
  3: ['##### ', '    ##', '  ### ', '    ##', '##### '],
  4: ['##  ##', '##  ##', '######', '    ##', '    ##'],
  5: ['######', '##    ', '##### ', '    ##', '##### '],
  6: [' #### ', '##    ', '##### ', '##  ##', ' #### '],
  7: ['######', '   ## ', '  ##  ', '  ##  ', '  ##  '],
  8: [' #### ', '##  ##', ' #### ', '##  ##', ' #### '],
  9: [' #### ', '##  ##', ' #####', '    ##', ' #### '],
  '-': ['    ', '    ', '####', '    ', '    '],
  "'": ['##', ' #', '  ', '  ', '  '],
  '.': ['  ', '  ', '  ', '  ', '##'],
  ',': ['  ', '  ', '  ', '##', ' #'],
  '&': [' ###  ', '## #  ', ' ###  ', '## ## ', ' ### #'],
  '(': [' ##', '## ', '## ', '## ', ' ##'],
  ')': ['## ', ' ##', ' ##', ' ##', '## '],
  '/': ['    ##', '   ## ', '  ##  ', ' ##   ', '##    '],
}

const THREE = {
  A: [' _ ', '|_|', '| |'],
  B: [' _ ', '|_)', '|_)'],
  C: [' _', '| ', '|_'],
  D: [' _ ', '| \\', '|_/'],
  E: [' _', '|_', '|_'],
  F: [' _', '|_', '| '],
  G: [' _ ', '| _', '|_|'],
  H: ['   ', '|_|', '| |'],
  I: [' ', '|', '|'],
  J: ['  ', ' |', '_|'],
  K: ['  ', '|/', '|\\'],
  L: ['  ', '| ', '|_'],
  M: ['    ', '|\\/|', '|  |'],
  N: ['    ', '|\\ |', '| \\|'],
  O: [' _ ', '| |', '|_|'],
  P: [' _ ', '|_)', '|  '],
  Q: [' _ ', '| |', '|_\\'],
  R: [' _ ', '|_)', '| \\'],
  S: [' _', '|_', ' _|'],
  T: ['___', ' | ', ' | '],
  U: ['   ', '| |', '|_|'],
  V: ['    ', '\\  /', ' \\/ '],
  W: ['    ', '|  |', '|/\\|'],
  X: ['  ', '\\/', '/\\'],
  Y: ['   ', '\\_/', ' | '],
  Z: ['__', ' /', '/_'],
  Ø: [' _ ', '|/|', '|_|'],
  Ł: ['  ', '|/', '|_'],
  Đ: [' _ ', '|-\\', '|_/'],
  Þ: ['   ', '|_ ', '|_)'],
  0: [' _ ', '|/|', '|_|'],
  1: ['  ', '/|', ' |'],
  2: ['_ ', ' )', '/_'],
  3: ['_ ', '_)', '_)'],
  4: ['   ', '|_|', '  |'],
  5: [' _', '|_', ' _)'],
  6: [' _ ', '|_ ', '|_)'],
  7: ['__', ' /', '/ '],
  8: [' _ ', '(_)', '(_)'],
  9: [' _ ', '(_|', ' _|'],
  '-': ['  ', '__', '  '],
  "'": [' ', "'", ' '],
  '.': [' ', ' ', '.'],
  ',': [' ', ' ', ','],
  '&': [' _ ', '(_ ', '(_X'],
  '(': [' ', '/', '\\'],
  ')': [' ', '\\', '/'],
  '/': ['  ', ' /', '/ '],
}

const SPELL = { ß: 'SS', ẞ: 'SS', Æ: 'AE', Œ: 'OE', Ð: 'Đ', ı: 'I', '’': "'", '‘': "'", ʼ: "'", '–': '-', '—': '-', '‐': '-', '_': '-' }
// combining accents, typed in a row of their own above the letter
const ABOVE = { '\u0300': '\\', '\u0301': '/', '\u0302': '/\\', '\u0303': '~~', '\u0304': '==', '\u0306': '\\/', '\u0307': 'o', '\u0308': 'o o', '\u030a': 'o', '\u030b': '//', '\u030c': '\\/' }

// "Zoë" -> [['Z',''],['O',''],['E','o o']]; null when a letter is in neither alphabet
export function spell(word) {
  const out = []
  for (const raw of word.normalize('NFC').toUpperCase()) {
    for (const c of SPELL[raw] || raw) {
      const [base, ...marks] = [...c.normalize('NFD')]
      if (!FIVE[base]) return null
      out.push([base, marks.map((m) => ABOVE[m]).find(Boolean) || ''])
    }
  }
  return out
}

export const canSpell = (name) => name.split(/\s+/).every((w) => spell(w))

// one line of words. Five-row letters stand a fixed gap apart; the thin ones close up until one blank cell is left.
function setLine(words, font, gap) {
  const h = font === FIVE ? 5 : 3
  const rows = Array.from({ length: h + 1 }, () => '')
  words.forEach((word, wi) => {
    if (wi) {
      const w = Math.max(...rows.map((r) => r.length)) + (font === FIVE ? gap + 2 : 3)
      for (let r = 0; r <= h; r++) rows[r] = rows[r].padEnd(w)
    }
    spell(word).forEach(([c, mark], i) => {
      const g = font[c]
      let at = Math.max(...rows.map((r) => r.length))
      if (i) {
        at += gap
        if (font === THREE) {
          at = 0
          g.forEach((line, r) => {
            const lead = line.search(/\S/)
            if (lead >= 0) at = Math.max(at, rows[r + 1].trimEnd().length + 1 - lead)
          })
        }
      }
      if (mark) rows[0] = rows[0].padEnd(at + Math.floor((g[0].length - mark.length) / 2)) + mark
      g.forEach((line, r) => {
        const old = rows[r + 1].padEnd(at)
        let next = ''
        for (let k = 0; k < Math.max(old.length, at + line.length); k++) {
          const n = k >= at ? line[k - at] : ' '
          next += n && n !== ' ' ? n : old[k] || ' '
        }
        rows[r + 1] = next
      })
    })
  })
  const w = Math.max(...rows.map((r) => r.trimEnd().length))
  const lines = rows.map((r) => r.padEnd(w).slice(0, w))
  return lines[0].trim() ? lines : lines.slice(1)
}

const width = (rows) => Math.max(0, ...rows.map((r) => r.length))

// every way to put the words on n lines, in order
function splits(words, n) {
  if (n === 1) return [[words]]
  const out = []
  for (let i = 1; i <= words.length - n + 1; i++) for (const rest of splits(words.slice(i), n - 1)) out.push([words.slice(0, i), ...rest])
  return out
}

function tryLines(words, n, font, gap, maxW) {
  if (n > words.length || words.length > 9) return null
  let best = null
  for (const s of splits(words, n)) {
    const set = s.map((line) => {
      const rows = setLine(line, font, gap)
      const end = line[line.length - 1]
      // a hyphen left hanging at the end of a line is the first thing to go when room is short
      return width(rows) > maxW && /.-$/.test(end) ? setLine([...line.slice(0, -1), end.slice(0, -1)], font, gap) : rows
    })
    const w = Math.max(...set.map(width))
    if (w <= maxW && (!best || w < best.w)) best = { w, set }
  }
  if (!best) return null
  // a blank row between lines of blocks; the thin letters bring their own
  return best.set.flatMap((r, i) => (i && font === FIVE ? ['', ...r] : r))
}

// "Vandersteen-Kowalczyk" may break after its hyphen, and the hyphen stays behind
const pieces = (name) => name.split(/\s+/).filter(Boolean).flatMap((w) => w.split(/(?<=[^-]-)(?=[^-])/))

// The name as rows of characters no wider than maxW and, when it can be done, no taller than maxH.
export function setName(name, maxW, maxH, twoLinesFirst) {
  const words = pieces(name)
  const whole = name.split(/\s+/).filter(Boolean)
  const tries = [
    [whole, 1, FIVE, 2],
    [whole, 1, FIVE, 1],
    ...(twoLinesFirst ? [[words, 2, FIVE, 2], [words, 2, FIVE, 1]] : []),
    [whole, 1, THREE, 1],
    [whole, 2, THREE, 1],
    [words, 2, THREE, 1],
    [words, 3, THREE, 1],
    [words, 4, THREE, 1],
  ]
  for (const [w, n, font, gap] of tries) {
    const rows = tryLines(w, n, font, gap, maxW)
    if (rows && rows.length <= maxH) return rows
  }
  // the last resort: spaced capitals, a new row for a new word, broken only where a word is wider than the sheet
  const per = Math.floor((maxW + 1) / 2)
  const rows = []
  for (const word of words) {
    const caps = [...word.normalize('NFC').toUpperCase()]
    const last = rows.length - 1
    if (last >= 0 && rows[last].length + 1 + caps.length <= per) rows[last] = [...rows[last], ' ', ...caps]
    else for (let i = 0; i < caps.length; i += per) rows.push(caps.slice(i, i + per))
  }
  return rows.slice(0, maxH).map((r) => r.join(' '))
}

// Any other script: the name is drawn once in a system font and every cell is typed from how much ink falls in
// its upper and lower half. Browser only.
export function sampleName(name, maxW, maxH, cw, ch, rtl) {
  const c = document.createElement('canvas')
  const g = c.getContext('2d', { willReadFrequently: true })
  if (!g) return []
  const font = (px) => `700 ${px}px "Hiragino Sans", "Noto Sans CJK SC", "Microsoft YaHei", "Noto Sans", Arial, sans-serif`
  const words = name.split(/\s+/).filter(Boolean)
  const layouts = [[words.join(' ')], ...(words.length > 1 ? [[words.slice(0, Math.ceil(words.length / 2)).join(' '), words.slice(Math.ceil(words.length / 2)).join(' ')]] : [])]
  let best = null
  for (const lines of layouts) {
    const rowsEach = Math.min(11, Math.floor(maxH / lines.length))
    g.font = font(100)
    const m = lines.map((l) => g.measureText(l))
    const asc = Math.max(...m.map((x) => x.actualBoundingBoxAscent))
    const desc = Math.max(...m.map((x) => x.actualBoundingBoxDescent))
    const wide = Math.max(...m.map((x) => x.actualBoundingBoxLeft + x.actualBoundingBoxRight))
    const px = Math.min((rowsEach * ch * 100) / (asc + desc), (maxW * cw * 100) / wide)
    if (!best || px > best.px * 1.25) best = { lines, m, asc, desc, px }
  }
  if (!best || !Number.isFinite(best.px) || best.px < 4) return []
  const k = best.px / 100
  const lineRows = Math.ceil(((best.asc + best.desc) * k) / ch)
  const cols = Math.min(maxW, Math.ceil((Math.max(...best.m.map((x) => x.actualBoundingBoxLeft + x.actualBoundingBoxRight)) * k) / cw))
  c.width = Math.ceil(cols * cw)
  c.height = Math.ceil(lineRows * ch)
  const out = []
  for (let n = 0; n < best.lines.length; n++) {
    g.clearRect(0, 0, c.width, c.height)
    g.font = font(best.px)
    g.fillStyle = '#fff'
    const lw = (best.m[n].actualBoundingBoxLeft + best.m[n].actualBoundingBoxRight) * k
    g.textAlign = 'left'
    g.direction = 'ltr'
    g.fillText(best.lines[n], (rtl ? c.width - lw : 0) + best.m[n].actualBoundingBoxLeft * k, best.asc * k)
    const d = g.getImageData(0, 0, c.width, c.height).data
    const ink = (x0, y0, x1, y1) => {
      let s = 0
      let t = 0
      for (let y = Math.floor(y0); y < Math.min(c.height, Math.ceil(y1)); y++)
        for (let x = Math.floor(x0); x < Math.min(c.width, Math.ceil(x1)); x++) {
          s += d[(y * c.width + x) * 4 + 3]
          t += 255
        }
      return t ? s / t : 0
    }
    for (let r = 0; r < lineRows; r++) {
      let row = ''
      for (let x = 0; x < cols; x++) {
        const a = ink(x * cw, r * ch, (x + 1) * cw, (r + 0.5) * ch)
        const b = ink(x * cw, (r + 0.5) * ch, (x + 1) * cw, (r + 1) * ch)
        row += a > 0.55 && b > 0.55 ? '#' : a > 0.4 && b > 0.4 ? '%' : a > 0.45 ? '"' : b > 0.45 ? 'o' : a + b > 0.45 ? ':' : a + b > 0.2 ? '.' : ' '
      }
      out.push(row)
    }
  }
  return out
}

export const bannerWidth = width
