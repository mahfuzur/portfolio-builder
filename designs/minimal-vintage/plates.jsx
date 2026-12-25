// Every drawing here is worked out from a title: the same title always gives the same plate.
// Circles, rules and hatching only, like the diagrams in a printer's manual.
import { memo } from 'react'
import s from './vintage.module.css'

const n = (v) => Math.round(v * 100) / 100

function seedOf(text) {
  let h = 2166136261
  for (const ch of String(text)) h = Math.imul(h ^ ch.codePointAt(0), 16777619)
  h ^= h >>> 15
  h = Math.imul(h, 2246822507)
  return (h ^ (h >>> 13)) >>> 0
}
function dice(seed) {
  let a = seed
  const next = () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
  return { pick: (list) => list[Math.floor(next() * list.length)], between: (lo, hi) => lo + next() * (hi - lo), whole: (lo, hi) => Math.floor(lo + next() * (hi - lo + 1)), coin: () => next() < 0.5 }
}

const rad = (deg) => (deg * Math.PI) / 180
const at = (x, y, r, deg) => [x + r * Math.cos(rad(deg)), y + r * Math.sin(rad(deg))]
const seg = (x1, y1, x2, y2) => `M${n(x1)} ${n(y1)}L${n(x2)} ${n(y2)}`
const ring = (x, y, r) => `M${n(x - r)} ${n(y)}a${n(r)} ${n(r)} 0 1 0 ${n(2 * r)} 0a${n(r)} ${n(r)} 0 1 0 ${n(-2 * r)} 0`
const box = (x, y, w, h) => `M${n(x)} ${n(y)}h${n(w)}v${n(h)}h${n(-w)}z`
const poly = (pts) => `M${pts.map(([x, y]) => `${n(x)} ${n(y)}`).join('L')}Z`

// parallel lines that fill a circle exactly
function chords(x, y, r, deg, pitch) {
  let d = ''
  const [ux, uy] = [Math.cos(rad(deg)), Math.sin(rad(deg))]
  const k = Math.floor((r - 0.4) / pitch)
  for (let i = -k; i <= k; i++) {
    const o = i * pitch
    const h = Math.sqrt(r * r - o * o)
    const [cx, cy] = [x - uy * o, y + ux * o]
    d += seg(cx - ux * h, cy - uy * h, cx + ux * h, cy + uy * h)
  }
  return d
}

