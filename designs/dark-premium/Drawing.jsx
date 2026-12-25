// One-pixel line diagrams, 800 by 500. Each is drawn from the case it stands for:
// a job on the line of years, the fields a project joins, its stages, a count or a change
// the text itself gives. A case with none of those is the first letter of its title, in outline.
import { useId } from 'react'
import s from './dark.module.css'

const W = 800
const H = 500
const r1 = (n) => Math.round(n * 10) / 10
const P = (x, y) => `${r1(x)} ${r1(y)}`

/* ---------- a job: an arch over its years, one upright line for each month ---------- */
function arc({ a, b, unit, others }) {
  const axis = 352
  const open = b === null
  // a finished job fills the middle; one still going rises on the left and leaves the frame
  const scale = open ? 150 : 400 / (b - a)
  const x = (t) => (open ? 170 : 200) + (t - a) * scale
  const shape = (x0, x1) => {
    const rx = (x1 - x0) / 2
    return { x0, x1, cx: (x0 + x1) / 2, rx, ry: Math.min(270, rx * 1.35) }
  }
  const main = open ? shape(170, 1060) : shape(200, 600)
  const top = (g, px) => axis - g.ry * Math.sqrt(Math.max(0, 1 - ((px - g.cx) / g.rx) ** 2))
  const path = (g) => `M${P(g.x0, axis)}A${P(g.rx, g.ry)} 0 0 1 ${P(g.x1, axis)}`
  const lines = []
  if (open) for (let i = 1; i < 42; i++) lines.push(170 + i * 15)
  else {
    const n = Math.max(1, Math.round((b - a) / unit))
    for (let i = 1; i < n; i++) lines.push(200 + (i * 400) / n)
  }
  const near = others
    .map((o) => shape(x(o.a), o.b === null ? x(Math.max(o.a, open ? a : b)) + 700 : x(o.b)))
    .filter((g) => g.x1 > 0 && g.x0 < W)
  const y0 = Math.floor(a)
  const ticks = []
  for (let t = y0 - 12; t < y0 + 40; t++) if (x(t) > 0 && x(t) < W) ticks.push(x(t))
  return {
    lines: (
      <>
        <path d={`M0 ${axis}H${W}`} />
        {ticks.length < 30 && ticks.map((t, i) => <path key={i} d={`M${r1(t)} ${axis}v9`} />)}
        {near.map((g, i) => (
          <path key={i} d={path(g)} className={s.faint} />
        ))}
        {lines.map((l, i) => (
          <path key={i} d={`M${r1(l)} ${axis}V${r1(top(main, l))}`} className={s.fine} style={open ? { opacity: r1(Math.max(0.1, 1 - i / 44)) } : undefined} />
        ))}
        <path d={path(main)} className={s.main} />
        <circle cx={main.x0} cy={axis} r="5" className={s.node} />
        {!open && <circle cx={main.x1} cy={axis} r="5" className={s.node} />}
      </>
    ),
    labels: [
      { x: main.x0, y: axis + 30, t: String(Math.floor(a)) },
      open ? { x: 742, y: axis + 30, t: 'now' } : Math.floor(b) !== Math.floor(a) && { x: main.x1, y: axis + 30, t: String(Math.floor(b)) },
    ],
  }
}

/* ---------- fields: circles that overlap, hatched where all of them meet ---------- */
function fields({ of }, uid) {
  const n = of.length
  const r = 146
  const gap = { 2: 150, 3: 118, 4: 82 }[n]
  const cy = 226
  const xs = of.map((_, i) => W / 2 + (i - (n - 1) / 2) * gap)
  const hatch = []
  for (let y = cy - r; y < cy + r; y += 8) hatch.push(y)
  return {
    lines: (
      <>
        <defs>
          {[xs[0], xs[n - 1]].map((x, i) => (
            <clipPath key={i} id={`${uid}c${i}`} clipPath={i ? `url(#${uid}c0)` : undefined}>
              <circle cx={x} cy={cy} r={r} />
            </clipPath>
          ))}
        </defs>
        <path d={`M40 ${cy}H${W - 40}`} className={s.faint} />
        <g clipPath={`url(#${uid}c1)`}>
          {hatch.map((y) => (
            <path key={y} d={`M0 ${y}H${W}`} className={s.fine} />
          ))}
        </g>
        {xs.map((x, i) => (
          <g key={i}>
            <circle cx={x} cy={cy} r={r} className={s.main} />
            <path d={i % 2 ? `M${x} ${cy + r}v16` : `M${x} ${cy - r}v-16`} />
          </g>
        ))}
      </>
    ),
    labels: of.map((t, i) => ({ x: xs[i], y: i % 2 ? cy + r + 32 : cy - r - 32, t, w: n > 3 ? 21 : 29 })),
  }
}

/* ---------- stages: a line that is still at every stage and moves between them ---------- */
function stages({ n, from, to }) {
  const N = n + 2
  const x0 = 110
  const x1 = 690
  const cy = 214
  const step = (x1 - x0) / (N - 1)
  const xs = Array.from({ length: N }, (_, i) => x0 + i * step)
  const amp = Math.min(130, step * 0.62)
  const strands = []
  for (let k = -7; k <= 7; k++) {
    let d = `M${P(x0, cy)}`
    for (let i = 0; i < N - 1; i++) {
      const h = (k / 7) * amp * 1.333 * (i % 2 ? -1 : 1)
      d += `C${P(xs[i] + step * 0.34, cy + h)} ${P(xs[i + 1] - step * 0.34, cy + h)} ${P(xs[i + 1], cy)}`
    }
    strands.push([k, d])
  }
  return {
    lines: (
      <>
        {xs.map((x, i) => (
          <path key={i} d={`M${r1(x)} ${cy + 22}V362`} className={s.faint} />
        ))}
        <path d={`M${x0 - 50} 362H${x1 + 50}`} />
        {strands.map(([k, d]) => (
          <path key={k} d={d} className={Math.abs(k) === 7 ? s.main : s.fine} />
        ))}
        {xs.map((x, i) => (
          <g key={i}>
            <circle cx={x} cy={cy} r="16" className={s.solid} />
            <circle cx={x} cy={cy} r="5" className={s.node} />
          </g>
        ))}
      </>
    ),
    labels: xs.map((x, i) => ({ x, y: 384, t: i === 0 ? from : i === N - 1 ? to : String(i) })),
  }
}

