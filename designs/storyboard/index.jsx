import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import cork from './cork.webp'
import Drawing, { Leads } from './Drawing'
import { fontVars } from './fonts'
import { buildModel } from './model'
import Sheet, { Icon, Links, Pin, Scrub } from './Sheet'
import { STEPS } from './shots'
import { guess, hang } from './wall'
import s from './storyboard.module.css'

const COLORS = { cork: '#b98a5e', sheet: '#fbfaf5', pencil: '#3c3c3e', construction: '#8fb4d9', marker: '#d43d2f', pin: '#c9a23f' }
const HEX = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i
const TICK = 105 // milliseconds a drawing stays: nine and a half a second
const useBrowserLayout = typeof window === 'undefined' ? useEffect : useLayoutEffect
const wordsOf = (t) => t.split(/\s+/).length + (t.match(/[\u2e80-\u9fff\uac00-\ud7af]/g) || []).length / 2.5
// how long a played shot stands: its action, then time to read what is under it
const last = (x) => Math.round(Math.max(2400, 1100 + wordsOf(x.note) * 270) / TICK)
const typing = (el) => el && /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName)

export default function Storyboard({ resume, settings }) {
  const m = useMemo(() => buildModel(resume, settings), [resume, settings])
  const { sheets, cells } = m
  // every shot of the wall in one row: what the master bar runs along
  const reel = useMemo(() => sheets.flatMap((x) => x.shots.map((_, i) => [x.id, i])), [sheets])
  const starts = useMemo(() => sheets.map((x) => reel.findIndex(([i]) => i === x.id)), [sheets, reel])
  const total = reel.length
  const boils = settings?.boil !== false

  const [still, setStill] = useState(false) // reduced motion
  const [now, setNow] = useState({}) // sheet -> the shot it was left on
  const [front, setFront] = useState(0) // which stacked sheet lies in front
  const [spot, setSpot] = useState(0) // where the master bar stands, in shots
  // what is being played: { on: 'sheet' | 'wall', sheet, shot, t, tracing, run, tick }
  // run: 'shot' plays the one shot and rests on it, 'sheet' goes to the end of the sheet, 'all' to the end of the wall
  const [film, setFilm] = useState(null)
  const live = useRef({})
  live.current = { film, spot, now, still }
  const root = useRef(null)
  const wall = useRef(null)
  const viewer = useRef(null)
  const back = useRef(null)

  useEffect(() => {
    const q = window.matchMedia('(prefers-reduced-motion: reduce)')
    const set = () => setStill(q.matches)
    set()
    q.addEventListener('change', set)
    return () => q.removeEventListener('change', set)
  }, [])

  useEffect(() => {
    const before = document.body.style.background
    document.body.style.background = getComputedStyle(root.current).getPropertyValue('--cork')
    return () => {
      document.body.style.background = before
    }
  }, [settings])

  const stack = cells.find((c) => c.kind === 'stack')
  const reveal = useCallback(
    (id) => {
      const at = stack ? stack.sheets.indexOf(id) : -1
      if (at >= 0) setFront(at)
      // after the sheet has come forward
      requestAnimationFrame(() => {
        const el = root.current?.querySelector(`[data-sheet="${id}"]`)
        if (!el) return
        const b = el.getBoundingClientRect()
        const room = window.innerHeight - 76
        const y = b.height > room - 24 ? b.top - 20 : b.top - (room - b.height) / 2
        window.scrollTo({ top: Math.max(0, window.scrollY + y), behavior: 'instant' })
      })
    },
    [stack]
  )
  const leave = useCallback((id, shot) => {
    setNow((o) => ({ ...o, [id]: shot }))
    setSpot(starts[id] + shot)
  }, [starts])

  const act = useMemo(() => {
    const quant = (v, n) => {
      const shot = Math.min(n - 1, Math.floor(v))
      return { shot, t: Math.round((v - shot) * STEPS) / STEPS }
    }
    const close = () => {
      const f = live.current.film
      if (!f) return
      leave(f.sheet, f.shot)
      if (f.on === 'wall') reveal(f.sheet)
      setFilm(null)
    }
    return {
      close,
      step(id, shot) {
        leave(id, shot)
      },
      hold(id, v) {
        const q = quant(v, sheets[id].shots.length)
        setSpot(starts[id] + v)
        setFilm((f) => ({ tracing: 0, tick: 0, ...f, ...(live.current.still ? { shot: q.shot, t: undefined } : q), on: 'sheet', sheet: id, run: null }))
      },
      release(id, v) {
        leave(id, quant(v, sheets[id].shots.length).shot)
        setFilm(null)
      },
      playSheet(id) {
        const f = live.current.film
        if (f?.run && f.sheet === id && f.on === 'sheet') return close()
        const at = live.current.now[id]
        const shot = at > 0 && at < sheets[id].shots.length - 1 ? at : 0
        setFilm({ on: 'sheet', sheet: id, shot, t: 0, tracing: 0, tick: 0, run: 'sheet' })
      },
      enlarge(id, shot) {
        const quiet = live.current.still
        setFilm({ on: 'wall', sheet: id, shot, t: quiet ? undefined : 0, tracing: 0, tick: 0, run: quiet ? null : 'shot' })
      },
      // the master bar
      scrub(v) {
        const [id, shot] = reel[Math.min(total - 1, Math.floor(v))]
        const t = Math.round((v - Math.floor(v)) * STEPS) / STEPS
        setSpot(v)
        setFilm((f) => ({ tracing: 0, tick: 0, ...f, on: 'wall', sheet: id, shot, t: live.current.still ? undefined : t, run: null, drag: true }))
      },
      go(k, run) {
        const [id, shot] = reel[Math.max(0, Math.min(total - 1, k))]
        const quiet = live.current.still
        setSpot(starts[id] + shot)
        setFilm({ on: 'wall', sheet: id, shot, t: quiet ? undefined : 0, tracing: 0, tick: 0, run: quiet ? null : run || 'shot' })
      },
    }
  }, [sheets, starts, reel, total, leave, reveal])

  // ---------- the clock: hard steps, never a tween ----------
  const running = Boolean(film) && !still && (Boolean(film.run) || boils)
  useEffect(() => {
    if (!running) return
    const id = setInterval(() => {
      if (document.hidden) return
      setFilm((f) => {
        if (!f) return f
        const tick = f.tick + 1
        const tracing = boils ? tick % 2 : 0
        if (!f.run) return { ...f, tick, tracing }
        const x = sheets[f.sheet].shots[f.shot]
        const t = Math.min(1, tick / STEPS)
        if (tick < last(x) || f.run === 'shot') return { ...f, tick, tracing, t }
        if (f.shot < sheets[f.sheet].shots.length - 1) return { ...f, shot: f.shot + 1, t: 0, tick: 0 }
        if (f.run === 'all' && f.sheet < sheets.length - 1) return { ...f, sheet: f.sheet + 1, shot: 0, t: 0, tick: 0 }
        return { ...f, tick, tracing, t: 1, run: f.run === 'sheet' ? 'done' : 'shot' }
      })
    }, TICK)
    return () => clearInterval(id)
  }, [running, boils, sheets])
  // a sheet that has played to its end gives the board back
  useEffect(() => {
    if (film?.run === 'done') act.close()
  }, [film?.run, act])
  // while the film runs, the bar and the ring keep up with it
  const [playing, playingShot] = [film?.sheet, film?.shot]
  useEffect(() => {
    if (playing === undefined) return
    // over the wall the ring waits until the frame is put away, so sheets it only passed stay clean
    if (live.current.film?.on === 'sheet') setNow((o) => (o[playing] === playingShot ? o : { ...o, [playing]: playingShot }))
    if (live.current.film?.run) setSpot(starts[playing] + playingShot)
  }, [playing, playingShot, starts])

  // ---------- the enlarged frame ----------
  const big = film?.on === 'wall'
  useEffect(() => {
    if (!big) return
    const from = document.activeElement
    // opened from the wall: the keys go to the enlarged frame, and come back afterwards
    if (from && wall.current.contains(from)) {
      back.current = from
      viewer.current?.focus({ preventScroll: true })
    }
    return () => {
      const to = back.current
      back.current = null
      if (to) requestAnimationFrame(() => to.focus?.({ preventScroll: true }))
    }
  }, [big])
  useEffect(() => {
    if (!film) return
    const key = (e) => {
      const f = live.current.film
      if (!f || typing(document.activeElement)) return
      if (e.key === 'Escape') act.close()
      else if (f.on !== 'wall' || document.activeElement?.closest('[data-bar]')) return
      else if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') act.go(starts[f.sheet] + f.shot + ((e.key === 'ArrowRight') !== m.rtl ? 1 : -1))
      else return
      e.preventDefault()
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [Boolean(film), act, starts, m.rtl]) // eslint-disable-line react-hooks/exhaustive-deps

  // ---------- hanging the sheets ----------
  const spans = useMemo(() => cells.map((c) => (c.kind === 'title' ? 2 : 1)), [cells])
  const first = useMemo(() => {
    const at = (cols, one) => hang(cells.map((c) => guess(c, sheets, c.kind === 'title' ? one * 2 + 28 : one)), cells.length === 1 ? [cols] : spans, cols)
    return { 3: at(3, 386), 2: at(2, 372) }
  }, [cells, sheets, spans])
  const [places, setPlaces] = useState(first)
  useBrowserLayout(() => {
    const el = wall.current
    let cols = 0
    const measure = () => {
      cols = getComputedStyle(el).getPropertyValue('--cols').trim() * 1
      if (cols < 2) return
      const tall = [...el.children].map((c) => c.firstElementChild.offsetHeight)
      const next = hang(tall, cells.length === 1 ? [cols] : spans, cols)
      setPlaces((p) => (JSON.stringify(p[cols]) === JSON.stringify(next) ? p : { ...p, [cols]: next }))
    }
    measure()
    const ro = new ResizeObserver(measure)
    for (const c of el.children) ro.observe(c.firstElementChild)
    ro.observe(el)
    return () => ro.disconnect()
  }, [cells, spans])

  const colors = settings?.colors || {}
  const vars = {}
  for (const [k, v] of Object.entries(COLORS)) vars[`--${k}`] = HEX.test(colors[k] || '') ? colors[k] : v

  const x = big ? sheets[film.sheet] : null
  const shot = x?.shots[film.shot]
  const end = cells.find((c) => c.kind === 'end')
  const spotNow = Math.min(total - 1, Math.floor(spot))
  const [hereSheet, hereShot] = reel[spotNow]
  const nameOf = (y) => (y.kind === 'title' ? 'Title sheet' : y.head)
  const filmOf = (id) => (film?.on === 'sheet' && film.sheet === id ? film : null)

  const hung = (id, extra) => (
    <Sheet key={id} x={sheets[id]} no={id + 1} name={m.frames} now={now[id] ?? -1} film={filmOf(id)} act={act} rtl={m.rtl} still={still} {...extra} />
  )
  const masterKeys = (e) => {
    const f = live.current.film
    const at = f ? starts[f.sheet] + f.shot : spotNow
    const go = { ArrowRight: m.rtl ? -1 : 1, ArrowLeft: m.rtl ? 1 : -1, ArrowUp: 1, ArrowDown: -1 }[e.key]
    let to = null
    if (go) to = at + go
    else if (e.key === 'Home') to = 0
    else if (e.key === 'End') to = total - 1
    else if (e.key === 'PageDown') to = starts[Math.min(sheets.length - 1, hereSheet + 1)]
    else if (e.key === 'PageUp') to = starts[Math.max(0, hereSheet - 1)]
    else if (e.key === 'Enter') to = at
    if (to === null) return
    e.preventDefault()
    act.go(to)
  }
  const playAll = () => {
    if (film?.run === 'all') return setFilm((f) => ({ ...f, run: 'shot', tick: STEPS }))
    act.go(spotNow >= total - 1 ? 0 : spotNow, 'all')
  }

  return (
    <div ref={root} className={`${s.root} ${fontVars}`} style={{ ...vars, '--corkboard': `url(${cork.src})` }} dir={m.rtl ? 'rtl' : 'ltr'}>
      <Leads />
      <noscript>
        <style>{'[data-storyboard-bar]{display:none!important}[data-folded] [data-body]{display:block!important}[data-shots] p{opacity:1!important;grid-row:auto!important}[data-shots] li{display:block!important}'}</style>
      </noscript>

      <main inert={big && !film.drag}>
        <div ref={wall} className={s.wall} data-wall="">
          {cells.map((c, i) => {
            const [a, b] = [places[3][i] || first[3][i], places[2][i] || first[2][i]]
            const holds = film?.on === 'sheet' && [...(c.sheets || []), ...(c.pinned || [])].includes(film.sheet)
            return (
              <div key={i} className={s.cell} data-kind={c.kind} data-top={holds || undefined} style={{ '--c3': `${a.c}/span ${a.w}`, '--r3': `${a.r}/span ${a.n}`, '--c2': `${b.c}/span ${b.w}`, '--r2': `${b.r}/span ${b.n}` }}>
                <div className={s.hung}>
                  {c.kind === 'list' && <Breakdown groups={c.groups} />}
                  {c.kind === 'stack' && (
                    <section className={s.stack} aria-label="Earlier work">
                      <p className={s.label}>Earlier work</p>
                      {c.sheets.map((id, k) => hung(id, { folded: k !== front, onFront: () => setFront(k) }))}
                    </section>
                  )}
                  {c.kind !== 'list' && c.kind !== 'stack' && c.sheets.map((id) => hung(id))}
                  {c.pinned?.length > 0 && c.pinned.map((id) => hung(id, { level: 3 }))}
                </div>
              </div>
            )
          })}
        </div>
      </main>

      {big && (
        <div className={s.viewer} onClick={(e) => e.target === e.currentTarget && act.close()}>
          <div ref={viewer} className={s.plate} data-links={x.links ? '' : undefined} role="dialog" aria-label={`Enlarged: ${nameOf(x)}`} tabIndex={-1}>
            <Pin at="l" />
            <Pin at="r" />
            <div className={s.plateHead}>
              <p>
                <b dir="auto">{x.kind === 'title' ? m.name : x.head}</b>
                <span>{[x.sub, x.dates].filter(Boolean).join(', ')}</span>
              </p>
              <button type="button" onClick={act.close} aria-label="Back to the wall">
                <Icon k="close" />
              </button>
            </div>
            <div className={s.screen}>
              <Drawing shot={shot.shot} seed={shot.seed} letters={shot.letters} name={m.name} weight={6} t={film.t} tracing={film.tracing} look="film" />
              <span className={s.no}>
                {film.sheet + 1}-{film.shot + 1}
                {shot.tag && <b>{shot.tag}</b>}
              </span>
            </div>
            <div className={s.under2}>
              <button type="button" onClick={() => act.go(starts[film.sheet] + film.shot - 1)} disabled={film.sheet + film.shot === 0} aria-label="Shot before">
                <Icon k={m.rtl ? 'next' : 'back'} />
              </button>
              <div className={s.words} aria-live="polite">
                {shot.note && <p dir="auto">{shot.note}</p>}
                {x.links && <Links links={x.links} />}
              </div>
              <button type="button" onClick={() => act.go(starts[film.sheet] + film.shot + 1)} disabled={starts[film.sheet] + film.shot >= total - 1} aria-label="Next shot">
                <Icon k={m.rtl ? 'back' : 'next'} />
              </button>
            </div>
          </div>
        </div>
      )}

      <div className={s.bar} data-bar="" data-storyboard-bar="" role="group" aria-label="The whole board">
        {still ? (
          <button type="button" className={s.playAll} onClick={() => act.go(film ? starts[film.sheet] + film.shot + 1 : spotNow)}>
            <Icon k={m.rtl ? 'back' : 'next'} />
            <span>{film ? 'Next shot' : 'Step through'}</span>
          </button>
        ) : (
          <button type="button" className={s.playAll} onClick={playAll}>
            <Icon k={film?.run === 'all' ? 'pause' : 'play'} />
            <span>{film?.run === 'all' ? 'Pause' : 'Play the board'}</span>
          </button>
        )}
        <Scrub
          className={s.master}
          n={total}
          rtl={m.rtl}
          now={spotNow}
          value={film && film.t !== undefined ? starts[film.sheet] + film.shot + film.t * 0.98 : spot}
          label="Scrub the whole board"
          text={`Sheet ${hereSheet + 1}, ${nameOf(sheets[hereSheet])}, shot ${hereShot + 1} of ${sheets[hereSheet].shots.length}`}
          onDown={act.scrub}
          onMove={act.scrub}
          onUp={(v, lost) => {
            act.scrub(v)
            requestAnimationFrame(() => act.close())
          }}
          onKeyDown={masterKeys}
          marks={sheets.map((y) => (
            <i key={y.id} data-fit={y.shots.length / total < 0.026 ? 'none' : y.shots.length / total < 0.045 ? 'wide' : y.shots.length / total < 0.09 ? 'mid' : undefined} data-kind={y.kind} data-here={y.id === hereSheet || undefined} style={{ '--x': starts[y.id] / total, '--w': y.shots.length / total }}>
              <em>{y.id + 1}</em>
            </i>
          ))}
        />
        {end && (
          <button type="button" className={s.toEnd} onClick={() => {
            if (film) setFilm(null)
            leave(end.sheets[0], 0)
            reveal(end.sheets[0])
          }}>
            Contact
          </button>
        )}
      </div>
    </div>
  )
}

function Breakdown({ groups }) {
  return (
    <section className={s.list} aria-labelledby="sb-breakdown">
      <Pin at="c" />
      <p className={s.form}>
        <span>Breakdown</span>
      </p>
      <h2 id="sb-breakdown" className={s.title}>
        Skills
      </h2>
      {groups.map((g, i) => (
        <div key={i} className={s.group}>
          <h3 dir="auto">{g.name}</h3>
          {g.items.length > 0 && (
            <ul>
              {g.items.map((k, j) => (
                <li key={j} dir="auto">
                  {k}
                </li>
              ))}
            </ul>
          )}
        </div>
      ))}
    </section>
  )
}
