// The buildings, seen square on from the opposite pavement. 320 wide, 570 tall, the pavement at the bottom edge.
// No picture here holds a word: every letter on the street is text, set over these by index.jsx.
import { dice, shape } from './brush'
import { Flat, Ink, Poly, v } from './paint'

// wall, joinery, letters on the board, the two awning stripes, door
const PAINTS = [
  ['brick', 'green', 'cream', 'green', 'cream', 'gold'],
  ['cream', 'navy', 'gold', 'brick', 'cream', 'brick'],
  ['gold-l', 'brick', 'cream', 'navy', 'cream', 'green'],
  ['green-l', 'cream', 'brick', 'gold', 'cream', 'navy'],
  ['brick-d', 'navy', 'cream', 'gold', 'navy', 'cream'],
  ['cream-d', 'green', 'gold', 'green', 'gold', 'brick'],
  ['navy-l', 'gold', 'navy', 'brick', 'cream', 'navy'],
]
export const paintsOf = (n) => {
  const [wall, wood, letter, a, b, door] = PAINTS[n % PAINTS.length]
  return { wall, wood, letter, a, b, door }
}
// navy letters need a light shade to stand out; every other colour takes the ink
export const shadeFor = (letter, wood) => (letter !== 'navy' ? 'ink' : wood === 'gold' ? 'cream' : 'gold')
const TOPS = [96, 74, 108, 86, 62]
const top = (n) => TOPS[n % TOPS.length]

// courses of brick, only here and there, as a painter would hint at them
function Bricks({ x, y, w, h, seed, c = 'ink', o = 0.22, many = 26 }) {
  const r = dice(seed)
  let d = ''
  for (let i = 0; i < many; i++) {
    const row = Math.floor(r() * (h / 10))
    const bx = x + 4 + r() * (w - 40)
    const by = y + 6 + row * 10
    if (by > y + h - 8) continue
    d += `M${bx.toFixed(0)} ${by}h${(10 + r() * 8).toFixed(0)}m5 0h${(9 + r() * 8).toFixed(0)}`
  }
  return <Ink d={d} w={2} c={c} o={o} />
}

