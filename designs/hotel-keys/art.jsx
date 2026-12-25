// Every drawing: flat shapes, lit from the upper left by the one lamp.
import s from './lobby.module.css'
import r from './room.module.css'

const art = { 'aria-hidden': true, focusable: false }

// what the keys share, drawn once on the page
export const Defs = () => (
  <svg {...art} width="0" height="0" className={s.defs}>
    <clipPath id="hk-fob">
      <ellipse cx="60" cy="70" rx="21" ry="29" />
    </clipPath>
  </svg>
)

// a hook, a ring, a shaft and a heavy oval fob engraved with the number
export function Key({ no }) {
  return (
    <svg {...art} className={s.keyArt} viewBox="0 0 100 106">
      <g className={s.cast}>
        <ellipse cx="66" cy="75" rx="21" ry="29" />
        <path d="M44 38l6 2-14 60-6-2z" />
      </g>
      <g transform="rotate(15 50 30)" className={s.shaft}>
        <path fillRule="evenodd" d="M50 26a9 9 0 0 1 3 17.5V94h-13v-6h6v-5h-6v-6h7V43.5A9 9 0 0 1 50 26zm0 5a4 4 0 1 0 0 8 4 4 0 0 0 0-8z" />
      </g>
      <circle cx="51" cy="25" r="12.5" className={s.ring} />
      <g>
        <ellipse cx="60" cy="70" rx="21" ry="29" className={s.fob} />
        <g clipPath="url(#hk-fob)">
          <path d="M28 34h46L44 104H28z" className={s.fobLit} />
          <path d="M-14 30h12L-26 110h-12z" className={s.glint} />
        </g>
        <ellipse cx="60" cy="70" rx="17" ry="25" className={s.fobRim} />
        <circle cx="59" cy="49" r="2.6" className={s.fobHole} />
        <path d="M53 37c1 5 3 8 6 11" className={s.ring} />
        {no ? (
          <text x="60" y="77" textAnchor="middle" className={s.fobNo} fontSize={no.length > 4 ? 11 : no.length > 3 ? 13.5 : 16}>
            {no}
          </text>
        ) : (
          // the luggage room's fob has a suitcase instead of a number
          <path className={s.fobCase} fillRule="evenodd" d="M55 63v-4h10v4h6v18H49V63zm2.5 0h5v-1.5h-5z" />
        )}
      </g>
      <path d="M50 3v8.5q0 5 4.5 5t4.5-4" className={s.hook} />
      <circle cx="50" cy="4" r="4" className={s.stud} />
    </svg>
  )
}

export const Shade = () => (
  <svg {...art} className={s.lampTop} viewBox="0 0 254 128">
    <path d="M12 129V52C12 20 34 12 62 12h86q22 0 22 20" className={s.pipe} />
    <path d="M9.5 129V52C9.5 18 32 9.5 62 9.5h86" className={s.pipeLit} />
    <g transform="translate(34)">
    <ellipse cx="136" cy="98" rx="62" ry="9" className={s.bulb} />
    <path d="M124 30h24l10 16q38 12 42 52H72q4-40 42-52z" className={s.shade} />
    <path d="M124 30h8l-6 16Q98 60 92 98H72q4-40 42-52z" className={s.shadeLit} />
    <path d="M72 94h128v5H72z" className={s.shadeRim} />
    </g>
  </svg>
)

export const LampFoot = () => (
  <svg {...art} className={s.lampFoot} viewBox="0 0 110 60">
    <path d="M52 0h6v34h-6z" className={s.pipeFill} />
    <path d="M44 24h22l4 12H40zM14 52q4-16 28-18h26q24 2 28 18z" className={s.pipeFill} />
    <path d="M14 52q4-16 28-18h8q-16 4-20 18z" className={s.footLit} />
    <path d="M8 52h94v7H8z" className={s.footRim} />
  </svg>
)

export const Bell = () => (
  <svg {...art} className={s.bellArt} viewBox="0 0 120 92">
    <g className={s.rings}>
      <path d="M16 34Q24 14 42 6" />
      <path d="M104 34Q96 14 78 6" />
    </g>
    <path d="M55 14h10v14H55z" className={s.bellStem} />
    <ellipse cx="60" cy="13" rx="10" ry="4.5" className={s.bellKnob} />
    <path d="M18 74q2-48 42-50 40 2 42 50z" className={s.bellDome} />
    <path d="M18 74q2-48 42-50-20 8-24 50z" className={s.bellLit} />
    <path d="M12 74h96v5H12z" className={s.bellRim} />
    <path d="M20 79h80l6 9H14z" className={s.bellBase} />
  </svg>
)

