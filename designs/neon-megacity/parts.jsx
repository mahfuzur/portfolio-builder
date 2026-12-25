// The pieces the tower is built from: tube lettering, sign shapes, and the drawings bolted to the wall.
import { isJoined, isRtl } from './model'
import s from './neon-megacity.module.css'

export const cx = (...names) => names.filter(Boolean).join(' ')
export const dirOf = (text) => (isRtl(text) ? 'rtl' : 'ltr')

// Glass-tube lettering. Read out as one piece of text; drawn letter by letter, so that one letter can stutter
// while the others catch. Scripts whose letters join are lit word by word instead.
export function Tube({ words, ink = 0, breaks, className }) {
  const text = words.map((w) => w.text + (w.space === false ? '' : ' ')).join('').trim()
  const whole = isJoined(text)
  const total = whole ? words.length : [...text.replace(/\s/g, '')].length
  const stutter = Math.floor(total * 0.62)
  let i = 0
  return (
    <>
      <span className={s.sr}>{text}</span>
      <span className={cx(s.tube, className)} data-ink={ink} dir={dirOf(text)} aria-hidden="true">
        {words.map((w, k) => (
          <span key={k} className={s.word}>
            {breaks?.broad.includes(k) && <br className={s.brBroad} />}
            {breaks?.narrow.includes(k) && <br className={s.brNarrow} />}
            <span className={s.letters}>
              {(whole ? [w.text] : [...w.text]).map((ch, j) => {
                const at = i++
                return (
                  <span key={j} className={s.ch} data-ch={ch} data-stutter={at === stutter && total > 2 ? '' : undefined} style={{ '--i': at }}>
                    {ch}
                  </span>
                )
              })}
            </span>
            {w.space === false ? '' : ' '}
          </span>
        ))}
      </span>
    </>
  )
}
export const wordsOf = (text) => text.split(/\s+/).map((t) => ({ text: t }))

// The same words upside down in the wet ledge under a sign.
export const Mirror = ({ words, ink, breaks, className }) => (
  <span className={cx(s.mirror, className)} data-ink={ink} dir={dirOf(words.map((w) => w.text).join(' '))} aria-hidden="true">
    {words.map((w, k) => (
      <span key={k}>
        {breaks?.broad.includes(k) && <br className={s.brBroad} />}
        {breaks?.narrow.includes(k) && <br className={s.brNarrow} />}
        {w.text}
        {w.space === false ? '' : ' '}
      </span>
    ))}
  </span>
)

// ---------- shopfront signs: each project gets the next shape ----------
const SHAPES = [
  { d: 'M50 4H250A46 46 0 0 1 250 96H50A46 46 0 0 1 50 4Z', pad: 'round' },
  { d: 'M4 4H296V96H4Z', pad: 'square', bulbs: true },
  { d: 'M4 14H238V4L296 50L238 96V86H4Z', pad: 'arrow' },
  { d: 'M30 4H270L296 50L270 96H30L4 50Z', pad: 'round' },
  { d: 'M4 4H296V32A14 18 0 0 0 296 68V96H4V68A14 18 0 0 0 4 32Z', pad: 'round' },
  { d: 'M34 4H266V22H296V78H266V96H34V78H4V22H34Z', pad: 'round' },
  { d: 'M34 4H296L266 96H4Z', pad: 'round' },
  { d: 'M4 96V44C70 -9 230 -9 296 44V96Z', pad: 'arch' },
  { d: 'M4 4H296L274 50L296 96H4Z', pad: 'arrow' },
  { d: 'M4 4H296V70L150 97L4 70Z', pad: 'shield' },
]
// a long name needs corners it can reach into
const CALM = [1, 4, 5]

export function shapeFor(i, name) {
  return name.length > 34 ? CALM[i % CALM.length] : i % SHAPES.length
}

export function ShopSign({ shape }) {
  const { d, bulbs } = SHAPES[shape]
  return (
    <svg className={s.shape} viewBox="0 0 300 100" preserveAspectRatio="none" aria-hidden="true">
      <path d={d} className={s.shapeBack} />
      <path d={d} className={s.shapeGlow} />
      <path d={d} className={s.shapeCore} />
      {bulbs && <path d="M13 14H287V86H13Z" className={s.bulbs} />}
    </svg>
  )
}
export const padOf = (shape) => SHAPES[shape].pad

// ---------- drawings ----------

// Steelwork behind the name.
export const Scaffold = () => (
  <svg className={s.scaffold} aria-hidden="true">
    <defs>
      <pattern id="nm-lattice" width="64" height="44" patternUnits="userSpaceOnUse">
        <path d="M0 1H64M0 43H64M0 0L32 44L64 0M1 0V44" fill="none" stroke="#31244f" strokeWidth="2.5" />
      </pattern>
      <pattern id="nm-legs" width="256" height="400" patternUnits="userSpaceOnUse">
        <path d="M8 0V400M22 0V400M8 20L22 60M22 60L8 100M8 100L22 140M22 140L8 180M8 180L22 220M22 220L8 260M8 260L22 300M22 300L8 340M8 340L22 380" fill="none" stroke="#2a1f45" strokeWidth="3" />
      </pattern>
    </defs>
    <rect width="100%" height="100%" fill="url(#nm-legs)" />
    <rect className={s.latticeTop} width="100%" height="44" fill="url(#nm-lattice)" />
  </svg>
)

