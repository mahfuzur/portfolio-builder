// The words of a formation: the blocks of its panel, and the outline of every formation that stands in
// for the whole design when scripts do not run.
import s from './murmuration.module.css'

const Links = ({ links, big }) => (
  <ul className={big ? s.big : s.links}>
    {links.map((l, i) => (
      <li key={i}>
        {l.label && <span>{l.label}</span>}
        <a href={l.href}>
          <bdi>{l.text}</bdi>
        </a>
      </li>
    ))}
  </ul>
)

const Points = ({ items }) => (
  <ul className={s.points}>
    {items.map((t, i) => (
      <li key={i} dir="auto">
        {t}
      </li>
    ))}
  </ul>
)

function Block({ b, H }) {
  if (b.lead)
    return (
      <p className={s.lead} dir="auto">
        {b.lead}
      </p>
    )
  if (b.points) return <Points items={b.points} />
  if (b.kinds)
    return (
      <dl className={s.kinds}>
        {b.kinds.map((k, i) => (
          <div key={i}>
            <dt dir="auto">{k.name}</dt>
            {k.keywords.length > 0 && <dd dir="auto">{k.keywords.join(', ')}</dd>}
          </div>
        ))}
      </dl>
    )
  if (b.list)
    return (
      <ol className={s.list}>
        {b.list.map((x, i) => (
          <li key={i}>
            {x.when && <span>{x.when}</span>}
            <div>
              <H dir="auto">{x.href ? <a href={x.href}>{x.title}</a> : x.title}</H>
              {x.sub && <p dir="auto">{x.sub}</p>}
              {x.text && <p dir="auto">{x.text}</p>}
              {x.points?.length > 0 && <Points items={x.points} />}
            </div>
          </li>
        ))}
      </ol>
    )
  const Name = b.head ? 'p' : H
  return (
    <div className={s.block}>
      {b.head && <H className={s.head}>{b.head}</H>}
      {b.title && (
        <Name className={s.name} dir="auto">
          {b.title}
        </Name>
      )}
      {b.text && <p dir="auto">{b.text}</p>}
      {b.links && <Links links={b.links} big={b.big} />}
    </div>
  )
}

export const Blocks = ({ node, H = 'h2' }) => (
  <>
    {node.main.length > 0 && (
      <div>
        {node.main.map((b, i) => (
          <Block key={i} b={b} H={H} />
        ))}
      </div>
    )}
    {node.side.length > 0 && (
      <div>
        {node.side.map((b, i) => (
          <Block key={i} b={b} H={H} />
        ))}
      </div>
    )}
  </>
)

export const Outline = ({ model }) => (
  <div className={s.plain}>
    {model.order.map((id, i) => {
      const n = model.nodes[id]
      const T = i ? 'h2' : 'h1'
      return (
        <section key={id}>
          <T dir="auto">{n.title}</T>
          {n.tag && (
            <p className={s.lead} dir="auto">
              {n.tag}
            </p>
          )}
          {n.line && (
            <p className={s.sub} dir="auto">
              {n.line}
            </p>
          )}
          <Blocks node={n} H="h3" />
        </section>
      )
    })}
  </div>
)