// Eight courses in running bond, a few bricks darker or lighter than the rest: a tile for the corner house.
export const COURSES = (() => {
  const r = dice('courses')
  let joints = ''
  let odd = ''
  for (let row = 0; row < 8; row++) {
    const y = row * 15
    joints += `M0 ${y + 0.8}H176`
    for (let k = 0; k < 5; k++) {
      const x = k * 44 - (row % 2 ? 22 : 0)
      joints += `M${x + 0.8} ${y}v15`
      if (r() < 0.24) odd += `<path d="M${x + 2} ${y + 2}h41v12h-41z" fill="${r() < 0.6 ? '#000' : '#fff'}" opacity="${(0.05 + r() * 0.09).toFixed(2)}"/>`
    }
  }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 176 120">${odd}<path d="${joints}" stroke="#fff" stroke-opacity=".2" stroke-width="1.6"/></svg>`
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`
})()

// The corner house as wide as the screen allows: its lines keep their weight when the wall is squeezed.
export const GableWall = () => (
  <svg viewBox="0 0 600 600" preserveAspectRatio="none" aria-hidden="true" focusable="false">
    <path d={shape([[2, 600], [2, 118], [300, 2], [598, 118], [598, 600]], 'gable', 1.2)} fill={v('brick')} />
    <path d="M-4 124L300 6L604 124" fill="none" stroke={v('ink')} strokeWidth="19" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
    <path d="M-4 124L300 6L604 124" fill="none" stroke={v('cream')} strokeWidth="15" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
    <path d={shape([[2, 552], [598, 552], [598, 600], [2, 600]], 'plinth', 1.2)} fill={v('brick-dd')} />
    <path d="M40 566h180M300 580h220M90 590h120" stroke="#fff" strokeOpacity=".08" strokeWidth="7" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
    <path d={shape([[2, 552], [598, 552], [598, 600], [2, 600]], 'plintho', 1.2)} fill="none" stroke={v('ink')} strokeWidth="1.7" vectorEffect="non-scaling-stroke" />
    <path d="M2 122V600M598 122V600" stroke={v('ink')} strokeWidth="2" vectorEffect="non-scaling-stroke" />
  </svg>
)

function Sash({ x, y, w = 48, h = 72, seed, frame = 'cream', arch = false }) {
  return (
    <>
      <Flat x={x - 6} y={y + h} w={w + 12} h={7} c={frame} seed={seed + 's'} n={0} line />
      {arch ? <Poly p={[[x - 5, y], [x + 2, y - 11], [x + w / 2, y - 15], [x + w - 2, y - 11], [x + w + 5, y]]} c={frame} seed={seed} /> : <Flat x={x - 5} y={y - 9} w={w + 10} h={9} c={frame} seed={seed + 'l'} n={0} line />}
      <Flat x={x} y={y} w={w} h={h} c="pane" seed={seed + 'g'} n={0} line />
      <path d={`M${x + 5} ${y + 2}h12L${x + 4} ${y + 34}z`} fill="#fff" opacity=".22" />
      <path d={`M${x + 1} ${y + 1}h${w * 0.24}q2 ${h * 0.35}-${w * 0.2} ${h * 0.55}zM${x + w - 1} ${y + 1}h-${w * 0.24}q-2 ${h * 0.35} ${w * 0.2} ${h * 0.55}z`} fill={v('paper')} opacity=".75" />
      <path d={`M${x + w / 2} ${y}v${h}M${x} ${y + h / 2}h${w}`} stroke={v(frame)} strokeWidth="4.500" />
      <Ink d={`M${x} ${y + h / 2 + 2.5}h${w}`} w={1} o={0.7} />
    </>
  )
}

function Chimney({ x, y, c = 'brick' }) {
  return (
    <>
      <Flat x={x} y={y} w={38} h={46} c={c} seed={'c' + x} n={2} line />
      <Flat x={x - 4} y={y} w={46} h={8} c="cream-d" seed={'cc' + x} n={0} line />
      <Flat x={x + 4} y={y - 15} w={11} h={15} c="brick-l" seed={'p' + x} n={0} line />
      <Flat x={x + 22} y={y - 12} w={11} h={12} c="brick-l" seed={'q' + x} n={0} line />
    </>
  )
}

function Roof({ n, y, wall }) {
  const kind = n % 5
  if (kind === 0)
    return (
      <>
        <Chimney x={250} y={y - 58} />
        <Poly p={[[4, y + 2], [30, y - 50], [292, y - 50], [316, y + 2]]} c="slate" seed="r0" />
        <Ink d={`M26 ${y - 36}h270M20 ${y - 22}h281M12 ${y - 9}h296`} w={1.3} o={0.4} />
        <Flat x={0} y={y - 4} w={320} h={11} c="cream" seed="e0" n={1} line />
      </>
    )
  if (kind === 1)
    return (
      <>
        <Flat x={2} y={y - 24} w={316} h={30} c={wall} seed="r1" line />
        <Flat x={0} y={y - 30} w={320} h={9} c="cream" seed="e1" n={0} line />
        <Flat x={0} y={y + 4} w={320} h={9} c="cream" seed="e1b" n={0} line />
        <Ink d={Array.from({ length: 12 }, (_, i) => `M${18 + i * 26} ${y - 14}v12`).join('')} w={3.5} c="cream" />
      </>
    )
  if (kind === 2)
    return (
      <>
        <path d={`M2 ${y + 4}v-26h42c2-24 22-26 30-34 14-26 158-26 172 0 8 8 28 10 30 34h42v26z`} fill={v(wall)} />
        <Ink d={`M2 ${y + 4}v-26h42c2-24 22-26 30-34 14-26 158-26 172 0 8 8 28 10 30 34h42v26`} w={5} c="cream" />
        <Ink d={`M1 ${y - 24}h43c2-24 21-27 29-35 16-27 158-27 174 0 8 8 27 11 29 35h43`} />
        <circle cx="160" cy={y - 32} r="17" fill={v('pane')} />
        <Ink d={`M143 ${y - 32}a17 17 0 1 0 34 0a17 17 0 1 0-34 0M160 ${y - 49}v34M143 ${y - 32}h34`} w={3.5} c="cream" />
        <Ink d={`M141 ${y - 32}a19 19 0 1 0 38 0a19 19 0 1 0-38 0`} w={1.4} />
      </>
    )
  if (kind === 3)
    return (
      <>
        <Chimney x={24} y={y - 48} c="brick-d" />
        <Poly p={[[2, y + 2], [18, y - 34], [302, y - 34], [318, y + 2]]} c="roof" seed="r3" />
        <Ink d={`M14 ${y - 22}h292M8 ${y - 10}h304`} w={1.3} o={0.4} />
        <Poly p={[[122, y + 2], [122, y - 34], [160, y - 62], [198, y - 34], [198, y + 2]]} c={wall} seed="d3" />
        <Sash x={143} y={y - 32} w={34} h={26} seed="ds" />
        <Flat x={0} y={y - 1} w={320} h={9} c="cream" seed="e3" n={0} line />
      </>
    )
  return (
    <>
      <Poly p={[[2, y + 4], [2, y - 12], [48, y - 12], [48, y - 26], [100, y - 26], [100, y - 42], [220, y - 42], [220, y - 26], [272, y - 26], [272, y - 12], [318, y - 12], [318, y + 4]]} c={wall} seed="r4" />
      <Ink d={`M2 ${y - 13}h46v-14h52v-16h120v16h52v14h46`} w={5} c="cream" />
      <Ink d={`M1 ${y - 16}h45v-14h52v-16h124v16h52v14h45`} />
    </>
  )
}

// four doors: half glass, four panels, an arched light, and one split across the middle
function Door({ n, c, x = 21, y = 386, w = 58, h = 178 }) {
  const kind = n % 4
  const light = 'pane'
  return (
    <>
      <Flat x={x} y={y} w={w} h={h} c={c} seed={'door' + kind} up n={4} line />
      {kind === 0 && <Flat x={x + 9} y={y + 12} w={w - 18} h={82} c={light} seed="dl0" n={0} line />}
      {kind === 0 && <Flat x={x + 9} y={y + 108} w={w - 18} h={52} c={c} seed="dp0" n={0} line />}
      {kind === 1 && [0, 1].map((k) => [0, 1].map((j) => <Flat key={`${k}${j}`} x={x + 7 + j * 24} y={y + 12 + k * 84} w={20} h={k ? 66 : 70} c={c} seed={`dq${k}${j}`} n={0} line wob={0.6} />))}
      {kind === 2 && (
        <>
          <path d={`M${x + 10} ${y + 86}V${y + 32}c0-24 ${w - 20}-24 ${w - 20} 0v54z`} fill={v(light)} />
          <Ink d={`M${x + 10} ${y + 86}V${y + 32}c0-24 ${w - 20}-24 ${w - 20} 0v54zM${x + w / 2} ${y + 14}v72`} />
          <Flat x={x + 10} y={y + 102} w={w - 20} h={58} c={c} seed="da" n={0} line />
        </>
      )}
      {kind === 3 && (
        <>
          <Flat x={x + 9} y={y + 11} w={w - 18} h={62} c={light} seed="ds" n={0} line />
          <Ink d={`M${x} ${y + 88}h${w}M${x + 9} ${y + 102}l${w - 18} 60M${x + w - 9} ${y + 102}l-${w - 18} 60`} w={2.4} />
        </>
      )}
      <circle cx={x + w - 8} cy={y + 98} r="3.600" fill={v('gold')} stroke={v('ink')} strokeWidth="1.200" />
      <Flat x={x - 5} y={y + h} w={w + 10} h={8} c="cream-d" seed="step" n={0} line />
    </>
  )
}

// The wall, the joinery and the empty window of one shop.
export function ShopBack({ n }) {
  const { wall, wood, door } = paintsOf(n)
  const y = top(n)
  const bricky = wall.startsWith('brick')
  const frame = wall.startsWith('cream') ? 'navy' : 'cream'
  return (
    <svg viewBox="0 0 320 570" aria-hidden="true" focusable="false">
      <Flat x={1} y={y} w={318} h={570 - y} c={wall} seed={'w' + (n % 7)} n={9} line wob={0.7} />
      {bricky && <Bricks x={4} y={y + 8} w={312} h={160} seed={'b' + n} c="ink" />}
      <Roof n={n} y={y} wall={wall} />
      {n % 3 === 1 ? (
        [38, 136, 234].map((x) => <Sash key={x} x={x} y={y + 34} w={46} h={74} seed={'s' + x} frame={frame} arch />)
      ) : (
        [56, 214].map((x) => <Sash key={x} x={x} y={y + 30} w={52} h={78} seed={'s' + x} frame={frame} arch={n % 3 === 2} />)
      )}
      {/* joinery */}
      <Flat x={2} y={330} w={316} h={238} c={wood} seed="jo" n={5} line wob={0.6} />
      <Flat x={21} y={352} w={58} h={28} c="pane" seed="fan" n={0} line />
      <Door n={n} c={door} />
      <Flat x={96} y={344} w={210} h={170} c="inside" seed="in" n={0} line />
      <path d="M96 470h210v44H96z" fill={v('inside-d')} />
      <Flat x={96} y={526} w={100} h={36} c={wood} seed="sr" n={1} line wob={0.6} />
      <Flat x={206} y={526} w={100} h={36} c={wood} seed="sr2" n={1} line wob={0.6} />
    </svg>
  )
}

// What hangs in front of the glass: glazing bars, the gold line, the awning, the pilasters and the empty board.
export function ShopFront({ n }) {
  const { wood, a, b } = paintsOf(n)
  const kind = n % 4
  const bays = 10
  const wide = 224 / bays
  const awn = Array.from({ length: bays }, (_, i) => i)
  return (
    <svg viewBox="0 0 320 570" aria-hidden="true" focusable="false">
      <Ink d="M101 420V509H301V420M105 505l6-6M297 505l-6-6" w={1.6} c="gold" />
      <path d="M262 380l-44 130h16l44-130zM246 380l-44 130h6l44-130z" fill="#fff" opacity=".13" />
      {kind !== 3 && (
        <>
          <path d="M92 376h218v10H92z" fill={v('ink')} opacity=".2" />
          {awn.map((i) => {
            const x = 90 + i * wide
            const c = i % 2 ? b : a
            const s = kind === 1 ? 8 : 0 // this one is steeper and wider at the foot
            const sx = (px) => 202 + (px - 202) * (1 + s / 130)
            const y2 = kind === 2 ? 374 : 368
            const foot = kind === 0 ? `Q${sx(x + wide / 2).toFixed(1)} ${y2 + 17} ${sx(x).toFixed(1)} ${y2 + 5}` : kind === 1 ? `L${sx(x + wide / 2).toFixed(1)} ${y2 + 16} ${sx(x).toFixed(1)} ${y2 + 5}` : `v9H${sx(x).toFixed(1)}`
            return (
              <g key={i}>
                <path d={`M${x.toFixed(1)} 330H${(x + wide).toFixed(1)}L${sx(x + wide).toFixed(1)} ${y2}v5${foot}z`} fill={v(c)} />
                <path d={`M${sx(x).toFixed(1)} ${y2}H${sx(x + wide).toFixed(1)}v5${foot}z`} fill={v('ink')} opacity=".14" />
              </g>
            )
          })}
          <Ink d={`M90 331l${kind === 1 ? -7 : 0} 38v5M314 331l${kind === 1 ? 7 : 0} 38v5`} />
          <path d="M96 338q100 5 208-1M96 352q90-4 204 1" stroke="#fff" strokeOpacity=".16" strokeWidth="5" fill="none" strokeLinecap="round" />
        </>
      )}
      {kind === 3 && (
        <>
          <Flat x={96} y={344} w={210} h={30} c="glass" seed="tl" n={0} line />
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <path key={i} d={`M${99 + i * 34.7} 347h31v24h-31z`} fill={v([a, 'gold', b, a, 'gold', b][i])} opacity=".85" />
          ))}
          <Ink d="M96 373h210M131 344v30M166 344v30M201 344v30M235 344v30M270 344v30" w={2.6} c={wood} />
          <Ink d="M96 375h210" />
        </>
      )}
      {[2, 84, 306].map((x) => (
        <Flat key={x} x={x} y={330} w={12} h={238} c={wood} seed={'pi' + x} n={0} line wob={0.5} />
      ))}
      <Flat x={-2} y={270} w={324} h={9} c="cream" seed="cor" n={0} line />
      <Flat x={2} y={279} w={316} h={51} c={wood} seed="fas" n={4} line wob={0.6} />
      <path d="M22 284.500h276v40H22z" fill="none" stroke={v(wood === 'gold' ? 'navy' : 'gold')} strokeWidth="1.500" />
      {[2, 304].map((x) => (
        <Poly key={x} p={[[x, 274], [x + 14, 274], [x + 14, 320], [x + 7, 334], [x, 320]]} c={wood} seed={'co' + x} />
      ))}
    </svg>
  )
}

// iron bracket and chain for a hanging sign
export const Bracket = () => (
  <svg viewBox="0 0 150 30" aria-hidden="true" focusable="false">
    <Ink d="M148 2v26M148 7H8q-7 0-7 6M148 26C118 24 104 14 98 7M118 7a7 7 0 1 0 10 8M22 7v22M126 7v22" w={3} />
    <circle cx="148" cy="4" r="3" fill={v('ink')} />
  </svg>
)

export function StoreBack() {
  return (
    <svg viewBox="0 0 400 570" aria-hidden="true" focusable="false">
      <Flat x={1} y={70} w={398} h={500} c="cream" seed="gs" n={10} line wob={0.7} />
      <Poly p={[[0, 72], [40, 24], [360, 24], [400, 72]]} c="roof" seed="gr" />
      <Ink d="M30 38h340M20 50h360M10 62h380" w={1.3} o={0.4} />
      <Flat x={0} y={68} w={400} h={10} c="green" seed="ge" n={0} line />
      {[36, 134, 232, 326].map((x) => (
        <Sash key={x} x={x} y={106} w={40} h={74} seed={'g' + x} frame="green" />
      ))}
      <Flat x={2} y={330} w={396} h={238} c="green" seed="gj" n={6} line wob={0.6} />
      <Flat x={21} y={352} w={58} h={28} c="pane" seed="gf" n={0} line />
      <Door n={1} c="brick" />
      <Flat x={96} y={344} w={290} h={176} c="inside" seed="gi" n={0} line />
      <Flat x={96} y={530} w={290} h={32} c="green" seed="gk" n={2} line wob={0.6} />
    </svg>
  )
}
export function StoreFront() {
  return (
    <svg viewBox="0 0 400 570" aria-hidden="true" focusable="false">
      <path d="M340 350l-60 168h22l60-168z" fill="#fff" opacity=".12" />
      <Ink d="M101 350V515H381V350z" w={1.6} c="gold" />
      {[2, 84, 386].map((x) => (
        <Flat key={x} x={x} y={330} w={12} h={238} c="green" seed={'gp' + x} n={0} line wob={0.5} />
      ))}
      <Flat x={-2} y={252} w={404} h={9} c="cream" seed="gc" n={0} line />
      <Flat x={2} y={261} w={396} h={69} c="brick" seed="gb" n={4} line wob={0.6} />
      <path d="M14 268h372v55H14z" fill="none" stroke={v('gold')} strokeWidth="2" />
    </svg>
  )
}

// The oldest house on the street: rough stone, a pointed door, a little bell turret.
export function SchoolBack() {
  const r = dice('stone')
  let d = ''
  for (let i = 0; i < 46; i++) {
    const x = 10 + r() * 330
    const y = 118 + Math.floor(r() * 25) * 18
    d += `M${x.toFixed(0)} ${y}h${(14 + r() * 14).toFixed(0)}v${(7 + r() * 6).toFixed(0)}`
  }
  return (
    <svg viewBox="0 0 380 570" aria-hidden="true" focusable="false">
      <Flat x={166} y={8} w={48} h={56} c="cream-d" seed="tu" n={2} line />
      <path d="M176 60V34c0-14 28-14 28 0v26z" fill={v('pane')} />
      <path d="M182 50c0-14 16-14 16 0l3 4h-22z" fill={v('gold')} />
      <Ink d="M176 60V34c0-14 28-14 28 0v26M182 50c0-14 16-14 16 0l3 4h-22z" w={1.500} />
      <Poly p={[[158, 12], [190, -22], [222, 12]]} c="roof" seed="tr" />
      <Poly p={[[2, 570], [2, 160], [190, 46], [378, 160], [378, 570]]} c="stone" seed="sb" />
      <Ink d={d} w={1.6} o={0.35} />
      <path d="M0 166L190 51 380 166" stroke={v('cream')} strokeWidth="13" fill="none" />
      <Ink d="M0 158L190 43 380 158M0 174L190 59 380 174" />
      {[70, 262].map((x) => (
        <g key={x}>
          <path d={`M${x} 250v-52q0-20 24-34 24 14 24 34v52z`} fill={v('pane')} />
          <Ink d={`M${x} 250v-52q0-20 24-34 24 14 24 34v52zM${x + 24} 166v84M${x} 214h48`} c="cream" w={5} />
          <Ink d={`M${x - 3} 252v-54q0-22 27-38 27 16 27 38v54z`} />
        </g>
      ))}
      <path d="M12 570V404q0-34 38-58 38 24 38 58v166z" fill={v('cream-d')} />
      <Ink d="M12 570V404q0-34 38-58 38 24 38 58v166" />
      <path d="M21 566V408q0-26 29-46 29 20 29 46v158z" fill={v('green')} />
      <Ink d="M21 566V408q0-26 29-46 29 20 29 46v158zM50 364v202M28 420h15M57 420h15M28 520h15M57 520h15" w={2} />
      <circle cx="57" cy="478" r="3.500" fill={v('gold')} />
      <Flat x={14} y={564} w={72} h={7} c="cream" seed="sst" n={0} line />
      <Flat x={112} y={384} w={246} h={136} c="cream" seed="swf" n={0} line />
      <Flat x={120} y={392} w={230} h={120} c="inside" seed="sw" n={0} line />
      <Flat x={106} y={520} w={258} h={10} c="cream-d" seed="swl" n={0} line />
    </svg>
  )
}

// Still being fitted out: whitewash on the glass, a ladder and paint pots on the pavement.
export function VacantBack() {
  return (
    <svg viewBox="0 0 320 570" aria-hidden="true" focusable="false">
      <Flat x={1} y={92} w={318} h={478} c="cream-d" seed="va" n={9} line wob={0.7} />
      <Poly p={[[1, 270], [1, 92], [150, 92], [118, 150], [140, 190], [96, 232], [104, 270]]} c="green-l" seed="vp" line={false} wob={3} />
      <Roof n={1} y={92} wall="cream-d" />
      {[56, 214].map((x) => (
        <Sash key={x} x={x} y={122} w={52} h={78} seed={'v' + x} frame="cream" />
      ))}
      <Flat x={2} y={330} w={316} h={238} c="cream" seed="vj" n={5} line wob={0.6} />
      <Flat x={21} y={352} w={58} h={28} c="pane" seed="vf" n={0} line />
      <Door n={3} c="gold" />
      <Flat x={96} y={344} w={210} h={170} c="pane" seed="vi" n={0} line />
      <path d="M103 362q50-14 96-4t98-6M101 384q60 12 110-3t88 4M104 408q40-12 92 2t100-5M102 432q70 12 104-4t92 7M104 456q50-10 100 2t94-5M103 480q64 10 98-2t97 5M104 501q60-8 100 0t92-3" stroke={v('paper')} strokeWidth="28" fill="none" strokeLinecap="round" opacity=".93" />
      <path d="M136 432q50-8 84 2" stroke={v('paper')} strokeWidth="78" strokeLinecap="round" fill="none" opacity=".93" />
      <path d="M110 372q60-10 86 0t92-4M110 444q50 10 90-2t86 4" stroke={v('cream-dd')} strokeWidth="3" fill="none" strokeLinecap="round" opacity=".7" />
      <Ink d="M96 344h210v170H96z" w={2} />
    </svg>
  )
}
export function VacantFront() {
  return (
    <svg viewBox="0 0 320 570" aria-hidden="true" focusable="false">
      <Flat x={-2} y={270} w={324} h={9} c="cream" seed="vc" n={0} line />
      <Flat x={2} y={279} w={316} h={51} c="gold" seed="vb" n={3} line wob={0.6} />
      <path d="M236 279l-10 14 9 12-12 12 5 13h90v-51z" fill={v('cream')} />
      <Ink d="M284 572L250 296M314 572L280 296M254 326h33M258 360h33M263 394h32M267 428h32M271 462h32M275 496h32M280 530h32" w={5} c="gold-d" />
      <Ink d="M281 572L247 296M317 572L283 296" w={1.3} />
      <Flat x={196} y={544} w={24} h={26} c="green" seed="pt" n={0} line />
      <Flat x={226} y={550} w={20} h={20} c="brick" seed="pu" n={0} line />
      <Ink d="M196 546q12-22 24 0M208 544l9-26" w={2} />
    </svg>
  )
}

const CANVAS = [['brick', 'cream'], ['gold', 'cream'], ['green', 'gold-l'], ['navy', 'cream'], ['gold', 'brick']]
// A market stall: canopy, two posts, a table. 230 wide, 250 tall.
export function StallBack({ n }) {
  const [a, b] = CANVAS[n % CANVAS.length]
  return (
    <svg viewBox="0 0 230 270" aria-hidden="true" focusable="false">
      <ellipse cx="115" cy="264" rx="106" ry="6" fill={v('ink')} opacity=".22" />
      <Flat x={22} y={56} w={6} h={208} c="gold-d" seed="p1" n={0} line wob={0.5} />
      <Flat x={202} y={56} w={6} h={208} c="gold-d" seed="p2" n={0} line wob={0.5} />
      <path d="M28 104h174v84H28z" fill={v('ink')} opacity=".34" />
      {Array.from({ length: 8 }, (_, i) => {
        const x0 = 34 + i * 20.25
        const x1 = 6 + i * 27.25
        return <path key={i} d={`M${x0} 6h20.300L${x1 + 27.3} 50v5q-13.600 13-27.300 0v-5z`} fill={v(i % 2 ? b : a)} />
      })}
      <path d="M12 44h206l6 7v6H6v-6z" fill={v('ink')} opacity=".12" />
      <Ink d="M34 6h162l28 45v4M34 6L6 51v4" />
    </svg>
  )
}
export function StallFront({ n }) {
  const [a] = CANVAS[(n + 1) % CANVAS.length]
  return (
    <svg viewBox="0 0 230 270" aria-hidden="true" focusable="false">
      <Flat x={12} y={186} w={206} h={11} c="gold-l" seed="ta" n={1} line />
      <Flat x={18} y={197} w={194} h={54} c={a} seed="tb" n={6} up line />
      <path d="M18 243q12 12 24.300 0t24.200 0 24.300 0 24.200 0 24.300 0 24.200 0 24.300 0 24.200 0v9H18z" fill={v('cream')} />
      <Ink d="M18 243q12 12 24.300 0t24.200 0 24.300 0 24.200 0 24.300 0 24.200 0 24.300 0 24.200 0" />
    </svg>
  )
}

// The low garden wall that closes the gaps, so that the rooftops behind can be seen sliding by.
export function LowWall({ w }) {
  return (
    <svg viewBox={`0 0 ${w} 190`} preserveAspectRatio="none" aria-hidden="true" focusable="false">
      <path d={`M0 60c20-34 60-36 80-14 14-40 84-40 96-4 20-26 62-20 72 6 18-30 70-30 ${w - 248} 12v60H0z`} fill={v('green-l')} />
      <path d={`M20 66q14-26 38-18M120 40q20-16 40-2M200 62q16-22 40-8`} stroke={v('green')} strokeWidth="7" strokeLinecap="round" fill="none" opacity=".5" />
      <Flat x={-2} y={74} w={w + 4} h={118} c="brick" seed="lw" n={5} wob={0.6} />
      <Bricks x={4} y={84} w={w - 8} h={106} seed={'lw' + w} many={Math.round(w / 9)} />
      <Flat x={-3} y={68} w={w + 6} h={12} c="cream-d" seed="lc" n={1} line />
    </svg>
  )
}

export function Bunting({ w = 240 }) {
  const flags = Array.from({ length: 7 }, (_, i) => i)
  const colours = ['brick', 'gold', 'green', 'navy']
  return (
    <svg viewBox="0 0 240 420" aria-hidden="true" focusable="false" style={{ width: '100%' }}>
      <Flat x={12} y={40} w={9} h={376} c="gold-d" seed="b1" n={0} line wob={0.5} />
      <Flat x={218} y={40} w={9} h={376} c="gold-d" seed="b2" n={0} line wob={0.5} />
      <circle cx="16.500" cy="34" r="9" fill={v('gold')} stroke={v('ink')} strokeWidth="1.500" />
      <circle cx="222.500" cy="34" r="9" fill={v('gold')} stroke={v('ink')} strokeWidth="1.500" />
      <Ink d="M20 62q100 60 200 0" w={1.500} />
      {flags.map((i) => {
        const t = (i + 0.5) / 7
        const x = 20 + 200 * t
        const y = 62 + 120 * t * (1 - t)
        return <Poly key={i} p={[[x - 11, y - 1], [x + 11, y - 1], [x, y + 24]]} c={colours[i % 4]} seed={'f' + i} wob={0.4} />
      })}
    </svg>
  )
}

export function PostBox() {
  return (
    <svg viewBox="0 0 90 190" aria-hidden="true" focusable="false">
      <ellipse cx="45" cy="184" rx="42" ry="6" fill={v('ink')} opacity=".22" />
      <Flat x={14} y={166} w={62} h={17} c="ink" seed="pb0" n={0} line />
      <Flat x={18} y={36} w={54} h={131} c="brick" seed="pb" up n={4} line />
      <path d="M10 38C10 6 80 6 80 38z" fill={v('brick')} />
      <Ink d="M10 38C10 6 80 6 80 38z" />
      <Flat x={9} y={36} w={72} h={10} c="brick-d" seed="pb2" n={0} line />
      <Flat x={27} y={60} w={36} h={7} c="ink" seed="pb3" n={0} />
      <Flat x={27} y={78} w={36} h={42} c="paper" seed="pb4" n={0} line />
      <Ink d="M33 88h24M33 96h24M33 104h16" w={1.500} o={0.6} />
      <Ink d="M24 128h42v30H24z" w={1.500} o={0.5} />
    </svg>
  )
}
