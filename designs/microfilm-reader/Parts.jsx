import s from './machine.module.css'

// The machine's drawn parts. Every one is decoration: what they do is said by the control around them.

// Reel letters as somebody wrote them on the boxes with a broad marker
const STROKES = {
  A: ['M4 34C8 22 12 12 17 3C20 13 24 24 30 35', 'M8 23C14 21 21 21 27 22'],
  B: ['M7 4C7 14 6 25 7 35', 'M5 5C15 1 25 4 23 11C22 17 14 18 9 18C19 17 29 20 27 28C25 36 13 36 5 34'],
  C: ['M28 9C23 2 12 3 7 12C2 22 7 34 16 35C22 35 26 32 29 28'],
  D: ['M7 4C6 14 7 25 6 35', 'M4 4C17 2 29 8 29 19C28 31 16 36 4 34'],
  E: ['M7 4C6 15 7 25 7 34C14 34 21 34 27 33', 'M7 5C14 4 20 4 26 4', 'M7 19C13 18 18 18 23 18'],
}
export const Letter = ({ letter }) => (
  <svg className={s.letter} viewBox="0 0 34 38" aria-hidden="true">
    {STROKES[letter].map((d) => (
      <path key={d} d={d} />
    ))}
  </svg>
)

const spots = [0, 120, 240]
const at = (r, deg) => [100 + r * Math.cos((deg * Math.PI) / 180), 100 + r * Math.sin((deg * Math.PI) / 180)]

// The take-up spool with the crank on its axle, seen from the front
export function Spool({ turning }) {
  return (
    <svg className={s.spool} viewBox="0 0 200 200" aria-hidden="true">
      <defs>
        <radialGradient id="mr-pack" cx=".5" cy=".5" r=".5">
          <stop offset=".3" stopColor="#1b1a17" />
          <stop offset=".96" stopColor="#0c0d0c" />
          <stop offset="1" stopColor="#3a3833" />
        </radialGradient>
        <linearGradient id="mr-steel" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#dfe3e4" />
          <stop offset=".45" stopColor="#8b9094" />
          <stop offset="1" stopColor="#4d5256" />
        </linearGradient>
        <linearGradient id="mr-arm" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f1f3f2" />
          <stop offset=".5" stopColor="#a5aaad" />
          <stop offset="1" stopColor="#5d6265" />
        </linearGradient>
        <radialGradient id="mr-knob" cx=".36" cy=".3" r=".75">
          <stop offset="0" stopColor="#5a5b58" />
          <stop offset=".5" stopColor="#1d1e1d" />
          <stop offset="1" stopColor="#060606" />
        </radialGradient>
      </defs>
      <circle cx="100" cy="100" r="86" fill="url(#mr-pack)" />
      <circle cx="100" cy="100" r="72" className={s.pack} />
      <circle cx="100" cy="100" r="60" className={s.pack} />
      <circle cx="100" cy="100" r="48" className={s.pack} />
      <g ref={turning} className={s.turning}>
        <path
          className={s.flange}
          fill="url(#mr-steel)"
          fillRule="evenodd"
          d={`M100 6A94 94 0 1 1 99.9 6Z${spots
            .map((d) => {
              const [a, b, c, e] = [at(80, d - 88), at(80, d - 32), at(38, d - 40), at(38, d - 80)]
              return `M${a}A80 80 0 0 1 ${b}L${c}A38 38 0 0 0 ${e}Z`
            })
            .join('')}`}
        />
        <circle cx="100" cy="100" r="91" fill="none" stroke="#fff" strokeOpacity=".35" />
        <g className={s.arm}>
          <path d="M88 86H164A14 14 0 0 1 164 114H88Z" fill="url(#mr-arm)" stroke="#3b3f42" />
          <circle cx="100" cy="100" r="22" fill="url(#mr-steel)" stroke="#3b3f42" />
          <path d="M88 100H112" stroke="#2a2d2f" strokeWidth="4" />
          <circle cx="164" cy="100" r="19" fill="url(#mr-knob)" />
        </g>
      </g>
    </svg>
  )
}

// Specks and one long scratch, always the same ones
const specks = Array.from({ length: 22 }, (_, i) => {
  const r = (k) => Math.abs(Math.sin((i + 1) * 127.1 + k * 311.7) * 43758.5453) % 1
  return { x: r(1) * 100, y: r(2) * 100, w: 1 + r(3) * 2.4, h: 1 + r(4) * 1.6, a: r(5) * 180, o: 0.18 + r(6) * 0.4 }
})
export const Dust = () => (
  <div className={s.dust} aria-hidden="true">
    {specks.map((p, i) => (
      <i key={i} style={{ left: `${p.x.toFixed(1)}%`, top: `${p.y.toFixed(1)}%`, width: `${p.w.toFixed(1)}px`, height: `${p.h.toFixed(1)}px`, opacity: p.o.toFixed(2), transform: `rotate(${Math.round(p.a)}deg)` }} />
    ))}
    <svg viewBox="0 0 10 100" preserveAspectRatio="none">
      <path d="M5 0C5.6 14 4.6 30 5 44S5.5 70 4.8 82 5 96 5.1 100" />
    </svg>
    <svg className={s.hair} viewBox="0 0 60 30">
      <path d="M3 22C14 6 24 28 34 14S50 6 57 11" />
    </svg>
  </div>
)
