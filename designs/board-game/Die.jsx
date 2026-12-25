// A rounded cube with drilled pips. It lies in the button and is thrown out over the board.
// Lit pips are steps still to walk; walked ones go dark.
import { forwardRef, useImperativeHandle, useLayoutEffect, useRef } from 'react'
import { FACES, PIPS, attitude, css3d, fall, lightOn } from './die'
import s from './game.module.css'

export default forwardRef(function Die({ face, lit }, handle) {
  const flight = useRef(null)
  const cube = useRef(null)
  const shade = useRef(null)
  const frame = useRef(0)

  const turn = (m) => {
    cube.current.style.transform = css3d(m)
    for (const el of cube.current.querySelectorAll('[data-face]')) el.style.filter = `brightness(${lightOn(m, el.dataset.face).toFixed(3)})`
  }
  useLayoutEffect(() => {
    if (!frame.current) turn(attitude(face))
  }, [face])
  useLayoutEffect(() => () => cancelAnimationFrame(frame.current), [])

  useImperativeHandle(handle, () => ({
    // Drops the die from above the window onto `spot` (window coordinates), then brings it back.
    // `struck` is called on the first bounce. Resolves when the number can be read.
    throwTo(n, spot, ms, struck) {
      cancelAnimationFrame(frame.current)
      const home = flight.current.parentElement.getBoundingClientRect()
      const x1 = spot.x - (home.left + home.width / 2)
      const y1 = spot.y - (home.top + home.height / 2)
      const high = spot.y + 160
      const big = spot.scale
      const began = performance.now()
      let hit = false
      return new Promise((done) => {
        const step = (now) => {
          const t = Math.min(1, (now - began) / ms)
          const h = fall(t)
          const go = 1 - (1 - Math.min(1, t / 0.9)) ** 2
          if (!hit && t >= 0.4) {
            hit = true
            struck?.()
          }
          flight.current.style.transform = `translate(${x1 - (1 - go) * spot.drift}px, ${y1 - h * high}px) scale(${big})`
          shade.current.style.transform = `translate(${x1 - (1 - go) * spot.drift}px, ${y1}px) scale(${big * (1 - h * 0.6)})`
          shade.current.style.opacity = 0.42 * (1 - h)
          turn(attitude(n, 11 * Math.max(0, 1 - t / 0.9) ** 1.5))
          if (t < 1) frame.current = requestAnimationFrame(step)
          else done()
        }
        frame.current = requestAnimationFrame(step)
      }).then(
        () =>
          new Promise((done) =>
            setTimeout(() => {
              done()
              if (!flight.current) return
              const from = performance.now()
              const back = (now) => {
                const t = Math.min(1, (now - from) / 420)
                const e = t < 0.5 ? 2 * t * t : 1 - 2 * (1 - t) ** 2
                flight.current.style.transform = t < 1 ? `translate(${x1 * (1 - e)}px, ${y1 * (1 - e) - Math.sin(e * Math.PI) * 50}px) scale(${big + (1 - big) * e})` : ''
                shade.current.style.opacity = 0.42 * Math.max(0, 1 - t * 3)
                if (t < 1) frame.current = requestAnimationFrame(back)
                else {
                  frame.current = 0
                  shade.current.style.cssText = ''
                }
              }
              frame.current = requestAnimationFrame(back)
            }, 380)
          )
      )
    },
  }))

  return (
    <span className={s.dieHome} aria-hidden="true">
      <span ref={shade} className={s.dieShade} />
      <span ref={flight} className={s.flight}>
        <span ref={cube} className={s.cube}>
          {Object.entries(FACES).map(([n, m]) => (
            <span key={n} className={s.side} data-face={n} style={{ transform: `${css3d(m)} translateZ(var(--half))` }}>
              {PIPS[n].map(([x, y], i) => (
                <i key={i} data-spent={+n === face && i >= lit ? '' : undefined} data-top={+n === face ? '' : undefined} style={{ left: `${50 + x * 25}%`, top: `${50 + y * 25}%` }} />
              ))}
            </span>
          ))}
          {Object.entries(FACES).map(([n, m]) => (
            <span key={`c${n}`} className={s.core} data-face={n} style={{ transform: `${css3d(m)} translateZ(calc(var(--half) * .93))` }} />
          ))}
        </span>
      </span>
    </span>
  )
})
