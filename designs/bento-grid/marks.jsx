// Every drawing on the page: line pictograms, the emblem made of the person's initials and the
// abstract streets behind the city. All are decoration, so all are hidden from screen readers.
import { hash } from './model'

const PICTOGRAMS = {
  // a satchel
  work: (
    <>
      <path d="M8 24a6 6 0 0 1 6-6h36a6 6 0 0 1 6 6v24a6 6 0 0 1-6 6H14a6 6 0 0 1-6-6z" />
      <path d="M22 18v-3a6 6 0 0 1 6-6h8a6 6 0 0 1 6 6v3" />
      <path d="M8 28c5 7 13 9 20 9m28-9c-5 7-13 9-20 9" />
      <path d="M28 33h8v8h-8z" />
    </>
  ),
  // three shapes that overlap
  skills: (
    <>
      <circle cx="23" cy="24" r="14" />
      <path d="M29 28h25v25H29z" />
      <path d="M8 54l12-21 12 21z" />
    </>
  ),
  // an open book
  education: (
    <>
      <path d="M32 18c-6-6-14-7-24-7v36c10 0 18 1 24 7 6-6 14-7 24-7V11c-10 0-18 1-24 7z" />
      <path d="M32 18v36" />
      <path d="M16 21c4 0 7 1 9 2m-9 8c4 0 7 1 9 2m23-12c-4 0-7 1-9 2m9 8c-4 0-7 1-9 2" />
    </>
  ),
  // stacked trays
  more: (
    <>
      <path d="M8 42h48v7a5 5 0 0 1-5 5H13a5 5 0 0 1-5-5z" />
      <path d="M8 26h48v7a5 5 0 0 1-5 5H13a5 5 0 0 1-5-5z" />
      <path d="M8 10h48v7a5 5 0 0 1-5 5H13a5 5 0 0 1-5-5z" />
      <path d="M32 10v12m-12 4v12m24 4v12" />
    </>
  ),
}

// Eight neutral figures for projects. They stand for "a piece of work", not for its subject.
const FIGURES = [
  <>
    <path d="M8 54V34a24 24 0 0 1 48 0v20" />
    <path d="M18 54V35a14 14 0 0 1 28 0v19" />
    <path d="M28 54V36a4 4 0 0 1 8 0v18M8 54h48" />
  </>,
  <>
    <path d="M8 54V42h12V31h12V20h12V9h12v45z" />
    <path d="M20 42v12m12-23v23m12-34v34" />
  </>,
  <>
    <circle cx="32" cy="32" r="24" />
    <circle cx="32" cy="38" r="17" />
    <circle cx="32" cy="45" r="9" />
  </>,
  <>
    <path d="M9 9h46v46H9z" />
    <path d="M32 9v46M9 32h46" />
    <path d="M9 32A23 23 0 0 1 32 9m0 46a23 23 0 0 1 23-23" />
  </>,
  <>
    <rect x="8" y="22" width="34" height="20" rx="10" />
    <rect x="22" y="8" width="20" height="34" rx="10" />
    <rect x="22" y="36" width="34" height="20" rx="10" />
  </>,
  <>
    <path d="M32 54L8 30a34 34 0 0 1 48 0z" />
    <path d="M32 54L18 23m14 31V20m0 34l14-31" />
    <circle cx="32" cy="54" r="2" />
  </>,
  <>
    <path d="M8 18c8-8 16-8 24 0s16 8 24 0" />
    <path d="M8 32c8-8 16-8 24 0s16 8 24 0" />
    <path d="M8 46c8-8 16-8 24 0s16 8 24 0" />
  </>,
  <>
    <path d="M32 8l21 12v24L32 56 11 44V20z" />
    <path d="M11 20l21 12 21-12M32 32v24" />
    <path d="M21.5 14L43 26" />
  </>,
]

const line = { fill: 'none', stroke: 'currentColor', strokeWidth: 2.5, strokeLinecap: 'round', strokeLinejoin: 'round' }

export function Pictogram({ kind, mark = 0, className }) {
  return (
    <svg className={className} viewBox="0 0 64 64" preserveAspectRatio="xMinYMin" aria-hidden="true" {...line}>
      {kind === 'project' ? FIGURES[mark] : PICTOGRAMS[kind]}
    </svg>
  )
}

export function LinkMark({ kind }) {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" {...line} strokeWidth="1.8">
      {kind === 'email' ? (
        <path d="M3.5 6.5h17v11h-17zM4 7l8 6.5L20 7" />
      ) : (
        <path d="M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM3.5 9.5h17M3.5 14.5h17M12 3c-5 5.5-5 12.5 0 18 5-5.5 5-12.5 0-18z" />
      )}
    </svg>
  )
}

