// The live web: springs, pointer, view and the lines. React draws the nodes once; this moves them.
import { field, hidden, solve } from './layout.js'

const HOME = 46 // pull of a node towards its place at rest
const LINK = 64 // stiffness of a link
const DAMP = 6.6 // little enough to overshoot once
const PUSH = 150 // how hard two overlapping boxes part
const PUSHES_AT = 6 // clear space that counts as touching
const STEP = 1 / 120
const BURST = 1.9 // seconds until the springs have their full strength
const DATE = 11.5
const TWICE = 350 // milliseconds between the presses of a double-click

const clamp = (v, a, b) => Math.min(b, Math.max(a, v))
const rgb = (hex) => {
  const h = hex.length < 6 ? hex.slice(1).replace(/./g, '$&$&') : hex.slice(1)
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16))
}
const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t))
const css = (c, alpha = 1) => `rgba(${c[0]},${c[1]},${c[2]},${alpha})`

export class Web {
  constructor({ stage, world, canvas, reduced, settled, colors, on }) {
    Object.assign(this, { stage, world, canvas, reduced, settled: reduced || settled, on })
    this.ctx = canvas.getContext('2d')
    this.colors = { ground: rgb(colors.ground), ink: rgb(colors.ink), link: rgb(colors.link) }
    this.nodes = []
    this.links = []
    this.by = {}
    this.cam = { x: 0, y: 0, k: 1 }
    this.aim = null
    this.pointers = new Map()
    this.grip = null // the node under the pointer: { id, moved, ... }
    this.held = null // the node being pulled
    this.look = { selected: null, lit: null, dark: new Set() }
    this.card = null
    this.age = this.settled ? 99 : 0
    this.last = { id: null, t: 0, x: 0, y: 0 }
    this.mono = getComputedStyle(stage).getPropertyValue('--ng-mono') || 'monospace'
    this.frame = this.frame.bind(this)

    const listen = (el, type, fn, opt) => {
      el.addEventListener(type, fn, opt)
      return () => el.removeEventListener(type, fn, opt)
    }
    this.off = [
      listen(stage, 'pointerdown', (e) => this.down(e)),
      listen(stage, 'pointermove', (e) => this.move(e)),
      listen(stage, 'pointerup', (e) => this.up(e)),
      listen(stage, 'pointercancel', (e) => this.up(e, true)),
      listen(stage, 'wheel', (e) => this.wheel(e), { passive: false }),
      listen(stage, 'dragstart', (e) => e.preventDefault()),
      // focusing a node outside the view must not scroll the stage under the canvas
      listen(stage, 'scroll', () => (stage.scrollTop = stage.scrollLeft = 0)),
    ]
    this.measureStage()
  }

  destroy() {
    cancelAnimationFrame(this.raf)
    clearTimeout(this.wait)
    this.off.forEach((f) => f())
  }

  measureStage() {
    this.W = this.stage.clientWidth
    this.H = this.stage.clientHeight
    const d = Math.min(2, window.devicePixelRatio || 1)
    this.canvas.width = Math.round(this.W * d)
    this.canvas.height = Math.round(this.H * d)
    this.density = d
    this.wake()
  }

  // the part of the stage that no card or button covers
  space(withCard = true) {
    const s = this.W < 600 ? { l: 10, r: 10, t: 14, b: 112 } : { l: 26, r: 26, t: 66, b: 78 }
    const c = withCard && this.card
    if (c) {
      if (c.dataset.at === 'sheet') s.b = c.offsetHeight + 22
      else s[c.dataset.at === 'left' ? 'l' : 'r'] = c.offsetWidth + 40
    }
    return { x: s.l, y: s.t, w: Math.max(80, this.W - s.l - s.r), h: Math.max(80, this.H - s.t - s.b) }
  }

  /* ------------------------------------------------------------ the graph */

