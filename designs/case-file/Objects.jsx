// The five objects an exhibit can be, and the small hardware of the file: fastener, clip, tick, seal.
// Shapes are drawn from the exhibit's name, so the same name always gives the same plan or swatch.
import s from './casefile.module.css'

const seed = (text) => {
  let h = 2166136261
  for (const c of text) h = Math.imul(h ^ c.codePointAt(0), 16777619)
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507)
    h = Math.imul(h ^ (h >>> 13), 3266489909)
    return ((h ^= h >>> 16) >>> 0) / 4294967296
  }
}
const f = (n) => n.toFixed(1)

// a closed line that wanders, like a contour
function contour(cx, cy, r, wobble) {
  const n = wobble.length
  const p = wobble.map((w, i) => {
    const a = (i / n) * Math.PI * 2
    return [cx + Math.cos(a) * r * w * 1.15, cy + Math.sin(a) * r * w]
  })
  const mid = (a, b) => `${f((a[0] + b[0]) / 2)} ${f((a[1] + b[1]) / 2)}`
  return `M${mid(p[n - 1], p[0])}` + p.map((q, i) => `Q${f(q[0])} ${f(q[1])} ${mid(q, p[(i + 1) % n])}`).join('') + 'Z'
}

function Plan({ x }) {
  const r = seed(x.name)
  const wobble = Array.from({ length: 9 }, () => 0.72 + r() * 0.5)
  const cx = 90 + r() * 18
  const cy = 82 + r() * 14
  const plots = Array.from({ length: 4 }, (_, i) => ({ x: 24 + i * 40 + r() * 8, y: 178 + r() * 8, w: 18 + r() * 14, h: 14 + r() * 16 }))
  const bend = 130 + r() * 30
  return (
    <>
      <path d="M10 8h180v224H10z" fill="#f3f5f2" />
      <path d="M55 8h45v224H55zM145 8h45v224h-45z" fill="#2f5d9b" opacity=".07" />
      <g fill="none" stroke="var(--pencil)" strokeWidth="1.3">
        <path d="M18 16h164v208H18z" strokeWidth="1.8" />
        {[57, 45, 33, 21, 10].map((q) => (
          <path key={q} d={contour(cx, cy, q, wobble)} />
        ))}
        <path d={`M18 ${f(bend)}C60 ${f(bend + 26)} 110 ${f(bend - 14)} 182 ${f(bend + 14)}`} strokeWidth="5" opacity=".28" />
        <path d={`M18 ${f(bend + 14)}C60 ${f(bend + 40)} 110 ${f(bend)} 182 ${f(bend + 28)}`} strokeDasharray="5 4" />
        {plots.map((q, i) => (
          <path key={i} d={`M${f(q.x)} ${f(q.y)}h${f(q.w)}v${f(q.h)}h-${f(q.w)}zM${f(q.x)} ${f(q.y)}l${f(q.w)} ${f(q.h)}`} />
        ))}
        <path d="M166 26v24M160 34l6-9 6 9" strokeWidth="1.8" />
      </g>
      <path d="M55 8v224M100 8v224M145 8v224M10 120h180" stroke="#25221e" strokeWidth=".8" opacity=".25" />
    </>
  )
}

function Ticket({ x }) {
  return (
    <>
      <path d="M28 6h144v146a9 9 0 0 0 0 18v64H28v-64a9 9 0 0 0 0-18z" fill="#efd9a0" />
      <path d="M36 14h128v132H36zM36 176h128v50H36z" fill="none" stroke="#a8332b" strokeWidth="1.6" />
      <path d="M40 18h120v124H40z" fill="none" stroke="#a8332b" strokeWidth=".7" />
      <path d="M38 161h124" stroke="#25221e" strokeWidth="1.6" strokeDasharray="2 5" />
      <g className={s.artCaps} fill="#a8332b" textAnchor="middle">
        <text x="100" y="42" fontSize="15" letterSpacing="3">
          ADMIT ONE
        </text>
        <text x="100" y="112" fontSize="70">
          {x.letter}
        </text>
        <text x="100" y="134" fontSize="12" letterSpacing="1">
          {x.when.toUpperCase()}
        </text>
        <text x="100" y="208" fontSize="19" letterSpacing="2">
          EXHIBIT {x.letter}
        </text>
      </g>
    </>
  )
}

