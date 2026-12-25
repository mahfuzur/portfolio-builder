// The icons, each drawn here point by point on a sheet of 32 by 32.
import { Bits } from './bits'
import { token } from './solids'

const sheet = () => new Bits(32, 32)

// a page with its corner turned down
function page(b = sheet()) {
  b.box(5, 1, 22, 30)
  b.fill(20, 1, 7, 7, 0)
  b.line(20, 1, 26, 7)
  b.line(20, 1, 20, 7)
  b.line(20, 7, 26, 7)
  b.set(21, 3, 2).set(21, 4, 2).set(22, 4, 2).set(21, 5, 2).set(22, 5, 2).set(23, 5, 2)
  for (let i = 0; i < 5; i++) for (let j = 0; j <= i; j++) if (b.get(21 + j, 2 + i) === 0) b.set(21 + j, 2 + i, 2)
  return b
}
const lines = (b, x, y, widths, gap = 3) => {
  widths.forEach((w, i) => b.fill(x, y + i * gap, w, 1))
  return b
}

function folder(emblem, open) {
  const b = sheet()
  b.box(2, 5, 12, 6)
  b.box(1, 8, 30, 20)
  b.fill(3, 8, 10, 1, 2)
  b.fill(2, 28, 30, 1)
  b.fill(31, 10, 1, 19)
  if (open) b.tone(2, 9, 28, 18, 0.5).fill(7, 10, 18, 16, 2)
  return b.put(emblem, 16 - (emblem.w >> 1), 18 - (emblem.h >> 1))
}

const BRIEFCASE = new Bits(14, 12).rows(0, 0, [
  '.....####.....',
  '....#....#....',
  '##############',
  '#oooooooooooo#',
  '#oooooooooooo#',
  '#oooooooooooo#',
  '######oo######',
  '#ooooo##ooooo#',
  '#oooooooooooo#',
  '#oooooooooooo#',
  '#oooooooooooo#',
  '##############',
])

const BUST = new Bits(12, 11).rows(0, 0, [
  '....####....',
  '...######...',
  '...######...',
  '...######...',
  '....####....',
  '.....##.....',
  '..########..',
  '.##########.',
  '############',
  '############',
  '############',
])

const TICK = ['....#', '...##', '#.##.', '###..', '.#...']

function rosette(b, x, y) {
  b.fill(x - 3, y + 2, 3, 7).fill(x + 1, y + 2, 3, 7)
  b.set(x - 2, y + 8, 2).set(x + 2, y + 8, 2)
  b.disc(x, y, 4.3).disc(x, y, 2.6, 2).disc(x, y, 1)
  return b
}

export const DRAW = {
  experience: (open) => folder(BRIEFCASE, open),
  projects: (open) => folder(token(1, 14), open),
  about: () => lines(page().put(BUST, 8, 8), 8, 21, [16, 16, 10]),
  skills: () => {
    const b = page()
    for (const y of [10, 17, 24]) {
      b.box(8, y - 1, 5, 5)
      b.rows(9, y - 3, TICK)
      lines(b, 16, y, [8, 5], 2)
    }
    return b
  },
  education: () => {
    const b = sheet()
    b.box(1, 4, 30, 23).box(3, 6, 26, 19)
    for (const [x, y] of [[3, 6], [26, 6], [3, 22], [26, 22]]) b.fill(x, y, 3, 3)
    lines(b, 9, 10, [14])
    lines(b, 7, 13, [18])
    lines(b, 7, 16, [10])
    lines(b, 7, 19, [8])
    return rosette(b, 23, 20)
  },
  contact: () => {
    const b = sheet()
    b.box(1, 6, 30, 20).fill(2, 26, 30, 1).fill(31, 8, 1, 19)
    b.box(4, 9, 12, 14)
    b.tone(5, 10, 10, 12, 0.75)
    b.put(BUST, 4, 12)
    return lines(b, 18, 11, [10, 7, 9, 6])
  },
  printer: () => {
    const b = sheet()
    b.box(8, 1, 16, 13)
    lines(b, 10, 4, [11, 8, 11])
    b.box(2, 12, 28, 12).box(4, 24, 24, 4)
    b.fill(6, 14, 20, 2)
    b.tone(3, 18, 26, 5, 0.75)
    b.box(21, 18, 6, 3).box(5, 18, 3, 3)
    b.fill(2, 28, 28, 2)
    b.box(7, 22, 18, 8)
    return lines(b, 9, 25, [14, 9], 2)
  },
  bin: (full) => {
    const b = sheet()
    if (full) {
      b.disc(12, 8, 5).disc(12, 8, 4, 2).disc(20, 7, 5).disc(20, 7, 4, 2)
      b.line(10, 6, 13, 9).line(13, 9, 11, 11).line(18, 5, 21, 8).line(21, 8, 23, 5)
    }
    for (let y = 9; y < 30; y++) {
      const s = Math.floor((y - 9) / 7)
      b.fill(5 + s, y, 22 - 2 * s, 1, 2).set(5 + s, y).set(26 - s, y)
    }
    // woven sides
    for (let y = 13; y < 28; y++)
      for (let x = 7 + Math.floor((y - 9) / 7); x < 25 - Math.floor((y - 9) / 7); x++) if ((x + y) % 4 === 0 || (x - y + 64) % 4 === 0) b.set(x, y)
    b.box(3, 9, 26, 3)
    return b.fill(8, 29, 16, 2)
  },
  job: () => {
    const b = page()
    b.fill(8, 5, 9, 3)
    return lines(b, 8, 11, [16, 14, 16, 0, 16, 9])
  },
  project: (shape) => lines(page().put(token(shape, 16), 8, 8), 8, 26, [16, 11], 2),
  side: (shape) => {
    const b = page()
    b.tone(6, 2, 4, 28, 0.5)
    return lines(b.put(token(shape, 14), 12, 9), 12, 26, [12, 7], 2)
  },
}

// The set of folder, page and card seen as SVG paths, drawn once each.
const seen = new Map()
export function iconPaths(kind, variant) {
  const key = `${kind}/${variant ?? ''}`
  if (!seen.has(key)) {
    const b = DRAW[kind](variant)
    seen.set(key, { ink: b.path(1), paper: b.path(2) })
  }
  return seen.get(key)
}

const marks = new Map()
export function tokenPaths(shape, size = 14) {
  const key = `${shape}/${size}`
  if (!marks.has(key)) {
    const b = token(shape, size)
    marks.set(key, { ink: b.path(1), paper: b.path(2) })
  }
  return marks.get(key)
}
