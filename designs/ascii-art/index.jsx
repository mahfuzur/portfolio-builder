import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Cousine } from 'next/font/google'
import { plainUrl } from '../../lib/format'
import { sampleName } from './banner.js'
import { BANNER_TICKS, still, TICK, Typist } from './engine.js'
import { across, gridFor, MEDIA, MODES, stage, usual } from './layout.js'
import { isRtl, model } from './model.js'
import { BASE } from './scene.js'
import s from './ascii-art.module.css'

const cousine = Cousine({ weight: ['400', '700'], preload: false, adjustFontFallback: false, variable: '--aa-cousine' })

const HEX = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i
const COLORS = { ground: '--ground', text: '--text', dim: '--dim', soft: '--soft', highlight: '--yellow', accent: '--coral', window: '--window' }
const CSS = { k0: s.k0, k1: '', k2: s.k2, k3: s.k3, k4: s.k4, win: s.win, odd: s.odd, box: s.box, h: s.h, v: s.v, tl: s.tl, tr: s.tr, bl: s.bl, br: s.br }
const useBrowserLayout = typeof window === 'undefined' ? useEffect : useLayoutEffect
const clamp = (v, a, b) => Math.min(b, Math.max(a, v))

/* ---------- the text of a window ---------- */

const Points = ({ items }) =>
  items.length > 0 && (
    <ul className={s.points}>
      {items.map((t, i) => (
        <li key={i} dir="auto">
          <span aria-hidden="true" data-k="2">
            {'* '}
          </span>
          {t}
        </li>
      ))}
    </ul>
  )

const Paras = ({ text }) =>
  text.map((t, i) => (
    <p key={i} dir="auto">
      {t}
    </p>
  ))

function Item({ item }) {
  return (
    <div className={s.item}>
      <h3 data-k="2" dir="auto">
        {item.title}
      </h3>
      {item.meta.length > 0 && (
        <p className={s.soft} data-k="4">
          {item.meta.join(' | ')}
        </p>
      )}
      <Paras text={item.text} />
      <Points items={item.points} />
      {item.url && (
        <p className={s.link}>
          <a href={item.url} data-k="2" dir="ltr">
            {plainUrl(item.url)}
          </a>
        </p>
      )}
    </div>
  )
}

