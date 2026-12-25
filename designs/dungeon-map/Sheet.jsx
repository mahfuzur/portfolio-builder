// The sheet itself: graph paper, pencil plan, and the ink over it. As the server sends it everything
// is inked, so it is a finished drawing without scripts. When the page comes alive walk.js takes the
// ink off again and draws it as the marker arrives.
import { memo } from 'react'
import { hatchPath, washOf } from './ink'
import { chance, pathOf } from './pen'
import { U } from './rooms'
import { isRtl } from './model'
import s from './map.module.css'

const FOLDS = [4, 3]

// a free stretch of paper near the entrance for the north arrow
function northSpot(plan, cells) {
  const e = plan.rooms[0]
  const [w, h] = [3, 4]
  let best = null
  for (let x = 1; x <= plan.w - w - 1; x++)
    for (let y = 1; y <= plan.h - h - 1; y++) {
      const d = Math.abs(x - (e.x + (plan.rtl ? e.w - 4 : 1))) + Math.abs(y - (e.y + e.h + 1)) * 1.5
      if (best && d >= best.d) continue
      let ok = true
      for (let a = x - 1; ok && a <= x + w; a++) for (let b = y - 1; ok && b <= y + h; b++) if (cells.has(`${a},${b}`)) ok = false
      if (ok) best = { x, y, d }
    }
  return best
}

function North({ at }) {
  const cx = (at.x + 1.5) * U
  const y = at.y * U - 12
  return (
    <g className={s.north}>
      <path d={`M${cx - 1} ${y + 118}L${cx + 1} ${y + 42}`} />
      <path d={`M${cx + 1} ${y + 36}L${cx - 13} ${y + 74}L${cx} ${y + 64}L${cx + 14} ${y + 73}Z`} />
      <path className={s.solid} d={`M${cx + 1} ${y + 36}L${cx} ${y + 64}L${cx + 14} ${y + 73}Z`} />
      <path d={`M${cx - 9} ${y + 96}L${cx + 9} ${y + 95}`} />
      <text x={cx} y={y + 27} fontSize="24">N</text>
      <text x={cx} y={y + 142} fontSize="14">1 square = 1 step</text>
    </g>
  )
}

function Sheet({ plan, ink, uid, svgRef }) {
  const [W, H] = [plan.w * U, plan.h * U]
  const north = northSpot(plan, ink.cells)
  const rnd = chance(`${uid}/folds`)
  const start = plan.rooms[0].steps.at(-1)
  return (
    <svg ref={svgRef} className={s.sheet} viewBox={`0 0 ${W} ${H}`} width={W} height={H} aria-hidden="true">
      <defs>
        <pattern id={`${uid}g`} width={U * 4} height={U * 4} patternUnits="userSpaceOnUse">
          <path className={s.grid} d={`${[1, 2, 3].map((k) => `M0 ${k * U}H${U * 4}M${k * U} 0V${U * 4}`).join('')}`} />
          <path className={s.gridBold} d={`M0 0H${U * 4}M0 0V${U * 4}`} />
        </pattern>
        <linearGradient id={`${uid}v`}>
          <stop offset="0" stopColor="#3d5a68" stopOpacity="0" />
          <stop offset=".48" stopColor="#3d5a68" stopOpacity=".11" />
          <stop offset=".5" stopColor="#fff" stopOpacity=".85" />
          <stop offset=".56" stopColor="#fff" stopOpacity=".45" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
        <linearGradient id={`${uid}h`} href={`#${uid}v`} x1="0" x2="0" y1="0" y2="1" />
        {ink.units.map((u, i) => (u.cell ? null : (
          <clipPath key={i} id={`${uid}c${i}`}>
            <circle data-pool={i} cx={u.from[0]} cy={u.from[1]} r="2000" />
          </clipPath>
        )))}
      </defs>
      <rect className={s.paper} width={W} height={H} />
      <g className={s.wash}>
        {ink.units.map((u, i) => {
          const d = washOf(u)
          return d && <path key={i} data-wash={i} d={d} clipPath={u.cell ? undefined : `url(#${uid}c${i})`} />
        })}
      </g>
      <rect width={W} height={H} fill={`url(#${uid}g)`} />
      <g>
        {Array.from({ length: FOLDS[0] - 1 }, (_, i) => (
          <rect key={i} x={((i + 1) * W) / FOLDS[0] - 24 + (rnd() - 0.5) * 8} width="48" height={H} fill={`url(#${uid}v)`} />
        ))}
        {Array.from({ length: FOLDS[1] - 1 }, (_, i) => (
          <rect key={i} y={((i + 1) * H) / FOLDS[1] - 24 + (rnd() - 0.5) * 8} width={W} height="48" fill={`url(#${uid}h)`} />
        ))}
      </g>
      <g className={s.pencil} data-pencil="">
        <path d={pathOf(ink.pencil)} />
        {ink.units.map((u, i) => {
          const n = u.texts.find((t) => t.number)
          return n && <text key={i} data-guess={i} x={n.x} y={n.y} fontSize={n.size}>{n.text}</text>
        })}
      </g>
      {north && <North at={north} />}
      {ink.units.map((u, i) => (
        <g key={i} data-unit={i} className={s.unit}>
          <path data-hatch="" className={s.hatch} d={hatchPath(u.hatch)} />
          <path data-walls="" className={s.walls} d={pathOf(u.walls)} />
          {u.furn.length > 0 && <path data-furn="" className={s.furn} d={pathOf(u.furn)} />}
          {u.doors.length > 0 && <path data-doors="" className={s.doors} d={pathOf(u.doors)} />}
          {u.texts.map((t, k) => (
            <text key={k} data-text="" className={t.face === 'mono' ? s.mono : s.hand} x={t.x} y={t.y} fontSize={t.size} direction={isRtl(t.text) ? 'rtl' : undefined}>
              {t.text}
            </text>
          ))}
        </g>
      ))}
      <g data-marker="" className={s.marker} transform={`translate(${(start[0] + 0.5) * U} ${(start[1] + 0.5) * U})`}>
        <ellipse data-shadow="" className={s.shadow} cx="1" cy="13" rx="12" ry="4.5" />
        <g data-pawn="">
          <path d="M-11 11C-11 6-6 6-4.5 1C-3.6-2-3.8-4-4.6-6H4.6C3.8-4 3.6-2 4.5 1C6 6 11 6 11 11C11 16-11 16-11 11Z" />
          <path d="M-6.5-7.2C-6.5-9.4 6.5-9.4 6.5-7.2C6.5-5-6.5-5-6.5-7.2Z" />
          <circle cy="-14.5" r="7.2" />
          <path className={s.glint} d="M-3.4-16.6C-2.8-18.4-1.4-19.2 0-19.4M-5.8 9.6C-4.8 7.4-2.9 6-2.2 3" />
        </g>
      </g>
    </svg>
  )
}

export default memo(Sheet)
