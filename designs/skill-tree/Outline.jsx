// The whole tree as an indented outline. It is the page without scripts, and on paper.
import { aboutBlocks, Fold, standing, thingBlocks, Uses, Years } from './Text'
import s from './skill-tree.module.css'

const Thing = ({ t }) => (
  <li>
    <h3 dir="auto">
      {t.url ? <a href={t.url}>{t.name}</a> : t.name} <Years>{t.when}</Years>
    </h3>
    {t.role && <p dir="auto">{t.role}</p>}
    <Fold open blocks={thingBlocks(t)} />
    {t.tags?.length > 0 && <p dir="auto">{t.tags.join(', ')}</p>}
  </li>
)

export default function Outline({ tree }) {
  const parts = [
    ['Experience', tree.jobs],
    ['Projects', tree.projects],
    ['Education', tree.studies],
  ].filter(([, l]) => l.length)
  return (
    <div className={s.outline}>
      <h1 dir="auto">{tree.name}</h1>
      {(tree.label || tree.where) && <p dir="auto">{[tree.label, tree.where].filter(Boolean).join(', ')}</p>}
      <Fold open blocks={aboutBlocks(tree)} />
      {tree.limbs.length > 0 && (
        <ul>
          {tree.limbs.map((l) => (
            <li key={l.id}>
              <h2 dir="auto">{l.name}</h2>
              <ul>
                {l.nodes
                  .filter((n) => !n.parent)
                  .flatMap((n) => n.rest || [n])
                  .map((n) => (
                    <Skill key={n.id} n={n} tree={tree} kids={l.nodes.filter((k) => k.parent === n.id)} />
                  ))}
              </ul>
            </li>
          ))}
        </ul>
      )}
      {parts.map(([title, items]) => (
        <section key={title}>
          <h2>{title}</h2>
          <ul>
            {items.map((t) => (
              <Thing key={t.id} t={t} />
            ))}
          </ul>
        </section>
      ))}
      {tree.contact.length > 0 && (
        <section>
          <h2>Contact</h2>
          <ul>
            {tree.contact.map(([k, text, href], i) => (
              <li key={i}>
                {k}: <a href={href}>{text}</a>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}

function Skill({ n, tree, kids }) {
  const line = standing(tree, n)
  return (
    <li>
      <h3 dir="auto">{n.name}</h3>
      {line && <p dir="auto">{line}</p>}
      <Uses tree={tree} uses={n.uses} titles={tree.from === 'titles' && (n.duty ? 'Done at' : 'The job')} />
      {kids.length > 0 && (
        <ul>
          {kids.map((k) => (
            <Skill key={k.id} n={k} tree={tree} kids={[]} />
          ))}
        </ul>
      )}
    </li>
  )
}
