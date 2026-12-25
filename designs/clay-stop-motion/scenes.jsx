// The six kinds of set. Each has a Back (what the animator built and leaves alone) and a Front (what moves).
// Units: a set is 640 wide and 640 high, the floor starts near 458, and both run on past the sides.
import { memo } from 'react'
import { Lump, Thumb, coil, slab } from './Clay'
import Figure from './Figure'
import { Raw, Sculpt, Tool } from './things'
import { about, climb, fill, pick, post, rack, read, shelf, stairs } from './acting'
import { wide } from './model'

const mix = (c, n, w = 'white') => `color-mix(in srgb, var(--${c}) ${n}%, ${w === 'dark' ? '#4a2a1a' : 'var(--white)'})`
const FLOOR = { about: 'var(--green)', experience: 'var(--yellow)', projects: mix('red', 72), skills: mix('blue', 46), education: 'var(--yellow)', contact: 'var(--green)' }

const lumpy = (y, amp, seed) => {
  let d = `M-900 ${y + 260}L-900 ${y}`
  for (let x = -840, i = 0; x <= 1740; x += 60, i++) d += `Q${x - 30} ${(y - amp * (1 + Math.sin(i * 2.1 + seed))).toFixed(1)} ${x} ${(y + amp * 0.4 * Math.sin(i * 1.3 + seed)).toFixed(1)}`
  return `${d}L1740 ${y + 260}Z`
}
const PRINTS = [
  [40, 604, 30, 40], [226, 500, 22, 100], [470, 610, 31, -38], [590, 520, 24, 74], [-140, 540, 30, 20], [-360, 610, 30, -50],
  [760, 560, 32, 60], [930, 606, 30, -20], [1080, 520, 26, 95], [1260, 590, 32, 30], [-620, 560, 30, 70],
]

function Floor({ kind, seed }) {
  return (
    <Lump still kind="l">
      <path d={lumpy(462, 7, seed)} fill={FLOOR[kind]} />
      {PRINTS.map(([x, y, r, t], i) => (
        <Thumb key={i} x={x + ((seed * 31 + i * 17) % 40) - 20} y={y} r={r} turn={t + seed * 20} o={0.75} />
      ))}
    </Lump>
  )
}

// lumps along the back edge of the floor, so the set goes on behind the cards on a wide screen
const Bushes = ({ fill, list }) =>
  list.map(([x, y, w, h], i) => (
    <Lump key={i} still kind="m">
      <path d={`M${x - w / 2} ${y}C${x - w * 0.62} ${y - h * 0.7} ${x - w * 0.24} ${y - h * 1.08} ${x} ${y - h}C${x + w * 0.3} ${y - h * 1.02} ${x + w * 0.6} ${y - h * 0.6} ${x + w / 2} ${y}Z`} fill={fill} />
      <Thumb x={x - w * 0.12} y={y - h * 0.52} r={Math.min(w, h) * 0.24} turn={-24} o={0.8} />
    </Lump>
  ))

const Cloud = ({ x, y, s = 1 }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <Lump still kind="m">
      <path d="M-62 16C-84 14-82-16-58-16C-54-40-18-46-6-28C10-46 44-36 44-14C70-18 78 14 54 18Z" fill="var(--white)" />
      <Thumb x={-16} y={-6} r={15} turn={60} o={0.7} />
    </Lump>
  </g>
)
const Sun = ({ x, y, r = 40 }) => (
  <Lump still kind="m">
    <ellipse cx={x} cy={y} rx={r} ry={r * 0.95} fill="var(--yellow)" />
    <Thumb x={x + 3} y={y + 2} r={r * 0.6} turn={-28} />
  </Lump>
)

// letters pushed into clay: a dark hole, a lighter floor to it, and light on the lower lip
export function Pressed({ x, y, size, children, tone = 'yellow', flip }) {
  const t = { x: 0, y: 0, fontSize: size, textAnchor: 'middle', dominantBaseline: 'central' }
  return (
    <g transform={`translate(${x} ${y})${flip ? ' scale(-1 1)' : ''}`} className="csm-pressed">
      <text {...t} transform="translate(2.200 3)" fill="#fff" fillOpacity="0.5">
        {children}
      </text>
      <text {...t} fill={mix(tone, 16, 'dark')}>
        {children}
      </text>
      <text {...t} transform="translate(0.900 1.500)" fill={mix(tone, 38, 'dark')}>
        {children}
      </text>
    </g>
  )
}

