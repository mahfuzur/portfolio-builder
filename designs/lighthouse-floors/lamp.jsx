// The top of the tower: glass all round, the lamp, a brass lever, and the boats it finds.
import { useEffect, useRef, useState } from 'react'
import { box, dry, flat, oval } from './paint'
import { reader, usePaper } from './paper'
import { C, Deck, P } from './tower'
import s from './lighthouse.module.css'

// where boats ride: percent across, and how far down from the horizon to the rail
const BERTHS = [[15, 62], [88, 36], [28, 6], [73, 2], [5, 24], [96, 14]]

const HULLS = [
  <g key="a">
    <P d={flat([[6, 44], [74, 44], [64, 60], [16, 60]], 'ha')} f={C.red} />
    <P d={flat([[6, 44], [74, 44], [73, 48], [8, 48]], 'ha2', 0.4)} f={C.wash} />
    <P d={box(38, 4, 3, 40, 'hm')} f={C.tanDD} />
    <P d={flat([[42, 6], [66, 38], [42, 38]], 'hs', 0.6)} f={C.wash} />
    <P d={flat([[36, 10], [36, 38], [18, 38]], 'hj', 0.6)} f={C.tan} />
  </g>,
  <g key="b">
    <P d={flat([[2, 38], [78, 42], [68, 60], [12, 60]], 'hb')} f={C.slateL} />
    <P d={flat([[2, 38], [78, 42], [77, 46], [4, 43]], 'hb2', 0.4)} f={C.tan} />
    <P d={box(20, 20, 24, 20, 'cabin')} f={C.wash} />
    <P d={box(25, 25, 6, 7, 'cw', 0.3) + box(34, 25, 6, 7, 'cw2', 0.3)} f="#f6dfa0" />
    <P d={box(17, 16, 30, 5, 'croof')} f={C.red} />
    <P d={box(58, 12, 3, 30, 'derrick')} f={C.tanDD} />
  </g>,
  <g key="c">
    <P d={flat([[4, 44], [76, 40], [70, 60], [12, 60]], 'hc')} f={C.brass} />
    <P d={flat([[4, 44], [76, 40], [75, 45], [6, 49]], 'hc2', 0.4)} f={C.slateD} />
    <P d={box(30, 26, 26, 16, 'wh')} f={C.wash} />
    <P d={box(38, 8, 10, 18, 'funnel')} f={C.red} />
    <P d={box(38, 12, 10, 4, 'fb', 0.2)} f={C.wash} />
  </g>,
]

const prism = (y, h, w, seed) => flat([[125 - w, y], [125 + w, y], [125 + w * 1.05, y + h], [125 - w * 1.05, y + h]], seed, 0.5)
const LENS = [
  [96, 13, 38], [112, 13, 47], [128, 13, 54], [144, 13, 59],
  [208, 13, 59], [224, 13, 54], [240, 13, 47], [256, 13, 38],
]
function Apparatus() {
  return (
    <svg className={s.apparatus} viewBox="0 0 250 460" aria-hidden="true">
      <circle className={s.halo} cx="125" cy="182" r="118" />
      <circle className={s.halo} cx="125" cy="182" r="88" />
      <P d={flat([[78, 82], [172, 82], [160, 66], [136, 54], [114, 54], [90, 66]], 'cap')} f={C.brass} />
      <P d={dry(92, 74, 158, 74, 7, 'capb', 0.3, 2.6)} f={C.brassL} />
      <P d={oval(125, 48, 8, 8)} f={C.brassD} />
      <P d={flat([[80, 82], [170, 82], [190, 150], [190, 214], [170, 282], [80, 282], [60, 214], [60, 150]], 'cage', 0.6)} f={C.brassD} />
      <g className={s.lens}>
        {LENS.map(([y, h, w], i) => (
          <path key={y} d={prism(y, h, w, `lz${i}`)} />
        ))}
        <path d={prism(160, 45, 61, 'lzm')} />
      </g>
      <g className={s.eye}>
        <circle cx="125" cy="182" r="30" />
        <circle cx="125" cy="182" r="19" />
        <circle cx="125" cy="182" r="9" />
      </g>
      <P d={box(66, 157, 118, 3, 'rb1', 0.4) + box(66, 205, 118, 3, 'rb2', 0.4) + box(100, 84, 3, 196, 'rb3', 0.4) + box(147, 84, 3, 196, 'rb4', 0.4)} f={C.brass} />
      <P d={flat([[70, 282], [180, 282], [186, 298], [64, 298]], 'table')} f={C.brass} />
      <P d={flat([[82, 298], [168, 298], [160, 320], [90, 320]], 'neck')} f={C.brassD} />
      <P d={flat([[94, 320], [156, 320], [164, 432], [86, 432]], 'ped')} f={C.slate} />
      <P d={dry(108, 324, 104, 428, 20, 'pedb', 0.3, 4)} f={C.slateL} o={0.8} />
      <P d={box(74, 430, 102, 16, 'base')} f={C.slateD} />
      <P d={box(98, 346, 54, 4, 'pb1') + box(96, 396, 58, 4, 'pb2')} f={C.brass} />
    </svg>
  )
}

