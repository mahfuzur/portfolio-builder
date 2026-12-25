// One puppet: its silhouette, the rod it is held by, and the wooden handle the visitor takes.
import { memo } from 'react'
import { drawShape } from './outline'
import { joints } from './figure'
import { CAST, FIGURE, plainLeaf, wordLeaf } from './shapes'
import { ROD } from './plan'
import s from './shadow.module.css'

const D = Object.fromEntries(['thigh', 'shin', 'upper', 'lower', 'stool', 'wheel', 'seat'].map((k) => [k, drawShape(FIGURE[k])]))
const HEAD = Object.fromEntries(Object.entries(FIGURE.heads).map(([k, v]) => [k, drawShape(v)]))
const BODY = Object.fromEntries(Object.entries(FIGURE.bodies).map(([k, v]) => [k, drawShape(v)]))

function Figure({ variant, pose, take }) {
  const chair = variant === 'chair'
  const { parts, hand } = joints(pose, chair)
  const piece = (k) => ({ ref: (n) => take(k, n), transform: parts[k] })
  return (
    <>
      <line ref={(n) => take('rod', n)} className={s.rod} x1={hand[0]} y1={hand[1]} x2={hand[0] * 0.55 + 14} y2="90" strokeWidth="2.4" />
      <g {...piece('back')}>
        <g {...piece('armB')}>
          <path d={D.upper} />
          <path d={D.lower} {...piece('foreB')} />
        </g>
      </g>
      <g {...piece('stool')}>
        <path d={D.stool} />
      </g>
      {chair && <path d={D.seat} transform="translate(-6 0)" />}
      <g {...piece('legB')}>
        <path d={D.thigh} />
        <path d={D.shin} {...piece('shinB')} />
      </g>
      <g {...piece('legF')}>
        <path d={D.thigh} />
        <path d={D.shin} {...piece('shinF')} />
      </g>
      <g {...piece('torso')}>
        <path d={BODY[variant]} />
        <path d={HEAD[variant]} {...piece('head')} />
        <g {...piece('armF')}>
          <path d={D.upper} />
          <path d={D.lower} {...piece('foreF')} />
        </g>
      </g>
      {chair && <path d={D.wheel} {...piece('wheel')} />}
    </>
  )
}

// `start` is how it is drawn before scripts take over; after that the engine moves it and React leaves it alone.
export const Puppet = memo(function Puppet({ id, start, front, variant, take, hands, tree }) {
  return (
    <div ref={(n) => take(id, 'body', n)} className={s.puppet} data-front={front} style={start.style}>
      <svg viewBox="0 0 100 100" className={s.cut} fillRule="evenodd" {...hands}>
        <line className={s.rod} x1={ROD[id] || 0} x2={ROD[id] || 0} y1={id === 'boat' || id === 'bird' ? -52 : -6} y2="330" strokeWidth="4" />
        {id === 'figure' && variant !== 'lantern' ? (
          <Figure variant={variant} pose={start.pose} take={(k, n) => take(id, k === 'rod' ? 'rod' : `part:${k}`, n)} />
        ) : (
          <path ref={(n) => take(id, 'path', n)} d={start.d} />
        )}
        {tree && (
          <g className={s.leaves} data-open={tree.open}>
            {tree.plain.map((l, i) => (
              <g key={i} transform={`translate(${l.x.toFixed(1)} ${l.y.toFixed(1)}) rotate(${l.turn})`}>
                <path d={plainLeaf(l.len)} style={{ '--n': i % 12 }} />
              </g>
            ))}
            {tree.leaves.map((l, i) => (
              <g key={l.key} transform={`translate(${l.x.toFixed(1)} ${l.y.toFixed(1)}) rotate(${l.turn.toFixed(1)})`}>
                <g className={s.word} style={{ '--n': i }}>
                  <path d={wordLeaf(l.w, l.h)} />
                  <text textAnchor="middle" y={l.size * 0.32} fontSize={l.size}>
                    {l.text}
                  </text>
                </g>
              </g>
            ))}
          </g>
        )}
      </svg>
    </div>
  )
})

export function Mark({ shape, style }) {
  return (
    <div className={s.mark} style={style}>
      <svg viewBox="0 0 100 100" className={s.cut}>
        <path d={drawShape({ outline: shape.outline, holes: [] })} />
      </svg>
    </div>
  )
}

// a silhouette small enough for a card, cut to its own bounds
export const Icon = memo(function Icon({ shape }) {
  const xs = shape.outline.map((p) => p[0])
  const ys = shape.outline.map((p) => p[1])
  const [x, y] = [Math.min(...xs), Math.min(...ys)]
  return (
    <svg viewBox={[x, y, Math.max(...xs) - x, Math.max(...ys) - y].map((n) => n.toFixed(0)).join(' ')} className={s.icon} fillRule="evenodd" aria-hidden="true">
      <path d={drawShape(shape)} />
    </svg>
  )
})

export const neutralShape = (id, variant) => (id === 'figure' ? (variant === 'lantern' ? CAST.lantern : variant === 'chair' ? CAST.seated : CAST.standing) : CAST[id])
