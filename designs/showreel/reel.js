// The reel's engine. Scrolling is time: this turns a scroll position into "which scene, and how far
// through the wipe", and writes the result straight to the page. Nothing here is on a timer; when the
// visitor stops, the wipe stops where it is.

const HOLD = 0.55 // screens a scene stands still
const WIPE = 0.65 // screens a wipe takes: together a screen and a fifth
const RATE = 4.5 // scenes a second at most, so colours never alternate faster than about twice a second
const FPS = 24
const SECONDS = 5 // running time of one scene

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v))
const ease = (t) => 1 - (1 - t) ** 3
const inOut = (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2)
const two = (n) => String(n).padStart(2, '0')
export const timecode = (sec) => {
  const f = Math.round(sec * FPS)
  const s = Math.floor(f / FPS)
  return [Math.floor(s / 3600), Math.floor(s / 60) % 60, s % 60, f % FPS].map(two).join(':')
}

export function startReel({ root, track, stage, frame, scenes, wipes, overlay, code, head, marks, rtl, onScene }) {
  const [bar, hand, rim] = overlay.children
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)')
  const n = scenes.length
  const roll = scenes.map((el) => el.querySelector('[data-roll]'))
  let start = []
  let hold = []
  let spin = []
  let vh = 1
  let wipe = 1
  let W = 1
  let H = 1
  let shown = 0
  let raf = 0
  let last = 0
  let direct = null // a jump over several scenes: one wipe straight from here to there
  let glide = null // a step to the next stop
  let current = -1
  let laid = false
  let left = false // the scene that just went held the keyboard

  // ---- where everything sits on the track
  function measure() {
    const at = laid ? locate(shown) : null
    vh = stage.clientHeight
    W = frame.clientWidth
    H = frame.clientHeight
    wipe = vh * WIPE
    start = []
    hold = []
    spin = []
    let y = 0
    for (let i = 0; i < n; i++) {
      start[i] = y
      let from = 0
      let to = 0
      if (roll[i]) {
        const h = roll[i].offsetHeight
        from = h > H * 0.8 ? H * 0.12 : (H - h) / 2
        to = h > H * 0.8 ? H * 0.92 - h : from
      }
      spin[i] = [from, to]
      hold[i] = i === n - 1 ? 0 : vh * HOLD + Math.abs(from - to) * 1.1
      y += hold[i] + (i === n - 1 ? 0 : wipe)
    }
    track.style.height = `${Math.ceil(y + vh)}px`
    overlay.setAttribute('viewBox', `0 0 ${W} ${H}`)
    if (at) {
      shown = start[at.i] + at.h * hold[at.i] + at.t * wipe
      if (Math.abs(shown - window.scrollY) > 2) window.scrollTo(0, shown)
    }
    laid = true
    draw()
  }

  function locate(y) {
    let i = 0
    while (i < n - 1 && y >= start[i + 1]) i++
    const past = y - start[i]
    return { i, h: hold[i] ? clamp(past / hold[i]) : 0, t: i < n - 1 ? clamp((past - hold[i]) / wipe) : 0 }
  }

  // the places a key press goes to: every scene at rest, and every screenful of the closing credits
  function stops() {
    const out = []
    for (let i = 0; i < n; i++) {
      out.push(start[i])
      const far = Math.abs(spin[i][0] - spin[i][1])
      const pages = Math.ceil(far / (H * 0.7))
      for (let k = 1; k <= pages; k++) out.push(start[i] + (hold[i] * 0.98 * k) / pages)
    }
    return out
  }

  // ---- one frame of the reel
  const off = 'inset(0 100% 0 0)'
  function paint(from, to, t, kind) {
    const cut = reduce.matches
    if (cut) t = t < 0.5 ? 0 : 1
    if (t >= 1) {
      from = to
      t = 0
    }
    const wiping = t > 0
    for (let i = 0; i < n; i++) {
      const el = scenes[i]
      const on = i === from || (wiping && i === to)
      if (on === el.hasAttribute('data-off')) {
        el.toggleAttribute('data-off', !on)
        if (!on && laid && el.contains(document.activeElement)) left = true
      }
      if (!on) continue
      el.style.zIndex = wiping && i === to ? 2 : 1
      if (i === from) {
        el.style.setProperty('--clip', 'none')
        el.style.setProperty('--flat', 'none')
        el.style.setProperty('--ti', 1)
        el.style.setProperty('--push', '0px')
      }
    }
    bar.style.display = wiping && kind === 'bar' ? '' : 'none'
    hand.style.display = wiping && kind === 'clock' ? '' : 'none'
    rim.style.display = wiping && kind === 'iris' ? '' : 'none'
    if (!wiping) return
    const el = scenes[to]
    let clip = off
    if (kind === 'bar') {
      const b = clamp(W * 0.035, 16, 60)
      const e = t * (W + b)
      const seen = clamp(e - b, 0, W)
      clip = rtl ? `inset(0 0 0 ${W - seen}px)` : `inset(0 ${W - seen}px 0 0)`
      bar.setAttribute('x', rtl ? W - e : e - b)
      bar.setAttribute('width', b)
      bar.setAttribute('height', H)
      scenes[from].style.setProperty('--push', `${rtl ? -e : e}px`)
    } else if (kind === 'clock') {
      const cx = W / 2
      const cy = H / 2
      const a = t * Math.PI * 2 * (rtl ? -1 : 1)
      // the point where the hand leaves the frame, and the corners it has passed on the way
      const dx = Math.sin(a)
      const dy = -Math.cos(a)
      const k = Math.min(cx / Math.max(1e-6, Math.abs(dx)), cy / Math.max(1e-6, Math.abs(dy)))
      const pts = [[cx, cy], [cx, 0]]
      const c = Math.atan2(cx, cy)
      const corners = [[c, W, 0], [Math.PI - c, W, H], [Math.PI + c, 0, H], [2 * Math.PI - c, 0, 0]]
      for (const [angle, x, y] of corners) if (Math.abs(a) > angle) pts.push([rtl ? W - x : x, y])
      pts.push([cx + dx * k, cy + dy * k])
      clip = `polygon(${pts.map(([x, y]) => `${x.toFixed(1)}px ${y.toFixed(1)}px`).join(',')})`
      const long = Math.hypot(cx, cy) * 1.05 * clamp(t * 14) * clamp((1 - t) * 14)
      const w = clamp(W * 0.012, 6, 18)
      const at = (l, side) => `${(cx + dx * l - dy * side).toFixed(1)},${(cy + dy * l + dx * side).toFixed(1)}`
      hand.setAttribute('points', [at(-w * 3, w), at(-w * 3, -w), at(long, -w * 0.45), at(long, w * 0.45)].join(' '))
    } else {
      const w = clamp(W * 0.02, 10, 28)
      const far = Math.hypot(W, H) / 2 + w
      const r = t * far
      clip = `circle(${Math.max(0, r - w).toFixed(1)}px at 50% 50%)`
      rim.setAttribute('cx', W / 2)
      rim.setAttribute('cy', H / 2)
      rim.setAttribute('r', Math.max(0, r - w / 2))
      rim.setAttribute('stroke-width', Math.min(w, r))
    }
    el.style.setProperty('--clip', clip)
    el.style.setProperty('--flat', rtl ? `inset(0 0 0 ${(1 - t) * 100}%)` : `inset(0 ${(1 - t) * 100}% 0 0)`)
    el.style.setProperty('--push', '0px')
    el.style.setProperty('--ti', ease(clamp(t * 1.04)).toFixed(4))
    el.style.setProperty('--side', kind === 'bar' ? (rtl ? 1 : -1) : rtl ? -1 : 1)
  }

  function draw() {
    const at = locate(shown)
    let seen
    if (direct) {
      paint(direct.from, direct.to, direct.t, 'iris')
      seen = direct.t < 0.5 ? direct.from : direct.to
    } else {
      paint(at.i, Math.min(n - 1, at.i + 1), at.t, wipes[at.i + 1])
      seen = at.t < 0.5 ? at.i : at.i + 1
    }
    for (const i of [at.i, at.i + 1]) {
      if (!roll[i]) continue
      const [a, b] = spin[i]
      roll[i].style.transform = `translateY(${a + (b - a) * (i === at.i ? at.h : 0)}px)`
    }
    // the lower bar: the time, and the playhead between two chapter marks
    const u = at.i + (hold[at.i] + wipe ? (shown - start[at.i]) / (hold[at.i] + wipe) : 0)
    code.textContent = timecode(Math.min(u, n - 1) * SECONDS)
    const m = marks[at.i]
    if (m) {
      const x = m.offsetLeft + m.offsetParent.offsetLeft + (rtl ? 1 - clamp(u - at.i) : clamp(u - at.i)) * m.offsetWidth
      head.style.transform = `translateX(${x.toFixed(1)}px)`
    }
    if (seen !== current) {
      current = seen
      onScene(seen)
    }
    // a button in a scene that has gone must not keep the keyboard: the chapter mark takes it over
    if (left) {
      left = false
      marks[seen].focus({ preventScroll: true })
    }
  }

  // ---- keeping up with the hand
  function tick(now) {
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016)
    last = now
    raf = 0
    if (glide) {
      glide.p = clamp(glide.p + dt / glide.time)
      shown = glide.a + (glide.b - glide.a) * inOut(glide.p)
      window.scrollTo(0, shown)
      if (glide.p >= 1) glide = null
    } else if (direct) {
      direct.p = clamp(direct.p + dt / 0.9)
      direct.t = inOut(direct.p)
      if (direct.p >= 1) direct = null
    } else {
      const gap = window.scrollY - shown
      const most = RATE * (HOLD + WIPE) * vh * dt
      const move = reduce.matches ? gap : clamp(gap * (1 - Math.exp(-dt * 18)), -most, most)
      shown = Math.abs(gap) < 0.6 ? window.scrollY : shown + move
    }
    draw()
    if (glide || direct || Math.abs(window.scrollY - shown) > 0.5) ask()
  }
  function ask() {
    if (!raf) {
      if (!glide && !direct) last = performance.now() - 16
      raf = requestAnimationFrame(tick)
    }
  }
  const goTo = (y) => {
    if (reduce.matches) {
      window.scrollTo(0, y)
      return ask()
    }
    glide = { a: shown, b: y, p: 0, time: clamp(Math.abs(y - shown) / (vh * 1.1), 0.35, 1.1) }
    ask()
  }
  const step = (d) => {
    const here = glide ? glide.b : shown
    const list = stops()
    const next = d > 0 ? list.find((y) => y > here + 3) : list.findLast((y) => y < here - 3)
    if (next === undefined || Math.abs(next - here) < 2) return false
    goTo(next)
    return true
  }
  const jump = (i) => {
    const seen = locate(shown)
    const from = seen.t < 0.5 ? seen.i : seen.i + 1
    if (Math.abs(i - from) <= 1 || reduce.matches) return goTo(start[i])
    glide = null
    shown = start[i]
    window.scrollTo(0, shown)
    direct = { from, to: i, p: 0, t: 0 }
    ask()
  }
  const letGo = () => {
    glide = null
  }

  window.addEventListener('scroll', ask, { passive: true })
  window.addEventListener('wheel', letGo, { passive: true })
  window.addEventListener('touchstart', letGo, { passive: true })
  reduce.addEventListener('change', draw)
  const sizes = new ResizeObserver(measure)
  sizes.observe(stage)
  sizes.observe(frame)
  for (const el of roll) if (el) sizes.observe(el)
  shown = window.scrollY
  measure()

  return {
    step,
    jump,
    rest: () => {
      const at = locate(shown)
      const i = at.t < 0.5 ? at.i : at.i + 1
      const y = at.t > 0 ? start[i] : shown
      if (at.t > 0) goTo(y)
      return y
    },
    rewind: () => {
      glide = null
      direct = null
      shown = 0
      window.scrollTo(0, 0)
      draw()
    },
    // from a place on the line in the lower bar to a place on the track
    scrub: (x) => {
      glide = null
      direct = null
      const spans = marks.map((m) => [m.offsetLeft + m.offsetParent.offsetLeft, m.offsetWidth])
      let i = spans.findIndex(([l, w]) => x >= l && x < l + w)
      if (i < 0) i = (x < spans[0][0]) !== rtl ? 0 : n - 1
      const [l, w] = spans[i]
      const p = clamp((x - l) / w)
      window.scrollTo(0, start[i] + (rtl ? 1 - p : p) * (hold[i] + (i < n - 1 ? wipe : 0)))
    },
    stop: () => {
      cancelAnimationFrame(raf)
      sizes.disconnect()
      window.removeEventListener('scroll', ask)
      window.removeEventListener('wheel', letGo)
      window.removeEventListener('touchstart', letGo)
      reduce.removeEventListener('change', draw)
      track.style.height = ''
      for (const el of scenes) {
        el.removeAttribute('data-off')
        for (const k of ['--clip', '--flat', '--ti', '--push', '--side', 'z-index']) el.style.removeProperty(k)
      }
    },
  }
}
