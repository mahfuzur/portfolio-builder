// An abstract figure for a project, built on four by three of the page's own modules (96 units each):
// circles, quarter arcs and bars in black, and exactly one red element. The name decides everything,
// so a project always gets the same figure and nobody has to supply a picture.
import s from './swiss.module.css'

const U = 96
const W = 4 * U
const H = 3 * U

// a small seeded generator (mulberry32 over an FNV hash of the name)
function random(text) {
  let h = 2166136261
  for (const c of text) h = Math.imul(h ^ c.codePointAt(0), 16777619)
  return () => {
    h = (h + 0x6d2b79f5) | 0
    let t = Math.imul(h ^ (h >>> 15), 1 | h)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const bar = (x, y, w, h) => ({ d: `M${x} ${y}h${w}v${h}h${-w}z` })
const disc = (cx, cy, r) => ({ d: `M${cx - r} ${cy}a${r} ${r} 0 1 1 ${2 * r} 0a${r} ${r} 0 1 1 ${-2 * r} 0z` })
// a quarter ring around (cx, cy), opening towards (dx, dy); an inner radius of 0 gives a quarter disc
const quarter = (cx, cy, dx, dy, R, r = 0) => {
  const out = dx * dy > 0 ? 1 : 0
  return { d: `M${cx + dx * r} ${cy}H${cx + dx * R}A${R} ${R} 0 0 ${out} ${cx} ${cy + dy * R}V${cy + dy * r}${r ? `A${r} ${r} 0 0 ${1 - out} ${cx + dx * r} ${cy}` : ''}z` }
}
const half = (x, y, r, up) => ({ d: `M${x} ${y}a${r} ${r} 0 0 ${up ? 1 : 0} ${2 * r} 0z` })

const KINDS = [
  // quarter rings around one corner, and a bar in the column they leave free
  (pick) => {
    const top = pick(2) === 0
    const cy = top ? 0 : H
    const dy = top ? 1 : -1
    const rings = [quarter(0, cy, 1, dy, 288, 240), quarter(0, cy, 1, dy, 192, 144), quarter(0, cy, 1, dy, 96)]
    const h = U * (1 + pick(3))
    return { shapes: [...rings, bar(W - 48, top ? H - h : 0, 48, h)], red: pick(4) }
  },
  // twelve discs, one to a module, in three sizes
  (pick) => {
    const shapes = []
    for (let i = 0; i < 12; i++) shapes.push(disc(U * (i % 4) + 48, U * Math.floor(i / 4) + 48, [16, 32, 48][pick(3)]))
    const red = pick(12)
    shapes[red] = disc(U * (red % 4) + 48, U * Math.floor(red / 4) + 48, 48)
    return { shapes, red }
  },
  // eight bars standing on the bottom line
  (pick) => {
    const tall = pick(8)
    const shapes = Array.from({ length: 8 }, (_, i) => {
      const h = i === tall ? H : 24 * (2 + pick(9))
      return bar(i * 48 + (i * 24) / 7, H - h, 24, h)
    })
    return { shapes, red: (tall + 1 + pick(6)) % 8 }
  },
  // one disc three modules high, and a stack of three in the last column
  (pick) => {
    const at = pick(3)
    const shapes = [disc(144, 144, 144)]
    for (let i = 0; i < 3; i++) shapes.push(i === at ? disc(W - 48, i * U + 48, 48) : bar(W - 48, i * U, 48, i === 2 ? U : 72))
    return { shapes, red: 1 + at }
  },
  // quarter discs, one to a module, each turned its own way
  (pick) => {
    const shapes = []
    for (let i = 0; i < 12; i++) {
      const [x, y, t] = [U * (i % 4), U * Math.floor(i / 4), pick(4)]
      shapes.push(quarter(t % 2 ? x + U : x, t > 1 ? y + U : y, t % 2 ? -1 : 1, t > 1 ? -1 : 1, U))
    }
    return { shapes, red: pick(12) }
  },
  // six bars lying flush left, ragged right, like lines of text
  (pick) => {
    const full = pick(6)
    const shapes = Array.from({ length: 6 }, (_, i) => bar(0, i * 48 + (i * 24) / 5, i === full ? W : 48 * (2 + pick(6)), 24))
    return { shapes, red: (full + 1 + pick(5)) % 6 }
  },
  // two half discs, one hanging and one standing, on a shared line
  (pick) => {
    const flip = pick(2)
    const shapes = flip
      ? [half(0, 192, 144, true), half(192, 192, 96, false), bar(0, 216, 168, 72), bar(312, 0, 72, 168)]
      : [half(96, 96, 144, false), half(0, 72, 72, true), bar(168, 0, 216, 72), bar(0, 264, W, 24)]
    return { shapes, red: 1 + pick(3) }
  },
]

// Chooses a kind of figure for each name, never one that either of the two before it had.
export function figures(names) {
  const used = []
  return names.map((name) => {
    const next = random(name)
    const pick = (n) => Math.floor(next() * n)
    let k = pick(KINDS.length)
    while (used.slice(-2).includes(k)) k = (k + 1) % KINDS.length
    used.push(k)
    return KINDS[k](pick)
  })
}

export default function Figure({ shapes, red }) {
  return (
    <svg className={s.figure} viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" aria-hidden="true" focusable="false">
      {shapes.map((p, i) => (
        <path key={i} d={p.d} className={i === red ? s.red : undefined} />
      ))}
    </svg>
  )
}
