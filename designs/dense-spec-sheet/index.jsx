import { Fragment, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Barlow_Semi_Condensed, DM_Mono, Noto_Sans_Arabic, Noto_Sans_Hebrew, Roboto_Condensed } from 'next/font/google'
import Filters from './Filters'
import { buildModel, countRows, find, isAsked, listWords, matches, NONE, readQuery, TITLES, writeQuery, yearsText } from './model'
import s from './sheet.module.css'

const text = Barlow_Semi_Condensed({ subsets: ['latin'], weight: ['400', '500', '600'], variable: '--font-sheet', adjustFontFallback: false })
const mono = DM_Mono({ subsets: ['latin'], weight: ['400'], variable: '--font-sheet-mono' })
// narrow faces for scripts Barlow lacks; a browser fetches one only when the page has such letters
const cyrillicGreek = Roboto_Condensed({ subsets: ['cyrillic', 'greek'], variable: '--font-sheet-cg', preload: false, adjustFontFallback: false })
const arabic = Noto_Sans_Arabic({ subsets: ['arabic'], axes: ['wdth'], variable: '--font-sheet-ar', preload: false, adjustFontFallback: false })
const hebrew = Noto_Sans_Hebrew({ subsets: ['hebrew'], axes: ['wdth'], variable: '--font-sheet-he', preload: false, adjustFontFallback: false })
const FONTS = [text, mono, cyrillicGreek, arabic, hebrew].map((f) => f.variable).join(' ')

const HEX = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i
const COLORS = ['paper', 'ink', 'rule', 'shade', 'link', 'match']

// w is a share of the width left over by the reference and period columns
const COLUMNS = {
  experience: [
    { key: 'period', label: 'Period', type: 'date' },
    { key: 'role', label: 'Role', w: 17 },
    { key: 'org', label: 'Organisation', w: 16 },
    { key: 'scope', label: 'Scope', w: 28 },
    { key: 'result', label: 'Key results', w: 39 },
  ],
  projects: [
    { key: 'period', label: 'Period', type: 'date' },
    { key: 'project', label: 'Project', w: 17 },
    { key: 'subject', label: 'Subject', w: 16 },
    { key: 'scope', label: 'Scope', w: 32 },
    { key: 'result', label: 'Outcome', w: 35 },
  ],
  capabilities: [
    { key: 'capability', label: 'Capability', w: 26 },
    { key: 'group', label: 'Group', w: 24 },
    { key: 'used', label: 'Years used', type: 'code', w: 22 },
    { key: 'last', label: 'Last used', type: 'code', w: 12 },
    { key: 'cited', label: 'Cited in rows', type: 'refs', w: 16 },
  ],
  education: [
    { key: 'period', label: 'Period', type: 'date' },
    { key: 'qualification', label: 'Qualification', w: 50 },
    { key: 'institution', label: 'Institution', w: 50 },
  ],
}
const CAPTIONS = {
  experience: ['Post held.', 'Posts held, newest first.'],
  projects: ['Work delivered.', 'Work delivered, newest first.'],
  capabilities: ['Skill, with the rows that back it.', 'Skills, with the rows that back them.'],
  education: ['Qualification.', 'Qualifications, newest first.'],
}

const filled = (v) => (Array.isArray(v) ? v.length > 0 : typeof v === 'string' ? Boolean(v) : Boolean(v?.text))
const Code = ({ children }) => <bdi dir="ltr">{children}</bdi>
// the sheet's own words are English and keep their order on a mirrored sheet
const En = Code
const NoteMark = ({ n }) => (
  <sup className={s.mark}>
    {'\u2060'}
    <a href={`#note-${n}`} aria-label={`Note ${n}`}>
      ({n})
    </a>
  </sup>
)