function Body({ win }) {
  if (win.about)
    return (
      <>
        {win.line && (
          <p className={s.soft} data-k="4" dir="auto">
            {win.line}
          </p>
        )}
        {win.about.map((part, i) => (
          <div className={part.title ? `${s.item} ${s.run}` : s.item} key={i}>
            {part.title && <h3 data-k="2">{part.title}</h3>}
            <Paras text={part.text} />
          </div>
        ))}
      </>
    )
  if (win.groups)
    return (
      <div className={win.groups.length > 1 ? `${s.tree} ${s.pair}` : s.tree}>
        {win.groups.map((g, i) => (
          <div className={s.item} key={i}>
            {g.name && (
              <h3 data-k="2" dir="auto">
                {g.name}
              </h3>
            )}
            <ul>
              {g.keywords.map((k, n) => (
                <li key={n}>
                  <span aria-hidden="true" data-k="4" className={s.twig}>
                    {n < g.keywords.length - 1 ? '|-- ' : "'-- "}
                  </span>
                  <span dir="auto">{k}</span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    )
  if (win.links)
    return (
      <>
        {win.line && (
          <p className={s.soft} data-k="4" dir="auto">
            {win.line}
          </p>
        )}
        <dl className={s.links}>
          {win.links.map(([k, text, href], i) => (
            <div key={i}>
              <dt data-k="4">{k}</dt>
              <dd>
                <a href={href} data-k="2" dir="ltr">
                  {text}
                </a>
              </dd>
            </div>
          ))}
        </dl>
      </>
    )
  const items = win.items.map((item, i) => <Item key={i} item={item} />)
  return isShortList(win) ? <div className={`${s.tree} ${s.pair}`}>{items}</div> : items
}
// several entries that are little more than a name and a date stand in two columns
const isShortList = (win) => win.items?.length > 3 && win.items.every((x) => !x.text.length && !x.points.length)

/* ---------- windows and cells ---------- */

const markMore = (el) => el.parentElement.toggleAttribute('data-more', el.scrollHeight - el.clientHeight - el.scrollTop > 6)
const COARSE ='(pointer: coarse)'
const REDUCED = '(prefers-reduced-motion: reduce)'
const modeNow = () => (window.matchMedia(MEDIA.tall).matches ? 'tall' : window.matchMedia(MEDIA.wide).matches ? 'wide' : 'mid')

// What every cell under a window will say: its frame, and each letter of its text where the browser has set it.
function cellsOf(el, rect, origin, grid) {
  const { cw, ch } = grid
  const { w, h } = rect
  const cells = Array.from({ length: w * h }, (_, i) => {
    const x = i % w
    const y = Math.floor(i / w)
    const side = x === 0 || x === w - 1
    const end = y === 0 || y === h - 1
    const c = side && end ? (y ? (x ? '┘' : '└') : x ? '┐' : '┌') : side ? '│' : end ? '─' : ' '
    return [c, BASE, true]
  })
  const left = origin.left + rect.x * cw
  const top = origin.top + rect.y * ch
  const range = document.createRange()
  const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT)
  while (walk.nextNode()) {
    const node = walk.currentNode
    const holder = node.parentElement
    const scroller = holder.closest('[data-scroll]')
    const k = Number(holder.closest('[data-k]')?.dataset.k ?? BASE)
    let at = 0
    for (const c of node.data) {
      const from = at
      at += c.length
      if (/\s/.test(c)) continue
      range.setStart(node, from)
      range.setEnd(node, at)
      const r = range.getBoundingClientRect()
      if (!r.width) continue
      const x = Math.floor((r.left + Math.min(r.width, cw) / 2 - left) / cw)
      const y = Math.floor((r.top + r.height / 2 - top) / ch)
      if (scroller && y >= h - 1) break
      if (x < 0 || x >= w || y < 0 || y >= h || (scroller && y < 1)) continue
      // letters larger than a cell would not line up in the frame, so there they wait for the real ones
      if (grid.own && (y === 0 || y === h - 1)) continue
      cells[y * w + x] = [c, k, true]
    }
  }
  return cells
}

// Where a window goes, in cells: over a feature that stands alone, just above a post or a boat so that its
// neighbours stay in reach. Its size follows its text, up to 70 by 24 cells, and beyond that it scrolls.
function rectOf(el, win, feature, st, rtl) {
  const { grid, text } = st
  const { mode, cols, rows, keyRows, cw, ch } = grid
  const scroller = el.querySelector('[data-scroll]')
  const last = rows - keyRows
  const tall = mode === 'tall'
  const maxH = tall ? last - 3 : Math.min(mode === 'mid' ? 32 : 24, last - 2)
  const sizes = tall ? [[cols - 2, maxH]] : win.groups?.length > 1 || isShortList(win) ? [[70, maxH]] : [[52, 14], [60, 18], [70, maxH]]
  let w = 0
  let h = Infinity
  el.style.height = 'auto'
  for (const [width, good] of sizes) {
    const wide = Math.min(width, cols - 2)
    el.style.width = `${wide * cw}px`
    const high = Math.ceil((scroller.scrollHeight - 1) / ch) + 2
    // a broader window has to earn it by being a lower one
    if (high < h) [w, h] = [wide, high]
    if (h <= good) break
  }
  h = clamp(h, 5, maxH)
  const f = feature
  const many = win.part === 'jobs' || win.part === 'signpost' || win.part === 'projects' || win.part === 'fleet'
  let x = Math.round(f.x + f.w / 2 - w / 2)
  let y
  if (many) {
    // the road climbs away to one side, so its windows spread to the other
    if (!tall && (win.part === 'jobs' || win.part === 'signpost')) x = rtl ? f.x - 1 : f.x + f.w + 1 - w
    y = f.y - h
    if (y < 1) y = tall && f.y + f.h + h <= last ? f.y + f.h : 1
  } else {
    y = Math.round(f.y + f.h / 2 - h / 2)
    y = clamp(y, Math.min(text.end + 1, last - h), last - h)
  }
  x = tall ? 1 : clamp(x, 1, cols - 1 - w)
  y = clamp(y, 1, Math.max(1, last - h))
  return { x, y, w, h }
}

export default function AsciiArt({ resume, settings }) {
  const m = useMemo(() => model(resume, settings), [resume, settings])
  const rtl = useMemo(() => isRtl(resume, settings?.direction), [resume, settings])
  const prints = useMemo(() => MODES.map((mode) => ({ mode, st: usual(mode, m, rtl) })), [m, rtl])
  const byId = useMemo(() => new Map(m.windows.map((w) => [w.id, w])), [m])

  const [st, setSt] = useState(null) // the measured stage; null until scripts run
  const [open, setOpen] = useState(null) // { id, pinned }
  const [hot, setHot] = useState(null) // a window's id, or a section's
  const [read, setRead] = useState(() => new Set())
  const [moving, setMoving] = useState(settings?.idle !== false)
  const [still_, setStill] = useState(false) // the visitor asks for reduced motion

  const root = useRef(null)
  const probe = useRef(null)
  const pre = useRef(null)
  const typist = useRef(null)
  const patch = useRef(null) // the window now in the grid: { id, rect, patch }
  const now = useRef({}) // the latest of everything, for listeners
  const hits = useRef(new Map())
  const wins = useRef(new Map())
  const start = useRef(0)
  const pending = useRef({ timer: 0, from: null, back: null, focus: false })
  now.current = { st, open, m, rtl, byId }

  const featureOf = useCallback((id, stageNow) => {
    const w = now.current.byId.get(id)
    const i = w ? stageNow.scene.features.findIndex((f) => f.kind === w.part && f.i === w.i) : -1
    return [stageNow.scene.features[i], i]
  }, [])

  /* ---- measuring ---- */

  useBrowserLayout(() => {
    // the name may already be part typed by the stylesheet: go on from there
    const anim = root.current.querySelector(`.${s.name}`)?.getAnimations?.()[0]
    start.current = clamp(Math.floor((Number(anim?.currentTime) || 0) / TICK), 0, BANNER_TICKS)
    let size = ''
    const measure = (force) => {
      const W = root.current.clientWidth
      const H = probe.current.clientHeight
      const mode = modeNow()
      const coarse = window.matchMedia(COARSE).matches
      const next = [mode, W, H, coarse].join()
      if (!W || !H || (next === size && force !== true)) return
      size = next
      setSt(stage(gridFor(mode, W, H, coarse, m.sections.length), m, { rtl, sample: sampleName }))
    }
    measure()
    const watch = new ResizeObserver(measure)
    watch.observe(root.current)
    watch.observe(probe.current)
    let gone = false
    document.fonts?.ready.then(() => !gone && measure(true))
    return () => {
      gone = true
      watch.disconnect()
    }
  }, [m, rtl])

  // the page behind takes the colour of the grid
  useEffect(() => {
    const before = document.body.style.background
    document.body.style.background = getComputedStyle(root.current).getPropertyValue('--ground')
    const q = window.matchMedia(REDUCED)
    const ask = () => setStill(q.matches)
    ask()
    q.addEventListener('change', ask)
    return () => {
      document.body.style.background = before
      q.removeEventListener('change', ask)
    }
  }, [])

  /* ---- the grid ---- */

  const live = Boolean(st)
  useBrowserLayout(() => {
    if (!live) return
    const reduced = window.matchMedia(REDUCED).matches
    const t = new Typist(pre.current, now.current.st, CSS, { idle: settings?.idle !== false, reduced, typed: start.current })
    typist.current = t
    if (now.current.open) type(now.current.open.id)
    const eye = new IntersectionObserver(([e]) => t.setSeen(e.isIntersecting && !document.hidden))
    eye.observe(pre.current)
    const onHide = () => t.setSeen(!document.hidden)
    document.addEventListener('visibilitychange', onHide)
    return () => {
      eye.disconnect()
      document.removeEventListener('visibilitychange', onHide)
      t.stop()
      typist.current = null
      patch.current = null
    }
  }, [live, still_, settings])

  // puts the open window's text into cells; `at` is where the retyping starts
  const type = useCallback(
    (id, at) => {
      const t = typist.current
      const { st, byId, rtl } = now.current
      const el = wins.current.get(id)
      const [feature] = featureOf(id, st)
      if (!t || !el || !feature) return
      const { cw, ch } = st.grid
      el.removeAttribute('data-ready')
      const rect = rectOf(el, byId.get(id), feature, st, rtl)
      Object.assign(el.style, { left: `${rect.x * cw}px`, top: `${rect.y * ch}px`, width: `${rect.w * cw}px`, height: `${rect.h * ch}px` })
      const scroller = el.querySelector('[data-scroll]')
      scroller.scrollTop = 0
      markMore(scroller)
      const from = at || { x: feature.x + feature.w / 2, y: feature.y + feature.h / 2 }
      const cells = cellsOf(el, rect, pre.current.getBoundingClientRect(), st.grid)
      patch.current = { id, rect, patch: t.open(rect, cells, from, () => el.setAttribute('data-ready', '')) }
    },
    [featureOf]
  )

  const shown = open?.id
  useBrowserLayout(() => {
    if (!st || !shown) return
    type(shown, pending.current.from)
    pending.current.from = null
    if (pending.current.focus) wins.current.get(shown)?.focus({ preventScroll: true })
    pending.current.focus = false
  }, [shown, type]) // a new stage is dealt with below

  useBrowserLayout(() => {
    const t = typist.current
    if (!st || !t || t.st === st) return
    t.setStage(st)
    patch.current = null
    const id = now.current.open?.id
    if (!id) return
    type(id)
    const p = patch.current?.patch
    if (p) {
      p.t = p.goal
      p.told = true
      p.done?.()
      t.draw()
    }
  }, [st, type])

  useEffect(() => {
    const t = typist.current
    if (!t || !st) return
    const ids = []
    const add = (id) => {
      const i = featureOf(id, st)[1]
      if (i >= 0) ids.push(i)
    }
    for (const w of m.windows) if (w.id === hot || w.section === hot || w.id === shown) add(w.id)
    t.setHot(ids)
    t.setRead([...read].filter((id) => /^experience/.test(id)).map((id) => featureOf(id, st)[1]).filter((i) => i >= 0))
  }, [hot, shown, read, st, m, featureOf, still_])

  useEffect(() => {
    typist.current?.setIdle(moving)
  }, [moving, live, still_])

  /* ---- opening and closing ---- */

  // the window's cells take over again from the real text, as it is scrolled now, and then turn back to scenery
  const lift = useCallback(() => {
    const p = patch.current
    const t = typist.current
    if (!p || !t) return
    const el = wins.current.get(p.id)
    t.shut(p.patch, cellsOf(el, p.rect, pre.current.getBoundingClientRect(), now.current.st.grid))
    el.removeAttribute('data-ready')
    patch.current = null
  }, [])

  const show = useCallback(
    (id, { from = null, pinned = false, focus = false, back = null } = {}) => {
      window.clearTimeout(pending.current.timer)
      const cur = now.current.open
      if (back) pending.current.back = back
      if (cur?.id === id) {
        if (pinned && !cur.pinned) setOpen({ id, pinned })
        if (focus) wins.current.get(id)?.focus({ preventScroll: true })
        return
      }
      lift()
      pending.current.from = from
      pending.current.focus = focus
      setOpen({ id, pinned })
      setRead((r) => (r.has(id) ? r : new Set(r).add(id)))
    },
    [lift]
  )

  const close = useCallback(
    (refocus) => {
      window.clearTimeout(pending.current.timer)
      const cur = now.current.open
      if (!cur) return
      const inside = wins.current.get(cur.id)?.contains(document.activeElement)
      lift()
      setOpen(null)
      if (refocus || inside) (pending.current.back?.isConnected ? pending.current.back : hits.current.get(cur.id))?.focus({ preventScroll: true })
      pending.current.back = null
    },
    [lift]
  )

  const cellAt = (e) => {
    const b = pre.current.getBoundingClientRect()
    return { x: (e.clientX - b.left) / st.grid.cw, y: (e.clientY - b.top) / st.grid.ch }
  }

  const enter = (e, id) => {
    if (e.pointerType !== 'mouse') return
    setHot(id)
    window.clearTimeout(pending.current.timer)
    if (open?.pinned || open?.id === id) return
    const from = cellAt(e)
    pending.current.timer = window.setTimeout(() => show(id, { from }), 90)
  }
  const leave = (e) => {
    if (e.pointerType !== 'mouse') return
    setHot(null)
    window.clearTimeout(pending.current.timer)
    if (open && !open.pinned) pending.current.timer = window.setTimeout(() => close(false), 260)
  }
  const stay = (e) => {
    if (e.pointerType === 'mouse') window.clearTimeout(pending.current.timer)
  }
  const press = (e, id) => {
    e.preventDefault()
    // from the keyboard there is no pointer, and the text takes the focus so that it can be read and scrolled
    const keyed = e.detail === 0
    if (open?.id === id && open.pinned) close(keyed)
    else show(id, { from: keyed ? null : cellAt(e), pinned: true, focus: true, back: e.currentTarget })
  }
  // a letter, or a button of the key line: the road and the lake go on to the next post or boat each time
  const goTo = useCallback(
    (id, back) => {
      const list = now.current.m.sections.find((x) => x.id === id).windows
      const at = list.findIndex((w) => w.id === now.current.open?.id)
      if (at >= 0 && list.length === 1) close(true)
      else show(list[(at + 1) % list.length].id, { pinned: true, focus: true, back })
    },
    [close, show]
  )
  const turn = useCallback(
    (by) => {
      const w = now.current.byId.get(now.current.open?.id)
      const list = w ? now.current.m.sections.find((x) => x.id === w.section).windows : []
      if (list.length > 1) show(list[(list.indexOf(w) + by + list.length) % list.length].id, { pinned: true, focus: true })
      return list.length > 1
    },
    [show]
  )

  useEffect(() => {
    if (!live) return
    const onKey = (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.defaultPrevented) return
      if (/^(?:input|textarea|select)$/i.test(e.target.tagName) || e.target.isContentEditable) return
      if (e.key === 'Escape') return close(true)
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        if (turn((e.key === 'ArrowRight') === !now.current.rtl ? 1 : -1)) e.preventDefault()
        return
      }
      const sec = now.current.m.sections.find((x) => x.key === e.key.toLowerCase())
      if (!sec) return
      e.preventDefault()
      goTo(sec.id, root.current.querySelector(`[data-key="${sec.id}"]`))
    }
    const onDown = (e) => {
      if (now.current.open && !e.target.closest?.('[data-keep]')) close(false)
    }
    window.addEventListener('keydown', onKey)
    root.current.addEventListener('pointerdown', onDown)
    const el = root.current
    const wait = pending.current
    return () => {
      window.removeEventListener('keydown', onKey)
      el.removeEventListener('pointerdown', onDown)
      window.clearTimeout(wait.timer)
    }
  }, [live, close, goTo, turn])

  // a link made to work as a button answers the space bar too
  const onSpace = (e) => {
    if (e.key !== ' ') return
    e.preventDefault()
    e.currentTarget.click()
  }

  /* ---- the page ---- */

  const style = {}
  for (const [k, v] of Object.entries(COLORS)) if (HEX.test(settings?.colors?.[k] || '')) style[v] = settings.colors[k]
  prints.forEach(({ mode, st }) => {
    style[`--y-${mode}`] = st.text.y
    style[`--keys-${mode}`] = st.grid.keyRows
  })
  style['--across'] = across(m.sections.length)
  if (st) {
    const { grid, text } = st
    Object.assign(style, {
      '--cw': `${grid.cw}px`,
      '--ch': `${grid.ch}px`,
      '--font': `${grid.font}px`,
      '--size': `${grid.text}px`,
      '--line': `${grid.line}px`,
      '--step': `${grid.step}px`,
      '--rows': grid.rows,
      '--keys': grid.keyRows,
      '--ty': text.y,
      '--tx': text.x,
      '--tw': text.w,
    })
  }

  // the box of a hit in pixels, never smaller than a fingertip
  const hitStyle = (id) => {
    const [f] = featureOf(id, st)
    if (!f) return { display: 'none' }
    const { cw, ch, mode } = st.grid
    const least = mode === 'wide' ? 40 : 44
    const w = Math.max(f.w * cw, least)
    const h = Math.max(f.h * ch, least)
    return { left: (f.x + f.w / 2) * cw - w / 2, top: (f.y + f.h / 2) * ch - h / 2, width: w, height: h }
  }

  return (
    <div
      ref={root}
      className={`${s.root} ${cousine.variable}`}
      dir={rtl ? 'rtl' : 'ltr'}
      style={style}
      data-live={live ? '' : undefined}
      data-mode={st?.grid.mode}
      data-own={st?.grid.own ? '' : undefined}
      data-busy={open ? '' : undefined}
    >
      <div ref={probe} className={s.probe} aria-hidden="true" />
      <div className={s.screen}>
        {/* before scripts run, and without them, the picture stands typed in the page: one for each kind of screen */}
        {!live &&
          prints.map(({ mode, st }) => (
            <div key={mode} className={`${s.print} ${s[mode]}`} aria-hidden="true" dir="ltr">
              <pre className={s.grid} dangerouslySetInnerHTML={{ __html: still(st, CSS) }} />
              <pre className={`${s.grid} ${s.name}`} style={{ '--bx': st.banner.x, '--by': st.banner.y, '--bw': st.banner.w }}>
                {st.banner.rows.join('\n')}
              </pre>
            </div>
          ))}
        {live && <pre ref={pre} className={s.grid} aria-hidden="true" dir="ltr" />}

        <header className={s.sky}>
          <div className={s.who} dir="auto">
            <h1>{m.name}</h1>
            {m.label && <span className={s.soft}>, {m.label}</span>}
          </div>
          {m.line && <p dir="auto">{m.line}</p>}
        </header>

        {m.sections.length > 0 && (
          <nav className={s.keys} aria-label="Sections" data-keep="">
            <ul>
              {m.sections.map((sec) => (
                <li key={sec.id}>
                  <a
                    href={`#${sec.id}`}
                    data-key={sec.id}
                    role={live ? 'button' : undefined}
                    aria-expanded={live ? sec.windows.some((w) => w.id === shown) : undefined}
                    onClick={
                      live
                        ? (e) => {
                            e.preventDefault()
                            goTo(sec.id, e.currentTarget)
                          }
                        : undefined
                    }
                    onKeyDown={live ? onSpace : undefined}
                    onPointerEnter={(e) => e.pointerType === 'mouse' && setHot(sec.id)}
                    onPointerLeave={() => setHot(null)}
                    onFocus={() => setHot(sec.id)}
                    onBlur={() => setHot(null)}
                  >
                    <kbd aria-hidden="true">{sec.key.toUpperCase()}</kbd>
                    <i aria-hidden="true">{sec.thing}</i>
                    <span>{sec.title}</span>
                  </a>
                </li>
              ))}
            </ul>
            {live && settings?.idle !== false && !still_ && (
              <button type="button" className={s.pause} aria-pressed={!moving} aria-label="Hold the picture still" onClick={() => setMoving((v) => !v)}>
                <span aria-hidden="true">{moving ? '||' : '|>'}</span>
              </button>
            )}
          </nav>
        )}
      </div>

      <main className={s.texts}>
        {m.sections.map((sec) => (
          <section key={sec.id} id={sec.id} aria-labelledby={`${sec.id}-title`}>
            <h2 id={`${sec.id}-title`}>{sec.title}</h2>
            {sec.windows.map((w, i) => {
              const many = sec.windows.length > 1
              return (
                <div key={w.id} className={s.pairing}>
                  {live && (
                    <button
                      type="button"
                      ref={(el) => (el ? hits.current.set(w.id, el) : hits.current.delete(w.id))}
                      className={s.hit}
                      style={hitStyle(w.id)}
                      data-keep=""
                      aria-expanded={shown === w.id}
                      aria-controls={w.id}
                      onPointerEnter={(e) => enter(e, w.id)}
                      onPointerLeave={leave}
                      onFocus={() => setHot(w.id)}
                      onBlur={() => setHot(null)}
                      onClick={(e) => press(e, w.id)}
                    >
                      <span className={s.sr}>
                        {w.name}
                        {w.part === 'jobs' && read.has(w.id) && ' (read)'}
                      </span>
                    </button>
                  )}
                  <article
                    id={w.id}
                    ref={(el) => (el ? wins.current.set(w.id, el) : wins.current.delete(w.id))}
                    className={s.window}
                    data-open={shown === w.id ? '' : undefined}
                    data-keep=""
                    aria-label={w.name}
                    tabIndex={live ? -1 : undefined}
                    onPointerEnter={stay}
                    onPointerLeave={leave}
                  >
                    <div className={s.scroll} data-scroll="" tabIndex={shown === w.id ? 0 : undefined} onScroll={(e) => markMore(e.currentTarget)}>
                      <Body win={w} />
                    </div>
                    {live && (
                      <>
                        <p className={s.more} aria-hidden="true">
                          {' scroll for more '}
                        </p>
                        <p className={s.tag} data-k="1" aria-hidden="true">
                          {many ? ` ${sec.title} ${i + 1} of ${sec.windows.length} ` : ` ${sec.title} `}
                        </p>
                        {many && (
                          <div className={s.turn}>
                            <button type="button" data-k="2" aria-label="Previous" onClick={() => turn(-1)}>
                              {rtl ? '[>]' : '[<]'}
                            </button>
                            <button type="button" data-k="2" aria-label="Next" onClick={() => turn(1)}>
                              {rtl ? '[<]' : '[>]'}
                            </button>
                          </div>
                        )}
                        <button type="button" className={s.close} data-k="2" aria-label="Close" onClick={() => close(true)}>
                          [x]
                        </button>
                      </>
                    )}
                  </article>
                </div>
              )
            })}
          </section>
        ))}
      </main>
    </div>
  )
}
