import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { fonts } from './fonts'
import { GLYPHS } from './glyphs'
import { Camera, MIN } from './camera'
import { layout, SPEED } from './layout'
import { build } from './model'
import Outline from './Outline'
import { aboutBlocks, Fold, standing, thingBlocks, Uses, Years } from './Text'
import s from './skill-tree.module.css'

const useIsoLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect
const HEX = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i
const RTL = /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufefc]/
const COLORS = ['slate', 'channel', 'glow', 'core', 'text', 'study']
const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

const Glyph = ({ name }) => (
  <svg viewBox="0 0 24 24" className={s.glyph} aria-hidden="true">
    <path d={GLYPHS[name]} />
  </svg>
)

// An engraved ring: a reeded edge, a lit band and a fine line inside it.
function Ring({ kind, children }) {
  return (
    <span className={s.ring} data-kind={kind}>
      <i className={s.halo} />
      <svg viewBox="0 0 100 100" aria-hidden="true">
        <circle className={s.disc} cx="50" cy="50" r="49" />
        <circle className={s.reed} cx="50" cy="50" r="45.5" pathLength="96" />
        <circle className={s.band} cx="50" cy="50" r="40" />
        <circle className={s.fine} cx="50" cy="50" r="34.5" />
        {(kind === 'limb' || kind === 'root') && <circle className={s.fine} cx="50" cy="50" r="31.5" />}
      </svg>
      {children}
    </span>
  )
}

// One lit channel: two soft edges, the glow and its bright core.
const Light = ({ g, t }) => (
  <g className={s.light} style={{ '--l': Math.ceil(g.length) + 2, '--t': `${t.toFixed(2)}s`, '--dur': `${(g.length / SPEED).toFixed(2)}s` }}>
    <path className={s.wash} d={g.d} />
    <path className={s.wash} d={g.d} />
    <path className={s.warm} d={g.d} />
    <path className={s.core} d={g.d} />
  </g>
)

