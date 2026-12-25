// Unrolling. The strip is an ordinary sideways scroller, so fingers, Tab and assistive technology work it natively;
// this file adds the wheel, the mouse, the arrow keys and the two rollers, and lets the painter work wherever
// paper has come into view. All places along the scroll are measured from its reading start, whichever side that is.
import { clamp, painter } from './ink'
import { letterer } from './lettering'
import { mist, river, roadside, title as titleHills } from './scenes'

const UNDER = { river, roadside, mist }

const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2)
const OPENING = 1700 // the first unrolling, ms
const NAME = 2600 // writing the name

export function unroll(root, { scenes, seed, colours, rtl, standing, opening, kept, onPart }) {
  const one = (q) => root.querySelector(q)
  const all = (q) => [...root.querySelectorAll(q)]
  const strip = one('[data-scroll]')
  const win = one('[data-window]')
  const paper = one('[data-paper]')
  const layer = one('[data-painting]')
  const near = one('[data-roller=near]')
  const far = one('[data-roller=far]')
  const header = one('[data-title]')
  const h1 = one('[data-name]')
  const leaves = all('[data-leaf]')
  const parts = all('[data-part]')
  const marks = all('[data-mark]')
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)')
  const way = rtl ? -1 : 1
  root.dataset.way = rtl ? 'rtl' : 'ltr'
  const cleanup = []
  const on = (el, type, fn, opt) => {
    el.addEventListener(type, fn, opt)
    cleanup.push(() => el.removeEventListener(type, fn, opt))
  }

  let u = 5
  let view = 0
  let long = 0
  let end = 0
  let patches = []
  let inks = []
  let presses = []
  let starts = []
  const painted = kept.painted // survives a change of size or direction: what has been painted stays painted
  let name = null
  let frame = 0
  let last = 0
  let goal = null
  let glide = null
  let speed = 0 // paper still moving after it was let go
  let shown = -2
  let open = opening && !kept.opened && !calm.matches && !window.location.hash ? 0 : 1
  let seen = 0 // the furthest the scroll has been opened
  let dead = false
  let size = [win.clientWidth, win.clientHeight].join() // for which everything was last measured

  const place = () => Math.abs(win.scrollLeft)
  const put = (x) => {
    win.scrollLeft = way * clamp(x, 0, end)
  }

  // where the reader is, as a share of the way through a passage, so that a turned tablet stays on it
  let anchor = null
  const spot = (i) => (i < 0 ? 0 : i < starts.length ? starts[i].a : long)
  const note = (x) => {
    let i = -1
    starts.forEach((s, k) => {
      if (s.a <= x) i = k
    })
    anchor = { i, q: (x - spot(i)) / (spot(i + 1) - spot(i) || 1) }
  }

  // ---- measuring -----------------------------------------------------------

  // a span along the scroll, from its reading start
  const along = (el, box) => {
    const r = el.getBoundingClientRect()
    const a = rtl ? box.right - r.right : r.left - box.left
    return [a, a + r.width]
  }

  const measure = () => {
    if (dead) return
    u = paper.clientHeight / 100
    root.style.setProperty('--u', `${u}px`)
    view = win.clientWidth
    root.style.setProperty('--view', `${view}px`)
    // the first panel must fit the height of the paper: a long title gets a smaller name and wider lines
    for (let fit = 1; ; fit -= 0.12) {
      header.style.setProperty('--fit', fit)
      const box = header.getBoundingClientRect()
      const inside = [...header.children].map((el) => el.getBoundingClientRect())
      if (fit < 0.5 || (Math.min(...inside.map((r) => r.top)) > box.top + 4 * u && Math.max(...inside.map((r) => r.bottom)) < box.bottom - 6 * u)) break
    }
    // columns do not widen their own box, so count them
    for (const leaf of leaves) {
      const box = leaf.firstElementChild
      box.style.width = ''
      if (standing) {
        box.style.width = `${Math.ceil(Math.max(box.scrollWidth, box.getBoundingClientRect().width))}px`
        continue
      }
      const css = getComputedStyle(box)
      const col = box.clientWidth
      const gap = parseFloat(css.columnGap) || 0
      const n = Math.max(1, Math.round((box.scrollWidth + gap) / (col + gap)))
      box.style.width = `${n * col + (n - 1) * gap}px`
    }
    const box = paper.getBoundingClientRect()
    long = box.width
    end = Math.max(0, long - view)

    // where every stretch of painting belongs
    const list = []
    const add = (key, x, set) => set.forEach((p, i) => list.push({ key: `${key} ${i}`, group: key, i, p, x: x + (p.dx || 0) * u + p.x0 * u, w: (p.x1 - p.x0) * u }))
    const [, titleEnd] = along(header, box)
    if (parts.length) add('title', titleEnd - 100 * u, titleHills(seed, 100))
    layer.querySelectorAll('[data-note]').forEach((n) => n.remove())
    for (const el of all('[data-scene]')) {
      const { scene, i } = el.dataset
      const [x] = along(el, box)
      const painting = scenes[scene](Number(i))
      add(`${scene}${i}`, x, painting.patches)
      for (const note of painting.notes || []) {
        const tag = document.createElement('span')
        tag.dataset.note = ''
        tag.textContent = note.text
        tag.style.insetInlineStart = `${x + note.x * u}px`
        tag.style.top = `${note.y * u}px`
        layer.append(tag)
      }
    }
    leaves.forEach((leaf, i) => {
      const under = UNDER[leaf.dataset.under]
      if (!under) return
      const [a, b] = along(leaf, box)
      add(`under${i}`, a - 4 * u, under(`${seed} ${i}`, (b - a) / u + 8))
    })
    for (const old of patches) old.canvas?.remove()
    patches = list
    inks = [...all('[data-ink]'), ...layer.querySelectorAll('[data-note]')].map((el) => {
      const [a, b] = along(el, box)
      return { el, a, b }
    })
    presses = all('[data-press]').map((el) => {
      const [a, b] = along(el, box)
      return { el, a, b, first: el.dataset.press === 'first' }
    })
    starts = parts.map((el) => {
      const leaf = el.querySelector('[data-leaf]')
      return { a: along(el, box)[0], leaf: along(leaf, box)[0], col: Math.min(leaf.offsetWidth, 340) }
    })
    if (anchor) put(spot(anchor.i) + anchor.q * (spot(anchor.i + 1) - spot(anchor.i)))
    writeName()
    rollers()
    wake()
  }

  // ---- the name ------------------------------------------------------------

  const writeName = () => {
    h1.parentElement.querySelector('canvas')?.remove()
    let from = name ? name.t : 0
    name = null
    if (kept.named) from = 1
    h1.removeAttribute('data-brushed')
    const box = h1.getBoundingClientRect()
    const css = getComputedStyle(h1)
    const size = parseFloat(css.fontSize)
    const pad = size * 0.6
    const words = []
    for (const l of h1.querySelectorAll('[data-line]')) {
      const text = l.lastElementChild.textContent
      if (standing) {
        // upright writing goes a character at a time
        const node = l.lastElementChild.firstChild
        let i = 0
        for (const c of text) {
          const range = document.createRange()
          range.setStart(node, i)
          i += c.length
          range.setEnd(node, i)
          const r = range.getBoundingClientRect()
          words.push({ text: c, x: r.left + r.width / 2 - box.left + pad, y: r.top + r.height / 2 - box.top + pad })
        }
      } else {
        const r = l.firstElementChild.getBoundingClientRect()
        words.push({ text, x: r.left - box.left + pad, y: r.bottom - box.top + pad })
      }
    }
    const ratio = Math.min(2, window.devicePixelRatio || 1)
    const canvas = document.createElement('canvas')
    canvas.width = Math.ceil((box.width + pad * 2) * ratio)
    canvas.height = Math.ceil((box.height + pad * 2) * ratio)
    if (canvas.width * canvas.height > 12e6) return
    canvas.setAttribute('aria-hidden', 'true')
    canvas.style.cssText = `left:${-pad}px;top:${-pad}px;width:${box.width + pad * 2}px;height:${box.height + pad * 2}px`
    try {
      // letters of another script are set by the browser's own choice of font, exactly as the heading is
      const lay = letterer(canvas, words, { font: css.fontFamily, size, ratio, colour: css.getPropertyValue('--ink').trim(), rtl: rtl && !standing, middle: standing })
      if (!lay) return
      h1.after(canvas)
      h1.setAttribute('data-brushed', '')
      name = { lay, t: calm.matches ? 1 : from }
      lay(name.t)
    } catch {
      // without a brush the heading stays as type
    }
  }

  // ---- rollers, seals ------------------------------------------------------

  const rollers = () => {
    const x = place()
    const small = view < 600
    const thick = (length) => (small ? 9 : 15) + Math.sqrt(Math.max(0, length) / 1000) * (small ? 5 : 8.5)
    const a = Math.min(small ? 24 : 58, thick(x))
    const b = Math.min(small ? 24 : 58, thick(end - x + (1 - open) * view))
    near.style.width = `${a}px`
    far.style.width = `${b}px`
    near.style.setProperty('--roll', `${-way * x * 0.9}px`)
    far.style.setProperty('--roll', `${-way * (x + open * view) * 0.9}px`)
    const shut = (1 - open) * (strip.clientWidth - a - b)
    far.style.transform = open < 1 ? `translateX(${-way * shut}px)` : ''
    strip.style.setProperty(rtl ? '--cut-l' : '--cut-r', `${open < 1 ? shut + b / 2 : 0}px`)
    // which passage is under the eye
    const eye = x + view * 0.5
    let here = -1
    starts.forEach((s, i) => {
      if (s.a <= eye) here = i
    })
    if (x < 12) here = -1
    if (x >= end - 2 && end > 0) here = starts.length - 1
    if (here !== shown) {
      shown = kept.part = here
      onPart(here)
    }
    marks.forEach((m, i) => m.toggleAttribute('data-pressed', starts[i] && starts[i].a < seen - view * 0.2))
    root.toggleAttribute('data-away', x > 60 || end < 4) // nothing to unroll, nothing to explain
  }

  // ---- painting ------------------------------------------------------------

  const ratio = Math.min(window.devicePixelRatio || 1, window.innerWidth < 700 ? 2 : 1.5)
  const show = (q) => {
    const c = document.createElement('canvas')
    c.style.insetInlineStart = `${q.x}px`
    c.style.top = `${q.p.y0 * u}px`
    c.style.width = `${q.w}px`
    c.style.zIndex = patches.indexOf(q)
    if (rtl) c.style.transform = 'scaleX(-1)' // the landscape is turned round to go with the writing
    q.lay = painter(c, q.p, u * ratio, colours)
    q.canvas = c
    layer.append(c)
  }

  const paint = (dt) => {
    const x = place()
    const a = x
    const b = x + view * open
    seen = Math.max(seen, b)
    const still = calm.matches
    let busy = false
    const spent = performance.now()

    for (const [n, q] of patches.entries()) {
      const done = painted.has(q.key)
      const close = q.x < b + view * 0.6 && q.x + q.w > a - view * 0.6
      if (!close) {
        if (q.canvas) {
          q.canvas.remove()
          q.canvas = q.lay = null
        }
        // hurried past: the painter has finished it by the time you come back
        if (!done && q.x < seen) {
          painted.add(q.key)
          q.t = 1
        }
        continue
      }
      if (done || still) {
        if (!q.canvas && performance.now() - spent < 14) {
          show(q)
          q.lay(1)
          q.t = 1
        } else if (!q.canvas) busy = true
        else if (q.t < 1) q.lay((q.t = 1))
        painted.add(q.key)
        continue
      }
      // a patch begins once its near edge is out and whatever stands behind it is well under way
      const out = b - q.x > Math.min(q.w * 0.25, view * 0.12)
      // but it does not wait long: where hills stand close together one would hold up the next
      const waits = () => {
        q.held = (q.held || 0) + dt
        if (q.held > 1500) return false
        for (let i = n - 1; i >= 0 && patches[i].group === q.group; i--) {
          const o = patches[i]
          if ((o.t || 0) > 0.34 || painted.has(o.key)) continue
          if (o.x < b - 20 && Math.min(o.x + o.w, q.x + q.w) - Math.max(o.x, q.x) > q.w * 0.3) return true
        }
        return false
      }
      // on the way to a passage chosen by its seal nothing new is begun until the paper slows down
      if (out && open > 0.4 && (q.t || (!(glide && glide.t < 0.72) && !waits()))) {
        if (!q.canvas) show(q)
        q.t = Math.min(1, (q.t || 0) + dt / (q.p.time * 600))
        q.lay(q.t)
        if (q.t >= 1) painted.add(q.key)
      }
      if (q.x < b) busy = true
    }

    // the writing: what is above and before goes down first
    let turn = 0
    for (const k of inks) {
      if (k.done) continue
      const edge = k.a + Math.min(60, (k.b - k.a) * 0.3)
      if (still || k.b < a || (edge < b - 24 && open > 0.85)) {
        k.done = true
        k.el.style.setProperty('--after', still || k.b < a ? '0ms' : `${(k.el.dataset.note === undefined ? turn++ * 130 : 2200) + (!kept.named && k.a < (starts[0]?.a ?? Infinity) ? 1500 : 0)}ms`)
        k.el.setAttribute('data-inked', '')
      }
    }
    for (const k of presses) {
      if (k.done) continue
      const ready = k.first ? !name || name.t >= 1 : k.a + 40 < b
      if (still || k.b < a || ready) {
        k.done = true
        k.el.style.setProperty('--after', still || k.first ? '0ms' : `${500 + turn++ * 160}ms`)
        k.el.setAttribute('data-inked', '')
      }
    }
    if (name && name.t < 1) {
      if (open > 0.45) {
        name.t = still ? 1 : Math.min(1, name.t + dt / NAME)
        name.lay(name.t)
        if (name.t >= 1) kept.named = true
      }
      busy = true
    }
    return busy
  }

  // ---- the clock runs only while something is wet or moving ------------------

  const tick = (now) => {
    frame = 0
    if (dead) return
    const dt = Math.min(120, now - (last || now - 16))
    last = now
    let moving = false
    if (open < 1) {
      tick.open = (tick.open || 0) + dt
      open = ease(clamp(tick.open / OPENING))
      if (calm.matches) open = 1
      moving = true
    }
    if (glide) {
      glide.t = Math.min(1, glide.t + dt / glide.time)
      put(glide.from + (glide.to - glide.from) * ease(glide.t))
      if (glide.t >= 1) glide = null
      moving = true
    } else if (goal !== null) {
      const x = place()
      const step = (goal - x) * (1 - Math.exp(-dt / 85))
      if (Math.abs(goal - x) < 1.2) {
        put(goal)
        goal = null
      } else put(x + (Math.abs(step) < 1 ? Math.sign(step) : step))
      moving = true
    } else if (speed) {
      put(place() + speed * dt)
      speed *= Math.exp(-dt / 320)
      if (Math.abs(speed) < 0.02) speed = 0
      moving = true
    }
    const wet = paint(dt)
    if (`${win.clientWidth},${win.clientHeight}` === size) note(place())
    rollers()
    if (moving || wet) wake()
    else last = 0
  }
  function wake() {
    if (!frame && !dead) frame = requestAnimationFrame(tick)
  }
  const halt = () => {
    goal = glide = null
    speed = 0
  }
  const move = (by) => {
    const from = goal ?? glide?.to ?? place()
    glide = null
    speed = 0
    goal = clamp(from + by, 0, end)
    if (calm.matches) {
      put(goal)
      goal = null
    }
    wake()
  }
  const travel = (to, quick) => {
    halt()
    to = clamp(to, 0, end)
    open = 1
    const far = Math.abs(to - place())
    if (quick || calm.matches || far < 4) put(to)
    else glide = { from: place(), to, t: 0, time: Math.min(2400, 700 + far * 0.35) }
    wake()
  }
  const goto = (i, quick) => {
    if (i < 0) return travel(0, quick)
    const s = starts[i]
    if (!s) return
    // the landscape first, unless the paper in view is too short to hold the opening of its passage as well
    if (view < 600) return travel(s.leaf - 17, quick)
    travel(Math.max(s.a - 70, s.leaf + s.col + 70 - view), quick)
  }

  // ---- hands ---------------------------------------------------------------

  on(win, 'scroll', wake, { passive: true })
  on(
    strip,
    'wheel',
    (e) => {
      if (e.ctrlKey) return
      const unit = e.deltaMode === 1 ? 32 : e.deltaMode === 2 ? view * 0.8 : 1
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) return halt() // a trackpad moving sideways needs no help
      const dy = e.deltaY * unit
      // the page's own scrolling comes first where it has any, and gets the wheel back at either end of the paper
      const doc = document.documentElement
      const room = dy > 0 ? doc.scrollHeight - window.innerHeight - window.scrollY : window.scrollY
      if (room > 1) return
      const x = goal ?? place()
      if ((dy > 0 && x >= end - 1) || (dy < 0 && x <= 1)) return
      e.preventDefault()
      move(dy * 1.25)
    },
    { passive: false }
  )
  on(window, 'keydown', (e) => {
    if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return
    const by = { ArrowRight: way * 150, ArrowLeft: -way * 150, PageDown: view * 0.8, PageUp: -view * 0.8 }[e.key]
    if (by) move(by)
    else if (e.key === 'Home') travel(0)
    else if (e.key === 'End') travel(end)
    else return
    e.preventDefault()
  })
  let hold = null
  on(win, 'pointerdown', (e) => {
    halt()
    if (e.pointerType === 'touch' || e.button) return
    hold = { x: e.clientX, from: win.scrollLeft, id: e.pointerId, moved: false, trail: [[e.timeStamp, e.clientX]] }
  })
  on(window, 'pointermove', (e) => {
    if (!hold || e.pointerId !== hold.id) return
    const dx = e.clientX - hold.x
    if (!hold.moved && Math.abs(dx) < 5) return
    if (!hold.moved) root.setAttribute('data-held', '')
    hold.moved = true
    window.getSelection()?.removeAllRanges()
    win.scrollLeft = hold.from - dx
    hold.trail = [...hold.trail.slice(-5), [e.timeStamp, e.clientX]]
  })
  const drop = (e) => {
    if (!hold || (e.pointerId !== undefined && e.pointerId !== hold.id)) return
    if (hold.moved) {
      const [[t0, x0], [t1, x1]] = [hold.trail[0], hold.trail.at(-1)]
      if (!calm.matches && t1 > t0 && e.timeStamp - t1 < 60) speed = clamp((-way * (x1 - x0)) / (t1 - t0), -3, 3)
      // letting go is not a click on whatever is under the hand
      const swallow = (c) => {
        c.preventDefault()
        c.stopPropagation()
      }
      window.addEventListener('click', swallow, { capture: true, once: true })
      setTimeout(() => window.removeEventListener('click', swallow, { capture: true }), 30)
      wake()
    }
    hold = null
    root.removeAttribute('data-held')
  }
  on(window, 'pointerup', drop)
  on(window, 'pointercancel', drop)
  on(win, 'dragstart', (e) => e.preventDefault())
  // the browser brings a focused link into view by itself; nothing may push it back
  on(win, 'focusin', () => {
    halt()
    wake()
  })
  on(window, 'hashchange', () => goto(parts.findIndex((p) => `#${p.id}` === decodeURIComponent(window.location.hash))))
  on(calm, 'change', () => {
    halt()
    wake()
  })

  const from = kept.opened ? kept.part : parts.findIndex((p) => `#${p.id}` === decodeURIComponent(window.location.hash))
  kept.opened = true
  measure()
  if (from >= 0) goto(from, true)
  const watch = new ResizeObserver(() => {
    const now = [win.clientWidth, win.clientHeight].join()
    if (now !== size) {
      size = now
      measure()
    }
  })
  watch.observe(win)
  document.fonts?.ready.then(measure)

  return {
    go: (i) => goto(i),
    stop() {
      dead = true
      cancelAnimationFrame(frame)
      watch.disconnect()
      cleanup.forEach((f) => f())
      layer.replaceChildren()
      strip.removeAttribute('style')
      delete root.dataset.way
      h1.parentElement.querySelector('canvas')?.remove()
      h1.removeAttribute('data-brushed')
      all('[data-inked]').forEach((el) => el.removeAttribute('data-inked'))
      leaves.forEach((l) => (l.firstElementChild.style.width = ''))
    },
  }
}
