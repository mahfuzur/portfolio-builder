import { useEffect, useLayoutEffect, useMemo, useReducer, useRef, useState } from 'react'
import { Be_Vietnam_Pro } from 'next/font/google'
import Card from './Cards'
import PlainPage from './PlainPage'
import Tray from './Tray'
import { conversation, direction, everything, initials, suggest } from './talk'
import s from './chat.module.css'

const face = Be_Vietnam_Pro({ subsets: ['latin', 'latin-ext'], weight: ['400', '600'], variable: '--font-chat' })

const useLayout = typeof window === 'undefined' ? useEffect : useLayoutEffect
const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches
const clock = () => new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })

/* ---------- time ---------- */

const PER_CHARACTER = 25 // forty characters a second
const LONGEST = 1500 // and never more than this for one bubble

const lengthOf = (m) => (m.text && m.kind !== 'link' ? [...m.text].length + (m.kind === 'hello' ? 12 : 0) : 0)
const typeTime = (m) => Math.min(LONGEST, lengthOf(m) * PER_CHARACTER)
// about a second of dots, longer before a longer message; attachments follow quickly
const dotsTime = (m) => (lengthOf(m) ? Math.min(1700, 700 + lengthOf(m) * 5) : 550)

/* ---------- the conversation ---------- */

// phase: "dots" before a message, "type" while its words appear, "gap" after a question, "idle"
const EMPTY = { log: [], queue: [], phase: 'idle', settled: 0, asked: [], stamp: '' }

function deliver(state, messages) {
  let id = state.log.length
  return [...state.log, ...messages.map((m) => ({ ...m, id: ++id }))]
}

function step(state, a) {
  switch (a.type) {
    case 'open':
      return { ...EMPTY, queue: a.messages.map((m, i) => (i ? m : { ...m, stamp: a.time })), phase: 'dots', stamp: a.time }
    case 'ask': {
      const stamp = a.time === state.stamp ? undefined : a.time
      return {
        ...state,
        log: deliver(state, [{ kind: 'ask', text: a.q, stamp }]),
        settled: state.log.length,
        queue: a.messages,
        phase: 'gap',
        asked: state.asked.includes(a.id) ? state.asked : [...state.asked, a.id],
        stamp: a.time,
      }
    }
    case 'dots':
      return { ...state, phase: 'dots' }
    case 'say':
      return { ...state, log: deliver(state, state.queue.slice(0, 1)), queue: state.queue.slice(1), phase: 'type' }
    case 'rest':
      return { ...state, phase: 'idle', settled: state.log.length }
    case 'finish': {
      const log = deliver(state, state.queue)
      return { ...state, log, queue: [], phase: 'idle', settled: log.length }
    }
    default:
      return state
  }
}

/* ---------- bubbles ---------- */

// Scripts written without spaces are typed two characters at a time.
const PIECES = /[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af\uff00-\uffef]{1,2}|\s+|[^\s\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af\uff00-\uffef]+/gu

// The text sits in a box of its own (s.said), because its direction may differ from the
// bubble's: the tight corner belongs to the speaker's side, not to the script.
// The whole text is in the bubble from the start, so it is announced once and nothing
// moves; each word is only made visible when its turn comes.
function Typed({ text, from = 0, total }) {
  const pace = Math.min(PER_CHARACTER, LONGEST / (total || text.length))
  let at = from
  return (text.match(PIECES) || []).map((w, i) => {
    const delay = Math.round(at * pace)
    at += w.length
    return /^\s/.test(w) ? (
      ' '
    ) : (
      <span key={i} className={s.word} style={{ '--at': `${delay}ms` }}>
        {w}
      </span>
    )
  })
}

function Message({ m, fresh, tone }) {
  if (m.kind === 'ask')
    return (
      <h2 className={s.you}>
        <span className={s.sr}>You asked: </span>
        <span className={s.said} dir="auto">
          {m.text}
        </span>
      </h2>
    )
  if (m.kind === 'hello')
    return (
      <p className={`${s.them} ${s.hello}`} data-fresh={fresh || undefined}>
        <span className={s.said} dir="auto">
          <Typed text="Hello, I'm " total={m.text.length + 12} />
          <b>
            <Typed text={/[.!?。]$/.test(m.text) ? m.text : `${m.text}.`} from={11} total={m.text.length + 12} />
          </b>
        </span>
      </p>
    )
  if (m.kind === 'text')
    return (
      <p className={s.them} data-fresh={fresh || undefined}>
        <span className={s.said} dir="auto">
          <Typed text={m.text} />
        </span>
      </p>
    )
  return (
    <div className={s.attached} data-fresh={fresh || undefined}>
      <Card m={m} tone={tone} />
    </div>
  )
}

const Dots = ({ className }) => (
  <span className={className} aria-hidden="true">
    <i />
    <i />
    <i />
  </span>
)

