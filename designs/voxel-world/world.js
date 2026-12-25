// Builds the slab out of cubes. Pure data: the live scene and the flat drawing both read it.
//
// A cell is { c: paint, soil?, slot?, vein?, sign?, bonus?, find? } at whole-number places.
// The ground is y -2 to 0; everything above it is built.
import { ORES, mix, paints } from './palette'

export const N = 13 // cubes along one side of a region
const FLOOR = -2

const hash = (x, y, z) => {
  const h = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453
  return h - Math.floor(h)
}
export const key = (x, y, z) => x + 8 + (z + 8) * 128 + (y + 8) * 16384

// Where each region stands. Two rows; an odd number leaves the slab shorter in front, never a bare plot.
export function plots(n) {
  if (n === 1) return [[0, 0]]
  const cols = Math.ceil(n / 2)
  const back = Array.from({ length: cols }, (_, i) => [i, 0])
  const front = Array.from({ length: Math.floor(n / 2) }, (_, i) => [i, 1])
  // round the slab: front left, along the back, and home along the front
  return [front[0], ...back, ...front.slice(1).reverse()]
}

class Plot {
  constructor(p) {
    this.p = p
    this.cells = new Map()
    this.slots = []
    this.taken = new Set() // columns kept clear of trees and digging
  }
  set(x, y, z, c, more) {
    this.cells.set(`${x},${y},${z}`, { x, y, z, c, ...more })
  }
  get(x, y, z) {
    return this.cells.get(`${x},${y},${z}`)
  }
  box(x0, y0, z0, x1, y1, z1, c, more) {
    for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) this.set(x, y, z, typeof c === 'function' ? c(x, y, z) : c, more)
  }
  ground(top, under = this.p.earth, deep = this.p.stone) {
    this.box(0, FLOOR, 0, N - 1, 0, N - 1, (x, y, z) => (y === 0 ? (typeof top === 'function' ? top(x, z) : top) : y === -1 ? under : deep), { soil: true })
  }
  keep(x0, z0, x1 = x0, z1 = z0) {
    for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) this.taken.add(`${x},${z}`)
  }
  free(x, z) {
    return x >= 0 && z >= 0 && x < N && z < N && !this.taken.has(`${x},${z}`)
  }
  // slot k is a set of cubes left out of the landmark; boxes are the outlines drawn round them
  slot(k, cells, boxes) {
    const s = (this.slots[k] ||= { cells: [], boxes: [] })
    s.cells.push(...cells)
    s.boxes.push(...(boxes || cells.map(([x, y, z]) => [x, y, z, x, y, z])))
    cells.forEach(([x, y, z]) => this.cells.delete(`${x},${y},${z}`))
  }
  bonus(x, y, z, c, more) {
    if (!this.get(x, y, z)) this.set(x, y, z, c, { bonus: true, ...more })
  }
  // a tree of stacked plates, wide and narrow in turn
  tree(x, z, y, tall = 2) {
    const { leaf, leafHi, wood } = this.p
    this.set(x, y, z, wood)
    for (let i = 0; i < tall; i++) {
      const at = y + 1 + i * 2
      const reach = i === tall - 1 ? 0 : 1
      for (let dx = -1; dx <= 1; dx++)
        for (let dz = -1; dz <= 1; dz++) if (Math.abs(dx) + Math.abs(dz) <= 1 && this.inside(x + dx, z + dz)) this.set(x + dx, at, z + dz, leaf)
      if (reach || tall === 1) this.set(x, at + 1, z, leafHi)
    }
    this.set(x, y + tall * 2, z, leafHi)
    this.keep(x - 1, z - 1, x + 1, z + 1)
  }
  bush(x, z, y, c = this.p.leafHi) {
    this.set(x, y, z, c)
    this.keep(x, z)
  }
  inside(x, z) {
    return x >= 0 && z >= 0 && x < N && z < N
  }
  // trees and flowers wherever nothing else stands
  scatter(places, tall) {
    places.forEach(([x, z], i) => {
      for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) if (this.inside(x + dx, z + dz) && !this.free(x + dx, z + dz)) return
      this.tree(x, z, 1, tall || 2 + (i % 2))
    })
  }
  signpost(x, z, y = 1) {
    this.set(x, y, z, this.p.wood)
    this.set(x, y + 1, z, this.p.white)
    this.keep(x, z)
    this.post = [x, y + 2, z]
  }
}

