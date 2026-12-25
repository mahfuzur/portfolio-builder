import { Fragment } from 'react'
import { plainUrl } from '../../lib/format'
import { joined } from './model'
import s from './tile-mosaic.module.css'

// data-snap: the element's height is rounded up to whole tiles.
// data-glaze: the wall behind the element is laid in that glaze, and the element is one lettered tile over it.

const JOBS = 6 // jobs in the field before the "earlier" tile
const PLAQUES = 8 // plaques before it

// Lettering: spaced capitals, except in scripts whose letters must stay joined.
export function Letters({ as: As = 'span', className = '', children, ...rest }) {
  return (
    <As dir="auto" className={`${s.letters} ${joined(String(children)) ? s.joined : ''} ${className}`} {...rest}>
      {children}
    </As>
  )
}

const Text = ({ items, className }) =>
  items.map((p, i) => (
    <p key={i} dir="auto" className={className}>
      {p}
    </p>
  ))

const Points = ({ items }) =>
  items.length > 0 && (
    <ul className={s.points}>
      {items.map((t, i) => (
        <li key={i} dir="auto">
          {t}
        </li>
      ))}
    </ul>
  )

function About({ m }) {
  return (
    <>
      {m.about.length > 0 && (
        <div className={s.lead} data-snap>
          <Text items={m.about} />
        </div>
      )}
      <div className={s.notes}>
        {m.notes.map((n, i) => (
          <div key={i} className={s.note} data-snap data-long={n.text.join('').length > 420 || undefined}>
            <Letters as="h3">{n.title}</Letters>
            {n.name && (
              <p dir="auto" className={s.strong}>
                {n.url ? <a href={n.url}>{n.name}</a> : n.name}
              </p>
            )}
            <Text items={n.text} />
          </div>
        ))}
      </div>
    </>
  )
}

function Rows({ rows, on, more, setMore, earlier }) {
  const cut = on && !more && rows.length > JOBS
  const list = cut ? rows.slice(0, JOBS) : rows
  const dated = rows.some((r) => r.when)
  return (
    <>
      <ol className={s.rows} data-dated={dated || undefined}>
        {list.map((r, i) => (
          <li key={i} className={s.row} data-snap data-bare={(!r.text.length && !r.points.length) || undefined} data-next={i === JOBS || undefined} tabIndex={on && i === JOBS ? -1 : undefined}>
            {dated && <p className={s.when}>{r.when}</p>}
            <div>
              <Letters as="h3">{r.title}</Letters>
              {r.where && (
                <p dir="auto" className={s.strong}>
                  {r.url ? <a href={r.url}>{r.where}</a> : r.where}
                </p>
              )}
              {!r.where && r.url && (
                <p className={s.strong}>
                  <a href={r.url}>{plainUrl(r.url)}</a>
                </p>
              )}
              <Text items={r.text} />
              <Points items={r.points} />
            </div>
          </li>
        ))}
      </ol>
      {cut && (
        <button type="button" className={`${s.slab} ${s.earlier}`} data-snap data-glaze="turquoise" onClick={(e) => setMore(e)}>
          <Letters>{earlier}</Letters>
          <span>{rows.length - JOBS} more</span>
        </button>
      )}
    </>
  )
}

// An address breaks after a slash, not in the middle of a word.
const Address = ({ children }) =>
  children.split(/(?<=\/)/).map((part, i) => (
    <Fragment key={i}>
      {i > 0 && <wbr />}
      {part}
    </Fragment>
  ))

function Projects({ m, on, across, more, setMore, story, setStory }) {
  const cut = on && !more && m.works.length > PLAQUES
  const list = cut ? m.works.slice(0, PLAQUES) : m.works
  return (
    <>
      <div className={s.plaques}>
        {list.map((p, i) => {
          const open = story === i
          const id = `story-${i}`
          // two glazes by turns, so no plaque sits beside its own colour
          const odd = (i + (across % 2 ? 0 : Math.floor(i / across))) % 2
          return [
            <h3 key={`p${i}`} className={s.plaque} data-snap data-glaze={open ? 'saffron' : odd ? 'turquoise' : 'cobalt'}>
              <button type="button" className={s.slab} data-next={i === PLAQUES || undefined} aria-expanded={!on || open} aria-controls={id} onClick={(e) => setStory(open ? -1 : i, e)}>
                <Letters>{p.name}</Letters>
                {p.when && <span className={s.small}>{p.when}</span>}
              </button>
            </h3>,
            <div key={`s${i}`} id={id} className={s.story} data-snap hidden={on && !open}>
              <Text items={p.text} className={s.big} />
              <Points items={p.highlights} />
              {p.keywords.length > 0 && (
                <p dir="auto" className={s.keys}>
                  {p.keywords.join(' · ')}
                </p>
              )}
              {p.url && (
                <p className={s.visit}>
                  <a href={p.url}>
                    <span>
                      <Address>{plainUrl(p.url)}</Address>
                    </span>
                  </a>
                </p>
              )}
              {!p.text.length && !p.highlights.length && !p.keywords.length && !p.url && <p>{[p.name, p.when].filter(Boolean).join(', ')}</p>}
            </div>,
          ]
        })}
      </div>
      {cut && (
        <button type="button" className={`${s.slab} ${s.earlier}`} data-snap data-glaze="turquoise" onClick={(e) => setMore(e)}>
          <Letters>Earlier</Letters>
          <span>{m.works.length - PLAQUES} more</span>
        </button>
      )}
    </>
  )
}

const TURNS = ['cobalt', 'turquoise', 'saffron']

function Skills({ m }) {
  const named = m.areas.some((a) => a.name)
  return m.areas.map((a, i) => (
    <div key={i} className={s.area} data-named={named || undefined}>
      {named && (
        <Letters as="h3" data-snap>
          {a.name}
        </Letters>
      )}
      <ul>
        {a.tiles.filter(Boolean).map((k, j) => (
          <li key={j} dir="auto" className={s.slab} data-snap data-glaze={TURNS[i % 3]}>
            <span>{k}</span>
          </li>
        ))}
      </ul>
    </div>
  ))
}

function Contact({ m }) {
  return (
    <ul className={s.links}>
      {m.links.map((l, i) => (
        <li key={i}>
          <a href={l.href} className={s.slab} data-snap data-glaze="saffron">
            <Letters>{l.name}</Letters>
            <span dir="ltr">
              <Address>{l.text}</Address>
            </span>
          </a>
        </li>
      ))}
    </ul>
  )
}

export function Panel({ id, m, on, ...rest }) {
  if (id === 'about') return <About m={m} />
  if (id === 'experience') return <Rows rows={m.jobs} on={on} earlier="Earlier" {...rest} />
  if (id === 'education') return <Rows rows={m.schools} on={on} earlier="Earlier" {...rest} />
  if (id === 'projects') return <Projects m={m} on={on} {...rest} />
  if (id === 'skills') return <Skills m={m} />
  return <Contact m={m} />
}