  // bodies: [{ id, kind, el, w, h, s, r?, from? }]
  setGraph(graph, bodies) {
    const old = this.by
    const first = !this.nodes.length
    const space = this.space(false)
    // a phone gets a tall web to travel down, wide enough to read, instead of a small copy of everything
    const box =
      this.W < 600
        ? (() => {
            const all = field(bodies, space, 0.36)
            const w = space.w / 0.9
            return { w, h: Math.max(space.h / 0.9, (all.w * all.h) / w) }
          })()
        : field(bodies, space)
    this.box = box
    let start = null
    if (!first && bodies.some((b) => b.from)) {
      start = {}
      bodies.forEach((b, i) => {
        const o = old[b.id] || old[b.from]
        if (o) start[b.id] = old[b.id] ? { x: o.hx, y: o.hy } : { x: o.hx + Math.cos(i * 2.4) * 30, y: o.hy + Math.sin(i * 2.4) * 30 }
      })
    }
    const at = solve(bodies, graph.links, box, { start, tries: bodies.length > 45 ? 4 : 10 })
    this.nodes = bodies.map((b) => {
      const h = at[b.id]
      const o = old[b.id]
      const n = { ...b, hx: h.x, hy: h.y, vx: 0, vy: 0, fx: 0, fy: 0, pin: o?.pin || false, near: false }
      if (o) Object.assign(n, { x: o.x, y: o.y, vx: o.vx, vy: o.vy })
      else if (this.settled && !old[b.from]) Object.assign(n, { x: h.x, y: h.y })
      else if (old[b.from]) Object.assign(n, { x: old[b.from].x + h.x * 0.01, y: old[b.from].y + h.y * 0.01 })
      else {
        // stacked on the person, with a shove outwards
        const d = Math.hypot(h.x, h.y) || 1
        const shove = b.r ? 0 : 260 + d * 1.5
        Object.assign(n, { x: (h.x / d) * 4, y: (h.y / d) * 4, vx: (h.x / d) * shove, vy: (h.y / d) * shove })
      }
      if (this.reduced && o && !start) Object.assign(n, { x: h.x, y: h.y })
      return n
    })
    this.by = Object.fromEntries(this.nodes.map((n) => [n.id, n]))
    this.links = graph.links
      .filter((l) => this.by[l.a] && this.by[l.b])
      .map((l) => {
        const a = this.by[l.a]
        const b = this.by[l.b]
        return { ...l, a, b, rest: Math.hypot(a.hx - b.hx, a.hy - b.hy) || 1, cx: 0, cy: 0, ux: 0, uy: 0, glow: 0, fade: 1, fresh: true }
      })
    this.placeDates()
    if (first) this.begin()
    else if (!this.look.selected) this.home()
    this.wake()
  }

  // Where on its line each date sits: the clear spot nearest the middle, or nowhere if there is none.
  placeDates() {
    if (!this.ctx) return
    this.ctx.font = `400 ${DATE}px ${this.mono}`
    const taken = []
    for (const l of this.links) {
      if (!l.date) continue
      l.spot = null
      const { a, b } = l
      const ux = (b.hx - a.hx) / l.rest
      const uy = (b.hy - a.hy) / l.rest
      const w = this.ctx.measureText(l.date).width + 6
      const from = hidden(a, ux, uy, this.rim(a, ux, uy)) + w / 2
      const to = l.rest - hidden(b, -ux, -uy, this.rim(b, ux, uy)) - w / 2
      if (to < from) continue
      const free = (d) => {
        // three points along the text stand for it
        for (const e of [-0.42, 0, 0.42]) {
          const x = a.hx + ux * (d + w * e)
          const y = a.hy + uy * (d + w * e)
          if (taken.some((t) => Math.hypot(t.x - x, t.y - y) < 15)) return false
          for (const n of this.nodes) {
            if (n.r ? Math.hypot(x - n.hx, y - n.hy) < n.r + 5 : Math.abs(x - n.hx) < n.w / 2 + 8 && y > n.hy - n.s / 2 - 8 && y < n.hy + n.h - n.s / 2 + 8) return false
          }
        }
        return true
      }
      const mid = (from + to) / 2
      for (let i = 0; i <= 12 && l.spot === null; i++)
        for (const d of [mid + ((to - mid) * i) / 12, mid - ((mid - from) * i) / 12])
          if (free(d)) {
            l.spot = to > from ? (d - from) / (to - from) : 0.5
            for (const e of [-0.42, 0, 0.42]) taken.push({ x: a.hx + ux * (d + w * e), y: a.hy + uy * (d + w * e) })
            break
          }
    }
  }

  begin() {
    this.home()
    this.cam = this.aim
    this.aim = null
  }