function meadow(b, r, model) {
  const { p } = b
  b.ground((x, z) => (hash(x, 1, z) > 0.86 ? p.grassHi : hash(x, 2, z) > 0.9 ? p.grassLo : p.grass))
  // the signboard: wider for a longer name
  const long = Math.max(...model.name.split(/\s+/).map((w) => w.length), Math.ceil(model.name.length / 3))
  const w = long > 9 ? 13 : 11
  const x0 = Math.floor((N - w) / 2)
  const board = { x: x0, y: 3, z: 1, w, h: 6 }
  b.box(x0 + 2, 1, 1, x0 + 2, 2, 1, p.wood)
  b.box(x0 + w - 3, 1, 1, x0 + w - 3, 2, 1, p.wood)
  b.box(x0, 3, 1, x0 + w - 1, 8, 1, p.wood, { sign: true })
  b.keep(0, 0, N - 1, 2)
  b.board = board
  // a path from the front edge to the door
  for (let z = 10; z < N; z++) b.set(7, 0, z, p.earthHi, { soil: true })
  b.keep(6, 11, 8, 12)
  if (r.slots.length) {
    const [hx, hz] = [6, 5]
    b.keep(hx - 1, hz - 1, hx + 5, hz + 5)
    b.box(hx, 1, hz, hx + 4, 3, hz + 4, p.white)
    b.box(hx + 1, 1, hz + 1, hx + 3, 3, hz + 3, p.earthLo)
    b.box(hx + 1, 1, hz + 4, hx + 1, 2, hz + 4, p.wood) // door
    b.set(hx + 3, 2, hz + 4, p.waterHi)
    b.set(hx + 4, 2, hz + 2, p.waterHi)
    b.box(hx, 4, hz, hx + 4, 4, hz + 4, p.water)
    b.box(hx + 1, 5, hz + 1, hx + 3, 5, hz + 3, p.water)
    b.set(hx + 2, 6, hz + 2, p.waterLo)
    // the cubes that may be missing: in an order that leaves the first ones easiest to see
    const spots = [
      [hx + 4, 4, hz + 4, p.water],
      [hx, 4, hz + 4, p.water],
      [hx + 4, 4, hz, p.water],
      [hx + 2, 6, hz + 2, p.waterLo],
      [hx + 4, 1, hz + 4, p.white],
      [hx + 1, 1, hz + 6, p.earthHi],
    ]
    r.slots.forEach((_, k) => b.slot(k, [spots[k]]))
    b.bonus(hx + 3, 6, hz + 3, p.stoneHi)
    b.bonus(hx + 3, 7, hz + 3, p.stoneHi)
  }
  b.signpost(1, 11)
  b.scatter([[2, 5], [3, 9]], 2)
  ;[[11, 11], [12, 4], [4, 12], [0, 8], [10, 12], [5, 4]].forEach(([x, z], i) => b.free(x, z) && b.bush(x, z, 1, [p.straw, p.white, p.leafHi][i % 3]))
  ;[[0, 4], [4, 7], [12, 7], [9, 11], [2, 12], [12, 11], [0, 6]].forEach(([x, z], i) => b.free(x, z) && b.bonus(x, 1, z, [p.straw, p.white, ORES[3]][i % 3]))
  b.top = 9
}

