// Things nearer than the shops (lamp posts, a tree, a bicycle), the rooftops far behind them, and the figure.
import { Flat, Ink, Poly, v } from './paint'

export const Lamp = () => (
  <svg viewBox="0 0 90 640" aria-hidden="true" focusable="false">
    <path d="M37 640l3-520h10l3 520z" fill={v('ink')} />
    <path d="M43 130v500" stroke="#fff" strokeOpacity=".18" strokeWidth="2.500" />
    <path d="M28 640c0-40 8-50 8-86h18c0 36 8 46 8 86zM33 548h24v8H33zM35 380h20v7H35zM35 150h20v7H35z" fill={v('ink')} />
    <path d="M12 142h66" stroke={v('ink')} strokeWidth="6" strokeLinecap="round" />
    <path d="M24 58h42l-8 58H32z" fill={v('gold-l')} />
    <path d="M24 58h42l-8 58H32zM45 58v58M22 58h46M30 118h30" stroke={v('ink')} strokeWidth="5" fill="none" strokeLinejoin="round" />
    <path d="M18 56c10-8 14-22 20-28h14c6 6 10 20 20 28z" fill={v('ink')} />
    <path d="M45 30V12" stroke={v('ink')} strokeWidth="5" strokeLinecap="round" />
    <circle cx="45" cy="12" r="6" fill={v('gold')} />
  </svg>
)

export const Tree = () => (
  <svg viewBox="0 0 260 640" aria-hidden="true" focusable="false">
    <path d="M116 640c8-110 4-220 2-330l-34-60 8-4 32 40 4-60h8l2 66 40-48 6 6-40 66c-2 108-2 216 8 324z" fill={v('brick-dd')} />
    <path d="M128 330c2 110 0 200-4 300" stroke="#fff" strokeOpacity=".14" strokeWidth="5" fill="none" />
    <path d="M28 208c-34-28-20-76 20-78 0-44 50-62 76-34 26-34 82-18 84 26 44 0 60 56 24 82 6 34-44 56-72 34-22 26-66 24-78-2-26 12-60-4-54-28z" fill={v('green')} />
    <path d="M52 170c0-22 20-34 38-26M118 126c14-16 40-14 50 4M168 190c14-14 38-10 46 6M80 218c12 8 28 8 38 0" stroke={v('green-l')} strokeWidth="13" strokeLinecap="round" fill="none" />
    <path d="M40 196c10 12 24 14 34 8M196 224c14 0 24-8 28-20M126 176c12 8 26 6 34-4" stroke={v('green-d')} strokeWidth="9" strokeLinecap="round" fill="none" />
  </svg>
)

export const Bicycle = () => (
  <svg viewBox="0 0 230 150" aria-hidden="true" focusable="false">
    <ellipse cx="114" cy="144" rx="104" ry="5" fill={v('ink')} opacity=".22" />
    {[48, 180].map((x) => (
      <g key={x}>
        <circle cx={x} cy="102" r="40" fill="none" stroke={v('ink')} strokeWidth="6" />
        <circle cx={x} cy="102" r="35" fill="none" stroke={v('cream-d')} strokeWidth="2.500" />
        <path d={`M${x - 35} 102h70M${x} 67v70M${x - 25} 77l50 50M${x + 25} 77l-50 50`} stroke={v('ink')} strokeWidth="1" />
      </g>
    ))}
    <path d="M48 102l36-58h70M84 44l24 60H48M108 104l46-60M150 28l30 74" stroke={v('gold')} strokeWidth="7" fill="none" strokeLinejoin="round" strokeLinecap="round" />
    <path d="M84 44l-5-14" stroke={v('ink')} strokeWidth="6" />
    <path d="M62 28q18-8 34 0l-6 5H66z" fill={v('brick')} />
    <path d="M150 28c-2-10 8-12 20-10M108 104l10 15h9" stroke={v('ink')} strokeWidth="6" fill="none" strokeLinecap="round" />
    <circle cx="108" cy="104" r="10" fill="none" stroke={v('ink')} strokeWidth="4" />
    <path d="M160 34h42v26h-36z" fill={v('cream-d')} />
    <path d="M160 34h42v26h-36zM163 47h38M172 34l3 26M187 34v26" stroke={v('ink')} strokeWidth="1.800" fill="none" />
  </svg>
)

