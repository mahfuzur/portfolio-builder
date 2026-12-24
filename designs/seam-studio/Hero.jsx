import { useMemo, useRef, useState } from 'react'
import { clamp, prefersReduced, useIsoLayoutEffect, useLoop } from './hooks'
import { BALL, CHECKS, SPOKES, VIEW, WHEEL, machine, marbles, wheelTurn } from './machine'
import { stack } from './model'
import Picture from './Picture'
import { Seam, dragOn, placeSeam, stepped } from './Seam'
import s from './seam.module.css'

const PARTS = machine()
const BOX = `${VIEW.x} ${VIEW.y} ${VIEW.w} ${VIEW.h}`
const START = 3.4 // the moment the page is drawn at, before the clock runs
const at = ([x, y]) => `translate(${x} ${y})`

const inOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)
const settle = (t) => 1 + 2.1 * Math.pow(t - 1, 3) + 1.1 * Math.pow(t - 1, 2) // goes a little too far, then comes back

function Verbs({ words, index }) {
  return (
    <span className={s.verbs}>
      {words.map((w, i) => (
        <span key={i} aria-hidden={i !== index || undefined} data-at={i === index ? undefined : i < index ? 'gone' : 'soon'}>
          {w}
        </span>
      ))}
    </span>
  )
}

const Spokes = ({ draft }) =>
  SPOKES.map(([x, y, r, tone], i) => (draft ? <circle key={i} cx={x} cy={y} r={r} className={s.face} /> : <g key={i} data-t={tone}><circle cx={x} cy={y} r={r} /></g>))

