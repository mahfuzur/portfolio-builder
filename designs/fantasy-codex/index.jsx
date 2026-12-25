import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Backdrop from './Backdrop'
import { fontVars } from './fonts'
import { Corner } from './Knot'
import { COLORS, HEX, model } from './model'
import { still, useParallax, useTravel } from './motion'
import { Abilities, Allies, Chronicle, Deeds, Hero, Origin } from './Pages'
import { GROUND } from './scenes'
import { Face } from './Shield'
import s from './codex.module.css'

const PAGES = { hero: Hero, work: Chronicle, projects: Deeds, skills: Abilities, education: Origin, contact: Allies }
const OPENING = 4200 // the clasp, the cover, the landscape and the frame, all told
const MARK = { hero: 'lapis', work: 'vermilion', projects: 'forest', skills: 'lapis', education: 'vermilion', contact: 'forest' }

export default function FantasyCodex({ resume, settings }) {
  const m = useMemo(() => model(resume, settings), [resume, settings])
  const order = useMemo(() => m.tabs.map((t) => t.key), [m])
  const [active, setActive] = useState('hero')
  const [live, setLive] = useState(false)
  const [opening, setOpening] = useState(settings?.opening !== false)
  const [painted, setPainted] = useState(['hero'])
  const [turned, setTurned] = useState(false)
  const [more, setMore] = useState(false)
  const [moved, setMoved] = useState(false) // a page has been changed: from now on pages fade in
  const root = useRef(null)
  const tabs = useRef({})
  const panels = useRef({})

  const paint = useCallback((key) => setPainted((p) => (p.includes(key) ? p : [...p, key])), [])

  const select = useCallback(
    (key, { focus = false } = {}) => {
      paint(key)
      setActive(key)
      setMoved(true)
      setTurned(false)
      const { id } = m.tabs.find((t) => t.key === key)
      window.history.replaceState(window.history.state, '', `#${id}`)
      if (focus) tabs.current[key]?.focus({ preventScroll: true })
    },
    [m, paint]
  )

  // the address names the page: #deeds opens at the deeds
  useEffect(() => {
    const follow = () => {
      const hit = m.tabs.find((t) => `#${t.id}` === window.location.hash)
      if (!hit) return
      paint(hit.key)
      setActive(hit.key)
      setTurned(false)
    }
    follow()
    setLive(true)
    window.addEventListener('hashchange', follow)
    return () => window.removeEventListener('hashchange', follow)
  }, [m, paint])

  // the opening plays once; a key or a press goes straight to the page
  useEffect(() => {
    if (!opening) return
    const end = () => setOpening(false)
    const timer = setTimeout(end, still() ? 0 : OPENING)
    window.addEventListener('pointerdown', end)
    window.addEventListener('keydown', end)
    return () => {
      clearTimeout(timer)
      window.removeEventListener('pointerdown', end)
      window.removeEventListener('keydown', end)
    }
  }, [opening])

  // the other scenes are painted one at a time, once the first is standing
  useEffect(() => {
    if (opening) return
    const next = order.find((k) => !painted.includes(k))
    if (!next) return
    const timer = setTimeout(() => paint(next), 350)
    return () => clearTimeout(timer)
  }, [opening, order, painted, paint])

  useEffect(() => {
    const before = document.body.style.background
    document.body.style.background = GROUND[active]
    return () => {
      document.body.style.background = before
    }
  }, [active])

  // is there more of this page below the edge of the frame?
  useEffect(() => {
    const panel = panels.current[active]
    if (!panel || !live) return
    const look = () => setMore(panel.scrollHeight - panel.scrollTop - panel.clientHeight > 40)
    look()
    const watch = new ResizeObserver(look)
    watch.observe(panel)
    for (const child of panel.children) watch.observe(child)
    panel.addEventListener('scroll', look, { passive: true })
    return () => {
      watch.disconnect()
      panel.removeEventListener('scroll', look)
    }
  }, [active, live])

  useTravel(root, active, order, { rtl: m.rtl, opening })
  useParallax(root, painted.length)

  const glide = () => (still() ? 'auto' : 'smooth')
  const readOn = () => {
    const panel = panels.current[active]
    panel.scrollBy({ top: panel.clientHeight * 0.8, behavior: glide() })
    // the button goes when the end is reached; the page itself keeps the keyboard
    panel.focus({ preventScroll: true })
  }
  const onYear = (e, id) => {
    e.preventDefault()
    const item = document.getElementById(id)
    const panel = panels.current.work
    const top = item.getBoundingClientRect().top - panel.getBoundingClientRect().top + panel.scrollTop - 74
    panel.scrollTo({ top, behavior: glide() })
  }
  const onTurn = (to) => {
    const panel = panels.current.hero
    if (to) {
      panel.scrollTop = 0
      const stand = panel.querySelector(`.${s.stand}`)
      const big = panel.querySelector(`.${s.turner}`).offsetHeight
      const above = stand.getBoundingClientRect().top - panel.getBoundingClientRect().top
      stand.style.setProperty('--down', `${Math.round(Math.max(4, (panel.clientHeight - big) / 2) - above)}px`)
    }
    setTurned(to)
  }
  const onKey = (e, i) => {
    const ahead = m.rtl ? 'ArrowLeft' : 'ArrowRight'
    const behind = m.rtl ? 'ArrowRight' : 'ArrowLeft'
    const to = { [ahead]: i + 1, [behind]: i - 1, Home: 0, End: order.length - 1 }[e.key]
    if (to === undefined) return
    e.preventDefault()
    select(order[(to + order.length) % order.length], { focus: true })
  }

  const colors = {}
  for (const k of Object.keys(COLORS)) if (HEX.test(settings?.colors?.[k] || '')) colors[`--${k}`] = settings.colors[k]

  return (
    <div ref={root} className={`${s.codex} ${fontVars}`} dir={m.rtl ? 'rtl' : 'ltr'} data-live={live || undefined} data-moved={moved || undefined} data-opening={opening || undefined} style={{ ...colors, '--ground': GROUND[active] }}>
      <div className={s.painting} aria-hidden="true">
        {painted.map((k) => (
          <Backdrop key={k} name={k} on={k === active} opening={opening && k === active} />
        ))}
        <div className={s.grain} />
      </div>

      <main className={s.frame}>
        <div className={s.gilt} aria-hidden="true">
          <div />
        </div>
        <nav className={s.ribbons} role={live ? 'tablist' : undefined} aria-label="Pages of the book">
          {m.tabs.map((t, i) => (
            <a
              key={t.key}
              ref={(el) => {
                tabs.current[t.key] = el
              }}
              id={`tab-${t.id}`}
              href={`#${t.id}`}
              role={live ? 'tab' : undefined}
              aria-selected={live ? t.key === active : undefined}
              aria-controls={live ? t.id : undefined}
              tabIndex={live && t.key !== active ? -1 : 0}
              style={{ '--cloth': `var(--${MARK[t.key]})`, '--i': i }}
              onPointerEnter={() => live && paint(t.key)}
              onClick={(e) => {
                if (!live || e.metaKey || e.ctrlKey || e.shiftKey) return
                e.preventDefault()
                select(t.key)
              }}
              onKeyDown={(e) => {
                if (e.key === ' ') {
                  e.preventDefault()
                  select(t.key)
                } else onKey(e, i)
              }}
            >
              <span>{t.label}</span>
            </a>
          ))}
        </nav>

        <div className={s.leaf}>
          {m.tabs.map((t) => {
            const Page = PAGES[t.key]
            const on = t.key === active
            return (
              <section
                key={t.key}
                id={t.id}
                ref={(el) => {
                  panels.current[t.key] = el
                }}
                className={s.panel}
                data-panel={t.key}
                data-on={on || undefined}
                data-held={(turned && on) || undefined}
                role={live ? 'tabpanel' : undefined}
                aria-labelledby={`tab-${t.id}`}
                tabIndex={live && on ? 0 : undefined}
              >
                <div className={s.page}>
                  <Page m={m} turned={turned} onTurn={onTurn} onYear={onYear} live={live} />
                </div>
              </section>
            )
          })}
        </div>

        {[1, 2, 3, 4].map((n) => (
          <Corner key={n} className={`${s.corner} ${s[`corner${n}`]}`} />
        ))}
        {more && !turned && (
          <button type="button" className={s.readOn} onClick={readOn}>
            Read on
            <svg viewBox="0 0 20 12" aria-hidden="true">
              <path d="M2 2l8 8l8-8" fill="none" stroke="currentColor" strokeWidth="2.4" />
            </svg>
          </button>
        )}
      </main>

      {opening && (
        <div className={s.cover} aria-hidden="true">
          <div className={s.board}>
            <div className={s.tooling}>
              {[1, 2, 3, 4].map((n) => (
                <Corner key={n} className={`${s.corner} ${s[`corner${n}`]}`} />
              ))}
              <div className={s.boss}>
                <Face halves={m.shield.halves} initials={m.initials} id="fcv" />
              </div>
            </div>
          </div>
          <div className={s.clasp}>
            <i />
          </div>
        </div>
      )}
    </div>
  )
}
