import css from '../dream.module.css'
import own from './flower.module.css'
import { At, Cloud, Hole, Plain, Prose, Sky, r2 } from '../parts'
import { clamp, damp } from '../engine'
import { Walker } from '../things/Walker'

// smaller ones that have not opened yet
const FIELD = [
  { x: 37.5, y: 1, k: 0.62, m: { x: 14, y: 22 }, t: { x: 23, y: 23 } },
  { x: 43.5, y: 6, k: 0.42, m: { x: 19, y: 26 }, t: { x: -25, y: 27 } },
  { x: 6.4, y: 7, k: 0.34, m: { x: -7, y: 27 }, t: { x: -4.5, y: 25 } },
]
const BLOOM = { x: 7, y: 9, w: 8.6, h: 8.6 } // the heart of the flower on a tablet
const Bud = () => (
  <svg viewBox="-60 -50 120 300" className={css.fill}>
    <path d="M0 40C-10 120 12 180 0 252" stroke="url(#dd-stem)" strokeWidth="7" fill="none" />
    <path d="M2 170C22 150 40 152 50 138C46 164 26 182 3 184Z" fill="#2f6b6a" />
    <path d="M0 -44C22 -30 30 4 14 36H-14C-30 4 -22 -30 0 -44Z" fill="url(#dd-petal)" />
    <path d="M0 -44C-8 -20 -8 10 -2 36H-14C-30 4 -22 -30 0 -44Z" fill="#7e1420" opacity="0.45" />
    <path d="M-22 12C-14 22 -8 18 0 30C8 18 14 22 22 12C24 34 14 52 0 52C-14 52 -24 34 -22 12Z" fill="#2f7470" />
  </svg>
)

function View({ m, last }) {
  const { text, interests, side } = m.outside
  const said = text.length > 0
  return (
    <>
      <div className={css.art} aria-hidden="true">
        <Sky className={own.sky} />
        <Cloud kind="bank-night" x={-56} y={3} w={52} d={0.4} slow={100} dim={0.32} m={{ x: -42, y: 14, w: 46 }} t={{ x: -48, y: 11, w: 56 }} />
        <Cloud kind="bank-night" x={4} y={-2} w={66} d={0.5} slow={90} flip dim={0.55} m={{ x: -6, y: 15, w: 46 }} t={{ x: -2, y: 12, w: 56 }} />
        <Plain y={14.6} m={{ y: 31 }} t={{ y: 27 }} className={own.plain} />
        {FIELD.map((f, i) => (
          <At key={i} x={f.x} y={f.y} w={r2(9.6 * f.k)} h={r2(24 * f.k + 4)} d={r2(0.2 + f.k * 0.5)} m={{ ...f.m, w: r2(9.6 * f.k), h: r2(24 * f.k + 4) }} t={{ ...f.t, w: r2(12 * f.k), h: r2(30 * f.k + 4) }}>
            <div className={own.sway} style={{ animationDelay: `${-i * 1.7}s` }}>
              <Bud />
            </div>
          </At>
        ))}
        <At x={13} y={-2.2} w={18} h={28} m={{ x: -0.6, y: 24.8, w: 12, h: 18.6 }} t={{ x: 3.4, y: 18.6, w: 16, h: 25 }}>
          <svg viewBox="-90 0 180 280" className={css.fill}>
            <ellipse cx="60" cy="268" rx="130" ry="11" fill="#140d30" opacity="0.5" />
            <path d="M0 -40C-14 90 22 190 2 268" stroke="url(#dd-stem)" strokeWidth="12" strokeLinecap="round" fill="none" />
            <path d="M2 218C36 178 74 186 96 152C94 206 54 244 4 240Z" fill="#2f7470" />
            <path d="M2 218C36 206 66 194 96 152" stroke="#8fcab4" strokeWidth="1.500" fill="none" opacity="0.6" />
            <path d="M-2 238C-36 206 -66 214 -90 188C-82 236 -46 260 0 254Z" fill="#245d60" />
          </svg>
        </At>
        {/* somebody has come to look at it */}
        <At x={5} y={16.4} w={3.4} h={6.8} m={{ x: -13.4, y: 32.6, w: 3.6, h: 7.2 }} t={{ x: -15, y: 33, w: 4.4, h: 8.8 }} className={own.guest}>
          <Walker />
        </At>
      </div>
      {!last && <Hole x={17.4} y={-13} w={9.2} h={9.2} m={{ x: 2.2, y: 17.8, w: 6.3, h: 6.3 }} t={BLOOM} />}
      {last && (
        <At x={17.4} y={-13} w={9.2} h={9.2} m={{ x: 2.2, y: 17.8, w: 6.3, h: 6.3 }} t={BLOOM} data-bloom="" aria-hidden="true" className={own.bloom}>
          <Head peek="night" shut />
        </At>
      )}

      <div data-words="" className={css.words}>
        <At x={-46} y={-22} w={42} m={{ x: -20.4, y: -38.6, w: 41 }} t={{ x: -27, y: -38.6, w: 54 }} className={`${css.block} ${css.wide} ${own.text}`}>
          <h2 id="outside-title" tabIndex={-1}>
            Away from work
          </h2>
          <Prose className={own.said} text={said ? text : interests.length ? [interests.join(', ') + '.'] : []} box={{ w: 40, h: side ? 11 : 22, max: said ? 1.7 : 2.2, min: 1.35 }} phone={{ w: 41.4, h: side ? 15 : 28, max: 2.2, min: 1.8 }} tablet={{ w: 54, h: side ? 12 : 22, max: 2, min: 1.35 }} />
          {said && interests.length > 0 && (
            <ul className={own.list} aria-label="Interests">
              {interests.slice(0, 6).map((t, i) => (
                <li key={i} dir="auto">
                  {t}
                </li>
              ))}
            </ul>
          )}
          {side && (
            <>
              <h3 dir="auto">{side.name}</h3>
              <Prose text={side.description ? [side.description] : []} box={{ w: 40, h: 7, max: 1.45, min: 1.3 }} phone={{ w: 41.4, h: 11, max: 2, min: 1.8 }} tablet={{ w: 54, h: 8, max: 1.7, min: 1.35 }} />
              {side.url && (
                <a className={own.link} href={side.url}>
                  Go and see it
                </a>
              )}
            </>
          )}
        </At>
      </div>
    </>
  )
}

