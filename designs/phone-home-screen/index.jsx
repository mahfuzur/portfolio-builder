import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Bricolage_Grotesque, Figtree, Noto_Sans, Noto_Sans_Arabic, Noto_Sans_Hebrew } from 'next/font/google'
import { About, Education, Experience, Projects, Skills } from './apps'
import { Cable, Desk } from './Desk'
import { Wallpaper } from './Landscape'
import { APPS, model } from './model'
import Zoomer from './Zoomer'
import s from './phone.module.css'

// no stand-in fonts: they would claim the scripts that Noto Sans is here for
const figtree = Figtree({ subsets: ['latin'], weight: 'variable', variable: '--font-figtree', adjustFontFallback: false })
const bricolage = Bricolage_Grotesque({ subsets: ['latin'], weight: 'variable', variable: '--font-bricolage', adjustFontFallback: false })
const noto = Noto_Sans({ subsets: ['latin'], weight: 'variable', variable: '--font-noto', preload: false, adjustFontFallback: false })
const arabic = Noto_Sans_Arabic({ subsets: ['arabic'], weight: 'variable', variable: '--font-noto-arabic', preload: false, adjustFontFallback: false })
const hebrew = Noto_Sans_Hebrew({ subsets: ['hebrew'], weight: 'variable', variable: '--font-noto-hebrew', preload: false, adjustFontFallback: false })
const FONTS = [figtree, bricolage, noto, arabic, hebrew].map((f) => f.variable).join(' ')

const VIEWS = { about: About, experience: Experience, projects: Projects, skills: Skills, education: Education }
const DESCENT = 2500
const useIsoLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect
const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

// Runs before the first paint. Without scripts the page stays plain stacked text;
// if the rest of the script never arrives, it goes back to that.
const BOOT = `(function(r){r.setAttribute('data-live','');setTimeout(function(){if(!r.hasAttribute('data-ready'))r.removeAttribute('data-live')},12000)})(document.currentScript.parentNode)`

const Glyph = ({ kind, mark }) => {
  if (kind === 'mail')
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M3 9.5L12 3l9 6.5V20H3z" />
        <path d="M3 10l9 6 9-6" />
      </svg>
    )
  if (kind === 'site')
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M3 20V8l6-4 6 4v12z" />
        <path d="M15 11h6v9h-6M9 20v-6" />
      </svg>
    )
  return <span aria-hidden="true">{mark}</span>
}

