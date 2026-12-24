// Three things left lying on the desk beside the sheets: the pencil the margin notes were made with,
// a spare ribbon and a typewriter eraser with its brush. The same for everyone.
import s from './journal.module.css'

const Pencil = () => (
  <svg viewBox="0 0 40 360" width="40" height="360">
    <defs>
      <linearGradient id="tj-wood" x1="0" x2="1">
        <stop offset="0" stopColor="#7a2a20" />
        <stop offset=".3" stopColor="#9c3a2c" />
        <stop offset=".34" stopColor="#b9513f" />
        <stop offset=".66" stopColor="#a84232" />
        <stop offset=".7" stopColor="#76271d" />
        <stop offset="1" stopColor="#561a13" />
      </linearGradient>
      <linearGradient id="tj-tin" x1="0" x2="1">
        <stop offset="0" stopColor="#6d6552" />
        <stop offset=".35" stopColor="#d8cda9" />
        <stop offset=".6" stopColor="#a3987a" />
        <stop offset="1" stopColor="#4e4738" />
      </linearGradient>
    </defs>
    <path d="M11 22V9q0-6 9-6t9 6v13z" fill="#b98476" />
    <path d="M11 22V9q0-6 9-6l-3 19z" fill="#cc9a8b" />
    <path d="M10.500 21h19v25h-19z" fill="url(#tj-tin)" />
    <path d="M10.500 26h19M10.500 29h19M10.500 38h19M10.500 41h19" stroke="#4e4738" strokeOpacity=".6" />
    <path d="M11 46h18v262q-3 6-5.500 0-3.500 6-7 0-2.500 6-5.500 0z" fill="url(#tj-wood)" />
    <path d="M11 308q3 6 5.500 0 3.500 6 7 0 2.500 6 5.500 0l-6.500 32h-5z" fill="#d9b98a" />
    <path d="M23.500 308q2.500 6 5.500 0l-6.500 32h-1.500z" fill="#a98655" />
    <path d="M17.500 340h5L20.300 354z" fill="#2b2926" />
  </svg>
)

const Ribbon = () => (
  <svg viewBox="0 0 220 200" width="220" height="200">
    <defs>
      <radialGradient id="tj-spool" cx=".38" cy=".32" r=".8">
        <stop offset="0" stopColor="#b9b19c" />
        <stop offset=".5" stopColor="#7f7867" />
        <stop offset="1" stopColor="#3f3a31" />
      </radialGradient>
    </defs>
    <path d="M150 128c22 14 40 8 48 26s-16 30-34 22" fill="none" stroke="#14110f" strokeWidth="9" />
    <path d="M150 131c22 14 40 8 48 26s-16 30-34 22" fill="none" stroke="#7d2219" strokeWidth="4" />
    <circle cx="96" cy="94" r="84" fill="url(#tj-spool)" />
    <circle cx="96" cy="94" r="80" fill="none" stroke="#d8d0ba" strokeOpacity=".35" />
    <circle cx="96" cy="94" r="68" fill="#1b1816" />
    {[64, 60, 56, 52, 48, 44, 40, 36].map((r) => (
      <circle key={r} cx="96" cy="94" r={r} fill="none" stroke={r > 58 ? '#6b2018' : '#3a342f'} strokeWidth="1.200" />
    ))}
    <path d="M44 72a57 57 0 0 1 40-34" fill="none" stroke="#8d8576" strokeOpacity=".35" strokeWidth="9" />
    <circle cx="96" cy="94" r="30" fill="url(#tj-spool)" stroke="#4b4539" />
    {[0, 120, 240].map((a) => (
      <circle key={a} cx="96" cy="75" r="4" fill="#241f1a" transform={`rotate(${a} 96 94)`} />
    ))}
    <circle cx="96" cy="94" r="9" fill="#241f1a" />
  </svg>
)

const Eraser = () => (
  <svg viewBox="0 0 90 250" width="90" height="250">
    <path d="M37 92h16l4 26H33z" fill="#8d8571" stroke="#4b4539" />
    <path d="M39 20h12l3 76H36z" fill="#8d8571" stroke="#4b4539" />
    <path d="M33 118h24l9 112q-21 10-42 0z" fill="#26211c" />
    {[-9, -6, -3, 0, 3, 6, 9].map((x) => (
      <path key={x} d={`M${45 + x} 120 ${45 + x * 2.1} 232`} stroke="#5a5046" strokeWidth="1.100" />
    ))}
    <circle cx="45" cy="46" r="40" fill="#a86a5c" />
    <circle cx="45" cy="46" r="40" fill="none" stroke="#7d483d" strokeWidth="2" />
    <path d="M9 30q8-22 32-23" fill="none" stroke="#d09a8c" strokeWidth="2" strokeLinecap="round" />
    <circle cx="45" cy="46" r="15" fill="#9c947e" stroke="#4b4539" />
    <circle cx="45" cy="46" r="4" fill="#3b352b" />
  </svg>
)

const THINGS = [Pencil, Ribbon, Eraser]
export default function Thing({ n }) {
  const Shape = THINGS[n]
  return (
    <div className={`${s.thing} ${s[`thing${n}`]}`} aria-hidden="true">
      <Shape />
    </div>
  )
}
