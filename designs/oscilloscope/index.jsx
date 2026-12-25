import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Beam } from './beam'
import { Blocks, Links } from './Blocks'
import { fonts } from './fonts'
import { canWrite, writeName } from './glyphs'
import Knob from './Knob'
import { STOPS, across, lastDate, model, today, windowOf } from './model'
import { plot } from './signal'
import Written from './Written'
import s from './scope.module.css'

const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i
const COLOURS = ['case', 'screen', 'trace', 'grid', 'knob', 'legend']
const LEVELS = ['title', 'summary', 'full text']

// without scripts the instrument steps aside and the six channels are printed as sections
const unscripted = `.${s.root}{height:auto!important}.${s.live}{display:none!important}.${s.written}{display:block!important}.${s.case}{display:block!important;height:auto!important}`

// ten divisions by eight, with small ticks along the two centre lines
const Grid = memo(function Grid({ w, h }) {
  const lines = []
  for (let i = 0; i <= 10; i++) lines.push(`M${(i * w) / 10} 0V${h}`)
  for (let i = 0; i <= 8; i++) lines.push(`M0 ${(i * h) / 8}H${w}`)
  const ticks = []
  for (let i = 0; i <= 50; i++) ticks.push(`M${(i * w) / 50} ${h / 2 - 4}v8`)
  for (let i = 0; i <= 40; i++) ticks.push(`M${w / 2 - 4} ${(i * h) / 40}h8`)
  return (
    <svg className={s.grid} width={w} height={h} aria-hidden="true">
      <path d={lines.join('')} />
      <path d={ticks.join('')} />
    </svg>
  )
})

// what the readout says about one item at one setting of DETAIL
function Entry({ ch, i, detail, onMore, heading }) {
  const it = ch.items[i]
  const more = (detail < 1 && it.short.length > 0) || (detail < 2 && it.full.length > 0)
  const Title = heading ? 'h2' : 'p'
  const next = detail < 1 && it.short.length > 0 ? 1 : 2
  return (
    <>
      <div className={s.first}>
        <div>
          <Title className={s.title} dir="auto">
            {it.title}
          </Title>
          {it.meta && (
            <p className={s.meta} dir="auto">
              {it.meta}
            </p>
          )}
        </div>
        {more && (
          <button type="button" className={s.more} onClick={() => onMore?.(next)} tabIndex={heading ? undefined : -1}>
            More<span aria-hidden="true"> +</span>
          </button>
        )}
      </div>
      {detail > 0 && it.short.length + (detail > 1 ? it.full.length : 0) > 0 && (
        <div className={s.body}>
          <Blocks blocks={detail > 1 ? [...it.short, ...it.full] : it.short} />
        </div>
      )}
    </>
  )
}