function Tag({ x, y, text, size = 22, flip, turn = 0, pad = 9 }) {
  const w = wide(text) * size * 0.98 + pad * 2
  return (
    <g transform={`translate(${x} ${y}) rotate(${turn})`} className="csm-tag">
      <rect x={-w / 2 + 1.5} y={-size * 0.72 + 3} width={w} height={size * 1.44} fill="#3a1f12" opacity="0.28" />
      <rect x={-w / 2} y={-size * 0.72} width={w} height={size * 1.44} fill="var(--paper)" />
      <text transform={flip ? 'scale(-1 1)' : undefined} y="1" fontSize={size} textAnchor="middle" dominantBaseline="central" fill="var(--ink)">
        {text}
      </text>
    </g>
  )
}

/* ---- 1. the opening ---- */
const AboutBack = ({ set, flip }) => {
  const { sign } = set
  return (
    <>
      {/* with no paper to show, a tall screen is all wall above the sign */}
      {!set.cards.length && (
        <>
          <Sun x={170} y={-160} r={46} />
          <Cloud x={430} y={-135} s={1.1} />
          <Cloud x={120} y={-300} s={0.8} />
        </>
      )}
      {sign.banner && (
        <>
          <Lump still kind="m">
            <path d={slab(0, 26, 640, sign.h, 20, 3)} fill="var(--yellow)" />
            <Thumb x={34} y={26 + sign.h - 30} r={20} turn={40} />
            <Thumb x={610} y={54} r={20} turn={-30} />
          </Lump>
          <Letters sign={sign} x={320} y={26 + sign.h / 2} flip={flip} />
        </>
      )}
      <Bushes fill={mix('green', 80, 'dark')} list={[[-170, 474, 230, 92], [70, 476, 170, 62], [640, 476, 210, 74], [880, 474, 260, 116], [1130, 476, 220, 80]]} />
      <Floor kind="about" seed={1} />
    </>
  )
}
const Letters = ({ sign, x, y, flip }) =>
  sign.lines.map((l, i) => (
    <Pressed key={i} x={x} y={y + (i - (sign.lines.length - 1) / 2) * sign.size * 1.14} size={sign.size} flip={flip}>
      {l}
    </Pressed>
  ))
const AboutFront = ({ set, p, prints, pressed, flip }) => {
  const a = about(p)
  const { sign } = set
  const bottom = 240
  return (
    <>
      {!sign.banner && (
        <g transform={`translate(0 ${-a.lift}) rotate(${a.tilt} 320 300)`}>
          <Lump kind="s">
            <path d="M210 214L228 214L227 516L213 516Z" fill="var(--red)" />
            <path d="M412 214L430 214L427 516L414 516Z" fill="var(--red)" />
          </Lump>
          <Lump kind="m">
            <path d={slab(320 - sign.w / 2, bottom - sign.h, sign.w, sign.h, 26, 5)} fill="var(--yellow)" />
            <Thumb x={320 - sign.w / 2 + 30} y={bottom - 30} r={20} turn={38 + prints * 3} />
            <Thumb x={320 + sign.w / 2 - 30} y={bottom - sign.h + 28} r={19} turn={-140 + prints * 2} />
          </Lump>
          <Letters sign={sign} x={320} y={bottom - sign.h / 2} flip={flip} />
          {a.lift < 20 && (
            <Lump kind="s">
              <path d="M196 520C194 504 208 500 221 502C236 500 246 508 244 521Z" fill="var(--green)" transform={`translate(0 ${a.lift})`} />
              <path d="M396 520C394 504 408 500 421 502C436 500 446 508 444 521Z" fill="var(--green)" transform={`translate(0 ${a.lift})`} />
            </Lump>
          )}
        </g>
      )}
      <Figure {...a.fig} prints={prints} pressed={pressed} {...pressed} />
    </>
  )
}