export default function PhoneHomeScreen({ resume, settings }) {
  const m = useMemo(() => model(resume, settings), [resume, settings])
  const [live, setLive] = useState(false)
  const [app, setApp] = useState(null)
  const [inside, setInside] = useState({}) // what is open within each app: kept, so an icon shows where you left off
  const root = useRef(null)
  const world = useRef(null)
  const went = useRef(null) // the window just left or entered, for the keyboard focus
  const intro = settings?.intro !== false

  const detail = app ? inside[app] || null : null
  const openApp = (id) => {
    went.current = { in: id }
    setApp(id)
  }
  const openInside = (id) => {
    went.current = { in: id }
    setInside((x) => ({ ...x, [app]: id }))
  }
  const back = () => {
    went.current = { out: detail }
    setInside((x) => ({ ...x, [app]: null }))
  }
  const home = () => {
    went.current = { out: app }
    setApp(null)
  }

  useIsoLayoutEffect(() => {
    setLive(true)
  }, [])

  // the first load: from high above the desk down to the name, in one move
  useIsoLayoutEffect(() => {
    if (!live) return
    const el = root.current
    el.setAttribute('data-ready', '')
    if (!intro || reduced() || !world.current.animate) return
    const from = window.innerWidth < 600 ? 0.2 : Math.min(0.24, Math.max(0.16, window.innerWidth / 4600))
    const steps = 24
    // equal steps of scale feel like equal steps of height only when each multiplies the last
    const frames = Array.from({ length: steps + 1 }, (_, i) => ({ transform: `scale(${from ** (1 - i / steps)})` }))
    el.setAttribute('data-falling', '')
    const fall = world.current.animate(frames, { duration: DESCENT, easing: 'cubic-bezier(.45,.05,.2,1)', fill: 'backwards' })
    const land = () => fall.finish()
    const stop = () => el.removeAttribute('data-falling')
    fall.onfinish = stop
    window.addEventListener('pointerdown', land)
    window.addEventListener('keydown', land)
    return () => {
      window.removeEventListener('pointerdown', land)
      window.removeEventListener('keydown', land)
      fall.cancel()
      stop()
    }
  }, [live, intro])

  // the focus goes in with the camera, and back out to the icon it came from
  useEffect(() => {
    const w = went.current
    went.current = null
    if (!w) return
    if (w.in) {
      const heads = root.current.querySelectorAll(`[data-screen="${w.in}"] [data-head]`)
      ;[...heads].find((h) => !h.closest('[inert]'))?.focus({ preventScroll: true })
    } else root.current.querySelector(`button[data-goes="${w.out}"]`)?.focus({ preventScroll: true })
  }, [app, inside])

  useEffect(() => {
    const onKey = (e) => {
      if (e.key !== 'Escape' || e.defaultPrevented) return
      if (detail) back()
      else if (app) home()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  useEffect(() => {
    const before = document.body.style.background
    document.body.style.background = getComputedStyle(root.current).backgroundColor
    return () => {
      document.body.style.background = before
    }
  }, [m])

  const step = m.size > 19 ? 3 : m.size > 13 ? 2 : m.size > 9 ? 1 : 0

  return (
    <div
      ref={root}
      className={`${s.root} ${FONTS}`}
      style={m.colors.vars}
      dir={m.rtl ? 'rtl' : undefined}
      data-live={live ? '' : undefined}
      data-intro={intro ? '' : undefined}
      suppressHydrationWarning
    >
      <script dangerouslySetInnerHTML={{ __html: BOOT }} />
      <div ref={world} className={s.world}>
        <Desk />
        {m.apps.length > 0 && (
          <p className={s.slip} dir="ltr">
            It’s unlocked. <span>Have a look around.</span>
          </p>
        )}
        <div className={s.handset}>
          <Cable />
          <div className={s.slab} aria-hidden="true" />
          <main className={s.glass} data-app={app ? '' : undefined}>
            <Zoomer
              open={app}
              live={live}
              className={s.home}
              backdrop={<Wallpaper initials={m.initials} color={m.colors.wallpaper} text={m.colors.text} />}
              screens={m.apps.map((id) => {
                const View = VIEWS[id]
                return { id, round: 0.28, node: <View m={m} live={live} open={inside[id] || null} go={openInside} /> }
              })}
            >
              <header className={s.widget} data-step={step}>
                <p className={s.belongs}>This phone belongs to</p>
                <h1>{m.name}</h1>
                {m.line && <p className={s.line}>{m.line}</p>}
                {m.role.length > 0 && (
                  <p className={s.role}>
                    {m.role.map((t, i) => (
                      <span key={i}>{t}</span>
                    ))}
                  </p>
                )}
              </header>
              {m.apps.length > 0 && (
                <nav className={s.icons} data-n={m.apps.length} aria-label="Apps">
                  {m.apps.map((id) => (
                    <button key={id} type="button" data-goes={id} onClick={() => openApp(id)}>
                      <span className={s.icon} data-anchor={id} style={{ background: `var(--${id === 'skills' ? 'skills-page' : id})` }} />
                      <span>{APPS[id]}</span>
                    </button>
                  ))}
                </nav>
              )}
            </Zoomer>

            <div className={s.bar}>
              <div className={s.ways} inert={live && !app} data-two={detail ? '' : undefined}>
                <button type="button" className={s.backKey} onClick={back} inert={!detail}>
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M14 5l-7 7 7 7M7 12h13" />
                  </svg>
                  <span>Back</span>
                </button>
                <button type="button" onClick={home}>
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <rect x="6" y="2.5" width="12" height="19" rx="3.5" />
                    <path d="M10.5 6.2h3" />
                  </svg>
                  <span>Home</span>
                </button>
              </div>
              {m.dock.length > 0 && (
                <ul className={s.dock} aria-label="Contact">
                  {m.dock.map((c, i) => (
                    <li key={i}>
                      <a href={c.href} aria-label={`${c.name}: ${c.text}`}>
                        <span className={s.round}>
                          <Glyph {...c} />
                        </span>
                        <span className={s.under}>{c.name}</span>
                        <span className={s.full}>{c.text}</span>
                      </a>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </main>
        </div>
      </div>
    </div>
  )
}