  // the view the page opens with: everything, or on a phone the full width with the person in the middle
  home() {
    if (this.W >= 600 || this.nodes.length < 5) return this.fit()
    const s = this.space()
    const b = this.bounds()
    const k = clamp(s.w / (2 * Math.max(-b.l, b.r)), 0.74, 1.1)
    this.aim = { k, x: s.x + s.w / 2, y: s.y + s.h / 2 }
    this.wake()
  }

  bounds(list = this.nodes, rest = true) {
    const b = { l: Infinity, r: -Infinity, t: Infinity, b: -Infinity }
    for (const n of list) {
      const x = rest && !n.pin ? n.hx : n.x
      const y = rest && !n.pin ? n.hy : n.y
      const w = n.r ? n.r + 20 : n.w / 2
      b.l = Math.min(b.l, x - w)
      b.r = Math.max(b.r, x + w)
      b.t = Math.min(b.t, y - (n.r ? w : n.s / 2))
      b.b = Math.max(b.b, y + (n.r ? w : n.h - n.s / 2))
    }
    return b
  }

  frameOn(b, most, least = 0) {
    const s = this.space()
    const k = clamp(Math.min(s.w / (b.r - b.l), s.h / (b.b - b.t)), least, most)
    this.aim = { k, x: s.x + s.w / 2 - ((b.l + b.r) / 2) * k, y: s.y + s.h / 2 - ((b.t + b.b) / 2) * k }
    this.wake()
  }

  fit() {
    this.frameOn(this.bounds(), this.nodes.length < 7 ? 1.25 : 1.08, 0.2)
  }

  // bring a node and what it is linked to into the clear part of the stage
  focus(id, ids, delay = 0) {
    clearTimeout(this.wait)
    const go = () => {
      const n = this.by[id]
      if (!n) return
      const all = this.bounds([n, ...ids.map((i) => this.by[i]).filter(Boolean)])
      const s = this.space()
      const readable = this.W < 600 ? 0.72 : 0.8
      const need = Math.min(s.w / (all.r - all.l), s.h / (all.b - all.t))
      const most = Math.max(readable, Math.min(this.cam.k, 1.05))
      if (need >= readable) this.frameOn(all, most)
      else {
        // too wide to show whole: the node itself goes to the middle
        const one = this.bounds([n])
        this.frameOn(one, readable)
      }
    }
    if (delay) this.wait = setTimeout(go, delay)
    else go()
  }

  // the least movement that shows a node reached with the keyboard
  reveal(id) {
    const n = this.by[id]
    if (!n) return
    const s = this.space()
    const c = this.aim || this.cam
    const b = this.bounds([n])
    const m = 12
    const l = b.l * c.k + c.x - m
    const r = b.r * c.k + c.x + m
    const t = b.t * c.k + c.y - m
    const d = b.b * c.k + c.y + m
    const dx = l < s.x ? s.x - l : r > s.x + s.w ? s.x + s.w - r : 0
    const dy = t < s.y ? s.y - t : d > s.y + s.h ? s.y + s.h - d : 0
    if (dx || dy) {
      this.aim = { k: c.k, x: c.x + dx, y: c.y + dy }
      this.wake()
    }
  }

  zoom(by, px, py, smooth) {
    const s = this.space()
    const from = (smooth && this.aim) || this.cam
    const x = px ?? s.x + s.w / 2
    const y = py ?? s.y + s.h / 2
    const k = clamp(from.k * by, 0.25, 2.6)
    const next = { k, x: x - ((x - from.x) / from.k) * k, y: y - ((y - from.y) / from.k) * k }
    if (smooth) this.aim = next
    else {
      this.cam = next
      this.aim = null
    }
    this.wake()
  }

  pan(dx, dy) {
    const c = this.aim || this.cam
    this.aim = { k: c.k, x: c.x + dx, y: c.y + dy }
    this.wake()
  }

  pin(id, on = true) {
    const n = this.by[id]
    if (!n) return
    n.pin = on
    n.vx = n.vy = 0
    this.wake()
  }

  setLook(look) {
    this.look = look
    this.wake()
  }

  // the nearest linked node in the direction of an arrow key
  toward(id, ids, dx, dy) {
    const n = this.by[id]
    let best = null
    for (const i of ids) {
      const o = this.by[i]
      if (!o) continue
      const x = o.x - n.x
      const y = o.y - n.y
      const d = Math.hypot(x, y) || 1
      const cos = (x * dx + y * dy) / d
      if (cos < 0.35) continue
      const score = d / cos ** 2
      if (!best || score < best.score) best = { id: i, score }
    }
    return best?.id
  }

