// The words of the design: what the panel says about the thing last touched, and the outline of everything.
// `act` selects something on the bench. The plain page has no bench and leaves it out.
import s from './molecule.module.css'

const both = (items) => items.map((x, i) => (i ? (i === items.length - 1 ? ' and ' : ', ') : '') + x).join('')

export const Dot = ({ tint }) => <i className={s.dot} style={{ background: `var(--${tint})` }} aria-hidden="true" />

const Out = ({ href, children }) => (href ? <a href={href} className={s.link}>{children}</a> : children)

const Heading = ({ as: H = 'h2', children }) => <H className={s.title} tabIndex={-1}>{children}</H>

// the words of the résumé that give a ball its place, marked where they stand
function Quote({ r }) {
  if (r.tag) return <q className={s.tag}>{r.text}</q>
  return (
    <q>
      {r.text.slice(0, r.at[0])}
      <mark>{r.text.slice(...r.at)}</mark>
      {r.text.slice(r.at[1])}
    </q>
  )
}

function Skills({ data, ids, act }) {
  if (!ids.length) return null
  return (
    <ul className={s.chips}>
      {ids.map((id) => {
        const k = data.skills[id]
        return (
          <li key={id}>
            {act ? (
              <button type="button" onClick={() => act({ type: 'skill', id })}>
                <Dot tint={k.tint} />
                {k.name}
              </button>
            ) : (
              <span>
                <Dot tint={k.tint} />
                {k.name}
              </span>
            )}
          </li>
        )
      })}
    </ul>
  )
}

function Projects({ data, ids, act }) {
  if (!ids.length) return null
  return (
    <ul className={s.rows}>
      {ids.map((id) => {
        const p = data.projects[id]
        return (
          <li key={id}>
            <button type="button" onClick={() => act({ type: 'project', id })}>
              <i className={s.bar} aria-hidden="true" />
              <span>{p.name}</span>
              {p.when && <small>{p.when}</small>}
            </button>
          </li>
        )
      })}
    </ul>
  )
}

const Points = ({ items }) => (items.length ? <ul className={s.points}>{items.map((x, i) => <li key={i}>{x}</li>)}</ul> : null)

const modelOf = (data, id) => data.models.find((m) => m.id === id)
const skillsOf = (m) => [...m.balls.map((b) => b.skill).filter(Boolean), ...m.more]

function Courses({ m, as: H = 'h3' }) {
  return m.courses.map((c) => (
    <div key={c.id} className={s.course}>
      <H>
        <Out href={c.url}>{c.name}</Out>
      </H>
      {(c.school || c.when) && (
        <p>
          {c.school}
          {c.school && c.when && ' · '}
          <bdi>{c.when}</bdi>
        </p>
      )}
    </div>
  ))
}

function ProjectText({ data, p, act, as }) {
  const job = p.job >= 0 && modelOf(data, `job-${p.job}`)
  return (
    <>
      <p className={s.over}>{[p.side ? 'Side project' : 'Project', p.when].filter(Boolean).join(' · ')}</p>
      <Heading as={as}>
        <Out href={p.url}>{p.name}</Out>
      </Heading>
      {p.text && <p>{p.text}</p>}
      <Points items={p.points} />
      {job && act && (
        <p className={s.quiet}>
          {p.how === 'years' ? 'Its years fall within the work at ' : 'Part of the work at '}
          <button type="button" className={s.inline} onClick={() => act({ type: 'model', id: job.id })}>
            {job.name}
          </button>
          .
        </p>
      )}
    </>
  )
}

function Contact({ data }) {
  if (!data.links.length) return null
  return (
    <ul className={s.contact}>
      {data.links.map((l, i) => (
        <li key={i}>
          <a href={l.href}>
            <span>{l.name}</span>
            <b>{l.text}</b>
          </a>
        </li>
      ))}
    </ul>
  )
}

/* ---------------------------------------------------------------- the panel */

const SAID = {
  school: 'One ball for each qualification.',
  skills: 'Every skill on the list. The plain sticks only hold them together.',
}

function ModelReading({ data, m, act }) {
  const ids = skillsOf(m)
  const over = [m.kind === 'job' ? 'Job' : m.kind === 'school' ? 'Study' : 'Model', m.when].filter(Boolean).join(' · ')
  return (
    <>
      <p className={s.over}>{over}</p>
      <Heading>
        <Out href={m.url}>{m.name}</Out>
      </Heading>
      {m.role && <p className={s.role}>{m.role}</p>}
      {m.text && <p>{m.text}</p>}
      <Points items={m.points} />
      {m.kind === 'school' && <Courses m={m} />}
      {SAID[m.kind] && <p className={s.quiet}>{SAID[m.kind]}</p>}
      {m.projects.length > 0 && (
        <>
          <h3 className={s.sub}>Sticks: projects</h3>
          <Projects data={data} ids={m.projects} act={act} />
        </>
      )}
      {ids.length > 0 && (
        <>
          <h3 className={s.sub}>Balls: skills{m.more.length ? ` (${m.more.length} more than the model holds)` : ''}</h3>
          <Skills data={data} ids={ids} act={act} />
        </>
      )}
    </>
  )
}

