// The drive: scroll in, camera out. It stands the page's own boards beside the road, moves them with the
// same camera as the drawing, and hides the part of a board that is still behind a crest.
import * as THREE from 'three'
import { createScene } from './scene'
import { dropLettering, lettering, rowsFor } from './lettering'
import { CENTRED, NEAR, bandOf, clamp, groundAt, legOf, linger, mix, planScroll, planStops, skyline, smooth, viewOf, widthOf } from './road'

const beamOf = (kind) => (kind === 'phone' ? 16 : 30) // the braced beam of a gantry, in pixels
const NAME_AT = 36 // the name hangs this far down the road
const OPENING = 2900
const RUNG = [1, 0.8, 0.62, 0.5] // drawing sizes to fall back on when a computer is slow
const hash = (text) => [...text].reduce((h, c) => (Math.imul(h, 31) + c.codePointAt(0)) >>> 0, 7)

export function startDrive({ root, stage, canvas, model, onReady, onLost, onHere }) {
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const $ = (q) => stage.querySelector(q)
  const nameEl = $('[data-name]')
  const lineEl = $('[data-line]')
  const boardEls = [...stage.querySelectorAll('[data-board]')]
  const titles = model.sections.map((s) => s.title)

  let scene = null
  let view = null
  let stops = []
  let crests = []
  let at = [0]
  let cards = []
  let suns = []
  let name = { x: 0, y: 12 }
  let dead = false
  let frame = 0
  let here = -2
  let pos = window.scrollY
  let last = 0
  let began = 0
  let opening = model.opening && !calm && window.scrollY < 40 && !window.location.hash
  let still = 0
  let slow = 0
  let rung = 0
  let tween = null
  let blink = 0
  const faceFont = getComputedStyle(nameEl).fontFamily

  /* ---------- the plan ---------- */

  // the world point seen at (sx, sy) on the screen, `depth` away from a resting camera
  const seen = (stop, sx, sy, depth) => {
    const { W, H, f, eye } = view
    const x = ((sx - W / 2) / f) * depth
    const y = ((stop.level * H - sy) / f) * depth
    const c = Math.cos(stop.yaw)
    const s = Math.sin(stop.yaw)
    return { x: stop.x + x * c + depth * s, y: groundAt(crests, stop.d) + eye + y, z: -stop.d + x * s - depth * c }
  }

  function layout() {
    const W = stage.clientWidth
    const H = stage.clientHeight
    view = viewOf(W, H)
    ;({ stops, crests } = planStops(model, view))
    at = planScroll(stops, H, calm)
    root.style.height = `${at[at.length - 1] + H}px`
    const { kind, f } = view
    const plan = { crests, road: kind === 'wide' ? 2.2 : kind === 'tall' ? 1.7 : 2.4, letters: [], lines: [], faces: [], monuments: [], pools: [] }

    /* the name, in the sky over the road */
    const text = model.name.toLocaleUpperCase()
    const fit = rowsFor(text, faceFont, {
      width: W * (kind === 'wide' ? 0.8 : 0.84),
      height: H * { wide: 0.17, tall: 0.165, phone: 0.12 }[kind],
      least: kind === 'wide' ? 74 : kind === 'tall' ? 84 : 58,
      most: kind === 'phone' ? 4 : 2,
    })
    const big = lettering(fit.rows, faceFont, kind === 'phone' ? 1400 : 2048)
    const tallPx = (big.h - big.pad * 2) * fit.em
    lineEl.style.cssText = `width:${Math.round(Math.min(W * (kind === 'wide' ? 0.8 : 0.86), 1080))}px`
    const lineH = lineEl.offsetHeight
    const roof = kind === 'phone' ? 78 : kind === 'tall' ? H * 0.09 : Math.max(64, H * 0.105)
    const middle = roof + tallPx / 2
    const spot = seen(stops[0], W / 2, middle, NAME_AT)
    const u0 = NAME_AT / f
    name = { x: spot.x + big.gap[0] * fit.em * u0, y: spot.y + big.gap[1] * fit.em * u0 }
    plan.letters.push({ text: big, x: spot.x, y: spot.y, z: spot.z, px: fit.em, em: fit.em * u0, depth: fit.em * u0 * 0.5, stars: true, halo: 1.15, rest: NAME_AT })

    cards = []
    const add = (el, stop, w, h, sx, sy, depth, lean, more) => {
      const p = seen(stop, sx, sy, depth)
      const unit = depth / f
      const turn = -stop.yaw - lean
      const m = new THREE.Matrix4()
        .makeTranslation(p.x, p.y, p.z)
        .multiply(new THREE.Matrix4().makeRotationY(turn))
        .multiply(new THREE.Matrix4().makeScale(unit, -unit, unit))
        .multiply(new THREE.Matrix4().makeTranslation(-w / 2, -h / 2, 0))
      const card = { el, m, d: -p.z, foot: p.y - (h / 2) * unit, unit, h, w, x: p.x, depth, stop, ...more }
      cards.push(card)
      return card
    }
    // a point on a card, in the world: x and y in its own pixels from the top left, z in metres towards the reader
    const on = (card, x, y, z = 0) => new THREE.Vector3(x, y, z / card.unit).applyMatrix4(card.m).toArray()
    const down = ([x, , z]) => [x, groundAt(crests, -z), z]

    if (lineEl.textContent) add(lineEl, stops[0], lineEl.offsetWidth, lineH, W / 2, roof + tallPx + (kind === 'phone' ? 26 : 30) + lineH / 2, NAME_AT, 0, { line: true, ahead: true, index: 0 })

    /* the boards */
    stops.forEach((stop, i) => {
      if (!i) return
      const item = model.sections[stop.section].items[stop.item]
      const el = boardEls[i - 1]
      const alone = model.sections[stop.section].items.length === 1
      const w = widthOf(view, item.kind === 'list' && !stop.side ? 'list' : item.kind, alone)
      const [y0, y1, sit] = bandOf(view, item.kind)
      const room = Math.round((y1 - y0) * H)
      el.style.cssText = `width:${w}px;max-height:${room}px`
      delete el.dataset.over
      const body = el.querySelector('[data-body]')
      if (body && body.scrollHeight > body.clientHeight + 3) el.dataset.over = ''
      const h = el.offsetHeight
      const margin = kind === 'tall' ? 34 : Math.max(40, W * 0.055)
      const sx = stop.side ? W / 2 + stop.side * (W / 2 - margin - w / 2) : W / 2
      const sy = y0 * H + (room - h) * sit + h / 2
      const card = add(el, stop, w, h, sx, sy, NEAR, stop.side * 0.075, { index: i, middle: !stop.side, ahead: item.kind === 'skill' })
      const gold = item.kind === 'contact'

      if (item.kind === 'school') {
        // a milestone: a squat block with its corners cut, on a step
        const low = h + (card.foot - groundAt(crests, card.d)) / card.unit
        const block = (rim, z0, z1, ink, w = 0.028) => {
          const near = rim.map(([x, y]) => on(card, x, y, z0))
          const far = rim.map(([x, y]) => on(card, x, y, z1))
          near.forEach((p, k) => {
            const n = (k + 1) % near.length
            plan.lines.push({ a: p, b: near[n], w, ink }, { a: far[k], b: far[n], w: w * 0.7, ink, light: 0.5 }, { a: p, b: far[k], w: w * 0.7, ink, light: 0.7 })
            plan.faces.push({ a: p, b: near[n], c: far[n], shade: 0.5 }, { a: p, b: far[n], c: far[k], shade: 0.5 })
            if (k > 0 && k < near.length - 1) plan.faces.push({ a: near[0], b: p, c: near[n], shade: 0.16 }, { a: far[0], b: far[k], c: far[n], shade: 0.05 })
          })
        }
        const o = kind === 'phone' ? 7 : 11
        const cut = 24
        const step = Math.min(34, (low - h) * 0.55)
        block([[cut - o, -o], [w - cut + o, -o], [w + o, cut - o], [w + o, low - step], [-o, low - step], [-o, cut - o]], -0.05, -1.5, 'cyan')
        block([[-o - 20, low - step], [w + o + 20, low - step], [w + o + 20, low], [-o - 20, low]], 0.35, -1.9, 'pink')
        plan.pools.push({ x: card.x, d: card.d - 0.6, w: w * card.unit * 2, h: 7, ink: 'cyan', power: 0.3 })
      } else if (item.kind === 'skill' || gold || (item.kind === 'list' && !stop.side && kind !== 'phone')) {
        // a gantry across the road: two legs and a braced beam the sign hangs from
        const out = kind === 'phone' ? 7 : 34
        const ink = gold ? 'gold' : 'cyan'
        const beam = beamOf(kind)
        for (const z of [0, -0.7]) {
          const light = z ? 0.45 : 1
          for (const x of [-out, w + out]) plan.lines.push({ a: on(card, x, -beam, z), b: down(on(card, x, h, z)), w: 0.034, ink, light })
          for (const y of [-beam, -6]) plan.lines.push({ a: on(card, -out, y, z), b: on(card, w + out, y, z), w: 0.035, ink, light })
          const n = Math.max(6, Math.round(w / 46))
          for (let k = 0; k < n; k++) {
            const x = (j) => -out + ((w + out * 2) * j) / n
            plan.lines.push({ a: on(card, x(k), k % 2 ? -6 : -beam, z), b: on(card, x(k + 1), k % 2 ? -beam : -6, z), w: 0.018, ink: gold ? 'pink' : 'violet', light })
          }
        }
        plan.pools.push({ x: 0, d: card.d - 1, w: gold ? 17 : 13, h: gold ? 13 : 7, ink: gold ? 'gold' : 'cyan', power: gold ? 0.5 : 0.22 })
      } else {
        // two posts
        const inset = 26
        for (const x of [inset, w - inset]) {
          const top = on(card, x, h, 0)
          plan.lines.push({ a: top, b: down(top), w: 0.026, ink: 'pink' })
        }
        plan.pools.push({ x: card.x, d: card.d - 0.6, w: w * card.unit * 1.6, h: 5.5, ink: 'pink', power: 0.34 })
      }

      if (item.kind === 'project') {
        const seed = hash(item.title + stop.item)
        const side = kind === 'wide' ? -stop.side : stop.lean
        const x = side * { wide: 11.2, tall: 7.6, phone: 0 }[kind]
        const d = stop.d + 30
        plan.monuments.push({ shape: stop.item, vary: ((seed % 100) / 100) * 1.4 - 0.7, x, d, size: { wide: 1, tall: 1.32, phone: 1.52 }[kind], turn: -side * 0.42 + ((seed >> 7) % 40) / 200, flip: stop.item % 2 === 1 })
        plan.pools.push({ x, d, w: 17, h: 17, ink: stop.item % 2 ? 'pink' : 'cyan', power: 0.3 })
      }

      /* the first board of a horizon has the heading with it */
      if (stop.item === 0) {
        const t = lettering([titles[stop.section].toLocaleUpperCase()], faceFont, 1100)
        const beside = kind === 'wide' && stop.side
        const onBeam = CENTRED[item.kind]
        const budget = beside ? W * 0.41 : Math.min(W - 44, 760)
        const em = Math.min({ wide: beside ? H * 0.108 : H * 0.088, tall: 88, phone: 54 }[kind], budget / (t.w - t.pad * 2))
        const depth = beside ? 21 : onBeam ? NEAR : NEAR + 1.5
        const hx = beside ? W / 2 - stop.side * W * 0.235 : W / 2
        const hy = onBeam ? y0 * H - beamOf(kind) - 5 - em * 0.41 : H * { wide: 0.19, tall: 0.125, phone: 0.137 }[kind]
        const p = seen(stop, hx, hy, depth)
        const u = depth / f
        const half = ((t.w - t.pad * 2) / 2) * em * u
        const foot = p.y - (t.face / 2) * em * u
        const turn = -stop.yaw * 0.6
        plan.letters.push({ text: t, x: p.x, y: p.y, z: p.z, turn, px: em, em: em * u, depth: em * u * 0.42, halo: 0.85, rest: depth, phase: stop.section * 0.17 })
        if (!onBeam) {
          const y = foot - 0.13 * em * u
          const end = (s) => [p.x + Math.cos(turn) * half * s, y, p.z - Math.sin(turn) * half * s - 0.1]
          const bar = [end(-1.04), end(1.04)]
          for (const s of [-0.86, 0.86]) {
            // a leg never stands on the road; the bar reaches out to it instead
            const leg = end(s)
            const clear = plan.road + (kind === 'phone' ? 0.5 : 1)
            const side = Math.sign(p.x + s * half * 0.5) || 1
            if (leg[0] * side < clear) leg[0] = side * clear
            const tip = s < 0 ? 0 : 1
            if (s < 0 ? leg[0] < bar[0][0] : leg[0] > bar[1][0]) bar[tip] = [leg[0], y, leg[2]]
            plan.lines.push({ a: leg, b: down(leg), w: 0.03, ink: 'pink', light: 0.7 })
          }
          plan.lines.push({ a: bar[0], b: bar[1], w: 0.04, ink: 'pink' })
          plan.pools.push({ x: p.x, d: -p.z - 1, w: half * 3, h: 7, ink: 'pink', power: 0.3 })
        }
      }
    })

    /* the evening: how high the sun stands over the skyline seen from each stop */
    const n = model.sections.length
    const early = n && model.sections[0].id === 'about'
    const lastHour = early ? n - 1 : n
    suns = stops.map((stop) => {
      const step = stop.section < 0 ? 0 : early ? stop.section : stop.section + 1
      const hour = !lastHour ? 0.1 : model.evening ? step / lastHour : 0.12
      const ridge = Math.max(0, skyline(crests, stop.d, groundAt(crests, stop.d) + view.eye, 3, 420))
      const over = hour >= 1 ? -1.75 : (stop.section < 0 ? 0.1 : 0.04) - 0.98 * hour
      return { hour, y: Math.atan(ridge) + over * view.sun }
    })
    if (stops.length === 1) suns.push(suns[0])

    scene.build(plan)
    scene.size(W, H, f, ratio())
    stage.dataset.kind = kind
  }
  const ratio = () => {
    const dpr = window.devicePixelRatio || 1
    // half resolution on a phone; elsewhere as sharp as the computer can keep up with
    return (view.kind === 'phone' ? Math.max(1, dpr * 0.5) : Math.min(dpr, 1.75)) * RUNG[rung]
  }

  /* ---------- one moment of the drive ---------- */
  function poseAt(y) {
    if (stops.length === 1) return { ...stops[0], roll: 0, sun: suns[0], near: 0, moving: 0 }
    const { i, u } = legOf(at, y)
    const s = linger(u)
    const a = stops[i]
    const b = stops[i + 1]
    const far = b.d - a.d > 60
    const yaw = far ? a.yaw * (1 - smooth(0, 0.3, s)) + b.yaw * smooth(0.72, 1, s) : mix(a.yaw, b.yaw, smooth(0, 1, s))
    const roll = view.kind === 'phone' ? 0 : -(b.yaw - a.yaw) * 0.22 * Math.sin(Math.PI * s) * (far ? 0.6 : 1)
    const sa = suns[i]
    const sb = suns[i + 1]
    return {
      d: mix(a.d, b.d, s),
      x: far ? a.x * (1 - smooth(0, 0.3, s)) + b.x * smooth(0.72, 1, s) : mix(a.x, b.x, smooth(0, 1, s)),
      yaw,
      roll,
      level: mix(a.level, b.level, smooth(0.25, 0.9, s)),
      sun: { hour: mix(sa.hour, sb.hour, s), y: mix(sa.y, sb.y, s) },
      near: u < 0.5 ? i : i + 1,
    }
  }

  const S = new THREE.Matrix4()
  const M = new THREE.Matrix4()
  const PV = new THREE.Matrix4()

  function render(now) {
    const p = poseAt(pos)
    const ground = groundAt(crests, p.d)
    let y = view.eye + (1.5 * ground) / 8
    let d = p.d
    let show = 1
    let x = p.x
    if (opening) {
      // low on the grid beyond the name, up through its letters, and back until they hang in the sky
      const t = clamp((now - began) / OPENING)
      const e = t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2
      d = p.d + 52 * (1 - e)
      const rise = d > NAME_AT ? smooth(52, NAME_AT, d) : smooth(0, NAME_AT, d)
      y = d > NAME_AT ? mix(0.5, name.y, rise) : mix(y, name.y, rise)
      x = name.x * rise
      show = smooth(0.8, 1, t)
      if (t >= 1) opening = false
    }
    const eyeY = ground + y
    scene.draw({
      x, y, d, yaw: p.yaw, roll: p.roll, level: p.level, ground, view,
      sunY: p.sun.y, sunR: view.sun, hour: p.sun.hour, cut: clamp(p.sun.hour * 1.05), time: calm ? 0 : (now % 3.6e6) / 1000,
    })

    S.set(view.W / 2, 0, 0, view.W / 2, 0, -view.H / 2, 0, view.H / 2, 0, 0, 1, 0, 0, 0, 0, 1)
    PV.multiplyMatrices(scene.camera.projectionMatrix, scene.camera.matrixWorldInverse)
    PV.premultiply(S)
    for (const c of cards) {
      const away = c.d - d
      let o = 0
      let hidden = 0
      if (away > 1.2 && away < 330) {
        const far = view.kind === 'phone' && !c.ahead ? 1 - smooth(c.depth * 1.3, c.depth * 1.95, away) : 1 - smooth(62, 108, away)
        const close = c.line ? smooth(8, 24, away) : c.middle ? smooth(c.depth * 0.42, c.depth * 0.74, away) : smooth(2.2, 5.5, away)
        o = far * close * show
        if (o > 0.01 && away > 8) {
          const slope = skyline(crests, d, eyeY, 2, away - 0.5)
          hidden = (eyeY + slope * away - c.foot) / c.unit
          if (hidden >= c.h) o = 0
        }
      }
      const st = c.el.style
      if (o <= 0.01) {
        if (c.on !== false) {
          st.opacity = '0'
          st.pointerEvents = 'none'
          st.transform = 'none'
          c.on = false
        }
        continue
      }
      c.on = true
      M.multiplyMatrices(PV, c.m)
      st.transform = `matrix3d(${M.elements.map((n) => n.toFixed(9)).join(',')})`
      st.opacity = o.toFixed(3)
      st.zIndex = String(1000 - Math.round(away))
      st.pointerEvents = o > 0.35 ? 'auto' : 'none'
      st.clipPath = hidden > 0 ? `inset(-60px -60px ${hidden.toFixed(1)}px -60px)` : ''
    }
    if (p.near !== here) {
      here = p.near
      boardEls.forEach((el, i) => el.toggleAttribute('data-here', i === here - 1))
      onHere(stops[here].section, here === 0)
    }
  }

  /* ---------- time ---------- */
  function tick(now) {
    frame = 0
    if (dead || document.hidden) return
    const dt = Math.min(0.25, (now - last) / 1000 || 0.016)
    if (tween) {
      const t = clamp((now - tween.t) / tween.ms)
      const e = t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2
      window.scrollTo({ top: mix(tween.from, tween.to, e), behavior: 'instant' })
      if (t >= 1) tween = null
    }
    const goal = window.scrollY
    if (opening && Math.abs(goal) > 30) opening = false
    const gap = goal - pos
    pos = Math.abs(gap) < 0.3 ? goal : pos + gap * (1 - Math.exp(-dt * 7.5))
    const moving = gap !== 0 || tween || opening
    still = moving ? 0 : still + dt
    // at rest only the slats and the stars move, so half the frames do; after a minute nothing does
    if (moving || !last || now - last > 30) {
      if (moving && last && dt < 0.25) {
        slow = slow * 0.93 + dt * 0.07
        if (slow > 0.034 && rung < RUNG.length - 1) {
          rung++
          slow = 0.02
          scene.size(view.W, view.H, view.f, ratio())
        }
      }
      last = now
      render(now)
    }
    if (still < 60) wake()
  }
  const wake = () => {
    if (!frame && !dead && scene && !calm) frame = requestAnimationFrame(tick)
  }
  // with reduced motion the camera stands still at each stop, and one picture fades to the next
  const settle = () => {
    const { i, u } = legOf(at, window.scrollY)
    const to = stops.length === 1 ? 0 : u < 0.5 ? i : i + 1
    if (pos === at[to] && here === to) return
    const first = here < 0
    pos = at[to]
    clearTimeout(blink)
    if (first) return render(0)
    stage.dataset.blink = ''
    blink = setTimeout(() => {
      if (dead) return
      render(0)
      delete stage.dataset.blink
    }, 170)
  }
  const onScroll = () => {
    still = 0
    if (calm) settle()
    else wake()
  }

  /* ---------- hands on the wheel ---------- */
  const go = (stop, quick) => {
    const to = at[clamp(stop, 0, stops.length - 1)]
    opening = false
    if (calm || quick) {
      tween = null
      window.scrollTo({ top: to, behavior: 'instant' })
      if (!calm) pos = to
      onScroll()
    } else {
      const from = window.scrollY
      tween = { from, to, t: performance.now(), ms: clamp(700 + Math.abs(to - from) * 0.42, 700, 3200) }
    }
    still = 0
    wake()
  }
  const current = () => {
    const { i, u } = legOf(at, tween ? tween.to : window.scrollY)
    return stops.length === 1 ? 0 : u < 0.5 ? i : i + 1
  }
  const goSection = (id, quick) => {
    const k = model.sections.findIndex((s) => s.id === id)
    if (id === 'top') return go(0, quick), true
    if (k < 0) return false
    go(stops.findIndex((s) => s.section === k), quick)
    return true
  }
  const onKey = (e) => {
    if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || document.querySelector('dialog[open]')) return
    const on = e.target instanceof Element && e.target.closest('a, button, input, textarea, select')
    let to = null
    if (['ArrowDown', 'ArrowRight', 'PageDown'].includes(e.key) || (e.key === ' ' && !e.shiftKey && !on)) to = current() + 1
    else if (['ArrowUp', 'ArrowLeft', 'PageUp'].includes(e.key) || (e.key === ' ' && e.shiftKey && !on)) to = current() - 1
    else if (e.key === 'Home') to = 0
    else if (e.key === 'End') to = stops.length - 1
    if (to === null) return
    e.preventDefault()
    go(to)
  }
  const letGo = () => (tween = null)
  const cardOf = (target) => cards.find((c) => c.el.contains(target))
  const onFocus = (e) => {
    const c = cardOf(e.target)
    if (c && current() !== c.index && e.target.matches(':focus-visible')) go(c.index)
  }
  // a board further down the road is also a way to get there
  const onClick = (e) => {
    const c = cardOf(e.target)
    if (!c || current() === c.index || !window.getSelection()?.isCollapsed) return
    if (!e.target.closest('a, button')) go(c.index)
  }
  const onHash = () => goSection(decodeURIComponent(window.location.hash.slice(1)))
  const onLostContext = (e) => {
    e.preventDefault()
    onLost()
  }

  let sized = 0
  let waiting = 0
  const onResize = () => {
    clearTimeout(waiting)
    waiting = setTimeout(() => {
      const id = `${stage.clientWidth}x${stage.clientHeight}`
      if (dead || !scene || id === sized) return
      sized = id
      const stop = here > 0 ? here : 0
      layout()
      const back = at[stop]
      window.scrollTo({ top: back, behavior: 'instant' })
      pos = back
      last = 0
      here = -2
      if (calm) settle()
      else wake()
    }, 140)
  }
  const watcher = new ResizeObserver(onResize)

  const ready = async () => {
    const text = model.name.toLocaleUpperCase() + titles.join('').toLocaleUpperCase()
    const fonts = document.fonts
    await Promise.race([
      Promise.all([fonts.load(`40px ${faceFont}`, text), fonts.load(`40px ${getComputedStyle(lineEl).fontFamily}`, lineEl.textContent || 'a'), fonts.ready]).catch(() => {}),
      new Promise((r) => setTimeout(r, 3500)),
    ])
    if (dead) return
    scene = createScene(canvas, model.colors)
    canvas.addEventListener('webglcontextlost', onLostContext)
    layout()
    sized = `${stage.clientWidth}x${stage.clientHeight}`
    watcher.observe(stage)
    const wanted = decodeURIComponent(window.location.hash.slice(1))
    if (wanted) goSection(wanted, true)
    pos = window.scrollY
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('keydown', onKey)
    window.addEventListener('hashchange', onHash)
    window.addEventListener('wheel', letGo, { passive: true })
    window.addEventListener('touchstart', letGo, { passive: true })
    document.addEventListener('visibilitychange', wake)
    stage.addEventListener('focusin', onFocus)
    stage.addEventListener('click', onClick)
    // the first picture is made before it is shown, and only then does the opening's clock start
    began = performance.now()
    render(began)
    began = performance.now()
    onReady()
    if (!calm) wake()
  }
  ready().catch((e) => {
    if (dead) return
    console.warn('The road could not be drawn:', e)
    onLost()
  })

  return {
    goSection,
    stop() {
      dead = true
      cancelAnimationFrame(frame)
      clearTimeout(blink)
      clearTimeout(waiting)
      watcher.disconnect()
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('hashchange', onHash)
      window.removeEventListener('wheel', letGo)
      window.removeEventListener('touchstart', letGo)
      document.removeEventListener('visibilitychange', wake)
      stage.removeEventListener('focusin', onFocus)
      stage.removeEventListener('click', onClick)
      canvas.removeEventListener('webglcontextlost', onLostContext)
      root.style.height = ''
      ;[lineEl, ...boardEls].forEach((el) => (el.style.cssText = ''))
      scene?.dispose()
      dropLettering()
    },
  }
}
