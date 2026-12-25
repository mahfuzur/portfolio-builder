import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { engrave, measure } from './engrave.js'
import { fontVars } from './fonts'
import { Notes } from './Notes'
import { createPlayer } from './player.js'
import { compose } from './score.js'
import { Score } from './Score'
import { createSound } from './sound.js'
import s from './sheet.module.css'

const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i
const COLORS = ['paper', 'ink', 'stave', 'red', 'pencil', 'cursor']
const PRINTED = { w: 1280, h: 540 } // the page as built, before a window is known
const FIRST = 8 // bars in the page as built
const useEarly = typeof window === 'undefined' ? useEffect : useLayoutEffect
const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

const Icon = ({ d, box = '0 0 24 24' }) => (
  <svg viewBox={box} aria-hidden="true">
    <path d={d} />
  </svg>
)

export default function SheetMusic({ resume, settings }) {
  const score = useMemo(() => compose(resume, settings), [resume, settings])
  const [size, setSize] = useState(PRINTED)
  const view = useMemo(() => ({ ...measure(score, size), w: size.w }), [score, size])
  const geo = useMemo(() => engrave(score, view), [score, view])
  const total = score.bars.length

  const [player, setPlayer] = useState(null) // none until the page is awake
  const [range, setRange] = useState([0, FIRST])
  const [state, setState] = useState({ bar: 0, inked: 1, playing: false })
  const [sound, setSound] = useState(false)
  const [reading, setReading] = useState(false)
  const root = useRef(null)
  const panel = useRef(null)
  const strip = useRef(null)
  const cursor = useRef(null)
  const nib = useRef(null)
  const voice = useRef(null)
  const back = useRef(0)

  const style = useMemo(() => {
    const colors = settings?.colors && typeof settings.colors === 'object' ? settings.colors : {}
    return Object.fromEntries(COLORS.filter((k) => HEX.test(colors[k])).map((k) => [`--${k}`, colors[k]]))
  }, [settings])

  useEffect(() => {
    const was = document.body.style.background
    document.body.style.background = getComputedStyle(root.current).getPropertyValue('--paper')
    return () => {
      document.body.style.background = was
    }
  }, [style])

  // ---- the page takes the measure of its window
  useEarly(() => {
    const el = strip.current
    const read = () => setSize((z) => (Math.abs(z.w - el.clientWidth) < 1 && Math.abs(z.h - el.clientHeight) < 1 ? z : { w: el.clientWidth, h: el.clientHeight }))
    read()
    const watch = new ResizeObserver(read)
    watch.observe(el)
    return () => watch.disconnect()
  }, [])

  useEarly(() => {
    const p = createPlayer(score, (news) => setState((x) => ({ ...x, ...news })))
    setPlayer(p)
    return () => {
      p.stop()
      setPlayer(null)
    }
  }, [score])

  // only the bars near the window are on the page
  const look = useCallback(() => {
    const el = strip.current
    const from = el.scrollLeft / view.k - 500
    const to = (el.scrollLeft + el.clientWidth) / view.k + 700
    let a = geo.bars.findIndex((b) => b.x + b.width > from)
    if (a < 0) a = geo.bars.length
    let b = a
    while (b < geo.bars.length && geo.bars[b].x < to) b++
    setRange((r) => (r[0] === a && r[1] === b ? r : [a, b]))
    // a movement's name stays in the window for as long as the movement does
    const edge = el.scrollLeft / view.k + view.margin
    for (const name of el.querySelectorAll('[data-stick]')) {
      const box = name.parentElement
      const by = Math.max(0, Math.min(edge - box.offsetLeft, box.offsetWidth - name.offsetWidth))
      name.style.translate = `${by.toFixed(2)}px 0`
    }
  }, [geo, view])

  useEarly(() => {
    if (!player) return
    player.place(geo, view, { strip: strip.current, cursor: cursor.current, nib: nib.current, moved: look })
    look()
  }, [player, geo, view, look])

  useEffect(() => {
    if (!player) return
    // let the page be seen before the pen comes down
    const wait = setTimeout(() => player.start(calm()), calm() ? 0 : 350)
    return () => clearTimeout(wait)
  }, [player])

  // ---- going somewhere
  const seek = useCallback((bar) => player?.seek(bar), [player])
  const stops = useMemo(() => [...score.parts.filter((p) => p.kind !== 'pause').map((p) => p.start), ...(score.end ? [total] : [])], [score, total])
  const step = useCallback((by) => player && seek(Math.max(0, Math.min(total, by < 0 ? Math.ceil(player.time - 0.35) - 1 : Math.floor(player.time + 1e-6) + 1))), [player, seek, total])
  const leap = useCallback(
    (by) => {
      if (!player) return
      const t = player.time
      const to = by > 0 ? stops.find((x) => x > t + 0.01) : [...stops].reverse().find((x) => x < t - 0.5)
      seek(to ?? (by > 0 ? total : 0))
    },
    [player, seek, stops, total]
  )
  const toggle = useCallback(() => player?.play(!player.playing), [player])
  const speak = useCallback(() => {
    if (!voice.current) voice.current = createSound()
    if (!voice.current) return
    voice.current.ready()
    setSound((on) => !on)
  }, [])
  useEffect(() => {
    player?.voice(sound ? voice.current : null)
  }, [player, sound])
  useEffect(
    () => () => {
      voice.current?.close()
      voice.current = null
    },
    []
  )

  useEffect(() => {
    const onKey = (e) => {
      if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return
      if (e.target.closest?.('input, textarea, select, [contenteditable]')) return
      const act = { ' ': toggle, ArrowRight: () => step(1), ArrowLeft: () => step(-1), PageDown: () => leap(1), PageUp: () => leap(-1), m: speak, M: speak, Home: () => seek(0), End: () => seek(total) }[e.key]
      // on a button or a link the space bar belongs to it
      if (!act || (e.key === ' ' && e.target.closest?.('button, a'))) return
      e.preventDefault()
      if (e.repeat && (e.key === ' ' || e.key.toLowerCase() === 'm')) return
      act()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [toggle, step, leap, speak, seek, total])

  // Turning the wheel or swiping moves the strip; the cursor takes it back a while later if it is playing.
  useEffect(() => {
    const el = strip.current
    if (!player) return
    const free = () => {
      player.hold(false)
      clearTimeout(back.current)
      back.current = setTimeout(() => player.playing && player.hold(true), 4000)
    }
    const onWheel = (e) => {
      if (e.ctrlKey) return
      const by = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? 0 : e.deltaY * (e.deltaMode ? 24 : 1)
      const end = by > 0 ? el.scrollLeft >= el.scrollWidth - el.clientWidth - 1 : el.scrollLeft <= 0
      if (by && end) return
      free()
      if (by) {
        e.preventDefault()
        el.scrollLeft += by
      }
    }
    el.addEventListener('wheel', onWheel, { passive: false })
    el.addEventListener('touchmove', free, { passive: true })
    el.addEventListener('scroll', look, { passive: true })
    return () => {
      clearTimeout(back.current)
      el.removeEventListener('wheel', onWheel)
      el.removeEventListener('touchmove', free)
      el.removeEventListener('scroll', look)
    }
  }, [player, look])

  const press = (e) => {
    const bar = e.target.closest('[data-bar]')
    if (bar) seek(Number(bar.dataset.bar))
  }

  // ---- what is being played
  const ended = state.bar >= total
  const partIndex = ended ? (score.end ? 'end' : score.parts.length - 1) : score.bars[state.bar].part
  const part = partIndex === 'end' ? null : score.parts[partIndex]
  const sung = part ? part.phrases.filter((f) => f.from <= state.bar && state.bar < f.to) : []
  const latest = [...sung].sort((a, b) => b.from - a.from)[0]
  const activeKey = sung.map((f) => f.block).join()
  const active = useMemo(() => new Set(activeKey ? activeKey.split(',').map(Number) : []), [activeKey])
  const focus = latest?.block

  // The panel turns to the page, then to the phrase on it, without moving anything else.
  useEffect(() => {
    if (!player) return
    const el = panel.current
    const page = el.querySelector(`[data-page="${partIndex}"]`)
    const block = focus !== undefined && el.querySelector(`[data-block="${focus}"]`)
    if (!page) return
    const box = el.getBoundingClientRect()
    const y = (node) => node.getBoundingClientRect().top - box.top + el.scrollTop
    let to = y(page)
    if (block && block.previousElementSibling && y(block) + Math.min(block.offsetHeight, el.clientHeight * 0.6) > to + el.clientHeight) to = y(block) - 14
    el.scrollTo({ top: to, behavior: calm() ? 'auto' : 'smooth' })
  }, [player, partIndex, focus, size])

  const block = part?.blocks.find((b) => b.id === focus)
  const said = !reading ? '' : part ? [part.numeral, part.title, part.at, block?.title !== part.title && block?.title, block?.paras.join(' '), block?.points.join('. ')].filter(Boolean).join('. ') : 'The end. Composer’s note.'
  const label = part ? part.title : 'Composer’s note'

  return (
    <div ref={root} className={`${s.root} ${fontVars}`} style={style} data-printed={player ? undefined : true} data-single={score.two ? undefined : true}>
      <div ref={strip} className={s.strip} tabIndex={-1} dir="ltr" onClick={press}>
        <Score score={score} geo={geo} view={view} player={player} range={range} inked={state.inked} now={state.playing} nodes={{ cursor, nib }} />
      </div>

      <div className={s.transport} role="group" aria-label="Transport" dir="ltr">
        <button type="button" onClick={() => leap(-1)} aria-label="Previous movement">
          <Icon d="M5 4h3v16H5zM19 5v14L9.5 12z" />
        </button>
        <button type="button" className={s.play} onClick={toggle} aria-label={state.playing ? 'Pause' : 'Play'}>
          <Icon d={state.playing ? 'M7 5h3.6v14H7zM13.4 5H17v14h-3.6z' : 'M8 4.6v14.8L20 12z'} />
        </button>
        <button type="button" onClick={() => leap(1)} aria-label="Next movement">
          <Icon d="M16 4h3v16h-3zM5 5v14l9.500-7z" />
        </button>
        <p className={s.place}>
          {part?.numeral && <b>{part.numeral}</b>}
          <span dir="auto">{label}</span>
          <i>{ended ? 'Fine' : `bar ${state.bar + 1} of ${total}`}</i>
        </p>
        <p className={s.keys} aria-hidden="true">
          <kbd>Space</kbd> plays, <kbd>←</kbd> <kbd>→</kbd> a bar, <kbd>Page</kbd> a movement
        </p>
        <button type="button" className={s.read} aria-pressed={reading} onClick={() => setReading((x) => !x)}>
          Read each phrase
        </button>
        <button type="button" className={s.sound} aria-pressed={sound} onClick={speak} aria-label="Sound">
          <Icon d={sound ? 'M4 9.500h3.500L12 5.500v13l-4.500-4H4zM15 8.500q2.600 3.500 0 7l1.100.9q3.400-4.400 0-8.800zM17.700 6.300q4.300 5.700 0 11.400l1.200.9q4.900-6.600 0-13.200z' : 'M4 9.500h3.500L12 5.500v13l-4.500-4H4zM15.200 9.900l1.100-1.100 2.100 2.100 2.100-2.100 1.100 1.100-2.100 2.100 2.100 2.100-1.100 1.100-2.100-2.100-2.100 2.100-1.100-1.100 2.100-2.100z'} />
          <span aria-hidden="true">{sound ? 'Sound on' : 'Sound off'}</span>
        </button>
      </div>

      <main ref={panel} className={s.panel} tabIndex={0} aria-label="Programme notes" dir={score.rtl ? 'rtl' : 'ltr'}>
        <Notes score={score} active={active} onSeek={seek} />
      </main>
      <p className={s.hear} aria-live="polite">
        {said}
      </p>
    </div>
  )
}
