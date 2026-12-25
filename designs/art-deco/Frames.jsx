// The gold line work around each scene. Every drawing is made for the left half
// and turned over for the right, so nothing here can be off the centre line.
import { memo } from 'react'
import { panel, stepped } from './geometry'
import s from './deco.module.css'

const f = (n) => +n.toFixed(1)
const line = (x1, y1, x2, y2) => `M${f(x1)} ${f(y1)}L${f(x2)} ${f(y2)}`
const polar = (cx, cy, r, deg) => {
  const a = (deg * Math.PI) / 180
  return [cx + r * Math.cos(a), cy - r * Math.sin(a)]
}
const arch = (cx, cy, r) => `M${f(cx - r)} ${f(cy)}A${f(r)} ${f(r)} 0 0 1 ${f(cx + r)} ${f(cy)}`

// A drawing is a list of [class, path], painted in order.
//   g gold line · h hairline · k black shape with a gold edge · b bronze shape · e emerald shape with a gold edge

// ---- beside the panel: w wide, h high, the panel is at x = w ----

function chevrons(w, h, L) {
  const out = []
  const c = w / 2
  const a = Math.min(78, w * 0.32)
  const top = L.head * 0.35
  let i = 0
  for (let y = top; y < h + a; y += 17, i++) {
    out.push([i % 5 === 0 ? 'g' : 'h', `M${f(c - a)} ${f(y + a * 0.7)}L${f(c)} ${f(y)}L${f(c + a)} ${f(y + a * 0.7)}`])
    if (i % 5 === 0) out.push(['b', `M${f(c)} ${f(y + 5)}l${f(a * 0.2)} ${f(a * 0.14)}v8l${f(-a * 0.2)} ${f(-a * 0.14)}l${f(-a * 0.2)} ${f(a * 0.14)}v-8Z`])
  }
  const rail = [10, 16, 30]
  rail.forEach((d, k) => [-1, 1].forEach((m) => out.push([k === 1 ? 'h' : 'g', line(c + m * (a + d), 0, c + m * (a + d), h)])))
  return out
}

function fans(w, h, L) {
  const out = []
  const cols = w > 230 ? 2 : 1
  const r = w / cols / 2
  const rows = Math.ceil(h / r) + 1
  for (let j = rows; j >= 0; j--) {
    const y = h - j * r + r
    for (let i = -1; i <= cols; i++) {
      const x = r + i * 2 * r + (j % 2 ? r : 0)
      if (x - r > w || x + r < 0) continue
      out.push(['k', `${arch(x, y, r)}Z`])
      out.push(['h', arch(x, y, r * 0.9) + arch(x, y, r * 0.34)])
      let rays = ''
      for (let d = 0; d <= 180; d += 15) {
        const [x1, y1] = polar(x, y, r * 0.34, d)
        const [x2, y2] = polar(x, y, r * 0.9, d)
        rays += line(x1, y1, x2, y2)
      }
      out.push(['h', rays])
      out.push(['b', `${arch(x, y, r * 0.2)}Z`])
    }
  }
  return out
}

function skyline(w, h, L) {
  const out = []
  // farthest and tallest first; each tower stands a little in front of the last
  const towers = [
    [0.86, 0.36, 0.8],
    [0.5, 0.34, 0.64],
    [0.68, 0.3, 0.47],
    [0.2, 0.32, 0.5],
    [0.38, 0.28, 0.33],
    [0.04, 0.28, 0.28],
    [0.9, 0.3, 0.24],
  ]
  const room = h - L.head * 0.4
  for (const [at, wide, tall] of towers) {
    const x = w * at
    const b = Math.max(22, (w * wide) / 2)
    const y = h - room * tall
    const steps = { n: 3, dx: b * 0.2, dy: room * tall * 0.07 }
    out.push(['g', line(x, y, x, y - room * 0.075) + line(x - 3, y, x - 3, y - room * 0.03) + line(x + 3, y, x + 3, y - room * 0.03)])
    out.push(['k', stepped(x - b, x + b, y, h + 4, steps)])
    let flutes = ''
    for (let d = 0; d < b - 4; d += 6) {
      const inset = Math.max(0, Math.ceil((d + 4 - (b - 3 * steps.dx)) / steps.dx))
      const from = y + inset * steps.dy + 7
      flutes += line(x + d, from, x + d, h)
      if (d) flutes += line(x - d, from, x - d, h)
    }
    out.push(['h', flutes])
  }
  return out
}

