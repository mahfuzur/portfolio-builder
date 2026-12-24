import css from '../dream.module.css'
import own from './stairs.module.css'
import { At, Cloud, Hole, More, Plain, Prose, Sky, cloudSrc } from '../parts'
import { clamp, damp, lerp } from '../engine'
import { lines } from '../fit'
import { Clock, runClock } from '../things/Clock'
import { Walker } from '../things/Walker'

// Three stairs, each with a window of skills in it.
const STEPS = [
  { x: -46, y: 11, m: { x: -21.4, y: 17.4 }, t: { x: -28, y: 18.4 }, tone: own.teal },
  { x: -19.5, y: -0.4, m: { x: -16.8, y: 4.6 }, t: { x: -15.5, y: 5.4 }, tone: own.rose },
  { x: 7, y: -11.8, m: { x: -12.2, y: -8.2 }, t: { x: -3, y: -7.6 }, tone: own.plum },
]
const W = 24.5, H = 13, MW = 33, MH = 10.8, TW = 29, TH = 11.6

// Groups are dealt over the three windows in order, as evenly as they go.
function deal(groups) {
  const n = groups.length
  if (!n) return [[], [], []]
  const each = [0, 1, 2].map((i) => Math.floor(n / 3) + (i < n % 3 ? 1 : 0))
  let at = 0
  return each.map((k) => groups.slice(at, (at += k)))
}

function Pane({ groups, i: at }) {
  if (!groups.length)
    return (
      <div className={own.air} aria-hidden="true">
        <img src={cloudSrc('puff-day')} alt="" draggable="false" />
      </div>
    )
  const one = groups.length === 1
  const text = (g) => (one ? '' : `${g.name}  `) + g.keywords.join(', ')
  // rows of text the window has room for, at the two sizes the stylesheet uses
  const need = (list, w, s) => list.reduce((a, g) => a + lines(text(g), ((w - 2) / s) * 0.94) * s * 1.36 + 0.3, 0)
  const fits = (list) => need(list, W, 1.3) <= H - 3.4 && need(list, MW, 1.75) <= MH - 2.9
  // too much for the window: the front of every group shows, the whole of it is on a slip
  const over = !fits(groups)
  const shown = groups.map((g) => ({ ...g, keywords: [...g.keywords] }))
  while (over && !fits(shown)) {
    const longest = shown.reduce((a, g) => (g.keywords.length > a.keywords.length ? g : a))
    if (longest.keywords.length > 1) longest.keywords.pop()
    else if (shown.length > 1) shown.pop()
    else break
  }
  let size = 1.65
  while (size > 1.3 && need(shown, TW, size) > TH - 3) size = Math.round((size - 0.05) * 100) / 100
  return (
    <>
      <h3 dir="auto" className={`${own.bar} ${over ? own.short : ''}`}>
        <span>{groups.map((g) => g.name).join(' · ')}</span>
      </h3>
      <div className={own.words} style={{ '--sb': size }}>
        {shown.map((g, i) => (
          <p key={i} dir="auto">
            {!one && <b>{g.name}</b>} {g.keywords.join(', ')}
          </p>
        ))}
      </div>
      {over && (
        <div className={own.all}>
          <More label="All of them" down={at > 0}>
            {groups.map((g, i) => (
              <p key={i} dir="auto">
                <b>{g.name}</b> {g.keywords.join(', ')}
              </p>
            ))}
          </More>
        </div>
      )}
    </>
  )
}

function View({ m, last }) {
  const { groups, how, next } = m.skills
  const steps = deal(groups)
  return (
    <>
      <div className={css.art} aria-hidden="true">
        <Sky className={own.sky} />
        <Cloud kind="cumulus-day" x={22} y={-25.500} w={33} d={0.5} slow={80} dim={0.75} m={{ x: 0, y: -23, w: 25 }} t={{ x: 1, y: -27, w: 34 }} />
        <Cloud kind="bank-day" x={-58} y={-1} w={66} d={0.7} slow={95} dim={0.8} m={{ x: -40, y: 6, w: 50 }} t={{ x: -48, y: 6, w: 58 }} />
        <Cloud kind="bank-day" x={12} y={3} w={62} d={0.9} slow={75} flip dim={0.8} m={{ x: -6, y: 11, w: 52 }} t={{ x: -2, y: 10, w: 60 }} />
        <Plain y={16.5} m={{ y: 23 }} className={own.plain} />
        <At x={-46} y={20} w={92} h={11} m={{ x: -21, y: 27.8, w: 44, h: 9 }} t={{ x: -28, y: 29.6, w: 60, h: 9 }}>
          <svg viewBox="0 0 920 110" preserveAspectRatio="none" className={css.fill}>
            <polygon points="0,45 250,45 430,110 120,110" fill="url(#dd-smear)" />
            <polygon points="300,12 540,12 700,48 440,48" fill="url(#dd-smear)" opacity="0.55" />
          </svg>
        </At>
        {/* the one thing that will not behave here */}
        <At x={16.5} y={3.6} w={11.6} h={11.6} m={{ x: -21.4, y: -9.4, w: 7.6, h: 7.6 }} t={{ x: -26.4, y: -11.6, w: 14, h: 14 }} data-clock="">
          <Clock />
        </At>
      </div>
      {!last && <Hole x={35} y={-21.4} w={12} h={8.4} m={{ x: 11, y: -18.2, w: 9, h: 6.3 }} t={{ x: 11, y: -20, w: 12.4, h: 8.68 }} />}

      <div data-words="" className={css.words}>
        <At x={-46} y={-23.5} w={50} m={{ x: -20.4, y: -38.6, w: 41 }} t={{ x: -27, y: -38.6, w: 54 }} className={`${css.block} ${css.wide} ${own.text}`}>
          <h2 id="skills-title" tabIndex={-1}>
            {how.length ? 'How I work' : groups.length ? 'What I work with' : 'What comes next'}
          </h2>
          <Prose className={own.how} text={how} box={{ w: 41, h: 9.5, max: 1.6, min: 1.3 }} phone={{ w: 41.4, h: 12.4, max: 2.05, min: 1.75 }} tablet={{ w: 52, h: 8.6, max: 1.9, min: 1.35 }} />
        </At>
        {next.length > 0 && (
          <At x={9} y={17.8} w={36} m={{ x: -20.4, y: 32, w: 41 }} t={{ x: -27, y: 33.4, w: 46 }} className={`${css.block} ${css.wide} ${own.next}`}>
            {how.length || groups.length ? <h3>What I want next</h3> : null}
            <Prose up text={next} box={{ w: 36, h: 7, max: 1.5, min: 1.3 }} phone={{ w: 41, h: 10, max: 2, min: 1.75 }} tablet={{ w: 46, h: 8, max: 1.8, min: 1.35 }} />
          </At>
        )}
      </div>

      <div className={own.stairs}>
        {steps.map((g, i) => {
          const { x, y, m: at, t, tone } = STEPS[i]
          return (
            <At key={i} x={x} y={y} w={W} h={H} m={{ ...at, w: MW, h: MH }} t={{ ...t, w: TW, h: TH }} data-win="" className={`${own.win} ${tone}`}>
              <Pane groups={g} i={i} />
            </At>
          )
        })}
      </div>

      <div className={css.art} aria-hidden="true">
        <div data-walker="" className={own.walker}>
          <Walker />
        </div>
      </div>
    </>
  )
}

