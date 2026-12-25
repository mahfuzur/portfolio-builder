// The inside of each chamber: how large it is, what stands in it and where its lettering goes.
// `wall` is the side its door is on: top, bottom, left or right. Sizes are in squares; furniture
// and lettering are in pixels from the chamber's corner, 40 to a square.
import { capitals, even, longestWord, widthOf, wrap } from './lettering'
import { arm, barrel, bench, chest, lectern, rack, shelf, stairDown, table, thing, tuft, well } from './things'

export const U = 40
const clamp = (v, a, b) => Math.min(b, Math.max(a, v))
const LINE = 1.16
const SQ = ['sq', 0]

// number, name and years, one under the other
function block(c, w, { size = 17, most = 4, sub = '' } = {}) {
  const room = w * U - 22
  const lines = even(capitals(c.title), size, room, most)
  const small = sub ? even(capitals(sub), 13, room, 2) : []
  const h = 25 + lines.length * size * LINE + (small.length ? 3 + small.length * 15 : 0) + (c.when ? 17 : 0)
  const put = (cx, top) => {
    let y = top + 18
    const out = [{ x: cx, y, text: String(c.no), size: 21, face: 'mono', number: true }]
    y += 5
    for (const t of lines) out.push({ x: cx, y: (y += size * LINE), text: t, size, face: 'hand' })
    if (small.length) y += 3
    for (const t of small) out.push({ x: cx, y: (y += 15), text: t, size: 13, face: 'hand' })
    if (c.when) out.push({ x: cx, y: y + 17, text: c.when, size: 14, face: 'mono' })
    return out
  }
  return { h, put }
}

// a chamber is a strip of furniture, its lettering, and a free row or column by the door
function stack(wall, top, words, foot = 0.2) {
  const free = wall === 'top' ? 1 : 0
  const h = Math.ceil((top * U + words + foot * U) / U) + (wall === 'top' || wall === 'bottom' ? 1 : 0)
  return { h, y0: free * U, spare: h * U - (wall === 'top' || wall === 'bottom' ? U : 0) - top * U - words }
}

