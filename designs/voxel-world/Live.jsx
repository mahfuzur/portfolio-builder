// The page with the model in it: regions along the top, the scene, the reading panel and the tray.
import { useCallback, useEffect, useRef, useState } from 'react'
import { Cube, Entry } from './Parts'
import { ORES, mix, paints as paintsOf } from './palette'
import { skyOf } from './sky'
import s from './voxel.module.css'

const NOWHERE = { region: -1, slot: -1 }
const count = (n, one, many) => `${n} ${n === 1 ? one : many}`

// the cube in hand, as a mouse pointer
const cursorOf = (paint) => {
  const face = (d, c) => `<path d='${d}' fill='${c}'/>`
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='28' height='30' viewBox='0 0 24 26'><g stroke='#fff'>${face('M12 1 22.5 7 12 13 1.5 7z', mix(paint, '#ffffff', 0.22))}${face('M1.5 7 12 13v12L1.5 19z', paint)}${face('M22.5 7v12L12 25V13z', mix(paint, '#22303c', 0.24))}</g></svg>`
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`
}

// the paint a slot's cube shows in the tray and beside its text
const slotColour = (r, k, p) => {
  const q = r.slots[k]
  if (q.lamp) return p.signal
  if (q.veins?.length) return ORES[q.veins[0] % ORES.length]
  if (q.huts?.length) return ORES[q.huts[0] % ORES.length]
  if (r.id === 'about') return [p.water, p.water, p.water, p.waterLo, p.stoneHi, p.earthHi][k]
  if (r.id === 'contact') return p.plank
  if (q.marks?.[0].arm) return p.straw
  return p.stoneHi
}

