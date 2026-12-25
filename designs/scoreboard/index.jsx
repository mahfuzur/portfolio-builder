// Scoreboard: a board of amber dots at the edge of a ground at dusk. Every job is a season on its own tin plate;
// hang a plate and the drums roll to that season's years while the panels beside them change.
import { useEffect, useMemo, useRef, useState } from 'react'
import { fonts } from './fonts'
import Lit from './Lit'
import { model, nameSizes } from './model'
import Panels from './Panels'
import Scene, { Lamps } from './Scene'
import s from './scoreboard.module.css'

const MANY = 6 // seasons on the row before the plate with the full table joins it
const PASS = 480 // milliseconds the front of dots takes to cross a panel; the same number is in the stylesheet

// without scripts no plate can be hung, so every season is printed, one below the other
const NO_SCRIPTS = `.${s.rail}{display:none!important}.${s.board},.${s.root}{height:auto!important;max-height:none!important}.${s.frame}::before{inset:0!important}.${s.stage}{display:block!important;overflow:visible!important}.${s.panels}{display:grid!important;position:static!important;height:auto!important;margin-bottom:28px}.${s.frame}{padding-bottom:14px!important}`

const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

export default function Scoreboard({ resume, settings }) {
  const m = useMemo(() => model(resume, settings), [resume, settings])
  const [at, setAt] = useState({ now: m.open, before: -1, first: true })
  const memory = useRef({})
  const root = useRef(null)
  const row = useRef(null)
  const stage = useRef(null)
  const table = useRef(null)
  const goTo = useRef(null)

  const hang = (i) => setAt((a) => (a.now === i ? a : { now: i, before: calm() ? -1 : a.now }))

  // the panels that were up stay until the dots have passed over them
  useEffect(() => {
    if (at.before < 0) return
    const id = setTimeout(() => setAt((a) => ({ ...a, before: -1 })), PASS + 60)
    return () => clearTimeout(id)
  }, [at])

  // keep the hung plate in the middle of its row, and the figures in sight when the page itself scrolls
  const shown = useRef(false)
  useEffect(() => {
    const first = !shown.current
    shown.current = true
    const behavior = first || calm() ? 'auto' : 'smooth'
    const plate = row.current?.children[at.now]
    if (plate) {
      const a = row.current.getBoundingClientRect()
      const b = plate.getBoundingClientRect()
      row.current.scrollBy({ left: b.left + b.width / 2 - a.left - a.width / 2, behavior })
    }
    if (first) return
    if (goTo.current) {
      const card = document.getElementById(goTo.current)
      goTo.current = null
      card?.focus({ preventScroll: true })
      card?.scrollIntoView({ block: 'start', behavior: 'auto' })
      return
    }
    const top = stage.current.getBoundingClientRect().top
    if (top < 0) window.scrollBy({ top: top - 12, behavior: 'auto' })
  }, [at.now])

  useEffect(() => {
    const before = document.body.style.background
    document.body.style.background = '#1d2629'
    return () => {
      document.body.style.background = before
    }
  }, [])

  const onKey = (e) => {
    const n = m.tabs.length
    const fwd = m.rtl ? 'ArrowLeft' : 'ArrowRight'
    const back = m.rtl ? 'ArrowRight' : 'ArrowLeft'
    const to = { [fwd]: (at.now + 1) % n, [back]: (at.now + n - 1) % n, Home: 0, End: n - 1 }[e.key]
    if (to === undefined) return
    e.preventDefault()
    hang(to)
    row.current.children[to].focus({ preventScroll: true })
  }

  const cups = m.tabs.findIndex((t) => t.kind === 'cup-runs')
  const onFixture =
    cups < 0
      ? null
      : (n) => {
          goTo.current = `fixture-${n}`
          hang(cups)
        }
  const squad = m.tabs.findIndex((t) => t.kind === 'squad')
  const small = m.tabs.length > 0 && m.tabs.every((t) => t.kind === 'season' && !t.summary.length && !t.points.length && !t.longRole && !t.notes?.length)

  return (
    <div ref={root} className={`${s.root} ${fonts}`} dir={m.rtl ? 'rtl' : 'ltr'} style={{ ...m.colors, ...nameSizes(m.name) }} data-small={small || !m.tabs.length || undefined}>
      <noscript>
        <style dangerouslySetInnerHTML={{ __html: NO_SCRIPTS }} />
      </noscript>
      <Scene />
      <main className={s.board}>
        <div className={s.crown}>
          <Lamps />
          {m.crest.length > 0 && (
            <p className={s.crest} dir="auto">
              {m.crest.map((c, i) => (
                <span key={i}>{c}</span>
              ))}
            </p>
          )}
        </div>
        <div className={s.frame} data-bare={!m.tabs.length || undefined}>
          <header className={s.top}>
            <div className={s.field}>
              <Lit as="h1" text={m.name} className={s.name} />
              {m.message && <Lit as="p" text={m.message} className={s.message} data-long={m.message.length > 170 ? 'very' : m.message.length > 90 ? 'quite' : undefined} />}
            </div>
          </header>

          {m.tabs.length > 0 && (
            <>
              <div className={s.rail}>
                {m.seasons.length > MANY && (
                  <button type="button" className={s.all} onClick={() => table.current.showModal()}>
                    All seasons
                  </button>
                )}
                <div className={s.row} role="tablist" aria-label="Seasons and other plates" ref={row} onKeyDown={onKey}>
                  {m.tabs.map((t, i) => (
                    <button
                      key={t.id}
                      type="button"
                      role="tab"
                      id={`tab-${t.id}`}
                      aria-controls={`panel-${t.id}`}
                      aria-selected={i === at.now}
                      tabIndex={i === at.now ? 0 : -1}
                      className={s.tab}
                      data-kind={t.kind === 'season' ? 'season' : 'part'}
                      onClick={() => hang(i)}
                    >
                      <span className={s.plate}>
                        {t.plate && <b>{t.plate}</b>}
                        <span dir="auto">{t.name}</span>
                      </span>
                    </button>
                  ))}
                </div>
              </div>
              <div className={s.stage} ref={stage} data-first={at.first || undefined}>
                {m.tabs.map((t, i) => (
                  <Panels
                    key={t.id}
                    t={t.kind === 'squad' ? { ...t, lines: m.skills } : t}
                    skills={m.skills}
                    state={i === at.now ? 'live' : i === at.before ? 'leaving' : 'off'}
                    memory={memory}
                    onFixture={onFixture}
                    onSquad={() => hang(squad)}
                    onCups={() => hang(cups)}
                  />
                ))}
              </div>
            </>
          )}
        </div>
      </main>

      {m.seasons.length > MANY && (
        <dialog ref={table} className={s.table} aria-label="All seasons" onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}>
          <div>
            <header>
              <h2>All seasons</h2>
              <button type="button" onClick={() => table.current.close()}>
                Close
              </button>
            </header>
            <table>
              <thead>
                <tr>
                  <th scope="col">Years</th>
                  <th scope="col">Club</th>
                  <th scope="col">Position</th>
                </tr>
              </thead>
              <tbody>
                {m.seasons.map((t, i) => (
                  <tr key={t.id} aria-current={i === at.now || undefined}>
                    <td>{t.period}</td>
                    <th scope="row">
                      <button
                        type="button"
                        onClick={() => {
                          table.current.close()
                          hang(i)
                          row.current.children[i].focus({ preventScroll: true })
                        }}
                      >
                        {t.name}
                      </button>
                    </th>
                    <td>{t.position}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </dialog>
      )}
    </div>
  )
}
