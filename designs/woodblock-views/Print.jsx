// The drawn parts of the page: a print in its four blocks, the inks and gradings they share, the seal, the frame of the
// boxes, the thumbnails and the arrows.
import { memo } from 'react'
import { BOARD, INKS, box, grain, stroke } from './carve'
import { DRAW, H, W, banner, nearRail, places, road, walker } from './views'
import s from './woodblock-views.module.css'

// ---- printing

// the blocks as markup. Hundreds of small paths, so each block goes into the page as one string
const FILLS = { cut: () => '#fff', grain: () => 'url(#wb-grain)' }
const markup = (list, ink) =>
  list
    .filter((p) => p.d)
    .map((p) => `<path d="${p.d}"${p.fill ? ` fill="${FILLS[p.fill] ? FILLS[p.fill]() : `url(#wb-${p.fill}-${ink})`}"` : ''}${p.o < 1 ? ` fill-opacity="${p.o}"` : ''}/>`)
    .join('')
const printed = (b) => Object.fromEntries(INKS.map((k) => [k, { __html: markup(b[k], k) }]))

const done = new Map()
const once = (key, make) => {
  if (!done.has(key)) done.set(key, make())
  return done.get(key)
}
const view = (key, n) =>
  once(key === 'projects' ? `projects-${Math.min(6, n)}` : key, () => {
    const { b, ...rest } = DRAW[key](n)
    return { blocks: printed(b), ...rest }
  })

export const walkAt = (t) => 690 + 460 * t
export const stand = (x, lift = 0) => `translate(${Math.round(x)} ${Math.round(road(x) - lift)})`

// Four blocks laid over one another. `spot` is the stall the banner stands at. The one who walks is moved from outside.
export const Print = memo(function Print({ name, count, spot }) {
  const { blocks, top, focus } = view(name, count)
  const walk = name === 'experience' && once('walker', () => printed(walker()))
  const rail = name === 'experience' && once('rail', () => printed(nearRail()))
  const flag = name === 'projects' && count > 0 && once('banner', () => printed(banner()))
  const at = flag && places(count)[spot % Math.min(6, count)]
  return (
    <div className={s.art} aria-hidden="true" style={{ '--focus': focus }}>
      {INKS.map((ink) => (
        <svg key={ink} className={`${s.block} ${s[ink]}`} viewBox={`0 ${top} ${W} ${H - top}`} focusable="false">
          <g dangerouslySetInnerHTML={blocks[ink]} />
          {walk && <g data-walker="" transform={stand(walkAt(0))} dangerouslySetInnerHTML={walk[ink]} />}
          {rail && <g dangerouslySetInnerHTML={rail[ink]} />}
          {flag && <g key={spot} className={s.flag} transform={`translate(${Math.round(at.x)} ${at.y - at.h - 6})`} dangerouslySetInnerHTML={flag[ink]} />}
        </svg>
      ))}
    </div>
  )
})

const GRADES = {
  sky: [[0, 1], [0.22, 0.9], [1, 0]],
  rise: [[0, 0], [1, 1]],
  mist: [[0.3, 1], [1, 0.12]],
  shore: [[0, 1], [0.16, 0.6], [0.36, 0.5], [0.62, 1]],
}

// the board's grain and the graded wipings, shared by every print
export function Inks() {
  return (
    <svg className={s.defs} width="0" height="0" aria-hidden="true" focusable="false">
      <defs>
        <pattern id="wb-grain" width={BOARD.w} height={BOARD.h} patternUnits="userSpaceOnUse">
          {grain().map((l, i) => (
            <path key={i} d={l.d} fill="none" stroke="#fff" strokeWidth={l.w} strokeOpacity={l.o} />
          ))}
        </pattern>
        {Object.entries(GRADES).flatMap(([name, stops]) =>
          ['blue', 'warm', 'green'].map((ink) => (
            <linearGradient key={name + ink} id={`wb-${name}-${ink}`} x1="0" x2="0" y1="0" y2="1">
              {stops.map(([at, o]) => (
                <stop key={at} offset={at} stopOpacity={o} style={{ stopColor: `var(--ink-${ink})` }} />
              ))}
            </linearGradient>
          ))
        )}
      </defs>
    </svg>
  )
}

// ---- the seal: the person's initials, cut out of a red square that has lost a few chips

const CHIPPED = 'M7 5L30 4L33 7L52 4L94 6L96 28L93 33L96 60L95 93L70 96L64 93L40 96L8 95L4 70L7 64L4 38z'
const SPOTS = { 1: [[50, 50, 62]], 2: [[32, 50, 42], [68, 50, 42]], 3: [[50, 30, 38], [29, 70, 38], [71, 70, 38]], 4: [[29, 30, 38], [71, 30, 38], [29, 70, 38], [71, 70, 38]] }
export function Seal({ letters, rtl, className }) {
  const spots = SPOTS[letters.length]
  if (!spots) return null
  return (
    <svg className={`${s.seal} ${className || ''}`} viewBox="0 0 100 100" aria-hidden="true" focusable="false">
      <path d={CHIPPED} fill="var(--seal)" />
      <path d={stroke(box(12, 12, 76, 76), 2.4, { closed: true })} fill="var(--paper)" />
      {letters.map((c, i) => (
        <text key={i} x={rtl ? 100 - spots[i][0] : spots[i][0]} y={spots[i][1]} dy=".36em" fontSize={spots[i][2]} textAnchor="middle" fill="var(--paper)">
          {c}
        </text>
      ))}
    </svg>
  )
}

