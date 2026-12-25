// Lays the chambers out on the squares, always the same way for the same person.
//
// The entrance comes first and the main corridor leaves it. Each chamber on the corridor is put at
// the nearest free place, above or below in turn, with its side rooms opening off it. When a row is
// full the corridor drops down the edge of the sheet and doubles back, and the sheet grows with it.
import { chance } from './pen'
import { design } from './rooms'

const RUN = 44 // squares the plan may take across a sheet of 48
const SHEET = { w: 48, h: 36 }
const key = (x, y) => `${x},${y}`
const BACK = { top: 'bottom', bottom: 'top', left: 'right', right: 'left' }

export function layOut(stems, seed, rtl) {
  const rnd = chance(`${seed}/plan`)
  const taken = new Map() // square -> what is there
  const rooms = []
  const halls = [] // corridor squares, in the order they are walked
  const openings = [] // { x, y, wall, room, door }: a gap in the wall of a room, seen from inside

  const free = (x, y) => !taken.has(key(x, y))
  const dig = (x, y) => {
    if (!free(x, y)) return
    taken.set(key(x, y), 'hall')
    halls.push([x, y])
  }
  const settle = (r) => {
    for (let x = r.x; x < r.x + r.w; x++) for (let y = r.y; y < r.y + r.h; y++) taken.set(key(x, y), r)
    rooms.push(r)
  }
  // is there rock all round? `own` are squares about to be dug for the same chamber
  const clear = (r, own, edge) => {
    if (r.x < edge[0] || r.x + r.w - 1 > edge[1]) return false
    for (let x = r.x - 1; x <= r.x + r.w; x++) for (let y = r.y - 1; y <= r.y + r.h; y++) if (!free(x, y) && !own.has(key(x, y))) return false
    return true
  }
  const apart = (a, b) => a.x > b.x + b.w || b.x > a.x + a.w || a.y > b.y + b.h || b.y > a.y + a.h
  const memo = new Map()
  const inside = (c, wall) => {
    const k = `${c.no}/${wall}`
    if (!memo.has(k)) memo.set(k, design(c, wall, chance(`${seed}/${c.no}`)))
    return memo.get(k)
  }

  /* ---------- a chamber beside the corridor, with its side rooms ---------- */

  // where the side rooms may stand: past the chamber, ahead of it or behind it
  const WAYS = { 0: [[]], 1: [['past'], ['ahead'], ['behind']], 2: [['behind', 'ahead'], ['past', 'ahead'], ['behind', 'past']], 3: [['behind', 'past', 'ahead']] }

  function sideRoom(c, way, host, side, dir, far = 1) {
    if (way === 'past') {
      const wall = side < 0 ? 'bottom' : 'top'
      const d = inside(c, wall)
      const col = host.d.doorCols[0]
      const mine = d.doorCols[0]
      const x = host.x + col - mine
      const y = side < 0 ? host.y - far - d.h : host.y + host.h + far
      const edge = side < 0 ? host.y : host.y + host.h - 1
      const halls = Array.from({ length: far }, (_, i) => [host.x + col, edge + side * (i + 1)])
      return { room: { c, d, wall, x, y, w: d.w, h: d.h }, halls, at: [host.x + col, edge + side * (far + 1)], from: [host.x + col, edge], wall, hostWall: BACK[wall] }
    }
    const right = (way === 'ahead') === dir > 0
    const wall = right ? 'left' : 'right'
    const d = inside(c, wall)
    const row = d.doorRow ?? 1
    const [low, high] = host.d.sideRows
    // never nearer to the corridor than the chamber it opens off
    let y = side < 0 ? Math.min(host.y + high - row, host.y + host.h - d.h) : Math.max(host.y + low - row, host.y)
    if (host.c.kind === 'court') y = host.y + low - row
    const at = y + row
    if (at < host.y + low || at > host.y + high) return null
    const x = right ? host.x + host.w + 1 : host.x - 1 - d.w
    const hall = [right ? host.x + host.w : host.x - 1, at]
    const step = right ? 1 : -1
    return { room: { c, d, wall, x, y, w: d.w, h: d.h }, halls: [hall], at: [hall[0] + step, at], from: [hall[0] - step, at], wall, hostWall: BACK[wall] }
  }

  function attempt(c, doorX, y0, side, reach, col, ways, dir, edge) {
    const wall = side < 0 ? 'bottom' : 'top'
    const d = inside(c, wall)
    const host = { c, d, wall, x: doorX - col, y: side < 0 ? y0 - reach - d.h : y0 + reach + 1, w: d.w, h: d.h }
    const own = new Set()
    const passage = []
    for (let k = 1; k <= reach; k++) {
      const y = y0 + side * k
      if (!free(doorX, y) || !free(doorX - 1, y) || !free(doorX + 1, y)) return null
      passage.push([doorX, y])
      own.add(key(doorX, y))
    }
    const kids = []
    for (const [i, way] of ways.entries()) if (way !== 'past') kids[i] = sideRoom(c.sides[i], way, host, side, dir)
    // the room past the chamber stands further off when the others leave it no space
    const last = ways.indexOf('past')
    for (let far = 1; last >= 0 && far < 8; far++) {
      kids[last] = sideRoom(c.sides[last], 'past', host, side, dir, far)
      if (kids.every((k, i) => i === last || !k || apart(k.room, kids[last].room))) break
    }
    if (kids.some((k) => !k)) return null
    kids.forEach((kid) => kid.halls.forEach(([x, y]) => own.add(key(x, y))))
    if (!clear(host, own, edge)) return null
    for (const [i, kid] of kids.entries()) {
      if (!clear(kid.room, own, edge)) return null
      if (kids.slice(0, i).some((o) => !apart(o.room, kid.room))) return null
    }
    return { host, passage, kids, door: [doorX, side < 0 ? host.y + host.h - 1 : host.y], wall }
  }

  function build(found) {
    found.passage.forEach(([x, y]) => dig(x, y))
    settle(found.host)
    openings.push({ x: found.door[0], y: found.door[1], wall: found.wall, room: found.host, door: true, main: true })
    for (const kid of found.kids) {
      kid.halls.forEach(([x, y]) => dig(x, y))
      settle(kid.room)
      openings.push({ x: kid.at[0], y: kid.at[1], wall: kid.wall, room: kid.room, door: true, main: true })
      openings.push({ x: kid.from[0], y: kid.from[1], wall: kid.hostWall, room: found.host, door: false })
    }
  }

  /* ---------- the entrance, then the corridor ---------- */

  const first = stems[0]
  const hall = design(first, 'left', chance(`${seed}/1`))
  const entrance = { c: first, d: hall, wall: 'left', x: 3, y: 100, w: hall.w, h: hall.h }
  settle(entrance)
  const floor = entrance.y + hall.doorRow
  const steps = [0, 1, 2].map((x) => [x, floor])
  steps.forEach(([x, y]) => taken.set(key(x, y), entrance))
  openings.push({ x: entrance.x, y: floor, wall: 'left', room: entrance, door: true, main: true })
  let dir = 1
  let [hx, hy] = [entrance.x + entrance.w - 1, floor]
  if (stems.length > 1) openings.push({ x: hx, y: hy, wall: 'right', room: entrance, door: true })

  // can the corridor go on through this square?
  const open = (x, y) => free(x, y) && [-1, 1].every((d) => free(x, y + d) || taken.get(key(x, y + d)) === 'hall')
  const along = (to) => {
    for (let x = hx + dir; dir > 0 ? x <= to : x >= to; x += dir) dig(x, hy)
    hx = to
  }
  const lowest = () => Math.max(...[...taken.keys()].map((k) => +k.split(',')[1]))
  const edges = () => (dir > 0 ? [0, RUN - 3] : [2, RUN - 1])

  // is the whole row clear from here to the edge of the sheet? The corridor must always have a way on.
  const runs = (from, y, way) => {
    for (let x = from; way > 0 ? x < RUN : x >= 0; x += way) if (![-1, 0, 1].every((d) => free(x, y + d))) return false
    return true
  }

  // down the edge of the sheet to the first row where the next chamber finds a place, and back
  function turn(c) {
    const x = dir > 0 ? RUN - 1 : 0
    along(x)
    dir = -dir
    const top = hy
    const last = lowest() + 14
    for (hy = top + 4; hy < last; hy++) if (runs(x + dir, hy, dir) && (c.kind === 'gate' ? gateway(c, true) : search(c))) break
    for (let k = top + 1; k <= hy; k++) dig(x, k)
  }

  // a sidestep of two or three squares, so that the corridor does not run dead straight
  function jog() {
    const x = hx + 2 * dir
    const d = rnd() < 0.5 ? 1 : -1
    for (const by of [2 * d, -2 * d, 3 * d, -3 * d]) {
      const s = Math.sign(by)
      const cells = [[hx + dir, hy], [x, hy], ...Array.from({ length: Math.abs(by) }, (_, i) => [x, hy + s * (i + 1)]), [x + dir, hy + by], [x + 2 * dir, hy + by]]
      const ok = cells.every(([a, b]) => a > 1 && a < RUN - 2 && free(a, b)) && cells.slice(1).every(([a, b]) => [[1, 0], [-1, 0], [0, 1], [0, -1]].every(([p, q]) => free(a + p, b + q) || taken.get(key(a + p, b + q)) === 'hall'))
      if (!ok || !runs(x + 3 * dir, hy + by, dir)) continue
      cells.slice(0, -2).forEach(([a, b]) => dig(a, b))
      ;[hx, hy] = [x, hy + by]
      return
    }
  }

  let prefer = rnd() < 0.5 ? -1 : 1
  const search = (c) => {
    const edge = edges()
    let best = null
    for (let a = 2; a < RUN; a++) {
      const x = hx + a * dir
      if (best && a > best.score) break
      if (x < edge[0] + 1 || x > edge[1] - 1) break
      if (a > 1 && !open(x, hy)) break
      if (a === 2 && !open(hx + dir, hy)) break
      for (const side of [prefer, -prefer]) {
        const d = inside(c, side < 0 ? 'bottom' : 'top')
        for (const reach of [1, 2, 3]) {
          d.doorCols.forEach((col, ci) => {
            for (const [wi, ways] of WAYS[c.sides?.length || 0].entries()) {
              const score = a + (side === prefer ? 0 : 3) + (reach - 1) * 0.6 + ci * 0.7 + wi * 0.8
              if (best && score >= best.score) continue
              const found = attempt(c, x, hy, side, reach, col, ways, dir, edge)
              if (found) best = { ...found, score, x, side }
            }
          })
        }
      }
    }
    return best
  }

  // the gate stands across the end of the corridor
  const gateway = (c, trial) => {
    const wall = dir > 0 ? 'left' : 'right'
    const d = inside(c, wall)
    for (const a of [3, 4, 2, 5, 6]) {
      const x = hx + a * dir
      const r = { c, d, wall, x: dir > 0 ? x : x - d.w + 1, y: hy - d.doorRow, w: d.w, h: d.h }
      const way = Array.from({ length: a - 1 }, (_, i) => [hx + (i + 1) * dir, hy])
      const own = new Set(way.map(([p, q]) => key(p, q)))
      if (!way.every(([p, q]) => open(p, q)) || !clear(r, own, [0, RUN - 1])) continue
      if (trial) return true
      way.forEach(([p, q]) => dig(p, q))
      settle(r)
      openings.push({ x, y: hy, wall, room: r, door: true, main: true })
      return true
    }
    return false
  }

  stems.slice(1).forEach((c, i) => {
    if (c.kind === 'gate' && gateway(c)) return
    if (i && rnd() < 0.6) jog()
    let found = search(c)
    if (!found) {
      turn(c)
      if (c.kind === 'gate' && gateway(c)) return
      found = search(c)
    }
    along(found.x)
    build(found)
    prefer = -found.side
  })

  /* ---------- centred on the sheet, and mirrored for scripts that run from the right ---------- */

  const all = [...taken.keys()].map((k) => k.split(',').map(Number))
  const [x0, x1] = [Math.min(...all.map((p) => p[0])), Math.max(...all.map((p) => p[0]))]
  const [y0, y1] = [Math.min(...all.map((p) => p[1])), Math.max(...all.map((p) => p[1]))]
  const w = SHEET.w
  const h = Math.max(SHEET.h, y1 - y0 + 1 + 6)
  const dx = Math.floor((w - (x1 - x0 + 1)) / 2) - x0
  const dy = Math.floor((h - (y1 - y0 + 1)) / 2) - y0
  const px = (x) => (rtl ? w - 1 - (x + dx) : x + dx)
  const flip = (wall) => (rtl && (wall === 'left' || wall === 'right') ? BACK[wall] : wall)

  const out = rooms
    .map((r) => ({ r, chamber: r.c, d: r.d, x: rtl ? px(r.x + r.w - 1) : px(r.x), y: r.y + dy, w: r.w, h: r.h, steps: r === entrance ? steps.map(([x, y]) => [px(x), y + dy]) : [] }))
    .sort((a, b) => a.chamber.no - b.chamber.no)
  const nth = new Map(out.map((r, i) => [r.r, i]))
  return {
    w,
    h,
    rtl,
    rooms: out.map(({ r, ...rest }) => rest),
    halls: halls.map(([x, y]) => [px(x), y + dy]),
    openings: openings.map((o) => ({ ...o, room: nth.get(o.room), x: px(o.x), y: o.y + dy, wall: flip(o.wall) })),
  }
}
