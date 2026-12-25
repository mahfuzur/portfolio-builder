// The life in the water: one canvas behind the text, drawn for the part of the page that is in view.
//
// Every animal belongs to a place on the page. Animals beside a card swim in the berth the layout
// keeps free for them. The others roam on planes that pass faster or slower than the page, and are
// dissolved wherever there is bare text (data-clear), so nothing ever swims over words.
import * as A from './animals'
import { css, mix, rgb } from './colour'

const { sin, cos, min, max, abs, pow, PI } = Math
const TAU = PI * 2
const clamp = (v, a = 0, b = 1) => min(b, max(a, v))
const ease = (u) => u * u * (3 - 2 * u)
const noise = (n) => {
  const v = sin(n * 127.1 + 11.7) * 43758.5453
  return v - Math.floor(v)
}

const IDLE = 200 // milliseconds without scrolling before the visitor counts as still
const GATHER = 0.75 // seconds the animals take to come
const SCATTER = 0.45

const JOBS = ['stream', 'turtle', 'jellies', 'ball', 'hunters', 'school']
const MADE = [A.squid, A.manta, A.nautilus, A.oarfish, A.octopus, A.swordfish, A.combJelly, A.hammerhead, A.sunfish, A.hatchets, A.maneJelly]
const PALE = [A.dumbo, A.snailfish, A.cucumber]

