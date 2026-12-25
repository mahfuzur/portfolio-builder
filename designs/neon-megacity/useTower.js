// What happens as the visitor goes down: signs strike, the counter counts, the signal slips, the picture follows.
import { useCallback, useEffect, useRef } from 'react'
import { storeyName } from './model'
import { createScene } from './scene'

const LEAVES = '[data-sign] h1, [data-sign] h2, [data-sign] h3, [data-sign] p, [data-sign] li, [data-sign] svg'

export function useTower(root, m) {
  const jumping = useRef(null)
  const calm = useRef(false)

  useEffect(() => {
    const before = document.body.style.background
    document.body.style.background = '#0a0714'
    return () => {
      document.body.style.background = before
    }
  }, [])

  useEffect(() => {
    const el = root.current
    const wish = window.matchMedia('(prefers-reduced-motion: reduce)')
    let undo = () => {}
    const begin = () => {
      undo()
      calm.current = wish.matches
      undo = run(el, m, wish.matches, jumping)
    }
    begin()
    wish.addEventListener('change', begin)
    return () => {
      wish.removeEventListener('change', begin)
      undo()
    }
  }, [root, m])

  return useCallback((e, id) => {
    const to = document.getElementById(id)
    if (!to || e.metaKey || e.ctrlKey || e.shiftKey) return
    e.preventDefault()
    // passing several levels on the way breaks the signal once, on arrival
    jumping.current = { id, until: performance.now() + 2500 }
    window.scrollTo({ top: id === 'roof' ? 0 : to.getBoundingClientRect().top + window.scrollY, behavior: calm.current ? 'auto' : 'smooth' })
    document.getElementById(`${id}-name`)?.focus({ preventScroll: true })
  }, [])
}

