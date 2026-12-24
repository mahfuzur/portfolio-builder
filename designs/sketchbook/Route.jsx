import { useMemo } from 'react'
import Sketch from './Sketch'
import { mark } from './library'
import { schoolbooks, stretch, trail } from './scenes'
import { Out, Title } from './Bits'
import { PAGE_H, PAGE_W, leftStops, leftWay, padStops, padWay, rightStops, rightWay, survey } from './route'
import { script } from './model'
import s from './sketchbook.module.css'

// Pointing at a stop sends the paper plane there. It is one plane to the eye but one
// per page underneath, so it has to leave the first page before it enters the second.
function flyTo(e, side, share) {
  const book = e.currentTarget.closest('[data-book]')
  const li = e.currentTarget.closest('li')
  const st = book.style
  const from = book.dataset.plane || 'R'
  book.querySelector('li[data-here]')?.removeAttribute('data-here')
  li.dataset.here = ''
  book.dataset.plane = side
  st.setProperty('--fly-l', side === 'L' ? `${share}%` : '100%')
  st.setProperty('--fly-r', side === 'R' ? `${share}%` : '0%')
  st.setProperty('--wait-l', from === 'R' && side === 'L' ? '0.55s' : '0s')
  st.setProperty('--wait-r', from === 'L' && side === 'R' ? '0.55s' : '0s')
  st.setProperty('--fly', '0.9s')
}

const Plane = ({ className, ...rest }) => (
  <svg className={className} viewBox="0 0 48 40" aria-hidden="true" {...rest}>
    <path d="M3 4l42 16L3 36l8-16z" fill="#fffef9" />
    <path d="M11 20h34L3 36z" className={s.wing} />
    <path d="M3 4l42 16L3 36l8-16zM11 20h34" />
  </svg>
)

export default function Route({ side, stops, first, total, rtl, pad }) {
  const { at, map, tall, all } = useMemo(() => {
    if (pad) {
      // both halves of the sheet share one map; the first half draws it for the two of them
      const { at: every, half, all } = padStops(total)
      const top = side === 'L' ? 0 : half
      const map = survey(padWay(every), every)
      return { at: every.slice(first, first + stops.length).map(([x, y]) => [x, y - top]), map: { ...map, share: map.share.slice(first) }, tall: side === 'L' ? half : all - half, all }
    }
    const at = side === 'L' ? leftStops(stops.length) : rightStops(stops.length)
    return { at, map: survey((side === 'L' ? leftWay : rightWay)(at), at), all: PAGE_H }
  }, [side, stops, first, total, pad])
  const whole = !pad || side === 'L'
  return (
    <>
      {side === 'L' && <Title seed={41}>How I got here</Title>}
      {whole && (
        <div className={s.way} data-side={side} aria-hidden="true">
          <Sketch draw={map.draw} w={PAGE_W} h={all} seed={side === 'L' ? 43 : 44} still />
        </div>
      )}
      <ol className={s.stops} start={first + 1} data-side={side} style={pad ? { '--tall': `${tall}px` } : undefined}>
        {stops.map((it, i) => {
          const [x, y] = at[i]
          const last = first + i === total - 1
          const fly = (e) => flyTo(e, pad ? 'L' : side, map.share[i])
          const draw = it.stretch ? stretch : it.school ? schoolbooks : mark(it.sketch, it.seed)
          const under = [it.when, it.sub].filter(Boolean).join(' · ')
          return (
            <li key={i} data-flip={x > 300 !== rtl || undefined} data-tight={it.tight || undefined} style={{ '--x': `${rtl ? PAGE_W - x : x}px`, '--y': `${y}px` }} onPointerEnter={fly}>
              <button type="button" className={s.stopArt} onClick={fly} onFocus={fly} aria-label={`Send the paper plane to ${it.title}`}>
                <Sketch draw={draw} w={120} h={100} seed={44 + first + i} time={1.2} />
              </button>
              <Plane className={s.guest} />
              <div className={s.stopText}>
                {it.tight ? under && <p className={s.stopWhen}>{under}</p> : it.when && <p className={s.stopWhen}>{it.when}</p>}
                <h3 data-script={script(it.title) || undefined}>{it.url && !it.sub ? <Out href={it.url}>{it.title}</Out> : it.title}</h3>
                {!it.tight && it.sub && <p className={s.stopSub}>{it.url ? <Out href={it.url}>{it.sub}</Out> : it.sub}</p>}
                {it.showText && <p>{it.text}</p>}
                {it.showPoints && (
                  <ul>
                    {it.points.map((t, n) => (
                      <li key={n}>{t}</li>
                    ))}
                  </ul>
                )}
              </div>
              {!last && <Sketch draw={trail} w={40} h={200} seed={60 + first + i} stretch="xMidYMin slice" still className={s.trail} time={1} />}
            </li>
          )
        })}
      </ol>
      {whole && (
        <div className={`${s.way} ${s.sky}`} data-side={side} aria-hidden="true">
          <Plane className={s.flyer} data-side={side} style={{ offsetPath: `path("${map.d}")`, '--rest': (pad || side === 'R') && map.share.length ? `${map.share[map.share.length - 1]}%` : '100%' }} />
        </div>
      )}
    </>
  )
}
