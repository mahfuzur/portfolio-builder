// The engraved sheet. <Ground> is everything that never changes; <Ink> is what the voyage adds.
import { memo } from 'react'
import { f1 } from './geo'
import { Rose, Whale, Light, Town, Flag, SYMBOLS } from './marks'
import s from './atlas.module.css'

const ink = 'var(--ink)'
const paper = 'var(--paper)'

const TINTS = [
  ['var(--land)', 'var(--border)'],
  ['var(--land)', 'var(--route)'],
  ['var(--border)', 'var(--land)'],
]

function Island({ isle, id, ground: g = isle.ground }) {
  const [wash, edge] = TINTS[g.tint]
  const w = Math.min(isle.r, 150)
  return (
    <g strokeLinejoin="round" strokeLinecap="round" fill="none">
      <clipPath id={id}>
        <path d={g.d} />
      </clipPath>
      {/* sea wash, deepest against the shore */}
      <g stroke="var(--sea)">
        <path d={g.d} strokeWidth="64" opacity=".2" />
        <path d={g.d} strokeWidth="44" opacity=".26" />
        <path d={g.d} strokeWidth="24" opacity=".36" />
      </g>
      <path d={g.hatch} stroke={ink} strokeWidth=".75" opacity=".82" />
      <path d={g.d} fill={paper} />
      <g clipPath={`url(#${id})`}>
        <path d={g.d} fill={wash} opacity=".3" />
        <path d={g.d} stroke={wash} strokeWidth={f1(w * 0.75)} opacity=".22" />
        <path d={g.d} stroke={wash} strokeWidth={f1(w * 0.5)} opacity=".26" />
        <path d={g.d} stroke={edge} strokeWidth={f1(w * 0.26)} opacity=".24" />
        <path d={g.d} stroke={edge} strokeWidth={f1(w * 0.13)} opacity=".34" />
        {g.river && (
          <>
            <path d={g.river} stroke={ink} strokeWidth="4.4" />
            <path d={g.river} stroke="var(--sea)" strokeWidth="2.600" />
          </>
        )}
      </g>
      <path d={g.d} stroke={ink} strokeWidth="1.9" />
      <path d={g.d} stroke={ink} strokeWidth=".6" opacity=".7" transform="translate(1.400 1.100)" />
      {g.rocks && <path d={g.rocks} fill={paper} stroke={ink} strokeWidth=".9" />}
      {g.hills.map((h, i) => (
        <g key={i} stroke={ink}>
          <path d={h.shape} fill={paper} stroke="none" />
          <path d={h.shape} fill={wash} opacity=".45" stroke="none" />
          <path d={h.shape} strokeWidth="1.200" />
          <path d={h.shade} strokeWidth=".65" />
        </g>
      ))}
      {g.trees && <path d={g.trees} stroke={ink} strokeWidth=".8" fill="var(--border)" fillOpacity=".5" />}
    </g>
  )
}

