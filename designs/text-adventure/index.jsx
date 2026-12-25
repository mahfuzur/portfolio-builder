import { useEffect, useLayoutEffect, useMemo, useReducer, useRef, useState } from 'react'
import HouseMap from './HouseMap'
import { fonts } from './fonts'
import { begin, choices, reduce, suggested } from './play'
import { house, number } from './story'
import { canType, tell } from './teller'
import s from './adventure.module.css'

const useLayout = typeof window === 'undefined' ? useEffect : useLayoutEffect
const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches
const framed = () => window.self !== window.top
const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i
const COLORS = ['ground', 'text', 'bright', 'past', 'bar']

/* ---------- words ---------- */

// Text from the résumé sits in <bdi>, so a name in another script never turns the sentence around it.
// The narrator's own lines are marked ltr: in a right-to-left story they move to the right but stay English.
const Parts = ({ of }) =>
  of.map((p, i) => {
    if (typeof p === 'string') return p
    if (p.beat) return null
    return p.b ? (
      <bdi key={i} className={s.name} data-beat={of[i - 1]?.beat}>
        {p.b}
      </bdi>
    ) : (
      <bdi key={i}>{p.t}</bdi>
    )
  })

const Links = ({ block }) => (
  <>
    <p dir="ltr">
      {block.lead}
      {block.who && (
        <>
          <bdi className={s.name}>{block.who}</bdi>:
        </>
      )}
    </p>
    <ul className={s.links}>
      {block.links.map((l, i) => (
        <li key={i} className={s.linked}>
          {l.label && <bdi>{l.label} </bdi>}
          <a href={l.href} dir="ltr">
            {l.text}
          </a>
        </li>
      ))}
    </ul>
  </>
)

const Points = ({ items }) => (
  <ul className={s.points}>
    {items.map((t, i) => (
      <li key={i} dir="auto">
        <i aria-hidden="true">- </i>
        {t}
      </li>
    ))}
  </ul>
)

const Notes = ({ notes, mark }) => (
  <ol className={mark ? s.points : s.notes}>
    {notes.map((n, i) => (
      <li key={i} dir="auto" className={n.href ? s.linked : undefined}>
        {mark && <i aria-hidden="true">{mark} </i>}
        {n.href ? <a href={n.href}>{n.text}</a> : n.text}
      </li>
    ))}
  </ol>
)

function Block({ block, story }) {
  switch (block.kind) {
    case 'chosen': {
      const Tag = block.about ? 'h3' : 'p'
      return (
        <Tag className={s.chosen}>
          <span dir="ltr">
            <Parts of={block.parts} />
          </span>
        </Tag>
      )
    }
    case 'room':
      return (
        <h2 className={s.room} dir="ltr">
          {block.text}
        </h2>
      )
    case 'para':
      return (
        <p dir="ltr">
          <Parts of={block.parts} />
        </p>
      )
    case 'quote':
      return (
        <p dir="auto">
          <Parts of={block.parts} />
        </p>
      )
    case 'points':
      return <Points items={block.items} />
    case 'links':
      return <Links block={block} />
    case 'note':
      return (
        <div className={s.copied}>
          <p dir="ltr">{block.notes.length === 1 ? 'Copied into the notebook:' : `Copied into the notebook, ${number(block.notes.length)} lines:`}</p>
          <Notes notes={block.notes} mark="+" />
        </div>
      )
    case 'notebook':
      return (
        <div className={s.book}>
          <p className={s.name} dir="auto">
            {story.title.name}
          </p>
          <Notes notes={block.notes} />
        </div>
      )
    case 'map':
      return <HouseMap story={story} visited={block.visited} here={block.here} seen={block.seen} />
    default:
      return null
  }
}

const TYPED = ['para', 'quote', 'points', 'links', 'note']

/* ---------- the whole house at once: what is read without scripts, and printed from an empty notebook ---------- */

const Told = ({ story }) =>
  story.order.map((id) => {
    const room = story.rooms[id]
    return (
      <section key={id}>
        <h2 className={s.room} dir="ltr">
          {room.name}
        </h2>
        {(room.opening || room.enter).map((block, i) => (
          <Block key={i} block={block} story={story} />
        ))}
        {room.items.map((item) => (
          <div key={item.id} className={s.thing}>
            <h3 className={s.chosen}>
              <span dir="ltr">
                <Parts of={item.label} />
              </span>
            </h3>
            {item.blocks.map((block, i) => (
              <Block key={i} block={block} story={story} />
            ))}
          </div>
        ))}
      </section>
    )
  })

