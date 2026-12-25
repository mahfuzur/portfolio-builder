import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { fontVars } from './fonts'
import { STAMPED, build, seeded } from './model'
import { Inks, Rosette, wavyPaper } from './Stamps'
import { HandStamp, InkPad, Pen } from './Desk'
import { Endorsement, KINDS } from './Pages'
import s from './passport.module.css'

const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i
const COLORS = ['cover', 'foil', 'page', 'blue', 'red', 'ink', 'desk']
const TURN = 760 // milliseconds for a whole leaf
const KEEP = 40 // visitor stamps remembered
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

const useIsoLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect
const left = (i) => i - (i % 2) // the first page of the spread that page i is on
const clamp = (v, a, b) => Math.min(b, Math.max(a, v))
const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

// how the booklet lies: two pages side by side, two pages one above the other, or one page
const WIDE = '(min-width: 960px)'
const STACK = '(min-width: 700px) and (max-width: 959.98px)'
function useLie() {
  const [lie, setLie] = useState(null)
  useEffect(() => {
    const wide = window.matchMedia(WIDE)
    const stack = window.matchMedia(STACK)
    const read = () => setLie(wide.matches ? 'spread' : stack.matches ? 'stack' : 'single')
    read()
    wide.addEventListener('change', read)
    stack.addEventListener('change', read)
    return () => {
      wide.removeEventListener('change', read)
      stack.removeEventListener('change', read)
    }
  }, [])
  return lie
}

// The visitor's own stamps, kept in this browser under the holder's name.
function useVisits(model) {
  const key = `passport-stamps:${model.name}`
  const [list, setList] = useState([])
  const area = useRef(null)
  const tool = useRef(null)
  const timers = useRef([])

  useEffect(() => {
    try {
      const saved = JSON.parse(window.localStorage.getItem(key) || '[]')
      if (Array.isArray(saved))
        setList(
          saved
            .filter((v) => v && Number.isFinite(v.x) && Number.isFinite(v.y) && typeof v.date === 'string')
            .map((v) => ({ ...v, fresh: false }))
        )
    } catch {
      // storage is off or unreadable: the page simply starts clear
    }
    const waiting = timers.current
    return () => waiting.forEach(clearTimeout)
  }, [key])

  const save = (next) => {
    try {
      if (next.length) window.localStorage.setItem(key, JSON.stringify(next.map(({ fresh, ...v }) => v)))
      else window.localStorage.removeItem(key)
    } catch {
      // nothing to do: the stamp still shows until the page is closed
    }
  }

  const hold = (e) => {
    const box = area.current.getBoundingClientRect()
    return [clamp((e.clientX - box.left) / box.width, 0, 1), clamp((e.clientY - box.top) / box.height, 0, 1)]
  }
  const put = (x, y) => {
    const t = tool.current
    t.style.left = `${x * 100}%`
    t.style.top = `${y * 100}%`
  }

  const down = (rawX, rawY) => {
    const box = area.current
    // the whole impression stays on the paper
    const mx = Math.min(0.5, 94 / box.offsetWidth)
    const my = Math.min(0.5, 64 / box.offsetHeight)
    const x = clamp(rawX, mx, 1 - mx)
    const y = clamp(rawY, my, 1 - my)
    const now = new Date()
    const r = seeded(`${now.getTime()}`)
    r()
    const mark = {
      id: now.getTime().toString(36),
      x: +x.toFixed(4),
      y: +y.toFixed(4),
      date: `${now.getDate()} ${MONTHS[now.getMonth()]} ${now.getFullYear()}`,
      tilt: +(r() * 18 - 9).toFixed(1),
      ink: ['blue', 'red', 'black'][Math.floor(r() * 3)],
      shape: r() < 0.6 ? 'box' : 'cut',
      rough: Math.floor(r() * 3),
      hit: Math.floor(r() * 360),
      fresh: true,
    }
    const add = () =>
      setList((before) => {
        const next = [...before.map((v) => ({ ...v, fresh: false })), mark].slice(-KEEP)
        save(next)
        return next
      })
    if (calm()) return add()
    const t = tool.current
    put(x, y)
    t.dataset.down = '1'
    timers.current.push(
      setTimeout(add, 150),
      setTimeout(() => {
        delete t.dataset.down
      }, 420)
    )
  }

  return {
    list,
    area,
    tool,
    press: (e) => down(...hold(e)),
    move: (e) => {
      if (e.pointerType !== 'mouse' || tool.current.dataset.down) return
      put(...hold(e))
      tool.current.dataset.held = '1'
    },
    leave: () => {
      delete tool.current.dataset.held
    },
    // from the keyboard, or the pad on the desk: the clearest spot on the page
    pressAnywhere: () => {
      const r = seeded(`${Date.now()} spot`)
      r()
      const spots = Array.from({ length: 24 }, () => [0.2 + r() * 0.6, 0.12 + r() * 0.76])
      const clear = ([x, y]) => Math.min(9, ...list.map((v) => Math.hypot(v.x - x, v.y - y)))
      down(...spots.reduce((a, b) => (clear(b) > clear(a) ? b : a)))
    },
    clear: () => {
      setList([])
      save([])
    },
  }
}

