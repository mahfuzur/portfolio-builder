// The parts of the object that never change: the turned base, the glass, and the marks engraved on the studs.
import { mix } from './colour'

// The base is a stack of turned bands. Every band sags a little in the middle, because we look slightly down on it.
const band = (w0, y0, w1, y1, bend0, bend1, bulge = 0) => {
  const c = 230
  return `M${c - w0} ${y0}Q${c} ${y0 + bend0 * 2} ${c + w0} ${y0}Q${c + (w0 + w1) / 2 + bulge} ${(y0 + y1) / 2} ${c + w1} ${y1}Q${c} ${y1 + bend1 * 2} ${c - w1} ${y1}Q${c - (w0 + w1) / 2 - bulge} ${(y0 + y1) / 2} ${c - w0} ${y0}Z`
}

export function Base({ className, wood, brass, night }) {
  const w = (t) => mix(wood, '#ffffff', t), d = (t) => mix(wood, '#140b05', t)
  return (
    <svg className={className} viewBox="0 0 460 177" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <linearGradient id="sg-turn" x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stopColor={d(0.6)} />
          <stop offset=".09" stopColor={d(0.1)} />
          <stop offset=".25" stopColor={w(0.2)} />
          <stop offset=".42" stopColor={w(0.02)} />
          <stop offset=".78" stopColor={d(0.42)} />
          <stop offset="1" stopColor={d(0.72)} />
        </linearGradient>
        <linearGradient id="sg-deep" x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stopColor={d(0.72)} />
          <stop offset=".25" stopColor={d(0.32)} />
          <stop offset="1" stopColor={d(0.8)} />
        </linearGradient>
        <linearGradient id="sg-band" x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stopColor={mix(brass, night, 0.6)} />
          <stop offset=".24" stopColor={mix(brass, '#fff6d8', 0.6)} />
          <stop offset=".5" stopColor={brass} />
          <stop offset="1" stopColor={mix(brass, night, 0.68)} />
        </linearGradient>
        <linearGradient id="sg-round" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity=".2" />
          <stop offset=".12" stopColor="#fff" stopOpacity="0" />
          <stop offset=".72" stopColor="#000" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity=".34" />
        </linearGradient>
        <clipPath id="sg-drum"><path d={band(200, 27, 206, 138, 6, 7, 4)} /></clipPath>
      </defs>
      <path d={band(146, 0, 156, 14, 8, 8, 5)} fill="url(#sg-turn)" />
      <path d={band(146, 0, 156, 14, 8, 8, 5)} fill="url(#sg-round)" />
      <path d={band(147, 1, 148, 4.6, 8, 8)} fill="url(#sg-band)" />
      <path d={band(156, 14, 200, 28, 8, 6, -13)} fill="url(#sg-deep)" />
      <path d={band(204, 136, 204, 147, 7, 7, -4)} fill="url(#sg-deep)" />
      <path d={band(200, 27, 206, 138, 6, 7, 4)} fill="url(#sg-turn)" />
      <g clipPath="url(#sg-drum)" fill="none" stroke={d(0.62)} strokeOpacity=".3" strokeWidth="1.1" vectorEffect="non-scaling-stroke">
        <path d="M20 58Q110 66 170 60T330 66T440 58" />
        <path d="M20 82Q80 92 128 86Q168 78 196 88Q236 100 300 90T440 84" />
        <path d="M20 94Q84 104 132 97Q170 88 198 97Q240 110 306 101T440 96" />
        <path d="M20 106Q90 114 150 108T310 113T440 108" />
        <path d="M20 122Q120 132 220 126T440 123" />
        <path d="M20 44Q140 52 240 46T440 43" />
        <path d="M144 91q14 -5 26 1q-12 6 -26 -1z" />
      </g>
      <path d={band(200, 27, 206, 138, 6, 7, 4)} fill="url(#sg-round)" />
      <path d={band(205, 145, 222, 170, 7, 7, 8)} fill="url(#sg-turn)" />
      <path d={band(205, 145, 222, 170, 7, 7, 8)} fill="url(#sg-round)" />
    </svg>
  )
}

// Reflections sit on the glass near its edge and leave the middle clear.
export function Glass({ className, snow, night }) {
  return (
    <svg className={className} viewBox="-200 -200 400 400" aria-hidden="true">
      <defs>
        <radialGradient id="sg-rim">
          <stop offset=".8" stopColor={night} stopOpacity="0" />
          <stop offset=".93" stopColor={night} stopOpacity=".26" />
          <stop offset=".985" stopColor={night} stopOpacity=".72" />
          <stop offset="1" stopColor={night} stopOpacity=".9" />
        </radialGradient>
        <linearGradient id="sg-shine" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={snow} stopOpacity=".62" />
          <stop offset="1" stopColor={snow} stopOpacity="0" />
        </linearGradient>
        <linearGradient id="sg-pane" x1="0" y1="0" x2=".7" y2="1">
          <stop offset="0" stopColor={snow} stopOpacity=".3" />
          <stop offset="1" stopColor={snow} stopOpacity=".08" />
        </linearGradient>
        <linearGradient id="sg-edge" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={snow} stopOpacity=".95" />
          <stop offset=".4" stopColor={snow} stopOpacity=".12" />
          <stop offset=".68" stopColor={snow} stopOpacity=".1" />
          <stop offset="1" stopColor={snow} stopOpacity=".6" />
        </linearGradient>
      </defs>
      <circle r="200" fill="url(#sg-rim)" />
      {/* the window of the room, bent by the curve */}
      <g fill="url(#sg-pane)">
        <path d="M-141 -92Q-128 -112 -110 -128L-93 -106Q-108 -93 -119 -77Z" />
        <path d="M-104 -133Q-86 -147 -65 -157L-55 -130Q-73 -122 -88 -110Z" />
        <path d="M-146 -84L-123 -69Q-133 -53 -139 -35L-166 -43Q-159 -65 -146 -84Z" />
        <path d="M-88 -102Q-104 -89 -115 -73" fill="none" />
      </g>
      <path d="M-184 -22A185 185 0 0 1 -58 -176A198 198 0 0 0 -184 -22Z" fill="url(#sg-shine)" />
      <path d="M176 66A188 188 0 0 1 116 148A170 170 0 0 0 176 66Z" fill={snow} opacity=".2" />
      <circle r="198.6" fill="none" stroke="url(#sg-edge)" strokeWidth="2" />
    </svg>
  )
}

const MARKS = {
  about: 'M4 12.5 12 5l8 7.5M6.5 11v8h11v-8M10.5 19v-4.5h3V19',
  work: 'M3.5 19.5h17M5 19V9l3.5-3L12 9v10M12 19v-6h7v6M8.5 11v2M8.5 15.500v1M15.500 15.500v1',
  projects: 'M4 10h16M6 10v9M18 10v9M4 5h16l1 5H3zM8 15h8M9 5l-.5 5M15 5l.5 5',
  skills: 'M12 4v16.500M6 6h11l2.500 2-2.500 2H6zM18 12H7.500L5 14l2.500 2H18z',
  education: 'M12 4v1.500M6.500 16.500c1.500-1.500 1.500-3 1.500-5.500a4 4 0 0 1 8 0c0 2.500 0 4 1.500 5.500zM10.500 19a1.600 1.600 0 0 0 3 0',
  contact: 'M4 7h16v11H4zM4.500 7.500 12 13.500l7.500-6',
}
export const Mark = ({ kind }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
    <path d={MARKS[kind]} />
  </svg>
)
