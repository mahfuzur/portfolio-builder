// The drawn table, seen from straight above. Field is what the ball rolls over and against;
// Over is what it rolls beneath. Both are plain SVG in table units, so they print sharp at any size
// and are in the page before any script runs.
import { memo } from 'react'
import { FLIP, H, LANE, MID, W } from './table'
import s from './pinball.module.css'

// the cabinet runs on past both ends of the table, for screens that are taller than it
const OUTLINE = 'M20 1200V384A230 230 0 0 1 480 384V1200Z'
const line = (pts) => 'M' + pts.map((p) => p.map((v) => +v.toFixed(1)).join(' ')).join('L')

// a chrome rail: a dark edge, the metal, and the light along it
export function Rail({ d, w = 6 }) {
  return (
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path d={d} className={s.railEdge} strokeWidth={w + 3} />
      <path d={d} className={s.rail} strokeWidth={w} />
      <path d={d} className={s.railLight} strokeWidth={w * 0.28} />
    </g>
  )
}

function Defs() {
  return (
    <defs>
      <radialGradient id="pb-field" gradientUnits="userSpaceOnUse" cx="240" cy="560" r="620">
        <stop offset="0" className={s.stopFieldLight} />
        <stop offset="0.6" className={s.stopField} />
        <stop offset="1" className={s.stopFieldDark} />
      </radialGradient>
      <linearGradient id="pb-chrome" x1="0" x2="1" y1="0" y2="0">
        <stop offset="0" className={s.stopChromeDark} />
        <stop offset="0.28" className={s.stopChrome} />
        <stop offset="0.45" className={s.stopWhite} />
        <stop offset="0.62" className={s.stopChrome} />
        <stop offset="1" className={s.stopChromeDark} />
      </linearGradient>
      <radialGradient id="pb-glow">
        <stop offset="0" className={s.stopLamp} stopOpacity="0.75" />
        <stop offset="0.45" className={s.stopLamp} stopOpacity="0.24" />
        <stop offset="1" className={s.stopLamp} stopOpacity="0" />
      </radialGradient>
      <radialGradient id="pb-cap" cx="0.36" cy="0.3" r="0.85">
        <stop offset="0" className={s.stopBumperLight} />
        <stop offset="0.5" className={s.stopBumper} />
        <stop offset="1" className={s.stopBumperDark} />
      </radialGradient>
      <radialGradient id="pb-hole">
        <stop offset="0.35" stopColor="#02080f" />
        <stop offset="1" className={s.stopFieldDark} />
      </radialGradient>
      <linearGradient id="pb-apron" x1="0" x2="0" y1="0" y2="1">
        <stop offset="0" className={s.stopApron} />
        <stop offset="1" className={s.stopApronDark} />
      </linearGradient>
      <clipPath id="pb-outline">
        <path d={OUTLINE} />
      </clipPath>
    </defs>
  )
}

// wide rays over the whole field, in two blues, running out from the initials
function Rays({ at }) {
  const n = 28
  const wedge = (i) => {
    const a = ((i - 0.5) / n) * Math.PI * 2
    const b = ((i + 0.5) / n) * Math.PI * 2
    return `M${at.x} ${at.y}L${(at.x + 900 * Math.sin(a)).toFixed(1)} ${(at.y - 900 * Math.cos(a)).toFixed(1)}L${(at.x + 900 * Math.sin(b)).toFixed(1)} ${(at.y - 900 * Math.cos(b)).toFixed(1)}Z`
  }
  return <path d={Array.from({ length: n / 2 }, (_, i) => wedge(i * 2)).join('')} className={s.rays} />
}

