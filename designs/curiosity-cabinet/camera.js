// The eye and the light. One loop moves both: the camera travels between whole cabinet, shelf and
// object, and the beam drifts across the glass until an object is chosen, then swings over and holds.
import { OBJ, RISER, ROW } from './layout'

const CROSSING = 12000 // ms for the beam to cross the cabinet
const LEAN = Math.tan((13 * Math.PI) / 180) // of the beam; less in a tall narrow cabinet
const clamp = (v, a, b) => Math.min(Math.max(v, a), Math.max(a, b))
const inOut = (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2)
const outBack = (t) => 1 + 2.4 * (t - 1) ** 3 + 1.4 * (t - 1) ** 2

// Extents of an object around its spot: half width, height above, height below
export function extent(kind, spot, phone) {
  // on a phone the card alone, without its fern
  if (kind === 'card' && phone) return { half: 530, up: OBJ + 10, down: RISER, dx: -135 }
  if (kind === 'card') return { half: 660, up: OBJ + 10, down: RISER }
  if (kind === 'tags') return { half: 260, up: 520, down: 210 }
  if (kind === 'drawer') return { half: spot.w / 2 + 30, up: 230, down: 20 }
  return { half: 310, up: OBJ, down: RISER + 26 }
}

// The whole cabinet: as large as fits. On a phone, and when the shelves would be too low to
// make out, it keeps its size and the page scrolls.
export function whole(a, vp) {
  const phone = a.most === 2
  const over = phone ? 24 : Math.max(140, a.beside * 2)
  const pad = phone ? { t: 14, b: 60 } : { t: Math.round(vp.h * 0.022), b: 46 }
  const across = vp.w / (a.W + over)
  let s = Math.min(across, (vp.h - pad.t - pad.b) / a.H, 0.5)
  const least = (a.most === 6 ? 82 : 104) / ROW
  if (phone) s = Math.min(across, 0.5)
  else if (s < least) s = Math.min(across, least)
  const h = a.H * s
  const page = Math.max(vp.h, h + pad.t + pad.b)
  const y = pad.t + (page - h - pad.t - pad.b) * 0.7
  return { s, x: (vp.w - a.W * s) / 2, y, page }
}

// Where an object and its note stand on the screen at full zoom
export function frame(kind, spot, noted, vp, s0) {
  const e = { dx: 0, ...extent(kind, spot, vp.w < 600) }
  const bar = 66
  const side = vp.w >= 1000 || vp.w > vp.h * 1.15
  const pad = vp.w < 600 ? 16 : 40
  let room = { x: pad, y: bar, w: vp.w - 2 * pad, h: vp.h - bar - pad }
  let sheet = null
  if (noted && side) {
    const w = Math.min(kind === 'drawer' ? 560 : 470, vp.w * 0.42)
    const gap = Math.max(vp.w * 0.05, 24)
    sheet = { x: vp.w - w - gap, y: bar, w, h: vp.h - bar - 32 }
    room = { ...room, x: gap, w: sheet.x - gap * 1.5 }
  } else if (noted) {
    const w = Math.min(vp.w - 2 * pad, 620)
    const share = kind === 'card' || kind === 'drawer' ? 0.34 : vp.w < 600 ? 0.46 : 0.52
    const h = (vp.h - bar) * share
    room = { ...room, h }
    sheet = { x: (vp.w - w) / 2, y: bar + h + 14, w, h: vp.h - bar - h - 14 - pad / 2 }
  }
  const s = clamp(Math.min(room.w / (2 * e.half), room.h / (e.up + e.down)), s0, 1.5)
  const ox = room.x + room.w / 2 - e.dx * s
  const oy = room.y + room.h / 2 + ((e.up - e.down) / 2) * s
  return { s, x: ox - spot.x * s, y: oy - spot.y * s, ox, oy, sheet, side }
}

export function shelf(a, spot, vp, s0, s2) {
  const cells = a.most === 6 ? 3.5 : a.most === 4 ? 2.1 : 1.3
  const s = clamp(Math.min(vp.w / (cells * a.frame.cell), (vp.h - 90) / ROW), s0 * 1.4, Math.max(s2 * 0.82, s0 * 1.4))
  const pan = limits(a, vp, s)
  return { s, x: clamp(vp.w / 2 - spot.x * s, ...pan.x), y: clamp((vp.h + 30) / 2 - (spot.y - 140) * s, ...pan.y) }
}

// how far the view may be dragged at a given zoom
export function limits(a, vp, s) {
  const x = [vp.w - (a.W + 150) * s, 150 * s]
  const y = [vp.h - (a.H + 120) * s, 70 + 60 * s]
  return { x: x[0] > x[1] ? [(vp.w - a.W * s) / 2, (vp.w - a.W * s) / 2] : x, y: y[0] > y[1] ? [(vp.h - a.H * s) / 2, (vp.h - a.H * s) / 2] : y }
}

export class Rig {
  constructor(on) {
    this.on = on // what to move: { world, dark, light, shine, lens }
    this.cam = { x: 0, y: 0, s: 0.2 }
    this.beam = { x: 0, y: 0, k: LEAN, dim: 0.66 }
    this.run = null
    this.swing = null
    this.raf = 0
    this.last = 0
    this.asleep = false
    this.tick = this.tick.bind(this)
  }

