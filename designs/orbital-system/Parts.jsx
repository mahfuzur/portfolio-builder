import { useState } from 'react'
import { plainUrl } from '../../lib/format'
import { LIMIT, clamp, isRtl } from './model'
import s from './orbital.module.css'

// The text of one place: 120 words, then the rest on request. `whole` prints all of it at once.
export function Blocks({ blocks, whole, tab }) {
  const [open, setOpen] = useState(false)
  const all = whole || open
  const { blocks: shown, cut } = all ? { blocks, cut: false } : clamp(blocks, LIMIT)
  return (
    <>
      {shown.map((b, i) => (
        <div key={i} className={s.block}>
          {b.label && (
            <h3 className={s.tag} dir="auto">
              {b.label}
            </h3>
          )}
          {b.text && <p dir="auto">{b.text}</p>}
          {b.list && (
            <ul className={s.points}>
              {b.list.map((t, j) => (
                <li key={j} dir="auto">
                  {t}
                </li>
              ))}
            </ul>
          )}
        </div>
      ))}
      {cut && (
        <button type="button" className={s.more} onClick={() => setOpen(true)} tabIndex={tab}>
          Read on
        </button>
      )}
    </>
  )
}

export function Item({ item, whole, tab }) {
  const has = item.blocks.length > 0 || item.rocks?.length > 0 || item.tags?.length > 0 || item.url
  return (
    <article className={s.item} data-bare={!has || undefined} dir={isRtl(item.title) ? 'rtl' : undefined}>
      <header>
        <h3 dir="auto">{item.title}</h3>
        {item.sub && (
          <p className={s.sub} dir="auto">
            {item.sub}
          </p>
        )}
        {item.when && (
          <p className={s.when}>
            <bdi dir="ltr">{item.when}</bdi>
          </p>
        )}
      </header>
      {has && (
        <div className={s.body}>
          <Blocks blocks={item.blocks} whole={whole} tab={tab} />
          {item.rocks?.length > 0 && (
            <ul className={s.rocks}>
              {item.rocks.map((k, i) => (
                <li key={i} dir="auto">
                  {k}
                </li>
              ))}
            </ul>
          )}
          {item.tags?.length > 0 && (
            <ul className={s.tags}>
              {item.tags.map((k, i) => (
                <li key={i} dir="auto">
                  {k}
                </li>
              ))}
            </ul>
          )}
          {item.url && (
            <p>
              <a className={s.link} href={item.url} tabIndex={tab}>
                {plainUrl(item.url)}
              </a>
            </p>
          )}
        </div>
      )}
    </article>
  )
}

export function Links({ links, tab }) {
  return (
    <ul className={s.links}>
      {links.map((l, i) => (
        <li key={i}>
          <a href={l.href} tabIndex={tab}>
            <span dir="auto">{l.title}</span>
            <b>{l.text}</b>
          </a>
        </li>
      ))}
    </ul>
  )
}

export function About({ model, whole, tab }) {
  const { facts, blocks } = model.star
  return (
    <div dir={isRtl(facts[0] || blocks[0]?.text || '') ? 'rtl' : undefined}>
      {facts.length > 0 && (
        <p className={s.facts}>
          {facts.map((f, i) => (
            <span key={i} dir="auto">
              {f}
            </span>
          ))}
        </p>
      )}
      <Blocks blocks={blocks} whole={whole} tab={tab} />
    </div>
  )
}