const PETALS = Array.from({ length: 26 }, (_, i) => (i * 360) / 26)
// seeds in the pattern sunflowers use, kept to the ring around the opening
const SEEDS = Array.from({ length: 330 }, (_, i) => {
  const r = 3.95 * Math.sqrt(i)
  const a = i * 2.399963
  return [r, r2(Math.cos(a) * r), r2(Math.sin(a) * r)]
}).filter(([r]) => r > 53)

function Head({ peek, shut }) {
  return (
    <svg viewBox="-50 -50 100 100" className={css.fill} style={{ overflow: 'visible' }}>
      {PETALS.map((a, i) => (
        <g key={a} transform={`rotate(${r2(a)})`}>
          <path data-petal="" className={own.petal} d={i % 2 ? 'M-6 -66C-9 -92 -5 -112 0 -120C5 -112 9 -92 6 -66Z' : 'M-8 -66C-12 -98 -7 -126 0 -136C7 -126 12 -98 8 -66Z'} fill="url(#dd-petal)" stroke="#7e1420" strokeWidth="0.700" />
        </g>
      ))}
      <circle className={shut ? undefined : css.peek} r="50" fill={`url(#dd-peek-${peek})`} />
      <path d="M-76 0A76 76 0 0 1 76 0A76 76 0 0 1 -76 0ZM-50 0A50 50 0 0 0 50 0A50 50 0 0 0 -50 0Z" fill="url(#dd-seed)" />
      {SEEDS.map(([r, x, y], i) => (
        <circle key={i} cx={x} cy={y} r={r2(1 + (r - 50) * 0.03)} fill={i % 3 ? '#2b1438' : '#f6cf98'} opacity={i % 3 ? 0.6 : 0.75} />
      ))}
      <circle r="50" fill="none" stroke="#f1c9a0" strokeWidth="3" />
      <circle r="47.500" cx="1.200" cy="1" fill="none" stroke="#1a1238" strokeWidth="2.400" opacity="0.8" />
    </svg>
  )
}

function setup(el, { frame }) {
  const petals = [frame, el].flatMap((n) => (n ? [...n.querySelectorAll('[data-petal]')] : [])) // the flower and its echo
  const hole = el.querySelector('[data-hole], [data-bloom]')
  let c = [0, 0]
  let bloom = 0
  const resize = () => {
    c = [hole.offsetLeft + hole.offsetWidth / 2, hole.offsetTop + hole.offsetHeight / 2]
  }
  // the petals on the pointer's side reach for it, late and softly
  let near = 0
  let aim = 0
  function tick({ X, Y, t, dt, u, enter, dwell, pass, still }) {
    // once you are falling into it, hold still: redrawing a flower this large is not free
    if (pass > 0.04) return
    bloom = still ? 1 : damp(bloom, clamp(0.45 + (enter - 0.3 + dwell) * 1.6), 1.8, dt)
    const to = X > -1e3 ? Math.exp(-Math.hypot(X - c[0], Y - c[1]) / (30 * u)) : 0
    near = still ? 0 : damp(near, to, 2.2, dt)
    const want = Math.atan2(Y - c[1], X - c[0]) + Math.PI / 2
    if (to) aim += Math.atan2(Math.sin(want - aim), Math.cos(want - aim)) * (1 - Math.exp(-2.6 * dt))
    petals.forEach((p, i) => {
      const a = (i / PETALS.length) * Math.PI * 2
      const calm = still ? 0.06 : 0.07 * Math.sin(t * 1.1 + i * 0.9)
      const lean = near * 0.55 * Math.max(0, Math.cos(a - aim))
      p.style.transform = `scale(${(0.5 + 0.5 * bloom).toFixed(3)},${Math.max(0.02, bloom * (0.86 + calm + lean)).toFixed(3)})`
    })
  }
  return { tick, resize }
}

export const flower = () => ({ id: 'outside', peek: 'dusk', View, Frame: ({ peek }) => <Head peek={peek} />, setup, focus: 22, tallFocus: 4, tallDrop: 24, midFocus: 9, midDrop: 17, dwell: 0.8, land: 0.5, tone: 'cream', shape: 'circle' })
