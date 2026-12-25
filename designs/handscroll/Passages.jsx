// The writing. Each part is a section: stretches of landscape (empty boxes the painter fills) and leaves of text.
import Seal, { NameSeal } from './Seal'
import { breadth, nameColumns, sealText } from './model'
import s from './handscroll.module.css'

const View = ({ units, scene, i = 0 }) => <div className={s.view} data-scene={scene} data-i={i} style={{ '--w': units }} aria-hidden="true" />

// Text in columns as tall as the paper. The painter's assistant measures how many it takes.
// under: what is painted along the foot of it
const Leaf = ({ children, narrow, under }) => (
  <div className={s.leaf} data-leaf="" data-narrow={narrow || undefined} data-under={under}>
    <div className={s.columns} data-columns="">
      {children}
    </div>
  </div>
)
const Title = ({ kind, children }) => (
  <h2 id={`${kind}-title`} data-ink="">
    {children}
  </h2>
)
const To = ({ url, children }) => (url ? <a href={url}>{children}</a> : children)

const About = ({ title, kind, papers }) => (
  <>
    <View scene="spring" units={146} />
    <Leaf under="river">
      <Title kind={kind}>{title}</Title>
      {papers.map((p, i) => (
        <div key={i} className={s.block}>
          {p.title && <h3 data-ink="">{p.title}</h3>}
          {p.text.map((t, k) => (
            <p key={k} data-ink="">
              {t}
            </p>
          ))}
          {p.list?.length > 0 && (
            <ul className={s.plain}>
              {p.list.map((t, k) => (
                <li key={k} data-ink="">
                  {t}
                </li>
              ))}
            </ul>
          )}
        </div>
      ))}
    </Leaf>
  </>
)

const Points = ({ list }) =>
  list.length > 0 && (
    <ul className={s.points}>
      {list.map((t, i) => (
        <li key={i} data-ink="">
          {t}
        </li>
      ))}
    </ul>
  )

const Experience = ({ title, kind, told, early, units }) => (
  <>
    <View scene="road" units={units} />
    <Leaf under="roadside">
      <Title kind={kind}>{title}</Title>
      {told.map((j, i) => (
        <article key={i} className={s.block}>
          <h3 data-ink="">
            {j.years && <span className={s.years}>{j.years}</span>}
            <To url={!j.by && j.url}>{j.title}</To>
          </h3>
          {j.by && (
            <p className={s.by} data-ink="">
              <To url={j.url}>{j.by}</To>
            </p>
          )}
          {j.summary && <p data-ink="">{j.summary}</p>}
          <Points list={j.highlights} />
        </article>
      ))}
      {early && (
        <article className={s.block}>
          <h3 data-ink="">
            {early.years && <span className={s.years}>{early.years}</span>}
            Earlier
          </h3>
          <ul className={s.points}>
            {early.list.map((j, i) => (
              <li key={i} data-ink="">
                {[j.title, j.by].filter(Boolean).join(', ')}
                {j.years && ` (${j.years})`}
              </li>
            ))}
          </ul>
        </article>
      )}
    </Leaf>
  </>
)

const Projects = ({ title, kind, works }) =>
  works.map((p, i) => (
    <div key={i} className={s.pair}>
      <View scene="village" i={i} units={66} />
      <Leaf under="river">
        {i === 0 && <Title kind={kind}>{title}</Title>}
        <article className={s.block}>
          <h3 data-ink="">
            {(p.years || p.side) && <span className={s.years}>{p.years || 'On the side'}</span>}
            <To url={p.url}>{p.name}</To>
          </h3>
          {p.description && <p data-ink="">{p.description}</p>}
          <Points list={p.highlights} />
          {p.keywords.length > 0 && (
            <p className={s.words} data-ink="">
              {p.keywords.join(', ')}
            </p>
          )}
        </article>
      </Leaf>
    </div>
  ))

