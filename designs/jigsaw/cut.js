// The die. Cells tile one rectangle; every stretch of line that two cells share becomes one seam
// with one knob, and both cells are cut along it, so neighbours always match and nothing else does.

export const PAD = 34 // how far a knob, or the picture under it, may reach past a cell

// small seeded random numbers, so a résumé is always cut the same way
export function dice(seed) {
  let a = seed >>> 0
  const next = () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
  next.between = (lo, hi) => lo + (hi - lo) * next()
  return next
}

const EPS = 0.5

// The curve from (0,0) to (len,0): thirteen or so points of joined cubic curves.
function curve(len, thick, rnd) {
  const bow = rnd.between(-3, 3)
  if (len < 40 || thick < 40) return [[0, 0], [len * 0.3, bow], [len * 0.7, bow], [len, 0]]
  const u = Math.min(len * 0.1, thick * 0.115, 10.4) * rnd.between(0.9, 1)
  const side = rnd() < 0.5 ? -1 : 1
  const mid = len * rnd.between(0.42, 0.58)
  const lean = u * rnd.between(-0.55, 0.55)
  const j = u * rnd.between(-0.22, 0.22)
  const fat = rnd.between(1.8, 2.25)
  return [
    [0, 0],
    [len * 0.2, bow],
    [mid + lean, side * (-u * 0.9)],
    [mid - u + j, side * u * 0.95],
    [mid - fat * u + j - lean, side * 3 * u],
    [mid + fat * u + j - lean, side * 3 * u],
    [mid + u + j, side * u * 0.95],
    [mid + lean, side * (-u * 0.9)],
    [len * 0.8, -bow],
    [len, 0],
  ]
}

const n1 = (v) => Math.round(v * 10) / 10

// cells: [{ id, x, y, w, h }]. Returns the seams, and on each cell its neighbours and its outline.
export function cut(cells, seed) {
  const rnd = dice(seed)
  const seams = []
  const sides = new Map(cells.map((c) => [c.id, { top: [], right: [], bottom: [], left: [] }]))
  for (const c of cells) c.next = []

  for (const a of cells) {
    for (const b of cells) {
      if (a === b) continue
      // b lies to the right of a
      if (Math.abs(a.x + a.w - b.x) < EPS) {
        const lo = Math.max(a.y, b.y)
        const hi = Math.min(a.y + a.h, b.y + b.h)
        if (hi - lo > EPS) {
          const pts = curve(hi - lo, Math.min(a.w, b.w), rnd).map(([t, o]) => [b.x + o, lo + t])
          const seam = { a: a.id, b: b.id, pts, at: lo }
          seams.push(seam)
          sides.get(a.id).right.push(seam)
          sides.get(b.id).left.push(seam)
          a.next.push(b.id)
          b.next.push(a.id)
        }
      }
      // b lies under a
      if (Math.abs(a.y + a.h - b.y) < EPS) {
        const lo = Math.max(a.x, b.x)
        const hi = Math.min(a.x + a.w, b.x + b.w)
        if (hi - lo > EPS) {
          const pts = curve(hi - lo, Math.min(a.h, b.h), rnd).map(([t, o]) => [lo + t, b.y + o])
          const seam = { a: a.id, b: b.id, pts, at: lo }
          seams.push(seam)
          sides.get(a.id).bottom.push(seam)
          sides.get(b.id).top.push(seam)
          a.next.push(b.id)
          b.next.push(a.id)
        }
      }
    }
  }
  for (const c of cells) c.sides = sides.get(c.id)
  return seams
}

const run = (pts, ox = 0, oy = 0) => {
  let d = ''
  for (let i = 1; i < pts.length; i += 3) d += `C${pts.slice(i, i + 3).map(([x, y]) => `${n1(x - ox)} ${n1(y - oy)}`).join(' ')}`
  return d
}

// One closed outline round a rectangle, measured from (ox, oy): along each side the given seams,
// straight where there is none.
function round(rect, sides, ox, oy) {
  const { x, y, w, h } = rect
  const p = (px, py) => `${n1(px - ox)} ${n1(py - oy)}`
  const by = (list) => [...list].sort((a, b) => a.at - b.at)
  let d = `M${p(x, y)}`
  const go = (list, back) => {
    for (const seam of back ? by(list).reverse() : by(list)) {
      const pts = back ? [...seam.pts].reverse() : seam.pts
      d += `L${p(...pts[0])}${run(pts, ox, oy)}`
    }
  }
  go(sides.top)
  d += `L${p(x + w, y)}`
  go(sides.right)
  d += `L${p(x + w, y + h)}`
  go(sides.bottom, true)
  d += `L${p(x, y + h)}`
  go(sides.left, true)
  return `${d}Z`
}

export const outline = (cell, ox = 0, oy = 0) => round(cell, cell.sides, ox, oy)

// the outline of several cells that together fill `rect`
export function outlineOf(cells, rect, ox = 0, oy = 0) {
  const inside = new Set(cells.map((c) => c.id))
  const sides = { top: [], right: [], bottom: [], left: [] }
  for (const c of cells) {
    for (const side of Object.keys(sides)) {
      sides[side].push(...c.sides[side].filter((s) => !(inside.has(s.a) && inside.has(s.b))))
    }
  }
  return round(rect, sides, ox, oy)
}

export const line = (seam, ox = 0, oy = 0) => `M${n1(seam.pts[0][0] - ox)} ${n1(seam.pts[0][1] - oy)}${run(seam.pts, ox, oy)}`
