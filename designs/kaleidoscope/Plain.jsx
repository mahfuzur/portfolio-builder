// The whole résumé as one ordinary page. It is always in the document: out of sight for screen readers while the
// kaleidoscope is up, and in full when it is asked for, when scripts are off, or when there is no canvas.
import { useEffect, useState } from 'react'
import { paragraphs, period, plainUrl } from '../../lib/format'
import { Pattern } from './Still'
import s from './plain.module.css'

export default function Plain({ resume, m, shown, id, onBack, backRef }) {
  const { basics, work, projects, skills, education, interests, extras } = resume
  const has = (x) => m.sections.some((sec) => sec.id === x)
  // links in a text nobody can see must not take the focus
  // (only once scripts are running: without them this is the page, and Tab has to reach every link)
  const [running, setRunning] = useState(false)
  useEffect(() => setRunning(true), [])
  const quiet = shown || !running ? {} : { tabIndex: -1 }
  const link = (href, text) => (
    <a href={href} {...quiet}>
      {text || plainUrl(href)}
    </a>
  )
  const text = (t) => paragraphs(t).map((p, i) => <p key={i}>{p}</p>)
  const points = (list) => list.length > 0 && <ul>{list.map((h, i) => <li key={i}>{h}</li>)}</ul>
  const made = [...projects, ...(extras.sideProject.name ? [{ ...extras.sideProject, highlights: [], keywords: ['Side project'] }] : [])]
  const about = [
    ['Why', extras.why],
    ['How', extras.how],
    ['Outside work', extras.outside],
    ['What next', extras.next],
  ].filter(([, t]) => t)

  return (
    <article className={`${s.page} ${shown ? '' : s.tucked}`} dir={m.rtl ? 'rtl' : undefined}>
      <div className={s.column}>
        <header>
          <Pattern glass={m.glass} id={`${id}-still`} className={s.pattern} />
          <h1>{basics.name}</h1>
          {basics.label && <p className={s.label}>{basics.label}</p>}
          {m.where && <p className={s.small}>{m.where}</p>}
          {onBack && (
            <button type="button" ref={backRef} className={s.back} onClick={onBack} tabIndex={shown ? undefined : -1}>
              Back to the kaleidoscope
            </button>
          )}
        </header>
        {(basics.summary || about.length > 0 || interests.length > 0) && (
          <section>
            <h2>About</h2>
            {text(basics.summary)}
            {about.map(([h, t]) => (
              <div key={h}>
                <h3>{h}</h3>
                {text(t)}
              </div>
            ))}
            {interests.length > 0 && (
              <div>
                <h3>Interests</h3>
                {points(interests.map((x) => (x.keywords.length ? `${x.name}: ${x.keywords.join(', ')}` : x.name)))}
              </div>
            )}
          </section>
        )}
        {has('experience') && (
          <section>
            <h2>Experience</h2>
            {work.map((j, i) => (
              <div key={i}>
                <h3>{j.position || j.name}</h3>
                <p className={s.small}>{[j.position && j.name, period(j.startDate, j.endDate)].filter(Boolean).join(', ')}</p>
                {text(j.summary)}
                {points(j.highlights)}
                {j.url && <p>{link(j.url)}</p>}
              </div>
            ))}
          </section>
        )}
        {has('projects') && (
          <section>
            <h2>Projects</h2>
            {made.map((p, i) => (
              <div key={i}>
                <h3>{p.name}</h3>
                <p className={s.small}>{[p.keywords.join(', '), period(p.startDate, p.endDate)].filter(Boolean).join(', ')}</p>
                {text(p.description)}
                {points(p.highlights)}
                {p.url && <p>{link(p.url)}</p>}
              </div>
            ))}
          </section>
        )}
        {has('skills') && (
          <section>
            <h2>Skills</h2>
            {skills.map((g, i) => (
              <div key={i}>
                <h3>{g.name}</h3>
                {g.keywords.length > 0 && <p>{g.keywords.join(', ')}</p>}
              </div>
            ))}
          </section>
        )}
        {has('education') && (
          <section>
            <h2>Education</h2>
            {education.map((e, i) => (
              <div key={i}>
                <h3>{e.area || e.studyType || e.institution}</h3>
                <p className={s.small}>{[e.area && e.studyType, (e.area || e.studyType) && e.institution, period(e.startDate, e.endDate)].filter(Boolean).join(', ')}</p>
                {e.url && <p>{link(e.url)}</p>}
              </div>
            ))}
          </section>
        )}
        {has('contact') && (
          <section>
            <h2>Contact</h2>
            <ul className={s.links}>
              {m.links.map((l, i) => (
                <li key={i}>
                  {l.label}: {link(l.href, l.text)}
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </article>
  )
}
