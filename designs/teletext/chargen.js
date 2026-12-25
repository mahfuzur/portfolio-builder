// The character generator: every letter is a drawing of five dots by nine, as the
// chips in old text decoders kept them. The dots are turned into a real font in
// the visitor's browser, so the text on the page stays text.
//
// Each sheet: a line of characters, then their rows. Row 1 is the top of a capital,
// row 7 sits on the line, rows 8 and 9 hang below it.
const SHEETS = [
  ['ABCDEFGHIJKLM', `
..#.. ####. .###. ####. ##### ##### .###. #...# .###. ....# #...# #.... #...#
.#.#. #...# #...# #...# #.... #.... #...# #...# ..#.. ....# #..#. #.... ##.##
#...# #...# #.... #...# #.... #.... #.... #...# ..#.. ....# #.#.. #.... #.#.#
#...# ####. #.... #...# ####. ####. #.... ##### ..#.. ....# ##... #.... #.#.#
##### #...# #.... #...# #.... #.... #..## #...# ..#.. ....# #.#.. #.... #...#
#...# #...# #...# #...# #.... #.... #...# #...# ..#.. #...# #..#. #.... #...#
#...# ####. .###. ####. ##### #.... .#### #...# .###. .###. #...# ##### #...#`],
  ['NOPQRSTUVWXYZ', `
#...# .###. ####. .###. ####. .###. ##### #...# #...# #...# #...# #...# #####
#...# #...# #...# #...# #...# #...# ..#.. #...# #...# #...# #...# #...# ....#
##..# #...# #...# #...# #...# #.... ..#.. #...# #...# #...# .#.#. .#.#. ...#.
#.#.# #...# ####. #...# ####. .###. ..#.. #...# .#.#. #.#.# ..#.. ..#.. ..#..
#..## #...# #.... #.#.# #.#.. ....# ..#.. #...# .#.#. #.#.# .#.#. ..#.. .#...
#...# #...# #.... #..#. #..#. #...# ..#.. #...# ..#.. #.#.# #...# ..#.. #....
#...# .###. #.... .##.# #...# .###. ..#.. .###. ..#.. .#.#. #...# ..#.. #####`],
  ['0123456789', `
..#.. ..#.. .###. ##### ...#. ##### ..##. ##### .###. .###.
.#.#. .##.. #...# ....# ..##. #.... .#... ....# #...# #...#
#...# ..#.. ....# ...#. .#.#. ####. #.... ...#. #...# #...#
#...# ..#.. ..##. ..##. #..#. ....# ####. ..#.. .###. .####
#...# ..#.. .#... ....# ##### ....# #...# .#... #...# ....#
.#.#. ..#.. #.... #...# ...#. #...# #...# .#... #...# ...#.
..#.. .###. ##### .###. ...#. .###. .###. .#... .###. .##..`],
  ['abcdefghijklm', `
..... #.... ..... ....# ..... ...#. ..... #.... ..#.. ..#.. .#... .##.. .....
..... #.... ..... ....# ..... ..#.. ..... #.... ..... ..... .#... ..#.. .....
.###. ####. .#### .#### .###. ..#.. .#### ####. .##.. ..#.. .#..# ..#.. ##.#.
....# #...# #.... #...# #...# .###. #...# #...# ..#.. ..#.. .#.#. ..#.. #.#.#
.#### #...# #.... #...# ##### ..#.. #...# #...# ..#.. ..#.. .##.. ..#.. #.#.#
#...# #...# #.... #...# #.... ..#.. #...# #...# ..#.. ..#.. .#.#. ..#.. #.#.#
.#### ####. .#### .#### .###. ..#.. .#### #...# .###. ..#.. .#..# .###. #.#.#
..... ..... ..... ..... ..... ..... ....# ..... ..... ..#.. ..... ..... .....
..... ..... ..... ..... ..... ..... .###. ..... ..... .#... ..... ..... .....`],
  ['nopqrstuvwxyz', `
..... ..... ..... ..... ..... ..... ..#.. ..... ..... ..... ..... ..... .....
..... ..... ..... ..... ..... ..... ..#.. ..... ..... ..... ..... ..... .....
####. .###. ####. .#### .#.## .#### .###. #...# #...# #...# #...# #...# #####
#...# #...# #...# #...# .##.. #.... ..#.. #...# #...# #...# .#.#. #...# ...#.
#...# #...# #...# #...# .#... .###. ..#.. #...# .#.#. #.#.# ..#.. #...# ..#..
#...# #...# #...# #...# .#... ....# ..#.. #...# .#.#. #.#.# .#.#. #...# .#...
#...# .###. ####. .#### .#... ####. ...#. .#### ..#.. .#.#. #...# .#### #####
..... ..... #.... ....# ..... ..... ..... ..... ..... ..... ..... ....# .....
..... ..... #.... ....# ..... ..... ..... ..... ..... ..... ..... .###. .....`],
  ['.,:;!?\'"()[]{}', `
..... ..... ..... ..... ..#.. .###. ..#.. .#.#. ...#. .#... .###. .###. ...## ##...
..... ..... ..... ..... ..#.. #...# ..#.. .#.#. ..#.. ..#.. .#... ...#. ..#.. ..#..
..... ..... ..#.. ..#.. ..#.. ...#. ..#.. .#.#. .#... ...#. .#... ...#. ..#.. ..#..
..... ..... ..... ..... ..#.. ..#.. ..... ..... .#... ...#. .#... ...#. .#... ...#.
..... ..... ..... ..... ..#.. ..#.. ..... ..... .#... ...#. .#... ...#. ..#.. ..#..
..... ..#.. ..... ..#.. ..... ..... ..... ..... ..#.. ..#.. .#... ...#. ..#.. ..#..
..#.. ..#.. ..#.. ..#.. ..#.. ..#.. ..... ..... ...#. .#... .###. .###. ...## ##...
..... .#... ..... .#... ..... ..... ..... ..... ..... ..... ..... ..... ..... .....`],
  ['+-*/=<>&%#@$_|\\~^`', `
..... ..... ..#.. ..... ..... ...#. .#... .#... ##... .#.#. .###. ..#.. ..... ..#.. ..... ..... ..#.. .#...
..#.. ..... #.#.# ....# ..... ..#.. ..#.. #.#.. ##..# .#.#. #...# .#### ..... ..#.. #.... ..... .#.#. ..#..
..#.. ..... .###. ...#. ##### .#... ...#. #.#.. ...#. ##### #.### #.#.. ..... ..#.. .#... .#... #...# .....
##### ##### ..#.. ..#.. ..... #.... ....# .#... ..#.. .#.#. #.#.# .###. ..... ..#.. ..#.. #.#.# ..... .....
..#.. ..... .###. .#... ##### .#... ...#. #.#.# .#... ##### #.### ..#.# ..... ..#.. ...#. ...#. ..... .....
..#.. ..... #.#.# #.... ..... ..#.. ..#.. #..#. #..## .#.#. #.... ####. ..... ..#.. ....# ..... ..... .....
..... ..... ..#.. ..... ..... ...#. .#... .##.# ...## .#.#. .###. ..#.. ##### ..#.. ..... ..... ..... .....`],
  ['–—…•·×°£€©←→►■‘’“”¡¿«»', `
..... ..... ..... ..... ..... ..... .##.. ..##. ..##. .###. ..... ..... .#... ..... ..#.. ..#.. .#.#. .#.#. ..#.. ..#.. ..... .....
..... ..... ..... ..... ..... #...# #..#. .#..# .#..# #...# ..#.. ..#.. .##.. ##### .#... ..#.. .#.#. .#.#. ..... ..... ..... .....
..... ..... ..... .###. ..... .#.#. #..#. .#... ###.. #.### .#... ...#. .###. ##### .##.. .#... .#.#. .#.#. ..#.. ..#.. .#..# #..#.
##### ##### ..... .###. ..#.. ..#.. .##.. ###.. .#... #.#.. ##### ##### .#### ##### ..... ..... ..... ..... ..#.. ..#.. #..#. .#..#
..... ..... ..... .###. ..... .#.#. ..... .#... ###.. #.### .#... ...#. .###. ##### ..... ..... ..... ..... ..#.. .#... .#..# #..#.
..... ..... ..... ..... ..... #...# ..... .#... .#..# #...# ..#.. ..#.. .##.. ##### ..... ..... ..... ..... ..#.. #...# ..... .....
..... ..... #.#.# ..... ..... ..... ..... ##### ..##. .###. ..... ..... .#... ..... ..... ..... ..... ..... ..#.. .###. ..... .....`],
  ['ıȷßæøœđłÆØŒŁĐð', `
..... ..... .##.. ..... ..... ..... ...#. .##.. .#### .###. .#### .#... .###. .#.#.
..... ..... #..#. ..... ..... ..... .#### ..#.. #.#.. #...# #.#.. .#... .#..# ..#..
.##.. ..#.. #.#.. ##.#. .#### .#.#. ...#. ..#.# #.#.. #..## #.#.. .#.#. .#..# .#.#.
..#.. ..#.. #..#. ..#.# #..## #.#.# .###. ..##. ##### #.#.# #.##. .##.. ###.# ....#
..#.. ..#.. #...# .#### #.#.# #.### #..#. .##.. #.#.. ##..# #.#.. ##... .#..# .####
..#.. ..#.. #...# #.#.. ##..# #.#.. #..#. ..#.. #.#.. #...# #.#.. .#... .#..# #...#
.###. ..#.. #.##. .#.## ####. .#.## .###. .###. #.### .###. .#### .#### .###. .###.
..... ..#..
..... .#...`],
]

