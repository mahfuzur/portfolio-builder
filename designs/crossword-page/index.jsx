import { memo, useEffect, useMemo, useRef, useState } from 'react'
import { fontVars } from './fonts'
import Grid from './Grid'
import { BLANK, COMPOSED, graphemes, isRtl, isTall, same, squares, STACKED } from './letters'
import { makePuzzle } from './puzzle'
import Story, { calm } from './Story'
import s from './crossword.module.css'

const PENCIL = 60 // milliseconds a letter
const OPENING = 1500 // the whole opening: the starter's letters and its story
const HEX = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i
const COLOURS = { paper: '--paper', ink: '--ink', square: '--square', word: '--word', solved: '--solved', rule: '--rule' }
const SAVED = 'xw-saved-grid'

// The grid is found when the page is built and written into it; the browser reads it back.
const savedGrid = () => {
  if (typeof document === 'undefined') return null
  try {
    return JSON.parse(document.getElementById(SAVED)?.textContent || 'null')
  } catch {
    return null
  }
}

// a clue, with its blanks drawn as rules
function Clue({ e }) {
  const parts = e.clue.split(BLANK)
  const last = parts.length - 1
  const blank = (
    <span className={s.blank}>
      <span className={s.sr}>blank</span>
    </span>
  )
  const letters = (
    <>
      {'\u00a0'}
      <span className={s.lengths} dir="ltr">
        ({e.lengths})
      </span>
    </>
  )
  const ends = last > 0 && !parts[last] // the clue ends in its blank
  return (
    <>
      {parts.slice(0, ends ? -1 : undefined).map((t, i) => (
        <span key={i}>
          {i > 0 && blank}
          {t}
        </span>
      ))}
      {ends ? (
        <span className={s.tail}>
          {blank}
          {letters}
        </span>
      ) : (
        letters
      )}
    </>
  )
}

const Cap = () => (
  <svg className={s.cap} viewBox="0 0 20 14" role="img" aria-label="Education">
    <path d="M10 0 20 4.6 10 9.2 0 4.6Z M4 7.7v3.6c0 1.5 2.7 2.7 6 2.7s6-1.2 6-2.7V7.7l-6 2.8Z M18.3 5.6h1v5.6h-1z" fill="currentColor" />
  </svg>
)

const Item = memo(function Item({ e, active, solved, started, opening, now, run, next, on }) {
  return (
    <li id={`xw-clue-${e.id}`} className={s.item} data-active={active || undefined} data-solved={solved || undefined} data-started={started || undefined}>
      <div className={s.clueRow}>
        <button type="button" className={s.clue} aria-current={active || undefined} onClick={() => on.pick(e.id)}>
          <b>
            {e.num}
            <span className={s.sr}> {e.d === 'a' ? 'Across' : 'Down'}</span>
          </b>
          <span className={s.clueText} dir="auto">
            {e.school && <Cap />}
            <Clue e={e} />
            {solved && <span className={s.sr}> Solved: {e.answer.join('')}</span>}
          </span>
        </button>
        {!solved && (
          <span className={s.actions} data-xw-live="">
            <button type="button" onClick={() => on.show(e.id)}>
              Show<span className={s.sr}> {e.label}</span>
            </button>
            <button type="button" className={s.check} onClick={() => on.check(e.id)}>
              Check<span className={s.sr}> {e.label}</span>
            </button>
          </span>
        )}
      </div>
      <p className={s.answer} data-xw-answer="">
        {e.answer.join('')}
      </p>
      <div className={solved || opening ? undefined : s.locked} data-xw-story="">
        {/* a new key when it opens, so the typing starts from the first letter */}
        <Story
          key={solved || opening ? 'open' : 'shut'}
          story={e.story}
          run={run}
          now={now || !(solved || opening)}
          within={opening}
          next={next}
          onNext={on.pick}
          headingRef={(el) => on.heading(e.id, el)}
        />
      </div>
    </li>
  )
})

