// The engine. The scroll position says which two cards the visitor is between and how far; this moves the points of the
// seven papers that far from one arrangement to the next, and takes the lettering along. Nothing runs on a timer: when
// the hand stops, the change stops where it is.
import { arrange, COLORS, CORNER, CROPS, outline, PILE, POINTS } from './papers'

const HOLD = 0.36 // screens a card stands still
const MOVE = 0.64 // screens a change takes: one screen a card
const LAST = 1.15 // the last change has further to go
const SPREAD = 0.32 // how much later the last paper sets off than the first
const LAP = 0.3 // register: how far the inks are out, in hundredths of the frame's height

export const QUERY = { t: '(max-width: 559.98px) and (max-aspect-ratio: 11/10)', s: '(min-width: 560px) and (max-width: 1199px) and (max-aspect-ratio: 11/10)' }

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v))
const mix = (a, b, t) => a + (b - a) * t
const soft = (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2)
const quad = (t) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2)

const inside = (x, y, pts) => {
  let hit = false
  for (let i = 0, j = POINTS - 1; i < POINTS; j = i++) {
    const [ax, ay, bx, by] = [pts[i * 2], pts[i * 2 + 1], pts[j * 2], pts[j * 2 + 1]]
    if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) hit = !hit
  }
  return hit
}

