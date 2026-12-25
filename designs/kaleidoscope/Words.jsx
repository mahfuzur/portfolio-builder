// What stands on the paper at one stop. The window and the sheet under a small circle both print this.
import { Fragment } from 'react'
import { plainUrl } from '../../lib/format'
import s from './words.module.css'

const Out = ({ href, children }) => (
  <a href={href} {...(/^https?:/i.test(href) ? { target: '_blank', rel: 'noreferrer' } : {})}>
    {children}
  </a>
)

// a heading keeps its words whole: at the top of a circle the line is short, and a word goes down to where it fits
const Whole = ({ text }) =>
  (text.match(/\s*[^\s-]+-?|\s*-/g) || [text]).map((w, i) => (
    <Fragment key={i}>
      {/^\s/.test(w) && ' '}
      <span className={s.whole}>{w.trim()}</span>
    </Fragment>
  ))
// and a text does not leave one short word alone on its last line
const kept = (text) => text.replace(/\s+(\S{1,9})$/, '\u00a0$1')

// parts of one paragraph run on; points are set as short lines
function Body({ parts }) {
  const out = []
  for (const p of parts) {
    const last = out.at(-1)
    if (p.kind === 'p' && last?.kind === 'p' && last.para === p.para) last.text += ` ${p.text}`
    else out.push({ ...p })
  }
  const words = out.filter((p) => p.kind === 'word')
  return (
    <>
      {out.map((p, i) => (p.kind === 'p' ? <p key={i}>{kept(p.text)}</p> : p.kind === 'li' ? <p key={i} className={s.point}>{kept(p.text)}</p> : null))}
      {words.length > 0 && (
        <ul className={words.length > 6 ? s.run : s.words}>
          {words.map((w, i) => (
            <li key={i}>{w.text}</li>
          ))}
        </ul>
      )}
    </>
  )
}

// `nameEm` is worked out so that a name takes three lines at most. `bare` leaves out what the small window already says
export default function Words({ stop, nameEm, bare = false }) {
  if (stop.hello)
    return (
      <>
        {!bare && (
          <p className={s.person} style={{ fontSize: `${nameEm}em` }}>
            <Whole text={stop.name} />
          </p>
        )}
        {stop.label && <p className={s.label}>{stop.label}</p>}
        {stop.place && <p className={s.meta}>{stop.place}</p>}
        {stop.line && <p className={s.line}>{kept(stop.line)}</p>}
      </>
    )
  if (stop.groups)
    return stop.groups.map((g, i) => (
      <Fragment key={i}>
        {g.title && !(bare && g.title === 'About') && <p className={s.title}><Whole text={g.title} /></p>}
        <Body parts={g.body} />
      </Fragment>
    ))
  if (stop.links)
    return (
      <>
        {!bare && <p className={s.title}>{stop.title}</p>}
        <ul className={s.links}>
          {stop.links.map((l, i) => (
            <li key={i}>
              <Out href={l.href}>
                <small>{l.label} </small>
                <span>{l.text}</span>
              </Out>
            </li>
          ))}
        </ul>
        {stop.place && <p className={s.meta}>{stop.place}</p>}
      </>
    )
  if (stop.titles)
    return (
      <>
        <p className={s.title}>{stop.title}</p>
        <ul className={s.titles}>
          {stop.titles.map((t, i) => (
            <li key={i}>
              {t.link ? <Out href={t.link}>{t.text}</Out> : <span>{t.text}</span>}
              {t.sub && `, ${t.sub}`}
              {t.meta && <small> <bdi>{t.meta}</bdi></small>}
            </li>
          ))}
        </ul>
      </>
    )
  return (
    <>
      <p className={s.title}><Whole text={stop.title} /></p>
      {!stop.cont && stop.sub && <p className={s.sub}>{stop.sub}</p>}
      {!stop.cont && stop.meta && <p className={s.meta}><bdi>{stop.meta}</bdi></p>}
      <Body parts={stop.body} />
      {stop.link && (
        <p className={s.link}>
          <Out href={stop.link}>{plainUrl(stop.link)}</Out>
        </p>
      )}
    </>
  )
}
