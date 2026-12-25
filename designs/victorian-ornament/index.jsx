import { Fragment, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { plainUrl, slugify } from '../../lib/format'
import { fontVars } from './fonts'
import { MEDALLIONS, inWords, makeBook } from './model'
import { Frontispiece, Tailpiece } from './pieces'
import Plate from './Plate'
import { Education, Reader, Skills, Sundry, Work, Works } from './plates'
import s from './victorian.module.css'

const useBrowserLayout = typeof window === 'undefined' ? useEffect : useLayoutEffect
const HEX = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i
const COLORS = ['paper', 'ink', 'oxblood', 'green', 'gilt', 'shade']
const INSIDE = { reader: Reader, work: Work, projects: Works, skills: Skills, education: Education, sundry: Sundry }

// the part of the page's address after the #; a badly written one counts as none
const address = () => {
  try {
    return decodeURIComponent(window.location.hash.slice(1))
  } catch {
    return ''
  }
}

export default function VictorianOrnament({ resume, settings }) {
  const book = useMemo(() => makeBook(resume, settings), [resume, settings])
  const { plates } = book
  const root = useRef(null)
  const at = useMemo(() => Object.fromEntries(plates.map((p) => [p.key, `plate-${slugify(p.title)}`])), [plates])
  // printed open; closed once the page can open them again
  const [live, setLive] = useState(false)
  const [ready, setReady] = useState(false) // the first closing is not to be seen, so nothing moves before this
  const [open, setOpen] = useState(() => Object.fromEntries(plates.map((p) => [p.key, true])))

  useBrowserLayout(() => {
    const first = Array.isArray(settings?.open) ? settings.open : []
    const asked = address()
    setOpen(Object.fromEntries(plates.map((p) => [p.key, first.includes(p.key) || at[p.key] === asked])))
    setLive(true)
  }, [plates, settings, at])

  // an address that names a plate opens it, on arrival and when a link on the page leads to it
  useEffect(() => {
    if (!live) return
    const find = () => plates.find((p) => at[p.key] === address())
    const asked = find()
    // the browser went there while every plate was still printed open
    if (asked) document.getElementById(at[asked.key]).scrollIntoView()
    const follow = () => {
      const p = find()
      if (p) setOpen((o) => ({ ...o, [p.key]: true }))
    }
    window.addEventListener('hashchange', follow)
    const t = requestAnimationFrame(() => setReady(true))
    return () => {
      cancelAnimationFrame(t)
      window.removeEventListener('hashchange', follow)
    }
  }, [live, plates, at])

  const colors = {}
  for (const k of COLORS) if (HEX.test(settings?.colors?.[k] || '')) colors[`--${k}`] = settings.colors[k]

  useEffect(() => {
    const before = document.body.style.background
    document.body.style.background = getComputedStyle(root.current).getPropertyValue('--paper')
    return () => {
      document.body.style.background = before
    }
  }, [settings])

  const toggle = useCallback((key) => setOpen((o) => ({ ...o, [key]: !o[key] })), [])
  const every = plates.length > 0 && plates.every((p) => open[p.key])
  const all = () => setOpen(Object.fromEntries(plates.map((p) => [p.key, !every])))

  return (
    <div ref={root} className={`${s.page} ${fontVars}`} dir={book.rtl ? 'rtl' : 'ltr'} style={colors} data-live={live ? '' : undefined} data-ready={ready ? '' : undefined}>
      <main className={s.column}>
        <TitlePage book={book} live={live} every={every} all={all} first={plates[0] && at[plates[0].key]} />
        {plates.map((p) => {
          const Inside = INSIDE[p.key]
          return (
            <Plate key={p.key} id={at[p.key]} name={p.key} title={p.title} number={p.number} seed={p.seed} open={Boolean(open[p.key])} live={live} onToggle={toggle}>
              <Inside plate={p} medallions={MEDALLIONS} />
            </Plate>
          )
        })}
      </main>
      <Colophon book={book} />
    </div>
  )
}

function TitlePage({ book, live, every, all, first }) {
  const { name, label, words, plates } = book
  const n = plates.length
  // one line of the title page is ornamented: the person's trade when it is short enough, else the word above the name
  const ornate = label?.face === 'ewert' ? null : words[words.length - 1]
  return (
    <header className={s.title}>
      <Frontispiece image={book.image} letters={book.initials} seed={book.seed} />
      <p className={s.catch}>
        <span>The</span>
      </p>
      <p className={s.words} data-two={words.length > 1 ? '' : undefined} dir="ltr">
        {words.map((w, i) => (
          <span key={w} className={s.wordPart}>
            {i > 0 && <small>and</small>}
            <b data-ornate={w === ornate ? '' : undefined}>{w}</b>
          </span>
        ))}
      </p>
      <p className={s.catch}>
        <span>of</span>
      </p>
      <h1 className={s.name} data-face={name.face} style={{ '--em': name.em }} dir="auto">
        {name.lines.map((l, i) => (
          <span key={i} data-shade={l}>
            <b>{l}</b>{' '}
          </span>
        ))}
      </h1>
      {book.sentence && (
        <p className={s.sentence} dir="auto">
          {book.sentence}
        </p>
      )}
      {label && (
        <p className={s.label} data-face={label.face} style={{ '--em': label.em, '--word': label.word }} dir="auto">
          {label.text}
        </p>
      )}
      {book.place && (
        <p className={s.place}>
          <small>of</small> <span dir="auto">{book.place}</span>
        </p>
      )}
      <Tailpiece seed={book.seed} className={s.spray} slow={1.5} />
      {n > 0 && (
        <div className={s.imprint} dir="ltr">
          <p>
            <a href={`#${first}`}>{n === 1 ? 'One plate, to be opened by hand' : `In ${inWords(n)} plates, to be opened by hand`}</a>
          </p>
          {live && n > 1 && (
            <button type="button" onClick={all}>
              {every ? 'Close them all' : 'Open them all'}
            </button>
          )}
        </div>
      )}
    </header>
  )
}

function Colophon({ book }) {
  const { email, links } = book
  const any = Boolean(email || links.length)
  const at = email.indexOf('@')
  return (
    <footer className={s.colophon}>
      {any && (
        <>
          <h2>Enquiries may be addressed to</h2>
          {email && (
            <a className={s.email} href={`mailto:${email}`} style={{ '--n': Math.max(16, email.length) }}>
              {email.slice(0, at)}
              <wbr />
              {email.slice(at)}
            </a>
          )}
          {links.length > 0 && (
            <ul className={s.links}>
              {links.map((l, i) => (
                <li key={i}>
                  <a href={l.url}>
                    <span>{l.name}</span>{' '}
                    <b dir="ltr">
                      {(l.username || plainUrl(l.url)).split(/(?<=\/)/).map((part, j) => (
                        <Fragment key={j}>
                          {part}
                          <wbr />
                        </Fragment>
                      ))}
                    </b>
                  </a>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
      <Tailpiece seed={`${book.seed} finis`} className={s.finis} />
      <p className={s.imprimatur}>Set in Old Standard and Abril Fatface. The ornament of each plate is drawn from its title.</p>
    </footer>
  )
}