  set({ a, still, beam }) {
    const first = !this.a
    this.a = a
    this.still = still
    this.lit = beam && !still
    this.wide = Math.max(a.W * 0.2, 640)
    this.mid = (a.frame.top + a.bottom) / 2
    const tall = a.bottom - a.frame.top
    this.lean = Math.min(LEAN, (a.W * 0.35) / tall)
    // the light is coming up to the calling card when the visitor arrives
    const { card } = a.spots
    if (first) this.beam.x = card.x - this.wide * 0.6 - this.lean * (this.mid - card.y)
    if (!this.held) this.beam = { ...this.beam, x: Math.min(this.beam.x, a.W), y: this.mid, k: this.lean, dim: 0.66 }
    // far enough on either side for every shelf to be dark when the beam starts again
    this.span = a.W + this.wide * 1.5 + this.lean * tall
    this.wake()
  }

  // go to a view; the beam holds on `spot`, or drifts again without one
  go(cam, spot, { cut, first, focus } = {}) {
    const now = performance.now()
    const quick = cut || this.still
    if (quick) {
      this.cam = { ...cam }
      this.run = null
      this.on.world.style.willChange = ''
    } else {
      this.run = { from: { ...this.cam }, to: cam, at: focus || spot, t0: now + (first ? 620 : 0), ms: first ? 1500 : 950 }
      this.on.world.style.willChange = 'transform'
    }
    this.held = Boolean(spot)
    if (this.lit) {
      // the same line of light, measured at the new object's height
      const y = spot ? spot.y - 160 : this.mid
      const b = this.beam
      this.beam = { ...b, x: b.x + b.k * (b.y - y), y }
      const to = spot ? { x: spot.x, k: -this.lean * 0.35, dim: 1 } : { x: null, k: this.lean, dim: 0.66 }
      if (cut) this.beam = { ...this.beam, ...to, x: to.x ?? this.beam.x }
      this.swing = cut ? null : { from: { ...this.beam }, to, t0: now, ms: first ? 1500 : 900 }
    }
    this.wake()
  }

  settled() {
    return !this.run
  }

  wake() {
    if (!this.raf && !this.asleep) {
      this.last = performance.now()
      this.raf = requestAnimationFrame(this.tick)
    }
  }

  sleep(yes) {
    this.asleep = yes
    if (yes) {
      cancelAnimationFrame(this.raf)
      this.raf = 0
    } else this.wake()
  }

  tick(now) {
    this.raf = 0
    const dt = Math.min(now - this.last, 60)
    this.last = now
    const { run, swing, beam, a } = this
    if (run) {
      const t = clamp((now - run.t0) / run.ms, 0, 1)
      const e = inOut(t)
      const s = Math.exp(Math.log(run.from.s) * (1 - e) + Math.log(run.to.s) * e)
      const p = run.at || { x: a.W / 2, y: a.H / 2 }
      const sx = (run.from.x + p.x * run.from.s) * (1 - e) + (run.to.x + p.x * run.to.s) * e
      const sy = (run.from.y + p.y * run.from.s) * (1 - e) + (run.to.y + p.y * run.to.s) * e
      this.cam = { s, x: sx - p.x * s, y: sy - p.y * s }
      if (t === 1) {
        this.cam = { ...run.to }
        this.run = null
        this.on.world.style.willChange = ''
        this.landed?.()
      }
    }
    if (this.lit) {
      if (swing) {
        const t = clamp((now - swing.t0) / swing.ms, 0, 1)
        const e = outBack(t)
        const { from, to } = swing
        if (to.x !== null) beam.x = from.x + (to.x - from.x) * e
        beam.k = from.k + (to.k - from.k) * e
        beam.dim = from.dim + (to.dim - from.dim) * Math.min(1, t * 1.6)
        if (t === 1) this.swing = null
      }
      if (!this.held) {
        beam.x += (this.span * dt) / CROSSING
        if (beam.x > (a.W + this.span) / 2) beam.x = (a.W - this.span) / 2
      }
    }
    this.paint()
    if (this.run || (this.lit && (this.swing || !this.held))) this.wake()
  }

  paint() {
    const { cam, beam, a, on } = this
    on.world.style.transform = `translate(${cam.x}px, ${cam.y}px) scale(${cam.s})`
    if (this.lit) {
      const k = beam.k
      // each layer is three cabinets wide with the light at its middle
      const put = (el, top) => {
        if (el) el.style.transform = `matrix(1, 0, ${-k}, 1, ${beam.x + k * (beam.y - top)}, 0)`
      }
      put(on.dark, a.frame.top)
      put(on.light, -2400)
      if (on.dark) on.dark.style.opacity = beam.dim
      if (on.shine) on.shine.style.transform = `translateX(${(a.W / 2 - beam.x) * 0.09}px)`
    }
    this.moved?.()
  }

  stop() {
    cancelAnimationFrame(this.raf)
    this.raf = 0
    this.asleep = true
  }
}
