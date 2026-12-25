// What an opened tile holds: a page of sub-tiles, or something to read.
import { Fragment } from 'react'
import { plainUrl } from '../../lib/format'
import { Arrow, Emblem, Glyph } from './glyphs'
import { PER_PAGE } from './model'
import s from './living-room.module.css'

const seedOf = (e) => [e.title, e.when, ...e.text].join('|')

function Subtile({ tile, e, i, on, open }) {
  const { entries } = tile
  const told = e.text.length > 0 || e.points.length > 0
  // where there is room to spare, the drawing of the section fills it
  const drawn = tile.key !== 'projects' && (entries.length === 1 || (entries.length <= 3 && !told))
  return (
    <button
      type="button"
      className={s.subtile}
      data-emblem={tile.key === 'projects' || undefined}
      data-nav={`i:${i}`}
      data-on={on || undefined}
      aria-disabled={e.more ? undefined : true}
      onClick={() => e.more && open(i)}
    >
      {tile.key === 'projects' && (
        <span className={s.emblem}>
          <Emblem seed={seedOf(e)} />
        </span>
      )}
      <span className={s.subhead}>
        <span className={s.subtitle} dir="auto">
          {e.title}
        </span>
        {e.org && (
          <span className={s.org} dir="auto">
            {e.org}
          </span>
        )}
      </span>
      {told && (
        <span className={s.excerpt} dir="auto">
          {e.text[0] || e.points[0]}
        </span>
      )}
      {drawn && (
        <span className={s.solo}>
          <Glyph name={tile.key} />
        </span>
      )}
      {(e.when || (drawn && entries.some((x) => x.when))) && (
        <span className={s.years}>
          <bdi dir="ltr">{e.when || '\u00a0'}</bdi>
        </span>
      )}
      <span className={s.band} aria-hidden="true" />
    </button>
  )
}

const Paragraphs = ({ items }) =>
  items.map((t, i) => (
    <p key={i} dir="auto">
      {t}
    </p>
  ))

// a long address breaks after a slash before it breaks anywhere else
export const Address = ({ text }) =>
  text.split('/').map((part, i) => (
    <Fragment key={i}>
      {i > 0 && '/'}
      {i > 0 && <wbr />}
      {part}
    </Fragment>
  ))

const Go = ({ url }) =>
  url && (
    <a className={s.go} data-nav="r:link" href={url} dir="ltr">
      <span>
        <Address text={plainUrl(url)} />
      </span>
    </a>
  )

function Story({ tile, e }) {
  return (
    <article className={s.story}>
      <div className={s.words}>
        <h3 dir="auto">{e.title}</h3>
        {(e.org || e.when) && (
          <p className={s.facts}>
            {e.org && <span dir="auto">{e.org}</span>}
            {e.when && (
              <span className={s.when}>
                <bdi dir="ltr">{e.when}</bdi>
              </span>
            )}
          </p>
        )}
        <Paragraphs items={e.text} />
        {e.points.length > 0 && (
          <ul className={s.points}>
            {e.points.map((t, i) => (
              <li key={i} dir="auto">
                {t}
              </li>
            ))}
          </ul>
        )}
        {e.tags.length > 0 && (
          <ul className={s.tags}>
            {e.tags.map((t, i) => (
              <li key={i} dir="auto">
                {t}
              </li>
            ))}
          </ul>
        )}
      </div>
      <div className={s.side}>
        <span className={tile.key === 'projects' ? s.bigEmblem : s.bigGlyph}>{tile.key === 'projects' ? <Emblem seed={seedOf(e)} /> : <Glyph name={tile.key} />}</span>
        <Go url={e.url} />
      </div>
    </article>
  )
}

const Account = ({ tile }) => (
  <article className={s.story}>
    <div className={s.words}>
      {tile.about.map((part) => (
        <section key={part.key} className={part.key === 'summary' ? s.first : undefined}>
          {part.title && <h3>{part.title}</h3>}
          <Paragraphs items={part.text} />
        </section>
      ))}
    </div>
    <div className={s.side}>
      <span className={s.bigGlyph}>
        <Glyph name={tile.key} />
      </span>
    </div>
  </article>
)

