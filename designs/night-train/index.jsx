import { useEffect, useMemo, useState } from 'react'
import { fonts } from './fonts'
import { makeModel, paint } from './model'
import { makeCountry } from './country'
import Country, { Backdrop, LAMPS, Lens } from './Country'
import { FURNITURE } from './Furniture'
import { Reflection, Tea, Ticket } from './Cabin'
import { useJourney } from './useJourney'
import s from './night-train.module.css'

const Station = ({ stop, live }) => {
  const Notices = FURNITURE[stop.kind]
  return (
    <section id={stop.id} className={s.station} data-station="" data-kind={stop.kind} aria-labelledby={`${stop.id}-sign`}>
      {live && <Backdrop kind={stop.kind} />}
      <div className={s.nameboard}>
        <h2 id={`${stop.id}-sign`}>{stop.title}</h2>
        {live && (
          <svg className={s.starter} viewBox="-3 -5 6 10" aria-hidden="true" focusable="false">
            <Lens x={0} y={0} />
          </svg>
        )}
      </div>
      <div className={s.notices}>
        <Notices {...stop} />
      </div>
    </section>
  )
}

export default function NightTrain({ resume, settings }) {
  const { ticket, stops, rtl } = useMemo(() => makeModel(resume, settings), [resume, settings])
  const land = useMemo(() => makeCountry(stops.map((x) => x.kind)), [stops])
  const { root, live, at, go } = useJourney(stops.length, rtl)
  const [open, setOpen] = useState(false)

  useEffect(() => {
    const before = document.body.style.background
    document.body.style.background = '#1c120f'
    return () => {
      document.body.style.background = before
    }
  }, [])

  const pick = (e, i) => {
    if (!live || e.metaKey || e.ctrlKey || e.shiftKey) return
    e.preventDefault()
    setOpen(false)
    window.history.replaceState(window.history.state, '', `#${stops[i].id}`)
    go(i)
  }

  return (
    <div
      ref={root}
      className={`${fonts} ${s.root}`}
      dir={rtl ? 'rtl' : undefined}
      style={paint(settings?.colors)}
      data-live={live || undefined}
      onKeyDown={(e) => e.key === 'Escape' && setOpen(false)}
    >
      <div className={s.track} data-track="">
        <div className={s.stage} data-stage="">
          <div className={s.wall} aria-hidden="true" />
          <Ticket ticket={ticket} live={live} />

          {stops.length > 0 && (
            <nav className={s.line} aria-label="Stops" data-open={open || undefined}>
              <button type="button" aria-expanded={open} aria-controls="nt-stops" onClick={() => setOpen(!open)}>
                <span>{at < 0 ? 'Stops' : stops[at].title}</span>
                <i aria-hidden="true" />
              </button>
              <ol id="nt-stops">
                {stops.map((x, i) => (
                  <li key={x.id} data-stop="">
                    <a href={`#${x.id}`} aria-current={i === at ? 'location' : undefined} onClick={(e) => pick(e, i)}>
                      {x.title}
                    </a>
                  </li>
                ))}
              </ol>
              <span className={s.mark} data-mark="" aria-hidden="true" />
            </nav>
          )}

          <main className={s.glass} data-glass="">
            {live && (
              <div className={s.country} aria-hidden="true">
                <Country land={land} />
              </div>
            )}
            {live && <Reflection />}
            {stops.map((x) => (
              <Station key={x.id} stop={x} live={live} />
            ))}
            <div className={s.pane} aria-hidden="true" />
          </main>
          <div className={s.frame} aria-hidden="true" />
          {live && stops.length > 0 && (
            <p className={s.cue} aria-hidden="true">
              Scroll to travel
            </p>
          )}

          <div className={s.table} data-table="" aria-hidden="true" />
          {live && <Tea />}
          {live && (
            <div className={s.pools} aria-hidden="true">
              {stops.map((x) => (
                <div key={x.id} data-pool="">
                  {(x.kind === 'education' ? LAMPS.halt : [...LAMPS.canopy, ...LAMPS.posts]).map((n) => (
                    <i key={n} style={{ '--x': n }} />
                  ))}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