// Each drawing returns fine lines, heavier lines, dots, letters and hatching cut to a shape.
// The sheet is 200 square; drawings keep between 22 and 178.
const DRAWINGS = [
  // a page opening and the diagonals that place its text
  (r) => {
    const w = r.between(66, 74)
    const h = w * r.between(1.36, 1.5)
    const y = 100 - h / 2
    const L = 100 - w
    const R = 100 + w
    const b = y + h
    const k = r.pick([9, 9, 12])
    const tx = (w / k) * 1
    const tw = w - (3 * w) / k
    const ty = y + h / k
    const th = h - (3 * h) / k
    let lines = ''
    const rows = r.whole(15, 20)
    const right = r.coin()
    for (let i = 0; i <= rows; i++) {
      const yy = ty + (th * i) / rows
      const last = i === rows ? r.between(0.4, 0.8) : 1
      const x0 = right ? 100 + tx : 100 - tx - tw
      lines += seg(x0, yy, x0 + tw * last, yy)
    }
    return {
      fine: lines + seg(L, b, R, y) + seg(R, b, L, y) + seg(L, b, 100, y) + seg(R, b, 100, y) + ring(right ? 100 - tx - tw / 2 : 100 + tx + tw / 2, ty + tw / 2, tw / 2),
      bold: box(L, y, w, h) + box(100, y, w, h) + box(right ? 100 - tx - tw : 100 + tx, ty, tw, th),
      dots: [[100 - tx - tw, ty], [100 + tx + tw, ty]],
      letters: [['a', L - 7, y + 3], ['b', R + 7, y + 3], ['c', 100, b + 11]],
    }
  },
  // a ball shaded by laying one hatching over another
  (r) => {
    const R = r.between(50, 58)
    const [x, y] = [100, 90]
    const lit = r.pick([215, 325])
    const cuts = []
    const angle = lit === 215 ? 45 : -45
    ;[0.36, 0.7, 1.02].forEach((k, i) => {
      const [cx, cy] = at(x, y, R * k, lit)
      cuts.push({ shape: `${box(0, 0, 200, 200)}${ring(cx, cy, R * (1.06 + i * 0.02))}`, within: ring(x, y, R), d: chords(x, y, R, angle + i * 32, 3.5 - i * 0.3) })
    })
    let floor = ''
    const foot = y + R + 1
    for (let i = 0; i < 8; i++) {
      const half = (R + 12) * Math.sqrt(1 - (i / 8.5) ** 2)
      const drift = lit === 215 ? i * 3 : -i * 3
      floor += seg(x + drift - half * 0.8, foot + i * 3.2, x + drift + half * 0.8, foot + i * 3.2)
    }
    const side = lit === 215 ? 24 : 176
    return {
      fine: floor + ring(x, y, R * 1.18) + seg(side, y - R, side, y + R) + seg(side - 4, y - R, side + 4, y - R) + seg(side - 4, y + R, side + 4, y + R),
      bold: ring(x, y, R),
      cuts,
      letters: [['r', side, y - R - 6]],
    }
  },
  // circles that share a line of centres, with the lenses between them hatched
  (r) => {
    const k = r.pick([2, 3, 3])
    const R = k === 2 ? r.between(44, 50) : r.between(33, 38)
    const step = R * r.between(0.86, 1.06)
    const x0 = 100 - (step * (k - 1)) / 2
    const flip = r.coin()
    const turn = (d) => d
    const cuts = []
    let fine = ''
    let bold = ''
    const dots = []
    const cs = [...Array(k)].map((_, i) => (flip ? [100, x0 + i * step] : [x0 + i * step, 100]))
    cs.forEach(([x, y], i) => {
      bold += ring(x, y, R)
      dots.push([x, y])
      if (i) cuts.push({ within: ring(x, y, R), shape: ring(...cs[i - 1], R), d: chords(x, y, R, flip ? 0 : 90, i === 1 ? 3 : 4.4) })
    })
    fine += flip ? seg(100, 24, 100, 176) : seg(24, 100, 176, 100)
    const out = (R * Math.sqrt(4 - (step / R) ** 2)) / 2
    for (let i = 1; i < k; i++) {
      const m = x0 + (i - 0.5) * step
      fine += turn(flip ? seg(100 - out - 12, m, 100 + out + 12, m) : seg(m, 100 - out - 12, m, 100 + out + 12))
    }
    fine += flip ? seg(100 - R, 24, 100 - R, 176) + seg(100 + R, 24, 100 + R, 176) : seg(24, 100 - R, 176, 100 - R) + seg(24, 100 + R, 176, 100 + R)
    return { fine, bold, dots, cuts, letters: flip ? [['m', 109, 30], ['n', 109, 178]] : [['m', 27, 94], ['n', 173, 94]] }
  },
  // a tint scale: the same square ruled closer and closer
  (r) => {
    const k = r.pick([3, 4])
    const gap = 6
    const c = (152 - gap * (k - 1)) / k
    const angle = r.pick([45, -45, 0, 90])
    const round = r.whole(0, k * k - 1)
    let bold = ''
    const cuts = []
    const letters = []
    for (let i = 0; i < k * k; i++) {
      const x = 24 + (i % k) * (c + gap)
      const y = 24 + Math.floor(i / k) * (c + gap)
      const pitch = 11 * Math.pow(k === 3 ? 0.84 : 0.91, i) + 0.2
      const isRound = i === round || i === k * k - 1 - round
      const shape = isRound ? ring(x + c / 2, y + c / 2, c / 2) : box(x, y, c, c)
      bold += shape
      cuts.push({ shape, d: chords(x + c / 2, y + c / 2, c * 0.72, isRound ? angle + 90 : angle, pitch) })
    }
    return { fine: '', bold, cuts, letters }
  },
  // a fan of rays and arcs, every second bay ruled
  (r) => {
    const flip = r.coin()
    const [x, y] = flip ? [174, 172] : [26, 172]
    const from = flip ? 180 : 270
    const bays = r.pick([6, 8, 9])
    const rings = [146, 112, 78, 44].slice(0, r.pick([3, 4]))
    const arc = (R) => `M${at(x, y, R, from).map(n).join(' ')}A${R} ${R} 0 0 1 ${at(x, y, R, from + 90).map(n).join(' ')}`
    let fine = ''
    const cuts = []
    for (let i = 0; i <= bays; i++) fine += seg(...at(x, y, 14, from + (90 * i) / bays), ...at(x, y, 146, from + (90 * i) / bays))
    rings.slice(0, -1).forEach((R, j) => {
      for (let i = j % 2; i < bays; i += 2) {
        const a = from + (90 * i) / bays
        const b = a + 90 / bays
        const q = rings[j + 1]
        cuts.push({
          shape: `M${at(x, y, R, a).map(n).join(' ')}A${R} ${R} 0 0 1 ${at(x, y, R, b).map(n).join(' ')}L${at(x, y, q, b).map(n).join(' ')}A${q} ${q} 0 0 0 ${at(x, y, q, a).map(n).join(' ')}Z`,
          d: chords(...at(x, y, (R + q) / 2, (a + b) / 2), 34, (a + b) / 2 + (j % 2 ? 90 : 0), 2.9 + j * 0.5),
        })
      }
    })
    return { fine: fine + ring(x, y, 5), bold: rings.map(arc).join('') + seg(24, 172, 176, 172) + seg(x, 24, x, 172), dots: [[x, y]], cuts, letters: [['o', flip ? 182 : 18, 184]] }
  },
  // ruled ground, with circles seen only because their rules run the other way
  (r) => {
    const pitch = r.pick([4, 4.6, 5.2])
    const base = r.pick([0, 90])
    const big = [r.between(84, 116), r.between(82, 104), r.between(40, 48)]
    const small = [big[0] > 100 ? r.between(44, 52) : r.between(148, 156), r.between(140, 150), r.between(15, 22)]
    let d = ''
    for (let i = 0; i * pitch <= 152; i++) d += base ? seg(24 + i * pitch, 24, 24 + i * pitch, 176) : seg(24, 24 + i * pitch, 176, 24 + i * pitch)
    const holes = `${box(0, 0, 200, 200)}${ring(...big)}${ring(...small)}`
    return {
      fine: chords(...big, base + r.pick([90, 45, -45]), pitch * 0.8) + chords(...small, base + 90, pitch * 0.6),
      bold: '',
      cuts: [{ shape: holes, d }],
      letters: [],
    }
  },
  // a star drawn without lifting the pen, inside its circles
  (r) => {
    const [k, jump] = r.pick([[5, 2], [7, 3], [8, 3], [9, 4], [10, 3], [12, 5]])
    const R = 70
    const turn = -90 + (r.coin() ? 180 / k : 0)
    const pts = [...Array(k)].map((_, i) => at(100, 100, R, turn + (360 * i) / k))
    let bold = ring(100, 100, R)
    let fine = ring(100, 100, R + 5)
    pts.forEach((p, i) => {
      bold += seg(...p, ...pts[(i + jump) % k])
      fine += seg(...at(100, 100, R + 5, turn + (360 * i) / k), ...at(100, 100, R + 9, turn + (360 * i) / k))
    })
    const inner = R * Math.cos((Math.PI * jump) / k)
    const cuts = [{ shape: ring(100, 100, inner), d: chords(100, 100, inner, r.pick([0, 45, 90]), 2.8) }]
    fine += ring(100, 100, inner)
    const hole = inner * 0.5
    return { fine, bold, cuts, dots: [[100, 100]], letters: k < 8 ? pts.map(([x, y], i) => ['abcdefgh'[i], 100 + (x - 100) * 1.19, 100 + (y - 100) * 1.19]) : [], hole: [100, 100, hole] }
  },
  // a round thing in a round of phases
  (r) => {
    const k = r.pick([6, 8])
    const R = 58
    const c = k === 6 ? 17 : 14.5
    const cuts = []
    let bold = ''
    let fine = ring(100, 100, R) + ring(100, 100, 24)
    const lead = r.whole(0, k - 1)
    const angle = r.pick([0, 45, 90])
    for (let i = 0; i < k; i++) {
      const [x, y] = at(100, 100, R, -90 + (360 * i) / k)
      const step = ((i + lead) % k) / k
      const off = (step - 0.5) * 4.2 * c
      fine += seg(...at(100, 100, 24, -90 + (360 * i) / k), ...at(100, 100, R - c, -90 + (360 * i) / k))
      bold += ring(x, y, c)
      cuts.push({ within: ring(x, y, c), shape: Math.abs(off) > 2 * c ? box(x - c, y - c, 2 * c, 2 * c) : `${ring(x + off, y, c)}`, d: chords(x, y, c, angle, 2.5) })
    }
    return { fine: fine + chords(100, 100, 24, angle + 90, 3.4), bold, cuts, dots: [], letters: [] }
  },
  // thick and thin rules stacked in steps, a circle resting on the top one
  (r) => {
    const steps = r.pick([5, 6, 7])
    const lean = r.pick(['left', 'mid', 'right'])
    const top = 176 - steps * 13
    const narrow = 46
    let fine = ''
    const cuts = []
    let bold = ''
    let tx = 0
    for (let i = 0; i < steps; i++) {
      const w = narrow + ((152 - narrow) * i) / (steps - 1)
      const x = lean === 'left' ? 24 : lean === 'right' ? 176 - w : 100 - w / 2
      const y = top + i * 13
      if (!i) tx = x + w / 2
      bold += box(x, y, w, 13)
      const rules = 1 + i
      for (let j = 1; j < rules + 1; j++) fine += seg(x, y + (13 * j) / (rules + 1), x + w, y + (13 * j) / (rules + 1))
    }
    const R = Math.min(30, (top - 26) / 2)
    const cy = top - R
    bold += ring(tx, cy, R)
    const [sx, sy] = at(tx, cy, R * 0.62, 225)
    cuts.push({ within: ring(tx, cy, R), shape: `${box(0, 0, 200, 200)}${ring(sx, sy, R)}`, d: chords(tx, cy, R, 45, 2.9) })
    fine += seg(tx, 22, tx, top)
    return { fine, bold, cuts, dots: [[tx, cy]], letters: [] }
  },
  // circles set inside each other, touching at one point
  (r) => {
    const k = r.pick([4, 5, 6])
    const side = r.pick([90, 0, 180])
    const [px, py] = at(100, 100, 74, side)
    let bold = ''
    let fine = seg(...at(100, 100, 82, side), ...at(100, 100, 82, side + 180)) + seg(...at(px, py, 40, side + 90), ...at(px, py, 40, side - 90))
    const cuts = []
    const radii = [...Array(k)].map((_, i) => 74 * (1 - i / k))
    const mid = (R) => at(px, py, R, side + 180)
    radii.forEach((R, i) => {
      bold += ring(...mid(R), R)
      if (i % 2 === 0) {
        const q = radii[i + 1]
        cuts.push({ within: ring(...mid(R), R), shape: q ? `${box(0, 0, 200, 200)}${ring(...mid(q), q)}` : box(0, 0, 200, 200), d: chords(...mid(R), R, side + (i % 4 ? 45 : 90), 3.1) })
      }
    })
    return { fine, bold, cuts, dots: radii.map(mid), letters: [['p', ...at(px, py, 10, side + (side === 90 ? 40 : 0))]] }
  },
]

