import { Fragment, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { fonts } from './fonts'
import { KINDS, buildModel, countLine, marked, matches, terms } from './model'
import s from './changelog.module.css'

const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i
const COLORS = ['page', 'ink', 'spine', 'added', 'changed', 'fixed']
const WORD = { all: 'All', added: 'Added', changed: 'Changed', fixed: 'Fixed' }
const STORY = { all: 'Newest first.', added: 'Everything learned and built.', changed: 'The turning points.', fixed: 'Problems solved.' }
const FADE = 200
const EVERYTHING = { kind: 'all', list: [] }

const useBrowserLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect
const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches
const cx = (...c) => c.filter(Boolean).join(' ')

async function copy(text) {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    // inside a frame the clipboard may be closed to scripts; the old way often still works
    const back = document.activeElement
    const box = document.createElement('textarea')
    box.value = text
    box.style.cssText = 'position:fixed;top:0;opacity:0'
    document.body.append(box)
    box.select()
    let done = false
    try {
      done = document.execCommand('copy')
    } catch {}
    box.remove()
    back?.focus?.({ preventScroll: true })
    return done
  }
}

const Text = ({ t, list }) => marked(t, list).map(([part, hit], i) => (hit ? <mark key={i}>{part}</mark> : <Fragment key={i}>{part}</Fragment>))

// A sentence the design wrote is English, so it runs left to right on any page.
const Own = ({ foreign = false, children }) => (!foreign ? <bdi dir="ltr">{children}</bdi> : children)

const Sentence = ({ parts, list = [] }) =>
  parts.map((p, i) => {
    const text = <Text t={p.t} list={list} />
    if (p.url)
      return (
        <a key={i} href={p.url} className={p.b ? s.strong : undefined}>
          {text}
        </a>
      )
    return p.b ? <b key={i}>{text}</b> : <Fragment key={i}>{text}</Fragment>
  })

function Details({ entry, list = [] }) {
  return (
    <>
      {entry.from && (
        <p className={s.from}>
          <Text t={entry.from} list={list} />
        </p>
      )}
      {entry.notes?.length > 0 && (
        <ul className={s.sub}>
          {entry.notes.map((n, i) => (
            <li key={i}>
              <Text t={n} list={list} />
            </li>
          ))}
        </ul>
      )}
      {entry.extra?.length > 0 && (
        <p className={s.extra}>
          <Text t={entry.extra.join(', ')} list={list} />
        </p>
      )}
    </>
  )
}

const Badge = ({ kind }) => (
  <span className={cx(s.badge, s[kind])}>
    <span aria-hidden="true">{WORD[kind][0]}</span>
    {WORD[kind]}
    <span className={s.sr}>: </span>
  </span>
)

