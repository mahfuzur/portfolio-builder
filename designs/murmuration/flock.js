// The flock: three layers of birds that stay close, keep apart and face the way their neighbours face,
// inside a loose body that folds and pours. Now and then every bird is given a point of a shape and drawn to it.
import { random } from './shapes'

const TAU = Math.PI * 2
const LAYERS = 3 // 0 far, 1 middle, 2 near
const CELL = 15
const NEAR = 9 // neighbours a bird listens to at most
const LOOSE = 10 // seconds in the air between two gatherings
const FLOOR = 700

const mix = (a, b, t) => a + (b - a) * t
const rgb = (hex) => {
  const h = hex.length === 4 ? hex.replace(/[^#]/g, '$&$&') : hex
  return [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16))
}
const blend = (a, b, t) => `rgb(${rgb(a).map((v, i) => Math.round(mix(v, rgb(b)[i], t))).join(',')})`

export function createFlock(canvas, { count, colors, hold }) {
  const ctx = canvas.getContext('2d')
  if (!ctx) return null
  const rand = random(107)
  const max = count
  const f = () => new Float32Array(max)
  const [px, py, vx, vy, head, tx, ty, wait, home, reach, pace, beat, pull] = Array.from({ length: 13 }, f)
  const layer = new Uint8Array(max)
  let n = 0
  let most = max // fewer once the computer has shown it is slow
  let w = 0
  let h = 0
  let dpr = 1
  let zone = { x: 0, y: 0, w: 1, h: 1 }
  let time = 0
  let since = 0 // since the last order: gather, or let go
  let mode = 'loose'
  let shape = null // { points, gap, rest: 'word' | 'perch' }
  let first = true
  let still = false
  let hidden = false
  let lean = 0
  let away = null // the side the flock is wheeling to: -1, 1, or 0 for straight up
  let raf = 0
  let last = 0
  let spent = 0
  let frames = 0
  const body = { x: 0, y: 0 }
  let puff = { t: 3, x: 0 }

  for (let i = 0; i < max; i++) {
    layer[i] = [2, 1, 0, 2, 1, 2, 0, 2, 1, 0][i % 10]
    home[i] = rand()
    reach[i] = Math.pow(rand(), 0.68) // thicker at the heart
    pace[i] = 0.75 + rand() * 0.5
    beat[i] = rand() * TAU
  }

  const depth = [0.86, 1, 1.12]
  const place = (i, out) => {
    // the body of the flock: a loop that folds over itself while the birds run round it
    const a = home[i] * TAU + time * 0.42 * pace[i]
    // knots run round the loop, so the cloud is dense in some places and thin in others
    const r = reach[i] * depth[layer[i]] * (1 + 0.34 * Math.sin(2 * a - time * 0.8))
    const flat = shape?.low ? 0.6 : 1
    const A = Math.min(zone.w * 0.27, 300)
    const B = Math.min(zone.h * 0.27, 112) * flat
    const x = A * r * Math.cos(a) * (1 + 0.24 * Math.sin(time * 0.31)) + A * 0.42 * r * Math.sin(2 * a + time * 0.37)
    const y = B * r * Math.sin(a) + B * 0.55 * r * Math.sin(2 * a + time * 0.29 + 1) + B * 0.5 * Math.sin((x / A) * 2.2 + time * 0.53)
    const t = 0.26 * Math.sin(time * 0.19)
    out[0] = body.x + x * Math.cos(t) - y * Math.sin(t)
    out[1] = body.y + x * Math.sin(t) + y * Math.cos(t) - (layer[i] === 0 ? 10 : 0)
  }

  function steer(dt) {
    let x = zone.x + zone.w / 2
    let y = zone.y + zone.h * (shape?.low ? 0.7 : 0.52)
    if (away !== null) {
      x = away ? (away < 0 ? w * 0.14 : w * 0.86) : w / 2
      y = away ? zone.y + zone.h * 0.78 : zone.y + zone.h * 0.3
    } else if (lean) {
      x += lean * zone.w * 0.26
      y += zone.h * 0.12
    } else {
      // waiting: back and forth between the two landmarks
      x += Math.sin(time * 0.24) * zone.w * 0.17
      y += Math.sin(time * 0.41) * zone.h * 0.08
    }
    const k = 1 - Math.exp(-dt * (away !== null ? 2.6 : 0.9))
    body.x += (x - body.x) * k
    body.y += (y - body.y) * k
  }

  let heads = new Int32Array(0)
  const link = new Int32Array(max)
  const spot = [0, 0]

  function step(dt) {
    time += dt
    since += dt
    steer(dt)
    const gather = mode === 'gather'
    const cols = Math.ceil(w / CELL) + 3
    const rows = Math.ceil(h / CELL) + 3
    const size = cols * rows * LAYERS
    if (heads.length !== size) heads = new Int32Array(size)
    heads.fill(-1)
    const at = (i) => {
      const cx = Math.max(0, Math.min(cols - 1, Math.floor(px[i] / CELL) + 1))
      const cy = Math.max(0, Math.min(rows - 1, Math.floor(py[i] / CELL) + 1))
      return (layer[i] * rows + cy) * cols + cx
    }
    for (let i = 0; i < n; i++) {
      const c = at(i)
      link[i] = heads[c]
      heads[c] = i
    }

    if (gather && shape.rest === 'perch') {
      puff.t -= dt
      if (puff.t < -1.1) puff = { t: 2 + rand() * 3, x: rand() * w }
    }

    for (let i = 0; i < n; i++) {
      const held = gather && since > wait[i] ? 1 : 0
      pull[i] += (held - pull[i]) * Math.min(1, dt * (held ? 4 : 2.2))
      const p = pull[i]
      let ax = 0
      let ay = 0

      if (p < 0.98) {
        // the three plain rules, among the birds of the same layer
        let seen = 0
        let sx = 0
        let sy = 0
        let mx = 0
        let my = 0
        let gx = 0
        let gy = 0
        const c = at(i)
        for (let dy = -1; dy <= 1 && seen < NEAR; dy++)
          for (let dx = -1; dx <= 1 && seen < NEAR; dx++) {
            const k = c + dy * cols + dx
            if (k < 0 || k >= size) continue
            for (let j = heads[k]; j >= 0 && seen < NEAR; j = link[j]) {
              if (j === i) continue
              const ex = px[i] - px[j]
              const ey = py[i] - py[j]
              const d = ex * ex + ey * ey
              if (d > CELL * CELL * 2) continue
              seen++
              mx += vx[j]
              my += vy[j]
              gx += px[j]
              gy += py[j]
              if (d < 60) {
                const q = 1 / (d + 6)
                sx += ex * q
                sy += ey * q
              }
            }
          }
        if (seen) {
          ax += (mx / seen - vx[i]) * 1.5 + (gx / seen - px[i]) * 1.2 + sx * 190
          ay += (my / seen - vy[i]) * 1.5 + (gy / seen - py[i]) * 1.2 + sy * 190
        }
        place(i, spot)
        const k = away !== null ? 3.4 : 1.7
        ax += (spot[0] - px[i]) * k - vx[i] * 0.5
        ay += (spot[1] - py[i]) * k - vy[i] * 0.5
        // the words on the horizon are kept clear, and so is the edge of the sky
        if (away === null) ay -= Math.max(0, py[i] - (zone.y + zone.h - 34)) * 14
        ay += Math.max(0, 26 - py[i]) * 12
      }

      let nx = vx[i] + ax * dt * (1 - p)
      let ny = vy[i] + ay * dt * (1 - p)
      if (p > 0.01) {
        let gx = tx[i]
        let gy = ty[i]
        if (puff.t < 0 && shape.rest === 'perch') {
          const d = Math.abs(gx - puff.x)
          if (d < 90) gy -= (90 - d) * (0.5 + 0.5 * pace[i])
        }
        const ex = gx - px[i]
        const ey = gy - py[i]
        const d = Math.hypot(ex, ey)
        // fly in on a curve, so the flock swirls into the word and does not snap to it
        const turn = Math.min(0.9, d / 420) * (layer[i] === 1 ? -1 : 1)
        const s = Math.min(d * 3.6, 560) / (d || 1)
        const wx = (ex * Math.cos(turn) - ey * Math.sin(turn)) * s
        const wy = (ex * Math.sin(turn) + ey * Math.cos(turn)) * s
        const k = Math.min(1, dt * 7) * p
        nx += (wx - nx) * k
        ny += (wy - ny) * k
      }
      const sp = Math.hypot(nx, ny) || 1
      const top = p > 0.5 ? 600 : away !== null ? 430 : 215
      const low = 62 * (1 - p)
      const to = sp > top ? top + (sp - top) * 0.9 : sp < low ? low : sp
      nx *= to / sp
      ny *= to / sp
      vx[i] = nx
      vy[i] = ny
      px[i] += nx * dt
      py[i] += ny * dt

      const aim = to > 26 ? Math.atan2(ny, nx) : rest(i)
      let turn = aim - head[i]
      turn -= Math.round(turn / TAU) * TAU
      head[i] += turn * Math.min(1, dt * 9)
    }

    if (gather) {
      const keep = shape.rest === 'perch' ? Infinity : 2.7 + (first ? hold * 1.75 : hold)
      if (since > keep) letGo()
    } else if (since > LOOSE && shape && away === null) {
      gatherNow(0)
    }
  }

  // the way a bird faces when it hangs in a word (into the wind) or sits on a reed (upright)
  const rest = (i) => (shape?.rest === 'perch' ? -1.45 + Math.sin(beat[i]) * 0.3 : -0.28 + Math.sin(beat[i] * 3) * 0.62)

  function letGo() {
    mode = 'loose'
    since = 0
    first = false
  }

  function gatherNow(delay) {
    mode = 'gather'
    since = 0
    away = null
    for (let i = 0; i < n; i++) wait[i] = delay + rand() * 0.75
  }

  // Gives every bird a point: both are sorted into columns and matched in order, so few paths cross.
  function assign() {
    const pts = shape.points
    const cols = 36
    const sort = (X, Y) => {
      const ids = Array.from({ length: n }, (_, i) => i).sort((a, b) => X(a) - X(b))
      const per = Math.ceil(n / cols)
      const out = []
      for (let c = 0; c < n; c += per) out.push(...ids.slice(c, c + per).sort((a, b) => Y(a) - Y(b)))
      return out
    }
    const birds = sort((i) => px[i], (i) => py[i])
    const spots = sort((i) => pts[i * 2], (i) => pts[i * 2 + 1])
    birds.forEach((b, k) => {
      // a few never quite join: they hang about the edges of the word
      const stray = shape.stray && b % 19 === 5 ? shape.stray * (0.2 + ((home[b] * 7919) % 1)) : 0
      tx[b] = pts[spots[k] * 2] + Math.cos(beat[b]) * stray
      ty[b] = pts[spots[k] * 2 + 1] + Math.sin(beat[b]) * stray * 0.7
    })
  }

  // [loose, held]: when the flock tightens it tightens in depth too, so the far birds come nearer and darken
  const inks = [
    [blend(colors.haze, colors.ink, 0.12), blend(colors.haze, colors.ink, 0.62)],
    [blend(colors.haze, colors.ink, 0.6), blend(colors.haze, colors.ink, 0.88)],
    [colors.ink, colors.ink],
  ]
  const wide = [0.95, 1.25, 1.62]
  const long = [2.2, 2.9, 3.6]

  function draw() {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.clearRect(0, 0, w, h)
    ctx.lineCap = 'round'
    const close = shape ? Math.max(0.8, Math.min(1.3, shape.gap / 3.9)) : 1
    // in the thin letters of a small screen a long dash would blur the edge
    const short = shape ? Math.max(0.68, Math.min(1, (shape.stem || 99) / 17)) : 1
    // how far the flock has gathered, from 0 in the open sky to 1 in a shape
    let together = 0
    for (let i = 0; i < n; i += 7) together += pull[i]
    together /= Math.ceil(n / 7)
    for (let l = 0; l < LAYERS; l++) {
      ctx.strokeStyle = together > 0.5 ? inks[l][1] : inks[l][0]
      // a dark wave runs through a turning flock; three widths of dash carry it
      for (let band = 0; band < 3; band++) {
        ctx.lineWidth = wide[l] * mix([0.68, 1, 1.5][band], close * (1.55 - 0.55 * short), together)
        ctx.beginPath()
        for (let i = 0; i < n; i++) {
          if (layer[i] !== l) continue
          const wave = Math.sin(px[i] * 0.021 + py[i] * 0.012 - time * 2.3)
          if ((wave < -0.35 ? 0 : wave < 0.45 ? 1 : 2) !== band) continue
          const p = pull[i]
          const flap = still ? 0 : Math.sin(time * 13 * pace[i] + beat[i])
          const len = (long[l] * mix(1 + flap * 0.32, close * short * (1 + flap * 0.13), p)) / 2
          const c = Math.cos(head[i]) * len
          const s = Math.sin(head[i]) * len
          // birds in a word hang on the wind: they never sit quite still
          const ox = still ? 0 : Math.sin(time * 2.1 * pace[i] + beat[i]) * 0.7 * short * p
          const oy = still ? 0 : Math.cos(time * 1.7 * pace[i] + beat[i] * 2) * 0.7 * short * p
          ctx.moveTo(px[i] + ox - c, py[i] + oy - s)
          ctx.lineTo(px[i] + ox + c, py[i] + oy + s)
        }
        ctx.stroke()
      }
    }
  }

  function settle() {
    for (let i = 0; i < n; i++) {
      px[i] = tx[i]
      py[i] = ty[i]
      vx[i] = vy[i] = 0
      pull[i] = 1
      head[i] = rest(i)
    }
    mode = 'gather'
    since = 0
    away = null
    draw()
  }

  function frame(now) {
    raf = requestAnimationFrame(frame)
    const gone = Math.min(0.12, (now - last) / 1000)
    last = now
    const t0 = performance.now()
    const steps = Math.max(1, Math.ceil(gone / 0.021))
    for (let i = 0; i < steps; i++) step(gone / steps)
    draw()
    // on a slow computer fly fewer birds: looked at once a second or so, never below the floor
    spent += performance.now() - t0
    if (++frames === 60) {
      if (spent / 60 > 10 && n > FLOOR) n = most = Math.max(FLOOR, Math.round(n * 0.8))
      spent = frames = 0
    }
  }

  function run() {
    const go = !still && !hidden && w > 0
    if (go && !raf) {
      last = performance.now()
      raf = requestAnimationFrame(frame)
    } else if (!go && raf) {
      cancelAnimationFrame(raf)
      raf = 0
    }
  }

  const api = {
    get size() {
      return n
    },
    resize(width, height, birds) {
      dpr = Math.min(2, window.devicePixelRatio || 1)
      const fresh = !w
      const [kx, ky] = [width / (w || width), height / (h || height)]
      w = width
      h = height
      canvas.width = Math.round(w * dpr)
      canvas.height = Math.round(h * dpr)
      const before = n
      n = Math.min(most, birds)
      for (let i = 0; i < n; i++) {
        if (i < before) {
          px[i] *= kx
          py[i] *= ky
        } else {
          // the flock comes up out of the reeds
          px[i] = w * (0.5 + (rand() - 0.5) * 0.9)
          py[i] = h * (0.62 + rand() * 0.2)
          vx[i] = (rand() - 0.5) * 80
          vy[i] = -60 - rand() * 120
          head[i] = -1.2
        }
      }
      if (fresh) {
        body.x = w / 2
        body.y = h * 0.35
      }
    },
    // a new shape, and the piece of sky it hangs in
    form(next, sky, delay = 0) {
      zone = sky
      shape = next
      if (!shape) return letGo()
      assign()
      if (still) settle()
      else gatherNow(delay)
    },
    fly(side) {
      if (still) return
      away = side
      first = false
      mode = 'loose'
      since = 0
    },
    lean(side) {
      lean = side
    },
    still(on) {
      if (still === on) return
      still = on
      if (on && shape) {
        assign()
        settle()
      } else if (!on) letGo()
      run()
    },
    pause(on) {
      hidden = on
      run()
    },
    draw,
    stop() {
      cancelAnimationFrame(raf)
      raf = 0
    },
  }
  return api
}
