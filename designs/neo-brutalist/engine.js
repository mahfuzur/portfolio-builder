// The heap: where every block is, and how it falls, lifts, flies, hits a wall and settles.
// Nothing here draws text. It moves the elements it is given and stops its clock when all is still.

const FLAT = 8 // shadow of a block lying down, px
const LIFTED = 18 // shadow of a block in the hand
const KEEP = 0.67 // speed left after a wall
const SQUASH = 0.08 // how much a block flattens against it
const rad = Math.PI / 180
const clamp = (v, a, b) => (a > b ? (a + b) / 2 : Math.min(b, Math.max(a, v)))

// Where the first blocks lie in the heap, as a share of the spread allowed on each side. The rest follow a spiral.
const SPOTS = [
  [0, 0.02, -2.2],
  [0.86, -0.5, 4.2],
  [-0.92, -0.36, -5],
  [0.78, 0.72, -3.4],
  [-0.8, 0.82, 4.6],
  [0.1, -1, 2.4],
  [-0.2, 1, -2.6],
  [1, 0.12, 5.6],
  [-1, 0.2, -4.2],
  [0.45, 0.95, 3.2],
  [-0.5, -0.95, -5.4],
]
const spot = (i) => {
  if (i < SPOTS.length) return SPOTS[i]
  const a = i * 137.5 * rad
  return [Math.cos(a) * 0.95, Math.sin(a) * 0.95, ((i * 47) % 11) - 5]
}