function setup(el) {
  const clock = runClock(el.querySelector('[data-clock]'))
  const walker = el.querySelector('[data-walker]')
  const legs = walker.querySelectorAll('[data-leg]')
  const wins = [...el.querySelectorAll('[data-win]')]
  const hole = el.querySelector('[data-hole]')
  let stops = []
  let at = 0

  function resize({ u, tall, dir }) {
    clock.resize()
    const w0 = wins[0]
    const side = (f) => (dir < 0 ? 1 - f : f)
    const top = (w, f) => [w.offsetLeft + w.offsetWidth * side(f), w.offsetTop - u * 0.5]
    const foot = w0.offsetTop + w0.offsetHeight + u * 0.4
    // the walker stops at the near end of each stair, clear of the words on the next
    stops = [
      [w0.offsetLeft + (dir < 0 ? w0.offsetWidth + 3 * u : -3 * u), foot],
      top(w0, tall ? 0.06 : 0.1),
      top(wins[1], tall ? 0.06 : 0.1),
      top(wins[2], 0.4),
      hole ? [hole.offsetLeft + hole.offsetWidth * 0.5, hole.offsetTop + hole.offsetHeight + 0.2 * u] : top(wins[2], 0.8),
    ]
  }
  function tick(s) {
    clock.tick(s)
    const { dt, t, dwell, still, u, dir } = s
    const f = still ? 3 : clamp(dwell * 1.12) * (stops.length - 1)
    const speed = Math.abs(f - at) / Math.max(dt, 0.001)
    at = still ? f : damp(at, f, 5, dt)
    const i = Math.min(stops.length - 2, Math.floor(at))
    const k = at - i
    const [x0, y0] = stops[i], [x1, y1] = stops[i + 1]
    const x = lerp(x0, x1, k)
    const y = lerp(y0, y1, clamp((k - 0.35) / 0.4)) - Math.sin(Math.PI * clamp((k - 0.3) / 0.5)) * 2.4 * u
    const swing = Math.min(1, speed * 1.4) * Math.sin(at * 26) * 26
    walker.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0) scaleX(${dir}) rotate(${still ? 0 : (Math.sin(t * 1.3) * 1.2).toFixed(2)}deg)`
    legs[0].style.transform = `rotate(${swing.toFixed(1)}deg)`
    legs[1].style.transform = `rotate(${(-swing).toFixed(1)}deg)`
  }
  return { tick, resize }
}

// at the top of the stairs, a window standing open in the air
function Frame({ peek }) {
  return (
    <svg viewBox="0 0 120 84" className={css.fill} style={{ overflow: 'visible' }}>
      <rect className={css.peek} width="120" height="84" fill={`url(#dd-peek-${peek})`} />
      <polygon points="-5,-5 5,-13 135,-13 125,-5" fill="url(#dd-top)" />
      <polygon points="125,-5 135,-13 135,81 125,89" fill="#4a2c52" />
      <path d="M-5 -5H125V89H-5ZM0 0V84H120V0Z" fill="#fbe5c8" fillRule="evenodd" />
      <path d="M-5 -5L-34 -12V97L-5 89Z" fill="url(#dd-leaf)" />
      <path d="M-11 2L-29 -2.500V39L-11 38ZM-11 45L-29 46.500V88.500L-11 82Z" fill="#235d66" opacity="0.65" />
      <polygon points="-10,89 130,89 138,96 -18,96" fill="#fff6e6" />
      <polygon points="-18,96 138,96 138,101 -18,101" fill="#a8707a" />
    </svg>
  )
}

export const stairs = () => ({ id: 'skills', peek: 'mauve', View, Frame, setup, focus: 6, tallFocus: -2, tallDrop: 6, midFocus: 0, midDrop: 5, dwell: 0.9, land: 0.23, tone: 'cream', shape: 'rect' })