// One drawing per title, but never the same kind as the few before it.
export function chooseDrawings(titles) {
  const last = []
  return titles.map((title) => {
    let k = seedOf(title) % DRAWINGS.length
    while (last.includes(k)) k = (k + 1) % DRAWINGS.length
    last.push(k)
    if (last.length > 9) last.shift()
    return k
  })
}

export const Plate = memo(function Plate({ id, title, drawing }) {
  const { fine, bold, cuts = [], dots = [], letters = [], hole } = DRAWINGS[drawing](dice(seedOf(title)))
  return (
    <svg viewBox="0 0 200 200" className={s.drawing}>
      <defs>
        {cuts.map((c, i) => (
          <clipPath key={i} id={`${id}-c${i}`} clipPath={c.within ? `url(#${id}-w${i})` : undefined}>
            <path d={c.shape} clipRule="evenodd" />
          </clipPath>
        ))}
        {cuts.map(
          (c, i) =>
            c.within && (
              <clipPath key={i} id={`${id}-w${i}`}>
                <path d={c.within} />
              </clipPath>
            )
        )}
      </defs>
      <path className={s.plateMark} d={box(3, 3, 194, 194)} />
      <path className={s.fine} d={fine} />
      {cuts.map((c, i) => (
        <path key={i} className={s.fine} d={c.d} clipPath={`url(#${id}-c${i})`} />
      ))}
      {hole && <circle className={s.hole} cx={n(hole[0])} cy={n(hole[1])} r={n(hole[2])} />}
      <path className={s.bold} d={bold} />
      {dots.map(([x, y], i) => (
        <circle key={i} className={s.dot} cx={n(x)} cy={n(y)} r="1.7" />
      ))}
      {letters.map(([t, x, y]) => (
        <text key={t} className={s.letter} x={n(x)} y={n(y + 2.5)}>
          {t}
        </text>
      ))}
    </svg>
  )
})

