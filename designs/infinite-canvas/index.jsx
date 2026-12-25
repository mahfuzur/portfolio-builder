import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import Board from './Board.jsx'
import Dock from './Dock.jsx'
import { fontVars } from './fonts.js'
import { layersOf, layOut, strip } from './measure.js'
import { makeModel } from './model.js'
import { createView } from './view.js'
import s from './canvas.module.css'

const HEX = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i
const COLORS = ['board', 'dots', 'ink', 'blue', 'red', 'highlighter']
const useBrowserLayout = typeof window === 'undefined' ? useEffect : useLayoutEffect

// a board as wide as its window, an upright one, or a phone's
const kindOf = (w, h) => (w >= h ? 'wide' : w >= 640 ? 'tablet' : 'phone')

// how many cards stand in a row
const colsOf = (kind, narrow) => (id, n) => {
  if (id === 'contact') return 1
  if (id === 'education') return n > 3 ? 2 : 1
  if (id === 'skills') return kind === 'wide' ? Math.min(2, n) : n > 5 && kind === 'tablet' ? 2 : 1
  if (id === 'also') return kind === 'wide' ? Math.min(2, n) : 1
  if (kind === 'wide') return Math.min(narrow ? 2 : 4, n)
  if (kind === 'tablet') return n === 4 ? 2 : Math.min(3, n)
  return n <= 3 ? 1 : 2
}

