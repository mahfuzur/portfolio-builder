import { useState } from 'react'
import s from './poster.module.css'

// The upright box: what the slogan claims, in plain words. A sheet with several lines keeps the proof of each one
// here; the pinned wall shows them one at a time, the long page shows them all.
export default function Box({ items, line, level = 'h3' }) {
  return (
    <div className={s.box} data-many={items.length > 1 || undefined}>
      {items.map((item, i) => (
        <Proof key={i} item={item} i={i} on={i === line} H={level} />
      ))}
    </div>
  )
}

function Proof({ item, i, on, H }) {
  const [open, setOpen] = useState(false)
  const { tag, title, meta, blocks, more, href, addresses } = item
  const lead = (b) => b.lead && <strong className={s.lead}>{b.lead}</strong>
  const text = (b) => (
    <>
      {lead(b)}
      {b.rest && !open ? b.head.replace(/[\s.,;:]+$/, '') : b.head}
      {b.rest && !open && <span className={s.dots}>{b.head ? '…' : ''}</span>}
      {b.rest && <span className={s.rest}>{open ? b.rest : `${b.head.match(/[\s.,;:]*$/)[0]}${b.rest}`}</span>}
    </>
  )
  const list = blocks.filter((b) => b.kind === 'li')
  return (
    <article className={s.proof} data-on={on || undefined} data-open={open || undefined} data-line={i}>
      <div className={s.pane} data-pane="" tabIndex={open ? 0 : undefined} role={open ? 'group' : undefined} aria-label={open ? title || tag : undefined}>
        {tag && <p className={s.tag}>{tag}</p>}
        {title && <H className={s.title}>{title}</H>}
        {meta && <p className={s.meta}>{meta}</p>}
        {blocks.filter((b) => b.kind === 'p').map((b, k) => (
          <p key={k} className={s.para} dir="auto" data-late={!b.head || undefined}>
            {text(b)}
          </p>
        ))}
        {list.length > 0 && (
          <ul className={s.points} data-many={(list.length > 5 && list.every((b) => b.text.length < 17)) || undefined}>
            {list.map((b, k) => (
              <li key={k} dir="auto" data-late={!b.head || undefined}>
                {text(b)}
              </li>
            ))}
          </ul>
        )}
        {addresses && (
          <ul className={s.addresses}>
            {addresses.map((a, k) => (
              <li key={k}>
                <a href={a.href}>
                  <span>{a.label}</span> <bdi>{a.plain}</bdi>
                </a>
              </li>
            ))}
          </ul>
        )}
        {(more || href) && (
          <p className={s.acts}>
            {more && (
              <button type="button" className={s.more} aria-expanded={open} onClick={() => setOpen(!open)}>
                {open ? 'Fold it back' : 'Read on'}
              </button>
            )}
            {href && (
              <a className={s.see} href={href} aria-label={`See it: ${title || tag}`}>
                See it <span aria-hidden="true" className={s.nib} />
              </a>
            )}
          </p>
        )}
      </div>
    </article>
  )
}
