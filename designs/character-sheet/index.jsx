import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import Drawing from './drawings'
import Drums from './Drums'
import { fontVars } from './fonts'
import { build, caption, LINES, monthNow, plural, usedUntil } from './model'
import { Note, Tick } from './Note'
import s from './sheet.module.css'

const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i
const useBeforePaint = typeof window === 'undefined' ? useEffect : useLayoutEffect
const Desk = createContext(null)

// Without scripts nothing can be hovered or turned over, so every note is printed under its entry and both sheets lie open.
const PLAIN = `.${s.desk}{display:block!important}.${s.stack}{max-width:1100px;margin:auto!important}.${s.slots}{grid-template-columns:minmax(0,1fr)!important;max-height:none!important}.${s.slots}>[aria-hidden],.${s.slots}>li+li{border-top:0}.${s.slots}>[aria-hidden]{display:none!important}.${s.inline}{display:grid!important}.${s.beside},.${s.behind},.${s.turn},.${s.hint}{display:none!important}.${s.sheet}[hidden]{display:block!important;margin-top:24px}.${s.brief}{-webkit-line-clamp:none!important}`

// One pencilled entry: a button, and its note straight after it. On a phone the note opens there; on wider screens it
// is shown in the notes panel, and this copy is what a screen reader reads out with the entry.
function Entry({ entry, className = '', children }) {
  const { active, pinned, point, press } = useContext(Desk)
  const lit = active === entry.id
  const id = `note-${entry.id}`
  return (
    <>
      <button
        type="button"
        id={entry.id}
        className={`${s.entry} ${className}`}
        data-lit={lit || undefined}
        aria-pressed={lit && pinned}
        aria-describedby={id}
        onPointerEnter={(e) => e.pointerType === 'mouse' && point(entry.id)}
        onFocus={(e) => e.target.matches(':focus-visible') && point(entry.id, true)}
        onClick={(e) => press(entry.id, e.detail === 0)}
      >
        {children}
      </button>
      <div className={s.inline} id={id} data-open={(lit && pinned) || undefined}>
        <Note note={entry.note} />
      </div>
    </>
  )
}

function Panel({ title, small, area, className = '', id, children }) {
  return (
    <section className={`${s.panel} ${className}`} data-area={area} aria-labelledby={id}>
      <header className={s.title}>
        <h2 id={id} tabIndex={-1}>
          {title}
        </h2>
        {small && <span dir="ltr">{small}</span>}
      </header>
      {children}
    </section>
  )
}

// The rest of a printed form: lines nobody has filled in.
const Spare = () => <div className={s.spare} aria-hidden="true" />

// What the figures were corrected with.
const Eraser = () => (
  <svg className={s.eraser} viewBox="0 0 170 90" aria-hidden="true">
    <ellipse cx="88" cy="66" rx="66" ry="12" fill="#3c3019" opacity=".22" transform="rotate(-9 88 66)" />
    <g transform="rotate(-9 85 45)">
      <path d="M22 28q1-7 8-7h108q6 0 7 6l1 31q0 7-7 7H29q-8 0-8-8z" fill="var(--mark)" />
      <path d="M22 30q1-6 6-8l-1 42q-6-2-6-7z" fill="#3c3019" opacity=".25" />
      <path d="M62 20h77q6 0 7 7l1 31q0 8-7 8H62z" fill="var(--sheet)" />
      <path d="M62 27h84l.4 9H62zM62 52h85v6H62z" fill="var(--form)" />
      <path d="M62 20h3v46h-3z" fill="#3c3019" opacity=".18" />
      <path d="M30 23h30" stroke="#fff" strokeWidth="2" opacity=".35" strokeLinecap="round" />
    </g>
    <g stroke="#7a5348" strokeWidth="2.4" strokeLinecap="round" fill="none" opacity=".7">
      <path d="M10 70q3-3 6 0M4 58l4 1M19 80l5-2M31 77q3 3 6 1M13 49l2-2" />
    </g>
  </svg>
)

