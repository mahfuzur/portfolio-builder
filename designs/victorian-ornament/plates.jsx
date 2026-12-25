// What each plate holds.
import { host, plainUrl } from '../../lib/format'
import { billLine, initials, years } from './model'
import { Hand, Lozenge, Opening, Oval } from './pieces'
import s from './victorian.module.css'

export function Reader({ plate }) {
  return (
    <div className={s.prose}>
      {plate.reader.map((t, i) => (i ? <p key={i} dir="auto">{t}</p> : <Opening key={i} text={t} tall={7} />))}
    </div>
  )
}

// Entries, one below another. When none has a date there is no margin to keep for the years.
function Entries({ children, dated }) {
  return (
    <ol className={s.entries} data-undated={dated ? undefined : ''}>
      {children}
    </ol>
  )
}

const dated = (list) => list.some((x) => x.startDate || x.endDate)

// A job, or a work beyond the medallions: years in the margin, a hand pointing to it, and what there is to say.
function Entry({ when, title, by, url, text, points, tags }) {
  const Name = url ? 'a' : 'span'
  return (
    <li className={s.entry}>
      {when && (
        <span className={s.when}>
          <bdi dir="ltr">{when}</bdi>
        </span>
      )}
      <Hand className={s.point} />
      <div className={s.entryText}>
        <h3 dir="auto">
          {title && <span className={s.post}>{url && !by ? <a href={url}>{title}</a> : title}</span>}
          {by && (
            <span className={s.by}>
              {title ? 'at ' : ''}
              <Name href={url || undefined}>
                <bdi>{by}</bdi>
              </Name>
            </span>
          )}
        </h3>
        {text && <p dir="auto">{text}</p>}
        <Points list={points} />
        {tags?.length > 0 && <p className={s.tags}>{tags.join(', ')}</p>}
      </div>
    </li>
  )
}

function Points({ list }) {
  if (!list?.length) return null
  return (
    <ul className={s.points}>
      {list.map((h, i) => (
        <li key={i} dir="auto">
          {h}
        </li>
      ))}
    </ul>
  )
}

export function Work({ plate }) {
  return (
    <>
      <Opening text={plate.lead} />
      <Entries dated={dated(plate.work)}>
        {plate.work.map((j, i) => (
          <Entry key={i} when={years(j.startDate, j.endDate)} title={j.position} by={j.name} url={j.url} text={j.summary} points={j.highlights} />
        ))}
      </Entries>
    </>
  )
}

const tooLong = (name) => name.length > 32 || name.split(/\s+/).some((w) => w.length > 13)

export function Works({ plate, medallions }) {
  const shown = plate.projects.slice(0, medallions)
  const rest = plate.projects.slice(medallions)
  return (
    <>
      <Opening text={plate.lead} />
      <ul className={s.medallions}>
        {shown.map((p, i) => {
          const when = years(p.startDate, p.endDate)
          const long = tooLong(p.name)
          return (
            <li key={i}>
              {/* a name too long for the oval is set below it, and its initials take its place */}
              <Oval seed={`${p.name} ${i}`}>
                {long ? (
                  <span className={s.monogram} aria-hidden="true">
                    {initials(p.name)}
                  </span>
                ) : (
                  <h3 dir="auto" data-size={p.name.length > 20 ? 'small' : undefined}>
                    {p.name}
                  </h3>
                )}
                {when && <span className={s.medalYears} dir="ltr">{when}</span>}
              </Oval>
              {long && (
                <h3 className={s.under} dir="auto">
                  {p.name}
                </h3>
              )}
              {p.description && <p dir="auto">{p.description}</p>}
              <Points list={p.highlights} />
              {p.keywords.length > 0 && <p className={s.tags}>{p.keywords.join(', ')}</p>}
              {p.url && (
                <a className={s.see} href={p.url} aria-label={`${p.name}, at ${host(p.url)}`}>
                  {plainUrl(p.url).length > 30 ? host(p.url) : plainUrl(p.url)}
                </a>
              )}
            </li>
          )
        })}
      </ul>
      {rest.length > 0 && (
        <Entries dated={dated(rest)}>
          {rest.map((p, i) => (
            <Entry key={i} when={years(p.startDate, p.endDate)} title={p.name} url={p.url} text={p.description} points={p.highlights} tags={p.keywords} />
          ))}
        </Entries>
      )}
    </>
  )
}

// The playbill: a line for each group, the display face changing from line to line.
const FACES = ['fat', 'ewert', 'slim', 'small', 'shaded', 'wide']
const JOINS = ['and', 'with', 'also', 'and', 'together with']

export function Skills({ plate }) {
  return (
    <>
      <Opening text={plate.lead} />
      <ul className={s.bill}>
        {plate.skills.map((g, i) => {
          // the ornamented face is used for one line only
          const face = FACES[i < 6 ? i : [0, 2, 3, 4, 5][(i - 6) % 5]]
          const line = billLine(g.name, face === 'shaded' ? 'fat' : face)
          return (
            <li key={i}>
              {i > 0 && (
                <span className={s.join} aria-hidden="true">
                  {JOINS[(i - 1) % JOINS.length]}
                </span>
              )}
              <h3 className={s.billed} data-face={line.face === 'other' ? 'other' : face} style={{ '--em': line.em, '--word': line.word }} dir="auto">
                {g.name}
              </h3>
              {g.keywords.length > 0 && (
                <ul className={s.acts} data-style={i % 3}>
                  {g.keywords.map((k, j) => (
                    <li key={j} dir="auto">
                      {k}
                    </li>
                  ))}
                </ul>
              )}
            </li>
          )
        })}
      </ul>
    </>
  )
}

export function Education({ plate }) {
  return (
    <>
      <Opening text={plate.lead} />
      <ol className={s.schools}>
        {plate.education.map((e, i) => {
          const course = [e.studyType, e.area].filter(Boolean).join(', ')
          const when = years(e.startDate, e.endDate)
          return (
            <li key={i}>
              {i > 0 && <Lozenge className={s.parting} />}
              <h3 dir="auto">{e.url ? <a href={e.url}>{e.institution}</a> : e.institution}</h3>
              {course && (
                <>
                  <span className={s.hairline} />
                  <p className={s.course} dir="auto">
                    {course}
                  </p>
                </>
              )}
              {when && (
                <>
                  <span className={s.hairline} />
                  <p className={s.schoolYears} dir="ltr">{when}</p>
                </>
              )}
            </li>
          )
        })}
      </ol>
    </>
  )
}

export function Sundry({ plate }) {
  const lead = plate.sundry.findIndex((x) => x.text.length)
  return (
    <div className={s.sundry}>
      {plate.sundry.map((x, i) => (
        <section key={x.key} className={s.prose}>
          {i > 0 && <Lozenge className={s.parting} />}
          <h3>{x.title}</h3>
          {x.name && (
            <p className={s.sideName} dir="auto">
              {x.url ? <a href={x.url}>{x.name}</a> : x.name}
            </p>
          )}
          {x.text.map((t, j) => (i === lead && !j ? <Opening key={j} text={t} /> : <p key={j} dir="auto" data-short={t.length < 115 ? '' : undefined}>{t}</p>))}
          {x.list?.length > 0 && (
            <ul className={s.acts} data-style="0">
              {x.list.map((t, j) => (
                <li key={j} dir="auto">
                  {t}
                </li>
              ))}
            </ul>
          )}
        </section>
      ))}
    </div>
  )
}
