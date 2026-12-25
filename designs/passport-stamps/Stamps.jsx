// Everything pressed, printed or embossed: rubber stamps, seals, the rosette, the wavy paper and
// the compass on the cover. All of it is drawn from the résumé's own words and dates.
import { seeded, straightOnly } from './model'
import s from './passport.module.css'

const clean = (t) => t.replace(/[^\p{L}\p{N}]+/gu, '-')
const wide = (c) => c.codePointAt(0) > 0x2e7f
// rough width of a line in ems, set in condensed capitals
const ems = (t) => [...t].reduce((n, c) => n + (wide(c) ? 1.05 : c === ' ' ? 0.26 : /[iIl1.,'|]/.test(c) ? 0.28 : 0.5), 0)

// the largest size at which a line fits, and the line cut short if even the smallest is too big
function fit(text, room, max, min) {
  let t = text
  let size = Math.min(max, room / ems(t))
  if (size < min) {
    const chars = [...t]
    while (chars.length > 2 && ems(chars.join('') + '…') * min > room) chars.pop()
    t = chars.join('').trimEnd() + '…'
    size = min
  }
  return [t, +size.toFixed(2)]
}
// a name on one line, or broken in two at the space nearest its middle
function twoLines(text, room, max, min) {
  if (ems(text) * max * 0.8 <= room || !/\s/.test(text)) return [fit(text, room, max, min)]
  const gaps = [...text.matchAll(/\s+/g)].map((m) => m.index)
  const mid = gaps.reduce((a, b) => (Math.abs(b - text.length / 2) < Math.abs(a - text.length / 2) ? b : a))
  const a = fit(text.slice(0, mid), room, max * 0.86, min)
  const b = fit(text.slice(mid).trim(), room, max * 0.86, min)
  const size = Math.min(a[1], b[1])
  return [[a[0], size], [b[0], size]]
}

// the broken edge and dry patches of a rubber stamp, in three seeds that every stamp shares
export function Inks() {
  return (
    <svg className={s.defs} width="0" height="0" aria-hidden="true">
      <defs>
        {[4, 17, 31].map((seed, i) => (
          <filter key={i} id={`ps-ink-${i}`} x="-6%" y="-6%" width="112%" height="112%">
            <feTurbulence type="fractalNoise" baseFrequency="0.11" numOctaves="2" seed={seed} result="wobble" />
            <feDisplacementMap in="SourceGraphic" in2="wobble" scale="1.9" xChannelSelector="R" yChannelSelector="G" result="edge" />
            <feTurbulence type="fractalNoise" baseFrequency="0.55" numOctaves="2" seed={seed + 1} result="grain" />
            <feColorMatrix in="grain" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 7 -1.75" result="specks" />
            <feTurbulence type="fractalNoise" baseFrequency="0.028" numOctaves="2" seed={seed + 2} result="cloud" />
            <feColorMatrix in="cloud" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 3.2 -0.3" result="patches" />
            <feComposite in="edge" in2="specks" operator="in" result="worn" />
            <feComposite in="worn" in2="patches" operator="in" />
          </filter>
        ))}
      </defs>
    </svg>
  )
}

// an arrow going in through a doorway, or out of one
const Way = ({ out, x, y }) => (
  <g transform={`translate(${x} ${y})`} fill="none" stroke="currentColor" strokeWidth="1.7">
    <path d={out ? 'M-3-5H-9V5H-3' : 'M3-5H9V5H3'} />
    <path d={out ? 'M-5 0H8M4-3.4 8 0 4 3.4' : 'M-9 0H4M0-3.4 4 0 0 3.4'} />
  </g>
)

const SIZES = { circle: [122, 122], ring: [126, 126], oval: [156, 108], box: [146, 96], cut: [158, 98] }

// One impression. `name` goes round the rim or along the top, `date` across the middle, `word` below.
export function Stamp({ id, shape, ink, rough = 0, hit = 0, name, date, word, out, plain }) {
  const kind = (shape === 'circle' || shape === 'ring' || shape === 'oval') && name && straightOnly(name) ? 'box' : shape
  const [w, h] = SIZES[kind]
  date = (date || '').toUpperCase()
  const cx = w / 2
  const cy = h / 2
  const key = `ps-${clean(id)}`
  const up = (name || '').toLocaleUpperCase()
  const lift = straightOnly(up) ? 0 : 0.3
  let body

  if (kind === 'circle' || kind === 'ring') {
    const r = 43
    const [text, size] = fit(up, 190, 13.8, 7.6)
    const dates = fit(date || word, 74, 21, 9)
    body = (
      <>
        <circle cx={cx} cy={cy} r={58} fill="none" stroke="currentColor" strokeWidth={kind === 'ring' ? 1.2 : 3} />
        {kind === 'ring' ? (
          <circle cx={cx} cy={cy} r={60.5} fill="none" stroke="currentColor" strokeWidth="3.4" strokeDasharray="3.2 2.23" />
        ) : (
          <circle cx={cx} cy={cy} r={54.6} fill="none" stroke="currentColor" strokeWidth="0.9" />
        )}
        <path id={key} d={`M${cx} ${cy + r}A${r} ${r} 0 1 1 ${cx + 0.01} ${cy + r}`} fill="none" />
        <text fontSize={size} letterSpacing={lift} textAnchor="middle">
          <textPath href={`#${key}`} startOffset="50%">
            {text}
          </textPath>
        </text>
        <path d={`M${cx - 38} ${cy - 13}H${cx + 38}M${cx - 38} ${cy + 13}H${cx + 38}`} stroke="currentColor" strokeWidth="1.6" />
        <text x={cx} y={cy + dates[1] * 0.355} fontSize={dates[1]} textAnchor="middle">
          {dates[0]}
        </text>
        <Way out={out} x={cx} y={cy - 23} />
        {date && (
          <text x={cx} y={cy + 27} fontSize="12.5" letterSpacing="1.4" textAnchor="middle">
            {word}
          </text>
        )}
        <path d={`M${cx - 9} ${cy + 36}h18M${cx - 5} ${cy + 40}h10`} stroke="currentColor" strokeWidth="1.3" />
      </>
    )
  } else if (kind === 'oval') {
    const [text, size] = fit(up, 146, 13.5, 7.6)
    const dates = fit(date || word, 88, 22, 9)
    body = (
      <>
        <ellipse cx={cx} cy={cy} rx={75} ry={51} fill="none" stroke="currentColor" strokeWidth="3" />
        <ellipse cx={cx} cy={cy} rx={52} ry={28.5} fill="none" stroke="currentColor" strokeWidth="1" />
        <path id={key} d={`M${cx - 57} ${cy + 8}A58.5 35.5 0 1 1 ${cx + 57} ${cy + 8}`} fill="none" />
        <text fontSize={size} letterSpacing={lift} textAnchor="middle">
          <textPath href={`#${key}`} startOffset="50%">
            {text}
          </textPath>
        </text>
        <text x={cx} y={cy + (date ? 5 : 8)} fontSize={dates[1]} textAnchor="middle">
          {dates[0]}
        </text>
        {date && (
          <text x={cx} y={cy + 18} fontSize="10.5" letterSpacing="1.6" textAnchor="middle">
            {word}
          </text>
        )}
        <Way out={out} x={cx} y={cy + 40} />
      </>
    )
  } else {
    const box = kind === 'box'
    const names = up ? twoLines(up, box ? 126 : 100, 15.5, 7.6) : []
    const dates = fit(date || word, box ? 124 : 122, up ? 23 : 30, 9)
    const two = names.length === 2
    body = (
      <>
        {box ? (
          <>
            <rect x="2" y="2" width={w - 4} height={h - 4} rx="7" fill="none" stroke="currentColor" strokeWidth="3" />
            <rect x="6" y="6" width={w - 12} height={h - 12} rx="4" fill="none" stroke="currentColor" strokeWidth="0.9" />
          </>
        ) : (
          <>
            <path d={`M24 2H${w - 24}L${w - 2} ${cy} ${w - 24} ${h - 2}H24L2 ${cy}Z`} fill="none" stroke="currentColor" strokeWidth="3" strokeLinejoin="round" />
            <path d={`M26.5 6.5H${w - 26.5}L${w - 7.5} ${cy} ${w - 26.5} ${h - 6.5}H26.5L7.5 ${cy}Z`} fill="none" stroke="currentColor" strokeWidth="0.9" />
          </>
        )}
        {names.map(([t, size], i) => (
          <text key={i} x={cx} y={two ? 20 + i * 12.5 : 26} fontSize={size} letterSpacing={lift} textAnchor="middle">
            {t}
          </text>
        ))}
        <path d={`M${box ? 12 : 17} ${two ? 38 : 34}H${w - (box ? 12 : 17)}M${box ? 12 : 17} ${two ? 66 : 64}H${w - (box ? 12 : 17)}`} stroke="currentColor" strokeWidth="1.4" />
        <text x={cx} y={(two ? 52 : 49) + dates[1] * 0.355} fontSize={dates[1]} textAnchor="middle">
          {dates[0]}
        </text>
        {date && !plain && (
          <>
            <text x={cx - 12} y={h - 13.5} fontSize="13" letterSpacing="1.6" textAnchor="middle">
              {word}
            </text>
            <Way out={out} x={cx + 26} y={h - 18} />
          </>
        )}
        {(plain || !date) && <path d={`M${cx - 22} ${h - 18}h44`} stroke="currentColor" strokeWidth="1.4" strokeDasharray="4 3" />}
      </>
    )
  }
  return (
    <svg
      className={s.ink}
      data-ink={ink}
      viewBox={`0 0 ${w} ${h}`}
      style={{ '--w': w, '--h': h, '--hit': `${hit}deg`, filter: `url(#ps-ink-${rough})` }}
      aria-hidden="true"
      fill="currentColor"
    >
      {body}
    </svg>
  )
}

// a small stamp with nothing but its dates, for the collected page
export function DateStamp({ from, to, ink, rough, hit }) {
  const a = fit(from || to || 'ENTRY', 58, 19, 8)
  const b = from && to ? fit(to, 58, 19, 8) : null
  return (
    <svg className={s.ink} data-ink={ink} viewBox="0 0 74 74" style={{ '--w': 74, '--h': 74, '--hit': `${hit}deg`, filter: `url(#ps-ink-${rough})` }} aria-hidden="true" fill="currentColor">
      <circle cx="37" cy="37" r="34.5" fill="none" stroke="currentColor" strokeWidth="2.4" />
      <text x="37" y={b ? 33 : 43} fontSize={a[1]} textAnchor="middle">
        {a[0]}
      </text>
      {b && (
        <>
          <path d="M10 37H64" stroke="currentColor" strokeWidth="1.3" />
          <text x="37" y="55" fontSize={b[1]} textAnchor="middle">
            {b[0]}
          </text>
        </>
      )}
    </svg>
  )
}

// A press into the paper with no ink: only its lit and shaded edges show.
export function Seal({ id, name, year, points }) {
  const straight = straightOnly(name)
  const [text, size] = fit(name.toLocaleUpperCase(), 268, 15, 8)
  const teeth = Array.from({ length: points * 2 }, (_, i) => {
    const a = (i * Math.PI) / points
    const r = i % 2 ? 73 : 79
    return `${(80 + Math.sin(a) * r).toFixed(1)} ${(80 - Math.cos(a) * r).toFixed(1)}`
  }).join('L')
  const key = `ps-seal-${clean(id)}`
  return (
    <svg className={s.seal} viewBox="0 0 160 160" aria-hidden="true">
      <path className={s.sealBase} d={`M${teeth}Z`} />
      <g className={s.sealRaised}>
        <circle cx="80" cy="80" r="67" fill="none" strokeWidth="2.4" />
        <circle cx="80" cy="80" r="44" fill="none" strokeWidth="1.8" />
        {!straight && (
          <>
            <path id={key} d="M80 130A50 50 0 1 1 80.01 130" fill="none" stroke="none" />
            <text fontSize={size} letterSpacing="0.6" textAnchor="middle">
              <textPath href={`#${key}`} startOffset="50%">
                {text}
              </textPath>
            </text>
          </>
        )}
        {year && (
          <text x="80" y="91" fontSize="31" textAnchor="middle">
            {year}
          </text>
        )}
        {[-1, 1].map((k) => (
          <g key={k} transform={`translate(80 80) scale(${k} 1)`} fill="none" strokeWidth="2">
            {year ? <path d="M4 36C18 35 28 27 34 16M12 34l1-7M19 31l0-7M25 26l-1-6M30 21l-2-5" /> : <path d="M2 34C24 32 36 14 32-14M12 32l0-8M20 27l-2-8M27 19l-4-7M31 9l-5-5M33-2l-6-3" />}
          </g>
        ))}
      </g>
    </svg>
  )
}

// ---- line work printed on the paper

// one closed curve with `k` lobes; copies turned a little at a time make the rosette
function lobe(k, r, depth, turn = 0) {
  const n = Math.max(120, k * 14)
  let d = ''
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2
    const q = r * (1 - depth + depth * Math.cos(k * a + turn))
    d += `${i ? 'L' : 'M'}${(Math.sin(a) * q).toFixed(1)} ${(-Math.cos(a) * q).toFixed(1)}`
  }
  return d + 'Z'
}

export function Rosette({ seed, className, children, copies = 7, id }) {
  const r = seeded(seed)
  r()
  const rings = [
    [8 + Math.floor(r() * 7), 98, 0.17 + r() * 0.08],
    [5 + Math.floor(r() * 5), 78, 0.24 + r() * 0.12],
    [9 + Math.floor(r() * 7), 48, 0.12 + r() * 0.1],
  ]
  return (
    <svg className={className} viewBox="-100 -100 200 200" aria-hidden="true">
      <g fill="none" stroke="currentColor" strokeWidth="0.55">
        {rings.map(([k, size, depth], i) => (
          <g key={i}>
            <path id={`${id}-${i}`} d={lobe(k, size, depth)} />
            {Array.from({ length: copies - 1 }, (_, c) => (
              <use key={c} href={`#${id}-${i}`} transform={`rotate(${((360 / k / copies) * (c + 1)).toFixed(2)})`} />
            ))}
          </g>
        ))}
      </g>
      {children}
    </svg>
  )
}

// The security paper: two sets of sine curves that cross. It repeats without a seam in both directions.
export function wavyPaper(seed, color) {
  const r = seeded(seed)
  r()
  const W = 240
  const rows = 18
  const gap = 9
  const H = rows * gap
  const H1 = (v) => +v.toFixed(1)
  const set = (waves, height, drift) => {
    const half = W / waves / 2
    let d = ''
    for (let i = -2; i < rows + 2; i++) {
      const phase = (((i / rows) * drift) % 1) * half * 2
      const amp = height * (0.72 + 0.28 * Math.cos((i / rows) * Math.PI * 2))
      d += `M${H1(-phase - half * 2)} ${i * gap}`
      for (let j = 0; j < waves * 2 + 6; j++) {
        const h = H1((j % 2 ? 1 : -1) * amp * 1.33)
        d += `c${H1(half * 0.364)} ${h} ${H1(half * 0.636)} ${h} ${H1(half)} 0`
      }
    }
    return d
  }
  // neighbours in a set may lean on each other but never cross, or the lines clot into dark streaks
  const a = set(1 + Math.floor(r() * 2), 12 + r() * 7, r() < 0.5 ? 1 : -1)
  const b = set(2 + Math.floor(r() * 2), 6 + r() * 5, r() < 0.5 ? 1 : -1)
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='${W}' height='${H}' viewBox='0 0 ${W} ${H}'><g fill='none' stroke='${color}' stroke-width='.7'><path d='${a}' opacity='.2'/><path d='${b}' opacity='.12'/></g></svg>`
  return `url("data:image/svg+xml,${encodeURIComponent(svg).replace(/%20/g, ' ').replace(/%2C/g, ',').replace(/%3D/g, '=').replace(/'/g, '%27')}")`
}

// the invented emblem: a compass whose hub carries the holder's initials
export function Compass({ mark }) {
  const point = (a, long, half) => (
    <g key={a} transform={`rotate(${a})`}>
      <path d={`M0 ${-long}L${half} -34 0 -30Z`} fill="url(#ps-foil-a)" />
      <path d={`M0 ${-long}L${-half} -34 0 -30Z`} fill="none" stroke="url(#ps-foil-a)" strokeWidth="1.1" />
    </g>
  )
  return (
    <svg className={s.compass} viewBox="-100 -100 200 200" aria-hidden="true">
      <defs>
        <linearGradient id="ps-foil-a" gradientUnits="userSpaceOnUse" x1="-80" y1="-90" x2="80" y2="90">
          <stop offset="0" stopColor="#f0dc9c" />
          <stop offset="0.4" stopColor="var(--foil)" />
          <stop offset="0.55" stopColor="#efdca0" />
          <stop offset="1" stopColor="var(--foil)" />
        </linearGradient>
      </defs>
      {[45, 135, 225, 315].map((a) => point(a, 68, 9))}
      {[0, 90, 180, 270].map((a) => point(a, 95, 12))}
      <g fill="none" stroke="url(#ps-foil-a)">
        <circle r="78" strokeWidth="1.2" strokeDasharray="1.2 7" />
        <circle r="59" strokeWidth="1" />
        <circle r="30" strokeWidth="2" />
        <circle r="26" strokeWidth="0.8" />
      </g>
      <text y="8.5" fontSize="25" textAnchor="middle" fill="url(#ps-foil-a)">
        {mark}
      </text>
    </svg>
  )
}

// a penned line from an entry to its exit, never quite straight
export function PenLine({ seed, open, tall }) {
  const r = seeded(`${seed} line`)
  r()
  const w = () => (r() * 7 - 3.5).toFixed(1)
  const d = tall
    ? `M2 4C${8 + r() * 6} ${46 + r() * 8} ${34 + r() * 10} ${70 + r() * 8} 97 ${80 + r() * 6}`
    : `M1 ${50 + +w()}C22 ${44 + +w()} 40 ${58 + +w()} 60 ${50 + +w()}S86 ${46 + +w()} 99 ${50 + +w()}`
  return (
    <svg className={`${s.pen} ${tall ? s.penTall : s.penWide}`} viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" data-open={open || undefined}>
      <path d={d} fill="none" stroke="currentColor" vectorEffect="non-scaling-stroke" />
    </svg>
  )
}
