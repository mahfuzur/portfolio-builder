import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react'
import Card from './Cards'
import { Case, CaseDefs, Crown, crownRidges, markAt } from './Case'
import { idlerFor, pose } from './engine'
import { fontVars } from './fonts'
import Icon from './Icon'
import { layout, polar, spiral } from './geometry'
import { SITES, TEETH, TITLES, engravable, jobYears, latestYear, makeModel, sectors } from './model'
import Movement, { Defs, Ring, RingTeeth } from './Movement'
import { wind } from './winding'
import d from './drawing.module.css'
import s from './page.module.css'

const useLayout = typeof window === 'undefined' ? useEffect : useLayoutEffect
const NOTCHES = 9 // a chosen part is brought round in this many clicks
const NOTCH = 34 // ms each
const FIRST = { experience: 0, projects: 0, skills: 0, education: 0 }
const mix = (a, b, t) => a + (b - a) * t

// Where the calendar, the chronograph and the ratchet wheel stand for a set of choices.
function aims(m, years, pick, dir) {
  const cuts = m.jobs.length ? sectors(years, pick.experience) : []
  const flat = cuts.map(([a, b]) => (dir > 0 ? [a, b] : [-b, -a]))
  const oldest = flat.length ? (dir > 0 ? flat[flat.length - 1][0] : flat[flat.length - 1][1]) : 0
  return {
    cuts: flat,
    idler: idlerFor(oldest),
    project: -(pick.projects % TEETH) * (360 / TEETH),
    steps: pick.projects,
    course: -(pick.education % 12) * (360 / Math.min(12, Math.max(1, m.courses.length))),
  }
}
const blend = (a, b, t) => ({
  cuts: b.cuts.map(([p, q], i) => [mix(a.cuts[i][0], p, t), mix(a.cuts[i][1], q, t)]),
  ...Object.fromEntries(['idler', 'project', 'steps', 'course'].map((k) => [k, mix(a[k], b[k], t)])),
})

