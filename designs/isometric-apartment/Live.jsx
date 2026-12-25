import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import CardBody from './Cards'
import { boxOf, fitRoom, placeCard } from './fit'
import { CASES, NOTEBOOKS, PER_CASE } from './model'
import { createScene } from './scene'
import s from './isometric-apartment.module.css'

const SHUT = { section: null, held: -1, drawer: false }

export default function Live({ model, room, plateFont, onPlain, onLost }) {
  const [now, setNow] = useState(SHUT)
  const [landed, setLanded] = useState([])
  const [view, setView] = useState(null)
  const [spot, setSpot] = useState(null)
  const [still, setStill] = useState(false)
  const [calm, setCalm] = useState(false)
  const root = useRef(null)
  const canvas = useRef(null)
  const head = useRef(null)
  const nav = useRef(null)
  const line = useRef(null)
  const tags = useRef({})
  const cards = useRef({})
  const scene = useRef(null)
  const frame = useRef(null)
  const wanted = useRef(-1)
  const { sections } = model

  const pick = useCallback((section, index = -1) => {
    setNow((n) => {
      if (!section) return SHUT
      if (section === 'projects') return { section, held: index, drawer: false }
      wanted.current = index
      return { section, held: -1, drawer: section === 'experience' && (index >= NOTEBOOKS || (n.section === section && n.drawer)) }
    })
  }, [])

  /* labels and the leader line follow the model on every frame it draws */
  frame.current = () => {
    const sc = scene.current
    if (!sc || !view) return
    if (!view.still) {
      const placed = []
      for (const { id } of sections) {
        const el = tags.current[id]
        const [x, y0] = sc.project(room.tags[id])
        const w = el.offsetWidth
        const h = el.offsetHeight
        const left = Math.max(8, Math.min(view.w - w - 8, x - w / 2))
        const under = room.under.includes(id)
        let y = under ? y0 + 13 : y0 - h - 13
        for (const p of placed) if (left < p.x + p.w + 6 && left + w + 6 > p.x && y < p.y + h + 6 && y + h + 6 > p.y) y = y < p.y ? p.y - h - 6 : p.y + h + 6
        placed.push({ x: left, y, w })
        el.style.transform = `translate(${left.toFixed(1)}px, ${y.toFixed(1)}px)`
        el.style.setProperty('--stem', `${Math.max(0, under ? y - y0 : y0 - y - h).toFixed(1)}px`)
        el.style.setProperty('--pin', `${(x - left).toFixed(1)}px`)
      }
    }
    if (line.current) {
      const at = now.held >= 0 && sc.heldAt()
      if (spot && !view.still) {
        const [x, y] = at ? sc.project(at) : sc.project(spot.from)
        const { box } = spot
        const tx = Math.max(box.left, Math.min(box.right, x))
        const ty = Math.max(box.top + 22, Math.min(box.bottom - 22, y))
        const inside = x > box.left && x < box.right && y > box.top && y < box.bottom
        const end = tx === x ? [x, y < box.top ? box.top : box.bottom] : [tx, ty]
        line.current.style.visibility = inside ? 'hidden' : ''
        line.current.firstChild.setAttribute('d', `M${x} ${y}L${end[0]} ${end[1]}`)
        line.current.lastChild.setAttribute('cx', x)
        line.current.lastChild.setAttribute('cy', y)
      } else line.current.style.visibility = 'hidden'
    }
  }

  const measure = useCallback(() => {
    const el = root.current
    if (!el) return
    const w = el.clientWidth
    const h = el.clientHeight
    const top = el.getBoundingClientRect().top
    const phone = getComputedStyle(nav.current).position === 'static'
    const clear = [...head.current.children].map((c) => {
      const range = document.createRange()
      range.selectNodeContents(c)
      const r = range.getBoundingClientRect()
      return { left: r.left - 6, right: r.right + 6, top: r.top - top, bottom: r.bottom - top, pad: phone ? 14 : 20 }
    })
    const floor = phone ? nav.current.getBoundingClientRect().top - top - 12 : h - Math.max(20, h * 0.03)
    const next = fitRoom({ room, flip: model.rtl, w, h, clear, floor, still: phone, lift: phone ? 18 : 48 })
    next.clear = clear
    setStill(phone)
    setView(next)
  }, [room, model.rtl])

  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    setCalm(reduced)
    const sc = createScene({
      canvas: canvas.current, model, room, reduced, plateFont,
      onFrame: () => frame.current?.(),
      onLand: (id) => setLanded((l) => (l.includes(id) ? l : [...l, id])),
      onPick: pick,
      onHover: (id) => Object.entries(tags.current).forEach(([k, el]) => el && el.toggleAttribute('data-hover', k === id)),
      onLost,
    })
    scene.current = sc
    measure()
    let gone = false
    const settle = () => {
      if (gone) return
      measure()
      sc.letterPlate()
    }
    sc.letterPlate()
    document.fonts?.load(`600 40px ${plateFont}`, model.name).then(settle, settle)
    document.fonts?.ready.then(settle)
    if (model.arrival) sc.arrive()
    else sc.finish()
    const watch = new ResizeObserver(measure)
    watch.observe(root.current)
    return () => {
      gone = true
      watch.disconnect()
      sc.dispose()
      scene.current = null
    }
  }, [model, room, plateFont, pick, measure, onLost])

  useLayoutEffect(() => {
    if (view) scene.current?.resize(view)
  }, [view])

  useLayoutEffect(() => {
    scene.current?.skip()
    scene.current?.open(now.section)
    scene.current?.hold(now.held)
    scene.current?.drawer(now.drawer)
  }, [now])

  /* the card beside the thing it belongs to */
  useLayoutEffect(() => {
    if (!now.section || !view || view.still) return setSpot(null)
    const el = cards.current[now.section]
    const rest = boxOf(room, view, now.section)
    let thing = rest
    const from = [...room.tags[now.section]]
    if (now.section === 'education') from[1] -= 0.5
    if (now.section === 'skills') from[1] = 2.2
    if (now.section === 'experience') from[1] = 1.4
    if (now.section === 'contact') from[1] = 1.4
    if (now.section === 'projects') from[1] = 2.4
    const at = now.held >= 0 && scene.current?.heldAt()
    // what no longer fits on the shelves is in the box on the floor
    const box = now.held >= CASES * PER_CASE && room.pieces.find((p) => p.id === 'box')
    if (box) {
      from.splice(0, 3, box.at[0], 0.6, box.at[2])
      const [x, y] = view.at(from)
      thing = { left: x - view.s, right: x + view.s, top: y - view.s, bottom: y + view.s }
    } else if (at) {
      const [x, y] = view.at(at)
      const r = view.s * 0.9
      thing = { left: x - r * 0.75, right: x + r * 0.75, top: y - r, bottom: y + r }
    }
    setSpot({ ...placeCard({ thing, card: { w: el.offsetWidth, h: el.offsetHeight }, w: view.w, h: view.h, avoid: view.clear, flip: model.rtl }), from, id: now.section })
  }, [now, view, room, model.rtl])
  useEffect(() => frame.current?.(), [spot, view, landed])

  /* a new card starts at its top, or at the item that was picked in the room */
  useEffect(() => {
    const body = now.section && cards.current[now.section]?.querySelector('[data-body]')
    if (!body) return
    const index = wanted.current
    wanted.current = -1
    const row = index >= 0 && body.querySelector(`[data-item="${index}"]`)
    if (row) {
      body.scrollTop = row.offsetTop - body.offsetTop - 4
      scene.current?.show(now.section, index)
    } else if (!now.drawer) body.scrollTop = 0
  }, [now])

  const follow = (section, body) => {
    const rows = [...body.querySelectorAll('[data-item]')].filter((r) => r.offsetHeight > 2 && !r.closest(`.${s.hidden}`))
    if (body.scrollHeight - body.clientHeight < 12 || !rows.length) return
    // the row that is a third of the way down, moving to the foot of the card at the end
    const u = body.scrollTop / (body.scrollHeight - body.clientHeight)
    const y = body.scrollTop + body.clientHeight * (0.12 + u * 0.8)
    const row = [...rows].reverse().find((r) => r.offsetTop - body.offsetTop <= y) || rows[0]
    const i = +row.dataset.item
    scene.current?.show(section, i < NOTEBOOKS || section !== 'experience' ? i : -1)
  }

  const shut = useCallback(() => {
    setNow((n) => {
      if (n.section && cards.current[n.section]?.contains(document.activeElement)) tags.current[n.section]?.focus()
      return SHUT
    })
  }, [])
  useEffect(() => {
    const key = (e) => e.key === 'Escape' && shut()
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [shut])

  const hold = (index, byButton) => {
    const was = now.held
    setNow((n) => ({ ...n, held: index }))
    // the button that was pressed is gone: go on from the one that took its place
    if (byButton)
      requestAnimationFrame(() => {
        const card = cards.current.projects
        card?.querySelector(index >= 0 ? '[data-back]' : `[data-take="${was}"]`)?.focus({ preventScroll: true })
      })
  }

  return (
    <main
      ref={root}
      className={s.live}
      data-open={now.section || undefined}
      data-calm={calm || undefined}
      style={view?.still ? { '--sheet': `${Math.round(view.h - Math.max(view.h * 0.43, Math.min(view.h * 0.58, view.top + (view.bottom - view.top) * 0.8)))}px`, '--least': `${Math.round(view.h - view.floor)}px` } : undefined}
    >
      <canvas ref={canvas} className={s.canvas} aria-hidden="true" />
      <header ref={head} className={s.head}>
        <h1>{model.name}</h1>
        {model.line && <p>{model.line}</p>}
      </header>
      <svg ref={line} className={s.leader} aria-hidden="true" data-on={spot ? '' : undefined}>
        <path d="M0 0" />
        <circle r="4.5" />
      </svg>
      <ul ref={nav} className={s.nav}>
        {sections.map((section) => {
          const { id, title, thing } = section
          const isOpen = now.section === id
          return (
            <li key={id}>
              <button
                type="button"
                ref={(el) => void (tags.current[id] = el)}
                className={room.under.includes(id) ? `${s.tag} ${s.under}` : s.tag}
                aria-expanded={isOpen}
                aria-controls={`flat-${id}`}
                data-landed={landed.includes(id) || undefined}
                onClick={() => (isOpen ? shut() : pick(id))}
                onFocus={() => now.section && !isOpen && setNow(SHUT)}
                onPointerEnter={() => scene.current?.setHover(id)}
                onPointerLeave={() => scene.current?.setHover(null)}
              >
                <small>{thing}</small>
                <b>{title}</b>
              </button>
              <section
                id={`flat-${id}`}
                ref={(el) => void (cards.current[id] = el)}
                className={isOpen ? s.card : `${s.card} ${s.hidden}`}
                data-ready={spot?.id === id || undefined}
                aria-labelledby={`flat-${id}-title`}
                style={isOpen && spot?.id === id && !still ? { transform: `translate(${Math.round(spot.x)}px, ${Math.round(spot.y)}px)` } : undefined}
              >
                <div className={s.top}>
                  <h2 id={`flat-${id}-title`}>
                    {title} <small>{thing}</small>
                  </h2>
                  <button type="button" className={s.close} tabIndex={isOpen ? undefined : -1} onClick={shut} aria-label={`Close ${title}`}>
                    <svg viewBox="0 0 20 20" aria-hidden="true">
                      <path d="M4.5 4.5l11 11m0-11l-11 11" />
                    </svg>
                  </button>
                </div>
                <div className={s.body} data-body tabIndex={isOpen ? 0 : -1} onScroll={(e) => isOpen && follow(id, e.currentTarget)}>
                  <CardBody
                    section={section}
                    model={model}
                    tab={isOpen ? undefined : -1}
                    limit={NOTEBOOKS}
                    held={isOpen ? now.held : -1}
                    hold={hold}
                    drawer={{ isOpen: now.drawer, toggle: () => setNow((n) => ({ ...n, drawer: !n.drawer })) }}
                  />
                </div>
              </section>
            </li>
          )
        })}
      </ul>
      <footer className={s.foot}>
        <p>
          <span dir="ltr" hidden={!sections.length}>{still || calm ? 'Pick something in the room to open it.' : 'Pick something in the room to open it. Drag to turn the room.'}</span>
        </p>
        <button type="button" onClick={onPlain}>
          Read it as a plain page
        </button>
      </footer>
    </main>
  )
}
