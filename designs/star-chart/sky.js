// The sky in motion: the camera, the hand that drags it, and the pen that joins the stars. It draws only when
// something has changed, so a chart at rest costs nothing.
import { css, drawBorder, drawGroup, drawKey, drawLocator, drawSheet, drawTie, drawYears, fromDisc, makeMist, makePen } from './draw'

const LINES = 900 // milliseconds to join a constellation
const NAME = 520 // and to letter its name
const clamp = (v, a, b) => Math.max(a, Math.min(b, v))
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2)

export function startSky({ canvas, locator, layer, noteEl, world: w, view, colors: c, faces, reduced, kept, on }) {
  const ctx = canvas.getContext('2d')
  const disc = locator?.getContext('2d')
  const pen = makePen(ctx, faces)
  if (w.haze) w.haze.mist = makeMist(w, c)
  let V = view // { w, h, fx, fy, room } the window, and the point in it that counts as its middle
  const dpr = Math.min(2, window.devicePixelRatio || 1)
  const cam = { x: 0, y: 0 }
  const ink = new Map() // group id -> when its first line was begun
  const heat = {} // group id -> 0 cream to 1 gold
  let current = null
  let picked = null // the star whose note is open
  let hover = null
  let fly = null
  let glide = null
  let drag = null
  let frame = 0
  let last = 0
  let dead = false
  let locSize = 0
  let armed = Boolean(kept) // whether panning joins stars yet: not until the opening has been drawn or the sky is touched

  const limit = (p) => {
    const m = [V.w * 0.12, V.h * 0.1]
    return { x: clamp(p.x, w.limits[0] - m[0], w.limits[2] + m[0]), y: clamp(p.y, w.limits[1] - m[1], w.limits[3] + m[1]) }
  }
  const homeOf = (it) => ({ x: it.x, y: it.y })

  const size = () => {
    canvas.width = Math.round(V.w * dpr)
    canvas.height = Math.round(V.h * dpr)
    if (disc) {
      locSize = locator.clientWidth
      locator.width = Math.round(locSize * dpr)
      locator.height = Math.round(locSize * dpr)
    }
  }
  const wake = () => {
    if (!frame && !dead) frame = requestAnimationFrame(tick)
  }

  const inkOf = (id, now) => {
    const t = ink.get(id)
    if (t === undefined || now < t) return { lines: 0, name: 0, heat: 0 }
    return { lines: clamp((now - t) / LINES, 0, 1), name: clamp((now - t - LINES * 0.92) / NAME, 0, 1), heat: heat[id] || 0 }
  }
  const tell = () => on.sky?.({ current, inked: ink.size })
  const join = (id, now, delay = 0) => {
    if (ink.has(id)) return
    ink.set(id, reduced ? -1e9 : now + delay)
    tell()
  }
  const choose = (id, now, delay) => {
    if (id !== current) {
      current = id
      tell()
    }
    join(id, now, delay)
  }

  // the group in the middle of the view, if there is one
  function middle() {
    let best = null
    for (const it of w.groups) {
      const dx = Math.abs(cam.x - it.x) / (it.box[2] + 26)
      const dy = Math.abs(cam.y - it.y) / (it.box[3] + 26)
      if (Math.max(dx, dy) > 1) continue
      const d = Math.hypot(dx, dy)
      if (!best || d < best.d) best = { d, id: it.id }
    }
    return best?.id || null
  }

  function placeNote() {
    const el = noteEl.current
    if (!el || !picked) return
    const { it, s } = picked
    const sx = it.x + s.x - cam.x + V.fx
    const sy = it.y + s.y - cam.y + V.fy
    // a note goes with its star: moved out of sight, it closes
    if (!fly && (sx < -10 || sx > V.w + 10 || sy < -10 || sy > V.h + 10)) return on.lost?.()
    if (V.sheet) return
    const nw = el.offsetWidth
    const nh = el.offsetHeight
    const gap = s.r * (s.data.mark === 'glory' ? 1.7 : 1) + 24
    const x = picked.side > 0 ? sx + gap : sx - gap - nw
    // it hangs beside its star but never leaves the window at the top or the foot
    const y = clamp(sy - Math.min(nh * 0.5, 90), Math.min(V.room[0], sy - 20), Math.max(V.room[0], V.h - V.room[1] - nh))
    el.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`
    el.style.setProperty('--tail', `${clamp(sy - y, 14, nh - 14)}px`)
    el.dataset.side = picked.side > 0 ? 'right' : 'left'
  }

  function draw(now) {
    const v = { x: cam.x - V.fx, y: cam.y - V.fy, w: V.w, h: V.h }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.translate(-v.x, -v.y)
    drawSheet(ctx, w, v, c, (id) => inkOf(id, now))
    const near = (b, x, y, m = 30) => x + b[2] > v.x - m && x + b[0] < v.x + v.w + m && y + b[3] > v.y - m && y + b[1] < v.y + v.h + m
    for (const t of w.ties) {
      const p = inkOf(t.id, now)
      if (p.name > 0) drawTie(ctx, t, c, p.name)
    }
    drawYears(ctx, w, v, c, faces)
    if (w.key && near(w.key.box, w.key.x, w.key.y)) drawKey(ctx, w, c, pen)
    for (const it of w.groups) if (near(it.box, it.x, it.y)) drawGroup(ctx, it, inkOf(it.id, now), c, pen, picked?.s.data.id || hover)
    drawBorder(ctx, w, c)

    // the paper darkens towards the edges of the window
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    const g = ctx.createRadialGradient(V.fx, V.fy, Math.min(V.w, V.h) * 0.42, V.fx, V.fy, Math.hypot(V.w, V.h) * 0.6)
    g.addColorStop(0, css(c.deep, 0))
    g.addColorStop(1, css(c.deep, 0.86))
    ctx.fillStyle = g
    ctx.fillRect(0, 0, V.w, V.h)
    frameOf(v)
    layer.style.transform = `translate(${-v.x}px, ${-v.y}px)`
    placeNote()
    if (disc) {
      disc.setTransform(dpr, 0, 0, dpr, 0, 0)
      drawLocator(disc, locSize, w, v, c, (id) => inkOf(id, now))
    }
  }

  // the window's own rule: a scale that slides as the sheet is moved under it
  function frameOf(v) {
    const m = w.kind === 'phone' ? 7 : 12
    ctx.strokeStyle = css(c.ink, 0.8)
    ctx.lineWidth = 1
    ctx.strokeRect(m + 0.5, m + 0.5, V.w - m * 2 - 1, V.h - m * 2 - 1)
    ctx.beginPath()
    const step = 20
    for (let x = Math.ceil(v.x / step) * step; x < v.x + v.w; x += step) {
      const t = m * (Math.round(x / step) % 10 === 0 ? 1 : Math.round(x / step) % 5 === 0 ? 0.7 : 0.4)
      const s = x - v.x
      if (s < m || s > V.w - m) continue
      ctx.moveTo(s, m)
      ctx.lineTo(s, m - t)
      ctx.moveTo(s, V.h - m)
      ctx.lineTo(s, V.h - m + t)
    }
    for (let y = Math.ceil(v.y / step) * step; y < v.y + v.h; y += step) {
      const t = m * (Math.round(y / step) % 10 === 0 ? 1 : Math.round(y / step) % 5 === 0 ? 0.7 : 0.4)
      const s = y - v.y
      if (s < m || s > V.h - m) continue
      ctx.moveTo(m, s)
      ctx.lineTo(m - t, s)
      ctx.moveTo(V.w - m, s)
      ctx.lineTo(V.w - m + t, s)
    }
    ctx.stroke()
  }

  function tick(now) {
    frame = 0
    if (dead) return
    const dt = Math.min(50, last ? now - last : 16)
    last = now
    let busy = false
    let speed = 0

    if (fly) {
      const t = clamp((now - fly.t0) / fly.ms, 0, 1)
      const e = ease(t)
      cam.x = fly.from.x + (fly.to.x - fly.from.x) * e
      cam.y = fly.from.y + (fly.to.y - fly.from.y) * e
      if (t >= 1) fly = null
      else busy = true
    } else if (glide) {
      const k = Math.exp(-dt / 130)
      const p = limit({ x: cam.x + glide.x * dt, y: cam.y + glide.y * dt })
      cam.x = p.x
      cam.y = p.y
      glide.x *= k
      glide.y *= k
      speed = Math.hypot(glide.x, glide.y)
      if (speed < 0.02) glide = null
      busy = true
    } else if (drag?.moved) speed = drag.speed * Math.exp(-(now - drag.t) / 60)

    // whichever group comes to the middle is joined up, once the hand has slowed down enough to look
    if (!fly && !picked && armed) {
      const id = middle()
      if (id && speed < 1.4) choose(id, now)
      else if (id && drag) busy = true
    }
    for (const it of w.groups) {
      const to = it.id === current && ink.has(it.id) ? 1 : 0
      const h = heat[it.id] || 0
      if (h !== to) {
        heat[it.id] = reduced ? to : clamp(h + Math.sign(to - h) * (dt / 320), 0, 1)
        busy = true
      }
    }
    for (const t of ink.values()) if (now - t < LINES + NAME + 80) busy = true
    draw(now)
    if (busy) wake()
    else last = 0
  }

  const goTo = (p, ms = 760) => {
    glide = null
    const to = limit(p)
    const d = Math.hypot(to.x - cam.x, to.y - cam.y)
    if (reduced || d < 1) {
      cam.x = to.x
      cam.y = to.y
      fly = null
    } else fly = { from: { ...cam }, to, t0: performance.now(), ms: clamp(ms * (0.6 + d / 3000), 280, 1500) }
    wake()
  }

  // ---- hands ----
  function starAt(px, py) {
    const x = px + cam.x - V.fx
    const y = py + cam.y - V.fy
    const now = performance.now()
    let best = null
    for (const it of w.groups) {
      if (x < it.x + it.box[0] - 24 || x > it.x + it.box[2] + 24 || y < it.y + it.box[1] - 24 || y > it.y + it.box[3] + 24) continue
      const seen = it.loop ? 1 : inkOf(it.id, now).lines
      it.stars.forEach((s) => {
        let d = Math.hypot(x - it.x - s.x, y - it.y - s.y) - s.r * 0.6
        const b = s.label?.box
        if (b && seen > 0.9 && x > it.x + b[0] - 3 && x < it.x + b[2] + 3 && y > it.y + b[1] - 2 && y < it.y + b[3] + 2) d = Math.min(d, 9)
        if (d < 22 && (!best || d < best.d)) best = { d, it, s }
      })
      const head = it.kind === 'person' ? it.text : it.name.box
      if (!best && (it.kind === 'person' || inkOf(it.id, now).name > 0.5) && x > it.x + head[0] && x < it.x + head[2] && y > it.y + head[1] - 6 && y < it.y + head[3] + 24) best = { d: 20, it, s: it.stars[0] }
    }
    return best && !(best.it.g.blank && best.s === best.it.stars[0]) ? best : null
  }

  const down = (e) => {
    if (e.button) return
    canvas.setPointerCapture?.(e.pointerId)
    fly = null
    glide = null
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t: performance.now(), vx: 0, vy: 0, speed: 0, moved: false }
    canvas.dataset.held = ''
  }
  const moveBy = (e) => {
    const r = canvas.getBoundingClientRect()
    if (!drag) {
      if (e.pointerType !== 'mouse') return
      const h = starAt(e.clientX - r.left, e.clientY - r.top)
      const id = h?.s.data.id || null
      if (id !== hover) {
        hover = id
        canvas.style.cursor = id ? 'pointer' : ''
        wake()
      }
      return
    }
    if (e.pointerId !== drag.id) return
    const dx = e.clientX - drag.x
    const dy = e.clientY - drag.y
    if (!drag.moved && Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0) < 6) return
    if (!drag.moved) {
      drag.moved = true
      armed = true
      hover = null
      canvas.style.cursor = ''
      on.moved?.()
      if (V.sheet && picked) on.lost?.() // on a phone, taking hold of the sky puts the note away
    }
    const now = performance.now()
    const dt = Math.max(1, now - drag.t)
    const k = Math.min(1, dt / 40)
    drag.vx += (-dx / dt - drag.vx) * k
    drag.vy += (-dy / dt - drag.vy) * k
    drag.speed = Math.hypot(drag.vx, drag.vy)
    drag.x = e.clientX
    drag.y = e.clientY
    drag.t = now
    const p = limit({ x: cam.x - dx, y: cam.y - dy })
    cam.x = p.x
    cam.y = p.y
    wake()
  }
  const up = (e) => {
    if (!drag || e.pointerId !== drag.id) return
    const d = drag
    drag = null
    delete canvas.dataset.held
    if (!d.moved) {
      if (e.type === 'pointercancel') return
      const r = canvas.getBoundingClientRect()
      const h = starAt(e.clientX - r.left, e.clientY - r.top)
      on.star?.(h ? h.s.data.id : null)
      return
    }
    const still = performance.now() - d.t > 90
    if (!reduced && !still) {
      const s = Math.min(1, 3 / (d.speed || 1))
      glide = { x: d.vx * s, y: d.vy * s }
    }
    wake()
  }
  const wheel = (e) => {
    if (e.ctrlKey) return
    e.preventDefault()
    const f = e.deltaMode === 1 ? 24 : e.deltaMode === 2 ? V.h : 1
    fly = null
    glide = null
    armed = true
    const p = limit({ x: cam.x + (e.shiftKey && !e.deltaX ? e.deltaY : e.deltaX) * f, y: cam.y + (e.shiftKey && !e.deltaX ? 0 : e.deltaY) * f })
    cam.x = p.x
    cam.y = p.y
    on.moved?.()
    wake()
  }
  const jump = (e) => {
    const r = locator.getBoundingClientRect()
    const R = r.width / 2 - 5
    const [u, v] = fromDisc((e.clientX - r.left - r.width / 2) / R, (e.clientY - r.top - r.height / 2) / R)
    armed = true
    on.moved?.()
    goTo({ x: ((u + 1) / 2) * w.W, y: ((v + 1) / 2) * w.H })
  }
  canvas.addEventListener('pointerdown', down)
  canvas.addEventListener('pointermove', moveBy)
  canvas.addEventListener('pointerup', up)
  canvas.addEventListener('pointercancel', up)
  canvas.addEventListener('wheel', wheel, { passive: false })
  locator?.addEventListener('click', jump)

  // ---- the opening ----
  let timer = 0
  size()
  const person = w.by.person
  if (kept) {
    for (const id of kept.ink) if (w.by[id]) ink.set(id, -1e9)
    current = w.by[kept.current] ? kept.current : 'person'
    Object.assign(cam, limit(homeOf(w.by[current])))
    heat[current] = 1
  } else {
    // the view starts on the person; with nothing to join there, the nearest group is joined instead
    Object.assign(cam, limit(homeOf(person)))
    let first = person
    if (person.stars.length < 2) {
      first = w.groups.filter((g) => g !== person).sort((a, b) => Math.hypot(a.x - person.x, a.y - person.y) - Math.hypot(b.x - person.x, b.y - person.y))[0] || person
      if (first !== person) Object.assign(cam, limit({ x: (person.x + first.x) / 2, y: (person.y + person.box[3] + first.y + first.box[1]) / 2 }))
      if (first !== person) ink.set('person', -1e9)
    }
    current = 'person'
    timer = setTimeout(() => {
      timer = 0
      choose(first.id, performance.now())
      wake()
    }, reduced ? 0 : 1000)
  }
  tell()
  draw(performance.now())
  wake()

  return {
    // to a group, inked at once
    go(id, { quick } = {}) {
      const it = w.by[id]
      if (!it) return
      clearTimeout(timer)
      armed = true
      picked = null
      choose(id, performance.now(), reduced || quick ? 0 : 260)
      goTo(homeOf(it), quick ? 420 : 760)
    },
    // to a star, with room beside it for its note
    open(starId) {
      clearTimeout(timer)
      if (!starId) {
        picked = null
        wake()
        return
      }
      const it = w.groups.find((g) => g.stars.some((s) => s.data.id === starId))
      if (!it) return
      const s = it.stars.find((q) => q.data.id === starId)
      armed = true
      picked = { it, s, side: s.x >= -4 !== (w.rtl && Math.abs(s.x) <= 4) ? 1 : -1 }
      choose(it.id, performance.now())
      const at = { x: it.x + s.x, y: it.y + s.y }
      const el = noteEl.current
      if (V.sheet) {
        // on a phone the note rises from the foot and the star is kept above it
        const free = V.h - (el?.offsetHeight || V.h * 0.5)
        goTo({ x: it.x + s.x * 0.5, y: at.y + V.fy - Math.max(96, free * 0.52) }, 420)
        return
      }
      const nw = (el?.offsetWidth || 340) + s.r + 60
      const sx = at.x - cam.x + V.fx
      const sy = at.y - cam.y + V.fy
      let tx = picked.side > 0 ? clamp(sx, 60, V.w - nw) : clamp(sx, nw, V.w - 60)
      if (V.w < nw + 60) tx = picked.side > 0 ? 60 : V.w - 60
      const ty = clamp(sy, V.room[0] + 40, V.h - V.room[1] - 60)
      if (tx !== sx || ty !== sy) goTo({ x: at.x + V.fx - tx, y: at.y + V.fy - ty }, 420)
      wake()
    },
    pan(dx, dy) {
      clearTimeout(timer)
      armed = true
      const base = fly ? fly.to : cam
      goTo({ x: base.x + dx, y: base.y + dy }, 300)
    },
    resize(next) {
      V = next
      size()
      Object.assign(cam, limit(cam))
      draw(performance.now())
      wake()
    },
    state: () => ({ ink: [...ink.keys()], current }),
    stop() {
      dead = true
      clearTimeout(timer)
      cancelAnimationFrame(frame)
      canvas.removeEventListener('pointerdown', down)
      canvas.removeEventListener('pointermove', moveBy)
      canvas.removeEventListener('pointerup', up)
      canvas.removeEventListener('pointercancel', up)
      canvas.removeEventListener('wheel', wheel)
      locator?.removeEventListener('click', jump)
    },
  }
}