export default function Live({ model, fonts, onPlain, onLost }) {
  const { regions, colors } = model
  const p = paintsOf(colors)
  const [here, setHere] = useState(-1)
  const [filled, setFilled] = useState(() => regions.map((r) => r.slots.map(() => false)))
  const [open, setOpen] = useState(() => regions.map(() => false))
  const [found, setFound] = useState([]) // [region, find]
  const [pocket, setPocket] = useState([]) // paints of the cubes lifted so far
  const [mode, setMode] = useState('lift')
  const [ready, setReady] = useState(false)
  const [say, setSay] = useState('')
  const [fresh, setFresh] = useState('')
  const [calm, setCalm] = useState(false)
  const [over, setOver] = useState(NOWHERE) // the region and outline under the pointer
  const stage = useRef(null)
  const holder = useRef(null)
  const nav = useRef(null)
  const scene = useRef(null)
  const posts = useRef([])
  const slots = useRef([])
  const marker = useRef([0, 0])
  const drag = useRef(null)
  const lost = useRef(onLost)
  lost.current = onLost

  const region = regions[here]
  const sum = (list) => list.filter(Boolean).length
  const built = regions.filter((r) => r.slots.length)
  const finished = regions.map((r, i) => r.slots.length > 0 && filled[i].every(Boolean))
  const allDone = built.length > 0 && sum(finished) === built.length
  const start = Math.max(0, regions.findIndex((r, i) => r.slots.length && !finished[i])) // where to go on
  const day = calm ? 0 : Math.ceil((sum(finished) / Math.max(1, built.length)) * 3)
  const next = region ? filled[here].indexOf(false) : -1
  const buriedHere = region ? region.finds.length - found.filter(([i]) => i === here).length : 0
  const buriedAll = model.finds - found.length

  /* ---- the scene ---- */
  const place = useCallback((l) => {
    const set = (el, [x, y]) => {
      if (el) el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -50%)`
    }
    // the signpost's board stays whole inside the window
    const w = stage.current?.clientWidth || 0
    l.posts.forEach(([x, y], i) => {
      const half = (posts.current[i]?.offsetWidth || 0) / 2 + 6
      set(posts.current[i], [Math.min(w - half, Math.max(half, x)), y])
    })
    l.slots.forEach((list, i) => list.forEach((at, k) => set(slots.current[i]?.[k], at)))
  }, [])

  useEffect(() => {
    let gone = false
    let made = null
    let canvas = null
    let sizes = null
    const lose = (e) => {
      e.preventDefault()
      if (!gone) lost.current()
    }
    const still = window.matchMedia('(prefers-reduced-motion: reduce)')
    const begin = async () => {
      try {
        const { createScene } = await import('./scene')
        if (gone) return
        canvas = document.createElement('canvas')
        canvas.setAttribute('aria-hidden', 'true')
        holder.current.replaceChildren(canvas)
        canvas.addEventListener('webglcontextlost', lose)
        made = createScene(canvas, model, { calm: still.matches, fonts, onLayout: place, onReady: () => !gone && setReady(true) })
        const fit = () => {
          const box = stage.current
          if (!box || gone) return
          const [w, h] = [box.clientWidth, box.clientHeight]
          const phone = w < 600
          made.resize(w, h, { top: nav.current.offsetHeight + (phone ? 10 : 16), bottom: phone ? 8 : 18, side: phone ? 8 : 40, crop: phone ? 1.16 : 1 })
        }
        if (still.matches) {
          // nothing to wait for: every landmark is complete
          const all = regions.map((r) => r.slots.map(() => true))
          setCalm(true)
          setFilled(all)
          made.fill(all)
        }
        scene.current = made
        fit()
        made.start()
        sizes = new ResizeObserver(fit)
        sizes.observe(stage.current)
      } catch {
        if (!gone) lost.current()
      }
    }
    begin()
    return () => {
      gone = true
      sizes?.disconnect()
      canvas?.removeEventListener('webglcontextlost', lose)
      made?.dispose()
      scene.current = null
    }
    // the scene is made once for a résumé
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [model])

  useEffect(() => scene.current?.fill(filled), [filled])
  useEffect(() => scene.current?.day(day), [day])

  const go = useCallback((i) => {
    setHere(i)
    setFresh('')
    setSay('')
    scene.current?.go(i)
    if (i >= 0) marker.current = scene.current?.openGround() || [0, 0]
    window.scrollTo({ top: 0, behavior: 'instant' })
  }, [])

  const toggle = (k, on = !filled[here][k]) => {
    setFilled((f) => f.map((list, i) => (i === here ? list.map((v, j) => (j === k ? on : v)) : list)))
    scene.current?.hold(null)
    setFresh(on ? `${here}-${k}` : '')
    const left = filled[here].filter((v, j) => (j === k ? !on : !v)).length
    setSay(on ? (left ? '' : `${region.landmark} is finished.`) : 'Cube lifted out.')
  }
  // a new line may lie below the window on a small screen
  useEffect(() => {
    if (!fresh) return
    document.querySelector(`[data-line='${fresh}']`)?.scrollIntoView({ block: 'nearest', behavior: 'instant' })
  }, [fresh])

  const readAll = () => {
    setOpen((o) => o.map((v, i) => (i === here ? !v : v)))
    setFresh('')
  }

  /* ---- digging ---- */
  const inHand = pocket[pocket.length - 1]
  const act = (out) => {
    if (!out) return
    if (out.go !== undefined) return go(out.go)
    if (out.slot !== undefined) return toggle(out.slot)
    if (out.set) {
      setPocket((q) => q.slice(0, -1))
      if (pocket.length === 1) setMode('lift')
      setSay('Cube set down.')
    }
    if (out.lifted) {
      setPocket((q) => [...q, out.lifted.paint])
      if (out.lifted.find !== null) {
        const e = region.finds[out.lifted.find]
        setFound((f) => [...f, [here, out.lifted.find]])
        setFresh(`find-${here}-${out.lifted.find}`)
        setSay(`Dug up: ${[e.title, e.sub, ...e.text, ...e.tags].filter(Boolean).join('. ')}`)
      } else setSay('Cube lifted. Nothing under it.')
    }
  }
  const using = mode === 'set' && inHand ? 'set' : 'lift'
  const at = (e) => {
    const b = stage.current.getBoundingClientRect()
    return [e.clientX - b.left, e.clientY - b.top]
  }
  const onStage = (e) => !e.target.closest('button')
  const down = (e) => {
    if (e.button || !onStage(e)) return
    drag.current = { x: e.clientX, y: e.clientY, from: e.clientX, turned: false, id: e.pointerId }
  }
  const move = (e) => {
    const d = drag.current
    if (d && d.id === e.pointerId) {
      const dx = e.clientX - d.from
      if (Math.abs(dx) > (d.turned ? 130 : 46) && Math.abs(dx) > Math.abs(e.clientY - d.y)) {
        d.turned = true
        d.from = e.clientX
        scene.current?.leave()
        scene.current?.turn(dx > 0 ? -1 : 1)
      }
      return
    }
    if (e.pointerType !== 'mouse' || !scene.current) return
    if (!onStage(e)) return scene.current.leave()
    const h = scene.current.hover(...at(e), using, inHand)
    holder.current.style.cursor = h.slot >= 0 ? 'var(--hand) 14 15, pointer' : h.hot ? 'pointer' : ''
    if (h.slot !== over.slot) scene.current.hold(h.slot >= 0 ? here : null, h.slot)
    if (h.over !== over.region || h.slot !== over.slot) setOver({ region: h.over, slot: h.slot })
  }
  const upp = (e) => {
    const d = drag.current
    drag.current = null
    if (!d || d.turned || Math.hypot(e.clientX - d.x, e.clientY - d.y) > 9 || !onStage(e)) return
    act(scene.current?.press(...at(e), using, inHand))
  }
  const keys = (e) => {
    if (e.target !== e.currentTarget || !region || !scene.current) return
    const way = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]
    if (way) {
      e.preventDefault()
      const v = scene.current.way(...way)
      marker.current = [v.x, v.z].map((d, i) => Math.min(12, Math.max(0, marker.current[i] + d)))
      scene.current.marker(...marker.current, using, inHand)
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      act(scene.current.actAt(...marker.current, using, inHand))
      requestAnimationFrame(() => scene.current?.marker(...marker.current, using, inHand))
    }
  }

  const reading = region && open[here]
  const lines = region ? region.slots.map((q, k) => ({ q, k })).filter(({ k }) => reading || filled[here][k]) : []
  const dug = found.filter(([i]) => i === here)
  const after = region ? (here + 1) % regions.length : 0
  const band = region ? p[region.paint] : p.grass

  return (
    <div className={s.live} style={{ '--band': band, '--sky-now': skyOf(colors.sky, day), '--hand': cursorOf(colors.signal) }} data-reading={reading || undefined}>
      <nav className={s.nav} aria-label="Regions">
        <ul ref={nav}>
          {regions.map((r, i) => (
            <li key={r.id}>
              <button type="button" aria-current={here === i ? 'true' : undefined} onClick={() => go(i)} style={{ '--band': p[r.paint] }}>
                <Cube paint={finished[i] ? p[r.paint] : null} size={22} className={s.navCube} />
                <span className={s.navName}>{r.name}</span>
                <span className={s.navTitle}>
                  <span className={s.long}>{r.title}</span>
                  <span className={s.short}>{r.short}</span>
                </span>
                {finished[i] && <span className={s.hush}> (finished)</span>}
              </button>
            </li>
          ))}
        </ul>
      </nav>

      <div
        ref={stage}
        className={s.stage}
        data-ready={ready || undefined}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={upp}
        onPointerCancel={() => (drag.current = null)}
        onPointerLeave={() => {
          scene.current?.leave()
          scene.current?.hold(null)
          setOver(NOWHERE)
        }}
      >
        <div ref={holder} className={s.canvas} />

        {regions.map((r, i) => (
          <div key={r.id}>
            {here === i &&
              r.slots.map((q, k) => (
                <button
                  key={k}
                  type="button"
                  ref={(el) => {
                    ;(slots.current[i] ||= [])[k] = el
                  }}
                  className={s.slot}
                  aria-pressed={filled[i][k]}
                  aria-label={`${r.landmark}, cube ${k + 1} of ${r.slots.length}`}
                  title={filled[i][k] ? 'Lift this cube out' : 'Set a cube here'}
                  onPointerEnter={() => scene.current?.hold(i, k)}
                  onPointerLeave={() => scene.current?.hold(null)}
                  onFocus={() => scene.current?.hold(i, k)}
                  onBlur={() => scene.current?.hold(null)}
                  onClick={() => toggle(k)}
                />
              ))}
            <button
              type="button"
              ref={(el) => {
                posts.current[i] = el
              }}
              className={s.post}
              // away from here it is only a name tag: the buttons at the top go to each region
              aria-hidden={here !== i || undefined}
              tabIndex={here === i ? undefined : -1}
              aria-expanded={here === i ? open[i] : undefined}
              hidden={here === i ? !r.slots.length : over.region !== i}
              onClick={() => (here === i ? readAll() : go(i))}
            >
              {here === i ? (open[i] ? 'Close' : 'Read it all') : r.name}
            </button>
          </div>
        ))}

        {region && (
          <div
            className={s.ground}
            tabIndex={0}
            role="application"
            aria-label={`The ground of the ${region.name.toLowerCase()}. Arrow keys move a marker. Enter ${using === 'set' ? 'sets a cube down' : 'lifts the cube'}.`}
            onKeyDown={keys}
            onFocus={(e) => e.currentTarget.matches(':focus-visible') && scene.current?.marker(...marker.current, using, inHand)}
            onBlur={() => scene.current?.leave()}
          />
        )}

        <div className={s.turns} dir="ltr">
          {region && (
            <button type="button" onClick={() => go(-1)}>
              Whole slab
            </button>
          )}
          <button type="button" aria-label="Turn the model left" title="Turn left" onClick={() => scene.current?.turn(1)}>
            <Turn />
          </button>
          <button type="button" aria-label="Turn the model right" title="Turn right" onClick={() => scene.current?.turn(-1)}>
            <Turn flip />
          </button>
        </div>
      </div>

      <main className={s.desk}>
        {region ? (
          <>
            <h1 className={s.hush}>{model.name}</h1>
            <div className={s.head}>
              <h2>
                {region.title}
                <span>{region.name}</span>
              </h2>
              {(next >= 0 || open[here]) && (
                <button type="button" className={s.plainButton} aria-expanded={open[here]} onClick={readAll}>
                  {open[here] ? 'Show only what is built' : 'Read it all'}
                </button>
              )}
            </div>
            <div className={s.panel} key={region.id}>
              {!lines.length && !dug.length && (
                <p className={s.prompt}>
                  {region.slots.length
                    ? `${region.landmark} is missing ${count(region.slots.length, 'cube', 'cubes')}. Press an outline to set one, and part of the text appears here.`
                    : 'Only the signboard stands here.'}
                </p>
              )}
              <div className={s.entries} aria-live="polite">
                {lines.map(({ q, k }) => (
                  <div key={k} data-line={`${here}-${k}`} className={s.line}>
                    {q.entries.map((e, j) => (
                      <Entry key={j} e={e} paint={slotColour(region, k, p)} fresh={fresh === `${here}-${k}`} />
                    ))}
                  </div>
                ))}
              </div>
              {dug.length > 0 && (
                <div className={s.dug}>
                  <p className={s.dugTitle}>Dug up here</p>
                  <div className={s.entries}>
                    {dug.map(([i, f]) => (
                      <div key={f} data-line={`find-${i}-${f}`} className={s.line}>
                        <Entry e={region.finds[f]} paint={p.straw} fresh={fresh === `find-${i}-${f}`} />
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </>
        ) : (
          <div className={s.hello} style={{ '--letters': Math.max(6, model.longest) }}>
            <h1 dir="auto">{model.name}</h1>
            <div>
              {(model.label || model.where) && <p className={s.role} dir="auto">{[model.label, model.where].filter(Boolean).join(' · ')}</p>}
              <p className={s.prompt}>
                {allDone
                  ? 'Every region is finished. Go back to any of them to read it again.'
                  : built.length > 1
                  ? 'Each region holds one part of the story, and each is missing a few cubes. Set them, and the text appears here.'
                  : 'A few cubes are missing. Set them, and the text appears here.'}
              </p>
            </div>
          </div>
        )}

        <aside className={s.tray} aria-label="Cube tray">
          {region ? (
            <>
              <div className={s.hand}>
                {next >= 0 ? (
                  <button type="button" className={s.set}
                    onClick={() => toggle(next, true)}
                    onPointerEnter={(e) => e.pointerType === 'mouse' && scene.current?.hold(here, next)}
                    onPointerLeave={() => scene.current?.hold(null)}
                  >
                    <Cube paint={colors.signal} size={30} />
                    <span>
                      Set a cube
                      <small>{sum(filled[here].map((v) => !v))} left</small>
                    </span>
                  </button>
                ) : (
                  <button type="button" className={s.set} onClick={() => go(allDone ? -1 : after)}>
                    <Cube paint={allDone ? colors.signal : p[regions[after].paint]} size={30} />
                    <span>
                      {allDone ? 'See the whole slab' : `On to the ${regions[after].name.toLowerCase()}`}
                      <small>{allDone ? 'Every region is finished' : finished[here] ? `${region.landmark} is finished` : 'The next region'}</small>
                    </span>
                  </button>
                )}
                <span className={s.rest} aria-hidden="true">
                  {region.slots.map((_, k) => (
                    <Cube key={k} paint={filled[here][k] ? slotColour(region, k, p) : null} size={18} />
                  ))}
                </span>
              </div>
              <div className={s.dig}>
                <div className={s.modes} role="group" aria-label="What a press on the ground does">
                  <button type="button" aria-pressed={using === 'lift'} onClick={() => setMode('lift')}>
                    Dig
                  </button>
                  <button type="button" aria-pressed={using === 'set'} disabled={!pocket.length} onClick={() => setMode('set')}>
                    {inHand && <Cube paint={inHand} size={18} />}
                    Set down{pocket.length > 0 && ` ${pocket.length}`}
                  </button>
                  {pocket.length > 0 && (
                    <button
                      type="button"
                      data-mend
                      onClick={() => {
                        scene.current?.mend()
                        setPocket([])
                        setMode('lift')
                        setSay('All cubes are back in place.')
                      }}
                    >
                      Refill
                    </button>
                  )}
                </div>
                {model.finds > 0 && (
                  <p className={s.note}>
                    {buriedHere > 0
                      ? `${count(buriedHere, 'small thing', 'small things')} buried here, ${buriedAll} in all`
                      : buriedAll
                        ? `Nothing more buried here, ${buriedAll} elsewhere`
                        : 'Everything has been dug up'}
                  </p>
                )}
              </div>
            </>
          ) : (
            <>
              <button type="button" className={s.set} onClick={() => go(start)}>
                <Cube paint={colors.signal} size={30} />
                <span>
                  {allDone ? 'Back to the' : sum(finished) ? 'Go on in the' : 'Start in the'} {regions[start].name.toLowerCase()}
                  <small>
                    {sum(finished)} of {count(built.length, 'region', 'regions')} finished
                  </small>
                </span>
              </button>
              <button type="button" className={s.plainButton} onClick={onPlain}>
                Read it as a plain page
              </button>
              {buriedAll > 0 && <p className={s.note}>{count(buriedAll, 'small thing is', 'small things are')} buried in the ground</p>}
            </>
          )}
        </aside>
      </main>
      <p className={s.hush} role="status">
        {say}
      </p>
    </div>
  )
}

// a bent arrow, drawn on a grid of nine by eight
const ARROW = ['..x......', '.xx......', 'xxxxxxx..', '.xx...xx.', '..x....x.', '.......x.', '......xx.', '..xxxxx..']
const Turn = ({ flip }) => (
  <svg viewBox="0 0 9 8" width="25" height="22" aria-hidden="true" focusable="false" shapeRendering="crispEdges" style={flip ? { transform: 'scaleX(-1)' } : undefined}>
    <path d={ARROW.flatMap((row, y) => [...row].map((c, x) => (c === 'x' ? `M${x} ${y}h1v1h-1z` : ''))).join('')} fill="currentColor" />
  </svg>
)
