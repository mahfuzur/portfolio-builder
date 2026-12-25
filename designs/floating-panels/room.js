// The room: where each sheet hangs, where the camera is, and how it gets from one to the next.
//
// The camera's place is one number, t. 0 is the doorway, 1 is square in front of the first sheet, 2 the second.
// The page is a tall track with the room stuck to the window, so the wheel, a swipe, the space bar and the
// scroll bar all move t. Everything is worked out as if read left to right and mirrored at the end for right to left.
//
// A sheet in front of the camera sits exactly on the plane where one pixel is one pixel, so its text is sharp.

const GAP = 900 // depth between two sheets
const PAGE_GAP = 560 // depth between a sheet and its "earlier" sheet

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x))
const mix = (a, b, f) => a + (b - a) * f
const smooth = (a, b, x) => {
  const f = clamp((x - a) / (b - a))
  return f * f * (3 - 2 * f)
}
const rad = Math.PI / 180

// turn a point about the upright axis, the way CSS rotateY does
const turn = ([x, y, z], deg) => {
  const c = Math.cos(deg * rad)
  const s = Math.sin(deg * rad)
  return [x * c + z * s, y, z * c - x * s]
}
const minus = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]

const YAW = [-5, 6, -4, 7, -6, 4]
const SIDE = [0, 70, -30, 60, -20, 40]
const LIFT = [0, -10, 12, -6, 10, -4]

// how the room is measured at each width
function measure(W, H) {
  if (W >= 1000) {
    const left = Math.max(72, Math.min(W * 0.07, 150) + Math.max(0, W - 1500) * 0.35)
    return {
      kind: 'desktop', lens: 1650, eye: [W * 0.76, H * 0.19], left, rise: 84, drift: 105, head: Math.min(132, H * 0.15), foot: 84,
      door: { s: 0.8, left: W * 0.085, low: 96 }, seg: 560, title: 30, small: 14, detail: 440,
      width: { about: 720, experience: 660, projects: 800, skills: 390, education: 540, contact: 620 },
      hang: { skills: 200, education: 480, contact: 400 }, rail: 150,
    }
  }
  if (W >= 600) {
    return {
      kind: 'tablet', lens: 1500, eye: [W * 0.66, H * 0.09], left: 40, rise: 74, drift: 60, head: Math.min(210, H * 0.17), foot: 92,
      door: { s: 0.84, left: 44, low: 150 }, seg: H * 0.6, title: 30, small: 15, detail: Math.min(520, W - 200),
      width: { about: W - 140, experience: W - 140, projects: W - 140, skills: 430, education: 520, contact: 600 },
      hang: { skills: 150, education: 30 }, rail: 60,
    }
  }
  const w = Math.round(W * 0.86)
  return {
    kind: 'phone', lens: 1300, eye: [W * 0.66, H * 0.055], left: 8, rise: 58, drift: 34, head: Math.min(112, H * 0.13), foot: 62,
    door: { s: 0.77, left: 16, low: 84 }, seg: H * 0.62, title: 26, small: 13, detail: w - 14,
    width: { about: w, experience: w, projects: w, skills: Math.round(W * 0.74), education: w, contact: w },
    hang: { skills: Math.round(W * 0.1) }, rail: 46,
  }
}

// the same dust every time
function dust(count, depth) {
  let seed = 90210
  const r = () => {
    seed = (seed * 16807) % 2147483647
    return seed / 2147483647
  }
  return Array.from({ length: count }, () => ({
    x: mix(-1300, 1300, r()), y: mix(-900, 700, r()), z: mix(900, -depth - 700, r()), size: mix(0.7, 2.1, r()),
    light: mix(0.2, 0.75, r()), pace: mix(0.05, 0.16, r()), phase: r() * 7,
  }))
}

