// The furniture of the platforms. All the words of the résumé are here, as ordinary headings, lists and links.
import { Fragment } from 'react'
import s from './night-train.module.css'

const Name = ({ url, children }) => (url ? <a href={url}>{children}</a> : children)
const Points = ({ items }) =>
  items.length > 0 && (
    <ul className={s.points}>
      {items.map((h, i) => (
        <li key={i}>{h}</li>
      ))}
    </ul>
  )

// years run the same way in every script
const Years = ({ children }) => <bdi dir="ltr">{children}</bdi>

// a long address may break after a slash
const breaks = (text) =>
  text.split(/(?<=[/@])/).map((part, i) => (
    <Fragment key={i}>
      {i > 0 && <wbr />}
      {part}
    </Fragment>
  ))

// ---- About: a notice board outside the waiting room -----------------------

const WaitingRoom = ({ papers }) => (
  <div className={s.board} data-n={Math.min(papers.length, 4)}>
    <p className={s.plate} aria-hidden="true">
      Waiting room
    </p>
    <div className={s.papers}>
      {papers.map((p, i) => (
        <article key={i} className={s.notice} data-lead={!p.title || undefined}>
          {p.title && <h3>{p.title}</h3>}
          {p.text.map((t, k) => (
            <p key={k}>{p.link && k === 0 ? <a href={p.link}>{t}</a> : t}</p>
          ))}
          {p.list?.length > 0 && (
            <ul className={s.tags}>
              {p.list.map((t, k) => (
                <li key={k}>{t}</li>
              ))}
            </ul>
          )}
        </article>
      ))}
    </div>
  </div>
)

// ---- Experience: the timetable --------------------------------------------

function Timetable({ sheets, earlier }) {
  const jobs = sheets.flat()
  const told = jobs.some((j) => j.summary || j.highlights.length)
  const dated = jobs.some((j) => j.years)
  return (
    <div className={s.sheets} data-n={sheets.length} data-told={told || undefined} data-dated={dated || undefined}>
      {sheets.map((list, n) => (
        <div key={n} className={s.sheet}>
          <p className={s.head} aria-hidden="true">
            <b>Timetable</b> <span>{n ? 'Continued' : jobs.length > 1 ? 'Latest first' : ''}</span>
          </p>
          <ol>
            {list.map((j, i) => (
              <li key={i}>
                {dated && (
                  <p className={s.years}>
                    <Years>{j.years}</Years>
                  </p>
                )}
                <div className={s.role}>
                  <h3>{j.title}</h3>
                  {j.by ? (
                    <p>
                      <Name url={j.url}>{j.by}</Name>
                    </p>
                  ) : (
                    j.url && (
                      <p>
                        <a href={j.url}>Website</a>
                      </p>
                    )
                  )}
                </div>
                {(j.summary || j.highlights.length > 0) && (
                  <div className={s.calls}>
                    {j.summary && <p>{j.summary}</p>}
                    <Points items={j.highlights} />
                  </div>
                )}
              </li>
            ))}
          </ol>
          {earlier && n === sheets.length - 1 && (
            <p className={s.earlier}>
              <b>Earlier services</b> {earlier.years && <Years>{earlier.years}</Years>} {earlier.names}
            </p>
          )}
        </div>
      ))}
    </div>
  )
}

// ---- Projects: the porter's trolley ---------------------------------------

const Wheel = ({ x }) => (
  <g transform={`translate(${x} 30)`}>
    <circle r="22" fill="#0b0d18" />
    <circle r="17" fill="none" stroke="#6b5a48" strokeWidth="3" />
    <path d="M-17 0h34M0-17v34M-12-12l24 24M12-12l-24 24" stroke="#6b5a48" strokeWidth="2.4" />
    <circle r="4.5" fill="#b8925f" />
  </g>
)