// ---- the carved frame of every box, as a border image: a full line outside, a thin one within

const rim = (m) => {
  const n = 9
  const side = Array.from({ length: n }, (_, i) => i / n)
  const e = 300 - m
  const l = e - m
  return [...side.map((t) => [m + l * t, m]), ...side.map((t) => [e, m + l * t]), ...side.map((t) => [e - l * t, e]), ...side.map((t) => [m, e - l * t])]
}
export const FRAME = `url("data:image/svg+xml,${encodeURIComponent(
  `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 300 300' width='300' height='300'><path fill='#1d2330' d='${stroke(rim(3.2), 4.6, { closed: true })}${stroke(rim(11), 1.7, { closed: true, seed: 4 })}'/></svg>`
)}")`

// ---- the thumbnails: the same bridge, smaller than a stamp. Colour comes once the view has been printed

const HUMP = 'M2 35C16 35 20 19 32 19S48 35 62 35V39H42A10 10 0 0 0 22 39H2z'
const T = {
  about: [<path key="a" d="M0 0H64V11H0z" fill="var(--blue)" />, <path key="c" d="M0 39H64V46H0z" fill="var(--blue)" opacity=".45" />],
  experience: [<path key="a" d="M0 0H64V11H0z" fill="var(--blue)" />, <path key="b" d="M28 18L30 7H35L37 18z" fill="var(--warm)" />, <path key="c" d="M0 39H64V46H0z" fill="var(--green)" />],
  projects: [<path key="a" d="M0 0H64V8H0z" fill="var(--blue)" />, <path key="c" d="M0 39H64V46H0z" fill="var(--warm)" opacity=".35" />],
  skills: [<path key="a" d="M0 0H64V46H0z" fill="var(--blue)" opacity=".7" />, <path key="b" d="M22 15A10 8 0 0 1 42 15z" fill="var(--warm)" />],
  education: [<path key="a" d="M0 0H64V14H0z" fill="var(--blue)" opacity=".75" />, <path key="b" d="M0 28H64V34H0z" fill="var(--blue)" />, <path key="c" d="M16 42L27 17H30L22 42zM48 42L37 17H34L42 42z" fill="var(--warm)" />],
  contact: [<path key="a" d="M0 0H64V46H0z" fill="var(--blue)" />, <circle key="b" cx="46" cy="11" r="6" fill="var(--paper)" />],
}
const FRONT = { about: 'M23 39A9 9 0 0 1 41 39z', projects: 'M34 24H60L63 31H31zM35 31H59V43H35z' }
const LINES = {
  about: 'M22 39A10 10 0 0 1 42 39',
  experience: 'M32 7V18M29 18L32 11L36 18',
  projects: 'M34 24H60L63 31H31zM35 31V43H59V31',
  skills: 'M12 4L10 14M50 6L48 16M56 22L54 32M8 24L6 34M32 15V22',
  education: 'M12 6h.1M24 10h.1M44 5h.1M54 12h.1M8 20h.1M56 22h.1',
  contact: 'M8 8h.1M18 13h.1M28 6h.1M58 24h.1',
}
export const Thumb = memo(function Thumb({ name }) {
  return (
    <svg className={s.mini} viewBox="0 0 64 46" aria-hidden="true" focusable="false">
      <g className={s.miniInk}>{T[name]}</g>
      <path d={name === 'education' ? 'M16 42L27 17H37L48 42z' : HUMP} fill="var(--paper)" stroke="var(--key)" strokeWidth="1.6" strokeLinejoin="round" />
      {FRONT[name] && <path className={s.miniInk} d={FRONT[name]} fill="var(--warm)" />}
      <path d={LINES[name]} fill="none" stroke={name === 'contact' || name === 'education' ? 'var(--paper)' : 'var(--key)'} strokeWidth={name === 'contact' || name === 'education' ? 2.4 : 1.6} strokeLinecap="round" strokeLinejoin="round" />
      <path d="M.8 .8H63.2V45.2H.8z" fill="none" stroke="var(--key)" strokeWidth="1.6" />
    </svg>
  )
})

// ---- a drawn arrow, pointing right; the styles turn it

const ARROW = stroke([[4, 21], [14, 19.4], [26, 20.4], [38, 20]], 4.4, { taper: 0.5 }) + stroke([[25, 7], [31, 14], [39, 20], [31, 26.6], [25, 34]], 5, { taper: 0.4, seed: 2 })
export const Arrow = ({ turn }) => (
  <svg className={s.arrow} data-turn={turn} viewBox="0 0 44 40" aria-hidden="true" focusable="false">
    <path d={ARROW} fill="currentColor" />
  </svg>
)
