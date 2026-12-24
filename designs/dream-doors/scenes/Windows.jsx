import css from '../dream.module.css'
import own from './windows.module.css'
import { At, Cloud, Hole, Sky, Stop, Strip, r2 } from '../parts'
import { Points, plan, snug, used } from '../entry'
import { clamp, damp, linger, lingerAt, pairing } from '../engine'
import { keyhole } from '../shapes'
import { PANES } from '../model'
import { Room } from '../things/Room'
import { runAlive } from '../things/alive'

const lock = keyhole(0, 0, 1)
const PHONE = { w: 41.4, h: 47.5, head: 3, meta: 1.95, body: 2 }

const metas = (p) => [[p.when, ...p.keywords].filter(Boolean).join(' · ')]
const points = (p) => [p.description, ...p.highlights].filter(Boolean)

// Three windows side by side, a wall that pans past that.
function layout(list) {
  const extra = list.length > PANES
  const n = Math.min(list.length, PANES)
  const all = n + (extra ? 1 : 0)
  const per = Math.min(3, all)
  const col = per === 1 ? 92 : per === 2 ? 45 : 31.6
  const text = per === 1 ? { w: 42, h: 38 } : per === 2 ? { w: 40, h: 26.6 } : { w: 28.2, h: 26.6 }
  return { n, all, per, col, extra, box: { ...text, head: 2, meta: 1.2, body: 1.2 } }
}

// Two windows side by side on a tablet, hung lower on the wall when their texts are short.
const COL = 27
function pair(list, r) {
  const items = list.slice(0, r.n).map((p) => ({ title: p.name, metas: metas(p), ...plan(p.name, metas(p), points(p), [r.box, PHONE]) }))
  const h = r.per === 1 ? 44 : 51
  const { body, depth } = snug(items, { w: r.per === 1 ? 54 : 25, h }, r.per === 1 ? 2 : 1.7, 1.35)
  const low = list.length > PANES + 6 ? 0 : r2(clamp((h - depth) * 0.36, 0, 11))
  return { body, depth: depth + low, low }
}

