// The drawings on the tickets: invented marks and patterns, picked by a ticket's number.
// Everything is one colour (currentColor) so a ticket can print it in its own ink.

const pt = (r, a) => `${(r * Math.cos(a)).toFixed(1)} ${(r * Math.sin(a)).toFixed(1)}`

// A small emblem where a carrier's or venue's mark would be.
export function Emblem({ n, className }) {
  const k = n % 5
  return (
    <svg className={className} viewBox="-20 -20 40 40" aria-hidden="true" fill="currentColor">
      {k === 0 && [0, 1, 2, 3, 4, 5].map((i) => <path key={i} transform={`rotate(${i * 60})`} d="M0-3C5-8 5-14 0-19-5-14-5-8 0-3Z" />)}
      {k === 1 && (
        <>
          <path d="M-19 4 0-15 19 4H10L0-6-10 4Z" />
          <path d="M-19 17 0-2 19 17H10L0 7-10 17Z" />
        </>
      )}
      {k === 2 && (
        <>
          <path d="M0-19A19 19 0 0 1 19 0H0Z" />
          <path d="M0 19A19 19 0 0 1-19 0H0Z" />
          <circle cx="-9.5" cy="-9.5" r="7" />
          <circle cx="9.5" cy="9.5" r="7" />
        </>
      )}
      {k === 3 && [18, 11.5, 5].map((r) => <path key={r} d={`M${-r} ${r / 2 + 3}A${r} ${r} 0 0 1 ${r} ${r / 2 + 3}`} fill="none" stroke="currentColor" strokeWidth="4" />)}
      {k === 4 && <path d={`M${Array.from({ length: 16 }, (_, i) => pt(i % 2 ? 9 : 19, (i * Math.PI) / 8)).join('L')}Z`} />}
    </svg>
  )
}

// Wavy bands along the foot of a boarding pass.
export function Waves({ n, className }) {
  const rise = [9, 14, 7, 11][n % 4]
  const run = [100, 150, 75, 120][n % 4]
  const wave = (y) => {
    let d = `M-${run} ${y}`
    for (let x = -run; x < 700; x += run) d += `q${run / 4}-${rise * 2} ${run / 2} 0t${run / 2} 0`
    return d
  }
  return (
    <svg className={className} viewBox="0 0 600 64" preserveAspectRatio="none" aria-hidden="true" fill="none" stroke="currentColor">
      {[0, 1, 2, 3, 4].map((i) => (
        <path key={i} d={wave(16 + i * 12)} transform={`translate(${(i * run) / (n % 2 ? 5 : 9)} 0)`} strokeWidth={2 + i * 2.4} opacity={0.35 + i * 0.16} />
      ))}
    </svg>
  )
}

// The picture on a concert ticket. It fills its box from the bottom corner outwards.
export function Poster({ n, className }) {
  const k = n % 4
  return (
    <svg className={className} data-from={k === 2 ? 'top' : undefined} viewBox="0 0 300 300" preserveAspectRatio={k === 2 ? 'xMaxYMin slice' : 'xMaxYMax slice'} aria-hidden="true" fill="currentColor">
      {k === 0 &&
        Array.from({ length: 10 }, (_, i) => {
          const a = Math.PI + (i * Math.PI) / 19 - 0.04
          const b = a + Math.PI / 38
          return <path key={i} d={`M300 300L${300 + 460 * Math.cos(a)} ${300 + 460 * Math.sin(a)} ${300 + 460 * Math.cos(b)} ${300 + 460 * Math.sin(b)}Z`.replace(/\d+\.\d+/g, (m) => Number(m).toFixed(1))} />
        })}
      {k === 1 && [40, 84, 128, 172, 216, 260].map((r) => <circle key={r} cx="300" cy="300" r={r} fill="none" stroke="currentColor" strokeWidth="21" />)}
      {k === 2 &&
        Array.from({ length: 12 }, (_, y) =>
          Array.from({ length: 12 }, (_, x) => {
            const r = Math.min(13.2, (x + y - 6) * 0.95)
            return r > 1 && <circle key={`${x}-${y}`} cx={12 + x * 25} cy={288 - y * 25} r={r.toFixed(1)} />
          })
        )}
      {k === 3 && [0, 1, 2, 3, 4, 5].map((i) => <path key={i} d={`M${300 - i * 46} 300 V${40 + i * 44} h-24 V300Z`} />)}
    </svg>
  )
}

// Fine crossed curves, as on a pass that is meant to be hard to copy.
export function Rosette({ className }) {
  return (
    <svg className={className} viewBox="-100 -100 200 200" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="0.9">
      {Array.from({ length: 18 }, (_, i) => (
        <ellipse key={i} rx="96" ry="34" transform={`rotate(${i * 10})`} />
      ))}
    </svg>
  )
}

export function Arrow({ className }) {
  return (
    <svg className={className} viewBox="0 0 64 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="3">
      <path d="M0 12H44" strokeDasharray="5 5" />
      <path d="M44 2 58 12 44 22Z" fill="currentColor" stroke="none" />
    </svg>
  )
}

// Two turns of a rubber band round a bundle.
export function Band({ className }) {
  return (
    <svg className={className} viewBox="0 0 26 300" preserveAspectRatio="none" aria-hidden="true" fill="none">
      <path d="M8-4C5 90 11 200 7 304M18-4C22 110 14 190 19 304" stroke="#000" strokeOpacity=".28" strokeWidth="9" transform="translate(3 0)" />
      <path d="M8-4C5 90 11 200 7 304M18-4C22 110 14 190 19 304" stroke="#b9532a" strokeWidth="7.5" />
      <path d="M6.5-4C3.5 90 9.5 200 5.5 304M16.5-4C20.5 110 12.5 190 17.5 304" stroke="#e79a72" strokeWidth="1.5" />
    </svg>
  )
}
