import s from './scope.module.css'

// one part of what the readout says
export function Blocks({ blocks }) {
  return blocks.map((b, i) => {
    if (b.kind === 'list')
      return (
        <ul key={i} className={s.points} dir="auto">
          {b.items.map((t, n) => (
            <li key={n} dir="auto">
              {t}
            </li>
          ))}
        </ul>
      )
    if (b.kind === 'link')
      return (
        <p key={i}>
          <a href={b.url}>{b.t}</a>
        </p>
      )
    if (b.kind === 'pair')
      return (
        <p key={i} dir="auto">
          <span className={s.dim}>{b.k}: </span>
          {b.t}
        </p>
      )
    return (
      <p key={i} dir="auto">
        {b.t}
      </p>
    )
  })
}

// The person's links, always all of them; the cursor's one is marked.
export function Links({ items, sel }) {
  return (
    <ul className={s.links}>
      {items.map((c, i) => (
        <li key={i} data-on={i === sel || undefined}>
          <span className={s.dim}>{c.meta}</span>
          <a href={c.url}>{c.title}</a>
        </li>
      ))}
    </ul>
  )
}
