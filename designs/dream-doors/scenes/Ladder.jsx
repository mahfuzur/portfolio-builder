import { useContext } from 'react'
import css from '../dream.module.css'
import own from './ladder.module.css'
import { At, Cloud, Dir, Hole, Plain, Prose, Sky, cloudSrc } from '../parts'
import { cut, sizeFor, tall } from '../fit'
import { clamp, damp, lerp, smooth } from '../engine'
import { Walker } from '../things/Walker'

const RUNGS = 17

// A ladder leaning on a cloud, with a window at the top of it.
function View({ m, last }) {
  const dir = useContext(Dir)
  const { why, rest } = m.about
  const big = why.length ? why : rest
  const small = why.length ? rest : []
  const boxes = small.length
    ? [{ w: 43, h: 19, max: 2.5, min: 1.4 }, { w: 41.4, h: 15, max: 2.7, min: 1.85 }]
    : [{ w: 43, h: 32, max: 2.5, min: 1.4 }, { w: 41.4, h: 25, max: 2.7, min: 1.85 }]
  const tablet = { w: 54, h: small.length ? 14 : 25, max: 2.4, min: 1.35 }
  const { shown } = cut(big, boxes)
  // the second text gets the room the first one leaves
  const left = boxes.map((b, i) => (i ? 24.5 : 31) - tall(shown, sizeFor(shown, b), b.w, 1.3))
  const under = 25 - tall(shown, sizeFor(shown, tablet), tablet.w, 1.3)
  return (
    <>
      <div className={css.art} aria-hidden="true">
        <Sky className={own.sky} />
        <Cloud kind="bank-day" x={-62} y={0} w={66} d={0.5} slow={95} m={{ x: -44, y: 14, w: 50 }} t={{ x: -50, y: 11, w: 58 }} />
        <Cloud kind="bank-day" x={14} y={3} w={60} d={0.6} slow={80} flip m={{ x: -4, y: 17, w: 46 }} t={{ x: 0, y: 14, w: 54 }} />
        <Plain y={16.5} m={{ y: 28 }} t={{ y: 26 }} className={own.plain} />
        <At x={8} y={21.6} w={36} h={8} m={{ x: -14, y: 39, w: 32, h: 7 }} t={{ x: -20, y: 39.4, w: 42, h: 6.6 }} className={own.shade}>
          <svg viewBox="0 0 300 90" preserveAspectRatio="none" className={css.fill} style={{ transform: dir < 0 ? 'scaleX(-1)' : undefined }}>
            <path d="M0 6L262 70M18 0L290 56" stroke="#6b3a55" strokeWidth="5" />
          </svg>
        </At>
        <At x={2} y={-24.5} w={46} h={24} m={{ x: -14, y: -6, w: 36, h: 18.8 }} t={{ x: -13, y: -7, w: 48, h: 25 }} className={own.cloud}>
          <img src={cloudSrc('cumulus-day')} alt="" draggable="false" />
        </At>
      </div>
      {!last && <Hole x={24} y={-20.5} w={7.4} h={13.2} m={{ x: 3.4, y: -3.4, w: 6.4, h: 11.4 }} t={{ x: 10, y: -3.4, w: 8.4, h: 15 }} />}
      <div className={css.art} aria-hidden="true">
        <div data-ladder="" className={own.ladder}>
          <svg viewBox="0 0 60 400" preserveAspectRatio="none" className={css.fill}>
            <path d="M12 0V400M52 0V400" stroke="#6d3a50" strokeWidth="6" />
            {Array.from({ length: RUNGS }, (_, i) => (
              <path key={i} d={`M8 ${14 + i * 23.4}H52`} stroke="#f6dcc0" strokeWidth="5" />
            ))}
            <path d="M8 0V400M48 0V400" stroke="#fff3df" strokeWidth="5" />
          </svg>
        </div>
        <div data-walker="" className={own.walker}>
          <Walker />
        </div>
      </div>

      <div data-words="" className={css.words}>
        <At x={-46} y={-23.5} w={45} m={{ x: -20.4, y: -38.6, w: 41.4 }} t={{ x: -27, y: -38.6, w: 54 }} className={`${css.block} ${css.wide}`}>
          <h2 id="about-title" tabIndex={-1}>
            {why.length ? 'Why I do this' : 'A little more about me'}
          </h2>
          <Prose className={own.why} text={big} box={boxes[0]} phone={boxes[1]} tablet={tablet} />
          <Prose className={own.rest} text={small} box={{ w: 40, h: left[0], max: 1.5, min: 1.3 }} phone={{ w: 41.4, h: left[1], max: 2, min: 1.75 }} tablet={{ w: 54, h: under, max: 1.75, min: 1.35 }} />
        </At>
      </div>
    </>
  )
}