// the starburst: one insert for each story, or an equal few for each when there are not many
function Burst({ at, items, isRead }) {
  const per = Math.max(1, Math.ceil(14 / items.length))
  const n = per * items.length
  const wide = Math.min(0.62, 9 / n)
  const r1 = at.r * 1.27
  return items.flatMap((it, k) =>
    Array.from({ length: per }, (_, j) => {
      const a = at.gap ? at.gap / 2 + ((k * per + j + 0.5) / n) * (360 - at.gap) : ((k * per + j) / n) * 360
      const w = at.r * Math.tan((Math.PI / n) * 0.66)
      const tip = w * wide * 0.5
      return (
        <g key={`${it.id}-${j}`} className={s.lamp} data-lit={isRead(it.id) || undefined} transform={`rotate(${a.toFixed(2)} ${at.x} ${at.y})`}>
          <path d={`M${at.x - w} ${at.y - at.r}L${at.x - tip} ${at.y - r1}H${at.x + tip}L${at.x + w} ${at.y - at.r}Z`} className={s.insert} />
        </g>
      )
    })
  )
}

const Arrow = ({ x, y, turn, lit, aim }) => (
  <g transform={`translate(${x} ${y}) rotate(${turn})`} className={s.lamp} data-lit={lit || undefined} data-aim={aim || undefined}>
    <circle r="34" className={s.glow} fill="url(#pb-glow)" />
    <path d="M0 -11L11 9H-11Z" className={s.insert} strokeLinejoin="round" />
  </g>
)

export const Field = memo(function Field({ t, m, isRead, aim, held }) {
  const lit = (x) => x.items.every((i) => isRead(i.id))
  const { ink, loop, bank, row } = t
  const top = t.targets.some((x) => ['lane', 'saucer', 'loop'].includes(x.kind))
  const letters = Array.from(m.initials).length
  const size = letters > 1 ? ink.size : ink.size * 1.3
  const mouths = t.targets.filter((x) => x.kind === 'lane')
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className={s.sheet} aria-hidden="true" focusable="false">
      <Defs />
      <rect y="-200" width={W} height={H + 400} className={s.body} />
      <g clipPath="url(#pb-outline)">
        <rect width={W} height={H + 200} fill="url(#pb-field)" />
        <Rays at={ink} />
        <rect x={LANE.wall} y="334" width="34" height="866" className={s.lane} />

        {/* the initials, inlaid, with the starburst round them */}
        <circle cx={ink.x} cy={ink.y} r={ink.r * 1.36} className={s.disc} />
        <Burst at={ink} items={m.items} isRead={isRead} />
        <circle cx={ink.x} cy={ink.y} r={ink.r * 0.95} className={s.plate} />
        <g className={s.initials} style={{ fontSize: size }} textAnchor="middle">
          <text x={ink.x + size * 0.045} y={ink.y + size * 0.36 + size * 0.045} className={s.inkShade}>{m.initials}</text>
          <text x={ink.x} y={ink.y + size * 0.36}>{m.initials}</text>
        </g>

        {/* with nothing at the top of the table, the name is lettered round the arch instead */}
        {!top && (
          <>
            <path id="pb-arc" d="M72 384A178 178 0 0 1 428 384" fill="none" />
            <text className={s.arcName} textAnchor="middle" style={{ fontSize: Math.min(46, 720 / Array.from(m.name).length) }}>
              <textPath href="#pb-arc" startOffset="50%">{m.name.toUpperCase()}</textPath>
            </text>
          </>
        )}

        {/* lettering beside each group */}
        <g className={s.words}>
          {bank && <text x="58" y={bank.y0 - 7}>JOBS</text>}
          {row && <text x="424" y={row.y0 - 7} textAnchor="end">SKILLS</text>}
          {t.bumps > 0 && <text x={t.cluster.x} y={Math.min(...t.targets.filter((x) => x.kind === 'bump').map((x) => x.y - x.r)) - 11} textAnchor="middle">PROJECTS</text>}
          {loop && <text x={loop.x + 27} y="398" textAnchor="middle" className={s.small}>STUDY</text>}
        </g>

        {t.targets.map((x) => (
          <Target key={x.id} x={x} loop={loop} lit={lit(x)} aim={aim === x.id} held={held === x.id} isRead={isRead} />
        ))}

        {/* the walls the ball rolls along */}
        {t.wall === 38 && <path d="M20 340L38 358V775H20Z" className={s.housing} />}
        {row && <rect x="435" y={row.y0 - 2} width="11" height={row.y1 - row.y0 + 4} className={s.housing} />}
        <Rail d={line(t.wall === 38 ? [[21, 341], [37, 358], [37, 775], [136, 858]] : [[21, 384], [21, 759], [136, 858]])} w={4} />
        <Rail d={line([[LANE.wall, 334], [LANE.wall, 775], [344, 858]])} w={4} />
        {mouths.length > 0 && t.posts.map((p) => <Rail key={p} d={`M${p} 238V288`} w={7} />)}
        <Slings t={t} />
      </g>
      <rect x="0" y="-200" width="20" height="1400" fill="url(#pb-chrome)" />
      <rect x="480" y="-200" width="20" height="1400" fill="url(#pb-chrome)" />
      <Rail d="M20 1200V384A230 230 0 0 1 480 384V1200" w={5} />
      {[[32, 164], [468, 164]].map(([x, y]) => (
        <g key={x} transform={`translate(${x} ${y})`}>
          <circle r="7" className={s.screw} />
          <path d="M-4 -4L4 4" className={s.slot} />
        </g>
      ))}
    </svg>
  )
})

