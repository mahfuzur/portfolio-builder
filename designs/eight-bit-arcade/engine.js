// The game itself: twelve frames a second, whole pixels, no physics, no clock and no way to lose.
// React holds the words; this holds the rooms, the walker, the tokens and the wipe between screens.
import { BLINK, BURST, LAMP, TILE, TOKEN, draw, painted } from './art'
import { drawName } from './name'
import { ROOM, STEP, WIDTH, paintRoom, room as makeRoom, route } from './rooms'

export const FRAME = 1000 / 12
const TURN = { up: [0, -STEP], down: [0, STEP], left: [-STEP, 0], right: [STEP, 0] }
const BLOCK = 32
export const NAME_TOP = 20

// The plan of a building before it is built: its shape in black, edged with every third pixel.
function plan(rows, palette) {
  const c = document.createElement('canvas')
  c.width = rows[0].length
  c.height = rows.length
  const ctx = c.getContext('2d')
  const spans = rows.map((r) => [r.search(/[^.]/), r.length - 1 - [...r].reverse().findIndex((p) => p !== '.')])
  ctx.fillStyle = palette.k
  spans.forEach(([a, b], y) => a >= 0 && ctx.fillRect(a, y, b - a + 1, 1))
  ctx.fillStyle = palette.w
  const dot = (x, y) => (x + y) % 3 === 0 && ctx.fillRect(x, y, 1, 1)
  spans.forEach(([a, b], y) => {
    if (a < 0) return
    const [pa, pb] = y && spans[y - 1][0] >= 0 ? spans[y - 1] : [b + 1, b]
    dot(a, y)
    dot(b, y)
    for (let x = a; x < pa; x++) dot(x, y)
    for (let x = pb + 1; x <= b; x++) dot(x, y)
  })
  return c
}