// The round olive date stamp that marks education. It repeats what the entry says, so it is hidden from screen readers.
export const Stamp = memo(function Stamp({ id, school, when }) {
  const r = dice(seedOf(school + when))
  // joined scripts break apart on a curve, and a long name would run round into itself
  const curved = school.length <= 34 && !/[\p{Script=Arabic}\p{Script=Syriac}\p{Script=Devanagari}\p{Script=Bengali}\p{Script=Hebrew}]/u.test(school)
  const size = Math.min(15, 330 / Math.max(school.length, 1))
  return (
    <svg viewBox="0 0 200 200" className={s.stamp}>
      <defs>
        <path id={`${id}-arc`} d="M34.5 100a65.5 65.5 0 0 1 131 0" />
        <filter id={`${id}-ink`} x="-5%" y="-5%" width="110%" height="110%">
          <feTurbulence type="fractalNoise" baseFrequency="0.32" numOctaves="3" seed={r.whole(1, 90)} />
          <feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -5.5 3.75" />
          <feComposite in="SourceGraphic" operator="in" />
        </filter>
      </defs>
      <g filter={`url(#${id}-ink)`} transform={`rotate(${n(r.between(-13, -5))} 100 100)`}>
        <circle className={s.stampRing} cx="100" cy="100" r="88" />
        <circle className={s.stampRing} cx="100" cy="100" r="83" strokeWidth="1" />
        <circle className={s.stampRing} cx="100" cy="100" r="54" strokeWidth="1.4" />
        {curved && (
          <text className={s.stampText} style={{ fontSize: `${n(size)}px` }}>
            <textPath href={`#${id}-arc`} startOffset="50%">
              {school.toUpperCase()}
            </textPath>
          </text>
        )}
        {[...Array(curved ? 9 : 24)].map((_, i) => {
          const deg = curved ? 34 + i * 14 : i * 15
          const [x, y] = at(100, 100, 68.5, deg)
          return <circle key={i} className={s.stampDot} cx={n(x)} cy={n(y)} r={curved && i === 4 ? 3.6 : 1.9} />
        })}
        {when && (
          <>
            <path className={s.stampBar} d="M52 84H148M52 116H148" />
            <text className={s.stampDate} x="100" y={when.length > 5 ? 107 : 109} style={{ fontSize: when.length > 5 ? '20px' : '27px' }}>
              {when}
            </text>
          </>
        )}
      </g>
    </svg>
  )
})