function View({ m, last }) {
  const list = m.windows
  const r = layout(list)
  const lone = r.per === 1
  const { body, low } = pair(list, r)
  const place = (i) => {
    const x = r2(-46 + i * r.col)
    return {
      pane: lone ? { x: -45, y: -12, w: 28, h: 20.7 } : { x: x + 0.8, y: -13.2, w: 16.2, h: 12 },
      text: lone ? { x: 3, y: -12.6 } : { x, y: 2 },
    }
  }
  return (
    <>
      <div className={css.art} aria-hidden="true">
        <Sky className={own.sky} />
        <Cloud kind="bank-night" x={-58} y={-30} w={62} d={0.5} slow={100} dim={0.5} m={{ x: -44, y: -43, w: 52 }} t={{ x: -50, y: -44, w: 60 }} />
        <Cloud kind="bank-night" x={0} y={-31} w={66} d={0.7} slow={85} flip dim={0.5} m={{ x: -8, y: -44, w: 52 }} t={{ x: -4, y: -45, w: 60 }} />
        <div className={own.wall} />
      </div>
      <Strip>
        {list.slice(0, r.n).map((p, i) => {
          const at = place(i)
          const { shown, rest } = plan(p.name, metas(p), points(p), [r.box, PHONE])
          return (
            <Stop key={i} i={i} row={Math.floor(i / r.per)}>
              <div className={css.art} aria-hidden="true">
                <At {...at.pane} m={{ x: -13, y: -25.6, w: 26, h: 18.4 }} t={lone ? { x: -13.5, y: r2(low - 25.2), w: 27, h: 19.5 } : { x: -27 + i * COL + 6, y: r2(low - 25.2), w: 14, h: 13.6 }} data-pane="" className={own.pane}>
                  <div className={own.glass}>
                    <Room id={`w${i}`} room={p.room} wide />
                    <i className={own.reveal} />
                  </div>
                  <i className={`${own.leaf} ${own.leafL}`} />
                  <i className={`${own.leaf} ${own.leafR}`} />
                  <i className={own.sill} />
                </At>
              </div>
              <At {...at.text} w={r.box.w} m={{ x: -20.4, y: -3, w: 41.4 }} t={lone ? { x: -27, y: r2(low - 1.4), w: 54 } : { x: -27 + i * COL, y: r2(low - 7.4), w: 25 }} style={{ '--sb': body }} className={`${css.block} ${css.wide} ${css.fade} ${own.text}`}>
                <h3 dir="auto">{p.url ? <a href={p.url}>{p.name}</a> : p.name}</h3>
                {metas(p)[0] && (
                  <p dir="auto" className={own.meta}>
                    {metas(p)[0]}
                  </p>
                )}
                <Points shown={shown} rest={rest} all={points(p)} />
              </At>
            </Stop>
          )
        })}
        {r.extra && (
          <Stop i={r.n} row={Math.floor(r.n / r.per)}>
            <At x={r2(-46 + r.n * r.col)} y={-13.2} w={r.box.w} m={{ x: -20.4, y: -25.6, w: 41.4 }} t={{ x: -27 + r.n * COL + 1.4, y: r2(low - 25.8), w: 23.6 }} style={{ '--sb': 1.7 }} className={`${css.block} ${css.wide} ${css.fade} ${own.text}`}>
              <h3>And behind the wall</h3>
              <ul className={own.others}>
                {list.slice(r.n).map((p, i) => (
                  <li key={i} dir="auto">
                    {p.url ? <a href={p.url}>{p.name}</a> : <b>{p.name}</b>}
                    {p.description && list.length - r.n <= 6 ? <span> {p.description}</span> : null}
                  </li>
                ))}
              </ul>
            </At>
          </Stop>
        )}
      </Strip>
      {!last && <Hole x={38.4} y={-23} w={4.3} h={7.17} m={{ x: 15.2, y: -40, w: 4.4, h: 7.33 }} t={{ x: 21, y: -40, w: 4.4, h: 7.33 }} />}
      <div data-words="" className={css.words}>
        <At x={-46} y={-23.6} w={60} m={{ x: -20.4, y: -38, w: 31 }} t={{ x: -27, y: -38, w: 44 }} className={`${css.block} ${css.wide} ${own.head}`}>
          <h2 id="projects-title" tabIndex={-1}>
            Some of the work
          </h2>
        </At>
      </div>
    </>
  )
}

