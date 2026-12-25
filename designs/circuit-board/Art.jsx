// The board as a drawing: everything that is not text and not light.
import { memo } from 'react'
import { U } from './layout'
import s from './board.module.css'

// Bare board, bus, copper and holes. Lies under the light.
export const Copper = memo(function Copper({ board }) {
  const { w, h, floor } = board
  // small holes stitched along the edge, clear of the corners
  const stitches = []
  for (let x = 108; x <= w - 108; x += 72) stitches.push([x, 14])
  for (let y = 108; y <= floor - 108; y += 72) stitches.push([14, y], [w - 14, y])
  const { inlet } = board.spots
  const clear = stitches.filter(([x, y]) => x < inlet.x - 10 || x > inlet.x + inlet.w + 10 || y < inlet.y - 14 || y > inlet.y + inlet.h + 14)
  return (
    <svg className={s.layer} width={w} height={h} viewBox={`0 0 ${w} ${h}`} aria-hidden="true">
      <defs>
        <pattern id="cb-weave" width="12" height="12" patternUnits="userSpaceOnUse">
          <path d="M0 6h12M6 0v12" className={s.weave} />
        </pattern>
      </defs>
      <path d={board.outline} className={s.mask} />
      <path d={board.outline} fill="url(#cb-weave)" />
      <path d={board.outline} className={s.edge} />
      <g className={s.stitch}>
        {clear.map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r="3" />
        ))}
      </g>
      <g className={s.copper}>
        <path d={board.copper.map((c) => c.under).join('')} className={s.trench} />
        <path d={board.copper.map((c) => c.under).join('')} className={s.under} />
        <path d={board.rails} className={s.railBed} />
        <path d={board.copper.map((c) => c.top).join('')} className={s.bed} />
        <path d={board.rails} className={s.rail} />
        <path d={board.rails} className={s.railShine} />
        {board.copper.map((c) => (
          <path key={c.id} d={c.top} className={s.top} strokeWidth={c.width} />
        ))}
        {board.vias.map(([x, y]) => (
          <g key={`${x},${y}`}>
            <circle cx={x} cy={y} r="5.5" className={s.ring} />
            <circle cx={x} cy={y} r="2.2" className={s.hole} />
          </g>
        ))}
      </g>
      {board.holes.map(([x, y], i) => (
        <g key={i}>
          <circle cx={x} cy={y} r="27" className={s.ring} />
          <circle cx={x} cy={y} r="17" className={s.hole} />
        </g>
      ))}
    </svg>
  )
})

function Legs({ spot, points = 0 }) {
  const { x, y, w, h } = spot
  return spot.pads.map(([px, py], i) => {
    const flat = px < x || px > x + w
    const legs = flat
      ? { x: px < x ? px - 4 : x + w, y: py - 4, width: U + 4, height: 8 }
      : { x: px - 4, y: py < y ? py - 4 : y + h, width: 8, height: U + 4 }
    return <rect key={i} {...legs} rx="1.5" className={i < points ? s.pinGold : s.pin} />
  })
}

// silkscreen: four printed corners round a part
function Corners({ x, y, w, h, gap = 22, side = 8 }) {
  const [a, b, c, d] = [x - side, y - gap, x + w + side, y + h + gap]
  const n = 14
  return <path className={s.silk} d={`M${a} ${b + n}V${b}H${a + n}M${c - n} ${b}H${c}V${b + n}M${c} ${d - n}V${d}H${c - n}M${a + n} ${d}H${a}V${d - n}`} />
}

function Chip({ spot, points }) {
  const { x, y, w, h } = spot
  return (
    <g>
      <Corners {...spot} />
      <Legs spot={spot} points={points} />
      <rect x={x} y={y} width={w} height={h} rx="4" className={s.body} />
      <rect x={x + 4} y={y + 4} width={w - 8} height={h - 8} rx="2" className={s.bevel} />
      <circle cx={x + 14} cy={y + h - 14} r="4" className={s.dimple} />
    </g>
  )
}

function Core({ spot }) {
  const { x, y, w, h } = spot
  return (
    <g>
      <Corners {...spot} gap={24} side={24} />
      <Legs spot={spot} />
      <rect x={x} y={y} width={w} height={h} rx="5" className={s.body} />
      <rect x={x + 5} y={y + 5} width={w - 10} height={h - 10} rx="3" className={s.bevel} />
      <rect x={x + w * 0.16} y={y + h * 0.16} width={w * 0.68} height={h * 0.68} rx="3" className={s.plate} />
      <circle cx={x + 20} cy={y + h - 20} r="6" className={s.dimple} />
    </g>
  )
}

function Can({ spot, dashed }) {
  const { x, y, w, h } = spot
  return (
    <g>
      <rect x={x - 7} y={y - 7} width={w + 14} height={h + 14} rx="4" className={s.silk} strokeDasharray={dashed ? '7 5' : undefined} />
      <Legs spot={spot} points={99} />
      <rect x={x} y={y} width={w} height={h} rx="3" className={s.can} />
      <rect x={x + 5} y={y + 5} width={w - 10} height={h - 10} rx="2" className={s.canEdge} />
      {[0, 1, 2, 3, 4].map((i) => (
        <circle key={i} cx={x + w - 18 - i * 10} cy={y + h - 15} r="2" className={s.vent} />
      ))}
    </g>
  )
}