export function createHeap({ stage, els, reduced, tilt, rtl, onOpen, onClose, onAway }) {
  let W = 1
  let H = 1
  let top = els.length
  let frame = 0
  let last = 0
  let openId = null
  let drag = null
  let tap = { id: -1, at: 0 }
  let swallow = false
  const still = () => reduced.matches
  const phone = () => W < 600
  const side = rtl ? -1 : 1

  const bodies = els.map((el, i) => ({
    el, i, w: 0, h: 0, x: 0, y: 0, vx: 0, vy: 0, r: 0, vr: 0, s: 1, vs: 0,
    tx: 0, ty: 0, tr: 0, ts: 1, // where a spring is pulling it
    lift: FLAT, vl: 0, tl: FLAT, // its shadow
    q: [0, 0], vq: [0, 0], dir: [0, 0], hold: 0, // how flat it is against a wall, per axis
    mode: 'rest', delay: 0, loose: false, away: false, z: 0,
  }))

  const measure = () => {
    W = stage.clientWidth
    H = stage.clientHeight
    for (const b of bodies) {
      b.w = b.el.offsetWidth
      b.h = b.el.offsetHeight
    }
  }
  const home = (b) => {
    const [sx, sy, r] = spot(b.i)
    const small = phone()
    const rx = small ? 7 : clamp((W - b.w) / 2 - 30, 20, 215)
    const ry = small ? clamp((H - b.h) / 2 - 24, 0, 62) : clamp((H - b.h) / 2 - 26, 0, H > 1000 ? 235 : 150)
    const turn = clamp(r * (small ? 0.62 : 1), -tilt, tilt)
    const at = { x: W / 2 + sx * rx * side, y: H / 2 + sy * ry, r: turn }
    if (small) return at
    // a tall block leans further out than a short one: keep all of it on the screen
    const s = b.s
    b.s = 1
    const [l, right, t, d] = walls(b, turn)
    b.s = s
    return { x: clamp(at.x, l, right), y: clamp(at.y, t, d), r: turn }
  }
  function reach(b, r = b.r) {
    const c = Math.abs(Math.cos(r * rad))
    const n = Math.abs(Math.sin(r * rad))
    return [((b.w * c + b.h * n) / 2) * b.s, ((b.w * n + b.h * c) / 2) * b.s]
  }
  function walls(b, r) {
    const [ex, ey] = reach(b, r)
    return rtl ? [ex + FLAT, W - ex, ey, H - ey - FLAT] : [ex, W - ex - FLAT, ey, H - ey - FLAT]
  }

  const draw = (b) => {
    const [ex, ey] = reach(b)
    const up = (b.lift - FLAT) * 0.6
    const x = b.x - b.w / 2 + b.dir[0] * ex * b.q[0] - up * side
    const y = b.y - b.h / 2 + b.dir[1] * ey * b.q[1] - up
    b.el.style.transform = `translate3d(${x.toFixed(2)}px,${y.toFixed(2)}px,0) scale(${(1 - b.q[0]).toFixed(4)},${(1 - b.q[1]).toFixed(4)}) rotate(${b.r.toFixed(3)}deg) scale(${b.s.toFixed(4)})`
    // the light never turns: the shadow falls straight down and to one side however the block lies
    const c = Math.cos(b.r * rad)
    const n = Math.sin(b.r * rad)
    const l = b.lift / b.s
    b.el.style.setProperty('--sx', `${(l * side * c + l * n).toFixed(1)}px`)
    b.el.style.setProperty('--sy', `${(l * c - l * side * n).toFixed(1)}px`)
  }
  const raise = (b) => {
    if (b.z !== top) b.z = ++top
    b.el.style.zIndex = b.z
  }
  const topOf = (not) => bodies.filter((b) => b !== not && !b.away && !b.loose).sort((a, b) => b.z - a.z)[0]
  const flatten = (b, axis, dir, speed) => {
    b.q[axis] = SQUASH * Math.min(1, speed / 900)
    b.vq[axis] = 0
    b.dir[axis] = dir
    b.hold = 0.04
  }
  const pull = (b, t) => {
    b.mode = 'spring'
    b.tx = t.x
    b.ty = t.y
    b.tr = t.r
    b.ts = 1
    if (still()) {
      Object.assign(b, { x: t.x, y: t.y, r: t.r, s: 1, vx: 0, vy: 0, vr: 0, vs: 0, mode: 'rest' })
      b.lift = b.tl
      draw(b)
    } else wake()
  }
  const countAway = () => onAway(bodies.filter((b) => b.away).length)

  // ---------- the clock ----------
  const step = (b, dt) => {
    if (b.delay > 0) {
      b.delay -= dt
      return true
    }
    if (b.mode === 'drag') {
      b.vr += ((b.tr - b.r) * 160 - b.vr * 16) * dt
      b.r += b.vr * dt
    } else if (b.mode === 'fly' || b.mode === 'leave') {
      const v = Math.hypot(b.vx, b.vy)
      const w = b.mode === 'leave' ? v : Math.max(0, v * Math.exp(-1.35 * dt) - 420 * dt)
      const k = v ? w / v : 0
      b.vx *= k
      b.vy *= k
      b.x += b.vx * dt
      b.y += b.vy * dt
      b.vr += ((b.tr - b.r) * 26 - b.vr * 5) * dt
      b.r += b.vr * dt
      if (b.mode === 'leave') {
        const [ex, ey] = reach(b)
        if (b.x < -ex - 40 || b.x > W + ex + 40 || b.y < -ey - 40 || b.y > H + ey + 40) {
          b.mode = 'rest'
          b.away = true
          b.vx = b.vy = 0
          countAway()
        }
      } else {
        const [l, r, t, d] = walls(b)
        const hit = (axis, dir, at) => {
          const p = axis ? 'y' : 'x'
          const vp = axis ? 'vy' : 'vx'
          const speed = Math.abs(b[vp])
          b[p] = at
          if (b[vp] * dir > 0) {
            if (speed > 90) flatten(b, axis, dir, speed)
            b[vp] *= -KEEP
            b.vr += (axis ? b.vx : -b.vy) * 0.03 * dir
          }
        }
        if (l < r) {
          if (b.x < l) hit(0, -1, l)
          else if (b.x > r) hit(0, 1, r)
        } else b.x += (W / 2 - b.x) * Math.min(1, 10 * dt)
        if (t < d) {
          if (b.y < t) hit(1, -1, t)
          else if (b.y > d) hit(1, 1, d)
        } else b.y += (H / 2 - b.y) * Math.min(1, 10 * dt)
        if (w < 6 && Math.abs(b.vr) < 2 && Math.abs(b.tr - b.r) < 0.15) b.mode = 'rest'
      }
    } else if (b.mode === 'fall') {
      b.vy += 5600 * dt
      b.y += b.vy * dt
      if (b.y >= b.ty) {
        const speed = b.vy
        b.y = b.ty
        flatten(b, 1, 1, speed)
        if (speed > 700) b.vy = -speed * 0.13
        else {
          b.vy = 0
          b.mode = 'rest'
        }
        if (b.i === 0 && speed > 700) rock()
      }
    } else if (b.mode === 'spring') {
      const go = (p, v, t, k, c) => {
        b[v] += ((b[t] - b[p]) * k - b[v] * c) * dt
        b[p] += b[v] * dt
      }
      go('x', 'vx', 'tx', 230, 19)
      go('y', 'vy', 'ty', 230, 19)
      go('r', 'vr', 'tr', 200, 13)
      go('s', 'vs', 'ts', 320, 20)
      if (Math.abs(b.tx - b.x) + Math.abs(b.ty - b.y) < 0.3 && Math.hypot(b.vx, b.vy) < 6 && Math.abs(b.vr) < 0.6 && Math.abs(b.tr - b.r) < 0.05 && Math.abs(1 - b.s) < 0.002 && Math.abs(b.vs) < 0.02) {
        Object.assign(b, { x: b.tx, y: b.ty, r: b.tr, s: 1, vx: 0, vy: 0, vr: 0, vs: 0, mode: 'rest' })
      }
    }
    // squash and shadow are springs of their own, both underdamped: they pass the mark before they settle
    if (b.hold > 0) b.hold -= dt
    else {
      for (const a of [0, 1]) {
        b.vq[a] += (-620 * b.q[a] - 15 * b.vq[a]) * dt
        b.q[a] += b.vq[a] * dt
      }
    }
    b.vl += ((b.tl - b.lift) * 760 - b.vl * 26) * dt
    b.lift += b.vl * dt
    const calm = b.hold <= 0 && Math.abs(b.q[0]) + Math.abs(b.q[1]) < 0.0004 && Math.abs(b.vq[0]) + Math.abs(b.vq[1]) < 0.02 && Math.abs(b.tl - b.lift) < 0.05 && Math.abs(b.vl) < 1
    if (calm && b.mode === 'rest') {
      b.q = [0, 0]
      b.lift = b.tl
      return false
    }
    return true
  }
  const tick = (now) => {
    let t = Math.min(0.05, (now - last) / 1000)
    last = now
    const moving = new Set()
    while (t > 0.0001) {
      const dt = Math.min(t, 1 / 120)
      t -= dt
      for (const b of bodies) if (b.busy && step(b, dt)) moving.add(b)
    }
    for (const b of bodies) {
      if (!b.busy) continue
      draw(b)
      b.busy = moving.has(b) || b.mode !== 'rest'
    }
    frame = bodies.some((b) => b.busy) ? requestAnimationFrame(tick) : 0
  }
  // starts the clock; a block that is already still stays out of it after one round
  const wake = () => {
    for (const b of bodies) b.busy = true
    if (!frame) {
      last = performance.now()
      frame = requestAnimationFrame(tick)
    }
  }
  const settle = () => {
    for (const b of bodies) {
      b.lift = b.tl
      b.q = [0, 0]
      draw(b)
    }
  }

  // the last block lands and the heap feels it
  const rock = () => {
    for (const b of bodies) {
      if (b.i === 0 || b.loose || b.mode === 'drag' || b.mode === 'spring') continue
      const [sx, sy] = spot(b.i)
      Object.assign(b, { mode: 'spring', tx: b.x, tr: b.r, ts: 1, busy: true })
      b.vx = sx * 260 * side
      b.vy = sy * 170 - 90
      b.vr = (b.i % 2 ? 1 : -1) * 46
    }
  }
  const drop = () => {
    measure()
    const n = bodies.length
    const total = Math.min(1.05, n * 0.12)
    for (const b of bodies) {
      const h = home(b)
      Object.assign(b, { x: h.x, r: h.r, tr: h.r, tx: h.x, ty: h.y, vx: 0, vy: 0, vr: 0, s: 1, away: false, loose: false, z: n - b.i })
      b.el.style.zIndex = b.z
      if (still()) {
        b.y = h.y
        b.mode = 'rest'
      } else {
        b.y = -b.h / 2 - 60
        b.mode = 'fall'
        b.vy = 500
        b.delay = n > 1 ? ((n - 1 - b.i) / (n - 1)) * total + (b.i === 0 ? 0.16 : 0) : 0
      }
      draw(b)
    }
    top = n
    if (!still()) wake()
  }
  const restack = () => {
    const n = bodies.length
    top = n
    for (const b of bodies) {
      b.away = b.loose = false
      b.tl = FLAT
      b.z = n - b.i
      b.el.style.zIndex = b.z
      pull(b, home(b))
    }
    countAway()
  }

  // ---------- enlarging: the element has just changed size; carry on from how big it looked ----------
  const resized = (b) => {
    const w = b.w * b.s
    b.w = b.el.offsetWidth
    b.h = b.el.offsetHeight
    b.s = b.w ? w / b.w : 1
  }
  const open = (id) => {
    const b = bodies[id]
    openId = id
    if (b.mode === 'drag') drag = null
    b.back = b.away ? home(b) : { x: b.tx && b.mode === 'spring' ? b.tx : b.x, y: b.ty && b.mode === 'spring' ? b.ty : b.y, r: b.tr }
    b.away = false
    raise(b)
    resized(b)
    b.tl = LIFTED
    b.vx = b.vy = 0
    pull(b, { x: W / 2, y: H / 2, r: 0 })
    countAway()
  }
  const close = () => {
    if (openId === null) return
    const b = bodies[openId]
    openId = null
    resized(b)
    b.tl = FLAT
    const s = b.s
    b.s = 1
    const [l, r, t, d] = walls(b, b.back.r)
    b.s = s
    pull(b, { x: clamp(b.back.x, l, r), y: clamp(b.back.y, t, d), r: b.back.r })
  }

  // ---------- the hand ----------
  const lift = (b) => {
    raise(b)
    b.tl = LIFTED
    if (still()) {
      b.lift = LIFTED
      draw(b)
    } else wake()
  }
  const down = (e) => {
    if (e.button || drag) return
    const el = e.target.closest('[data-block]')
    const b = el && bodies[Number(el.dataset.block)]
    if (openId !== null) {
      if (!b || b.i !== openId) onClose()
      return
    }
    if (!b || b.delay > 0) return
    const control = Boolean(e.target.closest('a, button'))
    const box = stage.getBoundingClientRect()
    drag = { b, id: e.pointerId, control, live: false, box, px: e.clientX, py: e.clientY, trail: [], from: b.mode === 'spring' ? { x: b.tx, y: b.ty, r: b.tr } : null }
    if (!control) lift(b)
  }
  const move = (e) => {
    if (!drag || e.pointerId !== drag.id) return
    const { b } = drag
    if (!drag.live) {
      if (Math.hypot(e.clientX - drag.px, e.clientY - drag.py) < 6) return
      drag.live = true
      swallow = true
      stage.setPointerCapture(e.pointerId)
      stage.dataset.holding = ''
      window.getSelection()?.removeAllRanges()
      drag.ox = b.x - (drag.px - drag.box.left)
      drag.oy = b.y - (drag.py - drag.box.top)
      drag.r0 = clamp(b.r, -tilt, tilt)
      drag.wasTop = !b.loose && topOf()?.i === b.i
      b.mode = 'drag'
      b.vx = b.vy = 0
      lift(b)
    }
    const now = e.timeStamp
    drag.trail.push([now, e.clientX, e.clientY])
    while (drag.trail.length > 2 && now - drag.trail[0][0] > 90) drag.trail.shift()
    let x = e.clientX - drag.box.left + drag.ox
    let y = e.clientY - drag.box.top + drag.oy
    if (!phone()) {
      const [l, r, t, d] = walls(b)
      x = clamp(x, l, r)
      y = clamp(y, t, d)
    }
    // it swings a little behind the hand
    b.tr = still() ? drag.r0 : clamp(drag.r0 + (x - b.x) * 0.35, -tilt - 3, tilt + 3)
    b.x = x
    b.y = y
    if (still()) draw(b)
    else wake()
  }
  const up = (e) => {
    if (!drag || e.pointerId !== drag.id) return
    const { b, live, control, trail, wasTop, from, r0 } = drag
    drag = null
    delete stage.dataset.holding
    if (!live) {
      b.tl = FLAT
      if (still()) {
        b.lift = FLAT
        draw(b)
      } else wake()
      if (e.type === 'pointercancel' || control) return
      if (tap.id === b.i && e.timeStamp - tap.at < 400) {
        tap = { id: -1, at: 0 }
        onOpen(b.i)
      } else tap = { id: b.i, at: e.timeStamp }
      if (from && b.mode === 'rest') pull(b, from)
      return
    }
    // the click that ends a drag is not a click
    setTimeout(() => (swallow = false), 0)
    b.tl = FLAT
    b.loose = true
    b.tr = r0
    const [t0, x0, y0] = trail[0]
    const [t1, x1, y1] = trail[trail.length - 1]
    const stale = e.timeStamp - t1 > 70 || t1 - t0 < 4 || e.type === 'pointercancel'
    let vx = stale ? 0 : ((x1 - x0) / (t1 - t0)) * 1000
    let vy = stale ? 0 : ((y1 - y0) / (t1 - t0)) * 1000
    const v = Math.hypot(vx, vy)
    if (v > 4200) {
      vx *= 4200 / v
      vy *= 4200 / v
    }
    const lonely = !bodies.some((o) => o !== b && !o.away)
    const [l, r, t, d] = walls(b, r0)
    const far = Math.hypot(b.x - W / 2, b.y - H / 2) > W * 0.42
    if (phone() && !lonely && e.type !== 'pointercancel' && (v > 420 || far)) {
      // on a phone there is no room to lie beside the heap: a thrown block leaves the screen
      if (still()) {
        b.away = true
        b.x = (vx || b.x - W / 2) > 0 ? W * 2 : -W
        b.lift = FLAT
        draw(b)
        countAway()
      } else {
        const m = v > 420 ? v : 1
        const dx = v > 420 ? vx : b.x - W / 2
        const dy = v > 420 ? vy : b.y - H / 2
        const len = v > 420 ? m : Math.hypot(dx, dy) || 1
        const out = Math.max(1500, v)
        Object.assign(b, { mode: 'leave', vx: (dx / len) * out, vy: (dy / len) * out, tr: clamp((dx / len) * 14, -14, 14) })
        wake()
      }
    } else if (still() || (v < 60 && b.x >= l && b.x <= r && b.y >= t && b.y <= d)) {
      if (still()) pull(b, { x: clamp(b.x, l, r), y: clamp(b.y, t, d), r: r0 })
      else pull(b, { x: b.x, y: b.y, r: r0 })
    } else if (v < 60 || l >= r) pull(b, { x: clamp(b.x, l, r), y: clamp(b.y, t, d), r: r0 })
    else {
      Object.assign(b, { mode: 'fly', vx, vy, tr: clamp(r0 + (vx / 1000) * 2, -tilt, tilt) })
      wake()
    }
    // whichever block is on top now gives a small hop: your turn
    const next = wasTop && !still() && topOf(b)
    if (next) next.vl += 260
  }
  const click = (e) => {
    if (!swallow) return
    e.preventDefault()
    e.stopPropagation()
  }
  const noNativeDrag = (e) => e.preventDefault()
  stage.addEventListener('pointerdown', down)
  stage.addEventListener('pointermove', move)
  stage.addEventListener('pointerup', up)
  stage.addEventListener('pointercancel', up)
  stage.addEventListener('click', click, true)
  stage.addEventListener('dragstart', noNativeDrag)

  return {
    drop,
    restack,
    open,
    close,
    // the keyboard reached this block: bring it where it can be seen
    show(id) {
      const b = bodies[id]
      if (openId === id) return
      raise(b)
      if (b.away) {
        b.away = b.loose = false
        pull(b, home(b))
        countAway()
      }
    },
    nudge(id, dx, dy) {
      const b = bodies[id]
      if (openId === id || b.delay > 0) return
      raise(b)
      b.loose = true
      const [l, r, t, d] = walls(b)
      const x = b.mode === 'spring' ? b.tx : b.x
      const y = b.mode === 'spring' ? b.ty : b.y
      pull(b, { x: clamp(x + dx, l, r), y: clamp(y + dy, t, d), r: b.tr })
    },
    // the window, or the text in a block, changed size
    refit() {
      const w = W
      const h = H
      measure()
      for (const b of bodies) {
        if (b.away) continue
        if (b.i === openId) {
          pull(b, { x: W / 2, y: H / 2, r: 0 })
          continue
        }
        if (b.mode === 'drag' || b.mode === 'leave') continue
        if (!b.loose) {
          const t = home(b)
          if (b.mode === 'fall') Object.assign(b, { x: t.x, tx: t.x, ty: t.y })
          else if (Math.abs(t.x - b.x) + Math.abs(t.y - b.y) > 0.5) pull(b, t)
        } else {
          const [l, r, t, d] = walls(b)
          pull(b, { x: clamp((b.x / w) * W, l, r), y: clamp((b.y / h) * H, t, d), r: b.tr })
        }
      }
    },
    settle() {
      for (const b of bodies) if (b.mode !== 'rest' && b.i !== openId) pull(b, b.loose ? { x: b.x, y: b.y, r: b.tr } : home(b))
      settle()
    },
    destroy() {
      cancelAnimationFrame(frame)
      stage.removeEventListener('pointerdown', down)
      stage.removeEventListener('pointermove', move)
      stage.removeEventListener('pointerup', up)
      stage.removeEventListener('pointercancel', up)
      stage.removeEventListener('click', click, true)
      stage.removeEventListener('dragstart', noNativeDrag)
      delete stage.dataset.holding
      for (const b of bodies) for (const p of ['transform', 'z-index', '--sx', '--sy']) b.el.style.removeProperty(p)
    },
  }
}
