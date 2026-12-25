// The plates: eight simple forms in relief, drawn as SVG and lit from the upper left.
// Every plane's tone is worked out from the way it faces, then a lighting filter gives the whole its paper tooth.
export const KINDS = ['sheet', 'ribs', 'disc', 'stair', 'arches', 'layers', 'fan', 'cloth']

const TAU = Math.PI * 2
const LIGHT = -Math.PI * 0.75 // the light stands at the upper left
const f = (n) => Math.round(n * 10) / 10
const pts = (list) => `M${list.map(([x, y]) => `${f(x)} ${f(y)}`).join('L')}Z`
const circle = (x, y, r) => `M${f(x - r)} ${f(y)}a${f(r)} ${f(r)} 0 1 0 ${f(2 * r)} 0a${f(r)} ${f(r)} 0 1 0 ${f(-2 * r)} 0Z`
const arch = (x, y, w, h) => `M${f(x)} ${f(y + h)}V${f(y + w / 2)}a${f(w / 2)} ${f(w / 2)} 0 0 1 ${f(w)} 0V${f(y + h)}Z`

const channels = (hex) => {
  const h = hex.length === 4 ? [...hex.slice(1)].map((c) => c + c).join('') : hex.slice(1)
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16))
}
const mix = (a, b, t) => `#${a.map((v, i) => Math.round(v + (b[i] - v) * t).toString(16).padStart(2, '0')).join('')}`

// 0 is stone, 0.5 is shadow, 1 is the field with the light full on it
function toner({ stone, shadow, field }) {
  const a = channels(stone)
  const b = channels(shadow)
  const c = channels(field).map((v) => v + (255 - v) * 0.55)
  return (t) => (t < 0.5 ? mix(a, b, Math.max(0, t) * 2) : mix(b, c, Math.min(1, t) * 2 - 1))
}
const facing = (angle, base = 0.52, depth = 0.44) => base + depth * Math.cos(angle - LIGHT)

