// The movement, drawn in code: everything that turns under the glass. It is a picture only; every word on it is also
// on a card. Parts named with data-part are turned from outside by setting their transform.
import { memo } from 'react'
import { COUNT, arcLine, band, capsWidth, circle, cock, escapeWheel, finger, gear, pitch, plateText, polar, spiral, star, tooth, windows } from './geometry'
import { SITES, TEETH, TITLES, engravable } from './model'
import s from './drawing.module.css'

const f = (v) => Math.round(v * 100) / 100
const move = ([x, y]) => `translate(${f(x)} ${f(y)})`
const turn = (a) => `rotate(${f(a)})`

export function Defs({ id }) {
  return (
    <defs>
      <linearGradient id={`${id}brass`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" className={s.brassLight} />
        <stop offset=".3" className={s.brass} />
        <stop offset=".5" className={s.brassPale} />
        <stop offset=".72" className={s.brass} />
        <stop offset="1" className={s.brassDark} />
      </linearGradient>
      <linearGradient id={`${id}steel`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" className={s.steelLight} />
        <stop offset=".45" className={s.steel} />
        <stop offset=".6" className={s.steelLight} />
        <stop offset="1" className={s.steelDark} />
      </linearGradient>
      <linearGradient id={`${id}wave`} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" className={s.steelMid} />
        <stop offset=".12" className={s.steelLight} />
        <stop offset=".55" className={s.steel} />
        <stop offset="1" className={s.steelMid} />
      </linearGradient>
      <pattern id={`${id}stripes`} width="24" height="24" patternUnits="userSpaceOnUse" patternTransform="rotate(28)">
        <rect width="24.5" height="24.5" fill={`url(#${id}wave)`} />
      </pattern>
      <radialGradient id={`${id}pearl`} cx=".38" cy=".32" r=".7">
        <stop offset="0" className={s.pearlLight} />
        <stop offset="1" className={s.pearlDark} />
      </radialGradient>
      <pattern id={`${id}pearls`} width="22" height="38" patternUnits="userSpaceOnUse">
        <rect width="22" height="38" className={s.plate} />
        {[
          [0, 0], [22, 0], [11, 19], [-11, 19], [33, 19], [0, 38], [22, 38],
        ].map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r="13.5" fill={`url(#${id}pearl)`} className={s.pearl} />
        ))}
      </pattern>
      <radialGradient id={`${id}under`}>
        <stop offset=".84" stopColor="#000" stopOpacity=".55" />
        <stop offset="1" stopColor="#000" stopOpacity="0" />
      </radialGradient>
      <radialGradient id={`${id}ruby`} cx=".36" cy=".32" r=".75">
        <stop offset="0" className={s.rubyLight} />
        <stop offset=".45" className={s.ruby} />
        <stop offset="1" className={s.rubyDark} />
      </radialGradient>
      <radialGradient id={`${id}screw`} cx=".35" cy=".3" r=".8">
        <stop offset="0" className={s.screwLight} />
        <stop offset=".5" className={s.screw} />
        <stop offset="1" className={s.screwDark} />
      </radialGradient>
    </defs>
  )
}

// Cut letters: a dark groove with light caught on its lower edge.
export function Cut({ path, size, children, className = '', track = 0.06, anchor = 'middle' }) {
  const start = anchor === 'middle' ? '50%' : anchor === 'end' ? '100%' : '0%'
  const word = (k) => (
    <text key={k} className={`${s[k]} ${className}`} fontSize={f(size)} letterSpacing={f(size * track)} textAnchor={anchor} dy={k === 'glint' ? size * 0.045 : 0}>
      {path ? (
        <textPath href={`#${path}`} startOffset={start}>
          {children}
        </textPath>
      ) : (
        children
      )}
    </text>
  )
  return ['glint', 'cut'].map(word)
}

