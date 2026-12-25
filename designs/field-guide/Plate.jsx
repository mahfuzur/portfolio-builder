// A plate: one specimen, its scale bar, and numbered leader lines from its parts to the margin.
import { useEffect, useMemo, useRef } from 'react'
import { Art } from './Art'
import { PLATE, pool } from './specimens'
import { scaleBar } from './model'
import s from './guide.module.css'

const at = (x, y) => ({ left: `${(x / PLATE.w) * 100}%`, top: `${(y / PLATE.h) * 100}%` })

// Gives each mark a part of the drawing and its numeral a place in the margin. Numbers run down the
// plate, and on each side the lines keep the order of the parts they reach, so they never cross.
export function leaders(art, count) {
  const picked = art.parts.slice(0, count).map((part) => ({ part, x: art.spots[part][0], y: art.spots[part][1] }))
  picked.sort((a, b) => a.y - b.y)
  const side = { left: [], right: [] }
  for (const m of [...picked].sort((a, b) => a.x - b.x)) side[m.x < PLATE.w / 2 ? 'left' : 'right'].push(m)
  const most = Math.ceil(count / 2)
  while (side.left.length > most) side.right.unshift(side.left.pop())
  while (side.right.length > most) side.left.push(side.right.shift())
  for (const [k, list] of Object.entries(side)) {
    list.sort((a, b) => a.y - b.y)
    const gap = 70
    list.forEach((m, i) => {
      m.side = k
      m.nx = k === 'left' ? 24 : PLATE.w - 24
      m.ny = Math.max(m.y + (m.y < 304 ? -16 : 16), i ? list[i - 1].ny + gap : 34)
    })
    for (let i = list.length - 1; i >= 0; i--) list[i].ny = Math.min(list[i].ny, 556 - (list.length - 1 - i) * gap)
  }
  return picked.map((m, i) => ({ ...m, n: i + 1 }))
}

function Leader({ from, to, i }) {
  const d = Math.hypot(to[0] - from[0], to[1] - from[1]) || 1
  const a = [from[0] + ((to[0] - from[0]) / d) * 15, from[1] + ((to[1] - from[1]) / d) * 15]
  return (
    <g className={s.leader} style={{ '--i': i }}>
      <path d={`M${a[0].toFixed(1)} ${a[1].toFixed(1)}L${to[0]} ${to[1]}`} pathLength="1" />
      <circle cx={to[0]} cy={to[1]} r="2.3" />
    </g>
  )
}

// inks the chosen part darker. Done by hand: a plate can hold a hundred strokes.
export function useInked(part) {
  const el = useRef(null)
  useEffect(() => {
    const root = el.current
    if (!root) return
    for (const p of root.querySelectorAll('[data-on]')) p.removeAttribute('data-on')
    root.toggleAttribute('data-picking', Boolean(part))
    if (part) for (const p of root.querySelectorAll(`[data-p="${part}"]`)) p.setAttribute('data-on', '')
  }, [part])
  return el
}

export function Plate({ id, art, marks, say, span, labels = [], pencil, active, onPick, onPoint }) {
  const lines = useMemo(() => leaders(art, marks), [art, marks])
  const ground = useMemo(() => pool(art.seed), [art])
  const el = useInked(active ? lines[active - 1]?.part : null)
  const bar = span ? scaleBar(Math.max(art.height, art.width), span.months) : null
  // with no marks to number, the lines carry the place and the dates instead
  const notes = useMemo(() => {
    if (marks || !labels.length) return []
    const spots = art.parts.map((p) => art.spots[p]).sort((a, b) => a[1] - b[1])
    const top = spots[0]
    const low = spots[spots.length - 1]
    const right = top[0] >= PLATE.w / 2
    return [
      { text: labels[0], to: top, y: 40, right },
      { text: labels[1], to: low, y: 580, right: true },
    ].filter((n) => n.text)
  }, [marks, labels, art])
  return (
    <div className={s.plate} ref={el} dir="ltr">
      <div className={s.art} role="img" aria-label={say}>
        <Art id={id} arts={[art]} pool={ground} />
        <svg className={s.leaders} viewBox={`0 0 ${PLATE.w} ${PLATE.h}`} aria-hidden="true">
          {lines.map((l, i) => (
            <g key={l.part} data-lit={active === l.n ? '' : undefined}>
              <Leader from={[l.nx, l.ny]} to={[l.x, l.y]} i={i} />
            </g>
          ))}
          {notes.map((n, i) => (
            <Leader key={i} from={[n.right ? 400 : 60, n.y + (n.y > 300 ? -8 : n.text.length > 17 ? 18 : -2)]} to={n.to} i={i} />
          ))}
          {bar && (
            <path className={s.bar} d={`M24 628v-9M24 623.5h${bar.w.toFixed(1)}M${(24 + bar.w).toFixed(1)} 628v-9`} />
          )}
        </svg>
      </div>
      {lines.map((l, i) => (
        <button
          key={l.part}
          type="button"
          className={s.numeral}
          style={{ ...at(l.nx, l.ny), '--i': i }}
          aria-label={`Mark ${l.n}`}
          aria-pressed={active === l.n}
          onClick={() => onPick(l.n)}
          onPointerEnter={(e) => e.pointerType === 'mouse' && onPoint(l.n)}
          onPointerLeave={() => onPoint(0)}
        >
          <span>{l.n}</span>
        </button>
      ))}
      {notes.map((n, i) => (
        <span key={i} className={s.pencilled} data-right={n.right ? '' : undefined} data-low={n.y > 300 ? '' : undefined} style={{ '--i': i }} dir="auto">
          {n.text}
        </span>
      ))}
      {bar && (
        <span className={s.bartext} style={at(25, 617)}>
          {bar.text}
        </span>
      )}
      {pencil && <span className={s.growing}>{pencil}</span>}
    </div>
  )
}
