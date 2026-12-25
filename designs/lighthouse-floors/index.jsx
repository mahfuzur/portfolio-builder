import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { plainUrl } from '../../lib/format'
import { FONTS } from './fonts'
import { build, hex, hour, inkOn } from './model'
import { Foot } from './foot'
import { Lantern } from './lamp'
import { reader, usePaper } from './paper'
import { Corner, ROOMS } from './rooms'
import { Backdrop, Defs, Shell } from './tower'
import s from './lighthouse.module.css'

const FLIGHT = 340 // milliseconds to climb one flight
const EVERY = 90 // and for each further one, when several are taken at once
const LONGEST = 900

/* ---------- the notice on the wall: one sheet for each thing in the room ---------- */
function Sheet({ x, on }) {
  return (
    <article id={x.id} className={s.sheet} data-on={on || undefined}>
      <h3 dir="auto">{x.title}</h3>
      {(x.sub || x.when) && (
        <p className={s.sub}>
          {x.sub && <span dir="auto">{x.sub}</span>}
          {x.when && <bdi dir="ltr">{x.when}</bdi>}
        </p>
      )}
      {x.text?.map((p, i) => (
        <p key={i} dir="auto">{p}</p>
      ))}
      {x.list?.length > 0 && (
        <ul className={s.list}>
          {x.list.map((t, i) => (
            <li key={i} dir="auto">{t}</li>
          ))}
        </ul>
      )}
      {x.words?.length > 0 && (
        <ul className={s.words}>
          {x.words.map((t, i) => (
            <li key={i} dir="auto">{t}</li>
          ))}
        </ul>
      )}
      {x.url && (
        <p>
          <a className={s.link} href={x.url} dir="ltr">{plainUrl(x.url)}</a>
        </p>
      )}
    </article>
  )
}

function Notice({ floor, picked, here, notes }) {
  const ref = useRef(null)
  const more = usePaper(ref, here, picked)
  const many = floor.items.length > 1
  const note = floor.note[many ? 1 : 0]
  return (
    <div className={s.notice}>
      <i className={s.pin} />
      <i className={s.pin} />
      <div className={s.paper} ref={ref} data-more={more || undefined} {...reader(more, floor.name)}>
        {floor.items.map((x) => (
          <Sheet key={x.id} x={x} on={picked === x.id} />
        ))}
      </div>
      {notes && many && <p className={s.keeper}><bdi dir="ltr">{note}</bdi></p>}
    </div>
  )
}

