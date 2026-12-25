// Everything about the watch that does not turn: the engraved rim, the glass, the pointer and the scale on the mat.
// The crown is the exception. It belongs to the movement and comes round with it, out from under the rim.
import { arcLine, circle, rimName, textWidth } from './geometry'
import { engravable } from './model'
import { Cut } from './Movement'
import s from './drawing.module.css'

const f = (v) => Math.round(v * 10) / 10
const NAME_R = 451.5 // where the feet of the letters stand
const LOW_R = 479

export const markAt = (i, n, dir) => 270 * dir + ((n - 1) / 2 - i) * 16.5 * dir

export function crownRidges(turn) {
  let d = ''
  for (let a = -90 + turn; a < 90; a += 12) {
    const x = f(37 * Math.sin((a * Math.PI) / 180))
    d += `M${x} -550V-516`
  }
  return d
}

export function Crown({ id, start, live }) {
  return (
    <g data-site={live ? 'contact' : undefined}>
      <rect x="-13" y="-514" width="26" height="30" fill={`url(#${id}steel)`} className={s.edge} />
      <path d="M-38 -512V-548Q-36 -556 -26 -557H26Q36 -556 38 -548V-512Q36 -507 28 -506H-28Q-36 -507 -38 -512Z" fill={`url(#${id}crown)`} className={s.edge} />
      <path data-part="crown" d={crownRidges(start.crown)} className={s.ridge} />
    </g>
  )
}

export function CaseDefs({ id }) {
  return (
    <defs>
      <linearGradient id={`${id}crown`} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" className={s.steelDark} />
        <stop offset=".3" className={s.steelLight} />
        <stop offset=".62" className={s.steel} />
        <stop offset="1" className={s.steelDark} />
      </linearGradient>
      <linearGradient id={`${id}rim`} x1=".1" y1="0" x2=".9" y2="1">
        <stop offset="0" className={s.steelWhite} />
        <stop offset=".28" className={s.steel} />
        <stop offset=".5" className={s.steelLight} />
        <stop offset=".74" className={s.steelMid} />
        <stop offset="1" className={s.steelDark} />
      </linearGradient>
      <linearGradient id={`${id}lip`} x1=".1" y1="0" x2=".9" y2="1">
        <stop offset="0" className={s.steelDark} />
        <stop offset=".5" className={s.steelMid} />
        <stop offset="1" className={s.steelWhite} />
      </linearGradient>
      <linearGradient id={`${id}glass`} x1=".12" y1=".05" x2=".85" y2=".95">
        <stop offset="0" stopColor="#fff" stopOpacity=".3" />
        <stop offset=".34" stopColor="#fff" stopOpacity=".04" />
        <stop offset=".62" stopColor="#000" stopOpacity="0" />
        <stop offset="1" stopColor="#000" stopOpacity=".3" />
      </linearGradient>
      <radialGradient id={`${id}deep`}>
        <stop offset=".93" stopColor="#000" stopOpacity="0" />
        <stop offset="1" stopColor="#000" stopOpacity=".5" />
      </radialGradient>
      <linearGradient id={`${id}blade`} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" className={s.screwLight} />
        <stop offset=".48" className={s.screw} />
        <stop offset=".52" className={s.screwDark} />
        <stop offset="1" className={s.screw} />
      </linearGradient>
    </defs>
  )
}

export function Case({ id, model, count, dir }) {
  const canName = engravable(model.name)
  // the person's own address, small, at the foot of the rim
  const oneWord = canName && !/\s/.test(model.name.trim())
  const wide = model.serial ? textWidth(model.serial) : 0
  const small = wide ? Math.min(29, (1.65 * LOW_R) / wide) : 0
  const serial = small >= 15 && !oneWord ? model.serial : ''
  const half = serial ? ((wide * small) / 2 / LOW_R) * (180 / Math.PI) + 3 : 8
  const name = canName ? rimName(model.name, NAME_R, half) : null
  const ends = [markAt(0, count, dir), markAt(count - 1, count, dir)]

  return (
    <g>
      <g className={s.glassy}>
        <path d={circle(431)} fill={`url(#${id}deep)`} />
        <path d={circle(431)} fill={`url(#${id}glass)`} />
      </g>
      <path d={circle(500) + circle(430)} fill={`url(#${id}rim)`} fillRule="evenodd" className={s.edge} />
      <path d={circle(437) + circle(430)} fill={`url(#${id}lip)`} fillRule="evenodd" />
      <circle r="494" className={s.bright} />
      <circle r="438" className={s.groove} />

      {name?.before && (
        <>
          <path id={`${id}nameA`} d={arcLine(NAME_R, -176, -5.5)} fill="none" />
          <path id={`${id}nameB`} d={arcLine(NAME_R, 6.5, 176)} fill="none" />
          <Cut path={`${id}nameA`} size={name.size} anchor="end" track={0.1}>
            {name.before}
          </Cut>
          <Cut path={`${id}nameB`} size={name.size} anchor="start" track={0.1}>
            {name.after}
          </Cut>
        </>
      )}
      {name?.below && (
        <>
          <path id={`${id}nameC`} d={arcLine(LOW_R + 5, 290, 70)} fill="none" />
          <Cut path={`${id}nameC`} size={name.size} track={0.1}>
            {name.below}
          </Cut>
        </>
      )}
      {serial && (
        <g data-site={model.stops.includes('contact') ? 'contact' : undefined}>
          <path id={`${id}serial`} d={arcLine(LOW_R - 5, 250, 110)} fill="none" />
          <Cut path={`${id}serial`} size={small} className={s.serial} track={0.05}>
            {serial}
          </Cut>
        </g>
      )}
      {/* a fine turned pattern fills a rim with no name on it */}
      {!name && <circle r="468" className={s.milled} />}

      {count > 1 && <path d={arcLine(588, ends[1] - 7, ends[0] + 7)} className={s.scale} data-scale="" />}

      <g className={s.pointer}>
        <path d="M-9 -584L-9 -500L-3.5 -440L0 -420L3.5 -440L9 -500L9 -584Z" className={s.pointerShade} />
        <path d="M-9 -584L-9 -500L-3.5 -440L0 -420L3.5 -440L9 -500L9 -584Z" fill={`url(#${id}blade)`} className={s.edge} />
        <g data-scale="">
          <circle cy="-584" r="17" fill={`url(#${id}steel)`} className={s.edge} />
          <circle cy="-584" r="7" className={s.sink} />
        </g>
      </g>
    </g>
  )
}
