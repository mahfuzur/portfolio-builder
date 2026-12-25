// Everything woven, as small repeating pictures (SVG in a CSS url). Nothing here needs a browser, so the
// cloth is complete in the page that is sent, and a few hundred threads cost one small tile to draw.

export const CELL = 6 // one stitch: a weft thread passing over one warp thread...
export const ROW = 4 // ...and one row of weaving, in pixels

const parse = (hex) => {
  const h = hex.length === 4 ? [...hex.slice(1)].map((c) => c + c).join('') : hex.slice(1, 7)
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16))
}
const hex = (rgb) => `#${rgb.map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('')}`

export const mix = (a, b, t) => {
  const [x, y] = [parse(a), parse(b)]
  return hex(x.map((v, i) => v + (y[i] - v) * t))
}
export const dark = (c, t) => mix(c, '#1a120c', t)
export const pale = (c, t) => mix(c, '#fff8ea', t)

const light = (c) => {
  const [r, g, b] = parse(c).map((v) => (v / 255 <= 0.03928 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
const contrast = (a, b) => {
  const [x, y] = [light(a), light(b)].sort((p, q) => q - p)
  return (x + 0.05) / (y + 0.05)
}
// the more readable of two inks on a ground
export const ink = (ground, a, b) => (contrast(ground, a) >= contrast(ground, b) ? a : b)

// A steady number from a text, so the same résumé always weaves the same cloth.
export const hash = (text) => {
  let h = 2166136261
  for (const c of String(text)) h = Math.imul(h ^ c.codePointAt(0), 16777619)
  h ^= h >>> 15
  h = Math.imul(h, 2246822507)
  return (h ^ (h >>> 13)) >>> 0
}
const random = (seed) => {
  let a = hash(seed)
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export const picture = (w, h, body) =>
  `url("data:image/svg+xml,${`<svg xmlns='http://www.w3.org/2000/svg' width='${w}' height='${h}' viewBox='0 0 ${w} ${h}'>${body}</svg>`
    .replace(/#/g, '%23')
    .replace(/</g, '%3C')
    .replace(/>/g, '%3E')}")`

// Rows of short dashes, every second row set half a stitch along. grid[y][x] is a colour.
// `gap` is how dark the hollow between two stitches is.
function stitches(grid, gap) {
  const w = grid[0].length
  const paths = new Map()
  grid.forEach((row, y) =>
    row.forEach((colour, x) => {
      const at = x * CELL + (y % 2 ? CELL / 2 : 0)
      const dash = `M${at + 1.8} ${y * ROW + 2}h2.4`
      // the last stitch of an odd row runs over the edge of the picture and comes back in on the left
      const back = y % 2 && x === w - 1 ? `M${at + 1.8 - w * CELL} ${y * ROW + 2}h2.4` : ''
      paths.set(colour, (paths.get(colour) || '') + dash + back)
    })
  )
  let shapes = ''
  let under = ''
  let over = ''
  let i = 0
  for (const [colour, d] of paths) {
    const id = `s${i++}`
    shapes += `<path id='${id}' d='${d}'/>`
    under += `<use href='#${id}' stroke='${dark(colour, gap)}'/>`
    over += `<use href='#${id}' stroke='${colour}'/>`
  }
  return picture(w * CELL, grid.length * ROW, `<defs>${shapes}</defs><g stroke-width='4.4' stroke-linecap='square'>${under}</g><g stroke-width='3.1' stroke-linecap='round'>${over}</g>`)
}

// Plain weave in one colour, in three close shades so that it looks spun and not printed.
export function plain(colour, gap = 0.09) {
  const r = random(colour)
  const l = light(colour)
  const shades = [colour, colour, pale(colour, l > 0.4 ? 0.14 : l > 0.04 ? 0.03 : 0.012), dark(colour, 0.035)]
  return stitches(
    Array.from({ length: 16 }, () => {
      const lean = r() < 0.3 ? 2 : 0
      return Array.from({ length: 8 }, () => shades[(Math.floor(r() * 4) + lean) % 4])
    }),
    gap
  )
}

const mod = (a, n) => ((a % n) + n) % n
const letters = (text) => {
  const found = [...String(text).toLowerCase()].filter((c) => /[\p{L}\p{N}]/u.test(c)).map((c) => c.codePointAt(0))
  return found.length ? found : [hash(text) % 97, 5, 12]
}

// The pattern of a job. The letters of its title are read one by one as steps, up or down, and that line of
// steps is laid across the cloth and down it at once; the employer's name chooses the colours and the start.
function fromLetters(title, place, c) {
  const code = letters(title)
  const h = hash(`${place}/${title}`)
  const half = 9 + (h % 5)
  const line = [0]
  for (let i = 0; line.length < half; i++) {
    const k = code[i % code.length] + Math.floor(i / code.length)
    const step = k % 5 < 2 ? -1 : 1
    for (let n = 0; n <= k % 3 && line.length < half; n++) line.push(line[line.length - 1] + step)
  }
  const across = [...line, ...line.slice(1, -1).reverse()]
  const start = (h >>> 5) % 6
  const second = c.others[(h >>> 9) % c.others.length]
  const colours = [
    [c.main, c.main, c.main, c.wool, second, c.wool],
    [c.main, c.main, c.wool, c.wool, second, second],
    [c.main, c.main, c.main, c.wool, c.wool, c.wool],
    [second, second, c.wool, c.main, c.main, c.wool],
    [c.wool, c.wool, c.wool, c.main, second, c.main],
  ][(h >>> 13) % 5]
  return Array.from({ length: 13 }, (_, y) => across.map((v) => colours[mod(v - line[Math.abs(y - 6) % half] + start, 6)]))
}

// Projects: rings of colour around a point. The title sets how large they are and which rings are filled.
function rings(title, c) {
  const h = hash(title)
  const r = 7 + (h % 3)
  const second = c.others[(h >>> 4) % c.others.length]
  // from the middle outwards; the last colour is the ground between two rings
  const set = [
    [second, second, c.wool, c.main, c.main, c.main],
    [c.main, c.main, c.main, c.wool, second, second],
    [c.wool, c.main, c.main, second, second, c.main],
    [second, c.wool, c.wool, c.main, c.main, c.main],
    [c.main, second, second, second, c.wool, c.main],
    [c.wool, second, second, c.wool, c.main, c.main],
  ][(h >>> 8) % 6]
  const other = [set, set.map((v) => (v === c.main ? second : v === second ? c.main : v)), [c.wool, c.wool, c.main, c.main, c.wool, c.wool]][(h >>> 13) % 3]
  return Array.from({ length: 2 * r - 1 }, (_, y) =>
    Array.from({ length: 2 * r }, (_, x) => {
      const d = Math.abs(x - r) + Math.abs(y - r + 1)
      // half rings from the row's edge fill the corners
      if (d < 6) return set[d]
      return 2 * r - d < 6 ? other[2 * r - d] : c.wool
    })
  )
}

// Education: a line that turns back on itself, one stripe under another.
function peaks(title, c) {
  const h = hash(title)
  const half = 6 + (h % 4)
  const second = c.others[(h >>> 4) % c.others.length]
  const set = [
    [c.main, c.main, c.main, c.wool, second, c.wool],
    [c.main, c.main, second, second, c.wool, c.wool],
    [c.main, c.wool, c.main, c.main, second, c.main],
  ][(h >>> 8) % 3]
  return Array.from({ length: 12 }, (_, y) => Array.from({ length: 2 * half }, (_, x) => set[mod(y + Math.abs(x - half), 6)]))
}

// Notes: blocks of two or three stitches that change places from row to row.
function blocks(title, c) {
  const h = hash(title)
  const n = 3 + (h % 2)
  const second = c.others[(h >>> 4) % c.others.length]
  return Array.from({ length: 9 }, (_, y) =>
    Array.from({ length: 4 * n }, (_, x) => {
      const b = Math.floor(x / n)
      const row = Math.floor(y / 3)
      return (b + row) % 2 ? c.wool : row === 1 ? second : c.main
    })
  )
}

// Skills: plain stripes, one for each group, in the yarn that group is woven with.
const stripes = (dyes, c) => dyes.flatMap((d) => [...Array(3).fill(Array(4).fill(d)), Array(4).fill(c.wool)]).slice(0, -1)

const MOTIFS = { letters: fromLetters, rings: (t, _, c) => rings(t, c), peaks: (t, _, c) => peaks(t, c), blocks: (t, _, c) => blocks(t, c), stripes: (_, dyes, c) => stripes(dyes, c) }

const bigger = (grid, n) => grid.flatMap((row) => Array(n).fill(row.flatMap((c) => Array(n).fill(c))))
const most = (row) => {
  const n = new Map()
  for (const c of row) n.set(c, (n.get(c) || 0) + 1)
  return [...n].sort((a, b) => b[1] - a[1])[0][0]
}

// One pattern band: its picture, its size and the yarn each row is woven with.
export function band(kind, title, place, colours, { scale = 1, guard = 2, rows } = {}) {
  let grid = MOTIFS[kind](title, place, colours)
  if (rows) grid = grid.slice((grid.length - rows) >> 1).slice(0, rows)
  if (scale > 1) grid = bigger(grid, scale)
  const line = (c) => Array(grid[0].length).fill(c)
  const edge = [...Array(guard).fill(line(colours.main)), line(colours.wool)]
  const all = guard ? [...edge, ...grid, ...[...edge].reverse()] : grid
  return { src: stitches(all, 0.26), w: all[0].length * CELL, h: all.length * ROW, yarn: all.map(most) }
}

// A narrow upright band for the two sides of a project: one ring wide.
export function sideBand(title, colours, r = 4) {
  const h = hash(title)
  const second = colours.others[(h >>> 4) % colours.others.length]
  const set = [second, colours.main, colours.main, colours.wool]
  const grid = Array.from({ length: 2 * r }, (_, y) =>
    Array.from({ length: 2 * r - 1 }, (_, x) => {
      const d = Math.abs(x - r + 1) + Math.abs(y - r)
      return d < r ? set[Math.min(3, d)] : colours.wool
    })
  )
  return { src: stitches(grid, 0.2), w: (2 * r - 1) * CELL, h: 2 * r * ROW }
}

// The selvedge: where each weft thread turns round the last warp. Drawn as a shape only, so that every band
// can colour its own; two turns are never quite the same.
export function selvedge(seed) {
  const r = random(`${seed} edge`)
  let d = ''
  for (let y = 0; y < 184; y += ROW * 2) {
    const out = 1 + r() * r() * 5.6 + (y % 48 < 24 ? 0.8 : 0)
    d += `M8 ${y + 1}C${8 - out * 1.5} ${y + 0.6} ${8 - out * 1.5} ${y + 7.4} 8 ${y + 7}Z`
  }
  return picture(8, 184, `<path d='${d}M7 0h1v184h-1Z' fill='#000'/>`)
}

// Bare warp: the front threads and, a little darker, the ones behind them.
export function warp(colour, pitch) {
  const w = pitch * 2
  return picture(w, 8, `<path d='M${pitch / 2} 0v8' stroke='${colour}' stroke-width='1.15'/><path d='M${pitch * 1.5} 0v8' stroke='${dark(colour, 0.32)}' stroke-width='1.1'/>`)
}

// Cut warp ends, under the last row.
export function fringe(colour, pitch) {
  const r = random('fringe')
  const n = 40
  let a = ''
  let b = ''
  for (let i = 0; i < n; i++) {
    const x = pitch * (i + 0.5)
    const len = 22 + r() * 16
    const d = `M${x} 0q${(r() - 0.5) * 3} ${len / 2} ${(r() - 0.5) * 5} ${len}`
    if (i % 2) a += d
    else b += d
  }
  return picture(n * pitch, 42, `<g fill='none' stroke-width='1.3' stroke-linecap='round'><path d='${a}' stroke='${dark(colour, 0.3)}'/><path d='${b}' stroke='${colour}'/></g>`)
}

// Planed timber. `along` is the direction of the grain.
export function wood(along = 'x', seed = 3) {
  const f = along === 'x' ? '.006 .16' : '.16 .006'
  const [w, h] = along === 'x' ? [420, 96] : [48, 420]
  return picture(
    w,
    h,
    `<filter id='f' x='0' y='0' width='100%' height='100%'><feTurbulence type='fractalNoise' baseFrequency='${f}' numOctaves='3' seed='${seed}' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 .2  0 0 0 0 .11  0 0 0 0 .05  1.7 0 0 0 -.62'/></filter><rect width='${w}' height='${h}' filter='url(#f)'/>`
  )
}
