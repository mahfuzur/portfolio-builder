import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useRouter } from 'next/router'
import { Arimo, Lora } from 'next/font/google'
import { paragraphs, period, place } from '../../lib/format'
import { SECTION, answer, buildIndex, direction, initials, mark, snippet, suggest } from './search'
import s from './search-results.module.css'

const arimo = Arimo({ subsets: ['latin'], weight: ['400', '700'], variable: '--font-results' })
const lora = Lora({ subsets: ['latin'], weight: ['500'], variable: '--font-box' })

const PAGE = 10 // results shown before "more results"
const AFTER = 3 // the answered questions come after this many results
const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i
const COLORS = ['ink', 'muted', 'title', 'visited', 'match']
const TABS = ['work', 'projects', 'skills']
const PLURAL = { work: 'jobs', projects: 'projects', skills: 'skills' }

const many = (n, one, more = `${one}s`) => `${n} ${n === 1 ? one : more}`

// What the knowledge box says. Every fact is a line of the résumé; one with nothing to say is left out.
function buildBox(resume, sections) {
  const { basics, work, education, interests, extras } = resume
  const has = (k) => !sections || sections.includes(k)
  const now = work.find((w) => !w.endDate)
  const last = now || work[0]
  const first = work.length > 1 ? work[work.length - 1] : null
  const school = education[0]
  const where = place(basics.location)
  const own = paragraphs(basics.summary)

  // the first sentence of what they wrote about themselves, if it is short enough to stand alone
  const [, lead = '', rest = ''] = (own[0] || '').match(/^([\s\S]*?(?:[.!?؟](?=\s|$)|[。！？]))\s*([\s\S]*)$/) || [null, own[0] || '', '']
  const stands = lead && lead.length <= 170
  const said = basics.label || own.length
  const facts = [
    said && last && has('work') && [now ? 'Works at' : 'Last job', last.name, last.startDate || last.endDate ? (now ? `since ${period(last.startDate, last.startDate)}` : period(last.startDate, last.endDate)) : '', last.name],
    where && ['Based in', where, '', ''],
    school && has('education') && ['Studied', school.area || school.studyType || school.institution, school.area || school.studyType ? school.institution : '', school.institution],
    first?.startDate && has('work') && ['First job', first.name, period(first.startDate, first.startDate), first.name],
    extras.sideProject.name && has('projects') && ['On the side', extras.sideProject.name, '', extras.sideProject.name],
    interests.length > 0 && ['Interests', interests.map((x) => x.name).join(', '), '', ''],
  ].filter(Boolean)
  return {
    label: basics.label,
    sentence: stands ? lead : '',
    // no words of their own: the job says who they are
    stand: said ? '' : last ? [last.position, last.name].filter(Boolean).join(', ') : '',
    text: stands ? [rest, ...own.slice(1)].filter(Boolean) : own,
    facts,
  }
}

// Text with the words of the query marked: bold in a snippet, on yellow in an opened result.
function Marked({ text, words, lit }) {
  return mark(text, words).map((p, i) =>
    !p.hit ? (
      p.t
    ) : lit ? (
      <mark key={i} className={s.lit}>
        {p.t}
      </mark>
    ) : (
      <b key={i}>{p.t}</b>
    )
  )
}

const Glass = ({ className }) => (
  <svg className={className} viewBox="0 0 20 20" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
    <circle cx="8.5" cy="8.5" r="5.5" />
    <path d="M12.8 12.8 17 17" />
  </svg>
)
const Out = () => (
  <svg className={s.out} viewBox="0 0 12 12" width="11" height="11" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
    <path d="M3 9 9 3M4.2 3H9v4.8" />
  </svg>
)