// What stands on a roof: tanks, vents, masts.
export const RoofGear = () => (
  <svg className={s.gear} viewBox="0 0 360 170" aria-hidden="true">
    <g fill="#120b26" stroke="#3a2b62" strokeWidth="1.5">
      <path d="M60 170V112H132V170Z" />
      <path d="M50 112C50 94 142 94 142 112V46C142 34 50 34 50 46Z" />
      <path d="M50 66H142M50 90H142" fill="none" />
      <path d="M172 170V126H236V170ZM180 136H228M180 146H228M180 156H228" />
      <path d="M262 170V92H270V170ZM300 170V22H305V170Z" />
      <path d="M284 60H322M288 76H318M292 92H314" fill="none" strokeWidth="3" />
      <path d="M246 92C246 74 288 74 288 92Z" />
    </g>
    <circle cx="302.500" cy="18" r="4" className={s.beacon} />
  </svg>
)

// The bridge that leaves the tower at the level of the jobs.
export const Skybridge = () => (
  <svg className={s.bridge} aria-hidden="true">
    <defs>
      <linearGradient id="nm-cabin" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#fff3cc" />
        <stop offset="0.4" stopColor="#ffc94a" />
        <stop offset="1" stopColor="#7a3d2b" />
      </linearGradient>
      <pattern id="nm-bridge" width="96" height="150" patternUnits="userSpaceOnUse">
        <rect y="8" width="96" height="112" fill="#0d0820" />
        <rect y="36" width="96" height="50" fill="url(#nm-cabin)" />
        <path d="M0 36H3V86H0ZM32 36H34V86H32ZM64 36H66V86H64Z" fill="#160e2a" />
        <path d="M0 96L48 118L96 96" fill="none" stroke="#46336f" strokeWidth="3" />
        <path d="M0 9H96M0 34H96M0 88H96M0 120H96" stroke="#59428c" strokeWidth="2.500" />
      </pattern>
      <pattern id="nm-drip" width="96" height="30" patternUnits="userSpaceOnUse">
        <path d="M12 0V14M40 0V7M71 0V20" stroke="#8fd8ff" strokeOpacity="0.3" strokeWidth="1.500" />
      </pattern>
    </defs>
    <rect width="100%" height="122" fill="url(#nm-bridge)" />
    <rect y="121" width="100%" height="26" fill="url(#nm-drip)" transform="translate(0 0)" />
  </svg>
)

// Cables slung from the wall across the gap; they hang nearer than the city and move by themselves.
export const Cables = ({ kind }) => (
  <svg className={s.cables} viewBox="0 0 400 260" preserveAspectRatio="none" data-cable="" aria-hidden="true">
    {[
      ['M0 20C120 120 260 130 400 40', 'M0 34C140 170 280 150 400 60', 'M0 150C130 190 300 170 400 90'],
      ['M0 70C100 110 260 160 400 10', 'M0 60C140 60 300 220 400 200'],
      ['M0 10C160 90 240 110 400 100', 'M0 120C120 240 280 240 400 130', 'M0 128C120 256 290 250 400 144'],
    ][kind % 3].map((d, i) => (
      <path key={i} d={d} className={s.cable} />
    ))}
  </svg>
)

