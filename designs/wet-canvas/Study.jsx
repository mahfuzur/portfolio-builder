import { useEffect, useMemo, useRef, useState } from 'react'
import InPaint from './InPaint'
import Painting from './Painting'
import { study, STUDY_STAGES } from './paintings'
import { prefersStill } from './studio'
import s from './wet.module.css'

// construction lines first, then the boat itself: path, width, darkness
const PENCIL = [
  ['M200 0 L201 500 M0 312 C130 309 280 315 400 311 M0 166 C150 168 260 164 400 167', 0.8, 0.45],
  ['M52 346 C94 372 148 380 202 380 C262 380 322 370 364 342', 2.2, 1],
  ['M50 344 C140 354 270 355 366 341 M66 354 C120 372 280 378 352 351', 1.2, 0.7],
  ['M203 352 L204 62 M206 352 L208 64', 1.5, 0.9],
  ['M212 84 C226 170 268 262 314 322 C284 327 250 327 215 325 L212 84', 1.9, 1],
  ['M196 104 C186 180 156 262 112 320 C138 326 166 326 196 323 L196 104', 1.7, 0.95],
  ['M214 160 C228 158 236 160 243 164 M214 226 C238 223 260 226 277 230 M193 196 C182 195 172 197 166 201 M194 258 C176 256 158 259 146 264', 1, 0.6],
  ['M208 66 C224 74 238 64 256 71 C242 78 226 80 208 78', 1.4, 0.9],
  ['M22 412 C70 408 110 414 152 411 M212 432 C270 428 330 434 380 430 M58 466 C120 462 190 469 244 465 M250 398 C290 395 330 400 366 397', 1.4, 0.7],
  ['M218 118 L224 140 M218 146 L232 182 M218 176 L242 222 M218 208 L254 262 M218 242 L268 300 M218 276 L252 318', 0.9, 0.5],
]

/*
 * The study on the easel. It is a pencil drawing on arrival, is painted over while the reader stays,
 * and is corrected at the end.
 */
export default function Study({ P, steps }) {
  const root = useRef(null)
  const [stage, setStage] = useState(0)
  const strokes = useMemo(() => study(P), [P])

  useEffect(() => {
    if (prefersStill()) {
      setStage(2)
      return
    }
    const last = root.current.querySelector('[data-step]:last-child')
    const timers = []
    let raf = 0
    let here = false
    const reach = (n) => setStage((old) => Math.max(old, n))
    const read = () => {
      raf = 0
      const h = window.innerHeight
      const top = root.current.getBoundingClientRect().top
      if (!here && top < h * 0.45) {
        here = true
        timers.push(setTimeout(() => reach(1), 1800))
        // with a single step there is nothing to scroll to, so staying is enough
        if (steps.length === 1) timers.push(setTimeout(() => reach(2), 8000))
      }
      if (steps.length > 1 && last.getBoundingClientRect().top < h * 0.7) reach(2)
      else if (root.current.getBoundingClientRect().bottom < h) reach(2)
    }
    const onScroll = () => (raf ||= requestAnimationFrame(read))
    window.addEventListener('scroll', onScroll, { passive: true })
    read()
    return () => {
      window.removeEventListener('scroll', onScroll)
      cancelAnimationFrame(raf)
      timers.forEach(clearTimeout)
    }
  }, [steps])

  return (
    <section ref={root} id="study" className={s.study} data-stage={stage}>
      <div className={s.easel}>
        <div className={s.board}>
          <svg viewBox="0 0 400 500" className={s.pencil} aria-hidden="true">
            {PENCIL.map(([d, width, dark], i) => (
              <path key={i} d={d} pathLength="1" strokeWidth={width} opacity={dark} style={{ '--i': i }} />
            ))}
          </svg>
          <Painting
            strokes={strokes}
            until={STUDY_STAGES[stage]}
            clear
            className={s.fill}
            label="A study of a small sailing boat. It starts as a pencil drawing and is painted over while you read."
          />
          <svg viewBox="0 0 400 500" className={s.marks} aria-hidden="true">
            <path pathLength="1" d="M42 446 C24 414 72 396 116 400 C160 404 176 430 150 446 C116 464 56 464 40 438" />
          </svg>
        </div>
      </div>
      <div className={s.steps}>
        {steps.map(([title, text], i) => (
          <div key={title} data-step="">
            <h2>
              <InPaint c={P.PRU} seed={i + 2}>
                {title}
              </InPaint>
            </h2>
            {text.map((t, k) => (
              <p key={k}>{t}</p>
            ))}
          </div>
        ))}
      </div>
    </section>
  )
}