  /* ------------------------------------------------------------ pointers */

  spot(e) {
    const r = this.stage.getBoundingClientRect()
    return { x: e.clientX - r.left, y: e.clientY - r.top }
  }

  down(e) {
    if (e.button > 0 || e.target.closest('a')) return
    const p = this.spot(e)
    this.pointers.set(e.pointerId, { ...p, sx: p.x, sy: p.y, touch: e.pointerType !== 'mouse' })
    try {
      this.stage.setPointerCapture(e.pointerId)
    } catch {}
    this.aim = null
    clearTimeout(this.wait)
    if (this.pointers.size === 2) {
      // a second finger: let go of the node and scale the view
      this.drop(true)
      return
    }
    if (this.pointers.size > 2) return
    const now = performance.now()
    const el = e.target.closest('[data-node]')
    let id = el?.dataset.node
    const twice = now - this.last.t < TWICE && this.last.id && Math.hypot(p.x - this.last.x, p.y - this.last.y) < 26
    if (twice) id = this.last.id
    if (!id || !this.by[id]) return
    const n = this.by[id]
    this.grip = { id, pointer: e.pointerId, moved: false, twice, was: n.pin, ox: 0, oy: 0, track: [] }
    this.grip.ox = n.x - (p.x - this.cam.x) / this.cam.k
    this.grip.oy = n.y - (p.y - this.cam.y) / this.cam.k
    if (twice && !n.pin) {
      this.pin(id)
      this.on.pin(id, true)
    }
    this.on.hold(id)
  }

  move(e) {
    const q = this.pointers.get(e.pointerId)
    if (!q) return
    const p = this.spot(e)
    if (this.pointers.size === 2) {
      const [a, b] = [...this.pointers.values()]
      const before = { d: Math.hypot(a.x - b.x, a.y - b.y), x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }
      Object.assign(q, p)
      const after = { d: Math.hypot(a.x - b.x, a.y - b.y), x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }
      this.cam.x += after.x - before.x
      this.cam.y += after.y - before.y
      if (before.d > 10 && after.d > 10) this.zoom(after.d / before.d, after.x, after.y)
      q.moved = true
      this.on.travel()
      this.wake()
      return
    }
    if (!q.moved && Math.hypot(p.x - q.sx, p.y - q.sy) < (q.touch ? 8 : 4)) return
    q.moved = true
    const g = this.grip
    if (g && g.pointer === e.pointerId) {
      const n = this.by[g.id]
      if (!n) return
      g.moved = true
      this.held = g.id
      n.tx = (p.x - this.cam.x) / this.cam.k + g.ox
      n.ty = (p.y - this.cam.y) / this.cam.k + g.oy
      // a node cannot be lost behind the person
      const hub = !n.r && this.nodes.find((o) => o.r)
      if (hub) {
        const d = Math.hypot(n.tx - hub.x, n.ty - hub.y) || 1
        const out = (hub.r + n.s / 2 + 26) / d
        if (out > 1) ((n.tx = hub.x + (n.tx - hub.x) * out), (n.ty = hub.y + (n.ty - hub.y) * out))
      }
      this.age = Math.max(this.age, BURST)
    } else if (!g) {
      this.cam.x += p.x - q.x
      this.cam.y += p.y - q.y
      this.on.travel()
    }
    Object.assign(q, p)
    this.wake()
  }

  up(e, cancelled) {
    const q = this.pointers.get(e.pointerId)
    if (!q) return
    this.pointers.delete(e.pointerId)
    const g = this.grip
    if (g && g.pointer === e.pointerId) {
      if (g.moved || cancelled) this.last = { id: null, t: 0, x: 0, y: 0 }
      else {
        const n = this.by[g.id]
        if (g.twice) {
          if (g.was) {
            this.pin(g.id, false)
            this.on.pin(g.id, false)
          }
          this.last = { id: null, t: 0, x: 0, y: 0 }
        } else {
          this.last = { id: g.id, t: performance.now(), x: q.x, y: q.y }
          if (n) this.on.press(g.id)
        }
      }
      this.drop()
    } else if (!q.moved && !cancelled && !this.pointers.size) this.on.blank()
  }

