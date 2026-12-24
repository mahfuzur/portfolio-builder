import { useContext, useState } from 'react'
import css from '../dream.module.css'
import own from './night.module.css'
import { At, Cloud, Dir, More, Plain, Sky, cloudSrc, r2, seeded } from '../parts'
import { clamp, damp } from '../engine'
import { Walker } from '../things/Walker'

const r = seeded(8)
const STARS = Array.from({ length: 150 }, () => [r2(r() * 1600), r2(Math.pow(r(), 1.3) * 760), r2(0.6 + Math.pow(r(), 3) * 2.2), r2(0.3 + r() * 0.7)])
const SPOTS = [
  { x: -31, m: -19, t: -25 },
  { x: 36, m: 10.6, t: 14.8 },
]
const ROOM = 4 // links listed beside the two doors before the rest go on a slip

function Door({ link, spot, tint }) {
  return (
    <At x={spot.x} y={4.6} w={8.6} h={16.4} m={{ x: spot.m, y: 14.6, w: 8.6, h: 15.6 }} t={{ x: spot.t, y: 17.4, w: 10.2, h: 18.6 }}>
      <a href={link.href} className={`${own.door} ${tint}`}>
        <span className={own.name}>
          <b dir="auto">{link.name}</b>
          {link.detail && link.detail !== link.name && <span dir="auto">{link.detail}</span>}
        </span>
        <span className={own.through} aria-hidden="true">
          <img src={cloudSrc('puff-day')} alt="" />
        </span>
        <span className={own.leaf} aria-hidden="true">
          <i />
          <i />
          <b />
        </span>
      </a>
    </At>
  )
}
const Links = ({ list, children }) => (
  <ul className={own.links}>
    {list.map((l, i) => (
      <li key={i}>
        <a href={l.href} dir="auto">
          {l.name}
        </a>
      </li>
    ))}
    {children && <li>{children}</li>}
  </ul>
)

function View({ m }) {
  const dir = useContext(Dir)
  const [lit, setLit] = useState(true)
  const doors = m.contact.slice(0, 2)
  const others = m.contact.slice(2)
  const lone = doors.length === 1
  return (
    <div data-night="" data-lit={lit} className={own.all}>
      <div className={css.art} aria-hidden="true">
        <Sky className={own.sky}>
          <svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMin slice" className={`${css.fill} ${own.stars}`}>
            {STARS.map(([x, y, k, o], i) => (
              <circle key={i} cx={x} cy={y} r={k} opacity={o} fill="#fff3df" />
            ))}
          </svg>
        </Sky>
        <Cloud kind="bank-night" x={-60} y={-2} w={64} d={0.5} slow={110} dim={0.6} m={{ x: -44, y: -6, w: 46 }} t={{ x: -50, y: -4, w: 56 }} />
        <Cloud kind="bank-night" x={8} y={0} w={66} d={0.6} slow={95} flip dim={0.55} m={{ x: 0, y: -3, w: 46 }} t={{ x: 2, y: -1, w: 56 }} />
        <Plain y={12} m={{ y: 21 }} t={{ y: 24 }} className={own.plain} />
        <At x={-45} y={-6} w={100} h={36} m={{ x: -33, y: -8, w: 66, h: 53 }} t={{ x: -40, y: -8, w: 80, h: 60 }} className={own.beam}>
          <svg viewBox="0 0 700 360" preserveAspectRatio="none" className={css.fill}>
            <ellipse cx="350" cy="276" rx="330" ry="66" fill="url(#dd-pool)" />
            <polygon points="306,0 394,0 660,276 40,276" fill="url(#dd-beam)" />
          </svg>
        </At>
        <At x={-12} y={-24.5} w={50} h={50} m={{ x: -16, y: -18, w: 34, h: 44 }} t={{ x: -17.8, y: -19.6, w: 39.1, h: 50.6 }} className={dir < 0 ? own.flip : ''}>
          <Arm />
        </At>
        <At x={-3.6} y={-15.6} w={17} h={17} m={{ x: -11.6, y: -11, w: 15, h: 15 }} t={{ x: -12.7, y: -11.5, w: 17.2, h: 17.2 }} data-moon="">
          <Moon />
        </At>
        <At x={-6.6} y={-23} w={23} h={12} m={{ x: -14.2, y: -17.4, w: 20.2, h: 10.5 }} t={{ x: -15.7, y: -18.9, w: 23.2, h: 12.1 }}>
          <Shade />
        </At>
        <At x={-12} y={13} w={3.6} h={7.2} m={{ x: -6.4, y: 24.4, w: 3.6, h: 7.2 }} t={{ x: -7, y: 29, w: 4.4, h: 8.8 }}>
          <Walker />
        </At>
      </div>

      <div data-words="" className={css.words}>
        <At x={-46} y={-21} w={34} m={{ x: -20.4, y: -38.6, w: 41 }} t={{ x: -27, y: -38.6, w: 54 }} className={`${css.block} ${css.wide} ${own.text}`}>
          <h2 id="contact-title" tabIndex={-1}>
            {lone ? 'One door. I’m behind it.' : 'Two doors. I’m behind both.'}
          </h2>
          {others.length > 0 && (
            <div className={own.more}>
              <p>{lone ? '' : 'Or look for me here:'}</p>
              <Links list={others.slice(0, ROOM)}>
                {others.length > ROOM && (
                  <More down label={`${others.length - ROOM} more`}>
                    <Links list={others.slice(ROOM)} />
                  </More>
                )}
              </Links>
            </div>
          )}
        </At>
        {doors.map((l, i) => (
          <Door key={i} link={l} spot={lone ? { x: -25, m: 5.4, t: 6 } : SPOTS[i]} tint={i ? own.teal : own.red} />
        ))}
        <At x={15.6} y={-14} w={4} h={15} m={{ x: 5.4, y: -10, w: 6, h: 13 }} t={{ x: 6.8, y: -10.4, w: 6.9, h: 15 }}>
          <button type="button" className={own.cord} aria-pressed={!lit} aria-label="Pull the cord: put the moon to sleep" onClick={() => setLit((v) => !v)}>
            <i />
          </button>
        </At>
      </div>
    </div>
  )
}