// marks that sit over a letter, two rows each; a letter carrying one is put together from both
const MARKS = {
  '\u0300': '.#...|..#..',
  '\u0301': '...#.|..#..',
  '\u0302': '..#..|.#.#.',
  '\u0303': '.#..#|#.##.',
  '\u0304': '.....|.###.',
  '\u0306': '.#.#.|..#..',
  '\u0307': '.....|..#..',
  '\u0308': '.....|.#.#.',
  '\u030a': '.##..|.##..',
  '\u030b': '..#.#|.#.#.',
  '\u030c': '.#.#.|..#..',
}
// and marks that hang below it
const BELOW = { '\u0327': '..#..|.##..', '\u0326': '..#..|.#...', '\u0328': '..#..|..##.', '\u0323': '.....|..#..' }

const CAP = /\p{Lu}/u

// character -> list of [row, column] dots; the cell has rows 0 to 9, and capitals carry marks above it
function drawings() {
  const out = new Map([[' ', []], ['\u00a0', []]])
  for (const [chars, sheet] of SHEETS) {
    const rows = sheet.trim().split('\n').map((r) => r.trim().split(/\s+/))
    ;[...chars].forEach((c, i) => {
      const dots = []
      rows.forEach((r, y) => [...(r[i] || '')].forEach((d, x) => d === '#' && dots.push([y + 1, x])))
      out.set(c, dots)
    })
  }
  const stamp = (mark, top) => mark.split('|').flatMap((r, y) => [...r].flatMap((d, x) => (d === '#' ? [[top + y, x]] : [])))
  // every accented Latin letter that is one plain letter and marks from the lists above
  for (let code = 0xc0; code < 0x220; code++) {
    const c = String.fromCharCode(code)
    const [base, ...marks] = c.normalize('NFD')
    if (!marks.length || !/[A-Za-z]/.test(base) || out.has(c)) continue
    if (!marks.every((m) => MARKS[m] || BELOW[m])) continue
    if (/[bdhklt]/.test(base) && marks.some((m) => MARKS[m])) continue
    const plain = base === 'i' && MARKS[marks[0]] ? 'ı' : base === 'j' && MARKS[marks[0]] ? 'ȷ' : base
    if (marks.filter((m) => MARKS[m]).length > 1) continue
    out.set(c, [...out.get(plain), ...marks.flatMap((m) => (MARKS[m] ? stamp(MARKS[m], CAP.test(base) ? -2 : 0) : stamp(BELOW[m], 8)))])
  }
  return out
}

