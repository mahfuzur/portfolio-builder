// The guestbook. Signing it writes an email to the person; what they publish is listed below, from design.json.
import { useEffect, useRef, useState } from 'react'
import { Book } from './art'
import { longDate } from './model'
import { read, write } from './store'
import s from './nineties.module.css'

const letter = (to, w, e) => {
  const subject = `${w.subject}: ${e.name}`
  const body = `${e.text}\n\n${[e.name, e.from].filter(Boolean).join(', ')}`
  return `mailto:${to}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`
}
const today = () => {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

function Entry({ e, note, children }) {
  return (
    <li className={s.entry}>
      <p dir="auto">{e.text}</p>
      <p className={s.by}>
        <b>{e.name}</b>
        {e.from && `, ${e.from}`}
        {e.date && ` (${e.date})`}
        {note && <i> [{note}]</i>}
      </p>
      {children}
    </li>
  )
}

export default function Guestbook({ w, email, book, heading }) {
  const [open, setOpen] = useState(false)
  const [mine, setMine] = useState(null)
  const [sent, setSent] = useState(false)
  const field = useRef(null)
  const status = useRef(null)

  useEffect(() => {
    const kept = read('entry', null)
    if (kept && typeof kept.text === 'string') setMine(kept)
  }, [])

  const sign = (ev) => {
    ev.preventDefault()
    const data = new FormData(ev.currentTarget)
    const get = (k) => String(data.get(k) || '').trim()
    const entry = { name: get('name'), from: get('from'), text: get('text'), date: today() }
    if (!entry.name || !entry.text) return
    write('entry', entry)
    setMine(entry)
    setSent(true)
    setOpen(false)
    status.current?.focus() // the form is about to go, and the keyboard's place with it
    window.location.href = letter(email, w, entry)
  }

  return (
    <section id="guestbook" tabIndex={-1} className={`${s.guestbook} ${s.quiet}`} aria-labelledby={heading ? 'guestbook-title' : 'title-mail'}>
      <div className={s.bookHead}>
        <Book />
        {heading && (
          <h3 id="guestbook-title" className={s.h3}>
            {w.guestbook}
          </h3>
        )}
        {email && (
          <button
            type="button"
            className={`${s.button} ${s.script}`}
            aria-expanded={open}
            onClick={() => {
              setOpen(!open)
              if (!open) setTimeout(() => field.current?.focus(), 0)
            }}
          >
            {open ? w.close : w.sign}
          </button>
        )}
      </div>
      {open && (
        <form className={s.form} onSubmit={sign}>
          <label>
            {w.yourName}
            <input ref={field} name="name" required maxLength={80} autoComplete="name" />
          </label>
          <label>
            {w.yourPlace}
            <input name="from" maxLength={80} />
          </label>
          <label className={s.wide}>
            {w.yourText}
            <textarea name="text" required maxLength={600} rows={4} />
          </label>
          <p className={s.wide}>{w.signHelp}</p>
          <button type="submit" className={s.button}>
            {w.send}
          </button>
        </form>
      )}
      <p ref={status} role="status" tabIndex={-1} className={sent ? `${s.sent} ${s.quiet}` : s.quiet}>
        {sent && w.sent}
      </p>
      <ul className={s.entries}>
        {mine && email && (
          <Entry e={{ ...mine, date: longDate(mine.date || '') }}>
            <p className={s.waiting}>
              {w.yours}{' '}
              <span className={s.pair}>
                <a href={letter(email, w, mine)}>{w.again}</a>{' '}
                <button
                  type="button"
                  className={s.textButton}
                  onClick={() => {
                    write('entry', null)
                    setMine(null)
                    setSent(false)
                  }}
                >
                  {w.remove}
                </button>
              </span>
            </p>
          </Entry>
        )}
        {book.map((e, i) => (
          <Entry key={i} e={e} note={e.sample ? w.sample : ''} />
        ))}
      </ul>
    </section>
  )
}
