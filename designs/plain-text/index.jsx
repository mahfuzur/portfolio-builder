import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { useRouter } from 'next/router'
import { Literata, Noto_Naskh_Arabic, Noto_Serif_Bengali, Noto_Serif_Devanagari, Noto_Serif_Hebrew } from 'next/font/google'
import { directionOf, makeNotes } from './notes'
import { carry, measure } from './travel'
import s from './plain-text.module.css'

// Literata sets everything it has letters for. The Noto faces only stand in for scripts it lacks, and
// a browser fetches one only when its letters are on the page.
const text = Literata({ subsets: ['latin'], style: ['normal', 'italic'], axes: ['opsz'], adjustFontFallback: false, variable: '--pt-literata' })
const arabic = Noto_Naskh_Arabic({ preload: false, adjustFontFallback: false, variable: '--pt-arabic' })
const hebrew = Noto_Serif_Hebrew({ preload: false, adjustFontFallback: false, variable: '--pt-hebrew' })
const devanagari = Noto_Serif_Devanagari({ preload: false, adjustFontFallback: false, variable: '--pt-devanagari' })
const bengali = Noto_Serif_Bengali({ preload: false, adjustFontFallback: false, variable: '--pt-bengali' })
const fonts = [text, arabic, hebrew, devanagari, bengali].map((f) => f.variable).join(' ')

const TIME = 350
// the same shape forwards and backwards, so going back is the exact reverse
const EASE = 'cubic-bezier(0.6, 0, 0.4, 1)'
const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i
const STORE = 'plain-text:read'

const useBrowserLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect

const noteInAddress = (notes) => {
  let id = window.location.hash.slice(1)
  try {
    id = decodeURIComponent(id)
  } catch {
    // a broken address is no note's address
  }
  return notes.some((n) => n.id === id) ? id : ''
}

// scripts whose letters stand apart, and so can be set a little wider or tighter
const APART = /^[\p{Script=Latin}\p{Script=Greek}\p{Script=Cyrillic}\p{Script=Common}\p{Script=Inherited}]*$/u

// The title and its date, printed the same way in a row and as a heading.
function Title({ note }) {
  return (
    <span className={s.line} data-line>
      <bdi className={APART.test(note.title) ? `${s.title} ${s.even}` : s.title}>{note.title}</bdi>
      {note.date && (
        <>
          <span className={s.gap}> </span>
          <span className={s.date}>{note.date}</span>
        </>
      )}
    </span>
  )
}

function Part({ part }) {
  if (typeof part === 'string') return part
  if (part.href) return <a href={part.href}>{part.text}</a>
  if (part.em) return <em>{part.text}</em>
  if (part.quiet) return <span className={s.date}>{part.text}</span>
  return part.text
}