function random(seed) {
  let s = seed >>> 0 || 1
  return () => {
    s = (s + 0x6d2b79f5) >>> 0
    let t = Math.imul(s ^ (s >>> 15), 1 | s)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

// a straight gradient from one point to another; stops are [place, tone]
const Line = ({ id, from, to, stops, tone, ...rest }) => (
  <linearGradient id={id} gradientUnits="userSpaceOnUse" x1={f(from[0])} y1={f(from[1])} x2={f(to[0])} y2={f(to[1])} {...rest}>
    {stops.map(([o, t], i) => (
      <stop key={i} offset={o} stopColor={tone(t)} />
    ))}
  </linearGradient>
)

// a form standing up from what is behind it
const Raised = ({ d, fill, u, tone, lift = 14 }) => (
  <>
    <path d={d} transform={`translate(${lift} ${lift * 1.25})`} fill={tone(-0.2)} opacity="0.75" filter={`url(#${u}blur)`} />
    <path d={d} transform="translate(-2 -2)" fill={tone(1)} />
    <path d={d} fill={fill} />
  </>
)

// a form cut down into what is in front of it
const Sunk = ({ d, id, fill, u, tone, depth = 20 }) => (
  <>
    <clipPath id={id}>
      <path d={d} />
    </clipPath>
    <path d={d} transform="translate(3 3)" fill={tone(1)} />
    <g clipPath={`url(#${id})`}>
      <path d={d} fill={fill} />
      <path d={`M-200-200H1200V1200H-200Z${d}`} fillRule="evenodd" transform={`translate(${depth} ${depth * 1.2})`} fill={tone(-0.15)} opacity="0.8" filter={`url(#${u}blur)`} />
    </g>
  </>
)

const FORMS = {
  // one sheet, folded and opened again
  sheet({ u, tone, r }) {
    const n = 3 + Math.floor(r() * 2)
    const deep = 26 + r() * 22
    const w = 720 / n
    const turn = (r() - 0.5) * 13
    const edge = (i) => [140 + w * i, (i % 2 ? 1 : -1) * deep * 0.5]
    const cells = []
    for (let i = 0; i < n; i++)
      for (const half of [0, 1]) {
        const [x0, a] = edge(i)
        const [x1, b] = edge(i + 1)
        const y0 = half ? 505 : 110
        const y1 = half ? 895 : 505
        // the cross-fold runs level, so the zigzag dies away towards it
        const k = [half ? 0.4 : 1, half ? 1 : 0.4]
        const lit = i % 2 === (half ? 1 : 0)
        cells.push({
          d: pts([[x0, y0 + a * k[0]], [x1, y0 + b * k[0]], [x1, y1 + b * k[1]], [x0, y1 + a * k[1]]]),
          from: [x0, half ? y1 : y0],
          to: [x1, half ? y0 : y1],
          stops: lit ? [[0, 0.98], [0.6, 0.86], [1, 0.7]] : [[0, 0.34], [0.45, 0.5], [1, 0.72]],
          id: `${u}c${i}${half}`,
        })
      }
    const top = Array.from({ length: n + 1 }, (_, i) => [edge(i)[0], 110 + edge(i)[1]])
    const foot = Array.from({ length: n + 1 }, (_, i) => [edge(i)[0], 895 + edge(i)[1]]).reverse()
    return {
      outline: pts([...top, ...foot]),
      turn,
      body: (
        <>
          <defs>
            {cells.map((c) => (
              <Line key={c.id} {...c} d={undefined} tone={tone} />
            ))}
          </defs>
          {cells.map((c) => (
            <path key={c.id} d={c.d} fill={`url(#${c.id})`} stroke={`url(#${c.id})`} strokeWidth="1" />
          ))}
          <path d={`M${top.map(([x, y]) => `${f(x)} ${f(505 + (y - 110) * 0.4)}`).join('L')}`} fill="none" stroke={tone(1)} strokeWidth="2.5" opacity="0.8" />
        </>
      ),
    }
  },

  // fluting, with a second field of it turned across the first
  ribs({ u, tone, r }) {
    const shape = Math.floor(r() * 3)
    const outline = [circle(500, 500, 410), arch(170, 70, 660, 860), 'M130 130H870V870H130Z'][shape]
    const pitch = 46 + r() * 26
    const turn = [0, 90, -45, 45][Math.floor(r() * 4)]
    const cy = shape === 1 ? 480 : 500
    const inner = shape === 2 ? circle(500, cy, 235) : circle(500, cy, 215)
    const flute = (a) => {
      // the lit side of each rib changes with the way the fluting runs
      const side = Math.cos((a * Math.PI) / 180 - LIGHT)
      const s = side >= 0 ? 1 : -1
      const stops = [[0, 0.12], [0.1, 0.42], [0.34, 0.92], [0.5, 0.98], [0.74, 0.7], [0.92, 0.34], [1, 0.12]]
      return s < 0 ? stops : stops.map(([o, t]) => [1 - o, t]).reverse()
    }
    return {
      outline,
      body: (
        <>
          <defs>
            <Line id={`${u}a`} from={[0, 0]} to={[pitch, 0]} stops={flute(turn)} tone={tone} spreadMethod="repeat" gradientTransform={`rotate(${turn} 500 500)`} />
            <Line id={`${u}b`} from={[0, 0]} to={[pitch, 0]} stops={flute(turn + 90)} tone={tone} spreadMethod="repeat" gradientTransform={`rotate(${turn + 90} 500 500)`} />
            <linearGradient id={`${u}v`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor={tone(1)} stopOpacity="0.55" />
              <stop offset="0.5" stopColor={tone(0.5)} stopOpacity="0.1" />
              <stop offset="1" stopColor={tone(0)} stopOpacity="0.55" />
            </linearGradient>
          </defs>
          <path d={outline} fill={`url(#${u}a)`} />
          <path d={outline} fill={`url(#${u}v)`} />
          <Sunk d={inner} id={`${u}k`} fill={`url(#${u}b)`} u={u} tone={tone} depth={16} />
        </>
      ),
    }
  },

  // a shallow dish, its hollow set off centre
  disc({ u, tone, r }) {
    const a = r() * TAU
    const far = 40 + r() * 55
    const r2 = 235 + r() * 70
    const [x, y] = [500 + Math.cos(a) * far, 500 + Math.sin(a) * far]
    const d = r2 * 0.72
    return {
      outline: circle(500, 500, 420),
      body: (
        <>
          <defs>
            <Line id={`${u}a`} from={[205, 205]} to={[795, 795]} stops={[[0, 1], [0.45, 0.78], [1, 0.3]]} tone={tone} />
            <Line id={`${u}b`} from={[x - d, y - d]} to={[x + d, y + d]} stops={[[0, 0.16], [0.5, 0.6], [1, 1]]} tone={tone} />
            <Line id={`${u}c`} from={[205, 205]} to={[795, 795]} stops={[[0, 0.62], [0.5, 0.8], [1, 0.9]]} tone={tone} />
          </defs>
          <circle cx="500" cy="500" r="420" fill={`url(#${u}c)`} />
          <circle cx="502" cy="502" r="404" fill={`url(#${u}a)`} />
          <Sunk d={circle(x, y, r2)} id={`${u}k`} fill={`url(#${u}b)`} u={u} tone={tone} depth={18} />
        </>
      ),
    }
  },

  // a flight of steps seen from above
  stair({ u, tone, r }) {
    const n = 5 + Math.floor(r() * 3)
    const flip = r() < 0.5
    const wide = 2.6 + r() * 1.2 // how broad the flight is, in steps
    const rise = 0.72
    const at = (x, y, z) => [(x - y) * 0.866, (x + y) * 0.5 - z * rise]
    // find the scale that brings the whole flight into the plate
    const corners = [[0, 0, n], [1, 0, n], [n, 0, 1], [n, wide, 0], [0, wide, 0], [0, wide, n], [n, 0, 0], [n, wide, 1], [1, wide, n]].map((p) => at(...p))
    const xs = corners.map((c) => c[0])
    const ys = corners.map((c) => c[1])
    const [l, rr, t, b] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]
    const k = Math.min(840 / (rr - l), 840 / (b - t))
    const p = (x, y, z) => {
      const [a, c] = at(x, y, z)
      const px = 500 + (a - (l + rr) / 2) * k
      return [flip ? 1000 - px : px, 500 + (c - (t + b) / 2) * k]
    }
    // turned over, the flight's risers face the light and its flank looks away
    const [riser, flank] = flip ? [0.66, 0.2] : [0.22, 0.62]
    const steps = Array.from({ length: n }, (_, i) => i) // 0 is the top step
    const side = [p(0, wide, 0), p(0, wide, n)]
    for (const i of steps) side.push(p(i + 1, wide, n - i), p(i + 1, wide, n - i - 1))
    const outline = pts([...steps.flatMap((i) => (i ? [] : [p(0, wide, 0), p(0, wide, n), p(0, 0, n), p(1, 0, n)])), ...steps.slice(1).flatMap((i) => [p(i, 0, n - i), p(i + 1, 0, n - i)]), p(n, 0, 0), p(n, wide, 0)])
    return {
      outline,
      body: (
        <>
          <defs>
            {steps.map((i) => (
              <Line key={i} id={`${u}t${i}`} from={p(i, 0, n - i)} to={p(i + 1, 0, n - i)} stops={[[0, i ? 0.6 : 0.92], [0.4, 0.9], [1, 1]]} tone={tone} />
            ))}
            {steps.map((i) => (
              <Line key={i} id={`${u}r${i}`} from={p(i + 1, wide, n - i)} to={p(i + 1, 0, n - i)} stops={[[0, riser + 0.12], [1, riser - 0.08]]} tone={tone} />
            ))}
            <Line id={`${u}s`} from={p(0, wide, n)} to={p(n * 0.6, wide, 0)} stops={[[0, flank + 0.2], [1, flank - 0.14]]} tone={tone} />
          </defs>
          <path d={pts(side)} fill={`url(#${u}s)`} />
          {steps.map((i) => (
            <g key={i}>
              <path d={pts([p(i, 0, n - i), p(i + 1, 0, n - i), p(i + 1, wide, n - i), p(i, wide, n - i)])} fill={`url(#${u}t${i})`} />
              <path d={pts([p(i + 1, 0, n - i), p(i + 1, wide, n - i), p(i + 1, wide, n - i - 1), p(i + 1, 0, n - i - 1)])} fill={`url(#${u}r${i})`} />
              <path d={`M${[p(i + 1, 0, n - i), p(i + 1, wide, n - i)].map((q) => q.map(f).join(' ')).join('L')}`} stroke={tone(1)} strokeWidth="2.5" fill="none" />
            </g>
          ))}
        </>
      ),
    }
  },

  // doorways cut one inside another
  arches({ u, tone, r }) {
    const n = 3 + Math.floor(r() * 3)
    const lean = (r() - 0.5) * 60
    const list = Array.from({ length: n }, (_, i) => {
      const t = (i + 1) / (n + 0.6)
      const w = 640 * (1 - t * 0.86)
      const h = 820 * (1 - t * 0.72)
      return { d: arch(500 - w / 2 + lean * t, 910 - h, w, h + 40), x: 500 - w / 2 + lean * t, y: 910 - h, w, h, t }
    })
    return {
      outline: arch(160, 60, 680, 860),
      body: (
        <>
          <defs>
            <clipPath id={`${u}w`}>
              <path d={arch(160, 60, 680, 860)} />
            </clipPath>
            <Line id={`${u}a`} from={[180, 90]} to={[820, 920]} stops={[[0, 1], [0.6, 0.86], [1, 0.62]]} tone={tone} />
            {list.map((a, i) => (
              <Line key={i} id={`${u}g${i}`} from={[a.x, a.y]} to={[a.x + a.w, a.y + a.h]} stops={[[0, 0.62 - a.t * 0.42], [1, 0.98 - a.t * 0.3]]} tone={tone} />
            ))}
          </defs>
          <path d={arch(160, 60, 680, 860)} fill={`url(#${u}a)`} />
          <g clipPath={`url(#${u}w)`}>
            {list.map((a, i) => (
              <Sunk key={i} d={a.d} id={`${u}k${i}`} fill={`url(#${u}g${i})`} u={u} tone={tone} depth={22 - i * 2} />
            ))}
          </g>
        </>
      ),
    }
  },

  // sheets cut to one wandering outline, laid smaller on larger
  layers({ u, tone, r }) {
    const waves = [2, 3, 5].map((m) => ({ m, a: (r() * 0.5 + 0.5) * (0.16 / m), p: r() * TAU }))
    const n = 5 + Math.floor(r() * 2)
    const drift = r() * TAU
    const ring = (i) => {
      const t = i / n
      const size = 400 * (1 - t * 0.88)
      const [cx, cy] = [500 + Math.cos(drift) * 95 * t, 500 + Math.sin(drift) * 95 * t]
      return pts(
        Array.from({ length: 72 }, (_, k) => {
          const a = (k / 72) * TAU
          const q = size * (1 + waves.reduce((sum, w) => sum + w.a * Math.cos(w.m * a + w.p + t * 0.9), 0))
          return [cx + Math.cos(a) * q, cy + Math.sin(a) * q]
        })
      )
    }
    const rings = Array.from({ length: n }, (_, i) => ring(i))
    return {
      outline: rings[0],
      body: (
        <>
          <defs>
            {rings.map((_, i) => (
              <Line key={i} id={`${u}g${i}`} from={[200, 200]} to={[800, 800]} stops={[[0, 0.7 + i * 0.05], [1, 0.42 + i * 0.08]]} tone={tone} />
            ))}
          </defs>
          <path d={rings[0]} fill={`url(#${u}g0)`} />
          {rings.slice(1).map((d, i) => (
            <Raised key={i} d={d} fill={`url(#${u}g${i + 1})`} u={u} tone={tone} lift={13} />
          ))}
        </>
      ),
    }
  },

  // a pleated round, every pleat turned a little further from the light
  fan({ u, tone, r }) {
    const n = 22 + Math.floor(r() * 6) * 2
    const spin = r() * TAU
    const hub = 62 + r() * 60
    const on = (a, q) => [500 + Math.cos(a) * q, 500 + Math.sin(a) * q]
    const faces = []
    const rim = []
    for (let i = 0; i < n; i++) {
      const a = spin + (i / n) * TAU
      const m = a + TAU / n / 2
      const b = a + TAU / n
      rim.push(on(a, 420), on(m, 398))
      faces.push([a, m, m - Math.PI / 2], [m, b, m + Math.PI / 2])
    }
    return {
      outline: pts(rim),
      body: (
        <>
          <defs>
            <radialGradient id={`${u}h`} gradientUnits="userSpaceOnUse" cx="500" cy="500" r="420">
              <stop offset="0.12" stopColor={tone(-0.2)} stopOpacity="0.5" />
              <stop offset="0.55" stopColor={tone(0.3)} stopOpacity="0.06" />
              <stop offset="1" stopColor={tone(1)} stopOpacity="0.28" />
            </radialGradient>
            <Line id={`${u}a`} from={[500 - hub, 500 - hub]} to={[500 + hub, 500 + hub]} stops={[[0, 1], [1, 0.5]]} tone={tone} />
          </defs>
          {faces.map(([a, b, way], i) => {
            const d = pts([on(a, 20), on(a, i % 2 ? 398 : 420), on(b, i % 2 ? 420 : 398), on(b, 20)])
            const c = tone(facing(way))
            return <path key={i} d={d} fill={c} stroke={c} strokeWidth="1" />
          })}
          <path d={pts(rim)} fill={`url(#${u}h)`} />
          <Raised d={circle(500, 500, hub)} fill={`url(#${u}a)`} u={u} tone={tone} lift={12} />
        </>
      ),
    }
  },

  // a length of cloth hanging in folds
  cloth({ u, tone, r }) {
    const n = 7 + Math.floor(r() * 3)
    const cuts = [0]
    for (let i = 0; i < n; i++) cuts.push(cuts[i] + 0.65 + r() * 0.8)
    const p1 = r() * TAU
    const p2 = r() * TAU
    const sway = 14 + r() * 16
    const total = cuts[n]
    // each fold's edge wanders down the cloth, and the wandering grows towards the hem
    const edge = (i, y) => {
      const t = (y - 90) / 820
      const x = 150 + (cuts[i] / total) * 700
      const loose = i === 0 || i === n ? 0.45 : 1
      return x + loose * sway * (0.25 + t) * Math.sin(t * 3.4 + p1 + i * 1.1) + loose * 9 * Math.sin(t * 7 + p2 + i * 2.3) * t
    }
    const ys = Array.from({ length: 13 }, (_, i) => 90 + (820 * i) / 12)
    const hem = (i) => 905 + (i % 2 ? 12 : -8)
    const folds = Array.from({ length: n }, (_, i) => {
      const left = ys.map((y) => [edge(i, y), y])
      const right = ys.map((y) => [edge(i + 1, y), y]).reverse()
      left[12][1] = hem(i)
      right[0][1] = hem(i + 1)
      return { d: pts([...left, ...right]), id: `${u}f${i}`, soft: r() * 0.16 }
    })
    return {
      outline: pts([...ys.map((y) => [edge(0, y), y]), ...folds.map((_, i) => [edge(i + 1, 910), hem(i + 1)]), ...ys.map((y) => [edge(n, y), y]).reverse()]),
      body: (
        <>
          <defs>
            {folds.map(({ id, soft }) => (
              <linearGradient key={id} id={id} x1="0" y1="0.02" x2="1" y2="0">
                {[[0, 0.2 + soft], [0.16, 0.6], [0.4, 0.98 - soft], [0.62, 0.84 - soft], [0.86, 0.42], [1, 0.08 + soft]].map(([o, t]) => (
                  <stop key={o} offset={o} stopColor={tone(t)} />
                ))}
              </linearGradient>
            ))}
            <linearGradient id={`${u}v`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor={tone(1)} stopOpacity="0.62" />
              <stop offset="0.4" stopColor={tone(0.8)} stopOpacity="0.1" />
              <stop offset="1" stopColor={tone(0)} stopOpacity="0.3" />
            </linearGradient>
          </defs>
          {folds.map(({ d, id }) => (
            <path key={id} d={d} fill={`url(#${id})`} stroke={`url(#${id})`} strokeWidth="1.5" />
          ))}
          {folds.map(({ d, id }) => (
            <path key={id} d={d} fill={`url(#${u}v)`} />
          ))}
        </>
      ),
    }
  },
}

export function Plate({ kind, seed, id, colors, className }) {
  const tone = toner(colors)
  const u = `${id}-`
  const { outline, body, turn = 0 } = FORMS[kind]({ u, tone, r: random(seed) })
  return (
    <svg className={className} viewBox="0 0 1000 1000" aria-hidden="true" focusable="false" data-plate={kind}>
      <defs>
        <filter id={`${u}blur`} x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="13" />
        </filter>
        <filter id={`${u}far`} x="-40%" y="-40%" width="180%" height="180%">
          <feGaussianBlur stdDeviation="38" />
        </filter>
        <filter id={`${u}tooth`} filterUnits="userSpaceOnUse" x="0" y="0" width="1000" height="1000" colorInterpolationFilters="sRGB">
          <feTurbulence type="fractalNoise" baseFrequency="0.2" numOctaves="3" seed={seed % 97} />
          {/* stretched, then softened: a noise of few levels would light up as a mesh */}
          <feColorMatrix values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 3.6 0 0 0 -1.3" />
          <feGaussianBlur stdDeviation="1.7" />
          <feDiffuseLighting surfaceScale="0.62" diffuseConstant="1.13" lightingColor="#fff" result="light">
            <feDistantLight azimuth="225" elevation="62" />
          </feDiffuseLighting>
          <feComposite in="SourceGraphic" in2="light" operator="arithmetic" k1="1" result="lit" />
          <feComposite in="lit" in2="SourceAlpha" operator="in" />
        </filter>
      </defs>
      <g transform={turn ? `rotate(${f(turn)} 500 500)` : undefined}>
        <path d={outline} transform="translate(44 62)" fill={tone(-0.1)} opacity="0.62" filter={`url(#${u}far)`} />
        <path d={outline} transform="translate(9 13)" fill={tone(-0.1)} opacity="0.6" filter={`url(#${u}blur)`} />
        <g filter={`url(#${u}tooth)`}>{body}</g>
      </g>
    </svg>
  )
}

// The last plate is a plain disc of the ground's own tone: the page ends inside it.
export function Ground({ id, colors, className }) {
  const tone = toner(colors)
  return (
    <svg className={className} viewBox="0 0 1000 1000" aria-hidden="true" focusable="false">
      <defs>
        <filter id={`${id}-far`} x="-40%" y="-40%" width="180%" height="180%">
          <feGaussianBlur stdDeviation="38" />
        </filter>
        <linearGradient id={`${id}-a`} x1="0.1" y1="0.1" x2="0.9" y2="0.9">
          <stop offset="0" stopColor={tone(1)} />
          <stop offset="0.5" stopColor={tone(0.62)} />
          <stop offset="1" stopColor={tone(0.22)} />
        </linearGradient>
      </defs>
      <circle cx="544" cy="560" r="410" fill={tone(-0.1)} opacity="0.6" filter={`url(#${id}-far)`} />
      <circle cx="500" cy="500" r="420" fill={colors.shadow} />
      <circle data-shade cx="500" cy="500" r="420" fill={`url(#${id}-a)`} />
    </svg>
  )
}