function fountain(w, h, L) {
  const out = []
  const c = w / 2
  const tiers = 4
  const top = L.head * 0.6
  const gap = (h - top) / tiers
  for (let t = 0; t < tiers; t++) {
    const y = top + t * gap
    const reach = (w / 2 - 6) * (0.55 + (0.45 * t) / (tiers - 1))
    for (let j = 1; j <= 7; j++) {
      const r = (reach * j) / 14
      const fall = gap * 0.12 + ((gap * 0.62 * j) / 7) * (0.5 + 0.5 * Math.sin((j / 7) * Math.PI * 0.5))
      const y0 = y + (reach / 2 - r)
      const d = [1, -1]
        .map((m) => `M${f(c)} ${f(y + reach / 2 + gap)}V${f(y0 + r)}A${f(r)} ${f(r)} 0 0 ${m > 0 ? 1 : 0} ${f(c + m * 2 * r)} ${f(y0 + r)}V${f(y0 + r + fall)}`)
        .join('')
      out.push([j === 7 || j === 4 ? 'g' : 'h', d])
    }
    out.push(['b', `M${f(c)} ${f(y - 26)}l5 20l-5 8l-5 -8Z`])
  }
  return out
}

function lozenges(w, h, L) {
  const out = []
  const c = w / 2
  // a quarter sun in each corner of the screen
  const r = Math.min(w * 0.98, h * 0.27)
  for (const [y, m] of [[0, -1], [h, 1]]) {
    let rays = ''
    for (let i = 0; i <= 18; i++) {
      const a = i * 5
      const [x1, y1] = polar(0, 0, r * 0.26, a)
      const [x2, y2] = polar(0, 0, i % 2 ? r * 0.8 : r, a)
      rays += line(x1, y + m * y1, x2, y + m * y2)
    }
    out.push(['h', rays])
    const q = (k) => `M0 ${f(y - m * r * k)}A${f(r * k)} ${f(r * k)} 0 0 ${m > 0 ? 1 : 0} ${f(r * k)} ${f(y)}`
    out.push(['g', q(0.26) + q(0.2) + q(0.8)])
  }
  // and a chain of nested diamonds between them
  const a = Math.min(w * 0.36, 90)
  const b = a * 1.35
  const n = Math.max(1, Math.round((h - 2 * r) / (2 * b)))
  const from = h / 2 - n * b
  for (let i = 0; i < n; i++) {
    const y = from + b + i * 2 * b
    ;[1, 0.86, 0.62, 0.5, 0.26].forEach((k, j) =>
      out.push([j === 4 ? 'b' : j === 0 || j === 2 ? 'g' : 'h', `M${f(c)} ${f(y - b * k)}L${f(c + a * k)} ${f(y)}L${f(c)} ${f(y + b * k)}L${f(c - a * k)} ${f(y)}Z`])
    )
  }
  return out
}

// A fluted column with a stepped head and foot.
function column(c, half, y0, y1) {
  const out = []
  const head = Math.min(76, (y1 - y0) * 0.12)
  out.push(['k', stepped(c - half, c + half, y0 + head * 0.7, y1 - head * 0.5, {})])
  let flutes = ''
  const n = Math.max(2, Math.round(half / 6.5))
  for (let i = -n + 1; i < n; i++) flutes += line(c + (i * half) / n, y0 + head, c + (i * half) / n, y1 - head * 0.8)
  out.push(['h', flutes])
  const cap = half * 0.36
  for (let i = 0; i < 3; i++) out.push(['k', stepped(c - half - cap + i * (cap / 3), c + half + cap - i * (cap / 3), y0 + (i * head) / 3, y0 + ((i + 1) * head) / 3, {})])
  for (let i = 0; i < 2; i++) out.push(['k', stepped(c - half - cap + i * (cap / 2), c + half + cap - i * (cap / 2), y1 - ((i + 1) * head) / 3, y1 - (i * head) / 3, {})])
  return out
}

const SIDES = [chevrons, fans, skyline, fountain, lozenges]

// ---- on a phone: a band above and below the panel, w is half the screen, the centre is at x = w ----

