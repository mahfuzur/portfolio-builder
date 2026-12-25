// The whole graph as text. The server sends it as the page; once the graph runs it stays for screen readers and for print.
import { paragraphs, plainUrl } from '../../lib/format'
import { KINDS } from './model'
import Shape from './Shape'
import s from './graph.module.css'

export const GROUPS = [
  ['Work', ['work']],
  ['Projects', ['project', 'side']],
  ['Study', ['study']],
  ['Skills', ['skill']],
  ['Topics', ['topic']],
]

export function groups(graph) {
  return GROUPS.map(([title, kinds]) => [title, graph.nodes.filter((n) => kinds.includes(n.kind))]).filter(([, list]) => list.length)
}

export function about(me) {
  return [
    ['Why', me.why],
    ['How I work', me.how],
    ['Outside work', [me.outside, me.interests.length && !me.outside ? me.interests.join(', ') : ''].filter(Boolean).join('\n\n')],
    ['Next', me.next],
  ].filter(([, text]) => text)
}

export default function Outline({ graph, live }) {
  const by = Object.fromEntries(graph.nodes.map((n) => [n.id, n]))
  const me = by[graph.me]
  const tab = live ? -1 : undefined
  const ties = (n) => graph.near[n.id].map((x) => by[x.id].name).join(', ')
  return (
    <div className={s.page} data-live={live || undefined}>
      <h1 dir="auto">{me.name}</h1>
      {(me.role || me.where) && <p dir="auto">{[me.role, me.where].filter(Boolean).join(', ')}</p>}
      {paragraphs(me.summary).map((p, i) => (
        <p key={i} dir="auto">
          {p}
        </p>
      ))}
      {about(me).map(([title, text]) => (
        <section key={title}>
          <h2>{title}</h2>
          {paragraphs(text).map((p, i) => (
            <p key={i} dir="auto">
              {p}
            </p>
          ))}
        </section>
      ))}
      {groups(graph).map(([title, list]) => (
        <section key={title}>
          <h2>{title}</h2>
          <ul>
            {list.map((n) => (
              <li key={n.id}>
                <Shape kind={n.kind} size={18} />
                <div>
                  <h3 dir="auto">{n.name}</h3>
                  {(n.role || n.when || n.area) && <p dir="auto">{[n.role, n.area, n.when].filter(Boolean).join(', ')}</p>}
                  {n.summary && <p dir="auto">{n.summary}</p>}
                  {n.points?.length > 0 && (
                    <ul className={s.points}>
                      {n.points.map((t, i) => (
                        <li key={i} dir="auto">
                          {t}
                        </li>
                      ))}
                    </ul>
                  )}
                  {n.url && (
                    <p>
                      <a href={n.url} tabIndex={tab}>
                        {plainUrl(n.url)}
                      </a>
                    </p>
                  )}
                  <p className={s.quiet} dir="auto">
                    {KINDS[n.kind].one}, linked to {ties(n)}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </section>
      ))}
      {graph.contact.length > 0 && (
        <section>
          <h2>Contact</h2>
          <ul>
            {graph.contact.map((c, i) => (
              <li key={i}>
                <p>
                  {c.name}:{' '}
                  <a href={c.href} tabIndex={tab}>
                    {c.text}
                  </a>
                </p>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}