function run(el, m, still, jumping) {
  const $ = (q) => el.querySelector(q)
  const $$ = (q) => [...el.querySelectorAll(q)]
  const stage = $('[data-stage]')
  const signs = $$('[data-sign]').map((node) => ({
    node,
    key: node.dataset.sign,
    kind: node.dataset.kind,
    ink: Number(node.dataset.ink) || 0,
    strength: (Number(node.dataset.strength) || 1) * (window.innerWidth < 640 ? 0.72 : 1),
    lit: still,
    seen: false,
  }))
  const sections = $$('[data-level]')
  const cables = $$('[data-cable]')
  const now = $('[data-now]')
  const here = $('[data-here]')
  const cab = $('[data-cab]')
  const stops = m.levels.map((l) => $(`[data-stop="${l.id}"]`))
  const timers = new Set()
  const later = (f, ms) => {
    const t = setTimeout(() => {
      timers.delete(t)
      f()
    }, ms)
    timers.add(t)
  }

  let scene = null
  let gone = false
  let vh = window.innerHeight
  let marks = []
  let current = 0
  let free = 0 // when the next sign may strike
  let queued = 0
  let shown = ''

  // ---------- where everything stands ----------
  function measure() {
    vh = window.innerHeight
    const w = document.documentElement.clientWidth
    const y0 = window.scrollY
    for (const s of signs) {
      const r = s.node.getBoundingClientRect()
      s.off = !r.width
      s.top = r.top + y0
      s.x = r.left + r.width / 2
      s.y = r.top + y0 + r.height / 2
      s.w = r.width / 2
      s.h = r.height / 2
    }
    const tops = Object.fromEntries(sections.map((n) => [n.dataset.level, n.getBoundingClientRect().top + y0]))
    const tall = document.documentElement.scrollHeight
    const end = Math.max(1, tall - vh)
    marks = m.levels.map((l, i) => (i ? Math.min(tops[l.id] - vh * 0.5, end - (m.levels.length - 1 - i) * 4) : 0))
    for (const c of cables) {
      c.style.translate = 'none'
      const r = c.getBoundingClientRect()
      c.home = r.top + y0 + r.height / 2
    }
    const first = (...ids) => ids.map((id) => tops[id]).find((t) => t !== undefined) ?? 1e6
    // on phones the address bar comes and goes: the picture is made for the taller screen and left alone
    const box = stage.getBoundingClientRect()
    scene?.place({
      w,
      h: Math.round(box.height),
      tall,
      signs: signs.filter((s) => !s.off),
      edge: $('[data-probe]').offsetWidth,
      roof: $('[data-roof]').getBoundingClientRect().top + y0,
      ground: $('[data-ground]').getBoundingClientRect().top + y0,
      skins: [first('projects', 'skills', 'education'), first('skills', 'education'), first('education')],
      ghosts: $$('[data-ghost]')
        .map((n, i) => {
          const r = n.getBoundingClientRect()
          return { x: r.left + r.width / 2, y: r.top + y0 + r.height / 2, home: i ? r.top + y0 + r.height / 2 - vh / 2 : 0, size: r.width / 2, shape: Number(n.dataset.ghost), rate: still ? 1 : 0.7, turn: i % 2 ? -0.28 : 0.34, ink: [2, 0, 3, 2, 1][i % 5], power: 0.85 }
        })
        .filter((t) => t.size > 0),
    })
    follow()
  }

  // ---------- signs come on ----------
  function strike(s, how) {
    s.lit = true
    if (how) s.node.dataset.how = how
    s.node.dataset.lit = ''
    scene?.once()
  }
  function strikes(y) {
    const t = performance.now()
    if (!queued) free = Math.max(free, t)
    for (const s of signs) {
      if (s.seen || s.off || s.top > y + vh * 0.9) continue
      s.seen = true
      // already gone past: it is simply on
      if (s.y + s.h < y) {
        strike(s, 'at once')
        continue
      }
      queued++
      later(() => {
        queued--
        strike(s)
      }, Math.min(free - t, 620))
      free += s.kind === 'name' ? 240 : 110
    }
  }

  // ---------- the signal slips ----------
  function slipSigns(cut) {
    const moved = []
    for (const n of $$(LEAVES)) {
      const r = n.getBoundingClientRect()
      if (r.bottom < 0 || r.top > vh || !r.width) continue
      const x = cut.slices[Math.min(cut.slices.length - 1, Math.max(0, Math.floor(((r.top + r.height / 2) / vh) * cut.slices.length)))]
      if (x) moved.push([n, x])
    }
    for (const [n, x] of moved) n.style.translate = `${(x * 0.5).toFixed(1)}px`
    el.dataset.glitch = ''
    later(() => {
      for (const [n] of moved) n.style.translate = ''
      delete el.dataset.glitch
    }, cut.lasts)
  }

  // ---------- following the scroll ----------
  function follow() {
    const y = window.scrollY
    if (!still) strikes(y)
    let i = marks.length - 1
    while (i > 0 && y < marks[i]) i--
    const a = marks[i]
    const b = marks[i + 1]
    const part = b > a ? Math.min(1, Math.max(0, (y - a) / (b - a))) : 0
    const from = m.levels[i].storey
    const to = m.levels[i + 1]?.storey ?? from
    // the next level's own number is not shown until its level is reached
    const text = storeyName(Math.max(Math.round(from + (to - from) * part), Math.min(from, to + 1)))
    if (text !== shown) now.textContent = shown = text
    cab.style.setProperty('--at', (i + part).toFixed(3))
    if (i !== current) {
      stops[current]?.removeAttribute('aria-current')
      stops[i]?.setAttribute('aria-current', 'true')
      here.textContent = m.levels[i].name
      current = i
      const j = jumping.current
      const passing = j && performance.now() < j.until && j.id !== m.levels[i].id
      if (!passing) {
        jumping.current = null
        const cut = scene?.glitch()
        if (cut) slipSigns(cut)
      }
    }
    if (!still) for (const c of cables) c.style.translate = `0 ${((c.home - y - vh / 2) * 0.16).toFixed(1)}px`
    if (still) scene?.once()
  }

  let asked = 0
  const onScroll = () => {
    if (!asked)
      asked = requestAnimationFrame(() => {
        asked = 0
        follow()
      })
  }

  // a sign the keyboard reaches is lit at once
  const onFocus = (e) => {
    const s = signs.find((x) => x.node.contains(e.target))
    if (s && !s.lit) {
      s.seen = true
      strike(s, 'at once')
    }
  }

  // Everything on the first screen stays as the page was sent; the rest goes dark until it is reached.
  measure()
  for (const s of signs)
    if (!still && !s.off && (s.kind === 'opening' || s.top < window.scrollY + vh)) {
      s.seen = true
      // the rooftop sign strikes by itself (see "opening" in the stylesheet): only its light on the wall waits here
      if (s.kind === 'opening') later(() => strike(s, 'opening'), s.key === 'name' ? 500 : 1100)
      else strike(s, 'at once')
    }
  if (!still) el.dataset.live = ''

  window.addEventListener('scroll', onScroll, { passive: true })
  el.addEventListener('focusin', onFocus)
  const sizes = new ResizeObserver(() => measure())
  sizes.observe(el)
  sizes.observe(document.documentElement)

  // ---------- the picture ----------
  let inView = true
  const wake = () => (inView && !document.hidden ? scene?.start() : scene?.stop())
  const watch = new IntersectionObserver(([e]) => {
    inView = e.isIntersecting
    wake()
  })
  watch.observe(el)
  document.addEventListener('visibilitychange', wake)

  const face = getComputedStyle(el).getPropertyValue('--sign-face')
  const canvas = document.createElement('canvas')
  const ready = Promise.race([document.fonts.load(`700 24px ${face.split(',')[0]}`).catch(() => {}), new Promise((r) => setTimeout(r, 1500))])
  ready.then(() => {
    if (gone) return
    stage.append(canvas)
    scene = createScene(canvas, { first: m.first, second: m.second, rtl: m.rtl, words: m.words, font: face, still, rain: m.rain * (window.innerWidth < 640 ? 0.5 : 1), glitch: m.glitch })
    if (!scene) return canvas.remove()
    canvas.addEventListener('webglcontextlost', () => {
      scene?.stop()
      delete el.dataset.gl
    })
    measure()
    el.dataset.gl = ''
    wake()
  })

  return () => {
    gone = true
    window.removeEventListener('scroll', onScroll)
    el.removeEventListener('focusin', onFocus)
    document.removeEventListener('visibilitychange', wake)
    sizes.disconnect()
    watch.disconnect()
    cancelAnimationFrame(asked)
    for (const t of timers) clearTimeout(t)
    scene?.destroy()
    canvas.remove()
    delete el.dataset.live
    delete el.dataset.gl
    for (const s of signs) {
      delete s.node.dataset.lit
      delete s.node.dataset.how
    }
  }
}