function hill(b, r) {
  const { p } = b
  b.ground((x, z) => (hash(x, 3, z) > 0.88 ? p.grassHi : p.grass))
  const n = r.terraces
  const wide = n > 1 ? Math.min(4, Math.floor(10 / (n - 1))) : 0
  const size = (k) => (n === 1 ? 9 : 12 - wide * (n - 1 - k))
  const step = n === 1 ? 3 : n <= 3 ? 2 : 1
  const height = (k) => (n - k) * step
  // cube-cut corners keep the terraces from looking like boxes
  const reach = (x, z) => Math.max(x, z) + (Math.abs(x - z) < 1 && x > 1 ? 1 : 0)
  for (let x = 0; x < N; x++)
    for (let z = 0; z < N; z++) {
      let k = 0
      while (k < n && reach(x, z) >= size(k)) k++
      if (k === n) continue
      const top = height(k)
      for (let y = 1; y <= top; y++) {
        const layer = n - Math.ceil(y / step)
        b.set(x, y, z, y === top ? (hash(x, y, z) > 0.8 ? p.grassHi : p.grass) : layer % 2 ? p.earth : p.earthHi, { soil: true })
      }
      // the outer wall of each terrace is laid in bands of earth
      if (reach(x + 1, z) >= size(k) || reach(x, z + 1) >= size(k)) b.set(x, top, z, k % 2 ? p.earth : p.earthHi, { soil: true })
    }
  // marker stones: with few terraces, on the right arm of one and the left arm of the next
  const spot = (k, arm) => {
    if (n === 1) return arm ? [6, height(0) + 1, 3] : [3, height(0) + 1, 6]
    const d = size(k) - (wide >= 3 ? 2 : 1)
    const a = Math.max(0, Math.min(d - 1, k * 2))
    // many terraces: every marker on the right arm, near and far in turn, clear of the signboard
    if (n > 3) return [d, height(k) + 1, Math.min(d, k % 2 ? 4 : 1)]
    const side = (k + arm) % 2
    return side ? [a, height(k) + 1, d] : [d, height(k) + 1, a]
  }
  for (let k = 0; k < n; k++) {
    const [x, y, z] = spot(k, 0)
    b.set(x, y, z, p.stoneLo)
    b.keep(x, z)
  }
  r.slots.forEach((s, i) =>
    s.marks.forEach(({ terrace, arm }) => {
      const [x, y, z] = spot(terrace, arm)
      if (arm) b.set(x, y, z, p.stoneLo)
      b.keep(x, z)
      b.slot(i, [[x, y + 1, z, arm ? p.straw : p.white]])
    })
  )
  const top = height(0)
  // a pennant for a finished hill
  for (let y = 1; y <= 3; y++) b.bonus(0, top + y, 0, p.wood)
  ;[[1, 3], [2, 3]].forEach(([x, y]) => b.bonus(x, top + y, 0, p.straw))
  // rows of crops on wide treads
  if (wide >= 3)
    for (let k = 1; k < n; k++)
      for (let i = 0; i < size(k) - 1; i += 2) {
        const d = size(k - 1)
        if (b.free(d, i)) b.set(d, height(k) + 1, i, i % 4 ? p.leafHi : p.leaf)
        if (b.free(i, d) && i < d) b.set(i, height(k) + 1, d, i % 4 ? p.leafHi : p.leaf)
        b.keep(d, i)
        b.keep(i, d)
      }
  b.signpost(12, 12)
  if (n === 1) {
    // one broad terrace, with a few things growing on it
    b.tree(6, 6, top + 1, 2)
    ;[[7, 0], [2, 2], [0, 7], [8, 4]].forEach(([x, z], i) => b.free(x, z) && b.bush(x, z, top + 1, i % 2 ? p.leafHi : p.straw))
    b.scatter([[10, 10], [3, 11], [11, 4]], 2)
  }
  b.top = top + 4
}

