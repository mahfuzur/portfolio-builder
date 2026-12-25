// The figure: a circle and four capsules, nobody in particular. And the pairs of pictograms it stars in.
import { carcass, closed } from './unit'
import { box, iso, poly, ring, shape, stroke, turned } from './iso'
import { FITTINGS, OBJECTS, TOOLS } from './things'
import s from './manual.module.css'

const cx = (...names) => names.filter(Boolean).join(' ')

export const Shapes = ({ list, active }) => (
  <g className={active ? s.active : undefined}>
    {list.map((p, i) => (
      <path key={i} d={p.d} className={cx(s[p.f], s[`w${p.w}`])} />
    ))}
  </g>
)
export const Thing = ({ kind, active }) => <Shapes list={OBJECTS[kind]()} active={active} />
export const Part = ({ draw }) => (
  <svg className={cx(s.art, s.part)} viewBox="-42 -42 84 84" aria-hidden="true">
    <Shapes list={(draw[0] === 'fitting' ? FITTINGS : TOOLS)[draw[1]]()} />
  </svg>
)

const Limb = ({ x, y, turn = 0, long, wide }) => <rect className={cx(s.face, s.w2)} x={-wide / 2} y={-wide / 2} width={wide} height={long + wide} rx={wide / 2} transform={`translate(${x} ${y}) rotate(${turn})`} />

// Feet at (0, 0), 175 high. arms and legs are angles: 0 hangs straight down, more turns towards the left.
export function Figure({ x = 0, y = 0, scale = 1, turn = 0, arms = [14, -14], legs = [0, 0], mood = 'glad', look = 0, front = false, children }) {
  const limbs = [
    <Limb key="a" x={-22} y={-116} turn={arms[0]} long={44} wide={17} />,
    <Limb key="b" x={22} y={-116} turn={arms[1]} long={44} wide={17} />,
  ]
  const mouth = { glad: 'M-9 -145Q0 -135 9 -145', flat: 'M-7 -141L7 -141', sad: 'M-9 -138Q0 -147 9 -138', oh: 'M-3.5 -141a3.5 4 0 1 0 7 0a3.5 4 0 1 0 -7 0Z' }[mood]
  return (
    <g transform={`translate(${x} ${y}) scale(${scale}) rotate(${turn})`}>
      {!front && limbs}
      <Limb x={-13} y={-109} turn={legs[0]} long={96} wide={26} />
      <Limb x={13} y={-109} turn={legs[1]} long={96} wide={26} />
      {front && limbs}
      <circle className={cx(s.face, s.w2)} cx={0} cy={-149} r={25} />
      <g transform={`translate(${look} 0)`}>
        <circle className={s.ink} cx={-8} cy={-153} r={2.6} />
        <circle className={s.ink} cx={8} cy={-153} r={2.6} />
        <path className={cx(s.none, s.w1)} d={mouth} />
      </g>
      {children}
    </g>
  )
}

const small = (over) => ({ i: 0, x: 0, z: 0, w: 74, h: 44, held: 0, ...over })
const Mini = ({ x, y, scale = 0.8, turn = 0, missing, active }) => (
  <g transform={`translate(${x} ${y}) scale(${scale}) rotate(${turn})`}>
    <Shapes list={carcass(small({}))} />
    <Shapes list={closed(small({ i: 1 }))} />
    {!missing && <Shapes list={carcass(small({ z: 44, h: 54 }))} active={active} />}
  </g>
)
const Ask = ({ x, y, scale = 1 }) => (
  <g transform={`translate(${x} ${y}) scale(${scale})`}>
    <path className={cx(s.none, s.w3)} d="M-9 -20Q-9 -33 2 -33Q13 -33 13 -23Q13 -16 3 -11L3 -4" />
    <circle className={s.ink} cx={3} cy={5} r={3} />
  </g>
)
const Arc = ({ d, tip }) => (
  <g>
    <path className={cx(s.none, s.w3)} d={d} />
    <path className={s.ink} d={tip} />
  </g>
)
const Lines = ({ d }) => <path className={cx(s.none, s.w1)} d={d} />
const plank = (over = {}) => box(0, 0, 0, 74, 16, 5, over)
const book = 'M0 0Q-13 -8 -28 -4L-28 -30Q-13 -34 0 -26Q13 -34 28 -30L28 -4Q13 -8 0 0ZM0 0L0 -26'
const hammer = () => TOOLS[1]()

