import { memo, useEffect, useMemo, useRef } from 'react'
import { drawChart, drawLeg, workingOrder } from './thread'
import s from './cross-stitch.module.css'

const EDGE = 1 // spare crosses round the drawing, so no thread is cut off

// One charted picture. The chart is drawn once. While `active`, the legs that are due are added on top of
// what is already there, so a frame costs a handful of small stamps however many crosses there are.
// `pitch` only says that the size of a cross has changed and everything must be drawn afresh.
function Stitch({ w, h, art, active, reduced, colours, pitch, strength = 1 }) {
  const canvas = useRef(null)
  const tail = useRef(null)
  const state = useRef({ done: 0, drawn: '', g: null, cell: 0 })
  const steps = useMemo(() => art.flatMap(workingOrder), [art])

  useEffect(() => {
    const el = canvas.current
    const st = state.current
    st.done = Math.min(st.done, steps.length)
    const draw = () => {
      const css = parseFloat(getComputedStyle(el).width)
      if (!css) return
      const cell = (css * Math.min(window.devicePixelRatio || 1, 2)) / (w + EDGE * 2)
      el.width = Math.round(cell * (w + EDGE * 2))
      el.height = Math.round(cell * (h + EDGE * 2))
      st.g = el.getContext('2d')
      st.cell = cell
      if (!st.g) return
      st.g.setTransform(1, 0, 0, 1, Math.round(cell * EDGE), Math.round(cell * EDGE))
      drawChart(st.g, art.flat(), cell, strength)
      for (let i = 0; i < st.done; i++) drawLeg(st.g, steps[i], colours, cell)
    }
    st.draw = draw
    st.g = null
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return
        io.disconnect()
        if (!st.g) draw()
      },
      { rootMargin: '300px' }
    )
    io.observe(el)
    return () => io.disconnect()
  }, [art, steps, w, h, colours, pitch, strength])

  useEffect(() => {
    const st = state.current
    const end = tail.current
    if (!active) return
    end.style.display = 'none'
    if (st.done >= steps.length) return
    if (!st.g) st.draw()
    const upTo = (n) => {
      for (; st.done < n; st.done++) if (st.g) drawLeg(st.g, steps[st.done], colours, st.cell)
    }
    if (reduced) return upTo(steps.length)
    // by the clock and not by the frame: 0.8 seconds for a letter, about three for a picture
    const speed = steps.length / (600 + steps.length * 6)
    let last = 0
    let due = st.done
    let raf = requestAnimationFrame(function tick(now) {
      due += last ? Math.min(now - last, 100) * speed : 0
      last = now
      upTo(Math.min(steps.length, Math.floor(due)))
      if (st.done < steps.length) raf = requestAnimationFrame(tick)
    })
    return () => {
      cancelAnimationFrame(raf)
      if (st.done === 0 || st.done >= steps.length) return
      // left half done: the thread hangs from the last cross
      const [x, y, c] = steps[st.done - 1]
      const up = y > h - 9 // near the lower edge it lies the other way, clear of the words beneath
      end.style.display = 'block'
      end.style.transform = up ? 'scaleY(-1)' : ''
      end.style.left = `calc(${x} * var(--p))`
      end.style.top = `calc(${up ? y - 8 : y} * var(--p))`
      end.style.color = colours[c]
    }
  }, [active, reduced, steps, colours, h])

  return (
    <span className={s.stitch} style={{ '--w': w, '--h': h }} aria-hidden="true">
      <canvas ref={canvas} />
      <svg ref={tail} className={s.tail} viewBox="0 0 6 9" style={{ display: 'none' }}>
        <path d="M.6 .7C2.6 1.6 3.4 3 2.5 4.6S1.6 7 3.6 7.9" className={s.tailShade} transform="translate(.12 .2)" />
        <path d="M.6 .7C2.6 1.6 3.4 3 2.5 4.6S1.6 7 3.6 7.9" />
      </svg>
    </span>
  )
}
export default memo(Stitch)