function Result({ hit, rank, words, open, seen, onToggle, ask, hits }) {
  const { entry: e, missing, mentions } = hit
  const lines = snippet(e, words)
  // an entry with nothing behind its snippet does not pretend to open
  const more = e.texts.length + e.points.length + e.facts.length + e.tags.length + e.links.length > 0
  const tags = e.tags.filter((t) => hits(t) > 1)
  const subs = e.kind === 'projects' && !open ? tags.slice(0, 3 - Math.min(1, e.links.length)) : []
  const links = e.kind !== 'contact' ? e.links.slice(0, 1) : open ? [] : e.links.slice(0, 6)
  const body = `${e.id}-body`
  return (
    <>
      <span className={s.rank} aria-hidden="true">
        {rank}
      </span>
      <p className={s.crumb}>
        <span className={s.square} data-kind={e.kind} aria-hidden="true">
          {SECTION[e.kind][0]}
        </span>
        {[SECTION[e.kind], e.where, e.time].filter(Boolean).map((t, i) => (
          <span key={i} className={i === 1 && e.where ? s.where : s.step}>
            {i > 0 && (
              <span className={s.arrow} aria-hidden="true">
                ›
              </span>
            )}
            <bdi>
              <Marked text={t} words={words} />
            </bdi>
          </span>
        ))}
        {mentions > 1 && <span className={s.mentions}>{mentions} mentions</span>}
      </p>
      <h3 className={s.title} data-seen={seen || undefined} data-still={!more || undefined}>
        {more ? (
          <button type="button" id={e.id} aria-expanded={open} aria-controls={body} onClick={() => onToggle(e.id)}>
            {e.title}
          </button>
        ) : (
          <span id={e.id} tabIndex={-1}>
            {e.title}
          </span>
        )}
      </h3>
      {lines && (
        <p className={`${s.snippet} ${open ? s.shut : ''}`}>
          <Marked text={lines} words={words} />
        </p>
      )}
      {more && (
        <div id={body} className={`${s.body} ${open ? '' : s.shut}`}>
          {e.texts.map((t, i) => (
            <p key={i}>
              <Marked text={t} words={words} lit />
            </p>
          ))}
          {e.points.length > 0 && e.kind !== 'contact' && (
            <ul className={s.points}>
              {e.points.map((t, i) => (
                <li key={i}>
                  <Marked text={t} words={words} lit />
                </li>
              ))}
            </ul>
          )}
          {e.kind === 'contact' && (
            <dl className={s.rows}>
              {e.links.map((l, i) => (
                <div key={i}>
                  <dt>{l.text}</dt>
                  <dd>
                    <a href={l.href}>
                      <Marked text={l.full} words={words} lit />
                    </a>
                  </dd>
                </div>
              ))}
            </dl>
          )}
          {(e.facts.length > 0 || e.tags.length > 0) && (
            <dl className={s.rows}>
              {e.facts.map(([label, value, find]) => (
                <div key={label}>
                  <dt>{label}</dt>
                  <dd>
                    {Array.isArray(value) ? (
                      <ul className={s.inline}>
                        {value.map((v, i) => (
                          <li key={i}>
                            <button type="button" onClick={() => ask(v)}>
                              {v}
                            </button>
                          </li>
                        ))}
                      </ul>
                    ) : find ? (
                      <button type="button" onClick={() => ask(find)}>
                        {value}
                      </button>
                    ) : (
                      <bdi>
                        <Marked text={value} words={words} lit />
                      </bdi>
                    )}
                  </dd>
                </div>
              ))}
              {e.tags.length > 0 && (
                <div>
                  <dt>{e.kind === 'questions' ? 'Interests' : e.kind === 'skills' ? 'Covers' : 'Filed under'}</dt>
                  <dd>
                    <ul className={s.inline}>
                      {e.tags.map((t, i) => (
                        <li key={i}>
                          {hits(t) > 1 ? (
                            <button type="button" onClick={() => ask(t)}>
                              <Marked text={t} words={words} lit />
                            </button>
                          ) : (
                            <Marked text={t} words={words} lit />
                          )}
                        </li>
                      ))}
                    </ul>
                  </dd>
                </div>
              )}
            </dl>
          )}
        </div>
      )}
      {(subs.length > 0 || links.length > 0) && (
        <ul className={s.subs}>
          {links.map((l, i) => (
            <li key={`l${i}`}>
              <a href={l.href}>
                {l.text}
                <Out />
              </a>
            </li>
          ))}
          {subs.map((t) => (
            <li key={t}>
              <button type="button" onClick={() => ask(t)}>
                {t}
              </button>
            </li>
          ))}
        </ul>
      )}
      {missing.length > 0 && (
        <p className={s.missing}>
          No mention of <b>{missing.join(', ')}</b>
        </p>
      )}
    </>
  )
}

const readAddress = () => {
  const at = new URLSearchParams(window.location.hash.slice(1))
  return { q: at.get('q'), tab: at.get('in') }
}

