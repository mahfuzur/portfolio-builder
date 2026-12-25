import { memo } from 'react'
import { paragraphs } from '../../lib/format'
import { entriesAt } from './model'
import s from './synopsis.module.css'

const COUNT = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine']
const Out = ({ href, children }) => (href ? <a href={href}>{children}</a> : children)

// The page's own words are English: they keep their order on a page that runs from right to left.
const Own = ({ children }) => (
  <bdi dir="ltr" className={s.own}>
    {children}
  </bdi>
)

function Text({ of }) {
  return paragraphs(of).map((p, i) => (
    <p key={i} dir="auto">
      {p}
    </p>
  ))
}

// A job, a school or a project in full.
export function Entry({ e, id }) {
  const undated = !e.dates
  return (
    <section className={s.entry} data-kind={e.kind} data-warm={e.warm || undefined} id={id}>
      <div className={s.head}>
        <h3 dir="auto">
          <Out href={e.url}>{e.name}</Out>
        </h3>
        {e.role && <p dir="auto">{e.role}</p>}
        <p className={s.dates}><Own>{undated ? 'No dates given' : e.dates[0].toUpperCase() + e.dates.slice(1)}</Own></p>
      </div>
      <div className={s.body}>
        <Text of={e.text} />
        {e.points.length > 0 && (
          <ul>
            {e.points.map((p, i) => (
              <li key={i} dir="auto">
                {p}
              </li>
            ))}
          </ul>
        )}
        {e.tags?.length > 0 && (
          <p className={s.tags} dir="auto">
            {e.tags.join(', ')}
          </p>
        )}
      </div>
    </section>
  )
}

function Part({ title, children, id }) {
  return (
    <section className={s.part} id={id}>
      <h3 className={s.head}>{title}</h3>
      <div className={s.body}>{children}</div>
    </section>
  )
}

const Side = ({ m }) => (
  <Part title="Side project">
    <p dir="auto">
      <b>
        <Out href={m.side.url}>{m.side.name}</Out>
      </b>
    </p>
    <Text of={m.side.text} />
  </Part>
)

export function Skills({ m }) {
  const most = Math.max(...m.rose.map((g) => g.by.length))
  const top = m.rose.filter((g) => g.by.length === most)
  return (
    <Part title="Skills">
      {most > 1 && top.length === 1 && (
        <p>
          <Own>
            Prevailing direction: <bdi>{top[0].name}</bdi>, named by {COUNT[most]?.toLowerCase() || most} entries on this chart.
          </Own>
        </p>
      )}
      <ol className={s.skills}>
        {m.rose.map((g, i) => (
          <li key={i} dir="auto">
            <b>{g.name}</b>
            {g.keywords.length > 0 && <p>{g.keywords.join(', ')}</p>}
          </li>
        ))}
      </ol>
    </Part>
  )
}

export function Links({ m }) {
  return (
    <ul className={s.links}>
      {m.links.map(([what, text, href], i) => (
        <li key={i}>
          <a href={href}>
            <span>{what}</span> <b>{text}</b>
          </a>
        </li>
      ))}
    </ul>
  )
}

export function About({ m }) {
  const { summary, extras } = m
  if (!summary && !extras.why) return m.label || m.city ? <Part title="About">{m.label ? <p dir="auto">{m.label}</p> : null}</Part> : null
  return (
    <Part title="About">
      <Text of={summary} />
      <Text of={extras.why} />
    </Part>
  )
}

export function Rest({ m }) {
  return (
    <>
      {m.extras.how && (
        <Part title="How I work">
          <Text of={m.extras.how} />
        </Part>
      )}
      {m.outside && (
        <Part title="Outside work">
          <Text of={m.outside} />
        </Part>
      )}
      {m.extras.next && (
        <Part title="Outlook">
          <Text of={m.extras.next} />
        </Part>
      )}
      {m.side && <Side m={m} />}
      {m.rose.length > 0 && <Skills m={m} />}
    </>
  )
}

