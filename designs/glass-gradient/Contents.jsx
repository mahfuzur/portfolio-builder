import { useState } from 'react'
import { paragraphs, plainUrl } from '../../lib/format'
import { ROWS, TILES } from './model'
import s from './glass.module.css'

// A link, or plain text when there is no address for it. Only the front sheet's links are in the tab order.
const To = ({ href, tab, className, children }) =>
  href ? (
    <a className={className || s.link} href={href} tabIndex={tab}>
      {children}
    </a>
  ) : (
    children
  )
const Year = ({ children }) => (children ? <span className={s.year}>{children}</span> : null)
const Points = ({ items }) =>
  items.length > 0 && (
    <ul className={s.points}>
      {items.map((t, i) => (
        <li key={i}>{t}</li>
      ))}
    </ul>
  )

export function About({ sheet, name }) {
  return (
    <>
      <h1 className={s.name} id="gg-about">
        {name}
      </h1>
      {sheet.sentence && <p className={s.sentence}>{sheet.sentence}</p>}
      {sheet.text.map((p, i) => (
        <p key={i} className={s.para}>
          {p}
        </p>
      ))}
      {sheet.notes.length > 0 && (
        <dl className={s.notes} data-count={sheet.notes.length}>
          {sheet.notes.map(([title, text]) => (
            <div key={title}>
              <dt>{title}</dt>
              {paragraphs(text).map((p, i) => (
                <dd key={i}>{p}</dd>
              ))}
            </div>
          ))}
        </dl>
      )}
    </>
  )
}

function Experience({ sheet, tab }) {
  return (
    <ol className={s.rows}>
      {sheet.jobs.map((j, i) =>
        i < ROWS ? (
          <li key={i} className={s.row}>
            <div>
              <h3>{j.title}</h3>
              {j.at && (
                <p className={s.at}>
                  <To href={j.url} tab={tab}>
                    {j.at}
                  </To>
                </p>
              )}
              {paragraphs(j.summary).map((p, k) => (
                <p key={k} className={s.text}>
                  {p}
                </p>
              ))}
              <Points items={j.highlights} />
            </div>
            <Year>{j.when}</Year>
          </li>
        ) : (
          <li key={i} className={`${s.row} ${s.tight}`}>
            <div>
              <h3>{j.title}</h3>
              {j.at && <span>{j.at}</span>}
            </div>
            <Year>{j.when}</Year>
          </li>
        )
      )}
    </ol>
  )
}

function Tile({ p, tab }) {
  const head = (
    <>
      <h3>{p.more || !p.url ? p.name : <To href={p.url} tab={tab}>{p.name}</To>}</h3>
      {p.description && <p>{p.description}</p>}
    </>
  )
  if (!p.more)
    return (
      <li className={s.tile}>
        <div className={s.tileHead}>{head}</div>
      </li>
    )
  return (
    <li className={s.tile}>
      <details>
        <summary className={s.tileHead} tabIndex={tab}>
          {head}
        </summary>
        <div className={s.tileMore}>
          <Points items={p.highlights} />
          {p.keywords.length > 0 && (
            <ul className={s.pills}>
              {p.keywords.map((k, i) => (
                <li key={i}>{k}</li>
              ))}
            </ul>
          )}
          {(p.when || p.url) && (
            <p className={s.tileFoot}>
              <Year>{p.when}</Year>
              {p.url && (
                <a className={s.link} href={p.url} tabIndex={tab}>
                  {plainUrl(p.url)}
                </a>
              )}
            </p>
          )}
        </div>
      </details>
    </li>
  )
}

function Projects({ sheet, tab }) {
  const [all, setAll] = useState(false)
  const rest = sheet.tiles.length - TILES
  return (
    <>
      <ul className={s.tiles}>
        {sheet.tiles.slice(0, all ? undefined : TILES).map((p, i) => (
          <Tile key={i} p={p} tab={tab} />
        ))}
      </ul>
      {rest > 0 && !all && (
        <button type="button" className={`${s.button} ${s.showAll}`} tabIndex={tab} onClick={() => setAll(true)}>
          Show all {sheet.tiles.length}
        </button>
      )}
      {sheet.side && (
        <div className={s.side}>
          <p className={s.group}>Side project</p>
          <h3>
            <To href={sheet.side.url} tab={tab}>
              {sheet.side.name}
            </To>
          </h3>
          {sheet.side.description && <p className={s.text}>{sheet.side.description}</p>}
        </div>
      )}
    </>
  )
}

function Skills({ sheet }) {
  return sheet.groups.map((g, i) => (
    <div key={i} className={s.area}>
      {g.name && <h3>{g.name}</h3>}
      <ul className={s.pills}>
        {g.keywords.map((k, n) => (
          <li key={n}>{k}</li>
        ))}
      </ul>
    </div>
  ))
}

function Education({ sheet, tab }) {
  return (
    <ol className={s.rows}>
      {sheet.rows.map((e, i) => (
        <li key={i} className={s.row}>
          <div>
            <h3>{e.title}</h3>
            {e.at && (
              <p className={s.at}>
                <To href={e.url} tab={tab}>
                  {e.at}
                </To>
              </p>
            )}
          </div>
          <Year>{e.when}</Year>
        </li>
      ))}
    </ol>
  )
}

function Contact({ sheet, tab }) {
  return (
    <>
      <ul className={s.links}>
        {sheet.links.map((l, i) => (
          <li key={i}>
            <a href={l.href} tabIndex={tab}>
              <b>{l.name}</b>
              <span>{l.text}</span>
            </a>
          </li>
        ))}
      </ul>
      {sheet.where && <p className={s.where}>{sheet.where}</p>}
    </>
  )
}

export const CONTENTS = { about: About, experience: Experience, projects: Projects, skills: Skills, education: Education, contact: Contact }
