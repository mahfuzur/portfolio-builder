// One large line drawing for each tile. Together they are the furniture of one living room:
// every drawing stands on the bottom edge of its box, and the tiles draw the floor under it.
// Strokes marked `lamp` take the accent colour, one per drawing.
import s from './living-room.module.css'

const DRAWINGS = {
  // an armchair
  about: (
    <>
      <path d="M52 124V64q0-24 24-24h48q24 0 24 24v60" />
      <path d="M52 122v-8q0-15-14-15t-14 15v56h152v-56q0-15-14-15t-14 15v8" />
      <path d="M40 170l-5 30M160 170l5 30" />
      <path d="M84 40v38M116 40v38" />
      <rect className={s.lamp} x="52" y="122" width="96" height="26" rx="9" />
    </>
  ),
  // a longcase clock
  experience: (
    <>
      <path d="M64 76V36Q100 0 136 36v40" />
      <path d="M57 76h86" />
      <circle cx="100" cy="46" r="21" />
      <path d="M71 76v76h58V76" />
      <rect x="82" y="88" width="36" height="54" rx="4" />
      <path d="M100 88v32" />
      <circle cx="100" cy="126" r="6" />
      <path d="M62 152h76v40H62zM69 192v8M131 192v8" />
      <path className={s.lamp} d="M100 33v13l9 6" />
    </>
  ),
  // pictures on the wall
  projects: (
    <>
      <path d="M40 48l20-18 20 18" />
      <rect x="20" y="48" width="80" height="100" rx="3" />
      <path d="M32 116q14-22 28-8t28-10v38H32z" />
      <path d="M32 98V60h56v38" />
      <rect x="116" y="38" width="66" height="50" rx="3" />
      <path d="M127 77a22 22 0 0 1 44 0M137 77a12 12 0 0 1 24 0" />
      <rect x="116" y="106" width="48" height="48" rx="3" />
      <circle className={s.lamp} cx="140" cy="130" r="13" />
      <circle className={s.lamp} cx="70" cy="77" r="7" />
    </>
  ),
  // a chest of drawers with one drawer pulled out, and a plant on it
  skills: (
    <>
      <path d="M32 98h136" />
      <path d="M38 98v28M162 98v28M38 156v34h124v-34M50 190v10M150 190v10" />
      <path d="M38 126h124" />
      <path d="M90 112h20M90 173h20" />
      <path d="M112 98l-5-24h34l-5 24z" />
      <path d="M124 74q-2-26-22-32-2 22 22 32zM124 74q2-30 26-36 2 26-26 36zM124 74q-8-28 4-50 12 22-4 50z" />
      <path className={s.lamp} d="M31 128h138v28H31zM86 142h28" />
    </>
  ),
  // a stack of books on a stool, under a reading lamp
  education: (
    <>
      <path d="M34 142h104M44 142l-8 58M128 142l8 58M40 172h92" />
      <rect x="48" y="122" width="76" height="20" rx="2" />
      <rect x="58" y="86" width="60" height="16" rx="2" />
      <path d="M60 122v20M68 86v16" />
      <path d="M154 200h34M171 200V44q0-24-24-24h-24q-24 0-24 12" />
      <path d="M76 56q2-24 23-24t23 24z" />
      <path className={s.lamp} d="M54 102h62v20H54zM104 102v20" />
    </>
  ),
  // a telephone
  contact: (
    <>
      <path d="M46 200l14-62q4-18 22-18h36q18 0 22 18l14 62z" />
      <path d="M36 116q-10-2-10-16 0-44 74-44t74 44q0 14-10 16l-22 4q-8 0-8-10V98H66v12q0 10-8 10z" />
      <circle className={s.lamp} cx="100" cy="160" r="21" />
      <circle cx="100" cy="160" r="6" />
    </>
  ),
}

