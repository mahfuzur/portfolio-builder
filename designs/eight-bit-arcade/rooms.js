// The rooms of the levels: what each looks like, where one can walk, and where the tokens lie.
// Everything is measured in game pixels on a screen 256 wide.
import { THINGS, TILE, building, draw, painted } from './art'

export const WIDTH = 256
export const ROOM = { top: 24, wall: 56, left: 8, right: 248, foot: 168, bottom: 176 }
export const STEP = 4

// wall and floor: [tile, colour]. props: [name, x, y]; 'flat' ones lie on the floor, 'wall' ones hang on black, 'hung' ones on the pattern.
const ROOMS = {
  home: {
    wall: ['stripe', 'c'],
    floor: ['planks', 'r'],
    props: [['window', 108, 28, 'wall'], ['picture', 74, 32, 'wall'], ['picture', 164, 32, 'wall'], ['bookcase', 24, 34], ['bookcase', 200, 34], ['rug', 92, 98, 'flat'], ['sofa', 108, 66], ['sideTable', 164, 70], ['armchair', 48, 104], ['plant', 14, 134], ['plant', 222, 134]],
    start: [120, 132],
  },
  school: {
    wall: ['brick', 'r'],
    floor: ['check', 'c'],
    props: [['board', 80, 27, 'wall'], ['clock', 48, 32, 'wall'], ['globe', 212, 58], ['pupil', 48, 82], ['pupil', 116, 82], ['pupil', 184, 82], ['pupil', 48, 122], ['pupil', 116, 122], ['pupil', 184, 122]],
    start: [120, 60],
  },
  office: {
    wall: ['panel', 'c'],
    floor: ['dots', 'w'],
    props: [['window', 60, 28, 'wall'], ['window', 156, 28, 'wall'], ['clock', 122, 32, 'wall'], ['cabinet', 16, 42], ['cabinet', 38, 42], ['terminal', 64, 74], ['chair', 81, 108], ['terminal', 144, 74], ['chair', 161, 108], ['plant', 220, 50], ['plant', 14, 142]],
    start: [120, 140],
  },
  corridor: {
    wall: ['block', 'r'],
    floor: ['slab', 'c'],
    props: [['door', 28, 24, 'wall'], ['door', 84, 24, 'wall'], ['notices', 124, 29, 'wall'], ['door', 184, 24, 'wall'], ['cooler', 224, 46], ['runner', 24, 94, 'flat'], ['bench', 40, 140], ['bench', 164, 140], ['plant', 120, 140]],
    start: [16, 96],
  },
  workshop: {
    wall: ['peg', 'c'],
    floor: ['dots', 'y'],
    props: [['tools', 40, 25, 'hung'], ['tools', 140, 25, 'hung'], ['workbench', 32, 72], ['workbench', 168, 72], ['crate', 14, 144], ['crate', 36, 144], ['crate', 24, 124], ['engine', 100, 60], ['stool', 196, 136], ['stool', 90, 132]],
    start: [148, 136],
  },
  studio: {
    wall: ['stripe', 'g'],
    floor: ['cross', 'c'],
    props: [['window', 108, 28, 'wall'], ['rolls', 16, 38], ['rolls', 200, 38], ['drafting', 60, 82], ['drafting', 148, 82], ['stool', 78, 118], ['stool', 166, 118], ['plant', 120, 58], ['plant', 14, 140]],
    start: [120, 136],
  },
  counter: {
    wall: ['scale', 'g'],
    floor: ['check', 'y'],
    props: [['jars', 20, 28, 'wall'], ['awning', 184, 24, 'wall'], ['counter', 24, 78], ['stool', 36, 116], ['stool', 66, 116], ['stool', 96, 116], ['plant', 14, 142], ['plant', 226, 142], ['sideTable', 172, 116], ['stool', 202, 122]],
    start: [140, 140],
  },
  machine: {
    wall: ['panel', 'r'],
    floor: ['slab', 'y'],
    props: [['pipes', 68, 27, 'wall'], ['engine', 28, 72], ['engine', 172, 72], ['levers', 112, 62], ['crate', 20, 140], ['cabinet', 220, 40], ['stool', 122, 104]],
    start: [120, 136],
  },
  meeting: {
    wall: ['block', 'c'],
    floor: ['dots', 'r'],
    props: [['screen', 96, 28, 'wall'], ['picture', 44, 32, 'wall'], ['picture', 194, 32, 'wall'], ['longTable', 72, 92], ['chair', 86, 76], ['chair', 121, 76], ['chair', 156, 76], ['chair', 86, 124], ['chair', 121, 124], ['chair', 156, 124], ['plant', 14, 60], ['cooler', 222, 48]],
    start: [28, 136],
  },
  store: {
    wall: ['brick', 'y'],
    floor: ['slab', 'w'],
    props: [['boxes', 16, 30], ['boxes', 184, 30], ['ladder', 80, 28], ['notices', 106, 29, 'wall'], ['cabinet', 160, 42], ['boxes', 60, 88], ['boxes', 140, 88], ['crate', 14, 144], ['crate', 222, 144], ['crate', 200, 144]],
    start: [120, 136],
  },
  roof: {
    wall: null,
    floor: ['planks', 'c'],
    props: [['skyline', 8, 24, 'wall'], ['moon', 200, 27, 'wall'], ['tank', 16, 62], ['chimney', 204, 56], ['telescope', 108, 62], ['deckchair', 156, 84], ['plant', 60, 130], ['plant', 80, 130], ['plant', 222, 134], ['sideTable', 128, 112]],
    start: [40, 132],
  },
  yard: {
    wall: ['fence', 'g'],
    floor: ['grass', 'g'],
    props: [['bricks', 20, 74], ['barrow', 206, 78], ['crate', 24, 140], ['bricks', 204, 144]],
    start: [120, 136],
    site: [80, 34],
  },
}

