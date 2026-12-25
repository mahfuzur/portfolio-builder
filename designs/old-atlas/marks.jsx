// The chart's drawings: rose, ship, whale, lights, towns, the cartouche frame, the pointing hand and
// the symbols of the key. All are line drawings in the ink colour with flat washes under them.
import { memo } from 'react'
import { f1, TAU } from './geo'

const ink = 'var(--ink)'
const paper = 'var(--paper)'
const red = 'var(--route)'
const green = 'var(--border)'
const sea = 'var(--sea)'
const land = 'var(--land)'
const pen = { fill: 'none', stroke: ink, strokeLinecap: 'round', strokeLinejoin: 'round' }

const pt = (a, r) => `${f1(Math.sin(a) * r)} ${f1(-Math.cos(a) * r)}`

// ---- the compass rose, drawn at radius 100 ----
export const Rose = memo(function Rose() {
  const ray = (i, n, long, base) => {
    const a = (i / n) * TAU
    const w = TAU / n / 2
    return { light: `M0 0L${pt(a - w, base)}L${pt(a, long)}Z`, dark: `M0 0L${pt(a + w, base)}L${pt(a, long)}Z` }
  }
  let ticks = ''
  for (let i = 0; i < 128; i++) ticks += `M${pt((i / 128) * TAU, 79)}L${pt((i / 128) * TAU, i % 4 ? 82 : 85)}`
  let shade = ''
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * TAU
    for (let k = 1; k < 9; k++) {
      const t = k / 9
      const x = Math.sin(a) * 96 * t
      const y = -Math.cos(a) * 96 * t
      const w = (1 - t) * 15
      shade += `M${f1(x)} ${f1(y)}l${f1(Math.cos(a) * w)} ${f1(Math.sin(a) * w)}`
    }
  }
  return (
    <g>
      <circle r="88" fill={paper} />
      <circle r="88" fill={land} opacity=".45" />
      <circle r="66" fill={sea} opacity=".7" />
      <g {...pen} strokeWidth=".9">
        <circle r="88" strokeWidth="1.6" />
        <circle r="85.5" />
        <circle r="78.5" />
        <circle r="66" strokeWidth="1.3" />
        <circle r="63.5" strokeWidth=".6" />
        <path d={ticks} strokeWidth=".7" />
      </g>
      {[...Array(16).keys()].map((i) => {
        const r = ray(i + 0.5, 16, 72, 20)
        return (
          <g key={i} stroke={ink} strokeWidth=".6" strokeLinejoin="round">
            <path d={r.light} fill={paper} />
            <path d={r.dark} fill={ink} />
          </g>
        )
      })}
      {[1, 3, 5, 7].map((i) => {
        const r = ray(i, 8, 84, 24)
        return (
          <g key={i} stroke={ink} strokeWidth=".8" strokeLinejoin="round">
            <path d={r.light} fill={land} />
            <path d={r.dark} fill={green} />
          </g>
        )
      })}
      {[0, 1, 2, 3].map((i) => {
        const r = ray(i, 4, 98, 24)
        return (
          <g key={i} stroke={ink} strokeWidth="1" strokeLinejoin="round">
            <path d={r.light} fill={paper} />
            <path d={r.dark} fill={red} />
          </g>
        )
      })}
      <path d={shade} {...pen} strokeWidth=".55" />
      <circle r="13" fill={paper} stroke={ink} strokeWidth="1.2" />
      <circle r="9.5" fill={red} stroke={ink} strokeWidth=".7" />
      <path d="M0 -8L2 -2L8 0L2 2L0 8L-2 2L-8 0L-2 -2Z" fill={paper} stroke={ink} strokeWidth=".5" />
      {/* the lily that marks the north */}
      <g transform="translate(0 -100)" fill={paper} stroke={ink} strokeWidth="1.1" strokeLinejoin="round">
        <path d="M0 0C-3 -5 -9 -4 -10 -10C-10.500 -14 -5.500 -15 -5 -11.500C-3 -12 -2 -9 0 -6C2 -9 3 -12 5 -11.500C5.500 -15 10.500 -14 10 -10C9 -4 3 -5 0 0Z" fill={red} />
        <path d="M0 -4C-5 -10 -4 -17 0 -24C4 -17 5 -10 0 -4Z" />
        <path d="M-6 -5H6" />
      </g>
    </g>
  )
})