function Border({ world }) {
  const { W, H, B, foot, footY } = world
  const k = B / 46
  const at = (o) => ({ x: o * k, y: o * k, width: W - 2 * o * k, height: H - 2 * o * k })
  const bars = (() => {
    let d = ''
    const a = 25 * k
    const t = 9 * k
    const run = (len, put) => {
      const n = Math.max(2, Math.round((len - 2 * (a + t)) / 44 / 2) * 2 + 1)
      const step = (len - 2 * (a + t)) / n
      for (let i = 0; i < n; i += 2) put(a + t + i * step, step)
    }
    run(W, (x, l) => (d += `M${f1(x)} ${f1(a)}h${f1(l)}v${f1(t)}h${f1(-l)}zM${f1(x)} ${f1(H - a - t)}h${f1(l)}v${f1(t)}h${f1(-l)}z`))
    run(H, (y, l) => (d += `M${f1(a)} ${f1(y)}v${f1(l)}h${f1(t)}v${f1(-l)}zM${f1(W - a - t)} ${f1(y)}v${f1(l)}h${f1(t)}v${f1(-l)}z`))
    return d
  })()
  const chain = (() => {
    let d = ''
    const c = 18 * k
    const q = 4.2 * k
    const one = (x, y) => (d += `M${f1(x - q * 1.7)} ${f1(y)}L${f1(x)} ${f1(y - q)}L${f1(x + q * 1.7)} ${f1(y)}L${f1(x)} ${f1(y + q)}Z`)
    const step = 22 * k
    const nx = Math.round((W - 60 * k) / step)
    const ny = Math.round((H - 60 * k) / step)
    for (let i = 1; i < nx; i++) for (const y of [c, H - c]) one(30 * k + ((W - 60 * k) * i) / nx, y)
    for (let i = 1; i < ny; i++) for (const x of [c, W - c]) one(x, 30 * k + ((H - 60 * k) * i) / ny)
    return d
  })()
  const frame = `M0 0H${W}V${H}H0ZM${B} ${B}V${H - B}H${W - B}V${B}Z`
  return (
    <g fill="none" stroke={ink}>
      <path d={frame} fill={paper} fillRule="evenodd" stroke="none" />
      <path d={`M${B} ${footY}H${W - B}V${footY + foot}H${B}Z`} fill={paper} stroke="none" />
      <path d={`M${B} ${footY}H${W - B}V${footY + foot}H${B}Z`} fill="var(--land)" opacity=".25" stroke="none" />
      <rect {...at(18)} stroke="var(--border)" strokeWidth={14 * k} opacity=".62" />
      <path d={chain} fill={paper} strokeWidth=".7" />
      <rect {...at(8)} strokeWidth="2.400" />
      <rect {...at(11)} strokeWidth=".7" />
      <rect {...at(25)} strokeWidth="1" />
      <path d={bars} fill={ink} stroke="none" />
      <rect {...at(34)} strokeWidth="1" />
      <rect x={B - 4 * k} y={B - 4 * k} width={W - 2 * B + 8 * k} height={H - 2 * B + 8 * k} strokeWidth=".7" />
      <rect x={B} y={B} width={W - 2 * B} height={H - 2 * B} strokeWidth="1.600" />
      <path d={`M${B} ${footY}H${W - B}M${B} ${footY + 4}H${W - B}`} strokeWidth="1.100" />
      {[[0, 0], [W, 0], [0, H], [W, H]].map(([x, y], i) => (
        <g key={i} transform={`translate(${x} ${y}) scale(${(x ? -1 : 1) * k} ${(y ? -1 : 1) * k})`}>
          <path d="M8 8H34V34H8Z" fill={paper} strokeWidth="1.600" />
          <circle cx="21" cy="21" r="9.500" fill="var(--route)" strokeWidth="1" />
          <path d="M21 9L23.500 18.500L33 21L23.500 23.500L21 33L18.500 23.500L9 21L18.500 18.500Z" fill={paper} strokeWidth=".9" />
        </g>
      ))}
    </g>
  )
}

function Rule({ rule }) {
  if (!rule) return null
  const w = rule.w / 2
  const one = `M16 0C${f1(w * 0.3)} -13 ${f1(w * 0.4)} 11 ${f1(w * 0.66)} 1S${f1(w * 0.92)} -9 ${f1(w)} 0M16 0C${f1(w * 0.3)} 13 ${f1(w * 0.4)} -11 ${f1(w * 0.66)} -1S${f1(w * 0.92)} 9 ${f1(w)} 0`
  return (
    <g transform={`translate(${f1(rule.x)} ${f1(rule.y)})`} fill="none" stroke={ink} strokeWidth="1.300" strokeLinecap="round" strokeLinejoin="round">
      <path d={one} />
      <path d={one} transform="scale(-1 1)" />
      <circle cx={w} r="3" fill="var(--route)" />
      <circle cx={-w} r="3" fill="var(--route)" />
      <path d="M0 -15L5 -5L16 0L5 5L0 15L-5 5L-16 0L-5 -5Z" fill="var(--land)" />
      <circle r="4" fill="var(--route)" />
    </g>
  )
}

function Scale({ scale }) {
  if (!scale) return null
  const { x, y, w, ticks } = scale
  const at = [0, ...ticks.map((t) => t.w)]
  return (
    <g transform={`translate(${f1(x)} ${f1(y)})`} stroke={ink} fill="none">
      <text className={s.scaleTitle} x={w / 2} y="-16" textAnchor="middle" stroke="none">
        Breadth of an island for years spent
      </text>
      <path d={`M0 0H${w}V9H0Z`} fill={paper} strokeWidth="1.200" />
      {at.slice(1).map((b, i) => (
        <path key={i} d={`M${f1(at[i])} ${i % 2 ? 4.5 : 0}H${f1(b)}v4.500H${f1(at[i])}Z`} fill={ink} stroke="none" />
      ))}
      {ticks.map((t) => (
        <g key={t.y}>
          <path d={`M${f1(t.w)} -4V9`} strokeWidth="1.100" />
          <text className={s.scaleText} x={f1(t.w)} y="25" textAnchor="middle" stroke="none">
            {t.y}
          </text>
        </g>
      ))}
    </g>
  )
}