const STOCK = [[36, 52, 56], [16, 46, 48], [6, 42, 44], [24, 18, 46], [205, 30, 48], [186, 24, 50], [150, 18, 48], [82, 26, 46], [50, 40, 56]]

function Swatch({ x }) {
  const r = seed(x.name)
  // three neighbouring stock colours, each in a paler and a deeper tint
  const from = Math.floor(r() * STOCK.length)
  const chips = Array.from({ length: 6 }, (_, i) => {
    const [hue, sat, light] = STOCK[(from + (i >> 1)) % STOCK.length]
    return `hsl(${f(hue + r() * 8)} ${sat}% ${f(light + (i % 2 ? -9 : 13) + r() * 5)}%)`
  })
  return (
    <>
      <path d="M20 8h160v224H20z" fill="#fbfaf6" />
      {chips.map((c, i) => {
        const cx = 30 + (i % 2) * 73
        const cy = 40 + Math.floor(i / 2) * 63
        return (
          <g key={i}>
            <path d={`M${cx} ${cy}h67v46h-67z`} fill={c} />
            <path d={`M${cx} ${cy + 46}h67l0-4h-67z`} fill="#25221e" opacity=".12" />
            <text className={s.artTyped} x={cx} y={cy + 57} fontSize="10" fill="#25221e">
              {x.letter}
              {i + 1}
            </text>
          </g>
        )
      })}
      <text className={s.artCaps} x="30" y="29" fontSize="13" letterSpacing="2" fill="#25221e">
        SWATCHES
      </text>
      <circle cx="168" cy="24" r="5" fill="#25221e" opacity=".5" />
    </>
  )
}

function Chart({ x }) {
  const max = Math.max(...x.bars.map((b) => b.years))
  const w = 132 / x.bars.length
  const grid = []
  for (let i = 0; i <= 16; i++) grid.push(`M20 ${12 + i * 13.5}h160`)
  for (let i = 0; i <= 12; i++) grid.push(`M${20 + i * 13.33} 12v216`)
  return (
    <>
      <path d="M12 8h176v224H12z" fill="#f8f8f1" />
      <path d={grid.join('')} stroke="var(--pencil)" strokeWidth=".6" opacity=".35" />
      <text className={s.artCaps} x="36" y="36" fontSize="13" letterSpacing="1.5" fill="#25221e">
        YEARS SPENT
      </text>
      {x.bars.map((b, i) => {
        const h = Math.max(8, (b.years / max) * 138)
        return <path key={i} d={`M${f(38 + i * w + w * 0.14)} ${f(200 - h)}h${f(w * 0.72)}v${f(h)}h-${f(w * 0.72)}z`} fill={b.on ? 'var(--stamp)' : '#25221e'} opacity={b.on ? 1 : 0.35} />
      })}
      <path d="M36 46v154h142" fill="none" stroke="#25221e" strokeWidth="2" />
    </>
  )
}

function Tag({ x }) {
  const r = seed(x.name)
  const teeth = Array.from({ length: 4 }, () => 5 + r() * 9)
  let bit = 'M150 104v96'
  teeth.forEach((t, i) => (bit += `M150 ${168 + i * 9}h${f(t)}`))
  return (
    <>
      <g fill="none" stroke="#6d6f6c" strokeWidth="7" strokeLinecap="square">
        <circle cx="150" cy="84" r="19" />
        <path d={bit} />
      </g>
      <g fill="none" stroke="#c9ccc7" strokeWidth="2">
        <circle cx="149" cy="83" r="19" />
        <path d="M149 106v92" />
      </g>
      <path d="M48 58h54l18 20v148H30V78z" fill="#fbfaf6" stroke="#a8332b" strokeWidth="3" strokeLinejoin="round" />
      <circle cx="75" cy="78" r="8" fill="#a8332b" />
      <circle cx="75" cy="78" r="4.5" fill="#6b5a3b" />
      <path d="M75 78C70 20 120 4 150 66" fill="none" stroke="#25221e" strokeWidth="1.8" />
      <text className={s.artCaps} x="75" y="168" fontSize="66" textAnchor="middle" fill="#25221e">
        {x.letter}
      </text>
      <path d="M44 186h62M44 200h62M44 214h40" stroke="#25221e" strokeWidth="1" opacity=".45" />
    </>
  )
}

