// The words of one waypoint. The card and the full list both use this, so nothing is said in only one of them.
import { Glyph } from './Icons'
import s from './note.module.css'
import d from './drawing.module.css'

export const KIND = { trailhead: 'Trailhead', hut: 'Hut', cairn: 'Cairn', more: 'Cairns', spring: 'Spring', ahead: 'The path ahead', register: 'End-of-trail register' }

export function Eyebrow({ w }) {
  const bits =
    w.kind === 'stage'
      ? [`Stage ${w.n} of ${w.of}`, w.when || 'No dates given', w.length]
      : w.kind === 'hut'
        ? ['Hut', w.when || 'No dates given', w.length]
        : w.kind === 'cairn'
          ? ['Cairn', w.side ? 'side project' : w.when || 'No dates given']
          : [KIND[w.kind]]
  return (
    <p className={s.eyebrow}>
      {bits.filter(Boolean).map((b, i) => (
        <span key={i} dir="ltr">
          {b}
        </span>
      ))}
    </p>
  )
}

const Text = ({ w }) => (
  <>
    {w.text.map((p, i) => (
      <p key={i}>{p}</p>
    ))}
    {w.points.length > 0 && (
      <ul className={s.points}>
        {w.points.map((p, i) => (
          <li key={i}>{p}</li>
        ))}
      </ul>
    )}
    {w.tags?.length > 0 && <p className={s.tags}>{w.tags.join(' · ')}</p>}
    {w.interests?.length > 0 && <p className={s.tags}>{w.interests.join(' · ')}</p>}
  </>
)

const Linked = ({ url, children }) => (url ? <a href={url}>{children}</a> : children)

// `go` is given on the card, where a stage and its cairns lead to each other.
export default function Note({ m, w, go, H = 'h2', name }) {
  if (w.kind === 'trailhead') {
    const title = [m.fromLabel ? '' : m.label, m.where].filter(Boolean)
    return (
      <>
        {name && <p className={s.name}>{m.name}</p>}
        {m.sentence && <p className={name ? s.lead : `${s.lead} ${s.onSign}`}>{m.sentence}</p>}
        {title.length > 0 && <H className={s.label}>{title.join(', ')}</H>}
        {m.rest && m.rest.split(/\n\s*\n/).map((p, i) => <p key={i}>{p}</p>)}
        <Key m={m} />
      </>
    )
  }
  return (
    <>
      <H className={s.title}>{w.kind === 'stage' || w.sub ? w.title : <Linked url={w.url}>{w.title}</Linked>}</H>
      {w.sub && (
        <p className={s.sub}>
          <Linked url={w.url}>{w.sub}</Linked>
        </p>
      )}
      <Text w={w} />
      {w.kind === 'more' && (
        <ul className={s.projects}>
          {w.items.map((p) => (
            <li key={p.order}>
              <h3>
                <Linked url={p.url}>{p.title}</Linked>
                {p.when && <span className={s.when} dir="ltr">{p.when}</span>}
              </h3>
              <Text w={p} />
            </li>
          ))}
        </ul>
      )}
      {w.links && (
        <ul className={s.links}>
          {w.links.map((l, i) => (
            <li key={i}>
              <span>{l.label}</span>
              <a href={l.href}>{l.text}</a>
            </li>
          ))}
        </ul>
      )}
      {w.home && (
        <p className={s.branch}>
          {w.kind === 'more' ? 'Also on ' : w.why === 'years' ? 'Same years as ' : 'Branches from '}
          <Jump go={go} to={w.home}>
            stage {w.home.n}, {w.home.title}
          </Jump>
        </p>
      )}
      {go && w.cairns?.length > 0 && (
        <div className={s.branch}>
          <span>Side paths</span>
          {w.cairns.map((c) => (
            <Jump key={c.id} go={go} to={c}>
              {c.title}
            </Jump>
          ))}
        </div>
      )}
    </>
  )
}

function Jump({ go, to, children }) {
  if (!go) return children
  return (
    <button type="button" className={s.jump} onClick={() => go(to.i)}>
      {children}
    </button>
  )
}

// What the signs on the drawing mean. Only the ones this route has.
export function Key({ m }) {
  const signs = [
    ['hut', 'a time of study'],
    ['cairn', 'a project'],
    ['spring', 'in my own words'],
    ['register', 'where to find me'],
  ].filter(([k]) => m.kinds.includes(k))
  return (
    <div className={s.key}>
      {m.stages.length > 0 && <p>{m.anyDated ? 'Distance along the line is time. A climb is as tall as its stage was long, and says nothing else.' : m.stages.length > 1 ? 'The résumé gives no dates, so every stage is drawn the same length and the same height.' : 'The résumé gives no dates, so the length and the height of this climb mean nothing.'}</p>}
      {m.anyDated && m.undated && <p>A dashed stretch has no dates and is not to scale.</p>}
      {signs.length > 0 && (
        <ul>
          {signs.map(([k, what]) => (
            <li key={k}>
              <svg viewBox="-20 -32 40 38" aria-hidden="true">
                <Glyph kind={k} s={d} />
              </svg>
              {what}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

// The pack list. What the walk itself names goes in where it is named; the rest is carried from the trailhead.
export function Pack({ m, at }) {
  if (!m.pack.length) return null
  const loose = m.pack.some((g) => g.items.some((x) => x.at > 0))
  return (
    <aside className={s.pack} aria-label="Pack list: skills">
      <h2>
        Pack list <span>skills</span>
      </h2>
      {m.pack.map((g, i) => (
        <div key={i} className={s.group}>
          {g.name && <h3>{g.name}</h3>}
          <ul>
            {g.items.map((x, k) => {
              const inPack = at === undefined || x.at <= at
              const here = x.at > 0 && x.at === at
              return (
                <li key={k} data-in={inPack} data-here={here || undefined}>
                  {x.name}
                  {!inPack && <span className={s.sr}> (later on the route)</span>}
                  {here && <em>packed here</em>}
                </li>
              )
            })}
          </ul>
        </div>
      ))}
      {loose && at !== undefined && <p className={s.packNote}>Pale items go in where the route names them.</p>}
    </aside>
  )
}