// One length of far rooftops. index.jsx lays several side by side.
export const Rooftops = () => (
  <svg viewBox="0 0 1200 420" aria-hidden="true" focusable="false">
    <path d="M0 420V170h60l0-40h26v40h30l64-56 64 56v60h70v-44l52-34 52 34v-90h70l0-40 24-30 24 30v220h60v-70h90v-36h30v36h40l50-60 80 60v50h70v-90l36-24v-26h12v26l36 24v70h100v-40h26v40h54v240z" fill={v('far')} />
    <path d="M0 420V260h90l50-40 60 40h110v-50h110v70h80v-40l60-36 64 36v50h120v-70h100v60h90l54-44 60 44h70v-40h142v190z" fill={v('far-d')} />
    <path d="M30 300h12v18H30zM150 270h12v20h-12zM340 240h12v18h-12zM372 240h12v18h-12zM560 270h12v18h-12zM720 306h12v18h-12zM800 240h12v18h-12zM840 240h12v18h-12zM980 290h12v18h-12zM1100 268h12v18h-12z" fill={v('cream')} opacity=".8" />
    <path d="M200 190h80M430 120h50M640 200h70M880 190h60M1080 200h80" stroke="#fff" strokeOpacity=".25" strokeWidth="9" strokeLinecap="round" />
  </svg>
)

export const Clouds = () => (
  <svg viewBox="0 0 1200 220" aria-hidden="true" focusable="false">
    <path d="M60 90h210M110 66h110M90 112h230M620 60h170M660 38h90M580 82h270M980 128h150M1010 108h80" stroke={v('paper')} strokeWidth="24" strokeLinecap="round" />
    <path d="M130 124h170M640 96h190M1000 146h120" stroke={v('cream-d')} strokeWidth="9" strokeLinecap="round" />
  </svg>
)

// ---- the figure -------------------------------------------------------------------------------
const rad = Math.PI / 180
const n1 = (n) => Math.round(n * 10) / 10
// one leg at phase t: planted and passing back for half the step, bent and swinging forward for the other
function leg(t) {
  const hip = 27 * Math.cos(2 * Math.PI * t)
  const knee = 5 + 46 * Math.max(0, -Math.sin(2 * Math.PI * t))
  const [hx, hy] = [60, 150]
  const kx = hx + 50 * Math.sin(hip * rad)
  const ky = hy + 50 * Math.cos(hip * rad)
  const low = (hip - knee) * rad
  const ax = kx + 47 * Math.sin(low)
  const ay = ky + 47 * Math.cos(low)
  const toe = low * 0.75
  return {
    d: `M${n1(hx)} ${hy}L${n1(kx)} ${n1(ky)}L${n1(ax)} ${n1(ay)}`,
    foot: `M${n1(ax - 4)} ${n1(ay + 2)}L${n1(ax + 17 * Math.cos(toe))} ${n1(ay + 4 - 17 * Math.sin(toe))}`,
    low: ay,
  }
}

const Head = ({ y = 0 }) => (
  <g transform={`translate(0 ${y})`}>
    <path d="M50 34c-2 16 4 27 14 27 9 0 13-7 13-13l5-4-5-7V28H50z" fill={v('skin')} />
    <path d="M49 30c-3 12-2 20 5 25l6-24z" fill={v('hair')} />
    <path d="M38 31c12 5 40 5 52 0-2-4-8-5-13-5 0-14-3-19-14-19S48 12 48 26c-5 0-9 1-10 5z" fill={v('ink')} />
    <path d="M48 21q15 5 29 0v5q-14 5-29 0z" fill={v('gold')} />
  </g>
)

