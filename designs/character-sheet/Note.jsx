import { plainUrl } from '../../lib/format'
import s from './sheet.module.css'

const Tick = () => (
  <svg className={s.tick} viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M3 11.500c2 1 3 3 4.500 5.500C10 11 13 6 18 2.500" />
  </svg>
)

// What the notes panel, or the space beneath an entry on a phone, says about one entry.
export function Note({ note, Head = 'p' }) {
  return (
    <>
      <p className={s.noteLabel}>{note.label}</p>
      <Head className={s.noteHead} dir="auto">
        {note.head}
      </Head>
      {note.sub.length > 0 && (
        <p className={s.noteSub}>
          {note.sub.map((t, i) => (
            <span key={i} dir="auto">
              {t}
            </span>
          ))}
        </p>
      )}
      {note.paras.map((t, i) => (
        <p key={i} dir="auto">
          {t}
        </p>
      ))}
      {note.points.length > 0 && (
        <ul className={s.notePoints}>
          {note.points.map((t, i) => (
            <li key={i} dir="auto">
              {t}
            </li>
          ))}
        </ul>
      )}
      {note.tags?.length > 0 && (
        <p className={s.noteTags} dir="auto">
          {note.tags.join(' · ')}
        </p>
      )}
      {note.facts.length > 0 && (
        <div className={s.noteFacts}>
          {note.facts.map((t, i) => (
            <p key={i} dir="auto">
              {t}
            </p>
          ))}
        </div>
      )}
      {note.link && (
        <a className={s.noteLink} href={note.link} dir="ltr">
          {plainUrl(note.link)}
        </a>
      )}
    </>
  )
}

export { Tick }