function grove(b, r) {
  const { p } = b
  b.ground((x, z) => (hash(x, 5, z) > 0.8 ? p.grass : p.grassLo))
  const n = r.huts
  const three = [1, 5, 9]
  const layout =
    n === 1 ? [[5, 5]]
    : n === 2 ? [[7, 2], [2, 7]]
    : n === 3 ? [[1, 2], [8, 1], [6, 8]]
    : n === 4 ? [[1, 2], [8, 1], [2, 8], [9, 8]]
    : three.flatMap((z) => three.map((x) => [x, z])).slice(0, n)
  layout.forEach(([x, z], i) => {
    b.keep(x - 1, z - 1, x + 3, z + 3)
    b.box(x, 1, z, x + 2, 2, z + 2, (cx, _, cz) => (cx !== x + 1 && cz !== z + 1 ? p.wood : p.plank))
    b.set(x + 1, 1, z + 2, p.earthLo) // door
    b.set(x + 2, 2, z + 1, p.white) // window
    if (n < 7) {
      // a workbench or a woodpile beside it
      if (i % 2) b.set(x + 3, 1, z + 2, p.plank)
      else {
        b.set(x + 3, 1, z, p.wood)
        b.set(x + 3, 1, z + 1, p.earthHi)
      }
    }
  })
  r.slots.forEach((s, k) =>
    s.huts.forEach((h) => {
      const [x, z] = layout[h]
      const paint = ORES[h % ORES.length]
      const cells = []
      for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) cells.push([x + i, 3, z + j, paint])
      for (let i = 0; i < 3; i++) cells.push([x + i, 4, z + 1, mix(paint, '#ffffff', 0.18)])
      b.slot(k, cells, [[x, 3, z, x + 2, 3, z + 2], [x, 4, z + 1, x + 2, 4, z + 1]])
      b.bonus(x, 5, z + 1, p.stoneHi)
    })
  )
  b.signpost(n >= 7 ? 0 : 1, 12)
  if (r.more) {
    b.set(12, 1, 12, p.wood)
    b.box(12, 2, 11, 12, 2, 12, p.white)
    b.keep(12, 11, 12, 12)
  }
  b.scatter([[11, 6], [2, 6], [6, 6], [2, 11], [11, 11], [6, 11], [6, 2], [2, 2], [11, 2]], 0)
  ;[[4, 4], [8, 8], [4, 8], [8, 4], [12, 8], [0, 8]].forEach(([x, z], i) => b.free(x, z) && b.bush(x, z, 1, i % 2 ? p.leaf : p.leafHi))
  b.top = 6
}

function ridge(b, r) {
  const { p } = b
  b.ground((x, z) => (hash(x, 7, z) > 0.78 ? p.stoneHi : hash(x, 8, z) > 0.86 ? p.stoneLo : p.stone), p.stoneLo, p.stone)
  const crest = [4, 5, 7, 8, 7, 6, 7, 9, 9, 7, 6, 5, 3]
  const n = r.veins
  const lean = (y) => Math.floor(y / 2)
  const columns = Array.from({ length: n }, (_, k) => Math.round(((k + 0.5) * N) / n - 0.5) + 1)
  const veinAt = (x, y) => columns.findIndex((c) => x + lean(y) === c || (n <= 4 && x + lean(y) === c + 1))
  const slotOf = (k) => r.slots.findIndex((s) => s.veins.includes(k))
  const solid = (x, y, z) => z <= 5 && y >= 1 && y <= crest[x] - Math.max(0, z - 1) * 1.7
  for (let x = 0; x < N; x++)
    for (let z = 0; z <= 5; z++)
      for (let y = 1; solid(x, y, z); y++) {
        const v = veinAt(x, y)
        if (v >= 0) b.set(x, y, z, ORES[v % ORES.length], { vein: slotOf(v) })
        else b.set(x, y, z, y >= crest[x] - 1 ? p.stoneHi : hash(x, y, z) > 0.82 ? p.stoneLo : p.stone)
      }
  b.keep(0, 0, N - 1, 5)
  columns.forEach((c, k) => {
    // the missing cube lies on a step of the ridge, high and low in turn
    let y = k % 2 ? 4 : 2
    let x = Math.min(N - 1, Math.max(0, c - lean(y)))
    while (y > 1 && !solid(x, y, 0)) y--
    let z = 5
    while (z > 0 && !solid(x, y, z)) z--
    for (let up = y; up < 12; up++) b.cells.delete(`${x},${up},${z}`)
    b.slot(slotOf(k), [[x, y, z, ORES[k % ORES.length]]])
  })
  r.slots.forEach((s, i) => {
    if (!s.cairn) return
    b.box(8, 1, 9, 9, 1, 10, p.stoneLo)
    b.set(8, 2, 9, p.stoneHi)
    b.keep(7, 8, 10, 11)
    b.slot(i, [[8, 3, 9, p.stoneHi]])
  })
  // a track, and the ore that has been carried out along it
  for (let x = 1; x < N - 1; x++) if (x % 2) b.set(x, 0, 8, p.wood, { soil: true })
  for (let k = 0; k < n; k++) {
    const x = 1 + ((k * 2) % 6)
    const z = 10 + Math.floor(k / 3) * 1
    if (z < N && b.free(x, z)) b.bonus(x, 1, z, ORES[k % ORES.length])
  }
  b.set(12, 1, 11, p.stoneLo)
  b.set(12, 1, 7, p.stone)
  b.set(11, 1, 12, p.stone)
  b.keep(11, 11, 12, 12)
  b.keep(12, 7)
  b.signpost(0, 12)
  b.top = 9
}

