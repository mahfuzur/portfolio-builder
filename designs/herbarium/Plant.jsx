// The pressed plant as flat shapes, and the buttons that lie over its parts. Opening is only a change of
// `data-open`: the fold, the petals and the root hairs all move by CSS.
import { memo, useMemo } from 'react'
import { grow } from './grow'
import s from './herbarium.module.css'

const at = (p) => `translate(${p.x.toFixed(1)} ${p.y.toFixed(1)}) rotate(${p.angle.toFixed(1)})`
const later = (t) => ({ '--t': Math.max(0, t).toFixed(2) })

function Leaf({ p, id, open }) {
  return (
    <g transform={at(p)}>
      <g className={s.sprout} style={later(p.t)} data-open={open ? '' : undefined} data-tone={p.tone}>
        <g transform={`scale(1 ${p.up})`}>
          {/* pressing leaves a mark of the whole leaf on the paper, so a folded one shows how far it will open */}
          <g className={s.ghost}>
            <path d={p.half} />
            <path d={p.half} transform="scale(1 -1)" />
          </g>
          <g className={s.half}>
            <path d={p.half} />
            <path d={p.half} fill={`url(#${id}-fade)`} />
            <path className={s.vein} d={p.veins} />
          </g>
          <g className={s.flap}>
            <g transform="scale(1 -1)">
              <g className={`${s.half} ${s.face}`}>
                <path d={p.half} />
                <path d={p.half} fill={`url(#${id}-fade)`} />
                <path className={s.vein} d={p.veins} />
              </g>
              <g className={s.back}>
                <path d={p.half} />
                <path className={s.vein} d={p.veins} />
              </g>
            </g>
          </g>
          <path className={s.rib} d={`M0 0L${(p.L * 0.97).toFixed(1)} 0`} style={{ strokeWidth: Math.max(1.1, p.L * 0.012).toFixed(1) }} />
        </g>
      </g>
    </g>
  )
}

const DOTS = [[0, 0], [1, 0], [0.31, 0.95], [-0.81, 0.59], [-0.81, -0.59], [0.31, -0.95]]
function Flower({ p, open }) {
  return (
    <g transform={at(p)}>
      <g className={s.sprout} style={later(p.t)} data-open={open ? '' : undefined}>
        {p.petals.map((q, i) => (
          <g key={i} className={s.petal} style={{ '--a': `${q.a}deg` }} data-tone={q.tone}>
            {q.ray ? (
              <>
                <path className={s.ray} d={`M0 0Q${(q.ray * 0.5).toFixed(1)} ${(q.a * 0.05).toFixed(1)} ${q.ray.toFixed(1)} 0`} />
                <g transform={`translate(${q.ray.toFixed(1)} 0)`}>
                  {DOTS.map(([x, y], k) => (
                    <circle key={k} cx={(x * q.dot * 0.66).toFixed(1)} cy={(y * q.dot * 0.66).toFixed(1)} r={(q.dot * 0.44).toFixed(1)} />
                  ))}
                </g>
              </>
            ) : (
              <g transform={`scale(${q.s})`}>
                <path d={q.d} />
                <path className={s.streak} d={`M${(p.R * 0.18).toFixed(1)} 0H${(p.R * 0.5).toFixed(1)}`} />
              </g>
            )}
          </g>
        ))}
        {p.disc && (
          <g className={s.disc}>
            <circle r={p.disc.toFixed(1)} />
            <circle className={s.pollen} r={(p.disc * 0.72).toFixed(1)} />
          </g>
        )}
        {p.flower === 'bell' && <path className={s.calyx} d={`M${-p.R * 0.05} ${-p.R * 0.08}Q${p.R * 0.3} ${-p.R * 0.22} ${p.R * 0.34} ${-p.R * 0.05}L${p.R * 0.22} 0L${p.R * 0.34} ${p.R * 0.05}Q${p.R * 0.3} ${p.R * 0.22} ${-p.R * 0.05} ${p.R * 0.08}Z`} />}
      </g>
    </g>
  )
}

function Root({ p, open }) {
  return (
    <g transform={at(p)}>
      <g className={`${s.sprout} ${s.roots}`} style={later(p.t)} data-open={open ? '' : undefined}>
        {p.laterals?.map((l, i) => (
          <g key={i} transform={`translate(${l.x} ${l.y})`}>
            <path className={s.strand} style={{ '--a': `${l.a}deg` }} d={l.d} />
          </g>
        ))}
        {p.main ? <path d={p.main} /> : p.strands.map((q, i) => <path key={i} className={s.strand} style={{ '--a': `${q.a}deg` }} d={q.d} />)}
      </g>
    </g>
  )
}

