import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { makeBowl } from './engine'
import { fonts } from './fonts'
import { RIM, cut } from './geometry'
import s from './kintsugi.module.css'
import { model } from './model'
import { Slip, Words } from './Slip'
import StaticBowl from './StaticBowl'

const useEarly = typeof window === 'undefined' ? useEffect : useLayoutEffect
const PHONE = '(max-width: 599px)'

export default function Kintsugi({ resume, settings }) {
  const m = useMemo(() => model(resume, settings), [resume, settings])
  const g = useMemo(() => cut(m), [m])
  const [live, setLive] = useState(false) // scripts run
  const [ready, setReady] = useState(false) // the bowl is painted
  const [plain, setPlain] = useState(false) // no canvas: the still drawing stays
  const [tray, setTray] = useState(false)
  const [placed, setPlaced] = useState(() => new Set())
  const [chosen, setChosen] = useState('foot')
  const [list, setList] = useState(false)
  const [said, setSaid] = useState('')

  const root = useRef(null)
  const stage = useRef(null)
  const cloth = useRef(null)
  const main = useRef(null)
  const bowl = useRef(null)
  const engine = useRef(null)
  const trayRef = useRef(null)
  const scroll = useRef(null)
  const listHead = useRef(null)
  const listButton = useRef(null)
  const refocus = useRef(null)

  const total = g.order.length
  const isIn = useCallback((id) => id === 'foot' || placed.has(g.shardOf[id]), [placed, g])
  const whole = total > 0 && placed.size === total
  const x = m.byId[chosen] || m.steps[0]

  useEffect(() => {
    const before = document.body.style.background
    document.body.style.background = m.colors.cloth
    return () => {
      document.body.style.background = before
    }
  }, [m])

  useEarly(() => {
    setLive(true)
    const small = window.matchMedia(PHONE)
    const see = () => setTray(small.matches)
    see()
    small.addEventListener('change', see)
    return () => small.removeEventListener('change', see)
  }, [])

  // ---- the bowl
  useEffect(() => {
    if (!live) return
    const el = stage.current
    const still = window.matchMedia('(prefers-reduced-motion: reduce)')
    const small = window.matchMedia(PHONE)
    const look = getComputedStyle(root.current)
    const faces = { serif: look.getPropertyValue('--serif'), sans: look.getPropertyValue('--sans') }
    const e = makeBowl({
      stage: el,
      cloth: cloth.current,
      main: main.current,
      m,
      g,
      fonts: faces,
      on: {
        placed: (id) => setPlaced((was) => (was.has(id) ? was : new Set(was).add(id))),
        choose: (id) => setChosen(id),
      },
    })
    if (!e) {
      setPlain(true)
      setPlaced(new Set(g.order))
      return
    }
    engine.current = e
    e.calm(still.matches)
    const calm = () => e.calm(still.matches)
    still.addEventListener('change', calm)

    const measure = () => {
      const box = el.getBoundingClientRect()
      const round = bowl.current.getBoundingClientRect()
      if (!box.width || !round.width) return
      const k = round.width / 2 / RIM
      const cx = round.left + round.width / 2 - box.left
      const cy = round.top + round.height / 2 - box.top
      const far = cloth.current.getBoundingClientRect()
      const units = (r, grow) => ({ x0: (r.left - box.left - cx - grow) / k, y0: (r.top - box.top - cy - grow) / k, x1: (r.right - box.left - cx + grow) / k, y1: (r.bottom - box.top - cy + grow) / k })
      e.resize({
        w: box.width,
        h: box.height,
        cloth: { w: far.width, h: far.height, x: box.left - far.left, y: box.top - far.top },
        k,
        cx,
        cy,
        dpr: Math.min(2, window.devicePixelRatio || 1),
        tray: small.matches,
        small: k < 0.42,
        room: units(box, -12),
        first: m.periods.slice(0, 2).map((p) => p.id),
        keep: [...el.querySelectorAll('[data-keep]')].map((n) => units(n.getBoundingClientRect(), 8)),
      })
    }

    let gone = false
    let watch = null
    // the glaze is written on, so the letters have to be there first
    const text = [m.name, ...m.words, ...m.periods.flatMap((p) => [p.title, p.short || '']), '0123456789–now'].join(' ')
    const loaded = document.fonts ? Promise.all([`700 16px ${faces.serif}`, `400 12px ${faces.sans}`].map((f) => document.fonts.load(f, text).catch(() => {}))) : Promise.resolve()
    Promise.race([loaded, new Promise((r) => setTimeout(r, 2500))]).then(() => {
      if (gone) return
      measure()
      const mended = still.matches || m.start === 'mended'
      if (mended) e.whole()
      else e.apart(false)
      setReady(true)
      // the first two periods go home by themselves: that is how the page says what to do
      if (!mended && m.periods.length + (m.more ? 1 : 0) > 2 && m.periods.length > 1) {
        const go = (id) => e.send(id, 0, small.matches ? lift(id) : undefined)
        e.later(() => go(m.periods[0].id), 700)
        e.later(() => go(m.periods[1].id), 1250)
      }
      let first = true
      let wait = 0
      watch = new ResizeObserver(() => {
        if (first) return (first = false)
        clearTimeout(wait)
        wait = setTimeout(() => !gone && measure(), 80)
      })
      watch.observe(el)
    })
    return () => {
      gone = true
      watch?.disconnect()
      still.removeEventListener('change', calm)
      e.stop()
      engine.current = null
      setPlaced(new Set())
      setReady(false)
    }
  }, [live, m, g])

  // on a phone a shard starts from the tray
  const lift = (id) => {
    const at = trayRef.current?.querySelector(`[data-id="${g.shardOf[id]}"] canvas`)
    if (!at) return undefined
    const a = at.getBoundingClientRect()
    const b = bowl.current.getBoundingClientRect()
    const k = b.width / 2 / RIM
    const c = g.shards[g.shardOf[id]].c
    const box = trayRef.current.getBoundingClientRect()
    const x = Math.max(box.left, Math.min(box.right, a.left + a.width / 2))
    return { x: (x - b.left - b.width / 2) / k - c[0], y: (a.top + a.height / 2 - b.top - b.height / 2) / k - c[1], s: Number(at.dataset.k) || 0.4 }
  }
  const send = (id) => engine.current?.send(id, 0, tray ? lift(id) : undefined)

  const go = (id) => {
    const step = m.byId[id]
    if (!step) return
    if (step.kind === 'seam') {
      send(step.a)
      send(step.b)
    } else if (g.shardOf[id]) send(id)
    setChosen(id)
    if (!plain) return
  }

  useEffect(() => {
    engine.current?.choose(chosen === 'foot' ? null : chosen)
    if (scroll.current) scroll.current.scrollTop = 0
  }, [chosen, ready])

  // what a screen reader hears when a shard is in
  useEffect(() => {
    if (!ready || !placed.size) return
    if (whole) return setSaid('Every shard is in place.')
    const step = m.byId[chosen]
    if (!step || !g.shardOf[chosen] || !isIn(chosen)) return
    const seams = m.seams.filter((q) => (q.a === chosen || q.b === chosen) && isIn(q.a) && isIn(q.b))
    setSaid(`${step.title} is in place.${seams.length ? ` ${seams.length > 1 ? 'Seams' : 'Seam'} to read: ${seams.map((q) => q.year || 'the one before it').join(', ')}.` : ''}`)
  }, [placed, chosen, ready])

  // the button a shard had in the tray is gone once it is in the bowl; its button in the bowl takes over
  useEffect(() => {
    if (!refocus.current || !isIn(refocus.current)) return
    stage.current.querySelector(`button[data-id="${refocus.current}"]`)?.focus()
    refocus.current = null
  }, [placed])

  // ---- the list
  const openList = () => {
    setList(true)
    requestAnimationFrame(() => listHead.current?.focus())
  }
  const closeList = () => {
    setList(false)
    requestAnimationFrame(() => listButton.current?.focus())
  }
  useEffect(() => {
    if (!list) return
    const key = (e) => e.key === 'Escape' && closeList()
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [list])

  const mend = () => engine.current?.mend(tray ? lift : undefined)
  const apart = () => {
    engine.current?.apart(true)
    setPlaced(new Set())
    setChosen('foot')
    setSaid('The shards are laid out again.')
  }

  const at = m.steps.indexOf(x)
  const step = (d) => go(m.steps[(at + d + m.steps.length) % m.steps.length].id)

  // shards in date order, each followed by the seam before it and the chips in its edge
  const buttons = useMemo(() => {
    const out = [{ id: 'foot', kind: 'foot' }]
    m.steps.forEach((q) => {
      if (['job', 'course', 'more', 'chip'].includes(q.kind)) out.push(q)
      if (q.kind === 'job' || q.kind === 'course') {
        const seam = m.seams.find((z) => z.b === q.id)
        if (seam) out.push(seam)
      }
    })
    if (m.words.length) out.push({ id: 'skills', kind: 'skills' })
    return out
  }, [m])
  const seat = (id) => g.seams.find((q) => q.id === id)
  const spotOf = (q) => {
    if (q.kind === 'foot') return [0, 0]
    if (q.kind === 'skills') return [0, -387]
    if (g.spots[q.id]) return g.spots[q.id].c
    return g.shards[g.shardOf[q.id]]?.c || [0, 0]
  }
  // a year at the rim stands clear of it: more to the side, where its width is in the way
  const put = ([px, py], out) => ({
    left: `calc(50% + var(--r) * ${(px / RIM).toFixed(4)} + ${out ? out[0] : 0} * var(--dx))`,
    top: `calc(50% + var(--r) * ${(py / RIM).toFixed(4)} + ${out ? out[1] : 0} * var(--dy))`,
  })
  const nameOf = (q) => {
    if (q.kind === 'foot') return `${m.name}: about`
    if (q.kind === 'skills') return 'The blue band: skills'
    const text = [q.title, q.at, q.when.replace(/[\u2066\u2069\u2060]/g, '')].filter(Boolean).join(', ')
    return `${q.kind === 'chip' ? 'Project: ' : ''}${text}${isIn(q.id) ? '' : ', loose. Put it in place'}`
  }

  const loose = g.order.filter((id) => !placed.has(id))
  const c = m.colors
  const vars = { '--cloth': c.cloth, '--glaze': c.glaze, '--band': c.band, '--gold': c.gold, '--light': c.goldLight, '--text': c.text }
  const empty = total === 0
  const roomy = empty || g.order.some((id) => g.shards[id].hollow)
  const hint = empty ? '' : whole ? (m.seams.length ? 'Choose a gold seam to read what changed there.' : '') : tray ? 'Tap a shard to send it home, then read the gold.' : 'Drag a shard home, or press it. Then read the gold between.'

  return (
    <div
      ref={root}
      className={`${s.root} ${fonts}`}
      style={vars}
      dir={m.rtl ? 'rtl' : 'ltr'}
      data-live={live || undefined}
      data-ready={ready || plain || undefined}
      data-plain={plain || undefined}
      data-roomy={roomy || undefined}
      data-short={m.steps.length < 3 || undefined}
      data-tray={(tray && loose.length > 0 && !plain) || undefined}
    >
      <noscript>
        <style>{`.${s.still}{opacity:1!important;animation:none!important}.${s.tools},.${s.turn},.${s.seal}{display:none!important}`}</style>
      </noscript>
      <main className={s.screen} inert={list || undefined}>
        {/* the cloth runs on under the slip */}
        <canvas ref={cloth} className={s.canvas} aria-hidden="true" />
        <section className={s.stage} ref={stage} aria-label="The bowl">
          <canvas ref={main} className={`${s.canvas} ${s.pieces}`} aria-hidden="true" />
          <div className={s.bowl} ref={bowl} dir="ltr">
            {(!live || plain) && <StaticBowl m={m} g={g} />}
            <h1 className={s.stamp} dir="auto" style={{ '--size': m.stamp.size.toFixed(4) }}>
              {m.stamp.lines.map((l, i) => (
                <span key={i}>{l}{i < m.stamp.lines.length - 1 && !l.endsWith('-') ? ' ' : ''}</span>
              ))}
            </h1>
            {live && (
              <ol className={s.marks} aria-label="Shards by date, and the seams between them">
                {buttons.map((q) => {
                  if (q.kind === 'seam') {
                    const z = seat(q.id)
                    if (!isIn(q.a) || !isIn(q.b)) return null
                    return (
                      <li key={q.id}>
                        <button
                          type="button"
                          className={s.seam}
                          data-in={z.out ? undefined : ''}
                          data-id={q.id}
                          style={put(z.spot, z.out)}
                          aria-current={chosen === q.id || undefined}
                          aria-label={`Seam${q.year ? ` ${q.year}` : ''}: from ${q.before.title} to ${q.after.title}`}
                          onPointerDown={(e) => e.stopPropagation()}
                          onPointerUp={(e) => e.stopPropagation()}
                          onClick={() => go(q.id)}
                        >
                          <span>{q.year || '\u00a0'}</span>
                        </button>
                      </li>
                    )
                  }
                  if (tray && g.shardOf[q.id] && !isIn(q.id)) return null
                  return (
                    <li key={q.id}>
                      <button
                        type="button"
                        className={s.mark}
                        data-shard={g.shardOf[q.id] ? '' : undefined}
                        data-id={q.id}
                        style={put(spotOf(q))}
                        aria-current={chosen === q.id || undefined}
                        aria-label={nameOf(q)}
                        onClick={() => go(q.id)}
                        onFocus={(e) => e.currentTarget.matches(':focus-visible') && engine.current?.focus(q.id)}
                        onBlur={() => engine.current?.focus(null)}
                      />
                    </li>
                  )
                })}
              </ol>
            )}
          </div>
          {m.contact.length > 0 && (
            <button type="button" className={s.seal} data-keep="" aria-current={chosen === 'contact' || undefined} onPointerDown={(e) => e.stopPropagation()} onPointerUp={(e) => e.stopPropagation()} onClick={() => go('contact')}>
              <span>Contact</span>
            </button>
          )}
        </section>

        <section className={s.slip} aria-label="The slip">
          <div className={s.paper}>
            <div className={s.scroll} ref={scroll} tabIndex={0} role="group" aria-label="What the slip says">
              <div key={x.id} className={s.note}>
                <Slip x={x} m={m} go={go} />
              </div>
            </div>
            {m.steps.length > 1 && (
              <div className={s.turn}>
                <button type="button" onClick={() => step(-1)}>Previous</button>
                <span dir="ltr">{at + 1} of {m.steps.length}</span>
                <button type="button" onClick={() => step(1)}>Next</button>
              </div>
            )}
          </div>
        </section>

        <div className={s.tools}>
          {hint && <p><bdi dir="ltr">{hint}</bdi></p>}
          <div>
            {!empty && !plain && (
              <button type="button" className={s.mend} onClick={whole ? apart : mend}>
                {whole ? 'Lay it out again' : 'Mend it all'}
              </button>
            )}
            <button type="button" ref={listButton} onClick={openList}>Read as a list</button>
          </div>
        </div>

        {tray && loose.length > 0 && !plain && (
          <div className={s.tray} ref={trayRef} role="group" aria-label="Loose shards">
            <ul>
              {loose.map((id) => {
                const q = m.byId[id]
                const more = g.shards[id].ids.length - 1
                return (
                  <li key={id} data-id={id}>
                    <button
                      type="button"
                      aria-label={nameOf(q) + (more ? ` (with ${more} more)` : '')}
                      onClick={(e) => {
                        if (e.detail === 0) refocus.current = id
                        go(id)
                      }}
                    >
                      <Thumb engine={engine} id={id} ready={ready} />
                      <span>{q.kind === 'chip' ? 'project' : q.kind === 'more' ? 'projects' : (q.start || q.end || '').slice(0, 4)}</span>
                    </button>
                  </li>
                )
              })}
            </ul>
          </div>
        )}
        <p className={s.sr} role="status">{said}</p>
      </main>

      <section className={s.list} data-open={list || undefined} role={list ? 'dialog' : undefined} aria-modal={list || undefined} aria-label="The bowl in words">
        <div className={s.sheet}>
          <header>
            <h2 ref={listHead} tabIndex={-1}>In words</h2>
            <button type="button" onClick={closeList}>Back to the bowl</button>
          </header>
          <Words m={m} />
        </div>
      </section>
    </div>
  )
}

function Thumb({ engine, id, ready }) {
  const ref = useRef(null)
  useEffect(() => {
    if (!ready || !engine.current) return
    const k = engine.current.thumb(ref.current, id, 56)
    if (k) ref.current.dataset.k = k.toFixed(3)
  }, [ready, id])
  return <canvas ref={ref} aria-hidden="true" />
}