function Walking({ k }) {
  const t = k / 6
  const a = leg(t)
  const b = leg((t + 0.5) % 1)
  const drop = n1(247 - Math.max(a.low, b.low)) // the lower foot is always on the ground
  const sway = Math.sin(2 * Math.PI * (t + 0.1)) * 7
  const arm = -24 * Math.cos(2 * Math.PI * t)
  const hand = (deg) => `${n1(60 + 58 * Math.sin(deg * rad))} ${n1(82 + 58 * Math.cos(deg * rad))}`
  return (
    <g transform={`translate(0 ${drop})`}>
      <path d={`M60 82L${hand(-arm)}`} stroke={v('navy-d')} strokeWidth="15" strokeLinecap="round" />
      <path d={b.d} stroke={v('ink')} strokeWidth="12" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <path d={b.foot} stroke={v('brick-dd')} strokeWidth="10" strokeLinecap="round" />
      <path d={a.d} stroke={v('slate')} strokeWidth="13" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <path d={a.foot} stroke={v('brick-dd')} strokeWidth="10.500" strokeLinecap="round" />
      <path d={`M46 64c-6 30-10 84-${n1(18 - sway)} 136 18 7 46 6 ${n1(66 + sway * 0.4)}-2-6-50-12-104-19-134z`} fill={v('navy')} />
      <path d={`M50 76c-4 36-6 80-${n1(12 - sway)} 118M72 80c4 36 8 76 ${n1(12 + sway * 0.3)} 108`} stroke="#fff" strokeOpacity=".13" strokeWidth="6" fill="none" strokeLinecap="round" />
      <path d={`M60 82L${hand(arm)}`} stroke={v('sleeve')} strokeWidth="15" strokeLinecap="round" />
      <path d={`M${hand(arm)}l${n1(5 * Math.sin(arm * rad))} 6`} stroke={v('skin')} strokeWidth="10" strokeLinecap="round" />
      <path d={`M46 62c10 8 24 8 32 0l-1-8H48zM50 66c-12 4-${n1(22 - sway * 0.5)} 12-${n1(26 - sway * 0.8)} 28l11 3c3-10 9-17 19-20z`} fill={v('brick')} />
      <Head y={0} />
    </g>
  )
}

// Stopped at a door: the back of a long coat, face to the glass.
const Facing = () => (
  <g>
    <path d="M50 190v56M72 190v56" stroke={v('ink')} strokeWidth="13" strokeLinecap="round" />
    <path d="M44 248h10M68 248h10" stroke={v('brick-dd')} strokeWidth="10" strokeLinecap="round" />
    <path d="M38 74c-10 20-12 44-9 66M84 74c10 20 12 44 9 66" stroke={v('sleeve')} strokeWidth="15" strokeLinecap="round" fill="none" />
    <path d="M42 62c-9 40-12 90-17 142 22 8 50 8 72 0-5-52-8-102-17-142z" fill={v('navy')} />
    <path d="M61 128v80" stroke={v('navy-d')} strokeWidth="3" />
    <path d="M44 122h34v7H44z" fill={v('sleeve')} />
    <path d="M48 78c-4 30-6 80-10 118M76 84c3 30 5 70 8 108" stroke="#fff" strokeOpacity=".13" strokeWidth="6" fill="none" strokeLinecap="round" />
    <path d="M52 48h18v12H52z" fill={v('skin')} />
    <path d="M43 54h36l3 12q-21 9-42 0z" fill={v('brick')} />
    <path d="M66 66l12 2-3 40-12-2z" fill={v('brick')} />
    <path d="M45 34c-3 0-3 9 2 9M77 34c3 0 3 9-2 9" stroke={v('skin')} strokeWidth="5" strokeLinecap="round" />
    <path d="M47 28c-2 18 3 28 14 28s16-10 14-28z" fill={v('hair')} />
    <path d="M34 32c14 6 40 6 54 0-2-5-8-6-13-6 0-14-4-19-14-19s-14 5-14 19c-5 0-11 1-13 6z" fill={v('ink')} />
    <path d="M47 21q14 5 28 0v5q-14 5-28 0z" fill={v('gold')} />
  </g>
)

export const Figure = ({ classes }) => (
  <svg viewBox="0 0 120 256" aria-hidden="true" focusable="false">
    <ellipse cx="62" cy="251" rx="40" ry="4.500" fill={v('ink')} opacity=".25" />
    {[0, 1, 2, 3, 4, 5].map((k) => (
      <g key={k} className={classes.frame} data-k={k}>
        <Walking k={k} />
      </g>
    ))}
    <g className={classes.frame} data-k="facing">
      <Facing />
    </g>
  </svg>
)

export const Flower = () => (
  <svg viewBox="0 0 60 60" aria-hidden="true" focusable="false">
    <Flat x={8} y={34} w={44} h={24} c="brick" seed="tub" line />
    <Poly p={[[6, 34], [30, 6], [54, 34]]} c="green" seed="bush" />
    <Ink d="M20 26l6 4M34 18l6 6" c="gold" w={4} />
  </svg>
)