/* ---- 2. the staircase ---- */
const STEP = ['var(--red)', 'var(--blue)', 'var(--green)']
const ExperienceBack = ({ set }) => {
  const n = set.steps.length
  const g = stairs(n, set.landing)
  return (
    <>
      <Sun x={n > 3 ? 190 : 300} y={n > 3 ? 214 : 196} r={42} />
      <Cloud x={n > 3 ? 310 : 420} y={n > 3 ? 136 : 128} s={0.8} />
      <Cloud x={860} y={150} s={1.1} />
      <Bushes fill={mix('red', 78)} list={[[-150, 474, 250, 100], [760, 474, 240, 90], [1010, 476, 300, 130]]} />
      <Floor kind="experience" seed={2} />
      {g.land && (
        <Lump still kind="m">
          <path d={slab(g.land.x, g.land.y, g.land.w, g.land.h + 6, 15, 4)} fill="var(--white)" />
          <Thumb x={g.land.x + 30} y={g.land.y + 24} r={15} turn={80} />
        </Lump>
      )}
      {set.steps.map((_, i) => {
        const a = g.step(i)
        return (
          <Lump key={i} still kind="m">
            <path d={slab(a.x, a.y, g.right - a.x + ((i * 7) % 9), g.r + 6, 15, i + 1)} fill={STEP[i % 3]} />
            <Thumb x={g.right - 26} y={a.y + g.r * 0.55} r={g.r * 0.34} turn={70 + i * 33} />
          </Lump>
        )
      })}
    </>
  )
}
const ExperienceFront = ({ set, p, prints, pressed, flip }) => {
  const n = set.steps.length
  const a = climb(p, n, set.landing)
  const g = stairs(n, set.landing)
  const size = Math.min(24, g.w * 0.32)
  return (
    <>
      {set.steps.map((y, i) => i < a.on && y && <Tag key={i} x={g.step(i).x + Math.max(g.w * 0.45, 34)} y={g.step(i).y + g.r * 0.56} text={y} size={size} flip={flip} turn={((i * 5) % 7) - 3} pad={6} />)}
      <Figure {...a.fig} prints={prints} pressed={pressed} {...pressed} />
    </>
  )
}

/* ---- 3. the shelf ---- */
const ProjectsBack = ({ set, placed }) => {
  const g = shelf(set.count)
  return (
    <>
      {g.boards.map((b, i) => (
        <Lump key={i} still kind="m">
          <path d={slab(b.x + 26, b.y + 12, 22, 38, 8, 2)} fill="var(--red)" />
          <path d={slab(b.x + b.w - 48, b.y + 12, 22, 38, 8, 4)} fill="var(--red)" />
        </Lump>
      ))}
      {g.boards.map((b, i) => (
        <Lump key={i} still kind="m">
          <path d={slab(b.x, b.y - 2, b.w, 25, 11, i + 2)} fill="var(--yellow)" />
          <Thumb x={b.x + b.w * 0.7} y={b.y + 11} r={13} turn={86} />
        </Lump>
      ))}
      <Bushes fill="var(--green)" list={[[-190, 474, 220, 84], [790, 474, 250, 104], [1060, 476, 230, 84]]} />
      <Floor kind="projects" seed={3} />
      <g transform="translate(20 556) scale(0.66)">
        <Raw />
      </g>
      <g transform="translate(54 574) scale(0.4)">
        <Raw />
      </g>
      {Array.from({ length: placed }, (_, i) => {
        const a = g.slot(i)
        return (
          <g key={i} transform={`translate(${a.x} ${a.y + 1}) scale(${a.s})`}>
            <Sculpt i={i} still />
          </g>
        )
      })}
    </>
  )
}
const ProjectsFront = ({ set, p, prints, pressed }) => {
  const a = fill(p, set.count)
  return (
    <>
      <Figure {...a.fig} prints={prints} pressed={pressed} {...pressed} />
      {a.piece && (
        <g transform={`translate(${a.piece.x} ${a.piece.y}) rotate(${a.piece.turn || 0}) scale(${a.piece.s} ${a.piece.s * (a.piece.flat || 1)})`}>{a.piece.raw ? <Raw /> : <Sculpt i={a.which} />}</g>
      )}
    </>
  )
}