function Arm() {
  return (
    <svg viewBox="0 0 500 500" preserveAspectRatio="none" className={css.fill}>
      <ellipse cx="410" cy="452" rx="84" ry="15" fill="#0b0a28" opacity="0.6" />
      <path d="M322 440C322 418 350 410 390 410S458 418 458 440V448H322Z" fill="url(#dd-steel)" />
      <g stroke="url(#dd-steel)" strokeLinecap="round" fill="none">
        <path d="M386 412L462 214" strokeWidth="9" />
        <path d="M402 414L476 220" strokeWidth="4" />
        <path d="M466 212L172 28" strokeWidth="9" />
        <path d="M474 198L190 18" strokeWidth="4" />
      </g>
      <circle cx="468" cy="210" r="15" fill="#2b2358" stroke="#c9a0a5" strokeWidth="4" />
      <circle cx="468" cy="210" r="4.500" fill="#f4d3bd" />
    </svg>
  )
}

function Shade() {
  return (
    <svg viewBox="0 0 230 120" className={css.fill}>
      <path d="M92 6C92 0 138 0 138 6V22H92Z" fill="#2b2358" />
      <path d="M84 20H146C188 28 218 66 226 112C190 96 150 90 115 90S40 96 4 112C12 66 42 28 84 20Z" fill="url(#dd-shade)" />
      <path d="M4 112C40 96 80 90 115 90S190 96 226 112" fill="none" stroke="#ffe9bd" strokeWidth="3" className={own.lip} />
      <path d="M84 20C46 30 20 64 12 102" fill="none" stroke="#e8fff2" strokeWidth="2" opacity="0.55" />
    </svg>
  )
}

