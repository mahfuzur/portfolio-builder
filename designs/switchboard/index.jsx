import { useEffect, useLayoutEffect, useMemo, useReducer, useRef, useState } from 'react'
import { PAIRS, arrive, clear, connect, drop, lift, press, quiet, reading, usedBy } from './calls'
import { strings } from './cords'
import { fonts } from './fonts'
import { build } from './model'
import { noises } from './sound'
import { Paper, Story, spoken } from './Story'
import s from './switchboard.module.css'

const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i
const COLORS = { board: '#16140f', brass: '#b8923a', lamp: '#ffb347', cordOne: '#9c2b2b', cordTwo: '#2f5d4a', label: '#efe6cf' }
const useIso = typeof window === 'undefined' ? useEffect : useLayoutEffect

// Without scripts, and on paper, the sockets do nothing: the same words are printed as a list instead.
const PLAIN = `.${s.board}{display:block;height:auto;min-height:0}.${s.half},.${s.story},.${s.rack},.${s.lines},.${s.shelf},.${s.cords},.${s.tools},.${s.how},.${s.turn},.${s.back}{display:none!important}.${s.paper}{display:block;position:static;width:auto;max-width:860px;max-height:none;margin:24px auto 0;border:0}.${s.paperHead}{display:none}`

// the call whose two sockets lie nearest to each other, of those that begin on the first screen
function shortest(m, root) {
  const y = (id) => root.querySelector(`[data-socket="${id}"]`).getBoundingClientRect().top
  let best = null
  let least = Infinity
  for (const k of m.known) {
    if (y(k.id) > window.innerHeight * 0.75) continue
    for (const p of k.partners) {
      const d = Math.abs(y(p) - y(k.id))
      if (m.items[p].half !== k.half && d < least - 2) [best, least] = [[k.id, p], d]
    }
  }
  return best
}

function Socket({ x, state, onPress }) {
  const inside = (
    <>
      <span className={s.strip}>
        <span className={s.name}>{x.name}</span>
        {x.small && (
          <bdi dir="ltr" className={s.small}>
            {x.small}
          </bdi>
        )}
      </span>
      <span className={s.lamp} data-lamp={state.blink ? 'blink' : state.lit ? 'lit' : 'off'} />
      <span className={s.hole} data-hole="" />
      {(state.lit || state.blink) && <span className={s.sr}>{state.blink ? ', has a line to what is plugged in' : ', lamp lit'}</span>}
    </>
  )
  const shared = { className: s.socket, 'data-socket': x.id, 'data-plugged': state.plugged ? '' : undefined, title: `${x.name}${x.role ? `, ${x.role}` : ''}` }
  if (x.kind === 'line')
    return (
      <a {...shared} href={x.href} draggable={false} target={x.href.startsWith('mailto:') ? undefined : '_blank'} rel="noopener" onClick={(e) => onPress(x.id, e)}>
        {inside}
      </a>
    )
  return (
    <button {...shared} type="button" aria-pressed={state.plugged} onClick={(e) => onPress(x.id, e)}>
      {inside}
    </button>
  )
}

function Bank({ bank, state, onPress }) {
  return (
    <section className={s.bank} data-bank={bank.id} aria-label={bank.title}>
      <h2 className={s.bankTitle}>{bank.title}</h2>
      <div className={s.groups}>
        {bank.groups.map((g, i) => {
          const n = g.items.length
          return (
            <div key={i} className={s.group} style={{ '--n': Math.min(n, 6), '--n4': Math.min(n, 4), '--n2': Math.min(n, 2) }}>
              {g.name && <h3 className={s.groupTitle}>{g.name}</h3>}
              <ul className={s.row}>
                {g.items.map((x) => (
                  <li key={x.id}>
                    <Socket x={x} state={state(x.id)} onPress={onPress} />
                  </li>
                ))}
              </ul>
            </div>
          )
        })}
      </div>
    </section>
  )
}

