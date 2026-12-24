import css from '../dream.module.css'
import own from './doors.module.css'
import { At, Cloud, Hole, Plain, Sky, Stop, Strip, r2 } from '../parts'
import { Points, plan, snug, used } from '../entry'
import { clamp, damp, lerp, linger, pairing } from '../engine'
import { Room } from '../things/Room'
import { Walker } from '../things/Walker'
import { runAlive } from '../things/alive'

const LEAF = [own.sea, own.ochre, own.plum, own.rose]
const PHONE = { w: 41.4, h: 37.5, head: 3.3, meta: 2.2, body: 2 }

function Doorway({ i, last, room, peek }) {
  return (
    <div className={own.doorway}>
      <div className={room ? own.view : `${own.view} ${css.peek}`}>
        {room ? (
          <Room id={`d${i}`} room={room} />
        ) : (
          <svg viewBox="0 0 100 188" preserveAspectRatio="none" className={css.fill}>
            <rect width="100" height="188" fill={`url(#dd-peek-${peek})`} />
          </svg>
        )}
      </div>
      <svg viewBox="0 0 100 188" className={css.fill} style={{ overflow: 'visible' }}>
        <path d="M4 189V53A50 50 0 0 1 104 53V189" fill="none" stroke="#7d4a60" strokeWidth="7" />
        <path d="M-3 189V50A53 53 0 0 1 103 50V189" fill="none" stroke="url(#dd-jamb)" strokeWidth="8" />
        <polygon points="-10,188 110,188 118,197 -18,197" fill="#fff3df" />
      </svg>
      <span className={`${own.leaf} ${last ? own.red : LEAF[i % LEAF.length]}`}>
        <i />
        <i />
        <b />
      </span>
    </div>
  )
}

const metas = (d) => [d.when, d.at]

// How many doors stand side by side: as many as their texts allow, six at most.
function row(doors) {
  const n = doors.length
  if (n === 1) return { n, per: 1, col: 92, box: { w: 43, h: 30, head: 3, meta: 1.6, body: 1.4 } }
  const at = (per) => {
    const col = Math.min(92 / per, 40)
    return { n, per, col, box: { w: col - 2.2, h: 21.4, head: 1.95, meta: 1.4, body: 1.24 } }
  }
  for (let per = Math.min(n, 6); per > 3; per--) {
    const r = at(per)
    if (doors.every((d) => plan(d.title, metas(d), d.points, [r.box]).rest === 0)) return r
  }
  return at(Math.min(n, 3))
}
// On a tablet they stand in twos; a door that is alone has its text beside it.
const COL = 27
function pair(doors, r) {
  const items = doors.map((d) => ({ title: d.title, metas: metas(d), ...plan(d.title, metas(d), d.points, [r.box, PHONE]) }))
  return doors.length === 1 ? snug(items, { w: 25, h: 53 }, 2, 1.35) : snug(items, { w: 25, h: 38 }, 1.7, 1.35)
}
function tabletDoor(i, n) {
  if (n === 1) return { x: 8.5, y: -8.2, w: 15, h: 28.2 }
  const h = lerp(19, 27, i / (n - 1))
  return { x: r2(-27 + i * COL + 9), y: r2(2 - h), w: r2(h * 0.532), h: r2(h) }
}
// each door a little taller than the one before
function door(i, { n, col }) {
  const h = n === 1 ? 23 : lerp(11.6, 17, i / (n - 1))
  return { x: r2(n === 1 ? 14 : -46 + i * col), y: r2((n === 1 ? 9.6 : 2.6) - h), w: r2(h * 0.532), h: r2(h), m: { x: -4.6, y: -23.6, w: 13.6, h: 25.6 }, t: tabletDoor(i, n) }
}