function Slings({ t }) {
  return t.slings.map((p, i) => {
    const [cx, cy] = [0, 1].map((k) => (p[0][k] + p[1][k] + p[2][k]) / 3)
    const small = p.map(([x, y]) => [cx + (x - cx) * 0.55, cy + (y - cy) * 0.55])
    return (
      <g key={i} data-knock={i ? 'sling-right' : 'sling-left'}>
        <path d={line(p) + 'Z'} className={s.sling} strokeLinejoin="round" />
        <path d={line(small) + 'Z'} className={s.slingLamp} strokeLinejoin="round" />
      </g>
    )
  })
}

function Target({ x, loop, lit, aim, held, isRead }) {
  const left = x.items.filter((i) => !isRead(i.id)).length
  const mark = (x.items.find((i) => !isRead(i.id)) || x.items[0]).mark
  // a target that stands for several stories says how many are still to come
  const more = x.items.length > 1 && left > 1 ? `+${left - 1}` : ''
  const lamp = { lit, aim: aim || held }

  if (x.kind === 'drop') {
    return (
      <g>
        <Arrow x={72} y={x.y + 9} turn={-90} {...lamp} />
        <text x="61" y={x.y - 9} className={s.mark}>{mark}{more && <tspan dx="5" className={s.more}>{more}</tspan>}</text>
        <rect x="38" y={x.y - x.half} width="6" height={x.half * 2} rx="2" className={s.slotHole} />
        <g className={s.drop} data-down={held || lit || undefined} data-knock={x.id}>
          <rect x="38" y={x.y - x.half} width="13" height={x.half * 2} rx="2.5" className={s.dropFace} />
          <rect x="46" y={x.y - x.half + 3} width="3.5" height={x.half * 2 - 6} rx="1.5" className={s.dropStripe} />
        </g>
      </g>
    )
  }
  if (x.kind === 'stand') {
    return (
      <g>
        <Arrow x={412} y={x.y + 9} turn={90} {...lamp} />
        <text x="423" y={x.y - 9} textAnchor="end" className={s.mark}>{more && <tspan className={s.more}>{more} </tspan>}{mark}</text>
        <g data-knock={x.id} className={s.stand} data-lit={lit || undefined}>
          <rect x="428" y={x.y - x.half} width="9" height={x.half * 2} rx="4" className={s.standFace} />
          <circle cx="432.5" cy={x.y} r="3" className={s.standDot} />
        </g>
      </g>
    )
  }
  if (x.kind === 'lane') {
    return (
      <g>
        <text x={x.x} y="230" textAnchor="middle" className={s.mark}>{mark}</text>
        <Arrow x={x.x} y={x.y + 40} turn={0} {...lamp} />
        <circle cx={x.x} cy={x.y + 4} r="9" className={s.rollover} data-knock={x.id} />
      </g>
    )
  }
  if (x.kind === 'saucer') {
    return (
      <g className={s.lamp} data-lit={lit || undefined} data-aim={lamp.aim || undefined} data-knock={x.id}>
        <circle cx={x.x} cy={x.y} r="62" className={s.glow} fill="url(#pb-glow)" />
        <circle cx={x.x} cy={x.y} r={x.r + 7} className={s.saucerRim} />
        <circle cx={x.x} cy={x.y} r={x.r + 7} className={s.insertRing} />
        <circle cx={x.x} cy={x.y} r={x.r - 1} fill="url(#pb-hole)" className={s.saucerHole} />
        <path id="pb-saucer" d={`M${x.x - 39} ${x.y}A39 39 0 0 1 ${x.x + 39} ${x.y}`} fill="none" />
        <text className={s.small} textAnchor="middle">
          <textPath href="#pb-saucer" startOffset="50%">CONTACT</textPath>
        </text>
      </g>
    )
  }
  if (x.kind === 'loop') {
    const d = `M${loop.in} ${loop.mouth}V290A26 26 0 0 1 ${loop.out} 290V${loop.end}`
    const outer = `M${loop.x - 40} ${loop.mouth}V290A40 40 0 0 1 ${loop.x + 40} 290V${loop.end}`
    const inner = `M${loop.x - 12} ${loop.mouth}V290A12 12 0 0 1 ${loop.x + 12} 290V${loop.end}Z`
    return (
      <g data-knock={x.id}>
        <path d={d} className={s.ramp} />
        <g className={s.lamp} data-lit={lit || undefined} data-aim={lamp.aim || undefined}>
          {[[loop.in, 366, 0], [loop.in, 336, 0], [loop.in, 306, 0], [loop.x, 264, 90], [loop.out, 306, 180], [loop.out, 336, 180]].map(([a, b, r], i) => (
            <path key={i} d="M-7 5L0 -4L7 5" transform={`translate(${a} ${b}) rotate(${r})`} className={s.chevron} style={{ '--i': i }} />
          ))}
        </g>
        <path d={inner} className={s.island} />
        <Rail d={outer} w={4.5} />
        <Rail d={inner} w={3} />
        <Arrow x={loop.in} y={loop.mouth + 22} turn={0} {...lamp} />
      </g>
    )
  }
  // a bumper
  const r = x.r
  const chars = Array.from(mark).length
  return (
    <g data-knock={x.id}>
      <g className={s.lamp} data-lit={lit || undefined} data-aim={lamp.aim || undefined}>
        <circle cx={x.x} cy={x.y} r={r * 2} className={s.glow} fill="url(#pb-glow)" />
      </g>
      <ellipse cx={x.x + 5} cy={x.y + 8} rx={r + 2} ry={r + 2} className={s.shade} />
      <circle cx={x.x} cy={x.y} r={r} className={s.skirt} />
      <g className={s.lamp} data-lit={lit || undefined} data-aim={lamp.aim || undefined}>
        <circle cx={x.x} cy={x.y} r={r - 5} className={s.insertRing} strokeWidth="5" />
      </g>
      <g className={s.cap} data-lit={lit || undefined}>
        <circle cx={x.x} cy={x.y} r={r - 9} fill="url(#pb-cap)" />
        <circle cx={x.x} cy={x.y} r={r - 13} className={s.capLine} />
        <text x={x.x} y={x.y + r * (more ? 0.12 : 0.24)} textAnchor="middle" className={s.capMark} style={{ fontSize: r * (chars > 1 ? 0.62 : 0.8) }}>{mark}</text>
        {more && <text x={x.x} y={x.y + r * 0.5} textAnchor="middle" className={s.capMore}>{more}</text>}
      </g>
    </g>
  )
}

