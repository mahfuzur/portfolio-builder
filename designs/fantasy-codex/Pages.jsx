import { memo } from 'react'
import { strokes } from './Backdrop'
import Charge from './Charge'
import { Plait } from './Knot'
import { isLatin, isRtl } from './model'
import { miniature } from './scenes'
import Shield from './Shield'
import s from './codex.module.css'

const away = (href) => (href.startsWith('mailto:') ? {} : { target: '_blank', rel: 'noreferrer' })
const dir = (t) => (isRtl(t) ? 'rtl' : 'ltr')

// `initial` opens a page with one large painted letter; only Latin letters are given it
const Text = ({ items, initial }) =>
  items.map((t, i) => (
    <p key={i} dir={dir(t)} className={initial && i === 0 && isLatin(t) ? s.opens : undefined}>
      {t}
    </p>
  ))

// the sentence that opens a page, set larger beside its initial
const Lead = ({ text, initial = true }) => (
  <p dir="ltr" className={initial && isLatin(text) ? `${s.lead} ${s.opens}` : s.lead}>
    {text}
  </p>
)

const Head = ({ title, gloss }) => (
  <header className={s.head}>
    <h2>{title}</h2>
    {gloss && <p>{gloss}</p>}
    <Plait className={s.plait} />
  </header>
)

const Points = ({ items }) =>
  items.length > 0 && (
    <ul className={s.points}>
      {items.map((t, i) => (
        <li key={i} dir={dir(t)}>
          {t}
        </li>
      ))}
    </ul>
  )

const Miniature = memo(function Miniature({ name, i }) {
  const m = miniature(name, i)
  const id = `fc-m${i}-${name.length}`
  return (
    <span className={s.miniature} aria-hidden="true" style={{ background: `linear-gradient(${m.sky[0]}, ${m.sky[1]} 60%)` }}>
      <svg viewBox="0 0 300 300" preserveAspectRatio="xMidYMid slice" dangerouslySetInnerHTML={{ __html: strokes(m.marks, id) }} />
    </span>
  )
})

const nameSize = (m) => ({ '--word': m.word, '--piece': m.piece })

export function Hero({ m, turned, onTurn, live }) {
  return (
    <>
      <div className={s.title} data-turned={turned || undefined}>
        <Shield shield={m.shield} initials={m.initials} turned={turned} onTurn={onTurn} live={live} />
        <button type="button" className={`${s.textButton} ${s.turnButton}`} onClick={() => onTurn(true)} disabled={!live} tabIndex={-1} aria-hidden="true">
          Turn the shield
        </button>
        <h1 className={s.name} data-long={m.long || undefined} dir={dir(m.name)} style={nameSize(m)}>
          {m.name}
        </h1>
        {(m.title || m.place) && (
          <p className={s.rank}>
            {m.title && <bdi>{m.title}</bdi>}
            {m.title && m.place && ', '}
            {m.place && <bdi>{m.place}</bdi>}
          </p>
        )}
        {m.motto && (
          <p className={s.motto} dir={dir(m.motto)}>
            {m.motto}
          </p>
        )}
      </div>
      {m.tales.length > 0 && (
        <div className={s.tales} data-turned={turned || undefined}>
          <Plait className={s.plait} />
          {m.tales.map((t, i) => (
            <section key={t.key}>
              <h2 className={s.sub}>
                {t.title}
                {t.gloss && <small>{t.gloss}</small>}
              </h2>
              <Text items={t.text} initial={i === 0} />
            </section>
          ))}
        </div>
      )}
    </>
  )
}

export function Chronicle({ m, onYear }) {
  const { lead, jobs, anchors } = m.work
  return (
    <>
      {anchors.length > 0 && (
        <nav className={s.years} aria-label="Years in the chronicle">
          {anchors.map((a) => (
            <a key={a.i} href={`#post-${a.i}`} onClick={(e) => onYear(e, `post-${a.i}`)}>
              {a.year}
            </a>
          ))}
        </nav>
      )}
      <Head {...m.heads.work} />
      <Lead text={lead} />
      <ol className={s.jobs}>
        {jobs.map((j, i) => (
          <li key={i} id={`post-${i}`}>
            {j.when && (
              <p className={s.when}>
                <bdi dir="ltr">{j.when}</bdi>
              </p>
            )}
            <h3 dir={dir(j.title)} className={isLatin(j.title) ? s.versal : undefined}>
              {j.title}
            </h3>
            {j.employer && <p className={s.where}>{j.url ? <a href={j.url} {...away(j.url)}>{j.employer}</a> : j.employer}</p>}
            <Text items={j.text} />
            <Points items={j.points} />
          </li>
        ))}
      </ol>
    </>
  )
}

