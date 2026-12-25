// The walk itself: what the keys, buttons, pad and pointer ask for, where the walker is, and what that sets off.
import { clamp } from './paper'
import { makeScene } from './scene'
import { layOut } from './world'

const PACE = 250 // units a second
const HURRY = 390 // after a key has been held a while
const GRAVITY = 1500
const LEAP = 505 // a jump of about 85 units: enough for every parcel

const FORWARD = new Set(['ArrowRight', 'KeyD'])
const BACK = new Set(['ArrowLeft', 'KeyA'])
const UP = new Set(['Space', 'ArrowUp', 'KeyW'])

// tell: { stop(i), parcel(id), stage(i), badge(id), progress(stage, part), arch(sizes), lettering(x, seen), satchel(), back(), pad(bool) }
export function startWalk({ canvas, walk, settings, face, reduced, from, tell }) {
  const g = canvas.getContext('2d')
  const scene = makeScene({ walk, colors: settings.colors, face, reduced })
  const way = walk.dir === 'rtl' ? -1 : 1
  let world
  let scale = 1
  let narrow = false
  let raf = 0
  let before = 0
  let stopped = false // a dialog or the page view is open
  let shown = true

  let x = 0
  let vx = 0
  let h = 0
  let vh = 0
  let facing = 1
  let stride = 0
  let held = 0
  let trip = null // { to, jump, stop, arrive }
  let near = -1
  let stage = 0
  let wipe = null
  const keys = new Set()
  const hands = new Map() // pointers holding a button: id -> 'forward' | 'back'
  let stick = 0
  const read = new Map()
  const opened = new Map()
  const found = new Set()
  let flights = []

  const time = () => performance.now()

  function measure() {
    const r = canvas.getBoundingClientRect()
    if (!r.width || !r.height) return
    narrow = r.height < 300
    const H = narrow ? 333 : 420
    const depth = narrow ? 58 : 94
    const css = r.height / H
    const dense = Math.min(window.devicePixelRatio || 1, 2)
    canvas.width = Math.round(r.width * dense)
    canvas.height = Math.round(r.height * dense)
    const W = r.width / css
    // keep the walker at the same place in the same stage
    const old = world && { i: stage, part: (x - world.stages[stage].x0) / (world.stages[stage].x1 - world.stages[stage].x0), early: x <= world.start + 1 }
    world = layOut(walk, W, narrow)
    scale = css
    scene.resize({ width: W, height: H, scale: css * dense, depth, layout: world })
    if (old) {
      const s = world.stages[old.i]
      x = old.early ? world.start : clamp(s.x0 + old.part * (s.x1 - s.x0), world.start, world.goal)
      if (trip?.stop >= 0) trip.to = beforeStop(trip.stop)
    } else x = world.start
    const a = scene.archAt()
    tell.arch({ top: (H - depth + a.top) * css, board: a.board * css, banner: a.banner * css, width: world.half * 2 * css, scale: css })
    draw(time())
    wake()
  }

  // ---- places to go

  const reach = (i) => (walk.stops[i].kind === 'crate' ? (narrow ? 92 : 76) : walk.stops[i].kind === 'post' ? 60 : 50)
  const beforeStop = (i) => clamp(world.stopX[i] - (walk.stops[i].kind === 'start' ? 0 : walk.stops[i].kind === 'post' ? 44 : walk.stops[i].kind === 'crate' ? (narrow ? 108 : 90) * 0.72 : 26), world.start, world.goal)

  function go(to, more = {}) {
    trip = { to: clamp(to, world.start, world.goal), ...more }
    keys.clear()
    if (reduced) {
      // no running past the scenery: be there
      const was = x
      x = trip.to
      sweep(was, x)
      arrive()
    }
    wake()
  }
  function arrive() {
    const { stop, jump } = trip
    trip = null
    vx = 0
    if (jump) return leap()
    const i = stop ?? touching()
    near = i
    if (i >= 0) open(i)
  }
  const goStop = (i) => walk.stops[i] && go(beforeStop(i), { stop: i })
  const goStage = (i) => {
    if (!walk.stages[i]) return
    const first = walk.stops.findIndex((s) => s.stage === i)
    goStop(first)
  }

  function open(i) {
    if (!read.has(i)) read.set(i, time())
    tell.stop(i)
  }
  function leap() {
    if (h > 0 || stopped) return
    vh = LEAP
    h = 0.01
    if (reduced) {
      // the parcel in reach comes without the leap having to be watched
      grab(true)
    }
    wake()
  }

  function touching() {
    let best = -1
    walk.stops.forEach((s, i) => {
      const d = Math.abs(world.stopX[i] - x)
      if (d < reach(i) && (best < 0 || d < Math.abs(world.stopX[best] - x))) best = i
    })
    return best
  }
  function grab(sure) {
    if (!sure && h < 44) return
    walk.parcels.forEach((p, i) => {
      if (opened.has(p.id) || Math.abs(world.parcelX[i] - x) > (narrow ? 44 : 36)) return
      opened.set(p.id, time())
      tell.parcel(p.id)
    })
  }

  // everything between two places has been walked past
  function sweep(a, b) {
    const [lo, hi] = [Math.min(a, b), Math.max(a, b)]
    walk.badges.forEach((badge, i) => {
      const bx = world.badgeX[i]
      if (found.has(badge.id) || bx < lo - 12 || bx > hi + 12) return
      found.add(badge.id)
      if (!reduced) flights.push({ index: i, at: time() })
      tell.badge(badge.id)
    })
    if (trip)
      walk.stops.forEach((s, i) => {
        if (s.kind === 'crate' && !read.has(i) && world.stopX[i] > lo && world.stopX[i] < hi) read.set(i, time())
      })
  }

  // ---- time passing

  function step(dt, now) {
    const was = x
    let ask = 0
    for (const k of keys) ask += FORWARD.has(k) ? way : BACK.has(k) ? -way : 0
    for (const v of hands.values()) ask += v === 'forward' ? 1 : -1
    ask = clamp(ask + stick * way, -1, 1)
    if (ask) trip = null
    const pace = settings.pace
    if (trip) {
      const left = trip.to - x
      const want = Math.sign(left) * clamp(Math.abs(left) * 3.4, 90, 5200)
      vx += clamp(want - vx, -9000 * dt, 9000 * dt)
      if (Math.abs(left) <= Math.abs(vx * dt) || Math.abs(left) < 1) {
        x = trip.to
        sweep(was, x)
        arrive()
      } else x += vx * dt
      held = 0
    } else {
      held = ask ? held + dt : 0
      const top = (PACE + (HURRY - PACE) * clamp((held - 1) / 1.2, 0, 1)) * pace
      vx += clamp(ask * top - vx, -1500 * dt, 1500 * dt)
      x += vx * dt
    }
    x = clamp(x, world.start, world.goal)
    if (x === world.start || x === world.goal) if (!trip) vx = x === was ? 0 : vx
    if (Math.abs(vx) > 4) facing = Math.sign(vx)
    if (x !== was) sweep(was, x)

    if (h > 0 || vh > 0) {
      h += vh * dt
      vh -= GRAVITY * dt
      grab(false)
      if (h <= 0) h = vh = 0
    }

    const s = world.stageAt(x)
    if (s !== stage && !(wipe && wipe.t < 1 && !reduced)) {
      wipe = reduced ? null : { from: stage, t: 0, way: s > stage ? 1 : -1 }
      stage = s
      tell.stage(s)
    }
    if (wipe) {
      wipe.t += dt / 0.95
      if (wipe.t >= 1) wipe = null
    }
    if (!trip) {
      const i = touching()
      if (i !== near) {
        near = i
        if (i >= 0) open(i)
      }
    }
    flights = flights.filter((f) => now - f.at < 460)
    // one stride is 62 units; hurrying never makes the legs a blur
    stride += (Math.min(Math.abs(vx), 520) * dt) / 62
  }

  function draw(now) {
    if (!world) return
    const moving = Math.abs(vx) > 12
    const pose = h > 0 ? 'jump' : moving ? 'walk' : 'idle'
    const frame = pose === 'walk' ? Math.floor(stride * 6) % 6 : pose === 'idle' && !reduced ? Math.floor(now / 340) % 4 : 0
    const cam = world.cam(x)
    scene.draw(g, { cam, x, jump: h, pose, frame, facing, time: now, wipe, stage, read, opened, found, flights })
    const s = world.stages[stage]
    const from = stage ? s.x0 : world.start
    const to = stage === world.stages.length - 1 ? world.goal : s.x1
    tell.progress(stage, clamp((x - from) / (to - from), 0, 1))
    const ax = (world.arch - cam) * scale
    tell.lettering(way > 0 ? ax : canvas.clientWidth - ax, ax > -world.half * scale - 80)
  }

  const busy = () => keys.size || hands.size || stick || trip || h > 0 || Math.abs(vx) > 1 || wipe || flights.length
  function tick(now) {
    raf = 0
    // a frame's own time can lie a moment before the call that asked for it
    const dt = clamp((now - before) / 1000, 0, 0.1)
    before = now
    pads()
    if (!stopped && world) {
      step(dt, now)
      draw(now)
    }
    if (shown && (padded || (!stopped && (!reduced || busy())))) raf = requestAnimationFrame(tick)
  }
  function wake() {
    if (raf || !shown || (stopped && !padded)) return
    before = time()
    raf = requestAnimationFrame(tick)
  }

  // ---- hands on the controls

  const typing = (e) => e.target.closest?.('input, textarea, select, dialog')
  const onKey = (e) => {
    if (stopped || e.ctrlKey || e.metaKey || e.altKey || typing(e)) return
    const { code } = e
    if (FORWARD.has(code) || BACK.has(code)) {
      e.preventDefault()
      keys.add(code)
      wake()
    } else if (UP.has(code)) {
      // Space on a focused button presses that button; Up in a long caption scrolls it
      if (code === 'Space' && e.target.closest?.('button, a')) return
      if (code === 'ArrowUp' && e.target.closest?.('[data-scrolls]')) return
      e.preventDefault()
      if (!e.repeat) leap()
    } else if (code === 'KeyS' && !e.repeat) tell.satchel()
  }
  const offKey = (e) => keys.delete(e.code)
  const letGo = () => {
    keys.clear()
    hands.clear()
  }

  const onBand = (e) => {
    const r = canvas.getBoundingClientRect()
    const px = e.clientX - r.left
    const at = world.cam(x) + (way > 0 ? px : r.width - px) / scale
    const up = (r.bottom - e.clientY) / scale - (narrow ? 58 : 94)
    const p = up > 80 ? walk.parcels.findIndex((q, i) => !opened.has(q.id) && Math.abs(world.parcelX[i] - at) < 46) : -1
    if (p >= 0) return go(world.parcelX[p], { jump: true })
    const i = walk.stops.findIndex((s, n) => s.kind !== 'start' && Math.abs(world.stopX[n] - at) < (s.kind === 'crate' ? 76 : 70))
    if (i >= 0) goStop(i)
    else go(at)
  }

  // ---- a gamepad: stick or cross to walk, south to jump, shoulders for stages, west or north for the satchel
  let padded = false
  let down = new Set()
  function pads() {
    if (!padded) return
    let list = []
    try {
      list = [...(navigator.getGamepads?.() || [])].filter(Boolean)
    } catch {
      // a frame may not be allowed to ask
    }
    const now = new Set()
    let s = 0
    for (const p of list) {
      p.buttons.forEach((b, i) => b.pressed && now.add(i))
      const a = p.axes[0] || 0
      if (Math.abs(a) > 0.25) s = a
    }
    if (now.has(15)) s = 1
    if (now.has(14)) s = -1
    stick = s
    const fresh = [...now].filter((i) => !down.has(i))
    down = now
    if (stopped) {
      stick = 0
      if (fresh.some((i) => i >= 1 && i <= 3)) tell.back()
      return
    }
    if (fresh.includes(0)) leap()
    if (fresh.includes(5)) goStage(Math.min(stage + 1, walk.stages.length - 1))
    if (fresh.includes(4)) goStage(Math.max(stage - 1, 0))
    if (fresh.includes(2) || fresh.includes(3)) tell.satchel()
  }
  const onPad = () => {
    let any = false
    try {
      any = [...(navigator.getGamepads?.() || [])].some(Boolean)
    } catch {
      // as above
    }
    padded = any
    if (!any) stick = 0
    tell.pad(any)
    wake()
  }

  const onHide = () => {
    letGo()
    seeing(!document.hidden)
  }
  let inView = true
  const seeing = (tab) => {
    shown = tab && inView
    if (shown) wake()
    else {
      cancelAnimationFrame(raf)
      raf = 0
    }
  }
  const size = new ResizeObserver(measure)
  const view = new IntersectionObserver(([e]) => {
    inView = e.isIntersecting
    seeing(!document.hidden)
  })

  window.addEventListener('keydown', onKey)
  window.addEventListener('keyup', offKey)
  window.addEventListener('blur', letGo)
  window.addEventListener('gamepadconnected', onPad)
  window.addEventListener('gamepaddisconnected', onPad)
  document.addEventListener('visibilitychange', onHide)
  canvas.addEventListener('click', onBand)
  measure()
  size.observe(canvas)
  view.observe(canvas)
  onPad()
  if (from > 0) {
    // an address with a stage in it starts there
    stage = from
    const i = walk.stops.findIndex((s) => s.stage === from)
    x = beforeStop(i)
    near = i
    open(i)
    tell.stage(from)
    draw(time())
  }

  return {
    goStop,
    goStage,
    leap,
    hold(id, dir) {
      if (dir) hands.set(id, dir)
      else hands.delete(id)
      trip = dir ? null : trip
      wake()
    },
    openParcel(id) {
      if (!opened.has(id)) opened.set(id, time() - (reduced ? 9999 : 0))
      wake()
      if (stopped || reduced) draw(time())
    },
    pause(v) {
      if (stopped === v) return
      stopped = v
      letGo()
      if (v) {
        vx = 0
        if (!padded) {
          cancelAnimationFrame(raf)
          raf = 0
        }
      } else wake()
    },
    end() {
      cancelAnimationFrame(raf)
      size.disconnect()
      view.disconnect()
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('keyup', offKey)
      window.removeEventListener('blur', letGo)
      window.removeEventListener('gamepadconnected', onPad)
      window.removeEventListener('gamepaddisconnected', onPad)
      document.removeEventListener('visibilitychange', onHide)
      canvas.removeEventListener('click', onBand)
      scene.drop()
    },
  }
}