export default function DenseSpecSheet({ resume, settings }) {
  const m = useMemo(() => buildModel(resume, settings), [resume, settings])
  const [q, setQ] = useState(NONE)
  const [now, setNow] = useState(m.lastGiven)
  const [here, setHere] = useState('')
  const [open, setOpen] = useState(false)
  const [copied, setCopied] = useState('')
  const root = useRef(null)
  const bar = useRef(null)
  const dialog = useRef(null)
  const keep = useRef(null)

  /* ---------- the question lives in the address ---------- */

  useEffect(() => {
    const read = () => setQ(readQuery(window.location.search, m))
    read()
    setNow(Math.max(m.lastGiven || 0, new Date().getFullYear()))
    window.addEventListener('popstate', read)
    return () => window.removeEventListener('popstate', read)
  }, [m])

  const ask = (next) => {
    // hold on to the section being read, because everything above it is about to change height
    const edge = bar.current.getBoundingClientRect().bottom + 1
    const passed = [...root.current.querySelectorAll('[data-section]')].filter((x) => x.getBoundingClientRect().top <= edge)
    keep.current = passed[passed.length - 1] || null
    const path = window.location.pathname + writeQuery(window.location.search, next)
    window.history.replaceState({ ...window.history.state, as: path }, '', path)
    setCopied('')
    setQ(next)
  }

  useLayoutEffect(() => {
    if (!keep.current) return
    window.scrollBy(0, keep.current.getBoundingClientRect().top - bar.current.getBoundingClientRect().height)
    keep.current = null
  }, [q])

  const copy = async () => {
    const link = window.location.origin + window.location.pathname + writeQuery(window.location.search, q)
    try {
      await navigator.clipboard.writeText(link)
      setCopied('Copied')
    } catch {
      // a frame may not write to the clipboard directly, but may copy a selection
      const box = document.createElement('textarea')
      box.value = link
      box.style.cssText = 'position:fixed;top:0;opacity:0'
      document.body.append(box)
      box.select()
      const done = document.execCommand('copy')
      box.remove()
      setCopied(done ? 'Copied' : 'Copy the address instead')
    }
  }

  /* ---------- the page around it ---------- */

  useEffect(() => {
    const before = document.body.style.background
    document.body.style.background = getComputedStyle(root.current).getPropertyValue('--paper')
    return () => {
      document.body.style.background = before
    }
  }, [])

  // marks the sections on screen in the contents list, and tells the table heads how tall the bar above them is
  useEffect(() => {
    let frame = 0
    const look = () => {
      frame = 0
      const h = bar.current.getBoundingClientRect().height
      root.current.style.setProperty('--bar', `${Math.floor(h)}px`)
      const seen = [...root.current.querySelectorAll('[data-section]')].filter((x) => {
        const box = x.getBoundingClientRect()
        return box.bottom > h + 24 && box.top < window.innerHeight - 48
      })
      setHere(seen.map((x) => x.dataset.section).join(' '))
    }
    const soon = () => {
      frame ||= requestAnimationFrame(look)
    }
    look()
    window.addEventListener('scroll', soon, { passive: true })
    const size = new ResizeObserver(soon)
    size.observe(bar.current)
    size.observe(root.current)
    return () => {
      window.removeEventListener('scroll', soon)
      size.disconnect()
      cancelAnimationFrame(frame)
    }
  }, [])

  useEffect(() => {
    if (open && !dialog.current.open) dialog.current.showModal()
  }, [open])

  /* ---------- what the sheet says now ---------- */

  const asked = isAsked(q)
  const shown = new Set(m.rows.filter((r) => matches(r, q)).map((r) => r.id))
  const picked = m.tags.filter((t) => q.tags.includes(t.id))
  const phrases = picked.flatMap((t) => t.find)
  const active = q.kinds.length + q.tags.length + (q.from !== null || q.to !== null ? 1 : 0)
  const filters = m.kinds.length > 0 || m.tags.length > 0 || Boolean(m.years && (m.years.open ? now : m.years.last) > m.years.first)

  // a text with the asked-for terms marked, and figures set heavier so that they can be found by eye
  const words = (value, figures) => {
    const plain = (t, k) =>
      figures
        ? t.split(/(\p{Sc}?\d+(?:[.,]\d+)*(?:\s?%|\p{L}*))/u).map((x, i) => (i % 2 ? <b key={`${k}-${i}`}>{x}</b> : x))
        : t
    const out = []
    let at = 0
    for (const [a, b] of find(value, phrases)) {
      out.push(<Fragment key={at}>{plain(value.slice(at, a), at)}</Fragment>, <mark key={`m${a}`}>{value.slice(a, b)}</mark>)
      at = b
    }
    out.push(<Fragment key={at}>{plain(value.slice(at), at)}</Fragment>)
    return <bdi>{out}</bdi>
  }

  const show = (v, col) => {
    if (!filled(v)) return <span className={s.dash}>—</span>
    if (typeof v === 'string') return <Code>{v}</Code>
    if (col.type === 'refs')
      return v.map((r, i) => (
        <Fragment key={r.id}>
          {i > 0 && ', '}
          {shown.has(r.id) ? <a href={`#${r.id}`}>{r.ref}</a> : r.ref}
        </Fragment>
      ))
    if (col.key === 'subject')
      return v.map((k, i) => (
        <Fragment key={i}>
          {i > 0 && ', '}
          {words(k.text)}
        </Fragment>
      ))
    if (Array.isArray(v))
      return (
        <ul>
          {v.map((x, i) => (
            <li key={i}>
              {words(x.text, true)}
              {x.note && <NoteMark n={x.note} />}
            </li>
          ))}
        </ul>
      )
    const body = words(v.text, col.key === 'scope')
    return (
      <>
        {v.url ? <a href={v.url}>{body}</a> : body}
        {v.note && <NoteMark n={v.note} />}
        {v.sub && <span className={s.sub}>{v.sub}</span>}
      </>
    )
  }

  const table = (key, index) => {
    const rows = m.rows.filter((r) => r.kind === key)
    const left = rows.filter((r) => shown.has(r.id))
    if (!left.length) return null
    // a column no row can fill is left out, whatever the filter
    const cols = COLUMNS[key].filter((c) => rows.some((r) => filled(r.cells[c.key])))
    const dated = cols.some((c) => c.type === 'date')
    const wide = cols.filter((c) => c.type !== 'date')
    const total = wide.reduce((n, c) => n + c.w, 0)
    // where each cell goes when a row is set on two lines (tablet)
    const spot = (c) => {
      const i = wide.indexOf(c)
      if (i < 0) return undefined
      const alone = i % 2 === 0 && i === wide.length - 1
      return { '--col': `${(i % 2) + (dated ? 3 : 2)} / span ${alone ? 2 : 1}`, '--line': Math.floor(i / 2) + 1 }
    }
    return (
      <table role="table" className={s.rows} data-kind={key} data-dated={dated || undefined}>
        <caption>
          <En>
            Table {index}. {CAPTIONS[key][rows.length > 1 ? 1 : 0]}
          </En>
        </caption>
        <colgroup>
          <col className={s.colRef} />
          {cols.map((c) => (
            <col key={c.key} className={c.type === 'date' ? s.colDate : undefined} style={c.type === 'date' ? undefined : { width: `${(c.w / total) * 100}%` }} />
          ))}
        </colgroup>
        <thead role="rowgroup">
          <tr role="row">
            <th role="columnheader" scope="col">
              <En>Ref.</En>
            </th>
            {cols.map((c) => (
              <th key={c.key} role="columnheader" scope="col" style={spot(c)}>
                {c.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody role="rowgroup">
          {left.map((r) => (
            <tr key={r.id} id={r.id} role="row">
              <th role="rowheader" scope="row" className={s.ref}>
                <Code>{r.ref}</Code>
              </th>
              {cols.map((c) => (
                <td key={c.key} role="cell" data-label={c.label} data-type={c.type || 'text'} data-lead={wide[0] === c || undefined} data-empty={!filled(r.cells[c.key]) || undefined} style={spot(c)}>
                  <div>{show(r.cells[c.key], c)}</div>
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    )
  }

  const pairs = (index, caption, heads, list) => (
    <table className={s.pairs}>
      <caption>
        <En>
          Table {index}. {caption}
        </En>
      </caption>
      <thead className={s.sr}>
        <tr>
          <th scope="col">{heads[0]}</th>
          <th scope="col">{heads[1]}</th>
        </tr>
      </thead>
      <tbody>
        {list.map(([k, v], i) => (
          <tr key={i}>
            <th scope="row">
              <bdi>{k}</bdi>
            </th>
            <td>{v}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )

  const chart = () => {
    const jobs = m.rows.filter((r) => r.kind === 'experience' && r.span)
    const from = Math.min(...jobs.map((r) => r.span[0]))
    const ongoing = jobs.some((r) => r.span[1] === Infinity)
    const to = Math.max(...jobs.map((r) => (Number.isFinite(r.span[1]) ? r.span[1] : r.span[0])), ongoing ? now : 0)
    const years = Array.from({ length: to - from + 1 }, (_, i) => from + i)
    // every year is labelled where there is room, otherwise every second, fifth or tenth: room differs with the width
    // most: how many labels that width holds. One that would run past the end is left out.
    const fits = (y, most) => (y % ([1, 2, 5].find((step) => years.length / step <= most) || 10) === 0 && ((to - y + 1) * most) / years.length > 0.65) || undefined
    const inRange = (y) => (q.from !== null || q.to !== null) && y >= (q.from ?? -Infinity) && y <= (q.to ?? Infinity)
    const out = jobs.filter((r) => !shown.has(r.id)).length
    const undated = m.rows.filter((r) => r.kind === 'experience' && !r.span).length
    return (
      <figure className={s.figure}>
        <div className={s.chart} style={{ '--n': years.length }}>
          <div className={s.axis} aria-hidden="true">
            {years.map((y) => (
              <span key={y} data-in={inRange(y) || undefined}>
                <i data-wide={fits(y, 21)} data-mid={fits(y, 11)} data-narrow={fits(y, 6)}>
                  {y}
                </i>
              </span>
            ))}
          </div>
          <ul>
            {jobs.map((r) => {
              const on = shown.has(r.id)
              return (
                <li key={r.id} data-off={!on || undefined}>
                  <span className={s.who}>
                    <span>{r.ref}</span> <bdi>{r.name}</bdi>
                    <span className={s.sr}>: {r.cells.period}</span>
                  </span>
                  <span className={s.cells} aria-hidden="true">
                    {years.map((y) => (
                      <i key={y} data-in={inRange(y) || undefined} data-held={(y >= r.span[0] && y <= r.span[1]) || undefined} />
                    ))}
                  </span>
                </li>
              )
            })}
          </ul>
        </div>
        <figcaption>
          <En>
            Figure 1. Employment by year. One box is a calendar year in which the post was held, in whole or part.
            {out > 0 && ' Outlined posts are filtered out.'}
            {undated > 0 && ` ${undated} ${undated === 1 ? 'post' : 'posts'} without dates not drawn.`}
          </En>
        </figcaption>
      </figure>
    )
  }

  const total = m.rows.length
  const terms = [
    q.kinds.length > 0 && <span key="k">{listWords(q.kinds.map((k) => TITLES[k]), 'and')}</span>,
    picked.length > 0 && (
      <span key="t">
        {picked.slice(0, picked.length > 4 ? 3 : 4).map((t, i, list) => (
          <Fragment key={t.id}>
            {i > 0 && (i === list.length - 1 && picked.length <= 4 ? ' or ' : ', ')}
            <mark>
              <bdi>{t.label}</bdi>
            </mark>
          </Fragment>
        ))}
        {picked.length > 4 && ` or ${picked.length - 3} more`}
      </span>
    ),
    yearsText(q) && <span key="y">{yearsText(q)}</span>,
  ].filter(Boolean)
  const sentence = (
    <En>
      Showing {asked ? `${shown.size} of` : filters ? 'all' : ''} {total} {total === 1 ? 'row' : 'rows'}
      {terms.length > 0 && ': '}
      {terms.map((t, i) => (
        <Fragment key={i}>
          {i > 0 && ', '}
          {t}
        </Fragment>
      ))}
    </En>
  )

  const contents = (after) => m.sections.length > 0 && (
    <nav className={s.contents} aria-label="Contents">
      <h2>Contents</h2>
      <ol>
        {m.sections.map((x) => {
          const all = m.rows.filter((r) => r.kind === x.key)
          const left = all.filter((r) => shown.has(r.id)).length
          return (
            <li key={x.key}>
              <a href={`#${x.key}`} data-here={here.split(' ').includes(x.key) || undefined} onClick={after}>
                <span className={s.no}>{x.no}</span>
                <span>{x.title}</span>
                {all.length > 0 && <span className={s.n}>{asked ? `${left}/${all.length}` : all.length}</span>}
              </a>
            </li>
          )
        })}
        {m.notes.length > 0 && (
          <li>
            <a href="#notes" data-here={here.split(' ').includes('notes') || undefined} onClick={after}>
              <span className={s.no} />
              <span>Notes</span>
              <span className={s.n}>{m.notes.length}</span>
            </a>
          </li>
        )}
      </ol>
    </nav>
  )

  const colors = settings?.colors || {}
  const style = Object.fromEntries(COLORS.filter((k) => HEX.test(colors[k] || '')).map((k) => [`--${k}`, colors[k]]))
  const notes = m.notes.filter((n) => !n.row || shown.has(n.row))

  return (
    <div ref={root} className={`${s.root} ${FONTS}`} style={style} dir={m.dir}>
      <a className={s.skip} href="#sheet">
        Skip to the sheet
      </a>

      <aside className={s.side}>
        <noscript>
          <style>{`.${s.filters},.${s.acts},.${s.openForm}{display:none!important}`}</style>
        </noscript>
        {filters && <Filters m={m} q={q} ask={ask} now={now} />}
        {contents()}
      </aside>

      <main id="sheet" className={s.sheet} tabIndex={-1}>
        <header className={s.head}>
          <p className={s.revision}>
            <span>Specification sheet</span>
            {m.revision && (
              <span>
                Rev. <Code>{m.revision.date}</Code>
                <NoteMark n={m.revision.note} />
              </span>
            )}
            <button type="button" className={`${s.act} ${s.acts}`} onClick={() => window.print()}>
              Print
            </button>
          </p>
          <h1>
            <bdi>{m.name}</bdi>
          </h1>
          {m.label && (
            <p className={s.label}>
              <bdi>{m.label}</bdi>
            </p>
          )}
          {m.sentence && (
            <p className={s.sentence}>
              <bdi>{m.sentence}</bdi>
            </p>
          )}
        </header>

        <div ref={bar} className={s.bar} data-bare={!total || undefined}>
          {total > 0 && <p role="status">{sentence}</p>}
          {asked && (
            <span className={s.acts}>
              <button type="button" className={s.act} onClick={copy}>
                <span aria-live="polite">{copied || 'Copy link'}</span>
              </button>
              <button type="button" className={s.act} onClick={() => ask(NONE)}>
                Clear
              </button>
            </span>
          )}
          {filters && (
            <button type="button" className={s.openForm} aria-haspopup="dialog" onClick={() => setOpen(true)}>
              Filters{active > 0 && ` (${active})`}
            </button>
          )}
        </div>

        {m.sections.map((x) => {
          const all = m.rows.filter((r) => r.kind === x.key)
          const left = all.filter((r) => shown.has(r.id)).length
          return (
            <section key={x.key} id={x.key} data-section={x.key} data-none={(all.length > 0 && !left) || undefined} className={s.section} aria-labelledby={`h-${x.key}`}>
              <h2 id={`h-${x.key}`}>
                <span className={s.no}>{x.no}</span>
                <span>
                  {x.title}
                  {x.note && <NoteMark n={x.note} />}
                </span>
                {asked && all.length > 0 && (
                  <span className={s.left}>
                    <En>
                      {left} of {all.length}
                    </En>
                  </span>
                )}
              </h2>
              {x.key === 'summary' &&
                pairs(
                  x.no,
                  'Plain facts.',
                  ['Item', 'Value'],
                  m.facts.map((f) => [
                    f.label,
                    <Fragment key="v">
                      {f.type ? (
                        <span className={s.code}>
                          <Code>{f.text}</Code>
                        </span>
                      ) : (
                        <bdi>{f.text}</bdi>
                      )}
                      {f.note && <NoteMark n={f.note} />}
                    </Fragment>,
                  ])
                )}
              {x.key === 'contact' &&
                pairs(
                  x.no,
                  'Where to write.',
                  ['Channel', 'Address'],
                  m.contact.map(([k, t, href]) => [
                    k,
                    <a key="a" href={href}>
                      <bdi>{t}</bdi>
                    </a>,
                  ])
                )}
              {COLUMNS[x.key] && table(x.key, x.no)}
              {x.key === 'experience' && m.figure && left > 0 && chart()}
            </section>
          )
        })}

        {m.notes.length > 0 && (
          <section id="notes" data-section="notes" className={`${s.section} ${s.notes}`} aria-labelledby="h-notes">
            <h2 id="h-notes">
              <span className={s.no} />
              <span>Notes</span>
            </h2>
            <ol>
              {notes.map((n) => (
                <li key={n.n} id={`note-${n.n}`}>
                  <span className={s.no}>({n.n})</span>
                  <p>
                    {n.row && (
                      <>
                        Row <a href={`#${n.row}`}>{n.row.slice(1).replace('-', '.')}</a>.{' '}
                      </>
                    )}
                    {n.row ? words(n.text, true) : <bdi>{n.text}</bdi>}
                  </p>
                </li>
              ))}
            </ol>
          </section>
        )}
      </main>

      {/* phone: the same question as a full-screen form */}
      <dialog ref={dialog} className={s.dialog} aria-label="Filters" onClose={() => setOpen(false)}>
        {open && (
          <>
            <div className={s.dialogHead}>
              <p role="status">{sentence}</p>
              <button type="button" className={s.act} onClick={() => dialog.current.close()}>
                Close
              </button>
            </div>
            <div className={s.dialogBody}>
              <Filters m={m} q={q} ask={ask} now={now} />
              {contents(() => dialog.current.close())}
            </div>
            <div className={s.dialogFoot}>
              <button type="button" className={s.clear} disabled={!asked} onClick={() => ask(NONE)}>
                Clear
              </button>
              <button type="button" className={s.done} onClick={() => dialog.current.close()}>
                Show {countRows(m, q)} {countRows(m, q) === 1 ? 'row' : 'rows'}
              </button>
            </div>
          </>
        )}
      </dialog>
    </div>
  )
}