// what lies over the ball: the line of aim, the wire gates, the apron
export const Over = memo(function Over({ t, aimLine }) {
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className={s.sheet} aria-hidden="true" focusable="false">
      {aimLine && <path d={line(aimLine)} className={s.aimLine} />}
      <path d={`M480 310L446 334${t.loop && t.loop.x > 340 ? 'M425 232L374 248' : ''}`} className={s.wire} />
      {[1, -1].map((side) => (
        <g key={side} transform={side < 0 ? `translate(${MID * 2 + 6} 0) scale(-1 1)` : undefined}>
          <path d={`M${side < 0 ? 40 : 20} 1200V782L134 879L152 906L190 932V1200Z`} fill="url(#pb-apron)" className={s.apron} />
          <path d={`M${side < 0 ? 40 : 20} 782L134 879L152 906L190 932V1200`} className={s.apronEdge} />
        </g>
      ))}
      <Rail d={`M${LANE.wall} 775V1200`} w={4} />
      <g className={s.apronWords} textAnchor="middle">
        <text x="374" y="962">HOLD</text>
        <text x="374" y="980" className={s.small}>TO AIM</text>
      </g>
      <path d="M190 1200V972Q241 958 296 972V1200Z" className={s.drain} />
    </svg>
  )
})

export const Flipper = ({ innerRef, side }) => (
  <div className={s.flipper} data-side={side} ref={innerRef}>
    <svg viewBox="-14 -14 106 28" aria-hidden="true" focusable="false">
      <path d={`M0 -10.5L${FLIP.len} -6.5A6.5 6.5 0 0 1 ${FLIP.len} 6.5L0 10.5A10.5 10.5 0 0 1 0 -10.5Z`} className={s.rubber} />
      <path d={`M0 -7L${FLIP.len - 2} -3.6A3.6 3.6 0 0 1 ${FLIP.len - 2} 3.6L0 7A7 7 0 0 1 0 -7Z`} className={s.bat} />
      <circle r="4.6" className={s.pivot} />
    </svg>
  </div>
)

