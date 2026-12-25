import { useMemo } from 'react'
import { Emblem } from './Card'
import { edge } from './emblem'
import { dirOf, fit } from './set'
import s from './pack.module.css'

const TEETH = 22
const points = (list) => list.map(([x, y]) => `${x.toFixed(2)}% ${y.toFixed(2)}%`).join(', ')

// creases running in from the two seals, as thin shaded triangles
const PLEATS = [4, 11, 17, 26, 33, 41, 52, 58, 67, 74, 83, 90, 96].map((x, i) => ({
  x,
  w: 1.6 + ((i * 7) % 5) * 0.5,
  down: 26 + ((i * 11) % 7) * 9,
  up: 20 + ((i * 5) % 6) * 9,
  lean: (((i * 13) % 9) - 4) * 0.9,
}))

function Pleats({ up }) {
  return (
    <svg className={up ? s.pleatsUp : s.pleats} viewBox="0 0 100 90" preserveAspectRatio="none" aria-hidden="true">
      {PLEATS.map(({ x, w, down, up: rise, lean }) => {
        const h = up ? rise : down
        return (
          <g key={x}>
            <polygon points={`${x - w},0 ${x},0 ${x + lean},${h}`} fill="#fff" opacity=".34" />
            <polygon points={`${x},0 ${x + w},0 ${x + lean},${h}`} fill="#14081e" opacity=".3" />
          </g>
        )
      })}
    </svg>
  )
}

// Coloured light the foil throws on the table around it: soft, narrow shards.
const SHARDS = [
  [-158, 42, 34, 5, '#8fa9f4'],
  [-128, 50, 26, 3, '#f3dca2'],
  [-104, 46, 30, 4, '#f0a6a0'],
  [-64, 48, 34, 6, '#f4e6b8'],
  [-38, 44, 40, 4, '#e492ad'],
  [-12, 40, 38, 5, '#7fb2f2'],
  [14, 46, 32, 3, '#fff2cc'],
  [34, 44, 38, 6, '#cda4ee'],
  [66, 50, 26, 4, '#f2ab8c'],
  [108, 48, 32, 5, '#90dbd8'],
  [139, 46, 36, 4, '#efc968'],
  [168, 42, 36, 6, '#f1b8a2'],
]
export const Lights = () => (
  <svg className={s.lights} viewBox="-100 -100 200 200" aria-hidden="true">
    {SHARDS.map(([turn, from, long, wide, fill], i) => (
      <polygon key={turn} fill={fill} transform={`rotate(${turn})`} points={`${from - 14},${-wide * 0.4} ${from + long},${-wide * (i % 2 ? 1.5 : 0.7)} ${from + long * 0.82},${wide * (i % 3 ? 0.9 : 1.7)} ${from - 14},${wide * 0.3}`} />
    ))}
  </svg>
)

// The wrapper. Its size comes from the box it lies in; all of it scales together.
export default function Pack({ name, label, slogan, badge, badgeWord, open, empty, packRef, children }) {
  const size = useMemo(() => fit(name, 33, 2, 8, 2.6), [name])
  const cut = useMemo(() => {
    const top = edge(TEETH, 1.5, 0, name)
    const low = edge(34, 100, 98.9)
    const inner = edge(TEETH - 5, 1.6, 0, `${name}.`)
    const seal = edge(34, 0, 14)
    return {
      body: `polygon(${points(top)}, ${points([...low].reverse())})`,
      inner: `polygon(${points(inner)}, 100% 100%, 0% 100%)`,
      strip: `polygon(${points(seal)}, 100% 100%, 0% 100%)`,
    }
  }, [name])
  return (
    <div className={s.pack} ref={packRef} data-open={open || undefined} data-empty={empty || undefined} dir={dirOf(name)}>
      <div className={s.scale}>
        <div className={s.shadow} />
        <div className={s.inside} style={{ clipPath: cut.inner }} />
        <div className={s.front}>
          <div className={s.body} style={{ clipPath: cut.body }}>
            <Emblem text={name} size={88} whole className={s.art} />
            <div className={s.top}>
              <h1 className={s.name} dir={dirOf(name)} style={{ fontSize: `${size}em` }}>
                {name}
              </h1>
              {label && (
                <p className={s.label} dir={dirOf(label)}>
                  {label}
                </p>
              )}
            </div>
            {slogan && (
              <p className={s.slogan} dir={dirOf(slogan)}>
                <span>{slogan}</span>
              </p>
            )}
            <div className={s.seal} />
            <Pleats />
            <Pleats up />
            <div className={s.metal} />
          </div>
          <p className={s.badge}>
            <b>{badge}</b>
            <span>{badgeWord}</span>
          </p>
        </div>
        <div className={s.strip} data-strip aria-hidden="true">
          {['stay', 'peel'].map((k) => (
            <div key={k} className={s[k]}>
              <div className={s.crimp} style={{ clipPath: cut.strip }}>
                <i />
              </div>
            </div>
          ))}
        </div>
        {children}
      </div>
    </div>
  )
}