/* ---- 4. the rack ---- */
const SkillsBack = ({ set, out }) => {
  const g = rack(set.count)
  return (
    <>
      <Cloud x={500} y={130} s={0.9} />
      <Cloud x={820} y={210} s={1.1} />
      <Bushes fill="var(--green)" list={[[-160, 474, 240, 110], [780, 474, 230, 84], [1030, 476, 280, 120]]} />
      <Floor kind="skills" seed={4} />
      <Lump still kind="m">
        <path d={slab(g.x + 14, g.y - 6, 26, 162, 10, 1)} fill="var(--red)" />
        <path d={slab(g.x + g.w - 40, g.y - 6, 26, 162, 10, 5)} fill="var(--red)" />
      </Lump>
      {Array.from({ length: set.count }, (_, i) =>
        i === out ? null : (
          <g key={i} transform={`translate(${g.slot(i)} ${g.y}) rotate(${((i * 5) % 7) - 3}) scale(${g.s})`}>
            <Tool i={i} still />
          </g>
        )
      )}
      <Lump still kind="m">
        <path d={slab(g.x, g.y - 6, g.w, 44, 15, 3)} fill="var(--red)" />
        <Thumb x={g.x + g.w - 24} y={g.y + 16} r={15} turn={80} />
        <Thumb x={g.x + 26} y={g.y + 17} r={14} turn={100} />
      </Lump>
    </>
  )
}
const SkillsFront = ({ set, p, prints, pressed, flip }) => {
  const a = pick(p, set.count, set.cards.length)
  const label = set.labels[a.out] || ''
  const short = [...label].length > 20 ? `${[...label].slice(0, 19).join('').trim()}…` : label
  const half = (wide(short) * 24) / 2 + 12
  return (
    <>
      <Figure
        {...a.fig}
        prints={prints}
        pressed={pressed}
        {...pressed}
      />
      {a.tool && (
        <g transform={`translate(${a.tool.x} ${a.tool.y}) rotate(${a.tool.turn}) scale(1.06)`}>
          <Tool i={a.out} />
        </g>
      )}
      {a.tool?.tag && (
        <>
          <path d={`M${a.tool.x + 10} ${a.tool.y - 82}Q${a.tool.x + 26} ${a.tool.y - 100} ${a.tool.x + 34} ${a.tool.y - 122}`} stroke="var(--ink)" strokeWidth="1.8" fill="none" />
          <Tag x={Math.max(a.tool.x + 10, half + 20)} y={a.tool.y - 138} text={short} size={24} flip={flip} turn={a.tool.turn / 3} pad={12} />
        </>
      )}
      {a.tool && (
        <Lump kind="s">
          <ellipse cx={a.tool.x} cy={a.tool.y + 6} rx="14" ry="10" fill="var(--mitt)" opacity={a.tool.tag ? 1 : 0} />
        </Lump>
      )}
    </>
  )
}

/* ---- 5. the book ---- */
const EducationBack = ({ set }) => {
  const pile = Math.min(5, set.count)
  const tones = ['var(--green)', 'var(--red)', 'var(--blue)', 'var(--white)', 'var(--green)']
  return (
    <>
      <Sun x={420} y={150} r={46} />
      <Cloud x={510} y={194} s={0.7} />
      <Cloud x={840} y={140} s={1.1} />
      <Bushes fill={mix('blue', 60)} list={[[-170, 474, 260, 100], [130, 476, 180, 56], [770, 474, 280, 110], [1060, 476, 220, 80]]} />
      <Floor kind="education" seed={5} />
      {Array.from({ length: pile }, (_, i) => (
        <g key={i} transform={`translate(${562 + ((i * 7) % 11) - 5} ${552 - i * 47})`}>
          <Lump still kind="s">
            <path d={slab(-54, -34, 106, 30, 4, i)} fill="var(--white)" />
          </Lump>
          <Lump still kind="s">
            <path d="M-62-46L58-46C67-46 67-32 58-32L-44-32L-44-8L58-8C67-8 67 5 58 5L-62 5C-73 5-73-46-62-46Z" fill={tones[i]} />
          </Lump>
        </g>
      ))}
    </>
  )
}
const EducationFront = ({ p, prints, pressed }) => {
  const a = read(p)
  const w = 138 * a.wide
  const book = (
    <g transform="translate(0 -6)">
      {/* leaves standing above the covers, then a leaf on its way over, then the two boards */}
      <Lump kind="s">
        <path d={`M${-w + 9}-116Q${-w / 2}-134 0-116Q${w / 2}-134 ${w - 9}-116L${w - 9}-12L${-w + 9}-12Z`} fill="var(--white)" />
      </Lump>
      {a.leaf !== null && (
        <Lump kind="s">
          <path d={`M-3-112Q${a.leaf * 60}-172 ${a.leaf * 122}-${150 - Math.abs(a.leaf) * 22}L${a.leaf * 118}-60L3-60Z`} fill="var(--white)" />
        </Lump>
      )}
      <Lump kind="m">
        <path d={`M${-w}-100C${-w + 4}-108 ${-w + 14}-107 ${-w + 22}-107L-6-101L-6 5L${-w + 16} 0C${-w}-2 ${-w - 2}-8 ${-w}-20Z`} fill="var(--red)" />
        <path d={`M${w}-100C${w - 4}-108 ${w - 14}-107 ${w - 22}-107L6-101L6 5L${w - 16} 0C${w}-2 ${w + 2}-8 ${w}-20Z`} fill="var(--red)" />
        <Thumb x={-w * 0.55} y={-58} r={18} turn={30 + prints * 3} />
      </Lump>
      <Lump kind="s">
        <path d={coil([0, -104], [3, -50], [0, 6], 9, 9)} fill="var(--red)" />
        {a.wide > 0.7 && <ellipse cx={w * 0.5} cy="-56" rx="21" ry="20" fill="var(--yellow)" />}
      </Lump>
    </g>
  )
  return <Figure {...a.fig} held={book} prints={prints} pressed={pressed} {...pressed} />
}