const Groups = ({ tile }) => (
  <div className={s.groups} data-single={tile.groups.length === 1 || undefined}>
    {tile.groups.map((g, i) => (
      <section key={i}>
        <h3 dir="auto">{g.name}</h3>
        {g.keywords.length > 0 && (
          <ul>
            {g.keywords.map((k, j) => (
              <li key={j} dir="auto">
                {k}
              </li>
            ))}
          </ul>
        )}
      </section>
    ))}
  </div>
)

// Every section in full, one after another. Printed only when scripts are off.
export const Plain = ({ tiles, links }) => (
  <div className={s.plain}>
    {tiles.map((tile) => (
      <section key={tile.key}>
        <h2>{tile.title}</h2>
        {tile.kind === 'account' && <Account tile={tile} />}
        {tile.kind === 'groups' && <Groups tile={tile} />}
        {tile.kind === 'entries' && tile.entries.map((e, i) => <Story key={i} tile={tile} e={e} />)}
      </section>
    ))}
    {links.length > 0 && (
      <section>
        <h2>Contact</h2>
        <ul>
          {links.map((l, i) => (
            <li key={i}>
              <a href={l.href}>
                {l.name}: <span dir="ltr">{l.text}</span>
              </a>
            </li>
          ))}
        </ul>
      </section>
    )}
  </div>
)

export default function Panel({ tile, view, page, cur, layer, inert, open, turn, step, back }) {
  const e = view.item === null ? null : tile.entries[view.item]
  const grid = layer === 'grid'
  const pages = grid ? Math.ceil(tile.entries.length / PER_PAGE) : 0
  const readable = e ? tile.entries.map((x, i) => (x.more ? i : -1)).filter((i) => i >= 0) : []
  const at = grid ? page : readable.indexOf(view.item)
  const count = grid ? pages : readable.length
  const shown = grid ? tile.entries.slice(page * PER_PAGE, (page + 1) * PER_PAGE) : []
  const go = grid ? turn : step
  const what = grid ? 'page' : 'entry'

  return (
    <section className={s.panel} aria-label={tile.title} inert={inert} data-panel="">
      <header className={s.panelHead} data-tight={(grid && count > 1) || undefined}>
        <button type="button" className={s.back} data-nav="p:back" data-on={cur === 'p:back' || undefined} onClick={back} aria-label={`Back to ${e ? tile.title : 'Home'}`}>
          <Arrow to="start" />
          <span>{e ? tile.title : 'Home'}</span>
        </button>
        <h2 className={e ? s.small : undefined}>{tile.title}</h2>
        {count > 1 && (
          <div className={s.pager}>
            <button type="button" data-nav="p:prev" data-on={cur === 'p:prev' || undefined} aria-label={`Previous ${what}`} disabled={at === 0} onClick={() => go(-1)}>
              <Arrow to="start" />
            </button>
            <span aria-label={`${what} ${at + 1} of ${count}`} role="img">
              <bdi dir="ltr">
                {at + 1} / {count}
              </bdi>
            </span>
            <button type="button" data-nav="p:next" data-on={cur === 'p:next' || undefined} aria-label={`Next ${what}`} disabled={at === count - 1} onClick={() => go(1)}>
              <Arrow to="end" />
            </button>
          </div>
        )}
      </header>
      {grid ? (
        <div className={s.gridBox}>
          <div key={page} className={s.grid} role="group" aria-label={tile.title} data-count={tile.entries.length > PER_PAGE ? PER_PAGE : tile.entries.length}>
            {shown.map((x, i) => {
              const n = page * PER_PAGE + i
              return <Subtile key={n} tile={tile} e={x} i={n} on={cur === `i:${n}`} open={open} />
            })}
          </div>
        </div>
      ) : (
        <div key={view.item} className={s.reader} data-nav="r" data-on={cur === 'r' || undefined} tabIndex={0} role="region" aria-label={e ? e.title : tile.title}>
          {e && <Story tile={tile} e={e} />}
          {tile.kind === 'account' && <Account tile={tile} />}
          {tile.kind === 'groups' && <Groups tile={tile} />}
        </div>
      )}
    </section>
  )
}