export default function Oscilloscope({ resume, settings }) {
  // today is only known in the browser; until then the last date in the résumé stands for it
  const [now, setNow] = useState(() => lastDate(resume))
  const channels = useMemo(() => model(resume, settings, now), [resume, settings, now])
  const { name } = resume.basics

  const [chId, setCh] = useState(channels[0].id)
  const ch = channels.find((c) => c.id === chId) || channels[0]
  const [picked, setPicked] = useState({})
  const sel = Math.min(picked[ch.id] ?? ch.start, ch.items.length - 1)
  const [stop, setStop] = useState(0)
  const [detail, setDetail] = useState(0)

  const [size, setSize] = useState({ w: 0, h: 0 })
  const [reduced, setReduced] = useState(false)
  const [held, setHeld] = useState(settings?.sweep === false)
  const [awake, setAwake] = useState(true) // on screen, in a page that is being looked at
  const [opened, setOpened] = useState(true) // false while the beam jumps into the name
  const [broken, setBroken] = useState(false)
  const [over, setOver] = useState(false)

  const rootRef = useRef(null)
  const plotRef = useRef(null)
  const canvasRef = useRef(null)
  const glowRef = useRef(null)
  const readRef = useRef(null)
  const beam = useRef(null)
  const still = reduced || held

  // ---- the window glides from one setting to the next
  const target = useMemo(() => windowOf(ch, sel, stop), [ch, sel, stop])
  const [glide, setGlide] = useState(null)
  const seen = useRef({ ch: null, view: null })
  const view = glide?.ch === ch ? glide.view : target
  useEffect(() => {
    const a = seen.current.ch === ch.id && seen.current.view
    const rest = () => {
      seen.current = { ch: ch.id, view: target }
      setGlide(null)
    }
    if (!a || reduced || (a.c === target.c && a.w === target.w && a.x === target.x)) return rest()
    let frame = 0
    const t0 = performance.now()
    const step = (t) => {
      const q = Math.min(1, Math.max(0, (t - t0) / 420))
      const e = 1 - (1 - q) ** 3
      const v = { c: a.c + (target.c - a.c) * e, w: a.w * (target.w / a.w) ** e, x: a.x + (target.x - a.x) * e }
      seen.current = { ch: ch.id, view: v }
      if (q >= 1) return rest()
      setGlide({ ch, view: v })
      frame = requestAnimationFrame(step)
    }
    frame = requestAnimationFrame(step)
    return () => cancelAnimationFrame(frame)
  }, [ch, target, reduced])

  // ---- what is on the screen
  const picture = useMemo(() => (size.w ? plot(ch, view, size.w, size.h, sel) : null), [ch, view, size, sel])
  const drawn = useMemo(() => canWrite(name), [name])
  const strokes = useMemo(() => {
    if (ch.id !== 'about' || !drawn || !picture) return null
    const { w, h } = size
    const side = Math.max(14, w * 0.055)
    return writeName(name, { x: side, y: 12, w: w - side * 2, h: Math.max(30, picture.top - 24), max: h * 0.34 })
  }, [ch.id, drawn, name, picture?.top, size])

  useEffect(() => {
    try {
      beam.current = new Beam(canvasRef.current, glowRef.current, () => setOpened(true))
    } catch {
      setBroken(true)
      return
    }
    beam.current.colour = getComputedStyle(rootRef.current).getPropertyValue('--trace').trim()
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)')
    const told = () => setReduced(calm.matches)
    told()
    calm.addEventListener('change', told)
    setNow(today())

    let near = true
    const look = () => setAwake(near && !document.hidden)
    const eye = new IntersectionObserver(([e]) => {
      near = e.isIntersecting
      look()
    })
    eye.observe(plotRef.current)
    document.addEventListener('visibilitychange', look)
    const measure = () => {
      const w = Math.floor(plotRef.current.clientWidth)
      const h = Math.floor(plotRef.current.clientHeight)
      setSize((z) => (z.w === w && z.h === h ? z : { w, h }))
    }
    const box = new ResizeObserver(measure)
    box.observe(plotRef.current)
    measure()

    const before = document.body.style.background
    document.body.style.background = getComputedStyle(rootRef.current).backgroundColor
    if (settings?.opening !== false && settings?.sweep !== false && !calm.matches) {
      setOpened(false)
      beam.current.open()
    }
    return () => {
      beam.current.end()
      calm.removeEventListener('change', told)
      document.removeEventListener('visibilitychange', look)
      eye.disconnect()
      box.disconnect()
      document.body.style.background = before
    }
  }, [settings])

  useEffect(() => {
    if (size.w) beam.current?.size(size.w, size.h)
  }, [size])
  useEffect(() => {
    if (picture) beam.current?.set(picture, strokes)
  }, [picture, strokes])
  useEffect(() => {
    if (size.w) beam.current?.run(!still && awake)
  }, [still, awake, size])

  // ---- the four knobs
  const click = () => beam.current?.shiver()
  const toChannel = useCallback(
    (id) => {
      if (id === chId) return
      setCh(id)
      setOpened(true)
      if (!still) beam.current?.blank()
    },
    [chId, still]
  )
  const toItem = (i) => {
    setPicked((p) => ({ ...p, [ch.id]: i }))
    click()
  }
  const toStop = (n) => {
    setStop(n)
    click()
  }
  const toDetail = (n) => {
    setDetail(n)
    click()
  }

  useEffect(() => {
    const key = (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return
      const c = channels[Number(e.key) - 1]
      if (c && e.key.length === 1) return toChannel(c.id)
      // with nothing in focus the arrows move the cursor
      if (e.target !== document.body || !['ArrowLeft', 'ArrowRight'].includes(e.key)) return
      const to = sel + (e.key === 'ArrowRight' ? 1 : -1)
      if (to >= 0 && to < ch.items.length) toItem(to)
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  })

  // a readout longer than its place scrolls inside it
  const [end, setEnd] = useState(true)
  const readEnd = () => {
    const el = readRef.current
    if (!el) return
    setOver(el.scrollHeight > el.clientHeight + 2)
    setEnd(el.scrollTop + el.clientHeight > el.scrollHeight - 8)
  }
  useEffect(() => {
    readRef.current.scrollTop = 0
    readEnd()
  }, [ch, sel, detail])
  useEffect(readEnd, [size])

  // a press on the screen puts the cursor on whatever is nearest
  const point = (e) => {
    const r = plotRef.current.getBoundingClientRect()
    const u = view.c - view.w / 2 + ((e.clientX - r.x) / r.width) * view.w
    const far = (it) => (ch.id === 'projects' ? Math.abs((it.dated ? it.s : (it.s + it.e) / 2) - u) : u >= it.s && u <= it.e ? 0 : Math.min(Math.abs(u - it.s), Math.abs(u - it.e)))
    let best = 0
    ch.items.forEach((it, i) => far(it) < far(ch.items[best]) && (best = i))
    if (best !== sel) toItem(best)
  }

  const it = ch.items[sel]
  const span = across(ch, target)
  const vars = {}
  for (const k of COLOURS) if (HEX.test(settings?.colors?.[k] || '')) vars[`--${k}`] = settings.colors[k]
  const chIndex = channels.indexOf(ch)
  const n = ch.items.length

  return (
    <div ref={rootRef} className={`${s.root} ${fonts}`} style={vars} data-broken={broken || undefined}>
      <noscript>
        <style dangerouslySetInnerHTML={{ __html: unscripted }} />
      </noscript>
      <div className={s.case}>
        {['a', 'b', 'c', 'd'].map((k) => (
          <i key={k} className={s.screw} data-at={k} aria-hidden="true" />
        ))}
        <header className={s.strip}>
          <h1 dir="auto">{name}</h1>
          <i className={s.vents} aria-hidden="true" />
          {!reduced && (
            <button type="button" className={`${s.sweep} ${s.live}`} aria-pressed={!held} onClick={() => setHeld((h) => !h)}>
              <span>Sweep</span>
              <i aria-hidden="true" />
              <b>{held ? 'Held' : 'Runs'}</b>
            </button>
          )}
        </header>

        <main className={s.glass}>
          <div className={`${s.tube} ${s.live}`}>
            <div className={s.status}>
              <span>
                <b>CH{ch.no}</b> {ch.name}
              </span>
              <span>{span}</span>
              <span>
                <i>Cursor </i>
                {sel + 1} of {n}
              </span>
            </div>
            <div ref={plotRef} className={s.plot} onClick={point} aria-hidden="true">
              {size.w > 0 && <Grid w={size.w} h={size.h} />}
              <canvas ref={glowRef} className={s.glow} />
              <canvas ref={canvasRef} className={s.trace} />
              {ch.id === 'about' && !drawn && picture && (
                <div className={s.plain} data-in={opened || undefined} style={{ height: picture.top }}>
                  <span dir="auto" style={{ '--n': Math.max(6, ...name.split(/\s+/).map((w) => w.length)) }}>
                    {name}
                  </span>
                </div>
              )}
              {picture && (
                <div key={ch.id} className={s.printed} data-in={opened || undefined}>
                  <i className={s.cursor} style={{ transform: `translateX(${picture.cursor.toFixed(1)}px)`, top: picture.top }} />
                  {picture.marks.map((m, i) => (
                    <i key={i} className={s[m.kind]} data-on={m.on || undefined} style={{ left: m.x, top: m.y, width: m.w, height: m.h }} />
                  ))}
                  {picture.labels.map((l, i) => (
                    <span
                      key={i}
                      className={l.up ? `${s.label} ${s.up}` : s.label}
                      data-on={l.on || undefined}
                      data-tone={l.tone || undefined}
                      style={{ left: l.x, top: l.y, fontSize: picture.px }}
                      onClick={
                        l.item === undefined
                          ? undefined
                          : (e) => {
                              e.stopPropagation()
                              if (l.item !== sel) toItem(l.item)
                            }
                      }
                    >
                      {l.t}
                    </span>
                  ))}
                </div>
              )}
            </div>
            {/* The readout keeps the height of the longest entry of its channel, so turning POSITION does not move the trace.
                Not on About: there the name should be as large as it can. */}
            <div className={s.readout}>
              <div className={s.sizer} aria-hidden="true">
                {ch.id === 'contact' ? (
                  <Links items={ch.items} />
                ) : (
                  ch.items.map(
                    (_, i) =>
                      (ch.id !== 'about' || i === sel) && (
                        <div key={i}>
                          <Entry ch={ch} i={i} detail={detail} />
                        </div>
                      )
                  )
                )}
              </div>
              <div
                ref={readRef}
                className={s.text}
                role="region"
                aria-label="Readout"
                aria-live="polite"
                tabIndex={over ? 0 : undefined}
                data-more={(over && !end) || undefined}
                onScroll={readEnd}
              >
                {ch.id === 'contact' ? <Links items={ch.items} sel={sel} /> : <Entry ch={ch} i={sel} detail={detail} onMore={toDetail} heading />}
              </div>
            </div>
          </div>
          <div className={`${s.written}`}>
            <Written channels={channels} />
          </div>
        </main>

        <section className={`${s.panel} ${s.live}`} aria-label="Knobs">
          <Knob
            id="channel"
            label="Channel"
            n={channels.length}
            value={chIndex}
            text={`${ch.no}, ${ch.name}`}
            window={ch.name}
            legends={channels.map((c, i) => ({ i, t: c.name, short: String(c.no) }))}
            onSet={(i) => toChannel(channels[i].id)}
          />
          <Knob
            id="time"
            label="Time"
            n={STOPS}
            value={stop}
            text={span}
            window={stop === 0 ? 'All' : stop === STOPS - 1 ? 'One' : `${stop + 1} of ${STOPS}`}
            legends={[
              { i: 0, t: 'Whole', small: 'All' },
              { i: STOPS - 1, t: 'One item', small: 'One' },
            ]}
            onSet={toStop}
          />
          <Knob
            id="position"
            label="Position"
            n={n}
            value={sel}
            text={`${sel + 1} of ${n}, ${it.title}`}
            window={`${sel + 1} of ${n}`}
            legends={n > 1 ? [{ i: 0, t: '1' }, { i: n - 1, t: String(n) }] : [{ i: 0, t: '1' }]}
            onSet={toItem}
          />
          <Knob
            id="detail"
            label="Detail"
            n={LEVELS.length}
            value={detail}
            text={LEVELS[detail]}
            window={['Title', 'Short', 'Full'][detail]}
            legends={['Title', 'Short', 'Full'].map((t, i) => ({ i, t }))}
            onSet={toDetail}
          />
          <p className={s.hint}>Turn a knob by dragging, with the wheel, or with the arrow keys. {channels.length > 1 && `Keys 1 to ${channels.length} change the channel.`}</p>
        </section>

        <section className={`${s.sr} ${s.live}`} aria-label={`Everything on channel ${ch.no}, ${ch.name}`}>
          <ol>
            {ch.items.map((o, i) => (
              <li key={i}>{[o.title, o.meta].filter(Boolean).join(', ')}</li>
            ))}
          </ol>
        </section>
      </div>
    </div>
  )
}