export function Deeds({ m }) {
  const { lead, deeds, side } = m.projects
  return (
    <>
      <Head {...m.heads.projects} />
      {lead && <Lead text={lead} />}
      {deeds.map((p, i) => (
        <article key={i} className={s.deed} data-brief={!p.highlights.length || undefined}>
          <Miniature name={p.name} i={i} />
          <div>
            <h3 dir={dir(p.name)}>{p.name}</h3>
            {p.when && (
              <p className={s.where}>
                <bdi dir="ltr">{p.when}</bdi>
              </p>
            )}
            {p.text.length > 0 && p.highlights.length > 0 && <h4>What was asked</h4>}
            <Text items={p.text} />
            {p.highlights.length > 0 && <h4>What was done</h4>}
            <Points items={p.highlights} />
            {p.keywords.length > 0 && <p className={s.words}>{p.keywords.join(', ')}</p>}
            {p.url && (
              <p className={s.see}>
                <a href={p.url} {...away(p.url)}>
                  {p.link}
                </a>
              </p>
            )}
          </div>
        </article>
      ))}
      {side && (
        <section className={s.aside}>
          <h2 className={s.sub}>
            {side.title}
            {side.gloss && <small>{side.gloss}</small>}
          </h2>
          <article className={s.deed}>
            <Miniature name={side.name} i={deeds.length} />
            <div>
              <h3 dir={dir(side.name)}>{side.name}</h3>
              <Text items={side.text} />
              {side.url && (
                <p className={s.see}>
                  <a href={side.url} {...away(side.url)}>
                    {side.link}
                  </a>
                </p>
              )}
            </div>
          </article>
        </section>
      )}
    </>
  )
}

export function Abilities({ m }) {
  return (
    <>
      <Head {...m.heads.skills} />
      <Lead text={m.skills.lead} />
      <ul className={s.arts}>
        {m.skills.groups.map((g, i) => (
          <li key={i}>
            <span className={s.device} style={{ '--cut': `var(--${g.field})` }} aria-hidden="true">
              <Charge sign={g.sign} />
            </span>
            <div>
              <h3 dir={dir(g.name)}>{g.name}</h3>
              {g.keywords.length > 0 && (
                <ul>
                  {g.keywords.map((k, j) => (
                    <li key={j}>
                      <bdi>{k}</bdi>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </li>
        ))}
      </ul>
    </>
  )
}

export function Origin({ m }) {
  const { lead, after, learned } = m.education
  return (
    <>
      <Head {...m.heads.education} />
      <Lead text={lead} />
      {learned.map((e, i) => (
        <article key={i} className={s.deed}>
          <Miniature name={e.institution} i={i + 2} />
          <div>
            <h3 dir={dir(e.title)}>{e.title}</h3>
            {e.where && <p className={s.where}>{e.url ? <a href={e.url} {...away(e.url)}>{e.where}</a> : e.where}</p>}
            {e.when && (
              <p className={s.words}>
                <bdi dir="ltr">{e.when}</bdi>
              </p>
            )}
          </div>
        </article>
      ))}
      {after && <p dir="ltr" className={s.after}>{after}</p>}
    </>
  )
}

export function Allies({ m }) {
  const { lead, ways, allies, allyHead } = m.contact
  return (
    <>
      {allies.length > 0 && (
        <>
          <Head {...allyHead} />
          <ul className={s.allies}>
            {allies.map((a, i) => (
              <li key={i}>
                <h3>{a.url ? <a href={a.url} {...away(a.url)}>{a.name}</a> : a.name}</h3>
                {a.relation && <p>{a.relation}</p>}
              </li>
            ))}
          </ul>
        </>
      )}
      {ways.length > 0 && (
        <>
          <Head {...m.heads.contact} />
          <Lead text={lead} initial={!allies.length} />
          <ul className={s.ways}>
            {ways.map((w, i) => (
              <li key={i}>
                <a href={w.href} {...away(w.href)}>
                  <span className={s.seal} aria-hidden="true">
                    {isLatin(w.label) ? w.label[0] : '✦'}
                  </span>
                  <span>
                    <small>{w.label}</small> <b>{w.text}</b>
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </>
      )}
    </>
  )
}