// in the order jobs meet them: no two of eight jobs share a room
export const JOB_ROOMS = ['office', 'corridor', 'workshop', 'studio', 'counter', 'machine', 'meeting']

const hit = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y

const made = new Map()

// A room ready to play: props with their sizes, a map of where the walker fits, and `count` places for tokens.
export function room(name, count, seed) {
  const key = `${name}/${count}/${seed || ''}`
  if (made.has(key)) return made.get(key)
  const plan = ROOMS[name]
  const props = plan.props.map(([id, x, y, way]) => ({ id, art: THINGS[id], x, y, w: THINGS[id][0].length, h: THINGS[id].length, way }))
  if (plan.site) {
    const art = building(seed)
    props.push({ id: 'site', art, x: plan.site[0], y: plan.site[1], w: 96, h: 72 })
  }
  const standing = props.filter((p) => !p.way)
  // only the lower part of a thing is in the way, so the walker can step close behind it
  const blocks = standing.map((p) => {
    const deep = p.id === 'site' ? 26 : Math.max(8, Math.round(p.h * 0.55))
    return { x: p.x, y: p.y + p.h - deep, w: p.w, h: deep }
  })
  const fits = (x, y) => {
    const feet = { x: x + 3, y: y + 10, w: 10, h: 6 }
    if (feet.x < ROOM.left || feet.x + feet.w > ROOM.right || feet.y < ROOM.wall || feet.y + feet.h > ROOM.foot) return false
    return !blocks.some((b) => hit(feet, b))
  }
  const [sx, sy] = plan.start
  const reach = walk(fits, sx, sy)
  // tokens lie where one can get to, clear of every prop, and as far from each other as the room allows
  const spots = []
  for (const at of reach.keys()) {
    const [x, y] = at.split(',').map(Number)
    if (x % 8 || y % 8 || x < 16 || x > 224 || y < 52 || y > 144) continue
    const lies = { x: x - 1, y: y - 1, w: 18, h: 18 }
    if (!standing.some((p) => hit(lies, p))) spots.push([x, y])
  }
  const tokens = []
  while (tokens.length < count && spots.length) {
    let best = null
    let far = -1
    for (const s of spots) {
      let d = Math.hypot(s[0] - sx, s[1] - sy) * 1.2
      for (const t of tokens) d = Math.min(d, Math.hypot(s[0] - t[0], (s[1] - t[1]) * 1.3))
      if (d > far) {
        far = d
        best = s
      }
    }
    tokens.push(best)
    spots.splice(spots.indexOf(best), 1)
  }
  const out = { name, plan, props, fits, start: plan.start, tokens }
  made.set(key, out)
  return out
}