export default function SkillTree({ resume, settings }) {
  const tree = useMemo(() => build(resume, settings), [resume, settings])
  const [view, setView] = useState(null) // { w, h, size, over }: the stage, once it has been measured
  const [sel, setSel] = useState(null) // the id of an open node, or of the job, project or course being traced
  const [cur, setCur] = useState('root') // the node the Tab key comes back to
  const [near, setNear] = useState('root')
  const [far, setFar] = useState(false)
  const [phase, setPhase] = useState('dark') // dark, pour, lit

  const frame = useRef(null)
  const stage = useRef(null)
  const world = useRef(null)
  const maker = useRef(null)
  const drawer = useRef(null)
  const plate = useRef(null)
  const cam = useRef(null)
  const back = useRef(null) // the view to go back to when a trace is closed
  const byKey = useRef(false)

  const map = useMemo(() => view && layout(tree, view.size), [tree, view?.size]) // eslint-disable-line react-hooks/exhaustive-deps
  const rtl = settings?.direction === 'rtl' || (settings?.direction !== 'ltr' && RTL.test(tree.name + tree.sentence.slice(0, 80)))
  const thing = sel ? tree.things[sel] : null
  const phone = view?.size === 'phone'

  // the panel is at least as large as the stage, so its slate always fills the opening view
  const panel = useMemo(() => {
    if (!map) return null
    const b = map.box
    // a sapling a little taller than the stage is shown whole, a little smaller
    const small = view.h / (b.bottom - b.top)
    const k = small > 0.8 && b.right - b.left <= view.w / small ? Math.min(1, small) : 1
    const w = Math.max(b.right - b.left, view.w / k)
    const h = Math.max(b.bottom - b.top, view.h / k)
    return { k, w, h, ox: Math.round(w / 2), oy: Math.round(h - b.bottom) }
  }, [map, view])

  /* ---------------------------------------------------------- what is lit */

  const lit = useMemo(() => {
    if (!sel || !map) return null
    const on = new Set()
    const t = tree.things[sel]
    if (t) {
      tree.limbs.forEach((l) => l.nodes.forEach((n) => n.uses.some((u) => u.id === sel) && on.add(n.id)))
      if (t.kind === 'project') on.add(sel)
      else tree.projects.forEach((p) => p.jobs.includes(sel) && on.add(p.id))
    } else if (sel === 'root') on.add('root')
    else {
      on.add(sel)
      const limb = tree.limbs.find((l) => l.id === sel)
      if (limb) limb.nodes.forEach((n) => on.add(n.id))
      else tree.projects.forEach((p) => p.home === sel && on.add(p.id))
    }
    if (t && !on.size) return null // nothing to trace: the tree stays lit
    const goals = [...on]
    const ways = new Map()
    goals.forEach((id) =>
      map.route(id).forEach(({ g, t: at }) => {
        // a diamond is lit from the skills that are lit, not from every skill it could hang on
        if (g.tier === 4 && !on.has(g.from)) return
        if (!ways.has(g.id)) ways.set(g.id, { g, t: at })
      })
    )
    // and so is every node the light passes on its way
    ways.forEach(({ g }) => on.add(g.tier === 3 ? g.from : g.to))
    on.add('root')
    return { on, goals, ways: [...ways.values()] }
  }, [sel, map, tree])

  // when a project is traced, dotted channels from its other skills as well
  const strings = useMemo(() => {
    if (!map || thing?.kind !== 'project') return []
    const to = map.nodes[thing.id]
    return (thing.used || [])
      .filter((id) => id !== thing.home && map.nodes[id])
      .map((id) => {
        const a = map.nodes[id]
        const sag = Math.max(a.y, to.y) + 40 + Math.abs(a.x - to.x) * 0.12
        return `M${a.x} ${a.y + a.r}C${a.x} ${sag} ${to.x} ${sag} ${to.x} ${to.y + 13}`
      })
  }, [map, thing])

  /* -------------------------------------------------------------- the view */

  const place = useCallback((n) => ({ x: panel.ox + n.x, y: panel.oy + n.y }), [panel])

  // Where the plate of a node goes: beside it, on the side its name is on, or under it when there is no room there.
  const settle = useCallback(
    (id) => {
      const n = map.nodes[id]
      const p = place(n)
      const wide = Math.min(phone ? 366 : 348, view.w - 24)
      if (phone) return { at: 'under', x: p.x, y: p.y + n.r + (n.plate ? 10 : n.tag ? 24 + n.tag.length * 21 : 16), wide }
      const side = rtl ? -1 : n.side && n.label !== 'top' ? n.side : 1
      const x = p.x + side * (n.r + (n.limb ? 42 : 20))
      const out = side < 0 ? wide - x : x + wide - panel.w
      if (view.size === 'tablet' && out > 0 && id !== 'root') return { at: 'under', x: Math.max(wide / 2 + 16, Math.min(panel.w - wide / 2 - 16, p.x)), y: p.y + n.r + (n.tag ? 60 : 18), wide }
      return { at: side < 0 ? 'left' : 'right', x, y: id === 'root' ? p.y + 70 : p.y - 44, wide }
    },
    [map, place, panel, view, phone, rtl]
  )

  // what a node takes up, with its name
  const extent = useCallback(
    (id) => {
      const n = map.nodes[id]
      const p = place(n)
      const { gap, label } = map.P
      const b = { l: p.x - n.r - 6, r: p.x + n.r + 6, t: p.y - n.r - 6, b: p.y + n.r + 6 }
      if (n.tag) return { l: p.x - 84, r: p.x + 84, t: b.t, b: b.b + 56 }
      if (n.plate) return { l: p.x - n.plate.w / 2, r: p.x + n.plate.w / 2, t: b.t, b: p.y + n.plate.y + n.plate.h }
      if (n.label === 'top') return { l: p.x - 80, r: p.x + 80, t: b.t - 46, b: b.b }
      if (!n.side) return { l: p.x - 80, r: p.x + 80, t: b.t, b: b.b + 40 }
      const wide = n.diamond ? label * 0.9 : gap + label
      if (n.side > 0) b.r += wide
      else b.l -= wide
      return b
    },
    [map, place]
  )
  const union = (list) => list.reduce((a, b) => ({ l: Math.min(a.l, b.l), r: Math.max(a.r, b.r), t: Math.min(a.t, b.t), b: Math.max(a.b, b.b) }))

  // the view that shows a box within part of the stage, no larger than life
  const fit = useCallback((b, room, max = 1) => {
    const k = Math.max(MIN, Math.min(max, (room.r - room.l) / (b.r - b.l), (room.b - room.t) / (b.b - b.t)))
    return { k, x: (room.l + room.r) / 2 - ((b.l + b.r) / 2) * k, y: (room.t + room.b) / 2 - ((b.t + b.b) / 2) * k }
  }, [])

  const home = useCallback(() => {
    const low = map.roots ? Math.min(map.roots, map.foot + (phone ? 112 : 130)) : map.box.bottom
    const { k } = panel
    return { k, x: view.w / 2 - panel.ox * k, y: view.h - (panel.oy + (k < 1 ? map.box.bottom : low)) * k }
  }, [map, view, panel, phone])

  const whole = useCallback(() => {
    const pad = phone ? 6 : 16
    return fit({ l: 0, r: panel.w, t: 0, b: panel.h }, { l: pad, r: view.w - pad, t: pad, b: view.h - pad })
  }, [fit, panel, view, phone])

  useIsoLayoutEffect(() => {
    const measure = () => {
      const f = frame.current.getBoundingClientRect()
      const b = stage.current.getBoundingClientRect()
      const m = maker.current?.getBoundingClientRect()
      if (!b.width || !b.height) return
      const next = { w: Math.round(b.width), h: Math.round(b.height), size: f.width < 600 ? 'phone' : f.width < 1100 ? 'tablet' : 'desktop', over: m ? Math.max(0, Math.round(b.bottom - m.top)) : 0 }
      setView((v) => (v && v.w === next.w && v.h === next.h && v.size === next.size && v.over === next.over ? v : next))
    }
    measure()
    const seen = new ResizeObserver(measure)
    seen.observe(frame.current)
    seen.observe(stage.current)
    return () => seen.disconnect()
  }, [])

  const paint = useRef(null)
  useIsoLayoutEffect(() => {
    paint.current = (c) => {
      if (!world.current || !map) return
      world.current.style.transform = `translate3d(${c.x.toFixed(2)}px, ${c.y.toFixed(2)}px, 0) scale(${c.k.toFixed(4)})`
      world.current.style.setProperty('--k', c.k.toFixed(4))
      world.current.style.setProperty('--ls', Math.min(1.7, Math.max(1, (phone ? 0.76 : 0.8) / c.k)).toFixed(3))
      setFar(c.k < 0.62)
      const mid = { x: (view.w / 2 - c.x) / c.k - panel.ox, y: (view.h / 2 - c.y) / c.k - panel.oy }
      // the root as long as it is in sight, then whichever limb is nearest the middle
      const low = c.y + panel.oy * c.k
      let best = 'root'
      let least = low > 0 && low < view.h - 30 && Math.abs(mid.x) < view.w / 2 ? 0 : Infinity
      for (const n of Object.values(map.nodes)) {
        const d = Math.hypot(mid.x - n.x, mid.y - n.y)
        if (n.limb && d < least) [best, least] = [n.limb, d]
      }
      setNear(best)
    }
  })

  useEffect(() => {
    const c = new Camera(stage.current, (v) => paint.current?.(v))
    c.still = calm
    cam.current = c
    return () => c.destroy()
  }, [])

  // first sight, and again whenever the stage changes shape
  const shown = useRef('')
  useEffect(() => {
    const c = cam.current
    if (!map || !c) return
    const key = `${view.w}x${view.h}`
    const legend = phone ? 20 : 170
    c.limits = (k) => {
      const [w, h] = [panel.w * k, panel.h * k]
      const [mx, my] = [40, 40]
      const x = w <= view.w ? [(view.w - w) / 2 - mx, (view.w - w) / 2 + legend] : [view.w - w - mx, legend]
      const y = h <= view.h ? [(view.h - h) / 2 - my, (view.h - h) / 2 + my] : [view.h - h - my, my]
      return [...x, ...y]
    }
    if (shown.current === key) return
    shown.current = key
    c.set(home())
    if (phase === 'dark') setPhase(settings?.pour === false || calm() ? 'lit' : 'pour')
  }, [map, view, panel, phone, home, phase, settings])

  useEffect(() => {
    if (phase !== 'pour' || !map) return
    const id = setTimeout(() => setPhase('lit'), (map.done + 0.6) * 1000)
    return () => clearTimeout(id)
  }, [phase, map])

  // the page behind the frame takes the slate's colour
  useEffect(() => {
    const before = document.body.style.background
    document.body.style.background = getComputedStyle(frame.current).getPropertyValue('--slate')
    return () => {
      document.body.style.background = before
    }
  }, [])

  // whatever has just been opened is brought into view
  useIsoLayoutEffect(() => {
    const c = cam.current
    if (!sel || !map || !c) return
    if (thing) {
      const tall = drawer.current ? drawer.current.offsetHeight : 0
      if (byKey.current) drawer.current?.querySelector('h3')?.focus({ preventScroll: true })
      if (!lit) return
      const room = { l: phone ? 8 : 196, r: view.w - (phone ? 8 : 20), t: 14, b: view.h - tall - 14 }
      // the limbs its light comes up through belong to the shape as well
      const b = union([...lit.on].filter((id) => id !== 'root').map(extent))
      const seen = c.k > 0.9 && b.l * c.k + c.x > room.l && b.r * c.k + c.x < room.r && b.t * c.k + c.y > room.t && b.b * c.k + c.y < room.b
      if (!seen) c.go(fit(b, room), true)
      return
    }
    const n = map.nodes[sel]
    const p = place(n)
    if (phone) return c.go({ k: 1, x: view.w / 2 - p.x, y: 70 - p.y }, true)
    const box = plate.current
    const [w, h] = [box.offsetWidth, box.offsetHeight]
    const g = settle(sel)
    const x = g.at === 'left' ? g.x - w : g.at === 'under' ? g.x - w / 2 : g.x
    const y = sel === 'root' ? g.y - h : g.y
    const need = { l: Math.min(x, p.x - n.r), r: Math.max(x + w, p.x + n.r), t: Math.min(y, p.y - n.r), b: Math.max(y + h, p.y + n.r) }
    // as little movement as shows all of it, clear of the legend and the maker's plate
    const at = c.k === 1 ? c : { x: view.w / 2 - p.x, y: view.h / 2 - p.y }
    const push = (v, a, b, from, to) => v + Math.max(0, from - (a + v)) - Math.max(0, b + v - to)
    c.go({ k: 1, x: push(at.x, need.l, need.r, 196, view.w - 20), y: push(at.y, need.t, need.b, 18, view.h - Math.max(18, view.over + 14)) }, true)
  }, [sel]) // eslint-disable-line react-hooks/exhaustive-deps

  /* ------------------------------------------------------------- choosing */

  const open = useCallback((id, key = false) => {
    const c = cam.current
    byKey.current = key
    setSel((old) => {
      if (!old && c) back.current = { x: c.x, y: c.y, k: c.k }
      return old === id ? old : id
    })
    if (!id.startsWith('job') && !id.startsWith('study')) setCur(id)
  }, [])

  const close = useCallback(() => {
    if (!sel) return
    const inside = plate.current?.contains(document.activeElement) || drawer.current?.contains(document.activeElement)
    const old = sel
    setSel(null)
    const c = cam.current
    if (tree.things[old] && back.current) c.go({ ...back.current, k: 1 })
    else c.go({ x: c.x, y: c.y, k: c.k })
    if (inside) requestAnimationFrame(() => frame.current?.querySelector(`[data-node="${old}"], [data-chip="${old}"]`)?.focus({ preventScroll: true }))
  }, [sel, tree])

  useEffect(() => {
    const esc = (e) => e.key === 'Escape' && close()
    window.addEventListener('keydown', esc)
    return () => window.removeEventListener('keydown', esc)
  }, [close])

  const reveal = useCallback(
    (id) => {
      const c = cam.current
      const b = extent(id)
      const m = phone ? 24 : 60
      const sx = [b.l * c.k + c.x, b.r * c.k + c.x]
      const sy = [b.t * c.k + c.y, b.b * c.k + c.y]
      const dx = Math.max(0, m - sx[0]) - Math.max(0, sx[1] - view.w + m)
      const dy = Math.max(0, 24 - sy[0]) - Math.max(0, sy[1] - view.h + 24)
      if (dx || dy) c.go({ k: c.k, x: c.x + dx, y: c.y + dy }, true)
    },
    [extent, view, phone]
  )

  // the arrow keys follow the channels
  const kin = useMemo(() => {
    if (!map) return null
    const up = {}
    const kids = { root: [...map.order] }
    const hang = (id) => tree.projects.filter((p) => p.home === id).map((p) => p.id)
    for (const l of tree.limbs) {
      up[l.id] = 'root'
      const across = (a, b) => map.nodes[a].x - map.nodes[b].x || map.nodes[b].y - map.nodes[a].y
      kids[l.id] = l.nodes.filter((n) => !n.parent).map((n) => n.id).sort(across)
      for (const n of l.nodes) {
        up[n.id] = n.parent || l.id
        kids[n.id] = [...l.nodes.filter((k) => k.parent === n.id).map((k) => k.id), ...hang(n.id)]
      }
    }
    for (const p of tree.projects) {
      up[p.id] = p.home || 'root'
      if (!p.home) kids.root.push(p.id)
    }
    return { up, kids }
  }, [map, tree])

  const onKey = (e) => {
    const id = e.target.closest?.('[data-node]')?.dataset.node
    if (!id || !kin || e.altKey || e.ctrlKey || e.metaKey) return
    let to
    if (e.key === 'ArrowUp') to = kin.kids[id]?.[0]
    else if (e.key === 'ArrowDown') to = kin.up[id]
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      const row = kin.kids[kin.up[id]] || []
      to = row[row.indexOf(id) + (e.key === 'ArrowRight' ? 1 : -1)]
    } else return
    e.preventDefault()
    if (!to) return
    if (sel) setSel(null)
    setCur(to)
    frame.current.querySelector(`[data-node="${to}"]`)?.focus({ preventScroll: true })
    reveal(to)
  }

  const jump = (id) => {
    if (sel) setSel(null)
    const c = cam.current
    if (id === 'root') return c.go(home())
    const limb = tree.limbs.find((l) => l.id === id)
    const b = union([id, ...limb.nodes.map((n) => n.id)].map(extent))
    const room = { l: phone ? 56 : 190, r: view.w - (phone ? 0 : 20), t: 20, b: view.h - Math.max(16, view.over + 14) }
    // at full size, from the limb's own node upwards when all of it does not fit
    const y = b.b - b.t > room.b - room.t ? room.b - b.b : (room.t + room.b) / 2 - (b.t + b.b) / 2
    c.go({ k: 1, x: (room.l + room.r) / 2 - (b.l + b.r) / 2, y }, true)
  }

  /* -------------------------------------------------------------- drawing */

  const style = {}
  for (const c of COLORS) if (HEX.test(settings?.colors?.[c] || '')) style[`--${c}`] = settings.colors[c]

  const state = (id) => (lit ? (lit.on.has(id) ? 'hot' : 'dim') : 'lit')
  const onThing = (id) => open(id, byKey.current || document.activeElement?.matches?.(':focus-visible'))
  const button = (id) => ({
    type: 'button',
    'data-node': id,
    'data-state': state(id),
    'aria-expanded': sel === id,
    tabIndex: cur === id ? 0 : -1,
    onClick: (e) => (sel === id ? close() : open(id, e.detail === 0)),
    onFocus: () => setCur(id),
  })
  const spot = (id) => {
    const n = map.nodes[id]
    const p = place(n)
    return { left: p.x, top: p.y, '--r': `${n.r}px`, '--t': `${(n.t || 0).toFixed(2)}s` }
  }

  const plateFor = (id, title, children) => {
    const g = settle(id)
    const most = phone ? view.h - 70 - (g.y - place(map.nodes[id]).y) - 12 : Math.min(620, view.h - 18 - Math.max(18, view.over + 14))
    return (
      <section
        ref={plate}
        className={s.plate}
        data-at={g.at}
        data-foot={id === 'root' && !phone ? '' : undefined}
        data-far={map.nodes[id].limb && g.at !== 'under' ? '' : undefined}
        data-still=""
        dir={rtl ? 'rtl' : undefined}
        aria-label={title}
        style={{ left: g.x, top: g.y, '--most': `${Math.max(180, most)}px`, '--wide': `${g.wide}px`, '--pin': `${place(map.nodes[id]).x - g.x}px` }}
      >
        <div className={s.scroll}>
          <h3 dir="auto">{title}</h3>
          {children}
        </div>
        <Close onClick={close} />
      </section>
    )
  }
  const named = (id) => tree.limbs.flatMap((l) => l.nodes).find((k) => k.id === id) || tree.things[id]
  const picks = (ids) => <Pick items={ids.map(named)} onPick={open} />

  const project = (id) => {
    const p = tree.things[id]
    const n = map.nodes[id]
    return (
      <li key={id}>
        <button {...button(id)} className={s.gem} data-side={n.side} data-own={p.side || undefined} style={spot(id)}>
          <span className={s.diamond}>
            <i />
          </span>
          <Name lines={n.lines} full={p.name} />
        </button>
      </li>
    )
  }

  const skill = (n, limb) => {
    const at = map.nodes[n.id]
    const kids = limb.nodes.filter((k) => k.parent === n.id)
    const hung = tree.projects.filter((p) => p.home === n.id)
    const line = n.kind === 'skill' ? standing(tree, n) : ''
    return (
      <li key={n.id}>
        <button {...button(n.id)} className={s.node} data-label={at.label} data-side={at.side} data-study={n.studied || undefined} data-under={(sel === n.id && settle(n.id).at === 'under') || undefined} style={spot(n.id)}>
          <Ring kind={n.kind}>{n.kind === 'plus' ? <Plus /> : <Glyph name={n.glyph} />}</Ring>
          <Name lines={at.lines} full={n.name} />
          {n.studied && <span className={s.sr}>, first learned in study</span>}
        </button>
        {sel === n.id &&
          plateFor(n.id, n.kind === 'plus' ? `${n.rest.length} more in ${limb.name}` : n.name, <>
            {line && <p className={s.standing}>{line}</p>}
            {n.kind === 'plus' ? (
              <ul className={s.rest}>
                {n.rest.map((r) => (
                  <li key={r.id}>
                    <b dir="auto">{r.name}</b>
                    {r.uses.filter((u) => tree.things[u.id].name !== r.name).length > 0 && <span className={s.sub}>{r.uses.map((u) => tree.things[u.id].name).join(', ')}</span>}
                    {tree.from === 'titles' && tree.things[r.uses[0]?.id]?.when && <Years>{tree.things[r.uses[0].id].when}</Years>}
                  </li>
                ))}
              </ul>
            ) : (
              <Uses tree={tree} uses={n.uses} onThing={onThing} titles={tree.from === 'titles' && (n.duty ? 'Done at' : 'The job')} />
            )}
          </>)}
        {(kids.length > 0 || hung.length > 0) && (
          <ul>
            {kids.map((k) => skill(k, limb))}
            {hung.map((p) => project(p.id))}
          </ul>
        )}
      </li>
    )
  }

  const root = map?.nodes.root
  // the legend marks the limb of the open node, or else the one in view
  const here = far ? '' : (map && !thing && (map.nodes[sel]?.limb || (map.nodes[sel]?.tag && sel))) || near
  // with a tree made of job titles the nodes are the duties just read, so they are not listed again
  const lamps = lit && tree.from === 'skills' ? lit.goals.filter((id) => !tree.things[id]) : []

  return (
    <div ref={frame} className={`${s.frame} ${fonts}`} style={style} data-size={view?.size} data-ready={map ? '' : undefined}>
      <noscript>
        <style dangerouslySetInnerHTML={{ __html: `.${s.outline}{visibility:visible!important}` }} />
      </noscript>
      <Outline tree={tree} />

      <main ref={stage} className={s.stage} onClick={(e) => !e.target.closest('button, a, [data-still]') && close()} onKeyDown={onKey}>
        {map && (
          <div ref={world} className={s.world} data-phase={phase} data-far={far || undefined} data-traced={thing && lit ? '' : undefined} style={{ width: panel.w, height: panel.h }}>
            <svg className={s.channels} width={panel.w} height={panel.h} viewBox={`${-panel.ox} ${-panel.oy} ${panel.w} ${panel.h}`} aria-hidden="true">
              <g className={s.setting}>
                <path d={`M0 ${-panel.oy + 26}V${root.plate.y + root.plate.h}`} />
                {tree.limbs.length > 0 && [1, 2, 3, 4, 5, 6, 7].map((i) => <circle key={i} cx="0" cy="0" r={map.P.rise + (i - 1) * map.P.row} />)}
              </g>
              <path className={s.cut} d={map.segs.map((g) => g.d).join('')} />
              <path className={s.edge} d={map.segs.map((g) => g.d).join('')} />
              <path className={s.groove} d={map.segs.map((g) => g.d).join('')} />
              <path className={s.dots} d={map.hooks.map((g) => g.d).join('')} />
              <g className={s.all} data-dim={lit ? '' : undefined}>
                {map.segs.map((g) => (
                  <Light key={g.id} g={g} t={g.t} />
                ))}
                {map.hooks.map((g) => (
                  <path key={g.id} className={s.litDots} style={{ '--t': `${g.t.toFixed(2)}s` }} d={g.d} />
                ))}
              </g>
              {lit && (
                <g key={sel} className={s.trace}>
                  {lit.ways.map(({ g, t }) =>
                    map.hooks.includes(g) ? (
                      <path key={g.id} className={s.litDots} style={{ '--t': `${t.toFixed(2)}s` }} d={g.d} />
                    ) : (
                      <g key={g.id}>
                        <Light g={g} t={t} />
                        <path className={s.head} style={{ '--l': Math.ceil(g.length) + 40, '--t': `${t.toFixed(2)}s`, '--dur': `${(g.length / SPEED).toFixed(2)}s` }} d={g.d} />
                      </g>
                    )
                  )}
                  {strings.map((d, i) => (
                    <path key={i} className={s.litDots} style={{ '--t': '.8s' }} d={d} />
                  ))}
                </g>
              )}
            </svg>

            {map.words && (
              <p className={s.words} dir="auto" data-under={phone || undefined} style={{ left: panel.ox + map.words.x, top: panel.oy + map.words.y, width: map.words.w }}>
                {tree.sentence}
              </p>
            )}
            {!phone && tree.where && (
              <p className={s.where} dir="auto" style={{ right: panel.w - panel.ox + map.words?.x || panel.w - panel.ox + map.P.root + 34, top: panel.oy - 5 }}>
                {tree.where}
              </p>
            )}

            <ul className={s.tree} aria-label="Skill tree. Arrow keys follow the channels, Enter opens a node, Escape closes it.">
              <li>
                <h1>
                  <button {...button('root')} className={s.root} style={spot('root')}>
                    <Ring kind="root">
                      <span className={s.initials} aria-hidden="true">
                        {tree.initials}
                      </span>
                    </Ring>
                    <span className={s.nameplate} style={{ width: root.plate.w, height: root.plate.h, top: root.plate.y, fontSize: root.plate.size }}>
                      <Rivets />
                      <span className={s.sr}>{tree.name}</span>
                      <span aria-hidden="true">
                        {root.plate.name.map((l, i) => (
                          <span key={i} dir="auto">
                            {l}
                          </span>
                        ))}
                      </span>
                      {root.plate.role.length > 0 && (
                        <small aria-hidden="true">
                          {root.plate.role.map((l, i) => (
                            <span key={i} dir="auto">
                              {l}
                            </span>
                          ))}
                        </small>
                      )}
                    </span>
                  </button>
                </h1>
                {sel === 'root' &&
                  plateFor('root', tree.name, <>
                    {(tree.label || tree.where) && (
                      <p className={s.standing} dir="auto">
                        {[tree.label, tree.where].filter(Boolean).join(', ')}
                      </p>
                    )}
                    <Fold blocks={aboutBlocks(tree)} />
                    <Uses tree={tree} uses={tree.studies.map((e) => ({ id: e.id }))} onThing={onThing} />
                  </>)}
                <ul>
                  {map.order.map((id) => {
                    const limb = tree.limbs.find((l) => l.id === id)
                    return (
                      <li key={id}>
                        <h2>
                          <button {...button(id)} className={s.limb} style={spot(id)}>
                            <Ring kind="limb">
                              <Glyph name={limb.glyph} />
                            </Ring>
                            <span className={s.tag}>
                              <Name lines={map.nodes[id].tag} full={limb.name} />
                            </span>
                          </button>
                        </h2>
                        {sel === id && plateFor(id, limb.name, picks(limb.nodes.map((n) => n.id)))}
                        <ul>{limb.nodes.filter((n) => !n.parent).map((n) => skill(n, limb))}</ul>
                      </li>
                    )
                  })}
                  {tree.projects.filter((p) => !p.home).map((p) => project(p.id))}
                </ul>
              </li>
            </ul>
          </div>
        )}
      </main>

      {map && (
        <nav className={s.legend} aria-label="Limbs" data-away={(phone && sel) || undefined} data-up={thing ? '' : undefined} style={{ '--up': `calc(100% - ${view.h - 118}px)` }}>
          <ul>
            {map.order.map((id) => {
              const l = tree.limbs.find((k) => k.id === id)
              return (
                <li key={id}>
                  <button type="button" onClick={() => jump(id)} aria-current={here === id ? 'true' : undefined} title={phone ? l.name : undefined}>
                    <Glyph name={l.glyph} />
                    <span dir="auto">{l.name}</span>
                  </button>
                </li>
              )
            })}
            <li>
              <button type="button" onClick={() => jump('root')} aria-current={here === 'root' ? 'true' : undefined}>
                <b aria-hidden="true">{tree.initials}</b>
                <span>Root</span>
              </button>
            </li>
            <li>
              <button type="button" onClick={() => (setSel(null), cam.current.go(far || cam.current.k < 0.98 ? home() : whole(), true))} title={phone ? 'Whole tree' : undefined}>
                <svg viewBox="0 0 24 24" className={s.glyph} aria-hidden="true">
                  <path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5" />
                </svg>
                <span>Whole tree</span>
              </button>
            </li>
          </ul>
        </nav>
      )}

      {map && !phone && !thing && !(view.size === 'tablet' && map.roots > 0) && (
        <aside className={s.key} style={{ bottom: `calc(100% - ${view.h - 14}px)` }}>
          <dl>
            {tree.projects.length > 0 && (
              <div>
                <dt data-key="project" />
                <dd>A project</dd>
              </div>
            )}
            {tree.limbs.some((l) => l.nodes.some((n) => n.studied)) && (
              <div>
                <dt data-key="study" />
                <dd>First learned in study</dd>
              </div>
            )}
          </dl>
          <p>Drag the panel to look around. Open any node.</p>
        </aside>
      )}

      {(tree.jobs.length > 0 || thing) && (
        <footer className={s.foot} data-empty={!tree.jobs.length || undefined}>
          {tree.jobs.length > 0 && (
            <section aria-label="Experience" className={s.rail}>
              <ul>
                {tree.jobs.map((j) => {
                  const node = sel && !thing && tree.limbs.flatMap((l) => l.nodes).find((n) => n.id === sel)
                  const used = node ? node.uses.some((u) => u.id === j.id) : false
                  return (
                    <li key={j.id}>
                      <button type="button" data-chip={j.id} className={s.chip} aria-expanded={sel === j.id} data-on={used || undefined} onClick={(e) => (sel === j.id ? close() : open(j.id, e.detail === 0))}>
                        <b dir="auto">{j.name}</b>
                        <Years>{j.when}</Years>
                      </button>
                    </li>
                  )
                })}
              </ul>
            </section>
          )}
          {thing && map && (
            <section ref={drawer} className={s.drawer} data-kind={thing.kind} data-still="" aria-label={thing.name} dir={rtl ? 'rtl' : undefined}>
              <div className={s.scroll} key={thing.id}>
                <header>
                  <h3 dir="auto" tabIndex={-1}>
                    {thing.name}
                  </h3>
                  {thing.role && <p dir="auto">{thing.role}</p>}
                  <Years>{thing.when}</Years>
                  {thing.url && (
                    <a href={thing.url} target="_blank" rel="noreferrer">
                      Visit the site
                    </a>
                  )}
                </header>
                {(thing.text || thing.points.length > 0 || thing.tags?.length > 0) && (
                  <div>
                    <Fold blocks={thingBlocks(thing)} />
                    {thing.tags?.length > 0 && (
                      <p className={s.tags} dir="auto">
                        {thing.tags.join(', ')}
                      </p>
                    )}
                  </div>
                )}
                {(lamps.length > 0 || thing.jobs?.length > 0) && (
                  <div>
                    {lamps.length > 0 && (
                      <>
                        <h4>{thing.kind === 'study' ? 'Learned there' : 'Skills it called for'}</h4>
                        {picks(lamps)}
                      </>
                    )}
                    {thing.jobs?.length > 0 && (
                      <>
                        <h4>Done at</h4>
                        {picks(thing.jobs)}
                      </>
                    )}
                  </div>
                )}
              </div>
              <Close onClick={close} />
            </section>
          )}
        </footer>
      )}

      {tree.contact.length > 0 && (
        <address ref={maker} className={s.maker}>
          <Rivets />
          <ul>
            {tree.contact.map(([k, text, href], i) => (
              <li key={i}>
                <a href={href} title={text}>
                  <b>{k}</b>
                  <span>{text}</span>
                </a>
              </li>
            ))}
          </ul>
        </address>
      )}
    </div>
  )
}

const Pick = ({ items, onPick }) => (
  <ul className={s.picks}>
    {items.map((n) => (
      <li key={n.id}>
        <button type="button" onClick={(e) => onPick(n.id, e.detail === 0)} dir="auto">
          {n.name}
        </button>
      </li>
    ))}
  </ul>
)
const Name = ({ lines, full }) => (
  <span className={s.name}>
    <span className={s.sr}>{full}</span>
    {lines.map((l, i) => (
      <span key={i} aria-hidden="true" dir="auto">
        {l}
      </span>
    ))}
  </span>
)
const Plus = () => (
  <svg viewBox="0 0 24 24" className={s.glyph} aria-hidden="true">
    <path d="M12 5v14M5 12h14" />
  </svg>
)
const Rivets = () => (
  <>
    <i className={s.rivet} />
    <i className={s.rivet} />
    <i className={s.rivet} />
    <i className={s.rivet} />
  </>
)
const Close = ({ onClick }) => (
  <button type="button" className={s.close} onClick={onClick} aria-label="Close">
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M6 6l12 12M18 6L6 18" />
    </svg>
  </button>
)