const BANDS = [
  (w, h) => {
    const out = []
    for (let i = 0; i < 16; i++) out.push([i % 4 === 0 ? 'g' : 'h', line(w - i * 14, 4, w - i * 14 - h * 0.7, h)])
    return out
  },
  (w, h) => {
    const out = []
    const r = h * 0.86
    for (let i = 4; i >= 0; i--) {
      const x = w - i * r * 1.5
      out.push(['k', `${arch(x, h, r)}Z`])
      let rays = arch(x, h, r * 0.34)
      for (let d = 0; d <= 180; d += 18) {
        const [x1, y1] = polar(x, h, r * 0.34, d)
        const [x2, y2] = polar(x, h, r * 0.88, d)
        rays += line(x1, y1, x2, y2)
      }
      out.push(['h', rays])
    }
    return out
  },
  (w, h) => {
    const out = []
    ;[0.92, 0.5, 0.74, 0.36, 0.6, 0.28, 0.44].forEach((k, i) => {
      const x = w - i * 29
      out.push(['k', stepped(x - 17, x + 17, h - h * k, h + 2, { n: 2, dx: 5, dy: h * 0.1 })])
      out.push(['h', [-4, 0, 4].map((d) => line(x + d, h - h * k + 4, x + d, h)).join('')])
    })
    return out
  },
  (w, h) => {
    const out = []
    for (let i = 0; i < 4; i++)
      for (let j = 1; j <= 5; j++) {
        const r = (h * 0.46 * j) / 5
        const x = w - i * h * 1.9
        const y = h * 0.52
        out.push([j === 5 || j === 3 ? 'g' : 'h', `M${f(x)} ${f(h)}V${f(y)}A${f(r)} ${f(r)} 0 0 0 ${f(x - 2 * r)} ${f(y)}V${f(y + r * 0.7)}M${f(x)} ${f(h)}V${f(y)}A${f(r)} ${f(r)} 0 0 1 ${f(x + 2 * r)} ${f(y)}V${f(y + r * 0.7)}`])
      }
    return out
  },
  (w, h) => {
    const out = []
    for (let i = 0; i < 6; i++) {
      const x = w - i * h * 0.9
      ;[0.46, 0.36, 0.2].forEach((k, j) => out.push([j === 2 ? 'b' : j ? 'h' : 'g', `M${f(x)} ${f(h / 2 - h * k)}L${f(x + h * k)} ${f(h / 2)}L${f(x)} ${f(h / 2 + h * k)}L${f(x - h * k)} ${f(h / 2)}Z`]))
    }
    return out
  },
]
const sunBand = (w, h) => {
  const out = []
  for (let i = 0; i <= 24; i++) {
    const a = 90 + i * 3.7
    const [x1, y1] = polar(w, h + 6, 18, a)
    const [x2, y2] = polar(w, h + 6, i % 2 ? h * 1.5 : w * 1.05, a)
    out.push([i % 2 ? 'h' : 'g', line(x1, y1, x2, y2)])
  }
  return out
}
const dotBand = (w, h) => {
  const out = []
  ;[0.2, 0.32, 0.8].forEach((k, i) => out.push([i === 1 ? 'h' : 'g', line(0, h * k, w, h * k)]))
  for (let i = 0; i < 18; i++) out.push(['b', `M${f(w - i * 12 - 2.5)} ${f(h * 0.56)}a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0 -5 0Z`])
  return out
}

const Draw = ({ list }) => list.map(([c, d], i) => <path key={i} className={s[c]} d={d} />)
const Pair = ({ W, children }) => (
  <>
    <g>{children}</g>
    <g transform={`translate(${W} 0) scale(-1 1)`}>{children}</g>
  </>
)

// Rays from the middle of the bottom edge. Each has its twin, and the twins are drawn together.
function Rays({ cx, y, from, len, count, wedge }) {
  const half = []
  for (let i = 0; i < count; i++) {
    const a = 90 - ((i + 0.5) * 90) / count
    const [x1, y1] = polar(cx, y, from, a)
    const [x2, y2] = polar(cx, y, len, a)
    half.push(<path key={i} className={`${i % 3 === 1 ? s.g : s.h} ${s.ray}`} style={{ '--i': i }} pathLength="1" d={line(x1, y1, x2, y2)} />)
  }
  const beams = []
  if (wedge)
    for (let i = 0; i < 9; i++) {
      const [x1, y1] = polar(cx, y, len, 90 - i * 10 - 2.5)
      const [x2, y2] = polar(cx, y, len, 90 - i * 10 - 7.5)
      beams.push(<path key={`b${i}`} className={s.beam} d={`M${cx} ${y}L${f(x1)} ${f(y1)}L${f(x2)} ${f(y2)}Z`} />)
    }
  return (
    <Pair W={cx * 2}>
      {beams}
      {half}
    </Pair>
  )
}

