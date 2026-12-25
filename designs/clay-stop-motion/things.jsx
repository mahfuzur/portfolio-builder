// Small things made of clay: eight sculptures for the shelf and seven tools for the rack.
// They stand for nothing in particular: the first project gets the first one, and so on.
import { Lump, Thumb, coil } from './Clay'

const C = { blue: 'var(--blue)', red: 'var(--red)', yellow: 'var(--yellow)', green: 'var(--green)', white: 'var(--white)' }

const dots = (list, fill, r = 4.5) => list.map(([x, y], i) => <ellipse key={i} cx={x} cy={y} rx={r} ry={r * 0.9} fill={fill} />)

// each stands on 0,0 and is about 84 wide and 86 high
const SCULPTS = [
  // a pot
  ({ L }) => (
    <>
      <L kind="m">
        <path d="M-18-74C-14-60-38-52-38-28C-38-6-22 0 0 0S38-6 38-28C38-52 14-60 18-74Z" fill={C.blue} />
        <Thumb x={-14} y={-26} r={13} turn={-20} />
      </L>
      <L kind="s">
        <path d={coil([-20, -77], [0, -70], [20, -78], 7, 7)} fill={C.yellow} />
        <path d={coil([-36, -38], [0, -26], [36, -40], 4.5, 4.5)} fill={C.red} />
      </L>
    </>
  ),
  // a tree
  ({ L }) => (
    <>
      <L kind="s">
        <path d="M-9 0L-7-34L8-34L11 0Z" fill={C.red} />
      </L>
      <L kind="m">
        <path d="M-34-34C-46-52-26-60-28-66C-28-86-8-92 4-86C20-92 34-76 28-62C44-54 40-32 24-30C8-24-20-24-34-34Z" fill={C.green} />
        {dots([[-14, -50], [12, -66], [18, -44], [-6, -74]], C.yellow)}
      </L>
    </>
  ),
  // an arch
  ({ L }) => (
    <>
      <L kind="s">
        <path d="M-42 0L-42-40C-42-88 42-88 42-40L42 0L22 0L22-38C22-58-22-58-22-38L-22 0Z" fill={C.red} />
      </L>
      <L kind="s">
        <path d="M-22 0L-22-38C-22-60 22-60 22-38L22 0L9 0L9-34C9-44-9-44-9-34L-9 0Z" fill={C.yellow} />
      </L>
    </>
  ),
  // a boat
  ({ L }) => (
    <>
      <L kind="s">
        <path d="M-3-20L-3-86L4-86L4-20Z" fill={C.white} />
        <path d="M7-82C30-66 38-46 38-32L7-30Z" fill={C.red} />
        <path d="M-8-74C-24-60-32-46-32-34L-8-32Z" fill={C.white} />
      </L>
      <L kind="m">
        <path d="M-44-28L44-28C42-8 30 0 0 0S-40-8-44-28Z" fill={C.blue} />
      </L>
    </>
  ),
  // a star on a foot
  ({ L }) => (
    <>
      <L kind="s">
        <path d="M-26 0C-28-14-10-18-6-30L6-30C10-18 28-14 26 0Z" fill={C.blue} />
      </L>
      <L kind="s">
        <path d="M0-92C5-92 11-72 14-68C20-66 40-68 40-62C41-56 25-46 23-41C22-35 31-18 26-15C21-12 6-25 0-25S-21-12-26-15C-31-18-22-35-23-41C-25-46-41-56-40-62C-40-68-20-66-14-68C-11-72-5-92 0-92Z" fill={C.yellow} />
        <Thumb x={0} y={-52} r={10} turn={20} />
      </L>
    </>
  ),
  // a coil wound into a shell
  ({ L }) => (
    <>
      <L kind="s">
        <path d="M-42 0C-44-12-26-14-10-13L36-13C46-12 46 0 38 0Z" fill={C.green} />
      </L>
      <L kind="m">
        <ellipse cx="0" cy="-46" rx="37" ry="36" fill={C.red} />
        <path d="M30-46C30-20-26-18-26-48C-26-74 16-74 16-48C16-32-10-32-10-48C-10-56 2-57 3-49" fill="none" stroke="#2b1208" strokeOpacity="0.42" strokeWidth="4.5" strokeLinecap="round" />
        <path d="M31.500-44C31.500-18-24.500-16-24.500-46" fill="none" stroke="#fff" strokeOpacity="0.28" strokeWidth="2" strokeLinecap="round" />
      </L>
    </>
  ),
  // four patties, one on another
  ({ L }) => (
    <>
      <L kind="s">
        <rect x="-40" y="-22" width="80" height="23" rx="11" fill={C.blue} />
      </L>
      <L kind="s">
        <rect x="-32" y="-43" width="68" height="23" rx="11" fill={C.yellow} />
      </L>
      <L kind="s">
        <rect x="-28" y="-64" width="54" height="23" rx="11" fill={C.green} />
      </L>
      <L kind="s">
        <rect x="-17" y="-86" width="40" height="24" rx="12" fill={C.red} />
      </L>
    </>
  ),
  // a mug
  ({ L }) => (
    <>
      <L kind="s">
        <path fillRule="evenodd" d="M22-58C50-62 52-14 22-18ZM26-47L26-29C36-28 36-48 26-47Z" fill={C.green} />
      </L>
      <L kind="m">
        <path d="M-32-72L28-72C30-40 29-16 25-3C18 2-22 2-29-3C-33-20-34-44-32-72Z" fill={C.yellow} />
        <Thumb x={-8} y={-34} r={14} turn={-14} />
      </L>
      <L kind="s">
        <path d={coil([-30, -72], [0, -66], [27, -73], 5.5, 5.5)} fill={C.red} />
      </L>
    </>
  ),
]