// The tally: the digit windows, what they are showing, and one box for every twelve months.
function Tally({ m, post }) {
  const value = post?.count ? post.count.by : m.count.total
  const say = caption(m, post)
  const boxes = Math.ceil(m.count.total / 12)
  return (
    <section className={s.tally} data-area="tally" aria-label="Experience">
      <h2 className={s.tallyTitle}>Experience</h2>
      <Drums value={value} places={Math.max(3, String(m.count.total).length)} className={s.big} />
      <p className={s.sr}>
        {`${m.count.rough ? 'About ' : ''}${plural(value, 'month')} of experience ${post?.count ? (post.running ? 'so far' : `by the end of the post at ${post.name}`) : 'in all'}.`}
      </p>
      <div className={s.reading} aria-hidden="true">
        <p dir="ltr">
          {say.lead}
          {say.name && ' '}
          {say.name && (
            <b dir="auto" className={say.name.length < 20 ? s.keep : undefined}>
              {say.name}
            </b>
          )}
          {say.tail && ', '}
          {say.tail && <span className={s.keep}>{say.tail}</span>}
        </p>
        {boxes <= 60 && (
          <div className={s.boxes}>
            {Array.from({ length: boxes }, (_, i) => {
              const upTo = (n) => Math.max(0, Math.min(1, (n - i * 12) / 12))
              return <i key={i} style={{ '--now': upTo(value), '--was': upTo(m.count.total) }} />
            })}
            <small>one box, twelve months</small>
          </div>
        )}
      </div>
    </section>
  )
}

function Posts({ m, posts, turn }) {
  const total = m.count.total
  return (
    <>
      <ol className={s.lines} data-posts="">
        {posts.map((p) => (
          <li key={p.id} style={p.count && total ? { '--turn': p.count.before / total } : undefined}>
            <Entry entry={p} className={s.post}>
              <span className={s.what} dir="auto">
                {p.name}
              </span>
              {p.role && (
                <span className={s.role} dir="auto">
                  {p.role}
                </span>
              )}
              {p.when && <span className={s.when} dir="ltr">{p.when}</span>}
              {total > 0 && (
                <span className={s.adds} dir="ltr">
                  {p.count && `+${p.count.adds}`}
                  {p.count && <span className={s.sr}> months</span>}
                </span>
              )}
            </Entry>
          </li>
        ))}
      </ol>
      {turn}
    </>
  )
}

function Quests({ quests, side, turn }) {
  // a long log is kept to a line or two a quest; the notes have the rest
  const short = quests.length > 5
  return (
    <>
      <ol className={s.lines} data-quests={short ? 'short' : 'full'}>
        {quests.map((q) => (
          <li key={q.id}>
            <Entry entry={q} className={s.quest}>
              <span className={s.what} dir="auto">
                {q.name}
              </span>
              {q.when && <span className={s.when} dir="ltr">{q.when}</span>}
              {!short &&
                q.goals.slice(0, 3).map((g, i) => (
                  <span key={i} className={s.goal}>
                    <span className={s.box}>
                      <Tick />
                    </span>
                    <span className={s.brief} dir="auto">
                      {g}
                    </span>
                  </span>
                ))}
              {short && q.goals.length > 0 && (
                <span className={s.goalCount}>
                  <span className={s.sr}>{plural(q.goals.length, 'objective')} met</span>
                  {q.goals.slice(0, 6).map((_, i) => (
                    <span key={i} className={s.box}>
                      <Tick />
                    </span>
                  ))}
                </span>
              )}
              {q.outcome && (
                <span className={s.outcome}>
                  <small>Outcome</small>
                  <span className={s.brief} dir="auto">
                    {q.outcome}
                  </span>
                </span>
              )}
            </Entry>
          </li>
        ))}
        {side && (
          <li className={s.side}>
            <Entry entry={side} className={s.quest}>
              <span className={s.what} dir="auto">
                <small>Side quest</small> {side.name}
              </span>
              {side.outcome && (
                <span className={s.outcome}>
                  <span className={s.brief} dir="auto">
                    {side.outcome}
                  </span>
                </span>
              )}
            </Entry>
          </li>
        )}
      </ol>
      {turn}
    </>
  )
}