export default function PlainText({ resume, settings }) {
  const m = useMemo(() => makeNotes(resume, settings), [resume, settings])
  const { notes, words } = m
  const dir = ['ltr', 'rtl'].includes(settings?.direction) ? settings.direction : directionOf(resume)
  const { name } = resume.basics

  const router = useRouter()
  const [live, setLive] = useState(false) // until then the address alone decides, in the stylesheet
  const [open, setOpen] = useState('') // the note being read; empty for the list
  const [read, setRead] = useState([])
  const root = useRef(null)
  const air = useRef(null)
  const now = useRef('')
  const places = useRef({}) // how far each page was scrolled when it was left
  const keys = useRef(false) // whether the visitor was last heard from by keyboard
  const land = useRef(null) // ends a movement that is under way

  const page = (id) => root.current.querySelector(`[data-page="${CSS.escape(id)}"]`)

  const turn = useCallback(
    (id, { push = false } = {}) => {
      const from = now.current
      if (id === from) return
      land.current?.()
      places.current[from] = window.scrollY
      const next = (a) => notes[notes.findIndex((n) => n.id === a) + 1]?.id
      const row = (of) => page('').querySelector(`[data-row="${CSS.escape(of)}"]`)
      const foot = (of) => page(of).querySelector('[data-foot]')
      const head = (of) => page(of).querySelector('h1')

      // which printed title becomes which
      let source = null
      let target = null
      if (!id) [source, target] = [head(from), row(from)]
      else if (!from) [source, target] = [row(id), head(id)]
      else if (next(from) === id) [source, target] = [foot(from), head(id)]
      else if (next(id) === from) [source, target] = [head(from), foot(id)]
      const back = !id || (Boolean(from) && next(id) === from)

      const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      const line = (el) => el?.querySelector('[data-line]')
      const start = !still && source ? measure(line(source)) : []
      const leaving = page(from)
      const arriving = page(id)
      const box = leaving.getBoundingClientRect()

      if (push) {
        const path = window.location.pathname + window.location.search + (id ? `#${encodeURIComponent(id)}` : '')
        window.history.pushState({ ...window.history.state, as: path }, '', path)
      }
      now.current = id
      flushSync(() => {
        setOpen(id)
        if (id) setRead((r) => (r.includes(id) ? r : [...r, id]))
      })

      window.scrollTo({ top: back ? places.current[id] || 0 : 0, behavior: 'instant' })
      if (back && target) {
        // the title may belong further down the page than where the page was left
        const r = target.getBoundingClientRect()
        if (r.top < 0 || r.bottom > window.innerHeight) target.scrollIntoView({ block: 'center', behavior: 'instant' })
      }
      const focus = back && target ? target : head(id)
      if (!keys.current) {
        focus.dataset.calm = ''
        focus.addEventListener('blur', () => delete focus.dataset.calm, { once: true })
      }
      focus.focus({ preventScroll: true })
      if (still) return

      Object.assign(leaving.style, { top: `${box.top}px`, left: `${box.left}px`, width: `${box.width}px` })
      leaving.dataset.leaving = ''
      leaving.inert = true
      const timing = { duration: TIME, easing: EASE, fill: 'both' }
      const moves = (target && carry(start, measure(line(target)), air.current, timing)) || []
      const hidden = moves.length ? [line(source), line(target)] : []
      for (const el of hidden) el.style.opacity = 0
      // one page is gone before the other comes: for a moment the title is alone on the paper
      const share = TIME * 0.38
      moves.push(
        leaving.animate({ opacity: [1, 0] }, { duration: share, easing: 'ease-out', fill: 'both' }),
        arriving.animate({ opacity: [0, 1] }, { delay: TIME - share, duration: share, easing: 'ease-in', fill: 'both' })
      )
      const end = () => {
        if (land.current !== end) return
        land.current = null
        for (const x of moves) x.cancel()
        for (const el of hidden) el.style.opacity = ''
        air.current?.replaceChildren()
        delete leaving.dataset.leaving
        leaving.inert = false
        Object.assign(leaving.style, { top: '', left: '', width: '' })
      }
      land.current = end
      Promise.allSettled(moves.map((x) => x.finished)).then(end)
    },
    [notes]
  )

  // take over from the stylesheet before anything is painted
  useBrowserLayoutEffect(() => {
    const id = noteInAddress(notes)
    let before = []
    try {
      before = JSON.parse(window.sessionStorage.getItem(STORE)) || []
    } catch {
      // private windows may refuse: the page then simply does not remember
    }
    now.current = id
    setOpen(id)
    setRead([...new Set([...(Array.isArray(before) ? before : []), id].filter(Boolean))])
    setLive(true)
    return () => land.current?.()
  }, [notes])

  useEffect(() => {
    if (!live) return
    try {
      window.sessionStorage.setItem(STORE, JSON.stringify(read))
    } catch {
      // as above
    }
  }, [live, read])

  // Back and forward are followed here; Next.js must not follow them too
  useEffect(() => {
    const here = window.location.pathname
    const onPop = () => window.location.pathname === here && turn(noteInAddress(notes))
    // each page is put back where it was left by turn(); a reload is left to the browser
    const manual = () => (window.history.scrollRestoration = 'manual')
    const auto = () => (window.history.scrollRestoration = 'auto')
    manual()
    window.addEventListener('popstate', onPop)
    window.addEventListener('pagehide', auto)
    window.addEventListener('pageshow', manual)
    router.beforePopState(() => window.location.pathname !== here)
    return () => {
      auto()
      window.removeEventListener('popstate', onPop)
      window.removeEventListener('pagehide', auto)
      window.removeEventListener('pageshow', manual)
      router.beforePopState(() => true)
    }
  }, [notes, turn, router])

  useEffect(() => {
    const key = () => (keys.current = true)
    const hand = () => (keys.current = false)
    window.addEventListener('keydown', key, true)
    window.addEventListener('pointerdown', hand, true)
    return () => {
      window.removeEventListener('keydown', key, true)
      window.removeEventListener('pointerdown', hand, true)
    }
  }, [])

  // the window is named after the note in it
  useEffect(() => {
    const note = notes.find((n) => n.id === open)
    if (!note) return
    const before = document.title
    document.title = `${note.title} · ${name}`
    return () => {
      document.title = before
    }
  }, [open, notes, name])

  const style = {}
  for (const k of ['paper', 'ink', 'quiet', 'tint', 'read']) if (HEX.test(settings?.colors?.[k] || '')) style[`--${k}`] = settings.colors[k]
  const paper = style['--paper'] || '#fbfaf7'
  useEffect(() => {
    const before = document.body.style.background
    document.body.style.background = paper
    return () => {
      document.body.style.background = before
    }
  }, [paper])

  // ordinary links: a click with a modifier key still opens a new tab
  const follow = (id) => (e) => {
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
    e.preventDefault()
    turn(id, { push: true })
  }
  const address = (id) => `#${encodeURIComponent(id)}`

  return (
    <div ref={root} className={`${s.root} ${fonts}`} dir={dir} lang={m.language} data-live={live ? '' : undefined} style={style}>
      <main className={s.column}>
        <div className={s.home} data-page="" data-on={open === '' ? '' : undefined}>
          <header>
            <h1 className={s.name} tabIndex={-1}>
              <bdi>{name}</bdi>
            </h1>
            {m.line && <p className={s.about}>{m.line}</p>}
            {m.links.length > 0 && (
              <p className={s.links}>
                {m.links.map((l, i) => (
                  <a key={i} href={l.href}>
                    <span>{l.text}</span>
                  </a>
                ))}
              </p>
            )}
          </header>
          {m.groups.map((g) => (
            <section key={g.name} className={s.group}>
              {g.label && <h2 className={s.label}>{g.label}</h2>}
              <ul>
                {g.notes.map((n) => (
                  <li key={n.id}>
                    {n.text.length > 0 ? (
                      <a className={s.row} href={address(n.id)} data-row={n.id} data-read={read.includes(n.id) ? '' : undefined} onClick={follow(n.id)}>
                        <Title note={n} />
                      </a>
                    ) : (
                      <span className={`${s.row} ${s.bare}`}>
                        <Title note={n} />
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>

        {notes.map((n, i) => {
          const next = notes[i + 1]
          return (
            <article key={n.id} id={n.id} className={s.note} data-page={n.id} data-on={open === n.id ? '' : undefined}>
              <p className={s.up}>
                <a href="#" onClick={follow('')}>
                  <span>{words.notes}</span>
                </a>
              </p>
              <h1 className={s.heading} tabIndex={-1}>
                <Title note={n} />
              </h1>
              <div className={s.prose}>
                {n.text.map((p, k) => (
                  <p key={k}>
                    {p.map((part, j) => (
                      <Part key={j} part={part} />
                    ))}
                  </p>
                ))}
                {n.sign && <p className={s.sign}>{n.sign}</p>}
              </div>
              {next && (
                <div className={s.foot}>
                  <p className={s.label}>{words.following}</p>
                  <a className={s.row} href={address(next.id)} data-foot data-read={read.includes(next.id) ? '' : undefined} onClick={follow(next.id)}>
                    <Title note={next} />
                  </a>
                </div>
              )}
            </article>
          )
        })}
      </main>
      <div ref={air} className={s.air} aria-hidden="true" />
    </div>
  )
}
