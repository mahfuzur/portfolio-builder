// The one lamp. It is a straight band of light, leaning 20 degrees, that crosses the window in nine
// seconds and rests for four. Everything it can touch carries data-lit: a layer in lamp colour behind
// a border or over a drawing, seen only through a mask. This file says where the band is; the CSS does the rest.
//
// Three things stop it wandering: the first pass (which reveals the name), an opened case and the contact
// panel. For the last two it draws back to the upper corner and holds there as a key light.
const TILT = (20 * Math.PI) / 180
const CROSS = 9000
const REST = 4000
const FIRST = 3600

export function createLamp(root, { rtl, first, onFirstDone }) {
  const dx = Math.cos(TILT) * (rtl ? -1 : 1)
  const dy = Math.sin(TILT)
  const beam = root.querySelector('[data-beam]')
  let raf = 0
  let last = 0
  let mode = first ? 'first' : 'rest'
  let clock = 0 // milliseconds into the pass or the rest
  let hurry = 1
  let k = 0 // where the band is, measured across its own direction
  let band = 1 // how bright the band is
  let key = 0 // how bright the key light is
  let held = null
  let lit = new Set()
  let letters = null
  let W = 0
  let H = 0
  let half = 0

  const range = () => {
    const xs = [0, W * dx]
    return [Math.min(...xs) - half, Math.max(...xs) + H * dy + half]
  }
  const measure = () => {
    W = root.clientWidth
    H = window.innerHeight
    // a third of the screen wide, with a soft edge either side
    half = Math.max(120, W * 0.2)
    root.style.setProperty('--half', `${Math.round(half)}px`)
    letters = null
  }
  const local = (r) => k - ((r.left + r.width / 2) * dx + (r.top + r.height / 2) * dy) + (r.width * Math.abs(dx) + r.height * dy) / 2

  const seen = new IntersectionObserver(
    (es) =>
      es.forEach((e) => {
        if (e.isIntersecting) lit.add(e.target)
        else lit.delete(e.target)
      }),
    { rootMargin: '10% 0px' }
  )
  root.querySelectorAll('[data-lit], [data-wipe]').forEach((el) => seen.observe(el))

  const paint = () => {
    for (const el of lit) {
      if (mode !== 'first' && el.hasAttribute('data-wipe')) continue
      const r = el.getBoundingClientRect()
      if (r.width) el.style.setProperty('--c', `${r1(local(r))}px`)
    }
    if (beam) beam.style.transform = `translate3d(${r1(k / dx - half)}px,0,0) skewX(${rtl ? 20 : -20}deg)`
  }
  const r1 = (n) => Math.round(n * 10) / 10

  const setBand = (v) => {
    if (Math.abs(v - band) < 0.002 && v !== 0 && v !== 1) return
    if (v !== band) root.style.setProperty('--band', String(Math.round(v * 1000) / 1000))
    band = v
  }
  const setKey = (v) => {
    if (v === key) return
    key = v
    held?.style.setProperty('--key', String(Math.round(v * 1000) / 1000))
  }

  const finishFirst = () => {
    letters?.forEach(({ el }) => el.setAttribute('data-on', ''))
    onFirstDone()
    mode = 'rest'
    clock = 0
  }

  const frame = (now) => {
    raf = requestAnimationFrame(frame)
    const dt = Math.min(50, now - (last || now))
    last = now
    const [from, to] = range()
    const before = `${k}|${band}|${key}`

    if (mode === 'first') {
      clock += dt * hurry
      const t = Math.min(1, clock / FIRST)
      k = from + (to - from) * t
      if (!letters) letters = [...root.querySelectorAll('[data-letter]')].map((el) => {
        const r = el.getBoundingClientRect()
        return { el, at: (r.left + r.width / 2) * dx + (r.top + r.height / 2) * dy }
      })
      for (const l of letters) if (k >= l.at) l.el.setAttribute('data-on', '')
      paint()
      if (t >= 1) finishFirst()
      return
    }
    if (mode === 'hold') {
      const r = held.getBoundingClientRect()
      const goal = (rtl ? r.right : r.left) * dx + r.top * dy
      k += (goal - k) * (1 - Math.exp(-dt / 260))
      const there = Math.abs(goal - k) < half * 0.9
      setKey(Math.min(1, key + (there ? dt / 700 : 0)))
      setBand(Math.max(0, band - (there ? dt / 900 : 0)))
      // once it has settled only a scroll or a resize needs a new drawing
      if (`${k}|${band}|${key}` !== before && Math.abs(goal - k) > 0.2) paint()
      return
    }
    setBand(Math.min(1, band + dt / 700))
    clock += dt
    if (mode === 'rest') {
      if (clock > REST) {
        mode = 'cross'
        clock = 0
        k = from
      }
      return
    }
    k += ((to - from) / CROSS) * dt
    paint()
    if (k >= to) {
      mode = 'rest'
      clock = 0
    }
  }

  const start = () => {
    if (raf || document.hidden) return
    last = 0
    raf = requestAnimationFrame(frame)
  }
  const stop = () => {
    cancelAnimationFrame(raf)
    raf = 0
  }
  const onVisible = () => (document.hidden ? stop() : start())
  const onHurry = () => {
    hurry = 5
  }
  measure()
  if (!first) {
    // the first crossing after a plain arrival should not take four seconds to begin
    clock = REST - 600
    k = range()[0]
  }
  window.addEventListener('resize', measure)
  document.addEventListener('visibilitychange', onVisible)
  if (first) for (const e of ['wheel', 'touchmove', 'keydown', 'pointerdown']) window.addEventListener(e, onHurry, { passive: true })
  start()

  return {
    hold(el) {
      if (held === el) return
      if (mode === 'first') finishFirst()
      if (held) held.style.removeProperty('--key')
      held = el
      key = 0
      mode = 'hold'
    },
    // let go: the light wanders on from where it was held
    release() {
      if (!held) return
      held.style.removeProperty('--key')
      held = null
      key = 0
      mode = 'cross'
    },
    destroy() {
      stop()
      seen.disconnect()
      lit = new Set()
      window.removeEventListener('resize', measure)
      document.removeEventListener('visibilitychange', onVisible)
      for (const e of ['wheel', 'touchmove', 'keydown', 'pointerdown']) window.removeEventListener(e, onHurry)
    },
  }
}
