import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { fonts } from './fonts'
import { isRtl, lie, pile } from './tickets'
import { Stub, Ticket } from './Ticket'
import s from './ticket-stubs.module.css'

const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i
const COLORS = ['table', 'cream', 'blue', 'orange', 'green', 'ink']
const HOLES = 55 // how long each of the three steps of a tear holds
const DEEP = 7 // tickets further down than this are covered by the ones above

const wait = (ms) => new Promise((r) => setTimeout(r, ms))
const still = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches
const upright = () => window.matchMedia('(max-width: 599px)').matches
// before the first paint in the browser; the build has no layout to run it in
const useBeforePaint = typeof window === 'undefined' ? useEffect : useLayoutEffect

// The stub hangs on at its first hole and swings out from there.
const tearing = (step, rtl) => {
  const turn = [0, 3, 7, 13][step]
  const gap = [0, 2, 6, 14][step]
  if (!step) return ''
  return upright() ? `translateY(${gap}px) rotate(${turn / 3}deg)` : `translateX(${rtl ? -gap : gap}px) rotate(${rtl ? turn : -turn}deg)`
}

export default function TicketStubs({ resume, settings }) {
  const { tickets, w } = useMemo(() => pile(resume, settings), [resume, settings])
  const rtl = isRtl(resume.basics.name) || isRtl(resume.basics.summary)
  const last = tickets.length - 1

  const [live, setLive] = useState(false) // a flat list until scripts run, a pile after
  const [slap, setSlap] = useState(false) // the opening is playing
  const [at, setAt] = useState(0) // which ticket is on top of the unseen pile
  const [crossed, setCrossed] = useState(-1) // the ticket on its way across passes over both piles
  const [torn, setTorn] = useState([]) // ids, in the order they were torn
  const [turned, setTurned] = useState(false) // whether the top ticket shows its back
  const [flying, setFlying] = useState(null) // the stub on its way to the row
  const [said, setSaid] = useState('')

  const root = useRef(null)
  const items = useRef([])
  const row = useRef(null)
  const busy = useRef(false)
  const now = useRef({})
  now.current = { at, torn, turned }

  useBeforePaint(() => {
    setLive(true)
    const before = document.body.style.background
    document.body.style.background = getComputedStyle(root.current).getPropertyValue('--table')
    let t
    if (settings?.opening !== false && !still()) {
      setSlap(true)
      t = setTimeout(() => setSlap(false), 1300)
    }
    return () => {
      clearTimeout(t)
      document.body.style.background = before
    }
  }, [settings])

  const say = useCallback((i, more) => setSaid(`${i + 1} / ${tickets.length}. ${tickets[i].label}: ${tickets[i].head}${more ? `. ${more}` : ''}`), [tickets])

  useEffect(() => {
    if (crossed < 0) return
    const t = setTimeout(() => setCrossed(-1), 200)
    return () => clearTimeout(t)
  }, [crossed, at])

  // ---- moving through the pile ----

  const go = useCallback(
    (to) => {
      const { at: from, torn: off } = now.current
      if (busy.current || to < 0 || to > last || to === from) return
      setSlap(false)
      setCrossed(to > from ? to - 1 : to)
      setAt(to)
      // a ticket reached through its stub, or passed again, lies face up like the rest
      setTurned(false)
      items.current[to]?.querySelectorAll('[data-scroll]').forEach((el) => (el.scrollTop = 0))
      say(to, off.includes(tickets[to].id) ? w.turn : '')
    },
    [last, say, tickets, w]
  )

  // the last ticket stays where it is: it gives a little and stops
  const refuse = useCallback(
    (i) => {
      if (still()) return
      const x = rtl ? 14 : -14
      items.current[i]?.animate([{ translate: '0 0' }, { translate: `${x}px 0` }, { translate: '0 0' }], { duration: 130, easing: 'linear' })
    },
    [rtl]
  )
  const forward = useCallback(() => (now.current.at === last ? refuse(last) : go(now.current.at + 1)), [go, last, refuse])
  const backward = useCallback(() => go(now.current.at - 1), [go])

  // From a stub in the row: its ticket comes back to the top, story side up.
  const recall = (i) => {
    if (busy.current) return
    go(i)
    setTurned(true)
  }

  // ---- tearing ----

  const tear = useCallback(
    async (from = 0) => {
      const { at: i, torn: off } = now.current
      const t = tickets[i]
      if (busy.current) return
      if (off.includes(t.id)) return setTurned((b) => !b)
      busy.current = true
      setSlap(false)
      const stub = items.current[i]?.querySelector('[data-stub]')
      const calm = still()
      if (stub && !calm) {
        for (let step = Math.max(1, from); step <= 3; step++) {
          stub.style.transform = tearing(step, rtl)
          await wait(HOLES)
        }
      }
      if (!root.current) return
      flushSync(() => {
        setTorn((l) => [...l, t.id])
        setFlying(t.id)
        setTurned(true)
      })
      const place = row.current?.querySelector(`[data-for="${t.id}"]`)
      if (row.current) row.current.scrollLeft = rtl ? -row.current.scrollWidth : row.current.scrollWidth
      if (stub && place && !calm) {
        // straight to its place in the row, allowing for the angle the ticket lies at
        const a = stub.getBoundingClientRect()
        const z = place.getBoundingClientRect()
        const m = new DOMMatrix(getComputedStyle(items.current[i]).transform)
        const tilt = Math.atan2(m.b, m.a)
        const dx = z.left + z.width / 2 - a.left - a.width / 2
        const dy = z.top + z.height / 2 - a.top - a.height / 2
        const x = dx * Math.cos(-tilt) - dy * Math.sin(-tilt)
        const y = dx * Math.sin(-tilt) + dy * Math.cos(-tilt)
        const start = stub.style.transform
        await stub
          .animate([{ transform: start }, { transform: `translate(${x}px, ${y}px) ${start} scale(${z.width / stub.offsetWidth})` }], { duration: 170, easing: 'linear' })
          .finished.catch(() => {})
      }
      if (stub) stub.style.transform = ''
      if (root.current) flushSync(() => setFlying(null))
      busy.current = false
      say(i, w.turn)
    },
    [rtl, say, tickets, w]
  )

  // ---- keyboard ----

  useEffect(() => {
    const onKey = (e) => {
      if (e.altKey || e.ctrlKey || e.metaKey || e.defaultPrevented) return
      const on = e.target.closest?.('a, button, input, textarea, select')
      const k = e.key
      if (k === (rtl ? 'ArrowLeft' : 'ArrowRight')) forward()
      else if (k === (rtl ? 'ArrowRight' : 'ArrowLeft')) backward()
      else if (k === 'Home') go(0)
      else if (k === 'End') go(last)
      else if (k === 't' || k === 'T' || (k === 'Enter' && !on)) {
        if (!e.repeat) tear()
      } else if (k === 'ArrowDown' || k === 'ArrowUp') {
        const side = now.current.turned ? `.${s.reverse}` : `.${s.front}`
        const el = items.current[now.current.at]?.querySelector(`${side} [data-scroll]`)
        if (!el || el.scrollHeight <= el.clientHeight) return
        el.scrollTop += k === 'ArrowDown' ? 48 : -48
      } else return
      e.preventDefault()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [backward, forward, go, last, rtl, tear])

  // ---- mouse and touch ----

  // Starting on the stub or along the holes and pulling away from the ticket tears; anything sideways swipes.
  const pull = useRef(null)
  const onDown = (e) => {
    if (!live || busy.current || (e.pointerType === 'mouse' && e.button !== 0)) return
    const li = e.target.closest('[data-i]')
    if (!li) return
    const i = Number(li.dataset.i)
    const top = i === at
    const stub = top ? li.querySelector('[data-stub]') : null
    const box = stub?.getBoundingClientRect()
    const reach = 22 // either side of the holes
    const on =
      box?.width > 0 &&
      (upright() ? e.clientY > box.top - reach : rtl ? e.clientX < box.right + reach : e.clientX > box.left - reach)
    pull.current = { id: e.pointerId, i, top, stub, on, x: e.clientX, y: e.clientY, t: e.timeStamp, mode: '', step: 0 }
  }
  const onMove = (e) => {
    const p = pull.current
    if (!p || p.id !== e.pointerId || p.mode === 'done') return
    const dx = e.clientX - p.x
    const dy = e.clientY - p.y
    const out = rtl ? -dx : dx // away from the ticket when lying down
    if (!p.mode) {
      if (Math.hypot(dx, dy) < 7) return
      if (p.on && (upright() ? Math.abs(dy) > Math.abs(dx) : out > 0 || Math.abs(dy) > Math.abs(dx))) p.mode = 'tear'
      else if (Math.abs(dx) > Math.abs(dy)) p.mode = 'swipe'
      else return
      e.currentTarget.setPointerCapture(e.pointerId)
      setSlap(false)
    }
    if (p.mode === 'tear') {
      const d = Math.hypot(dx, dy)
      const step = d > 54 ? 3 : d > 32 ? 2 : 1
      if (step === p.step) return
      p.step = step
      if (step === 3) {
        p.mode = 'done'
        tear(3)
      } else p.stub.style.transform = tearing(step, rtl)
    } else {
      const li = items.current[p.i]
      // a seen ticket only comes back, and the first and last have nowhere to go one way
      const ahead = rtl ? dx : -dx
      const free = p.top ? (ahead > 0 ? p.i < last : p.i > 0) : ahead < 0
      p.dx = dx
      if (p.top && ahead < 0 && p.i > 0) {
        // pulling the top ticket the other way brings the last seen one back over it
        const seen = items.current[p.i - 1]
        li.style.setProperty('--drag', '0px')
        seen.style.setProperty('--drag', `${dx}px`)
        seen.dataset.drag = ''
        p.other = seen
      } else {
        li.style.setProperty('--drag', `${free ? dx : dx * 0.16}px`)
        li.dataset.drag = ''
      }
    }
  }
  const letGo = (p) => {
    for (const el of [items.current[p.i], p.other]) {
      if (!el) continue
      delete el.dataset.drag
      el.style.removeProperty('--drag')
    }
    if (p.stub && p.mode === 'tear') p.stub.style.transform = ''
  }
  const onUp = (e) => {
    const p = pull.current
    pull.current = null
    if (!p || p.id !== e.pointerId || p.mode === 'done') return
    letGo(p)
    if (p.mode === 'swipe') {
      const ahead = rtl ? p.dx : -p.dx
      const speed = Math.abs(p.dx) / Math.max(1, e.timeStamp - p.t)
      if (Math.abs(p.dx) < 60 && speed < 0.45) return
      if (p.top && ahead > 0) forward()
      else if (ahead < 0) backward()
      return
    }
    if (p.mode || e.type === 'pointercancel') return
    // a plain click: the stub tears, the pile moves on, the seen pile gives one back
    if (e.target.closest('a, button') || String(window.getSelection()) || Math.hypot(e.clientX - p.x, e.clientY - p.y) > 7) return
    if (p.stub && e.target.closest('[data-stub]')) tear()
    else if (p.i >= at) forward()
    else backward()
  }

  // ---- drawing ----

  const style = {}
  for (const k of COLORS) if (HEX.test(settings?.colors?.[k] || '')) style[`--${k}`] = settings.colors[k]
  const off = torn.includes(tickets[at].id)

  return (
    <div
      ref={root}
      className={`${s.root} ${fonts}`}
      style={style}
      data-live={live || undefined}
      data-slap={slap || undefined}
      data-first={at === 0 || undefined}
      data-rtl={rtl || undefined}
      dir={rtl ? 'rtl' : undefined}
    >
      <main className={s.table}>
        <ol className={s.pile} role="list" onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp} onDragStart={(e) => e.preventDefault()}>
          {tickets.map((t, i) => {
            const top = i === at
            const gone = torn.includes(t.id)
            const deep = i > at + DEEP || i < at - DEEP
            return (
              <li
                key={t.id}
                ref={(el) => {
                  items.current[i] = el
                }}
                className={s.ticket}
                style={{ ...lie(i), '--i': i, '--z': i === crossed ? 3000 : i >= at ? 2000 - i : 1000 + i }}
                data-i={i}
                data-kind={t.kind}
                data-variant={t.nth % 3}
                data-wear={['fade', 'punch', 'crease'][i % 3]}
                data-seen={i < at || undefined}
                data-top={top || undefined}
                data-next={(live && i === at - 1) || undefined}
                data-deep={deep || undefined}
                data-torn={gone || undefined}
                data-flying={flying === t.id || undefined}
                data-turned={(top && turned) || undefined}
              >
                <article className={s.card} aria-label={`${t.label} ${w.number} ${t.no}`}>
                  <Ticket t={t} w={w} top={top} turned={turned} go={live ? go : null} />
                  <div className={s.stub} data-stub aria-hidden="true">
                    <div className={s.paper}>
                      <Stub t={t} w={w} />
                    </div>
                    <span className={s.tearHere}>{w.tearHere}</span>
                  </div>
                </article>
              </li>
            )
          })}
        </ol>
      </main>

      <div className={s.controls} hidden={!live}>
        <button type="button" onClick={backward} disabled={at === 0} aria-keyshortcuts={rtl ? 'ArrowRight' : 'ArrowLeft'}>
          <kbd aria-hidden="true">{rtl ? '→' : '←'}</kbd>
          <span>{w.back}</span>
        </button>
        <button type="button" className={s.main} onClick={() => tear()} aria-keyshortcuts="T">
          <kbd aria-hidden="true">T</kbd>
          <span>{off ? w.turn : w.tear}</span>
        </button>
        <button type="button" onClick={() => (at === last ? go(0) : forward())} aria-keyshortcuts={rtl ? 'ArrowLeft' : 'ArrowRight'}>
          <span>{at === last ? w.again : w.forward}</span>
          <kbd aria-hidden="true">{at === last ? '↺' : rtl ? '←' : '→'}</kbd>
        </button>
        <p className={s.count2} aria-hidden="true">
          {at + 1} / {tickets.length}
        </p>
      </div>

      <div className={s.rail} hidden={!live}>
        {torn.length === 0 && <p>{w.stubs}</p>}
        <ul ref={row} role="list" className={s.row}>
          {torn.map((id) => {
            const i = tickets.findIndex((t) => t.id === id)
            const t = tickets[i]
            return (
              <li key={id} data-for={id} data-coming={flying === id || undefined} style={{ '--lean': `${((i * 37) % 9) - 4}deg` }}>
                <button type="button" onClick={() => recall(i)} aria-label={`${t.label}: ${t.head}`} aria-current={i === at || undefined}>
                  <span className={s.mini} data-kind={t.kind} data-variant={t.nth % 3} aria-hidden="true">
                    <Stub t={t} w={w} />
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
        <i className={s.lip} />
      </div>

      <p className={s.sr} role="status">
        {said}
      </p>
    </div>
  )
}