function Lever() {
  return (
    <svg viewBox="0 0 90 120" aria-hidden="true">
      <P d={flat([[22, 108], [68, 108], [74, 120], [16, 120]], 'lvb')} f={C.slateD} />
      <P d={flat([[28, 108], [32, 78], [58, 78], [62, 108]], 'lvh')} f={C.slate} />
      <g className={s.arm}>
        <path d="M41.500 86L43 24H48L49.500 86Z" fill={C.brass} />
        <path d="M43 24H45L44.500 86H41.500Z" fill={C.brassL} />
        <circle cx="45.500" cy="18" r="11" fill="var(--red)" />
        <circle cx="42" cy="14" r="3.500" fill="var(--red-l)" />
      </g>
      <P d={oval(45.500, 86, 9, 9)} f={C.brassD} />
      <P d={oval(45, 85, 6, 6)} f={C.brass} />
    </svg>
  )
}

export function Lantern({ floor, lit, light, here, still }) {
  const sky = useRef(null)
  const beam = useRef(null)
  const eye = useRef(null)
  const turn = useRef({ angle: -150, to: 0, timer: 0 })
  const [found, setFound] = useState(-1)
  const [held, setHeld] = useState(-1)
  const [round, setRound] = useState(0)
  const { boats, next } = floor
  const afloat = Math.min(boats.length, BERTHS.length) // the rest are only listed
  const paper = useRef(null)
  const more = usePaper(paper, here, '')

  // Once lit, the beam goes round once, then rests on one boat after another.
  useEffect(() => {
    if (!lit || !here || !beam.current) return undefined
    const t = turn.current
    // The beam lies in a flat ring round the lamp. Seen from here that ring is an ellipse.
    const aim = (i) => {
      const box = sky.current.getBoundingClientRect()
      const e = eye.current.getBoundingClientRect()
      const b = sky.current.querySelectorAll(`.${s.boat} svg`)[i]?.getBoundingClientRect()
      const lx = e.left + e.width / 2
      const ly = e.top + e.height / 2
      const dx = b ? b.left + b.width / 2 - lx : -box.width
      const dy = (b ? b.top + b.height * 0.6 - ly : box.height * 0.2) / 0.4
      return { x: lx - box.left, y: ly - box.top, angle: (Math.atan2(dy, dx) * 180) / Math.PI, len: Math.hypot(dx, dy) + (b ? 34 : 0) }
    }
    const swing = (i, turns) => {
      const a = aim(i)
      const el = beam.current
      if (!el) return 0
      let to = a.angle
      if (still) t.angle = to
      else {
        while (to < t.angle + 12) to += 360
        to += 360 * turns
      }
      const ms = still ? 0 : Math.max(900, (to - t.angle) * 8.5)
      t.angle = to
      el.style.left = `${a.x}px`
      el.style.top = `${a.y}px`
      el.style.setProperty('--turn-ms', `${ms}ms`)
      el.style.setProperty('--angle', `${to}deg`)
      el.style.setProperty('--len', `${a.len}px`)
      return ms
    }
    let i = held >= 0 ? held : 0
    const visit = (turns) => {
      if (document.hidden) {
        t.timer = setTimeout(() => visit(0), 1500)
        return
      }
      setFound(-1)
      const ms = swing(i, turns)
      t.timer = setTimeout(() => {
        setFound(boats.length ? i : -1)
        if (held >= 0 || (still && boats.length)) return
        t.timer = setTimeout(() => {
          i = (i + 1) % Math.max(1, afloat)
          visit(afloat > 1 ? 0 : 1)
        }, 2600)
      }, ms)
    }
    visit(held >= 0 ? 0 : 1)
    const again = () => swing(i, 0)
    window.addEventListener('resize', again)
    return () => {
      clearTimeout(t.timer)
      window.removeEventListener('resize', again)
    }
  }, [lit, here, held, round, boats.length, afloat, still])

  const hold = (i) => ({ onPointerEnter: () => lit && setHeld(i), onPointerLeave: () => setHeld(-1), onFocus: () => lit && setHeld(i), onBlur: () => setHeld(-1) })

  return (
    <>
      <div className={s.glasshouse} ref={sky}>
        <div className={s.rail} aria-hidden="true">
          <svg viewBox="0 0 1000 100" preserveAspectRatio="none">
            <path d="M0 6H1000V14H0ZM0 48H1000V53H0Z" fill="var(--red)" />
            <path d={Array.from({ length: 17 }, (_, i) => `M${i * 62.500 - 2} 10h5v90h-5Z`).join('')} fill="var(--red-d)" />
          </svg>
        </div>
        {boats.slice(0, BERTHS.length).map((b, i) => (
          <a key={i} href={b.href} className={s.boat} data-found={found === i || undefined} style={{ '--x': BERTHS[i][0] / 100, '--y': BERTHS[i][1] / 100 }} tabIndex={-1} aria-hidden="true" {...hold(i)}>
            <svg viewBox="0 0 80 66">
              {HULLS[i % 3]}
              <path className={s.wake} d="M-4 58q10 6 20 1q12 6 24 1q12 5 22 0q10 5 20 -1v7H-4Z" />
            </svg>
            <span dir="auto">{b.tag}</span>
          </a>
        ))}
        <div className={s.beamFlat} aria-hidden="true">
          <div ref={beam} className={s.beam} data-lit={lit || undefined}>
            <i />
            <i />
          </div>
        </div>
        <div className={s.astragals} aria-hidden="true">
          <i /><i /><i /><i /><i /><i />
        </div>
        <div className={s.dome} aria-hidden="true">
          <svg viewBox="0 0 1000 100" preserveAspectRatio="none">
            <path d="M0 0H1000V74Q500 118 0 74Z" fill={C.slateD} />
            <path d="M0 62Q500 106 1000 62V76Q500 120 0 76Z" fill="var(--red)" />
            <path d={Array.from({ length: 9 }, (_, i) => `M${500 + (i - 4) * 60} 0h6L${510 + (i - 4) * 122} ${84 - Math.abs(i - 4) * 4}h-10Z`).join('')} fill={C.slate} />
          </svg>
        </div>
        <div className={s.lampSet}>
          <Apparatus />
          <i ref={eye} className={s.eyeSpot} />
          <button
            type="button"
            className={s.lever}
            onClick={() => {
              light()
              setHeld(-1)
              setRound((n) => n + 1)
            }}
          >
            <Lever />
            <span>{lit ? 'Send it round' : 'Light the lamp'}</span>
          </button>
        </div>
        <div className={s.wallsAway} aria-hidden="true">
          <i />
          <i />
        </div>
      </div>
      <Deck />
      <div className={s.notice}>
        <i className={s.pin} />
        <i className={s.pin} />
        <div className={s.paper} ref={paper} data-more={more || undefined} {...reader(more, floor.name)}>
          {next.length > 0 && (
            <div className={s.nextUp}>
              <h3>What comes next</h3>
              {next.map((p, i) => (
                <p key={i} dir="auto">{p}</p>
              ))}
            </div>
          )}
          {boats.length > 0 && (
            <>
              <h3>{boats.length > 1 ? 'Boats in sight' : 'A boat in sight'}</h3>
              <ul className={s.boats}>
                {boats.map((b, i) => (
                  <li key={i}>
                    <a href={b.href} data-found={found === i || undefined} {...hold(i)}>
                      <b dir="auto">{b.tag}</b>
                      <span dir="auto">{b.text}</span>
                    </a>
                  </li>
                ))}
              </ul>
            </>
          )}
          {!next.length && !boats.length && (
            <>
              <h3>The top of the stair</h3>
              <p>Glass all round and open water. The brass lever lights the lamp.</p>
            </>
          )}
        </div>
      </div>
    </>
  )
}
