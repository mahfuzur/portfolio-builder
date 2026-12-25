import { memo } from 'react'
import { ARTS, PAIRS } from './arts'
import { balance, isJoined, pieces, upper, widthOf } from './letters'
import s from './poster.module.css'

const W = 180 // the width lettering may take on the 200-wide sheet

// Titles are set like playbill lettering: every line fills the width, within reason, and the block fills its zone.
function setTitle(title, room, joined) {
  const text = joined ? title : upper(title)
  const lead = joined ? 1.3 : 0.86 // joined scripts need room above and below the line
  const measure = (t) => widthOf('limelight', t)
  const list = pieces(text, 13)
  let best = null
  for (let k = 1; k <= Math.min(6, list.length); k++) {
    const lines = balance(list, k, measure)
    const sizes = lines.map((l) => W / Math.max(0.5, measure(l)))
    const least = Math.min(...sizes)
    let fit = sizes.map((v) => Math.min(v, least * 1.7, 58))
    const tall = fit.reduce((n, v) => n + v * lead, 0)
    const squeeze = Math.min(1, room / tall)
    fit = fit.map((v) => v * squeeze)
    const smallest = Math.min(...fit)
    if (!best || smallest > best.smallest * 1.04) best = { lines, sizes: fit, smallest, tall: tall * squeeze, lead }
  }
  return best
}

// Credits in the narrow letters of a billing block: small for the group, tall for the skills. As many as fit, no half ones.
function setCredits(groups, size, most, small = 0.66) {
  const narrow = 0.66
  const measure = (t, k) => widthOf('staatliches', t) * size * k * narrow
  const lines = [[]]
  let x = 0
  let full = false
  const put = (t, dim) => {
    const w = measure(t + ' ', dim ? small : 1) + 1.6
    if (w > W) return
    if (x + w > W + 2) {
      if (lines.length === most) {
        full = true
        return
      }
      lines.push([])
      x = 0
    }
    lines[lines.length - 1].push({ t, dim })
    x += w
  }
  for (const g of groups) {
    if (full) break
    if (g.name) put(upper(g.name), true)
    g.words.forEach((w, i) => !full && put(upper(w) + (i < g.words.length - 1 ? ',' : ''), false))
  }
  // a comma at the very end belongs to a word that did not fit
  const last = lines[lines.length - 1]
  if (last.length) last[last.length - 1].t = last[last.length - 1].t.replace(/,$/, '')
  return { lines: lines.filter((l) => l.length), narrow, small }
}

function Poster({ film, full = false, uid }) {
  const art = ARTS[film.art]
  const [A, B] = PAIRS[film.pair]
  const id = `${uid}${film.id}`
  const a = (n) => `url(#${id}a${n})`
  const b = (n) => `url(#${id}b${n})`
  const Draw = art.draw
  const ink = art.ink === 'A' ? A : B
  const foot = art.foot === 'A' ? A : B

  const studio = isJoined(film.studio) ? film.studio : upper(film.studio)
  const studioSize = Math.min(15, W / Math.max(1, widthOf('staatliches', studio) * 1.06))
  const showStudio = studio && studioSize > 6
  const top = art.title === 'top'
  const zone = top ? [showStudio ? 29 : 14, 108] : [showStudio ? 195 : 181, 253]
  const title = setTitle(film.title, zone[1] - zone[0], isJoined(film.title))
  let y = zone[0] + (zone[1] - zone[0] - title.tall) * (top ? 0.4 : 0.5)
  const size = full ? 9 : 14
  const credits = setCredits(full ? film.allCredits : film.credits, size, full ? 4 : 2, full ? 0.66 : 0.78)
  const gap = size * 1.04
  const first = 300 - 9 - gap * (credits.lines.length - 1)

  return (
    <svg className={s.poster} viewBox="0 0 200 300" aria-hidden="true" focusable="false">
      <defs>
        {[1, 2, 3, 4, 5, 6].map((n) => (
          <g key={n}>
            {[
              ['a', A],
              ['b', B],
            ].map(([k, c]) => (
              <pattern key={k} id={`${id}${k}${n}`} width="4.6" height="4.6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
                <circle cx="2.3" cy="2.3" r={0.36 + n * 0.32} fill={c} />
              </pattern>
            ))}
          </g>
        ))}
      </defs>
      <rect width="200" height="300" fill={A} />
      <g transform={film.flip ? 'translate(200 0) scale(-1 1)' : undefined}>
        <Draw A={A} B={B} a={a} b={b} id={id} vary={film.vary} />
      </g>
      {showStudio && (
        <text x="100" y={top ? 22 : 189} fontSize={studioSize} letterSpacing=".04em" fill={ink} className={s.plain} textAnchor="middle">
          {studio}
        </text>
      )}
      <g className={s.title} fill={ink} textAnchor="middle">
        {title.lines.map((line, i) => {
          y += title.sizes[i] * title.lead
          return (
            <text key={i} x="100" y={(y - title.sizes[i] * (title.lead > 1 ? 0.38 : 0.09)).toFixed(2)} fontSize={title.sizes[i].toFixed(2)}>
              {line}
            </text>
          )
        })}
      </g>
      <g className={s.plain} fill={foot} textAnchor="middle">
        {credits.lines.map((line, i) => (
          <text key={i} transform={`translate(100 ${(first + i * gap).toFixed(2)}) scale(${credits.narrow} 1)`} fontSize={size}>
            {line.map((w, j) => (
              <tspan key={j} fontSize={w.dim ? size * credits.small : undefined}>
                {(j ? ' ' : '') + w.t}
              </tspan>
            ))}
          </text>
        ))}
      </g>
    </svg>
  )
}
export default memo(Poster)
