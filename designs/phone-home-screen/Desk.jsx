import { memo } from 'react'
import s from './phone.module.css'

const Leaf = ({ turn, long, fill }) => (
  <g transform={`rotate(${turn})`}>
    <path d={`M0 0C${long * 0.3} ${-long * 0.3} ${long * 0.8} ${-long * 0.24} ${long} 0C${long * 0.8} ${long * 0.24} ${long * 0.3} ${long * 0.3} 0 0Z`} fill={fill} />
    <path d={`M20 0H${long * 0.86}`} stroke="#14161c" strokeOpacity=".22" strokeWidth="5" />
  </g>
)
const LEAVES = [[14, 380], [58, 330], [104, 370], [150, 320], [196, 360], [240, 330], [288, 370], [332, 340]]
const SMALL = [[36, 220], [128, 230], [218, 210], [310, 226]]

// The desk the phone lies on, seen straight from above. The view starts high over it, so it is larger than any window.
export const Desk = memo(function Desk() {
  return (
    <svg className={s.desk} viewBox="-3000 -2600 6000 5200" aria-hidden="true">
      <circle cx="0" cy="1100" r="1750" fill="var(--rug)" />
      <circle cx="0" cy="1100" r="1580" fill="none" stroke="var(--floor)" strokeWidth="36" />
      <g className={s.shade} transform="translate(60 90)">
        <rect x="-420" y="900" width="840" height="800" rx="220" />
        <rect x="-1800" y="-1000" width="3600" height="2000" rx="90" />
      </g>
      <rect x="-420" y="860" width="840" height="800" rx="220" fill="#7fd1b9" />
      <rect x="-420" y="1530" width="840" height="150" rx="75" fill="#3f9a86" />
      <rect x="-1800" y="-1000" width="3600" height="2000" rx="90" fill="var(--desk)" />
      {/* daylight from a window somewhere up on the left */}
      <g fill="#fff" fillOpacity=".13">
        <path d="M-1500-1000H-700L300 1000H-500Z" />
        <path d="M-560-1000H240L1240 1000H440Z" />
      </g>

      {/* a lamp, sheets of paper: only seen from high up */}
      <g className={s.shade} transform="translate(26 38)">
        <rect x="-1530" y="190" width="430" height="560" rx="10" transform="rotate(-9 -1300 480)" />
        <circle cx="1330" cy="-560" r="235" />
      </g>
      <rect x="-1530" y="190" width="430" height="560" rx="10" transform="rotate(-9 -1300 480)" fill="#e6d8c2" />
      <g transform="rotate(4 -1300 480)">
        <rect x="-1530" y="190" width="430" height="560" rx="10" fill="#f6efe4" />
        <path d="M-1470 280H-1250M-1470 350H-1160M-1470 410H-1190M-1470 470H-1160M-1470 530H-1230" stroke="#1f2a44" strokeOpacity=".4" strokeWidth="14" strokeLinecap="round" />
      </g>
      <path d="M1660-860L1330-560" stroke="#14161c" strokeWidth="34" strokeLinecap="round" />
      <circle cx="1660" cy="-860" r="80" fill="#14161c" />
      <circle cx="1330" cy="-560" r="235" fill="#ef7b5a" />
      <circle cx="1330" cy="-560" r="120" fill="#d9623f" />

      <g className={s.plant}>
        <g className={s.shade} transform="translate(30 44)">
          {LEAVES.map(([t, l]) => (
            <Leaf key={t} turn={t} long={l} />
          ))}
          <circle r="170" />
        </g>
        <circle r="170" fill="#f6efe4" />
        <circle r="140" fill="#3a2536" />
        {LEAVES.map(([t, l], i) => (
          <Leaf key={t} turn={t} long={l} fill={i % 2 ? '#3f9a86' : '#2d7468'} />
        ))}
        {SMALL.map(([t, l]) => (
          <Leaf key={t} turn={t} long={l} fill="#7fd1b9" />
        ))}
      </g>

      <g className={s.book}>
        <g transform="rotate(11)">
          <rect className={s.shade} x="-206" y="-272" width="460" height="640" rx="26" />
          <rect x="-222" y="-312" width="460" height="640" rx="26" fill="#f6efe4" />
          <rect x="-230" y="-320" width="460" height="640" rx="26" fill="#2b3a63" />
          <rect x="-230" y="-320" width="64" height="640" rx="26" fill="#1f2a44" />
          <rect x="140" y="-320" width="26" height="640" fill="#e9b949" />
        </g>
      </g>
    </svg>
  )
})

// a cable from the foot of the handset, off across the desk
export const Cable = () => (
  <svg className={s.cable} viewBox="0 0 900 700" aria-hidden="true">
    <path className={s.cableShade} d="M700 400V440C700 520 600 540 480 500C340 450 350 300 460 300C570 300 560 470 400 540C260 600 130 520 -40 420" transform="translate(7 11)" />
    <path d="M700 400V440C700 520 600 540 480 500C340 450 350 300 460 300C570 300 560 470 400 540C260 600 130 520 -40 420" />
    <rect x="689" y="386" width="22" height="46" rx="8" />
  </svg>
)
