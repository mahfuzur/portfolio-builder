// The view onto the board: where it is, how close, and everything that moves it. React draws the board once;
// this moves it, fades its layers by how close it is, and keeps the small map and the depth line in step.
// Nothing runs while nothing moves.
import { E } from './plan.js'

const clamp = (v, a, b) => Math.max(a, Math.min(b, v))
const ramp = (v, a, b) => {
  const t = clamp((v - a) / (b - a), 0, 1)
  return t * t * (3 - 2 * t)
}
const mix = (a, b, t) => a + (b - a) * t
const hits = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h
const inout = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (2 - 2 * t) ** 3 / 2)

const DEEPEST = 124 // body text in screen pixels at the closest

// The path of a camera from one view to another: a little out, across, and in again (van Wijk and Nuij).
function flight(a, b, rho) {
  const dx = b.x - a.x
  const dy = b.y - a.y
  const u1 = Math.hypot(dx, dy)
  const at = (u, w) => ({ x: a.x + dx * u, y: a.y + dy * u, w })
  if (u1 < 1) return (t) => at(t, a.w * (b.w / a.w) ** t)
  const r2 = rho * rho
  const q = (w, sign) => Math.asinh(-((b.w * b.w - a.w * a.w + sign * r2 * r2 * u1 * u1) / (2 * w * r2 * u1)))
  const r0 = q(a.w, 1)
  const r1 = q(b.w, -1)
  const S = (r1 - r0) / rho
  return (t) => {
    if (t >= 1) return { x: b.x, y: b.y, w: b.w }
    const s = rho * t * S + r0
    const u = (a.w / r2) * (Math.cosh(r0) * Math.tanh(s) - Math.sinh(r0))
    return at(u / u1, (a.w * Math.cosh(r0)) / Math.cosh(s))
  }
}