export const Ground = memo(function Ground({ world, rhumbs }) {
  const { W, H, sea, islands, islet, skerries, beyond, rose, knots, rays, whale, lamps } = world
  const isles = [...islands, islet, ...skerries].filter(Boolean)
  return (
    <svg className={s.svg} width={W} height={H} viewBox={`0 0 ${W} ${H}`} aria-hidden="true">
      <clipPath id="oa-sea">
        <rect x={sea.x} y={sea.y} width={sea.w} height={sea.h} />
      </clipPath>
      <g clipPath="url(#oa-sea)">
        {rhumbs && (
          <g fill="none" strokeWidth=".9">
            <path d={rays.ink} stroke={ink} opacity=".34" />
            <path d={rays.red} stroke="var(--route)" opacity=".62" />
            {knots.map((k, i) => (
              <circle key={i} cx={k.x} cy={k.y} r="3.500" fill={paper} stroke={ink} opacity=".6" />
            ))}
          </g>
        )}
        <g fill="none" stroke={ink} strokeWidth=".95" strokeLinecap="round" opacity=".5">
          {world.waves.map((d, i) => (
            <path key={i} d={d} />
          ))}
        </g>
        {beyond && (
          <g fill="none" strokeLinejoin="round">
            <path d={beyond.ground.d} stroke="var(--sea)" strokeWidth="26" opacity=".22" />
            <path d={beyond.ground.d} fill={paper} />
            <path d={beyond.ground.d} stroke={ink} strokeWidth="1.300" strokeDasharray="7 6" />
            <text className={s.unknown} x={beyond.x} y={beyond.y - 4} textAnchor="middle">
              <tspan x={beyond.x}>Parts</tspan>
              <tspan x={beyond.x} dy="1.1em">
                Unknown
              </tspan>
            </text>
          </g>
        )}
        {isles.map((isle, i) => (
          <Island key={i} isle={isle} id={`oa-land-${i}`} />
        ))}
        {whale && (
          <g transform={`translate(${f1(whale.x - (world.kind === 'phone' ? 72 : 96))} ${f1(whale.y - (world.kind === 'phone' ? 46 : 62))}) scale(${world.kind === 'phone' ? 0.72 : 0.96})`}>
            <Whale spoutClass={s.spout} />
          </g>
        )}
        <g transform={`translate(${f1(rose.x)} ${f1(rose.y)}) scale(${f1(rose.r) / 100})`}>
          <Rose />
        </g>
        {islands.map((isle, i) => {
          const k = isle.home ? 1.12 : Math.min(1.15, 0.72 + isle.r / 300)
          return (
            <g key={i} transform={`translate(${f1(isle.town.x)} ${f1(isle.town.y + 8)}) scale(${f1(k * 10) / 10})`}>
              {isle.home && (
                <g transform={`translate(${Math.cos(isle.face) < 0 ? 40 : -48} -6)`}>
                  <Flag flip={Math.cos(isle.face) > 0} />
                </g>
              )}
              <Town home={isle.home} />
            </g>
          )
        })}
        {lamps.map((l) => (
          <g key={l.id} transform={`translate(${f1(l.x)} ${f1(l.y)}) scale(${l.tall / 54})`}>
            <Light beamClass={s.beam} />
          </g>
        ))}
      </g>
      <Border world={world} />
      <Scale scale={world.scale} />
      <Rule rule={world.rule} />
    </svg>
  )
})

