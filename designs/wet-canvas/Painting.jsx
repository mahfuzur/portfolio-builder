import { useEffect, useRef } from 'react'
import { advance, compile, duration, paint2d } from './strokes'
import { closeStudio, openStudio, prefersStill, renderTo } from './studio'
import { PAPER } from './pigments'

/*
 * A generated painting. It paints itself when it comes into view, then costs nothing.
 * strokes: array, or a function of ({ w, h, host }) in CSS pixels. Keep it the same object between renders.
 * until:   stop the clock here (seconds), for paintings that are finished in stages
 * clear:   leave the ground transparent, so the wall shows between the strokes
 * long:    the longest side the bitmap may have
 */
export default function Painting({ strokes, until = Infinity, long = 1800, clear = false, ground = PAPER, className, label }) {
  const host = useRef(null)
  const untilRef = useRef(until)
  const wake = useRef(null)

  useEffect(() => {
    untilRef.current = until
    wake.current?.()
  }, [until])

  useEffect(() => {
    const el = host.current
    const out = el.querySelector('canvas')
    const still = prefersStill()
    const studio = openStudio()
    let surface, compiled, total, W, H, cssW, cssH, raf, prev, timer
    let t = 0
    let seen = false
    let visible = false
    let dry = false // finished: the bitmap is all that is kept
    let alive = true

    const present = (all) => {
      const d = surface.dirty
      if (!all && !d) return
      const pad = 3
      const x = all ? 0 : Math.max(0, d[0] - pad)
      const y = all ? 0 : Math.max(0, d[1] - pad)
      const w = all ? W : Math.min(W, d[2] + pad) - x
      const h = all ? H : Math.min(H, d[3] + pad) - y
      const [src, , sy] = renderTo(studio, surface, W, H, { clear, ground, region: [x, y, w, h] })
      const ctx = out.getContext('2d')
      ctx.clearRect(x, y, w, h)
      ctx.drawImage(src, x, sy + y, w, h, x, y, w, h)
      surface.dirty = null
    }
    const store = () => {
      if (t < total) return
      dry = true
      surface.dispose()
      surface = null
    }

    const frame = (now) => {
      raf = 0
      if (!surface) return
      const dt = Math.min(0.05, (now - (prev || now)) / 1000)
      prev = now
      const goal = Math.min(total, untilRef.current)
      if (t < goal) {
        // a reader who scrolls quickly should not wait for the paint to catch up
        t = Math.min(goal, t + dt * Math.max(1, (goal - t) * 0.8))
        advance(surface, compiled, t)
        present()
      }
      if (t < goal && visible) raf = requestAnimationFrame(frame)
      else {
        prev = 0
        store()
      }
    }

    const finish = () => {
      t = Math.min(total, still ? untilRef.current : Math.max(t, Math.min(total, untilRef.current)))
      advance(surface, compiled, t)
      present(true)
      store()
    }

    // no WebGL: the same strokes with the 2D context, as far as the clock allows
    let shown = -1
    const plain = () => {
      const due = compiled.filter((s) => s.at < untilRef.current)
      if (due.length === shown) return
      shown = due.length
      const ctx = out.getContext('2d')
      ctx.clearRect(0, 0, W, H)
      if (!clear) {
        ctx.fillStyle = ground
        ctx.fillRect(0, 0, W, H)
      }
      paint2d(ctx, due)
    }

    const update = () => {
      if (!seen || !compiled || dry) return
      if (!studio) plain()
      else if (still) finish()
      else if (!raf && visible) raf = requestAnimationFrame(frame)
    }
    wake.current = update

    const build = () => {
      const w = el.offsetWidth
      const h = el.offsetHeight
      if (!w || !h) return
      cssW = w
      cssH = h
      const dpr = Math.min(window.devicePixelRatio || 1, 2, long / Math.max(w, h))
      W = out.width = Math.max(1, Math.round(w * dpr))
      H = out.height = Math.max(1, Math.round(h * dpr))
      compiled = compile(typeof strokes === 'function' ? strokes({ w, h, host: el }) : strokes, W, H)
      total = duration(compiled)
      surface?.dispose()
      surface = studio ? studio.surface(W, H) : null
      dry = false
      shown = -1
    }

    const io = new IntersectionObserver(
      ([e]) => {
        visible = e.isIntersecting
        if (!visible) return
        if (!seen) {
          seen = true
          build()
        }
        update()
      },
      { threshold: 0.06 }
    )

    const ro = new ResizeObserver(() => {
      if (!seen || (Math.abs(el.offsetWidth - cssW) < 2 && Math.abs(el.offsetHeight - cssH) < 2)) return
      clearTimeout(timer)
      timer = setTimeout(() => {
        if (!el.offsetWidth || !el.offsetHeight) return
        build()
        if (surface) finish()
        else if (compiled) plain()
      }, 180)
    })

    document.fonts.ready.then(() => {
      if (!alive) return
      io.observe(el)
      ro.observe(el)
    })

    return () => {
      alive = false
      cancelAnimationFrame(raf)
      clearTimeout(timer)
      io.disconnect()
      ro.disconnect()
      surface?.dispose()
      closeStudio()
      wake.current = null
    }
  }, [strokes, clear, ground, long])

  return (
    <span ref={host} className={className} role={label ? 'img' : undefined} aria-label={label || undefined} aria-hidden={label ? undefined : true}>
      <canvas />
    </span>
  )
}
