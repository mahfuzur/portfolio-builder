// Small engraved drawings used outside the canvas.

const at = (a, r) => `${(50 + Math.cos(a) * r).toFixed(2)} ${(50 + Math.sin(a) * r).toFixed(2)}`
// a ray in two halves, one filled and one left open, as a compass rose is shaded
function rays(count, turn, long, wide) {
  return [...Array(count)].map((_, i) => {
    const a = turn + (i * Math.PI * 2) / count
    const d = Math.PI / count
    return { full: `M50 50L${at(a, long)}L${at(a + d, wide)}Z`, open: `M50 50L${at(a, long)}L${at(a - d, wide)}Z` }
  })
}
const SETS = [rays(16, Math.PI / 16, 33, 8), rays(4, Math.PI / 4, 35, 10), rays(4, 0, 46, 11)]

export function Rose({ className }) {
  return (
    <svg className={className} viewBox="0 0 100 100" aria-hidden="true">
      <g fill="none" stroke="currentColor">
        <circle cx="50" cy="50" r="38.5" strokeWidth="0.7" />
        <circle cx="50" cy="50" r="35.5" strokeWidth="0.5" />
        <path strokeWidth="0.6" d={[...Array(72)].map((_, i) => `M${at((i * Math.PI) / 36, 35.5)}L${at((i * Math.PI) / 36, i % 9 === 0 ? 40.5 : 38.5)}`).join('')} />
        <circle cx="50" cy="50" r="20" strokeWidth="0.5" />
      </g>
      {SETS.map((set, n) => (
        <g key={n} stroke="currentColor" strokeWidth="0.6" strokeLinejoin="round">
          {set.map((r, i) => (
            <g key={i}>
              <path d={r.open} fill="var(--rose-ground, #10254a)" />
              <path d={r.full} fill="currentColor" />
            </g>
          ))}
        </g>
      ))}
      <circle cx="50" cy="50" r="3.2" fill="var(--rose-ground, #10254a)" stroke="currentColor" strokeWidth="0.8" />
    </svg>
  )
}

const poly = (n, inner, short = 1) =>
  [...Array(n * 2)]
    .map((_, i) => {
      const a = -Math.PI / 2 + (i * Math.PI) / n
      const d = i % 2 ? 10 * inner : (i / 2) % 2 ? 10 * short : 10
      return `${(12 + Math.cos(a) * d).toFixed(2)},${(12 + Math.sin(a) * d).toFixed(2)}`
    })
    .join(' ')
const FIGURES = { glory: poly(8, 0.42, 0.8), six: poly(6, 0.42, 0.86), four: poly(4, 0.36) }

export function Star({ mark, className }) {
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
      {mark === 'ring' ? <circle cx="12" cy="12" r="6" fill="none" stroke="currentColor" strokeWidth="2.2" /> : <polygon points={FIGURES[mark] || FIGURES.four} fill="currentColor" />}
    </svg>
  )
}

export function Arrow({ back }) {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" data-arrow="">
      <path d={back ? 'M19 12H5M10 6.5L4.5 12L10 17.5' : 'M5 12H19M14 6.5L19.5 12L14 17.5'} />
    </svg>
  )
}

export function Cross() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
      <path d="M6 6L18 18M18 6L6 18" />
    </svg>
  )
}