function Key({ m }) {
  const jobs = m.systems.some((x) => x.kind === 'job')
  const highs = [m.systems.some((x) => x.kind === 'school') && 'a school', m.outside && 'life outside work'].filter(Boolean)
  const front = (warm) => (
    <svg viewBox="0 0 34 16" aria-hidden="true">
      <path d="M1 12H33" className={warm ? s.warm : s.cold} />
      <path d={warm ? 'M5 12A5 5 0 0 1 15 12ZM20 12A5 5 0 0 1 30 12Z' : 'M5 12L10 4L15 12ZM20 12L25 4L30 12Z'} className={warm ? s.warmFill : s.coldFill} />
    </svg>
  )
  if (!m.systems.length && !m.fronts.length) return null
  return (
    <Part title="Reading the chart">
      <ul className={s.key} data-narrow={!m.fronts.length || undefined}>
        {jobs && (
          <li>
            <b>L</b> <Own>a job, over the town named for the employer</Own>
          </li>
        )}
        {highs.length > 0 && (
          <li>
            <b>H</b> <Own>{highs.join(', or ')}</Own>
          </li>
        )}
        {m.fronts.length > 0 && (
          <li>
            <i>
              {front(false)}
              {m.fronts.length > 1 && front(true)}
            </i>
            <Own>a project, leaving in the year it finished{m.fronts.length > 1 && '. The two colours only tell neighbours apart'}</Own>
          </li>
        )}
      </ul>
      {m.years && m.systems.some((x) => x.dated) && <p><Own>{m.unit === 1 ? 'Each line round a centre is one year there.' : `Each line round a centre is ${COUNT[m.unit]?.toLowerCase() || m.unit} years there.`}</Own></p>}
    </Part>
  )
}

function Index({ m, onPick }) {
  const rows = [...m.systems.map((x) => ({ kind: 'system', x })), ...m.fronts.map((x) => ({ kind: 'front', x }))].sort((a, b) => a.x.start - b.x.start)
  if (rows.length < 2) return null
  return (
    <Part title="Everything on this chart">
      <ul className={s.index}>
        {rows.map(({ kind, x }) => (
          <li key={x.id}>
            <button type="button" onClick={() => onPick(kind, x.i)}>
              <b dir="auto">{x.name}</b> <span><Own>{x.dates || 'No dates given'}</Own></span>
            </button>
          </li>
        ))}
      </ul>
    </Part>
  )
}

function Synopsis({ m, stop, focus, onPick }) {
  if (focus) {
    const { kind, i } = focus
    if (kind === 'system') return <Entry e={m.systems[i]} />
    if (kind === 'front') return <Entry e={m.fronts[i]} />
    if (kind === 'side') return <Side m={m} />
    if (kind === 'skills') return <Skills m={m} />
    if (kind === 'outside')
      return (
        <Part title="Outside work">
          <Text of={m.outside} />
        </Part>
      )
    if (kind === 'contact')
      return (
        <Part title="Issued by">
          <Links m={m} />
        </Part>
      )
  }

  const here = entriesAt(m, stop)
  const full = [...here.systems, ...here.fronts]
  const under = here.underway.length > 0 && (
    <Part title="Under way">
      <ul className={s.index}>
        {here.underway.map((f) => (
          <li key={f.id}>
            <button type="button" onClick={() => onPick('front', f.i)}>
              <b dir="auto">{f.name}</b> <span><Own>{f.dates}</Own></span>
            </button>
          </li>
        ))}
      </ul>
    </Part>
  )
  if (stop.now)
    return (
      <>
        <About m={m} />
        {full.map((e) => (
          <Entry key={e.id} e={e} />
        ))}
        {under}
        <Rest m={m} />
        {m.links.length > 0 && (
          <div className={s.onlySmall}>
            <Part title="Issued by">
              <Links m={m} />
            </Part>
          </div>
        )}
        <Key m={m} />
        <Index m={m} onPick={onPick} />
      </>
    )

  // open water: nothing to say about it, only the way to what lies on either side
  if (!full.length && !under) {
    const before = [...m.systems].reverse().find((x) => x.to < stop.y)
    const after = m.systems.find((x) => x.from > stop.y)
    return (
      <Part title="Nearest on the chart">
        <ul className={s.index}>
          {[before, after].filter(Boolean).map((x) => (
            <li key={x.id}>
              <button type="button" onClick={() => onPick('system', x.i)}>
                <b dir="auto">{x.name}</b> <span><Own>{x.dates || 'No dates given'}</Own></span>
              </button>
            </li>
          ))}
        </ul>
      </Part>
    )
  }
  return (
    <>
      {here.systems.length > 1 && (
        <p className={s.shared}>
          <Own>
            {COUNT[here.systems.length] || here.systems.length} systems share the chart in {stop.say.replace('Step', 'step')}.
          </Own>
        </p>
      )}
      {full.map((e) => (
        <Entry key={e.id} e={e} />
      ))}
      {under}
    </>
  )
}

export default memo(Synopsis)

// The whole chart as a dated list, for when scripts are off or never arrive.
export function Printed({ m }) {
  return (
    <>
      <About m={m} />
      {[...m.systems, ...m.fronts]
        .sort((a, b) => a.start - b.start)
        .map((e) => (
          <Entry key={e.id} e={e} />
        ))}
      <Rest m={m} />
    </>
  )
}