// [what the words are about, the wrong way, the right way, what a screen reader is told]. All 200 by 150, floor at 140.
const PAIRS = {
  look: {
    match: /\b(look|walk|visit|site|listen|watch|observ|ask|learn|research|understand|stud|explor|investigat|see|notic|interview|field)/i,
    wrong: (
      <>
        <g transform="translate(140 112) scale(.95)"><Shapes list={box(-24, -24, -4, 44, 44, 32)} /></g>
        <Figure x={66} y={140} scale={0.68} arms={[20, -150]} mood="flat"><g transform="translate(52 -176) rotate(-70) scale(1)"><Shapes list={hammer()} /></g></Figure>
        <Lines d="M128 60L122 46M142 58L142 42M156 62L163 48" />
      </>
    ),
    right: (
      <>
        <g transform="translate(140 112) scale(.95)"><Shapes list={box(-24, -24, -4, 44, 44, 32)} active /></g>
        <Figure x={58} y={140} scale={0.68} arms={[14, -78]} look={5} front />
        <circle className={cx(s.pale, s.w2)} cx={122} cy={64} r={17} />
        <path className={cx(s.none, s.w3)} d="M108 74L98 80" />
        <Lines d="M113 60Q117 53 125 53" />
      </>
    ),
    tell: ['the figure swings a hammer at a closed box', 'the figure studies the box through a magnifying glass'],
  },
  make: {
    match: /\b(model|prototyp|draw|sketch|build|make|made|test|try|tri|experiment|draft|mock|rough|cod|cook|sew|craft)/i,
    wrong: (
      <>
        <g transform="translate(130 118) rotate(9)"><Mini x={0} y={0} scale={0.62} /></g>
        <g transform="translate(141 58) rotate(20)"><Mini x={0} y={0} scale={0.55} missing /></g>
        <Figure x={50} y={140} scale={0.68} arms={[130, -130]} mood="oh" look={3} />
        <Lines d="M182 46Q190 52 190 62M176 34Q196 38 200 56" />
      </>
    ),
    right: (
      <>
        <g transform="translate(138 116)"><Shapes list={[...box(-28, -20, -26, 5, 5, 22), ...box(20, -20, -26, 5, 5, 22), ...box(-28, 12, -26, 5, 5, 22), ...box(20, 12, -26, 5, 5, 22), ...box(-30, -22, -4, 56, 40, 5)]} /></g>
        <g transform="translate(130 104)"><Mini x={0} y={0} scale={0.42} active /></g>
        <Figure x={54} y={140} scale={0.68} arms={[14, -84]} look={5} front><g transform="translate(76 -122) rotate(-60) scale(.62)"><Shapes list={TOOLS[2]()} /></g></Figure>
      </>
    ),
    tell: ['a tall stack topples while the figure throws up its arms', 'the figure tries a small model on a table first'],
  },
  people: {
    match: /\b(people|show|together|team|talk|share|client|customer|user|partner|pair|colleague|everyone|others|we|us|help|teach|community|feedback)/i,
    wrong: (
      <>
        <g transform="translate(66 76) rotate(-14) scale(1.35)"><Shapes list={plank()} /></g>
        <Figure x={78} y={140} scale={0.68} arms={[118, -100]} mood="sad" front />
        <Ask x={150} y={52} scale={1.1} />
      </>
    ),
    right: (
      <>
        <Figure x={46} y={140} scale={0.68} arms={[14, -78]} look={4} />
        <Figure x={156} y={140} scale={0.68} arms={[78, -14]} look={-4} />
        <g className={s.active}><rect className={cx(s.face, s.w2)} x={74} y={48} width={54} height={18} /><path className={cx(s.side, s.w2)} d="M74 48L82 41L136 41L128 48ZM128 48L136 41L136 59L128 66Z" /></g>
      </>
    ),
    tell: ['the figure struggles with a long board alone', 'two figures carry the part together'],
  },
  again: {
    match: /\b(chang|repeat|again|improv|revis|fix|iterat|refin|adjust|edit|better|repair|redo|rework|correct|simplif|cut)/i,
    wrong: (
      <>
        <Mini x={128} y={92} scale={0.82} turn={-13} />
        <Figure x={48} y={140} scale={0.68} arms={[14, -14]} mood="sad" look={4} />
        <Lines d="M108 34L104 24M190 60L199 56" />
      </>
    ),
    right: (
      <>
        <Mini x={128} y={92} scale={0.72} active />
        <Figure x={48} y={140} scale={0.68} arms={[14, -70]} look={4} />
        <Arc d="M102 40A46 30 0 0 1 186 38" tip="M193 48L179 42L190 32Z" />
      </>
    ),
    tell: ['the figure leaves the unit crooked', 'the figure turns the unit round and sets it straight'],
  },
  slow: {
    match: /\b(slow|time|plan|careful|measur|check|quality|detail|patien|thorough|precis|before|calm|steady|schedule|prepar)/i,
    wrong: (
      <>
        <Figure x={92} y={138} scale={0.68} turn={12} legs={[34, -30]} arms={[70, -80]} mood="oh" />
        <Lines d="M12 62L44 62M4 84L40 84M14 106L44 106" />
        <g transform="translate(168 44)"><circle className={cx(s.face, s.w2)} r={20} /><path className={cx(s.none, s.w2)} d="M0 -12L0 0L9 5" /></g>
      </>
    ),
    right: (
      <>
        <Mini x={128} y={98} scale={0.8} />
        <g transform="translate(133 42) rotate(0) scale(.72)"><Shapes list={TOOLS[5]()} active /></g>
        <Figure x={46} y={140} scale={0.68} arms={[14, -112]} look={4} />
      </>
    ),
    tell: ['the figure runs against the clock', 'the figure lays a spirit level on the unit'],
  },
  read: {
    match: /\b(read|writ|wrote|document|note|record|explain|describ|question|word|list|simple|clear|start|first)/i,
    wrong: (
      <>
        <g transform="translate(150 128) rotate(24) scale(1.1)"><path className={cx(s.face, s.w2)} d={book} /></g>
        <Lines d="M118 96L110 86M182 92L190 82" />
        <Figure x={64} y={140} scale={0.68} arms={[52, -52]} mood="flat" />
        <Ask x={112} y={42} scale={1} />
      </>
    ),
    right: (
      <>
        <g transform="translate(152 122)"><Shapes list={[...box(-14, -8, -10, 40, 9, 5), ...turned([-6, 16, -8], 'x', [[-10, 3, 8, 3], [8, 6, 12, 6]])]} /></g>
        <Figure x={82} y={140} scale={0.68} arms={[-36, 36]} mood="glad" />
        <g className={s.active} transform="translate(82 88) scale(1.05)"><path className={cx(s.face, s.w2)} d={book} /></g>
      </>
    ),
    tell: ['the booklet lies on the floor and the figure is puzzled', 'the figure reads the booklet first'],
  },
}
export const PICTURES = Object.keys(PAIRS)