export default function InfiniteCanvas({ resume, settings }) {
  const model = useMemo(() => makeModel(resume, settings), [resume, settings])
  const [live, setLive] = useState(false) // the board, or the plain page the server sent
  const [mounted, setMounted] = useState(false)
  const [size, setSize] = useState(null)
  const [plan, setPlan] = useState(null)
  const [at, setAt] = useState({ stop: 0, far: true })
  const [depth, setDepth] = useState('titles')
  const [hint, setHint] = useState(true)
  const [touch, setTouch] = useState(false)

  const root = useRef(null)
  const stage = useRef(null)
  const world = useRef(null)
  const dotsA = useRef(null)
  const dotsB = useRef(null)
  const dock = useRef(null)
  const frame = useRef(null)
  const mark = useRef(null)
  const back = useRef(null)
  const view = useRef(null)
  const opened = useRef(false) // the lettering has arrived
  const played = useRef(false) // the opening is for the first arrival only

  const kind = size ? kindOf(size.w, size.h) : 'wide'
  const narrow = Boolean(size && size.w < 1000)
  const cols = useMemo(() => colsOf(kind, narrow), [kind, narrow])

  useBrowserLayout(() => {
    setMounted(true)
    setLive(true)
    setTouch(window.matchMedia('(hover: none)').matches)
  }, [])

  // the page behind the board takes its colour
  useEffect(() => {
    const before = document.body.style.background
    document.body.style.background = getComputedStyle(root.current).getPropertyValue('--board')
    return () => {
      document.body.style.background = before
    }
  }, [settings])

  /* ---------- the size of the window, once the lettering has arrived ---------- */
  useEffect(() => {
    if (!live) return
    let timer = 0
    let gone = false
    const read = () => {
      const el = stage.current
      if (gone || !el || !el.clientWidth || !el.clientHeight) return
      setSize((was) => (was && was.w === el.clientWidth && was.h === el.clientHeight ? was : { w: el.clientWidth, h: el.clientHeight, n: (was?.n || 0) + 1 }))
    }
    const late = () => !gone && setSize((was) => (was ? { ...was, n: was.n + 1 } : was))
    const watch = new ResizeObserver(() => {
      if (!opened.current) return
      clearTimeout(timer)
      timer = setTimeout(read, 120)
    })
    const wait = new Promise((r) => setTimeout(r, 1500))
    const fonts = document.fonts
    Promise.race([fonts.ready, wait]).then(() => {
      if (gone) return
      opened.current = true
      read()
      watch.observe(stage.current)
      fonts.addEventListener?.('loadingdone', late)
    })
    return () => {
      gone = true
      opened.current = false
      clearTimeout(timer)
      watch.disconnect()
      fonts.removeEventListener?.('loadingdone', late)
    }
  }, [live])

  /* ---------- lay it out ---------- */
  useBrowserLayout(() => {
    if (!live || !size) return
    const el = world.current
    // what the bar along the foot takes away
    const foot = size.h > size.w ? 130 : size.h <= 520 ? 80 : 0
    setPlan(layOut({ world: el, model, kind, W: size.w, H: size.h - foot }))
    return () => strip(el)
  }, [live, size, model, kind, cols])

  /* ---------- the view onto it ---------- */
  useEffect(() => {
    if (!live) return
    const box = () => {
      const a = dock.current?.getBoundingClientRect()
      const b = stage.current.getBoundingClientRect()
      return a && { x: a.left - b.left, y: a.top - b.top, w: a.width, h: a.height }
    }
    view.current = createView({
      stage: stage.current,
      world: world.current,
      dots: [dotsA.current, dotsB.current],
      dock: { rect: box, frame: () => frame.current, mark: () => mark.current },
      onHere: (stop, far) => setAt({ stop, far }),
      onDepth: setDepth,
      onTouch: () => setHint(false),
    })
    return () => {
      view.current.stop()
      view.current = null
      setPlan(null)
      setSize(null)
    }
  }, [live])

  useEffect(() => {
    if (!plan || !view.current || !size) return
    view.current.show(plan, {
      width: size.w,
      height: size.h,
      layers: layersOf(world.current, plan),
      open: { from: settings?.opening === false || played.current ? null : plan.sentence, phone: kind === 'phone' },
    })
    played.current = true
    // size and kind belong to the plan they were measured for
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [plan])

  /* ---------- keys ---------- */
  useEffect(() => {
    if (!live) return
    const key = (e) => {
      const v = view.current
      if (!v || !plan || e.ctrlKey || e.metaKey || e.altKey || e.target.closest?.('input, textarea, select, [contenteditable]')) return
      const step = Math.min(size.w, size.h) * 0.28
      const acts = {
        '+': () => v.key(1.35),
        '=': () => v.key(1.35),
        '-': () => v.key(1 / 1.35),
        _: () => v.key(1 / 1.35),
        0: v.whole,
        n: v.next,
        N: v.next,
        p: v.back,
        P: v.back,
        Escape: v.out,
        ArrowLeft: () => v.pan(step, 0),
        ArrowRight: () => v.pan(-step, 0),
        ArrowUp: () => v.pan(0, step),
        ArrowDown: () => v.pan(0, -step),
      }
      if (!acts[e.key]) return
      e.preventDefault()
      setHint(false)
      acts[e.key]()
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [live, plan, size])

  /* ---------- the plain page and back ---------- */
  const moveFocus = useRef(false)
  const turn = (to) => {
    moveFocus.current = true
    setLive(to)
  }
  useEffect(() => {
    if (!moveFocus.current) return
    moveFocus.current = false
    window.scrollTo(0, 0)
    back.current?.focus({ preventScroll: true })
  }, [live])

  const onZone = useCallback((id) => view.current?.toStop(id), [])
  const onNote = useCallback((id) => view.current?.toNote(id), [])

  const title = (id) => model.clusters.find((c) => c.id === id)?.title
  const next = () => {
    const to = plan.stops[at.far ? 1 : at.stop + 1]
    if (!to) return 'Whole board'
    return to.part > 1 ? `More ${title(to.id).toLowerCase()}` : `Next: ${title(to.id).toLowerCase()}`
  }

  const style = {}
  for (const c of COLORS) if (HEX.test(settings?.colors?.[c] || '')) style[`--${c}`] = settings.colors[c]

  return (
    <div ref={root} className={`${s.root} ${fontVars} ${live ? s.live : s.plain}`} data-kind={kind} data-rtl={model.rtl || undefined} data-ready={plan ? '' : undefined} data-script={mounted ? '' : undefined} style={style}>
      {mounted && (
        <button ref={back} type="button" className={live ? s.skip : s.back} onClick={() => turn(!live)}>
          {live ? 'Read it as a plain page' : 'Back to the board'}
        </button>
      )}
      <main ref={stage} className={s.stage}>
        <div ref={dotsA} className={s.dots} aria-hidden="true" />
        <div ref={dotsB} className={s.dots} aria-hidden="true" />
        <div ref={world} className={s.world} dir={model.rtl ? 'rtl' : undefined}>
          <Board model={model} plan={plan} live={live} cols={cols} onZone={onZone} onNote={onNote} />
        </div>
      </main>
      {live && plan && <Dock ref={dock} plan={plan} view={view} next={next()} depth={depth} hint={hint} touch={touch} frameRef={frame} markRef={mark} onPage={() => turn(false)} onTouch={() => setHint(false)} />}
    </div>
  )
}