/* ---- 6. the postbox ---- */
const ContactBack = () => (
  <>
    <Sun x={330} y={150} r={40} />
    <Cloud x={410} y={196} s={0.8} />
    <Cloud x={830} y={150} s={1.1} />
    <Bushes fill={mix('green', 80, 'dark')} list={[[-150, 474, 260, 96], [120, 476, 200, 66], [790, 474, 250, 110], [1050, 476, 260, 80]]} />
    <Floor kind="contact" seed={6} />
    <Lump still kind="m">
      <path d={slab(474, 420, 40, 128, 12, 2)} fill="var(--white)" />
      <path d="M444 556C442 536 470 530 494 532C520 530 548 536 546 556Z" fill="var(--blue)" />
    </Lump>
  </>
)
const ContactFront = ({ p, prints, pressed }) => {
  const a = post(p)
  const l = a.letter
  return (
    <>
      {/* the box belongs to the front: the letter goes in behind its near wall */}
      <Lump kind="s">
        <g transform={`rotate(${a.flag === 1 ? 0 : a.flag ? 46 : 92} 572 372)`}>
          <path d={slab(566, 296, 12, 82, 5, 1)} fill="var(--white)" />
          <path d="M574 296L612 304C618 312 616 322 608 326L574 330Z" fill="var(--blue)" />
        </g>
      </Lump>
      <Lump kind="m">
        <path d="M418 336C416 296 446 268 496 268C546 268 574 296 572 336L574 424C574 440 562 446 546 446L442 446C426 446 416 440 416 424Z" fill="var(--yellow)" />
        <Thumb x={540} y={416} r={19} turn={-40 + prints * 3} />
        <Thumb x={452} y={410} r={16} turn={36} />
      </Lump>
      <Lump kind="s">
        <path d={coil([420, 336], [496, 350], [571, 335], 8, 8)} fill="var(--red)" />
      </Lump>
      <rect x="444" y="364" width="98" height="18" rx="9" fill="#33180f" />
      <path d="M452 383.500H536" stroke="#fff" strokeOpacity="0.5" strokeWidth="2.500" strokeLinecap="round" />
      <Figure {...a.fig} prints={prints} pressed={pressed} {...pressed} />
      {l && (
        <g transform={`translate(${l.x} ${l.y}) rotate(${l.turn})`}>
          <g clipPath={l.cut ? `inset(0 ${100 - l.cut * 100}% 0 0)` : undefined} style={l.cut ? { clipPath: `inset(-6px ${Math.round(100 - l.cut * 100)}% -6px 0)` } : undefined}>
            <rect x="-33" y="-21" width="72" height="47" fill="#3a1f12" opacity="0.25" />
            <rect x="-36" y="-24" width="72" height="47" fill="var(--paper)" />
            <path d="M-36-24L0 4L36-24" fill="none" stroke="#b9a68c" strokeWidth="2" />
            <Lump kind="s">
              <ellipse cx="0" cy="2" rx="8.500" ry="8" fill="var(--red)" />
            </Lump>
          </g>
        </g>
      )}
    </>
  )
}