function ring(b, r) {
  const { p } = b
  const mid = 6
  const dist = (x, z) => Math.hypot(x - mid, z - mid)
  b.ground((x, z) => (dist(x, z) < 1.6 ? p.stoneHi : dist(x, z) > 3.1 && dist(x, z) < 5.6 ? (hash(x, 9, z) > 0.8 ? p.earthHi : p.sand) : hash(x, 4, z) > 0.75 ? p.grass : p.grassHi))
  const places = [[2, 2], [6, 1], [10, 2], [11, 6], [10, 10], [6, 11], [2, 10], [1, 6]]
  const n = r.stones
  // spread what there is round the ring, starting at the back
  const chosen = Array.from({ length: n }, (_, i) => Math.round((i * 8) / n))
  places.forEach(([x, z], i) => {
    b.keep(x - 1, z - 1, x + 1, z + 1)
    const k = chosen.indexOf(i)
    const across = i === 1 || i === 5 || i % 2 === 0
    const pair = across ? [[x, z], [x + 1 < N ? x + 1 : x - 1, z]] : [[x, z], [x, z + 1]]
    if (k < 0) {
      b.set(pair[0][0], 1, pair[0][1], p.stoneLo)
      return
    }
    const tall = 3 + (k % 2)
    pair.forEach(([px, pz]) => b.box(px, 1, pz, px, tall, pz, (_, y) => (y % 2 ? p.stone : p.stoneHi)))
    const slot = r.slots.findIndex((s) => s.stones.includes(k))
    b.slot(slot, pair.map(([px, pz]) => [px, tall + 1, pz, p.white]), [[pair[0][0], tall + 1, pair[0][1], pair[1][0], tall + 1, pair[1][1]]])
  })
  // the middle stone is lit when the ring is whole
  b.set(mid, 1, mid, p.stone)
  b.keep(mid - 1, mid - 1, mid + 1, mid + 1)
  b.bonus(mid, 2, mid, p.straw, { glow: true })
  b.signpost(0, 12)
  if (b.free(12, 12)) b.bush(12, 12, 1)
  b.top = 6
}

function harbour(b, r) {
  const { p } = b
  b.ground((x, z) => (hash(x, 6, z) > 0.8 ? p.earthHi : p.sand), p.earthHi)
  const shore = (x) => (x < 5 ? 3 : x > 9 ? 5 : 4)
  for (let x = 0; x < N; x++)
    for (let z = shore(x); z < N; z++) {
      b.cells.delete(`${x},0,${z}`)
      b.set(x, -1, z, z === shore(x) || hash(x, 11, z) > 0.85 ? p.waterHi : p.water, { wave: true })
      b.set(x, -2, z, p.waterLo)
    }
  // the jetty
  for (let z = 3; z <= 11; z++) b.box(8, 0, z, 9, 0, z, z % 2 ? p.plank : p.earth)
  ;[5, 8, 11].forEach((z) => b.set(8, -1, z, p.wood) || b.set(9, -1, z, p.wood))
  b.box(9, 1, 11, 9, 4, 11, p.wood)
  b.set(9, 4, 11, p.stoneLo)
  b.keep(7, 0, 10, 12)
  r.slots.forEach((s, k) => {
    if (s.lamp) b.slot(k, [[9, 5, 11, 'lamp']])
    if (s.plank) b.slot(k, [[8, 0, 7, p.plank], [9, 0, 7, p.plank]], [[8, 0, 7, 9, 0, 7]])
  })
  // a small boat, which flies a pennant when the harbour is done
  b.box(3, 0, 7, 5, 0, 11, p.earthLo)
  b.box(3, 1, 7, 5, 1, 11, p.plank)
  b.box(4, 1, 8, 4, 1, 10, p.wood)
  b.set(4, 0, 12, p.earthLo)
  b.set(4, 1, 12, p.plank)
  b.box(4, 2, 9, 4, 6, 9, p.wood)
  for (let y = 3; y <= 5; y++) for (let z = 10; z <= 10 + Math.min(2, 5 - y); z++) b.set(4, y, z, p.white)
  b.bonus(4, 7, 9, p.straw)
  b.bonus(4, 7, 8, p.straw)
  // a boathouse and what was unloaded
  b.keep(0, 0, 4, 2)
  b.box(1, 1, 0, 4, 2, 2, (x, y) => (y === 1 ? p.white : p.stoneHi))
  b.box(1, 3, 0, 4, 3, 2, p.waterLo)
  b.box(1, 4, 1, 4, 4, 1, p.waterLo)
  b.box(2, 1, 2, 3, 1, 2, p.wood)
  b.set(11, 1, 1, p.plank)
  b.set(12, 1, 1, p.earth)
  b.set(12, 2, 1, p.plank)
  b.set(12, 1, 3, p.wood)
  b.keep(11, 0, 12, 3)
  b.signpost(1, 12, -1)
  b.box(1, -1, 12, 1, 1, 12, p.wood)
  b.set(1, 2, 12, p.white)
  b.post = [1, 3, 12]
  b.top = 7
}