  drop() {
    const g = this.grip
    if (!g) return
    const n = this.by[g.id]
    if (n && g.moved) {
      if (this.reduced) {
        // nothing springs back: where it was put is its place now
        n.hx = n.x
        n.hy = n.y
      } else if (n.pin) n.vx = n.vy = 0
      else {
        n.vx = clamp(n.vx, -1400, 1400)
        n.vy = clamp(n.vy, -1400, 1400)
      }
    }
    this.grip = null
    this.held = null
    this.on.hold(null)
    this.wake()
  }

  wheel(e) {
    e.preventDefault()
    const p = this.spot(e)
    const unit = e.deltaMode === 1 ? 18 : e.deltaMode === 2 ? 400 : 1
    this.zoom(Math.exp(clamp(-e.deltaY * unit, -240, 240) * (e.ctrlKey ? 0.01 : 0.0016)), p.x, p.y)
    this.on.travel()
  }

  /* --------------------------------------------------------------- motion */

  wake() {
    this.still = 0
    if (!this.raf) {
      this.then = 0
      this.raf = requestAnimationFrame(this.frame)
    }
  }

  frame(now) {
    const dt = this.then ? Math.min(0.05, (now - this.then) / 1000) : 1 / 60
    this.then = now
    let busy = this.held !== null
    if (this.reduced) {
      const n = this.by[this.held]
      if (n && n.tx !== undefined) ((n.x = n.tx), (n.y = n.ty))
    } else {
      this.debt = Math.min(0.06, (this.debt || 0) + dt)
      while (this.debt >= STEP) {
        this.step(STEP)
        this.debt -= STEP
      }
      let fastest = 0
      for (const n of this.nodes) fastest = Math.max(fastest, Math.abs(n.vx) + Math.abs(n.vy))
      for (const l of this.links) fastest = Math.max(fastest, (Math.abs(l.ux) + Math.abs(l.uy)) / 4)
      busy = busy || fastest > 2 || this.age < BURST
    }
    if (this.aim) {
      const t = this.reduced ? 1 : 1 - Math.exp(-dt * 6.5)
      const c = this.cam
      const a = this.aim
      // the middle of the view travels in a straight line while the scale changes
      const k = c.k * (a.k / c.k) ** t
      const w = Math.abs(a.k - c.k) < 1e-4 ? t : (1 / k - 1 / c.k) / (1 / a.k - 1 / c.k)
      const mx = this.W / 2
      const my = this.H / 2
      const px = (mx - c.x) / c.k + ((mx - a.x) / a.k - (mx - c.x) / c.k) * w
      const py = (my - c.y) / c.k + ((my - a.y) / a.k - (my - c.y) / c.k) * w
      this.cam = { k, x: mx - px * k, y: my - py * k }
      if (t === 1 || (Math.abs(a.x - this.cam.x) < 0.3 && Math.abs(a.y - this.cam.y) < 0.3 && Math.abs(a.k - k) < 0.001)) {
        this.cam = a
        this.aim = null
      }
      busy = true
    }
    const { lit, dark } = this.look
    const ease = this.reduced ? 1 : 1 - Math.exp(-dt * 14)
    for (const l of this.links) {
      const glow = dark.has(l.id) ? 1 : 0
      const fade = !lit || glow ? 1 : lit.has(l.a.id) && lit.has(l.b.id) ? 0.7 : 0.28
      l.glow += (glow - l.glow) * ease
      l.fade += (fade - l.fade) * ease
      if (Math.abs(glow - l.glow) + Math.abs(fade - l.fade) > 0.02) busy = true
    }
    if (this.card && this.look.selected) busy = busy || now - (this.cardAt || 0) < 500
    this.paint()
    this.still = busy ? 0 : this.still + 1
    this.raf = this.still > 12 ? 0 : requestAnimationFrame(this.frame)
  }

