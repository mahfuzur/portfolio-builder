// The clipboard on the bench: a docket for each job, newest on top. A sheet is turned by dragging it up over
// the clip, or with the two buttons under it.
import { useEffect, useRef, useState } from 'react'
import s from './bench.module.css'

const FAR = 104 // degrees at which a sheet is out of sight behind the clip

// a link where the résumé gives one, plain words where it does not
export const Linked = ({ href, children }) => (href ? <a href={href}>{children}</a> : children)

export function Points({ body }) {
  const out = []
  for (const [i, b] of body.entries()) {
    if (!b.point) out.push(<p key={i}>{b.text}</p>)
    else if (!body[i - 1]?.point) {
      const run = body.slice(i).findIndex((x) => !x.point)
      out.push(
        <ul key={i}>
          {body.slice(i, run < 0 ? undefined : i + run).map((x, k) => (
            <li key={k}>{x.text}</li>
          ))}
        </ul>,
      )
    }
  }
  return out
}

export default function Clipboard({ jobs, at, setAt, still, onRead }) {
  const [turning, setTurning] = useState(null) // the sheet in the air: the one being turned away, or brought back
  const sheets = useRef([])
  const move = useRef({ raf: 0, drag: null, angle: 0 })
  const many = jobs.length > 1

  const lay = (i, a) => {
    move.current.angle = a
    const el = sheets.current[i]
    if (!el) return
    el.style.transform = a ? `rotateX(${a.toFixed(2)}deg)` : ''
    el.style.setProperty('--dim', (Math.min(1, a / 90) * 0.4).toFixed(3))
  }
  // a sheet falls to one side or the other on a loose spring
  const swing = (i, from, to, then) => {
    const m = move.current
    cancelAnimationFrame(m.raf)
    let [a, v, last] = [from, m.speed || 0, performance.now()]
    m.speed = 0
    const go = (now) => {
      const dt = Math.min(0.03, (now - last) / 1000)
      last = now
      for (let k = 0; k < 4; k++) {
        v += ((to - a) * 130 - v * 17) * (dt / 4)
        a += v * (dt / 4)
        if (a < 0) [a, v] = [0, -v * 0.3]
      }
      const over = to > 0 ? a >= to - 6 : Math.abs(a) < 0.4 && Math.abs(v) < 6
      lay(i, over ? 0 : a)
      if (over) then()
      else m.raf = requestAnimationFrame(go)
    }
    m.raf = requestAnimationFrame(go)
  }
  const finish = () => setTurning(null)
  const next = (from = 0) => {
    if (at >= jobs.length - 1) return
    if (still) return setAt(at + 1)
    setTurning(at)
    swing(at, from, FAR, () => {
      setAt(at + 1)
      finish()
    })
  }
  const back = () => {
    if (at <= 0) return
    setAt(at - 1)
    if (still) return
    setTurning(at - 1)
    lay(at - 1, FAR - 8)
    swing(at - 1, FAR - 8, 0, finish)
  }
  const busy = turning !== null && !move.current.drag

  useEffect(() => {
    const m = move.current
    return () => cancelAnimationFrame(m.raf)
  }, [])

  const down = (e) => {
    if (!many || busy || e.button !== 0 || e.target.closest('button, a')) return
    // on a touch screen only the foot of the sheet turns it, so that a swipe elsewhere still scrolls the page
    if (e.pointerType !== 'mouse' && !e.target.closest('[data-foot]')) return
    move.current.drag = { y: e.clientY, tall: e.currentTarget.offsetHeight, on: false, last: e.clientY, t: performance.now() }
  }
  const drag = (e) => {
    const d = move.current.drag
    if (!d) return
    const up = d.y - e.clientY
    if (!d.on) {
      if (up < 6) return
      d.on = true
      e.currentTarget.setPointerCapture(e.pointerId)
      setTurning(at)
    }
    const now = performance.now()
    move.current.speed = ((d.last - e.clientY) / d.tall) * 110 * (1000 / Math.max(8, now - d.t))
    d.last = e.clientY
    d.t = now
    // the last sheet only lifts a little: there is nothing under it
    const a = Math.max(0, (up / d.tall) * 110)
    lay(at, at === jobs.length - 1 ? 22 * (1 - Math.exp(-a / 30)) : Math.min(FAR - 8, a))
  }
  const up = () => {
    const d = move.current.drag
    move.current.drag = null
    if (!d?.on) return
    const { angle, speed } = move.current
    if (at < jobs.length - 1 && (angle > 38 || speed > 260)) {
      if (still) {
        lay(at, 0)
        finish()
        setAt(at + 1)
      } else next(angle)
    } else if (still) {
      lay(at, 0)
      finish()
    } else swing(at, angle, 0, finish)
  }

  return (
    <div className={s.clipboard} data-body="clip" data-many={many ? '' : undefined}>
      <span className={s.clip} data-grip="" aria-hidden="true">
        <i />
      </span>
      <div className={s.pad} onPointerDown={down} onPointerMove={drag} onPointerUp={up} onPointerCancel={up}>
        {jobs.map((j, i) => (
          <article key={j.id} ref={(el) => void (sheets.current[i] = el)} className={s.sheet} hidden={false} inert={i !== at} data-at={i === at ? '' : undefined} data-under={turning === i - 1 && turning === at ? '' : undefined} data-turning={turning === i ? '' : undefined}>
            <p className={s.docket}>
              <span>{many ? `Job ${i + 1} of ${jobs.length}` : 'Job'}</span>
              <bdi dir="ltr">{j.when}</bdi>
            </p>
            <h3 dir="auto">
              <Linked href={!j.where && j.url}>{j.title}</Linked>
            </h3>
            {j.where && (
              <p className={s.where} dir="auto">
                <Linked href={j.url}>{j.where}</Linked>
              </p>
            )}
            <div className={s.written} dir="auto">
              <Points body={j.short} />
              {j.more && (
                <button type="button" className={s.more} onClick={() => onRead(i)}>
                  Read the rest
                </button>
              )}
            </div>
            {many && <span className={s.foot} data-foot="" aria-hidden="true" />}
          </article>
        ))}
      </div>
      {many && (
        <div className={s.turn}>
          <button type="button" onClick={back} disabled={at === 0} aria-label="Previous job">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M15 5l-7 7 7 7" />
            </svg>
          </button>
          <button type="button" className={s.all} onClick={() => onRead(at)}>
            All {jobs.length} jobs
          </button>
          <button type="button" onClick={() => next()} disabled={at === jobs.length - 1} aria-label="Next job">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M9 5l7 7-7 7" />
            </svg>
          </button>
        </div>
      )}
    </div>
  )
}
