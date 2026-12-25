import { useId, useMemo } from 'react'
import { clamp } from './currents'
import s from './flow-field.module.css'

let pen
function width(text, font) {
  pen ??= document.createElement('canvas').getContext('2d')
  if (!pen) return text.length * 7
  pen.font = font
  return pen.measureText(text).width
}

// As much of an entry as its stream has room for: whole parts first, and only then a cut word.
function fit(parts, pattern, room, font) {
  const glue = (k) => (pattern === 'fan' ? (k === 1 ? ':  ' : ', ') : k === 1 ? ', ' : '  ')
  let text = parts[0] || ''
  for (let k = 1; k < parts.length; k++) {
    const next = text + glue(k) + parts[k]
    if (width(next, font) > room) break
    text = next
  }
  while (width(text, font) > room && text.length > 2) text = `${[...text.replace(/…$/, '')].slice(0, -1).join('').trimEnd()}…`
  return text
}

// What the streams print. The words here are all in the text block too, so readers of the page's
// text are spared the repetition.
export default function Prints({ plan, streams, seen, lit, all, face }) {
  const id = useId().replace(/[^\w-]/g, '')
  const font = `500 ${plan.w < 700 ? 13 : 14}px ${face}`
  const paths = useMemo(
    () =>
      plan.streams.map((st, i) => {
        if (st.kind !== 'path' || !streams[i]) return null
        const text = fit(streams[i].print, plan.pattern, st.to - st.from - 12, font)
        return { text, half: width(text, font) / 2 }
      }),
    [plan, streams, font]
  )
  const shown = (i) => all || seen[i] !== undefined

  return (
    <div className={s.prints} aria-hidden="true" data-all={all || undefined}>
      <svg direction="ltr" width={plan.w} height={plan.h}>
        {plan.streams.map((st, i) => {
          if (!paths[i] || !shown(i)) return null
          const { text, half } = paths[i]
          const middle = clamp(seen[i]?.s ?? (st.from + st.to) / 2, st.from + half + 6, Math.max(st.from + half + 6, st.to - half - 6))
          return (
            <g key={`${i}-${seen[i]?.n ?? 0}`} className={s.print} data-lit={lit === i || undefined}>
              <path id={`${id}-${i}`} d={st.d} />
              {/* the dark edge first and whole, or each letter's edge would cover the letter before it */}
              {[s.edge, undefined].map((kind, k) => (
                <text key={k} className={kind} dy="0.34em">
                  <textPath href={`#${id}-${i}`} startOffset={middle}>
                    {text}
                  </textPath>
                </text>
              ))}
            </g>
          )
        })}
      </svg>
      {plan.streams.map((st, i) =>
        st.kind === 'spot' && streams[i] && shown(i) ? (
          <p key={i} className={`${s.print} ${s.spot}`} data-lit={lit === i || undefined} data-small={st.small || undefined} style={{ left: clamp(st.x, st.wide / 2 + 6, plan.w - st.wide / 2 - 6), top: st.y, maxWidth: st.wide }}>
            {streams[i].print.map((line, k) => (
              <span key={k} dir="auto">
                {line}
              </span>
            ))}
          </p>
        ) : null
      )}
    </div>
  )
}
