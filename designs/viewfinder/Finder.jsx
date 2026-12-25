import { BOX, ref } from './Scene'
import { HIGH, LAYERS, view } from './optics'
import s from './finder.module.css'

const BACK_TO_FRONT = ['sky', ...[...LAYERS].reverse()]
const cq = (units) => Math.round((units / HIGH) * 1e5) / 1e3 // scene units as a share of the finder's height
const R = 86 // the circle in the middle
export const r2 = (n) => Math.round(n * 100) / 100

const slide = (x, y) => `translate3d(${cq(-x)}cqh, ${cq(-y)}cqh, 0)`
const soft = (blur) => (blur ? `blur(${cq(blur)}cqh)` : 'none')

// Puts one state of the optics on the page. Called for every frame while a ring turns, so it goes round React.
export function applyView(dom, v) {
  if (!dom) return
  for (const key of BACK_TO_FRONT) {
    const el = dom.layers[key]
    if (!el) continue
    const l = key === 'sky' ? { x: v.sky, blur: 0, split: 0 } : v.layers[LAYERS.indexOf(key)]
    el.style.transform = slide(l.x, v.y)
    el.style.filter = soft(l.blur)
    for (const half of [-1, 1]) dom.halves[`${key}${half}`]?.setAttribute('transform', `translate(${r2(-l.x + half * l.split)} ${r2(-v.y)})`)
    dom.soft[key]?.setAttribute('stdDeviation', r2(l.blur * 0.45))
  }
}

// The live view: layers, circle, frame lines, meter and shutter blades
export function Finder({ start, subjects, layerSteps, dom, stops, sharp, shut, fast, rtl, children, ...rest }) {
  const v = view(start, subjects, layerSteps)
  const of = (key) => (key === 'sky' ? { x: v.sky, blur: 0, split: 0 } : v.layers[LAYERS.indexOf(key)])
  return (
    <div className={s.view} {...rest}>
      <div className={rtl ? `${s.scene} ${s.mirror}` : s.scene} aria-hidden="true">
        {BACK_TO_FRONT.map((key) => (
          <svg
            key={key}
            ref={(el) => {
              dom.layers[key] = el
            }}
            className={s.layer}
            viewBox={`${BOX.x} ${BOX.y} ${BOX.w} ${BOX.h}`}
            style={{ transform: slide(of(key).x, v.y), filter: soft(of(key).blur) }}
          >
            <use href={`#${ref(key)}`} />
          </svg>
        ))}
        <div className={s.dusk} />
        <svg className={s.circle} data-sharp={sharp || undefined} viewBox={`${-R - 4} ${-R - 4} ${R * 2 + 8} ${R * 2 + 8}`}>
          <defs>
            <clipPath id="vf-upper">
              <path d={`M${-R} 0A${R} ${R} 0 0 1 ${R} 0z`} />
            </clipPath>
            <clipPath id="vf-lower">
              <path d={`M${-R} 0A${R} ${R} 0 0 0 ${R} 0z`} />
            </clipPath>
            {LAYERS.map((key) => (
              <filter key={key} id={`vf-soft-${key}`} filterUnits="userSpaceOnUse" x={-R - 30} y={-R - 30} width={R * 2 + 60} height={R * 2 + 60}>
                <feGaussianBlur
                  ref={(el) => {
                    dom.soft[key] = el
                  }}
                  stdDeviation={r2(of(key).blur * 0.45)}
                />
              </filter>
            ))}
          </defs>
          {[-1, 1].map((half) => (
            <g key={half} clipPath={`url(#vf-${half < 0 ? 'upper' : 'lower'})`}>
              {BACK_TO_FRONT.map((key) => (
                <g key={key} filter={key === 'sky' ? undefined : `url(#vf-soft-${key})`}>
                  <use
                    ref={(el) => {
                      dom.halves[`${key}${half}`] = el
                    }}
                    href={`#${ref(key)}`}
                    transform={`translate(${r2(-of(key).x + half * of(key).split)} ${r2(-v.y)})`}
                  />
                </g>
              ))}
            </g>
          ))}
          <path className={s.cut} d={`M${-R} 0H${R}`} />
          <circle className={s.rim} r={R} />
        </svg>
      </div>
      <div className={s.lines} aria-hidden="true" />
      <Meter stops={stops} on={sharp} />
      {children}
      <Blades shut={shut} fast={fast} />
    </div>
  )
}

const MARKS = Array.from({ length: 13 }, (_, i) => 2 - i / 3)

function Meter({ stops, on }) {
  return (
    <div className={s.meter} data-on={on || undefined} aria-hidden="true">
      <svg viewBox="0 0 40 200">
        {MARKS.map((m, i) => (
          <path key={i} d={`M${i % 3 ? 17 : 13} ${r2(100 - m * 44)}H22`} strokeWidth={i % 3 ? 1 : 1.8} />
        ))}
        {[2, 1, 0, -1, -2].map((m) => (
          <text key={m} x="8" y={100 - m * 44 + 3.6} textAnchor="middle">
            {m > 0 ? `+${m}` : m < 0 ? `−${-m}` : '0'}
          </text>
        ))}
        <path className={s.needle} d="M25 100L36 95V105z" style={{ transform: `translateY(${on ? r2(-stops * 44) : 94}px)` }} />
      </svg>
    </div>
  )
}

// Five curved leaves, each a disc swinging on its own pin at the edge, as in a lens. Shut, their rims cross
// past the middle; open, all five have swung clear of the frame.
function Blades({ shut, fast }) {
  return (
    <svg className={s.blades} data-shut={shut || undefined} data-fast={fast || undefined} viewBox="-100 -100 200 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      {[0, 1, 2, 3, 4].map((i) => (
        <g key={i} transform={`rotate(${i * 72 - 54})translate(0 150)`}>
          <g className={s.leaf}>
            <circle cx="195" cy="-150" r="220" />
            <circle className={s.edge} cx="195" cy="-150" r="219.5" />
          </g>
        </g>
      ))}
    </svg>
  )
}

// how many units high a square print is, so that the far subjects come out larger
const CROP = { bench: 330, bicycle: 260, cottage: 300, bridge: 310, windmill: 215, lighthouse: 235 }

// A still of one subject, as it stands on a print. `slot` is its place on the focus ring.
export function Still({ slot, subjects, layerSteps, rtl, id, wide }) {
  const v = view(slot, subjects, layerSteps)
  const crop = CROP[subjects[slot].key]
  const w = wide ? crop * 1.35 : crop
  const h = wide ? crop * 0.95 : crop
  return (
    <svg className={rtl ? s.mirror : undefined} viewBox={`${-w / 2} ${-h / 2} ${w} ${h}`} preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        {v.layers.map((l, i) =>
          l.blur ? (
            <filter key={i} id={`${id}-${i}`} filterUnits="userSpaceOnUse" x={-w / 2 - 40} y={-h / 2 - 40} width={w + 80} height={h + 80}>
              <feGaussianBlur stdDeviation={r2(l.blur * 0.8)} />
            </filter>
          ) : null
        )}
      </defs>
      {BACK_TO_FRONT.map((key) => {
        const i = LAYERS.indexOf(key)
        const l = i < 0 ? { x: v.sky, blur: 0 } : v.layers[i]
        return (
          <g key={key} filter={l.blur ? `url(#${id}-${i})` : undefined}>
            <use href={`#${ref(key)}`} transform={`translate(${r2(-l.x)} ${r2(-v.y)})`} />
          </g>
        )
      })}
    </svg>
  )
}
