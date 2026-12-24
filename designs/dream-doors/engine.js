// One animation loop for the whole page.
//
// "Dream" mode: every scene is a full-viewport tableau on one sticky stage. Scene
// n+1 is already there, seen small through an opening in scene n; scrolling walks
// through that opening. "Flow" mode (reduced motion, very short screens, no
// JavaScript) is the same markup stacked as ordinary sections.
import { SHAPES } from './shapes'

export const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v)
export const lerp = (a, b, t) => a + (b - a) * t
export const smooth = (t) => t * t * (3 - 2 * t)
export const span = (v, a, b) => clamp((v - a) / (b - a))
export const damp = (a, b, rate, dt) => lerp(a, b, 1 - Math.exp(-rate * dt))

// A walk past n stops that lingers at each one: 0..1 in, 0..n-1 out
export function linger(v, n) {
  if (n < 2) return 0
  const f = clamp(v * 1.06 - 0.03) * (n - 1)
  const i = Math.min(n - 2, Math.floor(f))
  return i + smooth(clamp((f - i - 0.3) / 0.4))
}
// where in the dwell of a scene stop i of n is
export const lingerAt = (i, n) => (n < 2 ? 0.1 : clamp((i / (n - 1) + 0.03) / 1.06, 0.01, 0.99))

// A tablet shows two stops of a row at a time, from `first` on: the words of the
// ones beside them are faded out, so no half column shows at the edge.
export const pairing = (i, first) => clamp(1 - 2.2 * Math.max(first - i, i - first - 1)).toFixed(3)

// A tablet held upright has a composition of its own. The stylesheets ask the
// same question; its scene is about 92 units high and at least 57 wide.
export const TABLET = '(max-aspect-ratio: 4/5) and (min-aspect-ratio: 5/8) and (min-width: 600px)'

const PASS = 1.15 // viewport heights of scroll spent walking through an opening

