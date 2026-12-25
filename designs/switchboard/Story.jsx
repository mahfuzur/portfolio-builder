// The words: what one item says, the story of a call, and the whole board on paper.
import { plainUrl } from '../../lib/format'
import s from './switchboard.module.css'

// "Landscape architect · 2016–2021". Years read from left to right in every script.
const Facts = ({ list }) => {
  const own = list.filter(Boolean)
  return (
    own.length > 0 && (
      <p className={s.facts}>
        {own.map((t, i) => (
          <span key={i}>
            {i > 0 && ' · '}
            <bdi>{/^[\d–]*(now)?$/.test(t) ? <span dir="ltr">{t}</span> : t}</bdi>
          </span>
        ))}
      </p>
    )
  )
}

const PAPER = { skill: 'Skill', job: 'Experience', project: 'Project', study: 'Education', line: 'Outside line' }

// A line of the résumé with the words that make the connection marked in it.
export function Line({ link }) {
  const { line, mark } = link
  if (!mark) return line
  return (
    <>
      {line.slice(0, mark[0])}
      <mark>{line.slice(mark[0], mark[1])}</mark>
      {line.slice(mark[1])}
    </>
  )
}

// Everything the résumé says about one job, project, course or skill.
export function Item({ x, brief }) {
  return (
    <>
      <Facts list={[x.role, x.small]} />
      {(x.text || []).map((t, i) => (
        <p key={i}>{t}</p>
      ))}
      {!brief && x.points?.length > 0 && (
        <ul className={s.points}>
          {x.points.map((t, i) => (
            <li key={i}>{t}</li>
          ))}
        </ul>
      )}
      {x.tags?.length > 0 && <p className={s.facts}>{x.tags.join(' · ')}</p>}
      {x.url && (
        <p>
          <a className={s.link} href={x.url}>
            {plainUrl(x.url)}
          </a>
        </p>
      )}
    </>
  )
}

