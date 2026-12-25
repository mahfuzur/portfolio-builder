import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { fonts } from './fonts'
import { build, KINDS, shared, visible } from './model'
import Outline, { groups } from './Outline'
import { Card, List } from './Panel'
import Shape from './Shape'
import { Web } from './web'
import s from './graph.module.css'

const useIsoLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect
const HEX = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i
const COLORS = { ground: '#f3f5f7', ink: '#1b2230', work: '#4a55c7', project: '#ef8a3c', skill: '#3fa37a', link: '#b7bfca' }
const RTL = /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufefc]/
const HOLD_CARD = 240 // milliseconds a press waits, in case it is the first half of a double-click

const list = (names) => (names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`)
const few = (names, max = 4) => (names.length > max ? `${names.slice(0, max - 1).join(', ')} and ${names.length - max + 1} more` : list(names))

// How large a node is drawn. A square grows with the years spent there, a dot with the number of things that used it.
function sizeOf(n, near, small) {
  if (n.kind === 'work') {
    const end = n.end === '9999' ? new Date().getFullYear() : +n.end.slice(0, 4)
    const years = n.start ? Math.max(0, end - +n.start.slice(0, 4)) : 2
    return Math.round((40 + Math.min(10, years) * 3) * (small ? 0.88 : 1))
  }
  if (n.kind === 'study') return small ? 38 : 44
  if (n.kind === 'project' || n.kind === 'side') return small ? 46 : 54
  if (n.kind === 'more') return 26
  return 14 + Math.min(4, near[n.id].length) * 3
}

// The smallest disc the name and the sentence fit in.
function fitDisc(el, small) {
  const text = el.querySelector('[data-text]')
  const most = small ? 236 : 360
  const need = (w) => {
    text.style.width = `${w}px`
    // lines are centred and ragged, so they seldom reach the corners of their box
    return Math.hypot(text.offsetWidth * 0.93, text.offsetHeight * 0.93) + (small ? 30 : 40)
  }
  let best = null
  text.dataset.whole = ''
  for (let w = small ? 116 : 140; w <= most; w += 8) {
    const d = need(w)
    if (text.scrollWidth <= w + 1 && (!best || d < best.d)) best = { w, d }
  }
  delete text.dataset.whole
  if (!best) for (let w = small ? 150 : 200; w <= most; w += 8) best = !best || need(w) < best.d ? { w, d: need(w) } : best
  text.style.width = `${best.w}px`
  return Math.max(small ? 76 : 96, Math.min(most * 0.62, best.d / 2))
}

const Icon = ({ c }) =>
  c.kind === 'letter' ? (
    <b>{Array.from(c.name)[0]?.toUpperCase()}</b>
  ) : (
    <svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      {c.kind === 'mail' ? <path d="M2.5 4.5h15v11h-15zM3 5l7 6 7-6" /> : <path d="M10 2.2a7.8 7.8 0 100 15.6 7.8 7.8 0 000-15.6zM2.4 10h15.2M10 2.2c-4.4 4.6-4.4 11 0 15.6M10 2.2c4.4 4.6 4.4 11 0 15.6" />}
    </svg>
  )

export default function NodeGraph({ resume, settings }) {
  const full = useMemo(() => build(resume, settings), [resume, settings])
  const max = Number.isFinite(settings?.maxNodes) ? Math.max(10, settings.maxNodes) : 60
  const [more, setMore] = useState(null)
  const graph = useMemo(() => visible(full, max, more), [full, max, more])
  const by = useMemo(() => Object.fromEntries(graph.nodes.map((n) => [n.id, n])), [graph])

  const [ready, setReady] = useState(false)
  const [size, setSize] = useState('desktop')
  const [touch, setTouch] = useState(false)
  const [selected, setSelected] = useState(null)
  const [panel, setPanel] = useState(null) // null, 'outline' or 'card'
  const [held, setHeld] = useState(null)
  const [hover, setHover] = useState(null)
  const [pins, setPins] = useState([])
  const [kind, setKind] = useState(null)

  const root = useRef(null)
  const stage = useRef(null)
  const world = useRef(null)
  const canvas = useRef(null)
  const web = useRef(null)
  const card = useRef(null)
  const wait = useRef(0)
  const byKey = useRef(false) // was the panel opened from the keyboard
  const travelled = useRef(false)

  const colors = useMemo(() => {
    const out = { ...COLORS }
    for (const k of Object.keys(COLORS)) if (HEX.test(settings?.colors?.[k] || '')) out[k] = settings.colors[k]
    return out
  }, [settings])
  const rtl = settings?.direction === 'rtl' || (settings?.direction !== 'ltr' && RTL.test(resume.basics.name + resume.basics.summary.slice(0, 80)))
  const at = size === 'desktop' ? (rtl ? 'left' : 'right') : 'sheet'

  /* ------------------------------------------------------------- choosing */

  const choose = useCallback((id, now) => {
    clearTimeout(wait.current)
    setKind(null)
    setSelected(id)
    if (now) setPanel('card')
    else wait.current = setTimeout(() => setPanel('card'), HOLD_CARD)
  }, [])
  const close = useCallback(() => {
    clearTimeout(wait.current)
    const inside = card.current?.contains(document.activeElement)
    if (selected && (inside || byKey.current)) root.current.querySelector(`[data-node="${CSS.escape(selected)}"] button, button[data-node="${CSS.escape(selected)}"]`)?.focus({ preventScroll: true })
    byKey.current = false
    setPanel(null)
    setSelected(null)
    setKind(null)
  }, [selected])
  const press = (id, now) => {
    if (by[id]?.kind === 'more') {
      close()
      setMore(more === id ? null : id)
    } else choose(id, now)
  }
  // From the list or a card: the node may be waiting behind a "more" node.
  const pick = (id) => {
    if (!by[id]) {
      const n = full.nodes.find((x) => x.id === id)
      const area = graph.nodes.find((x) => x.kind === 'more' && x.name === (n.kind === 'topic' ? 'Topics' : n.area || 'Skills'))
      if (area) setMore(area.id)
    }
    byKey.current = true
    choose(id, true)
  }
  const pin = useCallback((id, on, tell = true) => {
    if (tell) web.current?.pin(id, on)
    setPins((p) => (on ? [...p.filter((x) => x !== id), id] : p.filter((x) => x !== id)))
  }, [])

  // the engine lives longer than one render, so it calls whatever these are now
  const act = useRef({})
  act.current = {
    press: (id) => press(id, false),
    hold: setHeld,
    pin: (id, on) => {
      clearTimeout(wait.current)
      if (panel !== 'card') setSelected(null)
      pin(id, on, false)
    },
    blank: close,
    travel: () => (travelled.current = true),
  }

  /* --------------------------------------------------------------- set up */

  useEffect(() => {
    const width = () => {
      const w = root.current?.clientWidth || window.innerWidth
      setSize(w < 600 ? 'phone' : w < 900 ? 'tablet' : 'desktop')
    }
    width()
    setTouch(window.matchMedia('(pointer: coarse)').matches)
    const watch = new ResizeObserver(width)
    watch.observe(root.current)
    let gone = false
    // labels are measured, so wait for their typeface, but not for ever
    Promise.race([document.fonts?.ready, new Promise((r) => setTimeout(r, 1500))]).then(() => {
      if (!gone && document.createElement('canvas').getContext('2d')) setReady(true)
    })
    return () => {
      gone = true
      watch.disconnect()
      clearTimeout(wait.current)
    }
  }, [])

  useEffect(() => {
    const before = document.body.style.background
    document.body.style.background = colors.ground
    return () => {
      document.body.style.background = before
    }
  }, [colors])

  const measure = useCallback(() => {
    const small = size === 'phone'
    return graph.nodes.map((n) => {
      const el = world.current.querySelector(`[data-node="${CSS.escape(n.id)}"]`)
      if (n.kind === 'person') {
        const r = fitDisc(el, small)
        el.style.setProperty('--r', `${r}px`)
        return { id: n.id, kind: n.kind, el, r, w: 0, h: 0, s: 0 }
      }
      return { id: n.id, kind: n.kind, el, w: el.offsetWidth, h: el.offsetHeight, s: sizeOf(n, graph.near, small), from: n.from }
    })
  }, [graph, size])

  useIsoLayoutEffect(() => {
    if (!ready) return
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const on = Object.fromEntries(['press', 'hold', 'pin', 'blank', 'travel'].map((k) => [k, (...a) => act.current[k](...a)]))
    const w = new Web({ stage: stage.current, world: world.current, canvas: canvas.current, reduced: still, settled: settings?.burst === false, colors, on })
    web.current = w
    let last = [stage.current.clientWidth, stage.current.clientHeight]
    const watch = new ResizeObserver(() => {
      const now = [stage.current.clientWidth, stage.current.clientHeight]
      w.measureStage()
      // an address bar sliding away is not a new shape
      if (now[0] === last[0] && Math.abs(now[1] - last[1]) < 140) return
      last = now
      clearTimeout(w.later)
      w.later = setTimeout(() => w.again?.(), 160)
    })
    watch.observe(stage.current)
    return () => {
      watch.disconnect()
      clearTimeout(w.later)
      w.destroy()
      web.current = null
    }
  }, [ready, colors, settings])

  useIsoLayoutEffect(() => {
    if (!web.current) return
    const lay = () => web.current?.setGraph(graph, measure())
    web.current.again = lay
    lay()
    setPins((p) => p.filter((id) => by[id]))
  }, [ready, graph, measure, by, colors, settings])

  /* ------------------------------------------------------- what is darkened */

  const near = useCallback((id) => (graph.near[id] || []).map((n) => n.id), [graph])
  const common = useMemo(() => (pins.length > 1 ? shared(graph, pins) : []), [graph, pins])
  const lit = useMemo(() => {
    if (selected && by[selected]) return new Set([selected, ...near(selected)])
    if (kind) return new Set(graph.nodes.filter((n) => n.kind === kind || (kind === 'project' && n.kind === 'side')).map((n) => n.id))
    if (common.length) return new Set([...pins, ...common])
    return null
  }, [selected, kind, common, pins, near, graph, by])

  useEffect(() => {
    const roots = selected ? [selected, held, hover] : [held, hover, ...(kind ? [] : pins)]
    const dark = new Set()
    for (const l of graph.links) {
      const own = roots.includes(l.a) || roots.includes(l.b)
      const meet = !selected && common.length && pins.includes(l.a) !== pins.includes(l.b) && !common.includes(l.a) && !common.includes(l.b) && held !== l.a && held !== l.b && hover !== l.a && hover !== l.b
      if (own && !meet) dark.add(l.id)
    }
    web.current?.setLook({ selected: panel === 'card' ? selected : null, lit, dark })
  }, [ready, graph, selected, panel, held, hover, pins, common, lit, kind])

  useIsoLayoutEffect(() => {
    const w = web.current
    if (!w) return
    w.setCard(card.current)
    if (panel === 'card' && selected) {
      w.focus(selected, near(selected))
      if (byKey.current) card.current?.querySelector('h2')?.focus({ preventScroll: true })
    } else if (panel === 'outline') {
      if (at !== 'sheet') w.home()
      card.current?.querySelector('h2')?.focus({ preventScroll: true })
    } else if (!panel) {
      if (!travelled.current) w.home()
    }
    if (panel) travelled.current = false
  }, [panel, selected, near, at, ready])

  /* ------------------------------------------------------------- keyboard */

  const onKey = (e) => {
    if (e.key === 'Escape') {
      if (panel || selected || kind) {
        e.preventDefault()
        close()
      }
      return
    }
    const id = e.target.closest?.('[data-node]')?.dataset.node
    const w = web.current
    if (!id || !w || e.target.tagName !== 'BUTTON' || e.ctrlKey || e.metaKey || e.altKey) return
    const arrow = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]
    if (arrow) {
      e.preventDefault()
      if (e.shiftKey) return w.pan(-arrow[0] * 90, -arrow[1] * 90)
      const to = w.toward(id, near(id), ...arrow)
      if (to) world.current.querySelector(to === graph.me ? `[data-node="${graph.me}"] button` : `[data-node="${CSS.escape(to)}"]`)?.focus({ preventScroll: true })
    } else if (e.key.toLowerCase() === 'p' && id !== graph.me) pin(id, !pins.includes(id))
    else if (e.key === '+' || e.key === '=') w.zoom(1.25, undefined, undefined, true)
    else if (e.key === '-') w.zoom(0.8, undefined, undefined, true)
    else if (e.key === '0') w.fit()
  }
  const onFocus = (e) => {
    const id = e.target.closest('[data-node]')?.dataset.node
    if (id && e.target.matches(':focus-visible')) web.current?.reveal(id)
  }
  // presses made with a pointer are the engine's; what is left comes from a keyboard or from assistive technology
  const onClick = (id) => (e) => {
    if (e.detail !== 0) return
    byKey.current = true
    press(id, true)
  }

  /* -------------------------------------------------------------- caption */

  const name = (id) => by[id]?.name || ''
  const speak = held && held !== graph.me ? held : !panel && hover && hover !== graph.me ? hover : null
  let caption = touch ? 'Pull anything. Double-tap to pin it.' : 'Pull anything. Double-click to pin it.'
  if (speak && by[speak]?.kind === 'more') caption = by[speak].open ? 'Press to fold these away.' : `${by[speak].count} from ${by[speak].name}. Press to unfold.`
  else if (speak) {
    const own = near(speak).filter((x) => x !== graph.me && by[x]?.kind !== 'more')
    caption = own.length ? `${name(speak)} goes with ${few(own.map(name))}.` : name(speak)
  } else if (pins.length > 1) {
    const meet = common.filter((x) => x !== graph.me)
    caption = meet.length ? `${list(pins.map(name))} meet in ${few(meet.map(name))}.` : `${list(pins.map(name))} share nothing directly.`
  } else if (pins.length === 1) caption = `${name(pins[0])} is pinned. Pin another to see what they share.`

  const legend = groups(full).map(([title, l]) => [title, l[0].kind === 'side' ? 'project' : l[0].kind, l.length])
  const beads = full.contact.slice(0, 7)
  const me = by[graph.me]
  const chars = Array.from(me.name).length
  const vars = Object.fromEntries(Object.entries(colors).map(([k, v]) => [`--${k}`, v]))

  return (
    <div ref={root} className={`${s.root} ${fonts}`} data-live={ready || undefined} data-size={size} data-panel={panel ? (at === 'sheet' ? 'sheet' : 'side') : undefined} dir={rtl ? 'rtl' : undefined} style={vars} onKeyDown={onKey}>
      <noscript>
        <style>{`.${s.stage}{display:none}.${s.page}{animation:none!important;visibility:visible!important;height:auto!important;padding-block:64px!important}`}</style>
      </noscript>

      <Outline graph={full} live={ready} />

      <div
        ref={stage}
        className={s.stage}
        role="group"
        aria-label="Graph. Tab goes through the nodes, arrow keys follow the links, Enter opens a node, P pins it."
        onFocus={onFocus}
        onPointerOver={(e) => e.pointerType === 'mouse' && setHover(e.target.closest?.('[data-node]')?.dataset.node || null)}
        onPointerLeave={() => setHover(null)}
      >
        <canvas ref={canvas} aria-hidden="true" />
        <div ref={world} className={s.world}>
          {(ready ? graph.nodes : [me]).map((n) =>
            n.kind === 'person' ? (
              <div key={n.id} className={s.person} data-node={n.id} data-dim={(lit && !lit.has(n.id)) || undefined} data-on={selected === n.id || undefined}>
                <button type="button" onClick={onClick(n.id)} aria-label={`${n.name}. ${n.sentence} Open the story.`}>
                  <span data-text="">
                    <strong dir="auto" data-long={chars > 34 ? 'very' : chars > 18 ? 'yes' : undefined}>
                      {n.name}
                    </strong>
                    {n.sentence && <span dir="auto">{n.sentence}</span>}
                  </span>
                </button>
                {ready &&
                  beads.map((c, i) => (
                    <a key={i} href={c.href} className={s.bead} style={{ '--i': i - (beads.length - 1) / 2 }} aria-label={`${c.name}: ${c.text}`} title={c.name} draggable={false}>
                      <Icon c={c} />
                    </a>
                  ))}
              </div>
            ) : (
              <button
                key={n.id}
                type="button"
                className={s.node}
                data-node={n.id}
                data-kind={n.kind}
                data-dim={(lit && !lit.has(n.id)) || undefined}
                data-on={selected === n.id || undefined}
                data-held={held === n.id || undefined}
                data-meet={(!selected && common.includes(n.id)) || undefined}
                aria-label={
                  n.kind === 'more'
                    ? `${n.open ? 'Fold away' : 'Unfold'} ${n.count} skills: ${n.name}`
                    : `${n.name}, ${KINDS[n.kind].one}${n.when ? `, ${n.when}` : ''}, ${graph.near[n.id].length} ${graph.near[n.id].length === 1 ? 'link' : 'links'}${pins.includes(n.id) ? ', pinned' : ''}`
                }
                onClick={onClick(n.id)}
              >
                <Shape kind={n.kind} size={sizeOf(n, graph.near, size === 'phone')} pinned={pins.includes(n.id)} />
                <span className={s.label} dir="auto">
                  {n.label}
                  {n.sub && <small dir="auto">{n.sub}</small>}
                </span>
              </button>
            )
          )}
        </div>
      </div>

      {ready && (
        <>
          {legend.length > 1 && (
            <div className={s.legend} role="group" aria-label="Show one kind">
              {legend.map(([title, k, count]) => (
                <button
                  key={k}
                  type="button"
                  aria-pressed={kind === k}
                  onClick={() => {
                    const next = kind === k ? null : k
                    close()
                    setKind(next)
                  }}
                >
                  <Shape kind={k} size={k === 'skill' || k === 'topic' ? 13 : 16} />
                  {title} <small>{count}</small>
                </button>
              ))}
            </div>
          )}
          <p className={s.caption} aria-live={pins.length ? 'polite' : 'off'}>
            <span dir="auto">{caption}</span>
          </p>
          <div className={s.tools} inert={Boolean(panel) && at === 'sheet'}>
            <button type="button" aria-expanded={panel === 'outline'} onClick={() => (panel === 'outline' ? close() : (setSelected(null), setKind(null), setPanel('outline')))}>
              Outline
            </button>
            <button type="button" onClick={() => web.current?.fit()}>
              Fit
            </button>
            <button type="button" className={s.sign} aria-label="Zoom out" onClick={() => web.current?.zoom(0.8, undefined, undefined, true)}>
              −
            </button>
            <button type="button" className={s.sign} aria-label="Zoom in" onClick={() => web.current?.zoom(1.25, undefined, undefined, true)}>
              +
            </button>
            {pins.length > 0 && (
              <button
                type="button"
                className={s.free}
                onClick={() => {
                  pins.forEach((id) => web.current?.pin(id, false))
                  setPins([])
                }}
              >
                Let go of {pins.length === 1 ? 'the pin' : `${pins.length} pins`}
              </button>
            )}
          </div>
          {panel === 'card' && by[selected] && <Card ref={card} graph={graph} id={selected} at={at} pinned={pins.includes(selected)} onPick={pick} onPin={pin} onClose={close} />}
          {panel === 'outline' && <List ref={card} graph={full} at={at} onPick={pick} onClose={close} />}
        </>
      )}
    </div>
  )
}