export const Art = memo(function Art({ art, id, isOpen, growing, pencil }) {
  const { W, H, parts } = art
  if (pencil)
    return (
      <svg className={s.art} viewBox={`0 0 ${W} ${H}`} aria-hidden="true">
        <g className={s.outline} transform={art.flip ? `translate(${W} 0) scale(-1 1)` : undefined}>
          <path d={art.stem} />
          {parts.map((p) => (
            <g key={p.id} transform={at(p)}>
              <path d={p.half} />
              <path d={p.half} transform="scale(1 -1)" />
            </g>
          ))}
        </g>
      </svg>
    )
  const of = (kind) => parts.filter((p) => p.kind === kind)
  return (
    <svg className={s.art} viewBox={`0 0 ${W} ${H}`} aria-hidden="true" data-grow={growing ? '' : undefined}>
      <defs>
        <linearGradient id={`${id}-fade`}>
          <stop offset=".35" className={s.fade0} />
          <stop offset="1" className={s.fade1} />
        </linearGradient>
        {art.line && (
          <mask id={`${id}-up`} maskUnits="userSpaceOnUse" x="0" y="0" width={W} height={H}>
            <path className={s.rise} d={art.line} pathLength="1" style={{ strokeWidth: art.width }} />
          </mask>
        )}
      </defs>
      <g transform={art.flip ? `translate(${W} 0) scale(-1 1)` : undefined}>
        {art.rules?.map((y) => (
          <path key={y} className={s.rule} d={`M26 ${y}H${W - 26}`} />
        ))}
        {of('root').map((p) => (
          <Root key={p.id} p={p} open={isOpen(p.id)} />
        ))}
        {parts.map((p) => p.petiole && <path key={p.id} className={`${s.petiole} ${s.sprout2}`} d={p.petiole} style={{ strokeWidth: p.stem, ...later(p.t) }} />)}
        {art.stem && (
          <g mask={`url(#${id}-up)`}>
            <path className={s.stemGhost} d={art.stem} />
            <path className={s.stem} d={art.stem} />
          </g>
        )}
        {art.cut && <ellipse className={s.cut} cx={art.cut.x} cy={art.cut.y} rx={art.cut.w * 0.5} ry={art.cut.w * 0.24} />}
        {art.crown && <ellipse className={s.crown} cx={art.crown.x} cy={art.crown.y} rx={art.crown.r * 0.95} ry={art.crown.r * 0.9} />}
        {art.tapes.map((t, i) => (
          <g key={i} transform={at(t)}>
            <g className={s.tape} style={later(t.t)}>
              <rect x={-t.w / 2} y="-6" width={t.w} height="12" rx=".8" />
              <path d={`M${-t.w / 2 + 1} -2.500H${t.w / 2 - 1}M${-t.w / 2 + 1} 1H${t.w / 2 - 1}M${-t.w / 2 + 1} 4H${t.w / 2 - 1}`} />
            </g>
          </g>
        ))}
        {of('leaf').map((p) => (
          <Leaf key={p.id} p={p} id={id} open={isOpen(p.id)} />
        ))}
        {of('flower').map((p) => (
          <Flower key={p.id} p={p} open={isOpen(p.id)} />
        ))}
      </g>
    </svg>
  )
})

// A small paper tag at the end of each main root, with its years.
export function Tags({ art }) {
  return art.parts.map((p) => {
    if (!p.tag) return null
    const x = art.flip ? art.W - p.end.x : p.end.x
    return (
      <span key={p.id} className={s.tag} style={{ left: `${Math.min(art.W - 50, Math.max(50, x)).toFixed(1)}px`, top: `${(p.end.y - 8).toFixed(1)}px` }} aria-hidden="true">
        <bdi>{p.tag}</bdi>
      </span>
    )
  })
}

// Real buttons, shaped to the part they lie on. Each reads out its note.
export function Touch({ art, sheet, isOpen, onLook, touch }) {
  const names = { leaf: 'Leaf', flower: 'Flower', root: 'Root' }
  const total = (k) => sheet.parts.filter((p) => p.kind === k).length
  return art.parts.map((p, i) => {
    let { x, angle } = p
    if (art.flip) {
      x = art.W - x
      angle = 180 - angle
    }
    let box
    if (p.kind === 'leaf') box = { x: -4, w: p.L + 8, h: Math.max(touch ? 44 : 30, p.w * 1.9) }
    else if (p.kind === 'flower') {
      const ahead = p.flower === 'bell' || p.flower === 'umbel'
      const r = Math.max(p.R, 23)
      box = ahead ? { x: -r * 0.1, w: r * 1.2, h: r * 1.7 } : { x: -r, w: r * 2, h: r * 2 }
    } else box = p.hit
    const n = total(p.kind)
    return (
      <button
        key={p.id}
        type="button"
        className={s.touch}
        style={{ left: `${(x + box.x).toFixed(1)}px`, top: `${(p.y - box.h / 2).toFixed(1)}px`, width: `${Math.max(touch ? 44 : 24, box.w).toFixed(1)}px`, height: `${box.h.toFixed(1)}px`, transform: `rotate(${angle.toFixed(1)}deg)`, transformOrigin: `${(-box.x).toFixed(1)}px 50%` }}
        aria-label={`${names[p.kind]}${n > 1 ? ` ${p.id.split('-')[1]} of ${n}` : ''}`}
        aria-describedby={`${sheet.key}-${p.id}`}
        aria-pressed={isOpen(p.id)}
        onPointerEnter={(e) => e.pointerType === 'mouse' && onLook(p.id)}
        onFocus={() => onLook(p.id)}
        onClick={() => onLook(p.id, true)}
        data-i={i}
      />
    )
  })
}

const never = () => false
// The same plant again, small, for the card that a tab holds up.
export const Mini = memo(function Mini({ sheet, flip }) {
  const art = useMemo(() => grow(sheet, { W: 420, H: 500, label: null, stamp: null, flip }), [sheet, flip])
  return <Art art={art} id={`mini-${sheet.key}`} isOpen={never} pencil={sheet.type === 'reserved'} />
})
