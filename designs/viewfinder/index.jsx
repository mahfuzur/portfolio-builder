import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { applyView, Finder } from './Finder'
import { fonts } from './fonts'
import { buildModel, ROLL } from './model'
import { at, height, HIGH, steps, view } from './optics'
import { colors, tones } from './palette'
import Print, { Words } from './Print'
import { place, Rings, Sliders, useDrag } from './Rings'
import SceneDefs from './Scene'
import s from './viewfinder.module.css'

const SHARP = 0.03 // how close to a subject, in ring steps, the halves count as met
const PULL = 0.22 // how close the ring settles by itself when let go
const clamp = (n, a, b) => Math.max(a, Math.min(b, n))
const still = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches
const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2)

export default function Viewfinder({ resume, settings }) {
  const m = useMemo(() => buildModel(resume, settings), [resume, settings])
  const c = useMemo(() => colors(settings), [settings])
  const c2 = useMemo(() => tones(c), [c])
  const layerSteps = useMemo(() => steps(m.subjects), [m])
  const assist = settings?.assist !== false
  const last = m.subjects.length - 1

  const [live, setLive] = useState(false)
  const [width, setWidth] = useState(1280)
  const [pos, setPos] = useState({ slot: 0, sharp: true, side: 0 })
  const [items, setItems] = useState({}) // the stop the inner ring was left at, for each subject
  const [kept, setKept] = useState([])
  const [print, setPrint] = useState(null) // { slot, item, leaving }
  const [shut, setShut] = useState('')

  const root = useRef(null)
  const shutter = useRef(null)
  const printBox = useRef(null)
  const printText = useRef(null)
  const dom = useRef({ layers: {}, halves: {}, soft: {} }).current
  // f: where the focus ring stands, in subjects. v: where the inner ring stands, in frames.
  const eng = useRef({ f: 0, v: 0, slot: 0, shown: '0,true,0', items: {}, print: null, busy: false, blinked: 0, timers: new Set(), wheel: 0 }).current

  const { slot, sharp } = pos
  const subject = m.subjects[slot]
  const item = items[subject.key] || 0
  const frame = subject.frames[item]
  const keptSet = useMemo(() => new Set(kept), [kept])
  const itemOf = (k) => eng.items[m.subjects[k].key] || 0

  // ---- the optics and the rings, painted straight to the page ----
  const paint = () => {
    applyView(dom, view(eng.f, m.subjects, layerSteps))
    const { cx, cy, focus, item: step, roll } = dom.spin
    dom.focusRing?.setAttribute('transform', `rotate(${(eng.f * focus).toFixed(3)} ${cx} ${cy})`)
    dom.itemRing?.setAttribute('transform', `rotate(${((eng.v - roll * ROLL) * step).toFixed(3)} ${cx} ${cy})`)
    const n = m.subjects[eng.slot].frames.length
    const count = Math.min(ROLL, n - roll * ROLL)
    if (dom.focusThumb) dom.focusThumb.style.insetInlineStart = place(clamp(eng.f, 0, last), last + 1)
    if (dom.itemThumb) dom.itemThumb.style.insetInlineStart = place(clamp(eng.v - roll * ROLL, 0, count - 1), count)
  }
  useLayoutEffect(paint)

  const later = (ms, run) => {
    const id = setTimeout(() => {
      eng.timers.delete(id)
      run()
    }, ms)
    eng.timers.add(id)
  }
  const wait = (ms) => new Promise((done) => later(ms, done))

  const setFocus = (f) => {
    eng.f = f
    const near = clamp(Math.round(f), 0, last)
    const met = Math.abs(f - near) < SHARP
    const side = met ? 0 : Math.sign(f - near) // which neighbour it stands towards
    if (near !== eng.slot) {
      eng.slot = near
      eng.v = itemOf(near)
    }
    if (`${near},${met},${side}` !== eng.shown) {
      eng.shown = `${near},${met},${side}`
      setPos({ slot: near, sharp: met, side })
    }
    paint()
  }
  const setItem = (i) => {
    const key = m.subjects[eng.slot].key
    if ((eng.items[key] || 0) === i) return
    eng.items = { ...eng.items, [key]: i }
    setItems(eng.items)
    // a short blink, never more than twice a second however fast the ring is turned
    const now = performance.now()
    if (now - eng.blinked > 500 && !still() && !eng.busy) {
      eng.blinked = now
      setShut('fast')
      later(60, () => setShut((x) => (x === 'fast' ? '' : x)))
    }
  }
  const stop = () => {
    cancelAnimationFrame(eng.raf)
    clearTimeout(eng.wheel)
  }
  const glide = (from, to, ms, set, done) => {
    stop()
    if (still() || ms <= 0 || from === to) {
      set(to)
      done?.()
      return
    }
    const t0 = performance.now()
    const tick = (now) => {
      const t = clamp((now - t0) / ms, 0, 1)
      set(from + (to - from) * ease(t))
      if (t < 1) eng.raf = requestAnimationFrame(tick)
      else done?.()
    }
    eng.raf = requestAnimationFrame(tick)
  }
  const goFocus = (k, done) => {
    const to = clamp(k, 0, last)
    glide(eng.f, to, Math.min(1300, 260 + 460 * Math.abs(to - eng.f)), setFocus, done)
  }
  const goItem = (i) => {
    const to = clamp(i, 0, m.subjects[eng.slot].frames.length - 1)
    // the ring lands on a subject before its stops are counted
    if (Math.abs(eng.f - eng.slot) >= SHARP) setFocus(eng.slot)
    setItem(to)
    glide(eng.v, to, 170, (v) => {
      eng.v = v
      paint()
    })
  }

  // ---- what a hand on a ring does ----
  const turn = {
    start(kind) {
      stop()
      if (eng.print) putAway(false)
      if (kind === 'item' && Math.abs(eng.f - eng.slot) >= SHARP) setFocus(eng.slot)
      eng.from = kind === 'focus' ? eng.f : eng.v
    },
    move(kind, by) {
      if (kind === 'focus') {
        const f = clamp(eng.from + by, -0.3, last + 0.3)
        setFocus(still() ? clamp(Math.round(f), 0, last) : f)
        return
      }
      const n = m.subjects[eng.slot].frames.length
      eng.v = clamp(eng.from + by, -0.35, n - 1 + 0.35)
      setItem(clamp(Math.round(eng.v), 0, n - 1))
      paint()
    },
    end(kind) {
      if (kind === 'item') return goItem(Math.round(eng.v))
      const near = clamp(Math.round(eng.f), 0, last)
      const off = Math.abs(eng.f - near)
      if (off && (off < SHARP || eng.f < 0 || eng.f > last || (assist && off < PULL))) glide(eng.f, near, 220, setFocus)
    },
    tap(kind, off) {
      if (kind === 'focus') goFocus(Math.round(eng.f + off))
      else goItem(Math.round(eng.v + off))
    },
    tapTo(kind, to) {
      if (kind === 'focus') goFocus(Math.round(to))
      else goItem(Math.floor(itemOf(eng.slot) / ROLL) * ROLL + Math.round(to))
    },
  }

  // ---- the shutter ----
  const show = (p) => {
    eng.print = p
    setPrint(p)
  }
  const putAway = (refocus = true) => {
    if (!eng.print) return
    const inside = printBox.current?.contains(document.activeElement)
    if (inside && refocus) shutter.current?.focus({ preventScroll: true })
    if (still()) return show(null)
    const gone = { ...eng.print, leaving: true }
    eng.print = null
    setPrint(gone)
    later(210, () => setPrint((p) => (p === gone ? null : p)))
  }
  const expose = async (k, i) => {
    if (eng.busy) return
    eng.busy = true
    stop()
    const quiet = still()
    if (!quiet) {
      if (eng.print) setPrint({ ...eng.print, leaving: true })
      setShut('on')
      await wait(eng.print ? 220 : 90)
    }
    if (k !== eng.slot || eng.f !== k) setFocus(k)
    if (itemOf(k) !== i) {
      eng.items = { ...eng.items, [m.subjects[k].key]: i }
      setItems(eng.items)
    }
    eng.v = i
    const id = m.subjects[k].frames[i].id
    setKept((list) => (list.includes(id) ? list : [...list, id]))
    show({ slot: k, item: i })
    if (!quiet) {
      await wait(170)
      setShut('')
    }
    eng.busy = false
  }
  // the frame after this one, or before it, along the whole landscape
  const beside = (way) => {
    const k = eng.slot
    const i = itemOf(k) + way
    if (i >= 0 && i < m.subjects[k].frames.length) return [k, i]
    const next = m.subjects[k + way]
    return next ? [k + way, way > 0 ? 0 : next.frames.length - 1] : null
  }
  const step = (way) => {
    const to = beside(way)
    if (to) expose(...to)
  }
  const press = () => {
    if (eng.busy) return
    if (eng.print) return beside(1) ? step(1) : putAway()
    if (eng.f === eng.slot) return expose(eng.slot, itemOf(eng.slot))
    // out of focus: the ring runs to the nearest subject first
    goFocus(eng.slot, () => expose(eng.slot, itemOf(eng.slot)))
  }
  const lastKept = () => {
    const id = kept.at(-1)
    const k = m.subjects.findIndex((x) => x.frames.some((f) => f.id === id))
    if (k >= 0) expose(k, m.subjects[k].frames.findIndex((f) => f.id === id))
  }

  // the newest version of everything above, for listeners that are attached once
  const now = useRef({})
  now.current = { press, putAway, step, goFocus, goItem, turn, setFocus, itemOf }

  useEffect(() => {
    setLive(true)
    const el = root.current
    const size = () => setWidth(el.clientWidth || 1280)
    size()
    const watch = new ResizeObserver(size)
    watch.observe(el)
    const before = document.body.style.background
    document.body.style.background = c.body

    const onKey = (e) => {
      if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return
      const t = e.target
      const range = t instanceof HTMLInputElement
      if (e.key === 'Escape') return now.current.putAway()
      if (e.key === ' ') {
        if (t.closest?.('button, a')) return // these answer to the key themselves
        e.preventDefault()
        if (!e.repeat) now.current.press()
        return
      }
      const side = { ArrowLeft: m.rtl ? 1 : -1, ArrowRight: m.rtl ? -1 : 1 }[e.key]
      const up = { ArrowUp: -1, ArrowDown: 1 }[e.key]
      if (!side && !up) return
      if (eng.print) {
        if (range) return
        if (side) {
          e.preventDefault()
          now.current.step(side)
        } else if (t !== printText.current) {
          e.preventDefault()
          printText.current?.scrollBy({ top: up * 60 })
        }
        return
      }
      if (range) return
      e.preventDefault()
      if (side) now.current.goFocus(eng.slot + side)
      else now.current.goItem(now.current.itemOf(eng.slot) + up)
    }

    let tick = 0
    let sum = 0
    const onWheel = (e) => {
      if (e.ctrlKey || e.target.closest?.('[role="dialog"]')) return
      const on = e.target.closest?.('[data-turns]')
      if (!on || document.documentElement.scrollHeight > window.innerHeight + 1) return
      e.preventDefault()
      const by = (Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX * (m.rtl ? -1 : 1) : e.deltaY) * (e.deltaMode ? 33 : 1)
      const t = now.current.turn
      const ring = on.dataset.turns
      // the inner ring goes stop by stop, and with reduced motion so does the outer one
      if (ring === 'item' || still()) {
        const gate = ring === 'item' ? 50 : 200
        sum += by
        if (Math.abs(sum) < gate || e.timeStamp - tick < 90) return
        tick = e.timeStamp
        const way = Math.sign(sum)
        sum = 0
        if (eng.print) now.current.putAway(false)
        return ring === 'item' ? now.current.goItem(now.current.itemOf(eng.slot) + way) : now.current.goFocus(eng.slot + way)
      }
      t.start('focus')
      t.move('focus', clamp(by, -120, 120) / 400)
      eng.wheel = setTimeout(() => now.current.turn.end('focus'), 200)
    }
    window.addEventListener('keydown', onKey)
    el.addEventListener('wheel', onWheel, { passive: false })
    return () => {
      watch.disconnect()
      document.body.style.background = before
      window.removeEventListener('keydown', onKey)
      el.removeEventListener('wheel', onWheel)
      stop()
      eng.timers.forEach(clearTimeout)
      eng.timers.clear()
      eng.busy = false
    }
  }, [m, c])

  // a print that comes up is read from its top, by whoever is reading
  const printId = print && !print.leaving ? `${print.slot}-${print.item}` : ''
  useEffect(() => {
    if (!printId) return
    if (printText.current) printText.current.scrollTop = 0
    printBox.current?.focus({ preventScroll: true })
  }, [printId])

  // pressing a subject in the view turns the ring to it; dragging across the view turns the ring by hand
  const across = useDrag({
    onStart: () => turn.start('focus'),
    onMove: (dx) => turn.move('focus', (-dx * (m.rtl ? -1 : 1)) / 215),
    onEnd: () => turn.end('focus'),
    onTap: (e) => {
      const box = e.currentTarget.getBoundingClientRect()
      const k = HIGH / box.height
      const x = (e.clientX - box.left - box.width / 2) * k * (m.rtl ? -1 : 1)
      const y = (e.clientY - box.top - box.height / 2) * k
      const v = view(eng.f, m.subjects, layerSteps)
      const reach = m.subjects.map((sub, i) => ({ i, far: Math.hypot(at(sub.key) - v.layers[sub.depth].x - x, height(sub.key) - v.y - y) }))
      const hit = reach.sort((a, b) => a.far - b.far)[0]
      if (hit.far < 95) goFocus(hit.i)
      else turn.end('focus')
    },
  })

  const between = !sharp
  const lower = m.subjects[clamp(pos.side < 0 ? slot - 1 : slot, 0, last)]
  const upper = m.subjects[clamp(pos.side < 0 ? slot : slot + 1, 0, last)]
  const roll = Math.floor(item / ROLL)
  const many = subject.frames.length > 1
  const Name = slot === 0 ? 'p' : 'h1'
  const Title = slot === 0 ? 'h1' : 'h2'
  const lead = frame.first
  const style = { '--body': c.body, '--lines': c.lines, '--sky': c.sky, '--land': c.land, '--meter': c.meter, '--paper': c.paper }
  const itemName = subject.part === 'experience' ? 'Job' : subject.part === 'projects' ? 'Project' : subject.part === 'education' ? 'Course' : 'Frame'

  const open = print && !print.leaving
  const hint = open
    ? [beside(1) && 'Press the shutter again for the next frame.']
    : between
      ? ['Stop when the two halves in the circle meet.']
      : [
          slot === 0 && last > 0 && 'Turn the outer ring until the two halves in the circle meet.',
          many && `Turn the inner ring for another ${itemName.toLowerCase()}.`,
          slot === 0 && 'Press the shutter to read the frame.',
        ]

  return (
    <div ref={root} className={`${s.root} ${fonts}`} style={style} dir={m.rtl ? 'rtl' : 'ltr'} data-live={live || undefined}>
      <noscript>
        <style>{`.${s.controls},.${s.kept},.${s.fire},.${s.beside}{display:none!important}.${s.screen}{padding-bottom:24px!important}`}</style>
      </noscript>
      <SceneDefs c={c2} has={Object.fromEntries(m.subjects.map((x) => [x.key, true]))} item={items} counts={Object.fromEntries(m.subjects.map((x) => [x.key, x.frames.length]))} />

      <main className={s.screen}>
        <div className={s.kept}>
          <button type="button" onClick={lastKept} disabled={!kept.length} aria-label={`${kept.length} of ${m.total} frames kept${kept.length ? '. Show the last one' : ''}`}>
            <Digits n={kept.length} most={m.total} />
          </button>
          <span aria-hidden="true">of {m.total} kept</span>
        </div>
        <div className={s.beside}>
          <Name className={s.name} data-shown={slot > 0 || undefined} data-long={[...m.name].length > 26 || undefined} aria-hidden={slot === 0 || undefined} dir="auto">
            {m.name}
          </Name>
          <p className={s.hint} dir="ltr" aria-hidden="true">
            {hint.filter(Boolean).map((x) => (
              <span key={x}>{x} </span>
            ))}
          </p>
        </div>
        <button ref={shutter} type="button" className={s.fire} data-first={slot === 0 || undefined} onClick={press} aria-label={open ? 'Shutter: next frame' : `Shutter: keep this frame, ${frame.title}`}>
          <i />
          <span>Shutter</span>
        </button>

        <div className={s.window}>
          <Finder start={0} subjects={m.subjects} layerSteps={layerSteps} dom={dom} stops={frame.stops} sharp={sharp} shut={Boolean(shut)} fast={shut === 'fast'} rtl={m.rtl} data-turns="focus" {...across} />
          <div className={s.slot}>
            {print && (
              <Print
                key={`${print.slot}-${print.item}`}
                frame={m.subjects[print.slot].frames[print.item]}
                subject={m.subjects[print.slot]}
                slot={print.slot}
                subjects={m.subjects}
                layerSteps={layerSteps}
                rtl={m.rtl}
                wide={width < 900}
                total={m.total}
                leaving={print.leaving}
                boxRef={printBox}
                textRef={printText}
                onClose={() => putAway()}
                onNext={beside(1) ? () => step(1) : null}
              />
            )}
          </div>
        </div>

        <div className={s.caption} data-soft={between || undefined}>
          <p className={s.read}>
            <span>{between && lower !== upper ? `Between ${lower.metres} and ${upper.metres}` : `${subject.thing}, ${subject.metres}`}</span>
            <span>
              {many && !between && (
                <>
                  <i data-spare={subject.frames.length > ROLL || undefined}>{itemName} </i>
                  {`${item + 1} of ${subject.frames.length}${subject.frames.length > ROLL ? `, roll ${roll + 1}` : ''}`}
                </>
              )}
            </span>
            <span>{!between && `Reads in ${frame.seconds} s`}</span>
          </p>
          <div className={s.words} aria-live="polite" aria-atomic="true">
            <Title className={s.title} data-long={[...frame.title].length > 34 || undefined} dir="auto">
              {frame.title}
            </Title>
            {frame.meta && (
              <p className={s.meta} dir="auto">
                {frame.meta}
              </p>
            )}
            {frame.line && (
              <p className={s.line} dir="auto">
                {frame.line}
              </p>
            )}
            {lead && (
              <p className={s.lead}>
                <a href={lead.href} dir="auto">
                  {lead.text}
                </a>
              </p>
            )}
          </div>
        </div>

        <div className={s.controls}>
          <input
            type="range"
            className={s.range}
            data-for="focus"
            aria-label="Focus ring"
            min={0}
            max={Math.max(last, 0)}
            step={1}
            value={slot}
            disabled={!last}
            aria-valuetext={`${subject.label}: ${subject.thing.toLowerCase()}, ${subject.metres === '∞' ? 'infinity' : subject.metres.replace('m', 'metres')}`}
            onChange={(e) => {
              if (eng.print) putAway(false)
              goFocus(Number(e.target.value))
            }}
          />
          <input
            type="range"
            className={s.range}
            data-for="item"
            aria-label={`Frame ring, ${subject.label}`}
            min={0}
            max={Math.max(subject.frames.length - 1, 0)}
            step={1}
            value={item}
            disabled={!many}
            aria-valuetext={`${item + 1} of ${subject.frames.length}: ${frame.title}`}
            onChange={(e) => {
              if (eng.print) putAway(false)
              goItem(Number(e.target.value))
            }}
          />
          <Rings width={width} subjects={m.subjects} slot={slot} item={item} kept={keptSet} dom={dom} turn={turn} rtl={m.rtl} />
          <Sliders subjects={m.subjects} slot={slot} item={item} kept={keptSet} dom={dom} turn={turn} rtl={m.rtl} />
        </div>
      </main>

      {/* before scripts arrive, or without them, every print lies below the picture */}
      {!live && (
        <div className={s.all}>
          {m.subjects.map((x) => (
            <section key={x.key} aria-label={x.label}>
              <p className={s.read}>
                <span>{x.label}</span>
                <span>
                  {x.thing}, {x.metres}
                </span>
              </p>
              {x.frames.map((f) => (
                <article key={f.id} className={s.sheet}>
                  <Words frame={f} as="h2" />
                </article>
              ))}
            </section>
          ))}
        </div>
      )}
    </div>
  )
}

// the little window the frame number turns in
function Digits({ n, most }) {
  const places = Math.max(2, String(most).length)
  const text = String(n).padStart(places, '0')
  return (
    <span className={s.digits} aria-hidden="true">
      {[...text].map((d, i) => (
        <span key={i}>
          <i style={{ transform: `translateY(${-Number(d) * 10}%)` }}>{'0123456789'.split('').map((x) => <b key={x}>{x}</b>)}</i>
        </span>
      ))}
    </span>
  )
}