// ---- the ship: heading right, wind behind it, 130 x 116, waterline at y 92 ----
const sail = (x, y, w1, w2, h) =>
  `M${x - w1} ${y}Q${x + 2} ${y + 3} ${x + w1} ${y - 1}Q${x + w1 + 11} ${y + h * 0.5} ${x + w2 + 2} ${y + h}Q${x + 5} ${y + h - 6} ${x - w2} ${y + h + 1}Q${x - w2 + 12} ${y + h * 0.52} ${x - w1} ${y}Z`
const creases = (x, y, w1, w2, h) => {
  let d = ''
  for (let i = 0; i < 5; i++) {
    const t = i / 9
    d += `M${f1(x - w1 + 4 + t * w1)} ${f1(y + 3)}Q${f1(x - w1 + 13 + t * w1)} ${f1(y + h * 0.5)} ${f1(x - w2 + 5 + t * w2)} ${f1(y + h - 3)}`
  }
  return d
}
const SAILS = [
  [31, 38, 9, 13, 24],
  [57, 20, 9, 13, 17],
  [57, 39, 15, 20, 27],
  [86, 25, 8, 12, 16],
  [86, 43, 13, 17, 23],
]
export const Ship = memo(function Ship() {
  return (
    <g strokeLinejoin="round" strokeLinecap="round">
      <g {...pen} strokeWidth="1.5">
        <path d="M31 76V30M57 78V9M86 78V15" strokeWidth="2" />
        <path d="M106 71L128 58" strokeWidth="1.8" />
        <path d="M57 11L31 33M86 17L57 38M86 17L127 58M31 32L15 62M57 12L40 70M57 40L70 74M86 44L98 73" strokeWidth=".6" />
      </g>
      <g fill={red} stroke={ink} strokeWidth=".9">
        <path d="M57 8C63 4 68 11 78 6C72 12 66 13 57 13Z" />
        <path d="M86 14C91 10 95 17 103 13C98 18 93 19 86 18Z" />
        <path d="M31 28C35 25 39 30 45 27C41 31 37 32 31 32Z" />
      </g>
      {/* the jib */}
      <path d="M92 49Q104 55 122 59Q108 63 97 69Q99 58 92 49Z" fill={paper} stroke={ink} strokeWidth="1.1" />
      {SAILS.map((a, i) => (
        <g key={i}>
          <path d={sail(...a)} fill={paper} stroke={ink} strokeWidth="1.3" />
          <path d={creases(...a)} {...pen} strokeWidth=".55" />
          <path d={`M${a[0] - a[2] - 2} ${a[1]}L${a[0] + a[2] + 2} ${a[1] - 1}`} {...pen} strokeWidth="1.9" />
        </g>
      ))}
      <path d="M8 55L11 73C14 84 21 92 33 94H88C99 93 106 84 110 70L101 71L96 77H45L41 69L26 67L23 59Z" fill={land} stroke={ink} strokeWidth="1.6" />
      <path d="M11 71C22 80 34 85 50 85H90C99 83 104 78 108 72L110 70L108 77C104 87 98 93 88 94H33C21 92 14 84 11 73Z" fill={red} opacity=".62" />
      <g {...pen} strokeWidth=".8">
        <path d="M10 63L24 66M11 69C21 77 33 81 48 81H94L104 75M14 78C24 86 34 88 46 88H96M22 88L36 91H92" />
        <path d="M13 58V63M17 59V64M21 60V65M29 68.500V74M34 69V76M39 70V77" />
        <path d="M52 77V81M60 77V81M68 77V81M76 77V81M84 77V81M92 77V81" strokeWidth=".6" />
        <path d="M6 50C4 53 5 56 8 57" />
      </g>
      <circle cx="6" cy="49" r="2" fill={paper} stroke={ink} strokeWidth=".9" />
      <path d="M2 95q5 -5 10 0t10 0t10 0t10 0t10 0t10 0t10 0t10 0t10 0t10 0t10 0t8 -1M12 101q4 -4 8 0t8 0t8 0M58 101q4 -4 8 0t8 0t8 0t8 0" {...pen} strokeWidth="1.1" />
    </g>
  )
})