export function createView({ stage, world, dots, dock, onHere, onTouch, onDepth }) {
  const still = window.matchMedia('(prefers-reduced-motion: reduce)')
  let W = 0
  let H = 0
  let plan = null
  let fades = []
  let k = 0.1
  let x = 0 // of the board's 0,0 on the stage
  let y = 0
  let kMin = 0.01
  let kFar = 0.02
  let kMax = DEEPEST / E
  let fly = null
  let goal = null // { k, sx, sy }: easing toward a scale about a point of the stage
  let slide = null // what is left of a throw
  let raf = 0
  let last = 0
  let here = ''
  let stop = 0
  let level = ''
  let was = '' // the plan last shown, to tell a changed one from the same one measured again

  const px = () => k * E

  /* ---------- drawing ---------- */
  const see = () => ({ x: -x / k, y: -y / k, w: W / k, h: H / k })
  const keep = () => {
    // the middle of the view never leaves the board
    const b = plan.bounds
    const m = 2 * E
    const cx = clamp((W / 2 - x) / k, b.x - m, b.x + b.w + m)
    const cy = clamp((H / 2 - y) / k, b.y - m, b.y + b.h + m)
    x = W / 2 - cx * k
    y = H / 2 - cy * k
  }

  function paint(dt) {
    world.style.transform = `translate(${x.toFixed(2)}px,${y.toFixed(2)}px) scale(${k.toFixed(5)})`

    // the dots: one grid always, and one twice as fine that comes up as the view goes closer
    const s = 22 * 2 ** ((((Math.log2((k * E * 2) / 22) % 1) + 1) % 1))
    const fine = Math.log2(s / 22)
    const [a, b] = dots
    a.style.backgroundSize = `${s}px ${s}px`
    a.style.backgroundPosition = `${x % s}px ${y % s}px`
    a.style.opacity = mix(0.55, 1, ramp(px(), kFar * E, 14)).toFixed(3)
    b.style.backgroundSize = `${s / 2}px ${s / 2}px`
    b.style.backgroundPosition = `${x % s}px ${y % s}px`
    b.style.opacity = (fine * mix(0.4, 0.8, ramp(px(), kFar * E, 14))).toFixed(3)

    // the layers
    const v = see()
    const e = px()
    let busy = false
    for (const f of fades) {
      const want = f.want(e, v)
      if (f.now === want) continue
      f.now = still.matches || f.now === undefined || Math.abs(want - f.now) < 0.01 ? want : f.now + (want - f.now) * (1 - Math.exp(-dt / 80))
      if (f.now !== want) busy = true
      f.el.style.opacity = f.now === 1 ? '' : f.now.toFixed(3)
      // a link or a button nobody can see must not take a click
      f.el.style.pointerEvents = f.now < 0.05 ? 'none' : ''
    }

    // the map's frame and the depth line
    const m = dock.frame()
    if (m) {
      const r = v
      m.setAttribute('x', r.x)
      m.setAttribute('y', r.y)
      m.setAttribute('width', r.w)
      m.setAttribute('height', r.h)
    }
    const mark = dock.mark()
    const d = depth()
    if (mark) mark.style.setProperty('--at', d.toFixed(4))
    const words = plan.notes.length ? ['titles', 'cards', 'notes'] : ['titles', 'cards']
    const now = words[Math.round(d * (words.length - 1))]
    if (now !== level) {
      level = now
      onDepth(now)
    }
    stage.toggleAttribute('data-deep', e > 34)
    return busy
  }

  // 0 for the whole board, 0.5 for cards, 1 for notes
  const depth = () => {
    const e = Math.log(px())
    const marks = [Math.log(kFar * E), Math.log(Math.max(16, kFar * E * 1.3)), Math.log(92)]
    const d = e < marks[1] ? clamp((e - marks[0]) / (marks[1] - marks[0]), 0, 1) / 2 : 0.5 + clamp((e - marks[1]) / (marks[2] - marks[1]), 0, 1) / 2
    return plan.notes.length ? d : Math.min(1, d * 2)
  }

  function settle() {
    // which cluster is in the middle, for the "next" button
    const c = { x: (W / 2 - x) / k, y: (H / 2 - y) / k }
    let best = 0
    let least = Infinity
    plan.stops.forEach((s, i) => {
      const r = s.rect
      const d = Math.hypot(Math.max(r.x - c.x, 0, c.x - r.x - r.w), Math.max(r.y - c.y, 0, c.y - r.y - r.h)) + (i === stop ? 0 : 1)
      if (d < least) {
        least = d
        best = i
      }
    })
    // with the whole board in view the visitor is at the start, wherever its middle happens to fall
    tell(k <= kFar * 1.08 ? 0 : best)
  }
  const tell = (i, far = !fly && k <= kFar * 1.08) => {
    stop = i
    const word = `${i}/${far}`
    if (word !== here) {
      here = word
      onHere(i, far)
    }
  }

  function frame(t) {
    raf = 0
    const dt = last ? Math.min(64, t - last) : 16
    last = t
    let more = false
    if (fly) {
      fly.start ??= t + fly.wait
      const p = clamp((t - fly.start) / fly.ms, 0, 1)
      const c = fly.path(fly.ease(p))
      k = W / c.w
      x = W / 2 - c.x * k
      y = H / 2 - c.y * k
      if (p < 1) more = true
      else fly = null
    } else if (goal) {
      const n = Math.abs(Math.log(goal.k / k)) < 0.002 ? goal.k : k * (goal.k / k) ** (1 - Math.exp(-dt / 70))
      about(n, goal.sx, goal.sy)
      if (n === goal.k) {
        goal = null
        settle()
      } else more = true
    } else if (slide) {
      x += slide.x * dt
      y += slide.y * dt
      const loss = Math.exp(-dt / 190)
      slide.x *= loss
      slide.y *= loss
      keep()
      if (Math.hypot(slide.x, slide.y) > 0.02) more = true
      else {
        slide = null
        settle()
      }
    }
    if (paint(dt)) more = true
    if (more) raf = requestAnimationFrame(frame)
    else last = 0
  }
  const wake = () => {
    if (!raf && plan) raf = requestAnimationFrame(frame)
  }

  /* ---------- moving ---------- */
  const halt = () => {
    fly = null
    goal = null
    slide = null
  }
  function about(n, sx, sy) {
    const wx = (sx - x) / k
    const wy = (sy - y) / k
    k = clamp(n, kMin, kMax)
    x = sx - wx * k
    y = sy - wy * k
    keep()
  }
  // change the scale by a factor about a point of the stage; without one, about the middle
  function zoom(by, sx = W / 2, sy = H / 2) {
    if (!plan) return
    const from = goal ? goal.k : k
    halt()
    const n = clamp(from * by, kMin, kMax)
    if (still.matches) {
      about(n, sx, sy)
      settle()
    } else goal = { k: n, sx, sy }
    wake()
  }
  function pan(dx, dy) {
    if (!plan) return
    halt()
    if (still.matches) {
      x += dx
      y += dy
      keep()
      settle()
    } else {
      // a push that comes to rest about dx, dy away
      slide = { x: dx / 190, y: dy / 190 }
    }
    wake()
  }

  // the view that shows a rectangle, clear of the controls
  function framing(rects, { most = 19, least = 0, pad = 16 } = {}) {
    const r = rects.length === 1 ? rects[0] : rects.reduce((a, b) => {
      const l = Math.min(a.x, b.x)
      const t = Math.min(a.y, b.y)
      return { x: l, y: t, w: Math.max(a.x + a.w, b.x + b.w) - l, h: Math.max(a.y + a.h, b.y + b.h) - t }
    })
    const d = dock.rect()
    const full = { x: pad, y: pad, w: W - 2 * pad, h: H - 2 * pad }
    const rooms = [full]
    if (d) {
      rooms.push({ ...full, h: d.y - pad * 2 })
      if (d.w < W * 0.5) rooms.push(d.x > W / 2 ? { ...full, w: d.x - pad * 2 } : { ...full, x: d.x + d.w + pad, w: W - d.x - d.w - pad * 2 })
    }
    let best = null
    rooms.forEach((room, i) => {
      if (room.w < 80 || room.h < 80) return
      const fit = Math.min(room.w / r.w, room.h / r.h)
      const n = clamp(fit, least / E, most / E)
      const wide = r.w * n
      const high = r.h * n
      const nx = (wide > room.w + 1 ? room.x : room.x + (room.w - wide) / 2) - r.x * n
      const ny = (high > room.h + 1 ? room.y : room.y + (room.h - high) / 2) - r.y * n
      if (i === 0 && d && rects.some((q) => hits({ x: q.x * n + nx, y: q.y * n + ny, w: q.w * n, h: q.h * n }, d))) return
      if (!best || n > best.k * 1.001) best = { k: n, x: nx, y: ny }
    })
    return best || { k: least / E || k, x, y }
  }

  function go(to, { ms = 700, wait = 0, rho = 1.15, ease = inout } = {}) {
    halt()
    if (still.matches || !ms) {
      k = to.k
      x = to.x
      y = to.y
    } else {
      const now = see()
      const mid = (q) => ({ x: (W / 2 - q.x) / q.k, y: (H / 2 - q.y) / q.k, w: W / q.k })
      fly = { path: flight({ x: now.x + now.w / 2, y: now.y + now.h / 2, w: now.w }, mid(to), rho), ms, wait, ease }
    }
    wake()
  }

  const upright = () => H > W
  const whole = () => framing(Object.values(plan.zones), { most: 16, pad: upright() ? 12 : 22 })
  const atStop = (i) => framing([plan.stops[i].rect], { most: i === 0 ? 15 : 18, least: i === 0 ? 0 : 12.4 })
  function toStop(i, opt) {
    if (!plan.stops[i]) return
    stop = i
    go(atStop(i), opt)
    // the button names what follows as soon as the view sets off
    const word = `${i}/false`
    if (word !== here) {
      here = word
      onHere(i, false)
    }
  }
  function toWhole(opt) {
    go(whole(), opt)
    stop = 0
    here = '0/true'
    onHere(0, true)
  }
  const toCard = (id, opt) => {
    const c = plan.cards[id]
    if (!c) return
    go(framing([c], { most: 21, least: 15, pad: 18 }), opt)
    stop = Math.max(0, plan.stops.findIndex((s) => s.id === c.home && c.y >= s.rect.y - 1 && c.y < s.rect.y + s.rect.h))
    here = ''
    tell(stop)
  }
  const toNote = (id, opt) => {
    const n = plan.notes.find((q) => q.id === id)
    if (!n) return
    go(framing([n.rect], { most: 112, least: 70, pad: 22 }), opt)
    here = ''
    tell(Math.max(0, plan.stops.findIndex((s) => s.id === n.home && n.rect.y >= s.rect.y - 1 && n.rect.y < s.rect.y + s.rect.h)))
  }
  const nearest = (list, rectOf) => {
    const c = { x: (W / 2 - x) / k, y: (H / 2 - y) / k }
    let best = null
    let least = Infinity
    for (const q of list) {
      const r = rectOf(q)
      const d = Math.hypot(r.x + r.w / 2 - c.x, r.y + r.h / 2 - c.y)
      if (d < least) {
        least = d
        best = q
      }
    }
    return best
  }
  // the three words on the depth line
  function toDepth(name) {
    if (name === 'titles') return toWhole()
    if (name === 'notes') return toNote(nearest(plan.notes, (n) => n.rect)?.id)
    const home = plan.stops[stop]
    if (home && stop > 0) return toStop(stop)
    toStop(plan.stops.length > 1 ? 1 : 0)
  }

  /* ---------- hands ---------- */
  const local = (e) => {
    const r = stage.getBoundingClientRect()
    return [e.clientX - r.left, e.clientY - r.top]
  }
  const fingers = new Map()
  let pinch = null
  let moved = 0
  let trail = []
  let tap = null
  let mouse = null

  const down = (e) => {
    if (!plan || (e.pointerType === 'mouse' && e.button !== 0)) return
    if (!fingers.size) moved = 0
    fingers.set(e.pointerId, local(e))
    if (fly || goal || slide) halt()
    onTouch()
    trail = []
    if (fingers.size === 2) startPinch()
  }
  const startPinch = () => {
    const [a, b] = [...fingers.values()]
    pinch = { d: Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, k, wx: ((a[0] + b[0]) / 2 - x) / k, wy: ((a[1] + b[1]) / 2 - y) / k }
    moved = 99
  }
  const move = (e) => {
    const at = local(e)
    if (e.pointerType === 'mouse') mouse = at
    const was = fingers.get(e.pointerId)
    if (!was || !plan) return
    fingers.set(e.pointerId, at)
    if (fingers.size >= 2 && pinch) {
      const [a, b] = [...fingers.values()]
      k = clamp((pinch.k * Math.hypot(a[0] - b[0], a[1] - b[1])) / pinch.d, kMin, kMax)
      x = (a[0] + b[0]) / 2 - pinch.wx * k
      y = (a[1] + b[1]) / 2 - pinch.wy * k
    } else {
      const dx = at[0] - was[0]
      const dy = at[1] - was[1]
      moved += Math.hypot(dx, dy)
      if (moved < 5) {
        fingers.set(e.pointerId, was)
        moved = Math.hypot(dx, dy)
        return
      }
      if (!stage.hasPointerCapture(e.pointerId)) stage.setPointerCapture(e.pointerId)
      stage.dataset.held = ''
      x += dx
      y += dy
      trail.push([e.timeStamp, at[0], at[1]])
      if (trail.length > 6) trail.shift()
    }
    keep()
    wake()
  }
  const up = (e) => {
    if (!fingers.has(e.pointerId)) return
    fingers.delete(e.pointerId)
    if (fingers.size) {
      if (fingers.size === 1) pinch = null
      return
    }
    pinch = null
    delete stage.dataset.held
    if (!plan) return
    if (moved >= 5) {
      const a = trail[0]
      const b = trail[trail.length - 1]
      if (!still.matches && a && b && b[0] - a[0] > 10 && e.timeStamp - b[0] < 60) {
        const v = { x: (b[1] - a[1]) / (b[0] - a[0]), y: (b[2] - a[2]) / (b[0] - a[0]) }
        if (Math.hypot(v.x, v.y) > 0.12) {
          slide = v
          wake()
        }
      }
      if (!slide) settle()
      return
    }
    if (e.type === 'pointercancel' || e.target.closest('a, button')) return
    press(local(e), e.timeStamp)
  }

  // From far off one tap on a cluster goes to it. Closer in, a double tap frames the card, then its notes, then the board again.
  function press(at, time) {
    const p = { x: (at[0] - x) / k, y: (at[1] - y) / k, w: 0, h: 0 }
    const within = (r) => p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h
    const zone = Object.keys(plan.zones).find((id) => within(plan.zones[id]))
    const twice = tap && time - tap.time < 340 && Math.hypot(at[0] - tap.at[0], at[1] - tap.at[1]) < 26
    if (twice) {
      const was = tap
      tap = null
      if (was.gone) return toStop(was.to) // the first tap had already set off; the second one only stopped it
      if (!zone) return toWhole()
      const note = plan.notes.find((n) => within(n.rect))
      if (note && px() < 40) return toNote(note.id)
      const card = Object.keys(plan.cards).find((id) => within(plan.cards[id]))
      const first = plan.stops.findIndex((s) => s.id === zone && (s.of === 1 || within(s.rect)))
      if (card && (stop === first || px() > 11) && Math.abs(framing([plan.cards[card]], { most: 21, least: 15, pad: 18 }).k / k - 1) > 0.05) return toCard(card)
      return toStop(Math.max(0, first))
    }
    const gone = Boolean(zone) && px() < 11
    const to = Math.max(0, plan.stops.findIndex((s) => s.id === zone && (s.of === 1 || within(s.rect))))
    tap = { time, at, gone, to }
    if (gone) toStop(to)
  }

  const wheel = (e) => {
    if (!plan) return
    const unit = e.deltaMode === 1 ? 18 : e.deltaMode === 2 ? H : 1
    const dx = e.deltaX * unit
    const dy = e.deltaY * unit
    // at the outermost view, rolling further out belongs to the page around this one
    if (!e.ctrlKey && dy > 0 && Math.abs(dy) >= Math.abs(dx) && (goal ? goal.k : k) <= kMin * 1.001) return
    e.preventDefault()
    onTouch()
    if (!e.ctrlKey && Math.abs(dx) > Math.abs(dy)) {
      halt()
      x -= dx
      keep()
      settle()
      wake()
      return
    }
    const [sx, sy] = local(e)
    zoom(Math.exp(-clamp(dy, -160, 160) * (e.ctrlKey ? 0.01 : 0.0024)), sx, sy)
  }

  // Safari on a trackpad reports a pinch in its own way
  let grip = 1
  const pinchStart = (e) => {
    e.preventDefault()
    grip = k
  }
  const pinchOn = (e) => {
    e.preventDefault()
    if (!plan || fingers.size) return
    halt()
    onTouch()
    const [sx, sy] = local(e)
    about(grip * e.scale, sx, sy)
    wake()
  }

  // a drag that ends on a link must not follow it
  const click = (e) => {
    if (moved >= 5 && e.detail > 0) {
      e.preventDefault()
      e.stopPropagation()
      return
    }
    // and a fingertip on a link too small to aim at goes closer first
    const a = e.target.closest('a')
    if (!a || !plan || e.pointerType !== 'touch' || a.getBoundingClientRect().height >= 26) return
    e.preventDefault()
    const [what, id] = (a.closest('[data-goto]')?.dataset.goto || '').split(':')
    if (what === 'card') toCard(id)
    else if (what === 'zone') toStop(plan.stops.findIndex((s) => s.id === id))
  }
  const leave = () => (mouse = null)
  const stay = (e) => e.preventDefault()
  // some browsers still scroll a clipped box to what has focus
  const reset = () => {
    stage.scrollTop = 0
    stage.scrollLeft = 0
  }

  // Tab brings the view along: to the card, to the cluster of a title, or into the notes.
  const focus = (e) => {
    const t = e.target
    if (!plan || !t.matches(':focus-visible')) return
    reset()
    const to = t.closest('[data-goto]')?.dataset.goto || ''
    const [what, id] = to.split(':')
    if (what === 'note') toNote(id)
    else if (what === 'card') {
      // a link inside the card already framed needs no new flight
      const c = plan.cards[id]
      const v = see()
      if (t.dataset.goto || !c || px() < 12 || px() > 40 || !hits(v, { x: c.x + c.w / 2, y: c.y + c.h / 2, w: 0, h: 0 })) toCard(id)
    } else if (what === 'zone') toStop(plan.stops.findIndex((s) => s.id === id))
  }

  const listen = [
    ['pointerdown', down],
    ['pointermove', move],
    ['pointerup', up],
    ['pointercancel', up],
    ['pointerleave', leave],
    ['wheel', wheel, { passive: false }],
    ['gesturestart', pinchStart, { passive: false }],
    ['gesturechange', pinchOn, { passive: false }],
    ['click', click, true],
    ['dragstart', stay],
    ['focusin', focus],
    ['scroll', reset],
  ]
  for (const [n, f, o] of listen) stage.addEventListener(n, f, o)

  const api = {
    // a new plan: first showing, or the same place again after the window changed
    show(next, { width, height, layers, open }) {
      const had = plan
      plan = next
      W = width
      H = height
      const deepest = plan.notes.length ? DEEPEST : 60
      kFar = whole().k
      kMin = kFar * 0.86
      kMax = Math.max(deepest / E, kFar * 2)
      fades = layers.map((l) => ({ el: l.el, want: want(l) }))
      const same = had && was === `${W} ${H} ${JSON.stringify(plan.zones)}`
      was = `${W} ${H} ${JSON.stringify(plan.zones)}`
      if (same) wake() // a late font that moved nothing
      else if (!had) {
        const end = open.phone ? atStop(0) : whole()
        here = ''
        tell(0, !open.phone)
        if (open.from && !still.matches) {
          const s = framing([open.from], { most: 60, pad: Math.min(60, W * 0.05) })
          k = s.k
          x = s.x
          y = s.y
          paint(16)
          go(end, { ms: 2000, wait: 700, rho: 0.9 })
        } else go(end, { ms: 0 })
      } else {
        // the window changed: the same place again, at its new size
        if (here.endsWith('true')) go(whole(), { ms: 0 })
        else go(atStop(Math.min(stop, plan.stops.length - 1)), { ms: 0 })
      }
    },
    zoom,
    pan,
    // the plus and minus keys work about the pointer when it is over the board
    key: (by) => zoom(by, ...(mouse || [])),
    next() {
      const far = here.endsWith('true')
      const i = far ? 1 : stop + 1
      if (i >= plan.stops.length) toWhole()
      else toStop(i)
    },
    back() {
      if (here.endsWith('true')) toStop(plan.stops.length - 1)
      else if (stop <= 0) toWhole()
      else toStop(stop - 1)
    },
    whole: () => toWhole(),
    out() {
      if (px() > 40) toStop(stop)
      else toWhole()
    },
    toDepth,
    toStop: (id) => toStop(Math.max(0, plan.stops.findIndex((s) => s.id === id))),
    toNote,
    // the small map: put the middle of the view here
    centre(wx, wy) {
      halt()
      x = W / 2 - wx * k
      y = H / 2 - wy * k
      keep()
      settle()
      wake()
    },
    stop() {
      halt()
      cancelAnimationFrame(raf)
      for (const [n, f, o] of listen) stage.removeEventListener(n, f, o)
      world.style.transform = ''
      for (const f of fades) f.el.style.opacity = f.el.style.pointerEvents = ''
    },
  }

  // How strong each layer is, by body text size on screen (e) and by what is in view. A layer only steps back
  // when the one below it is there to be read.
  function want(l) {
    const any = (v, list) => list.some((r) => hits(v, r))
    // the name holds out longest: it is what a phone opens on
    if (l.kind === 'title' && l.of === 'me') return (e, v) => (any(v, l.below) ? mix(1, 0.2, ramp(e, 17, 27)) : 1)
    if (l.kind === 'title') return (e, v) => (any(v, l.below) ? mix(1, 0.2, ramp(e, Math.max(kFar * E * 1.12, 8.5), 16)) : 1)
    if (l.kind === 'card') return (e, v) => (l.below.length && any(v, l.below) ? mix(1, 0.17, ramp(e, 34, 62)) : 1)
    // what is too small to read is not shown at all: from far off a card is its name in large letters
    const ghost = (e, v) => (any(v, l.below) ? mix(1, 0.17, ramp(e, 34, 62)) : 1)
    // Each comes up at a size of its own, but never half way where the visitor stops to look, in the furthest view
    // or on the name: there it is either wholly up or not yet begun.
    const far = kFar * E
    const first = atStop(0).k * E
    const gate = (size) => {
      if (far >= size * 1.2) return [-2, -1]
      let a = Math.max(size, far * 1.04)
      if (first > a && first < a * 1.3) a = first * 1.03
      return [a, a * 1.2]
    }
    const card = gate(7.6)
    const word = gate(5.4)
    const line = gate(3.4)
    const note = gate(8)
    const mark = gate((8.2 * E) / plan.lettering)
    if (l.kind === 'far') return (e) => 1 - ramp(e, card[0], card[1] - 0.6)
    if (l.kind === 'farloop') return (e) => 1 - ramp(e, word[0], word[1] - 0.4)
    if (l.kind === 'near') return (e, v) => ramp(e, card[0] + 0.5, card[1] + 0.4) * ghost(e, v)
    if (l.kind === 'fine') return (e) => ramp(e, card[0] + 0.5, card[1] + 0.4)
    if (l.kind === 'words') return (e, v) => ramp(e, word[0] + 0.3, word[1] + 0.2) * ghost(e, v)
    if (l.kind === 'line') return (e, v) => ramp(e, ...line) * ghost(e, v)
    if (l.kind === 'note') return (e) => mix(0, 0.55, ramp(e, ...note)) + mix(0, 0.45, ramp(e, 16, 40))
    if (l.kind === 'hint') return (e) => ramp(e, ...note) * (1 - ramp(e, 30, 48))
    if (l.kind === 'label') return (e) => ramp(e, ...mark)
    if (l.kind === 'ring') return (e) => ramp(e, ...note)
    return () => 1
  }

  return api
}
