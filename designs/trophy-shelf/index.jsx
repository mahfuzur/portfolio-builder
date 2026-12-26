import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { Barlow, Barlow_Condensed } from 'next/font/google'
import { plainUrl } from '../../lib/format'
import { H, W, engrave } from './engrave'
import Medallion, { Bell, Dies } from './Medallion'
import { KINDS, TAGGED, collection, decade, foreign, twoRows } from './model'
import { Shelf, useSeen } from './Shelf'
import s from './trophy.module.css'

const text = Barlow({ subsets: ['latin', 'latin-ext', 'vietnamese'], weight: ['400', '500', '600'], variable: '--font-text' })
const plate = Barlow_Condensed({ subsets: ['latin', 'latin-ext', 'vietnamese'], weight: ['500', '600'], variable: '--font-plate' })

// Runs while the page is still being read. It marks the page as one that scripts will run; if they
// have not taken over after eight seconds the mark goes, and every entry stands in full, one after the other.
const MARK = `(function(r){r.setAttribute('data-live','');setTimeout(function(){if(!r.hasAttribute('data-ready'))r.removeAttribute('data-live')},8000)})(document.currentScript.parentElement)`

const PHONE = '(max-width: 699px)'
const onPhone = () => window.matchMedia(PHONE).matches
const toggle = (list, x) => (list.includes(x) ? list.filter((y) => y !== x) : [...list, x])
const NONE = { kinds: [], tags: [], from: null, to: null }

// Capitals for Latin letters only
const Caps = ({ as: Tag = 'span', children, className = '', ...rest }) => (
  <Tag className={`${s.caps} ${className}`} data-foreign={foreign(children) || undefined} {...rest}>
    {children}
  </Tag>
)

function Banner({ title, seed = title, kind, sub, when, drawn }) {
  const lines = useMemo(() => (drawn ? engrave(seed) : []), [seed, drawn])
  const id = useId().replace(/\W/g, '')
  return (
    <header className={s.banner}>
      {drawn && (
        <svg key={seed} className={s.engraving} viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMaxYMid slice" aria-hidden="true" focusable="false">
          <defs>
            <linearGradient id={id} gradientUnits="userSpaceOnUse" x1="120" y1={H} x2={W} y2="0">
              <stop offset="0" className={s.g0} />
              <stop offset="0.5" className={s.g1} />
              <stop offset="0.72" className={s.g2} />
              <stop offset="0.88" className={s.g1} />
              <stop offset="1" className={s.g3} />
            </linearGradient>
          </defs>
          <path d={lines.join('')} fill="none" stroke={`url(#${id})`} strokeWidth="1" vectorEffect="non-scaling-stroke" />
        </svg>
      )}
      <div className={s.title}>
        {kind && <Caps as="p" className={s.kind}>{kind}</Caps>}
        <Caps as="h2">{title}</Caps>
        {sub && <p className={s.sub}>{sub}{when && ' · '}{when && <bdi>{when}</bdi>}</p>}
        {!sub && when && <p className={s.sub}>{when}</p>}
      </div>
    </header>
  )
}

