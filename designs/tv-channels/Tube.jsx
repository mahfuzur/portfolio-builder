// The picture tube: the bulging glass, the picture on it, the snow between channels, and the number the set
// writes in the corner.
import { useEffect, useLayoutEffect, useRef } from 'react'
import Card from './Cards'
import s from './screen.module.css'

// one outline for the glass, in fractions of its box: sides that bulge, corners that are round
const OUTLINE = 'M.06 .022Q.5 -.012 .94 .022Q.976 .026 .981 .072Q1.010 .5 .981 .928Q.976 .974 .94 .978Q.5 1.012 .06 .978Q.024 .974 .019 .928Q-.010 .5 .019 .072Q.024 .026 .06 .022Z'

const useBeforePaint = typeof window === 'undefined' ? useEffect : useLayoutEffect

// Snow: grey noise in short dashes. It runs only while it is on the glass, a quarter of a second at a time.
function Snow() {
  const ref = useRef(null)
  useBeforePaint(() => {
    const ctx = ref.current?.getContext('2d')
    if (!ctx) return
    const { width: w, height: h } = ref.current
    const img = ctx.createImageData(w, h)
    let frame = 0
    let last = -1e9
    const draw = (t) => {
      frame = requestAnimationFrame(draw)
      if (t - last < 45) return
      last = t
      let v = 0
      for (let i = 0; i < w * h; i++) {
        if (Math.random() < 0.55) v = 48 + Math.random() * 124
        img.data[i * 4] = v * 0.94
        img.data[i * 4 + 1] = v * 1.02
        img.data[i * 4 + 2] = v * 0.98
        img.data[i * 4 + 3] = 255
      }
      ctx.putImageData(img, 0, 0)
    }
    draw(performance.now())
    return () => cancelAnimationFrame(frame)
  }, [])
  return <canvas ref={ref} className={s.snow} width="200" height="150" aria-hidden="true" />
}

export default function Tube({ m, at, card, phase, stepped, next }) {
  const c = m.channels[at]
  const press = (e) => {
    if (e.target.closest('a')) return
    if (window.getSelection()?.toString()) return
    next()
  }
  return (
    <div className={s.tube}>
      <svg className={s.mask} viewBox="0 0 1 1" preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <clipPath id="tv-glass" clipPathUnits="objectBoundingBox">
            <path d={OUTLINE} />
          </clipPath>
        </defs>
        <path d={OUTLINE} className={s.gasket} />
      </svg>
      {/* pressing the glass is a shortcut: the same thing is a button on the set and the space bar */}
      <div className={s.glass} onClick={press} data-phase={phase}>
        <div className={s.picture} aria-live={stepped ? 'polite' : 'off'} aria-atomic="true">
          <p className={s.sr}>{`Channel ${c.n}, ${c.title}${c.part ? `, ${c.part.toLowerCase()}` : ''}. Card ${card + 1} of ${c.cards.length}.`}</p>
          <Card key={`${at}-${card}`} card={c.cards[card]} m={m} at={card} />
        </div>
        {phase === 'snow' && <Snow />}
        <p className={s.number} aria-hidden="true">
          {c.n}
        </p>
        {c.cards.length > 1 && (
          <p className={s.count} aria-hidden="true">
            {`${card + 1}/${c.cards.length}`}
          </p>
        )}
        <div className={s.lines} />
        <div className={s.hum} />
        <div className={s.shine} />
        <div className={s.power}>
          <i />
        </div>
      </div>
    </div>
  )
}