export function Sculpt({ i, still }) {
  const S = SCULPTS[i % SCULPTS.length]
  return <S L={still ? Still : Lump} />
}
const Still = (props) => <Lump still {...props} />

// a piece not made yet: a ball of leftovers
export const Raw = () => (
  <Lump kind="m">
    <path d="M-38-34C-40-60-18-72 4-70C30-70 42-52 39-32C36-8 20 0-2 0C-24 0-36-12-38-34Z" fill={C.yellow} />
    <path d="M-39-40C-20-52 16-28 40-44L39-26C18-14-18-34-37-22Z" fill={C.blue} />
    <path d="M-20-64C0-58 18-66 30-58L22-65C8-72-10-71-20-64Z" fill={C.red} />
  </Lump>
)

// each tool is held at 0,0: the working end is above, the handle below
const grip = (fill, w = 10) => <path d={`M${-w}-4C${-w - 2} 26 ${-w - 1} 58 ${-w + 2} 72C${-w + 5} 82 ${w - 5} 82 ${w - 2} 72C${w + 1} 58 ${w + 2} 26 ${w}-4Z`} fill={fill} />
const TOOLS = [
  // a roller
  ({ L }) => (
    <>
      <L kind="s">
        {grip(C.red, 8)}
        <rect x="-6" y="-100" width="12" height="20" rx="6" fill={C.red} />
      </L>
      <L kind="s">
        <rect x="-17" y="-88" width="34" height="80" rx="13" fill={C.yellow} />
      </L>
    </>
  ),
  // a wooden knife
  ({ L }) => (
    <>
      <L kind="s">{grip(C.blue)}</L>
      <L kind="s">
        <path d="M-9-2L-12-60C-12-84 2-98 12-100C15-70 13-30 9-2Z" fill={C.white} />
      </L>
    </>
  ),
  // a loop
  ({ L }) => (
    <>
      <L kind="s">{grip(C.green)}</L>
      <L kind="s">
        <path fillRule="evenodd" d="M-5-2L-6-24C-30-40-28-96 0-98C28-96 30-40 6-24L5-2ZM0-35C16-44 17-84 0-86C-17-84-16-44 0-35Z" fill={C.white} />
      </L>
    </>
  ),
  // a brush
  ({ L }) => (
    <>
      <L kind="s">{grip(C.yellow, 9)}</L>
      <L kind="s">
        <path d="M-15-40C-22-66-8-78 3-102C12-82 22-66 15-40Z" fill={C.red} />
        <path d="M-10-2L-15-44L15-44L10-2Z" fill={C.white} />
      </L>
    </>
  ),
  // a mallet
  ({ L }) => (
    <>
      <L kind="s">
        {grip(C.white, 8)}
        <rect x="-6" y="-60" width="12" height="62" rx="4" fill={C.white} />
      </L>
      <L kind="s">
        <rect x="-29" y="-98" width="58" height="44" rx="14" fill={C.green} />
      </L>
    </>
  ),
  // a needle
  ({ L }) => (
    <>
      <L kind="s">{grip(C.red, 9)}</L>
      <L kind="s">
        <path d="M-5-10L-1.500-102L2.500-102L6-10Z" fill={C.white} />
        <ellipse cx="0" cy="-12" rx="13" ry="12" fill={C.yellow} />
      </L>
    </>
  ),
  // a comb for scoring lines
  ({ L }) => (
    <>
      <L kind="s">{grip(C.green)}</L>
      <L kind="s">
        <path d="M-7-2L-24-50L-24-96L-15-96L-14-66L-9-66L-8-96L0-96L1-66L6-66L7-96L15-96L16-66L20-66L21-94L27-94L25-50L8-2Z" fill={C.blue} />
      </L>
    </>
  ),
]
export function Tool({ i, still }) {
  const T = TOOLS[i % TOOLS.length]
  return <T L={still ? Still : Lump} />
}
