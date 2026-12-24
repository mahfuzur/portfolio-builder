import { useEffect, useMemo, useRef, useState } from 'react'
import { Host_Grotesk, Noto_Sans, Noto_Sans_Arabic, Noto_Sans_Hebrew } from 'next/font/google'
import { period, plainUrl } from '../../lib/format'
import { clamp, prefersReduced, useLoop } from './hooks'
import { GLYPH, glyph } from './kit'
import { colour, model } from './model'
import Hero from './Hero'
import Marble from './Marble'
import Picture from './Picture'
import SignOff from './SignOff'
import Track from './Track'
import s from './seam.module.css'

// no stand-in font for Host Grotesk: it would claim the scripts that Noto Sans is here for
const host = Host_Grotesk({ subsets: ['latin'], weight: ['400', '600'], variable: '--font-host', adjustFontFallback: false })
const noto = Noto_Sans({ subsets: ['latin'], weight: ['400', '600'], variable: '--font-noto', preload: false, adjustFontFallback: false })
const arabic = Noto_Sans_Arabic({ subsets: ['arabic'], weight: ['400', '600'], variable: '--font-noto-arabic', preload: false, adjustFontFallback: false })
const hebrew = Noto_Sans_Hebrew({ subsets: ['hebrew'], weight: ['400', '600'], variable: '--font-noto-hebrew', preload: false, adjustFontFallback: false })
const FONTS = [host, noto, arabic, hebrew].map((f) => f.variable).join(' ')

const FIRST = 10 // project rows shown before the rest is asked for

// A paragraph that inks in, word by word, as it is read.
const CUTS = /(\s+|(?<=[\u2e80-\ua4cf\uac00-\ud7af\uff00-\uff60]))/u
function Ink({ children, className }) {
  const el = useRef(null)
  const words = useMemo(() => children.split(CUTS).filter(Boolean), [children])
  const at = useRef(-1)
  useEffect(() => {
    if (!prefersReduced()) el.current.setAttribute('data-inking', '')
  }, [])
  useLoop(el, () => {
    if (!el.current.hasAttribute('data-inking')) return
    const r = el.current.getBoundingClientRect()
    const vh = window.innerHeight
    const n = Math.round(clamp((vh * 0.84 - r.top) / (r.height + vh * 0.3)) * words.length)
    if (n === at.current) return
    at.current = n
    ;[...el.current.children].forEach((w, i) => w.toggleAttribute('data-in', i < n))
  })
  return (
    <p ref={el} className={className}>
      {words.map((w, i) => (
        <span key={i}>{w}</span>
      ))}
    </p>
  )
}

const Paras = ({ of }) => of.map((t, i) => <p key={i}>{t}</p>)

function Glyph({ title, word }) {
  const parts = useMemo(() => glyph(title), [title])
  const view = `0 0 ${GLYPH.w} ${GLYPH.h}`
  return (
    <div className={s.glyph} role="img" aria-label={`${word}: ${parts.of}`}>
      <Picture parts={parts.back} view={view} />
      <Picture parts={parts.front} view={view} />
      <i />
    </div>
  )
}

// On a screen that cannot hover, a row's picture completes while the row is in the middle of the screen.
function useTouchRows(ref, count) {
  useEffect(() => {
    if (window.matchMedia('(hover: hover)').matches) return
    const io = new IntersectionObserver((es) => es.forEach((e) => e.target.toggleAttribute('data-done', e.isIntersecting)), { rootMargin: '-35% 0px -35% 0px' })
    ref.current?.querySelectorAll('[data-hot]').forEach((r) => io.observe(r))
    return () => io.disconnect()
  }, [ref, count])
}

function Project({ p, words }) {
  const when = period(p.startDate, p.endDate)
  return (
    <article className={s.project} data-hot="">
      <Glyph title={p.name} word={words.drawing} />
      <div>
        <h3>{p.name}</h3>
        {p.description && <p>{p.description}</p>}
        {p.highlights?.length > 0 && (
          <ul className={s.points}>
            {p.highlights.map((t, i) => (
              <li key={i}>{t}</li>
            ))}
          </ul>
        )}
        {(when || p.keywords?.length > 0) && (
          <p className={s.facts}>
            {when && <span dir="ltr">{when}</span>}
            {when && p.keywords?.length > 0 && ' · '}
            {p.keywords?.join(' · ')}
          </p>
        )}
        {p.url && (
          <p className={s.visit}>
            <a href={p.url}>{`${words.visit} ${plainUrl(p.url)}`}</a>
          </p>
        )}
      </div>
    </article>
  )
}