  step(dt) {
    this.age += dt
    const grown = clamp(this.age / BURST, 0, 1)
    const strength = 0.1 + 0.9 * grown * grown
    const push = PUSH * clamp((this.age - 0.9) / 0.6, 0, 1)
    const { nodes, links } = this
    for (const n of nodes) (((n.fx = n.fy = 0), (n.near = false)), (n.tight = n.id === this.held || n.pin))
    for (const l of links) {
      if (l.a.tight) l.b.near = true
      if (l.b.tight) l.a.near = true
    }
    for (const l of links) {
      const { a, b } = l
      const dx = b.x - a.x
      const dy = b.y - a.y
      const d = Math.hypot(dx, dy) || 1
      const tight = a.tight || b.tight
      // what a held node is tied to comes along; what those are tied to mostly stays
      const k = LINK * strength * (tight ? 1.5 : a.near || b.near ? 0.16 : 1)
      const f = ((d - l.rest) / d) * k
      a.fx += dx * f
      a.fy += dy * f
      b.fx -= dx * f
      b.fy -= dy * f
    }
    for (const n of nodes) {
      const h = HOME * strength * (n.r ? 9 : n.near ? 0.3 : 1)
      n.fx += (n.hx - n.x) * h
      n.fy += (n.hy - n.y) * h
    }
    if (push > 0) this.part(push)
    for (const n of nodes) {
      if (n.id === this.held && n.tx !== undefined) {
        const vx = (n.tx - n.x) * 22
        const vy = (n.ty - n.y) * 22
        n.vx = vx
        n.vy = vy
        n.x += vx * dt
        n.y += vy * dt
        continue
      }
      if (n.pin) {
        n.vx = n.vy = 0
        continue
      }
      const mass = n.r ? 8 : 1
      const drag = Math.exp(-DAMP * dt * (0.55 + 0.45 * grown))
      n.vx = (n.vx + (n.fx / mass) * dt) * drag
      n.vy = (n.vy + (n.fy / mass) * dt) * drag
      n.x += n.vx * dt
      n.y += n.vy * dt
    }
    // each line carries a loose middle that lags behind and then hums still
    for (const l of links) {
      const mx = (l.a.x + l.b.x) / 2
      const my = (l.a.y + l.b.y) / 2
      if (l.fresh) ((l.cx = mx), (l.cy = my), (l.fresh = false))
      const drag = Math.exp(-13 * dt)
      l.ux = (l.ux + (mx - l.cx) * 1100 * dt) * drag
      l.uy = (l.uy + (my - l.cy) * 1100 * dt) * drag
      l.cx += l.ux * dt
      l.cy += l.uy * dt
    }
  }

  part(push) {
    const { nodes } = this
    for (let i = 0; i < nodes.length; i++)
      for (let j = i + 1; j < nodes.length; j++) {
        const a = nodes[i]
        const b = nodes[j]
        if (a.r || b.r) {
          const c = a.r ? a : b
          const o = a.r ? b : a
          const x = o.x - c.x
          const y = o.y - c.y
          const px = clamp(0, x - o.w / 2, x + o.w / 2)
          const py = clamp(0, y - o.s / 2, y + o.h - o.s / 2)
          const over = c.r + 22 - Math.hypot(px, py)
          if (over <= 0) continue
          const d = Math.hypot(x, y) || 1
          o.fx += (x / d) * over * push
          o.fy += (y / d) * over * push
          continue
        }
        const ox = (a.w + b.w) / 2 + PUSHES_AT - Math.abs(a.x - b.x)
        if (ox <= 0) continue
        const ay = a.y + (a.h - a.s) / 2
        const by = b.y + (b.h - b.s) / 2
        const oy = (a.h + b.h) / 2 + PUSHES_AT - Math.abs(ay - by)
        if (oy <= 0) continue
        if (ox < oy) {
          const f = (a.x < b.x ? -1 : 1) * ox * push
          a.fx += f
          b.fx -= f
        } else {
          const f = (ay < by ? -1 : 1) * oy * push
          a.fy += f
          b.fy -= f
        }
      }
  }

  /* ------------------------------------------------------------- drawing */

  // from the middle of a shape to its outline, in the direction given
  rim(n, x, y) {
    const d = Math.hypot(x, y) || 1
    const ux = Math.abs(x / d)
    const uy = Math.abs(y / d)
    const half = n.s / 2
    if (n.r) return n.r
    if (n.kind === 'work' || n.kind === 'study') return Math.min(half / (ux || 1e-6), half / (uy || 1e-6))
    if (n.kind === 'project' || n.kind === 'side') return half / (ux + uy)
    return half
  }