// A name lettered along the coast. Until the ship arrives it is covered by a mask; the mask is drawn
// away along the same curve, so the letters come one after another in any script.
function Name({ label, id, on, cls }) {
  const { rows, size, flat, foreign } = label
  const letters = rows.map((r, i) =>
    flat ? (
      <text key={i} x={f1(r.x)} y={f1(r.y)} textAnchor="middle" direction="rtl">
        {r.text}
      </text>
    ) : (
      <text key={i} textAnchor="middle">
        <textPath href={`#${id}-${i}`} startOffset="50%">
          {r.text}
        </textPath>
      </text>
    )
  )
  const b = label.box
  return (
    <g className={`${s.name} ${cls || ''}`} data-on={on || undefined} data-foreign={foreign || undefined} style={{ fontSize: size }}>
      {!flat && rows.map((r, i) => <path key={i} id={`${id}-${i}`} d={r.d} fill="none" />)}
      <mask id={`${id}-m`} maskUnits="userSpaceOnUse" x={f1(b.x - 60)} y={f1(b.y - 60)} width={f1(b.w + 120)} height={f1(b.h + 120)}>
        {rows.map((r, i) => (
          <path
            key={i}
            className={s.reveal}
            style={{ '--row': i, '--rows': rows.length }}
            d={flat ? `M${f1(b.x + b.w)} ${f1(r.y - size * 0.3)}H${f1(b.x)}` : r.d}
            pathLength="1"
            strokeWidth={size * 1.7}
          />
        ))}
      </mask>
      <g mask={`url(#${id}-m)`}>{letters}</g>
    </g>
  )
}

export const Ink = memo(function Ink({ world, m, reached, legRefs, yearRefs }) {
  const { W, H, islands, islet, lamps, legs, waters } = world
  return (
    <svg className={`${s.svg} ${s.ink}`} width={W} height={H} viewBox={`0 0 ${W} ${H}`} aria-hidden="true">
      <g className={s.waters}>
        {waters.map((w, i) => (
          <text key={i} style={{ fontSize: w.size }} textAnchor="middle" data-foreign={w.foreign || undefined} direction={w.rtl ? 'rtl' : undefined}>
            {w.lines.map((line, j) => (
              <tspan key={j} x={f1(w.x)} y={f1(w.y + w.size * 0.33 + (j - (w.lines.length - 1) / 2) * w.size * 1.15)}>
                {line}
              </tspan>
            ))}
          </text>
        ))}
      </g>
      <g fill="none" stroke="var(--route)" strokeWidth="5" strokeLinecap="round">
        {legs.map((leg, i) => (
          <path
            key={i}
            ref={(el) => {
              legRefs.current[i] = el
            }}
          />
        ))}
      </g>
      {legs.map(
        (leg, i) =>
          leg.years && (
            <g
              key={i}
              className={s.years}
              style={{ fontSize: leg.years.size }}
              ref={(el) => {
                yearRefs.current[i] = el
              }}
            >
              <path id={`oa-leg-${i}`} d={leg.years.d} fill="none" />
              <text textAnchor="middle" dy="-9">
                <textPath href={`#oa-leg-${i}`} startOffset="50%">
                  {leg.years.text}
                </textPath>
              </text>
            </g>
          )
      )}
      {islands.map((isle, i) => (
        <g key={i}>
          <Name label={isle.label} id={`oa-name-${i}`} on={isle.home || reached >= i} />
          {isle.marksAt && (
            <g className={s.marks} data-on={reached >= i || undefined}>
              {m.ports[isle.port].skills.map((n, k, all) => {
                const row = Math.floor(k / 4)
                const inRow = Math.min(4, all.length - row * 4)
                return (
                  <g key={n} transform={`translate(${f1(isle.marksAt.x + ((k % 4) - (inRow - 1) / 2) * 27 - 12)} ${f1(isle.marksAt.y + row * 27 - 12)})`}>
                    <circle cx="12" cy="12" r="12.500" />
                    <path d={SYMBOLS[n % SYMBOLS.length]} transform="translate(3 3) scale(.75)" />
                  </g>
                )
              })}
            </g>
          )}
        </g>
      ))}
      {islet && <Name label={islet.label} id="oa-name-islet" on />}
      {lamps.map((l) => (
        <text
          key={l.id}
          className={s.lamp}
          data-on={l.port < 0 || reached >= l.port + 1 || undefined}
          data-foreign={l.foreign || undefined}
          style={{ fontSize: l.px }}
          textAnchor={l.right ? 'start' : 'end'}
        >
          {l.lines.map((line, j) => (
            <tspan key={j} x={f1(l.x + (l.right ? 15 : -15))} y={f1(l.y - 12 - (l.lines.length * l.px * 1.05) / 2 + (j + 0.82) * l.px * 1.05)}>
              {line}
            </tspan>
          ))}
        </text>
      ))}
    </svg>
  )
})