export default function WatchMovement({ resume, settings }) {
  const id = `wm${useId().replace(/\W/g, '')}`
  const m = useMemo(() => makeModel(resume, settings), [resume, settings])
  const dir = m.rtl ? -1 : 1
  const lay = useMemo(() => layout(dir), [dir])
  const count = m.stops.length
  // which place each stop is, and how far the movement is wound when each part is under the pointer
  const { places, at } = useMemo(() => {
    const places = m.stops.map((k) => SITES.indexOf(k))
    return { places, at: Object.fromEntries(SITES.map((k) => [k, Math.max(0, m.stops.indexOf(k))])) }
  }, [m])

  const [now, setNow] = useState(() => latestYear(resume))
  const [live, setLive] = useState(false)
  const [stop, setStop] = useState(0)
  const [pick, setPick] = useState(FIRST)
  const years = useMemo(() => jobYears(m.jobs, now), [m, now])
  const aim = useMemo(() => aims(m, years, pick, dir), [m, years, pick, dir])
  const [shown, setShown] = useState(aim)
  const start = useMemo(() => pose(lay, places, at, 0, aims(m, years, FIRST, dir)), [lay, places, at, m, years, dir])

  const root = useRef(null)
  const track = useRef(null)
  const picture = useRef(null)
  const cards = useRef([])
  const winder = useRef(null)
  const wound = useRef(0)
  const latest = useRef(shown)

  // ---------- the picture ----------
  const draw = useCallback(
    (v) => {
      wound.current = v
      const svg = picture.current
      if (!svg) return
      svg.parts ||= Object.fromEntries([...svg.querySelectorAll('[data-part]')].map((el) => [el.dataset.part, el]))
      const p = pose(lay, places, at, v, latest.current)
      for (const [k, el] of Object.entries(svg.parts)) {
        if (k === 'hair') el.setAttribute('d', spiral(12, 50, 6, p.balance))
        else if (k === 'crown') el.setAttribute('d', crownRidges(p.crown / 2))
        else el.setAttribute('transform', `rotate(${Math.round(p[k] * 100) / 100})`)
      }
      if (v > 0.03) root.current?.setAttribute('data-wound', '')
    },
    [lay, places, at]
  )

  // a choice on a card brings its part round in a few hard clicks; nothing else moves it, not even a new year
  const chosen = useRef(pick)
  useEffect(() => {
    const from = latest.current
    const asked = chosen.current !== pick
    chosen.current = pick
    if (from === aim) return
    const set = (x) => {
      latest.current = x
      setShown(x)
      draw(wound.current)
    }
    if (!asked || from.cuts.length !== aim.cuts.length || !live || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return set(aim)
    let i = 0
    const beat = setInterval(() => {
      i++
      if (i >= NOTCHES) clearInterval(beat)
      set(i >= NOTCHES ? aim : blend(from, aim, i / NOTCHES))
    }, NOTCH)
    return () => clearInterval(beat)
  }, [aim, pick, live, draw])

  // the chosen screw, tooth and bridge are lit
  useEffect(() => {
    const svg = picture.current
    svg.querySelectorAll('[data-lit]').forEach((el) => el.removeAttribute('data-lit'))
    for (const q of [`[data-tooth="${pick.projects}"]`, `[data-course="${pick.education}"]`, `[data-bridge="${pick.skills}"]`]) svg.querySelector(q)?.setAttribute('data-lit', '')
  }, [pick, m])
  const light = useCallback((which) => {
    const svg = picture.current
    svg.querySelectorAll('[data-jewel][data-lit]').forEach((el) => el.removeAttribute('data-lit'))
    svg.toggleAttribute('data-one', Boolean(which))
    if (which) svg.querySelector(`[data-jewel="${which}"]`)?.setAttribute('data-lit', '')
  }, [])

  // ---------- winding ----------
  useLayout(() => {
    setLive(true)
  }, [])
  useEffect(() => {
    setNow(new Date().getFullYear() + new Date().getMonth() / 12)
  }, [])
  useEffect(() => {
    if (!live) return
    const w = wind(track.current, count, { draw, onStop: setStop, scroller: (i) => cards.current[i] })
    winder.current = w
    const named = m.stops.indexOf(window.location.hash.slice(1))
    if (named > 0) w.go(named)
    return () => w.end()
  }, [live, count, draw, m])

  // the mat runs on behind the page
  useEffect(() => {
    const was = document.body.style.background
    document.body.style.background = m.colors.mat
    return () => {
      document.body.style.background = was
    }
  }, [m])

  // tell a card that has more below it, so its lower edge can say so
  useEffect(() => {
    if (!live) return
    const all = cards.current.filter(Boolean)
    const look = (el) => {
      el.toggleAttribute('data-more', el.scrollHeight - el.clientHeight - el.scrollTop > 24)
      const over = el.scrollHeight - el.clientHeight > 2
      if (over) el.tabIndex = 0
      else el.removeAttribute('tabindex')
    }
    const onScroll = (e) => look(e.currentTarget)
    const watch = new ResizeObserver(() => all.forEach(look))
    all.forEach((el) => {
      el.addEventListener('scroll', onScroll, { passive: true })
      watch.observe(el)
      if (el.firstElementChild) watch.observe(el.firstElementChild)
    })
    return () => {
      watch.disconnect()
      all.forEach((el) => el.removeEventListener('scroll', onScroll))
    }
  }, [live, m])

  const choose = (part, i) => setPick((p) => ({ ...p, [part]: i }))
  const goTo = (part) => winder.current?.go(m.stops.indexOf(part))

  // pressing a part of the watch does what its button does; the drawing itself is only a picture
  const press = (e) => {
    const el = e.target.closest('[data-pick]')
    const site = e.target.closest('[data-site]')
    if (el) {
      const [part, i] = el.dataset.pick.split(':')
      choose(part, Number(i))
      return goTo(part)
    }
    if (site) goTo(site.dataset.site)
  }

  const nameOnRim = engravable(m.name)
  const hasAbout = m.stops.includes('about')
  const vars = { ...Object.fromEntries(Object.entries(m.colors).map(([k, v]) => [`--${k}`, v])), '--turns': count - 1, '--stretch': `${m.wind}svh` }

  return (
    <div ref={root} className={`${s.root} ${fontVars}`} dir={m.rtl ? 'rtl' : undefined} data-live={live || undefined} data-plate={!hasAbout || !nameOnRim || undefined} style={vars}>
      <div ref={track} className={s.track}>
        <main className={s.stage}>
          {(!hasAbout || !nameOnRim) && (
            <h1 className={s.plateName} dir="auto">
              {m.name}
            </h1>
          )}
          <div className={s.bench}>
            <div className={s.rod} aria-hidden="true" />
            <svg ref={picture} className={`${s.watch} ${d.svg}`} viewBox="-500 -500 1000 1000" data-at={m.stops[stop]} aria-hidden="true" focusable="false" onClick={press}>
              <Defs id={id} />
              <CaseDefs id={id} />
              <g data-part="carrier" transform={`rotate(${start.carrier})`}>
                <g transform={`rotate(${lay.site(5)})`}>
                  <Crown id={id} start={start} live={m.stops.includes('contact')} />
                </g>
                <circle r="436" className={d.plate} />
                <Movement id={id} model={m} lay={lay} start={start} stops={m.stops} />
                {m.stops.includes('experience') ? (
                  <>
                    <g data-part="ring" transform={`rotate(${start.ring})`}>
                      <RingTeeth id={id} />
                    </g>
                    <g data-part="dial" transform={`rotate(${start.dial})`}>
                      <Ring id={id} jobs={m.jobs} cuts={shown.cuts} chosen={pick.experience} now={now} />
                    </g>
                  </>
                ) : (
                  <path d="M0 -430A430 430 0 1 1 0 430A430 430 0 1 1 0 -430ZM0 -372A372 372 0 1 0 0 372A372 372 0 1 0 0 -372Z" fill={`url(#${id}stripes)`} className={d.edge} />
                )}
              </g>
              <Case id={id} model={m} count={count} dir={dir} />
            </svg>
            {count > 1 && (
              <nav className={s.marks} aria-label="Parts of the movement">
                {m.stops.map((k, i) => {
                  const a = markAt(i, count, dir)
                  const [x, y] = polar(0.588, a)
                  return (
                    <a
                      key={k}
                      href={`#${k}`}
                      style={{ '--x': (x * dir).toFixed(4), '--y': y.toFixed(4), '--a': `${(a - 270 * dir).toFixed(2)}deg` }}
                      aria-current={live && i === stop ? 'true' : undefined}
                      data-past={i < stop || undefined}
                      onClick={(e) => {
                        if (e.ctrlKey || e.metaKey || e.shiftKey || !live) return
                        e.preventDefault()
                        winder.current?.go(i)
                      }}
                    >
                      <Icon part={k} />
                      <span className={s.markName}>{TITLES[k]}</span>
                      <i className={s.markLine} aria-hidden="true" />
                    </a>
                  )
                })}
              </nav>
            )}
            {count > 1 && (
              <p className={s.hint} aria-hidden="true">
                Scroll to wind
              </p>
            )}
          </div>

          <div className={s.cards}>
            {m.stops.map((k, i) => (
              <section
                key={k}
                id={k}
                className={s.card}
                data-on={i === stop || undefined}
                onFocus={() => {
                  if (live && i !== stop) winder.current?.go(i)
                }}
              >
                <div
                  className={s.paper}
                  ref={(el) => {
                    cards.current[i] = el
                  }}
                >
                  <div className={s.sheet}>
                    <Card part={k} m={m} chosen={pick[k]} choose={(n) => choose(k, n)} light={light} live={live} showName={nameOnRim} />
                  </div>
                </div>
              </section>
            ))}
          </div>
        </main>
      </div>
    </div>
  )
}