const BUILD = { about: meadow, experience: hill, projects: grove, skills: ridge, education: ring, contact: harbour }

export function buildWorld(model) {
  const p = paints(model.colors)
  const where = plots(model.regions.length)
  const regions = model.regions.map((r, i) => {
    const b = new Plot(p)
    BUILD[r.id](b, r, model)
    const [cx, cz] = where[i]
    const [ox, oz] = [cx * N, cz * N]
    // hide the finds under ordinary ground, spread over the region
    const slotColumns = new Set(b.slots.flatMap((s) => s.cells.map(([x, , z]) => `${x},${z}`)))
    const topOf = (x, z) => {
      for (let y = 12; y >= -1; y--) if (b.get(x, y, z)) return b.get(x, y, z)
      return null
    }
    const spots = []
    for (let x = 1; x < N - 1; x++)
      for (let z = 1; z < N - 1; z++) {
        const top = topOf(x, z)
        if (!top?.soil || slotColumns.has(`${x},${z}`) || !b.get(x, top.y - 1, z)?.soil) continue
        // best in the open: nothing standing in front of it from the opening corner
        const hidden = [1, 2, 3, 4, 5, 6].some((d) => [[d, d], [d - 1, d], [d, d - 1]].some(([i, j]) => topOf(x + i, z + j)?.y >= top.y + d * 0.9))
        spots.push({ x, y: top.y - 1, z, rank: hash(x, 21, z) + (hidden ? 2 : 0) + (x + z < 9 ? 1 : 0) })
      }
    spots.sort((a, c) => a.rank - c.rank)
    const finds = []
    r.finds.forEach((_, f) => {
      const spot = spots.find((s) => finds.every((o) => Math.hypot(o[0] - s.x, o[2] - s.z) > 3)) || spots.find((s) => !finds.some((o) => o[0] === s.x && o[2] === s.z))
      if (!spot) return
      finds.push([spot.x, spot.y, spot.z])
      b.get(spot.x, spot.y, spot.z).find = f
    })
    const shift = ([x, y, z, ...rest]) => [x + ox, y, z + oz, ...rest]
    return {
      id: r.id,
      ox,
      oz,
      top: b.top,
      board: b.board && { ...b.board, x: b.board.x + ox, z: b.board.z + oz },
      post: shift(b.post),
      finds: finds.map(shift),
      slots: b.slots.map((s) => ({ cells: s.cells.map(shift), boxes: s.boxes.map(([x0, y0, z0, x1, y1, z1]) => [x0 + ox, y0, z0 + oz, x1 + ox, y1, z1 + oz]) })),
      cells: [...b.cells.values()].map((c) => ({ ...c, x: c.x + ox, z: c.z + oz })),
    }
  })
  return { regions, paints: p, size: [Math.max(...where.map((w) => w[0] + 1)) * N, Math.max(...where.map((w) => w[1] + 1)) * N] }
}

// How a set slot is painted. The lamp keeps the signal colour, and shines.
export const slotPaint = (c, p) => (c === 'lamp' ? p.signal : c)