const DRAW = { plan: Plan, ticket: Ticket, swatch: Swatch, chart: Chart, tag: Tag }

export function Drawn({ x, className }) {
  const Kind = DRAW[x.kind]
  return (
    <svg className={className} viewBox="0 0 200 240" preserveAspectRatio="xMidYMin meet" aria-hidden="true" focusable="false">
      <Kind x={x} />
    </svg>
  )
}

// the two-pronged metal fastener at the head of a leaf, over its punch holes
export const Fastener = () => (
  <svg className={s.fastener} viewBox="0 0 190 26" aria-hidden="true" focusable="false">
    <circle cx="22" cy="13" r="8.5" fill="#3b3328" />
    <circle cx="168" cy="13" r="8.5" fill="#3b3328" />
    <path d="M22 8.5h146a4.5 4.5 0 0 1 0 9H22a4.5 4.5 0 0 1 0-9z" fill="#aeb2ae" />
    <path d="M22 9.6h146" stroke="#eef0ec" strokeWidth="1.4" />
    <path d="M22 17h146" stroke="#6f736f" strokeWidth="1.2" />
    <path d="M58 6h12v14H58zM120 6h12v14h-12z" fill="#c9ccc7" stroke="#7d817d" strokeWidth=".8" />
    <circle cx="22" cy="13" r="2" fill="#6f736f" />
    <circle cx="168" cy="13" r="2" fill="#6f736f" />
  </svg>
)

export const Clip = () => (
  <svg className={s.clip} viewBox="0 0 26 66" aria-hidden="true" focusable="false">
    <path d="M7 20v32a6 6 0 0 0 12 0V13a8.500 8.500 0 0 0-17 0v40" fill="none" stroke="#5f6462" strokeWidth="2.6" strokeLinecap="round" />
    <path d="M6.300 20v32a6 6 0 0 0 12 0V13" fill="none" stroke="#dfe2de" strokeWidth=".9" strokeLinecap="round" />
  </svg>
)

const TICKS = ['M3 13c2 2 4 5 5 8C11 13 16 6 23 2', 'M2 12c3 1 5 4 6 8 3-7 7-12 14-17', 'M4 14c2 1 3 3 4 6C12 12 17 7 24 4']
export const Tick = ({ n }) => (
  <svg className={s.tick} viewBox="0 0 26 24" aria-hidden="true" focusable="false">
    <path d={TICKS[n % 3]} />
  </svg>
)

// a seal pressed into the paper: every line drawn twice, once lit and once in shade
export function Seal({ text }) {
  const rim = Array.from({ length: 72 }, (_, i) => {
    const a = (i / 72) * Math.PI * 2
    const r = i % 2 ? 57 : 53
    return `${i ? 'L' : 'M'}${f(64 + Math.cos(a) * r)} ${f(64 + Math.sin(a) * r)}`
  }).join('')
  const rays = Array.from({ length: 48 }, (_, i) => {
    const a = (i / 48) * Math.PI * 2
    return `M${f(64 + Math.cos(a) * 36)} ${f(64 + Math.sin(a) * 36)}L${f(64 + Math.cos(a) * 45)} ${f(64 + Math.sin(a) * 45)}`
  }).join('')
  const lines = (
    <>
      <path d={`${rim}Z${rays}`} />
      <circle cx="64" cy="64" r="48" />
      <circle cx="64" cy="64" r="33" />
      <text className={s.artCaps} x="64" y="74" fontSize={text.length > 2 ? 22 : 28} textAnchor="middle">
        {text}
      </text>
    </>
  )
  return (
    <svg className={s.seal} viewBox="0 0 128 128" aria-hidden="true" focusable="false">
      <g className={s.sealLit}>{lines}</g>
      <g className={s.sealShade}>{lines}</g>
    </svg>
  )
}