// Counting by fives, four strokes and one across. Strokes not yet made at the hovered post are left as smudges.
function Strokes({ n, of }) {
  if (of > 10) return null
  return (
    <span className={s.strokes} aria-hidden="true">
      {Array.from({ length: Math.ceil(of / 5) }, (_, g) => (
        <svg key={g} viewBox="0 0 26 20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
          {['M4 3.500l-1 13', 'M9 3l0 14', 'M14.500 3.500l-1 13', 'M19 2.500l.500 14', 'M1 14.500L23 5'].slice(0, Math.min(5, of - g * 5)).map((d, i) => (
            <path key={i} d={d} opacity={g * 5 + i < n ? 1 : 0.13} />
          ))}
        </svg>
      ))}
    </span>
  )
}

function Attributes({ m, until }) {
  const places = String(m.most).length
  return (
    <ul className={s.attributes} data-count={m.most > 0 || undefined}>
      {m.attributes.map((a) => {
        const n = usedUntil(a, until)
        return (
          <li key={a.id}>
            <Entry entry={a} className={s.attribute}>
              {m.most > 0 &&
                (a.value ? (
                  <Drums value={n} places={places} />
                ) : (
                  <span className={s.drums} aria-hidden="true">
                    <span className={s.window} data-open="">
                      –
                    </span>
                  </span>
                ))}
              <span className={s.what} dir="auto">
                {a.name}
              </span>
              {a.value > 0 && <Strokes n={n} of={a.value} />}
            </Entry>
          </li>
        )
      })}
    </ul>
  )
}

// What is on the desk at first: the newest post with dates, or whatever comes first on the form.
const firstEntry = (m) => (m.posts.find((p) => p.count) || m.posts[0] || m.quests[0] || m.sideQuest || m.attributes[0] || m.inventory[0] || m.outline[0] || m.training[0])?.id || null

// Which panels stand side by side, and which of them the background box goes under.
function arrange(m, posts, quests) {
  const heights = {
    posts: posts.length && 60 + posts.length * 62,
    quests: (quests.length || m.sideQuest) && 60 + quests.reduce((n, q) => n + (quests.length > 5 ? 60 : 82 + Math.min(3, q.goals.length) * 40), 0) + (m.sideQuest ? 80 : 0),
    things: (m.attributes.length || m.inventory.length) && 60 + m.attributes.length * 56 + Math.ceil(m.inventory.length / 3) * 96,
  }
  const columns = Object.keys(heights).filter((k) => heights[k])
  const background = m.account.length + m.outline.length + m.training.length > 0
  const under = background && columns.length === 3 ? [...columns].sort((a, b) => heights[a] - heights[b])[0] : null
  const place = Object.fromEntries(columns.map((k, i) => [k, { '--col': i + 1, '--rows': k === under ? 1 : 2 }]))
  if (background) place.background = under ? { '--col': columns.indexOf(under) + 1, '--row': 2, '--rows': 1 } : { '--col': columns.length + 1, '--rows': 2 }
  return { place, across: columns.length + (background && !under ? 1 : 0), background }
}