// One pair for each sentence. The words choose the picture where they can; no picture is used twice.
export function pairsFor(lines, asked) {
  const free = new Set(PICTURES)
  return lines.map((text, i) => {
    const wanted = Array.isArray(asked) ? asked[i] : ''
    const key = free.has(wanted) ? wanted : PICTURES.find((k) => free.has(k) && PAIRS[k].match.test(text)) || [...free][0]
    free.delete(key)
    return { text, key }
  })
}

export const Pair = ({ id, label }) => (
  <div className={s.pair} role="img" aria-label={label(PAIRS[id].tell)}>
    {['wrong', 'right'].map((k) => (
      <svg key={k} className={cx(s.art, s.picto)} viewBox="0 0 200 150" aria-hidden="true">
        {PAIRS[id][k]}
        {k === 'wrong' ? <path className={s.cross} d="M22 14L178 142M178 14L22 142" /> : <path className={s.tick} d="M164 124L175 136L194 108" />}
      </svg>
    ))}
  </div>
)

// Life outside work: flat on the floor, arms behind the head, the empty box beside it.
export const Resting = ({ label }) => (
  <svg className={cx(s.art, s.scene)} viewBox="0 48 420 170" role="img" aria-label={label}>
    <path className={s.floor} d="M44 160L402 160L372 214L10 214Z" />
    <g transform="translate(332 140)"><Shapes list={[...box(-34, -34, -14, 62, 62, 44), shape(poly([iso(-34, 28, 30), iso(28, 28, 30), iso(36, 46, 44), iso(-26, 46, 44)]), 'face', 2), shape(poly([iso(28, -34, 30), iso(28, 28, 30), iso(48, 32, 42), iso(48, -30, 42)]), 'face', 2), shape(poly([iso(-34, -34, 30), iso(28, -34, 30), iso(28, 28, 30), iso(-34, 28, 30)]), 'in', 1)]} /></g>
    <g transform="translate(246 158) rotate(-90) scale(1.12)">
      <Figure arms={[152, -152]} legs={[0, -9]} />
    </g>
    <path className={cx(s.none, s.w2)} d="M96 92L110 92L96 108L110 108M122 62L141 62L122 84L141 84" />
  </svg>
)

