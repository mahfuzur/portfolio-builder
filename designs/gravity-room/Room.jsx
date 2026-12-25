import { Fragment, memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { DT, Room as Weight } from './engine'
import { BLOCK, HEAVY, TEXT } from './fonts'
import { layout, tidy } from './layout'
import { many } from './model'
import Plain from './Plain'
import Wall from './Wall'
import s from './room.module.css'

const DOUBLE = 260 // milliseconds in which a second tap makes a double one
const SLACK = 6 // pixels a finger may slip and still have tapped
// where the headings come down, as parts of the floor, and how askew: close enough together to make a heap
const DROPS = [[0.16, -0.12], [0.36, 0.2], [0.55, -0.34], [0.27, 0.3], [0.44, -0.24], [0.61, 0.26]]
const CRACK = 'M9 0 L5 9 L13 15 L7 24 L12 30'

// a repeatable scatter, so the same résumé always falls the same way
const scatter = (n) => {
  const v = Math.sin(n * 127.1 + 3.7) * 43758.5453
  return v - Math.floor(v)
}

function measurer() {
  const ctx = document.createElement('canvas').getContext('2d')
  const seen = new Map()
  return (text, px, latin) => {
    // widths grow with the size of the type, so one measurement does for all sizes
    const key = `${latin}${text}`
    if (!seen.has(key)) {
      ctx.font = latin === true ? `400 100px ${BLOCK}, ${HEAVY}` : latin === false ? `900 100px ${HEAVY}` : `500 100px ${TEXT}, ${HEAVY}`
      seen.set(key, ctx.measureText(latin === true ? text.toUpperCase() : text).width / 100)
    }
    return seen.get(key) * px
  }
}

const Block = memo(function Block({ spec, name, attach, opened, breaks, on, hands }) {
  return (
    <button
      ref={(node) => attach(spec.id, node)}
      type="button"
      className={s.block}
      data-kind={spec.kind}
      data-opened={opened || undefined}
      data-on={on || undefined}
      aria-label={name}
      aria-expanded={breaks ? opened : undefined}
      aria-current={on ? 'true' : undefined}
      style={{ width: spec.w, height: spec.h, fontSize: spec.font }}
      onPointerDown={(e) => hands.down(e, spec.id)}
      onPointerMove={hands.move}
      onPointerUp={hands.up}
      onPointerCancel={hands.cancel}
      onClick={(e) => e.detail === 0 && hands.press(spec.id)}
      onFocus={(e) => e.currentTarget.matches(':focus-visible') && hands.focus(spec.id)}
      onKeyDown={(e) => e.key === 'Escape' && hands.escape()}
    >
      {breaks && !opened && (
        <svg className={s.crack} viewBox="0 0 18 30" aria-hidden="true">
          <path d={CRACK} />
        </svg>
      )}
      <span className={s.label} data-face={spec.plain ? 'text' : spec.latin ? 'block' : 'system'} aria-hidden="true">
        {spec.lines.map((l, i) => (
          <span key={i}>{l}</span>
        ))}
        {spec.small && <small>{spec.small}</small>}
      </span>
    </button>
  )
})

export default function Room({ model, again, onList }) {
  const [geo, setGeo] = useState(null)
  const [open, setOpen] = useState([]) // broken sections, the one opened first in front
  const [ledge, setLedge] = useState(null)
  const [tidied, setTidied] = useState(false)
  const [reduced, setReduced] = useState(false)
  const [keys, setKeys] = useState(false)
  const [aim, setAim] = useState(false)
  const [said, setSaid] = useState('')
  const now = useMemo(() => {
    const d = new Date()
    return d.getFullYear() + d.getMonth() / 12
  }, [])

  const root = useRef(null)
  const nodes = useRef(new Map())
  const painted = useRef(new Map())
  const engine = useRef(null)
  const floorLine = useRef(null)
  const ledgeLine = useRef(null)
  const title = useRef(null)
  const toList = useRef(null)
  const loop = useRef({ frame: 0, last: 0, left: 0, paused: false })
  const drag = useRef(null)
  const taps = useRef({ id: null, at: 0, timer: 0 })
  const timers = useRef(new Set())
  const state = useRef({})
  state.current = { geo, open, ledge, tidied, reduced, model }

  const later = useCallback((fn, ms) => {
    const id = setTimeout(() => {
      timers.current.delete(id)
      fn()
    }, ms)
    timers.current.add(id)
  }, [])

  // ---- drawing: each block is a button, moved by its transform
  const paint = useCallback((b) => {
    const node = nodes.current.get(b.id)
    if (!node) return
    const last = painted.current.get(b.id) || {}
    const at = `translate(${(b.x - b.width / 2).toFixed(2)}px, ${(b.y - b.height / 2).toFixed(2)}px) rotate(${b.a.toFixed(4)}rad)${b.scale < 1 ? ` scale(${b.scale.toFixed(3)})` : ''}`
    const vis = b.mode === 'wait' ? 'hidden' : 'visible'
    const lift = b.held || b.mode === 'carry' ? '3' : b.ghost ? '2' : '1'
    if (last.node !== node || last.at !== at) node.style.transform = at
    if (last.node !== node || last.vis !== vis) node.style.visibility = vis
    if (last.node !== node || last.lift !== lift) node.style.zIndex = lift
    if (last.node !== node || last.down !== b.down) node.dataset.down = b.down
    if (last.node !== node || last.turn !== b.turn) {
      const label = node.querySelector(`.${s.label}`)
      label.dataset.turn = b.turn
      if (last.node === node) label.animate([{ opacity: 0 }, { opacity: 1 }], 160)
    }
    painted.current.set(b.id, { node, at, vis, lift, down: b.down, turn: b.turn })
  }, [])

  const paintAll = useCallback(() => engine.current?.bodies.forEach(paint), [paint])

  const run = useCallback(() => {
    const l = loop.current
    if (l.frame || l.paused || !engine.current) return
    l.last = 0
    l.left = 0
    const tick = (t) => {
      const e = engine.current
      if (!e) return
      const dt = l.last ? Math.min(0.034, (t - l.last) / 1000) : DT
      l.last = t
      l.left += dt
      let busy = true
      while (busy && l.left >= DT) {
        busy = e.step()
        l.left -= DT
      }
      e.bodies.forEach(paint)
      l.frame = busy && !l.paused ? requestAnimationFrame(tick) : 0
    }
    l.frame = requestAnimationFrame(tick)
  }, [paint])

  const attach = useCallback((id, node) => {
    if (node) nodes.current.set(id, node)
    else nodes.current.delete(id)
  }, [])
  // blocks that have just been added get their place before they are seen
  useLayoutEffect(paintAll)

  // ---- the tidy stack
  const stack = useCallback((atOnce) => {
    const { geo: g, open: o, model: m } = state.current
    const e = engine.current
    if (!g || !e) return
    const groups = m.sections.map((sec) => {
      const broken = o.includes(sec.id)
      return { head: g.specs[broken ? `${sec.id}*` : sec.id], items: broken ? g.spills[sec.id].ids : [] }
    })
    const lying = e.docked?.id
    const without = groups.map(({ head, items }) => ({ head: head.id === lying ? null : head, items: items.filter((i) => i !== lying) }))
    e.stack(tidy(g, without), atOnce)
    setTidied(true)
    if (atOnce) paintAll()
    else run()
  }, [paintAll, run])

  const drop = useCallback(() => {
    const { geo: g } = state.current
    const e = engine.current
    const loose = e.bodies.filter((b) => b !== e.docked)
    const width = g.right - g.left
    e.drop(Object.fromEntries(loose.map((b, i) => {
      const half = b.reach + 4
      const [part, a] = loose.length > 6 ? [0.12 + scatter(i + 1) * 0.7, (scatter(i + 20) - 0.5) * 0.6] : loose.length < 3 ? [0.38 + i * 0.1, 0.24 - i * 0.4] : DROPS[i % DROPS.length]
      return [b.id, { x: Math.max(g.left + half, Math.min(g.right - half, g.left + width * (model.rtl ? 1 - part : part))), a, delay: i * (loose.length > 8 ? 0.06 : 0.2) }]
    })))
    setTidied(false)
    run()
  }, [model.rtl, run])

  // ---- breaking a heading open and putting it back together
  const setBroken = useCallback((next) => {
    const { geo: g, open: was, reduced: still } = state.current
    const e = engine.current
    const shut = was.filter((id) => !next.includes(id))
    const broken = next.filter((id) => !was.includes(id))
    state.current.open = next
    for (const id of shut) {
      const ids = g.spills[id].ids
      const head = e.get(id)
      if (ids.includes(e.docked?.id)) e.undock()
      if (still) {
        ids.forEach((i) => e.remove(i))
        e.resize(id, g.specs[id])
        continue
      }
      ids.forEach((i, n) => {
        const b = e.get(i)
        if (!b) return
        if (e.hand?.b === b) e.release()
        b.leaving = true
        e.carry(b, [{ x: head.x, y: head.y, a: head.a, scale: 0.3 }], 0.2, n * 0.012, () => {
          e.remove(i)
          if (ids.every((o) => !e.get(o))) {
            e.resize(id, g.specs[id])
            setOpen((o) => o.filter((x) => x !== id))
          }
        })
      })
    }
    for (const id of broken) {
      const head = e.get(id)
      e.resize(id, g.specs[`${id}*`])
      const { ids } = g.spills[id]
      const mid = (g.left + g.right) / 2
      const from = { x: head.x, y: head.y }
      const rise = Math.min(g.zone.h * 0.62, 250)
      ids.forEach((i, n) => {
        const spec = g.specs[i]
        const half = Math.hypot(spec.w, spec.h) / 2
        // they burst out upwards, the lighter the further, and more to the side with more floor
        const light = Math.max(0.55, Math.min(1.15, (9000 / spec.mass) ** 0.16))
        const spread = ((n + 0.5) / ids.length - 0.5) * 2
        e.add({
          ...spec,
          width: spec.w,
          height: spec.h,
          x: Math.max(g.left + half, Math.min(g.right - half, from.x + spread * head.width * 0.3)),
          y: Math.max(g.top + half, from.y - 4),
          vx: ((spread * 0.5 + ((mid - from.x) / (g.right - g.left)) * 1.1) * Math.max(520, g.right - g.left)) * light,
          vy: -Math.sqrt(2 * 2700 * rise) * light * (0.72 + scatter(n + 7) * 0.4),
          spin: (scatter(n + 40) - 0.5) * 3,
          ghost: true,
          inside: true,
          banned: true,
          scale: 0.4,
          down: -1,
          mode: 'wait',
          delay: n * 0.035,
        })
      })
    }
    setOpen(still ? next : [...was.filter((id) => !next.includes(id)), ...next])
    if (still) stack(true)
    else {
      setTidied(false)
      run()
    }
  }, [run, stack])

  const toggle = useCallback((id) => {
    const { geo: g, open: was, model: m } = state.current
    if (!g.spills[id]) return
    const section = m.sections.find((x) => x.id === id)
    if (was.includes(id)) {
      setBroken(was.filter((x) => x !== id))
      setSaid(`${section.title} put back together.`)
    } else {
      setBroken(g.makeRoom(was, id))
      setSaid(`${section.title} broken open: ${g.spills[id].ids.length} blocks.`)
    }
  }, [setBroken])

  // ---- on to the ledge without carrying anything
  const lift = useCallback((id) => {
    const e = engine.current
    if (!e || e.docked?.id === id) return
    if (state.current.reduced) {
      e.hoist(id, true)
      stack(true)
    } else {
      e.hoist(id)
      setTidied(false)
      run()
    }
  }, [run, stack])

  // ---- hands
  const local = (e) => {
    const r = root.current.getBoundingClientRect()
    return [e.clientX - r.left, e.clientY - r.top]
  }
  const nearLedge = (b) => {
    const { ledge: l } = state.current.geo
    return b.x > l.x0 && b.x < l.x1 && b.y < l.y + 10
  }
  const hands = useMemo(() => {
    const end = (keep) => {
      const d = drag.current
      drag.current = null
      setAim(false)
      if (!d) return null
      if (d.moving) {
        const e = engine.current
        const b = e.get(d.id)
        if (state.current.reduced) {
          if (b && keep && nearLedge(b)) e.hoist(d.id, true)
          stack(true)
        } else {
          e.release()
          run()
        }
      }
      return d
    }
    return {
      down(e, id) {
        if (e.button || drag.current) return
        setKeys(false)
        const [x, y] = local(e)
        drag.current = { id, x, y, pointer: e.pointerId, moving: false }
        try {
          e.currentTarget.setPointerCapture(e.pointerId)
        } catch {}
      },
      move(e) {
        const d = drag.current
        if (!d || d.pointer !== e.pointerId) return
        const w = engine.current
        const { geo: g, reduced: still } = state.current
        const [x, y] = local(e)
        if (!d.moving) {
          if (Math.hypot(x - d.x, y - d.y) < SLACK) return
          d.moving = true
          clearTimeout(taps.current.timer)
          const b = w.get(d.id)
          if (!b) return
          d.dx = b.x - d.x
          d.dy = b.y - d.y
          if (still && w.docked === b) w.undock()
          if (!still) w.grab(d.id, d.x, d.y)
          setTidied(false)
        }
        const b = w.get(d.id)
        if (!b) return
        const cx = Math.max(g.left + 4, Math.min(g.right - 4, x))
        const cy = Math.max(g.top + 4, Math.min(g.floor - 4, y))
        setAim(nearLedge({ x: cx, y: cy }))
        if (still) {
          b.x = cx + d.dx
          b.y = cy + d.dy
          b.a = 0
          b.down = -1
          paint(b)
        } else {
          w.moveHand(cx, cy)
          run()
        }
      },
      up(e) {
        if (drag.current?.pointer !== e.pointerId) return
        const d = end(true)
        if (!d || d.moving) return
        // a tap. The second one within a moment breaks a heading open where it is.
        const t = taps.current
        const { geo: g, ledge: on } = state.current
        const breaks = Boolean(g.spills[d.id])
        const time = performance.now()
        const twice = t.id === d.id && time - t.at < DOUBLE + 90
        clearTimeout(t.timer)
        taps.current = { id: twice ? null : d.id, at: time, timer: 0 }
        if (twice && breaks) return toggle(d.id)
        if (on === d.id) return
        if (breaks) taps.current.timer = setTimeout(() => lift(d.id), DOUBLE)
        else lift(d.id)
      },
      cancel(e) {
        if (drag.current?.pointer === e.pointerId) end(false)
      },
      focus(id) {
        setKeys(true)
        lift(id)
      },
      // Enter or Space, or whatever a screen reader sends
      press(id) {
        const there = engine.current?.docked?.id === id
        lift(id)
        if (state.current.geo.spills[id]) toggle(id)
        else later(() => title.current?.focus({ preventScroll: true }), there || state.current.reduced ? 30 : 620)
      },
      escape() {
        end(false)
      },
    }
  }, [later, lift, paint, run, stack, toggle])

  // ---- the room is measured, filled, and measured again when the window changes
  const fill = useCallback((g, still) => {
    const e = engine.current
    const { model: m, open: was } = state.current
    const lying = e.docked?.id
    e.clear()
    e.setBox({ left: g.left, right: g.right, top: g.top, floor: g.floor, ledge: g.ledge, limit: g.limit })
    for (const sec of m.sections) {
      const broken = was.includes(sec.id)
      for (const spec of [g.specs[broken ? `${sec.id}*` : sec.id], ...(broken ? g.spills[sec.id].ids.map((i) => g.specs[i]) : [])]) e.add({ ...spec, width: spec.w, height: spec.h, x: (g.left + g.right) / 2, y: g.top - spec.h, inside: still, ...(still ? {} : { mode: 'wait', delay: 1e9 }) })
    }
    painted.current.clear()
    if (lying && e.get(lying)) e.hoist(lying, true)
    else if (lying) setLedge(null)
  }, [])

  useEffect(() => {
    let gone = false
    const l = loop.current
    const queue = timers.current
    const quietly = window.matchMedia('(prefers-reduced-motion: reduce)')
    let heaviest = 0
    const shake = (node, by) => node?.animate([{ transform: 'none' }, { transform: `translateY(${by}px)` }, { transform: 'none' }], { duration: 130, easing: 'ease-out' })
    engine.current = new Weight({
      dock: setLedge,
      leave: (id) => setLedge((was) => (was === id ? null : was)),
      thud: (b, speed, where) => {
        if (state.current.reduced) return
        if (where === 'ledge') return void (b.m > 8000 && shake(ledgeLine.current, 2))
        heaviest ||= Math.max(...engine.current.bodies.map((o) => o.m))
        if (b.m >= heaviest * 0.95 && speed > 600) shake(floorLine.current, 2)
      },
      // a loose heap that would reach the text on the wall is stacked instead
      crammed: () => queueMicrotask(() => stack(false)),
    })

    let measure = null
    let width = 0
    let height = 0
    const lay = (firstTime) => {
      const el = root.current
      if (gone || !el || !measure) return
      const w = el.clientWidth
      const h = el.clientHeight
      if (!w || !h || (!firstTime && w === width && h === height)) return
      width = w
      height = h
      drag.current = null
      const g = layout(model, w, h, now, measure)
      state.current.geo = g
      setGeo(g)
      const still = state.current.reduced
      fill(g, !firstTime || still)
      if (firstTime && !still && !again && model.start === 'drop') {
        later(() => {
          if (gone) return
          drop()
        }, 450)
      } else stack(true)
    }
    const calm = () => {
      setReduced(quietly.matches)
      state.current.reduced = quietly.matches
      if (quietly.matches && state.current.geo) {
        cancelAnimationFrame(l.frame)
        l.frame = 0
        fill(state.current.geo, true)
        stack(true)
      }
    }
    calm()
    quietly.addEventListener('change', calm)

    // the lettering decides how wide a block is, so the blocks wait for it, but not for long
    const faces = [document.fonts?.load(`400 40px ${BLOCK}`, 'ABC'), document.fonts?.load(`500 16px ${TEXT}`, 'abc')]
    let begun = false
    const begin = () => {
      if (gone || begun) return
      begun = true
      measure = measurer()
      lay(true)
    }
    Promise.all(faces).then(begin, begin)
    later(begin, 1500)

    let wait = 0
    const sizes = new ResizeObserver(() => {
      if (!begun) return
      clearTimeout(wait)
      wait = setTimeout(() => lay(false), 140)
    })
    sizes.observe(root.current)

    // nothing is worked out while nobody can see it
    let inView = true
    const watch = () => {
      l.paused = document.hidden || !inView
      if (l.paused) {
        cancelAnimationFrame(l.frame)
        l.frame = 0
      } else if (!engine.current.asleep && !state.current.reduced) run()
    }
    const seen = new IntersectionObserver(([x]) => {
      inView = x.isIntersecting
      watch()
    })
    seen.observe(root.current)
    document.addEventListener('visibilitychange', watch)

    const pending = taps
    return () => {
      gone = true
      quietly.removeEventListener('change', calm)
      document.removeEventListener('visibilitychange', watch)
      sizes.disconnect()
      seen.disconnect()
      clearTimeout(wait)
      clearTimeout(pending.current.timer)
      queue.forEach(clearTimeout)
      queue.clear()
      cancelAnimationFrame(l.frame)
      l.frame = 0
      engine.current = null
    }
  }, [again, drop, fill, later, model, now, run, stack])

  // back from the list: focus goes to the button that led there
  const there = Boolean(geo)
  useEffect(() => {
    if (again && there) toList.current?.focus({ preventScroll: true })
  }, [again, there])

  // ---- what is on the ledge, with everything it has to say
  const on = useMemo(() => {
    if (!ledge || !geo) return null
    const height = (geo.specs[open.includes(ledge) ? `${ledge}*` : ledge] || geo.specs[ledge])?.h || 0
    for (const sec of model.sections) {
      if (sec.id === ledge) return { ...sec, height }
      if (ledge === `${sec.id}-crate`) return { id: ledge, kind: 'crate', title: many(sec.id, geo.spills[sec.id].kept.length, 'more '), items: geo.spills[sec.id].kept, height }
      const item = sec.items.find((i) => i.id === ledge)
      if (item) return { ...item, height }
    }
    return null
  }, [ledge, geo, model, open])

  const nameOf = (id, sec) => {
    if (id === sec.id) return sec.title
    if (id === `${sec.id}-crate`) return many(sec.id, geo.spills[sec.id].kept.length, 'more ')
    const item = sec.items.find((i) => i.id === id)
    return [item.title, item.sub].filter(Boolean).join(', ')
  }

  const phone = geo?.mode === 'phone'
  const fits = phone ? 2 : 4
  const links = model.links.slice(0, fits)
  const kept = model.links.length - links.length
  const g = geo
  const back = () => ledge && nodes.current.get(ledge)?.focus({ preventScroll: true })

  return (
    <div ref={root} className={s.room} data-mode={g?.mode} data-aim={aim || undefined}>
      {g && (
        <>
          <div className={s.frame} style={{ left: g.side, right: g.side, top: g.side, height: g.floor - g.side, borderWidth: `${g.line}px ${g.line}px 0` }} />
          <div ref={floorLine} className={s.floor} style={{ top: g.floor, height: g.line }} />

          <main>
            <h1
              className={s.name}
              data-face={g.name.latin ? 'block' : 'system'}
              style={{ left: g.name.x, top: g.name.y, width: g.name.w || undefined, fontSize: g.name.size, lineHeight: g.name.lead }}
            >
              {g.name.lines.map((l, i) => (
                <Fragment key={i}>
                  <span>{l}</span>{' '}
                </Fragment>
              ))}
            </h1>
            {g.bolts.map(([x, y], i) => (
              <i key={i} className={s.bolt} style={{ left: x, top: y }} />
            ))}
            {model.sentence && (
              <p className={s.sentence} style={{ left: g.words.x, top: g.words.y, width: g.words.w, fontSize: g.words.size, WebkitLineClamp: g.words.most }}>
                {model.sentence}
              </p>
            )}
            <Plain model={model} quiet />

            <div ref={ledgeLine} className={s.ledge} style={{ left: g.ledge.x0, top: g.ledge.y, width: g.ledge.x1 - g.ledge.x0, height: g.ledge.thick }} />

            <div role="group" aria-label="Blocks" className={s.blocks}>
              {model.sections.map((sec) => {
                const broken = open.includes(sec.id)
                const ids = [sec.id, ...(broken ? g.spills[sec.id].ids : [])]
                return ids.map((id) => {
                  const spec = id === sec.id && broken ? g.specs[`${id}*`] : g.specs[id]
                  return <Block key={id} spec={spec} name={nameOf(id, sec)} attach={attach} opened={id === sec.id && broken} breaks={id === sec.id && Boolean(g.spills[id])} on={ledge === id} hands={hands} />
                })
              })}
            </div>

            <Wall key={on?.id || 'empty'} model={model} geo={g} on={on} open={open.includes(ledge)} now={now} onOpen={() => toggle(ledge)} onBack={back} titleRef={title} />
          </main>

          <footer className={s.under} style={{ top: g.floor + g.line, height: g.H - g.floor - g.line, paddingInline: g.side }}>
            {links.length > 0 && (
              <ul aria-label="Contact">
                {links.map((l, i) => (
                  <li key={i}>
                    <a href={l.href}>{l.label}</a>
                  </li>
                ))}
                {kept > 0 && (
                  <li>
                    <button type="button" onClick={() => lift('contact')} aria-label={`${kept} more links`}>
                      +{kept}
                    </button>
                  </li>
                )}
              </ul>
            )}
            {keys && ledge && (
              <p className={s.keys}>
                <kbd>Enter</kbd> {g.spills[ledge] ? (open.includes(ledge) ? 'puts it back together' : 'breaks it open') : 'goes to its text'}
              </p>
            )}
            <div>
              {!reduced && model.sections.length + open.length > 1 && (
                <button type="button" onClick={() => (tidied ? drop() : stack(false))}>
                  {phone ? (tidied ? 'Drop' : 'Tidy') : tidied ? 'Let it fall' : 'Tidy up'}
                </button>
              )}
              <button ref={toList} type="button" onClick={onList}>
                {phone ? 'List' : 'Read as a list'}
              </button>
            </div>
          </footer>
          <p className={s.said} aria-live="polite">
            {said}
          </p>
        </>
      )}
    </div>
  )
}