// Wheels are drawn once at angle 0; the group around each carries its turn.
function Wheel({ id, part, pose, at, teeth, metal = 'brass', cut, hub, lines = [], children }) {
  const r = pitch(teeth)
  return (
    <g transform={move(at)}>
      <circle r={r + 14} fill={`url(#${id}under)`} />
      <g data-part={part} transform={turn(pose[part])}>
        <path d={gear(teeth) + (cut || '')} fill={`url(#${id}${metal})`} fillRule="evenodd" className={s.edge} />
        {cut && <path d={cut} className={s.bevel} />}
        <circle r={f(r - 6)} className={s.groove} />
        {lines.map((l) => (
          <circle key={l} r={l} className={s.groove} />
        ))}
        {hub && <circle r={hub} fill={`url(#${id}${metal === 'brass' ? 'steel' : 'brass'})`} className={s.edge} />}
        {children}
      </g>
    </g>
  )
}

const Pinion = ({ id, teeth }) => (
  <>
    <path d={gear(teeth)} fill={`url(#${id}steel)`} className={s.edge} />
    <circle r="3.4" className={s.hole} />
  </>
)

export const Screw = ({ id, at, r = 9, slot = 20 }) => (
  <g transform={move(at)}>
    <circle r={f(r + 2.6)} className={s.sink} />
    <circle r={r} fill={`url(#${id}screw)`} className={s.edge} />
    <path d={`M${-r + 1} 0H${r - 1}`} transform={turn(slot)} className={s.slot} />
  </g>
)

// A ruby pressed into metal. Skills sit in a gold setting; the plain ones are only bearings.
const Jewel = ({ id, at, r = 8, gold, ...rest }) => (
  <g transform={move(at)} {...rest}>
    {gold && <circle r={f(r * 2.05)} className={s.glow} />}
    <circle r={f(r * 1.45)} className={gold ? s.gold : s.sink} />
    <circle r={f(r)} fill={`url(#${id}ruby)`} className={s.edge} />
    <circle r={f(r * 0.27)} className={s.hole} />
    <ellipse cx={f(-r * 0.38)} cy={f(-r * 0.45)} rx={f(r * 0.28)} ry={f(r * 0.18)} className={s.spark} />
  </g>
)

// A steel plate with stripes and one thin polished bevel round its edge.
const Plate = ({ id, d }) => (
  <>
    <path d={d} className={s.shade} />
    <path d={d} className={s.chamfer} />
    <path d={d} fill={`url(#${id}stripes)`} fillRule="evenodd" className={s.edge} />
  </>
)

const Sign = ({ id, k, r, h }) => (
  <>
    <path id={`${id}sign${k}`} d={arcLine(r, -h, h)} fill="none" />
    <Cut path={`${id}sign${k}`} size={27} track={0.12}>
      {TITLES[SITES[k]]}
    </Cut>
  </>
)

const Ends = ({ id, r, h, slot = 10 }) => (
  <>
    <Screw id={id} at={polar(r, -h)} slot={slot} />
    <Screw id={id} at={polar(r, h)} slot={slot + 47} />
  </>
)

// What stands where a part of the résumé is missing.
const Blank = ({ id, k }) => (
  <g>
    <Plate id={id} d={band(141, 366, 27.5)} />
    <Screw id={id} at={polar(344, -22)} slot={k * 31} />
    <Screw id={id} at={polar(344, 22)} slot={k * 47 + 20} />
    <Screw id={id} at={polar(166, 0)} slot={k * 13 + 60} />
  </g>
)