function Frame({ scene, L }) {
  const { W, H, cx, phone, tablet, head } = L
  const p = panel(scene, L)
  const kind = scene.kind
  const far = Math.hypot(cx, H) * 1.02

  if (p.bare)
    return (
      <svg className={s.frame} width={W} height={H} aria-hidden="true">
        {Array.from({ length: Math.ceil(far / 15) }, (_, i) => (
          <path key={i} className={i % 6 < 2 ? s.g : s.h} opacity={i % 6 < 2 ? 0.5 : 0.75} d={arch(cx, H, 60 + i * 15)} />
        ))}
      </svg>
    )

  const x0 = cx - p.half
  const x1 = cx + p.half
  const box = (grow, cls, d = 0) => (
    <path
      className={s[cls]}
      d={stepped(x0 - grow, x1 + grow, p.y0 - (kind === 'prologue' || kind === 'finale' ? grow * 0.75 : grow), p.y1 + (p.y1 > H ? 4 : grow), p.steps, d)}
    />
  )

  let behind = null
  if (kind === 'prologue' || kind === 'finale') behind = <Rays cx={cx} y={H} from={40} len={far} count={kind === 'finale' ? 45 : 36} wedge={kind === 'finale'} />
  else if (phone) {
    const band = kind === 'act' ? BANDS[scene.act % BANDS.length] : kind === 'company' ? dotBand : sunBand
    const list = <Draw list={band(cx, p.band)} />
    behind = (
      <Pair W={W}>
        <g transform={`translate(0 ${head})`}>{list}</g>
        <g transform={`translate(0 ${H}) scale(1 -1)`}>{list}</g>
      </Pair>
    )
  } else if (kind === 'act') behind = <Pair W={W}><Draw list={SIDES[scene.act % SIDES.length](x0 - 14, H, L)} /></Pair>

  // bands of the stepped frame, widest first
  const grows = phone ? [5] : kind === 'prologue' ? (tablet ? [42, 28, 14] : [66, 44, 22]) : kind === 'finale' ? [44, 30, 14] : [12]

  const columns = () => {
    const side = x0 - grows[0]
    const half = kind === 'company' ? Math.min(64, side * 0.27) : tablet ? 13 : 38
    const at = kind === 'company' ? side / 2 : tablet ? 22 : 66
    const top = kind === 'company' ? head * 0.55 : tablet ? 60 : 40
    return (
      <Pair W={W}>
        <Draw list={column(at, half, top, H - (kind === 'company' ? 24 : -4))} />
        {kind === 'company' && <Draw list={[['g', line(0, H - 24, cx, H - 24) + line(0, H - 12, cx, H - 12)], ['h', line(0, H - 18, cx, H - 18)]]} />}
      </Pair>
    )
  }

  return (
    <svg className={s.frame} width={W} height={H} aria-hidden="true">
      {behind}
      {!phone && (kind === 'prologue' || kind === 'company') && columns()}
      {grows.map((g, i) => (
        <g key={g}>
          {box(g, 'k')}
          {grows.length > 1 && box(g, 'h', 5)}
        </g>
      ))}
      {kind === 'company' && !phone && H >= 600 && (
        // the entablature the columns carry
        <>
          {[0, 1, 2].map((i) => (
            <path key={i} className={s.k} d={stepped(x0 - 30 + i * 9, x1 + 30 - i * 9, p.y0 - 36 + i * 12, p.y0 - 24 + i * 12, {})} />
          ))}
        </>
      )}
      {box(0, 'e')}
      {box(0, 'q', 6)}
    </svg>
  )
}
export default memo(Frame)

// The low sun at the foot of the title card.
export function Sun({ className }) {
  const rays = []
  for (let i = 0; i < 16; i++) {
    const a = 90 - (i + 0.5) * 5.625
    const [x1, y1] = polar(0, 0, 34, a)
    const [x2, y2] = polar(0, 0, i % 2 ? 74 : i % 4 ? 96 : 118, a)
    rays.push(<path key={i} className={`${i % 2 ? s.h : s.g} ${s.ray}`} style={{ '--i': i }} pathLength="1" d={line(x1, y1, x2, y2)} />)
  }
  return (
    <svg className={className} viewBox="-122 -122 244 123" aria-hidden="true">
      <g>{rays}</g>
      <g transform="scale(-1 1)">{rays}</g>
      <path className={s.b} d={`${arch(0, 0, 16)}Z`} />
      <path className={s.g} d={arch(0, 0, 22) + arch(0, 0, 28)} />
    </svg>
  )
}

// A short rule with a diamond at its middle.
export const Rule = ({ className = '' }) => (
  <svg className={`${s.rule} ${className}`} viewBox="-90 -8 180 16" aria-hidden="true">
    <path className={s.g} d="M-88 0H-14M14 0H88" />
    <path className={s.h} d="M-66 4H-18M66 4H18M-66 -4H-18M66 -4H18" />
    <path className={s.b} d="M0 -7L7 0L0 7L-7 0Z" />
  </svg>
)