export default function Switchboard({ resume, settings }) {
  const m = useMemo(() => build(resume, settings), [resume, settings])
  const color = useMemo(() => {
    const own = settings?.colors || {}
    return Object.fromEntries(Object.entries(COLORS).map(([k, v]) => [k, HEX.test(own[k] || '') ? own[k] : v]))
  }, [settings])

  const [st, act] = useReducer((state, f) => f(state), undefined, quiet)
  const [read, setRead] = useState(null) // an item read in full while its call hangs
  const [touched, setTouched] = useState(false)
  const [sheet, setSheet] = useState('peek') // on a phone the story is a sheet at the foot of the screen
  const [turned, setTurned] = useState(false)
  const [sound, setSound] = useState(false)
  const root = useRef(null)
  const canvas = useRef(null)
  const engine = useRef(null)
  const paper = useRef(null)
  const noise = useRef(null)
  const begun = useRef(false)

  const { lit, blink, call } = useMemo(() => reading(m, st), [m, st])
  // the card waits for the plug: until then it keeps what it said before
  const [shown, setShown] = useState(null)
  useEffect(() => {
    if (!call || call.home) setShown(call)
  }, [call])

  const does = (f) => {
    begun.current = true
    setTouched(true)
    setRead(null)
    act(f)
  }
  const doing = useRef(does)
  doing.current = does

  /* the cords */
  useIso(() => {
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const e = strings({
      root: root.current,
      canvas: canvas.current,
      cords: Array.from({ length: PAIRS }, (_, k) => (k % 2 ? color.cordTwo : color.cordOne)),
      brass: color.brass,
      still,
      onHome: (p, end, id) => {
        noise.current?.plug()
        act((state) => arrive(state, p, end, id))
      },
      onLift: (p, end) => doing.current((state) => lift(m, state, p, end)),
      onDrop: (p, end, id) => {
        if (!id) return
        doing.current((state) => drop(m, state, p, end, id))
        setSheet('open')
        const x = m.items[id]
        if (x.kind !== 'line') return
        if (x.href.startsWith('mailto:')) window.location.href = x.href
        else window.open(x.href, '_blank', 'noopener')
      },
    })
    engine.current = e
    e.measure()
    return () => {
      e.destroy()
      engine.current = null
    }
  }, [m, color])

  useEffect(() => {
    engine.current?.sync(st.pairs)
  }, [st, m, color])

  /* the first call of the day, made by nobody: it shows what the cords are for */
  useEffect(() => {
    let [a, b] = m.opening
    if (!a) return
    // on a phone the halves are one above the other: take the shortest cord, unless the owner chose a call
    if (b && !Array.isArray(settings?.opening) && window.innerWidth <= 640) [a, b] = shortest(m, root.current) || [a, b]
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const timers = []
    const later = (ms, f) => timers.push(setTimeout(() => !begun.current && act(f), ms))
    if (still) later(0, (x) => (b ? connect(m, x, a, b) : press(m, x, a)))
    else {
      later(700, (x) => press(m, x, a))
      if (b) later(1700, (x) => connect(m, x, a, b))
    }
    return () => timers.forEach(clearTimeout)
  }, [m, settings])

  // both lamps up: the cord swings, once in a visit, and the relay clicks
  const joined = call?.home && call.link ? `${call.pair}:${call.a}|${call.b}` : ''
  useEffect(() => {
    if (!joined) return
    engine.current?.swing(+joined.split(':')[0])
    noise.current?.lamp()
  }, [joined])

  useEffect(() => {
    const before = document.body.style.background
    document.body.style.background = color.board
    return () => {
      document.body.style.background = before
    }
  }, [color])

  useEffect(() => {
    if (!sound) return
    noise.current = noises()
    noise.current.on()
    return () => {
      noise.current?.close()
      noise.current = null
    }
  }, [sound])

  useEffect(() => {
    const onKey = (e) => {
      if (e.key !== 'Escape' || paper.current?.open) return
      if (turned) setTurned(false)
      else doing.current(clear)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [turned])

  const onPress = (id, e) => {
    if (engine.current?.wasCarry()) return e.preventDefault()
    // a link that is already plugged in still opens; the plug stays
    if (m.items[id].kind === 'line' && usedBy(st, id)) return
    setTurned(false)
    setSheet('open')
    does((state) => press(m, state, id))
  }
  const onPick = (a, b) => {
    does((state) => connect(m, state, a, b))
    // on a phone the two sockets can be a screen apart: bring the far one into view
    const el = root.current.querySelector(`[data-socket="${b}"]`)
    const r = el.getBoundingClientRect()
    const foot = window.innerHeight * (window.innerWidth < 700 ? 0.55 : 1)
    if (r.top < 0 || r.bottom > foot)
      el.scrollIntoView({ block: window.innerWidth < 700 ? 'start' : 'nearest', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
  }

  // arrow keys walk from socket to socket, across the divide as well
  const onArrow = (e) => {
    const dir = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]
    const from = e.target.closest?.('[data-socket]')
    if (!dir || !from || e.altKey || e.ctrlKey || e.metaKey) return
    const mid = (el) => {
      const r = el.querySelector('[data-hole]').getBoundingClientRect()
      return [r.left + r.width / 2, r.top + r.height / 2]
    }
    const [x, y] = mid(from)
    let best = null
    let least = Infinity
    for (const el of root.current.querySelectorAll('[data-socket]')) {
      const [u, v] = mid(el)
      const along = (u - x) * dir[0] + (v - y) * dir[1]
      const off = Math.abs((u - x) * dir[1]) + Math.abs((v - y) * dir[0])
      if (el === from || along < 8) continue
      const d = along + off * 2.5
      if (d < least) [best, least] = [el, d]
    }
    if (!best) return
    e.preventDefault()
    best.focus()
  }

  const say = touched ? spoken(m, call) : ''

  const state = (id) => ({ lit: lit.has(id), blink: blink.has(id), plugged: Boolean(usedBy(st, id)) })
  const vars = { '--board': color.board, '--brass': color.brass, '--lamp': color.lamp, '--one': color.cordOne, '--two': color.cordTwo, '--label': color.label }
  const size = Array.from(m.name).length
  // the clipped card shows two lines; a longer sentence is given in full on the unfolded one
  const cut = Array.from(m.lead).length > 90
  const more = cut || m.rest.length + m.back.length > 0
  const tab = shown ? (shown.pair % 2 ? 'two' : 'one') : ''
  const halves = [m.left, m.right].filter((h) => h.length)

  return (
    <div
      ref={root}
      className={`${s.board} ${fonts}`}
      style={vars}
      dir={m.rtl ? 'rtl' : 'ltr'}
      data-halves={halves.length}
      data-few={halves.length === 1 && m.left.every((b) => b.groups.every((g) => g.items.length < 5)) ? '' : undefined}
      data-story={shown ? '' : undefined}
      data-sheet={sheet}
      onKeyDown={onArrow}
    >
      <noscript dangerouslySetInnerHTML={{ __html: `<style>${PLAIN}</style>` }} />

      <header className={s.head}>
        <div className={s.plate} data-card={m.lead || m.label || m.where || more ? '' : undefined} data-size={size > 26 ? 'long' : size > 17 ? 'mid' : 'short'}>
          <h1>{m.name}</h1>
        </div>
        {(m.lead || m.label || m.where || more) && (
          <div className={s.operator} data-turned={turned ? '' : undefined}>
            {(m.label || m.where) && <p className={s.post}>{[m.label, m.where].filter(Boolean).join(' · ')}</p>}
            {m.lead && <p className={s.lead}>{m.lead}</p>}
            {more && (
              <button type="button" className={s.turn} aria-expanded={turned} onClick={() => setTurned((v) => !v)}>
                {turned ? 'Fold the card' : 'Read the whole card'}
              </button>
            )}
            {turned && (
              <div className={s.back}>
                {[...(cut ? [m.lead] : []), ...m.rest].map((t, i) => (
                  <p key={i}>{t}</p>
                ))}
                {m.back.map(([title, text]) => (
                  <div key={title}>
                    <h2>{title}</h2>
                    <p>{text}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
        <p className={s.how}>
          {m.pairable ? 'Press a skill, then a piece of work. Lamps blink where there is a line.' : halves.length ? 'Press a socket, or carry a plug to it, and read its story below.' : ''}
        </p>
        <div className={s.tools}>
          <button type="button" onClick={() => paper.current?.showModal()}>
            Directory
          </button>
          <button type="button" aria-pressed={sound} onClick={() => setSound((v) => !v)}>
            {sound ? 'Sound on' : 'Sound off'}
          </button>
        </div>
      </header>

      <main className={s.halves}>
        {halves.map((banks, i) => (
          <div key={i} className={s.half} data-half={i ? 'right' : 'left'} data-scroll="">
            {banks.map((b) => (
              <Bank key={b.id} bank={b} state={state} onPress={onPress} />
            ))}
          </div>
        ))}
      </main>

      <div className={s.shelf} aria-hidden="true" />

      {halves.length > 0 && (
        <section className={s.story} data-tab={tab} aria-label="Story card">
          <button type="button" className={s.fold} aria-expanded={sheet === 'open'} onClick={() => setSheet((v) => (v === 'open' ? 'peek' : 'open'))}>
            {sheet === 'open' ? 'Fold' : 'Read'}
          </button>
          <div className={s.words} key={shown ? `${shown.a}|${shown.b}|${read}` : 'idle'}>
            <Story m={m} call={shown} read={read} onRead={setRead} onPick={onPick} />
          </div>
        </section>
      )}

      <div className={s.rack} aria-hidden="true">
        {Array.from({ length: PAIRS }, (_, k) => (
          <span key={k} className={s.pair}>
            <i data-rest={`${k}-0`} />
            <i data-rest={`${k}-1`} />
          </span>
        ))}
      </div>

      {m.outside.length > 0 && (
        <nav className={s.lines} aria-label="Contact" data-scroll="">
          <h2 className={s.bankTitle}>Outside lines</h2>
          <ul className={s.row} style={{ '--n': Math.min(m.outside.length, 4) }}>
            {m.outside.map((x) => (
              <li key={x.id}>
                <Socket x={x} state={state(x.id)} onPress={onPress} />
              </li>
            ))}
          </ul>
        </nav>
      )}

      <canvas ref={canvas} className={s.cords} aria-hidden="true" />
      {Array.from({ length: PAIRS * 2 }, (_, i) => (
        <span key={i} className={s.handle} data-handle={`${i >> 1}-${i % 2}`} aria-hidden="true" />
      ))}

      <p className={s.sr} role="status">
        {say}
      </p>

      <dialog ref={paper} className={s.paper} aria-label="Directory" onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}>
        <div className={s.paperHead}>
          <h2>Directory</h2>
          <button type="button" onClick={() => paper.current?.close()}>
            Close
          </button>
        </div>
        <div className={s.paperBody}>
          <Paper m={m} />
        </div>
      </dialog>
    </div>
  )
}