/* ---------- a count: that many rings on a grid ---------- */
function count({ n }) {
  let best = null
  for (let c = 1; c <= n; c++) {
    const rows = Math.ceil(n / c)
    const cell = Math.min(660 / c, 330 / rows)
    const score = cell * (1 - (c * rows - n) / (n * 1.4))
    if (!best || score > best.score) best = { c, rows, cell, score }
  }
  const { c, rows, cell } = best
  const x0 = W / 2 - ((c - 1) * cell) / 2
  const y0 = 222 - ((rows - 1) * cell) / 2
  const r = cell * 0.39
  const at = Array.from({ length: n }, (_, i) => [x0 + (i % c) * cell, y0 + Math.floor(i / c) * cell])
  const inner = r > 30 ? 5 : r > 14 ? 3 : 1
  return {
    lines: (
      <>
        {Array.from({ length: rows }, (_, i) => (
          <path key={`r${i}`} d={`M40 ${r1(y0 + i * cell)}H${W - 40}`} className={s.faint} />
        ))}
        {Array.from({ length: c }, (_, i) => (
          <path key={`c${i}`} d={`M${r1(x0 + i * cell)} 36V408`} className={s.faint} />
        ))}
        {at.map(([x, y], i) => (
          <g key={i}>
            {Array.from({ length: inner }, (_, k) => (
              <circle key={k} cx={r1(x)} cy={r1(y)} r={r1((r * (k + 1)) / inner)} className={k === inner - 1 ? s.main : s.fine} />
            ))}
          </g>
        ))}
      </>
    ),
    labels: [],
  }
}

/* ---------- a change: a curve that falls or rises by exactly the part the text gives ---------- */
function change({ by, said }) {
  const base = 372
  const full = 262
  const h0 = by < 0 ? full : full / (1 + by)
  const h1 = by < 0 ? full * (1 + by) : full
  const x0 = 110
  const x1 = 690
  const y = (x) => {
    const t = Math.min(1, Math.max(0, (x - x0 - 90) / (x1 - x0 - 180)))
    return base - (h0 + (h1 - h0) * t * t * (3 - 2 * t))
  }
  const xs = []
  for (let x = x0; x <= x1; x += 10) xs.push(x)
  return {
    lines: (
      <>
        <path d={`M60 ${base}H740`} />
        <path d={`M${x0} ${r1(base - h0)}H740`} className={s.dash} />
        {xs.map((x) => (
          <path key={x} d={`M${x} ${base}V${r1(y(x))}`} className={s.fine} />
        ))}
        <path d={'M' + xs.map((x) => P(x, y(x))).join('L')} className={s.main} />
        <path d={`M716 ${r1(base - h0)}V${r1(base - h1)}M710 ${r1(base - h1)}h12`} className={s.main} />
        <circle cx={x0} cy={r1(base - h0)} r="5" className={s.node} />
        <circle cx={x1} cy={r1(base - h1)} r="5" className={s.node} />
      </>
    ),
    labels: [{ x: 640, y: by < 0 ? base - h0 - 22 : base - h1 - 22, t: `${by < 0 ? '−' : '+'} ${said}`, w: 32 }],
  }
}

/* ---------- nothing to draw from: the title's first letter ---------- */
function letter({ letter: l }) {
  return {
    lines: (
      <>
        <path d="M40 358H760M40 70H760" className={s.faint} />
        <path d="M400 30V398" className={s.faint} />
        <circle cx="400" cy="214" r="144" className={s.fine} />
        <circle cx="400" cy="214" r="204" className={s.faint} />
        <text x="400" y="358" textAnchor="middle" className={s.glyph}>
          {l}
        </text>
      </>
    ),
    labels: [],
  }
}

const KINDS = { arc, fields, stages, count, change, letter }

export default function Drawing({ of, rtl, labels = true }) {
  const id = useId().replace(/\W/g, '')
  const flip = rtl && of.type !== 'letter' ? s.flip : undefined
  const copy = (k) => (
    <svg viewBox={`0 0 ${W} ${H}`} className={flip} aria-hidden="true" focusable="false">
      {KINDS[of.type](of, id + k).lines}
    </svg>
  )
  return (
    <span className={s.drawing} aria-hidden="true">
      <span className={s.dim}>{copy('a')}</span>
      {/* the same lines in lamp colour, seen only where the light falls */}
      <span className={s.lit} data-lit="">
        {copy('b')}
      </span>
      {labels &&
        KINDS[of.type](of, id)
          .labels.filter((l) => l && l.t)
          .map((l, i) => (
            <span key={i} className={s.tag} style={{ left: `${r1(((rtl ? W - l.x : l.x) / W) * 100)}%`, top: `${r1((l.y / H) * 100)}%`, maxWidth: `${l.w || 20}%` }}>
              <bdi>{l.t}</bdi>
            </span>
          ))}
    </span>
  )
}
