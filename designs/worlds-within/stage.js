// The zoom. Scrolling sets one number, z: 0 is the first world, 1 the second, and so on. z = number of worlds is the
// first world again, seen through the seed. Between two worlds the picture is scaled about one point that does not
// move, so there is never a pan, a turn or a cut.
import { drawWorld, openingPath, restView } from './scenes'
import { objectShades } from './palette'

const REST = 0.07 // the part of the scroll at each end of a step where the picture holds still
const SHADOW = [[0.08, 0.3], [0.09, 0.62], [0.07, 1.05]]

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v))
const smooth = (a, b, v) => {
  const t = clamp((v - a) / (b - a))
  return t * t * (3 - 2 * t)
}
const inOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2)

// metres across the picture at rest, for the scale bar
const METRES = { valley: 4200, room: 5.5, box: 0.42, map: 0.19, seed: 0.011 }

function niceLength(metres) {
  const p = 10 ** Math.floor(Math.log10(metres))
  return [5, 2, 1].find((k) => k * p <= metres * 1.0001) * p
}
const inWords = (m) => {
  const [v, unit] = m >= 1000 ? [m / 1000, 'km'] : m >= 1 ? [m, 'm'] : m >= 0.01 ? [m * 100, 'cm'] : [m * 1000, 'mm']
  return `${+v.toPrecision(2)} ${unit}`
}

