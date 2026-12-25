import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Card, Printed } from './Card'
import { Line } from './Display'
import { Engine, HOLD } from './engine'
import { Ball, Field, Flipper, Over, Plunger } from './Field'
import { fonts } from './fonts'
import { HowTo, Key } from './Key'
import { GROUPS, model } from './model'
import s from './pinball.module.css'
import { H, layout, MID, W } from './table'

const HEX = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i
const COLORS = ['playfield', 'chrome', 'ball', 'bumper', 'lamp', 'flipper']
const KEYS = { ShiftLeft: 'left', ShiftRight: 'right', ArrowLeft: 'left', ArrowRight: 'right' }
const NONE = { left: false, right: false }

export default function Pinball({ resume, settings }) {
  const m = useMemo(() => model(resume, settings), [resume, settings])
  const t = useMemo(() => layout(m), [m])
  const opening = settings?.opening !== false

  const [ready, setReady] = useState(false)
  const [still, setStill] = useState(false)
  const [read, setRead] = useState(() => new Set())
  const [open, setOpen] = useState(null) // { target, item, by }
  const [aim, setAim] = useState(null) // { target, item, line }
  const [flying, setFlying] = useState(null)
  const [phase, setPhase] = useState('start') // start, waiting, lane, play
  const [spelled, setSpelled] = useState(opening ? 0 : 1)
  const [pressed, setPressed] = useState(NONE)
  const [key, setKey] = useState(false) // the key, as a sheet on a phone
  const [hint, setHint] = useState(true)
  const [unit, setUnit] = useState(0)

  const root = useRef(null)
  const table = useRef(null)
  const card = useRef(null)
  const engine = useRef(null)
  const nodes = { ball: useRef(null), band: useRef(null), left: useRef(null), right: useRef(null), plunger: useRef(null) }
  const wanted = useRef(null) // the exact story asked for, when a target holds several
  const by = useRef('shot') // what sent the ball: a shot, a click or the keyboard
  const now = useRef({})
  const isRead = useCallback((id) => read.has(id), [read])
  const nextItem = m.items.find((i) => !read.has(i.id))
  const targetOf = useCallback((item) => item && t.targets.find((x) => x.items.some((i) => i.id === item.id)), [t])
  now.current = { m, t, read, open, nextItem, still, key }

  // ---- the ball and flippers, started once the page is here
  useEffect(() => {
    const quiet = window.matchMedia('(prefers-reduced-motion: reduce)')
    const pick = (el) => el.current
    const next = () => targetOf(now.current.nextItem)?.id ?? null
    const e = new Engine({
      layout: t,
      still: quiet.matches,
      nodes: Object.fromEntries(Object.entries(nodes).map(([k, r]) => [k, pick(r)])),
      on: {
        next,
        unread: (id) => t.targets.find((x) => x.id === id)?.items.some((i) => !now.current.read.has(i.id)),
        aim: (id, line) => {
          setAim(id && { target: id, item: now.current.nextItem, line })
          setPhase('play')
        },
        unaim: () => setAim(null),
        flying: (id) => {
          setAim(null)
          setFlying(id)
          setPhase('play')
        },
        leave: () => setOpen(null),
        rest: () => setPhase('waiting'),
        lane: () => setPhase('lane'),
        spell: (v) => setSpelled(Math.max(0, Math.min(1, v))),
        knock: (id) => knock(root.current, id),
        arrive: (id) => {
          const { read: seen, open: was } = now.current
          const x = t.targets.find((y) => y.id === id)
          const asked = x.items.find((i) => i.id === wanted.current)
          const fresh = x.items.find((i) => !seen.has(i.id))
          const after = was?.target === id ? x.items[(x.items.findIndex((i) => i.id === was.item.id) + 1) % x.items.length] : x.items[0]
          const item = asked || fresh || after
          wanted.current = null
          setFlying(null)
          setAim(null)
          setHint(false)
          setKey(false)
          setOpen({ target: id, item, by: by.current })
          by.current = 'shot'
          setRead((r) => new Set(r).add(item.id))
          knock(root.current, id)
        },
      },
    })
    engine.current = e
    const size = () => {
      e.scale = table.current.clientWidth / W
      e.draw()
      setUnit(e.scale)
    }
    size()
    const ro = new ResizeObserver(size)
    ro.observe(table.current)
    const reduce = () => {
      e.still = quiet.matches
      setStill(quiet.matches)
    }
    reduce()
    quiet.addEventListener('change', reduce)

    // nothing runs while the table cannot be seen
    let seen = true
    const wake = () => e.setAwake(seen && !document.hidden)
    const io = new IntersectionObserver(([x]) => {
      seen = x.isIntersecting
      wake()
    })
    io.observe(table.current)
    document.addEventListener('visibilitychange', wake)

    setReady(true)
    let begun = false
    const begin = () => {
      if (begun || e.dead) return
      begun = true
      if (opening && !quiet.matches) e.plunge(true)
      else {
        setSpelled(1)
        e.settle('right')
      }
    }
    // the name is spelled in its own letters, so wait for them, but not for long
    document.fonts?.ready.then(() => e.after(0.35, begin))
    const late = setTimeout(begin, 1000)

    const before = document.body.style.background
    document.body.style.background = getComputedStyle(root.current).backgroundColor
    return () => {
      clearTimeout(late)
      e.destroy()
      ro.disconnect()
      io.disconnect()
      quiet.removeEventListener('change', reduce)
      document.removeEventListener('visibilitychange', wake)
      document.body.style.background = before
      setReady(false)
      setPhase('start')
      setSpelled(opening ? 0 : 1)
    }
    // the refs never change
    // eslint-disable-next-line
  }, [t, opening, targetOf])

  // drop targets whose stories have all been read lie flat, and the ball rolls over them
  useEffect(() => {
    if (engine.current) engine.current.down = new Set(t.targets.filter((x) => x.kind === 'drop' && x.items.every((i) => read.has(i.id))).map((x) => x.id))
  }, [read, t, ready])

  // ---- sending the ball
  const go = (target, item, how) => {
    wanted.current = item?.id ?? null
    by.current = how
    if (now.current.open?.target === target && !item) return
    engine.current?.go(target)
  }
  const goNext = (how) => nextItem && go(targetOf(nextItem).id, nextItem, how)
  const goGroup = (g, how) => {
    const items = m.items.filter((i) => i.group === g)
    const item = items.find((i) => !read.has(i.id)) || items[0]
    setKey(false)
    go(targetOf(item).id, item, how)
  }
  const step = (d) => {
    const { item, by: how } = open
    const items = m.items.filter((i) => i.group === item.group)
    const to = items[item.n - 1 + d]
    if (to) go(targetOf(to).id, to, how)
  }
  const close = useCallback((focus = true) => {
    const was = now.current.open
    if (!was) return
    setOpen(null)
    engine.current?.letGo()
    if (focus) root.current.querySelector(`[data-target="${was.target}"]`)?.focus({ preventScroll: true })
  }, [])
  const reset = () => {
    setRead(new Set())
    setAim(null)
    if (open) close(false)
  }

  // ---- the two flippers, by key and by touch
  const holds = useRef({})
  const press = useCallback((side, delay = HOLD) => {
    const e = engine.current
    if (!e || e.flip[side].pressed) return
    e.press(side)
    setPressed((p) => ({ ...p, [side]: true }))
    clearTimeout(holds.current[side])
    holds.current[side] = setTimeout(() => {
      setHint(false)
      e.hold(side)
    }, delay)
  }, [])
  const release = useCallback((side, off) => {
    clearTimeout(holds.current[side])
    setPressed((p) => (p[side] ? { ...p, [side]: false } : p))
    if (off) engine.current?.cancel(side)
    else engine.current?.release(side)
  }, [])

  useEffect(() => {
    const down = (e) => {
      const side = KEYS[e.code]
      if (e.key === 'Escape') {
        if (now.current.key) setKey(false)
        else close()
        return
      }
      if (!side) {
        // Shift was the start of something else, Shift with Tab for one: let go without a shot
        if (e.shiftKey) ['left', 'right'].forEach((x) => release(x, true))
        return
      }
      if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return
      if (/^(input|textarea|select)$/i.test(e.target.tagName)) return
      if (e.code.startsWith('Arrow')) e.preventDefault()
      const { open: o } = now.current
      // someone reading with the keyboard needs Shift for Shift with Tab, so there it leaves the card alone
      if (o && o.by === 'key' && e.code.startsWith('Shift')) return
      press(side, o ? 420 : HOLD)
    }
    const up = (e) => KEYS[e.code] && release(KEYS[e.code])
    const stop = () => ['left', 'right'].forEach((x) => release(x, true))
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    window.addEventListener('blur', stop)
    return () => {
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
      window.removeEventListener('blur', stop)
      Object.values(holds.current).forEach(clearTimeout)
    }
  }, [press, release, close])

  // a finger on a target is a press of the target when it is quick, and of the flipper when it stays
  const touches = useRef(new Map())
  const swallow = useRef(false)
  const onDown = (e) => {
    if (e.button > 0 || e.target.closest('[data-ui]')) return
    const box = table.current.getBoundingClientRect()
    const side = e.clientX < box.left + (box.width * MID) / W ? 'left' : 'right'
    swallow.current = false
    const spot = e.target.closest('[data-target]')
    if (!spot) {
      touches.current.set(e.pointerId, { side })
      return press(side)
    }
    if (e.pointerType === 'mouse') return
    const x = { side }
    x.wait = setTimeout(() => {
      x.wait = 0
      swallow.current = true
      press(side, 0)
    }, HOLD)
    touches.current.set(e.pointerId, x)
  }
  const onUp = (e) => {
    const x = touches.current.get(e.pointerId)
    if (!x) return
    touches.current.delete(e.pointerId)
    if (x.wait) return clearTimeout(x.wait)
    const quick = !engine.current?.flip[x.side].held
    release(x.side, e.type === 'pointercancel')
    if (quick && now.current.open && e.type !== 'pointercancel') close(false)
  }
  useEffect(() => {
    // a finger may leave the table before it lifts
    window.addEventListener('pointerup', onUp)
    window.addEventListener('pointercancel', onUp)
    return () => {
      window.removeEventListener('pointerup', onUp)
      window.removeEventListener('pointercancel', onUp)
    }
  })

  // ---- where cards are sheets, the table moves up so the ball stays in sight
  const [shift, setShift] = useState(0)
  useEffect(() => {
    if (!open || !card.current || !root.current) return setShift(0)
    if (getComputedStyle(root.current).getPropertyValue('--sheet').trim() !== '1') return setShift(0)
    const y = (engine.current?.p[1] ?? 0) * unit + (root.current.clientHeight - H * unit) / 2
    setShift(Math.max(0, Math.round(y + 56 - (root.current.clientHeight - card.current.offsetHeight))))
  }, [open, unit])

  // the key opens as a sheet on a phone: take the keyboard and the screen reader there
  const side = useRef(null)
  useEffect(() => {
    if (key) side.current?.querySelector('button')?.focus({ preventScroll: true })
  }, [key])

  // ---- what the display and the page say
  const count = read.size
  const total = m.items.length
  const shown = open?.target ?? null
  const pointed = aim || (phase === 'waiting' && nextItem ? { target: targetOf(nextItem).id, item: nextItem } : null)
  const line = open ? (count === total && total > 1 ? `All ${total} lit` : `Lit ${count} of ${total}`) : aim ? `Next  ${aim.item.title}` : m.line
  const style = {}
  for (const c of COLORS) if (HEX.test(settings?.colors?.[c] || '')) style[`--${c}`] = settings.colors[c]
  const [peek, setPeek] = useState(null) // the target under the pointer or the focus
  const tag = peek ? { target: peek } : aim
  const tagged = tag && t.targets.find((x) => x.id === tag.target)
  const tagText = tagged && (aim?.target === tagged.id ? aim.item : tagged.items.find((i) => !read.has(i.id)) || tagged.items[0]).title

  return (
    <div
      className={`${s.pinball} ${fonts}`}
      ref={root}
      style={{ ...style, '--shift': `${-shift}px` }}
      data-ready={ready || undefined}
      data-rtl={m.rtl || undefined}
      data-open={open ? '' : undefined}
      data-key={key || undefined}
    >
      <main className={s.stage} onPointerDown={onDown} onContextMenu={(e) => e.target.closest('[data-ui]') || e.preventDefault()}>
        <div className={s.table} ref={table}>
          <Field t={t} m={m} isRead={isRead} aim={pointed?.target} held={shown} />
          <Plunger innerRef={nodes.plunger} />
          <Flipper side="left" innerRef={nodes.left} />
          <Flipper side="right" innerRef={nodes.right} />
          <Ball innerRef={nodes.ball} bandRef={nodes.band} />
          <Over t={t} aimLine={aim?.line} />

          <div className={s.display}>
            <Line as="h1" text={m.name} still={still || spelled < 1} rtl={m.rtl} reveal={spelled} size={unit} className={s.name} />
            {line && <Line text={line} still={still} rtl={m.rtl} size={unit} className={s.message} reveal={spelled < 1 ? 0 : 1} />}
          </div>

          <ul className={s.targets} aria-label="Targets on the table">
            {m.keys.flatMap((k) => t.targets.filter((x) => x.group === k)).map((x) => {
              const unread = x.items.filter((i) => !read.has(i.id))
              const item = unread[0] || x.items[0]
              const g = GROUPS[x.group]
              return (
                <li key={x.id}>
                  <button
                    type="button"
                    data-target={x.id}
                    data-round={x.hot.round || undefined}
                    style={{ left: `${x.hot.x / 5}%`, top: `${x.hot.y / 10}%`, width: `${x.hot.w / 5}%`, height: `${x.hot.h / 10}%` }}
                    onClick={(e) => {
                      if (swallow.current) return (swallow.current = false)
                      go(x.id, null, e.detail === 0 ? 'key' : 'click')
                    }}
                    onPointerEnter={(e) => e.pointerType === 'mouse' && setPeek(x.id)}
                    onPointerLeave={() => setPeek(null)}
                    onFocus={(e) => e.target.matches(':focus-visible') && setPeek(x.id)}
                    onBlur={() => setPeek(null)}
                    aria-label={`${g.title === item.title ? '' : `${g.one}: `}${item.title}, ${unread.length === 0 ? 'read' : x.items.length > 1 ? `${unread.length} of ${x.items.length} unread` : 'unread'}`}
                  />
                </li>
              )
            })}
          </ul>

          {tagged && !open && (
            <p className={s.tag} aria-hidden="true" data-to={tagged.tag.to} style={{ left: `${tagged.tag.x / 5}%`, top: `${tagged.tag.y / 10}%` }}>
              {tagText}
            </p>
          )}

          <p className={s.plateLeft} aria-hidden="true"><b>{count}</b>/{total} lit</p>
          <button type="button" className={s.plateRight} data-ui="" aria-expanded={key} onClick={() => setKey(!key)}>Key</button>
          {hint && !key && phase === 'waiting' && !open && <p className={s.hint}>Press and hold, then let go</p>}
        </div>
      </main>

      <aside className={s.side} ref={side} data-ui="" aria-label="Key to the table">
        <div className={s.sideInner}>
          <button type="button" className={s.close} data-only="sheet" onClick={() => setKey(false)} aria-label="Close the key">
            <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 4L16 16M16 4L4 16" /></svg>
          </button>
          {(m.label || m.where) && (
            <div className={s.who}>
              {m.label && <p className={s.label}>{m.label}</p>}
              {m.where && <p>{m.where}</p>}
            </div>
          )}
          <Key m={m} isRead={isRead} aimed={pointed?.item.group} count={count} onReset={reset} onGo={goGroup} />
        </div>
      </aside>

      <div className={s.wing}>
        <HowTo pressed={pressed} done={count === total} />
        {open && (
          <Card
            item={open.item}
            next={nextItem}
            count={count}
            total={total}
            rtl={m.rtl}
            cardRef={card}
            onClose={() => close()}
            onNext={() => goNext(open.by)}
            onStep={step}
            onReset={reset}
          />
        )}
      </div>

      <p className={s.sr} aria-live="polite">
        {aim ? `Next: ${aim.item.title}. Let go to send the ball.` : flying ? '' : open ? `Lit ${count} of ${total}` : ''}
      </p>
      <Printed m={m} />
    </div>
  )
}

// a struck target answers for a moment
function knock(root, id) {
  if (!root || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const el = root.querySelector(`[data-knock="${id}"]`)
  el?.animate?.([{ filter: 'brightness(1)', transform: 'scale(1)' }, { filter: 'brightness(1.8)', transform: 'scale(1.07)', offset: 0.25 }, { filter: 'brightness(1)', transform: 'scale(1)' }], { duration: 260, easing: 'ease-out' })
}
