import { useEffect, useMemo, useRef, useState } from 'react'
import Card, { Flat } from './Card'
import { isReduced, useDeck } from './deck'
import { random } from './doodle'
import { fontVars } from './fonts'
import Hand, { isRtl } from './Hand'
import Player from './Player'
import { closeSound, turnSound } from './sound'
import Tape, { Shell } from './Tape'
import { makeTapes } from './tapes'
import s from './cassette-mixtape.module.css'

const HEX = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i
const COLORS = { blanket: '#1f2f6e', box: '#b58a5a', card: '#f7f3e8', player: '#e4dcc8', shell: '#3a3c40', red: '#d5402b', ink: '#2743a6' }

// Where a tape can lie: x, y and turn in the upright box, then in the wide box of a tablet. The first is the top of the heap.
const SPOTS = [
  [50, 54, -5, 50, 53, -4],
  [33, 16, -10, 16, 27, -11],
  [69, 28, 13, 83, 28, 10],
  [33, 83, 9, 20, 76, 10],
  [69, 81, -12, 81, 74, -9],
  [17, 47, -81, 38, 20, 5],
  [82, 54, 74, 63, 22, -7],
  [53, 91, -3, 38, 84, -5],
  [54, 10, 4, 63, 82, 12],
]
// Which lies over which: the right-hand tape of each pair covers the end of its neighbour, so both titles can be read.
const DEPTH = [20, 6, 7, 8, 9, 2, 3, 1, 0]
const ROW = [[50, 18, -2, 17, 50, -2], [50, 50, 1.5, 50, 50, 1.5], [50, 82, -1.5, 83, 50, -1]]
const PAIR = [[50, 30, -3, 28, 50, -3], [50, 70, 2.5, 72, 50, 2.5]]
const spotsFor = (n) => (n === 1 ? [[50, 50, -3, 50, 50, -3]] : n === 2 ? PAIR : n === 3 ? ROW : SPOTS)

const formOf = (tape, few, narrow) => {
  if (tape.kind === 'project' || tape.kind === 'school') return 'bare'
  if (tape.kind !== 'job' || few) return 'case'
  const form = ['case', 'bare', 'case', 'edge', 'bare', 'case'][(tape.id - 1) % 6]
  return narrow && form === 'edge' ? 'case' : form
}

// Knitting: rows of stitches in the blanket's colour, with a red row and a dotted cream one in every repeat.
function knit(color) {
  const w = 14
  const h = 11
  const rows = 34
  let d = `<rect width='${w * 4}' height='${h * rows}' fill='${color}'/><rect width='${w * 4}' height='${h * rows}' fill='#000' opacity='.34'/>`
  for (let y = -1; y < rows; y++)
    for (let x = 0; x < 4; x++) {
      const k = (y + rows) % rows
      const fill = k === 4 || k === 10 ? '#d5402b' : (k === 6 && x % 2 === 0) || (k === 7 && x % 2 === 1) || (k === 8 && x % 2 === 0) ? '#e4dcc8' : color
      const cx = x * w
      const cy = y * h
      d += `<g fill='${fill}'><path d='M${cx + 7} ${cy + 16}C${cx + 6} ${cy + 9} ${cx + 3} ${cy + 5} ${cx + 0.6} ${cy + 3}C${cx} ${cy + 9} ${cx + 2} ${cy + 13} ${cx + 7} ${cy + 16}'/><path d='M${cx + 7} ${cy + 16}C${cx + 8} ${cy + 9} ${cx + 11} ${cy + 5} ${cx + 13.4} ${cy + 3}C${cx + 14} ${cy + 9} ${cx + 12} ${cy + 13} ${cx + 7} ${cy + 16}' opacity='.86'/></g>`
    }
  return `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='${w * 4}' height='${h * rows}'>${d}</svg>`)}")`
}