export function startDream(root, scenes, { rtl = false } = {}) {
  const track = root.querySelector('[data-track]')
  const stage = root.querySelector('[data-stage]')
  const unit = root.querySelector('[data-unit]')
  const els = [...root.querySelectorAll('[data-scene]')]
  const frames = [...root.querySelectorAll('[data-frame]')]
  const nav = [...root.querySelectorAll('[data-go]')]
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const undo = []
  const on = (t, e, f, o) => {
    t.addEventListener(e, f, o)
    undo.push(() => t.removeEventListener(e, f, o))
  }

  const s = { t: 0, dt: 0, W: 1, H: 1, u: 10, px: 0, py: 0, X: -1e4, Y: -1e4, idle: 99, still, touch: false, dir: rtl ? -1 : 1 }
  const raw = { x: 0, y: 0 }
  const items = els.map((el, i) => {
    const frame = frames.find((f) => +f.dataset.frame === i)
    return {
      el,
      i,
      def: scenes[i],
      shape: SHAPES[scenes[i].shape],
      cam: el.querySelector('[data-cam]'),
      words: el.querySelector('[data-words]'),
      hole: el.querySelector('[data-hole]'),
      strip: el.querySelector('[data-strip]'),
      stops: [...el.querySelectorAll('[data-stop]')],
      frame,
      deep: [...el.querySelectorAll('[data-d]')].map((n) => ({ n, d: +n.dataset.d })),
      act: scenes[i].setup?.(el, { s, on, frame }) || {},
      state: '',
      start: 0,
      top: 0,
    }
  })

  let dream = false
  let y = window.scrollY
  let active = -1
  let raf = 0
  let last = 0
  let seen = true

  function measure() {
    const W = root.clientWidth
    const vh = window.innerHeight
    dream = !still && vh >= 600
    root.dataset.mode = dream ? 'dream' : 'flow'
    s.W = W
    s.H = dream ? stage.clientHeight : els[0].offsetHeight
    s.u = unit.offsetWidth / 100
    s.cy = dream ? unit.offsetHeight : s.H / 2 // the scene's own middle
    s.tall = window.matchMedia('(max-aspect-ratio: 4/5)').matches
    s.mid = window.matchMedia(TABLET).matches // tall as well, but wide enough for two
    let at = 0
    for (const it of items) {
      const dwell = items.length === 1 ? 0 : (s.mid && it.def.midDwell) || (s.tall && it.def.tallDwell) || it.def.dwell
      it.start = at * vh
      it.dwell = dwell * vh
      it.pass = it.i < items.length - 1 ? PASS * vh : 0
      at += dwell + (it.pass ? PASS : 0)
      if (it.hole) {
        // measured with nothing moved or scaled
        it.cam.style.transform = 'none'
        if (it.strip) it.strip.style.transform = 'none'
        const h = it.hole.getBoundingClientRect()
        const c = it.cam.getBoundingClientRect()
        it.a = { w: h.width, h: h.height, x: h.left - c.left, y: h.top - c.top }
        if (it.frame) {
          const f = it.frame.style
          f.left = it.a.x + 'px'
          f.top = it.a.y + 'px'
          f.width = it.a.w + 'px'
          f.height = it.a.h + 'px'
        }
      }
    }
    track.style.height = dream ? `${Math.round(at * vh + s.H)}px` : ''
    for (const it of items) {
      it.state = ''
      it.fresh = -1
      if (dream) continue
      it.el.removeAttribute('data-rest')
      it.el.removeAttribute('data-next')
      it.el.style.clipPath = ''
      it.el.style.removeProperty('--in')
      it.cam.style.cssText = it.words.style.cssText = ''
      if (it.strip) it.strip.style.transform = ''
      if (it.frame) {
        it.frame.style.transform = ''
        it.frame.style.visibility = 'visible'
        it.frame.style.top = it.el.offsetTop + it.a.y + 'px'
      }
      it.top = it.el.getBoundingClientRect().top + window.scrollY
      it.h = it.el.offsetHeight
    }
    for (const it of items) it.act.resize?.({ ...s, flow: !dream })
    active = -1
  }

  function show(it, mode) {
    if (it.state === mode) return
    it.state = mode
    it.el.toggleAttribute('data-rest', mode === 'rest')
    it.el.toggleAttribute('data-next', mode === 'next')
    if (it.frame) it.frame.style.visibility = mode === 'live' ? 'visible' : 'hidden'
  }

  function drift(it) {
    const kx = -s.px * s.u
    const ky = -s.py * s.u * 0.6
    for (const { n, d } of it.deep) n.style.transform = `translate3d(${(kx * d).toFixed(2)}px,${(ky * d).toFixed(2)}px,0)`
  }

  function setNav(i) {
    if (active === i) return
    active = i
    root.dataset.tone = scenes[i].tone
    for (const a of nav) {
      if (+a.dataset.go === i) a.setAttribute('aria-current', 'true')
      else a.removeAttribute('aria-current')
    }
  }

  function drawDream() {
    const { W, H } = s
    let i = items.length - 1
    while (i > 0 && y < items[i].start) i--
    const cur = items[i]
    const next = items[i + 1]
    const dw = clamp((y - cur.start) / (cur.dwell || 1))
    const p = next ? clamp((y - cur.start - cur.dwell) / cur.pass) : 0
    for (const it of items) show(it, it === cur ? 'live' : it === next ? 'next' : 'rest')
    setNav(p > 0.62 ? i + 1 : i)
    drift(cur)
    cur.act.tick?.({ ...s, dwell: dw, enter: 1, pass: p })

    cur.el.style.clipPath = 'none'
    cur.el.style.setProperty('--in', (1 - span(p, 0.02, 0.26)).toFixed(3))
    if (next) {
      // the opening may ride along on a strip that pans
      const a = { ...cur.a, x: cur.a.x + (cur.act.shift || 0) }
      const shape = cur.shape
      const e = smooth(p) * 0.55 + p * 0.45
      const S = Math.pow(shape.cover(a, W, H), e)
      const ax = a.x + a.w * 0.5
      const ay = a.y + a.h * shape.middle
      const m = smooth(clamp(p * 1.15))
      const cx = lerp(ax, W / 2, m)
      const cy = lerp(ay, H / 2, m)
      // the opening, in stage pixels
      const r = { w: a.w * S, h: a.h * S }
      r.x = cx - (ax - a.x) * S
      r.y = cy - (ay - a.y) * S
      const back = Math.pow(S, 0.42)
      const bx = clamp(cx - ax * back, W - W * back, 0)
      const by = clamp(cy - ay * back, H - H * back, 0)
      cur.cam.style.transform = p ? `translate3d(${bx}px,${by}px,0) scale(${back})` : 'none'
      cur.words.style.opacity = 1 - span(p, 0.02, 0.26)
      cur.words.style.setProperty('--hit', p > 0.15 ? 'none' : 'auto')
      if (cur.frame) {
        // a frame is many screens wide by the end; drop it once it is out of sight
        cur.frame.style.visibility = shape.gone(r, W, H) ? 'hidden' : 'visible'
        cur.frame.style.transform = `translate3d(${r.x - cur.a.x}px,${r.y - a.y}px,0) scale(${S})`
      }

      // the next world, shrunk to sit inside the opening but always covering it
      const L = Math.max(0, r.x), R = Math.min(W, r.x + r.w)
      const T = Math.max(0, r.y), B = Math.min(H, r.y + r.h)
      const ext = 0.32 * (1 - smooth(p)) // art bleeds past the top and bottom edge
      const s0 = Math.min(1, Math.max(a.w / W, a.h / H / (1 + 2 * ext)) * 1.12)
      const k = clamp(Math.max(Math.pow(s0, 1 - e), (R - L) / W, (B - T) / (H * (1 + 2 * ext))), 0, 1)
      const { def } = next
      const focus = s.mid ? def.midFocus ?? def.tallFocus : s.tall ? def.tallFocus : def.focus
      const drop = s.mid ? def.midDrop ?? def.tallDrop : s.tall ? def.tallDrop : 0
      const lean = (focus || 0) * s.dir * s.u * k * (1 - p) // what to look at through the opening
      let nx = r.x + r.w / 2 - (W * k) / 2 - lean
      let ny = r.y + r.h / 2 - (H * k) / 2 - (drop || 0) * s.u * k * (1 - p)
      nx = clamp(nx, R - W * k, L)
      ny = clamp(ny, B - H * k * (1 + ext), T + H * k * ext)
      next.el.style.clipPath = p >= 1 ? 'none' : R <= L || B <= T ? 'inset(50%)' : shape.clip(r, W, H)
      next.cam.style.transform = p >= 1 ? 'none' : `translate3d(${nx}px,${ny}px,0) scale(${k})`
      next.words.style.opacity = span(p, 0.66, 0.96)
      next.el.style.setProperty('--in', span(p, 0.4, 0.75).toFixed(3))
      next.words.style.setProperty('--hit', p < 0.8 ? 'none' : 'auto')
      // the world beyond goes about its business before anyone steps in
      if (R > L || next.fresh !== i) {
        next.fresh = i
        drift(next)
        next.act.tick?.({ ...s, dwell: 0, enter: p, pass: 0 })
      }
    } else {
      cur.cam.style.transform = 'none'
      cur.words.style.opacity = 1
      cur.words.style.setProperty('--hit', 'auto')
    }
  }

  function drawFlow() {
    let best = 0
    for (const it of items) {
      const top = it.top - window.scrollY
      if (top < window.innerHeight * 0.5) best = it.i
      if (still || (top < window.innerHeight && top + it.h > 0)) {
        const local = { ...s, flow: true, Y: s.Y - top, enter: 1, pass: 0, dwell: still ? it.def.rest ?? 1 : clamp(0.6 - top / it.h) }
        if (!still) drift(it)
        it.act.tick?.(local)
      }
    }
    setNav(best)
  }

  function frame(now) {
    raf = requestAnimationFrame(frame)
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016)
    last = now
    s.t += dt
    s.dt = dt
    s.idle += dt
    y = Math.abs(window.scrollY - y) < 0.3 ? window.scrollY : damp(y, window.scrollY, 8, dt)
    s.px = damp(s.px, raw.x, 3.2, dt)
    s.py = damp(s.py, raw.y, 3.2, dt)
    if (dream) drawDream()
    else drawFlow()
  }
  const play = () => {
    cancelAnimationFrame(raf)
    last = performance.now()
    if (still) drawFlow()
    else if (!document.hidden && seen) raf = requestAnimationFrame(frame)
  }

  // jumps (menu, keyboard focus) cross-fade instead of racing through every door
  let hop = 0
  function goTo(i, focus, part) {
    const it = items[i]
    if (!dream) {
      window.scrollTo({ top: it.top, behavior: still ? 'auto' : 'smooth' })
    } else {
      const to = Math.round(it.start + it.dwell * (part ?? it.def.land ?? 0.12))
      if (Math.abs(to - y) < window.innerHeight * 1.05) window.scrollTo({ top: to, behavior: 'smooth' })
      else {
        stage.dataset.hop = ''
        clearTimeout(hop)
        hop = setTimeout(() => {
          window.scrollTo(0, to)
          y = to
          delete stage.dataset.hop
        }, 240)
      }
    }
    if (focus) it.el.querySelector('h1,h2')?.focus({ preventScroll: true })
  }

  on(window, 'pointermove', (e) => {
    raw.x = (e.clientX / window.innerWidth) * 2 - 1
    raw.y = (e.clientY / window.innerHeight) * 2 - 1
    s.X = e.clientX
    s.Y = e.clientY
    s.idle = 0
    s.touch = e.pointerType === 'touch'
  }, { passive: true })
  on(window, 'pointerdown', (e) => {
    s.X = e.clientX
    s.Y = e.clientY
    s.idle = 0
  }, { passive: true })
  on(document.documentElement, 'pointerleave', () => {
    raw.x = raw.y = 0
    s.X = s.Y = -1e4
    s.idle = 99
  })
  for (const a of nav)
    on(a, 'click', (e) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey) return
      e.preventDefault()
      history.replaceState(history.state, '', a.getAttribute('href'))
      goTo(+a.dataset.go, true)
    })
  on(root, 'focusin', (e) => {
    const el = e.target.closest?.('[data-scene]')
    if (!dream || !el || !e.target.matches(':focus-visible') || e.target.matches('h1,h2')) return
    const it = items[els.indexOf(el)]
    const stop = it.stops.findIndex((n) => n.contains(e.target))
    const away = it.state !== 'live' || y > it.start + it.dwell + 2
    if (stop >= 0 && it.act.pans?.()) goTo(it.i, false, it.act.spot?.(stop) ?? lingerAt(stop, it.stops.length))
    else if (away) goTo(it.i)
  })
  // an open sheet closes with Escape or a click elsewhere
  const shut = (keep) => root.querySelectorAll('details[open]').forEach((d) => d !== keep && (d.open = false))
  on(root, 'click', (e) => shut(e.target.closest('details')))
  on(root, 'keydown', (e) => {
    const d = e.key === 'Escape' && e.target.closest('details[open]')
    if (d) {
      d.open = false
      d.querySelector('summary').focus()
    }
  })
  // nothing loops under reduced motion, so redraw when a button changes the scene
  if (still) {
    on(root, 'click', () => requestAnimationFrame(drawFlow))
    on(window, 'scroll', () => requestAnimationFrame(drawFlow), { passive: true })
  }
  let width = 0
  let height = 0
  const resized = () => {
    // a phone hiding its toolbar changes innerHeight but not the stage: nothing moved
    if (dream && root.clientWidth === width && stage.clientHeight === s.H && Math.abs(window.innerHeight - height) < 130) return
    const at = height ? window.scrollY / height : 0
    width = root.clientWidth
    height = window.innerHeight
    measure()
    if (dream && at) {
      window.scrollTo(0, at * height)
      y = window.scrollY
    }
    if (still) drawFlow()
  }
  on(window, 'resize', resized)
  on(document, 'visibilitychange', play)
  // a frame scrolled out of sight in a gallery stops working
  const eye = new IntersectionObserver(([e]) => {
    if (seen === e.isIntersecting) return
    seen = e.isIntersecting
    play()
  })
  eye.observe(root)

  resized()
  const wanted = scenes.findIndex((d) => '#' + d.id === window.location.hash)
  if (wanted > 0) {
    const it = items[wanted]
    window.scrollTo(0, dream ? it.start + it.dwell * (it.def.land ?? 0.12) : it.top)
  }
  y = window.scrollY
  play()

  return () => {
    cancelAnimationFrame(raf)
    clearTimeout(hop)
    eye.disconnect()
    undo.forEach((f) => f())
    items.forEach((it) => it.act.stop?.())
  }
}