// Every place that can be reached from here, each with the place one comes from.
function walk(fits, sx, sy) {
  const from = new Map([[`${sx},${sy}`, null]])
  const line = [[sx, sy]]
  for (let i = 0; i < line.length; i++) {
    const [x, y] = line[i]
    for (const [dx, dy] of [[STEP, 0], [-STEP, 0], [0, STEP], [0, -STEP]]) {
      const k = `${x + dx},${y + dy}`
      if (from.has(k) || !fits(x + dx, y + dy)) continue
      from.set(k, `${x},${y}`)
      line.push([x + dx, y + dy])
    }
  }
  return from
}

// The steps from one place to the reachable place nearest to another.
export function route(room, x, y, tx, ty) {
  const from = walk(room.fits, x, y)
  let end = null
  let near = Infinity
  for (const k of from.keys()) {
    const [a, b] = k.split(',').map(Number)
    const d = (a - tx) ** 2 + (b - ty) ** 2
    if (d < near) {
      near = d
      end = k
    }
  }
  const steps = []
  for (let k = end; k && from.get(k) !== null; k = from.get(k)) steps.unshift(k.split(',').map(Number))
  return steps
}

// The part of a room that never changes: walls, floor and what hangs or lies flat.
export function paintRoom(ctx, room, palette) {
  const { wall, floor } = room.plan
  ctx.fillStyle = palette.k
  ctx.fillRect(0, ROOM.top, WIDTH, ROOM.bottom - ROOM.top)
  for (let y = ROOM.wall; y < ROOM.foot; y += 8) for (let x = 8; x < 248; x += 8) {
    // floors are laid with every other tile left out
    const on = floor[0] === 'planks' ? (y / 8) % 2 : floor[0] === 'slab' || (x / 8 + y / 8) % 2
    if (on) draw(ctx, TILE[floor[0]], x, y, palette, floor[1])
  }
  if (wall) {
    for (let y = ROOM.top; y < ROOM.wall - 4; y += 8) for (let x = 8; x < 248; x += 8) draw(ctx, TILE[wall[0]], x, y, palette, wall[1])
    ctx.fillStyle = palette.k
    ctx.fillRect(8, ROOM.wall - 6, 240, 6)
    ctx.fillStyle = palette.w
    ctx.fillRect(8, ROOM.wall - 5, 240, 3)
  }
  const side = wall ? wall[1] : 'c'
  ctx.fillStyle = palette[side]
  ctx.fillRect(2, ROOM.top, 4, ROOM.bottom - ROOM.top - 2)
  ctx.fillRect(250, ROOM.top, 4, ROOM.bottom - ROOM.top - 2)
  ctx.fillRect(2, ROOM.bottom - 6, 252, 4)
  for (const p of room.props) {
    if (!p.way) continue
    // things on the wall stand on black, so the pattern does not run through them
    ctx.fillStyle = palette.k
    if (p.way === 'wall' && p.id !== 'moon' && p.id !== 'skyline') ctx.fillRect(p.x - 2, Math.max(ROOM.top, p.y - 2), p.w + 4, Math.min(p.h + 4, ROOM.wall - p.y + 2))
    if (p.way === 'hung') {
      ctx.drawImage(painted(p.art, palette, 'k'), p.x - 1, p.y - 1)
      continue
    }
    if (p.id === 'moon') ctx.fillRect(p.x - 3, p.y - 3, p.w + 6, p.h + 4)
    draw(ctx, p.art, p.x, p.y, palette)
  }
}
