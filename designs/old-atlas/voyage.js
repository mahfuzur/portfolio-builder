// What moves: the view over the chart, the ship on its course, and the ink behind it.
// Everything is written straight to the elements; React hears only of arrivals and of notes to open.
import { along, clamp } from './geo'
import { STEP } from './chart'

const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)

export function startVoyage({ win, layer, ship, legs, years, world, view, phone, reduced, resume, on }) {
  const { route, spots, W, H } = world
  const last = route.stops.length - 1
  const cam = { x: world.rtl ? W - view.w / 2 : view.w / 2, y: view.h / 2, k: 1 }
  let s = 0 // where the ship is along the course
  let want = 0 // where it is making for
  let inked = 0
  let reached = 0
  let tween = null
  let glide = null
  let held = null
  let open = null // the note that is open, by id
  let shut = null // a note the visitor closed; it stays closed until they leave the place
  let noteEl = null
  let noteSize = null
  let noteSide = 1
  let moved = false
  let steered = false // the view was sent somewhere, rather than dragged
  let overview = false
  let frame = 0
  let before = 0
  let facing = 1
  let tilt = 0
  const keys = new Set()
  let keyV = { x: 0, y: 0 }

  const fit = Math.min(view.w / W, view.h / H) * 0.985
  // the view never leaves the sheet
  const bound = (c) => {
    const hw = view.w / 2 / c.k
    const hh = view.h / 2 / c.k
    c.x = W > hw * 2 ? clamp(c.x, hw, W - hw) : W / 2
    c.y = H > hh * 2 ? clamp(c.y, hh, H - hh + (phone && open ? sheetLift() * 2 : 0)) : H / 2
    return c
  }
  const sheetLift = () => (noteSize ? Math.min(noteSize.h, view.h * 0.6) / 2 : view.h * 0.2)

  // where the view rests when a place and its note are both to be seen
  const rest = (id) => {
    const p = spots[id]
    if (p.frame) {
      const tall = p.frame.h > view.h - 30
      return { x: p.x, y: tall ? p.frame.y - 16 + view.h / 2 : p.y }
    }
    if (phone) return { x: p.x, y: p.y + sheetLift() }
    return { x: p.x + (p.side * ((noteSize?.w || 320) + 34 + p.gap - p.r)) / 2, y: p.y }
  }

  const say = () => on({ reached, overview, moved, open, stop: here() })
  const here = () => {
    let i = 0
    while (i < last && s >= route.stops[i + 1] - 14) i++
    return i
  }
  let told = -1

  const paintInk = () => {
    legs.current.forEach((el, i) => {
      const leg = world.legs[i]
      if (!el || !leg) return
      let n = 0
      if (inked >= leg.s1 - 2) n = leg.cut.length - 1
      else while (n + 1 < leg.mark.length && leg.mark[n + 1] <= inked) n++
      if (el._n !== n) {
        el._n = n
        el.setAttribute('d', leg.d.slice(0, leg.cut[n]))
      }
      const y = years.current[i]
      if (y && leg.years && inked >= Math.min(leg.years.at + 90, leg.s1 - 20)) y.setAttribute('data-on', '')
    })
  }

  const setNoteOpen = (id) => {
    if (id === open) return
    open = id
    noteEl = null
    noteSize = null
    say()
  }

  const placeNote = () => {
    if (!noteEl || !open || phone || !noteSize) return
    const p = spots[open]
    const x = (p.x - cam.x) * cam.k + view.w / 2
    const y = (p.y - cam.y) * cam.k + view.h / 2
    const gap = (p.gap + 34) * cam.k
    const nx = clamp(noteSide > 0 ? x + gap : x - gap - noteSize.w, 12, Math.max(12, view.w - noteSize.w - 12))
    const ny = clamp(y - Math.min(noteSize.h * 0.4, 130), 12, Math.max(12, view.h - noteSize.h - 12))
    noteEl.style.transform = `translate3d(${Math.round(nx)}px, ${Math.round(ny)}px, 0)`
    noteEl.style.setProperty('--hand', `${Math.round(clamp(y - ny, 24, noteSize.h - 30))}px`)
    noteEl.dataset.side = noteSide > 0 ? 'right' : 'left'
    noteEl.style.visibility = 'visible'
  }

  let whaleSeen = false
  const paint = () => {
    const w = world.whale
    const seen = Boolean(w) && Math.abs(w.x - cam.x) < view.w / 2 / cam.k + 110 && Math.abs(w.y - cam.y) < view.h / 2 / cam.k + 80
    if (seen !== whaleSeen) {
      whaleSeen = seen
      layer.toggleAttribute('data-whale', seen)
    }
    layer.style.transform = `translate3d(${(view.w / 2 - cam.x * cam.k).toFixed(2)}px, ${(view.h / 2 - cam.y * cam.k).toFixed(2)}px, 0) scale(${cam.k.toFixed(4)})`
    if (ship) {
      const p = along(route.pts, route.s, s)
      ship.style.transform = `translate3d(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px, 0)`
      const hull = ship.firstChild
      hull.style.transform = `scaleX(${facing}) rotate(${tilt.toFixed(1)}deg)`
    }
    placeNote()
  }

  // The nearest point of the course to the middle of the view, looking only a leg or so either way.
  const nearest = () => {
    const c = phone && open ? { x: cam.x, y: cam.y - sheetLift() } : cam
    const i = here()
    const from = route.stops[Math.max(0, i - 1)]
    const to = route.stops[Math.min(last, i + 2)]
    let best = null
    for (let q = from; q <= to; q += 12) {
      const p = along(route.pts, route.s, q)
      const d = Math.hypot(p.x - c.x, p.y - c.y)
      if (!best || d < best.d) best = { d, q }
    }
    return best
  }
  // after the visitor has moved the view: the ship follows, and a note opens if a place is near the middle
  const follow = () => {
    if (overview || !moved) return
    const reach = Math.min(view.w, view.h) * (phone ? 0.3 : 0.27)
    let near = null
    for (const id of Object.keys(spots)) {
      if (!(id.startsWith('stop-') || (open === id && !spots[id].frame))) continue
      const p = spots[id]
      const r = rest(id)
      const d = Math.min(Math.hypot(p.x - cam.x, p.y - cam.y), Math.hypot(r.x - cam.x, r.y - cam.y))
      const limit = id === open ? reach * 1.55 : reach
      if (d < limit && (!near || d - (id === open ? 40 : 0) < near.d)) near = { id, d }
    }
    if (near?.id !== shut) shut = near ? shut : null
    if (near && near.id !== shut) {
      if (near.id !== open) {
        setNoteOpen(near.id)
        noteSide = spots[near.id].side
      }
    } else if (open && !near) setNoteOpen(null)
    if (last > 0) {
      const b = nearest()
      if (near?.id.startsWith('stop-')) want = route.stops[Number(near.id.slice(5))]
      else if (b.d < Math.max(view.w, view.h) * 0.6) want = b.q
    }
  }

  const step = (t) => {
    frame = 0
    const dt = Math.min(0.05, (t - (before || t - 16)) / 1000)
    before = t
    let busy = false
    if (tween) {
      const k = clamp((t - tween.t0) / tween.ms, 0, 1)
      tween.run(ease(k))
      busy = true
      if (k === 1) {
        const done = tween.done
        tween = null
        done?.()
      }
    } else {
      if (glide) {
        cam.x -= (glide.x * dt) / cam.k
        cam.y -= (glide.y * dt) / cam.k
        const f = Math.exp(-dt * 4.2)
        glide.x *= f
        glide.y *= f
        if (Math.hypot(glide.x, glide.y) < 14) glide = null
        bound(cam)
        follow()
        busy = true
      }
      if (keys.size || Math.hypot(keyV.x, keyV.y) > 4) {
        const go = { x: (keys.has('ArrowRight') ? 1 : 0) - (keys.has('ArrowLeft') ? 1 : 0), y: (keys.has('ArrowDown') ? 1 : 0) - (keys.has('ArrowUp') ? 1 : 0) }
        const e = 1 - Math.exp(-dt * (reduced ? 60 : 9))
        keyV.x += (go.x * 640 - keyV.x) * e
        keyV.y += (go.y * 640 - keyV.y) * e
        cam.x += (keyV.x * dt) / cam.k
        cam.y += (keyV.y * dt) / cam.k
        bound(cam)
        follow()
        busy = true
      }
      const gap = want - s
      if (Math.abs(gap) > 0.5) {
        const most = 950 * dt
        s += reduced ? gap : clamp(gap * (1 - Math.exp(-dt * 5.5)), -most, most)
        busy = true
      }
    }
    sailed(dt)
    paint()
    if (busy) wake()
    else before = 0
  }
  let was = 0
  const sailed = (dt) => {
    const v = s - was
    was = s
    if (last > 0) {
      const p = along(route.pts, route.s, clamp(s, 1, route.length - 1))
      const dir = v < -0.05 ? -1 : 1
      const hx = Math.cos(p.angle) * dir
      const hy = Math.sin(p.angle) * dir
      if (Math.abs(v) > 0.05 || !facing) {
        const to = Math.abs(hx) < 0.12 ? Math.sign(facing) || 1 : Math.sign(hx)
        facing = reduced ? to : clamp(facing + to * (dt || 0.016) * 6, -1, 1)
        const lean = clamp(hy * 13, -11, 13)
        tilt += (lean - tilt) * (reduced ? 1 : 0.12)
      } else if (Math.abs(facing) < 1) facing = Math.sign(facing) || 1
    }
    if (s > inked) inked = s
    paintInk()
    let n = 0
    while (n < last && inked >= route.stops[n + 1] - 16) n++
    const h = here()
    if (n > reached || h !== told) {
      reached = Math.max(reached, n)
      told = h
      say()
    }
  }
  const wake = () => {
    if (!frame) frame = requestAnimationFrame(step)
  }

  const go = (ms, run, done) => {
    glide = null
    if (reduced) {
      run(1)
      tween = null
      sailed(0)
      paint()
      done?.()
      wake()
      return
    }
    tween = { t0: performance.now(), ms, run, done }
    wake()
  }

  const touch = () => {
    if (moved) return
    moved = true
    say()
  }

  // Sails to a place on the chart. Ports are reached along the course, so the leg is inked on the way.
  const sail = (id) => {
    if (!spots[id]) return
    touch()
    steered = true
    shut = null
    overview = false
    const from = { ...cam }
    const s0 = s
    const port = id.startsWith('stop-') ? Number(id.slice(5)) : -1
    const s1 = port >= 0 ? route.stops[port] : s
    const direct = port < 0 || Math.abs(port - here()) > 2 || from.k < 0.95
    want = s1
    if (open !== id) setNoteOpen(null)
    noteSize = null
    noteSide = spots[id].side
    if (spots[id].frame) setNoteOpen(null)
    else if (phone || reduced) setNoteOpen(id)
    const target = () => bound({ ...rest(id), k: 1 })
    const p0 = along(route.pts, route.s, s0)
    const far = Math.max(Math.abs(s1 - s0), Math.hypot(target().x - from.x, target().y - from.y))
    const ms = clamp((far / 430) * 1000, 700, direct ? 2400 : 3600)
    go(
      ms,
      (e) => {
        const to = target()
        s = s0 + (s1 - s0) * e
        cam.k = from.k + (1 - from.k) * e
        if (direct) {
          cam.x = from.x + (to.x - from.x) * e
          cam.y = from.y + (to.y - from.y) * e
        } else {
          const p = along(route.pts, route.s, s)
          const p1 = along(route.pts, route.s, s1)
          cam.x = p.x + (from.x - p0.x) * (1 - e) + (to.x - p1.x) * e
          cam.y = p.y + (from.y - p0.y) * (1 - e) + (to.y - p1.y) * e
        }
        bound(cam)
        if (!phone && e > 0.86 && !spots[id].frame && open !== id) setNoteOpen(id)
      },
      () => {
        if (!spots[id].frame && open !== id) setNoteOpen(id)
        else if (!spots[id].frame) settle()
      }
    )
  }
  // once the note is measured the view may need a nudge to hold both
  const settle = () => {
    if (!open || tween || held || !noteSize) return
    const to = bound({ ...rest(open), k: 1 })
    const from = { ...cam }
    if (Math.hypot(to.x - from.x, to.y - from.y) < 3) return
    go(420, (e) => {
      cam.x = from.x + (to.x - from.x) * e
      cam.y = from.y + (to.y - from.y) * e
    })
  }

  const whole = (yes, at) => {
    touch()
    if (yes) {
      setNoteOpen(null)
      shut = null
    }
    overview = yes
    const from = { ...cam }
    const p = along(route.pts, route.s, s)
    const to = bound({ x: yes ? W / 2 : at ? at.x : p.x, y: yes ? H / 2 : at ? at.y : p.y, k: yes ? fit : 1 })
    say()
    go(
      1000,
      (e) => {
        // scale in even steps, so the sheet neither lurches nor drifts
        cam.k = from.k * Math.pow(to.k / from.k, e)
        const u = from.k === to.k ? e : (1 / from.k - 1 / cam.k) / (1 / from.k - 1 / to.k)
        cam.x = from.x + (to.x - from.x) * u
        cam.y = from.y + (to.y - from.y) * u
      },
      () => !yes && follow()
    )
  }

  // ---- hands on the chart ----
  const point = (e) => {
    const b = win.getBoundingClientRect()
    return { x: e.clientX - b.left, y: e.clientY - b.top }
  }
  const toWorld = (p) => ({ x: (p.x - view.w / 2) / cam.k + cam.x, y: (p.y - view.h / 2) / cam.k + cam.y })
  const under = (p) => {
    const w = toWorld(p)
    let best = null
    for (const [id, q] of Object.entries(spots)) {
      if (q.frame) continue
      const d = Math.hypot(q.x - w.x, q.y - w.y)
      const r = id.startsWith('light-') ? 34 : Math.max(q.r, 26 / cam.k)
      // a light stands on its port's island, so the smaller target wins
      if (d < r && (!best || r < best.r)) best = { id, r }
    }
    return best?.id
  }
  const down = (e) => {
    if (e.button || held) return
    const p = point(e)
    held = { id: e.pointerId, p, start: p, trail: [{ ...p, t: e.timeStamp }], drag: false, link: e.target.closest('a, button') }
    glide = null
  }
  const move = (e) => {
    if (!held) {
      if (e.pointerType === 'mouse') win.style.cursor = !e.target.closest('a, button') && under(point(e)) ? 'pointer' : ''
      return
    }
    if (e.pointerId !== held.id) return
    const p = point(e)
    if (!held.drag) {
      if (Math.hypot(p.x - held.start.x, p.y - held.start.y) < 6) return
      held.drag = true
      steered = false
      tween = null
      want = s
      win.setPointerCapture(e.pointerId)
      win.style.cursor = 'grabbing'
      if (overview) overview = false
      touch()
      say()
    }
    cam.x -= (p.x - held.p.x) / cam.k
    cam.y -= (p.y - held.p.y) / cam.k
    held.p = p
    held.trail.push({ ...p, t: e.timeStamp })
    if (held.trail.length > 6) held.trail.shift()
    bound(cam)
    if (cam.k > 0.95) follow()
    wake()
  }
  const up = (e) => {
    if (!held || e.pointerId !== held.id) return
    const h = held
    held = null
    win.style.cursor = ''
    if (!h.drag) {
      if (e.type === 'pointercancel' || h.link) return
      const id = under(h.start)
      if (id) sail(id)
      else if (cam.k < 0.95) whole(false, toWorld(h.start))
      return
    }
    if (cam.k < 0.95) return whole(false, { x: cam.x, y: cam.y })
    const a = h.trail[0]
    const b = h.trail[h.trail.length - 1]
    const dt = (b.t - a.t) / 1000
    if (!reduced && dt > 0 && e.timeStamp - b.t < 60) glide = { x: clamp((b.x - a.x) / dt, -2600, 2600), y: clamp((b.y - a.y) / dt, -2600, 2600) }
    wake()
  }
  const wheel = (e) => {
    if (e.ctrlKey) return
    e.preventDefault()
    if (cam.k < 0.95) return
    const unit = e.deltaMode === 1 ? 24 : e.deltaMode === 2 ? view.h : 1
    tween = null
    glide = null
    steered = false
    touch()
    cam.x += (e.shiftKey && !e.deltaX ? e.deltaY : e.deltaX) * unit
    cam.y += (e.shiftKey && !e.deltaX ? 0 : e.deltaY) * unit
    bound(cam)
    follow()
    wake()
  }
  const keydown = (e) => {
    if (e.key === 'Escape') {
      if (open) close()
      return
    }
    if (!e.key.startsWith('Arrow') || e.metaKey || e.ctrlKey || e.altKey) return
    if (e.target.closest?.('[data-scrolls], input, textarea')) return
    e.preventDefault()
    if (cam.k < 0.95) return whole(false)
    tween = null
    glide = null
    steered = false
    touch()
    keys.add(e.key)
    wake()
  }
  const keyup = (e) => keys.delete(e.key)
  const blur = () => keys.clear()
  // a browser scrolls a focused link into view by itself; on the chart that is a move of the sheet
  const scrolled = () => {
    if (win.scrollLeft || win.scrollTop) win.scrollTo(0, 0)
  }
  const focused = (e) => {
    const el = e.target
    if (!layer.contains(el) || !el.matches(':focus-visible')) return
    const w = win.getBoundingClientRect()
    const b = el.getBoundingClientRect()
    if (b.left > w.left + 8 && b.right < w.right - 8 && b.top > w.top + 8 && b.bottom < w.bottom - 8 && cam.k > 0.95) return
    const c = toWorld({ x: b.left + b.width / 2 - w.left, y: b.top + b.height / 2 - w.top })
    const from = { ...cam }
    const to = bound({ ...c, k: 1 })
    touch()
    overview = false
    say()
    go(500, (k) => {
      cam.x = from.x + (to.x - from.x) * k
      cam.y = from.y + (to.y - from.y) * k
      cam.k = from.k + (1 - from.k) * k
    })
  }
  const close = () => {
    shut = open
    setNoteOpen(null)
  }

  win.addEventListener('pointerdown', down)
  win.addEventListener('pointermove', move)
  win.addEventListener('pointerup', up)
  win.addEventListener('pointercancel', up)
  win.addEventListener('wheel', wheel, { passive: false })
  win.addEventListener('scroll', scrolled)
  win.addEventListener('focusin', focused)
  window.addEventListener('keydown', keydown)
  window.addEventListener('keyup', keyup)
  window.addEventListener('blur', blur)

  // a chart laid out anew uses the same elements: nothing drawn for the old one may stay
  for (const el of legs.current) if (el) (el._n = 0), el.setAttribute('d', '')
  for (const el of years.current) el?.removeAttribute('data-on')

  // ---- the opening, or taking up where a resized window left off ----
  if (reduced) inked = route.length
  if (resume) {
    moved = resume.moved
    inked = Math.max(inked, route.stops[Math.min(resume.reached, last)])
    s = want = route.stops[Math.min(resume.stop, last)]
    if (moved) {
      const p = along(route.pts, route.s, s)
      Object.assign(cam, bound({ x: p.x, y: p.y, k: 1 }))
    }
  }
  bound(cam)
  was = s
  sailed(0)
  paint()
  say()
  let timer = 0
  if (!resume?.moved && !reduced && last > 0) {
    timer = setTimeout(() => {
      if (moved) return
      const to = Math.min(STEP * (phone ? 5.7 : 5.4), route.stops[1] * 0.4)
      go(1900, (e) => (s = to * e), () => (want = s))
    }, 700)
  }

  return {
    sail,
    whole,
    close,
    note(el) {
      noteEl = el
      if (!el) return
      noteSize = { w: el.offsetWidth, h: el.offsetHeight }
      placeNote()
      if (!held && !glide && !keys.size && !tween && steered && open) settle()
    },
    // a phone's address bar comes and goes: the same chart in a slightly taller window
    resize(w, h) {
      view.w = w
      view.h = h
      bound(cam)
      paint()
    },
    state: () => ({ reached, stop: here(), moved, open }),
    stop() {
      cancelAnimationFrame(frame)
      clearTimeout(timer)
      win.removeEventListener('pointerdown', down)
      win.removeEventListener('pointermove', move)
      win.removeEventListener('pointerup', up)
      win.removeEventListener('pointercancel', up)
      win.removeEventListener('wheel', wheel)
      win.removeEventListener('scroll', scrolled)
      win.removeEventListener('focusin', focused)
      window.removeEventListener('keydown', keydown)
      window.removeEventListener('keyup', keyup)
      window.removeEventListener('blur', blur)
    },
  }
}