export default function Changelog({ resume, settings }) {
  const m = useMemo(() => buildModel(resume, settings), [resume, settings])
  const first = Number.isInteger(settings?.showFirst) && settings.showFirst > 0 ? settings.showFirst : 6

  const [kind, setKind] = useState('all')
  const [query, setQuery] = useState('')
  const list = useMemo(() => terms(query), [query])
  // what the page is laid out for, and what it was laid out for before that
  const [laid, setLaid] = useState({ now: EVERYTHING, before: EVERYTHING })
  const [unfolded, setUnfolded] = useState({})
  const [copied, setCopied] = useState(null)
  const [stuck, setStuck] = useState(false)
  const root = useRef(null)
  const history = useRef(null)
  const field = useRef(null)
  const copyTimer = useRef(0)

  // Entries that no longer match fade first; the line closes up when they are gone.
  const wanted = kind + '|' + list.join(' ')
  useEffect(() => {
    const go = () => setLaid((l) => (l.now.kind + '|' + l.now.list.join(' ') === wanted ? l : { now: { kind, list }, before: l.now }))
    const t = setTimeout(go, calm() ? 0 : FADE)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wanted])

  // The page just got shorter or longer: begin again at the top of the history if the visitor was past it.
  const begun = useRef(false)
  useBrowserLayoutEffect(() => {
    if (!begun.current) {
      begun.current = true
      return
    }
    const top = history.current?.getBoundingClientRect().top
    if (top < 0) window.scrollBy({ top, behavior: 'instant' })
  }, [laid])

  useEffect(() => {
    const before = document.body.style.background
    document.body.style.background = getComputedStyle(root.current).getPropertyValue('--page')
    return () => {
      document.body.style.background = before
    }
  }, [settings])

  // Releases further down fade in as they are reached. Without scripts they are simply there.
  useEffect(() => {
    if (!history.current || calm()) return
    const seen = new IntersectionObserver(
      (items) => {
        for (const it of items)
          if (it.isIntersecting) {
            delete it.target.dataset.wait
            seen.unobserve(it.target)
          }
      },
      { rootMargin: '0px 0px -6% 0px' }
    )
    const waiting = [...history.current.querySelectorAll('[data-release]')].filter((el) => el.getBoundingClientRect().top > window.innerHeight)
    for (const el of waiting) {
      el.dataset.wait = ''
      seen.observe(el)
    }
    return () => {
      seen.disconnect()
      for (const el of waiting) delete el.dataset.wait
    }
  }, [m])

  // The bar shows whose notes these are once the name has scrolled away.
  useEffect(() => {
    if (!history.current) return
    const mark = history.current.firstElementChild
    const watch = new IntersectionObserver(([it]) => setStuck(!it.isIntersecting && it.boundingClientRect.top < 0))
    watch.observe(mark)
    return () => watch.disconnect()
  }, [m])

  useEffect(() => () => clearTimeout(copyTimer.current), [])

  const share = async (e, id) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
    e.preventDefault()
    const link = `${window.location.href.split('#')[0]}#${id}`
    window.history.replaceState(window.history.state, '', link)
    const ok = await copy(link)
    setCopied({ id, text: ok ? 'Link copied' : 'Link in address' })
    clearTimeout(copyTimer.current)
    copyTimer.current = setTimeout(() => setCopied(null), 2000)
  }

  const clear = () => {
    setKind('all')
    setQuery('')
    field.current?.focus({ preventScroll: true })
  }

  const kinds = KINDS.filter((k) => m.totals[k])
  const total = kinds.reduce((t, k) => t + m.totals[k], 0)
  // a handful of entries needs no filter
  const filterable = total > 4

  const { now, before } = laid
  const open = now.kind !== 'all' || now.list.length > 0
  const view = m.releases.map((r) => {
    const entries = r.entries.map((e) => ({ e, here: matches(e, now.kind, now.list), stays: matches(e, kind, list), was: matches(e, before.kind, before.list) }))
    const here = entries.filter((x) => x.here)
    return { r, entries, here: here.length, stays: entries.filter((x) => x.stays).length, was: entries.some((x) => x.was), cut: !open && here.length > first }
  })
  const top = view.findIndex((v) => v.here)
  const last = view.findLastIndex((v) => v.here)
  const found = view.reduce((t, v) => t + v.stays, 0)
  const foundIn = view.filter((v) => v.stays).length

  const style = {}
  for (const k of COLORS) if (HEX.test(settings?.colors?.[k] || '')) style[`--${k}`] = settings.colors[k]

  const long = m.basics.name.length
  const { next, running } = m.unreleased
  const unreleased = next.length + running.length > 0
  const contactLinks = m.contact.map(([k, text, href], i) => (
    <li key={i}>
      <a href={href}>
        <span>{k}</span>
        <bdi>{text}</bdi>
      </a>
    </li>
  ))

  return (
    <div ref={root} className={cx(s.root, fonts, now === EVERYTHING && s.opening)} style={style} dir={m.dir}>
      <main className={s.page}>
        <header className={cx(s.row, s.top)}>
          <h1 className={cx(long > 16 && s.longer, long > 30 && s.longest)}>{m.basics.name}</h1>
          {(m.basics.label || m.where) && (
            <div className={s.facts}>
              {m.basics.label && <p>{m.basics.label}</p>}
              {m.where && <p className={s.muted}>{m.where}</p>}
            </div>
          )}
          {m.lead && (
            <div className={s.intro}>
              <p className={cx(s.lead, m.lead.length > 260 && s.leadLong)}>{m.lead}</p>
              {m.more.map((p, i) => (
                <p key={i} className={s.more}>
                  {p}
                </p>
              ))}
            </div>
          )}
        </header>

        {(unreleased || contactLinks.length > 0) && (
          <section className={cx(s.row, s.unreleased)} aria-labelledby={unreleased ? 'unreleased' : 'request'}>
            {unreleased && (
              <h2 id="unreleased" className={s.side}>
                Unreleased
              </h2>
            )}
            <div className={s.main}>
              {next.map((p, i) => (
                <p key={i} className={s.next}>
                  {p}
                </p>
              ))}
              {running.length > 0 && (
                <ul className={s.running}>
                  {running.map((e, i) => (
                    <li key={i} className={s.entry}>
                      <span className={cx(s.badge, s.open)}>
                        {e.label}
                        <span className={s.sr}>: </span>
                      </span>
                      {e.date && <span className={s.date}>{e.date}</span>}
                      <div className={s.text}>
                        <p>
                          <Sentence parts={e.text} />
                        </p>
                        <Details entry={e} />
                      </div>
                    </li>
                  ))}
                </ul>
              )}
              {contactLinks.length > 0 && (
                <div className={s.request}>
                  <h3 id="request">Request a feature</h3>
                  <ul>{contactLinks}</ul>
                </div>
              )}
            </div>
          </section>
        )}

        {total > 0 && (
          <section ref={history} className={cx(s.history, !filterable && s.unfiltered)} aria-labelledby="releases">
            <div className={s.mark} aria-hidden="true" />
            <h2 id="releases" className={s.sr}>
              Releases
            </h2>
            {filterable && (
              <>
                <div className={s.bar} data-stuck={stuck || undefined}>
                  <span className={s.whose} aria-hidden="true">
                    {m.basics.name}
                  </span>
                  <div className={s.tools} role="group" aria-label="Filter the history">
                    {kinds.length > 1 && (
                      <div className={s.chips}>
                        {['all', ...kinds].map((k) => (
                          <button key={k} type="button" className={cx(s.chip, s[k])} aria-pressed={kind === k} onClick={(e) => {
                              setKind(kind === k ? 'all' : k)
                              e.currentTarget.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'instant' })
                            }}>
                            {k !== 'all' && (
                              <span className={s.letter} aria-hidden="true">
                                {WORD[k][0]}
                              </span>
                            )}
                            {WORD[k]} <span className={s.count}>{k === 'all' ? total : m.totals[k]}</span>
                          </button>
                        ))}
                      </div>
                    )}
                    <label className={s.field}>
                      <span className={s.sr}>Show only entries with this word</span>
                      <input ref={field} type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Narrow by word" autoComplete="off" spellCheck={false} enterKeyHint="search" />
                    </label>
                  </div>
                </div>
                <p className={s.showing} role="status">
                  {found > 0 ? (
                    <Own>
                      <b>{countLine(kind, found, foundIn)}</b>
                      {list.length > 0 ? ` with “${query.trim()}”.` : `. ${STORY[kind]}`}
                    </Own>
                  ) : (
                    <Own>
                      <b>Nothing found</b> with “{query.trim()}”{kind !== 'all' && ` among the ${countLine(kind, 2, 1).split(' ')[1]}`}.
                    </Own>
                  )}
                </p>
                {found === 0 && (
                  <button type="button" className={cx(s.showAll, s.clear)} onClick={clear}>
                    Show everything
                  </button>
                )}
              </>
            )}

            <ol className={s.releases}>
              {view.map(({ r, entries, here, stays, was, cut }, i) => {
                const folded = cut && !unfolded[r.id]
                let shown = 0
                const major = r.job || r.versions.length > 1
                const version = r.versions.join('–')
                return (
                  <li
                    key={r.id}
                    id={r.id}
                    data-release=""
                    className={cx(s.release, !here && s.gone, !stays && s.leaving, here > 0 && !was && s.arriving, i === top && s.first, i === last && s.last)}
                    style={{ '--i': Math.min(i, 7) }}
                  >
                    <span className={s.rail} aria-hidden="true" />
                    <div className={s.tagCell}>
                      {version && (
                        <a href={`#${r.id}`} className={cx(s.tag, major && s.major, version.length > 5 && s.range)} onClick={(e) => share(e, r.id)}>
                          <span className={s.sr}>Copy a link to version </span>
                          <bdi dir="ltr">{version}</bdi>
                          <span className={s.hint} aria-hidden="true">
                            {copied?.id === r.id ? copied.text : 'Copy link'}
                          </span>
                        </a>
                      )}
                    </div>
                    <div className={s.body} data-copied={copied?.id === r.id || undefined}>
                      {r.title && <h3>{r.title}</h3>}
                      {r.summary && (
                        <p className={s.summary}>
                          <Own foreign={!r.ours}>
                            <Text t={r.summary} list={now.list} />
                          </Own>
                        </p>
                      )}
                      <ul id={`${r.id}-entries`}>
                        {entries.map(({ e, here: isHere, stays: willStay, was: wasHere }) => {
                          if (isHere) shown++
                          return (
                            <li key={e.id} className={cx(s.entry, !isHere && s.gone, !willStay && s.leaving, isHere && !wasHere && s.arriving, folded && shown > first && s.folded)}>
                              <Badge kind={e.kind} />
                              {e.date && (
                                <span className={s.date}>
                                  <bdi dir="ltr">{e.date}</bdi>
                                </span>
                              )}
                              <div className={s.text}>
                                <p>
                                  {e.skill && <span className={s.skill}>skill</span>}
                                  <Own foreign={!e.ours}>
                                    <Sentence parts={e.text} list={now.list} />
                                  </Own>
                                </p>
                                <Details entry={e} list={now.list} />
                              </div>
                            </li>
                          )
                        })}
                      </ul>
                      {cut && (
                        <button type="button" className={s.showAll} aria-expanded={!folded} aria-controls={`${r.id}-entries`} onClick={() => setUnfolded((u) => ({ ...u, [r.id]: folded }))}>
                          {folded ? `Show all ${here}` : `Show the first ${first}`}
                        </button>
                      )}
                    </div>
                  </li>
                )
              })}
            </ol>
            <p className={s.sr} role="status">
              {copied?.text}
            </p>
          </section>
        )}

        {m.skills.length + m.notes.length > 0 && (
          <footer className={s.foot}>
            {m.skills.length > 0 && (
              <section aria-labelledby="skills">
                <h2 id="skills" className={s.footTitle}>
                  Skills so far
                </h2>
                <dl>
                  {m.skills.map((g, i) => (
                    <div key={i} className={s.row}>
                      <dt className={s.side}>{g.name}</dt>
                      <dd className={s.main}>{g.keywords.join(', ')}</dd>
                    </div>
                  ))}
                </dl>
              </section>
            )}
            {m.notes.length > 0 && (
              <section aria-labelledby="notes">
                <h2 id="notes" className={s.footTitle}>
                  Notes
                </h2>
                {m.notes.map(([title, text]) => (
                  <div key={title} className={s.row}>
                    <h3 className={s.side}>{title}</h3>
                    <div className={s.main}>
                      {text.map((p, i) => (
                        <p key={i}>{p}</p>
                      ))}
                    </div>
                  </div>
                ))}
              </section>
            )}
          </footer>
        )}
      </main>
    </div>
  )
}
