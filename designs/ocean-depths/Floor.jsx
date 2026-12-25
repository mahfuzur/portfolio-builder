// The end of the dive: sediment, tube worms, and the research lander with the person's links on it.
import s from './ocean-depths.module.css'

// always the same numbers, so the page is the same on the server and in the browser
function random(seed) {
  let n = seed
  return () => {
    n = (n * 16807) % 2147483647
    return n / 2147483647
  }
}
const r1 = (v) => Math.round(v * 10) / 10

// a stand of tube worms, tallest in the middle
function stand(seed, count, wide, tall) {
  const next = random(seed)
  const list = []
  for (let i = 0; i < count; i++) {
    const u = count > 1 ? (i / (count - 1)) * 2 - 1 : 0
    const x = (u * wide) / 2 + (next() - 0.5) * 9
    const h = tall * (0.38 + 0.62 * (1 - u * u)) * (0.7 + 0.45 * next())
    const lean = u * 26 + (next() - 0.5) * 20
    list.push({ x: r1(x), h: r1(h), tx: r1(x + lean), a: r1(lean * 0.8), w: r1(6 + next() * 4), k: r1(0.75 + next() * 0.45) })
  }
  return list.sort((a, b) => b.h - a.h)
}

function Worms({ x, y, of, className }) {
  return (
    <g transform={`translate(${x} ${y})`} className={className}>
      {of.map((w, i) => (
        <g key={i}>
          <path d={`M${w.x} 6C${w.x} ${r1(-w.h * 0.45)} ${w.tx} ${r1(-w.h * 0.5)} ${w.tx} ${-w.h}`} strokeWidth={w.w} />
          <g transform={`translate(${w.tx} ${-w.h}) rotate(${w.a}) scale(${w.k})`}>
            <path className={s.plume} d="M0 3C-9 -4 -10 -17 -4 -27C-3 -21 -2 -20 0 -30C2 -20 3 -21 4 -27C10 -17 9 -4 0 3Z" style={{ '--i': i }} />
          </g>
        </g>
      ))}
    </g>
  )
}

const LEFT = stand(11, 11, 128, 88)
const FAR = stand(29, 8, 76, 60)
const RIGHT = stand(53, 8, 90, 70)
const NEAR = stand(7, 12, 118, 104)
const SMALL = stand(17, 7, 62, 52)

export function Floor() {
  return (
    <svg className={s.sediment} viewBox="0 0 1600 420" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <path className={s.hillFar} d="M0 176C160 150 270 128 420 146C560 162 640 190 800 178C980 164 1100 120 1290 132C1420 140 1520 160 1600 152V420H0Z" />
      <Worms x={1010} y={150} of={FAR} className={s.wormsFar} />
      <path className={s.hill} d="M0 236C180 210 330 246 520 240C720 234 860 206 1060 222C1260 238 1430 214 1600 226V420H0Z" />
      <path className={s.hillNear} d="M0 330C220 296 420 318 640 330C880 342 1080 306 1300 312C1430 316 1520 330 1600 322V420H0Z" />
      <Worms x={270} y={340} of={LEFT} className={s.worms} />
      <Worms x={1370} y={334} of={RIGHT} className={s.worms} />
    </svg>
  )
}

const Frame = ({ children, h, ...rest }) => (
  <svg viewBox={`0 0 460 ${h}`} aria-hidden="true" {...rest}>
    {children}
  </svg>
)

export function Lander({ links }) {
  return (
    <div className={s.lander} data-bare={links.length ? undefined : true}>
      <div className={s.beam} aria-hidden="true" />
      <div className={s.lit} aria-hidden="true" />
      <Frame h={128} className={s.rig}>
        <path className={s.bar} d="M230 34V10M60 128L112 52H348L400 128M112 52V128M348 52V128M112 90H348" />
        <circle className={s.beacon} cx="230" cy="8" r="7" />
        {[134, 182, 230, 278, 326].map((x, i) => (
          <g key={x} className={s.glass}>
            <circle cx={x} cy={i % 2 ? 58 : 66} r="24" />
            <path d={`M${x - 24} ${i % 2 ? 58 : 66}H${x + 24}`} />
            <path className={s.gleam} d={`M${x - 15} ${i % 2 ? 51 : 59}A17 17 0 0 1 ${x - 3} ${i % 2 ? 42 : 50}`} />
          </g>
        ))}
      </Frame>
      {links.length > 0 && (
        <ul className={s.links}>
          {links.map((l, i) => (
            <li key={i}>
              <a href={l.href}>
                <span dir="auto">{l.kind}</span>
                <b dir="auto">{l.text}</b>
              </a>
            </li>
          ))}
        </ul>
      )}
      <Frame h={150} className={s.legs}>
        <path className={s.bar} d="M60 0L26 132M400 0L434 132M60 0V20H400V0M150 20V64H310V20M46 58H150M310 58H414" />
        <path className={s.can} d="M168 30H292V74A8 8 0 0 1 284 82H176A8 8 0 0 1 168 74Z" />
        <path className={s.foot} d="M2 132H52L58 142H-4ZM408 132H458L464 142H402Z" />
        <path className={s.lamp} d="M98 20H126L132 40H92ZM334 20H362L368 40H328Z" />
        <path className={s.bulb} d="M92 40H132V45H92ZM328 40H368V45H328Z" />
      </Frame>
      <svg className={s.patch} viewBox="0 0 640 170" aria-hidden="true">
        <Worms x={70} y={122} of={NEAR} className={s.wormsLit} />
        <Worms x={580} y={112} of={SMALL} className={s.wormsLit} />
      </svg>
    </div>
  )
}