/* ---------- the whole tower ---------- */
export default function LighthouseFloors({ resume, settings }) {
  const m = useMemo(() => build(resume, settings), [resume, settings])
  const { floors } = m
  const top = floors.length - 1
  const notes = settings?.notes !== false

  const root = useRef(null)
  const plaques = useRef(null)
  const [live, setLive] = useState(false)
  const [still, setStill] = useState(false)
  const [where, setWhere] = useState(0)
  const [seen, setSeen] = useState([0, 1]) // the floors that need painting: a flight at a time
  const [ms, setMs] = useState(0)
  const [lit, setLit] = useState(settings?.lamp === 'lit')
  const [said, setSaid] = useState('')
  const [picked, setPicked] = useState(() => floors.map((f) => f.items[0]?.id))
  const now = useRef({ where: 0, busy: 0, carry: false })

  const go = useCallback(
    (to, focus) => {
      const n = Math.max(0, Math.min(top, to))
      const from = now.current.where
      if (n === from) return
      const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      const time = calm ? 0 : Math.min(LONGEST, FLIGHT + (Math.abs(n - from) - 1) * EVERY)
      now.current.where = n
      now.current.busy = performance.now() + time
      setMs(time)
      setSeen(([a, b]) => [Math.min(a, from, n), Math.max(b, from, n)])
      setWhere(n)
      const f = floors[n]
      history.replaceState(history.state, '', n ? `#${f.id}` : location.pathname + location.search)
      // Whoever stands on the old floor is taken along; anyone at the plaques stays there.
      now.current.carry = Boolean(focus || document.activeElement?.closest?.('section'))
      setSaid(now.current.carry ? '' : f.says)
    },
    [floors, top]
  )

  // Scripts are here: stop being a page and become a tower. Start on the floor the address names.
  useEffect(() => {
    const hash = decodeURIComponent(location.hash.slice(1))
    const i = hash ? floors.findIndex((f) => f.id === hash || f.items.some((x) => x.id === hash)) : 0
    if (i > 0) {
      now.current.where = i
      setWhere(i)
      setSeen([i - 1, i + 1])
      setPicked((p) => p.map((id, k) => (k === i && floors[i].id !== hash ? hash : id)))
    }
    window.scrollTo(0, 0)
    setLive(true)
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)')
    const heed = () => setStill(calm.matches)
    heed()
    calm.addEventListener('change', heed)
    const before = document.body.style.background
    document.body.style.background = '#2f4a5a'
    return () => {
      calm.removeEventListener('change', heed)
      document.body.style.background = before
    }
  }, [floors])

  useEffect(() => {
    if (!now.current.carry) return
    now.current.carry = false
    root.current.querySelector('[data-here] [data-head]')?.focus({ preventScroll: true })
  }, [where])

  // when the climb is over only the neighbours stay painted
  useEffect(() => {
    if (!live) return undefined
    const t = setTimeout(() => setSeen([where - 1, where + 1]), ms + 120)
    const bar = plaques.current
    const mine = bar?.querySelector('[aria-current]')
    if (mine) {
      const a = bar.getBoundingClientRect()
      const b = mine.getBoundingClientRect()
      bar.scrollBy({ left: b.left + b.width / 2 - a.left - a.width / 2, top: b.top + b.height / 2 - a.top - a.height / 2, behavior: still ? 'auto' : 'smooth' })
    }
    return () => clearTimeout(t)
  }, [where, live, ms, still])

  useEffect(() => {
    if (!live) return undefined
    const el = root.current
    // can the paper under this point still move that way?
    const room = (target, dy) => {
      const p = target?.closest?.(`.${s.paper}, .${s.plaques}`)
      if (!p || p.scrollHeight <= p.clientHeight + 2) return false
      return dy > 0 ? p.scrollTop + p.clientHeight < p.scrollHeight - 2 : p.scrollTop > 1
    }
    const key = (e) => {
      if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return
      const up = e.key === 'ArrowUp' || e.key === 'PageUp'
      const down = e.key === 'ArrowDown' || e.key === 'PageDown'
      if (!up && !down && e.key !== 'Home' && e.key !== 'End') return
      if ((up || down) && e.target.closest?.(`.${s.paper}`) === e.target && room(e.target, down ? 1 : -1)) return
      e.preventDefault()
      if (e.repeat && performance.now() < now.current.busy) return
      const n = now.current.where
      go(up ? n + 1 : down ? n - 1 : e.key === 'Home' ? 0 : top, !document.activeElement?.closest?.('nav'))
    }
    // A wheel or two fingers: onward is up the tower, the same way a swipe goes.
    let sum = 0
    let last = 0
    const wheel = (e) => {
      if (e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY) || room(e.target, e.deltaY)) {
        last = performance.now()
        sum = 0
        return
      }
      e.preventDefault()
      const t = performance.now()
      if (t - last > 180) sum = 0
      const quiet = t - last > 60
      last = t
      if (t < now.current.busy + (quiet ? 60 : 520)) return
      sum += e.deltaY * (e.deltaMode === 1 ? 24 : 1)
      if (Math.abs(sum) < 40) return
      go(now.current.where + (sum > 0 ? 1 : -1))
      sum = 0
    }
    let start = null
    const down = (e) => {
      const p = e.touches[0]
      start = e.touches.length === 1 && !e.target.closest(`.${s.plaques}`) ? { x: p.clientX, y: p.clientY, up: room(e.target, 1), down: room(e.target, -1) } : null
    }
    const lift = (e) => {
      if (!start) return
      const p = e.changedTouches[0]
      const dy = start.y - p.clientY
      if (Math.abs(dy) > 44 && Math.abs(dy) > 1.3 * Math.abs(p.clientX - start.x) && !(dy > 0 ? start.up : start.down)) go(now.current.where + (dy > 0 ? 1 : -1))
      start = null
    }
    window.addEventListener('keydown', key)
    el.addEventListener('wheel', wheel, { passive: false })
    el.addEventListener('touchstart', down, { passive: true })
    el.addEventListener('touchend', lift, { passive: true })
    return () => {
      window.removeEventListener('keydown', key)
      el.removeEventListener('wheel', wheel)
      el.removeEventListener('touchstart', down)
      el.removeEventListener('touchend', lift)
    }
  }, [live, go, top])

  const pick = useCallback(
    (id) => {
      if (!live) return false
      setPicked((p) => p.map((old, i) => (floors[i].items.some((x) => x.id === id) ? id : old)))
      return true
    },
    [live, floors]
  )
  const climbTo = (i) => (e) => {
    if (!live) return
    e.preventDefault()
    go(i)
  }

  const red = hex(settings?.colors?.signal, '#c43d2b')
  const brass = hex(settings?.colors?.brass, '#c79a3b')
  const t = lit ? 1 : where / Math.max(1, top)
  const look = {
    ...hour(t),
    '--red': red,
    '--red-ink': inkOn(red),
    '--brass': brass,
    '--where': where,
    '--up': where / Math.max(1, top),
    '--ms': `${ms}ms`,
  }

  return (
    <div ref={root} className={`${s.tower} ${FONTS}`} dir={m.rtl ? 'rtl' : 'ltr'} data-live={live || undefined} data-lit={lit || undefined} data-still={still || undefined} data-room={floors[where].kind} style={look}>
      <Defs />
      <Backdrop />

      <nav className={s.nav} aria-label="Floors">
        <button type="button" className={s.arrow} onClick={() => go(where + 1)} disabled={live && where === top} aria-label="Up one floor">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4L21 16H3Z" fill="currentColor" /></svg>
        </button>
        <ol className={s.plaques} ref={plaques}>
          {floors.map((f, i) => (
            <li key={f.id}>
              <a href={`#${f.id}`} aria-current={live && i === where ? 'true' : undefined} onClick={climbTo(i)}>
                <b aria-hidden="true">{i ? f.no : <svg viewBox="0 0 16 16"><path d="M3 15V7a5 5 0 0 1 10 0v8Z" fill="currentColor" /></svg>}</b>
                <span aria-hidden="true">{f.short}</span>
                <span className={s.unseen}>{f.says}</span>
              </a>
            </li>
          ))}
        </ol>
        <button type="button" className={s.arrow} onClick={() => go(where - 1)} disabled={live && where === 0} aria-label="Down one floor">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20L3 8H21Z" fill="currentColor" /></svg>
        </button>
      </nav>

      <main className={s.stage}>
        <div className={s.floors}>
          {floors.map((f, i) => {
            const here = i === where
            const Room = ROOMS[f.kind]
            const off = live && !here
            const props = {
              id: f.id,
              className: s.floor,
              'data-kind': f.kind,
              'data-here': (live && here) || undefined,
              inert: off,
              style: { '--i': i, '--lean': Math.min(3, 26 / floors.length), '--room': f.wall, visibility: live && (i < seen[0] || i > seen[1]) ? 'hidden' : undefined },
            }
            if (!i)
              return (
                <section key={f.id} {...props} aria-label={f.says}>
                  <span data-head tabIndex={-1} className={s.unseen}>{f.says}</span>
                  <Foot m={m} notes={notes} first={floors[1].id} onClimb={climbTo(1)} />
                </section>
              )
            return (
              <section key={f.id} {...props} aria-labelledby={`${f.id}-name`}>
                {Room && <Shell />}
                <h2 id={`${f.id}-name`} data-head tabIndex={-1} className={s.title}>
                  <small>
                    Floor {f.no} of {f.of}
                    <span className={s.unseen}>, </span>
                  </small>
                  <span>{f.name}</span>
                  {f.years && <bdi dir="ltr"><span className={s.unseen}>, </span>{f.years}</bdi>}
                </h2>
                {Room ? (
                  <>
                    <div className={s.zone}>
                      <div className={s.set}>
                        <Room floor={f} picked={picked[i]} pick={pick} />
                      </div>
                    </div>
                    <Corner kind={f.kind} />
                    <Notice floor={f} picked={picked[i]} here={live && here} notes={notes} />
                  </>
                ) : (
                  <Lantern floor={f} lit={lit} light={() => setLit(true)} here={live && here} still={still} />
                )}
              </section>
            )
          })}
        </div>
      </main>
      <p className={s.unseen} role="status">{said}</p>
    </div>
  )
}