function Work({ m }) {
  const { show, words, projects, skills } = m
  const [all, setAll] = useState(false)
  const list = useRef(null)
  const shown = all ? projects : projects.slice(0, FIRST)
  useTouchRows(list, shown.length)
  const more = () => {
    setAll(true)
    // the button goes away, so hand the keyboard to the first new row
    requestAnimationFrame(() => list.current?.children[FIRST]?.focus())
  }
  return (
    <section className={s.work} data-only={!show.projects ? 'skills' : !show.skills ? 'projects' : undefined}>
      {show.skills && (
        <div className={s.skills} id="skills">
          <h2>{words.skills}</h2>
          <table>
            <tbody>
              {skills.map((k, i) => (
                <tr key={i}>
                  <th scope="row">{k.name}</th>
                  <td>{k.keywords.join(', ')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {show.projects && (
        <div className={s.projects} id="projects">
          <h2>{words.projects}</h2>
          <ul ref={list}>
            {shown.map((p, i) => (
              <li key={i} tabIndex={i === FIRST ? -1 : undefined}>
                <Project p={p} words={words} />
              </li>
            ))}
          </ul>
          {projects.length > shown.length && (
            <button type="button" className={s.more} onClick={more}>
              {words.more} ({projects.length})
            </button>
          )}
        </div>
      )}
    </section>
  )
}

export default function SeamStudio({ resume, settings }) {
  const m = useMemo(() => model(resume, settings), [resume, settings])
  const root = useRef(null)
  const { words, show, notes } = m

  useEffect(() => {
    const before = document.body.style.background
    document.body.style.background = '#fff'
    return () => {
      document.body.style.background = before
    }
  }, [])

  const c = settings?.colors || {}
  const style = {}
  if (colour(c.ink)) style['--ink'] = c.ink
  if (colour(c.blueprint)) style['--cobalt'] = c.blueprint
  if (colour(c.built)) style['--butter'] = c.built

  const nav = ['experience', 'projects', 'skills', 'contact'].filter((k) => show[k] && (k !== 'contact' || m.contact.length))
  return (
    <div ref={root} className={`${s.root} ${FONTS}`} style={style} dir={m.direction}>
      {nav.length > 1 && (
        <nav className={s.nav} aria-label="Sections">
          {nav.map((k) => (
            <a key={k} href={`#${k}`}>
              {words[k]}
            </a>
          ))}
        </nav>
      )}
      <main>
        <Hero m={m} />

        {show.about && (
          <section className={s.about} aria-labelledby="about">
            <h2 id="about">{words.about}</h2>
            {m.lead && <Ink className={s.lead}>{m.lead}</Ink>}
            {m.rest.length > 0 && (
              <div className={s.rest}>
                <Paras of={m.rest} />
              </div>
            )}
            {m.why.length > 0 && (
              <div className={s.why}>
                <h3>{words.why}</h3>
                <Paras of={m.why} />
              </div>
            )}
          </section>
        )}

        {show.experience && <Track m={m} />}
        {(show.projects || show.skills) && <Work m={m} />}

        {show.extras && (
          <section className={s.notes}>
            {notes.how.length > 0 && (
              <div className={s.how}>
                <h2>{words.approach}</h2>
                <Paras of={notes.how} />
              </div>
            )}
            {notes.outside.length > 0 && (
              <div className={s.outside}>
                <h2>{words.outside}</h2>
                <Paras of={notes.outside} />
              </div>
            )}
            {notes.next.length > 0 && (
              <div className={s.outside}>
                <h2>{words.next}</h2>
                <Paras of={notes.next} />
              </div>
            )}
            {notes.side && (
              <div className={s.aside}>
                <h2>{words.side}</h2>
                <Project p={notes.side} words={words} />
              </div>
            )}
          </section>
        )}
      </main>

      {show.contact && (
        <footer id="contact" className={s.contact}>
          {m.contact.length > 0 && <h2>{words.contact}</h2>}
          <SignOff m={m} />
          {m.contact.length > 0 && (
            <ul className={s.links}>
              {m.contact.map((l, i) => (
                <li key={i}>
                  <span>{l.label}</span>
                  <a href={l.href}>{l.text}</a>
                </li>
              ))}
            </ul>
          )}
        </footer>
      )}
      {m.cursor && <Marble root={root} />}
    </div>
  )
}