// The more a skill is used, the larger its part.
function Small({ spot, uses }) {
  const { x, y, w, right } = spot
  const pad = right ? x + w - U : x + U
  const far = right ? pad - 3 * U : pad + 3 * U
  const l = Math.min(pad, far)
  const cy = y + 24
  const t = uses > 2 ? 32 : uses === 2 ? 26 : 20
  return (
    <g>
      {[pad, far].map((c) => (
        <rect key={c} x={c - 7} y={cy - t / 2 - 2} width="14" height={t + 4} rx="2" className={s.pad} />
      ))}
      {uses > 2 ? (
        <>
          <rect x={l + 1} y={cy - 16} width="34" height="32" rx="3" className={s.body} />
          <circle cx={l + 18} cy={cy} r="11" className={s.coil} />
          <circle cx={l + 18} cy={cy} r="5" className={s.coil} />
        </>
      ) : (
        <>
          <rect x={l - 2} y={cy - t / 2} width="40" height={t} rx="2" className={s.tin} />
          <rect x={l + 5} y={cy - t / 2} width="26" height={t} className={uses === 2 ? s.clay : s.body} />
        </>
      )}
    </g>
  )
}

function Drum({ spot }) {
  const { x, y, w, h } = spot
  const [cx, cy, r] = [x + w / 2, y + h / 2, w / 2]
  return (
    <g>
      {spot.pads.map(([px, py], i) => (
        <circle key={i} cx={px} cy={py} r="6" className={s.ring} />
      ))}
      <circle cx={cx} cy={cy} r={r + 6} className={s.silk} />
      <circle cx={cx} cy={cy} r={r} className={s.body} />
      <circle cx={cx} cy={cy} r={r - 7} className={s.can} />
      <path d={`M${cx + (r - 7) * 0.62} ${cy - (r - 7) * 0.785}A${r - 7} ${r - 7} 0 0 1 ${cx + (r - 7) * 0.62} ${cy + (r - 7) * 0.785}Z`} className={s.body} />
      <path d={`M${cx - 26} ${cy}h40M${cx - 6} ${cy - 20}v40`} className={s.score} />
    </g>
  )
}

function Inlet({ spot }) {
  const { x, y, w, h } = spot
  const [cx, cy] = [x + w / 2, y + Math.min(h, 9 * U) / 2]
  return (
    <g>
      <rect x={x - 5} y={y - 5} width={w + 10} height={h + 10} rx="4" className={s.silk} />
      {spot.pads.map(([px, py], i) => (
        <rect key={i} x={Math.min(px, cx + (px > cx ? w / 2 : -w / 2)) - 4} y={py - 4} width={U + 8} height="8" rx="1.5" className={s.pinGold} />
      ))}
      <rect x={x} y={y} width={w} height={h} rx="4" className={s.body} />
      <rect x={x + 4} y={y + 4} width={w - 8} height={h - 8} rx="2" className={s.bevel} />
      <circle cx={cx} cy={cy} r="32" className={s.ring} />
      <circle cx={cx} cy={cy} r="25" className={s.hole} />
      <circle cx={cx} cy={cy} r="7" className={s.ring} />
    </g>
  )
}

// Chips, cans and printed outlines. Lies over the light, which passes beneath the bodies.
export const Parts = memo(function Parts({ board, model }) {
  const { spots } = board
  return (
    <svg className={s.layer} width={board.w} height={board.h} viewBox={`0 0 ${board.w} ${board.h}`} aria-hidden="true">
      <Inlet spot={spots.inlet} />
      {board.banks.map((b, i) => (
        <rect key={i} x={b.x} y={b.y} width={b.w} height={b.h} rx="5" className={s.silk} strokeDasharray={b.spare ? '7 5' : undefined} />
      ))}
      {model.studies.map((e) => (
        <Drum key={e.id} spot={spots[e.id]} />
      ))}
      {model.boxes.map((p) => (
        <Can key={p.id} spot={spots[p.id]} />
      ))}
      {model.side.map((p) => (
        <Can key={p.id} spot={spots[p.id]} dashed />
      ))}
      {model.jobs.map((j) => (
        <Chip key={j.id} spot={spots[j.id]} points={spots[j.id].points} />
      ))}
      {model.banks.flatMap((b) => b.items).map((k) => (
        <Small key={k.id} spot={spots[k.id]} uses={model.wires.filter((v) => v.a === k.id).length} />
      ))}
      <Core spot={spots.me} />
      {model.contact.map((c) => {
        const p = spots[c.id]
        return <path key={c.id} className={s.finger} d={`M${p.x} ${board.h}V${p.y + 6}a8 8 0 0 1 8 -8h${p.w - 16}a8 8 0 0 1 8 8V${board.h}Z`} />
      })}
    </svg>
  )
})