function SkillReading({ data, k, act, front }) {
  const family = data.families.find((f) => f.id === k.family)
  const models = [...k.uses].sort((a, b) => (b === front) - (a === front)).map((id) => modelOf(data, id))
  const jobs = models.filter((m) => m.kind === 'job').length
  const years = Math.round(k.months / 12)
  const total = data.models.filter((m) => m.kind === 'job').length
  return (
    <>
      <p className={s.over}>
        <Dot tint={k.tint} />
        {k.extra ? 'Named by a project' : k.group || family?.name}
      </p>
      <Heading>{k.name}</Heading>
      {jobs > 0 && (
        <p>
          In {jobs} of {total} {total === 1 ? 'job' : 'jobs'}
          {k.months > 0 && `, ${years > 1 ? `about ${years} years` : years === 1 ? 'about a year' : 'less than a year'}${jobs > 1 ? ' in all' : ''}`}.
        </p>
      )}
      {!models.length && (
        <p>
          {k.extra ? 'A project calls for it, but nothing else does' : 'On the list of skills, but no job or project here puts it into words'}, so it lies loose in the tray.
        </p>
      )}
      {models.map((m) => {
        const b = m.balls.find((x) => x.skill === k.id)
        return (
          <div key={m.id} className={s.where}>
            <h3>
              <button type="button" className={s.inline} onClick={() => act({ type: 'model', id: m.id, keep: true })} aria-current={m.id === front || undefined}>
                {m.name}
              </button>
              {m.when && <small>{m.when}</small>}
            </h3>
            {b?.reasons.map((r, i) => (
              <p key={i} className={s.why}>
                {r.project && (
                  <button type="button" className={s.inline} onClick={() => act({ type: 'project', id: r.project })}>
                    {r.source}
                  </button>
                )}
                <Quote r={r} />
              </p>
            ))}
          </div>
        )
      })}
    </>
  )
}

function StickReading({ data, m, stick, act }) {
  const [a, b] = [m.balls[stick.a], m.balls[stick.b]]
  const ends = [a, b].map((x) => x.name)
  if (!stick.projects.length)
    return (
      <>
        <p className={s.over}>Plain stick</p>
        <Heading>{both(ends)}</Heading>
        <p>
          {m.kind === 'school'
            ? 'Joined because they stand side by side in the same education.'
            : m.kind === 'job'
              ? `No single project here names both. The stick stands for the job: both belong to the work at ${m.name}.`
              : 'No single project here names both. The stick only holds the model together.'}
        </p>
        {[a, b].map((x) => x.reasons[0] && (
          <p key={x.id} className={s.why}>
            <span>{x.name}</span>
            <Quote r={x.reasons[0]} />
          </p>
        ))}
      </>
    )
  return stick.projects.map((id) => {
    const p = data.projects[id]
    return (
      <div key={id} className={s.held}>
        <ProjectText data={data} p={p} />
        <h3 className={s.sub}>Why it joins {both(ends)}</h3>
        {[a, b].map((x) => (
          <p key={x.id} className={s.why}>
            <button type="button" className={s.inline} onClick={() => act({ type: 'skill', id: x.skill })}>
              {x.name}
            </button>
            <Quote r={p.reasons[x.skill]} />
          </p>
        ))}
      </div>
    )
  })
}

function Key({ data, act }) {
  return (
    <>
      {data.families.map((f) => (
        <div key={f.id} className={s.family}>
          <h3>
            {act ? (
              <button type="button" className={s.inline} onClick={() => act({ type: 'family', id: f.id })}>
                <Dot tint={f.tint} />
                {f.name}
              </button>
            ) : (
              <>
                <Dot tint={f.tint} />
                {f.name}
              </>
            )}
          </h3>
          {act ? <Skills data={data} ids={f.skills} act={act} /> : <p>{f.skills.map((id) => data.skills[id].name).join(', ')}</p>}
        </div>
      ))}
    </>
  )
}

const About = ({ data }) => (
  <>
    {data.about.text.map((t, i) => <p key={i}>{t}</p>)}
    {data.about.notes.map(([h, t]) => (
      <div key={h} className={s.note}>
        <h3>{h}</h3>
        <p>{t}</p>
      </div>
    ))}
  </>
)