// Dots to outlines. The grid is doubled first and the inside corners of diagonal steps are
// filled with half dots: the rounding that gave those old letters their shape.
function outline(dots) {
  const on = new Set(dots.map(([y, x]) => `${x},${y}`))
  const has = (x, y) => on.has(`${x},${y}`)
  const fine = new Set()
  for (let y = -2; y < 10; y++)
    for (let x = 0; x < 6; x++)
      for (const dy of [0, 1])
        for (const dx of [0, 1]) {
          const sx = dx ? 1 : -1
          const sy = dy ? 1 : -1
          if (has(x, y) || (has(x + sx, y) && has(x, y + sy) && !has(x + sx, y + sy))) fine.add(`${x * 2 + dx},${y * 2 + dy}`)
        }
  // walk round the edges, clockwise, with the filled side on the right
  const next = new Map()
  const edge = (a, b) => next.set(a, [...(next.get(a) || []), b])
  for (const k of fine) {
    const [x, y] = k.split(',').map(Number)
    if (!fine.has(`${x},${y - 1}`)) edge(`${x},${y}`, `${x + 1},${y}`)
    if (!fine.has(`${x + 1},${y}`)) edge(`${x + 1},${y}`, `${x + 1},${y + 1}`)
    if (!fine.has(`${x},${y + 1}`)) edge(`${x + 1},${y + 1}`, `${x},${y + 1}`)
    if (!fine.has(`${x - 1},${y}`)) edge(`${x},${y + 1}`, `${x},${y}`)
  }
  const contours = []
  while (next.size) {
    const start = next.keys().next().value
    const pts = []
    let at = start
    do {
      const [x, y] = at.split(',').map(Number)
      pts.push([x, y])
      const ways = next.get(at)
      const to = ways.pop()
      if (!ways.length) next.delete(at)
      at = to
    } while (at !== start)
    // points in the middle of a straight edge say nothing
    contours.push(
      pts.filter(([x, y], i) => {
        const [px, py] = pts[(i + pts.length - 1) % pts.length]
        const [nx, ny] = pts[(i + 1) % pts.length]
        return (x - px) * (ny - y) !== (y - py) * (nx - x)
      })
    )
  }
  // half dots to font units: 50 each, half a dot in from the left, the line at row 8
  return contours.map((c) => c.map(([x, y]) => [x * 50 + 50, 800 - y * 50]))
}

