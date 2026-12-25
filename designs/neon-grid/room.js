// The room: where every module stands, how far it has come forward, and how brightly it is lit.
// One loop. Everything that moves is a number easing towards another number.
import { makeFloor } from './floor'

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v))
const mix = (a, b, t) => a + (b - a) * t
const smooth = (a, b, v) => {
  const t = clamp((v - a) / (b - a))
  return t * t * (3 - 2 * t)
}
const REACH = 300 // a module starts to answer from here
const REACH_IN = 105 // the plates inside an approached module are told apart at this range
const RISE = 0.07 // eased, so 200ms to come up
const FALL = 0.2 // and 600ms to go down
const PATROL = 6 // seconds without a visitor before the light goes for a walk

const RACKS = ['experience', 'projects']
const WIDE = {
  room: { experience: 440, projects: 480, skills: 390, education: 340, contact: 330 },
  tall: { experience: 400, projects: 400, skills: 340, education: 330, contact: 330 },
}
const HELD = { about: 900, experience: 940, projects: 940, skills: 640, education: 600, contact: 600 }

export function startRoom(root, { ids, rtl, colors, drift, tilt, onMode, onRelease }) {
  const $ = (sel, el = root) => el.querySelector(sel)
  const stage = $('[data-stage]')
  const world = $('[data-world]')
  const floor = makeFloor($('[data-floor]'), colors)
  const still = window.matchMedia('(prefers-reduced-motion: reduce)')
  const framed = window.self !== window.top
  const mods = ids.map((id, i) => {
    const el = $(`[data-module="${id}"]`)
    return { id, i, el, slab: $('[data-lamp="slab"]', el), a: 0, q: 0, l: 0, rack: RACKS.includes(id), pose: {}, wrote: '' }
  })
  const by = Object.fromEntries(mods.map((m) => [m.id, m]))

  let mode = 'flat'
  let want = null // the mode the window asks for; React answers through hold()
  let pin = null
  let W = 0
  let H = 0
  let u = 1
  let cam = null
  let walk = null // the single file: { start, hold, travel }
  let lamps = []
  let raf = 0
  let seen = true
  let born = 0
  let before = 0
  let phase = 0
  let yaw = 0
  let pitch = 0
  let active = null
  let forced = null // keyboard focus
  let here = null // { x, y, touch } once a visitor has shown up
  let quiet = 0
  let nearAtDown = null
  let lastPointer = 'mouse'
  let sub = null
  let pinnedAt = 0
  let focus = 0 // the file's nearest module
  const spot = { x: 0, y: 0, set: false }
  const glow = new WeakMap()

  // ---- measuring ----
  const pickMode = () => {
    if (H < 560 || W < 320 || !CSS.supports('transform-style', 'preserve-3d')) return 'flat'
    if (W >= 1000) return 'room'
    if (W >= 640 && H >= 900) return 'tall'
    return 'file'
  }
  const unit = () => (mode === 'room' ? clamp(Math.min(W / 1280, H / 880), 0.84, 1.7) : mode === 'tall' ? clamp(Math.min(W / 820, H / 1180), 0.84, 1.3) : clamp(W / 390, 0.86, 1.2))

  const natural = (m, w, cap) => {
    m.el.style.width = `${w}px`
    m.el.style.height = 'auto'
    return Math.min(cap, m.slab.offsetHeight)
  }

  // the name sets its module's width: up to 80% of the screen, then smaller type, then two lines
  const nameWidth = (m) => {
    const file = mode === 'file'
    const top = (mode === 'room' ? 84 : mode === 'tall' ? 88 : 52) * u
    const base = file ? W - 32 : (mode === 'room' ? 620 : 690) * u
    const most = file ? W - 32 : Math.max(base, W * 0.8)
    const pad = (file ? 48 : 84) * u
    const text = $('h1 span', m.el)
    m.el.style.setProperty('--name', `${top}px`)
    m.el.style.width = '6000px'
    const one = text.offsetWidth
    if (one + pad <= base) return base
    if (one + pad <= most) return one + pad
    // two lines from here, unless a single word would not fit in one
    const name = text.textContent
    const word = (Math.max(...name.split(/[\s-]+/).map((w) => w.length)) / name.length) * one * 1.1
    const small = Math.min(Math.max(file ? 0.72 : 0.66, (most - pad) / one), Math.max(0.42, (most - pad) / word))
    m.el.style.setProperty('--name', `${Math.floor(top * small)}px`)
    return most
  }

  const place = () => {
    const room = mode === 'room'
    cam = {
      W,
      H,
      cx: W / 2,
      hy: room ? H * 0.2 : mode === 'tall' ? H * 0.082 : H * 0.05,
      K: room ? H * 0.705 : mode === 'tall' ? H * 0.852 : H * 0.85,
      P: room ? 1150 * u : mode === 'tall' ? 1300 * u : 900 * u,
    }
    cam.cell = (room ? 96 : mode === 'tall' ? 104 : 84) * u
    cam.pivotY = cam.K * 0.4
    cam.pivotZ = -cam.P * 0.55
    const flip = (x) => (rtl ? W - x : x)

    for (const m of mods) m.el.dataset.measure = ''
    const about = by.about
    const aw = nameWidth(about)

    if (mode === 'file') {
      for (const m of mods) {
        m.w = m === about ? aw : W - 32
        m.full = natural(m, m.w, H * 0.66)
        m.short = Math.min(m.full, 126 * u)
      }
      const travel = H * 0.5
      let y = 0
      const start = []
      const hold = []
      for (const m of mods) {
        const n = m.rack ? m.el.querySelectorAll('[data-lamp="plate"]').length : 1
        start.push(y)
        hold.push(H * (n > 1 ? 0.16 * Math.min(n, 7) : 0.2))
        y += hold[m.i] + travel
      }
      walk = { start, hold, travel }
      root.style.setProperty('--track', `${Math.round(y - travel + H)}px`)
    } else {
      walk = null
      root.style.removeProperty('--track')
      const mid = room ? 0.7 : 0.66
      const far = room ? 0.42 : 0.27
      const Y = (s) => cam.hy + cam.K * s
      const cap = room ? H * 0.72 : (Y(mid) - Y(far)) / 0.9 - 26 * u
      about.w = aw
      about.h = natural(about, aw, H * 0.6)
      about.rest = { X: W / 2, s: 1, e: 1, ry: 0 }
      about.near = about.rest

      const middle = mods.filter((m) => m.rack)
      let back = mods.filter((m) => !m.rack && m !== about)
      let front = middle
      // with nothing in the middle rank the far one moves up to fill it
      const moved = !middle.length
      if (moved) {
        front = back
        back = []
      }
      const edge = Math.max(24, W * (room ? 0.045 : 0.04))
      const em = room ? 0.69 : 0.9
      const ef = room ? 0.43 : 0.7
      for (const m of [...front, ...back]) {
        m.w = Math.min(WIDE[mode][m.id] * u, W * 0.46)
        // a rack too high for its place stands a little smaller; a slab is cut off and scrolls once it is held
        const high = natural(m, m.w, 1e5)
        m.fit = m.rack ? Math.min(1, cap / high) : 1
        m.h = m.rack ? high : Math.min(high, moved ? cap : room ? Math.max(H * 0.4, Y(1) - about.h - H * 0.045) : (Y(far) - 44 * u) / ef)
        m.w0 = m.w * m.fit
      }
      const spread = (list, x0, x1, s, e, turn) => {
        const gap = (x1 - x0 - list.reduce((sum, m) => sum + m.w0 * e, 0)) / list.length
        let x = x0 + gap / 2
        list.forEach((m) => {
          const X = x + (m.w0 * e) / 2
          x += m.w0 * e + gap
          m.rest = { X: flip(X), s, e, ry: turn * ((X - W / 2) / (W / 2)) * (rtl ? -1 : 1) }
        })
      }
      if (front.length === 2 && !moved) {
        const [a, b] = front
        a.rest = { X: flip(edge + (a.w0 * em) / 2), s: mid, e: em, ry: (rtl ? -1 : 1) * (room ? 13 : 6) }
        b.rest = { X: flip(W - edge - (b.w0 * em) / 2), s: mid, e: em, ry: (rtl ? 1 : -1) * (room ? 13 : 6) }
        if (room) spread(back, edge + a.w0 * em + 14, W - edge - b.w0 * em - 14, far, ef, 0)
        else spread(back, edge, W - edge, far, ef, 0)
      } else if (front.length === 1 && !moved) {
        const [a] = front
        if (back.length && room) {
          a.rest = { X: flip(edge + (a.w0 * em) / 2), s: mid, e: em, ry: (rtl ? -1 : 1) * 13 }
          spread(back, edge + a.w0 * em + 30, W - edge, far, ef * 1.15, 0)
        } else {
          a.rest = { X: W / 2, s: mid, e: room ? 0.86 : em, ry: 0 }
          spread(back, edge, W - edge, far, ef, 0)
        }
      } else if (front.length) {
        const span = W - 2 * edge - 16 * u * front.length
        spread(front, edge, W - edge, mid, Math.min(em, span / front.reduce((sum, m) => sum + m.w0, 0)), -10)
      }

      for (const m of front) m.rest.e *= m.fit
      const inside = (X, w) => clamp(X, 14 + w / 2, W - 14 - w / 2)
      for (const m of front) m.near = { X: inside(m.rest.X, m.w0), s: 1.045, e: m.fit, ry: 0 }
      for (const m of back) m.near = { X: inside(mix(m.rest.X, W / 2, 0.5), m.w), s: room ? 0.75 : 0.5, e: 1, ry: 0, top: Y(1) - about.h - 16 * u }
      for (const m of mods) {
        const { X, s, e } = m.rest
        const b = Y(s)
        m.still = [X - (m.w * e) / 2, b - m.h * e, X + (m.w * e) / 2, b]
      }
    }

    // a held module opens as far as its text needs
    const m = pin && by[pin.id]
    for (const x of mods) delete x.el.dataset.measure
    if (m) {
      const file = mode === 'file'
      const w = file ? W - 16 : Math.min(HELD[m.id] * u, W - 48)
      const most = file ? H - 24 : H * 0.84
      m.el.style.width = `${w}px`
      m.el.style.height = '130px'
      const inner = $('[data-in]', m.el)
      let h = inner.scrollHeight
      for (const p of m.el.querySelectorAll('[data-panel]')) {
        const style = getComputedStyle(p)
        if (p.offsetWidth > 3 && style.overflowY === 'auto') h = Math.max(h, p.offsetTop + p.scrollHeight + 14 * u)
      }
      h = clamp(Math.ceil(h) + 2, 130 * u, most)
      const free = (H - h) / 2
      // Skills are held off the middle so the jobs they light stay in view
      const aside = m.id === 'skills' && mode === 'room' && by.experience ? 0.58 : 0.5
      m.held = { X: flip(clamp(W * aside, w / 2 + (file ? 8 : 14), W - w / 2 - (file ? 8 : 14))), base: file ? H - 12 : H - free, w, h, s: 1.09, e: 1, ry: 0 }
      m.el.style.width = ''
      m.el.style.height = ''
    }
    for (const x of mods) x.size = ''
    floor.size(W, H, cam)
    lamps = [...root.querySelectorAll('[data-lamp]')].map((el) => {
      const m = by[el.closest('[data-module]').dataset.module]
      return { el, m, kind: el.dataset.lamp, sub: el.dataset.sub || null }
    })
  }

  const layout = () => {
    root.dataset.live = ''
    if (mode === 'flat') {
      cancelAnimationFrame(raf)
      raf = 0
      lamps = []
      for (const m of mods) {
        for (const k of ['width', 'height', 'transform', 'opacity', 'visibility']) m.el.style.removeProperty(k)
        m.wrote = ''
        m.size = ''
      }
      for (const el of root.querySelectorAll('[data-lamp]')) {
        el.style.removeProperty('--l')
        el.style.removeProperty('--c')
      }
      root.style.removeProperty('--track')
      return
    }
    u = unit()
    root.style.setProperty('--u', `${u}px`)
    place()
    if (!spot.set) {
      Object.assign(spot, home(), { set: true })
    }
    wake()
  }

  // where the light waits before anybody comes: between the name and the first job
  const home = () => {
    const x = W * (mode === 'tall' ? 0.42 : 0.37)
    return { x: rtl ? W - x : x, y: H * (mode === 'tall' ? 0.6 : 0.47) }
  }

  const resize = () => {
    // the flat page is as long as its text, so its height says nothing about the window
    const w = root.clientWidth
    const h = mode === 'flat' ? window.innerHeight : stage.clientHeight
    if (w === W && h === H) return
    W = w
    H = h
    spot.set = false
    const next = pickMode()
    if (next !== want) {
      want = next
      onRelease()
      onMode(next)
      if (next !== mode) return // hold() lays out once the new mode is on the page
    }
    layout()
  }

  // ---- one frame ----
  const walkAt = () => {
    const y = clamp(-root.getBoundingClientRect().top, 0, 1e7)
    const { start, hold, travel } = walk
    let i = 0
    while (i < mods.length - 1 && y > start[i] + hold[i] + travel) i++
    const into = y - start[i]
    if (into <= hold[i] || i === mods.length - 1) return { p: i, part: clamp(into / hold[i]) }
    const t = (into - hold[i]) / travel
    return { p: i + t * t * (3 - 2 * t), part: t < 0.5 ? 1 : 0 }
  }

  // the single file. Slabs further on are low and stand just tall enough for their titles to show over the one in front.
  const fileUp = (p) => {
    let top = 1e9
    focus = Math.round(p)
    for (const m of mods) {
      const d = m.i - p
      const s = 1 / (1 + (d < 0 ? 0.55 : 0.45) * d)
      const close = 1 - smooth(0, 1, Math.abs(d))
      const base = cam.hy + cam.K * s
      let h = mix(m.short, m.full, close)
      if (d > 0) {
        const peek = top - 58 * u * s
        h = Math.max(h, (base - peek) / s)
      }
      if (d >= -0.3) top = Math.min(top, base - h * s)
      m.a = close
      m.o = d < 0 ? 1 - smooth(0.12, 0.62, -d) : 1
      m.pose = { X: W / 2, base, s, e: s, ry: 0, w: m.w, h }
    }
  }

  const gap = (r, x, y) => Math.hypot(Math.max(r.left - x, 0, x - r.right), Math.max(r.top - y, 0, y - r.bottom))

  const frame = (now) => {
    raf = 0
    const calm = still.matches
    const dt = before ? Math.min(0.05, (now - before) / 1000) : 0.016
    before = now
    if (!born) born = now - (calm ? 9000 : 0)
    const t = (now - born) / 1000
    const ease = (v, to, up, down) => (calm ? to : v + (to - v) * (1 - Math.exp(-dt / (to > v ? up : down))))
    const file = mode === 'file'

    // 1. read
    for (const L of lamps) L.r = (L.kind === 'tag' || L.kind === 'key') && L.m.l < 0.25 ? null : L.el.getBoundingClientRect()

    // 2. where the visitor is, and what that approaches
    let part = 0
    let at = spot
    if (file) {
      const w = walkAt()
      part = w.part
      fileUp(w.p)
      if (pin && Math.abs(-root.getBoundingClientRect().top - pinnedAt) > H * 0.12) onRelease()
      const { X, base, h, s } = mods[focus].pose
      spot.x = X
      spot.y = ease(spot.y, mix(base - h * s + 100 * u, base - 34 * u, part), 0.08, 0.08)
      active = mods[focus].id
    } else if (forced) {
      const r = forced.getBoundingClientRect()
      at = { x: (r.left + r.right) / 2, y: (r.top + r.bottom) / 2 }
      active = forced.closest('[data-module]')?.dataset.module || null
      spot.x = ease(spot.x, at.x, 0.06, 0.06)
      spot.y = ease(spot.y, at.y, 0.06, 0.06)
    } else if (here) {
      spot.x = here.x
      spot.y = here.y
      const hit = document.elementFromPoint(here.x, here.y)?.closest?.('[data-module]')
      if (hit && root.contains(hit)) active = hit.dataset.module
      else if (active) {
        // a module that has stepped forward must not slip from under the pointer
        const [x0, y0, x1, y1] = by[active].still
        if (here.x < x0 || here.x > x1 || here.y < y0 || here.y > y1) active = null
      }
    } else {
      active = null
      let to = home()
      if (!calm) {
        quiet += dt
        if (quiet > PATROL) {
          const stops = mods.filter((m) => m.id !== 'about')
          const k = Math.floor((quiet - PATROL) / 3.4) % (stops.length + 1)
          if (stops[k]) {
            const [x0, y0, x1, y1] = stops[k].still
            to = { x: (x0 + x1) / 2, y: mix(y0, y1, 0.62) }
          }
        }
      }
      spot.x = ease(spot.x, to.x, 0.5, 0.5)
      spot.y = ease(spot.y, to.y, 0.5, 0.5)
    }
    if (pin) active = pin.id

    // 3. light
    const wave = calm ? 0.65 : 0.55 + 0.3 * Math.sin(t * 5.2)
    const reach = REACH * Math.max(1, u)
    let on = null
    for (const L of lamps) {
      const g = glow.get(L.el) || { l: 0, c: 0, x: -1, y: -1, wl: -1, wc: -1 }
      glow.set(L.el, g)
      const { m, r } = L
      let to = 0
      let c = 0
      if (r && r.width > 3) {
        const d = gap(r, spot.x, spot.y)
        const near = 1 - smooth(0, reach, d)
        if (L.kind === 'slab') {
          if (file) to = 1 - smooth(0, 1.7, Math.abs(m.i - mods[focus].i + (mods[focus].a < 1 ? 0.4 : 0)))
          else to = near
          if (m.id === 'about') to = Math.max(to, here || forced || active || pin ? 0.34 : 1)
          if (pin) to = pin.id === m.id ? 1 : to * 0.4
          else if (active === m.id) to = Math.max(to, 0.92)
          if (t < 1.5) to = 0
          m.l = ease(m.l, to, RISE, FALL)
          c = m.id === 'about' ? 1 : pin?.id === m.id ? 1 : Math.max(m.a, smooth(0.45, 1, m.l) * 0.35)
        } else if (L.kind === 'plate') {
          const inside = 1 - smooth(0, REACH_IN * u, d)
          if (pin) to = pin.id === m.id ? (pin.sub === L.sub ? 1 : inside * 0.6) : near * 0.2
          else if (file) to = Math.max(inside, 0.16) * m.a
          else if (active === m.id) to = Math.max(inside, 0.12)
          else to = near * 0.55
          if (forced && L.el.contains(forced)) to = 1
          if (d === 0 && active === m.id) on = L.sub
          if (L.el.dataset.linked) to = Math.max(to, wave)
          if (t < 1.5) to = 0
          c = Math.max(m.a, 0.25) * smooth(0.12, 0.62, g.l)
        } else {
          to = L.el === forced ? 1 : (1 - smooth(0, 70 * u, d)) * m.l * (L.kind === 'key' ? 1 : 0.8)
          if (L.kind === 'key') to = Math.max(to, 0.25 * m.a)
          if (L.el.dataset.linked) to = Math.max(to, wave)
        }
        // the edge nearest the visitor is the brightest
        if (L.kind !== 'tag' && L.kind !== 'key' && g.l > 0.02) {
          const kx = r.width / (L.el.offsetWidth || 1)
          const ky = r.height / (L.el.offsetHeight || 1)
          const x = Math.round((spot.x - r.left) / kx)
          const y = Math.round((spot.y - r.top) / ky)
          if (Math.abs(x - g.x) + Math.abs(y - g.y) > 2) {
            g.x = x
            g.y = y
            L.el.style.setProperty('--x', `${x}px`)
            L.el.style.setProperty('--y', `${y}px`)
          }
        }
      }
      g.l = ease(g.l, to, RISE, FALL)
      g.c = c
      if (Math.abs(g.l - g.wl) > 0.008 || (g.l < 0.008 && g.wl)) {
        g.wl = g.l < 0.008 ? 0 : g.l
        L.el.style.setProperty('--l', g.wl.toFixed(3))
      }
      if (Math.abs(g.c - g.wc) > 0.01) {
        g.wc = g.c
        L.el.style.setProperty('--c', g.c.toFixed(3))
      }
    }
    if (on) sub = on
    // the opening is over: nothing should play it again
    if (t > 3.6 && !root.dataset.awake) root.dataset.awake = ''
    // a rack that has stepped forward stands before the name, so the name steps back
    const near = !file && by[active]?.rack ? 'rack' : ''
    if ((root.dataset.near || '') !== near) {
      if (near) root.dataset.near = near
      else delete root.dataset.near
    }
    // the panes of Projects make room for the one that is approached
    const panes = by.projects && $('[data-list]', by.projects.el)
    if (panes) {
      const k = active === 'projects' && !pin && sub?.startsWith('project-') ? String(+sub.slice(8) % 3) : ''
      if ((panes.dataset.col || '') !== k) {
        if (k) panes.dataset.col = k
        else delete panes.dataset.col
      }
    }

    // 4. places
    const lean = file || pin || calm ? 0 : tilt
    yaw = ease(yaw, (-(spot.x / W - 0.5) * 2 * lean * Math.PI) / 180, 0.25, 0.25)
    pitch = ease(pitch, ((spot.y / H - 0.5) * 1.1 * lean * Math.PI) / 180, 0.25, 0.25)
    for (const m of mods) {
      if (!file) {
        m.a = ease(m.a, active === m.id && !pin ? 1 : 0, 0.09, 0.15)
        if (m.a < 0.002) m.a = 0
        else if (m.a > 0.998) m.a = 1
        const s = mix(m.rest.s, m.near.s, m.a)
        m.o = 1
        m.pose = { X: mix(m.rest.X, m.near.X, m.a), base: Math.min(cam.hy + cam.K * s, mix(1e4, m.near.top || 1e4, m.a > 0.02 ? 1 : 0)), s, e: mix(m.rest.e, m.near.e, m.a), ry: mix(m.rest.ry, 0, m.a), w: m.w, h: m.h }
      }
      m.q = ease(m.q, pin?.id === m.id ? 1 : 0, 0.085, 0.1)
      if (m.q < 0.002) m.q = 0
      else if (m.q > 0.998) m.q = 1
      let o = m.pose
      if (m.q && m.held) {
        const k = m.q
        o = Object.fromEntries(Object.keys(o).map((key) => [key, mix(o[key], m.held[key], k)]))
        m.o = mix(m.o, 1, k)
      }
      if (pin && pin.id !== m.id && file && m.i < mods[focus].i) m.o = 0
      const x = (o.X - cam.cx) / o.s
      const y = (o.base - cam.hy) / o.s
      const z = cam.P * (1 - 1 / o.s)
      m.at = { x, z, w: (o.w * o.e) / o.s, h: (o.h * o.e) / o.s, off: Math.abs(y - cam.K) }
      const css = `translate3d(${x.toFixed(2)}px,${y.toFixed(2)}px,${z.toFixed(2)}px) rotateY(${o.ry.toFixed(2)}deg) scale(${(o.e / o.s).toFixed(4)}) translate(-50%,-100%)`
      if (css !== m.wrote) m.el.style.transform = m.wrote = css
      const size = `${Math.round(o.w)}/${Math.round(o.h)}`
      if (size !== m.size) {
        m.size = size
        m.el.style.width = `${Math.round(o.w)}px`
        m.el.style.height = `${Math.round(o.h)}px`
      }
      const fadeTo = m.o >= 0.99 ? '' : m.o.toFixed(2)
      if (m.el.style.opacity !== fadeTo) {
        m.el.style.opacity = fadeTo
        m.el.style.visibility = m.o < 0.02 ? 'hidden' : ''
      }
    }
    world.style.transform = `translate3d(0,${cam.pivotY}px,${cam.pivotZ}px) rotateX(${pitch}rad) rotateY(${yaw}rad) translate3d(0,${-cam.pivotY}px,${-cam.pivotZ}px)`

    // 5. the floor
    if (!calm && drift) phase = (phase + dt / drift) % 1
    const routes = []
    const s0 = clamp((spot.y - cam.hy) / cam.K, file ? 0.6 : 0.34, 1.12)
    const fx = file ? 0 : (spot.x - cam.cx) / s0
    const fz = file ? cam.P * 0.3 : cam.P * (1 - 1 / s0)
    if (t > 1.3 && !file && !pin) routes.push({ l: 0.5, legs: [[fx, fz, fx, fz]] })
    for (const m of mods) {
      if (m.at.off > 30 || m.o < 0.1) continue
      const { x, z, w } = m.at
      const a = file ? m.a * 0.95 + m.l * 0.12 : m.l * (m.id === 'about' && !here ? 0.8 : 1)
      const half = w / 2
      const edgeX = clamp(fx, x - half, x + half)
      routes.push({ l: a, legs: [[x - half, z, x + half, z]] })
      if (file) routes.push({ l: m.a * 0.6, legs: [[-half * 0.98, z, -half * 0.98, fz], [half * 0.98, z, half * 0.98, fz]] })
      else routes.push({ l: a * 0.85, legs: [[fx, fz, fx, z], [fx, z, edgeX, z]] })
    }
    // from the skills to the jobs that mention them, and back
    const from = by.skills
    if (from && !file && root.querySelector('[data-linked]')) {
      for (const id of RACKS) {
        const m = by[id]
        if (!m || !m.el.querySelector('[data-linked]') === !from.el.querySelector('[data-linked]')) continue
        const out = !!m.el.querySelector('[data-linked]')
        const [a, b] = out ? [from.at, m.at] : [m.at, from.at]
        if (!out && active !== id && pin?.id !== id) continue
        const mz = mix(from.at.z, m.at.z, 0.45)
        routes.push({ l: 1, run: calm ? undefined : t * 6, legs: [[a.x, a.z, a.x, mz], [a.x, mz, b.x, mz], [b.x, mz, b.x, b.z]] })
      }
    }
    floor.draw({ t, phase, yaw, pitch, routes, slabs: mods.map((m) => ({ ...m.at, l: m.l, o: (t > 2 ? 1 : 0) * m.o * (1 - clamp(m.at.off / 60)) * (1 - m.q) })) })
    if (!calm) wake()
  }
  const wake = () => {
    if (!raf && seen && mode !== 'flat' && !document.hidden) raf = requestAnimationFrame(frame)
  }
  // with reduced motion the loop stands still between events
  let later = 0
  let settle = 0
  const nudge = () => {
    wake()
    clearTimeout(later)
    later = setTimeout(wake, 90)
  }

  // ---- listening ----
  const undo = []
  const listen = (el, type, fn, o) => {
    el.addEventListener(type, fn, o)
    undo.push(() => el.removeEventListener(type, fn, o))
  }
  const show = (e) => {
    lastPointer = e.pointerType
    forced = null
    here = { x: e.clientX, y: e.clientY }
    nudge()
  }
  listen(stage, 'pointerdown', (e) => {
    nearAtDown = active
    show(e)
  })
  listen(stage, 'pointermove', show)
  listen(stage, 'pointerleave', (e) => {
    if (e.pointerType !== 'mouse') return
    here = null
    quiet = 0
    nudge()
  })
  listen(root, 'focusin', (e) => {
    const el = e.target
    if (!el.matches?.(':focus-visible') || mode === 'flat') return
    const mod = el.closest('[data-module]')
    if (!mod) return
    if (pin && mod.dataset.module !== pin.id) onRelease()
    if (mode === 'file') {
      if (!pin) walkTo(mod.dataset.module, el)
    } else forced = el.closest('[data-lamp]') || el
    nudge()
  })
  listen(root, 'focusout', () => {
    if (forced) {
      forced = null
      quiet = 0
      nudge()
    }
  })
  listen(window, 'keydown', (e) => {
    if (e.key !== 'Escape' || !pin) return
    // focus inside the text goes back to the title before the text is put away
    const el = by[pin.id].el
    if (el.contains(document.activeElement)) $('[aria-expanded="true"]', el)?.focus({ preventScroll: true })
    onRelease()
  })
  listen(window, 'resize', () => resize())
  listen(window, 'scroll', () => mode === 'file' && nudge(), { passive: true })
  listen(document, 'visibilitychange', () => {
    before = 0
    wake()
  })

  const walkTo = (id, el) => {
    const m = by[id]
    const plates = m.rack ? [...m.el.querySelectorAll('[data-lamp="plate"]')].filter((x) => x.offsetWidth > 3) : []
    const k = el ? plates.findIndex((x) => x.contains(el)) : -1
    const into = k < 0 ? 0.04 : (k + 0.5) / plates.length
    const top = window.scrollY + root.getBoundingClientRect().top + walk.start[m.i] + walk.hold[m.i] * into
    window.scrollTo({ top, behavior: still.matches ? 'auto' : 'smooth' })
  }

  const ro = new ResizeObserver(resize)
  ro.observe(stage)
  const io = new IntersectionObserver(([e]) => {
    seen = e.isIntersecting
    before = 0
    wake()
  })
  io.observe(root)
  if (framed) root.dataset.framed = ''
  resize()
  let gone = false
  document.fonts?.ready.then(() => !gone && mode !== 'flat' && layout())

  return {
    hold(nextMode, nextPin) {
      mode = nextMode
      const fresh = nextPin && nextPin.id !== pin?.id
      pin = nextPin
      if (fresh) pinnedAt = -root.getBoundingClientRect().top
      if (want === mode) layout()
      if (!pin) {
        // one of the earlier ones had the focus and is put away again: the slab they wait behind takes it
        const li = root.contains(document.activeElement) && document.activeElement.closest('[data-list] > li')
        if (li && li.offsetWidth < 4) $('[data-sub="more"] button', li.parentElement)?.focus({ preventScroll: true })
        return
      }
      // bring the chosen one into view inside a list longer than its place
      const li = by[pin.id].el.querySelector('[data-open]')
      const list = li?.closest('[data-list]')
      // the "earlier" slab is gone once it is dealt out, so its focus goes to the first one dealt
      if (fresh && nextPin.fan && document.activeElement === document.body) $('button', li)?.focus({ preventScroll: true })
      if (list && fresh) {
        const box = getComputedStyle(list).overflowY === 'auto' ? list : list.closest('[data-in]')
        const bring = () => {
          const a = li.getBoundingClientRect()
          const b = box.getBoundingClientRect()
          if (nextPin.fan || a.bottom > b.bottom || a.top < b.top) box.scrollTop += a.top - b.top - 40 * u
          if (nextPin.fan || a.right > b.right || a.left < b.left) box.scrollLeft += a.left - b.left - 20
        }
        // now, and again when the module has reached its full size
        requestAnimationFrame(bring)
        clearTimeout(settle)
        settle = setTimeout(bring, 420)
      }
    },
    isNear: (id) => (lastPointer === 'mouse' || mode === 'file' ? active === id : nearAtDown === id),
    sub: () => sub,
    walk(id) {
      if (mode !== 'file' || pin || mods[focus].id === id) return false
      walkTo(id)
      return true
    },
    stop() {
      gone = true
      cancelAnimationFrame(raf)
      clearTimeout(later)
      clearTimeout(settle)
      ro.disconnect()
      io.disconnect()
      undo.forEach((fn) => fn())
      delete root.dataset.live
      delete root.dataset.awake
    },
  }
}