function View({ m, last }) {
  const doors = m.doors
  const r = row(doors)
  const lone = r.n === 1
  const { body } = pair(doors, r)
  return (
    <>
      <div className={css.art} aria-hidden="true">
        <Sky className={own.sky} />
        <Cloud kind="cumulus-day" x={-12} y={-29} w={34} d={0.5} slow={90} m={{ x: 6, y: -42, w: 26 }} t={{ x: 7, y: -42, w: 32 }} />
        <Cloud kind="bank-day" x={-60} y={-15} w={60} d={0.4} slow={100} m={{ x: -46, y: -18, w: 50 }} t={{ x: -52, y: lone ? -2 : -18.5, w: 58 }} />
        <Cloud kind="bank-day" x={-4} y={-14} w={60} d={0.5} slow={85} flip m={{ x: -4, y: -16, w: 46 }} t={{ x: 0, y: lone ? 1 : -16, w: 56 }} />
        <Plain y={lone ? 5 : -0.6} m={{ y: -2.4 }} t={{ y: lone ? 14 : -2.4 }} className={own.plain} />
      </div>
      <Strip>
        {doors.map((d, i) => {
          const at = door(i, r)
          const way = i === doors.length - 1 && !last
          const { shown, rest } = plan(d.title, metas(d), d.points, [r.box, PHONE])
          return (
            <Stop key={i} i={i} row={Math.floor(i / r.per)}>
              <div className={css.art} aria-hidden="true">
                <At x={at.x} y={lone ? 9.8 : 2.8} w={r2(at.w * 1.9)} h={3} m={{ x: -4.6, y: 2, w: 25, h: 4 }} t={{ x: at.t.x, y: lone ? 20 : 2, w: r2(at.t.w * 1.85), h: 4 }} className={own.shade}>
                  <svg viewBox="0 0 100 60" preserveAspectRatio="none" className={css.fill}>
                    <polygon points="0,0 54,0 100,60 34,60" fill="#6b3a55" />
                  </svg>
                </At>
                {!way && (
                  <At {...at} data-door="">
                    <Doorway i={i} last={i === doors.length - 1} room={d.room} />
                  </At>
                )}
              </div>
              {way && <Hole {...at} />}
              <At x={at.x - (lone ? 60 : 0)} y={lone ? -14 : 6.6} w={r2(r.box.w)} m={{ x: -20.4, y: 6.6, w: 41.4 }} t={{ x: lone ? -27 : -27 + i * COL, y: lone ? -8.4 : 6.6, w: 25 }} style={{ '--sb': body }} className={`${css.block} ${css.wide} ${css.fade} ${own.text} ${lone ? own.lone : ''}`}>
                {d.when && <p className={own.when}>{d.when}</p>}
                <h3 dir="auto">{d.title}</h3>
                {d.at && (
                  <p dir="auto" className={own.at}>
                    {d.url ? <a href={d.url}>{d.at}</a> : d.at}
                  </p>
                )}
                <Points shown={shown} rest={rest} all={d.points} />
              </At>
            </Stop>
          )
        })}
      </Strip>
      <div className={css.art} aria-hidden="true">
        <div data-walker="" className={own.walker}>
          <Walker />
        </div>
      </div>
      <div data-words="" className={css.words}>
        <At x={-46} y={-23.5} w={50} m={{ x: -20.4, y: -37.6, w: 41 }} t={{ x: -27, y: -38.6, w: 54 }} className={`${css.block} ${css.wide}`}>
          <h2 id="experience-title" tabIndex={-1}>
            How I got here
          </h2>
        </At>
      </div>
    </>
  )
}

