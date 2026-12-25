import { memo } from 'react'
import { plainUrl } from '../../lib/format'

// The whole strip as headed lists, oldest first. Screen readers always have it; without scripts it is the page.
// With scripts on, the same links are in the monitor, so these stay out of the Tab order.
export default memo(function Lists({ m, className, live }) {
  const tab = live ? -1 : undefined
  const Words = ({ c }) => c.beats.map((b, i) => [b.text && <p key={i}>{b.text}</p>, ...b.points.map((p, n) => <p key={`${i}-${n}`}>{p}</p>)])
  const Entry = ({ c }) => (
    <li>
      <h3 dir="auto">{c.title}</h3>
      {(c.org || c.when) && <p>{[c.org, c.when].filter(Boolean).join(', ')}</p>}
      <Words c={c} />
      {c.keywords.length > 0 && <p>{c.keywords.join(', ')}</p>}
      {c.url && <a href={c.url} tabIndex={tab}>{plainUrl(c.url)}</a>}
    </li>
  )
  return (
    <div className={className}>
      <h1>{m.basics.name}</h1>
      {[...m.head, ...m.tail].filter((c) => c.kind === 'words').map((c) => (
        <section key={c.id}>
          <h2>{c.title}</h2>
          <Words c={c} />
        </section>
      ))}
      {[...m.tracks].reverse().map((t) => (
        <section key={t.n} data-track={t.n}>
          <h2>{t.name}</h2>
          <ol>
            {t.clips.flatMap((c) => (c.kind === 'gap' ? [] : c.items || [c])).map((c) => (
              <Entry key={c.id} c={c} />
            ))}
          </ol>
        </section>
      ))}
      {m.links.length > 0 && (
        <section>
          <h2>Contact</h2>
          <ul>
            {m.links.map((l, i) => (
              <li key={i}>
                {l.name}: <a href={l.href} tabIndex={tab}>{l.text}</a>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
})
