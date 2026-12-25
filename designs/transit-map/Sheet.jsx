// The printed sheet: the drawing itself, which is hidden from screen readers, and one button for each stop.
import { memo } from 'react'
import { Symbol, lineStyle } from './Marks'
import s from './transit.module.css'

const at = (p) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`
const move = (p, d, by) => [p[0] + d[0] * by, p[1] + d[1] * by]

// How far the ink of a line has come, and when the pen passes a given point of it.
const reached = (ink, length) => Boolean(ink && ink.to >= length - 1)
const passes = (ink, length) => (ink && ink.ms && length > ink.from ? Math.round((ink.ms * (length - ink.from)) / (ink.to - ink.from)) : 0)
// a stop is inked with the first of its lines that has come this far
function state(stop, map, inks) {
  const hits = stop.spots.map((q) => ({ i: q.line, l: map.lines[q.line].at[stop.id] })).filter((q) => reached(inks[q.i], q.l))
  return hits.length ? { in: true, wait: Math.min(...hits.map((q) => passes(inks[q.i], q.l))) } : { in: false, wait: 0 }
}

function Mark({ stop, model, map, inks, closed }) {
  const { p, ends, ring, side, id } = stop
  const face = stop.label?.face || side
  const way = face[0] * side[0] + face[1] * side[1] < 0 ? -1 : 1
  if (!ring) {
    const i = stop.spots[0].line
    const st = state(stop, map, inks)
    const from = move(p, side, stop.first ? -way * 13 : way * 2)
    return <path d={`M${at(from)}L${at(move(p, side, way * 13))}`} className={s.tick} data-in={st.in || undefined} style={{ ...lineStyle(model.lines[i]), '--wait': `${st.wait}ms` }} />
  }
  const d = `M${at(ends[0])}L${at(ends[1])}`
  // the marker that closes about "you are here": a frame with its corners cut, like the tabs of the lines
  const [half, cut] = [23, 11]
  const corner = (end, out, u, v) => at(move(move(end, side, out * u), stop.dir, v))
  const frame = [
    corner(ends[0], -1, half, 0), // from the middle of a side, so that the drawing does not begin at a corner
    corner(ends[0], -1, half, half - cut),
    corner(ends[0], -1, half - cut, half),
    corner(ends[1], 1, half - cut, half),
    corner(ends[1], 1, half, half - cut),
    corner(ends[1], 1, half, cut - half),
    corner(ends[1], 1, half - cut, -half),
    corner(ends[0], -1, half - cut, -half),
    corner(ends[0], -1, half, cut - half),
  ]
  return (
    <g>
      {id === 'here' && <path d={`M${frame.join('L')}Z`} pathLength="100" className={s.marker} data-closed={closed || undefined} />}
      <path d={d} className={id === 'contact' ? s.endOut : id === 'next' ? s.nextOut : s.ringOut} />
      <path d={d} className={id === 'contact' ? s.endIn : id === 'next' ? s.nextIn : s.ringIn} />
      {stop.spots.map((q) => {
        const l = map.lines[q.line].at[id]
        return <rect key={q.line} x={q.p[0] - 3} y={q.p[1] - 3} width="6" height="6" className={s.pip} data-in={reached(inks[q.line], l) || undefined} style={{ ...lineStyle(model.lines[q.line]), '--wait': `${passes(inks[q.line], l)}ms` }} />
      })}
    </g>
  )
}

export const Drawing = memo(function Drawing({ map, model, inks, closed, box }) {
  // the main line is drawn last, so that it is the others that give way where two lines pass
  const order = [...model.lines].sort((a, b) => (a.i === map.trunk) - (b.i === map.trunk))
  return (
    <svg className={s.drawing} viewBox={`${-box.x} ${-box.y} ${box.w} ${box.h}`} width={box.w} height={box.h} aria-hidden="true">
      <path d={map.beyond.d} className={s.beyond} />
      {order.map((l) => {
        const { d, len } = map.lines[l.i]
        const ink = inks[l.i]
        const total = Math.ceil(len) + 2
        return (
          <g key={l.i} style={lineStyle(l)}>
            {map.crossings.filter((q) => q.line === l.i).map((q, k) => (
              <path key={k} d={`M${at(q.a)}L${at(q.b)}`} className={s.gap} />
            ))}
            <path d={d} className={s.pale} data-dashed={l.dashed || undefined} />
            <path d={d} className={s.ink} style={{ strokeDasharray: total, strokeDashoffset: total - (ink ? Math.min(total, ink.to) : 0), transitionDuration: `${ink?.ms || 0}ms` }} />
            {/* a fifth line is told from ink by the gaps in it */}
            {l.dashed && <path d={d} className={s.gaps} />}
          </g>
        )
      })}
      {map.stops.map((x) => (
        <Mark key={x.id} stop={x} model={model} map={map} inks={inks} closed={closed} />
      ))}
    </svg>
  )
})

export function Tabs({ map, model, box }) {
  return map.tabs.map((t) => (
    <span key={t.line} className={s.nameTab} style={{ ...lineStyle(model.lines[t.line]), left: t.x + box.x, top: t.y + box.y, width: t.w, height: t.h }} aria-hidden="true" dir="auto">
      {t.text}
    </span>
  ))
}

export function Stop({ stop, map, model, inks, box, current, picked, onPick, describe }) {
  const entry = model.byId[stop.id]
  const st = state(stop, map, inks)
  const { label: l, text: t } = stop
  const own = entry.meets?.find((m) => m.own)?.line ?? stop.spots[0]?.line
  const free = ['here', 'contact', 'next'].includes(stop.id)
  return (
    <button
      type="button"
      className={s.stop}
      data-stop={stop.id}
      data-in={st.in || free || undefined}
      data-on={current || undefined}
      data-picked={picked === null ? undefined : picked}
      tabIndex={current ? 0 : -1}
      aria-label={describe(entry)}
      onClick={(e) => onPick(stop.id, e)}
      style={{ ...lineStyle(model.lines[own]), left: stop.p[0] + box.x, top: stop.p[1] + box.y, '--wait': `${st.wait}ms`, '--long': `${Math.hypot(stop.ends[1][0] - stop.ends[0][0], stop.ends[1][1] - stop.ends[0][1])}px` }}
      data-lie={Math.abs(stop.side[0]) > 0.5 || undefined}
    >
      <span className={s.halo} aria-hidden="true" />
      {l && (
        <span
          className={s.name}
          data-crowded={map.crowded || undefined}
          data-here={stop.id === 'here' || undefined}
          data-align={l.align}
          style={{ width: l.w, height: l.h, left: l.cx - stop.p[0], top: l.cy - stop.p[1], '--turn': `${l.rot}deg` }}
        >
          {stop.id === 'here' && <i className={s.plate}>You are here</i>}
          {t.rows.map((row, i) => (
            <b key={i} dir="auto">
              {row}
            </b>
          ))}
          {(t.meta || t.symbols.length > 0) && (
            <small style={{ justifyContent: l.align === 'center' ? 'center' : l.align === 'right' ? 'flex-end' : 'flex-start' }}>
              {t.meta && <span dir="auto">{t.meta}</span>}
              {t.symbols.map((n) => (
                <Symbol key={n} n={n} />
              ))}
            </small>
          )}
        </span>
      )}
    </button>
  )
}