function Also({ list }) {
  return (
    <section className={s.also}>
      <h2>Also</h2>
      <p className={s.aside} dir="ltr">These did not fit the grid.{list.some((x) => x.story.text.length || x.story.link) && ' Press one with a box to open it.'}</p>
      <ul>
        {list.map(({ story }, i) => {
          const line = (
            <>
              <b dir="auto">{story.title}</b>
              {story.meta && <span dir="auto">{story.meta}</span>}
            </>
          )
          return (
            <li key={i}>
              {story.text.length > 0 || story.link ? (
                <details>
                  <summary>{line}</summary>
                  <AlsoStory story={story} />
                </details>
              ) : (
                <div className={s.plain}>{line}</div>
              )}
            </li>
          )
        })}
      </ul>
    </section>
  )
}

function AlsoStory({ story }) {
  return (
    <div className={s.story}>
      {[...story.text, ...story.more].map((t, i) => (
        <p key={i} dir="auto">
          {t}
        </p>
      ))}
      {story.link && (
        <p className={s.after}>
          <a href={story.link}>{story.link.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '')}</a>
        </p>
      )}
    </div>
  )
}

export default function CrosswordPage({ resume, settings }) {
  const [saved] = useState(savedGrid)
  const puzzle = useMemo(() => makePuzzle(resume, settings, saved), [resume, settings, saved])
  const { entries, cells, size, starter } = puzzle
  const { basics } = resume
  const rtl = useMemo(() => isRtl([basics.name, ...entries.map((e) => e.answer.join(''))].join(' ')), [basics.name, entries])
  const playable = entries.length > 0

  // the first word to try is one that crosses the starter, at its first empty square
  const firstTry = useMemo(() => {
    const start = entries[starter]
    if (!start) return { e: 0, i: 0 }
    const e = start.crosses.length ? start.crosses[0] : start.id
    const i = entries[e].at.findIndex((k) => !start.at.includes(k))
    return { e, i: Math.max(i, 0) }
  }, [entries, starter])

  const [ink, setInk] = useState({}) // square -> the letter written in it
  const [wrong, setWrong] = useState({})
  const [cur, setCur] = useState(firstTry) // the word in hand, and the square in it
  const [draft, setDraft] = useState(null) // a character still being composed
  const [now, setNow] = useState(() => new Set()) // stories that open without typing
  const [message, setMessage] = useState('')
  const [began, setBegan] = useState(false) // the starter's letters are in, so its story may type

  const solved = useMemo(() => new Set(entries.filter((e) => e.at.every((k, i) => same(ink[k], e.answer[i]))).map((e) => e.id)), [entries, ink])
  const live = useRef({})
  live.current = { ink, cur, solved, wrong }
  const fields = useRef({})
  const headings = useRef({})
  const timers = useRef(new Set())
  const pressed = useRef(false)
  const rootRef = useRef(null)
  const gridRef = useRef(null)

  const write = (changes) => {
    live.current.ink = { ...live.current.ink, ...changes }
    setInk(live.current.ink)
    if (Object.keys(changes).some((k) => live.current.wrong[k])) {
      const left = { ...live.current.wrong }
      for (const k of Object.keys(changes)) delete left[k]
      live.current.wrong = left
      setWrong(left)
    }
  }
  const go = (e, i, focus = true) => {
    live.current.cur = { e, i }
    setCur({ e, i })
    setMessage('')
    if (focus) fields.current[entries[e].at[i]]?.focus({ preventScroll: true })
  }
  const later = (fn, ms) => {
    const id = setTimeout(() => {
      timers.current.delete(id)
      fn()
    }, ms)
    timers.current.add(id)
  }
  const firstEmpty = (e) => Math.max(entries[e].at.findIndex((k) => !live.current.ink[k]), 0)
  const settled = (k) => (cells[k].a >= 0 && live.current.solved.has(cells[k].a)) || (cells[k].d >= 0 && live.current.solved.has(cells[k].d))
  const motion = () => (calm() ? 'auto' : 'smooth')
  const seeGrid = () => {
    const r = gridRef.current?.getBoundingClientRect()
    if (r && (r.top < 0 || r.bottom > window.innerHeight)) gridRef.current.scrollIntoView({ block: 'start', behavior: motion() })
  }

  const pencil = (id, done) => {
    const e = entries[id]
    if (calm()) {
      write(Object.fromEntries(e.at.map((k, i) => [k, e.answer[i]])))
      done?.()
      return
    }
    e.at.forEach((k, i) =>
      later(() => {
        write({ [k]: e.answer[i] })
        if (i === e.at.length - 1) done?.()
      }, PENCIL * (i + 1))
    )
  }

  // letters typed or pasted at a square, in the word in hand
  const enter = (list) => {
    let { e, i } = live.current.cur
    const word = entries[e]
    const changes = {}
    for (const g of list) {
      if (i >= word.at.length) break
      let k = word.at[i]
      // a square that is already right is left alone: the same letter steps over it, another goes to the next free one
      if (settled(k) && !same(live.current.ink[k], g)) {
        while (i < word.at.length && settled(word.at[i])) i++
        if (i >= word.at.length) break
        k = word.at[i]
      }
      if (!settled(k)) changes[k] = g
      i++
    }
    write(changes)
    const end = Math.min(i, word.at.length - 1)
    go(e, end)
    if (word.at.every((k) => live.current.ink[k]) && !word.at.every((k, n) => same(live.current.ink[k], word.answer[n])))
      setMessage('Full, but not right yet. Check marks the letters to change.')
  }
  const rub = (back) => {
    const { e, i } = live.current.cur
    const word = entries[e]
    const k = word.at[i]
    const full = live.current.ink[k] && !settled(k)
    if (full) write({ [k]: '' })
    if ((!full || back) && i > 0) {
      const before = word.at[i - 1]
      if (!full && !settled(before)) write({ [before]: '' })
      go(e, i - 1)
    }
  }
  const turn = () => {
    const { e, i } = live.current.cur
    const k = entries[e].at[i]
    const other = cells[k][entries[e].d === 'a' ? 'd' : 'a']
    if (other >= 0) go(other, entries[other].at.indexOf(k))
  }
  const land = (k, d) => {
    const c = cells[k]
    const e = c[d] >= 0 ? c[d] : c.a >= 0 ? c.a : c.d
    go(e, entries[e].at.indexOf(k))
  }
  const step = (dr, dc) => {
    const { e, i } = live.current.cur
    const k = entries[e].at[i]
    let r = Math.floor(k / size) + dr
    let c = (k % size) + dc
    while (r >= 0 && r < size && c >= 0 && c < size) {
      if (cells[r * size + c]) return land(r * size + c, dc ? 'a' : 'd')
      r += dr
      c += dc
    }
  }

  const handlers = {
    keep: (k, el) => {
      if (el) fields.current[k] = el
      else delete fields.current[k]
    },
    heading: (id, el) => {
      headings.current[id] = el
    },
    press: (k) => {
      const { e, i } = live.current.cur
      pressed.current = entries[e].at[i] === k && document.activeElement === fields.current[k]
    },
    click: (k) => {
      if (pressed.current) turn()
      pressed.current = false
      fields.current[k]?.select()
    },
    focus: (k) => {
      const { e, i } = live.current.cur
      if (entries[e].at[i] !== k) {
        const at = entries[e].at.indexOf(k)
        if (at >= 0) go(e, at, false)
        else {
          const other = cells[k][entries[e].d] >= 0 ? cells[k][entries[e].d] : Math.max(cells[k].a, cells[k].d)
          go(other, entries[other].at.indexOf(k), false)
        }
      }
      fields.current[k]?.select()
    },
    key: (ev, k) => {
      if (ev.nativeEvent.isComposing || ev.ctrlKey || ev.metaKey || ev.altKey) return
      const { e, i } = live.current.cur
      const word = entries[e]
      const right = rtl ? -1 : 1
      const moves = {
        ArrowUp: () => step(-1, 0),
        ArrowDown: () => step(1, 0),
        ArrowLeft: () => step(0, -right),
        ArrowRight: () => step(0, right),
        Home: () => go(e, 0),
        End: () => go(e, word.at.length - 1),
        Backspace: () => rub(false),
        Delete: () => !settled(k) && write({ [k]: '' }),
        ' ': turn,
        Enter: () => {
          const li = document.getElementById(`xw-clue-${e}`)
          li?.querySelector('button')?.focus({ preventScroll: true })
          li?.scrollIntoView({ block: 'nearest', behavior: motion() })
        },
      }
      if (ev.key === 'Tab') {
        // the next clue; past the last one Tab leaves the grid as it would leave any field
        const to = e + (ev.shiftKey ? -1 : 1)
        if (to < 0 || to >= entries.length) return
        ev.preventDefault()
        return go(to, firstEmpty(to))
      }
      if (moves[ev.key]) {
        ev.preventDefault()
        moves[ev.key]()
      } else if (ev.key.length === 1 && i === cur.i) ev.currentTarget.select()
    },
    input: (ev, k) => {
      const { inputType, data, isComposing } = ev.nativeEvent
      const text = ev.target.value
      if (inputType?.startsWith('delete')) {
        setDraft(null)
        return rub(true)
      }
      if (data === ' ') return turn()
      const { e, i } = live.current.cur
      const wants = entries[e].answer[i]
      // a script typed through an input method: hold the draft until the character is finished
      if (isComposing && (COMPOSED.test(wants) || COMPOSED.test(text))) return setDraft({ k, text })
      if (STACKED.test(data || text)) {
        // a vowel sign joins the letter in the square; the next letter moves on
        const list = squares((live.current.ink[k] || '') + (data || text))
        const joined = list.length === 1
        if (settled(k)) return enter(squares(data || text))
        write({ [k]: list[0] || '' })
        if (joined) return
        if (i < entries[e].at.length - 1) {
          go(e, i + 1)
          write({ [entries[e].at[i + 1]]: list[1] })
        }
        return
      }
      enter(squares(data || text))
    },
    composed: (ev, k) => {
      if (!draft || draft.k !== k) return
      setDraft(null)
      enter(squares(ev.data || draft.text))
    },
    pick: (id) => {
      go(id, firstEmpty(id))
      seeGrid()
    },
    show: (id) => {
      go(id, 0, false)
      pencil(id)
    },
    check: (id) => {
      const e = entries[id]
      const bad = e.at.filter((k, i) => live.current.ink[k] && !same(live.current.ink[k], e.answer[i]))
      const empty = e.at.filter((k) => !live.current.ink[k]).length
      if (live.current.cur.e !== id) go(id, firstEmpty(id), false)
      live.current.wrong = { ...live.current.wrong, ...Object.fromEntries(bad.map((k) => [k, true])) }
      setWrong(live.current.wrong)
      setMessage(
        bad.length
          ? `${e.label}: ${bad.length} letter${bad.length > 1 ? 's' : ''} to change, struck through.`
          : empty === e.at.length
            ? `${e.label} is still empty.`
            : `${e.label}: right so far, ${empty} to go.`
      )
    },
  }
  // one object for the life of the page, so a square is drawn again only when its own letter changes
  const now$ = useRef(handlers)
  now$.current = handlers
  const on = useMemo(() => Object.fromEntries(Object.keys(handlers).map((k) => [k, (...a) => now$.current[k](...a)])), []) // eslint-disable-line react-hooks/exhaustive-deps

  // the opening: the starter answer is pencilled in and its story typed, a second and a half in all
  useEffect(() => {
    const all = timers.current
    if (starter >= 0) pencil(starter, () => setBegan(true))
    return () => {
      all.forEach(clearTimeout)
      all.clear()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [puzzle])

  // say when a word is right, and bring its clue into view beside the grid
  const before = useRef(new Set())
  useEffect(() => {
    const fresh = [...solved].filter((id) => !before.current.has(id))
    const opening = before.current.size === 0 && fresh.length === 1 && fresh[0] === starter
    before.current = solved
    if (!fresh.length || opening) return
    const done = solved.size === entries.length
    if (done) setMessage(puzzle.contact.length ? 'Every answer is in. Send your solution to the setter, at the foot of the page.' : 'Every answer is in.')
    else setMessage(`${listLabels(fresh.map((id) => entries[id]))} right. ${fresh.length > 1 ? 'Their stories are' : 'Its story is'} open.`)
    if (fresh.length < 4 && window.matchMedia('(min-width: 1024px)').matches) {
      const id = fresh.includes(live.current.cur.e) ? live.current.cur.e : fresh[0]
      document.getElementById(`xw-clue-${id}`)?.scrollIntoView({ block: 'nearest', behavior: motion() })
    }
  }, [solved]) // eslint-disable-line react-hooks/exhaustive-deps

  // the page behind the sheet takes its colour
  useEffect(() => {
    const was = document.body.style.background
    document.body.style.background = getComputedStyle(rootRef.current).getPropertyValue('--paper')
    return () => {
      document.body.style.background = was
    }
  }, [settings])

  // on a phone the clue in hand stays pinned while the lists go by, and lets go after them
  const listsRef = useRef(null)
  const [past, setPast] = useState(false)
  useEffect(() => {
    if (!listsRef.current || typeof IntersectionObserver === 'undefined') return
    const io = new IntersectionObserver(([x]) => setPast(!x.isIntersecting && x.boundingClientRect.top < 0), { rootMargin: '-110px 0px 0px' })
    io.observe(listsRef.current)
    return () => io.disconnect()
  }, [])

  const everything = solved.size === entries.length
  const showAll = () => {
    timers.current.forEach(clearTimeout)
    timers.current.clear()
    setNow(new Set(entries.map((e) => e.id)))
    setBegan(true)
    write(Object.fromEntries(entries.flatMap((e) => e.at.map((k, i) => [k, e.answer[i]]))))
  }
  const rubAll = () => {
    timers.current.forEach(clearTimeout)
    timers.current.clear()
    before.current = new Set()
    live.current.ink = {}
    live.current.wrong = {}
    setNow(new Set())
    setWrong({})
    setInk({})
    go(0, 0, false)
    setMessage('Rubbed out. The page is yours again.')
  }
  const readStory = () => {
    const h = headings.current[cur.e]
    h?.scrollIntoView({ block: 'center', behavior: motion() })
    h?.focus({ preventScroll: true })
  }

  const style = { '--n': size }
  for (const [k, v] of Object.entries(COLOURS)) if (HEX.test(settings?.colors?.[k] || '')) style[v] = settings.colors[k]

  const here = entries[cur.e]
  const lists = [
    ['Across', entries.filter((e) => e.d === 'a')],
    ['Down', entries.filter((e) => e.d === 'd')],
  ].filter(([, l]) => l.length)
  const nameSize = graphemes(basics.name).length

  return (
    <div ref={rootRef} className={`${s.page} ${fontVars}`} style={style} dir={rtl ? 'rtl' : 'ltr'} data-small={size < 13 || undefined}>
      <noscript>
        <style>{`[data-xw-story],[data-xw-answer]{display:block!important}[data-xw-unprinted]{opacity:1!important}[data-xw-live]{display:none!important}[data-xw-split]{display:block!important}`}</style>
      </noscript>
      {playable && <script id={SAVED} type="application/json" dangerouslySetInnerHTML={{ __html: JSON.stringify(puzzle.saved) }} />}
      {puzzle.behind.length > 0 && <Behind text={puzzle.behind} />}

      <header className={s.header}>
        <div className={s.byline} data-long={nameSize > 26 || undefined} data-tall={isTall(basics.name) || undefined}>
          <span>Crossword, set by</span>
          <h1 dir="auto">{basics.name}</h1>
        </div>
        {(puzzle.label || puzzle.note) && (
          <p className={s.note} dir="auto">
            {puzzle.label && <b>{puzzle.label}</b>}
            <i>{puzzle.note}</i>
          </p>
        )}
        {playable && (
          <p className={s.score} data-xw-live="" dir="ltr">
            <b>{solved.size}</b> of {entries.length} solved
          </p>
        )}
      </header>

      <main>
        {playable && (
          <div className={s.split} data-xw-split="">
            <div className={s.left} data-xw-live="">
              <div ref={gridRef} className={s.gridBox}>
                <Grid puzzle={puzzle} ink={ink} solved={solved} wrong={wrong} cur={cur} draft={draft} on={on} />
              </div>
              <div className={s.hand} data-past={past || undefined}>
                <button type="button" className={s.turnBack} aria-label="Previous clue" onClick={() => on.pick((cur.e + entries.length - 1) % entries.length)}>
                  <Arrow />
                </button>
                <p id="xw-hand" className={s.handClue} data-solved={solved.has(cur.e) || undefined}>
                  <b dir="ltr">{here.label}</b>
                  <span dir="auto">
                    <Clue e={here} />
                  </span>
                </p>
                <button type="button" className={s.turnOn} aria-label="Next clue" onClick={() => on.pick((cur.e + 1) % entries.length)}>
                  <Arrow />
                </button>
                <p className={s.handActions}>
                  {solved.has(cur.e) ? (
                    <button type="button" onClick={readStory}>
                      Read its story
                    </button>
                  ) : (
                    <>
                      <button type="button" onClick={() => on.check(cur.e)}>
                        Check
                      </button>
                      <button type="button" onClick={() => on.show(cur.e)}>
                        Show
                      </button>
                    </>
                  )}
                </p>
              </div>
              <p className={s.help} dir="ltr">
                <span role="status">{message}</span>
                {!message && (
                  <>
                    <span className={s.forKeys}>Click a square and type. Arrow keys move, Space turns, Tab takes the next clue and Enter goes to its place in the list.</span>
                    <span className={s.forTouch}>Tap a square and type. Tap it again to turn the corner.</span>
                  </>
                )}
              </p>
            </div>

            <div className={s.right}>
              <div ref={listsRef} className={s.lists}>
                {lists.map(([title, list]) => (
                  <section key={title} className={s.list}>
                    <h2>{title}</h2>
                    <ol>
                      {list.map((e) => (
                        <Item
                          key={e.id}
                          e={e}
                          active={cur.e === e.id}
                          solved={solved.has(e.id)}
                          started={e.at.some((k) => ink[k])}
                          opening={e.id === starter ? OPENING - PENCIL * e.at.length : 0}
                          now={now.has(e.id)}
                          run={e.id === starter ? began : solved.has(e.id)}
                          next={solved.has(e.id) || e.id === starter ? e.crosses.filter((x) => !solved.has(x)).slice(0, 3).map((x) => entries[x]) : NONE}
                          on={on}
                        />
                      ))}
                    </ol>
                  </section>
                ))}
              </div>
              <p className={s.hurry} data-xw-live="" dir="ltr">
                {everything ? (
                  <button type="button" onClick={rubAll}>
                    Rub everything out
                  </button>
                ) : (
                  <>
                    In a hurry?{' '}
                    <button type="button" onClick={showAll}>
                      Show every answer
                    </button>
                  </>
                )}
              </p>
              {puzzle.also.length > 0 && <Also list={puzzle.also} />}
              {puzzle.about.length > 0 && <About puzzle={puzzle} />}
            </div>
          </div>
        )}
        {!playable && (puzzle.about.length > 0 || puzzle.also.length > 0) && (
          <div className={s.alone}>
            {puzzle.also.length > 0 && <Also list={puzzle.also} />}
            {puzzle.about.length > 0 && <About puzzle={puzzle} />}
          </div>
        )}
      </main>

      {puzzle.contact.length > 0 && (
        <footer className={s.send}>
          <div>
            <h2>Send your solution to</h2>
            <p dir="auto">{basics.name}</p>
          </div>
          <ul>
            {puzzle.contact.map(([k, text, href], i) => (
              <li key={i}>
                <span>{k}</span>
                <a href={href} dir="ltr">
                  {text}
                </a>
              </li>
            ))}
          </ul>
        </footer>
      )}
      <div className={s.grain} aria-hidden="true" />
    </div>
  )
}

const NONE = []
const listLabels = (list) => (list.length > 1 ? `${list.map((e) => e.label).join(' and ')} are` : `${list[0].label} is`)

const Arrow = () => (
  <svg viewBox="0 0 12 20" aria-hidden="true">
    <path d="M2 2 10 10 2 18" fill="none" stroke="currentColor" strokeWidth="2" />
  </svg>
)

function About({ puzzle }) {
  return (
    <section className={s.about}>
      <h2>About the setter</h2>
      {puzzle.about.map(([head, text], i) => (
        <p key={i} dir="auto">
          {head && <b>{head}. </b>}
          {text}
        </p>
      ))}
    </section>
  )
}

// The other side of the sheet, showing through backwards. The words are held in attributes: they are
// a drawing, not something to find, copy or read out.
const Behind = memo(function Behind({ text }) {
  const body = text.join(' ')
  const long = body.repeat(Math.min(12, Math.ceil(1500 / Math.max(body.length, 1)))).slice(0, 1700)
  return (
    <div className={s.behind} aria-hidden="true">
      {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
        <div key={i}>
          <b data-t={text[i % text.length].slice(0, 90)} />
          <p data-t={long.slice(i * 90) + long.slice(0, i * 90)} />
        </div>
      ))}
    </div>
  )
})