// The back cover: a small cabinet with one drawer gone, and the figure on the telephone about it.
export const Calling = ({ label }) => {
  const m = { i: 0, x: 0, z: 0, w: 120, h: 78, held: 0 }
  const upper = closed(m)
  return (
    <svg className={cx(s.art, s.scene)} viewBox="0 0 420 262" role="img" aria-label={label}>
      <path className={s.floor} d="M34 214L150 256L330 256L388 214Z" />
      <g transform="translate(96 164) scale(1.15)">
        <Shapes list={carcass(m)} />
        <Shapes list={upper.slice(0, upper.length / 2)} />
        <path className={cx(s.none, s.w2, s.dash)} d={poly([[7, 41], [113, 41], [113, 70], [7, 70]].map(([u, v]) => iso(u, 40, v)))} />
        <g transform={`translate(${iso(52, 20, 78).join(' ')})`}>
          <Shapes list={[...box(-20, -14, 0, 38, 28, 10), ...box(-12, -8, 10, 22, 16, 5), shape(poly(ring([-1, 14, 5], 'y', 3)), 'ink', 0)]} active />
        </g>
      </g>
      <path className={cx(s.none, s.w1)} d="M176 122q10 -12 14 0t14 0t14 0t14 0t14 0t14 -6t10 -14t6 -14" />
      <Figure x={300} y={244} scale={1.2} arms={[143, -40]} mood="glad" front />
      <g className={s.active}><path className={cx(s.face, s.w2)} d="M253 38Q240 60 252 84L262 80Q256 72 257 62Q257 50 263 43Z" /></g>
    </svg>
  )
}

// Nothing to build yet: the unit is still in its box.
export const Carton = () => (
  <g>
    <Shapes list={[...box(0, 0, 0, 150, 62, 118), stroke([iso(0, 31, 118), iso(150, 31, 118), iso(150, 31, 84)], 1), stroke([iso(24, 62, 24), iso(60, 62, 24), iso(60, 62, 60), iso(24, 62, 60), iso(24, 62, 24)], 1), stroke([iso(42, 62, 32), iso(42, 62, 52)], 2), stroke([iso(34, 62, 44), iso(42, 62, 52), iso(50, 62, 44)], 2)]} />
  </g>
)
