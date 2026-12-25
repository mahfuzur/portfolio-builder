// The hands and the weights. Everything has a place given by the page's own layout; this only moves things
// away from it, by transforms, and tells the page which of them are off the wall.
//
// A body is in one of five states:
//   home    on its hook, where it may still be rocking
//   held    hanging from the point where it was taken hold of
//   homing  let go near its place: a spring pulls it back, a little too far
//   fall    let go anywhere else: a rigid body with corners that knock on the bench
//   rest    lying on the bench
// The clock runs only while something moves.
import { SHEET, TOOLS } from './tools'

const G = 2600 // px/s²
const STEP = 1 / 240
const HOLD = 210 // ms a finger waits before it lifts; a quicker move scrolls the page
const NEAR = 110 // px from its place at which a thing finds its own way back
const ROCK = 5.6 // rad/s: how fast a hanging thing rocks
const REACH = 280 // px: how far a knock is felt along the board
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v))
const turn = (x, y, a) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)]
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a))

export function createEngine(root, { still, tell }) {
  const bodies = new Map()
  let W = 0
  let top = 0 // back edge of the bench
  let deep = 90
  let raf = 0
  let last = 0
  let press = null
  let swallow = false
  let returned = 0 // how many things have been hung back
  let tossed = 0
  let gone = false

  /* ---------- where everything lives ---------- */
  const spot = (el) => {
    let [x, y] = [0, 0]
    while (el && el !== root) {
      x += el.offsetLeft
      y += el.offsetTop
      el = el.offsetParent
    }
    return [x, y]
  }
  function measure() {
    const bench = root.querySelector('[data-bench]')
    const before = top
    W = root.clientWidth
    if (bench) {
      top = spot(bench)[1]
      deep = bench.offsetHeight
    }
    const seen = new Set()
    for (const el of root.querySelectorAll('[data-body]')) {
      const id = el.dataset.body
      seen.add(id)
      const [l, t] = spot(el)
      const [w, h] = [el.offsetWidth, el.offsetHeight]
      const tool = TOOLS[el.dataset.tool]
      const k = w / SHEET.w
      const b = bodies.get(id) || { id, mode: 'home', a: 0, vx: 0, vy: 0, va: 0, lift: 0, lane: 0, calm: 0 }
      const [ox, oy] = tool ? [SHEET.x * k, SHEET.y * k] : [w / 2, h / 2]
      const home = [l + ox, t + oy]
      if (b.mode === 'home') [b.x, b.y] = home
      else if (b.mode === 'rest' || b.mode === 'fall') {
        b.y += top - before
        // where it came to rest is remembered, so a window made narrow and wide again leaves it there
        b.x = clamp(b.mode === 'rest' ? b.lies : b.x, 30, W - 30)
      }
      Object.assign(b, { el, shadow: el.parentElement.querySelector('[data-shadow]'), tool, w, h, hx: home[0], hy: home[1] })
      b.cy = tool ? tool.mass * k : 0
      b.hull = tool ? tool.hull.map(([x, y]) => [(x - SHEET.x) * k, (y - SHEET.y - tool.mass) * k]) : null
      b.inertia = tool ? ((SHEET.h * k) ** 2 + (70 * k) ** 2) / 12 : (w * w + h * h) / 12
      bodies.set(id, b)
      draw(b)
    }
    for (const id of [...bodies.keys()]) if (!seen.has(id)) bodies.delete(id)
  }

  function draw(b) {
    const [dx, dy] = [b.x - b.hx, b.y - b.hy]
    const away = Math.abs(dx) > 0.05 || Math.abs(dy) > 0.05 || Math.abs(b.a) > 0.0005
    b.el.style.transform = away ? `translate(${dx.toFixed(2)}px, ${dy.toFixed(2)}px) rotate(${b.a.toFixed(4)}rad)` : ''
    b.el.style.zIndex = b.mode === 'held' ? 90 : b.mode === 'homing' ? 80 : b.mode === 'fall' || b.mode === 'rest' ? 40 + b.lane : ''
    if (b.shadow) {
      // the farther off the board, the longer the shadow; on the bench it is short again
      const off = b.lift + Math.min(1, Math.abs(b.a) * 1.4) * (b.mode === 'home' ? 0.5 : 0)
      b.shadow.style.transform = `translate(${(dx + 3 + 15 * off).toFixed(2)}px, ${(dy + 5 + 26 * off).toFixed(2)}px) rotate(${b.a.toFixed(4)}rad)`
      b.shadow.style.opacity = (0.42 - 0.18 * Math.min(1, off)).toFixed(3)
      b.shadow.style.zIndex = b.el.style.zIndex
    }
  }

  const report = () => {
    const away = [...bodies.values()].filter((b) => b.mode !== 'home' && b.mode !== 'homing')
    tell({ out: new Set(away.map((b) => b.id)), bench: new Set(away.filter((b) => b.mode !== 'held').map((b) => b.id)) })
  }
  const wake = () => {
    if (raf || still) return
    last = performance.now()
    raf = requestAnimationFrame(tick)
  }

  /* ---------- letting go ---------- */
  const lanes = 4
  function drop(b) {
    const [cx, cy] = turn(0, b.cy, b.a)
    // from the speed of the hanging point to the speed of the middle of the thing
    b.vx = clamp(b.vx - b.va * cy, -2600, 2600)
    b.vy = clamp(b.vy + b.va * cx, -2200, 2600)
    b.va = clamp(b.va, -14, 14)
    if (Math.abs(b.va) < 0.6) b.va = b.vx < 0 ? -0.9 : 0.9 // nothing falls perfectly straight
    b.mode = 'fall'
    b.calm = 0
    b.stood = 0
    b.knocked = false
    // it lands at the depth where the fewest other things lie
    const fallen = Math.max(0, top - b.y)
    const at = b.x + b.vx * Math.sqrt((2 * fallen) / G)
    const crowd = Array(lanes).fill(0)
    for (const o of bodies.values()) if (o !== b && (o.mode === 'rest' || o.mode === 'fall')) crowd[o.lane] += Math.max(0, 200 - Math.abs(o.x - at))
    b.lane = b.tool ? crowd.reduce((best, v, i) => (v < crowd[best] ? i : best), 1) : 0
    if (still) {
      for (let i = 0; i < 1500 && b.mode === 'fall'; i++) fall(b, STEP)
      b.lift = 0
      draw(b)
    }
  }
  function goHome(b) {
    if (b.mode === 'home' || b.mode === 'homing') return
    b.a = wrap(b.a)
    b.mode = 'homing'
    b.landed = false
    if (still) settle(b)
  }
  function settle(b) {
    Object.assign(b, { mode: 'home', x: b.hx, y: b.hy, vx: 0, vy: 0 })
    if (still) Object.assign(b, { a: 0, va: 0, lift: 0 })
    draw(b)
  }
  function landed(b) {
    b.landed = true
    returned++
    const strong = returned === 1 ? 1.9 : 0.9
    // it always rocks about three times before it is quiet
    if (Math.hypot(b.a, b.va / ROCK) < 0.2) b.va = (b.va < 0 || (b.va === 0 && b.vx < 0) ? -1 : 1) * 1.35
    if (!b.tool) return
    for (const o of bodies.values()) {
      if (o === b || !o.tool || o.mode !== 'home') continue
      const d = Math.hypot(o.hx - b.hx, o.hy - b.hy)
      if (d < REACH) o.va += (o.hx < b.hx ? -1 : 1) * strong * (1 - d / REACH)
    }
  }
  function clatter(b, speed) {
    for (const o of bodies.values()) {
      if (o === b || o.mode !== 'rest' || !o.tool) continue
      const d = Math.abs(o.x - b.x)
      if (d > 240) continue
      const jolt = Math.min(1, speed / 1400) * (1 - d / 240)
      if (jolt < 0.1) continue
      Object.assign(o, { mode: 'fall', knocked: true, calm: 0, vx: 0, vy: -200 * jolt, va: (o.x < b.x ? -1 : 1) * 1.6 * jolt })
    }
  }

  /* ---------- one step of each state ---------- */
  function hang(b, h) {
    // the grip follows the hand on a short stiff spring, and the thing swings from the grip
    const p = press
    const ax = 1500 * (p.tx - p.px) - 78 * p.vx
    const ay = 1500 * (p.ty - p.py) - 78 * p.vy
    p.vx += ax * h
    p.vy += ay * h
    p.px += p.vx * h
    p.py += p.vy * h
    const [rx, ry] = turn(-p.gx, b.cy - p.gy, b.a)
    const arm = Math.max(0.35 * b.inertia, rx * rx + ry * ry)
    let force = (rx * (G - ay) + ry * ax) / (b.inertia + arm)
    // things that stand are held upright by the hand; tools are not
    if (!b.tool) force = 0.25 * force - 60 * wrap(b.a) - 6 * b.va
    b.va = clamp(b.va + force * h, -22, 22) * (1 - 1.5 * h)
    b.a += b.va * h
    const [gx, gy] = turn(p.gx, p.gy, b.a)
    b.x = p.px - gx
    b.y = p.py - gy
  }
  function rock(b, h, ax = 0) {
    if (b.tool) b.va += (-ROCK * ROCK * Math.sin(b.a) + (ax * Math.cos(b.a)) / 110) * h
    else b.va += -90 * b.a * h
    // the last small rocking is caught by the hook
    const wide = Math.hypot(b.a, b.va / ROCK)
    b.va *= 1 - (b.tool ? (wide < 0.045 ? 4 : 1.35) : 7) * h
    b.a += b.va * h
  }
  function home(b, h) {
    const [dx, dy] = [b.x - b.hx, b.y - b.hy]
    const [w, z] = b.tool ? [14, 0.42] : [13, 0.7]
    const ax = -w * w * dx - 2 * z * w * b.vx
    const ay = -w * w * dy - 2 * z * w * b.vy
    b.vx += ax * h
    b.vy += ay * h
    b.x += b.vx * h
    b.y += b.vy * h
    b.va += -b.va * 2.4 * h
    rock(b, h, clamp(ax, -6000, 6000))
    const d = Math.hypot(dx, dy)
    if (!b.landed && d < 7) landed(b)
    if (d < 0.6 && Math.hypot(b.vx, b.vy) < 14) settle(b)
  }
  function fall(b, h) {
    b.vy += G * h
    const line = b.tool ? top + deep * (0.62 + 0.11 * b.lane) : top + deep * 0.34
    if (!b.tool) {
      // a finished piece has a heavy foot: it lands on it and nods
      b.va += (-150 * wrap(b.a) - 9 * b.va) * h
      b.a += b.va * h
      b.x = clamp(b.x + b.vx * h, b.w / 2, W - b.w / 2)
      b.y += b.vy * h
      const under = b.y + b.h / 2 - line
      if (under >= 0) {
        b.y -= under
        if (b.vy > 160) b.va += (b.vx < 0 ? -1 : 1) * Math.min(1.6, b.vy / 900)
        b.vy = b.vy > 160 ? -b.vy * 0.24 : 0
        b.vx *= 1 - 9 * h
        quiet(b, h)
      }
      return
    }
    b.va = clamp(b.va, -16, 16)
    const [ox, oy] = turn(0, b.cy, b.a)
    let [cx, cy] = [b.x + ox + b.vx * h, b.y + oy + b.vy * h]
    b.a += b.va * h
    let sunk = 0
    let hits = 0
    let side = 0
    for (const [lx, ly] of b.hull) {
      const [rx, ry] = turn(lx, ly, b.a)
      const [px, py] = [cx + rx, cy + ry]
      if (px < 4) side = Math.max(side, 4 - px)
      if (px > W - 4) side = Math.min(side, W - 4 - px)
      if (py <= line) continue
      hits++
      sunk = Math.max(sunk, py - line)
      const down = b.vy + b.va * rx
      if (down <= 0) continue
      const push = (down * (down > 150 ? 1.3 : 1)) / (1 + (rx * rx) / b.inertia)
      const along = b.vx - b.va * ry
      const rub = clamp(-along / (1 + (ry * ry) / b.inertia), -0.5 * push, 0.5 * push)
      b.vy -= push
      b.vx += rub
      b.va += (-rx * push - ry * rub) / b.inertia
      if (!b.knocked && down > 300) {
        b.knocked = true
        clatter(b, down)
      }
    }
    if (side) {
      cx += side
      if (b.vx * side < 0) [b.vx, b.va] = [-0.35 * b.vx, -0.6 * b.va]
    }
    cy -= sunk * 0.7
    const [nx, ny] = turn(0, b.cy, b.a)
    b.x = cx - nx
    b.y = cy - ny
    if (hits) quiet(b, h)
  }
  function quiet(b, h) {
    b.va *= 1 - 2 * h
    if (b.tool && Math.abs(Math.cos(b.a)) > 0.45 && b.stood < 2.5) {
      // a tool that has landed on its head or its foot keels over
      b.va += Math.sign(Math.sin(2 * b.a) || 1) * (34 + 30 * b.stood) * h
      b.stood += h
      b.calm = 0
      return
    }
    b.calm = Math.abs(b.vx) < 14 && Math.abs(b.vy) < 24 && Math.abs(b.va) < 0.24 ? b.calm + h : 0
    if (b.calm > 0.22) Object.assign(b, { mode: 'rest', lies: b.x, vx: 0, vy: 0, va: 0 })
  }
  // tools that are only hanging about get brushed by one that is carried past
  function brush(b) {
    const v = press.vx
    if (!b.tool || Math.abs(v) < 260) return
    const [ox, oy] = turn(0, b.cy, b.a)
    for (const o of bodies.values()) {
      if (o === b || !o.tool || o.mode !== 'home' || last - (o.brushed || -1e4) < 420) continue
      if (Math.abs(o.hx - b.x - ox) > 46 || Math.abs(o.hy + o.cy - b.y - oy) > 80) continue
      o.brushed = last
      o.va += clamp(v * 0.0022, -1.7, 1.7)
    }
  }

  function aim() {
    const r = root.getBoundingClientRect()
    press.tx = press.cx - r.left
    press.ty = press.cy - r.top
  }

  function tick(now) {
    raf = 0
    const dt = Math.min(0.034, Math.max(0.001, (now - last) / 1000))
    last = now
    const held = press?.lifted ? press.b : null
    if (held) {
      // near the edge of the window the page moves along, so that the bench can always be reached
      const edge = 72
      const h = window.innerHeight
      const go = press.cy > h - edge ? press.cy - h + edge : press.cy < edge ? press.cy - edge : 0
      if (go) window.scrollBy(0, clamp(go, -edge, edge) * 14 * dt)
      aim()
    }
    let busy = Boolean(held)
    let changed = false
    const steps = Math.max(1, Math.round(dt / STEP))
    for (const b of [...bodies.values()]) {
      const was = b.mode
      if (b.mode === 'rest' && b.lift < 0.01) continue
      if (b.mode === 'home' && !b.va && !b.a && b.lift < 0.01) continue
      for (let i = 0; i < steps; i++) {
        if (b.mode === 'held') hang(b, dt / steps)
        else if (b.mode === 'homing') home(b, dt / steps)
        else if (b.mode === 'fall') fall(b, dt / steps)
        else if (b.mode === 'home') rock(b, dt / steps)
      }
      const want = b.mode === 'held' || b.mode === 'homing' ? 1 : b.mode === 'fall' ? 0.7 : 0
      const far = b.mode === 'homing' ? Math.min(1, Math.hypot(b.x - b.hx, b.y - b.hy) / 120) : want
      b.lift += (far - b.lift) * Math.min(1, dt * 14)
      if (b.mode === 'home' && Math.hypot(b.a, b.va / ROCK) < 0.004) b.a = b.va = 0
      if (b.lift < 0.01 && !want) b.lift = 0
      if (was !== b.mode) changed = true
      draw(b)
      busy = true
    }
    if (held) brush(held)
    if (changed) report()
    if (busy) raf = requestAnimationFrame(tick)
  }

  /* ---------- the hand ---------- */
  function lift() {
    const p = press
    clearTimeout(p.timer)
    const { b } = p
    p.lifted = true
    aim()
    const r = root.getBoundingClientRect()
    const [x, y] = [p.x0 - r.left, p.y0 - r.top]
    const [gx, gy] = turn(x - b.x, y - b.y, -b.a)
    Object.assign(p, { gx, gy, px: x, py: y, vx: 0, vy: 0 })
    b.mode = 'held'
    root.dataset.holding = ''
    try {
      b.el.setPointerCapture(p.id)
    } catch {
      // the pointer has gone already; its cancel event follows
    }
    report()
    if (still) follow()
    else {
      draw(b)
      wake()
    }
  }
  function follow() {
    // reduced motion: straight along with the hand, without a swing
    const { b } = press
    aim()
    b.a = 0
    b.x = press.tx - press.gx
    b.y = press.ty - press.gy
    b.lift = 1
    draw(b)
  }
  function letGo() {
    const p = press
    press = null
    clearTimeout(p.timer)
    if (!p.lifted) return
    delete root.dataset.holding
    swallow = true
    setTimeout(() => (swallow = false), 60)
    const { b } = p
    const [gx, gy] = turn(p.gx, p.gy, b.a)
    // speed of the hanging point while the thing turned about the grip
    b.vx = p.vx + b.va * gy
    b.vy = p.vy - b.va * gx
    if (still) b.vx = b.vy = b.va = 0
    const [cx, cy] = turn(0, b.cy, b.a)
    const near = Math.hypot(b.x + cx - b.hx, b.y + cy - b.hy - b.cy) < Math.max(NEAR, b.tool ? 0 : b.w * 0.4)
    if (near || b.w > W * 0.6) goHome(b)
    else drop(b)
    report()
    wake()
  }
  const onDown = (e) => {
    if (press || e.button !== 0) return
    const grip = e.target.closest?.('[data-grip]')
    const b = grip && bodies.get(grip.closest('[data-body]')?.dataset.body)
    if (!b) return
    const touch = e.pointerType !== 'mouse'
    press = { id: e.pointerId, b, touch, x0: e.clientX, y0: e.clientY, cx: e.clientX, cy: e.clientY, vx: 0, vy: 0, lifted: false }
    if (touch) press.timer = setTimeout(() => press && !press.lifted && lift(), HOLD)
  }
  const onMove = (e) => {
    if (!press || e.pointerId !== press.id) return
    press.cx = e.clientX
    press.cy = e.clientY
    if (!press.lifted) {
      const [dx, dy] = [Math.abs(press.cx - press.x0), Math.abs(press.cy - press.y0)]
      if (press.touch) {
        // up or down belongs to the page, sideways to the thing under the finger
        if (dx > 9 && dx > dy * 1.4) lift()
        else if (dy > 9) letGo()
      } else if (Math.hypot(dx, dy) > 4) lift()
    } else if (still) follow()
  }
  const onUp = (e) => press && e.pointerId === press.id && letGo()
  // once something is in the hand the page must not scroll under the finger
  const onTouch = (e) => press?.lifted && e.cancelable && e.preventDefault()
  const onMenu = (e) => press?.touch && e.preventDefault()
  const onClick = (e) => {
    if (!swallow) return
    swallow = false
    e.stopPropagation()
    e.preventDefault()
  }
  root.addEventListener('pointerdown', onDown)
  window.addEventListener('pointermove', onMove)
  window.addEventListener('pointerup', onUp)
  window.addEventListener('pointercancel', onUp)
  root.addEventListener('touchmove', onTouch, { passive: false })
  root.addEventListener('contextmenu', onMenu)
  root.addEventListener('click', onClick, true)

  measure()
  const watch = new ResizeObserver(() => {
    measure()
    wake()
  })
  watch.observe(root)
  for (const el of root.querySelectorAll('[data-watch]')) watch.observe(el)
  document.fonts?.ready.then(() => gone || measure())

  return {
    // without a hand: a small toss off the hook, or back onto it
    toggle(id) {
      const b = bodies.get(id)
      if (!b || b.mode === 'held') return
      if (b.mode === 'home' || b.mode === 'homing') {
        const way = b.hx > W * 0.6 ? -1 : b.hx < W * 0.3 ? 1 : returned % 2 ? -1 : 1
        // not all to the same spot
        Object.assign(b, { vx: way * (70 + ((tossed++ * 3) % 5) * 75), vy: -330, va: way * 2.2 })
        drop(b)
      } else {
        Object.assign(b, { vx: 0, vy: -200, va: 0 })
        goHome(b)
      }
      report()
      wake()
    },
    nudge(id) {
      const b = bodies.get(id)
      if (!b || b.mode !== 'home' || still) return
      b.va += 1.1
      wake()
    },
    allHome() {
      let wait = 0
      for (const b of bodies.values()) {
        if (b.mode !== 'rest' && b.mode !== 'fall') continue
        if (still) goHome(b)
        else {
          setTimeout(() => {
            if (gone || (b.mode !== 'rest' && b.mode !== 'fall')) return
            Object.assign(b, { vx: 0, vy: -200, va: 0 })
            goHome(b)
            report()
            wake()
          }, wait)
          wait += 90
        }
      }
      report()
    },
    measure,
    peek: () => [...bodies.values()].map(({ id, mode, x, y, a }) => ({ id, mode, x, y, a })),
    stop() {
      gone = true
      cancelAnimationFrame(raf)
      raf = 0
      clearTimeout(press?.timer)
      press = null
      watch.disconnect()
      root.removeEventListener('pointerdown', onDown)
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
      window.removeEventListener('pointercancel', onUp)
      root.removeEventListener('touchmove', onTouch)
      root.removeEventListener('contextmenu', onMenu)
      root.removeEventListener('click', onClick, true)
      for (const b of bodies.values()) {
        b.el.style.transform = b.el.style.zIndex = ''
        if (b.shadow) b.shadow.style.transform = b.shadow.style.opacity = ''
      }
      bodies.clear()
    },
  }
}
