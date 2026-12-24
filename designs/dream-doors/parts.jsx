import { createContext, useContext } from 'react'
import css from './dream.module.css'
import bankDay from './art/bank-day.webp'
import bankNight from './art/bank-night.webp'
import cumulusDay from './art/cumulus-day.webp'
import puffDay from './art/puff-day.webp'
import { cut, sizeFor } from './fit'

const CLOUDS = { 'bank-day': bankDay, 'bank-night': bankNight, 'cumulus-day': cumulusDay, 'puff-day': puffDay }
export const cloudSrc = (kind) => CLOUDS[kind].src

// -1 when the name is in a right-to-left script: every composition is mirrored
export const Dir = createContext(1)

// round so server and browser print the same digits
export const r2 = (v) => Math.round(v * 100) / 100

// Everything is placed in one coordinate system: the middle of the scene is 0,0
// and one unit (--u) is about 1% of a wide screen. `m` holds the phone values and
// `t` those of a tablet held upright; without `t` a tablet takes the phone's.
function pos({ x, y, w = 0, h = 0, m = {}, t, style }, dir) {
  const mw = m.w ?? w
  const v = { '--x': r2(dir < 0 ? -x - w : x), '--y': y, '--w': w, '--h': h, ...style }
  if (m.x !== undefined || dir < 0) v['--mx'] = r2(dir < 0 ? -(m.x ?? x) - mw : m.x)
  if (m.y !== undefined) v['--my'] = m.y
  if (m.w !== undefined) v['--mw'] = m.w
  if (m.h !== undefined) v['--mh'] = m.h
  if (t) {
    const tx = t.x ?? m.x ?? x
    v['--sx'] = r2(dir < 0 ? -tx - (t.w ?? mw) : tx)
    if (t.y !== undefined) v['--sy'] = t.y
    if (t.w !== undefined) v['--sw'] = t.w
    if (t.h !== undefined) v['--sh'] = t.h
  }
  return v
}

export function At({ x, y, w, h, m, t, d, className = '', style, children, ...rest }) {
  const dir = useContext(Dir)
  return (
    <div className={`${css.at} ${className}`} style={pos({ x, y, w, h, m, t, style }, dir)} data-d={d} {...rest}>
      {children}
    </div>
  )
}

export function Cloud({ kind, x, y, w, m, t, d = 1, slow = 60, flip, dim }) {
  const tall = kind.startsWith('bank') ? 200 / 760 : kind.startsWith('puff') ? 0.6 : 250 / 480
  return (
    <At x={x} y={y} w={w} h={r2(w * tall)} m={m && { ...m, h: m.w && r2(m.w * tall) }} t={t && { ...t, h: t.w && r2(t.w * tall) }} d={d}>
      <img className={css.cloud} style={{ '--slow': `${slow}s`, '--flip': flip ? -1 : 1, opacity: dim }} src={cloudSrc(kind)} alt="" draggable="false" decoding="async" />
    </At>
  )
}

export const Sky = ({ children, className = '' }) => <div className={`${css.sky} ${className}`}>{children}</div>

// The empty plain. y is the horizon.
export function Plain({ y, m, t, className = '' }) {
  return (
    <div className={`${css.plain} ${className}`} style={{ '--y': y, '--my': m?.y ?? y, '--sy': t?.y }}>
      <svg viewBox="0 0 1600 500" preserveAspectRatio="none" className={css.fill}>
        <path className={css.ridge} d="M0 0V9C160 2 300 16 470 8S820 -4 1010 7s360 6 590 -3V0Z" transform="translate(0 -6)" />
        <path className={css.duneA} d="M0 60C260 26 520 78 860 48s520 -34 740 6V500H0Z" />
        <path className={css.duneB} d="M0 190C340 132 640 232 1010 170s430 -30 590 -8V500H0Z" />
        <path className={css.duneC} d="M0 360C300 300 760 402 1120 336s360 -16 480 0V500H0Z" />
        <g className={css.ripple}>
          <path d="M120 118C300 104 460 134 640 120" />
          <path d="M900 104C1080 90 1240 118 1460 100" />
          <path d="M60 262C300 238 520 286 800 258" />
          <path d="M980 246C1160 226 1340 254 1560 232" />
          <path d="M260 420C520 394 760 446 1060 412" />
        </g>
      </svg>
    </div>
  )
}

// A row of stops. Wide screens show several side by side and a tablet two; on a
// phone the row is n screens long. Either way the page pans along it; stacked when nothing may move.
export const Strip = ({ children }) => (
  <div data-strip="" className={css.strip}>
    {children}
  </div>
)
export const Stop = ({ i, row = 0, children }) => (
  <div data-stop="" className={css.stop} style={{ '--i': i, '--row': row, '--pair': Math.floor(i / 2) }}>
    {children}
  </div>
)

// The opening itself is empty. While its scene is still small in the opening
// before, a copy of the frame hangs here; the real one takes over on arrival.
export const Echo = createContext(null)
export const Hole = (p) => (
  <At {...p} data-hole="" className={css.hole}>
    <div className={css.echo} aria-hidden="true">
      {useContext(Echo)}
    </div>
  </At>
)

// A slip of paper with whatever did not fit. A native disclosure: it needs no script.
// It opens upwards, or `down` where it hangs in the upper half of the scene.
export const More = ({ label = 'Read the rest', down, children }) => (
  <details className={`${css.more} ${down ? css.down : ''}`}>
    <summary>{label}</summary>
    <div className={css.sheet} tabIndex={0} role="group" aria-label={label}>
      {children}
    </div>
  </details>
)

// Paragraphs set as large as their box allows, in units. What does not fit even
// at the smallest size goes on the slip.
export function Prose({ text, box, phone, tablet, up, className = '' }) {
  if (!text.length) return null
  const { shown, more } = cut(text, [box, phone])
  return (
    <div dir="auto" className={`${css.prose} ${className}`} style={{ '--fs': sizeFor(shown, box), '--mfs': sizeFor(shown, phone), '--sfs': sizeFor(shown, tablet) }}>
      {shown.map((p, i) => (
        <p key={i}>{p}</p>
      ))}
      {more && (
        <More down={!up}>
          {text.map((p, i) => (
            <p key={i}>{p}</p>
          ))}
        </More>
      )}
    </div>
  )
}

export const seeded = (n) => {
  let s = n
  return () => {
    s = (s * 16807) % 2147483647
    return s / 2147483647
  }
}