function Movement({ id, model, lay, start, stops }) {
  const at = lay.at
  const p = start
  const { dir } = lay
  const on = Object.fromEntries(SITES.map((k) => [k, stops.includes(k)]))
  const wheel = { id, pose: p }
  const site = (k, body) => (
    <g key={k} transform={turn(lay.site(k))} data-site={on[SITES[k]] ? SITES[k] : undefined}>
      {on[SITES[k]] ? body : <Blank id={id} k={k} />}
    </g>
  )
  const line = plateText(model.line, 97)
  const many = Math.min(model.projects.length, TEETH * 2)
  const upper = Math.max(0, many - TEETH)
  const courses = Math.min(12, model.courses.length)

  // the finger bridges and their rubies
  const g = model.bridges.length
  const spread = Math.min(16.5, 47 / Math.max(1, g))
  const fingers = model.bridges.map((b, i) => {
    const mid = (i - (g - 1) / 2) * spread * dir
    const h = Math.min(6.6, spread * 0.42)
    const step = Math.min(38, 146 / Math.max(1, b.set - 1))
    const end = Math.max(150, 306 - (b.set - 1) * step - 6)
    const wide = end * Math.sin((h * Math.PI) / 180)
    return { mid, h, end, jewels: Array.from({ length: b.set }, (_, j) => ({ at: polar(306 - j * step, mid), r: f(Math.min(10.5, wide * 0.5, step * 0.32)) })) }
  })

  return (
    <g>
      <path d={circle(374)} fill={`url(#${id}pearls)`} />
      {[0, 1, 2, 3, 4, 5].map((k) => (
        <g key={k} transform={turn(30 + 60 * k)}>
          <circle cy={-318} r="30" className={s.well} />
          <Screw id={id} at={[0, -318]} r={11} slot={k * 37 + 15} />
        </g>
      ))}

      {/* the going train, lowest wheels first */}
      {on.projects && (
        <Wheel {...wheel} part="relay" at={at.relay} teeth={COUNT.relay} cut={windows(4, 17, 34, 7)}>
          <Pinion id={id} teeth={COUNT.relayPinion} />
        </Wheel>
      )}
      <Wheel {...wheel} part="sun" at={at.sun} teeth={COUNT.sun} lines={[116]} />
      {on.education && (
        <Wheel {...wheel} part="barrel" at={at.barrel} teeth={COUNT.barrel} cut={circle(88)}>
          <circle r="88" className={s.drum} />
          <path d={spiral(24, 86, 8)} className={s.mainspring} />
          <circle r="88" className={s.groove} />
        </Wheel>
      )}
      {on.skills && (
        <Wheel {...wheel} part="slow" at={at.slow} teeth={COUNT.slow} cut={windows(5, 26, 82, 11)} hub={16} lines={[22]}>
          <circle r="4" className={s.hole} />
        </Wheel>
      )}
      {on.experience && (
        <>
          <Wheel {...wheel} part="calendar" at={at.calendar} teeth={COUNT.calendar} cut={windows(6, 30, 90, 10)} hub={18} lines={[97, 25]} />
          <g transform={move(at.idler)}>
            <g data-part="idler" transform={turn(p.idler)}>
              <Pinion id={id} teeth={COUNT.idler} />
            </g>
          </g>
        </>
      )}
      {on.about && (
        <>
          <Wheel {...wheel} part="third" at={at.third} teeth={COUNT.third} cut={windows(4, 19, 42, 7)}>
            <Pinion id={id} teeth={COUNT.thirdPinion} />
          </Wheel>
          <g transform={move(at.escape)}>
            <circle r="42" fill={`url(#${id}under)`} />
            <g data-part="escape" transform={turn(p.escape)}>
              <path d={escapeWheel(COUNT.escape, 23, 35, dir) + windows(4, 8, 18, 4)} fill={`url(#${id}steel)`} fillRule="evenodd" className={s.edge} />
              <circle r="4" className={s.hole} />
            </g>
          </g>
        </>
      )}

      {/* the chronograph: one tall tooth for each project, a low stub in every empty place */}
      {on.projects && (
        <g transform={move(at.chrono)}>
          <circle r="96" fill={`url(#${id}under)`} />
          <g data-part="under" transform={turn(p.under)}>
            <path d={gear(COUNT.under) + windows(3, 30, 70, 9)} fill={`url(#${id}steel)`} fillRule="evenodd" className={s.edge} />
          </g>
          <g data-part="chrono" transform={turn(p.chrono)}>
            <path d={circle(66) + windows(5, 38, 56, 8)} fill={`url(#${id}brass)`} fillRule="evenodd" className={s.edge} />
            {Array.from({ length: TEETH }, (_, i) => (
              <path
                key={i}
                d={tooth(TEETH, i, 64, i < many ? 92 : 71, i < many ? 0.74 : 0.6)}
                fill={`url(#${id}brass)`}
                className={s.edge}
                data-pick={i < many ? `projects:${i}` : undefined}
                data-tooth={i < many ? i : undefined}
              />
            ))}
            <circle r="63" className={s.groove} />
            {upper > 0 && (
              <>
                <path d={circle(44) + circle(30)} fill={`url(#${id}steel)`} fillRule="evenodd" className={s.edge} />
                {Array.from({ length: TEETH }, (_, i) => (
                  <path
                    key={i}
                    d={tooth(TEETH, i, 43, i < upper ? 58 : 47, i < upper ? 0.7 : 0.6)}
                    fill={`url(#${id}steel)`}
                    className={s.edge}
                    data-pick={i < upper ? `projects:${TEETH + i}` : undefined}
                    data-tooth={i < upper ? TEETH + i : undefined}
                  />
                ))}
              </>
            )}
          </g>
          <g data-part="column" transform={turn(p.column)}>
            <circle r="26" fill={`url(#${id}steel)`} className={s.edge} />
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <path key={i} d={band(12, 24, 14, i * 60)} fill={`url(#${id}steel)`} className={s.column} />
            ))}
          </g>
          <Screw id={id} at={[0, 0]} r={7} slot={70} />
        </g>
      )}

      {/* the winding side: crown, transfer and ratchet wheels */}
      {on.education && (
        <Wheel {...wheel} part="ratchet" at={at.ratchet} metal="steel" teeth={COUNT.ratchet} cut={windows(3, 24, 58, 13)} lines={[61]}>
          {Array.from({ length: courses }, (_, i) => (
            <g key={i} data-pick={`education:${i}`} data-course={i}>
              <Screw id={id} at={polar(67, (i * 360) / courses)} r={5.4} slot={i * 40 + 30} />
            </g>
          ))}
        </Wheel>
      )}
      {on.education && on.contact && <Wheel {...wheel} part="transfer" at={at.transfer} metal="steel" teeth={COUNT.transfer} cut={windows(3, 18, 38, 8)} hub={9} />}
      {on.contact && (
        <Wheel {...wheel} part="winder" at={at.winder} metal="steel" teeth={COUNT.winder} lines={[48, 28]} cut={Array.from({ length: 6 }, (_, i) => band(33, 43, 17, i * 60)).join('')} />
      )}
      {on.education && (
        <g transform={move(at.barrel)}>
          <Screw id={id} at={[0, 0]} r={13} slot={24} />
          <g transform={turn(lay.site(4) + 62 * dir)}>
            <path d="M-30 -122Q0 -138 18 -112Q22 -104 14 -100" className={s.wire} />
            <g transform="translate(0 -104)">
              <g data-part="click" transform={turn(p.click)}>
                <path d={dir > 0 ? 'M-9 -6Q0 -13 9 -5L6 9L-16 24L-21 21L-8 5Z' : 'M9 -6Q0 -13 -9 -5L-6 9L16 24L21 21L8 5Z'} fill={`url(#${id}steel)`} className={s.edge} />
              </g>
              <Screw id={id} at={[0, 0]} r={4.6} slot={80} />
            </g>
          </g>
        </g>
      )}

      {/* the six places */}
      {site(1, (
        <>
          <Plate id={id} d={cock(292, 330, 27, 261, 19, 28, 25)} />
          <Sign id={id} k={1} r={302} h={24} />
          <Ends id={id} r={311} h={24.2} slot={65} />
          <Jewel id={id} at={[0, -261]} r={9} />
        </>
      ))}
      {site(2, (
        <>
          <Plate id={id} d={band(328, 367, 25)} />
          <Sign id={id} k={2} r={338} h={22} />
          <Ends id={id} r={347} h={21.6} slot={5} />
          <g transform={move(polar(292, 24 * dir))}>
            <g data-part="lever" transform={turn(p.lever)}>
              <path d={dir > 0 ? 'M-8 -8Q2 -14 10 -4Q12 6 2 12L-70 46L-93 53L-95 48L-74 37L-10 5Z' : 'M8 -8Q-2 -14 -10 -4Q-12 6 -2 12L70 46L93 53L95 48L74 37L10 5Z'} fill={`url(#${id}steel)`} className={s.edge} />
            </g>
            <Screw id={id} at={[0, 0]} r={6} slot={35} />
          </g>
        </>
      ))}
      {site(3, (
        <>
          {fingers.map((b, i) => (
            <g key={i} data-pick={`skills:${i}`} data-bridge={i}>
              <Plate id={id} d={finger(b.end, 334, b.mid, b.h)} />
              {b.jewels.map((j, n) => (
                <Jewel key={n} id={id} at={j.at} r={j.r} gold data-jewel={`${i}:${n}`} />
              ))}
            </g>
          ))}
          <Plate id={id} d={band(328, 367, 27.5)} />
          <Sign id={id} k={3} r={338} h={24} />
          <Ends id={id} r={347} h={23.6} slot={85} />
        </>
      ))}
      {site(4, (
        <>
          <Plate id={id} d={band(330, 367, 25)} />
          <Sign id={id} k={4} r={339} h={22} />
          <Ends id={id} r={348} h={21.6} slot={40} />
        </>
      ))}
      {site(5, (
        <>
          <rect x="-7" y="-374" width="14" height="80" fill={`url(#${id}steel)`} className={s.edge} />
          <g>
            <rect x="-17" y="-324" width="34" height="22" rx="2" fill={`url(#${id}steel)`} className={s.edge} />
            {[-12, -6, 0, 6, 12].map((x) => (
              <path key={x} d={`M${x} -324v22`} className={s.groove} />
            ))}
          </g>
          <Plate id={id} d={band(330, 367, 25)} />
          <Sign id={id} k={5} r={339} h={22} />
          <Ends id={id} r={348} h={21.6} slot={15} />
          <Screw id={id} at={[0, -240]} r={16} slot={50} />
        </>
      ))}

      {/* the largest bridge */}
      <Plate
        id={id}
        d={star(108, (dir > 0 ? [32, 150, 270] : [90, 210, 328]).map((deg) => ({ deg, tip: 204, wide: 40, boss: 19 })))}
      />
      {(dir > 0 ? [32, 150, 270] : [328, 210, 90]).map((deg, i) => (
        <g key={deg}>
          <Screw id={id} at={polar(204, deg)} r={9.5} slot={i * 55 + 12} />
          {((i === 0 && on.about) || (i === 2 && on.projects)) && <Jewel id={id} at={i ? at.relay : at.third} r={8.5} />}
        </g>
      ))}
      <circle r="100" className={s.groove} />
      {line?.rows.map((row, i) => (
        <g key={i} transform={`translate(0 ${row.y})`}>
          <Cut size={line.size}>{row.text}</Cut>
        </g>
      ))}

      {/* the balance swings above everything, under its own cock */}
      {on.about && (
        <g>
          <g transform={move(at.escape)}>
            <Jewel id={id} at={[0, 0]} r={5} />
          </g>
          <Pallet id={id} lay={lay} pose={p} />
          <g transform={move(at.balance)}>
            <circle r="98" className={s.soft} />
            <g data-part="balance" transform={turn(p.balance)}>
              <path d={circle(89) + windows(3, 15, 78, 9)} fill={`url(#${id}brass)`} fillRule="evenodd" className={s.edge} />
              <circle r="83.5" className={s.groove} />
              {Array.from({ length: 18 }, (_, i) => (
                <rect key={i} x="-3.4" y="-96" width="6.8" height="7.4" rx="1.2" transform={turn(i * 20 + 10)} fill={`url(#${id}brass)`} className={s.edge} />
              ))}
              <circle r="13" fill={`url(#${id}steel)`} className={s.edge} />
            </g>
            <path data-part="hair" d={spiral(12, 50, 6)} className={s.hairspring} />
          </g>
          <g transform={turn(0)} data-site="about">
            <Plate id={id} d={cock(328, 367, 25, 232, 20, 38, 26)} />
            <Sign id={id} k={0} r={338} h={22} />
            <Ends id={id} r={347} h={21.6} slot={30} />
            <Jewel id={id} at={[0, -232]} r={10.5} />
          </g>
        </g>
      )}
      {!on.about && site(0, null)}
    </g>
  )
}