// ---- the whale: 200 x 130, waterline near y 98 ----
export const Whale = memo(function Whale({ spoutClass }) {
  let ribs = ''
  for (let i = 0; i < 13; i++) {
    const x = 60 + i * 7.5
    const y = 45 + Math.pow((i - 3) / 9, 2) * 15
    ribs += `M${f1(x)} ${f1(y)}q5 6 3 ${f1(15 - i * 0.55)}`
  }
  return (
    <g strokeLinejoin="round" strokeLinecap="round">
      <path
        d="M12 80C10 60 28 43 58 41C92 39 118 52 136 66C146 73 156 74 162 66C165 60 164 52 160 46C151 45 143 40 141 31C150 28 160 30 166 36C171 28 181 25 192 28C190 38 181 45 172 47C177 58 177 74 168 86C160 96 150 98 140 98H34C22 98 13 92 12 80Z"
        fill={paper}
      />
      <path
        d="M12 80C10 60 28 43 58 41C92 39 118 52 136 66C146 73 156 74 162 66C165 60 164 52 160 46C151 45 143 40 141 31C150 28 160 30 166 36C171 28 181 25 192 28C190 38 181 45 172 47C177 58 177 74 168 86C160 96 150 98 140 98H34C22 98 13 92 12 80Z"
        fill={sea}
        opacity=".85"
        stroke={ink}
        strokeWidth="1.7"
      />
      <path d="M13 84C28 90 46 88 60 78C62 90 50 97 34 98C22 98 14 93 13 84Z" fill={paper} stroke={ink} strokeWidth="1.1" />
      <g {...pen} strokeWidth=".8">
        <path d="M20 90L23 86M27 93L31 88M35 95L39 87M43 95L46 85M51 92L52 82" />
        <path d={ribs} />
        <path d="M66 74C76 78 84 88 82 96C74 95 66 88 62 80" fill={paper} strokeWidth="1.2" />
        <path d="M68 78L78 92M65 80L74 92" />
        <path d="M166 36C165 41 163 44 160 46M146 33C151 36 156 41 160 46M187 31C181 35 176 41 172 47" />
      </g>
      <path d="M42 66C46 61 54 61 57 66C53 70 46 70 42 66Z" fill={paper} stroke={ink} strokeWidth="1.2" />
      <circle cx="49.500" cy="66" r="2.200" fill={ink} />
      <path d="M39 60C45 54 55 54 61 60" {...pen} strokeWidth="1.1" />
      <g className={spoutClass} {...pen} strokeWidth="1.3">
        <path d="M54 41C54 26 46 14 34 13C27 13 24 19 28 22M58 41C58 24 66 11 79 11C86 11 89 17 85 21M56 40C56 24 56 14 56 5" />
        <path d="M27 28v5M33 25v6M22 22v5M87 27v5M81 24v6M92 21v5M51 8v5M61 8v5" strokeWidth=".9" />
      </g>
      <path d="M0 100q6 -6 12 0t12 0t12 0t12 0t12 0t12 0t12 0t12 0t12 0t12 0t12 0t12 0t12 0t12 0t10 -1M26 107q5 -4 10 0t10 0t10 0M100 107q5 -4 10 0t10 0t10 0t10 0" {...pen} strokeWidth="1.2" />
    </g>
  )
})