export default function TrophyShelf({ resume, settings }) {
  const c = useMemo(() => collection(resume, settings), [resume, settings])
  const { entries, collector, tags, kinds, years, links, basics } = c
  const byId = useMemo(() => new Map([collector, ...entries].filter(Boolean).map((e) => [e.id, e])), [collector, entries])

  const [now, setNow] = useState(collector?.id || entries[0]?.id || null)
  const [filter, setFilter] = useState(NONE)
  const [shelf, setShelf] = useState(false) // the long shelf, in place of one entry
  const [open, setOpen] = useState(false) // phone: the pane has slid over the list
  const [read, setRead] = useState(() => new Set())
  const [ready, setReady] = useState(false)
  const [opening, setOpening] = useState(true)
  const [allTags, setAllTags] = useState(false)
  const root = useRef(null)
  const pane = useRef(null)
  const list = useRef(null)
  const bell = useRef(null)
  const back = useRef(null)
  const from = useRef(null) // what opened the pane on a phone, to give the focus back to

  /* ---------- filtering ---------- */

  const lo = filter.from ?? years?.min
  const hi = filter.to ?? years?.max
  const narrowed = years && (lo > years.min || hi < years.max)
  const active = filter.kinds.length > 0 || filter.tags.length > 0 || Boolean(narrowed)
  const picked = tags.filter((t) => filter.tags.includes(t.id))

  const fits = (e, f) => {
    const a = f.from ?? years?.min
    const b = f.to ?? years?.max
    return (
      (!f.kinds.length || f.kinds.includes(e.kind)) &&
      tags.every((t) => !f.tags.includes(t.id) || t.names.has(e.id)) &&
      (!years || (a <= years.min && b >= years.max) || (e.from && e.from <= b && e.to >= a))
    )
  }
  const left = active ? entries.filter((e) => fits(e, filter)) : entries
  const earned = (m) => picked.every((t) => t.earned.has(m.id))
  const lit = (e) => e.medals.filter(earned)
  const some = (f) => entries.some((e) => fits(e, f))

  const set = (next) => {
    const f = { ...filter, ...next }
    const on = f.kinds.length > 0 || f.tags.length > 0 || (years && ((f.from ?? years.min) > years.min || (f.to ?? years.max) < years.max))
    setFilter(f)
    setShelf(Boolean(on))
    setOpening(false)
  }
  // what was pressed inside the pane is gone once the pane shows something else: keep the focus near
  const settle = () => (onPhone() ? back : pane).current?.focus({ preventScroll: true })
  // from inside the pane a skill replaces whatever was set, so it always leads somewhere
  const only = (tag) => {
    setFilter({ ...NONE, tags: [tag.id] })
    setShelf(true)
    settle()
  }

  const long = shelf && active
  const entry = byId.get(now)
  const view = long ? `shelf:${JSON.stringify(filter)}` : now

  /* ---------- opening entries ---------- */

  const show = (id, source) => {
    setNow(id)
    setShelf(false)
    if (pane.current.contains(source)) settle()
    else if (onPhone()) {
      from.current = source
      setOpen(true)
    }
  }
  const showShelf = (e) => {
    from.current = e.currentTarget
    setShelf(true)
    if (onPhone()) setOpen(true)
  }
  const close = () => {
    setOpen(false)
    const el = from.current
    if (el?.isConnected) el.focus({ preventScroll: true })
    else list.current?.querySelector('a')?.focus({ preventScroll: true })
  }
  useEffect(() => {
    if (open) back.current?.focus({ preventScroll: true })
  }, [open])
  useEffect(() => {
    pane.current?.scrollTo({ top: 0 })
  }, [view])

  // keep the plate of what is on show in sight, moving nothing but the list
  useEffect(() => {
    const box = list.current
    const el = box?.querySelector('[aria-current]')
    if (!el || onPhone()) return
    const a = el.getBoundingClientRect()
    const b = box.getBoundingClientRect()
    if (a.top < b.top + 8) box.scrollTop -= b.top + 8 - a.top
    else if (a.bottom > b.bottom - 34) box.scrollTop += a.bottom - b.bottom + 34
  }, [now, long])
  useEffect(() => {
    if (list.current) list.current.scrollTop = 0
  }, [filter])

  const rail = [...(collector && !active ? [collector] : []), ...left]
  const stop = rail.some((e) => e.id === now) ? now : rail[0]?.id
  const onListKey = (e) => {
    const links = [...list.current.querySelectorAll('a')]
    const at = links.indexOf(document.activeElement)
    const to = { ArrowDown: at + 1, ArrowUp: at - 1, Home: 0, End: links.length - 1 }[e.key]
    if (at < 0 || to === undefined) return
    e.preventDefault()
    const el = links[Math.max(0, Math.min(links.length - 1, to))]
    el.focus()
    if (!onPhone()) show(el.dataset.id)
  }
  const go = (id) => (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey) return
    e.preventDefault()
    show(id, e.currentTarget)
  }

  /* ---------- light ---------- */

  const spot = useRef(null) // the shelf of the entry on show
  const wants = ready && !long && entry && (entry.medals?.length || entry.side) && !read.has(entry.id)
  useSeen(spot, 700, () => setRead((r) => new Set(r).add(entry.id)), wants ? entry.id : '')

  const stateOf = (e) => (m) => {
    if (picked.length && !long && fits(e, filter)) return earned(m) ? 'lit' : 'dim'
    return read.has(e.id) ? 'lit' : 'dull'
  }

  /* ---------- the page ---------- */

  useEffect(() => {
    setReady(true)
    root.current.setAttribute('data-live', '')
    const before = document.body.style.background
    document.body.style.background = getComputedStyle(root.current).getPropertyValue('--baize')
    const t = setTimeout(() => setOpening(false), 4200)
    return () => {
      clearTimeout(t)
      document.body.style.background = before
    }
  }, [])

  useEffect(() => {
    const shut = (e) => {
      const el = bell.current
      if (el?.open && (e.type === 'keydown' ? e.key === 'Escape' : !el.contains(e.target))) {
        el.open = false
        if (e.type === 'keydown') el.querySelector('summary').focus()
      } else if (e.type === 'keydown' && e.key === 'Escape' && open) close()
    }
    document.addEventListener('pointerdown', shut)
    document.addEventListener('keydown', shut)
    return () => {
      document.removeEventListener('pointerdown', shut)
      document.removeEventListener('keydown', shut)
    }
  })

  const grouped = rail.length > 20
  const rows = rail.map((e, i) => ({ e, i, head: grouped && e.kind !== 'about' && (i === 0 || rail[i - 1].kind === 'about' || decade(rail[i - 1], years) !== decade(e, years)) ? decade(e, years) : '' }))
  const few = twoRows(tags) // on a phone the row scrolls and holds them all
  const longest = Math.max(...basics.name.split(/[\s-]+/).map((w) => w.length))
  const span = (a, b) => (a === b ? String(a) : `${a}–${years.now && b === years.max ? 'now' : b}`)
  const said = [...picked.map((t) => t.name), ...filter.kinds.map((k) => KINDS[k]), ...(narrowed ? [span(lo, hi)] : [])]
  const winners = left.filter((e) => lit(e).length)
  const others = left.filter((e) => !lit(e).length)
  const total = winners.reduce((n, e) => n + lit(e).length, 0)
  const wall = entries.filter((e) => e.medals.length)
  const isLive = (e) => !long && e.id === now

  const Tag = ({ tag, children }) => (
    <button type="button" className={s.chip} aria-pressed={filter.tags.includes(tag.id) && active} onClick={() => only(tag)}>
      {children || tag.name}
    </button>
  )
  const after = (e) => {
    const at = rail.indexOf(e)
    const next = at >= 0 ? rail[at + 1] : null
    return (
      next && (
        <a className={s.next} href={`#${next.id}`} onClick={go(next.id)}>
          <span>Next on the list</span>
          <Caps as="b">{next.name}</Caps>
        </a>
      )
    )
  }

  return (
    <main
      ref={root}
      className={`${s.root} ${text.variable} ${plate.variable}`}
      style={c.colours}
      dir={c.rtl ? 'rtl' : 'ltr'}
      data-ready={ready || undefined}
      data-open={open || undefined}
      data-opening={opening || undefined}
      data-felt={c.felt || undefined}
      suppressHydrationWarning
    >
      <script dangerouslySetInnerHTML={{ __html: MARK }} />
      <Dies />

      <div className={s.side}>
        <header className={s.plate} style={{ '--n': Math.min(rail.length, 9) }}>
          <Caps as="h1" style={{ '--fit': Math.min(basics.name.length > 26 ? 0.84 : 1, 14.5 / longest) }}>
            {basics.name}
          </Caps>
          {(basics.label || c.where) && <p className={s.label}>{basics.label || c.where}</p>}
          {c.line && <p className={s.line}>{c.line}</p>}
        </header>

        {(kinds.length > 1 || years || tags.length > 0) && (
          <div className={s.filters} role="group" aria-label="Filter the collection">
            {kinds.length > 1 && (
              <div className={s.kinds}>
                <button type="button" className={s.chip} data-all="" aria-pressed={!filter.kinds.length} onClick={() => set({ kinds: [] })}>
                  All
                </button>
                {kinds.map((k) => {
                  const on = filter.kinds.includes(k)
                  return (
                    <button key={k} type="button" className={s.chip} aria-pressed={on} disabled={!on && !some({ ...filter, kinds: [k] })} onClick={() => set({ kinds: toggle(filter.kinds, k) })}>
                      {KINDS[k]}
                    </button>
                  )
                })}
              </div>
            )}
            {years && (
              <div className={s.years}>
                <output aria-hidden="true">{lo}</output>
                <div className={s.rule} style={{ '--a': (lo - years.min) / (years.max - years.min), '--b': (hi - years.min) / (years.max - years.min), '--ticks': years.max - years.min }}>
                  <input type="range" aria-label="From year" min={years.min} max={years.max} value={lo} style={{ zIndex: lo > (years.min + years.max) / 2 ? 2 : 1 }} onChange={(e) => set({ from: Math.min(+e.target.value, hi) })} />
                  <input type="range" aria-label="To year" min={years.min} max={years.max} value={hi} aria-valuetext={years.now && hi === years.max ? 'now' : undefined} onChange={(e) => set({ to: Math.max(+e.target.value, lo) })} />
                </div>
                <output aria-hidden="true">{years.now && hi === years.max ? 'now' : hi}</output>
              </div>
            )}
            {tags.length > 0 && (
              <div className={s.tags} role="group" aria-label="Skills">
                {tags.map((t, i) => {
                  const on = filter.tags.includes(t.id)
                  return (
                    <button key={t.id} type="button" className={s.chip} data-extra={(i >= few && !allTags && !on) || undefined} aria-pressed={on} disabled={!on && !some({ ...filter, tags: [...filter.tags, t.id] })} onClick={() => set({ tags: toggle(filter.tags, t.id) })}>
                      {t.name}
                    </button>
                  )
                })}
                {tags.length > few && (
                  <button type="button" className={s.toggle} aria-expanded={allTags} onClick={() => setAllTags(!allTags)}>
                    {allTags ? 'Fewer skills' : `${tags.length - few} more`}
                  </button>
                )}
              </div>
            )}
          </div>
        )}

        {entries.length > 1 && (
          <div className={s.tally}>
            <p role="status">
              <bdi>{active ? (left.length ? `${left.length} of ${entries.length} entries remain` : 'No entries match') : `${entries.length} entries in the collection`}</bdi>
            </p>
            {active && (
              <button type="button" className={s.clear} onClick={() => { setFilter(NONE); setShelf(false) }}>
                Clear
              </button>
            )}
          </div>
        )}
        {active && left.length > 0 && (
          <button type="button" className={s.toShelf} onClick={showShelf}>
            {total ? 'See them on one shelf' : 'See what remains'}
          </button>
        )}

        <nav className={s.list} aria-label="Collection" ref={list} onKeyDown={onListKey}>
          <ul>
            {rows.map(({ e, i, head }) => {
              const dots = picked.length ? lit(e).length : 0
              return (
                <li key={e.id}>
                  {head && <p className={s.decade}>{head}</p>}
                  <a
                    href={`#${e.id}`}
                    data-id={e.id}
                    className={s.entry}
                    style={{ '--i': Math.min(i, 9) }}
                    aria-current={!long && e.id === now ? 'true' : undefined}
                    tabIndex={ready && e.id !== stop ? -1 : undefined}
                    onClick={go(e.id)}
                  >
                    <Caps as="b">{e.name}</Caps>
                    <small>{e.kind === 'about' ? 'In their own words' : [TAGGED[e.kind], e.when].filter(Boolean).join(' · ')}</small>
                    {dots > 0 && (
                      <span className={s.dots}>
                        <span className={s.sr}>, {dots === 1 ? 'one medallion lit' : `${dots} medallions lit`}</span>
                        {Array.from({ length: Math.min(dots, 5) }, (_, k) => (
                          <i key={k} />
                        ))}
                      </span>
                    )}
                  </a>
                </li>
              )
            })}
          </ul>
        </nav>

        {links.length > 0 && (
          <details className={s.contact} ref={bell}>
            <summary>
              <Bell />
              <Caps>Ring for contact</Caps>
            </summary>
            <ul>
              {links.map(([k, t, href], i) => (
                <li key={i}>
                  <a href={href}>
                    <small>{k}</small>
                    <span>{t}</span>
                  </a>
                </li>
              ))}
            </ul>
          </details>
        )}
      </div>

      <section className={s.pane} ref={pane} tabIndex={ready ? 0 : undefined} aria-label={ready ? 'On show' : undefined}>
        <div className={s.bar}>
          <button type="button" ref={back} onClick={close}>
            <svg viewBox="0 0 12 20" aria-hidden="true"><path d="M10 2L2 10l8 8" /></svg>
            Collection
          </button>
        </div>

        {long && (
          <article className={s.article} data-on="" key={view}>
            <Banner title={said.join(' + ') || 'Everything'} kind={picked.length ? 'Earned with' : 'Selected'} sub={total ? `${total === 1 ? 'One medallion' : `${total} medallions`} from ${winners.length === 1 ? 'one entry' : `${winners.length} entries`}` : ''} drawn />
            <div className={s.body}>
              {winners.map((e) => (
                <Group key={e.id} e={e} medals={lit(e)} go={go} />
              ))}
              {others.length > 0 && (
                <section className={s.others}>
                  <Caps as="h3">{!total ? (picked.length ? 'Named in these entries' : 'These entries match') : picked.length ? 'Also named in' : 'Also here, without medallions'}</Caps>
                  <ul>
                    {others.map((e) => (
                      <li key={e.id}>
                        <a href={`#${e.id}`} className={s.entry} onClick={go(e.id)}>
                          <Caps as="b">{e.name}</Caps>
                          <small>{[TAGGED[e.kind], e.when].filter(Boolean).join(' · ')}</small>
                        </a>
                      </li>
                    ))}
                  </ul>
                </section>
              )}
              {!left.length && <p className={s.none}>Nothing in the collection falls between these years. Move the brass knobs apart, or clear the filters.</p>}
            </div>
          </article>
        )}

        {collector && (
          <article className={s.article} id={collector.id} data-on={isLive(collector) ? '' : undefined}>
            <Banner title={collector.name} seed={basics.name} sub={basics.label && c.where} drawn={isLive(collector)} />
            <div className={s.body}>
              <div className={s.about} data-side={collector.side ? '' : undefined}>
                {collector.account.length > 0 && (
                  <div className={s.account}>
                    {collector.account.map((p, i) => (
                      <p key={i}>{p}</p>
                    ))}
                  </div>
                )}
                {collector.side && (
                  <section className={s.own} data-state={read.has(collector.id) ? 'lit' : 'dull'} ref={isLive(collector) ? spot : undefined} style={{ '--k': 0 }}>
                    <span className={s.niche} aria-hidden="true">
                      <Medallion relief={collector.side.relief} />
                    </span>
                    <div>
                      <p className={s.onTheSide}>On the side</p>
                      <h3>{collector.side.url ? <a href={collector.side.url}>{collector.side.name}</a> : collector.side.name}</h3>
                      {collector.side.description && <p>{collector.side.description}</p>}
                    </div>
                  </section>
                )}
              </div>
              {wall.length > 0 && (
                <section className={s.wall}>
                  <Caps as="h3">The whole collection</Caps>
                  <p className={s.hint}>
                    <bdi>One medallion for each thing done. They warm to brass as you read.</bdi>
                  </p>
                  <ul>
                    {wall.map((e) => (
                      <li key={e.id} data-state={read.has(e.id) ? 'lit' : 'dull'} style={{ '--i': Math.min(rail.indexOf(e), 9), '--k': 0 }}>
                        <a href={`#${e.id}`} onClick={go(e.id)}>
                          <span className={s.niche} aria-hidden="true">
                            {e.medals.slice(0, 5).map((m) => (
                              <Medallion key={m.id} relief={m.relief} />
                            ))}
                          </span>
                          <span className={s.of}>{e.name}</span>
                        </a>
                      </li>
                    ))}
                  </ul>
                </section>
              )}
              {collector.asides.length > 0 && (
                <div className={s.asides}>
                  {collector.asides.map(([h, ps]) => (
                    <section key={h}>
                      <Caps as="h3">{h}</Caps>
                      {ps.map((p, i) => (
                        <p key={i}>{p}</p>
                      ))}
                    </section>
                  ))}
                </div>
              )}
              {collector.groups.length > 0 && (
                <section className={s.kit}>
                  <Caps as="h3">Skills</Caps>
                  <dl>
                    {collector.groups.map((g, i) => (
                      <div key={i} data-alone={g.alone || undefined}>
                        {!g.alone && <dt>{g.name}</dt>}
                        <dd>
                          {g.tags.map((t, k) =>
                            t.tag.names.size ? (
                              <Tag key={k} tag={t.tag}>
                                {t.name}
                              </Tag>
                            ) : (
                              <span key={k} className={s.word}>
                                {t.name}
                              </span>
                            )
                          )}
                        </dd>
                      </div>
                    ))}
                  </dl>
                </section>
              )}
              {after(collector)}
            </div>
          </article>
        )}

        {entries.map((e) => (
          <article key={e.id} className={s.article} id={e.id} data-on={isLive(e) ? '' : undefined}>
            <Banner title={e.name} kind={TAGGED[e.kind]} sub={e.sub} when={e.when} drawn={isLive(e)} />
            <div className={s.body} data-bare={!(e.story.length || e.tags.length || e.url || e.medals.length || after(e)) || undefined}>
              {(e.story.length > 0 || e.tags.length > 0 || e.url) && (
                <div className={s.story}>
                  <div>
                    {e.story.map((p, i) => (
                      <p key={i}>{p}</p>
                    ))}
                    {e.url && (
                      <p className={s.visit}>
                        <a href={e.url}>{plainUrl(e.url)}</a>
                      </p>
                    )}
                  </div>
                  {e.tags.length > 0 && (
                    <div className={s.filed} role="group" aria-label="Skills in this entry">
                      {e.tags.map((t) => (
                        <Tag key={t.id} tag={t} />
                      ))}
                    </div>
                  )}
                </div>
              )}
              {e.medals.length > 0 && <Shelf medals={e.medals} state={stateOf(e)} label={e.kind === 'study' ? 'Qualifications' : 'Achievements'} innerRef={isLive(e) ? spot : undefined} />}
              <div className={s.foot}>
                {active && fits(e, filter) && (
                  <button type="button" className={s.toShelf} data-here="" onClick={() => { setShelf(true); settle() }}>
                    Back to the long shelf
                  </button>
                )}
                {after(e)}
              </div>
            </div>
          </article>
        ))}
      </section>
    </main>
  )
}

// One entry's part of the long shelf: the medallions that match, glowing, and the rest standing dull behind
function Group({ e, medals, go }) {
  const [on, setOn] = useState(false)
  const box = useRef(null)
  useSeen(box, 120, () => setOn(true), on ? '' : e.id)
  const rest = e.medals.filter((m) => !medals.includes(m))
  return (
    <section className={s.group} ref={box}>
      <div className={s.whose}>
        <h3>
          <a href={`#${e.id}`} onClick={go(e.id)}>
            <Caps>{e.name}</Caps>
          </a>
        </h3>
        <p>{[TAGGED[e.kind], e.when].filter(Boolean).join(' · ')}</p>
        {rest.length > 0 && (
          <div className={s.rest} aria-hidden="true">
            {rest.slice(0, 6).map((m) => (
              <Medallion key={m.id} relief={m.relief} />
            ))}
          </div>
        )}
      </div>
      <Shelf medals={medals} state={() => (on ? 'lit' : 'dull')} label={`${e.name}, matching`} />
    </section>
  )
}
