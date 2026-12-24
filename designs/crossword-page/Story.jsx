import { Fragment, useEffect, useRef, useState } from 'react'
import { plainUrl } from '../../lib/format'
import s from './crossword.module.css'

const PACE = 40 // characters a second

export const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

// The story behind an answer. The whole text is in the page from the start and keeps its space, so
// nothing below it shifts; typing only uncovers it. It waits until it is in view, and a click finishes it.
//   run: may it start?   within: milliseconds it must take, for the opening   now: no typing
export default function Story({ story, run, within = 0, now, next, onNext, headingRef }) {
  const parts = [story.title, story.meta, ...story.text].filter(Boolean)
  const total = parts.reduce((n, t) => n + t.length, 0)
  const [n, setN] = useState(0)
  const [seen, setSeen] = useState(false)
  const box = useRef(null)
  const from = useRef(0)
  const all = now || n >= total

  useEffect(() => {
    if (!run || all) return
    if (calm() || typeof IntersectionObserver === 'undefined') {
      setN(Infinity)
      return
    }
    const io = new IntersectionObserver(([e]) => setSeen(e.isIntersecting), { threshold: 0 })
    io.observe(box.current)
    return () => io.disconnect()
  }, [run, all])

  useEffect(() => {
    if (!run || !seen || all) return
    const pace = within ? total / (within / 1000) : PACE
    const already = from.current
    const start = performance.now()
    let frame = requestAnimationFrame(function step(t) {
      const k = already + Math.max(0, ((t - start) / 1000) * pace)
      from.current = k
      setN(Math.floor(k))
      if (k < total) frame = requestAnimationFrame(step)
    })
    return () => cancelAnimationFrame(frame)
  }, [run, seen, all, total, within])

  let at = 0
  const typed = (text) => {
    const k = all ? text.length : Math.min(Math.max(n - at, 0), text.length)
    at += text.length
    if (k >= text.length) return text
    return (
      <>
        {text.slice(0, k)}
        <span className={s.unprinted} data-xw-unprinted="">
          {text.slice(k)}
        </span>
      </>
    )
  }

  return (
    <div ref={box} className={s.story} onClick={() => !all && setN(Infinity)}>
      <h3 ref={headingRef} tabIndex={-1} dir="auto">
        {typed(story.title)}
      </h3>
      {story.meta && (
        <p className={s.meta} dir="auto">
          {typed(story.meta)}
        </p>
      )}
      {story.text.map((t, i) => (
        <p key={i} dir="auto">
          {typed(t)}
        </p>
      ))}
      {story.more.length > 0 && (
        <details className={s.more}>
          <summary>Read on</summary>
          {story.more.map((t, i) => (
            <p key={i} dir="auto">
              {t}
            </p>
          ))}
        </details>
      )}
      {(story.link || next?.length > 0) && (
        <p className={all ? s.after : `${s.after} ${s.unprinted}`} data-xw-unprinted={all ? undefined : ''}>
          {story.link && (
            <a href={story.link} dir="ltr">
              {plainUrl(story.link)}
            </a>
          )}
          {next?.length > 0 && (
            <span dir="ltr">
              Gives a letter to{' '}
              {next.map((e, i) => (
                <Fragment key={e.id}>
                  {i > 0 && (i === next.length - 1 ? ' and ' : ', ')}
                  <button type="button" onClick={() => onNext(e.id)}>
                    {e.label}
                  </button>
                </Fragment>
              ))}
            </span>
          )}
        </p>
      )}
    </div>
  )
}
