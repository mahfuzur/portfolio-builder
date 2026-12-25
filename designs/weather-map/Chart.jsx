import { memo, useLayoutEffect, useEffect, useMemo, useRef } from 'react'
import { crowded, weather } from './field'
import s from './chart.module.css'

const useBrowserLayout = typeof window === 'undefined' ? useEffect : useLayoutEffect
const RINGS = 28 // more year labels than any chart shows at once
const pc = (v, of) => `${Math.round((v / of) * 1e4) / 100}%`

// The drawing, and the buttons that lie over it. React draws it once for each layout;
// after that `painter.current(t)` moves it without React.
function Chart({ land, t, painter, stop, show, focus, onPick }) {
  const { m, W, H, stations, small } = land
  const root = useRef(null)
  // the first frame of this layout; whole numbers keep the built page small
  const first = useMemo(() => weather(land, t.current, typeof window === 'undefined' ? 0 : 1), [land, t])

  useBrowserLayout(() => {
    const el = root.current
    const one = (k) => el.querySelector(`[data-p="${k}"]`)
    const all = (k) => [...el.querySelectorAll(`[data-p="${k}"]`)]
    const iso = one('iso')
    const barbs = one('barbs')
    const rings = all('ring')
    const letters = all('letter')
    const lines = all('line')
    const teeth = all('teeth')
    const fronts = all('front')
    const names = all('name')
    const still = one('still')
    const stillName = one('still-name')
    painter.current = (time) => {
      const f = weather(land, time)
      iso.setAttribute('d', f.iso)
      barbs.setAttribute('d', f.barbs)
      rings.forEach((node, i) => {
        const r = f.rings[i]
        node.style.opacity = r ? r.o : 0
        if (!r) return
        node.setAttribute('x', r.x)
        node.setAttribute('y', r.y)
        node.toggleAttribute('data-sea', r.sea)
        if (node.textContent !== r.text) node.textContent = r.text
      })
      letters.forEach((node, i) => {
        const l = f.letters[i]
        node.setAttribute('x', l.x)
        node.setAttribute('y', l.y)
        node.style.opacity = l.o
        node.toggleAttribute('data-sea', l.sea)
      })
      fronts.forEach((node, i) => {
        const w = f.fronts[i]
        node.style.opacity = w.o
        names[i].style.opacity = w.o
        names[i].style.visibility = w.o > 0.4 ? 'visible' : 'hidden'
        if (!w.o) return
        lines[i].setAttribute('d', w.line)
        teeth[i].setAttribute('d', w.teeth)
        names[i].style.left = pc(w.x, W)
        names[i].style.top = pc(w.y, H)
      })
      if (still) {
        still.style.opacity = f.still
        stillName.style.opacity = f.still
        stillName.style.visibility = f.still > 0.4 ? 'visible' : 'hidden'
      }
    }
    painter.current(t.current)
    return () => {
      painter.current = null
    }
  }, [land, painter, t, W, H])

  // a neighbour's name gives way when the chart is busy just there; its circle stays, and still opens
  const quiet = useMemo(() => show.map((v, i) => (v === 'past' || v === 'next') && crowded(land, show, i, stop)), [land, show, stop])
  const seen = (o) => ({ opacity: o, visibility: o > 0.4 ? 'visible' : 'hidden' })
  const isOpen = (kind, i) => focus?.kind === kind && focus.i === i

  return (
    <div ref={root} className={s.chart} data-small={small || undefined}>
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
        <path className={s.land} d={land.coast} fillRule="evenodd" />
        <path className={s.net} d={land.net} />
        <g className={s.air}>
          <path data-p="iso" className={s.iso} d={first.iso} />
          <path data-p="barbs" className={s.barbs} d={first.barbs} />
          {stations.map((p, i) => (
            <g key={i}>
              <circle className={s.town} data-state={show[i]} cx={p.x.toFixed(1)} cy={p.y.toFixed(1)} r={small ? 4 : 4.6} />
              {(show[i] === 'past' || show[i] === 'gone') && <circle className={s.dot} cx={p.x.toFixed(1)} cy={p.y.toFixed(1)} r="1.3" />}
            </g>
          ))}
          {land.still && (
            <g data-p="still" style={{ opacity: first.still }}>
              <path className={s.cold} d={land.still.line[0]} />
              <path className={s.warm} d={land.still.line[1]} />
              <path className={s.coldFill} d={land.still.teeth[0]} />
              <path className={s.warmFill} d={land.still.teeth[1]} />
            </g>
          )}
          {m.fronts.map((f, i) => (
            <g key={f.id} data-p="front" data-open={isOpen('front', i) || undefined} style={{ opacity: first.fronts[i].o }}>
              <path data-p="line" className={f.warm ? s.warm : s.cold} d={first.fronts[i].line} />
              <path data-p="teeth" className={f.warm ? s.warmFill : s.coldFill} d={first.fronts[i].teeth} />
            </g>
          ))}
          {Array.from({ length: m.years ? RINGS : 0 }, (_, i) => (
            <text key={i} data-p="ring" className={s.ring} data-sea={first.rings[i]?.sea ? '' : undefined} x={first.rings[i]?.x || 0} y={first.rings[i]?.y || 0} dy=".34em" style={{ opacity: first.rings[i]?.o || 0 }}>
              {first.rings[i]?.text}
            </text>
          ))}
          {m.systems.map((y, i) => (
            <text key={y.id} data-p="letter" className={s.letter} data-sea={first.letters[i].sea ? '' : undefined} x={first.letters[i].x} y={first.letters[i].y} dy=".36em" style={{ opacity: first.letters[i].o }}>
              {y.kind === 'job' ? 'L' : 'H'}
            </text>
          ))}
          {land.calm && m.outside && (
            <text className={s.letter} data-sea={land.wet(land.calm.x, land.calm.y) ? '' : undefined} x={land.calm.x.toFixed(1)} y={land.calm.y.toFixed(1)} dy=".36em">
              H
            </text>
          )}
        </g>
      </svg>

      <div className={s.over} data-over>
        {m.systems.map((y, i) => (
          <button
            key={y.id}
            type="button"
            className={s.station}
            data-side={stations[i].side}
            data-state={show[i]}
            data-quiet={quiet[i] || undefined}
            data-open={isOpen('system', i) || undefined}
            style={{ left: pc(stations[i].x, W), top: pc(stations[i].y, H) }}
            onClick={() => onPick('system', i)}
          >
            <span className={s.town} dir="auto">
              {y.name}
            </span>
            <span className={s.sr}>{y.dates && `, ${y.dates}`}</span>
          </button>
        ))}
        {land.calm && m.outside && (
          <button type="button" className={s.high} data-open={isOpen('outside', 0) || undefined} style={{ left: pc(land.calm.x, W), top: pc(land.calm.y, H) }} onClick={() => onPick('outside', 0)}>
            <span>Outside work</span>
          </button>
        )}
        {m.fronts.map((f, i) => (
          <button
            key={f.id}
            type="button"
            data-p="name"
            className={s.front}
            data-warm={f.warm || undefined}
            data-open={isOpen('front', i) || undefined}
            style={{ left: pc(first.fronts[i].x || 0, W), top: pc(first.fronts[i].y || 0, H), ...seen(first.fronts[i].o) }}
            onClick={() => onPick('front', i)}
          >
            <span dir="auto">{f.name}</span>
          </button>
        ))}
        {land.still && (
          <button
            type="button"
            data-p="still-name"
            className={s.front}
            data-open={isOpen('side', 0) || undefined}
            style={{ left: pc(land.still.x, W), top: pc(land.still.y, H), ...seen(first.still) }}
            onClick={() => onPick('side', 0)}
          >
            <span dir="auto">{m.side.name}</span>
          </button>
        )}
      </div>
    </div>
  )
}

export default memo(Chart)