const Skills = ({ title, kind, columns, trees }) =>
  columns.map((groups, i) => (
    <div key={i} className={s.pair}>
      <View scene="grove" i={i} units={trees[i % 3]} />
      <Leaf narrow>
        {i === 0 && <Title kind={kind}>{title}</Title>}
        {groups.map((g, k) => (
          <div key={k} className={s.block}>
            {g.name && <h3 data-ink="">{g.name}</h3>}
            <ul className={s.plain}>
              {g.keywords.map((w, j) => (
                <li key={j} data-ink="">
                  {w}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </Leaf>
    </div>
  ))

const Education = ({ title, kind, courses }) => (
  <>
    <View scene="study" units={122} />
    <Leaf under="mist">
      <Title kind={kind}>{title}</Title>
      {courses.map((c, i) => (
        <article key={i} className={s.block}>
          <h3 data-ink="">
            {c.years && <span className={s.years}>{c.years}</span>}
            <To url={!c.by && c.url}>{c.title}</To>
          </h3>
          {c.by && (
            <p className={s.by} data-ink="">
              <To url={c.url}>{c.by}</To>
            </p>
          )}
        </article>
      ))}
    </Leaf>
  </>
)

// The closing colophon: what comes next, and the seals of everyone who may be written to, which is one person.
const Contact = ({ title, kind, links, next }) => (
  <>
    <View scene="farewell" units={74} />
    <Leaf under="river">
      <Title kind={kind}>{title}</Title>
      {next.length > 0 && (
        <div className={s.block}>
          <h3 data-ink="">What I want next</h3>
          {next.map((t, i) => (
            <p key={i} data-ink="">
              {t}
            </p>
          ))}
        </div>
      )}
      <ul className={s.seals} data-few={links.length < 5 || undefined}>
        {links.map((l, i) => (
          <li key={i} data-press="">
            <a href={l.href}>
              <Seal seed={`${l.label} ${l.href}`} className={s.link} turn={[-2, 1.5, -1, 2.5][i % 4]}>
                <span style={{ '--n': Math.max(4, ...l.label.split(/\s+/).map(breadth)) }}>{l.label}</span>
              </Seal>
              <span className={s.address}>{l.text}</span>
            </a>
          </li>
        ))}
      </ul>
    </Leaf>
  </>
)

export const WRITTEN = { about: About, experience: Experience, projects: Projects, skills: Skills, education: Education, contact: Contact }

export function TitlePanel({ title }) {
  const columns = nameColumns(title.name)
  const widest = columns.map((c) => Math.max(...c.map(breadth)))
  return (
    <header className={s.title} data-title="" style={{ '--one': Math.max(...widest), '--all': widest.reduce((a, b) => a + b + 1.5, -1.5), '--rows': Math.max(...columns.map((c) => c.length)) + (columns.length > 1 ? 0.8 : 0), '--stack': columns.flat().length }} data-two={columns.length > 1 || undefined}>
      <div className={s.name}>
        <h1 data-name="">
          {columns.map((c, i) => (
            <span key={i} className={s.nameColumn}>
              {c.map((w, k) => (
                <span key={k} className={s.nameLine} data-line="">
                  <i data-base="" aria-hidden="true" />
                  <span>{w}</span>
                  {!/[-–]$/.test(w) && ' '}
                </span>
              ))}
            </span>
          ))}
        </h1>
      </div>
      <div className={s.under}>
        <div className={s.lines}>
          {title.label && (
            <p className={s.label} data-ink="">
              {title.label}
            </p>
          )}
          {title.line && (
            <p className={s.line} data-ink="">
              {title.line}
            </p>
          )}
          {title.place && (
            <p className={s.place} data-ink="">
              {title.place}
            </p>
          )}
        </div>
        <span className={s.press} data-press="first">
          <NameSeal letters={sealText(title.name)} seed={title.name} />
        </span>
      </div>
    </header>
  )
}