export default function Hero({ m }) {
  const { words, name, label, where, lead, direction, seam: rest } = m
  const rtl = direction === 'rtl'
  const stage = useRef(null)
  const art = useRef(null)
  const line = useRef(null)
  const turnA = useRef(null)
  const turnB = useRef(null)
  const balls = useRef(null)
  const q = useRef({ seam: 1, goal: 1, t: 0, intro: false, drag: false, time: START, reduced: false, w: 0, left: 0 })
  const [verb, setVerb] = useState(1)
  const [paused, setPaused] = useState(false)
  const [ready, setReady] = useState(false)
  const title = useMemo(() => stack(name, 3.6), [name])
  const first = useMemo(() => marbles(START), [])

  const paint = () => {
    const c = q.current
    const x = c.seam * c.w
    placeSeam(line.current, c.seam, x, c.w)
    art.current.style.setProperty('--cut', `${(x - c.left).toFixed(1)}px`)
    setVerb(c.seam < 0.2 || (c.intro && c.t < 1.35) ? 0 : c.seam > 0.9 ? 2 : 1)
  }
  const run = () => {
    const c = q.current
    marbles(c.time).forEach(([x, y, a], k) => {
      const g = balls.current.children[k]
      g.setAttribute('transform', at([x, y]))
      g.children[1].setAttribute('transform', `rotate(${a})`)
    })
    const turn = `translate(${WHEEL.x + 8} ${WHEEL.y - 5}) rotate(${wheelTurn(c.time)})`
    turnA.current.setAttribute('transform', turn)
    turnB.current.setAttribute('transform', turn)
  }

  useIsoLayoutEffect(() => {
    const c = q.current
    const size = () => {
      c.w = stage.current.clientWidth
      // where the drawing's own left edge is, seen from the side the seam is measured from
      const left = art.current.offsetLeft
      c.left = left
      paint()
    }
    c.reduced = prefersReduced()
    if (c.reduced) {
      c.seam = c.goal = 0.5
      setPaused(true)
    } else {
      c.intro = true
      c.t = 0
      c.seam = 1
      art.current.setAttribute('data-plan', '')
    }
    size()
    setReady(true)
    const ro = new ResizeObserver(size)
    ro.observe(stage.current)
    return () => ro.disconnect()
  }, [])

  // On arrival the seam slides in from the right and leaves the plan behind it,
  // then turns round and builds the machine as far as its resting place.
  const arrive = (dt) => {
    const c = q.current
    c.t += dt
    if (c.t < 1.35) c.seam = 1 - inOut(clamp((c.t - 0.15) / 1.2))
    else {
      art.current.removeAttribute('data-plan')
      c.seam = rest * settle(clamp((c.t - 1.5) / 1.6))
      if (c.t > 3.1) {
        c.intro = false
        c.goal = c.seam = rest
      }
    }
  }
  const take = () => {
    q.current.intro = false
    art.current.removeAttribute('data-plan')
  }

  useLoop(stage, (dt) => {
    const c = q.current
    if (!paused) {
      c.time += dt
      run()
    }
    const before = c.seam
    if (c.intro) arrive(dt)
    else if (c.seam !== c.goal) {
      c.seam += (c.goal - c.seam) * (c.reduced ? 1 : 1 - Math.exp(-dt * (c.drag ? 30 : 7)))
      if (Math.abs(c.goal - c.seam) < 0.0008) c.seam = c.goal
    }
    if (before !== c.seam) paint()
  })

  const go = (v) => {
    take()
    q.current.goal = v
  }
  const drag = dragOn(stage, rtl, go, q)

  return (
    <section className={s.hero} id="top">
      <h1 className={s.greeting} style={{ '--em': title.width, '--rows': title.lines.length }}>
        <span className={s.hello}>{words.hello} </span>
        <span className={s.name}>
          {title.lines.map((l, i) => (
            <span key={i}>{l}</span>
          ))}
        </span>
      </h1>

      <div className={s.intro}>
        {(label || where) && (
          <p className={s.label}>
            {label}
            {label && where && <br />}
            {where && <span className={s.quiet}>{where}</span>}
          </p>
        )}
        {lead && !m.show.about && <p>{lead}</p>}
      </div>

      <div ref={stage} className={s.stage} data-ready={ready || undefined} data-checked={verb === 2 || undefined} {...drag}>
        <div
          ref={art}
          className={s.machine}
          role="img"
          aria-label={words.picture}
        >
          <Picture parts={PARTS.disc} view={BOX} swell />
          <svg viewBox={BOX} className={s.draft} aria-hidden="true">
            <g ref={turnA} transform={`translate(${WHEEL.x + 8} ${WHEEL.y - 5}) rotate(${wheelTurn(START)})`}>
              <Spokes draft />
            </g>
          </svg>
          <svg viewBox={BOX} className={s.built} aria-hidden="true">
            <g ref={turnB} transform={`translate(${WHEEL.x + 8} ${WHEEL.y - 5}) rotate(${wheelTurn(START)})`}>
              <Spokes />
            </g>
          </svg>
          <Picture parts={PARTS.back} view={BOX} swell />
          <svg viewBox={BOX} className={s.marbles} aria-hidden="true">
            <g ref={balls}>
              {first.map((b, i) => (
                <g key={i} transform={at(b)}>
                  <circle r={BALL} className={s.marble} />
                  <path d="M-9.5 0Q0 -7 9.5 0Q0 7 -9.5 0z" transform={`rotate(${b[2]})`} className={s.eye} />
                  <path d={`M11.3 -11.3A16 16 0 0 1 -11.3 11.3A21 21 0 0 0 11.3 -11.3z`} className={s.shade} />
                </g>
              ))}
            </g>
          </svg>
          <Picture parts={PARTS.front} view={BOX} swell />
          <svg viewBox={BOX} className={s.checks} aria-hidden="true">
            {CHECKS.map(([x, y], i) => (
              <g key={i} transform={at([x, y])}>
                <g style={{ '--d': `${i * 0.12}s` }}>
                  <circle r="21" />
                  <path d="M-9 1l6 6 12 -13" />
                </g>
              </g>
            ))}
          </svg>
        </div>
        <Seam line={line} label={words.seam} rtl={rtl} onDrag={drag} onStep={(by) => go(stepped(q.current.goal, by))} />
      </div>

      <div className={s.after}>
        <p className={s.phrase} dir="auto">
          {words.how} <Verbs words={words.verbs} index={verb} />
        </p>
        <div className={s.controls} data-ready={ready || undefined}>
          {[0, rest, 1].map((v, i) => (
            <button key={i} type="button" aria-pressed={verb === i} onClick={() => go(q.current.reduced && i === 1 ? 0.5 : v)}>
              {words.verbs[i]}
            </button>
          ))}
          <button type="button" className={s.pause} onClick={() => setPaused((p) => !p)}>
            <svg viewBox="0 0 12 12" width="12" height="12" aria-hidden="true">
              <path d={paused ? 'M2 0l10 6-10 6z' : 'M1 0h3.4v12H1zM7.6 0H11v12H7.6z'} />
            </svg>
            {paused ? words.play : words.pause}
          </button>
        </div>
      </div>
    </section>
  )
}
