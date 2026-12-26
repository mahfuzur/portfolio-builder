// The paper slip: what is written about the shard or the seam that was chosen. And the same words as one list,
// for reading straight through, for visitors without scripts and for print.
import { Fragment } from 'react'
import { plainUrl } from '../../lib/format'
import s from './kintsugi.module.css'
import { firstSentence } from './model'

const Paras = ({ text }) => text.map((t, i) => <p key={i} dir="auto">{t}</p>)
const Points = ({ items }) =>
  items?.length > 0 && (
    <ul className={s.points}>
      {items.map((t, i) => (
        <li key={i} dir="auto">{t}</li>
      ))}
    </ul>
  )
const Link = ({ url }) =>
  url ? (
    <p className={s.link}>
      <a href={url} dir="ltr">{plainUrl(url)}</a>
    </p>
  ) : null

// what was done in one period or project, without its heading
const Work = ({ x }) => (
  <>
    <Paras text={x.text} />
    <Points items={x.points} />
    {x.tags?.length > 0 && <p className={s.small} dir="auto">{x.tags.join(' · ')}</p>}
    {x.list && (
      <ul className={s.within}>
        {x.list.map((y, i) => (
          <li key={i}>
            <b dir="auto">{y.title}</b>
            {(y.at || y.when) && <span className={s.small} dir="auto">{[y.at, y.when].filter(Boolean).join(' · ')}</span>}
            <Work x={y} />
          </li>
        ))}
      </ul>
    )}
    <Link url={x.url} />
  </>
)

// on the slip these stand right under the name; in the list they stand under its own heading
const About = ({ m, as: Head = 'h3' }) => (
  <>
    {m.about.map(([title, text], i) => (
      <Fragment key={i}>
        {title && <Head className={s.topic}>{title}</Head>}
        <Paras text={text} />
      </Fragment>
    ))}
    {m.side && (
      <>
        <Head className={s.topic}>On the side</Head>
        <p dir="auto">
          <b>{m.side.name}</b>
          {m.side.description && <>. {m.side.description}</>}
        </p>
        <Link url={m.side.url} />
      </>
    )}
  </>
)

const Skills = ({ m }) => (
  <dl className={s.groups}>
    {m.groups.map((k, i) => (
      <div key={i}>
        <dt dir="auto">{k.name}</dt>
        {k.keywords.length > 0 && <dd dir="auto">{k.keywords.join(', ')}</dd>}
      </div>
    ))}
  </dl>
)

const Contact = ({ m }) => (
  <dl className={s.contact}>
    {m.contact.map(([k, text, href], i) => (
      <div key={i}>
        <dt dir="auto">{k}</dt>
        <dd>
          <a href={href} dir="ltr">{text}</a>
        </dd>
      </div>
    ))}
  </dl>
)

const sides = (x) => (x.over ? ['Already going on', x.year ? `Begun in ${x.year}` : 'Begun next'] : ['Before', 'After'])
const nameOf = (p) => [p.title, p.at].filter(Boolean).join(', ')

const Side = ({ head, p, go }) => (
  <div className={s.side}>
    <dt>{head}</dt>
    <dd>
      <button type="button" onClick={() => go(p.id)} dir="auto">{p.title}</button>
      {p.at && <span dir="auto">{p.at}</span>}
      {p.when && <span className={s.small}>{p.when}</span>}
      {p.text[0] && <p dir="auto">{firstSentence(p.text[0])}</p>}
    </dd>
  </div>
)

const KIND = { job: 'Experience', course: 'Education', more: 'Projects', chip: 'Project', seam: 'Seam', skills: 'The blue band' }

