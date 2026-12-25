// What stands in a tile. `shape` is how much room it has: small (one cell), wide, tall, large
// (four cells or more) or open (the whole width, and as many rows as the text needs).
//
// Lines marked data-fit may be cut when the tile is too short for them; see fit.js.
import { useEffect, useState } from 'react'
import { paragraphs, plainUrl } from '../../lib/format'
import { Emblem, LinkMark, Pictogram, Streets } from './marks'
import { zoneOf } from './model'
import s from './bento.module.css'

const Out = ({ href, children }) => (
  <a className={s.out} href={href}>
    {children}
    <svg viewBox="0 0 12 12" width="11" height="11" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      <path d="M2.5 9.5l7-7M4 2.5h5.5V8" />
    </svg>
  </a>
)

const Points = ({ items }) =>
  items.length > 0 && (
    <ul className={s.points}>
      {items.map((t, i) => (
        <li key={i}>{t}</li>
      ))}
    </ul>
  )

const Tags = ({ items }) => (
  <ul className={s.tags}>
    {items.map((t, i) => (
      <li key={i} data-fit="whole">
        {t}
      </li>
    ))}
  </ul>
)

function About({ tile, m, shape }) {
  if (shape === 'small') return null
  if (shape !== 'open')
    return (
      <>
        {m.label && shape !== 'wide' && (
          <p data-fit className={s.label}>
            {m.label}
          </p>
        )}
        {(tile.line || m.label) && (
          <p data-fit className={s.lead}>
            {tile.line || (shape === 'wide' ? m.label : '')}
          </p>
        )}
      </>
    )
  return (
    <>
      {m.label && <p className={s.label}>{m.label}</p>}
      <div className={s.about}>
        {tile.text.length > 0 && (
          <div className={s.lead}>
            {tile.text.map((p, i) => (
              <p key={i}>{p}</p>
            ))}
          </div>
        )}
        {tile.notes.map(([title, text]) => (
          <section key={title}>
            <h3>{title}</h3>
            {paragraphs(text).map((p, i) => (
              <p key={i}>{p}</p>
            ))}
          </section>
        ))}
      </div>
    </>
  )
}

function Work({ tile, shape }) {
  const [now] = tile.jobs
  if (shape === 'small') return null
  if (shape === 'open')
    return (
      <ol className={s.jobs}>
        {tile.jobs.map((w, i) => (
          <li key={i}>
            <p className={s.when}>{w.when}</p>
            <h3>{w.role}</h3>
            {w.at && <p>{w.url ? <Out href={w.url}>{w.at}</Out> : w.at}</p>}
            {w.summary && <p className={s.gap}>{w.summary}</p>}
            <Points items={w.highlights} />
          </li>
        ))}
      </ol>
    )
  if (shape === 'large' && tile.jobs.length > 1)
    return (
      <ol className={`${s.roles} ${tile.jobs.length < 4 ? s.roomy : ''} ${tile.jobs.some((w) => w.when) ? '' : s.undated}`}>
        {tile.jobs.slice(0, 6).map((w, i) => (
          <li key={i} data-fit="whole">
            <span className={s.when}>{w.when}</span>
            <span>
              <b>{w.role}</b> {w.at && <span className={s.at}>{w.at}</span>}
            </span>
          </li>
        ))}
      </ol>
    )
  const before = tile.jobs[1]
  return (
    <>
      <p data-fit className={s.role}>
        {now.role}
      </p>
      {(now.at || now.when) && (
        <p data-fit className={s.under}>
          {now.at}
          {now.at && now.when && <span className={s.comma}>, </span>}
          {now.when && <span className={s.keep}>{now.when}</span>}
        </p>
      )}
      {now.summary && (
        <p data-fit className={s.gap}>
          {now.summary}
        </p>
      )}
      {shape === 'tall' && before && (
        <p data-fit="whole" className={s.before}>
          Before that: {[before.role, before.at].filter(Boolean).join(', ')}
        </p>
      )}
    </>
  )
}

function Project({ tile, shape }) {
  const p = tile.project
  if (shape === 'small') return null
  const facts = (
    <>
      {p.keywords.length > 0 && <Tags items={p.keywords} />}
      {p.url && (
        <p className={s.gap}>
          <Out href={p.url}>{plainUrl(p.url)}</Out>
        </p>
      )}
    </>
  )
  if (shape === 'open')
    return (
      <div className={s.project}>
        <div>
          {p.description && <p className={s.lead}>{p.description}</p>}
          {facts}
        </div>
        <Points items={p.highlights} />
      </div>
    )
  return (
    <>
      {p.description && (
        <p data-fit className={shape === 'large' ? s.lead : undefined}>
          {p.description}
        </p>
      )}
      {shape !== 'wide' &&
        p.highlights.slice(0, 2).map((t, i) => (
          <p data-fit key={i} className={s.result}>
            {t}
          </p>
        ))}
    </>
  )
}

function Skills({ tile, shape }) {
  if (shape === 'small') return <Tags items={tile.tags.slice(0, 5)} />
  if (shape === 'wide' || shape === 'tall') return <Tags items={tile.tags} />
  return (
    <div className={s.areas}>
      {tile.areas.map((a, i) => (
        <section key={i} data-group>
          {a.name && <h3>{a.name}</h3>}
          <Tags items={a.tags} />
        </section>
      ))}
    </div>
  )
}

