import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { buildModel, counted } from './model'
import { buildWood, palette } from './wood'
import { startDisc } from './engine'
import { BarkBody, Contact, Count, LooseBody, YearBody } from './Record'
import { Still } from './Still'
import { fontVars } from './fonts'
import s from './tree-rings.module.css'

const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i
const COLORS = { bench: '#f3ede2', heartwood: '#9c6b43', sapwood: '#dcb98a', lines: '#6a4528', bark: '#3b2a20', pencil: '#2f5d8a' }
const LEVELS = ['', 'Whole disc', 'Single years', 'One ring']
const PLAIN = ['', 'Whole disc', 'Closer', 'Closest'] // when there are no rings to count
const useBrowserLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect
const still = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

// Marks the page before it is first painted, so that the written list does not flash up on its way to becoming the
// disc. If the disc has not arrived after six seconds the list is shown after all.
const MARK = `(function(r){r.setAttribute('data-live','');setTimeout(function(){if(!r.hasAttribute('data-ready'))r.removeAttribute('data-live')},6000)})(document.currentScript.parentElement)`

// The page is built in one year and may be read in the next: it starts from the year it was built, which it
// carries, and turns to the visitor's own year as soon as it is awake.
const thisYear = () => (typeof document !== 'undefined' && +document.querySelector('[data-tree-year]')?.dataset.treeYear) || new Date().getFullYear()

const Chevron = ({ to }) => (
  <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true" data-to={to}>
    <path d="M12.5 4.5 7 10l5.5 5.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
)