export const Ball = ({ innerRef, bandRef }) => (
  <div className={s.ball} ref={innerRef}>
    <svg viewBox="-22 -22 44 44" aria-hidden="true" focusable="false">
      <defs>
        <radialGradient id="pb-ball" cx="0.36" cy="0.3" r="0.8">
          <stop offset="0" stopColor="#fff" />
          <stop offset="0.22" className={s.stopBall} />
          <stop offset="0.55" className={s.stopSteel} />
          <stop offset="0.86" className={s.stopSteelDark} />
          <stop offset="1" className={s.stopSteel} />
        </radialGradient>
        <radialGradient id="pb-under">
          <stop offset="0.5" stopColor="#020a14" stopOpacity="0.6" />
          <stop offset="1" stopColor="#020a14" stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle cx="4" cy="6" r="15" fill="url(#pb-under)" />
      <circle r="11" fill="url(#pb-ball)" />
      <path ref={bandRef} className={s.band} />
      <ellipse cx="-3.6" cy="-4.4" rx="3" ry="2" transform="rotate(-38 -3.6 -4.4)" fill="#fff" opacity="0.95" />
    </svg>
  </div>
)

export const Plunger = ({ innerRef }) => (
  <div className={s.plunger} ref={innerRef}>
    <svg viewBox="0 0 30 110" aria-hidden="true" focusable="false">
      <path d="M15 8V110" className={s.rod} />
      <path d={Array.from({ length: 7 }, (_, i) => `M6 ${26 + i * 9}L24 ${31 + i * 9}`).join('')} className={s.spring} />
      <rect x="5" y="2" width="20" height="9" rx="3" className={s.tip} />
    </svg>
  </div>
)