function Education({ tile, shape }) {
  const [now, ...rest] = tile.schools
  if (shape === 'open')
    return (
      <ol className={s.jobs}>
        {tile.schools.map((e, i) => (
          <li key={i}>
            <p className={s.when}>{e.when}</p>
            <h3>{e.title}</h3>
            {e.kind && <p>{e.kind}</p>}
            {(e.at || e.url) && <p>{e.url ? <Out href={e.url}>{e.at || plainUrl(e.url)}</Out> : e.at}</p>}
          </li>
        ))}
      </ol>
    )
  if (shape === 'small') return null
  return (
    <>
      {now.at && (
        <p data-fit className={s.lead}>
          {now.at}
        </p>
      )}
      {now.when && (
        <p data-fit className={s.under}>
          {now.when}
        </p>
      )}
      {rest.slice(0, 3).map((e, i) => (
        <p data-fit="whole" key={i} className={i ? s.under : s.before}>
          {[e.kind, e.title, e.at, e.when].filter(Boolean).join(', ')}
        </p>
      ))}
    </>
  )
}

function More({ tile, shape }) {
  if (shape === 'small') return null
  if (shape === 'open')
    return (
      <ul className={s.jobs}>
        {tile.items.map((p, i) => (
          <li key={i}>
            {p.when && <p className={s.when}>{p.when}</p>}
            <h3>{p.url ? <Out href={p.url}>{p.name}</Out> : p.name}</h3>
            {p.text && <p className={s.gap}>{p.text}</p>}
          </li>
        ))}
      </ul>
    )
  return (
    <ul className={s.items}>
      {tile.items.map((p, i) => (
        <li key={i} data-fit={shape === 'large' ? 'whole' : ''}>
          <b>{p.name}</b>
          {shape === 'large' && p.text && <span>{p.text}</span>}
        </li>
      ))}
    </ul>
  )
}

const GRAPHEME = /^\P{M}\p{M}*/u
function Contact({ tile, shape, onOpen }) {
  const few = shape === 'small' && tile.links.length > 4
  const list = few ? tile.links.slice(0, 3) : tile.links
  const names = shape !== 'small'
  return (
    <ul className={names ? s.links : `${s.links} ${s.round}`}>
      {list.map((l, i) => (
        <li key={i} data-fit="whole">
          <a href={l.href} title={names ? undefined : `${l.label}: ${l.text}`}>
            <span className={s.disc} data-n={i % 4}>
              {l.kind === 'profile' ? <span aria-hidden="true">{l.label.match(GRAPHEME)?.[0] || '@'}</span> : <LinkMark kind={l.kind} />}
            </span>
            <span className={names ? s.linkText : s.sr}>
              <b>{l.label}</b> <span>{l.text}</span>
            </span>
          </a>
        </li>
      ))}
      {few && (
        <li>
          <button type="button" data-tool onClick={onOpen} aria-label={`Show all ${tile.links.length} links`}>
            <span className={s.disc}>+{tile.links.length - 3}</span>
          </button>
        </li>
      )}
    </ul>
  )
}

// How many hours a zone is ahead of this browser.
function ahead(zone, date) {
  const f = new Intl.DateTimeFormat('en-US', { timeZone: zone, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric' })
  const p = Object.fromEntries(f.formatToParts(date).map((x) => [x.type, Number(x.value)]))
  const there = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute)
  const here = date.getTime() - date.getTimezoneOffset() * 60000
  return Math.round((there - here) / 900000) / 4
}

function Clock({ tile, shape }) {
  const [now, setNow] = useState(null)
  const [zone, setZone] = useState(null)
  useEffect(() => {
    const z = zoneOf(tile)
    if (!z) return
    setZone(z)
    let timer
    const tick = () => {
      setNow(new Date())
      timer = setTimeout(tick, 60000 - (Date.now() % 60000) + 50)
    }
    tick()
    return () => clearTimeout(timer)
  }, [tile])
  if (!zone || !now) return null
  const time = new Intl.DateTimeFormat('en-GB', { timeZone: zone, hour: '2-digit', minute: '2-digit' }).format(now)
  const gap = ahead(zone, now)
  const size = Math.abs(gap)
  const hours = `${Number.isInteger(size) ? size : size.toFixed(2).replace(/0$/, '')} ${size === 1 ? 'hour' : 'hours'}`
  return (
    <p className={s.clock}>
      <b>{time}</b> local time
      {shape !== 'small' && <span>{gap === 0 ? 'The same time as yours' : `${hours} ${gap > 0 ? 'ahead of' : 'behind'} you`}</span>}
    </p>
  )
}

export function Mark({ tile, m }) {
  if (tile.kind === 'about') return <Emblem name={m.who} letters={m.initials} className={s.emblem} />
  if (tile.kind === 'location') return <Streets seed={tile.title} className={s.streets} />
  if (tile.kind === 'contact') return null
  return <Pictogram kind={tile.kind} mark={tile.mark} className={s.mark} />
}

// The few words under a title. They stay whatever the size.
export function Under({ tile, shape }) {
  if (tile.kind === 'project')
    return tile.project.when ? (
      <>
        <span className={s.word}>Project, </span>
        <span className={s.keep}>{tile.project.when}</span>
      </>
    ) : (
      'Project'
    )
  if (tile.kind === 'education') {
    const { kind, at } = tile.schools[0]
    return [kind, shape === 'small' && at].filter(Boolean).join(', ') || 'Education'
  }
  if (tile.kind === 'location') return tile.region
  return ''
}

const KINDS = { about: About, work: Work, project: Project, skills: Skills, education: Education, more: More, contact: Contact, location: Clock }
export function Content(props) {
  const Kind = KINDS[props.tile.kind]
  return <Kind {...props} />
}