// A medallion for one project. Its pattern is worked out from the project's name,
// so the same project always wears the same one and neighbours never match.
export function Medallion({ name, index }) {
  let h = 7
  for (const c of name) h = (h * 31 + c.codePointAt(0)) >>> 0
  const kind = index % 3
  const fold = [12, 16, 20][h % 3]
  const turn = 360 / fold
  const around = (cls, d, n = fold, off = 0) =>
    Array.from({ length: n }, (_, i) => <path key={`${cls}${d.length}${off}${i}`} className={s[cls]} transform={`rotate(${f((i * 360) / n + off)})`} d={d} />)
  const half = Math.tan((turn * Math.PI) / 360)
  const at = (r) => f(r * half)
  const ring = (r) => <circle key={`r${r}`} className={s.h} r={r} />
  return (
    <svg className={s.medallion} viewBox="-100 -100 200 200" aria-hidden="true">
      <circle className={s.k} r="98" />
      <circle className={s.g} r="93" />
      {kind === 0 && (
        // a sunburst of folded spikes
        <>
          {around('b', `M0 -88L${at(44)} -44L0 -36Z`)}
          {around('g', `M0 -88L${at(44)} -44L0 -36L-${at(44)} -44Z`)}
          {around('h', 'M0 -88V-62', fold, turn / 2)}
          {ring(36)}
        </>
      )}
      {kind === 1 && (
        // a ring of shells
        <>
          {around('g', `M-${at(66)} -66A${at(66)} ${at(66)} 0 0 1 ${at(66)} -66L0 -34Z`)}
          {around('h', `M0 -34V-${f(66 + 66 * half)}M0 -34L${f(at(66) * 0.55)} -${f(66 + 66 * half * 0.8)}M0 -34L-${f(at(66) * 0.55)} -${f(66 + 66 * half * 0.8)}`)}
          {ring(88)}
          {ring(34)}
          {ring(30)}
        </>
      )}
      {kind === 2 && (
        // chevrons turning about the centre
        <>
          {[88, 76, 64, 52].map((r, j) => around(j % 2 ? 'h' : 'g', `M-${at(r - 10)} -${r - 10}L0 -${r}L${at(r - 10)} -${r - 10}`, fold, j % 2 ? turn / 2 : 0))}
          {ring(40)}
          {ring(36)}
        </>
      )}
      <circle className={s.e} r="26" />
      {around('g', 'M0 -8L3 -14L0 -22L-3 -14Z', 8 + 2 * (h % 2))}
      <circle className={s.b} r="4.5" />
    </svg>
  )
}

// The small marks on the indicator for scenes that are not acts.
export function Mark({ kind }) {
  return (
    <svg className={s.mark} viewBox="-10 -10 20 20" aria-hidden="true">
      {kind === 'prologue' && <path d="M-8 5H8M-4.5 5A4.5 4.5 0 0 1 4.5 5M0 -7V-3M-7 -3L-4.6 -.6M7 -3L4.6 -.6" />}
      {kind === 'interlude' && <path d="M0 -7L7 0L0 7L-7 0ZM0 -2.5L2.5 0L0 2.5L-2.5 0Z" />}
      {kind === 'company' && <path d="M-8 -4H-4M8 -4H4M-8 0H-4M8 0H4M-8 4H-4M8 4H4M-1 -4H1M-1 0H1M-1 4H1" />}
      {kind === 'finale' && <path d="M-3 0A3 3 0 1 0 3 0A3 3 0 1 0 -3 0ZM0 -8V-5M0 8V5M-8 0H-5M8 0H5M-5.7 -5.7L-3.6 -3.6M5.7 -5.7L3.6 -3.6M-5.7 5.7L-3.6 3.6M5.7 5.7L3.6 3.6" />}
    </svg>
  )
}

// The stepped border for small panels, as a border image, so that it fits any size of box.
export function borderImage(c, fill) {
  const steps = { n: 3, dx: 7, dy: 7, bn: 3 }
  const outer = stepped(1, 95, 1, 95, steps)
  const inner = stepped(1, 95, 1, 95, steps, 6)
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96"><path d="${outer}" fill="${fill}" stroke="${c.line}" stroke-width="1.5"/><path d="${inner}" fill="none" stroke="${c.line}" stroke-opacity=".55"/></svg>`
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`
}
