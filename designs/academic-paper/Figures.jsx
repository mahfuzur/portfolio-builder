// The two figures: black line, one blue, nothing filled. Each is drawn twice, for a wide
// column and for a phone, at the size it is shown, so its lettering is never scaled.
import s from './paper.module.css'

const WIDE = /[\u2e80-\u9fff\uac00-\ud7af\uf900-\ufaff]/
const width = (t, size) => [...t].reduce((n, c) => n + (WIDE.test(c) ? 1 : /[A-Z@%&]/.test(c) ? 0.62 : /[MWmw]/.test(c) ? 0.78 : /[ iljft.,'’()]/.test(c) ? 0.29 : 0.5), 0) * size

// Breaks a label into at most `max` lines of `room` pixels, and ends it with an ellipsis if it is longer.
function lines(text, room, size, max = 1) {
  const out = ['']
  for (const word of text.split(/\s+/)) {
    const last = out[out.length - 1]
    if (!last || width(`${last} ${word}`, size) <= room) out[out.length - 1] = last ? `${last} ${word}` : word
    else out.push(word)
  }
  const kept = out.slice(0, max)
  return kept.map((l, i) => {
    const more = i === max - 1 && out.length > max
    if (!more && width(l, size) <= room) return l
    let t = l
    while (t && width(`${t}…`, size) > room) t = [...t].slice(0, -1).join('')
    return `${t.trimEnd()}…`
  })
}

// "2016-09" -> 2016.67. A bare year is drawn at its middle.
function at(date) {
  const [y, m, d] = date.split('-').map(Number)
  return m ? y + (m - 1) / 12 + (d ? (d - 1) / 365 : 0) : y + 0.5
}
function ends({ start, end }) {
  if (end && start.length === 4 && end === start) return [Number(start) + 0.05, Number(start) + 0.95]
  const a = at(start)
  if (!end) return [a, null]
  // a month runs to its last day
  return [a, Math.max(at(end) + (end.length > 4 ? 1 / 12 : 0), a + 1 / 12)]
}

function Hatch({ x, y, w, h }) {
  const out = []
  for (let i = 5; i < w - 1; i += 5) {
    const x1 = Math.max(0, i - h)
    out.push(<line key={i} x1={x + i} y1={y} x2={x + x1} y2={y + Math.min(h, i)} />)
  }
  // the last strokes, cut by the right-hand edge
  for (let i = w - (w % 5) + 5; i < w + h - 1; i += 5) if (i >= w) out.push(<line key={i} x1={x + w} y1={y + (i - w)} x2={x + Math.max(0, i - h)} y2={y + Math.min(h, i)} />)
  return <g strokeWidth="0.7">{out}</g>
}

function Timeline({ time, narrow }) {
  const W = narrow ? 340 : 680
  const x1 = W - 16
  const total = time.schools.length + time.jobs.length + time.projects.length
  const rows = [...time.schools, ...time.jobs, ...time.projects]
  const x0 = narrow ? 4 : Math.min(214, Math.max(...rows.map((r) => width(r.name, 13.5) * 1.04)) + 40)
  const step = narrow ? 35 : total > 14 ? 20 : 25
  const all = rows.flatMap((x) => ends(x)).filter((v) => v !== null)
  const open = rows.some((x) => !x.end)
  const from = Math.floor(Math.min(...all))
  const to = Math.max(Math.ceil(Math.max(...all)) + (open ? 1 : 0), from + 2)
  const X = (v) => x0 + ((v - from) / (to - from)) * (x1 - x0)
  const years = to - from
  const every = [1, 2, 5, 10, 20].find((n) => (years / n) * (narrow ? 38 : 44) <= x1 - x0) || 25
  const ticks = []
  for (let y = Math.ceil(from / every) * every; y <= to; y += every) ticks.push(y)

  const groups = [
    { rows: [...time.schools.map((x) => ({ ...x, kind: 'school' })), ...time.jobs.map((x) => ({ ...x, kind: 'job' }))].sort((a, b) => a.start.localeCompare(b.start)) },
    { rows: time.projects.map((x) => ({ ...x, kind: 'project' })) },
  ].filter((g) => g.rows.length)
  let y = narrow ? 2 : 6
  const drawn = groups.flatMap((g, gi) => {
    if (gi) y += narrow ? 12 : 16
    return g.rows.map((r, i) => {
      const row = { ...r, y, panel: groups.length > 1 && i === 0 ? 'ab'[gi] : '' }
      y += step
      return row
    })
  })
  const floor = y + 4
  return (
    <svg className={`${s.svg} ${narrow ? s.narrowSvg : s.wideSvg}`} viewBox={`0 0 ${W} ${floor + 22}`} aria-hidden="true" direction="ltr">
      <g className={s.gridlines}>
        {ticks.map((t) => (
          <line key={t} x1={X(t)} x2={X(t)} y1="0" y2={floor} />
        ))}
      </g>
      {drawn.map((r, i) => {
        const [a, b] = ends(r)
        const left = X(a)
        const right = b === null ? x1 : Math.max(X(b), left + 3)
        const h = 10
        const top = narrow ? r.y + 19 : r.y + (step - h) / 2
        const mid = top + h / 2
        const size = narrow ? 13 : 13.5
        const pad = groups.length > 1 ? 14 : 0
        const years = r.text.replace(/\p{L}+ (?=\d{4})/gu, (w) => (/^(to|until) $/.test(w) ? w : '')).replace(/^(\d{4}) to \1$/, '$1')
        const label = lines(r.name, narrow ? W - 20 - pad - width(years, 12.5) : x0 - 40, size)[0]
        return (
          <g key={i}>
            {r.panel && (
              <text className={s.panel} x="0" y={narrow ? r.y + 13 : mid + 4.5}>
                {r.panel}
              </text>
            )}
            {narrow ? (
              <>
                <text x={pad} y={r.y + 13} className={s.paperText}>{label}</text>
                <text x={W - 2} y={r.y + 13} textAnchor="end" className={`${s.faint} ${s.paperText}`}>{years}</text>
              </>
            ) : (
              <text x={x0 - 12} y={mid + 4.5} textAnchor="end">{label}</text>
            )}
            {r.kind === 'project' ? (
              <g className={s.blue}>
                <path d={`M${left} ${mid - 4}v8M${left} ${mid}H${right}${b === null ? `M${right - 6} ${mid - 4}L${right} ${mid}L${right - 6} ${mid + 4}` : `M${right} ${mid - 4}v8`}`} />
              </g>
            ) : (
              <g className={s.black}>
                {b === null ? (
                  <path className={s.open} d={`M${left} ${top}H${right - 6}L${right} ${mid}L${right - 6} ${top + h}H${left}Z`} />
                ) : (
                  <rect className={s.open} x={left} y={top} width={right - left} height={h} />
                )}
                {r.kind === 'school' && right - left > 14 && <Hatch x={left} y={top} w={(b === null ? right - 6 : right) - left} h={h} />}
              </g>
            )}
          </g>
        )
      })}
      <g className={s.black}>
        <line x1={x0} x2={x1} y1={floor} y2={floor} />
        {ticks.map((t) => (
          <line key={t} x1={X(t)} x2={X(t)} y1={floor} y2={floor + 5} />
        ))}
      </g>
      {ticks.map((t) => (
        <text key={t} className={s.faint} x={Math.min(Math.max(X(t), 13), W - 14)} y={floor + 18} textAnchor="middle">
          {t}
        </text>
      ))}
    </svg>
  )
}

const MOST = 14 // entries on one side of the diagram; the table lists them all

function SkillMap({ use, narrow }) {
  const W = narrow ? 340 : 680
  const places = use.places.slice(0, MOST)
  const links = use.links.filter((l) => places.some((p) => p.key === l.place))
  const skills = []
  for (const l of links) if (!skills.some((k) => k.skill === l.skill && k.family === l.family)) skills.push(l)
  const left = skills.slice(0, MOST)
  const step = narrow ? 40 : 30
  const H = Math.max(left.length, places.length) * step + 8
  const rowY = (i, n) => 4 + (H - 8) / 2 + (i - (n - 1) / 2) * step
  const size = narrow ? 13 : 13.5
  const longest = (list, most) => Math.min(most, Math.max(...list.map((t) => width(t, size) * 1.04)))
  // wide: family, bracket, skill, lines, entry, set as one group in the middle of the column
  const roomF = longest(left.map((k) => k.group), 140) + 8
  const roomL = narrow ? 118 : longest(left.map((k) => k.skill), 170)
  const roomR = narrow ? 120 : longest(places.map((p) => p.name), 190)
  const reach = 130
  const start = (W - (roomF + 26 + roomL + 11 + reach + 12 + roomR)) / 2
  const a = narrow ? 130 : start + roomF + 26 + roomL + 11 // where a line leaves a skill
  const b = narrow ? 206 : a + reach // where it reaches an entry
  const bracket = a - 11 - roomL - 12
  const Label = ({ text, x, y, room, anchor }) => {
    const out = lines(text, room, size, narrow ? 2 : 1)
    return (
      <text x={x} y={y + 4.5 - ((out.length - 1) * 15) / 2} textAnchor={anchor}>
        {out.map((t, i) => (
          <tspan key={i} x={x} dy={i ? 15 : 0}>{t}</tspan>
        ))}
      </text>
    )
  }
  const families = [...new Set(left.map((k) => k.family))].map((f) => {
    const rows = left.map((k, i) => (k.family === f ? i : -1)).filter((i) => i >= 0)
    return { f, name: left[rows[0]].group, y1: rowY(rows[0], left.length) - 9, y2: rowY(rows[rows.length - 1], left.length) + 9 }
  })
  return (
    <svg className={`${s.svg} ${narrow ? s.narrowSvg : s.wideSvg}`} viewBox={`0 0 ${W} ${H}`} aria-hidden="true" direction="ltr">
      {!narrow &&
        families.map((g) => (
          <g key={g.f}>
            <text className={s.panel} x={bracket - 14} y={(g.y1 + g.y2) / 2 + 4.5} textAnchor="end">{lines(g.name, 140, 13.5)[0]}</text>
            <path className={s.black} d={`M${bracket} ${g.y1}h-6V${g.y2}h6`} />
          </g>
        ))}
      {links.map((l, i) => {
        const from = left.findIndex((k) => k.skill === l.skill && k.family === l.family)
        if (from < 0) return null
        const to = places.findIndex((p) => p.key === l.place)
        return <line key={i} className={l.place[0] === 'p' ? s.blue : s.black} x1={a} y1={rowY(from, left.length)} x2={b} y2={rowY(to, places.length)} />
      })}
      {left.map((k, i) => (
        <g key={i}>
          <Label text={k.skill} x={a - 11} y={rowY(i, left.length)} room={roomL} anchor="end" />
          <circle className={s.dot} cx={a} cy={rowY(i, left.length)} r="3.2" />
        </g>
      ))}
      {places.map((p, i) => {
        const y = rowY(i, places.length)
        return (
          <g key={p.key}>
            {p.key[0] === 'p' ? <circle className={s.dotBlue} cx={b} cy={y} r="3.6" /> : <rect className={s.dot} x={b - 3.4} y={y - 3.4} width="6.8" height="6.8" />}
            <Label text={p.name} x={b + 12} y={y} room={roomR} anchor="start" />
          </g>
        )
      })}
    </svg>
  )
}

export function Drawing({ kind, m, thumb }) {
  const Fig = kind === 'time' ? Timeline : SkillMap
  const data = kind === 'time' ? { time: m.time } : { use: m.use }
  if (thumb) return <Fig {...data} narrow />
  return (
    <>
      <Fig {...data} />
      <Fig {...data} narrow />
    </>
  )
}

export function captionOf(kind, m) {
  if (kind === 'time') {
    const { schools, jobs, projects } = m.time
    const both = schools.length + jobs.length > 0 && projects.length > 0
    const bars = [schools.length && 'study (hatched)', jobs.length && 'positions (open bars)'].filter(Boolean).join(' and ')
    const all = [...schools, ...jobs, ...projects]
    const years = m.range.one ? m.range.from : `${m.range.from} to ${m.range.to}`
    return {
      title: `Time line, ${years}.`,
      text: [
        both ? `(a) ${bars[0].toUpperCase()}${bars.slice(1)}. (b) Projects.` : bars ? `${bars[0].toUpperCase()}${bars.slice(1)}.` : 'Projects.',
        all.some((x) => !x.end) && 'An arrow marks work still under way.',
        all.some((x) => x.start.length === 4 || x.end.length === 4) && 'A date given only as a year is drawn at the middle of it.',
      ]
        .filter(Boolean)
        .join(' '),
    }
  }
  const kinds = new Set(m.use.places.map((p) => p.key[0]))
  const to = kinds.size > 1 ? 'project (blue) or position (black)' : kinds.has('p') ? 'project' : 'position'
  return { title: 'Skills, and the work that names them.', text: `A line runs from a skill to every ${to} whose own text names it.` }
}

// The same figure in words, for anyone who cannot see it.
export function described(kind, m) {
  if (kind === 'time') return [...m.time.schools, ...m.time.jobs, ...m.time.projects].map((x) => `${x.name}: ${x.text}`).join('; ')
  return m.use.places.map((p) => `${p.name} names ${m.use.links.filter((l) => l.place === p.key).map((l) => l.skill).join(', ')}`).join('; ')
}