export function createEngine({ canvas, veil, palette, still, onToken }) {
  const ctx = canvas.getContext('2d')
  const over = veil.getContext('2d')
  if (!ctx || !over) return null

  const pictures = new Map()
  const picture = (rows, edge) => {
    if (!pictures.has(rows)) pictures.set(rows, painted(rows, palette, edge))
    return pictures.get(rows)
  }
  const sprite = (rows, x, y) => ctx.drawImage(picture(rows, 'k'), x - 1, y - 1)

  let tall = 224
  let scene = { kind: 'off' }
  let t = 0
  let raf = 0
  let last = 0
  let wiping = null
  let frozen = false
  let floor = null // the painted room
  const held = [] // directions being pressed, newest last
  const hero = { x: 0, y: 0, dir: 'down', step: 0, path: [], idle: 0 }
  const bursts = []

  function begin(next) {
    scene = next
    frozen = false
    t = 0
    held.length = 0
    bursts.length = 0
    hero.path = []
    hero.idle = 0
    if (scene.kind === 'room') {
      const { level } = scene
      scene.room = makeRoom(level.room, level.lines.length, level.seed)
      scene.left = scene.room.tokens.map((at, i) => ({ at, i, taken: false }))
      scene.got = 0
      ;[hero.x, hero.y] = scene.room.start
      hero.dir = 'down'
      floor = document.createElement('canvas')
      floor.width = WIDTH
      floor.height = ROOM.bottom
      paintRoom(floor.getContext('2d'), scene.room, palette)
    }
    if (scene.kind === 'title') {
      hero.x = -20
      hero.dir = 'right'
    }
    paint()
  }

  // ---- one frame of the game ----
  function move(dir) {
    const [dx, dy] = TURN[dir]
    hero.dir = dir
    if (!scene.room.fits(hero.x + dx, hero.y + dy)) return false
    hero.x += dx
    hero.y += dy
    hero.step++
    hero.idle = 0
    return true
  }

  function walkTo(x, y) {
    hero.path = route(scene.room, hero.x, hero.y, x, y)
  }

  function nearest() {
    if (scene.kind !== 'room') return
    let best = null
    for (const k of scene.left) {
      if (k.taken) continue
      const way = route(scene.room, hero.x, hero.y, k.at[0], k.at[1])
      if (!best || way.length < best.length) best = way
    }
    if (best) hero.path = best
  }

  function play() {
    hero.idle++
    const dir = held[held.length - 1]
    if (dir) {
      hero.path = []
      move(dir)
    } else if (hero.path.length) {
      const [x, y] = hero.path.shift()
      const way = x > hero.x ? 'right' : x < hero.x ? 'left' : y > hero.y ? 'down' : 'up'
      move(way)
    } else if (scene.demo && t % 10 === 9) nearest()
    for (const k of scene.left) {
      if (k.taken || Math.abs(k.at[0] - hero.x) > 9 || Math.abs(k.at[1] - hero.y) > 9) continue
      k.taken = true
      scene.got++
      bursts.push({ x: k.at[0], y: k.at[1], n: 0 })
      if (!scene.demo) onToken(scene.got)
    }
  }

  // ---- drawing ----
  function ground(y) {
    for (let x = 0; x < WIDTH; x += 8) draw(ctx, TILE.brick, x, y, palette, 'r')
    ctx.fillStyle = palette.y
    ctx.fillRect(0, y - 3, WIDTH, 2)
  }

  // the lamp out for a stroll along the foot of the screen, with a row of tokens to pick up
  function stroll() {
    const y = tall - 27
    ground(tall - 8)
    const x = still ? 40 : -20 + ((t * STEP) % (WIDTH + 60))
    for (let i = 0; i < 5; i++) {
      const at = 72 + i * 36
      if (x + 8 < at) ctx.drawImage(picture(TOKEN[still ? 0 : (t >> 1) % 4]), at, y + 2)
      else if (!still && x < at + 8) ctx.drawImage(picture(BURST[x < at ? 0 : 1]), at - 2, y - 8)
    }
    sprite(LAMP.right[still ? 0 : 1 + (t % 2)], x, y)
  }

  // a project's building goes up a few courses with every token; what is still to come is marked out in dots
  function paintSite(p) {
    const from = p.h - Math.round((p.h * scene.got) / scene.left.length)
    if (from > 0) {
      scene.plan ||= plan(p.art, palette)
      ctx.drawImage(scene.plan, 0, 0, p.w, from, p.x, p.y, p.w, from)
    }
    if (from < p.h) ctx.drawImage(picture(p.art), 0, from, p.w, p.h - from, p.x, p.y + from, p.w, p.h - from)
  }

  function paint() {
    ctx.fillStyle = palette.k
    ctx.fillRect(0, 0, WIDTH, tall)
    if (scene.kind === 'title') {
      if (scene.art) drawName(ctx, scene.art, NAME_TOP, t, palette, still)
      stroll()
    }
    if (scene.kind === 'stroll') stroll()
    if (scene.kind !== 'room') return
    ctx.drawImage(floor, 0, 0)
    const things = scene.room.props.filter((p) => !p.way).map((p) => ({ foot: p.y + p.h, p }))
    for (const k of scene.left) if (!k.taken) things.push({ foot: k.at[1] + 14, k })
    things.push({ foot: hero.y + 16.5, hero: true })
    things.sort((a, b) => a.foot - b.foot)
    for (const o of things) {
      if (o.p?.id === 'site') paintSite(o.p)
      else if (o.p) sprite(o.p.art, o.p.x, o.p.y)
      else if (o.k) sprite(TOKEN[still ? 0 : ((t >> 1) + o.k.i) % 4], o.k.at[0] + 2, o.k.at[1] + 2)
      else {
        const walking = hero.idle < 2
        const rows = !walking && !still && hero.dir === 'down' && t % 40 < 2 ? BLINK : LAMP[hero.dir][walking ? 1 + (hero.step % 2) : 0]
        sprite(rows, hero.x, hero.y)
      }
    }
    for (const b of bursts) if (!still && b.n < 4) ctx.drawImage(picture(BURST[b.n >> 1]), b.x, b.y - b.n)
    if (scene.demo) stroll()
  }

  // ---- four steps of blocks closing, four opening ----
  function paintWipe() {
    over.clearRect(0, 0, WIDTH, tall)
    const { n } = wiping
    for (let y = 0; y < tall; y += BLOCK) for (let x = 0; x < WIDTH; x += BLOCK) {
      const turn = (x / BLOCK + y / BLOCK) % 4
      const shut = n < 4 ? turn <= n : turn > n - 5
      if (!shut) continue
      over.fillStyle = n < 4 && turn === n ? palette['cryg'[n]] : palette.k
      over.fillRect(x, y, BLOCK, BLOCK)
    }
  }

  function tick() {
    if (wiping) {
      if (wiping.n === 4) wiping.change()
      wiping.n++
      if (wiping.n > 8) {
        wiping = null
        over.clearRect(0, 0, WIDTH, tall)
      } else paintWipe()
      paint()
      return
    }
    if (frozen) return
    t++
    if (scene.kind === 'room') play()
    for (const b of bursts) b.n++
    paint()
  }

  const loop = (now) => {
    raf = requestAnimationFrame(loop)
    if (now - last < FRAME - 2) return
    last = now - last > FRAME * 3 ? now : last + FRAME * Math.floor((now - last + 2) / FRAME)
    tick()
  }

  return {
    get busy() {
      return Boolean(wiping)
    },
    get time() {
      return t
    },
    size(height) {
      tall = height
      canvas.width = veil.width = WIDTH
      canvas.height = veil.height = height
      paint()
    },
    show: begin,
    hold(dir, on) {
      const i = held.indexOf(dir)
      if (i >= 0) held.splice(i, 1)
      if (on && scene.kind === 'room' && !scene.demo) held.push(dir)
    },
    // the room waits as it was while another screen lies over it
    freeze(on) {
      frozen = on
      held.length = 0
    },
    release() {
      held.length = 0
    },
    nearest,
    // a tap walks to a token when it lands near one, or else to that spot on the floor
    tap(x, y, reach) {
      if (scene.kind !== 'room' || scene.demo || wiping || y < ROOM.top || y > ROOM.bottom) return
      const near = scene.left.filter((k) => !k.taken).map((k) => [Math.hypot(k.at[0] + 8 - x, k.at[1] + 8 - y), k]).sort((a, b) => a[0] - b[0])[0]
      if (near && near[0] <= reach) walkTo(...near[1].at)
      else walkTo(x - 8, y - 13)
    },
    wipe(change) {
      if (wiping) return
      if (still) return change()
      wiping = { n: 0, change }
      paintWipe()
    },
    run(on) {
      cancelAnimationFrame(raf)
      raf = 0
      held.length = 0
      if (on) raf = requestAnimationFrame(loop)
    },
  }
}
