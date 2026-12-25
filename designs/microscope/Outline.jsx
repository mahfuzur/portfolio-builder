// Everything on the slide as headed lists: for screen readers, for print, for a page without
// scripts or graphics, and for anyone who presses "Read as text".
import { host, paragraphs, period, place, plainUrl } from '../../lib/format'
import { T } from './Notes'
import s from './microscope.module.css'

const Text = ({ children }) => paragraphs(children).map((t, i) => <p key={i} dir="auto">{t}</p>)
const Points = ({ items }) =>
  items.length > 0 && (
    <ul className={s.points}>
      {items.map((t, i) => (
        <li key={i}><T>{t}</T></li>
      ))}
    </ul>
  )

export default function Outline({ resume, parts, reachable }) {
  const { basics, work, projects, skills, education, interests, extras } = resume
  const has = (k) => parts.includes(k)
  const A = ({ href, children }) => (
    <a href={href} tabIndex={reachable ? undefined : -1}>
      {children}
    </a>
  )
  const Item = ({ title, meta, children }) => (
    <li>
      <h3><T>{title}</T></h3>
      {meta && <p className={s.meta}><T>{meta}</T></p>}
      {children}
    </li>
  )
  const join = (...x) => x.filter(Boolean).join(', ')
  const side = extras.sideProject
  const more = [
    ['Why this work', extras.why],
    ['Way of working', extras.how],
    ['What comes next', extras.next],
    ['Outside work', extras.outside],
  ].filter(([, t]) => t)

  return (
    <>
      {has('about') && (
        <section id="read-about">
          <h2>About</h2>
          {(basics.label || place(basics.location)) && <p className={s.meta}>{join(basics.label, place(basics.location))}</p>}
          <Text>{basics.summary}</Text>
          {(more.length > 0 || side.name || interests.length > 0) && (
            <ul>
              {more.map(([k, t]) => (
                <Item key={k} title={k}>
                  <Text>{t}</Text>
                </Item>
              ))}
              {side.name && (
                <Item title={side.name} meta="Side project">
                  <Text>{side.description}</Text>
                  {side.url && (
                    <p>
                      <A href={side.url}>{plainUrl(side.url)}</A>
                    </p>
                  )}
                </Item>
              )}
              {interests.length > 0 && (
                <Item title="Interests">
                  <Points items={interests.map((x) => (x.keywords.length ? `${x.name}: ${x.keywords.join(', ')}` : x.name))} />
                </Item>
              )}
            </ul>
          )}
        </section>
      )}
      {has('experience') && (
        <section id="read-experience">
          <h2>Experience</h2>
          <ul>
            {work.map((w, i) => (
              <Item key={i} title={w.name} meta={join(w.position, period(w.startDate, w.endDate))}>
                <Text>{w.summary}</Text>
                <Points items={w.highlights} />
                {w.url && (
                  <p>
                    <A href={w.url}>{plainUrl(w.url)}</A>
                  </p>
                )}
              </Item>
            ))}
          </ul>
        </section>
      )}
      {has('projects') && (
        <section id="read-projects">
          <h2>Projects</h2>
          <ul>
            {projects.map((x, i) => (
              <Item key={i} title={x.name} meta={period(x.startDate, x.endDate)}>
                <Text>{x.description}</Text>
                <Points items={x.highlights} />
                {x.keywords.length > 0 && <p className={s.meta}>{x.keywords.join(', ')}</p>}
                {x.url && (
                  <p>
                    <A href={x.url}>{plainUrl(x.url)}</A>
                  </p>
                )}
              </Item>
            ))}
          </ul>
        </section>
      )}
      {has('skills') && (
        <section id="read-skills">
          <h2>Skills</h2>
          <ul>
            {skills.map((g, i) => (
              <Item key={i} title={g.name}>
                <Points items={g.keywords} />
              </Item>
            ))}
          </ul>
        </section>
      )}
      {has('education') && (
        <section id="read-education">
          <h2>Education</h2>
          <ul>
            {education.map((e, i) => {
              const degree = [e.studyType, e.area].filter(Boolean).join(' in ')
              return (
                <Item key={i} title={degree || e.institution} meta={join(degree && e.institution, period(e.startDate, e.endDate))}>
                  {e.url && (
                    <p>
                      <A href={e.url}>{plainUrl(e.url)}</A>
                    </p>
                  )}
                </Item>
              )
            })}
          </ul>
        </section>
      )}
      {has('contact') && (
        <section id="read-contact">
          <h2>Contact</h2>
          <ul className={s.links}>
            {basics.email && (
              <li>
                Email <A href={`mailto:${basics.email}`}>{basics.email}</A>
              </li>
            )}
            {basics.url && (
              <li>
                Website <A href={basics.url}>{plainUrl(basics.url)}</A>
              </li>
            )}
            {basics.profiles
              .filter((x) => x.url)
              .map((x, i) => (
                <li key={i}>
                  {x.network || host(x.url)} <A href={x.url}>{x.username || plainUrl(x.url)}</A>
                </li>
              ))}
          </ul>
        </section>
      )}
    </>
  )
}
