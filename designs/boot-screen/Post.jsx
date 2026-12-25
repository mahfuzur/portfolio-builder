// The power-on self-test: the name, one sentence, and a count of what was found.
import { useEffect, useRef, useState } from 'react'
import { T } from './glyphs'
import s from './boot-screen.module.css'

const OPENING = 900 // the white line opening into a picture
const LINE = 110 // one printed line

export default function Post({ m, wait, onStart }) {
  const [left, setLeft] = useState(null)
  const [tick, setTick] = useState(0)
  const startRef = useRef(onStart)
  useEffect(() => {
    startRef.current = onStart
  })

  const years = m.years
  const span = years ? years.to - years.from : 0
  const lines = 5 + m.checks.length + (years ? 1 : 0)
  const done = OPENING + lines * LINE + 500

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setTick(1)
      return
    }
    // the years run up like a memory count
    const began = performance.now()
    const from = OPENING + 4 * LINE
    const counting = setInterval(() => {
      const t = Math.min(1, Math.max(0, (performance.now() - began - from) / 1100))
      setTick(t)
      if (t === 1) clearInterval(counting)
    }, 50)
    let seconds = wait
    let countdown
    const settled = setTimeout(() => {
      if (!wait) return
      setLeft(seconds)
      countdown = setInterval(() => {
        if (document.hidden) return
        seconds -= 1
        if (seconds > 0) setLeft(seconds)
        else {
          clearInterval(countdown)
          startRef.current(false)
        }
      }, 1000)
    }, done)
    return () => {
      clearInterval(counting)
      clearInterval(countdown)
      clearTimeout(settled)
    }
  }, [wait, done])

  let n = 0
  const print = () => ({ '--n': n++ })
  return (
    <div className={s.post}>
      <h1 className={s.big} style={{ ...print(), '--wide': m.size.wide, '--narrow': m.size.narrow }} dir="auto">
        <T>{m.name}</T>
      </h1>
      {(m.label || m.where) && (
        <p className={s.print} style={print()} dir="auto">
          <span className={s.role}>
            <T>{m.label || m.where}</T>
          </span>
          {m.label && m.where && (
            <span className={s.town}>
              <T>{m.where}</T>
            </span>
          )}
        </p>
      )}
      {m.line && (
        <p className={`${s.print} ${s.words}`} style={print()} dir="auto">
          <T>{m.line}</T>
        </p>
      )}
      <dl className={s.checks}>
        {years && (
          <div className={s.print} style={print()}>
            <dt>Years</dt>
            <dd>
              <bdi>
                {years.from}–{tick < 1 || !years.current ? years.from + Math.round(span * tick) : 'now'}
              </bdi>
            </dd>
          </div>
        )}
        {m.checks.map((c) => (
          <div key={c.label} className={s.print} style={print()}>
            <dt>{c.label}</dt>
            <dd>
              <bdi>{c.found}</bdi>
            </dd>
          </div>
        ))}
      </dl>
      <div className={`${s.print} ${s.prompt}`} style={print()}>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation()
            onStart(e.detail === 0)
          }}
        >
          Press any key to enter setup
          <span className={s.cursor} aria-hidden="true" />
        </button>
        <p aria-hidden="true">{left === null ? '' : `Opens by itself in ${left}`}</p>
      </div>
    </div>
  )
}