export function Slip({ x, m, go }) {
  if (x.kind === 'foot')
    return (
      <>
        {m.line && <p className={s.lead} dir="auto">{m.line}</p>}
        {(m.label || m.where) && (
          <p className={s.role}>
            {m.label && <b dir="auto">{m.label}</b>}
            {m.where && <span dir="auto">{m.where}</span>}
          </p>
        )}
        {!m.line && !m.label && !m.where && <p className={s.lead} dir="auto">{m.name}</p>}
        <AboutRest m={m} />
      </>
    )
  if (x.kind === 'seam') {
    const [one, two] = sides(x)
    return (
      <>
        <p className={s.kind}>{KIND.seam}</p>
        <h2 className={x.year ? s.year : s.title}>{x.year || 'One period to the next'}</h2>
        {x.own && <p className={s.lead} dir="auto">{x.own}</p>}
        <dl className={s.change}>
          <Side head={one} p={x.before} go={go} />
          <Side head={two} p={x.after} go={go} />
        </dl>
        {x.facts.map((t) => (
          <p key={t}>{t}</p>
        ))}
        {x.also.length > 0 && (
          <>
            <h3>Also dated {x.year}</h3>
            <ul className={s.also}>
              {x.also.map((p, i) => (
                <li key={i}>
                  <button type="button" onClick={() => go(p.id)} dir="auto">{p.title}</button> <span className={s.small}>{p.did}</span>
                </li>
              ))}
            </ul>
          </>
        )}
      </>
    )
  }
  if (x.kind === 'skills' || x.kind === 'contact')
    return (
      <>
        {KIND[x.kind] && <p className={s.kind}>{KIND[x.kind]}</p>}
        <h2 className={s.title}>{x.kind === 'skills' ? 'Skills' : 'Contact'}</h2>
        {x.kind === 'skills' ? <Skills m={m} /> : <Contact m={m} />}
      </>
    )
  const set = m.chips.filter((c) => c.into === x.id)
  const home = x.kind === 'chip' && x.into !== 'more' ? m.byId[x.into] : null
  return (
    <>
      <p className={s.kind}>{KIND[x.kind]}</p>
      <h2 className={s.title} dir="auto">{x.title}</h2>
      {(x.at || x.when) && (
        <p className={s.role}>
          {x.at && <b dir="auto">{x.at}</b>}
          {x.when && <span>{x.when}</span>}
        </p>
      )}
      <Work x={x} />
      {set.length > 0 && (
        <>
          <h3>{x.kind === 'more' ? 'Set in this shard' : 'Projects set in this edge'}</h3>
          <ul className={s.also}>
            {set.map((p) => (
              <li key={p.id}>
                <button type="button" onClick={() => go(p.id)} dir="auto">{p.title}</button> <span className={s.small}>{p.when}</span>
              </li>
            ))}
          </ul>
        </>
      )}
      {home && (
        <p className={`${s.small} ${s.also}`}>
          {x.why === 'named' ? 'Set in the shard that names it: ' : 'Set in the shard of the same years: '}
          <button type="button" onClick={() => go(home.id)} dir="auto">{home.at || home.title}</button>
        </p>
      )}
    </>
  )
}

// the first sentence already stands large at the top, so the note goes on from there
function AboutRest({ m }) {
  if (!m.about.length && !m.side) return null
  const about = m.about.map(([t, text]) => {
    if (t || !m.line) return [t, text]
    const rest = text[0].replace(/\s+/g, ' ').trim().slice(m.line.length).trim()
    return [t, [rest, ...text.slice(1)].filter(Boolean)]
  })
  return <About as="h2" m={{ ...m, about: about.filter(([, text]) => text.length) }} />
}

export function Words({ m }) {
  const rows = m.steps.filter((x) => ['job', 'course', 'seam', 'chip', 'more'].includes(x.kind) && !(x.kind === 'chip' && x.into === 'more'))
  return (
    <div className={s.words}>
      <p className={s.name} dir="auto">{m.name}</p>
      {(m.label || m.where) && <p className={s.role}>{m.label && <b dir="auto">{m.label}</b>}{m.where && <span dir="auto">{m.where}</span>}</p>}
      <About m={m} />
      {rows.length > 0 && (
        <>
          <h3 className={s.part}>{m.periods.length ? 'Periods, and the changes between them' : 'Projects'}</h3>
          <ol className={s.rows}>
            {rows.map((x) =>
              x.kind === 'seam' ? (
                <li key={x.id} className={s.join}>
                  <b>{x.year || 'Then'}</b>
                  <div>
                    {x.own && <p dir="auto">{x.own}</p>}
                    <p>
                      From <span dir="auto">{nameOf(x.before)}</span> to <span dir="auto">{nameOf(x.after)}</span>.{x.over ? ' The first was still going on.' : ''}
                    </p>
                    {x.facts.map((t) => (
                      <p key={t}>{t}</p>
                    ))}
                  </div>
                </li>
              ) : (
                <li key={x.id} data-chip={x.kind === 'chip' || undefined}>
                  <h4 dir="auto">{x.title}</h4>
                  {(x.at || x.when || x.kind === 'chip') && <p className={s.small} dir="auto">{[x.kind === 'chip' && 'Project', x.at, x.when].filter(Boolean).join(' · ')}</p>}
                  <Work x={x} />
                  {x.kind === 'more' && (
                    <ul className={s.within}>
                      {m.chips.filter((c) => c.into === 'more').map((c) => (
                        <li key={c.id}>
                          <b dir="auto">{c.title}</b>
                          {c.when && <span className={s.small}>{c.when}</span>}
                          <Work x={c} />
                        </li>
                      ))}
                    </ul>
                  )}
                </li>
              )
            )}
          </ol>
        </>
      )}
      {m.groups.length > 0 && (
        <>
          <h3 className={s.part}>Skills</h3>
          <Skills m={m} />
        </>
      )}
      {m.contact.length > 0 && (
        <>
          <h3 className={s.part}>Contact</h3>
          <Contact m={m} />
        </>
      )}
    </div>
  )
}