export function createDive({ root, canvas, gauge, water, colors, life, onZone }) {
  const c = canvas.getContext('2d')
  if (!c) return null

  const tint = Object.fromEntries(Object.entries(colors).map(([k, v]) => [k, rgb(v)]))
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)')
  const stage = root.querySelector('[data-stage]')
  const metres = gauge.querySelector('[data-metres]')
  const needle = gauge.querySelector('[data-needle]')

  let w = 0
  let h = 0
  let ratio = 1
  let top = 0 // where the design starts on the page
  let view = 0 // how far down it the visitor is
  let still = calm.matches
  let seen = true
  let frame = 0
  let before = 0
  let clock = 20
  let cost = 0
  let zone = ''
  let settled = window.scrollY
  let moved = -1e9
  let gather = 0
  let near = false

  let places = {} // the stretches of water by name
  let stops = []
  let marks = []
  let scale = [] // [page y, metres]
  let berths = []
  let clears = []
  let roamers = []
  let lights = []
  let specks = []
  let line = 0
  let small = false

  /* ---------- what the water is like at a height of the page ---------- */

  const waterAt = (y) => {
    let k = stops[0]
    for (const z of stops) if (y >= z.top) k = z
    if (!k) return tint.surface
    const u = clamp((y - k.top) / (k.bottom - k.top || 1))
    const list = k.stops
    let i = 0
    while (i < list.length - 2 && u > list[i + 1][0]) i++
    return mix(list[i][1], list[i + 1][1], clamp((u - list[i][0]) / (list[i + 1][0] - list[i][0])))
  }
  const along = (y, keys) => {
    if (y <= keys[0][0]) return keys[0][1]
    for (let i = 1; i < keys.length; i++) if (y <= keys[i][0]) return keys[i - 1][1] + ((keys[i][1] - keys[i - 1][1]) * (y - keys[i - 1][0])) / (keys[i][0] - keys[i - 1][0] || 1)
    return keys[keys.length - 1][1]
  }
  const night = (y) => along(y, [[places.crossing.top, 0], [places.crossing.bottom, 1]])
  const daylight = (y) => along(y, [[line, 1], [places.sunlight.bottom, 0.62], [places.twilight.bottom, 0.36], [places.crossing.top + (places.crossing.bottom - places.crossing.top) * 0.92, 0]])

  // three flat tones for an animal: darker than lit water, paler than black water
  const tones = (y, much) => {
    const base = waterAt(y)
    const n = night(y)
    const to = mix([5, 22, 42], [62, 104, 134], n)
    const body = mix(base, to, much * (1 - n * 0.35))
    return { body: css(body), deep: css(mix(base, to, clamp(much * (n > 0.5 ? 0.4 : 1.25)))), pale: css(mix(body, tint.pale, 0.36)) }
  }
  const paleTones = (y) => {
    const base = waterAt(y)
    return { body: css(mix(base, [173, 199, 208], 0.72)), deep: css(mix(base, [120, 152, 168], 0.6)), pale: css(tint.pale), dark: css(base) }
  }

  /* ---------- measuring the page ---------- */

  function measure() {
    w = canvas.clientWidth
    h = canvas.clientHeight
    if (!w || !h) return
    small = w < 600
    ratio = min(window.devicePixelRatio || 1, small ? 2 : 1.6)
    if (cost > 14) ratio = 1
    canvas.width = Math.round(w * ratio)
    canvas.height = Math.round(h * ratio)
    if (stage) stage.style.setProperty('--top', `${min(0, window.innerHeight - stage.offsetHeight)}px`)

    top = root.getBoundingClientRect().top + window.scrollY
    const box = (el) => {
      const r = el.getBoundingClientRect()
      return { x: r.left, y: r.top + window.scrollY - top, w: r.width, h: r.height }
    }
    places = {}
    stops = [...root.querySelectorAll('[data-water]')].map((el) => {
      const r = box(el)
      const z = { id: el.dataset.water, top: r.y, bottom: r.y + r.h, stops: water[el.dataset.water] }
      places[z.id] = z
      return z
    })
    line = places.shallows.top

    const pitch = gauge.querySelector('li').offsetHeight
    marks = [...gauge.querySelectorAll('[data-mark]')].map((el, i) => ({ id: el.dataset.mark, at: (i + 0.5) * pitch, ...((r) => ({ y: r.y, end: r.y + r.h }))(box(root.querySelector(`[data-zone="${el.dataset.mark}"]`))) }))

    scale = [[0, 0], [line, 0], [places.twilight.top, 200], [places.crossing.bottom, 1000], [places.midnight.bottom, 4000], [places.abyss.bottom, 6000], [places.floor.bottom, 6000]]
    root.querySelectorAll('[data-depth]').forEach((el) => {
      const r = box(el)
      scale.push([r.y + r.h / 2, +el.dataset.depth])
    })
    scale.sort((a, b) => a[0] - b[0])

    berths = [...root.querySelectorAll('[data-animal]')].map((el, i) => {
      const [kind, n] = el.dataset.animal.split(':')
      const r = box(el)
      const left = Boolean(el.dataset.left) !== (root.dir === 'rtl')
      return { kind, n: +n || 0, x: r.x + r.w / 2, y: r.y + r.h / 2, w: r.w, h: r.h, face: left || small ? 1 : -1, seed: i * 7.3 + 1 }
    })
    const fixed = stage && box(stage)
    clears = [...root.querySelectorAll('[data-clear]')].map((el) => {
      const r = box(el)
      const held = stage?.contains(el)
      return { ...r, y: held ? r.y - fixed.y : r.y, held }
    })
    if (stage) hang(fixed, box)
    people()
  }

  // the lights of midnight: a resting place in the open, and a slot beside a name
  function hang(at, box) {
    const old = lights
    lights = []
    root.querySelectorAll('[data-kind]').forEach((el, kind) => {
      const band = el.querySelector('[data-band]')
      const slots = [...el.querySelectorAll('[data-slot]')].map(box)
      if (band) {
        const b = box(band)
        const n = +el.dataset.kind
        const wide = min(b.w, 34 * n + 20)
        const from = root.dir === 'rtl' ? b.x + b.w - wide : b.x
        for (let i = 0; i < n; i++) slots.push({ x: from + ((i + 0.5) * wide) / n - 20, y: b.y + (i % 2 ? 0.52 : 0.04) * b.h, w: 40, h: b.h * 0.45, tight: true })
      }
      slots.forEach((r) => lights.push({ kind, sx: r.x + r.w / 2, sy: r.y + r.h / 2 - at.y, size: r.tight ? 27 : min(r.w, r.h) * 0.92 }))
    })
    const n = lights.length
    let k = 0
    lights.forEach((l, i) => {
      // spread evenly over the screen, but not where the title is
      do {
        k++
        l.fx = 0.05 + 0.86 * ((k * 0.7548776662) % 1)
        l.fy = 0.07 + 0.86 * ((k * 0.5698402909) % 1)
      } while (l.fy < 0.44 && (small || (root.dir === 'rtl' ? l.fx > 0.42 : l.fx < 0.56)))
      l.seed = noise(i + 3) * 40
      l.order = ((i * 7) % n) / n
      l.on = old[i]?.on || 0
      l.dir = old[i]?.dir || 1
    })
  }

  function people() {
    const deep = [places.sunlight.top, places.sunlight.bottom, places.twilight.bottom, places.midnight.top, places.abyss.top]
    roamers = []
    const add = (r) => life > 0 && roamers.push({ seed: roamers.length * 3.7 + 1, ...r })
    let i = 0
    for (let y = line + h * 0.75; y < deep[2] - h * 0.2; y += h * (small ? 0.95 : 0.62)) {
      i++
      const lit = y < deep[1]
      add({ kind: 'far', x: noise(i), y, p: 0.55, n: Math.round((small ? 14 : 26) * life * (0.7 + noise(i + 9) * 0.6)), size: (lit ? 15 : 12) + noise(i + 5) * 6, much: 0.17, go: i % 2 ? 1 : -1 })
    }
    if (!small && life > 0.3) {
      for (let y = deep[0] + h * 0.9, j = 0; y < deep[1] - h * 0.4; y += h * 1.9, j++) add({ kind: 'jelly', x: j % 2 ? 0.985 : 0.02, y, p: 1.22, size: min(w * 0.2, 260), much: 0.34 })
      for (let y = deep[1] + h * 1.3, j = 0; y < deep[2]; y += h * 2.2, j++) add({ kind: 'squid', x: j % 2 ? 0.1 : 0.8, y, p: 0.7, size: 120, much: 0.4 })
    }
    // the one great shape, far off, as the light starts to go
    add({ kind: 'whale', y: deep[1] + h * 0.12, p: 0.42, size: clamp(w * 0.86, 430, 1150), much: 0.2 })
    for (let y = deep[4] + h * 0.5, j = 0; y < places.abyss.bottom; y += h * 1.1, j++) add({ kind: 'jelly', x: j % 2 ? 0.16 : 0.74, y, p: 0.6, size: small ? 80 : 120, much: 0.22 })
    // a dark stretch without skills still has a few living lights
    if (!stage) for (let y = places.crossing.bottom - h * 0.35, j = 0; y < places.abyss.bottom - h * 0.1; y += h * 0.2, j++) add({ kind: 'light', x: 0.08 + 0.78 * ((j * 0.7548776662 + 0.6) % 1), y, p: 0.6 + noise(j) * 0.3, size: 34 + noise(j + 4) * 22, who: j % A.CARRIERS.length, much: 0.7 })

    specks = []
    const count = Math.round((small ? 44 : 110) * life)
    for (let j = 0; j < count; j++) {
      const plane = j % 3
      specks.push({ x: noise(j + 0.3), y: noise(j + 77.7), plane, p: [0.35, 0.75, 1.25][plane], fall: [4, 8, 14][plane] * (0.7 + noise(j) * 0.6), seed: j })
    }
  }

  /* ---------- drawing ---------- */

  const spriteOf = (size, paint) => {
    const el = document.createElement('canvas')
    el.width = el.height = size
    paint(el.getContext('2d'), size)
    return el
  }
  const glow = spriteOf(128, (g) => {
    const r = g.createRadialGradient(64, 64, 0, 64, 64, 64)
    r.addColorStop(0, css(mix(tint.light, [255, 255, 255], 0.75)))
    r.addColorStop(0.07, css(tint.light, 0.95))
    r.addColorStop(0.16, css(tint.light, 0.42))
    r.addColorStop(0.45, css(tint.light, 0.11))
    r.addColorStop(1, css(tint.light, 0))
    g.fillStyle = r
    g.fillRect(0, 0, 128, 128)
  })
  // a square with soft edges, for clearing the water round words
  const hush = spriteOf(96, (g, n) => {
    const data = g.createImageData(n, n)
    const edge = (v) => ease(clamp(min(v, n - 1 - v) / 32))
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) data.data[(y * n + x) * 4 + 3] = 255 * edge(x) * edge(y)
    g.putImageData(data, 0, 0)
  })
  function clear(r) {
    const e = 34
    const x = [r.x - e, r.x + 4, r.x + r.w - 4, r.x + r.w + e]
    const y = [r.y - e, r.y + 4, r.y + r.h - 4, r.y + r.h + e]
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) c.drawImage(hush, i * 32, j * 32, 32, 32, x[i], y[j], x[i + 1] - x[i], y[j + 1] - y[j])
  }

  // fish are gathered in one path for each tone and filled once
  const shoal = (list, tone) => {
    c.fillStyle = tone
    c.beginPath()
    for (const f of list) {
      c.save()
      c.translate(f.x, f.y)
      c.rotate(f.a)
      c.scale(f.size * f.sx, f.size)
      A.lens(c, f.wag, f.fat)
      c.restore()
    }
    c.fill()
  }

  const one = (draw, x, y, size, face, turn, t, k) => {
    c.save()
    c.translate(x, y)
    c.rotate(turn * face)
    c.scale(size * face, size)
    draw(c, k, t)
    c.restore()
  }

  // many fish turning together, some on the near side and some on the far one
  function ball(b, y, t, n, size, much) {
    const R = min(b.w * 0.46, 236)
    const H = min(b.h * 0.4, 158)
    const back = []
    const front = []
    for (let i = 0; i < n; i++) {
      const lane = noise(i + b.seed)
      const a = i * 2.39996 + t * (0.42 - lane * 0.16)
      const r = R * (0.34 + 0.66 * Math.sqrt(lane))
      const z = sin(a)
      const v = (noise(i * 3.1 + b.seed) - 0.5) * 2
      const px = b.x + cos(a) * r
      const py = y + v * H * (1 - 0.45 * lane) + z * R * 0.16 + sin(t * 0.7 + i) * 3
      const run = -z
      ;(z < 0 ? back : front).push({ x: px, y: py, a: cos(a) * 0.32 * (run < 0 ? -1 : 1), sx: (run < 0 ? -1 : 1) * max(0.46, abs(run)), size: size * (1 + z * 0.24), wag: sin(t * 6 + i * 1.7), fat: 0.3 })
    }
    shoal(back, tones(y + view, much * 0.55).body)
    shoal(front, tones(y + view, much).body)
  }

  // a long file of fish that bends its way through
  function stream(b, y, t, n, size, much) {
    const a = []
    const d = []
    for (let i = 0; i < n; i++) {
      const u = (i / n + t * 0.021 + noise(i) * 0.02) % 1
      const at = (v) => [b.x + b.face * (v - 0.5) * b.w * 1.02, y + sin(v * TAU * 0.95 + t * 0.12) * b.h * 0.25]
      const [px, py] = at(u)
      const [qx, qy] = at(u + 0.01)
      const lane = (noise(i * 5.7) - 0.5) * min(90, b.h * 0.24) * (0.5 + sin(u * PI) * 0.7)
      const fade = clamp(sin(u * PI) * 2.6) // smaller at both ends, as if far off
      ;(i % 3 ? a : d).push({ x: px, y: py + lane, a: Math.atan2(qy - py, abs(qx - px)) * b.face, sx: b.face, size: size * fade * (0.8 + noise(i * 2.2) * 0.5), wag: sin(t * 6.5 + i * 2.1), fat: 0.27 })
    }
    shoal(d, tones(y + view, much * 0.6).body)
    shoal(a, tones(y + view, much).body)
  }

  // a dozen larger fish keeping their distances
  function school(b, y, t, n, size, much) {
    const a = []
    const d = []
    for (let i = 0; i < n; i++) {
      const u = (noise(i * 1.9 + b.seed) - 0.5) * 0.78
      const v = (i + 0.5) / n - 0.5
      ;(i % 2 ? a : d).push({ x: b.x + u * b.w + sin(t * 0.33 + i * 1.3) * b.w * 0.05, y: y + v * b.h * 0.68 + sin(t * 0.4 + i) * 6, a: sin(t * 0.33 + i) * 0.06, sx: b.face, size: size * (0.75 + noise(i) * 0.5), wag: sin(t * 3.4 + i * 1.9), fat: 0.38 })
    }
    shoal(d, tones(y + view, much * 0.55).body)
    shoal(a, tones(y + view, much).body)
  }

  function berth(b, t) {
    const y = b.y - view
    if (y + b.h * 0.7 < 0 || y - b.h * 0.7 > h) return
    const lift = still ? 0 : clamp((y - h / 2) * 0.05, -20, 20) + sin(t * 0.37 + b.seed) * min(12, b.h * 0.03)
    const wide = min(b.w, 520)
    const tall = min(b.h, 460)
    const drift = still ? 0 : sin(t * 0.13 + b.seed) * b.w * 0.035
    const at = y + lift
    if (b.kind === 'ball') return ball(b, at, t, Math.round((small ? 60 : 130) * (0.35 + life * 0.65)), small ? 25 : 32, 0.62)
    if (b.kind === 'job') {
      const kind = JOBS[b.n % JOBS.length]
      const many = 0.35 + life * 0.65
      if (kind === 'ball') return ball(b, at, t, Math.round((small ? 34 : 60) * many), small ? 22 : 27, 0.55)
      if (kind === 'stream') return stream(b, at, t, Math.round((small ? 28 : 48) * many), small ? 24 : 32, 0.55)
      if (kind === 'school') return school(b, at, t, small ? 7 : 11, small ? 50 : 74, 0.5)
      if (kind === 'turtle') return one(A.turtle, b.x + drift, at, min(wide * 0.86, tall * 1.3, 330), b.face, -0.12 + sin(t * 0.21) * 0.05, t, tones(b.y, 0.5))
      if (kind === 'hunters') {
        const size = min(wide * 0.8, 300)
        for (const [dx, dy, z, m] of [[-0.12, -0.26, 0.62, 0.3], [0.1, 0.24, 0.72, 0.38], [0.04, 0, 1, 0.52]]) one(A.barracuda, b.x + dx * wide * b.face + drift * (1 + dx * 3), at + dy * tall * 0.8, size * z, b.face, 0.03, t + dy * 9, tones(b.y, m))
        return
      }
      for (const [dx, dy, z, m] of [[-0.24, 0.2, 0.36, 0.26], [0.27, -0.22, 0.48, 0.34], [0, 0.03, 0.86, 0.5]]) one(A.jelly, b.x + dx * wide + drift * z, at + dy * tall + sin(t * 0.5 + dx * 9) * 8, min(tall * 0.95, wide * 1.15, 330) * z, 1, 0.1 + dx * 0.2, t + dx * 20, tones(b.y, m))
      return
    }
    if (b.kind === 'made') {
      const draw = MADE[b.n % MADE.length]
      const upright = [A.octopus, A.combJelly, A.maneJelly].includes(draw)
      const size = upright ? min(tall * 0.92, wide, 380) : min(wide * 0.92, tall * (draw === A.oarfish || draw === A.swordfish ? 1.9 : draw === A.sunfish ? 0.82 : 0.98), 440)
      const turn = upright ? 0.06 : draw === A.squid ? -0.42 : draw === A.oarfish ? -0.5 : draw === A.manta ? -0.3 : draw === A.hammerhead ? 0.3 : 0
      return one(draw, b.x + drift, at - (draw === A.combJelly ? size * 0.1 : 0), size, b.face, turn + (still ? 0 : sin(t * 0.17 + b.seed) * 0.05), t + b.seed, tones(b.y, 0.76))
    }
    const draw = PALE[b.n % PALE.length]
    one(draw, b.x + drift, at, min(wide * 0.8, tall, 300), b.face, sin(t * 0.13) * 0.05, t * 0.8 + b.seed, paleTones(b.y))
  }

  function roam(r, t) {
    const y = h / 2 + (r.y - view - h / 2) * (still ? 1 : r.p)
    const reach = r.kind === 'far' ? 130 : r.size * 0.6
    if (y < -reach || y > h + reach) return
    const k = tones(clamp(view + y, line, r.y + h), r.much)
    if (r.kind === 'far') {
      const span = w + 420
      const x = ((((r.x * span + t * 9 * r.go) % span) + span) % span) - 210
      const list = []
      for (let i = 0; i < r.n; i++) {
        const a = noise(i + r.seed) * TAU
        const d = Math.sqrt(noise(i * 2.3 + r.seed))
        const px = x + cos(a) * d * r.n * 6 + sin(t * 0.3 + i) * 5
        list.push({ x: px, y: y + sin(a) * d * r.n * 1.9 + sin(px * 0.008 + t * 0.2) * 20, a: cos(px * 0.008 + t * 0.2) * 0.16 * r.go, sx: r.go, size: r.size * (0.8 + noise(i) * 0.4), wag: sin(t * 7 + i), fat: 0.3 })
      }
      return shoal(list, k.body)
    }
    if (r.kind === 'whale') {
      const span = w + r.size * 1.3
      const x = (((small ? 0.56 : 0.6) * span + t * 5) % span) - r.size * 0.65
      return one(A.whale, x, y + sin(t * 0.12) * 12, r.size, 1, -0.05, t, k)
    }
    if (r.kind === 'light') {
      const x = r.x * w + sin(t * 0.16 + r.seed) * 30
      const face = still || cos(t * 0.16 + r.seed) > 0 ? 1 : -1
      const who = A.CARRIERS[r.who]
      const up = sin(t * 0.3 + r.seed) * 14
      one(who.draw, x, y + up, r.size, face, 0, t + r.seed, k)
      c.globalCompositeOperation = 'lighter'
      c.drawImage(glow, x + who.x * r.size * face - 32, y + up + who.y * r.size - 32, 64, 64)
      c.globalCompositeOperation = 'source-over'
      return
    }
    if (r.kind === 'squid') return one(A.squid, r.x * w + sin(t * 0.1 + r.seed) * 40, y, r.size, r.x < 0.5 ? 1 : -1, -0.5, t + r.seed, k)
    one(A.jelly, r.x * w + sin(t * 0.12 + r.seed) * 12, y + sin(t * 0.4 + r.seed) * 12, r.size, 1, 0.08, t + r.seed, k)
  }

  /* ---------- midnight ---------- */

  function shine(t, dt) {
    if (!lights.length) return
    const at = stage.getBoundingClientRect()
    const from = places.crossing.top + (places.crossing.bottom - places.crossing.top) * 0.05
    // how much of the crossing is behind us: the lights come on one after another along it
    const come = clamp((view + h * 0.5 - from) / (places.crossing.bottom - h * 0.05 - from))
    if (at.top > h * 1.5 || at.bottom < -h * 0.4) {
      near = false
      stage.removeAttribute('data-near')
      gather = 0
      return
    }
    const here = at.top < h * 0.4 && at.bottom > h * 0.35
    const calling = here && (still || performance.now() - moved > IDLE)
    gather = still ? 1 : clamp(gather + (calling ? dt / GATHER : -dt / SCATTER))
    if (gather > 0.93 !== near) {
      near = gather > 0.93
      stage.toggleAttribute('data-near', near)
    }
    const past = min(0, at.bottom - h) // leaves with the page once the stage does
    const n = lights.length
    lights.forEach((l, i) => {
      const lit = still || gather > 0.2 || come > 0.04 + l.order * 0.9
      l.on = still ? 1 : clamp(l.on + (lit ? dt * 1.6 : -dt * 1.2))
      if (l.on <= 0) return
      const g = ease(clamp(gather * 1.35 - (0.35 * i) / n))
      const roamX = l.fx * w + sin(t * 0.23 + l.seed) * 34
      const roamY = l.fy * h + sin(t * 0.31 + l.seed * 2) * 26 + max(0, at.top) * 0.22 + past
      const sx = l.sx + sin(t * 0.8 + l.seed) * 2
      const sy = l.sy + at.top + sin(t * 1.1 + l.seed) * 2.5
      const bow = sin(g * PI) * 40 * (i % 2 ? 1 : -1)
      const x = roamX + (sx - roamX) * g
      const y = roamY + (sy - roamY) * g + bow
      const speed = still ? 0 : (x - (l.x ?? x)) / max(dt, 0.008)
      l.x = x
      const facing = abs(speed) > 25 ? Math.sign(speed) : cos(t * 0.23 + l.seed) > 0 || g > 0.9 ? 1 : -1
      l.dir += (facing - l.dir) * min(1, dt * 7)
      const dir = abs(l.dir) < 0.15 ? 0.15 * (l.dir < 0 ? -1 : 1) : l.dir
      const who = A.CARRIERS[l.kind % A.CARRIERS.length]
      const size = l.size * who.size * (0.7 + 0.3 * g)
      const base = waterAt(view + y)
      const body = mix(base, [58, 104, 136], (0.34 + 0.42 * g) * l.on)
      c.save()
      c.translate(x, y)
      c.scale(size * dir, size)
      who.draw(c, { body: css(body), deep: css(mix(base, body, 0.62)), pale: css(mix(body, tint.light, 0.5 * l.on)) }, t + l.seed)
      c.restore()
      c.globalCompositeOperation = 'lighter'
      const flash = l.on < 1 ? 1 + sin(l.on * PI) * 0.8 : 1
      const r = (small ? 27 : 34) * (0.8 + 0.3 * g) * flash * (1 + 0.08 * sin(t * 1.7 + l.seed))
      c.globalAlpha = l.on * (0.82 + 0.18 * g)
      c.drawImage(glow, x + who.x * size * dir - r, y + who.y * size - r, r * 2, r * 2)
      c.globalAlpha = 1
      c.globalCompositeOperation = 'source-over'
    })
  }

  /* ---------- light from above ---------- */

  function sun(t) {
    const day = pow(daylight(view + h * 0.5), 1.9)
    if (day <= 0.004) return
    const from = max(0, line - view)
    const tone = mix(tint.surface, tint.pale, 0.55)
    let g = c.createLinearGradient(0, from, 0, from + h * 0.78)
    g.addColorStop(0, css(tone, from > 0 ? 0 : 0.42 * day))
    g.addColorStop(0.09, css(tone, 0.42 * day))
    g.addColorStop(0.4, css(tone, 0.17 * day))
    g.addColorStop(1, css(tone, 0))
    c.fillStyle = g
    c.fillRect(0, from, w, h)
    g = c.createLinearGradient(0, from, 0, from + h * 0.95)
    g.addColorStop(0, css(tint.pale, 0.3 * day * day))
    g.addColorStop(1, css(tint.pale, 0))
    c.fillStyle = g
    const beams = small ? 5 : 9
    for (let i = 0; i < beams; i++) {
      const x = ((i + 0.5 + 0.3 * sin(i * 5.1)) / beams) * w * 1.15 + sin(t * 0.11 + i * 1.9) * 26
      const thin = (small ? 14 : 26) * (0.6 + noise(i) * 1.1) * (0.8 + 0.3 * sin(t * 0.33 + i * 2.7))
      const lean = -(0.16 + 0.05 * sin(i)) * h
      c.beginPath()
      c.moveTo(x - thin * 0.5, from)
      c.lineTo(x + thin * 0.5, from)
      c.lineTo(x + thin * 2.3 + lean, from + h * 0.95)
      c.lineTo(x - thin * 2.3 + lean, from + h * 0.95)
      c.fill()
    }
  }

  function snow(t) {
    const day = 1 - night(view + h / 2)
    for (let plane = 0; plane < 3; plane++) {
      const r = [0.8, 1.3, 2.1][plane] * (small ? 0.85 : 1)
      c.fillStyle = css(tint.pale, [0.3, 0.36, 0.26][plane] * (0.75 + 0.25 * day))
      c.beginPath()
      for (const f of specks) {
        if (f.plane !== plane) continue
        const span = h + 20
        const y = ((((f.y * span + t * f.fall - view * (still ? 1 : f.p)) % span) + span) % span) - 10
        const x = f.x * w + sin(t * 0.25 + f.seed) * 9
        c.moveTo(x + r, y)
        c.arc(x, y, r, 0, TAU)
      }
      c.fill()
    }
  }

  function read() {
    // read a little above the middle of the window; at the very top, at the top
    const at = view + window.innerHeight * 0.44 * clamp(view / (window.innerHeight * 0.5))
    const deep = along(at, scale)
    const text = Math.round(deep >= 1000 ? Math.round(deep / 5) * 5 : deep).toLocaleString('en')
    if (metres.textContent !== text) metres.textContent = text
    let i = 0
    while (i < marks.length - 1 && at >= marks[i + 1].y) i++
    const next = marks[i + 1]
    const u = next ? clamp((at - marks[i].y) / (next.y - marks[i].y || 1)) : 0
    needle.style.transform = `translateY(${(marks[i].at - marks[0].at + (next ? next.at - marks[i].at : 0) * u).toFixed(1)}px)`
    // far below the last named zone, in unlabelled water, no name is the current one
    const name = at > marks[i].end + h ? '' : marks[i].id
    if (name !== zone) {
      zone = name
      onZone(zone)
    }
  }

  function draw(dt) {
    view = window.scrollY - top
    read()
    const t = clock
    c.setTransform(ratio, 0, 0, ratio, 0, 0)
    c.clearRect(0, 0, w, h)
    const from = line - view
    if (from > h) return
    c.save()
    if (from > 0) {
      c.beginPath()
      c.rect(0, from, w, h)
      c.clip()
    }
    for (const r of roamers) if (r.p <= 1) roam(r, t)
    for (const b of berths) berth(b, t)
    for (const r of roamers) if (r.p > 1) roam(r, t)
    shine(t, dt)
    c.globalCompositeOperation = 'destination-out'
    const held = stage ? stage.getBoundingClientRect().top : 0
    for (const r of clears) {
      const y = r.held ? r.y + held : r.y - view
      if (y < h + 40 && y + r.h > -40) clear({ x: r.x, y, w: r.w, h: r.h })
    }
    c.globalCompositeOperation = 'destination-over'
    sun(t)
    c.globalCompositeOperation = 'source-over'
    snow(t)
    c.restore()
  }

  /* ---------- running, and not running ---------- */

  const tick = (now) => {
    frame = requestAnimationFrame(tick)
    const dt = clamp((now - before) / 1000, 0, 0.12)
    before = now
    clock += dt
    const start = performance.now()
    draw(dt)
    // a computer that draws slowly gets fewer pixels
    cost += (performance.now() - start - cost) * 0.03
    if (cost > 14 && ratio > 1) measure()
  }
  const run = () => {
    cancelAnimationFrame(frame)
    frame = 0
    still = calm.matches
    if (!w) return
    if (still) draw(0)
    else if (seen && !document.hidden) {
      before = performance.now()
      frame = requestAnimationFrame(tick)
    }
  }
  const onScroll = () => {
    // a nudge of a few pixels does not frighten anything
    if (abs(window.scrollY - settled) > 8 || performance.now() - moved < IDLE) {
      moved = performance.now()
      settled = window.scrollY
    }
    if (still) draw(0)
  }

  const eye = new IntersectionObserver(([e]) => {
    seen = e.isIntersecting
    run()
  })
  let wait = 0
  const grown = new ResizeObserver(() => {
    cancelAnimationFrame(wait)
    wait = requestAnimationFrame(() => {
      measure()
      if (still || !frame) draw(0)
    })
  })
  eye.observe(root)
  grown.observe(root)
  grown.observe(canvas)
  window.addEventListener('scroll', onScroll, { passive: true })
  document.addEventListener('visibilitychange', run)
  calm.addEventListener('change', run)
  measure()
  run()

  return {
    stop() {
      cancelAnimationFrame(frame)
      cancelAnimationFrame(wait)
      eye.disconnect()
      grown.disconnect()
      window.removeEventListener('scroll', onScroll)
      document.removeEventListener('visibilitychange', run)
      calm.removeEventListener('change', run)
      stage?.removeAttribute('data-near')
    },
  }
}
