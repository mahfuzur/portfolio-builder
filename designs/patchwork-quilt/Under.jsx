// What is found under a patch once it is open, and the plain page for visitors without scripts.
import { plainUrl } from '../../lib/format'
import s from './quilt.module.css'

const Points = ({ items }) =>
  items?.length > 0 && (
    <ul className={s.points}>
      {items.map((t, i) => (
        <li key={i} dir="auto">
          {t}
        </li>
      ))}
    </ul>
  )

const Text = ({ items }) =>
  items.map((t, i) => (
    <p key={i} dir="auto">
      {t}
    </p>
  ))

const Tapes = ({ items }) =>
  items?.length > 0 && (
    <ul className={s.tapes}>
      {items.map((t, i) => (
        <li key={i} dir="auto">
          {t}
        </li>
      ))}
    </ul>
  )

// a flat four-hole button, sewn on with two short threads
export const Button = () => (
  <svg className={s.button} viewBox="-12 -12 24 24" aria-hidden="true">
    <circle r="11" />
    <circle r="7.8" className={s.dish} />
    {[-1, 1].flatMap((x) => [-1, 1].map((y) => <circle key={`${x}${y}`} cx={x * 2.7} cy={y * 2.7} r="1.5" className={s.hole} />))}
    <path d="M-2.7 -2.7H2.7M-2.7 2.7H2.7" />
  </svg>
)

export function Under({ patch, jump }) {
  if (patch.kind === 'name')
    return (
      <>
        <Text items={patch.text} />
        {patch.home.length + patch.likes.length > 0 && (
          <>
            <h3>At home</h3>
            <Text items={patch.home} />
            <Tapes items={patch.likes} />
          </>
        )}
      </>
    )
  if (patch.kind === 'contact')
    return (
      <ul className={s.addresses}>
        {patch.links.map((l, i) => (
          <li key={i}>
            <a href={l.href}>
              <Button />
              <span>
                <b>{l.name}</b>
                {l.text}
              </span>
            </a>
          </li>
        ))}
      </ul>
    )
  if (patch.kind === 'skill') {
    const others = patch.more ? patch.words : patch.words.filter((w) => w !== patch.title)
    return (
      <>
        {others.length > 0 && (
          <>
            {!patch.more && <h3 dir="auto">{patch.sub ? `Beside it in ${patch.sub}` : 'Beside it'}</h3>}
            <Tapes items={others} />
          </>
        )}
        {!others.length && (
          <p className={s.big} dir="auto">
            {patch.sub || patch.title}
          </p>
        )}
        {patch.seen.length > 0 && (
          <>
            <h3>Mentioned in</h3>
            <ul className={s.jumps}>
              {patch.seen.slice(0, 6).map((p) => (
                <li key={p.id}>
                  <button type="button" onClick={() => jump(p.id)}>
                    {p.place ? `${p.title}, ${p.place}` : p.title}
                  </button>
                </li>
              ))}
            </ul>
          </>
        )}
      </>
    )
  }
  if (patch.scraps)
    return (
      <ul className={s.scraplist}>
        {patch.list.map((x, i) => (
          <li key={i} dir="auto">
            <b>{x.title}</b>
            {(x.sub || x.when) && <span className={s.fact}>{[x.sub, x.when].filter(Boolean).join(', ')}</span>}
            <Text items={x.text} />
            <Points items={x.points} />
            {x.url && <a href={x.url}>{plainUrl(x.url)}</a>}
          </li>
        ))}
      </ul>
    )
  // with nothing written about it, what the label says is said again in large type
  const bare = !patch.text.length && !patch.points.length
  const facts = bare ? [patch.sub, patch.when].filter(Boolean) : []
  return (
    <>
      {facts.map((t, i) => (
        <p key={i} className={i ? s.fact : s.big} dir="auto">
          {t}
        </p>
      ))}
      <Text items={patch.text} />
      <Points items={patch.points} />
      <Tapes items={patch.words} />
      {patch.url && (
        <a className={s.go} href={patch.url}>
          <Button />
          <span>{plainUrl(patch.url)}</span>
        </a>
      )}
    </>
  )
}

// Everything, in plain sections on calico.
const HEADS = [
  ['note', 'About the work'],
  ['work', 'Experience'],
  ['project', 'Projects'],
  ['side', 'On the side'],
  ['school', 'Education'],
]
export function Plain({ m }) {
  const { name, patches, squares } = m
  const groups = []
  for (const q of squares) {
    if (q.more) groups.push({ name: '', words: q.words })
    else (groups[q.group] ||= { name: q.sub, words: [] }).words.push(q.title)
  }
  const contact = patches.find((p) => p.kind === 'contact')
  return (
    <div className={s.plain}>
      <h1 dir="auto">{name.title}</h1>
      {(name.label || name.where) && <p className={s.fact}>{[name.label, name.where].filter(Boolean).join(', ')}</p>}
      <Under patch={name} />
      {HEADS.map(([kind, head]) => {
        const list = patches.filter((p) => p.kind === kind)
        return (
          list.length > 0 && (
            <section key={kind}>
              <h2>{head}</h2>
              {list.map((p) => (
                <article key={p.id}>
                  <h3 dir="auto">{p.title}</h3>
                  {!p.scraps && kind !== 'side' && (p.sub || p.when) && <p className={s.fact}>{[p.sub, p.when].filter(Boolean).join(', ')}</p>}
                  <Under patch={{ ...p, sub: '', when: '' }} />
                </article>
              ))}
            </section>
          )
        )
      })}
      {squares.length > 0 && (
        <section>
          <h2>Skills</h2>
          {groups.filter(Boolean).map((g, i) => (
            <p key={i} dir="auto">
              {g.name && <b>{g.name}: </b>}
              {g.words.join(', ')}
            </p>
          ))}
        </section>
      )}
      {contact && (
        <section>
          <h2>{contact.title}</h2>
          <Under patch={contact} />
        </section>
      )}
    </div>
  )
}