export function Reading({ data, sel, front, act }) {
  const m = modelOf(data, sel.type === 'model' ? sel.id : front)
  if (sel.type === 'skill') return <SkillReading data={data} k={data.skills[sel.id]} act={act} front={front} />
  if (sel.type === 'stick' && m) return <StickReading data={data} m={m} stick={m.sticks.find((x) => x.id === sel.id) || m.sticks[0]} act={act} />
  if (sel.type === 'project') {
    const p = data.projects[sel.id]
    return (
      <>
        <ProjectText data={data} p={p} act={act} />
        {p.needs.length > 0 && <h3 className={s.sub}>Called for</h3>}
        <Skills data={data} ids={p.needs} act={act} />
      </>
    )
  }
  if (sel.type === 'family') {
    const f = data.families.find((x) => x.id === sel.id)
    return (
      <>
        <p className={s.over}>
          <Dot tint={f.tint} />
          Colour key
        </p>
        <Heading>{f.name}</Heading>
        <Skills data={data} ids={f.skills} act={act} />
      </>
    )
  }
  if (sel.type === 'lid')
    return (
      <>
        <p className={s.over}>The lid of the kit</p>
        <Heading>{data.links.length ? 'Contact' : 'Colour key'}</Heading>
        <Contact data={data} />
        {data.links.length > 0 && data.families.length > 0 && <h3 className={s.sub}>Colour key</h3>}
        <Key data={data} act={act} />
      </>
    )
  if (sel.type === 'tray')
    return (
      <>
        <p className={s.over}>The tray</p>
        <Heading>Loose pieces</Heading>
        <Loose data={data} act={act} />
      </>
    )
  if (sel.type === 'about' || !m)
    return (
      <>
        <p className={s.over}>{[data.label, data.where].filter(Boolean).join(' · ') || 'About'}</p>
        <Heading>{data.name}</Heading>
        <About data={data} />
        <Contact data={data} />
      </>
    )
  return <ModelReading data={data} m={m} act={act} />
}

const Loose = ({ data, act }) => (
  <>
    {data.loose.projects.length > 0 && (
      <>
        <p>{data.loose.projects.length === 1 ? 'A project' : 'Projects'} that joined no two skills in writing:</p>
        <Projects data={data} ids={data.loose.projects} act={act} />
      </>
    )}
    {data.loose.skills.length > 0 && (
      <>
        <p>{data.loose.skills.length === 1 ? 'A skill' : 'Skills'} no job or project here puts into words:</p>
        <Skills data={data} ids={data.loose.skills} act={act} />
      </>
    )}
  </>
)

/* -------------------------------------------------------------- the outline */

// Everything, in writing. `picture` draws a model above its text on the plain page.
export function Outline({ data, act, picture }) {
  const jobs = data.models.filter((m) => m.kind === 'job' || m.kind === 'projects')
  const list = modelOf(data, 'skills')
  const school = modelOf(data, 'school')
  const inModel = new Set(jobs.flatMap((m) => m.projects))
  const rest = Object.values(data.projects).filter((p) => !inModel.has(p.id))
  const has = data.about.text.length + data.about.notes.length > 0
  return (
    <div className={s.outline}>
      {has && (
        <section>
          <h2>About</h2>
          <About data={data} />
        </section>
      )}
      {jobs.map((m) => (
        <section key={m.id}>
          {picture?.(m)}
          <div>
            <h2>
              {act ? (
                <button type="button" className={s.inline} onClick={() => act({ type: 'model', id: m.id })}>
                  {m.name}
                </button>
              ) : (
                <Out href={m.url}>{m.name}</Out>
              )}
            </h2>
            {(m.role || m.when) && (
              <p className={s.role}>
                {m.role}
                {m.role && m.when && ', '}
                <bdi>{m.when}</bdi>
              </p>
            )}
            {m.text && <p>{m.text}</p>}
            <Points items={m.points} />
            {skillsOf(m).length > 0 && <p className={s.quiet}>Skills: {skillsOf(m).map((id) => data.skills[id].name).join(', ')}</p>}
            {m.projects.map((id) => <Written key={id} data={data} p={data.projects[id]} />)}
          </div>
        </section>
      ))}
      {rest.length > 0 && (
        <section>
          <h2>{inModel.size ? 'More projects' : 'Projects'}</h2>
          {rest.map((p) => <Written key={p.id} data={data} p={p} />)}
        </section>
      )}
      {school && (
        <section>
          {picture?.(school)}
          <div>
            <h2>Education</h2>
            <Courses m={school} />
          </div>
        </section>
      )}
      {data.families.length > 0 && (
        <section>
          {list && picture?.(list)}
          <div>
            <h2>Skills</h2>
            <Key data={data} />
          </div>
        </section>
      )}
      {data.links.length > 0 && (
        <section>
          <h2>Contact</h2>
          <Contact data={data} />
        </section>
      )}
    </div>
  )
}

const Written = ({ data, p }) => (
  <div className={s.written}>
    <h3>
      <Out href={p.url}>{p.name}</Out>
      {p.when && <small>{p.when}</small>}
    </h3>
    {p.text && <p>{p.text}</p>}
    <Points items={p.points} />
    {p.needs.length > 0 && <p className={s.quiet}>{p.needs.length > 1 ? 'Joins' : 'Calls for'}: {p.needs.map((id) => data.skills[id].name).join(', ')}</p>}
  </div>
)
