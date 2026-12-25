// Everything that moves: the marker on its squares, the view that follows it, and the pen.
// React draws the sheet once; from then on this file changes it directly, frame by frame.
import { hatchPath } from './ink'
import { lengthOf, pathOf } from './pen'
import { U } from './rooms'

const PEN = 400 // pixels a second
const HOP = 135 // milliseconds to a square
const TRIP = 2400 // the longest a walk across the sheet may take
const STEP = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] }
const clamp = (v, a, b) => Math.min(b, Math.max(a, v))

export function makeWalk({ svg, view, rulers, plan, ink, calm, onArrive, onInk, onSquare, onTrip }) {
  const { units, cells } = ink
  const base = plan.rooms.length
  const key = (x, y) => `${x},${y}`
  const [W, H] = [plan.w * U, plan.h * U]
  const q = (sel, from = svg) => from.querySelector(sel)
  const marker = q('[data-marker]')
  const pawn = q('[data-pawn]')
  const shadow = q('[data-shadow]')
  const pencil = q('[data-pencil]')
  // where the marker stands in a chamber: just inside its door
  const spot = plan.rooms.map((r, i) => {
    if (i === 0) return r.steps.at(-1)
    const o = plan.openings.find((p) => p.room === i && p.main)
    return [o.x, o.y]
  })

  const all = [...cells.keys()].map((k) => k.split(',').map(Number))
  const extent = [0, 1].map((i) => (Math.min(...all.map((p) => p[i])) - 1) * U).concat([0, 1].map((i) => (Math.max(...all.map((p) => p[i])) + 2) * U))

  const parts = units.map((u, i) => {
    const g = q(`[data-unit="${i}"]`)
    return {
      hatch: q('[data-hatch]', g),
      walls: q('[data-walls]', g),
      furn: q('[data-furn]', g),
      doors: q('[data-doors]', g),
      texts: [...g.querySelectorAll('[data-text]')],
      wash: q(`[data-wash="${i}"]`),
      pool: q(`[data-pool="${i}"]`),
      guess: q(`[data-guess="${i}"]`),
    }
  })

  const state = {
    at: spot[0],
    from: null,
    hop: 0,
    long: HOP,
    path: [],
    goal: null, // the chamber an errand is for
    held: null,
    bump: null,
    here: null,
    inked: new Set(),
    pens: [],
    cam: { x: 0, y: 0, k: 1 },
    loose: null, // where the visitor has dragged the sheet to
    whole: false,
    size: { w: 0, h: 0, s: 1 },
    raf: 0,
    last: 0,
    dead: false,
  }

  /* ---------- ink ---------- */

  const blank = (i) => {
    const p = parts[i]
    for (const el of [p.hatch, p.walls, p.furn, p.doors]) el?.setAttribute('d', '')
    for (const t of p.texts) t.style.visibility = 'hidden'
    if (p.pool) p.pool.setAttribute('r', 0)
    else if (p.wash) p.wash.style.opacity = 0
  }

  // strokes shared out so that every pen gets about as much to draw
  function share(lines, pens) {
    const out = Array.from({ length: pens }, () => ({ lines: [], long: 0 }))
    lines.forEach((l) => {
      const p = out.reduce((a, b) => (b.long < a.long ? b : a))
      p.lines.push(l)
      p.long += lengthOf(l)
    })
    return out.filter((p) => p.lines.length)
  }
  const total = (lines) => lines.reduce((n, l) => n + lengthOf(l), 0)

  // the order of work: walls, hatching, furniture and door, number, lettering
  function startInk(i, wait = 0) {
    if (state.inked.has(i)) return
    state.inked.add(i)
    const u = units[i]
    const p = parts[i]
    if (p.guess) p.guess.style.opacity = 0
    if (i < base) onInk(i)
    if (calm()) return finishInk(i)
    const speed = PEN / 1000 / state.size.s
    const walls = share(u.walls, Math.max(1, Math.min(u.walls.length, i === 0 ? 6 : 2)))
    const wallTime = Math.max(...walls.map((x) => x.long), 1) / speed
    const hatch = share(u.hatch, Math.max(1, Math.ceil(total(u.hatch) / (speed * (u.cell ? 380 : 1250)))))
    const furn = share([...u.furn], Math.max(1, Math.ceil(total(u.furn) / (speed * 900))))
    const doors = share(u.doors, 1)
    const hatchAt = wallTime * (i === 0 ? 0.3 : 0.55)
    const furnAt = u.cell ? 0 : Math.max(wallTime, i === 0 ? 0 : hatchAt + 650)
    // the number comes first, then the lines of lettering, each a little before the last is done
    let at = i === 0 ? 420 : furnAt + 420
    const order = p.texts.map((el, k) => ({ el, t: u.texts[k] })).sort((a, b) => (i === 0 ? !!a.t.number - !!b.t.number : !!b.t.number - !!a.t.number))
    const texts = order.map(({ el, t }) => {
      const wide = [...t.text].length * t.size * 0.62
      const ms = t.number ? 140 : wide / (speed * (i === 0 ? 1.7 : 2))
      const job = { el, at, ms, rtl: el.getAttribute('direction') === 'rtl' }
      at += ms * (i === 0 ? 0.62 : 0.9)
      return job
    })
    const end = Math.max(at + 500, hatchAt + 1700, furnAt + 1200, wallTime)
    state.pens.push({ i, t0: performance.now() + wait, speed, walls, hatch, furn, doors, hatchAt, furnAt, texts, end, wallTime })
    kick()
  }

  const reach = (set, far) => set.map((x) => pathOf(x.lines, far)).join('')
  function drawInk(job, now) {
    const t = now - job.t0
    if (t < 0) return false
    const p = parts[job.i]
    p.walls.setAttribute('d', reach(job.walls, t * job.speed))
    if (p.pool) p.pool.setAttribute('r', Math.max(0, (t - job.wallTime * 0.35) * job.speed * 1.5))
    else if (p.wash) p.wash.style.opacity = clamp(t / 160, 0, 1)
    if (t > job.hatchAt) p.hatch.setAttribute('d', reach(job.hatch, (t - job.hatchAt) * job.speed))
    if (t > job.furnAt) {
      p.furn?.setAttribute('d', reach(job.furn, (t - job.furnAt) * job.speed))
      p.doors?.setAttribute('d', reach(job.doors, (t - job.furnAt) * job.speed))
    }
    for (const x of job.texts) {
      if (t < x.at || x.done) continue
      const left = 100 * (1 - clamp((t - x.at) / x.ms, 0, 1))
      x.el.style.visibility = 'visible'
      x.el.style.clipPath = left ? `inset(-30% ${x.rtl ? 0 : left}% -30% ${x.rtl ? left : 0}%)` : ''
      if (!left) x.done = true
    }
    if (t < job.end) return false
    finishInk(job.i)
    return true
  }
  function finishInk(i) {
    const u = units[i]
    const p = parts[i]
    p.walls.setAttribute('d', pathOf(u.walls))
    p.hatch.setAttribute('d', hatchPath(u.hatch))
    p.furn?.setAttribute('d', pathOf(u.furn))
    p.doors?.setAttribute('d', pathOf(u.doors))
    p.pool?.setAttribute('r', 2000)
    if (p.wash) p.wash.style.opacity = ''
    for (const t of p.texts) {
      t.style.visibility = ''
      t.style.clipPath = ''
    }
  }

  /* ---------- the marker ---------- */

  let where = spot[0]
  // with the whole sheet in view the marker is drawn larger, or it would be lost
  const stand = () => {
    const big = clamp(0.8 / (state.cam.k * state.size.s), 1, 2.6)
    marker.setAttribute('transform', `translate(${((where[0] + 0.5) * U).toFixed(1)} ${((where[1] + 0.5) * U).toFixed(1)}) scale(${big.toFixed(2)})`)
  }
  const put = (x, y, lift = 0) => {
    where = [x, y]
    stand()
    pawn.setAttribute('transform', `translate(0 ${(-lift * 13).toFixed(1)}) scale(${(1 + lift * 0.1).toFixed(3)})`)
    shadow.setAttribute('transform', `scale(${(1 - lift * 0.3).toFixed(3)})`)
  }

  // what a square means once the marker is on it
  function reached(silent) {
    const [x, y] = state.at
    const u = cells.get(key(x, y))
    startInk(u)
    onSquare(x, y)
    const room = u < base ? u : null
    const entered = room !== null && room !== state.here
    state.here = room
    // passing through on the way to somewhere else inks a chamber but does not open its entry
    if (!silent && ((entered && (state.goal === null || state.goal === room)) || (room !== null && room === state.goal && !state.path.length))) onArrive(room)
    if (!state.path.length) {
      if (state.goal !== null) onTrip(false)
      state.goal = null
    }
  }

  function route(to) {
    const [a, b] = [key(...state.at), key(...to)]
    const back = new Map([[a, null]])
    const line = [state.at]
    for (const [x, y] of line) {
      if (key(x, y) === b) break
      for (const [dx, dy] of Object.values(STEP)) {
        const k = key(x + dx, y + dy)
        if (cells.has(k) && !back.has(k)) {
          back.set(k, [x, y])
          line.push([x + dx, y + dy])
        }
      }
    }
    if (!back.has(b)) return []
    const out = []
    for (let p = to; key(...p) !== a; p = back.get(key(...p))) out.unshift(p)
    return out
  }

  function next(now) {
    if (state.path.length) {
      state.from = state.at
      state.at = state.path.shift()
    } else {
      const d = state.held
      if (!d) return false
      const [dx, dy] = STEP[d.dir]
      if (d.once) state.held = null
      const to = [state.at[0] + dx, state.at[1] + dy]
      state.long = HOP
      if (!cells.has(key(...to))) {
        state.bump = { t: now, dx, dy }
        return false
      }
      state.from = state.at
      state.at = to
    }
    state.hop = now
    state.loose = null
    return true
  }

  function go(to, goal = null) {
    const path = route(to)
    if (state.whole) setWhole(false)
    state.held = null
    state.loose = null
    if (!path.length || calm()) {
      state.path = []
      state.goal = goal
      path.forEach(([x, y]) => startInk(cells.get(key(x, y))))
      if (path.length) state.at = to
      settle()
      reached()
      kick()
      return
    }
    state.path = path
    state.goal = goal
    state.long = clamp(TRIP / path.length, 34, HOP)
    if (goal !== null) onTrip(true)
    kick()
  }
  function settle() {
    state.from = null
    state.bump = null
    put(...state.at)
  }
  // straight there, in one bound: for the number keys, and for a visitor who will not wait
  function jump(room) {
    if (state.whole) setWhole(false)
    state.path = []
    state.held = null
    state.loose = null
    state.goal = room
    const same = key(...state.at) === key(...spot[room])
    state.at = spot[room]
    settle()
    state.here = same ? state.here : null
    reached()
    kick()
  }

  /* ---------- the view ---------- */

  const RULER = 24 // the strips of square references along the top and the left
  function aim() {
    const { w, h, s } = state.size
    if (state.whole) {
      const k = Math.min((w - RULER - 14) / (W * s), (h - RULER - 14) / (H * s), 1)
      return { x: W / 2 - RULER / 2 / s / k, y: H / 2 - RULER / 2 / s / k, k }
    }
    // a small plan is simply shown whole, in the middle
    if (!state.loose && extent[2] - extent[0] < w / s - RULER / s && extent[3] - extent[1] < h / s - RULER / s) return { x: (extent[0] + extent[2] - RULER / s) / 2, y: (extent[1] + extent[3] - RULER / s) / 2, k: 1 }
    let [x, y] = state.loose || [(state.at[0] + 0.5) * U, (state.at[1] + 0.5) * U]
    const u = cells.get(key(...state.at))
    const [vw, vh] = [w / s, h / s]
    if (!state.loose && u < base) {
      // a chamber is shown whole wherever it fits
      const r = plan.rooms[u]
      const pad = Math.min(26, 12 / s)
      const xs = [r.x, r.x + r.w, ...(u ? [] : r.steps.slice(-1).flatMap(([a]) => [a, a + 1]))]
      const [l, t, rr, b] = [Math.min(...xs) * U - pad - RULER / s, r.y * U - pad - RULER / s, Math.max(...xs) * U + pad, (r.y + r.h) * U + pad]
      x = x * 0.4 + ((l + rr) / 2) * 0.6
      y = y * 0.4 + ((t + b) / 2) * 0.6
      x = rr - l < vw ? clamp(x, rr - vw / 2, l + vw / 2) : (l + rr) / 2
      y = b - t < vh ? clamp(y, b - vh / 2, t + vh / 2) : (t + b) / 2
    }
    const edge = RULER / s
    x = vw > W + edge ? W / 2 : clamp(x, vw / 2 - edge, W - vw / 2 + 4)
    y = vh > H + edge ? H / 2 : clamp(y, vh / 2 - edge, H - vh / 2 + 4)
    return { x, y, k: 1 }
  }
  let shown = ''
  function show() {
    const { w, h, s } = state.size
    const { x, y, k } = state.cam
    const tx = w / 2 - x * s * k
    const ty = h / 2 - y * s * k
    const next = `translate(${tx.toFixed(2)}px, ${ty.toFixed(2)}px) scale(${k.toFixed(4)})`
    if (next === shown) return
    shown = next
    svg.style.transform = next
    if (k < 0.999 || state.wide) stand()
    state.wide = k < 0.999
    const cell = U * s * k
    const [across, down] = rulers
    across.style.transform = `translateX(${tx.toFixed(2)}px)`
    down.style.transform = `translateY(${ty.toFixed(2)}px)`
    if (across.dataset.cell !== cell.toFixed(2)) {
      across.dataset.cell = cell.toFixed(2)
      for (const el of rulers) {
        el.style.setProperty('--cell', `${cell.toFixed(3)}px`)
        el.toggleAttribute('data-small', cell < 19)
      }
    }
  }
  function setWhole(on) {
    state.whole = on
    state.loose = null
    onTrip(state.goal !== null, on)
    if (calm()) state.cam = aim()
    kick()
  }

  /* ---------- frames ---------- */

  function tick(now) {
    state.raf = 0
    if (state.dead) return
    const dt = Math.min(50, now - (state.last || now - 16))
    state.last = now
    let busy = false

    // on a long walk several squares may pass between two frames
    while (state.from && now - state.hop >= state.long) {
      const done = state.hop + state.long
      state.from = null
      put(...state.at)
      reached()
      next(state.path.length ? done : now)
      busy = true
    }
    if (state.from) {
      const p = clamp((now - state.hop) / state.long, 0, 1)
      const [ax, ay] = state.from
      const [bx, by] = state.at
      const e = p * p * (3 - 2 * p)
      put(ax + (bx - ax) * e, ay + (by - ay) * e, Math.sin(Math.PI * p))
      busy = true
    } else if (state.bump) {
      const p = clamp((now - state.bump.t) / 160, 0, 1)
      const off = Math.sin(Math.PI * p) * 0.16
      put(state.at[0] + state.bump.dx * off, state.at[1] + state.bump.dy * off)
      busy = true
      if (p >= 1) {
        state.bump = null
        put(...state.at)
      }
    } else if (state.path.length || state.held) busy = next(now) || !!state.bump

    state.pens = state.pens.filter((job) => !drawInk(job, now))
    if (state.pens.length) busy = true

    const to = aim()
    const c = state.cam
    const far = Math.abs(to.x - c.x) + Math.abs(to.y - c.y) + Math.abs(to.k - c.k) * 1000
    if (far > 0.4) {
      const e = calm() || state.dragging ? 1 : 1 - Math.exp(-dt / 190)
      c.x += (to.x - c.x) * e
      c.y += (to.y - c.y) * e
      c.k += (to.k - c.k) * e
      busy = true
      svg.style.willChange = 'transform'
    } else {
      Object.assign(c, to)
      svg.style.willChange = ''
    }
    show()
    if (busy) kick()
    else state.last = 0
  }
  function kick() {
    if (!state.raf && !state.dead) state.raf = requestAnimationFrame(tick)
  }

  function resize() {
    const [w, h] = [view.clientWidth, view.clientHeight]
    if (!w || !h) return
    // 40px squares where there is room, smaller on a phone, larger on a very large screen
    const e = plan.rooms[0]
    const s = w < 600 ? Math.min(0.8, (w - RULER - 14) / ((e.w + 1) * U)) : Math.max(1, (w - 20) / W)
    state.size = { w, h, s }
    svg.style.width = `${W * s}px`
    svg.style.height = `${H * s}px`
    state.cam = aim()
    shown = ''
    show()
  }

  // a new sheet: nothing on it but, soon, the entrance
  function open() {
    units.forEach((_, i) => blank(i))
    put(...state.at)
    resize()
    if (!calm()) {
      pencil.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 900, delay: 1500, fill: 'backwards', easing: 'ease-in' })
      marker.animate([{ opacity: 0, translate: '0 -40px' }, { opacity: 1, translate: '0 0' }], { duration: 420, delay: 1900, fill: 'backwards', easing: 'cubic-bezier(.3,0,.6,1)' })
    }
    state.goal = 0
    startInk(0, 250)
    reached()
  }

  return {
    open,
    resize,
    go: (room) => go(spot[room], room),
    jump,
    walking: () => state.goal,
    hold(dir) {
      if (state.whole) setWhole(false)
      if (calm()) {
        const [dx, dy] = STEP[dir]
        const to = [state.at[0] + dx, state.at[1] + dy]
        if (cells.has(key(...to))) go(to)
        return
      }
      if (state.path.length) {
        state.path = []
        state.goal = null
        onTrip(false)
      }
      state.held = { dir }
      kick()
    },
    // a short press still takes one step
    release(dir) {
      if (state.held && (!dir || state.held.dir === dir)) state.held = state.from || state.bump ? null : { ...state.held, once: true }
      kick()
    },
    // a click on the sheet: the square itself, or the nearest one that can be walked on
    visit(px, py) {
      const { w, h, s } = state.size
      const c = state.cam
      const x = ((px - w / 2) / (s * c.k) + c.x) / U
      const y = ((py - h / 2) / (s * c.k) + c.y) / U
      let to = [Math.floor(x), Math.floor(y)]
      if (!cells.has(key(...to))) {
        let least = 1.6
        to = null
        for (const k of cells.keys()) {
          const [a, b] = k.split(',').map(Number)
          const d = Math.hypot(a + 0.5 - x, b + 0.5 - y)
          if (d < least) [to, least] = [[a, b], d]
        }
      }
      if (!to) return
      const u = cells.get(key(...to))
      if (u < base && (state.whole || u !== state.here)) go(state.whole ? spot[u] : to, u)
      else go(to)
    },
    pan(dx, dy, dragging) {
      if (state.whole) return
      const { s } = state.size
      const from = state.loose || [aim().x, aim().y]
      state.dragging = dragging
      state.loose = [from[0] - dx / s, from[1] - dy / s]
      const a = aim()
      state.loose = [a.x, a.y]
      kick()
    },
    drop() {
      state.dragging = false
    },
    setWhole,
    destroy() {
      state.dead = true
      cancelAnimationFrame(state.raf)
    },
  }
}
