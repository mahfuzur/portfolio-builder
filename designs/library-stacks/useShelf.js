// How the shelf moves: wheel, drag, arrow keys and brass labels, always coming to rest with the
// edge of a book at the edge of the screen. Distances are counted from the near end of the shelf,
// so the same code serves a shelf that starts at the right.
import { useCallback, useEffect, useLayoutEffect, useRef } from 'react'

const QUICK = 120
const still = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

export function useShelf({ scroller, track, nav, open, rtl, onSection }) {
  const frame = useRef(0)
  const sign = rtl ? -1 : 1

  const pos = useCallback(() => Math.abs(scroller.current.scrollLeft), [scroller])
  const room = useCallback(() => scroller.current.scrollWidth - scroller.current.clientWidth, [scroller])
  const startOf = useCallback(
    (el) => {
      if (el.dataset.near !== undefined) return 0 // the volume on the stand is the near end
      const a = el.getBoundingClientRect()
      const b = track.current.getBoundingClientRect()
      return rtl ? b.right - a.right : a.left - b.left
    },
    [track, rtl]
  )
  // every place the shelf may stop: the near end, and the edge of each book and each open page
  const edges = useCallback(
    () => [0, ...[...track.current.querySelectorAll('[data-book], [data-end]')].flatMap((el) => {
      const panel = el.querySelector('[data-panel]')
      const at = [startOf(el)]
      if (panel && panel.offsetWidth && getComputedStyle(panel).position !== 'fixed') at.push(startOf(panel))
      return at
    })].map(Math.round),
    [track, startOf]
  )

  const glide = useCallback(
    (to, ms = QUICK) => {
      const el = scroller.current
      cancelAnimationFrame(frame.current)
      const from = pos()
      const goal = Math.max(0, Math.min(room(), Math.round(to)))
      const end = () => {
        el.scrollLeft = sign * goal
        el.style.scrollSnapType = ''
      }
      if (still() || Math.abs(goal - from) < 2) return end()
      el.style.scrollSnapType = 'none'
      const t0 = performance.now()
      const step = (t) => {
        const k = Math.min(1, (t - t0) / ms)
        if (k >= 1) return end()
        el.scrollLeft = sign * (from + (goal - from) * Math.max(0, k))
        frame.current = requestAnimationFrame(step)
      }
      frame.current = requestAnimationFrame(step)
    },
    [scroller, pos, room, sign]
  )

  // on to the next edge in the direction of travel
  const click = useCallback(
    (dir) => {
      const at = pos()
      const all = edges()
      const to = dir > 0 ? all.find((e) => e >= at - 2) : [...all].reverse().find((e) => e <= at + 2)
      glide(to ?? (dir > 0 ? room() : 0))
    },
    [edges, glide, pos, room]
  )

  // moves the shelf no further than it takes to see all of this book
  const reveal = useCallback(
    (el, now) => {
      const from = startOf(el)
      const to = from + el.getBoundingClientRect().width
      const wide = scroller.current.clientWidth
      const at = pos()
      let goal = at
      if (to > at + wide + 1) goal = Math.min(from, edges().find((e) => e >= to - wide - 1) ?? from)
      else if (from < at - 1) goal = from
      if (goal === at) return
      if (now) {
        cancelAnimationFrame(frame.current)
        scroller.current.style.scrollSnapType = ''
        scroller.current.scrollLeft = sign * goal
      } else glide(goal)
    },
    [startOf, scroller, pos, edges, glide, sign]
  )

  // Free shelf before the contact pocket (or after the last book) is made just wide enough for
  // the far end, too, to stop on the edge of a book. Then the brass labels are put under the
  // first book of their sections; `position: sticky` keeps them in sight from there.
  const layout = useCallback(() => {
    const box = scroller.current
    const row = track.current
    if (!box || !row) return
    row.style.setProperty('--free', '0px')
    const wide = box.clientWidth
    const last = row.querySelector('[data-end]')
    const far = row.scrollWidth - wide
    let free = 0
    if (far > 0) {
      const next = edges().find((e) => e >= far - 1)
      if (next !== undefined) free = Math.max(0, next - far)
    } else if (last) {
      const used = [...row.children].reduce((n, el) => Math.max(n, startOf(el) + el.getBoundingClientRect().width), 0)
      free = Math.min(420, Math.max(0, wide - used - 40))
    }
    row.style.setProperty('--free', `${free}px`)

    const plates = [...nav.current.querySelectorAll('a')]
    const spaces = [...nav.current.querySelectorAll('i')]
    // measured as single plates, whichever way they lie now
    const root = row.closest('[data-root]')
    root.dataset.nav = 'rail'
    const widths = plates.map((a) => a.getBoundingClientRect().width)
    const GAP = 8
    const EDGE = 16
    const total = widths.reduce((n, w) => n + w + GAP, EDGE * 2)
    const grid = window.matchMedia('(max-width: 699px)').matches || total > wide
    root.dataset.nav = grid ? 'grid' : 'rail'
    if (grid) return
    const stood = row.querySelector('[data-near]').getBoundingClientRect()
    const board = row.getBoundingClientRect()
    const nearLeft = rtl ? board.right - stood.right : stood.left - board.left
    let cursor = 0
    let before = EDGE
    let after = total - EDGE
    plates.forEach((a, i) => {
      const el = document.getElementById(a.hash.slice(1))
      const at = Math.max(i ? startOf(el.querySelector('[data-book], [data-end]')) : nearLeft, cursor + (i ? GAP : EDGE))
      after -= widths[i] + GAP
      spaces[i].style.width = `${at - cursor}px`
      a.style.insetInlineStart = `${before}px`
      a.style.insetInlineEnd = `${after + EDGE}px`
      cursor = at + widths[i]
      before += widths[i] + GAP
    })
  }, [scroller, track, nav, edges, startOf, rtl])

  // after books go back the shelf is shorter: rest on the nearest edge at once
  const settle = useCallback(() => {
    const at = pos()
    const near = edges().filter((e) => e <= room() + 1).reduce((a, e) => (Math.abs(e - at) < Math.abs(a - at) ? e : a), 0)
    cancelAnimationFrame(frame.current)
    scroller.current.style.scrollSnapType = ''
    scroller.current.scrollLeft = sign * near
  }, [scroller, pos, room, edges, sign])

  useLayoutEffect(() => {
    layout()
  }, [layout, open])

  useEffect(() => {
    const ro = new ResizeObserver(layout)
    ro.observe(scroller.current)
    document.fonts?.ready.then(() => scroller.current && layout())
    return () => ro.disconnect()
  }, [layout, scroller])

  // which section is in front
  useEffect(() => {
    const el = scroller.current
    let raf = 0
    const look = () => {
      raf = 0
      const parts = [...track.current.querySelectorAll('[data-section]')]
      const at = pos()
      const mid = at + el.clientWidth * 0.3
      let id = parts[0]?.id
      if (at > 2) for (const p of parts) if (startOf(p) <= mid) id = p.id
      if (room() > 4 && at >= room() - 2) id = parts[parts.length - 1]?.id
      onSection(id)
    }
    const on = () => (raf ||= requestAnimationFrame(look))
    look()
    el.addEventListener('scroll', on, { passive: true })
    return () => {
      cancelAnimationFrame(raf)
      el.removeEventListener('scroll', on)
    }
  }, [scroller, track, pos, room, startOf, onSection])

  // wheel and drag
  useEffect(() => {
    const el = scroller.current
    let idle = 0
    let drag = null
    let swallow = false

    const onWheel = (e) => {
      if (e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY) || !e.deltaY) return
      const at = pos()
      if (room() < 2 || (e.deltaY < 0 && at <= 0) || (e.deltaY > 0 && at >= room() - 1)) return
      e.preventDefault()
      cancelAnimationFrame(frame.current)
      el.style.scrollSnapType = 'none'
      const unit = e.deltaMode === 1 ? 32 : e.deltaMode === 2 ? el.clientWidth : 1
      el.scrollLeft = sign * Math.max(0, Math.min(room(), at + e.deltaY * unit))
      clearTimeout(idle)
      const dir = Math.sign(e.deltaY)
      idle = setTimeout(() => click(dir), 90)
    }
    const onDown = (e) => {
      swallow = false
      if (e.pointerType !== 'mouse' || e.button !== 0 || e.target.closest('[data-panel], nav, [data-slip]')) return
      drag = { x: e.clientX, at: pos(), moved: false, id: e.pointerId }
    }
    const onMove = (e) => {
      if (!drag) return
      const dx = (e.clientX - drag.x) * sign
      if (!drag.moved && Math.abs(dx) < 6) return
      if (!drag.moved) {
        drag.moved = true
        cancelAnimationFrame(frame.current)
        clearTimeout(idle)
        el.setPointerCapture(drag.id)
        el.style.scrollSnapType = 'none'
        el.dataset.dragging = ''
      }
      drag.dir = dx < 0 ? 1 : -1
      el.scrollLeft = sign * Math.max(0, Math.min(room(), drag.at - dx))
    }
    const onUp = () => {
      if (drag?.moved) {
        swallow = true
        delete el.dataset.dragging
        click(drag.dir)
      }
      drag = null
    }
    const onClick = (e) => {
      if (!swallow) return
      swallow = false
      e.preventDefault()
      e.stopPropagation()
    }
    el.addEventListener('wheel', onWheel, { passive: false })
    el.addEventListener('pointerdown', onDown)
    el.addEventListener('pointermove', onMove)
    el.addEventListener('pointerup', onUp)
    el.addEventListener('pointercancel', onUp)
    el.addEventListener('click', onClick, true)
    return () => {
      clearTimeout(idle)
      cancelAnimationFrame(frame.current)
      el.removeEventListener('wheel', onWheel)
      el.removeEventListener('pointerdown', onDown)
      el.removeEventListener('pointermove', onMove)
      el.removeEventListener('pointerup', onUp)
      el.removeEventListener('pointercancel', onUp)
      el.removeEventListener('click', onClick, true)
    }
  }, [scroller, pos, room, click, sign])

  return { glide, reveal, settle, startOf }
}