export function startSequence({ root, track, stage, frame, canvas, cards, els, colors, mirror, onCard }) {
  const ctx = canvas.getContext('2d')
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)')
  const media = { t: window.matchMedia(QUERY.t), s: window.matchMedia(QUERY.s) }
  const n = cards.length
  const blocks = els.map((el) => [...el.querySelectorAll('[data-ride]')].map((b) => ({ el: b, lines: [...b.querySelectorAll('[data-line]')], at: Number(b.dataset.ride) })))
  const rolls = els.map((el) => el.querySelector('[data-roll]'))
  const live = new Float32Array(POINTS * 2 * 7)
  const shape = Array.from({ length: 7 }, (_, p) => live.subarray(p * POINTS * 2, (p + 1) * POINTS * 2))
  let crop = ''
  let W = 239
  let U = 1 // pixels in one hundredth of the frame's height
  let dpr = 1
  let vh = 1
  let sets = [] // every card's seven outlines
  let mid = null // the large disc everything gathers into on its way to the full stop
  let start = []
  let hold = []
  let spin = []
  let shown = 0
  let raf = 0
  let last = 0
  let glide = null
  let direct = null // a jump: straight from one arrangement to another, however far apart they are
  let current = -1
  let left = false
  let laid = false
  const turns = new Map()

  // ---- the arrangements for this crop
  function cut() {
    const end = els[n - 1]
    const mark = end.querySelector('[data-stop]')
    sets = cards.map((c) => arrange(c.arr, crop, c.opts ? c.opts[crop] : c.opt).shapes.map((s, p) => outline(s, p, W, mirror)))
    if (mark) {
      // the full stop stands where the closing line ends
      const saved = blocks[n - 1].map((b) => [b.el.style.transform, b.lines.map((l) => l.style.transform)])
      for (const b of blocks[n - 1]) {
        b.el.style.transform = 'none'
        for (const l of b.lines) l.style.transform = 'none'
      }
      const f = frame.getBoundingClientRect()
      const m = mark.getBoundingClientRect()
      blocks[n - 1].forEach((b, i) => {
        b.el.style.transform = saved[i][0]
        b.lines.forEach((l, k) => (l.style.transform = saved[i][1][k]))
      })
      const x = (m.left + m.width / 2 - f.left) / U
      const at = { x: mirror ? W - x : x, y: (m.top + m.height / 2 - f.top) / U, r: Math.max(m.width, m.height) / 2 / U }
      sets[n - 1] = arrange('stop', crop, at).shapes.map((s, p) => outline(s, p, W, mirror))
      mid = arrange('stop', crop, { x: W * 0.5, y: 50, r: crop === 'w' ? 33 : W * 0.3 }).shapes.map((s, p) => outline(s, p, W, mirror))
    }
    turns.clear()
  }

  function measure() {
    const at = laid ? locate(shown) : null
    const now = media.t.matches ? 't' : media.s.matches ? 's' : 'w'
    const w = frame.clientWidth
    const h = frame.clientHeight
    if (!w || !h) return
    vh = stage.clientHeight
    U = h / 100
    dpr = Math.min(2, window.devicePixelRatio || 1)
    crop = now
    W = CROPS[crop]
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr)
      canvas.height = Math.round(h * dpr)
    }
    cut()
    start = []
    hold = []
    spin = []
    let y = 0
    for (let i = 0; i < n; i++) {
      start[i] = y
      let run = 0
      spin[i] = [0, 0]
      if (rolls[i]) {
        const tall = rolls[i].offsetHeight
        const from = tall > h * 0.8 ? h * 0.13 : (h - tall) / 2
        const to = tall > h * 0.8 ? h * 0.88 - tall : from
        spin[i] = [from, to]
        run = from - to
      }
      hold[i] = i === n - 1 ? 0 : vh * HOLD + run * 1.05
      y += hold[i] + (i === n - 1 ? 0 : move(i))
    }
    track.style.height = `${Math.ceil(y + vh)}px`
    if (at) {
      shown = start[at.i] + at.h * hold[at.i] + at.t * move(at.i)
      if (Math.abs(shown - window.scrollY) > 2) window.scrollTo(0, shown)
    }
    laid = true
    draw()
  }
  const move = (i) => vh * (i === n - 2 ? LAST : MOVE)

  function locate(y) {
    let i = 0
    while (i < n - 1 && y >= start[i + 1]) i++
    const past = y - start[i]
    return { i, h: hold[i] ? clamp(past / hold[i]) : 0, t: i < n - 1 ? clamp((past - hold[i]) / move(i)) : 0 }
  }

  const near = (y) => {
    const at = locate(y)
    return at.t < 0.5 ? at.i : at.i + 1
  }

  // where a key press goes: each card in the middle of its rest, and each screenful of the roll
  function stops() {
    const out = []
    for (let i = 0; i < n; i++) {
      const far = spin[i][0] - spin[i][1]
      if (far > 0) {
        const pages = Math.ceil(far / (frame.clientHeight * 0.68))
        for (let k = 0; k <= pages; k++) out.push(start[i] + hold[i] * mix(0.01, 0.98, k / pages))
      } else out.push(rest(i))
    }
    return out
  }
  const rest = (i) => start[i] + (i && i < n - 1 ? (spin[i][0] === spin[i][1] ? hold[i] * 0.35 : hold[i] * 0.01) : 0)

  // ---- the papers, part of the way from one arrangement to another
  function place(from, to, t) {
    const A = sets[from]
    const B = sets[to]
    if (t <= 0 || from === to) return shape.forEach((s, p) => s.set(A[p]))
    const closing = to === n - 1 && mid
    for (let p = 0; p < 7; p++) {
      // papers set off one after another, in the order in which they lie across the frame
      const goal = closing ? A[p] : B[p]
      const mean = (goal[0] + goal[CORNER.br * 2]) / 2 / W
      const late = clamp(mirror ? 1 - mean : mean) * SPREAD
      const s = shape[p]
      if (closing) {
        const g = soft(clamp((t / 0.62) * (1 + SPREAD) - late))
        const f = quad(clamp((t - 0.62) / 0.36))
        for (let i = 0; i < s.length; i++) s[i] = mix(mix(A[p][i], mid[p][i], g), B[p][i], f)
      } else {
        const g = soft(clamp(t * (1 + SPREAD) - late))
        for (let i = 0; i < s.length; i++) s[i] = mix(A[p][i], B[p][i], g)
      }
    }
  }

  // The pile is only turned over where nobody can see it: at the moment the small papers lie clear of the black one.
  const pile = (i) => (cards[i].arr === 'bar' || cards[i].arr === 'stop' ? 'shut' : 'open')
  function order(from, to, t) {
    if (from === to || pile(from) === pile(to)) return PILE[pile(from)]
    const key = `${from}-${to}`
    if (!turns.has(key)) {
      let best = [Infinity, 0]
      for (let k = 0; k <= 24; k++) {
        place(from, to, k / 24)
        let over = 0
        for (const p of [3, 4, 5]) {
          for (let i = 0; i < POINTS; i += 4) {
            if (inside(shape[p][i * 2], shape[p][i * 2 + 1], shape[6])) over++
            if (inside(shape[6][i * 2], shape[6][i * 2 + 1], shape[p])) over++
          }
        }
        if (over < best[0]) best = [over, k / 24]
      }
      turns.set(key, best[1])
      place(from, to, t)
    }
    return PILE[pile(t < turns.get(key) || t === 0 ? from : to)]
  }

  function trace(path, s) {
    path.moveTo(s[0], s[1])
    for (let i = 1; i < POINTS; i++) path.lineTo(s[i * 2], s[i * 2 + 1])
    path.closePath()
  }
  function print(list) {
    ctx.setTransform(U * dpr, 0, 0, U * dpr, 0, 0)
    ctx.fillStyle = colors.orange
    ctx.fillRect(-1, -1, W + 2, 102)
    const under = new Path2D()
    list.forEach((p, k) => {
      const own = new Path2D()
      trace(own, shape[p])
      if (k) {
        // where two inks meet they miss each other by a hair
        ctx.save()
        ctx.clip(under)
        ctx.translate(mirror ? LAP : -LAP, -LAP * 0.8)
        ctx.fillStyle = COLORS[p] === 'bone' ? 'rgba(20, 20, 20, 0.45)' : colors.bone
        ctx.fill(own)
        ctx.restore()
      }
      ctx.fillStyle = colors[COLORS[p]]
      ctx.fill(own)
      trace(under, shape[p])
    })
  }

  // ---- the lettering. A block keeps its place on the paper it rides, turns with it and narrows as it narrows.
  function ride(i, show, coming) {
    for (const b of blocks[i]) {
      const box = cards[i].blocks[b.at]?.boxes?.[crop]
      let [dx, dy, turn, thin] = [0, 0, 0, 1]
      const p = box ? box.ride : 6
      const A = sets[i][p]
      const B = shape[p]
      if (p >= 0 && show < 1) {
        const at = (s, c) => [s[c * 2], s[c * 2 + 1]]
        const [a, r, d] = [at(A, 0), at(A, CORNER.br), at(A, CORNER.bl)]
        const [a2, r2, d2] = [at(B, 0), at(B, CORNER.br), at(B, CORNER.bl)]
        const cx = (a[0] + r[0]) / 2
        const cy = (a[1] + r[1]) / 2
        dx = (a2[0] + r2[0]) / 2 - cx
        dy = (a2[1] + r2[1]) / 2 - cy
        // the foot of the paper gives its width and its lean
        const w1 = Math.hypot(r[0] - d[0], r[1] - d[1])
        const w2 = Math.hypot(r2[0] - d2[0], r2[1] - d2[1])
        if (w1 > 1) {
          thin = clamp(w2 / w1, 0.04, 1.06)
          // printed on that very paper, it also keeps its place across the sheet
          if (box && box.over === p) dx += (thin - 1) * ((mirror ? W - box.x - box.w / 2 : box.x + box.w / 2) - cx)
          const lean = Math.atan2(r2[1] - d2[1], r2[0] - d2[0]) - Math.atan2(r[1] - d[1], r[0] - d[0])
          turn = clamp(Math.atan2(Math.sin(lean), Math.cos(lean)), -0.35, 0.35)
        }
      }
      if (!box || box.over !== p) {
        // standing beside its paper, it is pulled along a little and never out of the frame
        dx = clamp(dx, -9, 9)
        dy = clamp(dy, -9, 9)
        turn *= 0.4
        thin = Math.max(thin, 0.5)
      }
      const flat = show >= 1
      b.el.style.transform = flat ? '' : `translate(${(dx * U).toFixed(2)}px, ${(dy * U).toFixed(2)}px) rotate(${turn.toFixed(4)}rad) scaleX(${thin.toFixed(4)})`
      const m = b.lines.length
      b.lines.forEach((l, k) => {
        const late = m > 1 ? (coming ? k : m - 1 - k) / (m - 1) : 0
        const own = clamp(show * 1.35 - late * 0.35)
        l.style.transform = flat || own >= 1 ? '' : `scaleX(${quad(own).toFixed(4)})`
      })
    }
  }

  function paint(from, to, t) {
    if (reduce.matches) {
      from = t < 0.5 ? from : to
      t = 0
    }
    if (t >= 1) {
      from = to
      t = 0
    }
    place(from, to, t)
    print(order(from, to, t))
    const closing = to === n - 1 && t > 0
    const gone = t > 0 ? 1 - clamp(t / 0.46) : 1
    const come = t > 0 ? clamp((t - (closing ? 0.66 : 0.54)) / (closing ? 0.34 : 0.46)) : 0
    for (let i = 0; i < n; i++) {
      const show = i === from ? gone : i === to && t > 0 ? come : 0
      const off = show <= 0
      if (off !== els[i].hasAttribute('data-off')) {
        els[i].toggleAttribute('data-off', off)
        if (off && laid && els[i].contains(document.activeElement)) left = true
      }
      if (!off) ride(i, show, i === to && t > 0)
    }
  }

  function draw() {
    if (!laid) return
    const at = locate(shown)
    let seen
    if (direct) {
      paint(direct.from, direct.to, direct.t)
      seen = direct.t < 0.5 ? direct.from : direct.to
    } else {
      paint(at.i, Math.min(n - 1, at.i + 1), at.t)
      seen = at.t < 0.5 ? at.i : at.i + 1
    }
    rolls.forEach((el, i) => {
      if (!el) return
      const h = i === at.i ? at.h : i < at.i ? 1 : 0
      el.style.transform = `translateY(${mix(spin[i][0], spin[i][1], h).toFixed(1)}px)`
    })
    if (seen !== current) {
      current = seen
      onCard(seen)
    }
    if (left) {
      // a link on a card that has gone must not keep the keyboard
      left = false
      root.querySelector(`[data-tick="${seen}"]`)?.focus({ preventScroll: true })
    }
  }

  // ---- following the hand
  function tick(now) {
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016)
    last = now
    raf = 0
    if (glide) {
      glide.p = clamp(glide.p + dt / glide.time)
      shown = mix(glide.a, glide.b, quad(glide.p))
      window.scrollTo(0, shown)
      if (glide.p >= 1) glide = null
    } else if (direct) {
      direct.p = clamp(direct.p + dt / direct.time)
      direct.t = direct.p
      if (direct.p >= 1) direct = null
    } else {
      const gap = window.scrollY - shown
      if (reduce.matches || Math.abs(gap) < 0.5) shown = window.scrollY
      else if (Math.abs(gap) > vh * 3.4 && near(shown) !== near(window.scrollY)) {
        // flung or dragged a long way: one change takes the place of a dozen, so large colours never flicker
        direct = { from: near(shown), to: near(window.scrollY), p: 0, t: 0, time: 0.65 }
        shown = clamp(window.scrollY, rest(direct.to), start[direct.to] + hold[direct.to])
      } else {
        const most = vh * 5 * dt
        shown += clamp(gap * (1 - Math.exp(-dt * 14)), -most, most)
      }
    }
    draw()
    if (glide || direct || Math.abs(window.scrollY - shown) > 0.4) ask()
  }
  function ask() {
    if (raf) return
    if (!glide && !direct) last = performance.now() - 16
    raf = requestAnimationFrame(tick)
  }
  function goTo(y) {
    direct = null
    if (reduce.matches) {
      window.scrollTo(0, y)
      return ask()
    }
    glide = { a: shown, b: y, p: 0, time: clamp(Math.abs(y - shown) / (vh * 0.85), 0.5, 1.5) }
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
  for (const el of rolls) if (el) sizes.observe(el)
  document.fonts?.ready.then(() => laid && measure())
  shown = window.scrollY
  measure()

  return {
    step(d) {
      const here = glide ? glide.b : shown
      const list = stops()
      const next = d > 0 ? list.find((y) => y > here + 3) : list.findLast((y) => y < here - 3)
      if (next !== undefined) goTo(next)
    },
    // Neighbours are reached by running the sequence; for anything further the papers go straight there.
    jump(i) {
      const from = near(shown)
      if (reduce.matches || Math.abs(i - from) <= 1) return goTo(rest(i))
      glide = null
      shown = rest(i)
      window.scrollTo(0, shown)
      direct = { from, to: i, p: 0, t: 0, time: 1.1 }
      ask()
    },
    stop() {
      cancelAnimationFrame(raf)
      raf = -1
      laid = false
      sizes.disconnect()
      window.removeEventListener('scroll', ask)
      window.removeEventListener('wheel', letGo)
      window.removeEventListener('touchstart', letGo)
      reduce.removeEventListener('change', draw)
      track.style.height = ''
      for (const [i, el] of els.entries()) {
        el.removeAttribute('data-off')
        for (const b of blocks[i]) {
          b.el.style.transform = ''
          for (const l of b.lines) l.style.transform = ''
        }
      }
    },
  }
}