/* ---------- the page ---------- */

export default function TextAdventure({ resume, settings }) {
  const story = useMemo(() => house(resume, settings), [resume, settings])
  const [state, dispatch] = useReducer(reduce, story, begin)
  const [live, setLive] = useState(false) // false in the plain HTML, where the story is written out
  const [pick, setPick] = useState(0)
  const root = useRef(null)
  const column = useRef(null)
  const log = useRef(null)
  const cursor = useRef(null)
  const options = useRef(null)
  const touched = useRef(false) // the visitor has chosen something, so moving the focus is expected
  const wandered = useRef(false) // the visitor scrolled away while text was arriving

  const telling = state.at < state.log.length
  const list = useMemo(() => choices(state, story), [state, story])
  const { name, label, sentence } = story.title
  const wantedSpeed = settings?.speed
  const speed = typeof wantedSpeed === 'number' && wantedSpeed >= 0 ? Math.min(400, wantedSpeed) : 40

  useLayout(() => {
    dispatch({ type: 'begin', story })
    setLive(true)
  }, [story])

  useEffect(() => {
    const before = document.body.style.background
    document.body.style.background = getComputedStyle(root.current).backgroundColor
    return () => {
      document.body.style.background = before
    }
  }, [settings])

  // Tells one block at a time.
  const { at } = state
  const kind = state.log[at]?.kind
  useLayout(() => {
    if (!live || !kind) return
    if (reduced() || !speed || !canType()) return dispatch({ type: 'finish' })
    const next = () => dispatch({ type: 'next', at })
    if (TYPED.includes(kind)) return tell(log.current.lastElementChild, { speed, cursor: cursor.current, done: next })
    const t = setTimeout(next, kind === 'chosen' ? 60 : 220)
    return () => clearTimeout(t)
  }, [live, at, kind, speed, state.turn])

  // Keeps the newest text in view without ever pushing the start of what was just asked off the top.
  useLayout(() => {
    if (!live || !state.turn || wandered.current) return
    const first = log.current.querySelector('[data-now]')
    const last = telling ? log.current.lastElementChild : options.current
    if (!first || !last) return
    const y = window.scrollY
    const top = y + first.getBoundingClientRect().top - 24
    const end = y + last.getBoundingClientRect().bottom + 32 - window.innerHeight
    const to = Math.max(0, Math.min(top, end))
    // the page may not get shorter under the visitor when the choices are taken away
    column.current.style.minHeight = `${Math.max(to, y) + window.innerHeight - (y + column.current.getBoundingClientRect().top)}px`
    if (to > y + 2 || top < y) window.scrollTo({ top: to, behavior: reduced() ? 'auto' : 'smooth' })
  }, [live, at, telling, state.turn])

  // When the text is out, the next new thing is put forward.
  useEffect(() => {
    if (!live || telling) return
    const i = suggested(list, state, story)
    setPick(i)
    if (touched.current || !framed()) options.current?.querySelectorAll('button')[i]?.focus({ preventScroll: true })
  }, [live, telling, list, state, story])

  const choose = (choice) => {
    touched.current = true
    if (choice.kind === 'print') return window.print()
    wandered.current = false
    dispatch({ type: 'choose', choice, story })
  }
  const finish = () => dispatch({ type: 'finish' })

  useEffect(() => {
    if (!live) return
    const onKey = (e) => {
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey) return
      const link = e.target.closest?.('a')
      if (telling) {
        const plain = e.key.length === 1 || ['Enter', 'Backspace', 'Escape', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)
        if (!plain || (link && e.key === 'Enter')) return
        e.preventDefault()
        touched.current = true
        if (!e.repeat) finish()
        return
      }
      const buttons = [...options.current.querySelectorAll('button')]
      const go = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key]
      if (go) {
        e.preventDefault()
        touched.current = true
        let i = pick
        do i = (i + go + buttons.length) % buttons.length
        while (!buttons[i].offsetParent)
        setPick(i)
        buttons[i].focus()
      } else if (e.repeat) {
        if (e.key === 'Enter') e.preventDefault()
      } else if (e.key === 'Enter') {
        if (link || e.target.closest?.('button')) return
        e.preventDefault()
        choose(list[pick])
      } else {
        const i = list.findIndex((c) => c.key === e.key.toUpperCase())
        if (i >= 0 && buttons[i].offsetParent) {
          e.preventDefault()
          choose(list[i])
        }
      }
    }
    const onWander = () => {
      wandered.current = true
    }
    window.addEventListener('keydown', onKey)
    window.addEventListener('wheel', onWander, { passive: true })
    window.addEventListener('touchmove', onWander, { passive: true })
    return () => {
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('wheel', onWander)
      window.removeEventListener('touchmove', onWander)
    }
  })

  const style = {}
  for (const key of COLORS) if (HEX.test(settings?.colors?.[key] || '')) style[`--${key}`] = settings.colors[key]

  // a line reaches the notebook at the side when the story has told it, not before
  const kept = state.notes.slice(0, state.notes.length - state.log.slice(at).reduce((n, block) => n + (block.kind === 'note' ? block.notes.length : 0), 0))
  const count = kept.length
  const latest = kept.slice(-3)
  const main = list.filter((c) => /\d/.test(c.key))
  const always = list.slice(main.length)
  const option = (c, i) => (
    <li key={c.key} style={{ '--i': i }} data-kind={c.kind}>
      <button type="button" data-pick={pick === i || undefined} data-seen={c.seen || undefined} aria-keyshortcuts={c.key} onClick={() => choose(c)} onFocus={() => setPick(i)}>
        <kbd>{c.key}</kbd>
        <span dir="ltr">
          <Parts of={c.label} />
          {c.seen && <small>{c.kind === 'exit' ? ' (nothing new)' : ' (seen)'}</small>}
          {c.kind === 'notebook' && <small>{c.count ? ` (${c.count})` : ' (empty)'}</small>}
        </span>
      </button>
    </li>
  )

  return (
    <div
      ref={root}
      className={`${s.page} ${fonts}`}
      style={style}
      data-glow={settings?.glow === false ? undefined : ''}
      data-rtl={story.rtl || undefined}
      data-live={live || undefined}
      onClick={(e) => telling && live && !e.target.closest('a') && finish()}
    >
      <main ref={column} className={s.column} dir={story.rtl ? 'rtl' : undefined}>
        <header className={s.title}>
          <h1 dir="auto">{name}</h1>
          {label && <p dir="auto">{label}</p>}
          {sentence && (
            <p className={s.sentence} dir="auto">
              “{sentence}”
            </p>
          )}
        </header>

        {live && (
          <>
            <div ref={log} className={s.log} role="log" aria-label="Story">
              {state.log.slice(0, at + 1).map((block) => (
                <div key={block.id} className={s.block} data-kind={block.kind} data-now={block.turn === state.turn || undefined}>
                  <Block block={block} story={story} />
                </div>
              ))}
            </div>
            <span ref={cursor} className={s.cursor} aria-hidden="true" />
            {!telling && (
              <nav ref={options} className={s.choices} aria-label="What do you do?" key={state.turn}>
                <ol className={s.main}>{main.map(option)}</ol>
                <ul className={s.always}>{always.map((c, i) => option(c, i + main.length))}</ul>
              </nav>
            )}
          </>
        )}

        <div className={s.told} data-kept={count > 0 || undefined}>
          <Told story={story} />
        </div>

        {/* the notebook as it is printed */}
        {live && count > 0 && (
          <div className={s.sheet}>
            <Notes notes={state.notes} />
          </div>
        )}
      </main>

      {live && (
        <aside className={s.side} aria-label="Map and notebook">
          <HouseMap story={story} visited={state.visited} here={state.room} seen={state.seen} />
          <div className={s.pocket}>
            <p dir="ltr">{count ? `Notebook, ${number(count)} ${count === 1 ? 'line' : 'lines'}` : 'Notebook, empty'}</p>
            {count > 0 && (
              <ol>
                {latest.map((n, i) => (
                  <li key={count - latest.length + i} dir="auto">
                    {n.text}
                  </li>
                ))}
              </ol>
            )}
          </div>
        </aside>
      )}
    </div>
  )
}