const BACK = { about: AboutBack, experience: ExperienceBack, projects: ProjectsBack, skills: SkillsBack, education: EducationBack, contact: ContactBack }
const FRONT = { about: AboutFront, experience: ExperienceFront, projects: ProjectsFront, skills: SkillsFront, education: EducationFront, contact: ContactFront }

// The back is only drawn again when one of its own pieces has moved.
export const Back = memo(function Back({ set, placed, out, flip }) {
  const B = BACK[set.kind]
  return <B set={set} placed={placed} out={out} flip={flip} />
})
export const backState = (set, p) =>
  set.kind === 'projects' ? { placed: fill(p, set.count).placed } : set.kind === 'skills' ? { out: pick(p, set.count, set.cards.length).out } : {}

export const Front = (props) => {
  const F = FRONT[props.set.kind]
  return <F {...props} />
}

// where the figure is, for the button that lies over it
export function whereabouts(set, p) {
  const n = set.steps?.length
  return { about: () => about(p), experience: () => climb(p, n, set.landing), projects: () => fill(p, set.count), skills: () => pick(p, set.count, set.cards.length), education: () => read(p), contact: () => post(p) }[set.kind]().fig
}

/* ---- the change of set: everything into one striped ball, and out again ---- */
export const ROLL = 9
// the set, squeezed: [across, up, turn, drop], or null while there is only the ball
const SQUEEZE = [[0.96, 0.74, -3, 20], [0.66, 0.6, -14, 10], [0.36, 0.42, -34, 0], null, null, null, null, [1.08, 0.42, 0, 60], [1.02, 0.86, 1, 14]]
const BALL = [null, [1.26, 0.66, 0], [1.18, 0.9, 24], [0.96, 1.05, 48], [1, 1, 72], [1.12, 0.88, 96], [1.7, 0.42, 112], null, null]
export function squeeze(k) {
  const q = SQUEEZE[k]
  if (!q) return null
  // squeezed towards a point low in the middle of the set
  return `translate(320 ${420 + q[3]}) rotate(${q[2]}) scale(${q[0]} ${q[1]}) translate(-320 -420)`
}
export const swapped = (k) => k >= 5 // from here on the next set is the one being pulled out

export function Ball({ k, prints }) {
  const b = BALL[k]
  if (!b) return null
  const [sx, sy, turn] = b
  const low = k === 6 ? 90 : k === 5 ? 20 : 0
  return (
    <g transform={`translate(320 ${400 + low})`}>
      <ellipse cx="14" cy={128 * sy + 4} rx={118 * sx} ry="17" fill="#3a1f12" opacity="0.34" filter="url(#csm-blur)" />
      <g transform={`scale(${sx} ${sy})`}>
        <Lump kind="l">
          <clipPath id="csm-round">
            <path d="M-132-6C-134-78-74-130-2-130C74-132 132-72 131 0C132 74 70 130 0 129C-74 130-130 72-132-6Z" />
          </clipPath>
          <g clipPath="url(#csm-round)">
            <g transform={`rotate(${turn})`}>
              <rect x="-190" y="-190" width="380" height="380" fill="var(--green)" />
              <path d="M-190-96C-100-150-40-60 40-104S150-120 190-86L190-40C120-80 60-30-20-56S-130-70-190-44Z" fill="var(--yellow)" />
              <path d="M-190-44C-120-80-90-40-20-56S120-80 190-40L190 14C120-20 60 34-10 6S-120-20-190 20Z" fill="var(--blue)" />
              <path d="M-190 60C-110 20-60 84 20 48S130 40 190 66L190 96C120 70 70 120 0 92S-130 66-190 104Z" fill="var(--red)" />
              <path d="M-190 104C-130 66-70 64 0 92S120 70 190 96L190 112C110 96 70 140 0 112S-120 96-190 126Z" fill="var(--white)" />
            </g>
          </g>
          <Thumb x={-46} y={-30} r={34} turn={-30 + prints * 2} />
          <Thumb x={50} y={44} r={30} turn={40 - prints * 2} />
        </Lump>
      </g>
    </g>
  )
}