export function Glyph({ name }) {
  return (
    <svg className={s.drawing} viewBox="14 6 172 194" preserveAspectRatio="xMidYMax meet" aria-hidden="true">
      {DRAWINGS[name]}
    </svg>
  )
}

// A small number from a text, always the same one for the same text.
function hash(text) {
  let h = 2166136261
  for (const c of text) h = Math.imul(h ^ c.codePointAt(0), 16777619)
  h = Math.imul(h ^ (h >>> 15), 2246822507)
  return (h ^ (h >>> 13)) >>> 0
}

// One quarter of a woven pattern is four cells; each holds one of these. The other three quarters are its mirror images.
const STITCHES = [
  'M24 0A24 24 0 0 1 0 24',
  'M24 0A24 24 0 0 0 0 24M24 12A12 12 0 0 0 12 24',
  'M0 24L24 0',
  'M0 24L24 0M0 12L12 0M12 24L24 12',
  'M12 5a7 7 0 1 0 .01 0',
  'M12 0V24M0 12H24',
  'M24 0A24 24 0 0 1 0 24M12 0A12 12 0 0 1 0 12',
]
const CELLS = [[0, 0], [24, 0], [0, 24], [24, 24]]
const QUARTERS = ['', 'matrix(-1 0 0 1 0 0)', 'matrix(1 0 0 -1 0 0)', 'matrix(-1 0 0 -1 0 0)']

// The emblem of a project: a framed pattern made from its own words.
export function Emblem({ seed }) {
  let n = hash(seed)
  const picks = CELLS.map(() => {
    const k = n % STITCHES.length
    n = Math.floor(n / STITCHES.length)
    return k
  })
  const bright = n % 4
  return (
    <svg className={s.drawing} viewBox="-64 -64 128 128" aria-hidden="true">
      <rect x="-61" y="-61" width="122" height="122" rx="5" />
      {QUARTERS.map((turn, q) => (
        <g key={q} transform={turn || undefined}>
          {CELLS.map(([x, y], i) => (
            <path key={i} className={i === bright ? s.lamp : undefined} transform={`translate(${x} ${y})`} d={STITCHES[picks[i]]} />
          ))}
        </g>
      ))}
    </svg>
  )
}

// The marks of the hint line. Pad buttons are told apart by their place on the pad and nothing else.
const SPOTS = { south: [16, 26], east: [26, 16], north: [16, 6], west: [6, 16] }
export function PadMark({ button }) {
  if (button === 'stick')
    return (
      <svg className={s.mark} viewBox="0 0 32 32" aria-hidden="true">
        <circle cx="16" cy="16" r="13" />
        <circle className={s.solid} cx="16" cy="16" r="6" />
      </svg>
    )
  if (button === 'menu')
    return (
      <svg className={s.mark} viewBox="0 0 32 32" aria-hidden="true">
        <path d="M6 9h20M6 16h20M6 23h20" />
      </svg>
    )
  return (
    <svg className={s.mark} viewBox="0 0 32 32" aria-hidden="true">
      {Object.entries(SPOTS).map(([k, [x, y]]) => (
        <circle key={k} className={k === button ? s.solid : undefined} cx={x} cy={y} r={k === button ? 5.5 : 3.5} />
      ))}
    </svg>
  )
}

const POINTS = { up: 'M16 25V7M9 14l7-7 7 7', down: 'M16 7v18M9 18l7 7 7-7', left: 'M25 16H7M14 9l-7 7 7 7', right: 'M7 16h18M18 9l7 7-7 7' }
export const Key = ({ name }) => <kbd>{POINTS[name] ? <svg className={s.keyMark} viewBox="0 0 32 32"><path d={POINTS[name]} /></svg> : name}</kbd>

export function Arrow({ to }) {
  return (
    <svg className={`${s.mark} ${s.arrow}`} data-to={to} viewBox="0 0 32 32" aria-hidden="true">
      <path d="M20 6L10 16l10 10" />
    </svg>
  )
}