function Partners({ m, of, except, title, onPick }) {
  const list = m.items[of].partners.filter((id) => id !== except)
  if (!list.length) return null
  return (
    <div className={s.partners}>
      <span>{title}</span>
      <ul>
        {list.map((id) => (
          <li key={id}>
            <button type="button" onClick={() => onPick(of, id)}>
              {m.items[id].name}
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}

export function Story({ m, call, read, onRead, onPick }) {
  if (!call)
    return (
      <>
        <h2 className={s.storyTitle}>All lines free</h2>
        <p>
          {m.pairable
            ? 'Press a skill, then a piece of work, and a cord runs between them. Or carry the plugs there yourself.'
            : 'Press any socket and its story is told here. Or carry a plug to it yourself.'}
        </p>
      </>
    )
  const a = m.items[call.a]
  const b = call.b && m.items[call.b]

  if (read || !b) {
    const x = m.items[read] || a
    return (
      <>
        <p className={s.kicker}>{x.side ? 'Side project' : PAPER[x.kind]}</p>
        <h2 className={s.storyTitle}>{x.name}</h2>
        {x.kind === 'line' ? (
          <p>
            <a className={s.link} href={x.href}>
              {x.text}
            </a>
          </p>
        ) : x.kind === 'skill' ? (
          <p>{x.partners.length ? 'Here is where it was used.' : x.group ? `Listed under ${x.group}. No single job or project here names it.` : 'No single job or project here names it.'}</p>
        ) : (
          <Item x={x.side ? { ...x, small: '' } : x} />
        )}
        <Partners m={m} of={x.id} except={read && b ? (read === a.id ? b.id : a.id) : undefined} title={x.kind === 'skill' ? 'Lines to' : 'Lines from'} onPick={onPick} />
      </>
    )
  }

  if (!call.link)
    return (
      <>
        <p className={s.kicker}>No line here</p>
        <h2 className={s.storyTitle}>
          {a.name} <i>and</i> {b.name}
        </h2>
        {!a.partners.length && !b.partners.length && <p>These two are not on the same line. Each has its own story.</p>}
        <Partners m={m} of={a.id} title={`${a.name}, lines to`} onPick={onPick} />
        <Partners m={m} of={b.id} title={`${b.name}, lines from`} onPick={onPick} />
        <p className={s.more}>
          <button type="button" onClick={() => onRead(b.id)}>
            Read about {b.name}
          </button>
        </p>
      </>
    )

  return (
    <>
      <p className={s.kicker} data-on="">
        Connected
      </p>
      <h2 className={s.storyTitle}>
        {a.name} <i>to</i> {b.name}
      </h2>
      <p className={s.quote}>
        <Line link={call.link} />
      </p>
      <Facts list={[b.role, b.small, call.link.tag && `Tagged “${call.link.tag}”`]} />
      <div className={s.foot}>
        <Partners m={m} of={a.id} except={b.id} title="Also goes to" onPick={onPick} />
        <p className={s.more}>
          <button type="button" onClick={() => onRead(b.id)}>
            All about {b.name}
          </button>
        </p>
      </div>
    </>
  )
}

// What is said aloud when the lamps change.
export function spoken(m, call) {
  if (!call || !call.home) return ''
  const a = m.items[call.a]
  const b = call.b && m.items[call.b]
  if (!b) {
    const to = a.partners.map((id) => m.items[id].name)
    return `${a.name} is plugged in.${to.length ? ` Lines to ${to.join(', ')}.` : ''}`
  }
  return call.link ? `Connected: ${a.name} to ${b.name}. ${call.link.line}` : `No line between ${a.name} and ${b.name}.`
}

/* ------------------------------------------------------ the board on paper */

export function Paper({ m }) {
  const used = (x) => x.partners.map((id) => m.items[id]).filter((k) => k.kind === 'skill')
  const Entry = ({ x }) => (
    <li>
      <h4>{x.name}</h4>
      <Item x={x} />
      {used(x).length > 0 && <p className={s.used}>Skills: {used(x).map((k) => k.name).join(', ')}</p>}
    </li>
  )
  return (
    <>
      {(m.label || m.where || m.lead) && (
        <section>
          <h3>About</h3>
          {(m.label || m.where) && <p className={s.facts}>{[m.label, m.where].filter(Boolean).join(' · ')}</p>}
          {[m.lead, ...m.rest].filter(Boolean).map((t, i) => (
            <p key={i}>{t}</p>
          ))}
        </section>
      )}
      {m.jobs.length > 0 && (
        <section>
          <h3>Experience</h3>
          <ul>
            {m.jobs.map((x) => (
              <Entry key={x.id} x={x} />
            ))}
          </ul>
        </section>
      )}
      {m.made.length > 0 && (
        <section>
          <h3>Projects</h3>
          <ul>
            {m.made.map((x) => (
              <Entry key={x.id} x={x} />
            ))}
          </ul>
        </section>
      )}
      {m.groups.length > 0 && (
        <section>
          <h3>Skills</h3>
          <dl>
            {m.groups.map((g, i) => (
              <div key={i}>
                {g.name && <dt>{g.name}</dt>}
                <dd>{g.items.map((k) => k.name).join(', ')}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}
      {m.studies.length > 0 && (
        <section>
          <h3>Education</h3>
          <ul>
            {m.studies.map((x) => (
              <Entry key={x.id} x={x} />
            ))}
          </ul>
        </section>
      )}
      {m.back.map(([title, text]) => (
        <section key={title}>
          <h3>{title}</h3>
          <p>{text}</p>
        </section>
      ))}
      {m.outside.length > 0 && (
        <section>
          <h3>Contact</h3>
          <dl>
            {m.outside.map((c) => (
              <div key={c.id}>
                <dt>{c.name}</dt>
                <dd>
                  <a className={s.link} href={c.href}>
                    {c.text}
                  </a>
                </dd>
              </div>
            ))}
          </dl>
        </section>
      )}
    </>
  )
}