export default function CassetteMixtape({ resume, settings }) {
  const { tapes, layers, skills } = useMemo(() => makeTapes(resume, settings), [resume, settings])
  const pace = settings?.pace >= 0.25 && settings?.pace <= 4 ? settings.pace : 1
  const autoplay = settings?.autoplay !== false
  const colors = useMemo(() => Object.fromEntries(Object.entries(COLORS).map(([k, v]) => [k, HEX.test(settings?.colors?.[k] || '') ? settings.colors[k] : v])), [settings])
  const backdrop = useMemo(() => knit(colors.blanket), [colors])
  const rtl = isRtl(tapes[0].title)

  const [loud, setLoud] = useState(false)
  const [level, setLevel] = useState(0)
  const [active, setActive] = useState(tapes[0].id)
  const [hot, setHot] = useState(null)
  const [coming, setComing] = useState(null)
  const [flights, setFlights] = useState([])
  const [open, setOpen] = useState(false)
  const [narrow, setNarrow] = useState(false)

  const deck = useDeck(tapes, { pace, loud })
  const { state, live, set, later, hush, play, stop, flip, ready, reset } = deck
  const loaded = state.tape === null ? null : tapes[state.tape]
  const well = useRef(null)
  const cardBox = useRef(null)
  const listRef = useRef(null)
  const sheetRef = useRef(null)
  const lidRef = useRef(null)
  const spots = useRef({})
  const flightNo = useRef(0)

  // the opening: the top tape is already in, and the play key goes down by itself
  useEffect(() => {
    if (!autoplay || isReduced()) return
    const id = setTimeout(() => live.current.tape === 0 && !live.current.playing && !live.current.lid && play(), 1100)
    return () => clearTimeout(id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  useEffect(() => {
    const before = document.body.style.background
    document.body.style.background = colors.blanket
    const q = window.matchMedia('(max-width: 640px)')
    const see = () => setNarrow(q.matches)
    see()
    q.addEventListener('change', see)
    return () => {
      document.body.style.background = before
      q.removeEventListener('change', see)
      closeSound()
    }
  }, [colors])

  const fly = (id, home) => {
    const to = well.current?.getBoundingClientRect()
    if (!to || isReduced()) return
    const el = spots.current[id]
    const box = (el && el.offsetParent !== null ? el : lidRef.current || listRef.current)?.getBoundingClientRect()
    if (!box) return
    const turn = el ? parseFloat(getComputedStyle(el).getPropertyValue('--turn')) || 0 : 0
    const width = el?.offsetWidth || 200
    const there = { x: to.left + to.width / 2, y: to.top + to.height / 2, w: to.width * 0.9, r: 0 }
    const box0 = { x: box.left + box.width / 2, y: box.top + box.height / 2, w: width * 0.92, r: turn }
    setFlights((f) => [...f, { key: ++flightNo.current, tape: tapes[id], from: home ? there : box0, to: home ? box0 : there }])
  }
  const load = (id) => {
    if (live.current.turning || coming !== null) return
    if (id === live.current.tape) return live.current.playing ? undefined : play()
    hush()
    const old = live.current.tape
    set({ playing: false, lid: true, key: '', gone: old !== null })
    if (old !== null) fly(old, true)
    fly(id, false)
    setComing(id)
    setActive(id)
    setHot(null)
    later(() => {
      reset()
      ready({ tape: id, gone: false })
      setComing(null)
      if (cardBox.current?.getBoundingClientRect().top < 0) cardBox.current.scrollIntoView({ block: 'start', behavior: isReduced() ? 'auto' : 'smooth' })
    }, 470)
    later(() => set({ lid: false }), 580)
    if (autoplay) later(play, 1000)
  }
  const eject = () => {
    const old = live.current.tape
    if (old === null || live.current.lid) return
    hush()
    set({ playing: false, lid: true, gone: true })
    fly(old, true)
    later(() => ready({ tape: null, gone: false }), 470)
    later(() => set({ lid: false }), 760)
  }
  const onStop = () => (live.current.playing || live.current.key ? stop() : eject())

  // Space plays and F turns over, unless the visitor is on something that has its own use for the key
  const keys = useRef({})
  keys.current = { play, stop, flip }
  useEffect(() => {
    const down = (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return
      const own = e.target.closest?.('button, a, input, select, textarea, [contenteditable]')
      if (e.key === ' ' && !own) {
        e.preventDefault()
        if (live.current.playing) keys.current.stop()
        else keys.current.play()
      } else if (e.key.toLowerCase() === 'f' && !e.target.closest?.('input, textarea, [contenteditable]')) keys.current.flip()
    }
    window.addEventListener('keydown', down)
    return () => window.removeEventListener('keydown', down)
  }, [live])

  const shown = layers[level] || layers[0]
  const boxLayers = layers.slice(0, 2)
  const outside = layers[2] || []
  const onList = (e) => {
    const i = shown.indexOf(active)
    const step = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key]
    let next = null
    if (step) next = shown[(i + step + shown.length) % shown.length]
    else if (e.key === 'Home') next = shown[0]
    else if (e.key === 'End') next = shown[shown.length - 1]
    else if (e.key === 'Enter') load(shown[Math.max(0, i)])
    else return
    e.preventDefault()
    if (next === null) return
    setActive(next)
    setHot(next)
    if (narrow) spots.current[next]?.scrollIntoView({ block: 'center' })
  }
  const dig = () => {
    const next = level ? 0 : 1
    setLevel(next)
    setActive(layers[next][0])
    setHot(null)
  }

  const hasSheet = skills.length > 0 || outside.length > 0
  const openSheet = () => {
    setOpen(true)
    requestAnimationFrame(() => sheetRef.current?.focus({ preventScroll: true }))
  }
  const shutSheet = () => {
    setOpen(false)
    requestAnimationFrame(() => lidRef.current?.focus({ preventScroll: true }))
  }
  const fromSheet = (id) => {
    const at = layers.findIndex((l) => l.includes(id))
    if (at >= 0 && at < 2) setLevel(at)
    setOpen(false)
    listRef.current?.focus({ preventScroll: true })
    load(id)
  }

  const place = (id, i, layer) => {
    const set = spotsFor(layer.length)
    const [x, y, r, x2, y2, r2] = set[i % set.length]
    const jig = random(id * 31 + 5)
    const few = layer.length <= 3
    const shake = few || !i ? 0 : 1
    const off = (n) => (jig() - 0.5) * n * shake
    return {
      className: `${s.spot} ${i === 0 && !few && layer === layers[0] ? s.topmost : ''} ${few ? s.roomy : ''}`,
      style: { '--x': `${x + off(5)}%`, '--y': `${y + off(4)}%`, '--r': `${r + off(6)}deg`, '--x2': `${x2 + off(3)}%`, '--y2': `${y2 + off(5)}%`, '--r2': `${r2 + off(5)}deg`, '--fan': `${(jig() - 0.5) * 5}deg`, '--slip': `${(jig() - 0.5) * 7}%`, '--z': DEPTH[i % 9], '--i': i },
    }
  }
  const isOut = (id) => id === state.tape || id === coming
  const vars = Object.fromEntries(Object.entries(colors).map(([k, v]) => [`--${k}`, v]))
  const refsTo = (ids) =>
    ids.map((id) => (
      <button key={id} type="button" className={s.ref} onClick={() => fromSheet(id)} aria-label={`Play tape ${tapes[id].no}, ${tapes[id].title}`}>
        {tapes[id].no}
      </button>
    ))

  return (
    <div className={`${s.scene} ${fontVars}`} style={{ ...vars, backgroundImage: backdrop }} dir={rtl ? 'rtl' : 'ltr'}>
      <noscript>
        <style>{`.${s.stage}{display:none!important}`}</style>
        <Flat tapes={tapes} skills={skills} />
      </noscript>

      <main className={s.stage}>
        {(!loaded || loaded.kind !== 'me') && <h1 className={s.sr}>{tapes[0].title}</h1>}
        <div className={s.cardBox} ref={cardBox}>
          <button type="button" className={s.toBox} onClick={() => listRef.current?.scrollIntoView({ block: 'start', behavior: isReduced() ? 'auto' : 'smooth' })}>
            the box <span aria-hidden="true">↓</span>
          </button>
          {loaded ? <Card key={loaded.id} tape={loaded} deck={deck} rtl={rtl} /> : <p className={s.scrap}>Nothing in the player. Pick a tape out of the box.</p>}
        </div>

        <section className={s.crate} aria-label="Shoebox of tapes">
          <div className={s.lid}>
            {hasSheet ? (
              <button type="button" ref={lidRef} className={s.peek} onClick={openSheet} aria-expanded={open}>
                <b>{skills.length ? 'What I can do' : 'More tapes'}</b>
                <span aria-hidden="true">
                  <Hand>{skills.length ? skills.map((k) => k.name || k.items[0].name).join(', ') : outside.map((id) => tapes[id].title).join(', ')}</Hand>
                </span>
              </button>
            ) : (
              <span className={s.scrawl} aria-hidden="true">
                tapes!
              </span>
            )}
          </div>

          <div className={s.box}>
            <span className={s.wallNote} aria-hidden="true">
              please rewind
            </span>
            <div className={s.pile} aria-hidden="true">
              {boxLayers.map((layer, l) => (
                <div key={l} className={s.layer} data-at={l === level ? 'top' : l < level ? 'lifted' : 'under'}>
                  {layer.map((id, i) => {
                    const p = place(id, i, layer)
                    const form = formOf(tapes[id], layer.length <= 3, narrow)
                    return (
                      <div key={id} {...p} ref={(el) => { spots.current[id] = el }} data-form={form} data-hot={(l === level && hot === id) || undefined}>
                        <Tape tape={tapes[id]} form={form} out={isOut(id)} fan={narrow && layer.length > 3} />
                      </div>
                    )
                  })}
                </div>
              ))}
            </div>
            <div
              ref={listRef}
              className={s.hits}
              role="listbox"
              aria-label="Tapes in the box"
              aria-activedescendant={`cm-tape-${active}`}
              tabIndex={0}
              onKeyDown={onList}
              onFocus={(e) => e.target.matches(':focus-visible') && setHot(active)}
              onBlur={() => setHot(null)}
              onPointerLeave={() => setHot(null)}
            >
              {shown.map((id, i) => {
                const p = place(id, i, shown)
                const t = tapes[id]
                return (
                  <div
                    key={id}
                    id={`cm-tape-${id}`}
                    role="option"
                    aria-selected={state.tape === id}
                    aria-label={[`Tape ${t.no}`, t.title, t.role, t.years].filter(Boolean).join(', ')}
                    {...p}
                    data-form={formOf(t, shown.length <= 3, narrow)}
                    onPointerEnter={(e) => e.pointerType === 'mouse' && setHot(id)}
                    onClick={() => load(id)}
                  />
                )
              })}
            </div>
            {boxLayers.length > 1 && (
              <button type="button" className={s.dig} onClick={dig}>
                {level ? 'put them back' : `dig deeper: ${layers[1].length} older tapes`}
              </button>
            )}
          </div>

          {hasSheet && (
            <section
              ref={sheetRef}
              className={s.sheet}
              data-open={open || undefined}
              tabIndex={-1}
              aria-label="Sheet of lined paper"
              onKeyDown={(e) => e.key === 'Escape' && open && shutSheet()}
            >
              {skills.length > 0 && (
                <>
                  <h2>What I can do</h2>
                  {skills.some((k) => k.on.length || k.items.some((x) => x.on.length)) && <p className={s.key}>The numbers say which tapes it is on.</p>}
                  {skills.map((k, i) => (
                    <div key={i} className={s.group}>
                      {k.name && (
                        <h3>
                          <Hand>{k.name}</Hand>
                          {refsTo(k.on)}
                        </h3>
                      )}
                      {k.items.length > 0 && (
                        <ul>
                          {k.items.map((x, n) => (
                            <li key={n}>
                              <span>
                                <Hand>{x.name}</Hand>
                              </span>
                              {refsTo(x.on)}
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  ))}
                </>
              )}
              {outside.length > 0 && (
                <div className={s.group}>
                  <h2>Did not fit in the box</h2>
                  <ul>
                    {outside.map((id) => (
                      <li key={id}>
                        <span>
                          <Hand>{[tapes[id].title, tapes[id].role].filter(Boolean).join(', ')}</Hand> <bdi dir="ltr">{tapes[id].years}</bdi>
                        </span>
                        {refsTo([id])}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              <button type="button" className={s.tuck} onClick={shutSheet}>
                tuck it back
              </button>
            </section>
          )}
        </section>

        <div className={s.dock}>
          <Player
            tape={loaded}
            deck={deck}
            wellRef={well}
            sound={loud}
            onStop={onStop}
            onSound={
              settings?.sound === false
                ? null
                : () => {
                    turnSound(!loud)
                    setLoud(!loud)
                  }
            }
          />
        </div>

        <p className={s.sr} role="status">
          {loaded && !state.gone ? `${loaded.title}, side ${loaded.sides[state.side].letter}${state.ended ? ', finished' : ''}` : ''}
        </p>
      </main>

      {flights.map((f) => (
        <Flight key={f.key} {...f} done={() => setFlights((all) => all.filter((x) => x.key !== f.key))} />
      ))}
    </div>
  )
}

// A shell on its way between the box and the player.
function Flight({ tape, from, to, done }) {
  const ref = useRef(null)
  const end = useRef(done)
  useEffect(() => {
    const at = (p, up = 0, k = 1) => `translate(${p.x - 110}px, ${p.y - 70 + up}px) rotate(${p.r}deg) scale(${(p.w / 220) * k})`
    const mid = { x: (from.x + to.x) / 2, y: (from.y + to.y) / 2, w: (from.w + to.w) / 2, r: to.r + (from.r - to.r) * 0.3 }
    const a = ref.current.animate([{ transform: at(from), easing: 'cubic-bezier(.1,.7,.4,1)' }, { transform: at(mid, -50, 1.14), easing: 'cubic-bezier(.4,0,.9,.6)' }, { transform: at(to) }], { duration: 470, fill: 'both' })
    a.onfinish = () => end.current()
    return () => a.cancel()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  return (
    <div ref={ref} className={s.flight} aria-hidden="true">
      <Shell tape={tape} />
    </div>
  )
}
