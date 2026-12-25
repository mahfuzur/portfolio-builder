// What is inside each cell once it is open. The same parts, in plain blocks, follow the
// composition when scripts do not run.
import { Fragment } from 'react'
import { plainUrl } from '../../lib/format'
import s from './parts.module.css'

// a long address may break after its slashes and signs instead of anywhere
const Address = ({ text }) => (text.match(/[^/@.]+[/@.]*|[/@.]+/g) || []).map((bit, i) => <Fragment key={i}>{i > 0 && <wbr />}{bit}</Fragment>)
const Visit = ({ url }) => (
  <a className={s.link} href={url}>
    <Address text={plainUrl(url)} />
  </a>
)
const Points = ({ items }) =>
  items.length > 0 && (
    <ul className={s.points}>
      {items.map((t, i) => (
        <li key={i} dir="auto">{t}</li>
      ))}
    </ul>
  )

function About({ m }) {
  const { title, where, text, notes, side } = m.about
  const facts = [title, where].filter(Boolean)
  return (
    <div className={s.about}>
      {facts.length > 0 && (
        <p className={s.facts}>
          {facts.map((t) => (
            <span key={t} dir="auto">{t}</span>
          ))}
        </p>
      )}
      {text.length > 0 && (
        <div className={s.columns}>
          {text.map((p, i) => (
            <p key={i} dir="auto">{p}</p>
          ))}
        </div>
      )}
      {(notes.length > 0 || side) && (
        <div className={s.notes}>
          {notes.map(([h, ps]) => (
            <div key={h} className={s.note} data-long={ps.join('').length > 300 ? '' : undefined}>
              <h3 className={s.small}>{h}</h3>
              {ps.map((p, i) => (
                <p key={i} dir="auto">{p}</p>
              ))}
            </div>
          ))}
          {side && (
            <div className={s.note}>
              <h3 className={s.small}>Side project</h3>
              <p className={s.strong} dir="auto">{side.name}</p>
              {side.description && <p dir="auto">{side.description}</p>}
              {side.url && <Visit url={side.url} />}
            </div>
          )}
        </div>
      )}
    </div>
  )
}

function Experience({ m }) {
  const dated = m.jobs.some((j) => j.when)
  const told = m.jobs.some((j) => j.summary || j.highlights.length)
  return (
    <ol className={s.jobs} data-dated={dated} data-told={told} data-few={m.jobs.length < 4}>
      {m.jobs.map((j, i) => (
        <li key={i} className={s.job}>
          {dated && <p className={s.years}>{j.when}</p>}
          <div className={s.role}>
            <h3 className={s.strong} dir="auto">{j.position || j.name}</h3>
            {j.position && (
              <p dir="auto">{j.url ? <a className={s.inline} href={j.url}>{j.name}</a> : j.name}</p>
            )}
          </div>
          {told && (
            <div className={s.told}>
              {j.summary && <p dir="auto">{j.summary}</p>}
              <Points items={j.highlights} />
            </div>
          )}
        </li>
      ))}
    </ol>
  )
}

// Rectangles of unequal width, twelve tracks to a row: one tall and two stacked, then pairs.
const MOST = 12
function tracks(i, n) {
  if (n === 1) return [12, 1]
  if (n === 2) return i === 0 ? [7, 1] : [5, 1]
  if (i < 3) return i === 0 ? [7, 2] : [5, 1]
  if (i === n - 1 && (n - 3) % 2 === 1) return [8, 1]
  return [[4, 8, 7, 5][(i - 3) % 4], 1]
}

function Projects({ m }) {
  const all = m.pieces
  const shown = all.length > MOST ? all.slice(0, MOST - 1) : all
  const left = all.slice(shown.length)
  const n = shown.length
  const gap = n > 3 && (n - 3) % 2 === 1
  return (
    <ul className={s.projects}>
      {shown.map((p, i) => {
        const [w, h] = tracks(i, n)
        return (
          <li key={i} className={s.project} data-tall={h > 1 || w === 12 || n === 2 ? '' : undefined} style={{ '--w': w, '--h': h }}>
            {p.when && <p className={s.years}>{p.when}</p>}
            <h3 className={s.title} dir="auto">{p.name}</h3>
            {p.description && <p dir="auto">{p.description}</p>}
            <Points items={p.highlights} />
            {p.keywords.length > 0 && <p className={s.words} dir="auto">{p.keywords.join(', ')}</p>}
            {p.url && <Visit url={p.url} />}
          </li>
        )
      })}
      {gap && <li className={s.blank} aria-hidden="true" />}
      {left.length > 0 && (
        <li className={s.project} style={{ '--w': 12, '--h': 1 }}>
          <h3 className={s.title}>All work</h3>
          <ul className={s.rows}>
            {left.map((p, i) => (
              <li key={i}>
                <span className={s.years}>{p.when}</span>
                <span dir="auto">
                  {p.url ? <a className={s.inline} href={p.url}>{p.name}</a> : <b>{p.name}</b>}
                  {p.description && <> {p.description}</>}
                </span>
              </li>
            ))}
          </ul>
        </li>
      )}
    </ul>
  )
}

function Skills({ m }) {
  return (
    <div className={s.skills}>
      {m.skills.map((g, i) => (
        <div key={i} className={s.area}>
          {g.keywords.length > 0 && <h3 className={s.small} dir="auto">{g.name}</h3>}
          <ul className={s.boxes}>
            {(g.keywords.length ? g.keywords : [g.name]).map((k, j) => (
              <li key={j} dir="auto">{k}</li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  )
}

function Education({ m }) {
  return (
    <ol className={s.schools} data-few={m.schools.length < 3}>
      {m.schools.map((e, i) => (
        <li key={i}>
          <h3 className={s.title} dir="auto">{e.title || e.institution}</h3>
          <p>
            {e.title && <span dir="auto">{e.url ? <a className={s.inline} href={e.url}>{e.institution}</a> : e.institution}</span>}
            {e.when && <span className={s.years}>{e.when}</span>}
          </p>
        </li>
      ))}
    </ol>
  )
}

function Contact({ m }) {
  return (
    <ul className={s.links}>
      {m.links.map((l, i) => (
        <li key={i}>
          <a href={l.href}>
            <span className={s.big} dir="auto">{l.name}</span>
            <span className={s.address} dir="ltr"><Address text={l.text} /></span>
          </a>
        </li>
      ))}
    </ul>
  )
}

export const PARTS = { about: About, experience: Experience, projects: Projects, skills: Skills, education: Education, contact: Contact }