// ---- a light on the coast: its foot at 0,0 and 54 high ----
export const Light = memo(function Light({ beamClass }) {
  return (
    <g strokeLinejoin="round" strokeLinecap="round">
      <g className={beamClass} {...pen} stroke={red} strokeWidth="1.2">
        <path d="M-9 -47L-22 -51M-9 -44L-23 -43M-9 -41L-21 -35M9 -47L22 -51M9 -44L23 -43M9 -41L21 -35" />
      </g>
      <path d="M-13 2C-11 -4 -8 -3 -6 -5H7C9 -3 12 -3 13 2C8 5 -8 5 -13 2Z" fill={land} stroke={ink} strokeWidth="1.1" />
      <path d="M-6.500 -5L-4 -37H4L6.500 -5Z" fill={paper} stroke={ink} strokeWidth="1.3" />
      <path d="M-5.900 -12.500L-5.300 -20.500H5.300L5.900 -12.500ZM-4.700 -28L-4.200 -35H4.200L4.700 -28Z" fill={red} />
      <path d="M2 -36L4 -5M3.200 -36L5.600 -5" {...pen} strokeWidth=".6" />
      <path d="M-6 -37H6V-39.500H-6Z" fill={ink} stroke={ink} strokeWidth=".8" />
      <path d="M-3.800 -39.500H3.800V-48H-3.800Z" fill={land} stroke={ink} strokeWidth="1.1" />
      <path d="M0 -39.500V-48" {...pen} strokeWidth=".6" />
      <path d="M-5 -48C-3 -53 3 -53 5 -48ZM0 -52V-55" fill={red} stroke={ink} strokeWidth="1.1" />
    </g>
  )
})

// ---- a harbour town: about 60 wide, standing on y 0 ----
const house = (x, y, w, h, roof = red) => (
  <g key={`${x}${y}`}>
    <path d={`M${x} ${y}V${y - h}H${x + w}V${y}Z`} fill={paper} />
    <path d={`M${x - 1.2} ${y - h}L${x + w * 0.32} ${y - h - w * 0.55}H${x + w * 0.86}L${x + w + 1.2} ${y - h}Z`} fill={roof} />
    <path d={`M${x + w * 0.62} ${y}V${y - h + 1}M${x + w * 0.78} ${y}V${y - h + 1}`} strokeWidth=".5" />
    <path d={`M${x + w * 0.22} ${y}v-3.400h2.200v3.400`} strokeWidth=".7" />
  </g>
)
export const Town = memo(function Town({ home }) {
  return (
    <g stroke={ink} strokeWidth="1" strokeLinejoin="round" strokeLinecap="round" fill="none">
      {house(-22, -9, 11, 6)}
      {house(12, -8, 10, 6)}
      <path d="M-5 -8V-26H4V-8Z" fill={paper} />
      <path d="M-6 -26L-0.500 -42L5 -26Z" fill={green} />
      <path d="M-0.500 -42V-47M-2.500 -45H1.500" />
      <path d="M1.500 -25V-8M2.900 -25V-8" strokeWidth=".5" />
      <path d="M-2.500 -20a1.500 1.800 0 0 1 3 0v3h-3z" strokeWidth=".7" />
      {house(-30, 0, 12, 7, land)}
      {house(-15, 1, 12, 7)}
      {house(2, 1, 12, 8, land)}
      {house(18, 0, 11, 7)}
      {home && house(-43, -3, 11, 6)}
      <path d={home ? 'M-46 4H36M-40 7H-22M4 7H26' : 'M-33 4H33M-12 7H10'} strokeWidth=".7" />
    </g>
  )
})

export const Flag = memo(function Flag({ flip }) {
  return (
    <g stroke={ink} strokeLinejoin="round" strokeLinecap="round" fill="none">
      <path d="M-5 2C-3 -1 3 -1 5 2Z" fill={land} strokeWidth="1" />
      <path d="M0 0V-76" strokeWidth="2" />
      <circle cx="0" cy="-78" r="2.200" fill={land} strokeWidth="1" />
      <g transform={flip ? 'scale(-1 1)' : undefined}>
        {/* a swallowtail with a ring on it: no country's flag */}
        <path d="M1 -75C13 -82 25 -68 50 -77C44 -71 40 -67 36 -64.500C41 -62 46 -58 50 -53C26 -46 14 -59 1 -52Z" fill={red} strokeWidth="1.300" />
        <circle cx="17" cy="-64.500" r="7" fill={land} strokeWidth="1" />
        <circle cx="17" cy="-64.500" r="3" fill={red} strokeWidth=".8" />
        <path d="M3.500 -74.500V-54M31 -71V-55.500M33 -70.500V-56" strokeWidth=".5" />
      </g>
    </g>
  )
})