// A cloth awning: stripes, and a scalloped edge.
export const Awning = ({ id }) => (
  <svg className={s.awning} aria-hidden="true">
    <defs>
      <pattern id={id} width="68" height="74" patternUnits="userSpaceOnUse">
        <path d="M0 0H34V58A17 14 0 0 1 0 58Z" fill="var(--c)" opacity="0.72" />
        <path d="M34 0H68V58A17 14 0 0 1 34 58Z" fill="#1c1236" />
        <path d="M0 58A17 14 0 0 0 34 58A17 14 0 0 0 68 58" fill="none" stroke="var(--hot)" strokeOpacity="0.55" strokeWidth="1.500" />
      </pattern>
      <linearGradient id={`${id}-shade`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#0a0714" stopOpacity="0.86" />
        <stop offset="0.8" stopColor="#0a0714" stopOpacity="0.12" />
      </linearGradient>
    </defs>
    <rect width="100%" height="74" fill={`url(#${id})`} />
    <rect width="100%" height="58" fill={`url(#${id}-shade)`} />
  </svg>
)

// Three old doors, taken in turn.
const DOORS = [
  <g key="a">
    <path d="M14 236V70A66 58 0 0 1 146 70V236Z" fill="#23163f" />
    <path d="M26 236V74A54 46 0 0 1 134 74V236Z" fill="#1b2a4a" />
    <path d="M34 82A46 38 0 0 1 126 82ZM80 82V46M80 82L52 52M80 82L108 52" fill="#ffd31933" />
    <path d="M38 98H74V152H38ZM86 98H122V152H86ZM38 164H74V222H38ZM86 164H122V222H86Z" fill="#16223d" />
    <circle cx="80" cy="160" r="4" fill="#ffd319" stroke="none" />
  </g>,
  <g key="b">
    <path d="M10 236V22H150V236Z" fill="#23163f" />
    <path d="M22 236V66H78V236ZM82 236V66H138V236Z" fill="#3b2360" />
    <path d="M22 34H138V56H22ZM60 34V56M99 34V56" fill="#ffd3192e" />
    <path d="M32 78H68V146H32ZM92 78H128V146H92ZM32 160H68V222H32ZM92 160H128V222H92Z" fill="#2c1a4a" />
    <path d="M72 142V166M88 142V166" stroke="#ffd319" strokeWidth="3" />
  </g>,
  <g key="c">
    <path d="M16 236V26H144V236Z" fill="#23163f" />
    <path d="M28 236V38H132V236Z" fill="#4a1c3f" />
    <path d="M49 38V236M70 38V236M91 38V236M112 38V236" fill="none" />
    <circle cx="80" cy="92" r="24" fill="#ffd31933" />
    <path d="M80 68V116M56 92H104" fill="none" />
    <path d="M28 176H132V188H28Z" fill="#33122c" />
    <circle cx="120" cy="150" r="4" fill="#ffd319" stroke="none" />
  </g>,
]
export const Door = ({ i }) => (
  <svg className={s.door} viewBox="0 0 160 250" aria-hidden="true">
    <g stroke="#6a4fa6" strokeWidth="1.500" strokeLinejoin="round">
      {DOORS[i % DOORS.length]}
      <path d="M0 236H160V250H0Z" fill="#1a1131" />
    </g>
  </svg>
)

// The telephone in the call box.
export const Telephone = () => (
  <svg viewBox="0 0 104 230" aria-hidden="true">
    <g fill="none" stroke="#0a0714" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round">
      <rect x="6" y="6" width="92" height="168" rx="8" fill="#0a0714" fillOpacity="0.1" />
      <path d="M52 22H86V40H52Z" fill="#0a0714" />
      <path d="M18 30C18 18 40 18 40 30V48C40 52 34 52 34 56V104C34 108 40 108 40 112V130C40 142 18 142 18 130Z" fill="#0a0714" />
      <path d="M54 118H84" />
      <path d="M58 132H80V160H58Z" />
      <path d="M29 139C29 190 70 172 64 200C61 216 82 222 90 208" strokeWidth="4" strokeDasharray="1 5.500" />
    </g>
    <g fill="#0a0714">
      {[0, 1, 2, 3].flatMap((y) => [0, 1, 2].map((x) => <rect key={`${x}${y}`} x={53 + x * 12} y={52 + y * 14} width="9" height="10" rx="2" />))}
    </g>
  </svg>
)

// Wears holes in painted letters. Used once per page.
export const Worn = () => (
  <svg className={s.defs} aria-hidden="true">
    <filter id="nm-worn" x="0" y="0" width="100%" height="100%">
      <feTurbulence type="fractalNoise" baseFrequency="0.16 0.3" numOctaves="3" seed="12" result="n" />
      <feColorMatrix in="n" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 -11 0 0 7.9" result="holes" />
      <feComposite in="SourceGraphic" in2="holes" operator="in" />
    </filter>
  </svg>
)

// The city before the graphics are ready, or without them: flat silhouettes and lit windows.
const TOWERS = [
  [0, 330, 90], [84, 250, 70], [150, 380, 110], [250, 210, 60], [306, 300, 120], [420, 180, 84], [500, 340, 100], [596, 270, 70],
  [660, 150, 92], [748, 310, 84], [828, 230, 110], [934, 120, 76], [1006, 280, 120], [1122, 200, 88], [1206, 330, 100], [1300, 240, 110],
]
export const Backdrop = () => (
  <svg className={s.backdrop} viewBox="0 0 1400 900" preserveAspectRatio="xMidYMin slice" aria-hidden="true">
    <defs>
      <linearGradient id="nm-sky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#0a0714" />
        <stop offset="0.55" stopColor="#3b2566" />
        <stop offset="1" stopColor="#5a2a63" />
      </linearGradient>
      <pattern id="nm-windows" width="42" height="56" patternUnits="userSpaceOnUse">
        <path d="M6 6h5v7h-5zM20 6h5v7h-5zM34 20h5v7h-5zM6 34h5v7h-5zM20 48h5v7h-5z" fill="#e6f7ff" opacity="0.45" />
        <path d="M20 20h5v7h-5zM34 48h5v7h-5z" fill="#ffd319" opacity="0.45" />
      </pattern>
    </defs>
    <rect width="1400" height="900" fill="url(#nm-sky)" />
    {TOWERS.map(([x, y, w], i) => (
      <g key={i}>
        <rect x={x} y={y} width={w} height="800" fill={i % 2 ? '#241845' : '#190f33'} />
        <rect x={x} y={y + 10} width={w} height="800" fill="url(#nm-windows)" />
      </g>
    ))}
  </svg>
)