export default function TreeRings({ resume, settings }) {
  const [now, setNow] = useState(thisYear)
  const m = useMemo(() => buildModel(resume, settings, now), [resume, settings, now])
  const w = useMemo(() => buildWood(m), [m])
  const colors = useMemo(() => Object.fromEntries(Object.entries(COLORS).map(([k, v]) => [k, HEX.test(settings?.colors?.[k] || '') ? settings.colors[k] : v])), [settings])
  const c = useMemo(() => palette(colors), [colors])
  const [ready, setReady] = useState(false)
  const [level, setLevel] = useState(1)
  const [at, setAt] = useState(null) // { ring, project } the card that is open
  const [loose, setLoose] = useState(false)
  const [turned, setTurned] = useState(false)
  const [list, setList] = useState(false)
  const root = useRef(null)
  const stage = useRef(null)
  const canvas = useRef(null)
  const tag = useRef(null)
  const card = useRef(null)
  const cardHead = useRef(null)
  const looseHead = useRef(null)
  const listHead = useRef(null)
  const listButton = useRef(null)
  const opener = useRef(null)
  const wantFocus = useRef(false)
  const disc = useRef(null)
  const n = m.years.length

  useEffect(() => setNow(new Date().getFullYear()), [])
  useEffect(() => {
    const before = document.body.style.background
    document.body.style.background = colors.bench
    return () => {
      document.body.style.background = before
    }
  }, [colors.bench])

  // The page arrives as a written list. With a canvas and its letters here, it becomes the disc.
  useEffect(() => {
    let gone = false
    const el = root.current
    if (!document.createElement('canvas').getContext?.('2d') || typeof Path2D === 'undefined') {
      el.removeAttribute('data-live')
      return
    }
    el.setAttribute('data-live', '')
    const style = getComputedStyle(el)
    const sans = style.getPropertyValue('--tr-jost').trim()
    const serif = style.getPropertyValue('--tr-crimson').trim()
    const letters = [document.fonts.load(`500 14px ${sans}`), document.fonts.load(`20px ${serif}`)]
    Promise.race([Promise.allSettled(letters), new Promise((r) => setTimeout(r, 2500))]).then(() => !gone && setReady(true))
    return () => {
      gone = true
      el.removeAttribute('data-live')
      el.removeAttribute('data-ready')
    }
  }, [])

  useEffect(() => {
    if (!ready) return
    const el = root.current
    const style = getComputedStyle(el)
    try {
      disc.current = startDisc({
        root: el,
        stage: stage.current,
        canvas: canvas.current,
        tag: tag.current,
        card,
        m,
        w,
        c,
        faces: { sans: `${style.getPropertyValue('--tr-jost').trim()}, sans-serif` },
        reduced: still(),
        grow: settings?.grow !== false,
        on: {
          level: setLevel,
          grown: () => el.setAttribute('data-grown', ''),
          pick: (p) => {
            setAt(p)
            if (p) setLoose(false)
          },
        },
      })
    } catch (e) {
      // the list says everything the disc does
      console.warn('The disc could not be drawn, so the list is shown instead.', e)
      el.removeAttribute('data-live')
      return
    }
    el.setAttribute('data-ready', '')
    let timer = 0
    const size = () => `${stage.current.clientWidth}x${stage.current.clientHeight}`
    let was = size()
    const watch = new ResizeObserver(() => {
      if (size() === was) return
      was = size()
      clearTimeout(timer)
      timer = setTimeout(() => disc.current?.resize(), 80)
    })
    watch.observe(stage.current)
    return () => {
      clearTimeout(timer)
      watch.disconnect()
      disc.current?.stop()
      disc.current = null
      el.removeAttribute('data-ready')
      el.removeAttribute('data-grown')
    }
  }, [ready, m, w, c, settings])

  // a card widens out of its ring
  const ring = at?.ring ?? null
  const was = useRef(null)
  useBrowserLayoutEffect(() => {
    const el = card.current
    if (el && ring !== null) {
      el.querySelector('[data-scroll]').scrollTop = 0
      disc.current?.wake()
      if (!still() && el.animate) {
        const sheet = getComputedStyle(el).getPropertyValue('--sheet').trim()
        if (was.current === null) el.animate(sheet ? [{ transform: 'translateY(100%)' }, { transform: 'none' }] : [{ transform: 'scaleX(.04)', opacity: 0.2 }, { transform: 'none', opacity: 1 }], { duration: 420, easing: 'cubic-bezier(.2,.7,.2,1)' })
        else el.firstElementChild.animate([{ opacity: 0.25 }, { opacity: 1 }], { duration: 220 })
      }
    }
    was.current = ring
  }, [ring])
  useEffect(() => {
    if (at && wantFocus.current) cardHead.current?.focus({ preventScroll: true })
    wantFocus.current = false
    if (at?.project) card.current?.querySelector('[data-chosen]')?.scrollIntoView({ block: 'nearest' })
  }, [at])

  const open = useCallback((i, focus) => {
    wantFocus.current = Boolean(focus)
    if (focus) opener.current = document.activeElement
    disc.current?.pick(i)
  }, [])
  const goYear = useCallback((y) => open(y - m.years[0].year, true), [open, m])
  // the slip that opened a card is only there again once the disc has moved back out
  const giveBack = () => {
    const el = opener.current
    opener.current = null
    stage.current?.focus({ preventScroll: true })
    if (el?.isConnected && el !== stage.current) setTimeout(() => document.activeElement === stage.current && el.focus({ preventScroll: true }), 720)
  }
  const shut = useCallback(() => {
    const inside = card.current?.contains(document.activeElement)
    if (loose) setLoose(false)
    else disc.current?.close()
    if (inside) giveBack()
  }, [loose])
  const openLoose = () => {
    opener.current = document.activeElement
    disc.current?.drop()
    setLoose(true)
  }
  useEffect(() => {
    if (loose) looseHead.current?.focus({ preventScroll: true })
  }, [loose])
  const openList = () => setList(true)
  const shutList = useCallback(() => {
    setList(false)
    requestAnimationFrame(() => listButton.current?.focus({ preventScroll: true }))
  }, [])
  useEffect(() => {
    if (list) listHead.current?.focus({ preventScroll: true })
  }, [list])

  // arrows step from ring to ring, plus and minus change the scale, Escape steps back
  useEffect(() => {
    if (!ready) return
    const key = (e) => {
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey) return
      if (list) {
        if (e.key === 'Escape') shutList()
        return
      }
      const reading = e.target.closest?.('[data-scroll]')
      const out = m.rtl ? 'ArrowLeft' : 'ArrowRight'
      const by = { [out]: 1, [m.rtl ? 'ArrowRight' : 'ArrowLeft']: -1, ...(reading ? {} : { ArrowUp: 1, ArrowDown: -1 }) }[e.key]
      if (by) disc.current?.step(by)
      else if (e.key === '+' || e.key === '=') disc.current?.zoom(1)
      else if (e.key === '-' || e.key === '_') disc.current?.zoom(-1)
      else if (e.key === 'Home' && !reading) disc.current?.step(-1e4)
      else if (e.key === 'End' && !reading) disc.current?.step(1e4)
      else if (e.key === 'Escape') {
        if (loose || ring !== null) shut()
        else if (turned) setTurned(false)
        else disc.current?.zoom(-2)
      } else return
      e.preventDefault()
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [ready, list, loose, ring, turned, m, shut, shutList])

  const last = m.hasBark ? n : n - 1
  const y = ring !== null && ring < n ? m.years[ring] : null
  const nameOf = (i) => (i >= n ? 'Bark' : m.years[i].year)
  const style = { '--bench': colors.bench, '--heart': colors.heartwood, '--sap': colors.sapwood, '--line': colors.lines, '--bark': colors.bark, '--pencil': colors.pencil }
  const names = m.loose ? [...m.loose.jobs.map((e) => [e.title, e.sub].filter(Boolean).join(', ')), ...m.loose.projects.map((e) => e.title), ...m.loose.studies.map((e) => e.title), ...m.loose.skills.map((k) => k.name)] : []

  return (
    <div ref={root} className={`${s.root} ${fontVars}`} dir={m.rtl ? 'rtl' : 'ltr'} style={style} data-tree-year={now} suppressHydrationWarning>
      <script dangerouslySetInnerHTML={{ __html: MARK }} />
      <main className={s.main}>
        <div className={s.tags} ref={tag} inert={list}>
          <header className={s.tag} data-turned={turned || undefined}>
            <div className={s.front} inert={ready && turned}>
              <h1 dir="auto">{m.name}</h1>
              {m.sentence && (
                <p className={s.sentence} dir="auto">
                  {m.sentence}
                </p>
              )}
              {m.label && (
                <p className={s.label} dir="auto">
                  {m.label}
                </p>
              )}
              {m.contact.length > 0 && (
                <button type="button" className={s.turn} onClick={() => setTurned(true)}>
                  Contact, on the back
                </button>
              )}
            </div>
            {m.contact.length > 0 && (
              <div className={s.back} inert={ready && !turned}>
                <h2>Contact</h2>
                <Contact list={m.contact} />
                <button type="button" className={s.turn} onClick={() => setTurned(false)}>
                  Turn the tag over
                </button>
              </div>
            )}
            <i className={s.eyelet} data-eyelet aria-hidden="true" />
          </header>
          {n > 0 && (
            <p className={s.tip} aria-hidden="true">
              Tap a ring to read its year.
            </p>
          )}
          {m.loose && (
            <button type="button" className={s.second} onClick={openLoose} aria-expanded={loose}>
              <b>{m.loose.title}</b>
              <span className={s.some} dir="auto">
                {names.length < 3 ? names.join('. ') : counted(m.loose)}
              </span>
              <i className={s.eyelet} data-eyelet aria-hidden="true" />
            </button>
          )}
        </div>

        <figure className={s.figure}>
          <Still m={m} w={w} c={c} />
          <figcaption>
            {n > 0
              ? `Each ring is one year, ${m.years[0].year}${n > 1 ? ` at the centre to ${m.years.at(-1).year} at the bark` : ''}. The brackets on the line are jobs and studies, the ovals projects, the pale rays skills. The years are written out below.`
              : 'This résumé gives no dates, so there are no rings to count.'}
          </figcaption>
        </figure>

        <div
          ref={stage}
          className={s.stage}
          tabIndex={ready ? 0 : -1}
          role="application"
          aria-label={n ? `A cut trunk with ${n} ring${n > 1 ? 's' : ''}, one for each year from ${m.years[0].year} to ${m.years.at(-1).year}. Arrow keys step from ring to ring, plus and minus change the scale. The same years are also written out as a list.` : 'A cut trunk with no rings, because this résumé gives no dates.'}
          inert={list}
        >
          <canvas ref={canvas} className={s.canvas} aria-hidden="true" />
          {m.spans.map((e, i) => (
            <button type="button" key={e.id} className={s.slip} data-slip={i} data-kind={e.kind} onClick={() => open(e.home - m.years[0].year, true)}>
              <b dir="auto">{e.title}</b>
              {e.sub && <span dir="auto">{e.sub}</span>}
              <i>{e.when}</i>
            </button>
          ))}
          {w.knots.map((k, i) => (
            <button
              type="button"
              key={k.id}
              className={s.knot}
              data-knot={i}
              onClick={() => {
                wantFocus.current = true
                opener.current = document.activeElement
                disc.current?.knot(i)
              }}
            >
              <span dir="auto">{k.name}</span>
            </button>
          ))}
          <span className={s.more} data-more aria-hidden="true" />
        </div>

        {ring !== null && (
          <section ref={card} className={s.card} aria-labelledby="tree-ring-card" inert={list}>
            <div className={s.sheet}>
              <header>
                <h2 id="tree-ring-card" ref={cardHead} tabIndex={-1}>
                  {nameOf(ring)}
                </h2>
                <p>{y ? `Ring ${ring + 1} of ${n} from the centre` : 'The outside, today'}</p>
                <button type="button" className={s.shut} onClick={shut} aria-label="Close the card">
                  <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true">
                    <path d="M5 5l10 10M15 5L5 15" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                  </svg>
                </button>
              </header>
              <div className={s.scroll} data-scroll tabIndex={0} role="region" aria-label={`What the ring says: ${nameOf(ring)}`}>
                {y ? <YearBody y={y} H="h3" go={goYear} chosen={at.project} /> : <BarkBody a={m.about} />}
              </div>
              <footer>
                <button type="button" onClick={() => disc.current?.step(-1)} disabled={ring === 0}>
                  <Chevron to="in" />
                  <span>{ring > 0 ? nameOf(ring - 1) : 'Centre'}</span>
                </button>
                <button type="button" onClick={() => disc.current?.step(1)} disabled={ring === last}>
                  <span>{ring < last ? nameOf(ring + 1) : 'Bark'}</span>
                  <Chevron to="out" />
                </button>
              </footer>
            </div>
          </section>
        )}

        {loose && m.loose && (
          <section ref={card} className={`${s.card} ${s.loose}`} aria-labelledby="tree-ring-loose" inert={list}>
            <div className={s.sheet}>
              <header>
                <h2 id="tree-ring-loose" ref={looseHead} tabIndex={-1}>
                  {m.loose.title}
                </h2>
                <p>{counted(m.loose)}</p>
                <button type="button" className={s.shut} onClick={shut} aria-label="Close the card">
                  <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true">
                    <path d="M5 5l10 10M15 5L5 15" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                  </svg>
                </button>
              </header>
              <div className={s.scroll} data-scroll tabIndex={0} role="region" aria-label={m.loose.title}>
                <LooseBody l={m.loose} H="h3" />
              </div>
            </div>
          </section>
        )}

        <div className={s.bar} inert={list}>
          <div className={s.scale} role="group" aria-label="Scale">
            <button type="button" onClick={() => disc.current?.zoom(-1)} disabled={level === 1} aria-label="Further out">
              <svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true">
                <path d="M4 10h12" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
              </svg>
            </button>
            <span aria-live="polite">{(n ? LEVELS : PLAIN)[level]}</span>
            <button type="button" onClick={() => disc.current?.zoom(1)} disabled={level === 3} aria-label="Closer in">
              <svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true">
                <path d="M4 10h12M10 4v12" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
              </svg>
            </button>
          </div>
          <button type="button" className={s.listButton} ref={listButton} onClick={openList}>
            {n ? 'All years as a list' : 'Read as a list'}
          </button>
        </div>
        {n > 0 && <p className={s.hint}>Press a ring to read its year. Scroll or pinch to move closer.</p>}

        <section className={s.count} data-open={list || undefined} data-scroll aria-label="Every year, newest first" role={list ? 'dialog' : undefined}>
          <div className={s.paper}>
            <header className={s.countHead}>
              <h2 ref={listHead} tabIndex={-1}>
                {n ? 'Every year, newest first' : 'Written out'}
              </h2>
              <button type="button" className={s.shut} onClick={shutList} tabIndex={list ? 0 : -1} aria-label="Close the list">
                <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true">
                  <path d="M5 5l10 10M15 5L5 15" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                </svg>
              </button>
            </header>
            <Count m={m} tab={ready && !list ? -1 : undefined} />
          </div>
        </section>
      </main>
    </div>
  )
}
