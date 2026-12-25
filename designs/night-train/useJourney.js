// Ties the drawing to the scroll. Nothing here runs on a clock: a scroll event asks for one frame, the
// frame reads the scroll position, and every moving thing is placed from that one number.
// With reduced motion the country stands still and the platforms lie one below the other, read by plain scrolling.
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { arrive, carry, LEAD_IN, plan, ride, SIGNAL, stopAt } from './journey'

const useLayout = typeof window === 'undefined' ? useEffect : useLayoutEffect
const clamp = (n, a = 0, b = 1) => Math.min(b, Math.max(a, n))
const smooth = (t) => t * t * (3 - 2 * t)
const px = (n) => `${Math.round(n * 100) / 100}px`

export function useJourney(count, rtl) {
  const root = useRef(null)
  const [live, setLive] = useState(false)
  const [at, setAt] = useState(-1)
  const api = useRef({ go() {} })

  useLayout(() => setLive(true), [])

  useLayout(() => {
    if (!live) return
    const el = root.current
    const one = (q) => el.querySelector(q)
    const all = (q) => [...el.querySelectorAll(q)]
    const track = one('[data-track]')
    const stage = one('[data-stage]')
    const glass = one('[data-glass]')
    const table = one('[data-table]')
    const ticket = one('[data-ticket]')
    const signal = one('[data-signal]')
    const layers = all('[data-speed]')
    const stations = all('[data-station]')
    const pools = all('[data-pool]')
    const mark = one('[data-mark]')
    const stopMarks = all('[data-stop]')
    const still = window.matchMedia('(prefers-reduced-motion: reduce)')
    const way = rtl ? -1 : 1

    let line = null
    let size = {}
    let frame = 0
    let tween = 0
    let shown = -2
    let marks = []

    const top = () => track.getBoundingClientRect().top + window.scrollY
    const now = () => clamp(window.scrollY - top(), 0, size.end)

    // for reduced motion: where the top of each platform lies in one long column
    const column = () => {
      let y = size.lead
      return size.tall.map((h) => {
        const from = y
        y += h
        return from
      })
    }

    const measure = (keep) => {
      const before = line && { s: now(), line, column: size.column, calm: size.calm }
      const screen = stage.clientHeight
      const height = glass.clientHeight
      const u = height / 100
      el.style.setProperty('--u', px(u))
      const tall = stations.map((x) => x.offsetHeight)
      const over = tall.map((h) => Math.max(0, h - height))
      line = plan({ count, screen, over })
      const calm = still.matches
      size = { u, height, width: glass.clientWidth, tall, over, calm, lead: height + screen * 0.2 }
      size.column = column()
      size.end = !count ? 0 : calm ? size.lead + tall.reduce((a, b) => a + b, 0) - height : line.length
      // the ticket: held up large at first, then lying at its place on the table
      const card = ticket.offsetHeight
      const shelf = table.offsetTop
      const wide = stage.clientWidth
      const grow = Math.max(1, Math.min(wide < 600 ? 1 : wide < 1000 ? 1.3 : 1.42, (wide * 0.92) / ticket.offsetWidth, (screen * 0.46) / card))
      const phone = wide < 600
      // a full ticket is drawn a little smaller to lie on the table whole; on a phone's sill only the name shows
      const lie = phone ? 1 : Math.min(1, Math.max(0.7, (screen - shelf - 18) / card))
      const named = ticket.querySelector('h1').getBoundingClientRect().bottom - ticket.getBoundingClientRect().top
      const rest = phone ? Math.min(shelf + 12, screen - named - 7) : shelf + Math.max(9, (screen - shelf - card * lie) / 2)
      size.ticket = { rest, lie, up: Math.min(rest, screen - card * grow - (phone ? 14 : 26)), grow }
      el.style.setProperty('--cue', px(size.ticket.up))
      marks = stopMarks.map((m) => m.offsetLeft + m.offsetWidth / 2)
      track.style.height = px(size.end + screen)
      if (keep && before && before.calm === calm) {
        const s = calm
          ? (() => {
              const i = before.column.findLastIndex((y) => before.s >= y)
              return i < 0 ? before.s : size.column[i] + before.s - before.column[i]
            })()
          : carry(before.line, line, before.s)
        if (Math.abs(s - before.s) > 1) window.scrollTo(0, top() + s)
      }
      draw()
    }

    const draw = () => {
      const s = now()
      const { u, calm } = size
      const r = ride(line, s)
      let x = r.x
      let stop = r.stop
      let along = r.along
      if (calm) {
        x = 150
        stop = size.column.findLastIndex((y) => s >= y - size.height * 0.5)
        along = stop
      }
      // before the first platform is reached nothing is "here" yet
      const here = calm || r.held || r.along > r.stop - 0.4 ? stop : stop - 1

      for (const l of layers) l.style.transform = `translate3d(${px(-x * l.dataset.speed * u)},0,0)`
      stations.forEach((node, i) => {
        if (calm) node.style.transform = `translate3d(0,${px(size.column[i] - s)},0)`
        else {
          const down = i < r.stop ? size.over[i] : i === r.stop ? r.reading : 0
          node.style.transform = `translate3d(${px(way * (stopAt(i) - x) * u)},${px(-down)},0)`
        }
        node.toggleAttribute('data-go', !calm && i < count - 1 && (i < r.stop || (i === r.stop && r.leaving)))
      })
      pools.forEach((node, i) => {
        node.style.transform = calm ? `translate3d(0,0,0)` : `translate3d(${px(way * (stopAt(i) - x) * u)},0,0)`
        node.style.visibility = calm && i !== stop ? 'hidden' : 'visible'
      })
      signal?.toggleAttribute('data-go', x > LEAD_IN - SIGNAL - 21)
      el.style.setProperty('--lean', `${calm ? 0 : Math.round(way * r.lean * 100) / 100}deg`)

      // the ticket is laid down over the first two thirds of a screen
      const t = size.ticket
      let laid = count ? smooth(clamp(s / (size.end ? Math.min(size.end, stage.clientHeight * 0.7) : 1))) : 0
      if (calm) laid = laid > 0.35 ? 1 : 0
      const g = t.grow + (t.lie - t.grow) * laid
      ticket.style.transform = `translate(-50%, ${px(t.up + (t.rest - t.up) * laid)}) scale(${Math.round(g * 1000) / 1000})`
      el.toggleAttribute('data-away', laid > 0.12)

      if (mark && marks.length) {
        const a = Math.max(0, Math.floor(along))
        const f = along - Math.floor(along)
        const from = along < 0 ? marks[0] - way * 46 : marks[a]
        const to = along < 0 ? marks[0] : marks[Math.min(a + 1, marks.length - 1)]
        mark.style.transform = `translate3d(${px(from + (to - from) * f)},0,0)`
      }
      if (here !== shown) {
        shown = here
        setAt(here)
      }
    }

    const wake = () => {
      if (!frame)
        frame = requestAnimationFrame(() => {
          frame = 0
          draw()
        })
    }
    const halt = () => {
      cancelAnimationFrame(tween)
      tween = 0
    }
    const scrollTo = (s, glide) => {
      halt()
      const to = Math.round(top() + s)
      const from = window.scrollY
      if (!glide || size.calm || Math.abs(to - from) < 4) return window.scrollTo(0, to)
      const time = Math.min(2600, 900 + (Math.abs(to - from) / stage.clientHeight) * 260)
      const began = performance.now()
      const run = (t) => {
        const q = clamp((t - began) / time)
        window.scrollTo(0, from + (to - from) * smooth(q))
        tween = q < 1 ? requestAnimationFrame(run) : 0
      }
      tween = requestAnimationFrame(run)
    }
    const goto = (i, down = 0, glide = false) => {
      if (i < 0 || i >= count) return
      scrollTo(size.calm ? size.column[i] + Math.min(down, size.over[i]) : arrive(line, i, down), glide)
    }
    api.current = { go: (i) => goto(i, 0, true) }

    // the train goes to whatever the keyboard reaches
    const onFocus = (e) => {
      const node = e.target.closest('[data-station]')
      const i = stations.indexOf(node)
      if (i < 0 || !e.target.matches(':focus-visible')) return
      const bring = () => {
        const box = e.target.getBoundingClientRect()
        const y = box.top - node.getBoundingClientRect().top
        goto(i, y + box.height > size.height * 0.86 ? y - size.height * 0.4 : 0)
      }
      bring()
      requestAnimationFrame(bring) // once more, after the browser has done its own scrolling
    }
    const byHash = () => stations.findIndex((x) => `#${x.id}` === decodeURIComponent(window.location.hash))
    const onHash = () => goto(byHash())
    const onSize = () => measure(true)
    // the stage must never be scrolled by itself
    const onInner = () => {
      stage.scrollTop = stage.scrollLeft = glass.scrollTop = glass.scrollLeft = 0
    }

    measure(false)
    if (byHash() >= 0) onHash()
    draw()

    const watch = new ResizeObserver(onSize)
    for (const x of [stage, ticket, ...stations]) watch.observe(x)
    window.addEventListener('scroll', wake, { passive: true })
    window.addEventListener('hashchange', onHash)
    window.addEventListener('wheel', halt, { passive: true })
    window.addEventListener('touchstart', halt, { passive: true })
    window.addEventListener('keydown', halt)
    el.addEventListener('focusin', onFocus)
    stage.addEventListener('scroll', onInner)
    glass.addEventListener('scroll', onInner)
    still.addEventListener('change', onSize)
    return () => {
      cancelAnimationFrame(frame)
      halt()
      watch.disconnect()
      window.removeEventListener('scroll', wake)
      window.removeEventListener('hashchange', onHash)
      window.removeEventListener('wheel', halt)
      window.removeEventListener('touchstart', halt)
      window.removeEventListener('keydown', halt)
      el.removeEventListener('focusin', onFocus)
      stage.removeEventListener('scroll', onInner)
      glass.removeEventListener('scroll', onInner)
      still.removeEventListener('change', onSize)
    }
  }, [live, count, rtl])

  const go = useCallback((i) => api.current.go(i), [])
  return { root, live, at, go }
}