const Trolley = ({ trolleys }) =>
  trolleys.map((load, t) => (
    <div key={t} className={s.trolley} data-n={load.length}>
      <ul className={s.cases}>
        {load.map((p, i) => (
          <li key={i} className={s.case} data-look={(t * 3 + i) % 5} data-side={p.side || undefined}>
            <article className={s.label}>
              {(p.years || p.side) && <p className={s.when}>{p.side ? 'On the side' : <Years>{p.years}</Years>}</p>}
              <h3>
                <Name url={p.url}>{p.name}</Name>
              </h3>
              {p.description && <p>{p.description}</p>}
              <Points items={p.highlights} />
              {p.keywords.length > 0 && <p className={s.keys}>{p.keywords.join(', ')}</p>}
            </article>
          </li>
        ))}
      </ul>
      <div className={s.deck} aria-hidden="true">
        <svg viewBox="0 0 52 52">
          <Wheel x={26} />
        </svg>
        <svg viewBox="0 0 52 52">
          <Wheel x={26} />
        </svg>
      </div>
    </div>
  ))

// ---- Skills: the kiosk ----------------------------------------------------

const Kiosk = ({ shelves, how }) => (
  <div className={s.shop} data-how={how.length > 0 || undefined}>
    <div className={s.kiosk}>
      <div className={s.awning} aria-hidden="true" />
      <div className={s.shelves}>
        {shelves.map((g, i) => (
          <div key={i} className={s.shelf}>
            {g.name && <h3>{g.name}</h3>}
            {g.keywords.length > 0 && (
              <ul>
                {g.keywords.map((k, n) => (
                  <li key={n} className={s.jar} data-look={(i * 2 + n * 3) % 5}>
                    <span>{k}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        ))}
      </div>
      <div className={s.counter} aria-hidden="true" />
    </div>
    {how.length > 0 && (
      <article className={s.slip}>
        <h3>How I work</h3>
        {how.map((t, i) => (
          <p key={i}>{t}</p>
        ))}
      </article>
    )}
  </div>
)

// ---- Education: the school bell -------------------------------------------

const Halt = ({ courses }) => (
  <div className={s.school}>
    <svg className={s.bell} viewBox="0 0 120 230" aria-hidden="true" focusable="false">
      <path d="M20 230V34h9v196zM12 230h26v-7H12zM20 40h72v7H20zM29 76l32-29h9L29 86z" fill="#3b2a1e" />
      <path d="M12 34l48-22 46 22v5H12z" fill="#14202a" />
      <g className={s.swing}>
        <path d="M77 46h6v10h-6z" fill="#8a6b46" />
        <path d="M80 54c14 0 16 12 17 28 1 9 5 13 9 17H54c4-4 8-8 9-17 1-16 3-28 17-28z" fill="#c79a5a" />
        <path d="M71 60c-5 6-4 18-6 26l-4 9h8c3-8 1-25 2-35z" fill="#f0d29b" opacity=".7" />
        <path d="M54 99h52v4H54z" fill="#8a6b46" />
        <circle cx="80" cy="107" r="5.5" fill="#6b4f30" />
        <path d="M79 112h2v64h-2zM77 174h6v12h-6z" fill="#d8c9a8" />
      </g>
    </svg>
    <ul className={s.courses}>
      {courses.map((c, i) => (
        <li key={i}>
          {c.years && (
            <p className={s.years}>
              <Years>{c.years}</Years>
            </p>
          )}
          <div>
            <h3>{c.title}</h3>
            {(c.by || c.url) && (
              <p>
                <Name url={c.url}>{c.by || 'Website'}</Name>
              </p>
            )}
          </div>
        </li>
      ))}
    </ul>
  </div>
)

// ---- Contact: enamel signs at the end of the line --------------------------

const Signs = ({ links, next }) => (
  <div className={s.terminus} data-next={next.length > 0 || undefined}>
    <ul className={s.signs} data-n={Math.min(links.length, 5)}>
      {links.map((l, i) => {
        const inner = (
          <>
            <b>{l.label}</b> <span>{breaks(l.text)}</span>
          </>
        )
        return (
          <li key={i} data-look={i % 4}>
            {l.href ? <a href={l.href}>{inner}</a> : <p>{inner}</p>}
          </li>
        )
      })}
    </ul>
    {next.length > 0 && (
      <article className={s.notice} data-onward="">
        <h3>Next</h3>
        {next.map((t, i) => (
          <p key={i}>{t}</p>
        ))}
      </article>
    )}
  </div>
)

export const FURNITURE = { about: WaitingRoom, experience: Timetable, projects: Trolley, skills: Kiosk, education: Halt, contact: Signs }
