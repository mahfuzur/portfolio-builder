import { host, paragraphs, period, place as where, plainUrl } from '../../lib/format'
import { CLOTH, TOOLS } from './places'
import { STALLS, widest } from './plan'
import s from './island.module.css'

const Text = ({ children, className }) => paragraphs(children).map((p, i) => <p key={i} className={className} dir="auto">{p}</p>)
const Arrow = ({ d = 'M12 4v15M6 13l6 6 6-6' }) => (
  <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d={d} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
)
const Title = ({ children }) => <h2 tabIndex={-1} dir="auto">{children}</h2>
const Points = ({ list }) => list.length > 0 && <ul className={s.points}>{list.map((h, i) => <li key={i} dir="auto">{h}</li>)}</ul>

export function Hero({ plan, resume, live, goTo }) {
  const { name, label, sentence } = plan.hero
  const town = where(resume.basics.location)
  const first = plan.places[1]
  return (
    <>
      <h1 tabIndex={-1} dir="auto" style={{ '--wide': (widest(name) * 1.03).toFixed(2) }}>{name}</h1>
      {label && <p className={s.label} dir="auto">{label}</p>}
      {town && <p className={label ? s.town : s.label} dir="auto">{town}</p>}
      {sentence && <p className={s.lead} dir="auto">{sentence}</p>}
      <a href={`#${first.id}`} className={s.walk} onClick={(e) => live && (e.preventDefault(), goTo(1))}>
        Walk the island
        <Arrow />
      </a>
      {live && <p className={s.hint} dir="ltr">Scroll or use the arrow keys to walk. Drag the island to look around.</p>}
    </>
  )
}

function Cottage({ place }) {
  return (
    <>
      <Title>{place.name}</Title>
      <Text className={s.said}>{place.why}</Text>
      <Text>{place.about}</Text>
    </>
  )
}

function Desk({ place }) {
  return (
    <>
      <Title>{place.name}</Title>
      <ol className={s.schools}>
        {place.schools.map((e, i) => (
          <li key={i}>
            <p className={s.when} dir="ltr">{period(e.startDate, e.endDate)}</p>
            <h3 dir="auto">{e.url ? <a href={e.url}>{e.institution}</a> : e.institution}</h3>
            {(e.studyType || e.area) && <p dir="auto">{[e.studyType, e.area].filter(Boolean).join(', ')}</p>}
          </li>
        ))}
      </ol>
    </>
  )
}

// One plot, one signboard. When neighbours share a plot the board has a page for each,
// turned by walking on or by the two buttons.
function Work({ place, page, toPage, live }) {
  const n = place.jobs.length
  return (
    <>
      {n > 1 && live && (
        <div className={s.pager}>
          <button type="button" aria-label="Earlier job" disabled={page === 0} onClick={() => toPage(page - 1)}><Arrow d="M15 5l-7 7 7 7" /></button>
          <span dir="ltr">{page + 1} of {n}</span>
          <button type="button" aria-label="Later job" disabled={page === n - 1} onClick={() => toPage(page + 1)}><Arrow d="M9 5l7 7-7 7" /></button>
        </div>
      )}
      <div className={s.pages}>
        {place.jobs.map((j, i) => (
          <article key={i} data-page={i} data-off={(live && i !== page) || undefined}>
            <p className={s.when} dir="ltr">{period(j.startDate, j.endDate)}</p>
            <Title>{j.position || j.name}</Title>
            {j.position && <p className={s.at} dir="auto">{j.url ? <a href={j.url}>{j.name}</a> : j.name}</p>}
            <Text>{j.summary}</Text>
            <Points list={j.highlights} />
          </article>
        ))}
      </div>
    </>
  )
}

function Outside({ place }) {
  return (
    <>
      <Title>{place.name}</Title>
      <Text className={place.text.length < 260 ? s.said : undefined}>{place.text}</Text>
      {place.interests.length > 0 && (
        <ul className={s.things}>
          {place.interests.map((x, i) => <li key={i} dir="auto">{x.name}{x.keywords.length > 0 && <span>{x.keywords.join(', ')}</span>}</li>)}
        </ul>
      )}
    </>
  )
}

function Side({ place }) {
  const { name, description, url } = place.project
  return (
    <>
      <p className={s.when}>On the side</p>
      <Title>{name}</Title>
      <Text>{description}</Text>
      {url && <a className={s.beam} href={url}>Visit <span dir="ltr">{host(url)}</span></a>}
    </>
  )
}

