// Things drawn from flat shapes in the three colours of the test card.
import { box, line, path, slice } from './draw'

const TINTS = [
  ['var(--red)', 'var(--yellow)', 'var(--white)'],
  ['var(--yellow)', 'var(--teal)', 'var(--white)'],
  ['var(--teal)', 'var(--red)', 'var(--white)'],
]
const DARK = 'var(--dark)'
const shade = { fill: DARK, opacity: 0.2 }

// ---- the makers' models ----
// Each stands on y = 300 of a 300 by 300 square. They are abstract on purpose: a résumé says nothing about
// what a project looks like, so the stand holds a maker's model and never a guess.
const MODELS = [
  // an arch with a ball on it
  (a, b, c) => (
    <>
      <path fill={a} d="M50 300V150Q50 110 90 110H210Q250 110 250 150V300H195V245A45 45 0 0 0 105 245V300Z" />
      <path {...shade} d="M150 110H210Q250 110 250 150V300H195V245A45 45 0 0 0 150 200Z" />
      <circle cx="150" cy="66" r="44" fill={b} />
      <path {...shade} d="M150 22A44 44 0 0 1 150 110A60 60 0 0 0 150 22Z" />
      <rect x="20" y="262" width="60" height="38" fill={c} />
    </>
  ),
  // a flight of steps and a standing disc
  (a, b, c) => (
    <>
      <circle cx="205" cy="96" r="70" fill={b} />
      <circle cx="205" cy="96" r="28" fill={c} />
      <path fill={a} d="M20 300V250H80V206H140V166H270V300Z" />
      <path {...shade} d="M230 166H270V300H230ZM20 250H80V260H20ZM80 206H140V216H80Z" />
    </>
  ),
  // a cone in a ring
  (a, b, c) => (
    <>
      <ellipse cx="150" cy="170" rx="126" ry="34" fill="none" stroke={c} strokeWidth="16" />
      <path fill={a} d="M150 14L226 250H74Z" />
      <path {...shade} d="M150 14L226 250H158Z" />
      <path fill="none" stroke={c} strokeWidth="16" d="M24 170A126 34 0 0 0 276 170" />
      <rect x="60" y="250" width="180" height="50" fill={b} />
      <rect x="180" y="250" width="60" height="50" {...shade} />
    </>
  ),
  // a tower of blocks
  (a, b, c) => (
    <>
      <path fill={a} d="M70 300L84 220H216L230 300Z" />
      <path fill={c} d="M94 220L104 150H196L206 220Z" />
      <path fill={b} d="M112 150L120 86H180L188 150Z" />
      <circle cx="150" cy="58" r="28" fill={a} />
      <path {...shade} d="M160 86H180L188 150L196 150L206 220H216L230 300H172Z" />
    </>
  ),
  // a bridge
  (a, b, c) => (
    <>
      <path fill="none" stroke={c} strokeWidth="7" d="M84 60L6 206M84 60L150 206M216 60L150 206M216 60L294 206" />
      <rect x="70" y="46" width="28" height="254" fill={a} />
      <rect x="202" y="46" width="28" height="254" fill={a} />
      <rect x="2" y="200" width="296" height="26" fill={b} />
      <path fill={c} d="M108 226H192A42 42 0 0 1 108 226Z" />
      <path {...shade} d="M88 46H98V200H88ZM220 46H230V200H220ZM88 226H98V300H88ZM220 226H230V300H220Z" />
    </>
  ),
  // bowls, one on another
  (a, b, c) => (
    <>
      <path fill={a} d="M40 220H260A110 80 0 0 1 40 220Z" />
      <path fill={c} d="M78 220A72 66 0 0 1 222 220Z" />
      <path fill={b} d="M80 110H220A70 46 0 0 1 80 110Z" />
      <path fill={a} d="M112 110A38 46 0 0 1 188 110Z" />
      <circle cx="150" cy="50" r="18" fill={c} />
      <path {...shade} d="M190 294A110 80 0 0 0 260 220H214A90 90 0 0 1 190 294ZM184 150A70 46 0 0 0 220 110H196A60 60 0 0 1 184 150Z" />
    </>
  ),
  // a mobile on a stand
  (a, b, c) => (
    <>
      <path fill="none" stroke={DARK} strokeWidth="9" d="M150 300V40M30 74Q150 20 270 74" />
      <path fill="none" stroke={DARK} strokeWidth="4" d="M34 74V130M266 74V108M96 50V170" />
      <circle cx="34" cy="160" r="32" fill={a} />
      <path fill={b} d="M266 104L300 170H232Z" />
      <rect x="70" y="166" width="54" height="54" fill={c} />
      <path fill={a} d="M80 300Q150 236 220 300Z" />
    </>
  ),
  // a wheel in a frame
  (a, b, c) => (
    <>
      <path fill="none" stroke={a} strokeWidth="24" strokeLinejoin="round" d="M46 292L150 60L254 292" />
      <circle cx="150" cy="150" r="96" fill="none" stroke={b} strokeWidth="20" />
      <path fill="none" stroke={c} strokeWidth="8" d="M150 60V240M60 150H240M87 87L213 213M213 87L87 213" />
      <circle cx="150" cy="150" r="22" fill={a} />
      <rect x="24" y="284" width="252" height="16" fill={DARK} />
    </>
  ),
  // an open fan
  (a, b, c) => (
    <>
      {[a, b, c, a, b, c].map((f, i) => (
        <path key={i} fill={f} d={slice(150, 270, 210 - (i % 2) * 22, -84 + i * 28, -56 + i * 28)} />
      ))}
      <circle cx="150" cy="270" r="30" fill={DARK} />
      <rect x="110" y="270" width="80" height="30" fill={DARK} />
    </>
  ),
  // a house, a chimney, a round tree
  (a, b, c) => (
    <>
      <rect x="180" y="70" width="34" height="100" fill={b} />
      <path fill={c} d="M50 170H210V300H50Z" />
      <path fill={a} d="M30 176L130 84L230 176Z" />
      <rect x="112" y="228" width="40" height="72" fill={DARK} />
      <path {...shade} d="M170 170H210V300H170Z" />
      <rect x="250" y="220" width="10" height="80" fill={DARK} />
      <circle cx="255" cy="196" r="40" fill={b} />
    </>
  ),
]
export function Model({ i, tint, ...place }) {
  const [a, b, c] = TINTS[tint % 3]
  return <g {...place}>{MODELS[i % MODELS.length](a, b, c)}</g>
}