const bytes = (...parts) => {
  const out = []
  for (const [size, ...values] of parts) for (const v of values) for (let s = size - 8; s >= 0; s -= 8) out.push(Math.floor(v / 2 ** s) & 255)
  return out
}
const u16 = (...v) => [16, ...v.map((n) => n & 0xffff)]
const u32 = (...v) => [32, ...v]
const ascii = (t) => [8, ...[...t].map((c) => c.charCodeAt(0))]

// A small TrueType file, one table after another.
export function buildFont() {
  const set = [...drawings()].sort((a, b) => a[0].codePointAt(0) - b[0].codePointAt(0))
  const notdef = [[1, 0], [1, 1], [1, 2], [1, 3], [1, 4], [7, 0], [7, 1], [7, 2], [7, 3], [7, 4], [2, 0], [3, 0], [4, 0], [5, 0], [6, 0], [2, 4], [3, 4], [4, 4], [5, 4], [6, 4]]
  const shapes = [notdef, ...set.map(([, d]) => d)].map(outline)
  const count = shapes.length

  const glyf = []
  const loca = []
  const lsb = []
  let [maxPoints, maxContours, yMin, yMax] = [0, 0, 0, 0]
  for (const contours of shapes) {
    loca.push(glyf.length)
    const pts = contours.flat()
    if (!pts.length) {
      lsb.push(0)
      continue
    }
    const xs = pts.map((p) => p[0])
    const ys = pts.map((p) => p[1])
    const box = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]
    lsb.push(box[0])
    yMin = Math.min(yMin, box[1])
    yMax = Math.max(yMax, box[3])
    maxPoints = Math.max(maxPoints, pts.length)
    maxContours = Math.max(maxContours, contours.length)
    let end = -1
    const ends = contours.map((c) => (end += c.length))
    const deltas = (axis) => pts.map((p, i) => p[axis] - (i ? pts[i - 1][axis] : 0))
    for (const b of bytes(u16(contours.length, ...box, ...ends, 0), [8, ...pts.map(() => 1)], u16(...deltas(0), ...deltas(1)))) glyf.push(b)
    while (glyf.length % 4) glyf.push(0)
  }
  loca.push(glyf.length)

  // one run of codes per stretch of neighbours
  const codes = set.map(([c]) => c.codePointAt(0))
  const runs = []
  codes.forEach((c, i) => {
    const last = runs[runs.length - 1]
    if (last && c === last.end + 1) last.end = c
    else runs.push({ start: c, end: c, glyph: i + 1 })
  })
  runs.push({ start: 0xffff, end: 0xffff, glyph: 0x10000 })
  const n = runs.length
  const log = Math.floor(Math.log2(n))
  const cmap = bytes(
    u16(0, 1, 3, 1),
    u32(12),
    u16(4, 16 + n * 8, 0, n * 2, 2 * 2 ** log, log, 2 * n - 2 * 2 ** log),
    u16(...runs.map((r) => r.end), 0, ...runs.map((r) => r.start), ...runs.map((r) => r.glyph - r.start), ...runs.map(() => 0))
  )

  const names = [[1, 'Forty Column'], [2, 'Regular'], [3, 'Forty Column Regular'], [4, 'Forty Column Regular'], [5, 'Version 1.0'], [6, 'FortyColumn-Regular']]
  let at = 0
  const name = bytes(
    u16(0, names.length, 6 + names.length * 12),
    ...names.map(([id, t]) => {
      const rec = u16(3, 1, 0x409, id, t.length * 2, at)
      at += t.length * 2
      return rec
    }),
    ...names.map(([, t]) => u16(...[...t].map((c) => c.charCodeAt(0))))
  )

  const tables = {
    'OS/2': bytes(
      u16(4, 600, 400, 5, 0, 650, 600, 0, 75, 650, 600, 0, 350, 50, 300, 0),
      [8, 2, 0, 5, 9, 0, 0, 0, 0, 0, 0],
      u32(7, 0, 0, 0),
      ascii('PBTX'),
      u16(0xc0, 32, 0xffff, 800, -200, 0, 800, 200),
      u32(1, 0),
      u16(500, 700, 0, 32, 1)
    ),
    cmap,
    glyf,
    head: bytes(u32(0x10000, 0x10000, 0, 0x5f0f3cf5), u16(3, 1000), u32(0, 0, 0, 0), u16(50, yMin, 550, yMax, 0, 8, 2, 1, 0)),
    hhea: bytes(u32(0x10000), u16(800, -200, 0, 600, 0, 0, 550, 1, 0, 0, 0, 0, 0, 0, 0, count)),
    hmtx: bytes(u16(...lsb.flatMap((l) => [600, l]))),
    loca: bytes(u32(...loca)),
    maxp: bytes(u32(0x10000), u16(count, maxPoints, maxContours, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0)),
    name,
    post: bytes(u32(0x30000, 0), u16(-100, 50), u32(1, 0, 0, 0, 0)),
  }

  const tags = Object.keys(tables)
  const power = Math.floor(Math.log2(tags.length))
  let offset = 12 + tags.length * 16
  const directory = []
  const body = []
  for (const tag of tags) {
    const t = tables[tag]
    const length = t.length
    while (t.length % 4) t.push(0)
    let sum = 0
    for (let i = 0; i < t.length; i += 4) sum = (sum + t[i] * 0x1000000 + (t[i + 1] << 16) + (t[i + 2] << 8) + t[i + 3]) % 0x100000000
    directory.push(ascii(tag), u32(sum, offset, length))
    offset += t.length
    body.push(t)
  }
  const file = [bytes(u32(0x10000), u16(tags.length, 16 * 2 ** power, power, tags.length * 16 - 16 * 2 ** power), ...directory), ...body]
  const out = new Uint8Array(offset)
  let to = 0
  for (const part of file) {
    out.set(part, to)
    to += part.length
  }
  return out.buffer
}