// What fills the compartments without a letter.
const FILLINGS = [
  ({ x, y, w, h }) => {
    const r = Math.min(w, h) / 2 - 7
    return [r, r * 0.62, r * 0.24].map((q) => <circle key={q} cx={x + w / 2} cy={y + h / 2} r={q} />)
  },
  ({ x, y, w, h }) => {
    const r = Math.min(w / 2, h) - 9
    return [r, r * 0.6].map((q) => (
      <path key={q} d={`M${x + w / 2 - q} ${y + h - 9}a${q} ${q} 0 0 1 ${q * 2} 0z`} />
    ))
  },
  ({ x, y, w, h }) => <path d={[0.28, 0.5, 0.72].map((k) => `M${x + 9} ${y + h * k}q${(w - 18) / 4} -8 ${(w - 18) / 2} 0t${(w - 18) / 2} 0`).join('')} />,
  ({ x, y, w, h }) => (
    <>
      <path d={`M${x + 10} ${y + h - 10}C${x + 6} ${y + 14} ${x + w * 0.5} ${y + 8} ${x + w - 10} ${y + 10}C${x + w - 8} ${y + h * 0.6} ${x + w * 0.6} ${y + h - 6} ${x + 10} ${y + h - 10}z`} />
      <path d={`M${x + 10} ${y + h - 10}L${x + w * 0.66} ${y + h * 0.36}`} />
    </>
  ),
]

// A small packed tray with the initials in two of its compartments. The name decides the rest.
export function Emblem({ name, letters, className }) {
  const n = hash(name)
  const cut = [46, 54, 62][n % 3] // where the two rows are divided
  const flip = (n >>> 3) % 2
  const a = 6
  const b = 114
  const mid = 58 + ((n >>> 5) % 3) * 4
  const row = (y, h, at) => [
    { x: a, y, w: at - a - 3, h },
    { x: at + 3, y, w: b - at - 3, h },
  ]
  const cells = [...row(a, mid - a - 3, cut), ...row(mid + 3, b - mid - 3, 120 - cut)]
  const at = letters.length > 1 ? [flip ? 1 : 0, flip ? 2 : 3] : letters.length ? [flip ? 1 : 0] : []
  const tone = ['--blush', '--mint', '--lavender', '--ground']
  let filling = n >>> 7
  return (
    <svg className={className} viewBox="0 0 120 120" aria-hidden="true" {...line}>
      {cells.map((c, i) => {
        const letter = letters[at.indexOf(i)]
        const F = FILLINGS[(filling += letter ? 0 : 1) % FILLINGS.length]
        return (
          <g key={i}>
            <rect x={c.x} y={c.y} width={c.w} height={c.h} rx="13" style={{ fill: `var(${tone[(i + (n >>> 9)) % 4]})` }} />
            {letter ? (
              <text x={c.x + c.w / 2} y={c.y + c.h / 2} dy=".35em" textAnchor="middle" fill="currentColor" stroke="none" fontSize="37" fontWeight="700">
                {letter}
              </text>
            ) : (
              F(c)
            )}
          </g>
        )
      })}
    </svg>
  )
}

// Streets that are nowhere: two families of lines at a slant, a wide avenue, a square and a park.
export function Streets({ seed, className }) {
  let n = hash(seed)
  const next = (min, max) => {
    n = Math.imul(n ^ (n >>> 15), 2246822519) >>> 0
    return min + (n % 1000) / 1000 * (max - min)
  }
  const cross = []
  const along = []
  for (let x = -900; x < 900; x += next(46, 88)) if (Math.abs(x) > 26) cross.push(Math.round(x))
  for (let y = -900; y < 900; y += next(40, 74)) if (Math.abs(y) > 26) along.push(Math.round(y))
  const tilt = Math.round(next(-24, -10))
  const x1 = cross.find((x) => x > 0) ?? 60
  const y1 = along.find((y) => y > 0) ?? 60
  return (
    <svg className={className} viewBox="-700 -700 1400 1400" aria-hidden="true" fill="none" stroke="var(--street)" strokeWidth="5">
      <g transform={`rotate(${tilt})`}>
        <rect x="7" y={-y1 - 60} width={x1 - 12} height={y1 + 54} fill="var(--park)" stroke="none" rx="6" />
        <path d={cross.map((x, i) => `M${x} ${i % 3 ? -1000 : -160}V1000`).join('') + along.map((y, i) => `M${i % 3 ? -1000 : -190} ${y}H1000`).join('')} />
        <path d="M0-1000V1000M-1000 0H1000" strokeWidth="13" />
        <path d="M-1000 625L1000-555" strokeWidth="9" />
      </g>
      <circle r="17" fill="var(--ink)" fillOpacity=".16" stroke="none" />
      <circle r="8" fill="var(--ink)" stroke="none" />
    </svg>
  )
}