// ---- the schools' diagrams ----
// Six points on each, where the labels' lines end: left side top to bottom, then right side.
const DIAGRAMS = [
  {
    // a plant, root to flower
    points: [[356, 190], [330, 330], [372, 480], [444, 190], [474, 290], [430, 480]],
    draw: () => (
      <>
        <path fill="none" stroke="var(--teal)" strokeWidth="14" d="M400 230Q392 330 400 432" />
        <path fill="var(--teal)" d="M396 360Q330 360 304 300Q372 292 396 360ZM402 326Q418 262 500 258Q486 326 402 326Z" />
        {[0, 60, 120, 180, 240, 300].map((a) => (
          <ellipse key={a} cx="400" cy="152" rx="26" ry="42" fill="var(--red)" transform={`rotate(${a} 400 196)`} />
        ))}
        <circle cx="400" cy="196" r="28" fill="var(--yellow)" />
        <path fill="var(--dark)" opacity=".16" d="M270 432H530V540H270Z" />
        <path fill="none" stroke="var(--dark)" strokeWidth="6" d="M400 432V512M400 446Q350 462 340 512M400 446Q450 462 460 512M270 432H530" />
      </>
    ),
  },
  {
    // a teapot, half cut away
    scale: 0.84,
    points: [[366, 240], [308, 300], [350, 410], [440, 246], [534, 318], [440, 400]],
    draw: () => (
      <>
        <path fill="none" stroke="var(--red)" strokeWidth="22" d="M480 270Q556 260 540 336Q526 392 466 386" />
        <path fill="var(--red)" d="M326 330Q286 320 274 250L300 244Q318 290 346 292Z" />
        <path fill="var(--red)" d="M314 340A88 92 0 0 1 490 340Q484 440 402 446Q320 440 314 340Z" />
        <path fill="var(--white)" stroke="var(--dark)" strokeWidth="6" d="M402 262Q478 268 478 340Q470 428 402 432Z" />
        <path fill="var(--yellow)" d="M405 336H475Q466 424 405 429Z" />
        <path fill="var(--teal)" d="M346 262Q402 214 458 262Z" />
        <circle cx="402" cy="220" r="17" fill="var(--teal)" />
        <path fill="none" stroke="var(--dark)" strokeWidth="6" d="M330 446H474" />
      </>
    ),
  },
  {
    // gears and a belt
    points: [[336, 210], [330, 330], [352, 452], [468, 180], [478, 300], [452, 446]],
    draw: () => (
      <>
        <Gear x={362} y={234} r={74} teeth={12} fill="var(--teal)" />
        <Gear x={468} y={330} r={52} teeth={9} fill="var(--red)" />
        <Gear x={366} y={436} r={60} teeth={10} fill="var(--yellow)" />
        <path fill="none" stroke="var(--dark)" strokeWidth="6" d="M446 180L482 180M464 180V262M362 308V374" />
        <circle cx="464" cy="172" r="16" fill="var(--dark)" />
      </>
    ),
  },
  {
    // ground in layers, cut like a cake
    points: [[330, 196], [320, 318], [320, 440], [462, 214], [480, 330], [480, 452]],
    draw: () => (
      <>
        <path fill="var(--teal)" d="M290 250L400 196L510 250L400 304Z" />
        <path fill="var(--teal)" d="M290 250L400 304V350L290 296Z" />
        <path fill="var(--teal)" d="M510 250L400 304V350L510 296Z" />
        <path fill="var(--yellow)" d="M290 296L400 350V404L290 350ZM510 296L400 350V404L510 350Z" />
        <path fill="var(--red)" d="M290 350L400 404V460L290 406ZM510 350L400 404V460L510 406Z" />
        <path fill="var(--dark)" d="M290 406L400 460V506L290 452ZM510 406L400 460V506L510 452Z" />
        <path fill="var(--dark)" opacity=".18" d="M510 250L400 304V506L510 452Z" />
        <rect x="344" y="160" width="10" height="82" fill="var(--dark)" />
        <circle cx="349" cy="164" r="34" fill="var(--red)" />
        <path fill="var(--white)" stroke="var(--dark)" strokeWidth="6" d="M416 214V180L444 160L472 180V228L444 242Z" />
      </>
    ),
  },
  {
    // an umbrella and the rain
    scale: 0.86,
    points: [[390, 200], [318, 262], [398, 400], [436, 230], [492, 270], [430, 500]],
    draw: () => (
      <>
        <path fill="none" stroke="var(--dark)" strokeWidth="9" d="M400 150V480Q400 512 428 512Q454 512 454 484" />
        <path fill="var(--yellow)" d="M266 306A134 134 0 0 1 534 306Q512 284 489 306Q467 284 444 306Q422 284 400 306Q378 284 356 306Q333 284 311 306Q288 284 266 306Z" />
        <path fill="var(--red)" d="M356 306Q340 210 400 172Q460 210 444 306Q422 284 400 306Q378 284 356 306Z" />
        <path fill="none" stroke="var(--teal)" strokeWidth="8" strokeLinecap="round" d="M286 180L274 204M322 132L310 156M500 146L488 170M540 208L528 232M470 110L458 134" />
      </>
    ),
  },
]
function Gear({ x, y, r, teeth, fill }) {
  const d = []
  for (let i = 0; i < teeth; i++) {
    const a = (360 / teeth) * i
    d.push(<rect key={i} x={x - 10} y={y - r - 9} width="20" height="24" fill={fill} transform={`rotate(${Math.round(a * 10) / 10} ${x} ${y})`} />)
  }
  return (
    <>
      {d}
      <circle cx={x} cy={y} r={r} fill={fill} />
      <circle cx={x} cy={y} r={r * 0.34} fill="var(--white)" />
      <circle cx={x} cy={y} r="7" fill="var(--dark)" />
    </>
  )
}
// the wider ones are drawn smaller, so the names either side have room
export function diagram(i) {
  const { points, draw, scale = 1 } = DIAGRAMS[i % DIAGRAMS.length]
  const at = ([x, y]) => [Math.round(400 + (x - 400) * scale), Math.round(330 + (y - 330) * scale)]
  return { points: points.map(at), draw: () => <g transform={`translate(400 330) scale(${scale}) translate(-400 -330)`}>{draw()}</g> }
}

