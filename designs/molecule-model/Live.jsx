// The page with the bench: hands, keyboard, the names that follow the balls, and the panel.
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { CARD, LID, PER_SHELF, createScene } from './scene'
import { cut } from './words'
import { Dot, Outline, Reading } from './Text'
import s from './molecule.module.css'

const MARKS = ['skill', 'project', 'stick', 'family']
const px = (x) => Math.round(x * 10) / 10

// Shrinks a text until it fits its box.
function useFit(ref, from, to, on) {
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const fit = () => {
      let size = from
      for (; size > to; size -= 1) {
        el.style.setProperty('--fit', `${size}px`)
        // a long word is made smaller first, and broken only when that is not enough
        const name = el.querySelector('h1')
        if (name) {
          name.style.overflowWrap = size < 36 ? 'anywhere' : ''
          if (name.scrollWidth > name.clientWidth + 1) continue
        }
        if (el.scrollHeight <= el.clientHeight + 1 && el.scrollWidth <= el.clientWidth + 1) break
      }
    }
    fit()
    let live = true
    document.fonts?.ready.then(() => live && fit())
    return () => {
      live = false
    }
  }, [ref, from, to, on])
}

export default function Live({ data, onLost }) {
  const root = useRef(null)
  const stage = useRef(null)
  const picture = useRef(null)
  const panel = useRef(null)
  const scene = useRef(null)
  const els = useRef(new Map())
  const hand = useRef(null)
  const begun = useRef(false)
  const fromPanel = useRef(false)
  const [layout, setLayout] = useState('')
  const [front, setFront] = useState(data.front)
  const [page, setPage] = useState(0)
  const [sel, setSel] = useState(() => (data.front ? { type: 'model', id: data.front } : { type: 'about' }))
  const [idle, setIdle] = useState(false)
  const [calm, setCalm] = useState(false)
  const [fresh, setFresh] = useState(true)
  const flipped = sel.type === 'about' && Boolean(data.front) && data.about.text.length > 0

  const model = data.models.find((m) => m.id === front) || null
  const small = layout === 'small' || layout === 'side'
  // the shelf leaves out the model at the front; the dots keep it, as the one that is filled
  const row = useMemo(() => (small ? data.shelf : data.shelf.filter((id) => id !== front)), [data, small, front])
  const pages = Math.max(1, Math.ceil(row.length / PER_SHELF))
  const at = Math.min(page, pages - 1)
  const shown = useMemo(() => row.slice(at * PER_SHELF, (at + 1) * PER_SHELF), [row, at])
  const modelOf = (id) => data.models.find((m) => m.id === id)

  const el = (name) => (node) => {
    if (node) els.current.set(name, node)
    else els.current.delete(name)
  }

  /* ---------------------------------------------------------- the picture */

  const now = useRef({})
  now.current = { model, sel }

  // Shelf names are cut to the two lines the shelf's front has room for.
  const shelfName = (m) => cut(m.name, 24)

  // Puts the page's words where the scene says they belong.
  const place = useCallback((view) => {
    const get = (k) => els.current.get(k)
    const { model, sel } = now.current
    const put = (node, x, y) => {
      if (node) node.style.transform = `translate(${px(x)}px, ${px(y)}px)`
    }
    const lay = (k, m) => {
      const node = get(k)
      if (node && m) node.style.transform = m
      if (node) node.style.visibility = m ? 'visible' : 'hidden'
    }
    lay('card', view.card)
    lay('lid', view.lid)
    const card = get('card')
    if (card) card.dataset.back = view.back
    const taken = []
    const free = (x, y, w, h) => !taken.some((t) => Math.abs(t.x - x) < (t.w + w) / 2 && Math.abs(t.y - y) < (t.h + h) / 2)
    const wide = stage.current?.clientWidth || 1

    if (model && view.balls.length === model.balls.length) {
      const nameBall = (b, i) => {
        const btn = get(`ball-${i}`)
        if (!btn) return
        const r = Math.max(b.r, 22)
        put(btn, b.x - r, b.y - r)
        btn.style.width = btn.style.height = `${px(r * 2)}px`
        const name = btn.firstChild
        const w = (btn.wide ||= name.offsetWidth)
        const h = 20
        const y = b.y + b.r + h / 2 + 3
        const x = Math.min(wide - w / 2 - 4, Math.max(w / 2 + 4, b.x))
        const ok = !view.moving && free(x, y, w, h)
        name.style.transform = `translate(${px(x - b.x + r - w / 2)}px, ${px(y - b.y + r - h / 2)}px)`
        name.style.opacity = ok ? 1 : 0
        if (ok) taken.push({ x, y, w, h })
      }
      const chosen = (i) => sel.type === 'skill' && model.balls[i].skill === sel.id
      // the chosen ball is named first, then the sticks, then the other balls from the nearest to the farthest
      view.balls.forEach((b, i) => chosen(i) && nameBall(b, i))
      // a stick says its name while it is stretched, and when its ball, its project or itself is chosen
      const said = new Set()
      view.sticks
        .map((t, i) => [t, i, model.sticks[i]])
        .sort((a, b) => Math.hypot(b[0].a.x - b[0].b.x, b[0].a.y - b[0].b.y) - Math.hypot(a[0].a.x - a[0].b.x, a[0].a.y - a[0].b.y))
        .forEach(([t, i, stick]) => {
          const btn = get(`stick-${i}`)
          if (!btn) return
          put(btn, t.x - 16, t.y - 16)
          const name = btn.firstChild
          const drawn = t.stretch > 1.07
          const about = (sel.type === 'stick' && sel.id === stick.id) || (sel.type === 'project' && stick.projects.includes(sel.id)) || (sel.type === 'skill' && [stick.a, stick.b].some((x) => model.balls[x].skill === sel.id))
          const text = name.textContent
          const show = stick.projects.length > 0 && !view.moving && (drawn || (about && !said.has(text)))
          if (show) {
            said.add(text)
            // names that would cover each other are written one under the other
            const [w, h] = (btn.size ||= [name.offsetWidth, name.offsetHeight])
            let y = t.y
            for (const o of [...taken].sort((a, b) => a.y - b.y)) if (Math.abs(o.x - t.x) < (o.w + w) / 2 && Math.abs(o.y - y) < (o.h + h) / 2 + 2) y = o.y + (o.h + h) / 2 + 3
            taken.push({ x: t.x, y, w, h })
            name.style.marginTop = `${px(y - t.y)}px`
          }
          name.style.opacity = show ? 1 : 0
        })
      view.balls
        .map((b, i) => [b, i])
        .filter(([, i]) => !chosen(i))
        .sort((a, b) => a[0].d - b[0].d)
        .forEach(([b, i]) => nameBall(b, i))
    }
    const caption = get('caption')
    if (caption && view.caption) {
      put(caption, view.caption.x, view.caption.y)
      caption.style.opacity = view.moving ? 0 : 1
    }
    for (const m of view.shelf) {
      const btn = get(`shelf-${m.id}`)
      if (!btn) continue
      put(btn, m.x - m.w / 2, m.top)
      btn.style.width = `${px(m.w)}px`
      btn.style.height = `${px(m.y - m.top)}px`
    }
    if (view.pager) put(get('pager'), view.pager.x, view.pager.y)
    if (view.trayCaption) put(get('tray'), view.trayCaption.x, view.trayCaption.y)
  }, [])

  const dataRef = useRef(data)
  dataRef.current = data
  const lost = useRef(onLost)
  lost.current = onLost

  useEffect(() => {
    const quiet = window.matchMedia('(prefers-reduced-motion: reduce)')
    let made = null
    // a canvas whose context has been thrown away cannot be used again, so every start has its own
    const node = document.createElement('canvas')
    picture.current.append(node)
    begun.current = false
    const start = () => {
      try {
        made = createScene(node, dataRef.current, { calm: quiet.matches, onDraw: place })
      } catch (e) {
        console.warn('The bench could not be drawn, so the plain page is shown.', e)
        lost.current()
        return
      }
      scene.current = made
      setCalm(quiet.matches)
      setIdle(made.idling)
    }
    start()
    if (!made) return
    const gone = (e) => {
      e.preventDefault()
      lost.current()
    }
    node.addEventListener('webglcontextlost', gone)
    const hidden = () => scene.current?.pause(document.hidden)
    document.addEventListener('visibilitychange', hidden)
    const seen = new IntersectionObserver(([x]) => scene.current?.pause(!x.isIntersecting || document.hidden))
    seen.observe(node)
    return () => {
      node.removeEventListener('webglcontextlost', gone)
      document.removeEventListener('visibilitychange', hidden)
      seen.disconnect()
      made.dispose()
      node.remove()
      scene.current = null
    }
  }, [place])

  useLayoutEffect(() => {
    const box = root.current
    const measure = () => {
      const [w, h] = [box.clientWidth, box.clientHeight]
      setLayout(w < 600 ? 'small' : h < 560 ? 'side' : w < 1000 || h > w * 1.05 ? 'tall' : 'wide')
    }
    measure()
    const watch = new ResizeObserver(measure)
    watch.observe(box)
    return () => watch.disconnect()
  }, [])

  // the names are measured once: again when the fonts have come, or the page changes shape
  useEffect(() => {
    let live = true
    const again = () => {
      if (!live) return
      for (const n of els.current.values()) n.wide = n.size = undefined
      scene.current?.wake()
    }
    again()
    document.fonts?.ready.then(again)
    return () => {
      live = false
    }
  }, [layout])

  // the size of the space the scene has, after the page has taken its new shape
  useEffect(() => {
    if (!layout || !scene.current) return
    const box = stage.current
    const measure = () => scene.current?.resize(box.clientWidth, box.clientHeight, layout === 'small' || layout === 'side' ? 'small' : 'wide')
    measure()
    const watch = new ResizeObserver(measure)
    watch.observe(box)
    return () => watch.disconnect()
  }, [layout])

  useEffect(() => {
    if (!layout || !scene.current) return
    scene.current.show(front, small ? [] : shown, !begun.current)
    begun.current = true
  }, [layout, small, front, shown])

  useEffect(() => {
    scene.current?.mark(MARKS.includes(sel.type) ? sel : null)
    if (fromPanel.current) {
      fromPanel.current = false
      panel.current?.scrollTo({ top: 0 })
      panel.current?.querySelector('h2')?.focus({ preventScroll: true })
    } else panel.current?.scrollTo({ top: 0 })
  }, [sel, layout])

  useEffect(() => scene.current?.flip(flipped), [flipped])

  /* ------------------------------------------------------------- choosing */

  const bring = useCallback(
    (id) => {
      setFront(id)
      const i = data.shelf.indexOf(id)
      if (small) setPage(Math.floor(i / PER_SHELF))
    },
    [data, small]
  )
  const act = useCallback(
    (next) => {
      if (next.type === 'model') {
        if (next.id !== front) bring(next.id)
        if (next.keep) return
      }
      if (next.type === 'project') {
        const home = data.projects[next.id].model
        if (home && home !== front && data.models.find((m) => m.id === home).sticks.some((x) => x.projects.includes(next.id))) bring(home)
      }
      setSel(next)
    },
    [bring, data, front]
  )
  const fromReading = useCallback(
    (next) => {
      fromPanel.current = !next.keep
      act(next)
    },
    [act]
  )
  const rest = useCallback(() => act(front ? { type: 'model', id: front } : { type: 'about' }), [act, front])
  const step = useCallback(
    (d) => {
      if (data.shelf.length < 2) return
      const i = data.shelf.indexOf(front)
      act({ type: 'model', id: data.shelf[(i + d + data.shelf.length) % data.shelf.length] })
    },
    [act, data, front]
  )
  const chooseBall = useCallback(
    (i) => {
      const b = model.balls[i]
      act(b.skill ? { type: 'skill', id: b.skill } : { type: 'model', id: model.id })
    },
    [act, model]
  )

  /* ---------------------------------------------------------------- hands */

  const spot = (e) => {
    const r = stage.current.getBoundingClientRect()
    return [e.clientX - r.left, e.clientY - r.top, e.pointerType !== 'mouse']
  }
  const down = (e) => {
    if (e.button || hand.current || !scene.current) return
    if (e.target.closest('[data-tool]')) return
    const [x, y, touch] = spot(e)
    const hit = scene.current.pick(x, y, touch)
    const solid = hit && ['ball', 'stick'].includes(hit.kind)
    // the card and the lid lie on the bench: their own links and buttons answer, unless a ball is in front
    if (!solid && e.target.closest('[data-flat]')) return
    hand.current = { id: e.pointerId, hit, x, y, far: 0 }
    stage.current.setPointerCapture(e.pointerId)
    if (hit?.kind === 'ball') {
      scene.current.grab(hit.i, x, y)
      chooseBall(hit.i)
    } else if (!hit || hit.kind === 'stick') scene.current.grab(null, x, y)
    setIdle(false)
    stage.current.dataset.hold = 'true'
  }
  const move = (e) => {
    const h = hand.current
    const [x, y, touch] = spot(e)
    if (!h) {
      if (touch || !scene.current) return
      const hit = scene.current.pick(x, y)
      stage.current.style.cursor = !hit ? 'grab' : hit.kind === 'ball' ? 'grab' : 'pointer'
      return
    }
    if (h.id !== e.pointerId) return
    h.far = Math.max(h.far, Math.hypot(x - h.x, y - h.y))
    if (h.far > 5) setFresh(false)
    if (h.far > 3) scene.current?.drag(x, y)
  }
  const lift = (e) => {
    const h = hand.current
    if (!h || h.id !== e.pointerId) return
    hand.current = null
    delete stage.current.dataset.hold
    scene.current?.drop()
    if (e.type === 'pointercancel' || (h.far > 8 && h.hit?.kind !== 'shelf')) return
    const hit = h.hit
    if (!hit) rest()
    else if (hit.kind === 'stick') act({ type: 'stick', id: model.sticks[hit.i].id })
    else if (hit.kind === 'shelf') act({ type: 'model', id: hit.id })
    else if (hit.kind === 'piece') act({ type: hit.type, id: hit.id })
    else if (hit.kind === 'tray') act({ type: 'tray' })
  }

  const keys = useCallback(
    (e) => {
      if (e.altKey || e.ctrlKey || e.metaKey) return
      const turns = { ArrowLeft: [0, -15], ArrowRight: [0, 15], ArrowUp: [-15, 0], ArrowDown: [15, 0] }
      if (turns[e.key] && front) {
        scene.current?.turn(...turns[e.key])
        setIdle(false)
      } else if (e.key === '[') step(-1)
      else if (e.key === ']') step(1)
      else if (e.key === 'Escape') rest()
      else return
      e.preventDefault()
    },
    [front, rest, step]
  )
  useEffect(() => {
    const on = (e) => {
      const a = document.activeElement
      // the arrow keys belong to the panel while someone is reading there
      if (!a || a === document.body || stage.current?.contains(a)) keys(e)
      else if (['[', ']', 'Escape'].includes(e.key)) keys(e)
    }
    document.addEventListener('keydown', on)
    return () => document.removeEventListener('keydown', on)
  }, [keys])

  const toggle = () => {
    scene.current?.idle(!idle)
    setIdle(!idle)
  }

  /* ----------------------------------------------------------------- page */

  const face = useRef(null)
  const reverse = useRef(null)
  const label = useRef(null)
  useFit(face, small ? 88 : 76, 18, layout)
  useFit(reverse, 27, 13, layout)
  useFit(label, 18, 10, layout)
  const meta = [data.label, data.where].filter(Boolean).join(' · ')
  const links = data.links.slice(0, data.links.length > 4 ? 3 : 4)
  const bare = !data.front && !data.links.length && !data.about.text.length && !data.about.notes.length && !data.loose.skills.length && !data.loose.projects.length
  const loose = data.loose.skills.length + data.loose.projects.length
  const says = (stick) => {
    const names = stick.projects.map((id) => cut(data.projects[id].name, 28))
    return names.length > 4 ? [...names.slice(0, 3), `${names.length - 3} more`] : names
  }
  const chosenTitle = { skill: data.skills[sel.id]?.name, project: data.projects[sel.id]?.name, model: modelOf(sel.id)?.name }[sel.type] || ''

  return (
    <div ref={root} className={s.live} data-layout={layout || undefined} data-bare={bare || undefined}>
      <main
        ref={stage}
        className={s.stage}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={lift}
        onPointerCancel={lift}
        aria-label="A bench with models made of balls and sticks. The arrow keys turn the model, the square brackets change it."
      >
        {/* the card, and further down the lid's label, lie under the picture and are seen through windows in it */}
        <div className={s.card} ref={el('card')} style={{ width: CARD.pw, height: CARD.ph }} data-flat>
          <div className={s.face} ref={face}>
            <h1>{data.name}</h1>
            {data.line && <p>{data.line}</p>}
          </div>
          {data.about.text.length > 0 && (
            <div className={s.reverse} ref={reverse} aria-hidden="true">
              <p>{cut(data.about.text.join(' '), 520)}</p>
            </div>
          )}
          {!bare && <button type="button" onClick={() => (sel.type === 'about' ? rest() : act({ type: 'about' }))} aria-pressed={flipped} aria-label={`Turn the card over: about ${data.name}`} />}
        </div>
        <div ref={picture} aria-hidden="true" />

        {model && (
          <div className={s.names} role="group" aria-label={`Model: ${model.name}`} key={model.id}>
            {model.balls.map((b, i) => (
              <button
                key={b.id}
                type="button"
                ref={el(`ball-${i}`)}
                aria-label={b.name}
                aria-pressed={sel.type === 'skill' && b.skill === sel.id}
                onClick={() => {
                  chooseBall(i)
                  scene.current?.tug(i)
                  setIdle(false)
                }}
              >
                <span>{b.label}</span>
              </button>
            ))}
            {model.sticks.map((t, i) => (
              <button
                key={t.id}
                type="button"
                ref={el(`stick-${i}`)}
                className={s.rod}
                aria-label={`${t.projects.map((id) => data.projects[id].name).join(', ') || 'Plain stick'}: joins ${model.balls[t.a].name} and ${model.balls[t.b].name}`}
                aria-pressed={sel.type === 'stick' && sel.id === t.id}
                onClick={() => act({ type: 'stick', id: t.id })}
              >
                <span>
                  {says(t).map((x, k) => (
                    <i key={k}>{x}</i>
                  ))}
                </span>
              </button>
            ))}
          </div>
        )}
        {model && !small && (
          <p className={s.caption} ref={el('caption')} aria-hidden="true">
            <span>
              {cut(model.name, 44)}
              {model.when && <small>{model.when}</small>}
            </span>
          </p>
        )}
        {!small && shown.length > 0 && (
          <div role="group" aria-label="Shelf" className={s.shelf}>
            {shown.map((id) => (
              <button key={id} type="button" ref={el(`shelf-${id}`)} onClick={() => act({ type: 'model', id })} aria-label={`Bring to the front: ${modelOf(id).name}`}>
                <span>
                  {shelfName(modelOf(id))}
                  {modelOf(id).when && <small>{modelOf(id).when}</small>}
                </span>
              </button>
            ))}
            {pages > 1 && (
              <div className={s.pager} ref={el('pager')} data-tool>
                <div>
                  <button type="button" disabled={at === 0} onClick={() => setPage(at - 1)} aria-label="Earlier models on the shelf">
                    <Arrow back={data.dir !== 'rtl'} />
                  </button>
                  <span>
                    {at * PER_SHELF + 1}–{at * PER_SHELF + shown.length} of {row.length}
                  </span>
                  <button type="button" disabled={at === pages - 1} onClick={() => setPage(at + 1)} aria-label="More models on the shelf">
                    <Arrow back={data.dir === 'rtl'} />
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
        {!small && loose > 0 && (
          <button type="button" className={s.tray} ref={el('tray')} onClick={() => act({ type: 'tray' })}>
            <span>Loose pieces</span>
          </button>
        )}
        <div className={s.lid} ref={el('lid')} style={{ width: LID.pw, height: LID.ph }} data-flat>
          <div ref={label}>
            {data.families.length > 0 && (
              <ul>
                {data.families.map((f) => (
                  <li key={f.id}>
                    <button type="button" aria-pressed={sel.type === 'family' && sel.id === f.id} onClick={() => (sel.type === 'family' && sel.id === f.id ? rest() : act({ type: 'family', id: f.id }))}>
                      <Dot tint={f.tint} />
                      {f.name}
                    </button>
                  </li>
                ))}
              </ul>
            )}
            {data.grey && (
              <p>
                <Dot tint="stick" />
                {data.models.some((m) => m.balls.some((b) => b.kind === 'role')) ? (modelOf('school') ? 'A role, or a study' : 'A role') : 'A course or a school'}
              </p>
            )}
            {links.length > 0 && (
              <ul>
                {links.map((l, i) => (
                  <li key={i}>
                    <a href={l.href}>{l.name}</a>
                  </li>
                ))}
                {data.links.length > links.length && (
                  <li>
                    <button type="button" onClick={() => act({ type: 'lid' })}>
                      {data.links.length - links.length} more
                    </button>
                  </li>
                )}
              </ul>
            )}
          </div>
          <button type="button" className={s.whole} onClick={() => act({ type: 'lid' })} aria-label="The lid: colour key and contact" />
        </div>
        {model && (
          <div className={s.tools} data-tool>
            {fresh && <p><bdi>{model.balls.length > 1 ? 'Drag to turn. Pull a ball.' : 'Drag to turn.'}</bdi></p>}
            {!calm && data.spin && (
              <button type="button" onClick={toggle}>
                {idle ? 'Hold still' : 'Turn slowly'}
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                scene.current?.face()
                setIdle(false)
              }}
            >
              Face front
            </button>
          </div>
        )}
      </main>

      {small && data.shelf.length > 1 && (
        <nav className={s.dots} aria-label="Models">
          {pages > 1 && (
            <button type="button" disabled={at === 0} onClick={() => setPage(at - 1)} aria-label="Earlier models">
              <Arrow back={data.dir !== 'rtl'} />
            </button>
          )}
          {shown.map((id) => (
            <button key={id} type="button" aria-current={id === front || undefined} aria-label={modelOf(id).name} onClick={() => act({ type: 'model', id })}>
              <i />
            </button>
          ))}
          {pages > 1 && (
            <button type="button" disabled={at === pages - 1} onClick={() => setPage(at + 1)} aria-label="More models">
              <Arrow back={data.dir === 'rtl'} />
            </button>
          )}
        </nav>
      )}

      {!bare && <aside className={s.panel} ref={panel} aria-label="Reading panel">
        <article className={s.reading}>
          <Reading data={data} sel={sel} front={front} act={fromReading} />
          {small && data.links.length + data.families.length > 0 && sel.type !== 'lid' && (
            <button type="button" className={s.more} onClick={() => fromReading({ type: 'lid' })}>
              {[data.links.length && 'Contact', data.families.length && 'colour key'].filter(Boolean).join(' and ').replace(/^c/, 'C')}
            </button>
          )}
        </article>
        <div className={s.all}>
          <p className={s.over}>Everything, in writing</p>
          <Outline data={data} act={fromReading} />
        </div>
      </aside>}
      <p className={s.hidden} role="status">
        {chosenTitle && `In the panel: ${chosenTitle}`}
      </p>
    </div>
  )
}

const Arrow = ({ back }) => (
  <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true" style={back ? { transform: 'scaleX(-1)' } : undefined}>
    <path d="M7 4l6 6-6 6" fill="none" stroke="currentColor" strokeWidth="2" />
  </svg>
)
