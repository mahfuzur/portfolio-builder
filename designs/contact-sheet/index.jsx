import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Fragment_Mono, Newsreader, Rock_Salt } from 'next/font/google'
import { build } from './model'
import { toUrl } from './bake'
import Print, { Story } from './Print'
import Sheet from './Sheet'
import Shutter from './Shutter'
import s from './contact-sheet.module.css'

const pencil = Rock_Salt({ subsets: ['latin'], weight: '400', variable: '--font-pencil' })
const mono = Fragment_Mono({ subsets: ['latin', 'latin-ext'], weight: '400', variable: '--font-edge' })
const serif = Newsreader({ subsets: ['latin', 'latin-ext'], style: ['normal', 'italic'], variable: '--font-story' })

const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i
const BLINK = 120 // one way, in milliseconds
const LIFT = 80 // how far the loupe floats above a finger
const wait = (ms) => new Promise((done) => setTimeout(done, ms))
const still = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

export default function ContactSheet({ resume, settings }) {
  const m = useMemo(() => build(resume, settings), [resume, settings])
  const mag = Math.min(4, Math.max(2, Number(settings?.magnify) || 3))
  const edge = typeof settings?.edge === 'string' ? settings.edge.slice(0, 24) : ''

  const [sheet, setSheet] = useState(0)
  const [current, setCurrent] = useState(() => m.items[0]?.id) // the one select the Tab key reaches
  const [focused, setFocused] = useState(null)
  const [openId, setOpenId] = useState(null)
  const [printMove, setPrintMove] = useState(null)
  const [blink, setBlink] = useState(null) // the shutter over one frame
  const [cover, setCover] = useState(null) // the shutter over the whole sheet
  const [pics, setPics] = useState({})
  const [big, setBig] = useState({})
  const [broken, setBroken] = useState(false)
  const [loupe, setLoupe] = useState(true)
  const [live, setLive] = useState(false)

  const root = useRef(null)
  const desk = useRef(null)
  const lens = useRef(null)
  const inner = useRef(null)
  const buttons = useRef(new Map())
  const at = useRef(null) // where the loupe looks, as a share of the sheet
  const busy = useRef(false)
  const alive = useRef(true)
  const made = useRef([]) // picture addresses to give back at the end

  const item = m.items.find((x) => x.id === openId) || null

  // x, y: the point it looks at. cx, cy: where it stands, when that is somewhere else.
  const place = useCallback(
    (x, y, cx = x, cy = y) => {
      const l = lens.current
      const box = desk.current
      if (!l || !box || !inner.current) return
      const r = l.offsetWidth / 2
      at.current = { x: x / box.offsetWidth, y: y / box.offsetHeight, dx: cx - x, dy: cy - y }
      l.style.transform = `translate(${cx - r}px, ${cy - r}px)`
      const rim = l.firstElementChild.offsetLeft
      inner.current.style.transform = `translate(${r - rim - x * mag}px, ${r - rim - y * mag}px)`
      l.dataset.ready = ''
    },
    [mag]
  )

  // over one circled frame, low enough that its pencilled note is in the glass
  const lookAt = useCallback(
    (id) => {
      const box = desk.current
      const cell = box?.querySelector(`[data-cell="${CSS.escape(id)}"]`)
      if (!cell) return
      const a = box.getBoundingClientRect()
      const b = cell.getBoundingClientRect()
      const x = b.left - a.left + b.width / 2
      const small = lens.current && lens.current.offsetWidth < b.width * mag * 0.9 // a phone's: it shows part of a frame, so aim at the marks
      const y = b.top - a.top + (b.width * (small ? 15 : 22.6)) / 38
      // on a narrow screen it stands a little aside, so that no part of it is cut off
      const r = lens.current ? lens.current.offsetWidth / 2 : 0
      const wide = document.documentElement.clientWidth
      place(x, y, Math.min(wide - r - 2, Math.max(r + 2, b.left + b.width / 2)) - a.left, y)
    },
    [place, mag]
  )

  useEffect(() => {
    alive.current = true
    setLive(true)
    const urls = made.current
    return () => {
      alive.current = false
      urls.forEach((u) => URL.revokeObjectURL(u))
      urls.length = 0
    }
  }, [])

  // the page behind the sheet is the light table too
  useEffect(() => {
    const before = document.body.style.background
    document.body.style.background = getComputedStyle(root.current).getPropertyValue('--table')
    return () => {
      document.body.style.background = before
    }
  }, [settings])

  // develop the sheet on the table: every frame gets its grain, a few at a time
  useEffect(() => {
    let stop = false
    const todo = (m.sheets[sheet] || []).flatMap((x) => x.frames).filter((f) => !pics[f.key] && (!f.photo || broken))
    if (!todo.length) return
    ;(async () => {
      const done = {}
      for (const f of todo) {
        if (stop) break
        const url = await toUrl(f.scene, 640)
        if (url) {
          made.current.push(url)
          done[f.key] = url
        }
        await wait(0)
      }
      if (!alive.current) made.current.splice(0).forEach((u) => URL.revokeObjectURL(u))
      else setPics((p) => ({ ...p, ...done }))
    })()
    return () => {
      stop = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [m, sheet, broken])

  // a supplied picture that does not load gives way to a drawn one
  useEffect(() => {
    if (!resume.basics.image) return
    const img = new Image()
    img.onerror = () => setBroken(true)
    img.src = resume.basics.image
    return () => {
      img.onerror = null
    }
  }, [resume])

  // where the loupe lies when a sheet is put down: on its first starred frame
  useEffect(() => {
    if (!live || !loupe) return
    const here = m.items.filter((x) => x.sheet === sheet)
    const rest = here.find((x) => x.starred) || here[1] || here[0]
    if (rest) lookAt(rest.id)
    const box = desk.current
    const seen = new ResizeObserver(() => {
      if (!at.current) return
      const x = at.current.x * box.offsetWidth
      const y = at.current.y * box.offsetHeight
      place(x, y, x + at.current.dx, y + at.current.dy)
    })
    seen.observe(box)
    return () => seen.disconnect()
  }, [live, loupe, sheet, m, lookAt, place])

  // mouse and pen: the loupe is simply where the pointer is
  // finger: press and hold, and it floats above the fingertip
  useEffect(() => {
    const box = desk.current
    if (!live || !loupe || !box) return
    const move = (e) => {
      if (e.pointerType === 'touch') return
      const a = box.getBoundingClientRect()
      place(e.clientX - a.left, e.clientY - a.top)
    }
    let timer = 0
    let held = false
    let from = null
    const hover = (t) => {
      const a = box.getBoundingClientRect()
      const r = lens.current.offsetWidth / 2
      const x = t.clientX - a.left
      const y = t.clientY - a.top
      const above = t.clientY - LIFT - r
      // with no room above, it goes below the finger
      const cy = above - r > 4 ? above : t.clientY + LIFT * 0.7 + r
      const cx = Math.min(window.innerWidth - r - 4, Math.max(r + 4, t.clientX))
      place(x, y, cx - a.left, cy - a.top)
    }
    const start = (e) => {
      clearTimeout(timer)
      if (e.touches.length > 1) {
        held = false
        return
      }
      const t = e.touches[0]
      from = { clientX: t.clientX, clientY: t.clientY }
      timer = setTimeout(() => {
        held = true
        hover(from)
      }, 190)
    }
    const drag = (e) => {
      const t = e.touches[0]
      if (held) {
        if (e.cancelable) e.preventDefault()
        hover(t)
      } else if (from && Math.hypot(t.clientX - from.clientX, t.clientY - from.clientY) > 8) clearTimeout(timer)
    }
    const end = (e) => {
      clearTimeout(timer)
      if (held && e.cancelable) e.preventDefault() // letting go of the loupe is not a tap
      held = false
    }
    const menu = (e) => held && e.preventDefault()
    box.addEventListener('pointermove', move)
    box.addEventListener('touchstart', start, { passive: true })
    box.addEventListener('touchmove', drag, { passive: false })
    box.addEventListener('touchend', end, { passive: false })
    box.addEventListener('touchcancel', end)
    box.addEventListener('contextmenu', menu)
    return () => {
      clearTimeout(timer)
      box.removeEventListener('pointermove', move)
      box.removeEventListener('touchstart', start)
      box.removeEventListener('touchmove', drag)
      box.removeEventListener('touchend', end)
      box.removeEventListener('touchcancel', end)
      box.removeEventListener('contextmenu', menu)
    }
  }, [live, loupe, place])

  // the print is painted afresh at its own size, while the shutter is closed
  const enlarge = async (id) => {
    const it = m.items.find((x) => x.id === id)
    if (!it || big[id] || (it.photo && !broken)) return
    const url = await toUrl(it.frame.scene, Math.min(1500, Math.round(760 * Math.min(2, window.devicePixelRatio || 1))))
    if (!url) return
    made.current.push(url)
    if (alive.current) setBig((b) => ({ ...b, [id]: url }))
  }

  const once = async (work) => {
    if (busy.current) return
    busy.current = true
    try {
      await work()
    } finally {
      busy.current = false
    }
  }

  const open = (id) =>
    once(async () => {
      setCurrent(id)
      const quiet = still()
      if (!quiet) setBlink({ id, move: 'close' })
      await Promise.all([wait(quiet ? 0 : BLINK), Promise.race([enlarge(id), wait(600)])])
      setPrintMove(quiet ? null : 'open')
      setOpenId(id)
      await wait(quiet ? 0 : BLINK)
      setPrintMove(null)
      setBlink(null)
    })

  const step = (by) =>
    once(async () => {
      const i = m.items.findIndex((x) => x.id === openId)
      if (i < 0) return
      const next = m.items[(i + by + m.items.length) % m.items.length]
      const quiet = still()
      if (!quiet) setPrintMove('close')
      await Promise.all([wait(quiet ? 0 : BLINK), Promise.race([enlarge(next.id), wait(600)])])
      setOpenId(next.id)
      setCurrent(next.id)
      setSheet(next.sheet)
      if (quiet) return
      setPrintMove('open')
      await wait(BLINK)
      setPrintMove(null)
    })

  const close = () =>
    once(async () => {
      const id = openId
      const quiet = still()
      if (!quiet) {
        setPrintMove('close')
        await wait(BLINK)
        setBlink({ id, move: 'open' })
      }
      setOpenId(null)
      setPrintMove(null)
      await wait(quiet ? 0 : BLINK)
      setBlink(null)
      buttons.current.get(id)?.focus()
    })

  const turnTo = (next, id) =>
    once(async () => {
      if (next === sheet) return
      const quiet = still()
      if (!quiet) {
        setCover('close')
        await wait(BLINK)
      }
      const first = id || m.items.find((x) => x.sheet === next)?.id
      setSheet(next)
      if (first) setCurrent(first)
      if (!quiet) setCover('open')
      const top = desk.current.getBoundingClientRect().top
      if (!id && top < 0) window.scrollBy({ top: top - 70, behavior: 'instant' })
      await wait(quiet ? 0 : BLINK)
      setCover(null)
      if (id) buttons.current.get(id)?.focus()
    })

  // arrows go from circle to circle: along the strips, or to the nearest one on the next strip
  const onKey = (e) => {
    const way = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowDown: [0, 1], ArrowUp: [0, -1] }[e.key]
    if (!way || !e.target.closest?.('[data-cell]') || e.altKey || e.ctrlKey || e.metaKey) return
    e.preventDefault()
    const i = m.items.findIndex((x) => x.id === current)
    let next
    if (way[0]) next = m.items[i + (m.rtl ? -way[0] : way[0])]
    else {
      const from = m.items[i]
      const col = from.frame.n - m.strips[from.strip].frames[0].n
      const row = m.strips[from.strip + way[1]]
      next = row?.items.filter((x) => x.frame).sort((a, b) => Math.abs(a.frame.n - row.frames[0].n - col) - Math.abs(b.frame.n - row.frames[0].n - col))[0]
    }
    if (!next) return
    if (next.sheet !== sheet) return turnTo(next.sheet, next.id)
    setCurrent(next.id)
    buttons.current.get(next.id)?.focus()
  }

  const colors = settings?.colors || {}
  const style = { '--rows': Math.max(2, m.sheets.length > 1 ? 6 : m.strips.length), '--mag': mag }
  for (const k of ['table', 'sheet', 'red', 'yellow']) if (HEX.test(colors[k] || '')) style[`--${k}`] = colors[k]

  const here = m.sheets[sheet] || []
  const frames = here.flatMap((x) => x.frames)
  const legend = [
    'Circled frames open as prints.',
    frames.some((f) => f.item?.starred) && 'Two stars: a project.',
    frames.some((f) => f.struck) && !m.items.some((x) => x.crossed) && 'A cross: a spare try, nothing behind it.',
  ]
    .filter(Boolean)
    .join(' ')
  const face = { m, sheet, pics, edge, blink, focused, broken }

  return (
    <div ref={root} className={`${s.root} ${pencil.variable} ${mono.variable} ${serif.variable}`} style={style} dir={m.rtl ? 'rtl' : undefined} data-many={m.sheets.length > 1 || undefined} data-few={m.strips.length < 3 || undefined}>
      <Shutter move="open" page />
      <main className={s.bench}>
        {m.sheets.length > 1 && (
          <nav className={s.tabs} aria-label="Sheets">
            {m.sheets.map((_, i) => (
              <button key={i} type="button" aria-current={i === sheet || undefined} onClick={() => turnTo(i)}>
                Sheet {i + 1}
              </button>
            ))}
          </nav>
        )}
        <div className={s.pile}>
          {m.sheets.slice(1, 4).map((_, i) => (
            <div key={i} className={s.under} aria-hidden="true" />
          ))}
          <div ref={desk} className={s.desk} dir={m.rtl ? 'rtl' : 'ltr'} onKeyDown={onKey}>
            <Sheet
              {...face}
              current={current}
              buttons={buttons}
              onBroken={() => setBroken(true)}
              onOpen={open}
              onBlur={() => setFocused(null)}
              onFocus={(id, el) => {
                setCurrent(id)
                setFocused(id)
                if (loupe && el.matches(':focus-visible')) lookAt(id)
              }}
            >
              <p dir="auto">{legend}</p>
              {live && (
                <>
                  {loupe && <p dir="auto" className={s.touch}>Press and hold to read the small notes.</p>}
                  <button type="button" aria-pressed={loupe} onClick={() => setLoupe((v) => !v)}>
                    {loupe ? 'Put the loupe away' : 'Take the loupe'}
                  </button>
                </>
              )}
            </Sheet>
            {cover && (
              <div className={s.cover}>
                <Shutter key={cover} move={cover} />
              </div>
            )}
            {live && loupe && (
              <div ref={lens} className={s.loupe} aria-hidden="true">
                <div className={s.glass}>
                  <div ref={inner} className={s.inner}>
                    <Sheet {...face} lens>
                      <p dir="auto">{legend}</p>
                    </Sheet>
                  </div>
                </div>
              </div>
            )}
          </div>
          <svg className={s.crayon} viewBox="0 0 26 330" aria-hidden="true">
            <path d="M4 40h18v276q0 8-9 8t-9-8z" fill="var(--red)" />
            <path d="M4 40h5v284q-5-2-5-8z" fill="#fff" opacity=".28" />
            <path d="M17 40h5v276q0 6-5 8z" fill="#000" opacity=".22" />
            <path d="M4 40l5.500-25h7L22 40z" fill="#e6d8bf" />
            <path d="M9.500 15L11 5q2-4 4 0l1.500 10z" fill="var(--red)" />
            <path d="M4 60h18M4 82h18" stroke="#fff" strokeWidth=".8" opacity=".5" />
            <path d="M16 92q8 6 1 13t1 14q7 6 1 13" fill="none" stroke="#f4f1e8" strokeWidth="1.600" />
          </svg>
        </div>

        <noscript>
          <section className={s.plain} aria-label="Prints">
            {m.items.map((x) => (
              <article key={x.id}>
                <Story item={x} />
              </article>
            ))}
          </section>
        </noscript>
      </main>

      <Print item={item} big={big[openId]} small={item && pics[item.frame.key]} strip={item && m.strips[item.strip]} count={m.items.length} index={m.items.indexOf(item)} move={printMove} broken={broken} onClose={close} onStep={step} rtl={m.rtl} />
    </div>
  )
}