const setup = (r) =>
  function (el) {
    const strip = el.querySelector('[data-strip]')
    const stops = [...el.querySelectorAll('[data-stop]')]
    const panes = [...el.querySelectorAll('[data-pane]')]
    const open = panes.map(() => 0)
    const alive = runAlive(el)
    const n = r.all
    let tallNow = false
    let midNow = false
    let at = 0

    function tick(s) {
      const { dwell, enter, dt, W, u, tall, mid, still, flow, dir } = s
      tallNow = tall
      midNow = mid
      const pans = mid ? n > 2 : tall || n > r.per
      const goal = flow || !pans || enter < 1 ? 0 : linger(dwell, mid ? n - 1 : n)
      at = still ? 0 : damp(at, goal, 5, dt)
      const two = Math.min(at, Math.max(0, n - 2)) // the first of the two a tablet shows
      const pan = flow ? 0 : mid ? two * COL * u : tall ? at * W : clamp(at - (r.per - 1) / 2, 0, Math.max(0, n - r.per)) * r.col * u
      strip.style.transform = pan ? `translate3d(${(-pan * dir).toFixed(1)}px,0,0)` : flow ? '' : 'none'
      stops.forEach((e, i) => {
        e.style.visibility = !flow && tall && (mid ? i < two - 1.2 || i > two + 2.2 : Math.abs(i - at) > 1.2) ? 'hidden' : ''
        e.style.setProperty('--near', !flow && mid ? pairing(i, two) : 1)
      })
      const first = mid ? two : tall ? at : clamp(at - (r.per - 1) / 2, 0, Math.max(0, n - r.per))
      const near = (i) => flow || (mid ? i > two - 0.9 && i < two + 1.9 : tall ? Math.abs(at - i) < 0.95 : i > first - 1.1 && i < first + r.per + 0.1)
      // shutters open from the near end; before anyone comes in they stand ajar
      open.forEach((v, i) => {
        const ajar = still ? 1 : 0.3
        const want = flow ? 1 : Math.max(ajar, near(i) ? clamp((enter - 0.35 + dwell * n * 0.4) * 2.6 - (tall && !mid ? 0 : (i - first) * 0.4)) : 0)
        open[i] = still ? 1 : damp(v, want, 3, dt)
        panes[i].style.setProperty('--open', open[i].toFixed(3))
      })
      const where = (e) => panes.findIndex((p) => p.contains(e))
      alive(
        s,
        (e) => near(where(e)),
        (e) => {
          const i = where(e)
          return pans && !flow ? clamp((dwell * n - i) * 0.9 + 0.35) : clamp(dwell * 1.7 - i * 0.2)
        }
      )
    }
    return { tick, pans: () => (midNow ? n > 2 : tallNow || n > r.per), spot: (i) => lingerAt(midNow ? Math.min(i, n - 2) : i, midNow ? n - 1 : n) }
  }

// a keyhole in a brass plate, and something awake behind it
function Frame({ peek }) {
  return (
    <svg viewBox="0 0 60 100" className={css.fill} style={{ overflow: 'visible' }}>
      <path className={css.peek} d={lock} fill={`url(#dd-peek-${peek})`} />
      <path d={`M-16 -8C-16 -24 8 -26 30 -26S76 -24 76 -8V108C76 124 52 126 30 126S-16 124 -16 108ZM0 0${lock}`} transform="translate(4 4)" fill="#141233" fillRule="evenodd" opacity="0.55" />
      <path d={`M-16 -8C-16 -24 8 -26 30 -26S76 -24 76 -8V108C76 124 52 126 30 126S-16 124 -16 108ZM0 0${lock}`} fill="url(#dd-brass)" fillRule="evenodd" />
      <path d="M-12 -7C-12 -20 10 -22 30 -22S72 -20 72 -7" fill="none" stroke="#fffaf0" strokeWidth="1.600" strokeLinecap="round" />
      <path d={lock} transform="translate(1 1)" fill="none" stroke="#3b1f33" strokeWidth="3" />
      {[-15, 115].map((y) => (
        <g key={y}>
          <circle cx="30" cy={y} r="3.600" fill="#6d4236" />
          <path d={`M27.500 ${y}H32.500`} stroke="#ffefc6" strokeWidth="1" />
        </g>
      ))}
    </svg>
  )
}

export function windows(m) {
  const r = layout(m.windows)
  const two = pair(m.windows, r)
  return {
    id: 'projects',
    peek: 'deep',
    View,
    Frame,
    setup: setup(r),
    stops: r.all,
    rows: Math.ceil(r.all / r.per),
    rowH: 46,
    step: 30 + Math.max(...m.windows.slice(0, PANES).map((p) => used(p.name, metas(p), points(p), PHONE))),
    pairStep: (r.per === 1 ? 31 : 25) + two.depth,
    wrap: r2(r.per * r.col),
    focus: r.per === 1 ? -28 : -46 + 8.5,
    tallDrop: -16,
    midFocus: r.per === 1 ? 0 : -14,
    midDrop: r2(two.low - 18),
    dwell: Math.max(0.6, r.all * 0.32),
    tallDwell: Math.max(0.6, r.all * 0.5),
    midDwell: Math.max(0.6, (r.all - 1) * 0.5),
    land: 0.06,
    tone: 'cream',
    shape: 'keyhole',
  }
}