// ---- the pointing hand: 58 x 26, pointing right ----
export const Hand = ({ className }) => (
  <svg className={className} viewBox="0 0 58 28" aria-hidden="true">
    <g stroke={ink} strokeWidth="1.2" strokeLinejoin="round" strokeLinecap="round" fill={paper}>
      <path d="M2 4L14 3L15 25L2 24Z" fill={red} />
      <path d="M14 2.500C18 1.500 19 4 19 6V22C19 25 17 26 14 25.500Z" />
      <path d="M19 6C25 3 30 3 35 4.500L54 6.500C57 7 57 11 54 11L37 11.500C41 12 41 15.500 38 15.800C41 16.300 40.500 19.600 37 19.600C39 20.300 38 23 35 23C29 24 24 23.500 19 21Z" />
      <path d="M37 11.500L30 11M38 15.800H31M37 19.600H31M26 5C27 8 30 9 34 8.500" fill="none" strokeWidth=".9" />
      <path d="M5 7V21M8 6.500V21.500M11 6V22" fill="none" stroke={paper} strokeWidth=".8" />
    </g>
  </svg>
)

// ---- symbols for skill groups, each in a 24 x 24 box ----
export const SYMBOLS = [
  'M12 6.500V21M12 6.500a2.200 2.200 0 1 0 0 -4.400a2.200 2.200 0 1 0 0 4.400M7.500 9.500H16.500M4 14C4.500 19 8 21 12 21.500C16 21 19.500 19 20 14M4 14L2.500 17M4 14L7 15.500M20 14L21.500 17M20 14L17 15.500',
  'M12 2L14.200 9H21.500L15.700 13.300L18 20.500L12 16.200L6 20.500L8.300 13.300L2.500 9H9.800ZM12 2V16.200M2.500 9L15.700 13.300M21.500 9L8.300 13.300',
  'M2.500 12C6 6 14 5.500 18 12L22 8V16L18 12C14 18.500 6 18 2.500 12ZM6 10.800v.1M9 8C10.500 10.500 10.500 13.500 9 16M12 9.500q1.200 2.500 0 5M15 10.500q.6 1.500 0 3',
  'M7.500 11.500a4 4 0 1 0 0 -8a4 4 0 1 0 0 8M10.200 10.400L20.500 20.500M16 16L19 13M18.500 18.500L21.300 15.700M7.500 6.300v2.400M6.300 7.500h2.400',
  'M5 18C7.500 15.500 6 9 9 6.500C10.500 5 13.500 5 15 6.500C18 9 16.500 15.500 19 18ZM12 5.300V3M9.800 18.200a2.200 2.200 0 0 0 4.400 0M7.600 14.500H16.400',
  'M12 21.500V11M12 16L8.500 13.500M12 14L15 11.500M12 2.500C16 2.500 18 5 17.500 7.500C20.500 8.500 20.500 13 17 13.500C15.500 15.500 13.500 15 12 13.500C10.500 15 8.500 15.500 7 13.500C3.500 13 3.500 8.500 6.500 7.500C6 5 8 2.500 12 2.500ZM8 21.500H16',
  'M12 7.200a4.800 4.800 0 1 0 0 9.600a4.800 4.800 0 1 0 0 -9.600M12 1.500V4.500M12 19.500V22.500M1.500 12H4.500M19.500 12H22.500M4.600 4.600L6.700 6.700M17.300 17.300L19.400 19.400M4.600 19.400L6.700 17.300M17.300 6.700L19.400 4.600M10.300 11v.1M13.700 11v.1M10 13.600q2 1.600 4 0',
  'M16.500 3C8 1.500 3 7 3.500 13C4 19 10.500 23 17 20C11.500 18.500 9.500 14.500 9.800 11C10 7 12.500 4 16.500 3ZM18 9L18.800 11.200L21 12L18.800 12.800L18 15L17.200 12.800L15 12L17.200 11.200Z',
  'M12 4a8 8 0 1 0 0 16a8 8 0 1 0 0 -16M12 9.500a2.500 2.500 0 1 0 0 5a2.500 2.500 0 1 0 0 -5M12 1.500V9.500M12 14.500V22.500M1.500 12H9.500M14.500 12H22.500M4.600 4.600L10.200 10.200M13.800 13.800L19.400 19.400M4.600 19.400L10.200 13.800M13.800 10.200L19.400 4.600',
  'M12 20.500C5 19 1.500 13 3 7.500C5 6 6 6.500 6.800 7.800C7 4.500 9 3.200 10.300 5C10.800 2.500 13.200 2.500 13.700 5C15 3.200 17 4.500 17.200 7.800C18 6.500 19 6 21 7.500C22.500 13 19 19 12 20.500ZM12 20.500L6.800 7.800M12 20.500L10.300 5M12 20.500L13.700 5M12 20.500L17.200 7.800M9.500 21.500H14.500',
  'M5.500 2.500H18.500M5.500 21.500H18.500M7 2.500C7 8 11 9.500 11 12C11 14.500 7 16 7 21.500M17 2.500C17 8 13 9.500 13 12C13 14.500 17 16 17 21.500M8.500 6.500H15.500M9 20C10 17.500 14 17.500 15 20M12 12V17',
  'M3 21.500C8 13 13 7 21.500 2.500C21.500 9 17 15.500 9 16.500M3 21.500L15 9M9.500 16.200L10.500 13.500M12.500 15.500L13.500 10.500M8 14.500L8 11.500M11 11.800L11.300 8.200M14.500 9.200L15.500 5.800',
]
export const Symbol = ({ n, className }) => (
  <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
    <path d={SYMBOLS[n % SYMBOLS.length]} {...pen} strokeWidth="1.300" />
  </svg>
)