function Moon() {
  return (
    <svg viewBox="-100 -100 200 200" className={css.fill}>
      <clipPath id="dd-lid">
        <path data-lid="" d="M-66 6Q0 -56 66 6Q0 60 -66 6Z" />
      </clipPath>
      <circle r="150" fill="url(#dd-halo)" className={own.halo} />
      <circle r="88" fill="url(#dd-moon)" />
      <g fill="#c98f7a" opacity="0.35">
        <ellipse cx="-48" cy="-50" rx="13" ry="10" />
        <ellipse cx="52" cy="54" rx="15" ry="11" />
        <ellipse cx="22" cy="72" rx="7" ry="5" />
        <ellipse cx="-34" cy="64" rx="9" ry="6" />
        <ellipse cx="60" cy="-38" rx="7" ry="6" />
      </g>
      <g clipPath="url(#dd-lid)">
        <rect x="-80" y="-70" width="160" height="140" fill="#fffef9" />
        <g data-iris="">
          <circle r="31" fill="url(#dd-iris)" />
          {Array.from({ length: 24 }, (_, i) => (
            <path key={i} d="M0 -15V-28" stroke="#e8fff2" strokeWidth="0.900" opacity="0.4" transform={`rotate(${i * 15})`} />
          ))}
          <circle data-pupil="" r="13" fill="#0d0e33" />
          <circle cx="-9" cy="-11" r="5" fill="#fff" />
        </g>
      </g>
      <path data-lash="" d="M-66 6Q0 -56 66 6" fill="none" stroke="#5a3350" strokeWidth="4" strokeLinecap="round" />
      <path data-under="" d="M-66 6Q0 60 66 6" fill="none" stroke="#a86f70" strokeWidth="2" strokeLinecap="round" />
    </svg>
  )
}

function setup(el) {
  const root = el.querySelector('[data-night]')
  const moon = el.querySelector('[data-moon]')
  const [lid, lash, under, iris, pupil] = ['lid', 'lash', 'under', 'iris', 'pupil'].map((n) => el.querySelector(`[data-${n}]`))
  let c = [0, 0]
  let open = 1
  let x = 0
  let y = 0
  let next = 3
  let shut = 0

  const resize = () => {
    c = [moon.offsetLeft + moon.offsetWidth / 2, moon.offsetTop + moon.offsetHeight / 2]
  }
  function tick({ X, Y, t, dt, u, idle, still, enter }) {
    const lit = root.dataset.lit === 'true'
    let gx = 0
    let gy = 6
    if (!still) {
      if (idle < 5 && X > -1e3) {
        const dx = X - c[0], dy = Y - c[1]
        const d = Math.hypot(dx, dy) || 1
        const k = Math.min(1, d / (16 * u))
        gx = (dx / d) * 30 * k
        gy = (dy / d) * 20 * k
      } else {
        // nobody moving: look from one door to the other
        gx = Math.sin(t * 0.55) * 24
        gy = 14
      }
      next -= dt
      if (next < 0) {
        shut = 0.13
        next = 2.6 + Math.random() * 4
      }
      shut -= dt
    }
    x = still ? gx : damp(x, gx, 7, dt)
    y = still ? gy : damp(y, gy, 7, dt)
    const goal = lit ? (shut > 0 ? 0.04 : clamp(enter * 1.6 - 0.3, 0.12, 1)) : 0.02
    open = still ? goal : damp(open, goal, shut > 0 ? 34 : 9, dt)
    const up = (12 - 68 * open).toFixed(1)
    const lo = (14 + 46 * open).toFixed(1)
    lid.setAttribute('d', `M-66 6Q0 ${up} 66 6Q0 ${lo} -66 6Z`)
    lash.setAttribute('d', `M-66 6Q0 ${up} 66 6`)
    under.setAttribute('d', `M-66 6Q0 ${lo} 66 6`)
    iris.setAttribute('transform', `translate(${x.toFixed(1)} ${(y + 1).toFixed(1)})`)
    pupil.setAttribute('r', (12.5 + (still ? 0 : Math.sin(t * 0.9) * 1.4)).toFixed(1))
  }
  return { tick, resize }
}

export const night = () => ({ id: 'contact', peek: 'night', View, setup, focus: 5, tallFocus: -4, dwell: 0.45, land: 0.6, tone: 'cream', shape: 'rect' })