// ---- somewhere to work ----
// A street front in one of six shapes, chosen by the employer's name, so an employer always has the same one.
// It stands for "a place of work" and shows nothing the résumé does not say.
const FRONTS = [
  // a gabled house front
  (a, b) => (
    <>
      <path fill={a} d="M280 440V230L400 140L520 230V440Z" />
      <Panes x={320} y={260} cols={3} rows={2} fill={b} />
    </>
  ),
  // a workshop with a saw-tooth roof
  (a, b) => (
    <>
      <path fill={a} d="M220 440V250L313 180V250L407 180V250L500 180V250L580 190V440Z" />
      <Panes x={256} y={290} cols={5} rows={1} fill={b} />
      <rect x="540" y="110" width="26" height="110" fill={a} />
    </>
  ),
  // a tall block
  (a, b) => (
    <>
      <path fill={a} d="M320 440V110H480V440Z" />
      <path fill={a} d="M230 440V270H320V440Z" />
      <Panes x={342} y={136} cols={2} rows={4} fill={b} gap={64} />
    </>
  ),
  // a hall with a dome
  (a, b) => (
    <>
      <path fill={b} d="M330 230A70 70 0 0 1 470 230Z" />
      <rect x="396" y="124" width="8" height="40" fill={b} />
      <path fill={a} d="M250 440V230H550V440Z" />
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <rect key={i} x={272 + i * 48} y="262" width="18" height="178" fill={b} />
      ))}
    </>
  ),
  // a shop with an awning
  (a, b) => (
    <>
      <path fill={a} d="M250 440V170H550V440Z" />
      <Panes x={286} y={192} cols={4} rows={1} fill={b} />
      <path fill={b} d="M236 270H564L584 322H216Z" />
      <path fill={a} d="M302 270H367L363 322H290ZM433 270H498L510 322H437Z" />
      <rect x="282" y="340" width="150" height="80" fill={b} />
      <rect x="462" y="340" width="56" height="100" fill={b} />
    </>
  ),
  // a long shed with an arched roof
  (a, b) => (
    <>
      <path fill={a} d="M210 440V280Q400 130 590 280V440Z" />
      <path fill={b} d="M340 440V320Q400 270 460 320V440Z" />
      <circle cx="400" cy="240" r="20" fill={b} />
    </>
  ),
]
function Panes({ x, y, cols, rows, fill, gap = 60 }) {
  const out = []
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) out.push(<rect key={`${r}${c}`} x={x + c * gap} y={y + r * gap} width="36" height="40" fill={fill} />)
  return out
}
export function Front({ seed, tint }) {
  const sky = ['var(--teal)', 'var(--yellow)', 'var(--red)'][tint % 3]
  const [a, b] = [
    ['var(--white)', 'var(--dark)'],
    ['var(--dark)', 'var(--yellow)'],
    ['var(--white)', 'var(--red)'],
  ][tint % 3]
  const side = seed % 2 ? 1 : -1
  return (
    <>
      <rect width="800" height="600" fill={sky} />
      <circle cx={400 + side * (190 + (seed % 5) * 14)} cy={130 + (seed % 7) * 8} r={48 + (seed % 3) * 8} fill={tint % 3 === 1 ? 'var(--red)' : 'var(--yellow)'} />
      <g fill="var(--dark)" opacity=".34">
        <path d={`M0 440V${300 - (seed % 4) * 18}H110V${250 + (seed % 3) * 16}H200V440Z`} />
        <path d={`M600 440V${260 + (seed % 5) * 12}H700V${320 - (seed % 6) * 14}H800V440Z`} />
      </g>
      {FRONTS[seed % FRONTS.length](a, b)}
      <rect y="438" width="800" height="162" fill="var(--dark)" />
      <path stroke={b === 'var(--dark)' ? 'var(--white)' : b} strokeWidth="6" strokeDasharray="60 44" d="M0 500H800" />
    </>
  )
}