function setup(el) {
  const ladder = el.querySelector('[data-ladder]')
  const walker = el.querySelector('[data-walker]')
  const legs = walker.querySelectorAll('[data-leg]')
  let foot = [0, 0]
  let head = [0, 0]
  let at = 0

  function resize({ W, u, cy, tall, mid, dir }) {
    const p = (x, y) => [W / 2 + dir * x * u, cy + y * u]
    foot = mid ? p(-14.5, 41) : tall ? p(-9, 40.5) : p(12, 22.6)
    head = mid ? p(12.8, 12.2) : tall ? p(5.6, 8.6) : p(26.6, -7)
    const dx = head[0] - foot[0], dy = head[1] - foot[1]
    ladder.style.height = `${Math.hypot(dx, dy)}px`
    ladder.style.transform = `translate3d(${head[0]}px,${head[1]}px,0) rotate(${(Math.atan2(-dx, dy) * 180) / Math.PI + 180}deg)`
  }
  // up a few rungs, a look around, down one; higher as the page scrolls
  function tick(s) {
    const idle = s.still ? 0 : 0.07 * Math.sin(s.t * 0.42) + 0.03 * Math.sin(s.t * 1.1)
    const goal = s.still ? 0.6 : lerp(0.24, 0.84, smooth(clamp(s.dwell * 1.05))) + idle
    at = s.still ? goal : damp(at, goal, 4, s.dt)
    const step = at * RUNGS * Math.PI
    const x = lerp(foot[0], head[0], at) - 0.4 * s.u * s.dir
    const y = lerp(foot[1], head[1], at) - Math.abs(Math.sin(step)) * 0.35 * s.u
    walker.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0) scaleX(${s.dir}) rotate(9deg)`
    legs[0].style.transform = `rotate(${(Math.sin(step) * 20 - 8).toFixed(1)}deg)`
    legs[1].style.transform = `rotate(${(-Math.sin(step) * 20 - 8).toFixed(1)}deg)`
  }
  return { tick, resize }
}

function Frame({ peek }) {
  return (
    <svg viewBox="0 0 100 178" className={css.fill} style={{ overflow: 'visible' }}>
      <path className={css.peek} d="M0 178V50A50 50 0 0 1 100 50V178Z" fill={`url(#dd-peek-${peek})`} />
      <path d="M4 180V53A50 50 0 0 1 104 53V180" fill="none" stroke="#8a5a72" strokeWidth="7" />
      <path d="M-3 180V50A53 53 0 0 1 103 50V180" fill="none" stroke="url(#dd-jamb)" strokeWidth="7" />
      <path d="M-6 179V48C-14 24 -28 14 -40 14V193Z" fill="url(#dd-leaf)" />
      <path d="M-12 165V118L-34 121V176ZM-12 108V54C-16 38 -24 32 -34 31V111Z" fill="#235d66" opacity="0.65" />
      <path d="M107 179V48C115 26 126 18 136 18V191Z" fill="#2b6b72" />
      <path d="M113 165V118L131 121V174ZM113 108V56C116 42 122 37 131 36V111Z" fill="#174852" opacity="0.7" />
      <polygon points="-12,178 112,178 122,190 -22,190" fill="#fff6e6" />
      <polygon points="-22,190 122,190 122,197 -22,197" fill="#c99b86" />
    </svg>
  )
}

export const ladder = () => ({ id: 'about', peek: 'peach', View, Frame, setup, focus: 23, tallFocus: 0, tallDrop: 12, dwell: 0.6, land: 0.3, rest: 1, tone: 'ink', shape: 'arch' })