export default function CharacterSheet({ resume, settings }) {
  // The page was built some time ago, and the first render has to agree with it: read the month it was built in from the
  // page itself, then move on to the present one.
  const [now, setNow] = useState(() => {
    const made = typeof document === 'undefined' ? null : document.querySelector('[data-cs-month]')?.getAttribute('data-cs-month')
    return made ? Number(made) : monthNow()
  })
  const m = useMemo(() => build(resume, settings, now), [resume, settings, now])
  const start = useMemo(() => firstEntry(m), [m])
  const [active, setActive] = useState(start)
  const [pinned, setPinned] = useState(false)
  const [front, setFront] = useState(1)
  const [live, setLive] = useState(false)
  const [turned, setTurned] = useState(false)
  const rootRef = useRef(null)
  const stackRef = useRef(null)
  const notesRef = useRef(null)
  const bandRefs = { 1: useRef(null), 2: useRef(null) }

  useEffect(() => {
    setNow(monthNow())
    setLive(true)
  }, [])

  // the desk goes on past the ends of the page
  const deskColour = settings?.colors?.desk
  useEffect(() => {
    const before = document.body.style.background
    document.body.style.background = getComputedStyle(rootRef.current).getPropertyValue('--desk')
    return () => {
      document.body.style.background = before
    }
  }, [deskColour])

  const pinnedRef = useRef(false)
  pinnedRef.current = pinned
  // resting on an entry, or arriving at one with the keyboard. A pinned note stays put under a passing pointer.
  const point = useCallback((id, byKeyboard) => {
    if (pinnedRef.current && !byKeyboard) return
    setActive(id)
    if (byKeyboard) setPinned(false)
  }, [])
  const press = (id, byKeyboard) => {
    const letGo = pinned && active === id
    setActive(id)
    setPinned(!letGo)
    // the note with its link is a long way off by Tab, so the keyboard is taken to it
    if (!letGo && byKeyboard && notesRef.current?.offsetParent) notesRef.current.focus({ preventScroll: true })
  }
  const letGo = (back) => {
    setPinned(false)
    if (back) document.getElementById(active)?.focus()
  }
  useEffect(() => {
    if (!pinned) return
    const onKey = (e) => {
      if (e.key !== 'Escape') return
      setPinned(false)
      if (notesRef.current?.contains(document.activeElement)) document.getElementById(active)?.focus()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [pinned, active])

  // one highlighter band for each sheet, laid behind the entry that is lit
  useBeforePaint(() => {
    const band = bandRefs[front].current
    const sheet = band?.parentElement
    if (!sheet) return
    const lay = () => {
      const entry = active && document.getElementById(active)
      if (!entry || !sheet.contains(entry) || !entry.offsetParent) return band.removeAttribute('data-laid')
      const a = sheet.getBoundingClientRect()
      const b = entry.getBoundingClientRect()
      band.style.width = `${b.width}px`
      band.style.height = `${b.height}px`
      band.style.transform = `translate(${b.left - a.left - sheet.clientLeft}px, ${b.top - a.top - sheet.clientTop}px)`
      // the first time it is simply there; after that it slides
      if (!band.hasAttribute('data-laid')) requestAnimationFrame(() => band.setAttribute('data-laid', ''))
    }
    lay()
    const watch = new ResizeObserver(lay)
    watch.observe(sheet)
    return () => watch.disconnect()
  }, [active, pinned, front, live])

  const posts1 = m.posts.slice(0, LINES)
  const posts2 = m.posts.slice(LINES)
  const quests1 = m.quests.slice(0, LINES)
  const quests2 = m.quests.slice(LINES)
  const second = posts2.length + quests2.length > 0

  const turnTo = (n) => {
    setFront(n)
    setTurned(true)
    setPinned(false)
    setActive(n === 1 ? start : (posts2[0] || quests2[0]).id)
    requestAnimationFrame(() => {
      if (stackRef.current.getBoundingClientRect().top < 0) stackRef.current.scrollIntoView()
      document.getElementById(`cs-sheet-${n}`)?.focus({ preventScroll: true })
    })
  }

  const everything = [...m.posts, ...m.quests, m.sideQuest, ...m.attributes, ...m.inventory, ...m.outline, ...m.training].filter(Boolean)
  const entry = everything.find((e) => e.id === active)
  const post = entry?.kind === 'post' ? entry : null
  const until = post?.count ? post.until : null
  const { place, across, background } = arrange(m, posts1, quests1)
  const rest = [posts2.length && plural(posts2.length, 'more post'), quests2.length && plural(quests2.length, 'more quest')].filter(Boolean).join(' and ')

  const style = { '--ems': m.nameEms }
  for (const k of ['sheet', 'form', 'pencil', 'mark', 'highlight', 'desk']) if (HEX.test(settings?.colors?.[k] || '')) style[`--${k}`] = settings.colors[k]

  return (
    <Desk.Provider value={{ active, pinned, point, press }}>
      <div ref={rootRef} className={`${s.desk} ${fontVars}`} style={style} dir={m.rtl ? 'rtl' : 'ltr'} data-cs-month={now} data-live={live || undefined} data-turned={turned || undefined} data-across={across} data-notes={entry ? '' : undefined}>
        <noscript>
          <style dangerouslySetInnerHTML={{ __html: PLAIN }} />
        </noscript>

        <main ref={stackRef} className={s.stack} data-two={second || undefined}>
          {second && (
            <button type="button" className={s.behind} onClick={() => turnTo(front === 1 ? 2 : 1)}>
              <span>{front === 1 ? `Sheet 2: ${rest}` : 'Back to sheet 1'}</span>
            </button>
          )}

          <article className={s.sheet} hidden={front !== 1} aria-label={second ? 'Sheet 1 of 2' : undefined}>
            <span ref={bandRefs[1]} className={s.band} aria-hidden="true" />
            <header className={s.plate}>
              <i className={s.rivets} aria-hidden="true" />
              <div className={`${s.field} ${s.nameField}`}>
                <span className={s.label}>Name</span>
                <h1 id="cs-sheet-1" tabIndex={-1} dir="auto">
                  {m.name}
                </h1>
              </div>
              {m.role && (
                <div className={`${s.field} ${m.where ? '' : s.wide}`}>
                  <span className={s.label}>Class</span>
                  <p dir="auto">{m.role}</p>
                </div>
              )}
              {m.where && (
                <div className={`${s.field} ${m.role ? '' : s.wide}`}>
                  <span className={s.label}>Home ground</span>
                  <p dir="auto">{m.where}</p>
                </div>
              )}
              {m.motto && (
                <div className={`${s.field} ${s.mottoField}`}>
                  <span className={s.label}>Motto</span>
                  <p dir="auto">{m.motto}</p>
                </div>
              )}
            </header>

            <div className={s.panels} data-tally={m.tally || undefined}>
              {posts1.length > 0 && (
                <div className={s.held}>
                  {m.tally && <Tally m={m} post={post} />}
                  <div className={s.cell} data-area="posts" style={place.posts}>
                    <Panel title="Posts held" small={m.tally ? 'months' : ''} id="cs-posts">
                      <Posts
                        m={m}
                        posts={posts1}
                        turn={
                          posts2.length > 0 && (
                            <button type="button" className={s.turn} onClick={() => turnTo(2)}>
                              {plural(posts2.length, 'earlier post')} on sheet 2
                            </button>
                          )
                        }
                      />
                      <Spare />
                    </Panel>
                  </div>
                </div>
              )}

              {(quests1.length > 0 || m.sideQuest) && (
                <div className={s.cell} data-area="quests" style={place.quests}>
                  <Panel title="Quest log" small={quests1.length ? 'objectives met' : ''} id="cs-quests">
                    <Quests
                      quests={quests1}
                      side={m.sideQuest}
                      turn={
                        quests2.length > 0 && (
                          <button type="button" className={s.turn} onClick={() => turnTo(2)}>
                            {plural(quests2.length, 'more quest')} on sheet 2
                          </button>
                        )
                      }
                    />
                    <Spare />
                  </Panel>
                </div>
              )}

              {(m.attributes.length > 0 || m.inventory.length > 0) && (
                <div className={`${s.cell} ${s.things}`} data-area="things" style={place.things}>
                  {m.attributes.length > 0 && (
                    <Panel title="Attributes" small={m.most ? 'times used' : ''} id="cs-attributes">
                      <Attributes m={m} until={until} />
                    </Panel>
                  )}
                  {m.inventory.length > 0 && (
                    <Panel title="Inventory" small={`${m.inventory.length} carried`} id="cs-inventory" className={s.bag}>
                      <ul className={s.slots} data-few={m.slots < 12 || undefined}>
                        {m.inventory.map((t) => (
                          <li key={t.id}>
                            <Entry entry={t} className={s.slot}>
                              <Drawing of={t.drawing} className={s.drawing} />
                              <span className={s.brief} dir="auto">
                                {t.name}
                              </span>
                            </Entry>
                          </li>
                        ))}
                        {Array.from({ length: m.slots - m.inventory.length }, (_, i) => (
                          <li key={`free-${i}`} aria-hidden="true">
                            <span className={s.slot} />
                          </li>
                        ))}
                      </ul>
                      <Spare />
                    </Panel>
                  )}
                </div>
              )}

              {background && (
                <div className={s.cell} data-area="background" style={place.background}>
                  <Panel title="Background" id="cs-background" className={s.background}>
                    {m.account.length > 0 && (
                      <div className={s.account}>
                        {m.account.map((t, i) => (
                          <p key={i} dir="auto">
                            {t}
                          </p>
                        ))}
                      </div>
                    )}
                    {m.outline.length > 0 && (
                      <ul className={s.outline} data-roomy={place.background['--row'] ? undefined : ''}>
                        {m.outline.map((l) => (
                          <li key={l.id}>
                            <Entry entry={l} className={s.outlined}>
                              <small>{l.label}</small>
                              <span className={s.brief} dir="auto">
                                {l.name}
                              </span>
                            </Entry>
                          </li>
                        ))}
                      </ul>
                    )}
                    {m.training.length > 0 && (
                      <div className={s.training}>
                        <h3>Training</h3>
                        <ul className={s.lines}>
                          {m.training.map((t) => (
                            <li key={t.id}>
                              <Entry entry={t} className={s.post}>
                                <span className={s.what} dir="auto">
                                  {t.name}
                                </span>
                                {t.role && (
                                  <span className={s.role} dir="auto">
                                    {t.role}
                                  </span>
                                )}
                                {t.when && <span className={s.when} dir="ltr">{t.when}</span>}
                              </Entry>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                    <Spare />
                  </Panel>
                </div>
              )}
            </div>

            {m.links.length > 0 && (
              <footer className={s.message}>
                <h2>Send a message</h2>
                <ul>
                  {m.links.map(([label, text, href], i) => (
                    <li key={i}>
                      <a href={href}>
                        <span className={s.label}>{label}</span>
                        <span className={s.address} dir="ltr">
                          {text}
                        </span>
                      </a>
                    </li>
                  ))}
                </ul>
              </footer>
            )}
          </article>

          {second && (
            <article className={s.sheet} hidden={front !== 2} aria-label="Sheet 2 of 2">
              <span ref={bandRefs[2]} className={s.band} aria-hidden="true" />
              <header className={`${s.plate} ${s.smallPlate}`}>
                <i className={s.rivets} aria-hidden="true" />
                <div className={`${s.field} ${s.nameField}`}>
                  <span className={s.label}>Sheet 2, continued for</span>
                  <h2 id="cs-sheet-2" tabIndex={-1} dir="auto">
                    {m.name}
                  </h2>
                </div>
              </header>
              <div className={`${s.panels} ${s.more}`} data-tally={m.tally || undefined}>
                {posts2.length > 0 && (
                  <div className={s.held}>
                    {m.tally && <Tally m={m} post={post} />}
                    <div className={s.cell} data-area="posts">
                      <Panel title="Posts held, continued" small={m.tally ? 'months' : ''} id="cs-posts-2">
                        <Posts m={m} posts={posts2} />
                      </Panel>
                    </div>
                  </div>
                )}
                {quests2.length > 0 && (
                  <div className={s.cell} data-area="quests">
                    <Panel title="Quest log, continued" id="cs-quests-2">
                      <Quests quests={quests2} />
                    </Panel>
                  </div>
                )}
              </div>
            </article>
          )}
        </main>

        {entry && (
          <div className={s.beside}>
          <aside ref={notesRef} className={s.notes} aria-label="Notes" tabIndex={-1} data-pinned={pinned || undefined}>
            <header>
              <span>Notes</span>
              {pinned && (
                <button type="button" onClick={(e) => letGo(e.detail === 0)}>
                  Let go
                </button>
              )}
            </header>
            <div className={s.noteBody} key={active}>
              <Note note={entry.note} Head="h2" />
            </div>
            <p className={s.hint} dir="ltr">
              <span className={s.forMouse}>{pinned ? 'Pinned here until you let it go.' : 'Rest on any pencilled entry to read about it. Click to pin it here.'}</span>
              <span className={s.forTouch}>Tap any pencilled entry to read about it here.</span>
            </p>
          </aside>
          <Eraser />
          </div>
        )}
      </div>
    </Desk.Provider>
  )
}
