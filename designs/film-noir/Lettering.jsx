// The name on the glass: one arc when it is short, two when it is long, and only then smaller letters.
import s from './film-noir.module.css'

const JOINED = /[\u0600-\u08ff\u0900-\u0dff\ufb50-\ufdff\ufe70-\ufefc]/ // letters that join must stay on a straight line
const RADIUS = 430

const wide = (ch) => {
  if (/[\u1100-\u11ff\u2e80-\u9fff\uac00-\ud7af\uf900-\ufaff\uff00-\uff60]/.test(ch)) return 1.06
  if (/[\s.,'’]/.test(ch)) return 0.3
  if (/[IJ1|-]/.test(ch)) return 0.46
  if (/[MW]/.test(ch)) return 1.02
  return ch === ch.toLowerCase() && ch !== ch.toUpperCase() ? 0.56 : 0.78
}
const measure = (text) => [...text].reduce((n, ch) => n + wide(ch), 0)

// The words in two lines of as nearly the same length as they allow.
function split(name) {
  const words = name.split(/\s+/).filter(Boolean)
  if (words.length < 2 || [...name].length <= 10) return [name]
  let best = null
  for (let i = 1; i < words.length; i++) {
    const pair = [words.slice(0, i).join(' '), words.slice(i).join(' ')]
    const longest = Math.max(...pair.map(measure))
    if (!best || longest < best.longest) best = { pair, longest }
  }
  return best.pair
}

export default function Lettering({ id, name, label, cx, top, width, mirrored, className }) {
  const joined = JOINED.test(name)
  const lines = split(joined ? name : name.toLocaleUpperCase('en'))
  // each line fills the glass, but a short one never stands more than half as tall again as its neighbour
  const fits = lines.map((line) => Math.min(lines.length > 1 ? 116 : 132, (width - 78) / measure(line)))
  const sizes = fits.map((n) => Math.min(n, Math.min(...fits) * 1.5))
  const first = top + (lines.length > 1 ? 150 : 190)
  const drop = Math.max((sizes[1] || 0) * 1.05 + 10, 46)
  const sag = joined ? 0 : RADIUS - Math.sqrt(RADIUS ** 2 - (width / 2 - 20) ** 2)
  const under = first + drop * (lines.length - 1) + sag + 62
  return (
    <svg className={className} viewBox="0 0 1600 1000" preserveAspectRatio="none" aria-hidden="true" focusable="false">
      <g transform={mirrored ? `translate(${cx * 2} 0) scale(-1 1)` : undefined} textAnchor="middle" fill="currentColor">
        {lines.map((line, i) => {
          const y = first + i * drop
          if (joined)
            return (
              <text key={i} className={s.letter} x={cx} y={y} fontSize={sizes[i]}>
                {line}
              </text>
            )
          const half = RADIUS * 0.98
          const dip = RADIUS - Math.sqrt(RADIUS ** 2 - half ** 2)
          return (
            <g key={i}>
              <path id={`${id}-${i}`} d={`M${cx - half} ${y + dip}A${RADIUS} ${RADIUS} 0 0 1 ${cx + half} ${y + dip}`} fill="none" />
              <text className={s.letter} fontSize={sizes[i]}>
                <textPath href={`#${id}-${i}`} startOffset="50%">
                  {line}
                </textPath>
              </text>
            </g>
          )
        })}
        {label && [...label].length <= 34 && (
          <text className={s.under} x={cx} y={under} fontSize="25">
            {label}
          </text>
        )}
      </g>
    </svg>
  )
}