// ---- the cartouche: scrolled strapwork round a plate of any size ----
// A band is a wide ink line with a narrower wash laid over it. Every one is drawn for the left half
// and mirrored, so the frame stays even at any size.
function volute(cx, cy, r, turns, start, dir) {
  // from the outside in
  const pts = []
  const n = Math.round(turns * 22)
  for (let i = 0; i <= n; i++) {
    const t = i / n
    const a = start + dir * t * turns * TAU
    const q = r * (1 - t * 0.82)
    pts.push(`${f1(cx + Math.cos(a) * q)} ${f1(cy + Math.sin(a) * q)}`)
  }
  return pts
}
function Band({ d, wash, w = 9 }) {
  return (
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path d={d} stroke={ink} strokeWidth={w + 2.6} />
      <path d={d} stroke={paper} strokeWidth={w} />
      <path d={d} stroke={wash} strokeWidth={w} opacity=".8" />
      <path d={d} stroke={paper} strokeWidth={w * 0.28} opacity=".55" />
    </g>
  )
}
export const Cartouche = memo(function Cartouche({ w, h, small, className }) {
  // drawn in its own margins: `o` all round the plate
  const o = small ? 20 : 34
  const k = small ? 0.62 : 1
  const mid = w / 2
  const side = (() => {
    const r = 15 * k
    const up = volute(-6 * k, h * 0.2, r, 1.35, -Math.PI / 2, -1).reverse()
    const down = volute(-6 * k, h * 0.8, r, 1.35, Math.PI / 2, 1)
    return `M${up.join('L')}C${f1(24 * k)} ${f1(h * 0.2 - r)} ${f1(-17 * k)} ${f1(h * 0.36)} ${f1(-9 * k)} ${f1(h * 0.5)}C${f1(-17 * k)} ${f1(h * 0.64)} ${f1(24 * k)} ${f1(h * 0.8 + r)} ${down.join('L')}`
  })()
  const crown = (() => {
    const r = 13 * k
    const a = volute(mid - 34 * k, -10 * k, r, 1.3, Math.PI / 2, 1).reverse()
    const b = volute(16 * k, -4 * k, r, 1.3, -Math.PI / 2, -1)
    return `M${a.join('L')}C${f1(mid - 62 * k)} ${f1(3 * k)} ${f1(mid - 70 * k)} ${f1(-9 * k)} ${f1(mid - 92 * k)} ${f1(-9 * k)}S${f1(44 * k)} ${f1(-17 * k)} ${b.join('L')}`
  })()
  const base = (() => {
    const r = 13 * k
    const a = volute(mid - 30 * k, h + 8 * k, r, 1.3, -Math.PI / 2, -1).reverse()
    const b = volute(18 * k, h + 3 * k, r, 1.3, Math.PI / 2, 1)
    return `M${a.join('L')}C${f1(mid - 60 * k)} ${f1(h - 5 * k)} ${f1(mid - 70 * k)} ${f1(h + 7 * k)} ${f1(mid - 92 * k)} ${f1(h + 7 * k)}S${f1(46 * k)} ${f1(h + 16 * k)} ${b.join('L')}`
  })()
  let shade = ''
  for (let y = 12; y < h - 8; y += 3.2) shade += `M${w - 7} ${f1(y)}h${f1(5 + 2 * Math.sin(y))}`
  for (let x = 14; x < w - 8; x += 3.2) shade += `M${f1(x)} ${h - 7}v${f1(5 + 2 * Math.sin(x))}`
  const half = (
    <>
      <Band d={side} wash={land} w={9 * k} />
      <Band d={crown} wash={green} w={8 * k} />
      <Band d={base} wash={red} w={7 * k} />
      {/* leaves thrown off the scrolls */}
      <g fill={green} stroke={ink} strokeWidth="1" strokeLinejoin="round" transform={`scale(${k})`}>
        <path d={`M-9 ${f1((h * 0.5) / k - 9)}C-22 ${f1((h * 0.5) / k - 22)} -28 ${f1((h * 0.5) / k - 6)} -30 ${f1((h * 0.5) / k)}C-28 ${f1((h * 0.5) / k + 6)} -22 ${f1((h * 0.5) / k + 22)} -9 ${f1((h * 0.5) / k + 9)}C-14 ${f1((h * 0.5) / k + 4)} -14 ${f1((h * 0.5) / k - 4)} -9 ${f1((h * 0.5) / k - 9)}Z`} />
      </g>
    </>
  )
  return (
    <svg className={className} viewBox={`${-o} ${-o} ${w + o * 2} ${h + o * 2}`} style={{ left: -o, top: -o, width: w + o * 2, height: h + o * 2 }} aria-hidden="true">
      <path d={`M0 0H${w}V${h}H0Z`} fill={paper} />
      <path d={`M0 0H${w}V${h}H0Z`} fill={land} opacity=".28" stroke={ink} />
      <path d={`M0 0H${w}V${h}H0Z`} fill="none" stroke={ink} strokeWidth="2" />
      <path d={`M7 7H${w - 7}V${h - 7}H7Z`} fill={paper} stroke={ink} strokeWidth=".9" />
      <path d={shade} {...pen} strokeWidth=".6" />
      {half}
      <g transform={`translate(${w} 0) scale(-1 1)`}>{half}</g>
      {/* a shell over the middle, a drop under it */}
      <g transform={`translate(${mid} ${-3 * k}) scale(${k})`} stroke={ink} strokeLinejoin="round" strokeLinecap="round">
        <path d="M0 9C-13 8 -23 -3 -25 -15C-22 -18 -19 -18 -17 -16C-17 -22 -13 -25 -9.500 -21.500C-8 -27 -3 -29 0 -25.500C3 -29 8 -27 9.500 -21.500C13 -25 17 -22 17 -16C19 -18 22 -18 25 -15C23 -3 13 8 0 9Z" fill={land} strokeWidth="1.4" />
        <path d="M0 7V-24M-3 6L-9.500 -20.500M3 6L9.500 -20.500M-6 5L-17 -15M6 5L17 -15" fill="none" strokeWidth=".8" />
        <circle cy="9" r="4.500" fill={red} strokeWidth="1.100" />
      </g>
      <g transform={`translate(${mid} ${h}) scale(${k})`} stroke={ink} strokeWidth="1.1" strokeLinejoin="round">
        <path d="M-11 0C-10 8 -4 9 0 24C4 9 10 8 11 0C7 -5 -7 -5 -11 0Z" fill={land} />
        <path d="M0 0V18M-4 1L-1.500 12M4 1L1.500 12" fill="none" strokeWidth=".7" />
        <circle cy="26" r="3" fill={red} />
      </g>
    </svg>
  )
})
