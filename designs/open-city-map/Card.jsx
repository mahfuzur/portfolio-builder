import { forwardRef, useEffect, useRef, useState } from 'react'
import { PARTS, isLatin } from './story'
import s from './city.module.css'

// one part of a briefing: paragraphs, lists, tags, links and pointers to other pins
export function Lines({ lines, onGo }) {
  return lines.map((l, i) => {
    if (l.p) return <p key={i} dir={l.ltr ? 'ltr' : 'auto'}>{l.p}</p>
    if (l.list) return <ul key={i} className={s.points}>{l.list.map((x, n) => <li key={n} dir="auto">{x}</li>)}</ul>
    if (l.tags) return <ul key={i} className={s.tags}>{l.tags.map((x, n) => <li key={n} dir="auto">{x}</li>)}</ul>
    if (l.links)
      return (
        <ul key={i} className={s.links}>
          {l.links.map((x, n) => (
            <li key={n}>
              <span>{x.label}</span>
              <a href={x.href} dir="auto">{x.text}</a>
            </li>
          ))}
        </ul>
      )
    if (l.refs)
      return (
        <div key={i}>
          <p>Put to use at</p>
          <ul className={s.refs}>
            {l.refs.map((x) => (
              <li key={x.no}>
                {onGo ? (
                  <button type="button" onClick={() => onGo(x)}>
                    <b>{x.no}</b>
                    <span dir="auto">{x.title}</span>
                  </button>
                ) : (
                  <span dir="auto">{x.title}</span>
                )}
              </li>
            ))}
          </ul>
        </div>
      )
    return null
  })
}

// The briefing. `stop` is what is being read; without one, the pin's list of stops is shown.
const Card = forwardRef(function Card({ pin, stop, story, seen, titleRef, late, onGo, onList, onStep, onClose, onOverview }, ref) {
  const body = useRef(null)
  const [long, setLong] = useState(false)
  useEffect(() => {
    const el = body.current
    el.scrollTop = 0
    // mark the headings that wait at an edge while their text is out of sight
    const mark = () =>
      el.querySelectorAll('h3').forEach((h) => {
        const off = h.nextElementSibling.getBoundingClientRect().top - h.getBoundingClientRect().top
        if (Math.abs(off) < 14 || (off < 0 && h.nextElementSibling.getBoundingClientRect().bottom > h.getBoundingClientRect().bottom)) delete h.dataset.away
        else h.dataset.away = off > 0 ? 'down' : 'up'
      })
    const measure = () => {
      setLong(el.scrollHeight > el.clientHeight + 2)
      mark()
    }
    measure()
    const watch = new ResizeObserver(measure)
    watch.observe(el)
    el.addEventListener('scroll', mark, { passive: true })
    return () => {
      watch.disconnect()
      el.removeEventListener('scroll', mark)
    }
  }, [pin, stop])

  const parts = stop ? PARTS.map((name, i) => [name, stop.parts[i]]).filter(([, lines]) => lines.length) : []
  const at = stop ? stop.no : pin.stops[0].no - 1
  const next = story.stops[at]
  const before = stop ? story.stops[stop.no - 2] : null
  const title = stop ? stop.title : pin.title

  return (
    <section ref={ref} className={s.card} data-late={late || undefined} aria-labelledby="briefing-title">
      <header className={s.cardTop}>
        <span className={s.badge} dir="ltr">{stop ? stop.no : pin.label}</span>
        <span className={isLatin(pin.district.name) ? s.caps : undefined}>{pin.district.name}</span>
        <button type="button" className={s.close} onClick={onClose} aria-label="Close the briefing">
          <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 4l12 12M16 4L4 16" /></svg>
        </button>
      </header>
      <div className={s.fresh} key={stop ? stop.no : pin.label}>
        <h2 id="briefing-title" ref={titleRef} tabIndex={-1} dir="auto">{title}</h2>
        {stop && pin.many && (
          <button type="button" className={s.back} onClick={onList}>
            All {pin.stops.length} at this pin
          </button>
        )}
        <div ref={body} className={s.body} style={{ '--n': parts.length }} {...(long && { tabIndex: 0, role: 'group', 'aria-label': 'Briefing, scrolls' })}>
          {stop ? (
            parts.flatMap(([name, lines], i) => [
              <h3 key={name} style={{ '--i': i }}>{name}</h3>,
              <div key={`${name} text`} className={s.part}><Lines lines={lines} onGo={onGo} /></div>,
            ])
          ) : (
            <ol className={s.list}>
              {pin.stops.map((x) => (
                <li key={x.no}>
                  <button type="button" onClick={() => onGo(x)} data-seen={seen.has(x.no) || undefined}>
                    <b>{x.no}</b>
                    <span dir="auto">{x.title}</span>
                    <small dir="ltr">{x.when}</small>
                  </button>
                </li>
              ))}
            </ol>
          )}
        </div>
      </div>
      <footer className={s.cardEnd}>
        <button type="button" className={s.quiet} onClick={() => onStep(-1)} disabled={!before} aria-label="Previous pin">
          <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M12.5 4L6.5 10l6 6" /></svg>
        </button>
        {next ? (
          <button type="button" className={s.next} onClick={() => onStep(1)}>
            <span>Next pin</span>
            <b>{next.no}</b>
          </button>
        ) : (
          <button type="button" className={s.next} onClick={onOverview}>
            <span>See the whole city</span>
          </button>
        )}
      </footer>
    </section>
  )
})
export default Card