// ---- in the ring of the test card ----
const DRAWN = {
  cup: (
    <>
      <path d="M-62 -34H46V20Q46 62 4 62H-20Q-62 62 -62 20Z" />
      <path fill="none" stroke="currentColor" strokeWidth="15" d="M46 -14Q86 -18 84 10Q80 38 42 32" />
      <path fill="none" stroke="currentColor" strokeWidth="9" strokeLinecap="round" d="M-34 -54Q-46 -70 -34 -86M4 -54Q-8 -70 4 -86" />
    </>
  ),
  bird: (
    <>
      <path d="M-92 20Q-60 -44 2 -46Q30 -76 62 -58L94 -46L64 -32Q58 44 -24 48Q-60 48 -92 20Z" />
      <path fill="none" stroke="currentColor" strokeWidth="8" d="M-22 44V80M10 42V80" />
      <circle cx="48" cy="-44" r="6" fill="var(--yellow)" />
      <path fill="none" stroke="var(--yellow)" strokeWidth="7" d="M-48 12Q-10 20 18 -14" />
    </>
  ),
  leaf: (
    <>
      <path d="M-70 66Q-96 -40 -10 -74Q40 -88 78 -78Q82 -4 40 36Q-2 74 -70 66Z" />
      <path fill="none" stroke="var(--yellow)" strokeWidth="8" d="M-88 88Q-40 20 50 -50M-26 22L-30 -30M4 -6L8 -52M-10 10L34 12" />
    </>
  ),
  key: (
    <>
      <path fillRule="evenodd" d="M-50 -46A46 46 0 1 1 -50 46A46 46 0 1 1 -50 -46ZM-50 -22A22 22 0 1 0 -50 22A22 22 0 1 0 -50 -22Z" />
      <path d="M-10 -11H92V44H70V11H52V34H30V11H-10Z" />
    </>
  ),
  kite: (
    <>
      <path d="M0 -92L58 -22L0 72L-58 -22Z" />
      <path fill="none" stroke="var(--yellow)" strokeWidth="7" d="M0 -92V72M-58 -22H58" />
      <path fill="none" stroke="currentColor" strokeWidth="7" d="M0 72Q34 74 26 90Q18 104 60 100" />
    </>
  ),
  house: (
    <>
      <path d="M-84 -6L0 -84L84 -6H62V76H-62V-6Z" />
      <path fill="var(--yellow)" d="M-16 76V26H16V76ZM-44 -4H-18V20H-44ZM18 -4H44V20H18Z" />
    </>
  ),
}
export function Emblem({ kind, letters }) {
  if (!DRAWN[kind])
    return (
      <text x="400" y="198" textAnchor="middle" fill="var(--dark)" style={{ fontFamily: 'var(--title)', fontSize: 140 }}>
        {letters}
      </text>
    )
  return (
    <g transform="translate(400 150) scale(.86)" fill="currentColor" style={{ color: 'var(--dark)' }}>
      {DRAWN[kind]}
    </g>
  )
}

// ---- furniture ----
export const Chair = ({ fill, dark = 'var(--dark)', ...place }) => (
  <g {...place}>
    <path fill="none" stroke={dark} strokeWidth="9" strokeLinecap="round" d="M34 176L22 232M150 176L164 232" />
    <path fill={fill} d="M8 24Q4 0 28 0H62Q84 0 86 26L96 112H22Z" />
    <path fill={fill} d="M14 104H150Q172 104 172 126V160Q172 180 152 180H36Q18 180 16 160Z" />
    <path fill={dark} opacity=".22" d="M52 104H150Q172 104 172 126V136H52Z" />
    <path fill="none" stroke={dark} strokeWidth="9" strokeLinecap="round" d="M56 78H140L146 104" />
  </g>
)

export { box, line, path }