export function createStage({ root, canvas, m, P, onLevel }) {
  const ctx = canvas.getContext('2d')
  if (!ctx) return null
  const count = m.levels.length
  const layers = [...root.querySelectorAll('[data-labels]')]
  const panels = [...root.querySelectorAll('[data-panel]')]
  const bar = root.querySelector('[data-bar]')
  const barText = root.querySelector('[data-bar-text]')

  let width = 0
  let height = 0
  let dpr = 1
  let view
  let worlds = []
  let z = 0 // what is shown
  let shownLevel = -1
  let tween = null
  let raf = 0
  let last = 0
  let warm = 0
  let warmTo = 0
  let pointer = null
  let focused = false
  let idle = 0
  let scrolled = 0
  let direction = 1
  let dead = false

  const scrollMax = () => Math.max(1, document.documentElement.scrollHeight - window.innerHeight)
  const step = () => scrollMax() / count
  const read = () => {
    const u = clamp(window.scrollY / step(), 0, count)
    const k = Math.min(count - 1, Math.floor(u))
    const g = clamp((u - k - REST) / (1 - 2 * REST))
    return k + g * 0.45 + smooth(0, 1, g) * 0.55
  }

  function resize() {
    const box = canvas.parentElement.getBoundingClientRect()
    if (!box.width || !box.height) return
    width = box.width
    height = box.height
    dpr = Math.min(2, window.devicePixelRatio || 1)
    canvas.width = Math.round(width * dpr)
    canvas.height = Math.round(height * dpr)
    ctx.lineJoin = 'round'
    view = restView(width, height)
    worlds = m.levels.map((level) => {
      const w = drawWorld(P, level, m, view)
      const ready = (list) => list.map((s) => ({ ...s, path: new Path2D(s.d) }))
      const c = [view.x + view.w / 2, view.y + view.h / 2]
      return {
        ...w,
        under: ready(w.under),
        over: ready(w.over),
        clip: new Path2D(openingPath(w.hold)),
        // the point that stays put while zooming from this world into the next
        still: [(w.hold.x - w.hold.q * c[0]) / (1 - w.hold.q), (w.hold.y - w.hold.q * c[1]) / (1 - w.hold.q)],
        c,
      }
    })
    wake()
  }

  function shapes(list, s, shades) {
    for (const o of list) {
      if (o.sh && o.sh * s > 0.6) {
        ctx.fillStyle = P.ink
        for (const [a, d] of SHADOW) {
          ctx.globalAlpha = a
          ctx.translate(o.sh * 0.3 * d, o.sh * d)
          ctx.fill(o.path)
          ctx.translate(-o.sh * 0.3 * d, -o.sh * d)
        }
        ctx.globalAlpha = 1
      }
      if (o.a) ctx.globalAlpha = o.a
      if (o.f) {
        ctx.fillStyle = shades[o.f] || o.f
        ctx.fill(o.path)
      }
      if (o.st) {
        ctx.strokeStyle = shades[o.st] || o.st
        ctx.lineWidth = o.sw
        ctx.stroke(o.path)
      }
      if (o.a) ctx.globalAlpha = 1
    }
  }

  const base = () => {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    if (m.rtl) ctx.transform(-1, 0, 0, 1, width, 0)
  }

  // draws world k at scale s with its origin at x, y (in screen pixels), then the next one inside its opening
  function draw(k, s, x, y, depth) {
    const w = worlds[k % count]
    const { hold } = w
    // once the opening is past all four edges only the inner world is left to draw
    const covers =
      !hold.round && x + (hold.x - hold.w / 2) * s < 0 && y + (hold.y - hold.h / 2) * s < 0 && x + (hold.x + hold.w / 2) * s > width && y + (hold.y + hold.h / 2) * s > height
    const shades = objectShades(P, k % count === shownLevel ? warm : 0)
    const place = () => {
      base()
      ctx.translate(x, y)
      ctx.scale(s, s)
    }
    ctx.save()
    if (!covers) {
      place()
      shapes(w.under, s, shades)
    }
    if (depth && hold.w * s > 3) {
      ctx.save()
      if (!covers) ctx.clip(w.clip)
      draw(k + 1, s * hold.q, x + (hold.x - w.c[0] * hold.q) * s, y + (hold.y - w.c[1] * hold.q) * s, depth - 1)
      ctx.restore()
    }
    if (!covers) {
      place()
      shapes(w.over, s, shades)
    }
    ctx.restore()
  }

  function render() {
    const k = Math.min(count - 1, Math.floor(z))
    const t = z - k
    const w = worlds[k]
    const grow = w.hold.q ** -t
    const fx = (w.still[0] - view.x) * view.s
    const fy = (w.still[1] - view.y) * view.s
    const s = view.s * grow
    draw(k, s, fx - w.still[0] * s, fy - w.still[1] * s, 2)

    // the words that belong to a world grow with it
    const px = m.rtl ? width - fx : fx
    layers.forEach((el, i) => {
      const out = i === k
      const into = i === (k + 1) % count && t > 0
      const f = into ? grow * w.hold.q : out ? grow : 0
      const show = into ? smooth(0.22, 0.75, f) : out && f < 5 ? 1 : 0
      el.style.opacity = show
      el.style.transform = show && (into || t > 0) ? `translate(${px * (1 - f)}px, ${fy * (1 - f)}px) scale(${f})` : 'none'
    })
    panels.forEach((el, i) => {
      let d = z - i
      if (i === 0 && z > count / 2) d = z - count
      const show = 1 - smooth(0.06, 0.18, Math.abs(d))
      el.style.opacity = show
      el.style.transform = `scale(${1 + clamp(d, -0.4, 0.4) * 0.3})`
    })

    // the scale bar: a round length that is at most 110 pixels long
    const a = METRES[m.levels[k].kind]
    const b = METRES[m.levels[(k + 1) % count].kind]
    const across = a * (b / a) ** t
    const perPixel = across / (view.w * view.s)
    const len = niceLength(perPixel * 110)
    bar.style.width = `${len / perPixel}px`
    barText.textContent = inWords(len)

    const level = Math.round(z) % count
    if (level !== shownLevel) {
      shownLevel = level
      warm = 0
      onLevel(level)
    }
  }

  function near() {
    if (focused) return 1
    if (!pointer || !view) return 0
    const h = worlds[shownLevel]?.hold
    if (!h || Math.abs(z - Math.round(z)) > 0.05) return 0
    const x = (h.x - view.x) * view.s
    const d = Math.hypot(pointer[0] - (m.rtl ? width - x : x), pointer[1] - (h.y - view.y) * view.s)
    return 1 - smooth(70 * view.s, 330 * view.s, d)
  }

  function frame(now) {
    raf = 0
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016)
    last = now
    let busy = false
    if (tween) {
      const t = clamp((now - tween.start) / tween.ms)
      z = tween.from + (tween.to - tween.from) * inOut(t)
      window.scrollTo(0, z * step())
      if (t >= 1) {
        z = tween.to
        window.scrollTo(0, Math.round(z * step()))
        tween = null
      }
      busy = true
    } else {
      const to = read()
      z += (to - z) * (1 - Math.exp(-dt * 11))
      if (Math.abs(to - z) < 0.0004) z = to
      else busy = true
      // left between two worlds: travel on to the nearer one, leaning the way the visitor was going
      if (!busy && now - scrolled > 650 && !touching) {
        const u = window.scrollY / step()
        const g = u - Math.floor(u)
        if (g > 0.004 && g < 0.996) {
          const on = direction > 0 ? g > 0.3 : g > 0.7
          go(Math.floor(u) + (on ? 1 : 0), 500 + 700 * (on ? 1 - g : g))
          busy = true
        }
      } else if (!busy && !touching && z % 1) {
        idle = window.setTimeout(wake, 680)
      }
    }
    // through the seed: the last step ends on the first world, so start again from there unseen
    if (z >= count - 0.0005 && !tween) {
      z = 0
      window.scrollTo(0, 0)
      scrolled = now
    }
    warmTo = near()
    if (Math.abs(warmTo - warm) > 0.004) {
      warm += (warmTo - warm) * (1 - Math.exp(-dt * 9))
      busy = true
    } else warm = warmTo
    render()
    if (busy) wake()
  }
  function wake() {
    window.clearTimeout(idle)
    if (!raf && !dead && worlds.length) raf = requestAnimationFrame(frame)
  }

  function go(to, ms) {
    const target = clamp(to, 0, count)
    const far = Math.abs(target - z)
    if (far < 0.001) return
    tween = { from: z, to: target, start: performance.now(), ms: ms || 850 + 550 * far }
    wake()
  }
  const target = () => (tween ? tween.to : Math.round(z)) % count
  const move = (by) => {
    const next = target() + by
    if (next >= 0) go(next, 1250)
  }

  // --- what the visitor does ---
  let touching = 0
  let pinch = 0
  let before = window.scrollY
  const onScroll = () => {
    if (!tween && window.scrollY !== before) direction = window.scrollY > before ? 1 : -1
    before = window.scrollY
    if (tween) return
    scrolled = performance.now()
    wake()
  }
  const onWheel = (e) => {
    if (tween && Math.abs(e.deltaY) > 2) tween = null
    if (e.ctrlKey && !e.target.closest?.('[data-panel]')) {
      e.preventDefault()
      window.scrollBy(0, -e.deltaY * (step() / 160))
    }
  }
  const spread = (e) => Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY)
  const onTouchStart = (e) => {
    touching = e.touches.length
    tween = null
    pinch = touching === 2 && !e.target.closest?.('[data-panel]') ? spread(e) : 0
  }
  const onTouchMove = (e) => {
    if (!pinch || e.touches.length !== 2) return
    if (e.cancelable) e.preventDefault()
    const now = spread(e)
    window.scrollBy(0, (Math.log(now / pinch) / Math.log(4)) * step())
    pinch = now
  }
  const onTouchEnd = (e) => {
    touching = e.touches.length
    if (!touching) scrolled = performance.now()
    pinch = 0
    wake()
  }
  const onPointer = (e) => {
    if (e.pointerType === 'touch') return
    const box = canvas.getBoundingClientRect()
    pointer = [e.clientX - box.left, e.clientY - box.top]
    if (Math.abs(near() - warm) > 0.004) wake()
  }
  const onLeave = () => {
    pointer = null
    wake()
  }
  const onKey = (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey || e.defaultPrevented) return
    const at = e.target
    if (at.closest?.('input, textarea, select, [contenteditable]')) return
    const down = ['ArrowDown', 'PageDown'].includes(e.key) || (e.key === ' ' && !e.shiftKey)
    const up = ['ArrowUp', 'PageUp'].includes(e.key) || (e.key === ' ' && e.shiftKey)
    if (e.key === ' ' && at.closest?.('a, button, summary')) return
    // while reading a long panel the keys scroll its text first
    const body = at.closest?.('[data-scroll]')
    if (body && (down || up) && (down ? body.scrollTop + body.clientHeight < body.scrollHeight - 2 : body.scrollTop > 2)) return
    if (down) move(1)
    else if (up) move(-1)
    else if (e.key === 'Home') go(0)
    else if (e.key === 'End') go(count - 1)
    else return
    e.preventDefault()
  }

  const watch = new ResizeObserver(resize)
  watch.observe(canvas.parentElement)
  window.addEventListener('scroll', onScroll, { passive: true })
  window.addEventListener('wheel', onWheel, { passive: false })
  window.addEventListener('touchstart', onTouchStart, { passive: true })
  window.addEventListener('touchmove', onTouchMove, { passive: false })
  window.addEventListener('touchend', onTouchEnd, { passive: true })
  window.addEventListener('touchcancel', onTouchEnd, { passive: true })
  window.addEventListener('pointermove', onPointer, { passive: true })
  document.documentElement.addEventListener('pointerleave', onLeave)
  window.addEventListener('keydown', onKey)

  resize()
  const asked = Number(window.location.hash.match(/^#level-(\d+)$/)?.[1])
  if (asked >= 1 && asked <= count) window.scrollTo(0, Math.round((asked - 1) * step()))
  z = read()
  wake()

  return {
    go: (k) => go(k),
    into: (k) => go(k + 1, 1700),
    level: target,
    focus(on) {
      focused = on
      wake()
    },
    destroy() {
      dead = true
      cancelAnimationFrame(raf)
      window.clearTimeout(idle)
      watch.disconnect()
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('wheel', onWheel)
      window.removeEventListener('touchstart', onTouchStart)
      window.removeEventListener('touchmove', onTouchMove)
      window.removeEventListener('touchend', onTouchEnd)
      window.removeEventListener('touchcancel', onTouchEnd)
      window.removeEventListener('pointermove', onPointer)
      document.documentElement.removeEventListener('pointerleave', onLeave)
      window.removeEventListener('keydown', onKey)
      for (const el of [...layers, ...panels]) el.style.cssText = ''
    },
  }
}