const setup = (r) =>
  function (el, { frame }) {
    const strip = el.querySelector('[data-strip]')
    const stops = [...el.querySelectorAll('[data-stop]')]
    const doors = [...el.querySelectorAll('[data-door]'), frame].filter(Boolean)
    const echo = el.querySelector('[data-hole]')
    const walker = el.querySelector('[data-walker]')
    const legs = walker.querySelectorAll('[data-leg]')
    const n = doors.length
    const alive = runAlive(el)
    const open = doors.map(() => 0)
    let tallNow = false
    let midNow = false
    const act = { shift: 0, tick, resize, pans: () => (midNow ? n > 2 : tallNow || n > r.per) }
    let at = 0
    let ground = 0
    let xs = []

    function resize({ W, u, cy, tall, mid, still, flow, dir }) {
      tallNow = tall
      midNow = mid
      ground = cy + (mid && n === 1 ? 22 : tall ? 4.4 : n === 1 ? 11.2 : 4.2) * u
      xs = doors.map((_, i) => {
        const d = mid ? tabletDoor(i, n) : door(i, r)
        return W / 2 + dir * (d.x + d.w + 2.6) * u
      })
      // stacked in rows there is no one place to stand
      walker.style.visibility = flow && (tall || n > r.per) ? 'hidden' : ''
    }
    // the walker goes along the row; each door opens as it is reached
    function tick(s) {
      const { dwell, enter, W, u, dt, t, tall, mid, still, flow, dir } = s
      const goal = still ? n - 1 : enter < 1 ? 0 : linger(dwell, n)
      const was = at
      at = still ? goal : damp(at, goal, 5, dt)
      const speed = Math.min(1, Math.abs(at - was) / Math.max(dt, 0.004) / 0.5)
      open.forEach((v, i) => {
        // seen through the opening before, the first door is already ajar and moving a little
        const ajar = i ? 0 : 0.34 + 0.12 * Math.sin(t * 0.7)
        const want = flow ? 1 : Math.max(ajar, clamp((at - i + 0.5) * 3.4) * clamp(enter * 2 - 0.9))
        open[i] = still ? 1 : damp(v, want, 4, dt)
        doors[i].style.setProperty('--open', open[i].toFixed(3))
      })
      echo?.style.setProperty('--open', open[n - 1].toFixed(3))
      const first = clamp(at - 1, 0, Math.max(0, n - 2)) // of the two a tablet shows
      const pan = flow ? 0 : mid ? first * COL * u : tall ? at * W : clamp(at - (r.per - 1) / 2, 0, Math.max(0, n - r.per)) * r.col * u
      act.shift = -pan * dir || 0
      strip.style.transform = act.shift ? `translate3d(${act.shift.toFixed(1)}px,0,0)` : flow ? '' : 'none'
      stops.forEach((n, i) => {
        n.style.visibility = !flow && tall && (mid ? i < first - 1.2 || i > first + 2.2 : Math.abs(i - at) > 1.2) ? 'hidden' : ''
        n.style.setProperty('--near', !flow && mid ? pairing(i, first) : 1)
      })
      const where = (e) => stops.findIndex((k) => k.contains(e))
      alive(s, (e) => flow || open[where(e)] > 0.05, (e) => (flow ? 1 : clamp((at - where(e) + 0.5) * 1.4)))
      const i = Math.max(0, Math.min(n - 2, Math.floor(at)))
      const x = tall && !mid ? W / 2 + dir * 13.4 * u : lerp(xs[i], xs[Math.min(n - 1, i + 1)], at - i) + act.shift
      const stride = Math.sin(at * 30) * 24 * speed
      const breath = still ? 0 : Math.sin(t * 1.3) * 0.05 * u
      walker.style.transform = `translate3d(${x.toFixed(1)}px,${(ground - Math.abs(stride) * 0.012 * u + breath).toFixed(1)}px,0) scaleX(${dir})`
      legs[0].style.transform = `rotate(${stride.toFixed(1)}deg)`
      legs[1].style.transform = `rotate(${(-stride).toFixed(1)}deg)`
    }
    return act
  }

export function doors(m) {
  const n = m.doors.length
  const r = row(m.doors)
  const two = pair(m.doors, r)
  return {
    id: 'experience',
    peek: 'rose',
    View,
    Frame: ({ peek }) => <Doorway i={n - 1} last peek={peek} />,
    setup: setup(r),
    stops: n,
    rows: Math.ceil(n / r.per),
    rowH: 45,
    step: 39 + Math.max(...m.doors.map((d) => used(d.title, metas(d), d.points, PHONE))),
    pairStep: n === 1 ? Math.max(54, 24 + two.depth) : 39 + two.depth,
    wrap: r2(r.per * r.col),
    focus: n === 1 ? 20 : -42 + r.col,
    tallDrop: -10,
    midFocus: n === 1 ? 14 : -11,
    midDrop: n === 1 ? 6 : -8,
    dwell: Math.max(0.5, n * 0.26),
    tallDwell: Math.max(0.5, n * 0.48),
    land: 0.02,
    tone: 'ink',
    shape: 'arch',
  }
}
