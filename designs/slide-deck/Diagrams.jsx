// The drawings on the slides. All of them are made from the résumé's own dates and tags.
import { useId } from 'react'
import { longest, merge } from './model'
import s from './slide-deck.module.css'

const pct = (n) => `${Math.max(0, Math.min(100, n * 100)).toFixed(2)}%`

// The whole career on one line, with this job filled in. Jobs that overlap take a second or third lane.
export function Career({ line, now }) {
  const all = line.spans.map((x, i) => x && { from: x.from, to: Math.max(x.to ?? now, x.from + 0.1), i }).filter(Boolean)
  const from = Math.floor(Math.min(...all.map((x) => x.from)))
  const open = line.spans.some((x) => x && x.to === null)
  const to = open ? Math.max(now, ...all.map((x) => x.to)) : Math.ceil(Math.max(...all.map((x) => x.to)) - 0.01)
  const lanes = []
  for (const x of [...all].sort((a, b) => a.from - b.from)) {
    let lane = lanes.findIndex((end) => end <= x.from + 0.1)
    if (lane < 0) lane = lanes.length < 3 ? lanes.length : 2
    lanes[lane] = x.to
    x.lane = lane
  }
  return (
    <div className={s.career} aria-hidden="true">
      <div className={s.lanes} style={{ '--lanes': lanes.length }}>
        {all.map((x) => (
          <i key={x.i} className={x.i === line.i ? s.here : undefined} style={{ insetInlineStart: pct((x.from - from) / (to - from)), width: `calc(${pct((x.to - x.from) / (to - from))} - .3cqw)`, '--lane': x.lane }} />
        ))}
      </div>
      <p>
        <span>{from}</span>
        <span>{open ? 'now' : Math.round(to)}</span>
      </p>
    </div>
  )
}

const VENN = {
  1: { c: [[50, 50]], r: 40, at: [[50, 34]], w: 56 },
  2: { c: [[33, 50], [67, 50]], r: 31, at: [[18.8, 50], [81.2, 50]], w: 28 },
  3: { c: [[50, 33], [32.5, 63], [67.5, 63]], r: 31, at: [[50, 18], [20, 73], [80, 73]], w: 35 },
}
const lines = (tag) => {
  const words = tag.split(/\s+/)
  if (words.length < 2) return [tag]
  const mid = Math.ceil(words.length / 2)
  return [words.slice(0, mid).join(' '), words.slice(mid).join(' ')]
}
// A project sits where its tags overlap.
export function Overlap({ tags }) {
  const id = useId().replace(/\W/g, '')
  const v = VENN[tags.length]
  // the widest line decides one size for every label
  const size = Math.min(5.6, ...tags.flatMap(lines).map((t) => v.w / Math.max(1, longest(t.replace(/\s/g, 'i')) * 0.92)))
  const top = tags.length === 2 ? 17 : 0
  return (
    <div className={s.overlap} data-beside={size < 4.2 || undefined}>
      <svg viewBox={`0 ${top} 100 ${100 - 2 * top}`} aria-hidden="true">
        {v.c.map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r={v.r} className={s.set} />
        ))}
        {tags.length === 1 ? (
          <circle cx="50" cy="60" r="14" className={s.meet} />
        ) : (
          <>
            <clipPath id={`${id}a`}>
              <circle cx={v.c[0][0]} cy={v.c[0][1]} r={v.r} />
            </clipPath>
            <clipPath id={`${id}b`} clipPath={`url(#${id}a)`}>
              <circle cx={v.c[1][0]} cy={v.c[1][1]} r={v.r} />
            </clipPath>
            <circle cx={v.c[tags.length - 1][0]} cy={v.c[tags.length - 1][1]} r={v.r} clipPath={`url(#${id}${tags.length === 3 ? 'b' : 'a'})`} className={s.meet} />
          </>
        )}
        {v.c.map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r={v.r} className={s.ring} />
        ))}
        {tags.map((t, i) => (
          <text key={i} x={v.at[i][0]} y={v.at[i][1]} fontSize={size} textAnchor="middle">
            {lines(t).map((l, k, all) => (
              <tspan key={k} x={v.at[i][0]} dy={`${k ? 1.15 : 0.35 - (all.length - 1) * 0.575}em`}>
                {l}
              </tspan>
            ))}
          </text>
        ))}
      </svg>
      {/* on a phone, and when a label is long, the words would be too small inside the circles: they stand beside them */}
      <ul>
        {tags.map((t, i) => (
          <li key={i} dir="auto">
            {t}
          </li>
        ))}
      </ul>
    </div>
  )
}

const howLong = (y) => (y < 1 ? 'under a year' : Math.round(y) === 1 ? '1 year' : `${Math.round(y)} years`)

// Bars on one axis of years. An area no job or project mentions has no bar, only its keywords.
export function Chart({ rows, every, now, on }) {
  const all = every.flatMap((r) => (r.given ? [{ from: now - r.given, to: now }] : r.spans))
  const from = Math.floor(Math.min(...all.map((x) => x.from)))
  const to = Math.max(...all.map((x) => x.to ?? now))
  const open = all.some((x) => x.to === null || x.to >= now - 0.01)
  const wide = to - from
  const step = [1, 2, 5, 10, 20].find((n) => wide / n <= 6) || 25
  const ticks = []
  for (let y = Math.ceil(from / step) * step; y <= to - step * 0.45; y += step) if (y === from || y - from >= step * 0.6) ticks.push(y)
  if (ticks[0] !== from) ticks.unshift(from)
  return (
    <div className={s.chart} data-on={on || undefined} style={{ '--rows': rows.length }}>
      <div className={s.axis} aria-hidden="true">
        {ticks.map((y) => (
          <span key={y} style={{ insetInlineStart: pct((y - from) / wide) }}>
            {y}
          </span>
        ))}
        <span className={s.last}>{open ? 'now' : Math.ceil(to - 0.01)}</span>
      </div>
      {rows.map((r, i) => {
        const m = merge(r.given ? [{ from: now - r.given, to: now }] : r.spans, now)
        return (
          <div key={i} className={s.row}>
            <p dir="auto">
              <b>{r.name}</b>
              {m.list.length > 0 && <span className={s.long} dir="ltr">{howLong(r.given || m.total)}</span>}
            </p>
            {m.list.length > 0 ? (
              <div className={s.track}>
                {m.list.map((x, k) => (
                  <i key={k} style={{ insetInlineStart: pct((x.from - from) / wide), width: pct((x.to - x.from) / wide), '--i': i }} />
                ))}
              </div>
            ) : (
              <p className={s.nobar} dir="auto">
                {r.keywords.slice(0, 5).join(', ')}
              </p>
            )}
          </div>
        )
      })}
    </div>
  )
}