// The two sides of the talk, drawn large: the person and the question.
function Sides({ mark, typing, question, className }) {
  return (
    <div className={className} aria-hidden="true">
      <div className={s.sideThem} data-typing={typing || undefined}>
        <span className={s.sideMark}>{mark}</span>
        <Dots className={s.sideDots} />
      </div>
      <div className={s.sideYou}>
        <span className={s.sideMark} data-off={question ? '' : undefined}>
          ?
        </span>
        {question && (
          <span key={question} className={s.sideQuestion} dir="auto">
            {question}
          </span>
        )}
      </div>
    </div>
  )
}

/* ---------- colours ---------- */

const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i
function light(hex) {
  const h = hex.length === 4 ? hex.replace(/[0-9a-f]/gi, '$&$&') : hex
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(h.slice(i, i + 2), 16) / 255
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
const againstWhite = (hex) => 1.05 / (light(hex) + 0.05)

function paint(colors = {}) {
  const style = {}
  if (HEX.test(colors.visitor || '')) {
    const readable = againstWhite(colors.visitor) >= 4.5
    style['--you'] = colors.visitor
    style['--on-you'] = readable ? '#ffffff' : '#16181d'
    style['--you-text'] = readable ? colors.visitor : '#16181d'
  }
  if (HEX.test(colors.person || '')) {
    style['--them'] = colors.person
    style['--on-them'] = againstWhite(colors.person) >= 4.5 ? '#ffffff' : '#16181d'
  }
  return style
}

/* ---------- the page ---------- */

export default function ChatThread({ resume, settings }) {
  const talk = useMemo(() => conversation(resume, settings), [resume, settings])
  const all = useMemo(() => everything(talk), [talk])
  const { name } = resume.basics
  const mark = initials(name)
  const [state, dispatch] = useReducer(step, EMPTY)
  const [live, setLive] = useState(false) // false in the plain HTML, where the whole exchange is written out
  const [paper, setPaper] = useState(false)
  const root = useRef(null)
  const scroller = useRef(null)
  const column = useRef(null)
  const tray = useRef(null)
  const stick = useRef(true) // false once the visitor has scrolled up to read
  const anchor = useRef(null)
  const flight = useRef(null) // where the chosen chip was
  const { log, queue, phase, asked, settled } = state

  const open = () => dispatch({ type: 'open', messages: talk.opening, time: clock() })

  // "Read as a page" is an address, so the browser's Back button leaves it again
  useLayout(() => {
    const read = () => {
      const on = window.location.hash === '#page'
      if (on) dispatch({ type: 'finish' })
      setPaper(on)
    }
    open()
    read()
    setLive(true)
    window.addEventListener('hashchange', read)
    return () => window.removeEventListener('hashchange', read)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [talk])

  // one timer at a time carries the talk on
  useEffect(() => {
    if (phase === 'idle') return
    if (reduced()) return dispatch({ type: 'finish' })
    const [wait, type] =
      phase === 'gap'
        ? [380, 'dots']
        : phase === 'dots'
          ? [dotsTime(queue[0]), 'say']
          : [typeTime(log[log.length - 1]) + 180, queue.length ? 'dots' : 'rest']
    const t = setTimeout(() => dispatch({ type }), wait)
    return () => clearTimeout(t)
  }, [phase, queue, log])

  // The column's own height, not scrollHeight: that one grows while the column is sliding.
  const toEnd = () => {
    scroller.current.scrollTop = column.current.offsetHeight - scroller.current.clientHeight
  }

  // Keeps the newest message in view. The thread jumps to its end and is then slid into
  // place from where it was, which also carries the chosen chip up to become a bubble.
  useLayout(() => {
    const box = scroller.current
    if (!box || !live) return
    const items = column.current.querySelectorAll('[data-item]')
    const last = items[items.length - 1]
    if (stick.current) toEnd()
    const before = anchor.current
    let shift = 0
    if (before?.el.isConnected && stick.current) shift = before.top - before.el.getBoundingClientRect().top
    const calm = reduced()
    const move = { duration: 300, easing: 'cubic-bezier(.2,.75,.25,1)' }
    const top = last?.getBoundingClientRect()
    if (!calm && Math.abs(shift) > 1) column.current.animate([{ transform: `translateY(${shift}px)` }, { transform: 'none' }], move)
    if (!calm && flight.current && last) {
      const b = last.querySelector('h2')
      const to = b?.getBoundingClientRect()
      const from = flight.current
      if (to) b.animate([{ transform: `translate(${from.left - to.left}px, ${from.top - to.top - shift}px)` }, { transform: 'none' }], move)
    }
    flight.current = null
    anchor.current = last ? { el: last, top: top.top } : null
  }, [log, phase, live, paper])

  useEffect(() => {
    const box = scroller.current
    if (!box || !live) return
    const onScroll = () => {
      if (box.clientHeight) stick.current = column.current.offsetHeight - box.scrollTop - box.clientHeight < 70
      if (anchor.current) anchor.current.top = anchor.current.el.getBoundingClientRect().top
    }
    const watch = new ResizeObserver(() => {
      if (stick.current) toEnd()
      onScroll()
    })
    watch.observe(box)
    box.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      watch.disconnect()
      box.removeEventListener('scroll', onScroll)
    }
  }, [live, paper])

  // when an answer is over, a visitor using the keyboard is put on the first new question
  useEffect(() => {
    if (phase === 'idle' && live && document.activeElement === tray.current) tray.current.querySelector('button')?.focus({ preventScroll: true })
  }, [phase, live])

  useEffect(() => {
    const before = document.body.style.background
    document.body.style.background = getComputedStyle(root.current).backgroundColor
    return () => {
      document.body.style.background = before
    }
  }, [paper])

  // back from the plain page: the link that led there has the focus again
  const away = useRef(false)
  useEffect(() => {
    if (!paper && away.current) tray.current.querySelector('a')?.focus({ preventScroll: true })
    away.current = paper
  }, [paper])

  const hold = () => {
    if (tray.current.contains(document.activeElement)) tray.current.focus({ preventScroll: true })
  }
  const ask = (chip, el) => {
    hold()
    flight.current = el.getBoundingClientRect()
    stick.current = true
    dispatch({ type: 'ask', id: chip.id, q: chip.q, messages: talk.asks[chip.id].messages, time: clock() })
  }
  const skip = () => {
    hold()
    dispatch({ type: 'finish' })
  }
  const restart = () => {
    hold()
    stick.current = true
    open()
  }

  const busy = !live || phase !== 'idle'
  const next = suggest(talk, asked)
  const done = live && !busy && next.length === 0
  // nothing left to ask: the card can always be sent once more
  const again = talk.topics.includes('reach') ? [{ id: 'reach', q: talk.asks.reach.messages.some((m) => m.kind === 'contact') ? 'Can I see your card again?' : 'Can I have it again?' }] : []
  const chips = next.length ? next.map((id) => talk.asks[id]) : again
  const question = live && [...log].reverse().find((m) => m.kind === 'ask')?.text

  const look = { className: `${s.root} ${face.variable} ${paper ? s.paper : ''}`, style: paint(settings?.colors), dir: direction(resume.basics) }

  if (paper)
    return (
      <div ref={root} {...look}>
        <PlainPage all={all} resume={resume} intro={talk.intro} />
      </div>
    )

  return (
    <div ref={root} {...look} data-live={live || undefined}>
      <Sides className={s.stage} mark={mark} typing={phase === 'dots'} question={question} />
      <main className={s.phone}>
        <header className={s.head}>
          <span className={s.badge} aria-hidden="true">
            {mark}
          </span>
          <div>
            <h1 title={name}>
              <bdi>{name}</bdi>
            </h1>
            <p>
              <bdi>My own words, written ahead of time.</bdi>
            </p>
          </div>
        </header>

        <div className={s.scroller} ref={scroller} tabIndex={0} role="region" aria-label="The conversation">
          <div className={s.column} ref={column}>
            <Sides className={s.plate} mark={mark} typing={false} />
            {live ? (
              <>
                <div className={s.log} role="log" aria-relevant="additions" aria-label={`Conversation with ${name}`}>
                  {log.map((m, i) => (
                    <div key={m.id} data-item className={s.item} data-turn={i > 0 && (m.kind === 'ask') !== (log[i - 1].kind === 'ask') ? '' : undefined}>
                      {m.stamp && <time className={s.stamp}>{m.stamp}</time>}
                      <Message m={m} fresh={m.id > settled} tone={i} />
                    </div>
                  ))}
                </div>
                {phase === 'dots' && <Dots className={s.dots} />}
              </>
            ) : (
              <WholeExchange talk={talk} all={all} />
            )}
          </div>
        </div>

        <Tray
          chips={chips}
          busy={busy}
          done={done}
          onAsk={ask}
          onSkip={skip}
          onRestart={live && asked.length > 0 ? restart : null}
          trayRef={tray}
        />
      </main>
    </div>
  )
}

// What the plain HTML holds: every question and every answer. It stays hidden for a few
// seconds while the scripts load, and is shown at once where there are none.
function WholeExchange({ talk, all }) {
  const block = (a) => (
    <div key={a.id} className={s.log}>
      <div className={s.item}>
        <Message m={{ kind: 'ask', text: a.q }} />
      </div>
      {a.messages.map((m, i) => (
        <div key={i} className={s.item} data-turn={i ? undefined : ''}>
          <Message m={m} tone={i} />
        </div>
      ))}
    </div>
  )
  return (
    <div id="page" className={s.whole} data-chat-whole>
      <noscript>
        <style>{`[data-chat-whole]{animation:none!important;visibility:visible!important}[data-chat-tray]{display:none!important}`}</style>
      </noscript>
      <div className={s.log}>
        {talk.opening
          .filter((m, i, l) => i < l.length - 1 || !talk.topics.length)
          .map((m, i) => (
            <div key={i} className={s.item}>
              <Message m={m} />
            </div>
          ))}
      </div>
      {all.flatMap((a) => [a, ...a.more]).map(block)}
    </div>
  )
}