function Skills({ place }) {
  const { skills, how } = place
  return (
    <>
      <Title>{place.name}</Title>
      {skills.length > 0 && (
        <ul className={s.kinds}>
          {skills.map((k, i) => (
            <li key={i} style={{ '--tool': TOOLS[i % TOOLS.length] }}>
              <h3 dir="auto">{k.name}</h3>
              {k.keywords.length > 0 && <p dir="auto">{k.keywords.join(', ')}</p>}
            </li>
          ))}
        </ul>
      )}
      {how && skills.length > 0 && <h3 className={s.second}>How I work</h3>}
      <Text>{how}</Text>
    </>
  )
}

function Project({ p, i, light }) {
  const stall = i < STALLS
  const dates = period(p.startDate, p.endDate)
  const more = p.description || p.highlights.length > 0 || p.keywords.length > 0 || p.url || dates
  const head = (
    <>
      {stall && <i className={s.cloth} style={{ '--cloth': CLOTH[i % CLOTH.length] }} aria-hidden="true" />}
      <span dir="auto">{p.name}</span>
    </>
  )
  const lit = stall ? { onPointerEnter: () => light(`stall${i}`), onPointerLeave: () => light(null), onFocus: () => light(`stall${i}`), onBlur: () => light(null) } : {}
  if (!more) return <li className={s.plain} {...lit}>{head}</li>
  return (
    <li {...lit}>
      <details name="island-projects" data-project={i} open={i === 0}>
        <summary>{head}</summary>
        <div>
          {dates && <p className={s.when} dir="ltr">{dates}</p>}
          <Text>{p.description}</Text>
          <Points list={p.highlights} />
          {p.keywords.length > 0 && <p className={s.soft} dir="auto">{p.keywords.join(', ')}</p>}
          {p.url && <a className={s.link} href={p.url} aria-label={`${p.name}: ${plainUrl(p.url)}`}><span dir="ltr">{plainUrl(p.url)}</span></a>}
        </div>
      </details>
    </li>
  )
}

function Projects({ place, light }) {
  const { projects } = place
  return (
    <>
      <Title>{place.name}</Title>
      <ul className={s.stalls}>{projects.slice(0, STALLS).map((p, i) => <Project key={i} p={p} i={i} light={light} />)}</ul>
      {projects.length > STALLS && (
        <>
          <h3 className={s.second}>And {projects.length - STALLS} more</h3>
          <ul className={s.stalls}>{projects.slice(STALLS).map((p, i) => <Project key={i} p={p} i={i + STALLS} light={light} />)}</ul>
        </>
      )}
    </>
  )
}

function Gate({ place, resume, goTo, live }) {
  const { email, url, profiles } = resume.basics
  return (
    <>
      <Title>{place.name}</Title>
      {place.next && place.contact && <h3 className={s.second}>What comes next</h3>}
      <Text>{place.next}</Text>
      {place.contact && (
        <ul className={s.links}>
          {email && <li><a href={`mailto:${email}`} dir="ltr">{email}</a></li>}
          {url && <li><a href={url} rel="me" dir="ltr">{host(url)}</a></li>}
          {profiles.map((p, i) => <li key={i}><a href={p.url} rel="me"><bdi>{p.network || host(p.url)}</bdi>{p.username && <span dir="ltr">{p.username}</span>}</a></li>)}
        </ul>
      )}
      <a href="#island" className={s.on} onClick={(e) => live && (e.preventDefault(), goTo(0))}>Back to the morning</a>
    </>
  )
}

const CARDS = { cottage: Cottage, desk: Desk, work: Work, outside: Outside, side: Side, skills: Skills, projects: Projects, gate: Gate }

export default function Card({ place, next, ...rest }) {
  const Body = CARDS[place.kind]
  return (
    <>
      <Body place={place} {...rest} />
      {rest.live && next && (
        <a href={`#${next.id}`} className={s.on} onClick={(e) => { e.preventDefault(); rest.goTo(rest.index + 1) }}>
          <span dir="ltr">Walk on to <bdi>{next.name}</bdi></span>
          <Arrow d={rest.plan.rtl ? 'M20 12H5M11 6l-6 6 6 6' : 'M4 12h15M13 6l6 6-6 6'} />
        </a>
      )}
    </>
  )
}