const DESIGNS = {
  entrance(c) {
    // the name first: as large as twelve squares allow, on as few lines as look right
    const name = capitals(c.name)
    const most = 12 * U - 44
    let best
    for (const size of [46, 42, 38, 34, 30, 26, 22]) {
      const lines = wrap(name, size, most)
      const whole = longestWord(name, size) <= most
      const score = size - (lines.length - 1) * 7 - (whole ? 0 : 30) - Math.max(0, lines.length - 3) * 20
      if (!best || score > best.score) best = { size, lines, score }
    }
    const wide = Math.max(...best.lines.map((t) => widthOf(t, best.size)))
    const w = clamp(Math.ceil((wide + 44) / U), 8, 12)
    const texts = []
    let y = 16
    for (const t of best.lines) texts.push({ x: (w * U) / 2, y: (y += best.size * 1.08), text: t, size: best.size, face: 'hand', name: true })
    y += best.lines.length > 1 ? 12 : 6
    c.lines.forEach((t, i) => {
      const title = i === 0 && c.lines.length > 1
      const size = title ? 19 : 17
      if (i) y += 7
      for (const l of even(capitals(t), size, w * U - 48, title ? 2 : 7)) texts.push({ x: (w * U) / 2, y: (y += size * 1.22), text: l, size, face: 'hand' })
    })
    const h = Math.max(4, Math.ceil((y + 14) / U) + 1)
    const slack = (h - 1) * U - y - 8
    texts.forEach((t) => (t.y += Math.max(0, slack * 0.45)))
    texts.push({ x: 20, y: h * U - 13, text: String(c.no), size: 21, face: 'mono', number: true })
    return {
      w,
      h,
      corners: [['cut', 0.8], ['cut', 0.8], SQ, SQ],
      doorRow: h - 1,
      texts,
      furn: [bench((w * U) / 2 - 34, h * U - 15, 68, 10)],
    }
  },

  library(c, wall, rnd) {
    const n = Math.min(c.count, 5)
    const w = clamp(Math.max(5, n * 1.7 + 1.4), 5, 10) | 0
    const words = block(c, w, { sub: c.sub })
    const { h, spare } = stack(wall, 2, words.h)
    const up = wall !== 'top' // shelves on the wall away from the door
    const W = w * U
    const H = h * U
    const furn = [shelf(U, up ? 5 : H - 19, W - U * 2, 14, rnd), shelf(U, up ? 23 : H - 37, W - U * 2, 14, rnd)]
    const ly = up ? 62 : H - 62
    for (let i = 0; i < n; i++) furn.push(lectern(W / 2 + (i - (n - 1) / 2) * Math.min(66, (W - 50) / n), ly))
    const y = up ? 2 * U + spare * 0.4 : U + spare * 0.4
    const far = ['cut', 0.9]
    return { w, h, corners: up ? [far, far, SQ, SQ] : [SQ, SQ, far, far], texts: words.put(W / 2, y), furn }
  },

  workshop(c, wall) {
    const racks = c.racks.slice(0, 12)
    const n = racks.length
    const k = n > 3 ? Math.ceil(n / 2) : n
    const w = Math.max(6, n > 3 ? 3 * k + 1 : 3 * k)
    const W = w * U
    const words = block(c, Math.min(w, 9))
    const near = n > k
    const h = Math.max(5, Math.ceil((78 + words.h + (near ? 82 : 6)) / U) + (near ? 0 : 1))
    const H = h * U
    const j = Math.floor((n - k) / 2)
    const doorCol = near ? 3 * j : Math.floor(w / 2)
    const furn = []
    const texts = []
    const far = wall === 'bottom'
    racks.forEach((r, i) => {
      const back = i < k
      const slot = back ? i : i - k
      const pad = (W - k * 3 * U) / 2
      const x = back ? pad + slot * 3 * U : slot * 3 * U + (slot >= j ? U : 0)
      const top = back === far
      const y = top ? 9 : H - 9
      furn.push(rack(x + 13, y, 3 * U - 26, top ? 1 : -1, r.pegs))
      const lines = wrap(capitals(r.name), 14, 3 * U - 14, 2)
      lines.forEach((t, q) => texts.push({ x: x + 1.5 * U, y: top ? 53 + q * 16 : H - 41 - (lines.length - 1 - q) * 16, text: t, size: 14, face: 'hand' }))
    })
    const a = near ? 78 : far ? 78 : U
    const b = near ? H - 78 : far ? H - U : H - 78
    texts.push(...words.put(W / 2, a + (b - a - words.h) / 2))
    // the bench in the middle, where the lettering leaves room for it
    if (w >= 9) for (const s of [0, 1]) furn.push(table(s ? W - 88 : 26, (a + b) / 2 - 16, 62, 26))
    return { w, h, corners: [SQ, SQ, SQ, SQ], doorCol, texts, furn }
  },

  job(c, wall, rnd) {
    // between three and six squares across, by how much there is to say
    const w = clamp(Math.max(3 + Math.round(c.words / 14), Math.ceil((longestWord(capitals(c.title), 17) + 22) / U)), 3, 6)
    const words = block(c, w)
    const { h, spare } = stack(wall, 1, words.h, 0.1)
    const W = w * U
    const H = h * U
    const up = wall !== 'top'
    const y = up ? 8 : H - 8
    const at = (y2, deep) => (up ? y2 : y2 - deep)
    const furn = []
    const kit = Math.floor(rnd() * 3)
    const far = kit === 0 && w > 4 ? ['round', 1.2] : kit === 1 && w > 4 ? ['cut', 0.7] : SQ
    if (far !== SQ) furn.push(table(W / 2 - 48, at(y, 24) - (up ? 0 : 8), 96, 20)) // nothing in a corner that is cut off
    else if (w <= 3) furn.push(kit === 0 ? table(W / 2 - 26, at(y, 19) - (up ? 0 : 6), 52, 17) : kit === 1 ? shelf(18, at(y - (up ? 4 : -4), 14), W - 36, 14, rnd) : chest(W / 2 - 18, at(y, 24), 36, 24))
    else if (w === 4) furn.push(shelf(14, at(y - (up ? 4 : -4), 14), 74, 14, rnd), chest(W - 48, at(y, 22), 34, 22))
    else {
      furn.push(table(W / 2 - 36, at(y, 24) - (up ? 0 : 8), 72, 20), chest(18, at(y, 22), 32, 22), bench(W - 62, at(y, 12), 44, 10))
    }
    return { w, h, corners: up ? [far, far, SQ, SQ] : [SQ, SQ, far, far], texts: words.put(W / 2, U + spare * 0.5), furn }
  },

  project(c, wall) {
    const title = capitals(c.title)
    const w = clamp(Math.max(4, Math.ceil((longestWord(title, 16) + 22) / U), title.length > 34 ? 6 : title.length > 20 ? 5 : 4), 4, 6)
    const words = block(c, w, { size: 16 })
    const { h, spare } = stack(wall, 1.9, words.h, 0.1)
    const W = w * U
    const y = wall === 'top' ? U : 0
    const cut = [['cut', 0.8], ['round', 1], SQ][c.object % 3]
    return {
      w,
      h,
      corners: [cut, cut, cut, cut],
      doorRow: 1,
      texts: words.put(W / 2, y + 1.9 * U + spare * 0.3),
      furn: [thing(c.object, W / 2 - 34, y + 7, 68)],
    }
  },

  gallery(c, wall) {
    const names = c.plinths.slice(0, 24)
    const n = names.length
    const k = n <= 6 ? n : Math.ceil(n / Math.ceil(n / 6))
    const rows = Math.ceil(n / k)
    const w = Math.max(6, k * 3)
    const words = block(c, Math.min(w, 9))
    const title = Math.ceil(words.h / U + 0.1)
    const h = rows * 3 + title + 1
    const W = w * U
    const top = wall === 'top' ? U * (1 + title) : 0
    const furn = []
    const texts = []
    names.forEach((t, i) => {
      const r = Math.floor(i / k)
      const inRow = r === rows - 1 ? n - r * k : k
      const x = (W - inRow * 3 * U) / 2 + (i % k) * 3 * U
      const y = top + r * 3 * U
      furn.push(thing(i + 3, x + 30, y + 10, 60))
      furn.push([[[x + 26, y + 70], [x + 94, y + 70]]])
      wrap(capitals(t), 13, 3 * U - 18, 2).forEach((l, q) => texts.push({ x: x + 1.5 * U, y: y + 86 + q * 15, text: l, size: 13, face: 'hand' }))
    })
    texts.push(...words.put(W / 2, wall === 'top' ? U + (title * U - words.h) / 2 : rows * 3 * U + (title * U - words.h) / 2))
    return { w, h, corners: [SQ, SQ, SQ, SQ], texts, furn }
  },

  cellars(c, wall) {
    const w = 6
    const words = block(c, w)
    const { h, spare } = stack(wall, 2, words.h, 0.1)
    const up = wall !== 'top'
    const y = up ? 6 : h * U - 72
    const far = ['round', 1.6]
    return {
      w,
      h,
      corners: up ? [far, far, SQ, SQ] : [SQ, SQ, far, far],
      texts: words.put((w * U) / 2, (up ? 2 : 1) * U + spare * 0.4),
      furn: [stairDown(w * 20 - 26, y, 52, 64, 7), barrel(50, y + 32, 13), barrel(w * U - 52, y + 24, 13), barrel(w * U - 38, y + 50, 10)],
    }
  },

  court(c, wall) {
    const words = block(c, 5)
    const w = 7
    const H = 7 * U
    const y = wall === 'top' ? 92 : 68
    const round = ['round', 3.5]
    return {
      w,
      h: 7,
      corners: [round, round, round, round],
      doorCol: 3,
      doorRow: 3,
      sideRow: 3,
      texts: words.put(W7 / 2, y + 34),
      furn: [well(W7 / 2, y, 27), tuft(66, 104), tuft(W7 - 62, 96), tuft(74, H - 58), tuft(W7 - 70, H - 66)],
    }
  },

  gate(c, wall) {
    // open ground past the last wall, with a signpost
    const arms = c.arms.slice(0, 5).map((t) => wrap(capitals(t), 14, 104, 1)[0])
    const reach = Math.max(70, ...arms.map((t) => widthOf(t, 14) + 26))
    const w = clamp(Math.ceil((reach * 2 + 60) / U), 6, 8)
    const W = w * U
    const words = block(c, w)
    const post = Math.max(70, arms.length * 27 + 34)
    const h = Math.ceil((words.h + post + 22) / U) + 1
    const y = (wall === 'top' ? U : 0) + 18
    const foot = y + post
    const furn = [[[[W / 2 - 3.5, y], [W / 2 - 3.5, foot]], [[W / 2 + 3.5, foot], [W / 2 + 3.5, y], [W / 2 - 3.5, y]]], tuft(W / 2 - 15, foot + 2, 0.8), tuft(W / 2 + 17, foot + 3, 0.7)]
    const texts = []
    arms.forEach((t, i) => {
      const way = i % 2 ? -1 : 1
      const long = widthOf(t, 14) + 26
      furn.push([arm(W / 2, y + 8 + i * 27, long, 21, way)])
      texts.push({ x: W / 2 + way * (long / 2 + 1), y: y + 23.5 + i * 27, text: t, size: 14, face: 'hand' })
    })
    for (const [tx, ty] of [[24, 40], [W - 26, 34], [30, h * U - 70], [W - 34, h * U - 88]]) furn.push(tuft(tx, ty))
    texts.push(...words.put(W / 2, foot + 6))
    return { w, h, corners: [SQ, SQ, SQ, SQ], open: true, doorRow: h - 1, texts, furn }
  },
}
const W7 = 7 * U

export function design(c, wall, rnd) {
  const d = DESIGNS[c.kind](c, wall, rnd)
  // the squares a door may open from: never a cut corner
  const [tl, tr, br, bl] = d.corners.map(([, r]) => Math.ceil(r))
  const cols = wall === 'top' ? [tl, d.w - 1 - tr] : [bl, d.w - 1 - br]
  const mid = d.doorCol ?? Math.floor(d.w / 2)
  d.doorCols = d.doorCol !== undefined ? [d.doorCol] : Array.from({ length: cols[1] - cols[0] + 1 }, (_, i) => cols[0] + i).sort((a, b) => Math.abs(a - mid) - Math.abs(b - mid))
  d.sideRows = d.sideRow !== undefined ? [d.sideRow, d.sideRow] : [Math.max(tl, tr, 0), d.h - 1 - Math.max(bl, br, 0)]
  return d
}