export default function SearchResults({ resume, settings }) {
  const { basics } = resume
  const index = useMemo(() => buildIndex(resume, settings), [resume, settings])
  const box = useMemo(() => buildBox(resume, Array.isArray(settings?.sections) ? settings.sections : null), [resume, settings])
  const searchName = typeof settings?.searchName === 'string' ? settings.searchName.trim() : ''
  const name = basics.name

  const [query, setQuery] = useState(name)
  const [tab, setTab] = useState('all')
  const [limit, setLimit] = useState(PAGE)
  const [open, setOpen] = useState([]) // opened results, for this search only
  const [seen, setSeen] = useState([]) // every result opened so far: its title stays violet
  const [wide, setWide] = useState(false) // the rest of the knowledge box
  const [said, setSaid] = useState('')
  const field = useRef(null)
  const top = useRef(null)
  const count = useRef(null)
  const later = useRef(0)
  const arrived = useRef(true)
  const router = useRouter()

  const found = useMemo(() => answer(index, query), [index, query])
  const tabs = useMemo(() => TABS.filter((k) => index.entries.some((e) => e.kind === k)), [index])
  const list = tab === 'all' ? found.results : found.results.filter((r) => r.entry.kind === tab)
  const home = found.mode === 'all' && tab === 'all'
  const questions = index.entries.filter((e) => e.kind === 'questions')
  const asked = query.trim() || name
  const tries = suggest(index, query, found.mode)
  const hits = index.hits
  const whole = list.filter((r) => !r.missing.length).length

  // The search is kept in the address, so a result page can be sent to somebody and Back returns to the last one.
  const write = useCallback(
    (q, t, push) => {
      clearTimeout(later.current)
      const go = () => {
        const at = new URLSearchParams()
        if (answer(index, q).mode !== 'all') at.set('q', q.trim())
        if (t !== 'all') at.set('in', t)
        const { pathname, search } = window.location
        const url = `${pathname}${search}${String(at) ? `#${at}` : ''}`
        const was = window.history.state || {}
        const state = was.as ? { ...was, as: url } : was
        try {
          window.history[push ? 'pushState' : 'replaceState'](state, '', url)
        } catch {
          // some browsers limit how often an address may change; the search itself still works
        }
      }
      if (push) go()
      else later.current = setTimeout(go, 400)
    },
    [index]
  )

  const show = (q, t) => {
    setQuery(q)
    setTab(t)
    setLimit(PAGE)
    setOpen([])
  }

  useEffect(() => {
    const read = () => {
      clearTimeout(later.current)
      const { q, tab: t } = readAddress()
      show(q || name, tabs.includes(t) ? t : 'all')
    }
    if (window.location.hash) read()
    // on Back within this page only the results change; the router must not reload it
    const here = window.location.pathname
    router.beforePopState(() => window.location.pathname !== here)
    window.addEventListener('popstate', read)
    window.addEventListener('hashchange', read)
    return () => {
      clearTimeout(later.current)
      router.beforePopState(() => true)
      window.removeEventListener('popstate', read)
      window.removeEventListener('hashchange', read)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [name, tabs])

  const toTop = () => top.current?.getBoundingClientRect().top < 0 && window.scrollTo({ top: window.scrollY + top.current.getBoundingClientRect().top, behavior: 'instant' })

  const type = (q) => {
    const fresh = found.mode === 'all' && answer(index, q).mode !== 'all'
    show(q, tab)
    write(q, tab, fresh)
    toTop()
  }
  // a search chosen from the page. The count takes the focus, so the keyboard goes on from the first result.
  const ask = (q, t = 'all') => {
    show(q, t)
    write(q, t, true)
    toTop()
    count.current?.focus({ preventScroll: true })
  }
  const pickTab = (t) => {
    show(query.trim() ? query : name, t)
    write(query, t, true)
    toTop()
  }
  const toggle = (id) => {
    setOpen((was) => (was.includes(id) ? was.filter((x) => x !== id) : [...was, id]))
    setSeen((was) => (was.includes(id) ? was : [...was, id]))
  }
  const toField = () => {
    field.current?.focus({ preventScroll: true })
    field.current?.select()
  }

  useEffect(() => {
    const onKey = (e) => {
      if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey) return
      if (e.target.closest?.('input, textarea, select, [contenteditable]')) return
      e.preventDefault()
      toField()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  useEffect(() => {
    const before = document.body.style.background
    document.body.style.background = '#ffffff'
    return () => {
      document.body.style.background = before
    }
  }, [])

  const line = found.mode === 'none' || !list.length ? `Nothing for ${asked}` : `${many(list.length, 'result')} for ${asked}`
  useEffect(() => {
    if (arrived.current) {
      arrived.current = false
      return
    }
    const t = setTimeout(() => setSaid(line), 500)
    return () => clearTimeout(t)
  }, [line])

  const moreResults = () => {
    const next = list[limit]?.entry.id
    setLimit(limit + PAGE)
    requestAnimationFrame(() => document.getElementById(next)?.focus({ preventScroll: true }))
  }

  const colors = Object.fromEntries(COLORS.filter((k) => HEX.test(settings?.colors?.[k] || '')).map((k) => [`--${k}`, settings.colors[k]]))
  const size = Array.from(name).length > 44 ? 'long' : Array.from(name).length > 24 ? 'middle' : 'short'
  const long = box.text.join(' ').length > 420
  const beyond = box.facts.length > 3 || box.text.length > (box.sentence ? 0 : 1)
  const after = Math.min(AFTER, list.length)

  const results = (from, to) => (
    <ol className={s.list} start={from + 1}>
      {list.slice(from, to).map((r, i) => (
        <li key={r.entry.id} className={from + i >= limit ? s.later : undefined}>
          <Result hit={r} rank={from + i + 1} words={found.words} open={open.includes(r.entry.id)} seen={seen.includes(r.entry.id)} onToggle={toggle} ask={ask} hits={hits} />
        </li>
      ))}
    </ol>
  )

  return (
    <div ref={top} className={`${s.page} ${arimo.variable} ${lora.variable}`} style={colors} dir={direction(name)}>
      <header className={s.bar}>
        <div className={s.barIn}>
          <button type="button" className={s.badge} onClick={() => ask(name)} aria-label={`Everything about ${name}`}>
            <span aria-hidden="true">{initials(name)}</span>
          </button>
          <form
            role="search"
            aria-label={`Search ${name}’s résumé`}
            className={s.form}
            onSubmit={(e) => {
              e.preventDefault()
              const first = list[0] && document.getElementById(list[0].entry.id)
              if (first) first.focus()
              else field.current?.blur()
            }}
          >
            <Glass className={s.glass} />
            <input
              ref={field}
              type="search"
              className={s.field}
              aria-label="Search this person’s work"
              placeholder={`Search ${name}`}
              value={query}
              onChange={(e) => type(e.target.value)}
              onMouseDown={(e) => {
                // the first click selects what is there, so typing replaces it
                if (document.activeElement === field.current) return
                e.preventDefault()
                toField()
              }}
              onKeyDown={(e) => {
                if (e.key !== 'Escape') return
                e.preventDefault()
                show(name, 'all')
                write(name, 'all', false)
                toTop()
              }}
              enterKeyHint="search"
              autoComplete="off"
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck={false}
            />
            <kbd className={s.key} aria-hidden="true">
              /
            </kbd>
            {query && (
              <button
                type="button"
                className={s.clear}
                aria-label="Clear the field"
                onClick={() => {
                  type('')
                  field.current?.focus({ preventScroll: true })
                }}
              >
                <svg viewBox="0 0 16 16" width="16" height="16" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
                  <path d="m3.5 3.5 9 9M12.5 3.5l-9 9" />
                </svg>
              </button>
            )}
          </form>
          {searchName && <p className={s.brand}>{searchName}</p>}
        </div>
      </header>

      <main className={s.column}>
        {tries.length > 0 && (
          <div className={s.tries}>
            <span id="results-try">Try</span>
            <ul aria-labelledby="results-try">
              {tries.slice(0, 5).map((t) => (
                <li key={t.key}>
                  <button type="button" onClick={() => ask(t.text)}>
                    {t.text}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}

        {tabs.length > 0 && (
          <nav className={s.tabs} aria-label="Kinds of result">
            {['all', ...tabs].map((k) => {
              const n = k === 'all' ? found.results.length : found.results.filter((r) => r.entry.kind === k).length
              return (
                <button key={k} type="button" aria-pressed={tab === k} onClick={() => pickTab(k)}>
                  {k === 'all' ? 'All' : SECTION[k]} <span className={s.n}>{n}</span>
                </button>
              )
            })}
          </nav>
        )}

        {home ? (
          <section className={s.box} aria-label={`About ${name}`} data-wide={wide || undefined}>
            <h1 className={s.name} data-size={size}>
              {name}
            </h1>
            {box.label && <p className={s.label}>{box.label}</p>}
            {(box.sentence || box.stand) && <p className={s.sentence}>{box.sentence || box.stand}</p>}
            {box.facts.length > 0 && (
              <dl className={s.facts}>
                {box.facts.map(([label, value, note, find], i) => (
                  <div key={label} className={i > 2 ? s.extra : undefined}>
                    <dt>{label}</dt>
                    <dd>
                      {find && hits(find) ? (
                        <button type="button" onClick={() => ask(find)}>
                          <bdi>{value}</bdi>
                        </button>
                      ) : (
                        <bdi>{value}</bdi>
                      )}
                      {note && (
                        <span className={s.note}>
                          <bdi>{note}</bdi>
                        </span>
                      )}
                    </dd>
                  </div>
                ))}
              </dl>
            )}
            {box.text.length > 0 && (
              <div className={`${s.about} ${long ? s.long : ''} ${box.sentence ? s.extra : ''}`}>
                {box.text.map((t, i) => (
                  <p key={i} className={i > 0 ? s.extra : undefined}>
                    {t}
                  </p>
                ))}
              </div>
            )}
            {(beyond || long) && (
              <button type="button" className={`${s.more} ${long ? s.always : ''}`} aria-expanded={wide} onClick={() => setWide(!wide)}>
                {wide ? 'less' : 'more'}
              </button>
            )}
            {index.contact.length > 0 && (
              <ul className={s.contact} aria-label="Contact">
                {index.contact.map((c, i) => (
                  <li key={i}>
                    <a href={c.href}>{c.text}</a>
                  </li>
                ))}
              </ul>
            )}
          </section>
        ) : (
          <section className={s.slim} aria-label={`About ${name}`}>
            <h1>
              <button type="button" onClick={() => ask(name)}>
                {name}
              </button>
            </h1>
            {box.label && <p>{box.label}</p>}
          </section>
        )}

        <h2 ref={count} tabIndex={-1} className={s.count} data-none={!list.length || undefined}>
          {list.length > 0 ? (
            <>
              {many(list.length, 'result')} for <bdi>{asked}</bdi>
              {found.words.length > 1 && whole < list.length && <>, {whole ? whole : 'none'} with every word</>}
            </>
          ) : (
            <>
              Nothing {tab === 'all' ? 'here' : `in ${SECTION[tab].toLowerCase()}`} mentions <bdi>{asked}</bdi>
            </>
          )}
        </h2>
        <p className={s.sr} aria-live="polite">
          {said}
        </p>

        {list.length === 0 && (
          <div className={s.none}>
            {tab !== 'all' && found.results.length > 0 ? (
              <p>
                <button type="button" onClick={() => pickTab('all')}>
                  {many(found.results.length, 'result')} outside {PLURAL[tab]}
                </button>
              </p>
            ) : (
              <>
                <p>{index.suggestions.length > 1 ? 'These do have something behind them:' : 'This does have something behind it:'}</p>
                <ul>
                  {(index.suggestions.length ? index.suggestions.slice(0, 3) : [{ text: name, key: name, hits: index.listed }]).map((t) => (
                    <li key={t.key}>
                      <button type="button" onClick={() => ask(t.text)}>
                        {t.text}
                      </button>
                      <span>{many(t.hits, 'result')}</span>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </div>
        )}

        {results(0, home && questions.length ? after : list.length)}

        {home && questions.length > 0 && (
          <section className={s.answered} aria-label="Answered questions">
            <h2>{questions.length > 1 ? 'Questions with an answer' : 'A question with an answer'}</h2>
            {questions.map((q) => (
              <details key={q.id}>
                <summary>
                  <span>{q.title}</span>
                </summary>
                <div>
                  {q.texts.map((t, i) => (
                    <p key={i}>{t}</p>
                  ))}
                  {q.tags.length > 0 && <p className={s.note}>{q.tags.join(', ')}</p>}
                </div>
              </details>
            ))}
          </section>
        )}

        {home && questions.length > 0 && list.length > after && results(after, list.length)}

        {list.length > limit && (
          <button type="button" className={s.next} onClick={moreResults}>
            {many(Math.min(PAGE, list.length - limit), 'more result')}
          </button>
        )}

        {tries.length > 1 && list.length > 0 && (
          <section className={s.related} aria-labelledby="results-related">
            <h2 id="results-related">Other searches</h2>
            <ul>
              {tries.slice(0, 8).map((t) => (
                <li key={t.key}>
                  <button type="button" onClick={() => ask(t.text)}>
                    <Glass />
                    <span>{t.text}</span>
                    <span className={s.n} aria-label={many(t.hits, 'result')}>
                      {t.hits}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )}

        <footer className={s.foot}>
          <p>
            {searchName ? `${searchName} searches` : 'This page searches'} one résumé: <bdi>{name}</bdi>’s. What you type stays in this page.
          </p>
        </footer>
      </main>
    </div>
  )
}