  paint() {
    const { x, y, k } = this.cam
    this.world.style.transform = `translate(${x}px,${y}px) scale(${k})`
    for (const n of this.nodes) n.el.style.transform = n.r ? `translate(${n.x - n.r}px,${n.y - n.r}px)` : `translate(${n.x - n.w / 2}px,${n.y - n.s / 2}px)`
    let grid = 24 * k
    while (grid < 13) grid *= 2
    this.stage.style.backgroundSize = `${grid}px ${grid}px`
    this.stage.style.backgroundPosition = `${x - grid / 2}px ${y - grid / 2}px`

    const c = this.ctx
    if (!c) return
    const { ground, ink, link } = this.colors
    c.setTransform(this.density, 0, 0, this.density, 0, 0)
    c.clearRect(0, 0, this.W, this.H)
    c.lineCap = 'round'
    const order = [...this.links].sort((p, q) => p.glow - q.glow)
    for (const l of order) {
      const { a, b } = l
      const dx = b.x - a.x
      const dy = b.y - a.y
      const d = Math.hypot(dx, dy)
      const ra = this.rim(a, dx, dy) + 1
      const rb = this.rim(b, dx, dy) + 1
      if (d <= ra + rb + 1) continue
      const ux = dx / d
      const uy = dy / d
      const x1 = x + (a.x + ux * ra) * k
      const y1 = y + (a.y + uy * ra) * k
      const x2 = x + (b.x - ux * rb) * k
      const y2 = y + (b.y - uy * rb) * k
      const taut = this.reduced ? 0 : clamp(((d - l.rest) / l.rest) * 1.4, 0, 1)
      const dark = clamp(l.glow * (0.62 + 0.38 * taut) + taut * 0.25, 0, 1)
      c.strokeStyle = css(mix(link, ink, dark), l.fade)
      c.lineWidth = (1.6 + l.glow * 0.7) * clamp(k, 0.7, 1.3)
      c.beginPath()
      c.moveTo(x1, y1)
      const bx = this.reduced ? 0 : (l.cx - (a.x + b.x) / 2) * 1.6 * k
      const by = this.reduced ? 0 : (l.cy - (a.y + b.y) / 2) * 1.6 * k
      if (Math.abs(bx) + Math.abs(by) > 0.4) c.quadraticCurveTo((x1 + x2) / 2 + bx, (y1 + y2) / 2 + by, x2, y2)
      else c.lineTo(x2, y2)
      c.stroke()
      if (l.date && l.spot !== null && k > 0.55) {
        const size = DATE * k
        c.font = `${l.glow > 0.5 ? 500 : 400} ${size}px ${this.mono}`
        const w = c.measureText(l.date).width + 8 * k
        // on the part of the line that its own labels do not cover
        const from = hidden(a, ux, uy, ra)
        const to = d - hidden(b, -ux, -uy, rb)
        if ((to - from) * k > w - 3 * k) {
          c.save()
          const half = w / k / 2
          const at = from + half + Math.max(0, to - from - half * 2) * l.spot
          c.translate(x + (a.x + ux * at) * k + bx / 2, y + (a.y + uy * at) * k + by / 2)
          let turn = Math.atan2(uy, ux)
          if (turn > Math.PI / 2 || turn <= -Math.PI / 2) turn += Math.PI
          c.rotate(turn)
          c.fillStyle = css(ground)
          c.fillRect(-w / 2, -size * 0.7, w, size * 1.4)
          c.fillStyle = css(mix(ground, ink, 0.74), l.fade < 0.5 ? 0.35 : 1)
          c.textAlign = 'center'
          c.textBaseline = 'middle'
          c.fillText(l.date, 0, size * 0.06)
          c.restore()
        }
      }
    }

    // the reading card hangs from the chosen node by a line of its own
    const s = this.by[this.look.selected]
    const hook = this.card?.querySelector('[data-hook]')
    if (s && hook) {
      const box = this.stage.getBoundingClientRect()
      const h = hook.getBoundingClientRect()
      const hx = h.left - box.left + h.width / 2
      const hy = h.top - box.top + h.height / 2
      const sx = x + s.x * k
      const sy = y + s.y * k
      const d = Math.hypot(hx - sx, hy - sy)
      const r = (this.rim(s, hx - sx, hy - sy) + 2) * k
      if (d > r + 10) {
        c.strokeStyle = css(ink)
        c.lineWidth = 2
        c.beginPath()
        c.moveTo(sx + ((hx - sx) / d) * r, sy + ((hy - sy) / d) * r)
        c.lineTo(hx, hy)
        c.stroke()
      }
    }
  }

  setCard(el) {
    this.card = el
    this.cardAt = performance.now()
    this.wake()
  }
}