export function createRoom(root, { sheets, rtl, motes, text, onAt }) {
  const room = root.querySelector('[data-room]')
  const stage = room.parentElement
  const canvas = stage.querySelector('canvas')
  const marker = root.querySelector('[data-marker]')
  const mounts = [...room.querySelectorAll('[data-sheet]')].map((el, i) => ({
    el, sheet: sheets[i], glass: el.querySelector('[data-glass]'), title: el.querySelector('[data-title]'), body: el.querySelector('[data-body]'),
  }))
  const last = mounts.length
  const still = window.matchMedia('(prefers-reduced-motion: reduce)')
  const mouse = window.matchMedia('(hover: hover) and (pointer: fine)')
  const pen = canvas.getContext('2d')
  const dir = rtl ? -1 : 1

  let W = 0, H = 0, m, poses = [], specks = []
  let t = 0, speed = 0, target = 0, flight = null, rest = 0, at = -1
  let intro = 0 // 1 when the visitor has only just come in, 0 once the camera has lifted
  let introRate = 0 // how fast it lifts; more when the visitor is already on the way in
  let introAt = 0
  let frame = 0, before = 0, lastScroll = 0, deaf = 0, fingers = 0, onScreen = true, dirty = true
  const lean = { x: 0, y: 0, tx: 0, ty: 0 }

  const top = () => root.getBoundingClientRect().top + window.scrollY
  const stopAt = (k) => Math.round(top() + k * m.seg)

  // ---- hanging the sheets ----
  function layout() {
    W = stage.clientWidth
    H = stage.clientHeight
    if (!W || !H) return
    m = measure(W, H)
    const tallest = Math.floor(Math.min(H * 0.8, H - m.head - m.foot))
    root.dataset.size = m.kind
    root.style.setProperty('--tallest', `${tallest}px`)
    root.style.setProperty('--track', `${Math.round(last * m.seg + H)}px`)
    const eyeX = rtl ? W - m.eye[0] : m.eye[0]
    room.style.perspective = `${m.lens}px`
    room.style.perspectiveOrigin = `${eyeX}px ${m.eye[1]}px`
    for (const p of mounts) p.el.style.setProperty('--w', `${Math.min(m.width[p.sheet.kind], W - m.rail)}px`)

    let z = 0
    let rise = 0
    mounts.forEach((p, i) => {
      if (i) {
        z += p.sheet.later ? PAGE_GAP : GAP
        rise += p.sheet.later ? m.rise * 0.7 : m.rise
        // the small ones at the far end are hung a little higher, so their titles clear the sheets in front
        if (p.sheet.kind === 'education' && !p.sheet.later) rise += m.rise * 0.45
        if (p.sheet.kind === 'contact') rise += m.rise * 0.5
        // a sheet must be gone by the time the camera stands in front of the next
        mounts[i - 1].gone = Math.max(0.56, 1 - ((p.sheet.later ? PAGE_GAP : GAP) * 0.92) / m.lens)
      }
      p.w = p.glass.offsetWidth
      p.h = p.glass.offsetHeight
      p.yaw = YAW[i % YAW.length]
      const narrow = m.kind === 'phone' ? 0.3 : 1
      p.x = p.w / 2 + SIDE[i % SIDE.length] * narrow + (m.hang[p.sheet.kind] || 0) + (rise / m.rise) * m.drift
      p.el.style.zIndex = last - i
      p.y = LIFT[i % LIFT.length] - rise
      p.z = -z
      // where its corner is on the screen when the camera stands square in front of it
      p.left = Math.round(m.left + (m.hang[p.sheet.kind] || 0) * (m.kind === 'phone' ? 0.5 : 0.6))
      p.top = Math.round(m.head + Math.max(0, H - m.head - m.foot - p.h) * (p.sheet.kind === 'education' ? 0.62 : 0.42))
      // reading a scrollable sheet with the keyboard needs somewhere for the focus to be
      const long = p.body.scrollHeight > p.body.clientHeight + 2
      p.body.toggleAttribute('data-long', long)
      if (long) p.body.tabIndex = 0
      else p.body.removeAttribute('tabindex')

      // the thinner sheet that comes forward from this one
      const dx = m.kind === 'phone' ? 10 : clamp(p.w - (m.kind === 'tablet' ? m.detail - 24 : 44), 0, W - m.rail - 24 - m.detail - p.left)
      const dy = Math.min(H * 0.1, m.kind === 'phone' ? 58 : m.kind === 'tablet' ? 96 : 40)
      p.el.style.setProperty('--dx', `${Math.round(dx)}px`)
      p.el.style.setProperty('--dy', `${Math.round(dy)}px`)
      p.el.style.setProperty('--dw', `${m.detail}px`)
      p.el.style.setProperty('--dh', `${Math.round(H - p.top - dy - (m.kind === 'desktop' ? 20 : m.foot - 4))}px`)
    })

    const pose = (p, s, left, topEdge, yaw) => {
      const v = [(left - m.eye[0]) / s + p.w / 2, (topEdge - m.eye[1]) / s, -m.lens / s]
      return { eye: minus([p.x, p.y, p.z], turn(v, yaw)), yaw, far: m.lens / s }
    }
    const first = mounts[0]
    const d = m.door
    const doorTop = Math.max(H * 0.3, Math.min(H * 0.47, H - d.low - first.h * d.s))
    poses = [pose(first, d.s, d.left, doorTop, 0), ...mounts.map((p) => pose(p, 1, p.left, p.top, p.yaw))]

    const ratio = Math.min(2, window.devicePixelRatio || 1)
    canvas.width = Math.round(W * ratio)
    canvas.height = Math.round(H * ratio)
    pen.setTransform(ratio, 0, 0, ratio, 0, 0)
    if (!specks.length && motes) specks = dust(motes, z)
    dirty = true
    wake()
  }

  // ---- the camera's track ----
  function poseAt(v) {
    const k = Math.min(last - 1, Math.floor(v))
    const f = clamp(v - k)
    const a = poses[k]
    const b = poses[k + 1]
    // forward all the way; sideways and round only once the sheet has been passed
    const side = k === 0 ? smooth(0, 1, f) : smooth(0.22, 1, f)
    return {
      eye: [mix(a.eye[0], b.eye[0], side), mix(a.eye[1], b.eye[1], side), mix(a.eye[2], b.eye[2], f)],
      yaw: mix(a.yaw, b.yaw, side),
      roll: k === 0 ? 0 : Math.sin(Math.PI * f) * 1.7 * (k % 2 ? 1 : -1),
      far: mix(a.far, b.far, f),
    }
  }

  function draw(now) {
    const pose = poseAt(t)
    const settled = Math.abs(t - Math.round(t)) < 0.0005 && !intro
    const front = Math.round(t) - 1
    if (intro) {
      // come in low, then lift
      pose.eye[1] += intro * 300
      pose.eye[2] += intro * 380
      pose.far += intro * 380
    }
    const shown = []
    const eyeX = rtl ? W - m.eye[0] : m.eye[0]

    mounts.forEach((p, i) => {
      const from = minus([p.x, p.y, p.z], pose.eye)
      const c = turn(from, -pose.yaw)
      const depth = -c[2]
      const near = depth / m.lens
      const scale = m.lens / Math.max(1, depth)
      const clear = smooth(p.gone || 0.56, 0.96, near) // dissolves as it reaches the lens
      const far = Math.max(0, depth / pose.far - 1)
      const focus = 1 - clamp(Math.abs(depth / pose.far - 1) / 0.3)

      if (depth < 60 || clear <= 0.002) {
        p.el.style.opacity = 0
        p.el.style.pointerEvents = 'none'
        // kept where it can be focused, out of the way of everything else
        p.el.style.transform = `translate3d(${rtl ? W - p.left - p.w : p.left}px, ${p.top}px, 0)`
        return
      }
      p.el.style.opacity = ''
      p.el.style.pointerEvents = clear > 0.5 ? 'auto' : 'none'

      if (settled && i === front) {
        p.el.style.transform = `translate3d(${rtl ? W - p.left - p.w : p.left}px, ${p.top}px, 0)`
      } else {
        const px = (-lean.x * 26 * (depth - pose.far)) / pose.far
        const py = (-lean.y * 14 * (depth - pose.far)) / pose.far
        p.el.style.transform =
          `translate3d(${eyeX + px}px, ${m.eye[1] + py}px, ${m.lens}px) rotateZ(${dir * pose.roll}deg) rotateY(${-dir * pose.yaw}deg) ` +
          `translate3d(${dir * from[0]}px, ${from[1]}px, ${from[2]}px) rotateY(${dir * p.yaw}deg) translateX(${-p.w / 2}px)`
      }

      const st = p.el.style
      st.setProperty('--clear', clear.toFixed(3))
      st.setProperty('--tint', (0.6 + focus * (0.25 + 0.07 * clamp(t))).toFixed(3))
      st.setProperty('--ink', (clear * (1 - 0.85 * clamp(far / 0.44))).toFixed(3))
      st.setProperty('--edge', (clear * mix(1, 0.55, clamp(far / 1.6)) * (i === 0 ? 1 - smooth(0, 0.42, intro) : 1 - intro * 0.55)).toFixed(3))
      st.setProperty('--hair', `${clamp(1 / scale, 1, 5).toFixed(2)}px`)
      const blur = far < 0.12 ? 0 : far < 0.8 ? 1 : 2
      if (p.blur !== blur) p.el.dataset.far = p.blur = blur

      // titles never shrink below a size that can be read, and hide where a nearer sheet would cover them
      const x = m.eye[0] + c[0] * scale - (p.w / 2) * scale
      const y = m.eye[1] + c[1] * scale
      const grow = Math.max(1, m.small / (m.title * scale))
      if (p.title) {
        const high = m.title * grow * scale
        const wide = (p.titleWidth ||= p.title.firstElementChild?.offsetWidth || p.title.offsetWidth) * grow * scale
        let space = Infinity
        for (const n of shown) if (n.x < x + wide + 20 * scale && n.x + n.w > x) space = Math.min(space, n.y - y)
        // and one that would be cut by the top of the window is left out, not shown in half
        const seen = i === front || focus > 0.6 ? 1 : mix(0.1, 1, smooth(high * 0.95, high * 1.2, space)) * smooth(-5, 1, y)
        const inset = Math.max(0, m.title - 5 / scale) * clamp(far / 0.3) * 0.8
        p.title.style.transform = grow > 1 || inset ? `translateY(${-inset}px) scale(${grow})` : ''
        p.title.style.opacity = (clear * seen * mix(1, 0.72, clamp(far / 1.8))).toFixed(3)
      }
      if (clear > 0.4) shown.push({ x, y, w: p.w * scale })
    })

    if (marker) marker.style.setProperty('--t', t.toFixed(4))
    if (motes && !still.matches) drift(pose, now, eyeX)
    else if (dirty) pen.clearRect(0, 0, W, H)
    dirty = false
  }

  function drift(pose, now, eyeX) {
    pen.clearRect(0, 0, W, H)
    pen.fillStyle = text
    const s = now / 1000
    for (const q of specks) {
      const p = [
        q.x + Math.sin(s * q.pace + q.phase) * 46,
        q.y + Math.cos(s * q.pace * 0.8 + q.phase) * 34,
        q.z,
      ]
      const c = turn(minus(p, pose.eye), -pose.yaw)
      const depth = -c[2]
      if (depth < 260) continue
      const scale = m.lens / depth
      const x = eyeX + dir * c[0] * scale - lean.x * 26 * (1 - pose.far / depth)
      const y = m.eye[1] + c[1] * scale
      if (x < -4 || x > W + 4 || y < -4 || y > H + 4) continue
      pen.globalAlpha = q.light * smooth(260, 900, depth) * clamp(1.3 - depth / 6000, 0.25, 1) * (1 - intro)
      pen.beginPath()
      pen.arc(x, y, Math.min(2.4, q.size * scale), 0, 7)
      pen.fill()
    }
    pen.globalAlpha = 1
  }

  // ---- time ----
  function step(now) {
    frame = 0
    if (!onScreen || document.hidden || !m) return
    const dt = Math.min(0.05, (now - (before || now)) / 1000)
    const wasIdle = !before
    let busy = false

    if (introRate) {
      introAt += (dt * introRate) / 2.2
      intro = introAt >= 1 ? 0 : (1 - clamp(introAt)) ** 3
      if (!intro) introRate = 0
      busy = true
    }
    if (flight) {
      const f = clamp((now - flight.start) / flight.time)
      const e = f < 0.5 ? 4 * f ** 3 : 1 - (2 - 2 * f) ** 3 / 2
      t = mix(flight.from, flight.to, e)
      speed = 0
      if (f >= 1) flight = null
      busy = true
    } else if (t !== target && !still.matches) {
      // a spring with no bounce: starts gently, stops gently
      speed += (42 * (target - t) - 13 * speed) * (dt || 0.016)
      t = clamp(t + speed * (dt || 0.016), 0, last)
      if (Math.abs(target - t) < 0.002 && Math.abs(speed) < 0.02) {
        t = target
        speed = 0
      }
      busy = true
    }
    if (Math.abs(lean.tx - lean.x) + Math.abs(lean.ty - lean.y) > 0.002) {
      lean.x += (lean.tx - lean.x) * 0.07
      lean.y += (lean.ty - lean.y) * 0.07
      busy = true
    }

    settle(now)
    const k = Math.round(flight ? flight.to : target)
    if (k !== at) {
      at = k
      onAt(k)
    }
    root.toggleAttribute('data-moving', busy)
    // dust alone needs no more than thirty pictures a second
    const skip = !busy && !dirty && !wasIdle && now - before < 30
    if (!skip) {
      draw(now)
      before = now
    }
    if (busy || fingers || Math.abs(stopAt(rest) - window.scrollY) > 1.5 || (motes && !still.matches)) wake()
    else before = 0
  }
  const wake = () => {
    if (!frame) frame = requestAnimationFrame(step)
  }

  // Left between two stops, the camera goes on the way it was going. The page is quietly moved to match.
  function settle(now) {
    if (flight || fingers || now - lastScroll < 150) return
    const u = (window.scrollY - top()) / m.seg
    const d = u - rest
    if (Math.abs(d) * m.seg < 1.5) return
    const to = clamp(Math.abs(d) < 0.09 ? rest : d > 0 ? Math.ceil(u - 0.09) : Math.floor(u + 0.09), 0, last)
    park(to)
    if (still.matches) to !== target && cut(to)
    else target = to
  }
  function park(k) {
    rest = k
    deaf = performance.now() + 90
    window.scrollTo({ top: stopAt(k), behavior: 'instant' })
  }

  function onScroll() {
    wake()
    const now = performance.now()
    if (now < deaf || !m) return
    lastScroll = now
    const u = clamp((window.scrollY - top()) / m.seg, 0, last)
    const k = Math.floor(u)
    // a soft stop: near a sheet the wheel moves the page but hardly the camera
    const v = k + clamp((u - k - 0.1) / 0.8)
    if (still.matches) {
      const near = Math.round(v)
      if (near !== target) cut(near)
      return
    }
    flight = null
    skipIntro()
    target = v
  }

  let fade
  function cut(k) {
    target = k
    fade?.cancel()
    const out = room.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 110, fill: 'forwards' })
    fade = out
    out.onfinish = () => {
      t = target
      dirty = true
      wake()
      fade = room.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 240 })
      out.cancel()
    }
    wake()
  }

  function skipIntro() {
    if (introRate) introRate = 3.5
  }

  function go(k, now) {
    if (!m) return
    k = clamp(k, 0, last)
    skipIntro()
    park(k)
    if (now) {
      flight = null
      t = target = k
      dirty = true
    } else if (still.matches) {
      if (k !== target) cut(k)
    } else if (Math.abs(k - t) > 0.001) {
      if (!flight || flight.to !== k) flight = { from: t, to: k, start: performance.now(), time: Math.min(2600, 850 + 330 * Math.abs(k - t)) }
      target = k
    }
    wake()
  }

  // ---- other ways to move ----
  const nudge = (by) => window.scrollBy({ top: by, behavior: 'instant' })
  // a trackpad pinch arrives as a wheel with ctrl held
  const onWheel = (e) => {
    if (!e.ctrlKey) return
    e.preventDefault()
    nudge(clamp(-e.deltaY * 7, -260, 260))
  }
  let spread = 0
  const gap = (e) => Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY)
  const onTouch = (e) => {
    fingers = e.touches.length
    lastScroll = performance.now()
    if (fingers === 2) {
      if (e.type === 'touchmove') {
        if (e.cancelable) e.preventDefault()
        const g = gap(e)
        if (spread && g) nudge(Math.log(g / spread) * m.seg * 1.5)
        spread = g
      } else spread = gap(e)
    } else spread = 0
    wake()
  }
  const onPointer = (e) => {
    if (!mouse.matches || still.matches) return
    const r = stage.getBoundingClientRect()
    lean.tx = ((e.clientX - r.left) / W - 0.5) * 2
    lean.ty = ((e.clientY - r.top) / H - 0.5) * 2
    wake()
  }
  const onLeave = () => {
    lean.tx = lean.ty = 0
    wake()
  }
  const onVisible = () => {
    before = 0
    wake()
  }

  // ---- start ----
  layout()
  root.dataset.live = ''
  layout()
  const sizes = new ResizeObserver(() => {
    const k = Math.round(target)
    mounts.forEach((p) => (p.titleWidth = 0))
    layout()
    if (!flight && rest === k) park(k)
  })
  sizes.observe(stage)
  mounts.forEach((p) => sizes.observe(p.glass))
  const seen = new IntersectionObserver(([e]) => {
    onScreen = e.isIntersecting
    if (onScreen) onVisible()
  })
  seen.observe(stage)
  const onMotion = () => {
    flight = null
    intro = introRate = 0
    t = target = Math.round(target)
    lean.x = lean.y = lean.tx = lean.ty = 0
    dirty = true
    wake()
  }

  window.addEventListener('scroll', onScroll, { passive: true })
  stage.addEventListener('wheel', onWheel, { passive: false })
  for (const n of ['touchstart', 'touchmove', 'touchend', 'touchcancel']) stage.addEventListener(n, onTouch, { passive: false })
  stage.addEventListener('pointermove', onPointer)
  stage.addEventListener('pointerleave', onLeave)
  document.addEventListener('visibilitychange', onVisible)
  still.addEventListener('change', onMotion)

  // an address with a sheet in it opens at that sheet; a page that was scrolled opens where it was
  const named = sheets.findIndex((x) => x.id && `#${x.id}` === decodeURIComponent(window.location.hash))
  const kept = clamp(Math.round((window.scrollY - top()) / m.seg), 0, last)
  if (named >= 0 && window.location.hash) go(named + 1, true)
  else if (kept) go(kept, true)
  else if (!still.matches) {
    intro = 1
    introRate = 1
    introAt = -0.12
  }
  wake()

  return {
    go: (k) => go(k),
    by: (n) => go(Math.round(flight ? flight.to : target) + n),
    get at() {
      return Math.round(flight ? flight.to : target)
    },
    destroy() {
      cancelAnimationFrame(frame)
      frame = -1
      fade?.cancel()
      sizes.disconnect()
      seen.disconnect()
      window.removeEventListener('scroll', onScroll)
      stage.removeEventListener('wheel', onWheel)
      for (const n of ['touchstart', 'touchmove', 'touchend', 'touchcancel']) stage.removeEventListener(n, onTouch)
      stage.removeEventListener('pointermove', onPointer)
      stage.removeEventListener('pointerleave', onLeave)
      document.removeEventListener('visibilitychange', onVisible)
      still.removeEventListener('change', onMotion)
      delete root.dataset.live
      for (const p of mounts) p.el.removeAttribute('style')
      root.removeAttribute('data-moving')
    },
  }
}