// the way to the rooms, at the edge of a wide screen
export const Arch = () => (
  <svg {...art} className={s.arch} viewBox="0 0 180 420" preserveAspectRatio="xMidYMax slice">
    <path d="M0 420V90a90 90 0 0 1 180 0v330z" className={s.archFrame} />
    <path d="M12 420V90a78 78 0 0 1 156 0v330z" className={s.archIn} />
    <path d="M12 90a78 78 0 0 1 26-58l28 58v196L12 420z" className={s.archSide} />
    <path d="M168 90a78 78 0 0 0-26-58l-28 58v196l54 134z" className={s.archFar} />
    <path d="M66 286h48l54 134H12z" className={s.archFloor} />
    <path d="M78 286h24l34 134H44z" className={s.archRug} />
    <path d="M66 124h48v162H66z" className={s.archEnd} />
    <path d="M77 160h26v126H77z" className={s.archDoor} />
    <path d="M22 142l24 8v182l-24 58zM134 150l24-8v248l-24-58z" className={s.archDoor} />
    <circle cx="98" cy="226" r="1.8" className={s.archKnob} />
    <circle cx="42" cy="246" r="2.5" className={s.archKnob} />
    <circle cx="138" cy="246" r="2.5" className={s.archKnob} />
  </svg>
)

const hash = (text) => [...text].reduce((n, c) => (n * 31 + c.codePointAt(0)) >>> 0, 7)
const HILLS = [
  'M0 118Q30 96 62 108T124 92 160 104V170H0z',
  'M0 100Q26 112 54 98T108 110 160 88V170H0z',
  'M0 112L34 84 58 106 92 78 128 108 160 92V170H0z',
  'M0 104H22V94H46V108H70V88H88V108H118V98H140V110H160V170H0z',
]

// The window. The same moon crosses it from room to room, in the order of the stay, and higher floors see more sky.
function Pane({ room, x = 0, y = 0 }) {
  const seed = hash(room.id)
  const mx = 24 + room.along * 112
  const my = 62 - Math.sin(room.along * Math.PI) * 34
  const stars = Array.from({ length: 9 }, (_, i) => [((seed >> i) * 37 + i * 53) % 156, ((seed >> (i + 3)) * 23 + i * 31) % 84, i % 3 ? 0.9 : 1.5])
  return (
    <g transform={`translate(${x} ${y})`}>
      <path d="M-9-9h178v188H-9z" className={r.sash} />
      <svg width="160" height="170" viewBox="0 0 160 170">
        <path d="M0 0h160v170H0z" className={r.sky} />
        {stars.map(([a, b, c], i) => (
          <circle key={i} cx={a + 2} cy={b + 3} r={c} className={r.star} />
        ))}
        <circle cx={mx} cy={my} r="24" className={r.halo} />
        <circle cx={mx} cy={my} r="13" className={r.moon} />
        <g transform={`translate(0 ${room.floor * 16 - 12})`}>
          <path d={HILLS[seed % 4]} className={r.hills} />
          <path d={HILLS[(seed >> 2) % 3]} transform="translate(160 26) scale(-1 1)" className={r.near} />
          <path d="M0 150h160v60H0z" className={r.near} />
        </g>
      </svg>
      <path d="M77 0h6v170h-6zM0 74h160v6H0z" className={r.sash} />
      <path d="M-14 176h188v10H-14z" className={r.sill} />
      <path d="M-26-18h212v7H-26z" className={r.rail} />
      <path d="M-20-12h34q4 100-14 196h-24q6-100 4-196zM180-12h-34q-4 100 14 196h24q-6-100-4-196z" className={r.curtain} />
      <path d="M-8-12h8q2 100-10 196h-6q10-100 8-196zM156-12h8q-4 100 8 196h-6q-14-100-10-196z" className={r.fold} />
    </g>
  )
}

function Bedside({ x = 0, y = 0, legs = 92 }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <path d={`M10 126h118v14H10z`} className={r.table} />
      <path d={`M18 140h102v34H18z`} className={r.tableFront} />
      <path d={`M18 174h9v${legs - 34}h-9zM111 174h9v${legs - 34}h-9z`} className={r.table} />
      <circle cx="69" cy="157" r="4" className={r.knob} />
      <path d="M44 120h50v6H44zM64 66h10v46q12 2 14 8H50q2-6 14-8z" className={r.lampStem} />
      <ellipse cx="69" cy="70" rx="42" ry="6" className={r.bulb} />
      <path d="M44 14h50l19 56H25z" className={r.lampShade} />
      <path d="M58 14h22l7 56H51z" className={r.lampHot} />
    </g>
  )
}

export const Tall = ({ room }) => (
  <svg {...art} className={r.tall} viewBox="0 0 240 500" preserveAspectRatio="xMidYMax meet">
    <Pane room={room} x={40} y={30} />
    <Bedside x={48} y={268} legs={92} />
  </svg>
)
export const Wide = ({ room }) => (
  <svg {...art} className={r.wide} viewBox="0 0 390 212" preserveAspectRatio="xMidYMax meet">
    <Pane room={room} x={36} y={24} />
    <Bedside x={240} y={38} legs={36} />
  </svg>
)