export default function PassportStamps({ resume, settings }) {
  const model = useMemo(() => build(resume, settings), [resume, settings])
  const { pages } = model
  const last = pages.length - 1
  const lie = useLie()
  const visits = useVisits(model)
  const [cur, setCur] = useState(1) // the identity page, on its own or as half of the first spread
  const [turn, setTurn] = useState(null) // { from, to, t, by }
  const [inked, setInked] = useState({}) // pages whose stamps have landed, or are landing
  const [note, setNote] = useState(null)
  const rootRef = useRef(null)
  const bookRef = useRef(null)
  const pageRefs = useRef([])
  const frame = useRef(0)
  const drag = useRef(null)
  const landOn = useRef(null)

  const single = lie === 'single'
  const dir = model.rtl ? -1 : 1
  const showing = useCallback((i) => (single ? i === cur : left(i) === left(cur)), [single, cur])

  // ---- turning. A leaf is two real pages back to back; t says how far over it is.
  const setT = useCallback(
    (t) => {
      const { from, to } = turn
      const els = pageRefs.current
      const lower = single ? Math.min(from, to) : left(Math.min(from, to))
      const upper = single ? Math.max(from, to) : left(Math.max(from, to))
      const bend = Math.sin(Math.PI * t)
      const front = els[single ? lower : lower + 1]
      const back = single ? null : els[upper]
      if (single) {
        front.style.transform = `rotateY(${-dir * 104 * t}deg) skewY(${-dir * 3 * bend}deg)`
        front.style.visibility = t > 0.97 ? 'hidden' : 'visible'
      } else if (lie === 'stack') {
        front.style.transform = `rotateX(${180 * t}deg) skewX(${-3 * bend * (t < 0.5 ? 1 : 0)}deg)`
        back.style.transform = `rotateX(${-180 * (1 - t)}deg) skewX(${3 * bend * (t < 0.5 ? 0 : 1)}deg)`
      } else {
        front.style.transform = `rotateY(${-dir * 180 * t}deg) skewY(${-dir * 3.4 * bend}deg)`
        back.style.transform = `rotateY(${dir * 180 * (1 - t)}deg) skewY(${dir * 3.4 * bend}deg)`
      }
      if (back) {
        front.style.visibility = t < 0.5 ? 'visible' : 'hidden'
        back.style.visibility = t < 0.5 ? 'hidden' : 'visible'
      }
      bookRef.current.style.setProperty('--bend', bend.toFixed(3))
    },
    [turn, single, lie, dir]
  )

  const settle = useCallback(
    (from, target, speed = 1) => {
      cancelAnimationFrame(frame.current)
      const long = Math.max(160, (TURN * Math.abs(target - from)) / speed)
      let start = 0
      const step = (now) => {
        start ||= now
        const k = Math.min(1, (now - start) / long)
        const e = speed > 1 ? 1 - (1 - k) ** 3 : k < 0.5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2
        setT(from + (target - from) * e)
        if (k < 1) return (frame.current = requestAnimationFrame(step))
        const forward = turn.to > turn.from
        if ((target === 1) === forward) setCur(turn.to)
        setTurn(null)
      }
      frame.current = requestAnimationFrame(step)
    },
    [setT, turn]
  )

  // where a turn starts, and its own way there unless a hand is holding the leaf
  useIsoLayoutEffect(() => {
    if (!turn) {
      pageRefs.current.forEach((el) => {
        if (el) el.style.transform = el.style.visibility = ''
      })
      bookRef.current?.style.removeProperty('--bend')
      return
    }
    const start = turn.to > turn.from ? 0 : 1
    setT(start)
    if (turn.by === 'hand') return
    settle(start, 1 - start)
    return () => cancelAnimationFrame(frame.current)
  }, [turn]) // eslint-disable-line react-hooks/exhaustive-deps

  const go = useCallback(
    (to, focus, by) => {
      if (!lie || turn || to < 0 || to > last) return
      if (single ? to === cur : left(to) === left(cur)) return
      if (focus) landOn.current = to
      setNote(null)
      if (calm()) setCur(to)
      else setTurn({ from: cur, to, by })
    },
    [lie, turn, last, single, cur]
  )
  const nextOf = single ? cur + 1 : left(cur) + 2
  const prevOf = single ? cur - 1 : left(cur) - 2
  const step = useCallback((n, by) => go(n > 0 ? nextOf : prevOf === 0 && !single ? 1 : prevOf, false, by), [go, nextOf, prevOf, single])

  // after a turn asked for from inside a page, reading goes on at the new page's heading
  useEffect(() => {
    if (landOn.current !== cur || turn) return
    landOn.current = null
    pageRefs.current[cur]?.querySelector('h2')?.focus({ preventScroll: true })
  }, [cur, turn])

  // ---- stamps land the first time their page is open, and are dry from then on
  useEffect(() => {
    if (!lie || turn) return
    const arrived = pages.flatMap((p, i) => (STAMPED.includes(p.kind) && showing(i) && !inked[i] ? [i] : []))
    if (arrived.length) setInked((b) => ({ ...b, ...Object.fromEntries(arrived.map((i) => [i, true])) }))
  }, [lie, turn, pages, showing, inked])

  // ---- keys
  useEffect(() => {
    const onKey = (e) => {
      if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return
      if (e.key === 'Escape') return setNote(null)
      const n = { ArrowRight: dir, ArrowLeft: -dir, PageDown: 1, PageUp: -1, ...(lie === 'stack' && { ArrowDown: 1, ArrowUp: -1 }) }[e.key]
      if (!n) return
      e.preventDefault()
      step(n)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [step, dir, lie])

  useEffect(() => {
    const before = document.body.style.background
    document.body.style.background = getComputedStyle(rootRef.current).getPropertyValue('--desk')
    return () => {
      document.body.style.background = before
    }
  }, [settings])

  // ---- hands on the paper: drag a corner, or swipe a page
  const amount = (e) => {
    const d = drag.current
    const box = bookRef.current.getBoundingClientRect()
    if (single) {
      const moved = (dir * (d.x - e.clientX)) / (box.width * 0.9)
      return d.way > 0 ? clamp(moved, 0, 1) : clamp(1 + moved, 0, 1)
    }
    // the corner stays under the finger: the angle whose cosine is its distance from the spine
    const c = lie === 'stack' ? ((e.clientY - box.top) / box.height) * 2 - 1 : dir * (((e.clientX - box.left) / box.width) * 2 - 1)
    return Math.acos(clamp(c, -1, 1)) / Math.PI
  }
  const onDown = (e) => {
    if (turn || !lie || (e.pointerType === 'mouse' && e.button)) return
    const corner = e.target.closest('[data-corner]')
    if (!corner && e.pointerType === 'mouse') return
    drag.current = { x: e.clientX, y: e.clientY, corner: corner ? +corner.dataset.corner : 0, id: e.pointerId, at: e.timeStamp }
  }
  const onMove = (e) => {
    const d = drag.current
    if (!d || d.id !== e.pointerId) return
    const dx = e.clientX - d.x
    const dy = e.clientY - d.y
    if (!d.way) {
      if (Math.hypot(dx, dy) < 9) return
      const across = Math.abs(dx) > Math.abs(dy) * 1.2
      const way = d.corner && !single ? d.corner : across ? (dx * dir < 0 ? 1 : -1) : 0
      if (!way || (way > 0 ? nextOf > last : prevOf < 0)) return (drag.current = null)
      d.way = way
      d.moved = true
      d.live = (single || d.corner) && !calm()
      bookRef.current.setPointerCapture?.(e.pointerId)
      if (d.live) step(way, 'hand')
      return
    }
    if (d.live && turn?.by === 'hand') {
      d.t = amount(e)
      setT(d.t)
    }
  }
  const onUp = (e) => {
    const d = drag.current
    drag.current = null
    if (!d?.moved) return
    // the click that ends a drag is not a press on whatever lies under it
    const swallow = (c) => {
      c.stopPropagation()
      c.preventDefault()
    }
    window.addEventListener('click', swallow, { capture: true, once: true })
    setTimeout(() => window.removeEventListener('click', swallow, { capture: true }), 60)
    if (!d.live) return step(d.way)
    if (turn?.by !== 'hand') return
    const t = d.t ?? (d.way > 0 ? 0 : 1)
    const flick = e.type === 'pointerup' && e.timeStamp - d.at < 260
    const over = d.way > 0 ? t > 0.36 || (flick && t > 0.04) : t < 0.64 || (flick && t < 0.96)
    settle(t, over === d.way > 0 ? 1 : 0, 1.6)
  }

  // ---- endorsements
  const read = (id, n, from) => {
    if (note?.id === id) return setNote(null)
    const facing = from % 2 ? from - 1 : from + 1
    setNote({ ...n, id, card: 0, on: pages[facing]?.clear ? facing : from })
  }
  const over = () => setNote((n) => ({ ...n, card: (n.card + 1) % n.cards.length }))
  const close = () => setNote(null)
  const book = { note, read, go, visits }

  // on a phone the booklet moves up, so the strip never covers the stamp it belongs to
  const strip = useRef(null)
  const lift = single && note ? note.id : ''
  useEffect(() => {
    const el = rootRef.current
    if (!lift) return
    const from = bookRef.current.querySelector('[aria-expanded="true"]')
    if (from) el.style.setProperty('--lift', `${Math.min(0, strip.current.offsetTop - from.getBoundingClientRect().bottom - 14)}px`)
    return () => el.style.removeProperty('--lift')
  }, [lift])

  // ---- paper and ink
  const vars = useMemo(() => {
    const out = {}
    for (const k of COLORS) if (HEX.test(settings?.colors?.[k] || '')) out[`--${k}`] = settings.colors[k]
    out['--waves'] = wavyPaper(model.seed, out['--cover'] || '#1f3b33')
    return out
  }, [settings, model])

  const a = single ? cur : left(cur)
  const shown = single ? [pages[cur]] : [pages[a], pages[a + 1]]
  const numbers = single ? `Page ${cur + 1}` : `Pages ${a + 1} and ${a + 2}`
  const titles = [...new Set(shown.map((p) => p.title))].join(', ')
  const onVisits = shown.some((p) => p.kind === 'visits')
  const lastVisits = pages.findIndex((p) => p.kind === 'visits')
  const role = (i) => {
    if (!turn) return undefined
    const [lo, hi] = [Math.min(turn.from, turn.to), Math.max(turn.from, turn.to)]
    if (single) return i === lo ? 'leaf' : i === hi ? 'under' : undefined
    if (i === left(lo) + 1 || i === left(hi)) return 'leaf'
    if (i === left(lo) || i === left(hi) + 1) return 'under'
  }

  return (
    <div ref={rootRef} className={`${s.root} ${fontVars}`} dir={model.rtl ? 'rtl' : 'ltr'} style={vars} data-live={lie || undefined} data-rtl={model.rtl || undefined} data-visiting={onVisits || undefined}>
      <Inks />
      {/* with scripts off, and on paper, every page follows the last */}
      <noscript>
        <style>{UNBOUND}</style>
      </noscript>
      <style media="print">{UNBOUND}</style>

      <div className={s.lamp} aria-hidden="true" data-ps-desk="" />
      <div className={s.penSpot} aria-hidden="true" data-ps-desk="">
        <Pen />
      </div>

      <main className={s.stage}>
        <div className={s.binding} data-ps-binding="" style={{ '--under': clamp(last - a, 0, 12), '--over': clamp(a, 0, 12) }}>
          <div
            ref={bookRef}
            className={s.book}
            data-ps-book=""
            onPointerDown={onDown}
            onPointerMove={onMove}
            onPointerUp={onUp}
            onPointerCancel={onUp}
          >
            {pages.map((p, i) => {
              const Kind = KINDS[p.kind]
              const stamped = STAMPED.includes(p.kind)
              const facing = pages[i % 2 ? i - 1 : i + 1]
              const before = i % 2 && STAMPED.includes(facing?.kind) ? impressions(facing) : 0
              const here = note && !single && note.on === i
              return (
                <section
                  key={i}
                  ref={(el) => {
                    pageRefs.current[i] = el
                  }}
                  className={s.page}
                  aria-labelledby={`ps-page-${i}`}
                  data-ps-page=""
                  data-kind={p.kind}
                  data-side={i % 2 ? 'end' : 'start'}
                  data-pair={left(i) === left(cur) || undefined}
                  data-cur={i === cur || undefined}
                  data-role={role(i)}
                  data-inked={inked[i] || undefined}
                  data-lead={(stamped && (p.first ? 'own' : facing?.first && 'facing')) || undefined}
                  data-zone={p.clear || undefined}
                  style={stamped ? { '--count': impressions(p), '--before': before } : undefined}
                >
                  <div className={s.sheet} data-ps-sheet="">
                    {p.kind !== 'cover' && <Rosette seed={`${model.seed} ${i}`} id={`ps-mark-${i}`} className={s.watermark} copies={3} />}
                    <header className={s.top}>
                      <h2 id={`ps-page-${i}`} tabIndex={-1}>
                        {p.title}
                      </h2>
                      <span className={s.no} aria-hidden="true">
                        {p.no}
                      </span>
                    </header>
                    {Kind && (
                      <div className={s.body} data-ps-body="">
                        <Kind page={p} model={model} book={book} />
                      </div>
                    )}
                    {p.clear && (
                      <div className={s.zone} data-lined={stamped || p.kind === 'clear' || undefined} data-ps-zone="" aria-live="polite">
                        {here ? (
                          <Endorsement note={note} over={over} close={close} />
                        ) : (
                          p.first && !note && (
                            <p className={s.hint}>
                              <bdi dir="ltr">Press any stamp to read the endorsement that goes with it.</bdi>
                            </p>
                          )
                        )}
                      </div>
                    )}
                    <span className={s.shade} aria-hidden="true" data-ps-desk="" />
                  </div>
                </section>
              )
            })}
            <span className={s.spine} aria-hidden="true" data-ps-desk="" />
            <button type="button" className={`${s.corner} ${s.cornerNext}`} data-corner="1" data-ps-desk="" aria-label="Turn to the next page" hidden={nextOf > last} onClick={() => step(1)} />
            <button type="button" className={`${s.corner} ${s.cornerBack}`} data-corner="-1" data-ps-desk="" aria-label="Turn back a page" hidden={prevOf < 0} onClick={() => step(-1)} />
          </div>
        </div>
      </main>

      {lastVisits > 0 && (
        <button type="button" className={s.pad} data-ps-desk="" onClick={() => (onVisits ? visits.pressAnywhere() : go(lastVisits))}>
          <HandStamp className={s.padStamp} />
          <InkPad />
          <span>{onVisits ? 'Stamp the page' : 'Leave a stamp'}</span>
        </button>
      )}

      <nav className={s.bar} aria-label="Pages" data-ps-desk="">
        <button type="button" className={s.flip} onClick={() => step(-1)} disabled={prevOf < 0}>
          Back
        </button>
        <ul className={s.index}>
          <li>
            <button type="button" aria-current={a <= 1 && cur <= 1 ? 'page' : undefined} onClick={() => go(1)}>
              Identity
            </button>
          </li>
          {model.contents.map((c) => (
            <li key={c.nav}>
              <button type="button" aria-current={shown.some((p) => p.nav === c.nav) ? 'page' : undefined} onClick={() => go(c.page)}>
                {c.nav}
              </button>
            </li>
          ))}
        </ul>
        <button type="button" className={s.where} onClick={() => go(0, true)} aria-label={`${numbers} of ${pages.length}. Go to the contents`}>
          <b>{single ? shown[0].title : cur <= 1 ? 'Identity' : titles}</b>
          <span dir="ltr">
            {single ? cur + 1 : `${a + 1}–${a + 2}`} of {pages.length}
          </span>
        </button>
        <button type="button" className={s.flip} onClick={() => step(1)} disabled={nextOf > last}>
          Turn
        </button>
      </nav>

      <p className={s.sr} role="status">
        {lie && `${numbers} of ${pages.length}: ${titles}`}
      </p>

      {single && note && (
        <div ref={strip} className={s.strip} role="region" aria-label="Endorsement" aria-live="polite">
          <Endorsement note={note} over={over} close={close} />
        </div>
      )}
    </div>
  )
}

const impressions = (p) => (p.kind === 'entries' ? p.list.reduce((n, j) => n + (j.current ? 1 : 2), 0) : p.list.length)

// The booklet taken apart: every page under the last, with the endorsements in plain type.
const UNBOUND = `
[data-ps-desk]{display:none!important}
[data-ps-binding],[data-ps-book]{display:block!important;width:auto!important;max-width:760px!important;height:auto!important;margin:0 auto!important;background:none!important;box-shadow:none!important;transform:none!important}
[data-ps-page]{position:relative!important;inset:auto!important;visibility:visible!important;width:auto!important;height:auto!important;margin:0 0 20px!important;break-inside:avoid;transform:none!important}
[data-ps-sheet]{position:relative!important;height:auto!important;min-height:0!important;overflow:hidden!important}
[data-ps-body]{overflow:visible!important}
[data-ps-after]{position:static!important;width:auto!important;height:auto!important;clip-path:none!important;white-space:normal!important;margin:6px 0 14px!important;overflow:visible!important}
[data-ps-zone],[data-ps-live]{display:none!important}
[data-ps-page][data-kind="visits"]{display:none!important}
[data-ps-page] li{height:auto!important}
[data-ps-job]{display:flex!important;flex-wrap:wrap;align-items:flex-start;gap:4px 18px;flex:none!important;max-height:none!important;margin:0 10px 18px}
[data-ps-job]>*{position:static!important;transform:none!important}
[data-ps-job]>h3{flex:0 0 100%;font-weight:700}
[data-ps-job]>div{flex:1 1 200px}
[data-ps-job]>svg{display:none!important}
[data-ps-job] em{position:static!important;display:block}
[data-ps-visas]{display:block!important}
[data-ps-visas]>li{display:block!important;margin-bottom:22px}
[data-ps-visas] button,[data-ps-visas] button span{height:auto!important}
[data-ps-binding]::before,[data-ps-binding]::after{display:none!important}
`