function Pallet({ id, lay, pose }) {
  const [ex, ey] = lay.at.escape
  const [bx, by] = lay.at.balance
  const d = Math.hypot(bx - ex, by - ey)
  const at = [ex + ((bx - ex) * 41) / d, ey + ((by - ey) * 41) / d]
  const up = (Math.atan2(bx - ex, ey - by) * 180) / Math.PI
  return (
    <g transform={`${move(at)} ${turn(up)}`}>
      <g data-part="pallet" transform={turn(pose.pallet)}>
        <path
          d="M-3 0L-2.2 -36L-7 -44L-5 -48L0 -41L5 -48L7 -44L2.2 -36L3 0Q12 0 21 9L19 16L14 12Q6 6 0 7Q-6 6 -14 12L-19 16L-21 9Q-12 0 -3 0Z"
          fill={`url(#${id}steel)`}
          className={s.edge}
        />
      </g>
      <circle r="3" className={s.hole} />
    </g>
  )
}

export default memo(Movement)

// The calendar ring: one engraved sector for each job. Redrawn while the chosen sector widens.
export const Ring = memo(function Ring({ id, jobs, cuts, chosen, now }) {
  return cuts.map(([a, b], i) => {
    const job = jobs[i]
    const mid = (a + b) / 2
    const span = b - a
    const pad = Math.min(1.2, span * 0.1)
    const end = job.to || Math.max(now, job.from + 0.5)
    const years = []
    if (job.from) for (let y = Math.ceil(job.from + 0.05); y < end; y++) years.push(a + ((y - job.from) / (end - job.from)) * span)
    const room = ((span - 2 * pad - 3) * Math.PI * 384) / 180
    const size = Math.min(24, room / capsWidth(job.title, 0.05))
    const fits = engravable(job.title) && size >= 14 && span < 359
    const whole = engravable(job.title) && span >= 359
    const first = job.from ? String(Math.floor(job.from)) : ''
    return (
      <g key={i} data-pick={`experience:${i}`} className={i === chosen ? s.sectorOn : s.sector}>
        <path d={band(377, 427, span > 359 ? 180 : span / 2 - 0.15, mid)} className={i % 2 ? s.fieldB : s.fieldA} fillRule="evenodd" />
        {span < 359 && <path d={`M${polar(377, a).map(f).join(' ')}L${polar(427, a).map(f).join(' ')}`} className={s.divide} />}
        <path d={years.map((y) => `M${polar(419, y).map(f).join(' ')}L${polar(427, y).map(f).join(' ')}`).join('')} className={s.tickYear} />
        {first && span > 8.5 && (
          <>
            <path id={`${id}y${i}`} d={arcLine(407, a + 1.4, a + Math.min(span, 40))} fill="none" />
            <Cut path={`${id}y${i}`} size={15.5} anchor="start" className={s.years}>
              {first}
            </Cut>
          </>
        )}
        {(fits || whole) && (
          <>
            <path id={`${id}j${i}`} d={arcLine(384, mid - (whole ? 80 : span / 2), mid + (whole ? 80 : span / 2))} fill="none" />
            <Cut path={`${id}j${i}`} size={Math.min(24, size)} track={0.05}>
              {job.title}
            </Cut>
          </>
        )}
      </g>
    )
  })
})

export const RingTeeth = memo(function RingTeeth({ id }) {
  return <path d={circle(428) + gear(COUNT.ring, true)} fill={`url(#${id}steel)`} fillRule="evenodd" className={s.edge} />
})
