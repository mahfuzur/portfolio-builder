// The disc as a still drawing, for a page without scripts and for paper. The same wood, fewer strokes.
import { HALF, laneBrackets } from './draw'
import { barkCurve, blend, css, svgOutline } from './wood'
import s from './tree-rings.module.css'

const f = (v) => Math.round(v * 10) / 10

export function Still({ m, w, c }) {
  const d = m.rtl ? -1 : 1
  const n = w.n
  const u = w.outer / 300 // the size of a pencil mark
  const half = HALF * 0.8 * u
  const brackets = n ? laneBrackets(m.spans, w, [-1, 1]) : []
  const box = w.outer * 1.06
  const text = m.years.filter((y) => y.year % 5 === 0)
  const marks = text.length > 1 ? text : m.years
  return (
    <svg className={s.still} viewBox={`${-box} ${-box} ${box * 2} ${box * 2}`} aria-hidden="true">
      <g transform={d < 0 ? 'scale(-1 1)' : undefined}>
        <path d={svgOutline(barkCurve(w), 4)} fill={css(c.bark)} />
        <path d={svgOutline(w.curves.at(-1).map((v) => v + w.barkWidth * 0.24), 4)} fill={css(blend(c.bark, c.heartwood, 0.3))} />
        {!n && <path d={svgOutline(w.curves[1], 4)} fill={css(c.sap.mid)} />}
        {[...m.years].reverse().map((y) => {
          const t = y.study ? c.heart : c.sap
          return <path key={y.year} d={svgOutline(w.curves[y.i + 1], y.i < 3 ? 12 : 5)} fill={css(blend(t.mid, t.early, 0.35))} stroke={css(t.line)} strokeWidth={1.3 * u} />
        })}
        <path
          d={w.fibre
            .slice(0, 420)
            .map((q) => `M${f(Math.cos(q.a) * q.r)} ${f(Math.sin(q.a) * q.r)}l${f(Math.cos(q.a) * q.l)} ${f(Math.sin(q.a) * q.l)}`)
            .join('')}
          stroke={css(c.lines, 0.2)}
          strokeWidth={0.7 * w.unit}
        />
        <circle r={w.base[0]} fill={css(c.bark)} />
        {w.rays.map((r) => (
          <line key={r.name} x1={f(Math.cos(r.a) * r.r0)} y1={f(Math.sin(r.a) * r.r0)} x2={f(Math.cos(r.a) * r.r1)} y2={f(Math.sin(r.a) * r.r1)} stroke={css(c.white)} strokeWidth={1.4 * u} />
        ))}
        {w.knots.map((k) => (
          <g key={k.id} transform={`rotate(${f((k.a * 180) / Math.PI)}) translate(${f(k.rho)} 0)`}>
            <ellipse rx={f(k.rx)} ry={f(k.ry)} fill={css(c.lines)} />
            <ellipse rx={f(k.rx * 0.7)} ry={f(k.ry * 0.7)} fill={css(c.heartwood)} />
            <ellipse rx={f(k.rx * 0.3)} ry={f(k.ry * 0.3)} fill={css(c.bark)} />
          </g>
        ))}
      </g>
      {n > 0 && (
        <g>
          <rect x={d > 0 ? 0 : -w.R} y={-half} width={w.R} height={half * 2} fill={css(c.planed, 0.76)} />
          <line x1={0} x2={(w.R + w.barkWidth * 1.3) * d} stroke={css(c.pencil)} strokeWidth={1.6 * u} />
          {brackets.map((q) => {
            const y = q.side * (half + (6 + q.lane * 8) * u)
            const t = y - q.side * 5 * u
            return <path key={q.e.id} d={`M${f(q.a * d)} ${f(t)}V${f(y)}H${f(q.b * d)}${q.e.open ? '' : `V${f(t)}`}`} fill="none" stroke={css(c.pencil)} strokeWidth={2 * u} strokeDasharray={q.e.kind === 'study' ? `${5 * u} ${4 * u}` : undefined} />
          })}
          {marks.map((y) => (
            <g key={y.year}>
              <line x1={f(w.mid(y.i) * d)} x2={f(w.mid(y.i) * d)} y1={-7 * u} y2={4 * u} stroke={css(c.pencil)} strokeWidth={1.4 * u} />
              <text x={f(w.mid(y.i) * d)} y={14 * u} textAnchor="middle" fontSize={12 * u} fill={css(c.ink)}>
                {y.year}
              </text>
            </g>
          ))}
        </g>
      )}
    </svg>
  )
}
