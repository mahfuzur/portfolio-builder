import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Hanken_Grotesk, Noto_Sans_Arabic, Noto_Sans_Hebrew, Noto_Serif, Young_Serif } from 'next/font/google'
import Card, { Hero } from './Cards'
import IslandMap from './IslandMap'
import { makePlan } from './plan'
import { posterOf, stillOf } from './stills'
import s from './island.module.css'

const display = Young_Serif({ subsets: ['latin'], weight: '400', variable: '--island-display' })
const text = Hanken_Grotesk({ subsets: ['latin'], variable: '--island-text' })
// for names and texts in other scripts; a browser fetches these only when it meets such letters
const serif = Noto_Serif({ subsets: ['cyrillic', 'greek'], preload: false, variable: '--island-serif' })
const arabic = Noto_Sans_Arabic({ subsets: ['arabic'], preload: false, variable: '--island-arabic' })
const hebrew = Noto_Sans_Hebrew({ subsets: ['hebrew'], preload: false, variable: '--island-hebrew' })
const fonts = [display, text, serif, arabic, hebrew].map((f) => f.variable).join(' ')

const clamp = (x) => Math.min(1, Math.max(0, x))
const ease = (x) => x * x * x * (x * (x * 6 - 15) + 10)
// an upright tablet: the same condition as in the style sheet
const TABLET = '(min-width: 600px) and (max-aspect-ratio: 1/1)'
const isCalm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

// how long the page rests at a place, and how much road lies before it, in screen heights
const dwell = (p, last) => (last ? 10 : p.kind === 'top' ? 6 : p.kind === 'skills' ? 60 : 26 + (p.pages - 1) * 55)
const road = (p, before) => 48 + Math.min(60, Math.max(0, p.at - before.at - 2) * 6)

export default function IslandRealm({ resume, settings }) {
  const plan = useMemo(() => makePlan(resume, settings), [resume, settings])
  const { places } = plan
  // 'still' is what the server sends and what stays if there is no WebGL or the
  // visitor prefers less motion. 'live' is the 3D version of the same page.
  const [mode, setMode] = useState('still')
  const [ready, setReady] = useState(false)
  const [here, setHere] = useState(0)
  const [page, setPage] = useState(0)
  const [hovered, setHovered] = useState(null)
  const canvas = useRef(null)
  const scene = useRef(null)
  const sections = useRef([])
  const cards = useRef([])
  const walker = useRef(null)
  const tag = useRef(null)
  const travel = useRef(null)
  const left = useRef(0)

  /* walk to a place, and put the reader on its title */
  const goTo = useCallback((i, at = 0) => {
    const el = sections.current[i]
    if (!el) return
    const title = el.querySelector(`[data-page='${at}'] h2`) || el.querySelector('h1, h2')
    const read = () => title?.focus({ preventScroll: true })
    if (travel.current) return travel.current(i, at, read)
    el.scrollIntoView({ block: 'start', behavior: isCalm() ? 'auto' : 'smooth' })
    read()
  }, [])
  const peek = useCallback((i) => travel.current?.(i, 0), [])
  const light = useCallback((id) => scene.current?.light(id), [])

  /* the page behind the design */
  useEffect(() => {
    const was = document.body.style.background
    document.body.style.background = '#dfe8da'
    return () => {
      document.body.style.background = was
    }
  }, [])

  /* load the 3D scene only when it can and should run */
  useEffect(() => {
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)')
    let gone = false
    const close = () => {
      scene.current?.dispose()
      scene.current = null
      if (gone) return
      canvas.current?.replaceChildren()
      setReady(false)
      setMode('still')
    }
    const open = async () => {
      if (calm.matches || scene.current) return
      try {
        const probe = document.createElement('canvas').getContext('webgl2')
        if (!probe) return
        probe.getExtension('WEBGL_lose_context')?.loseContext()
        const { createScene } = await import('./scene')
        if (gone || calm.matches || scene.current) return
        // a canvas that has lost its context cannot be used again, so make a new one
        const el = document.createElement('canvas')
        el.setAttribute('aria-hidden', 'true')
        canvas.current.replaceChildren(el)
        scene.current = createScene(el, plan, {
          onHover: setHovered,
          onPick: (id) => {
            goTo(plan.landmarks[id].place)
            const project = id.startsWith('stall') && document.querySelector(`[data-project='${id.slice(5)}']`)
            if (project) project.open = true
          },
          onLost: close,
          onWalk: (x, z) => walker.current?.setAttribute('transform', `translate(${x.toFixed(2)} ${z.toFixed(2)})`),
        })
        setMode('live')
      } catch {
        close()
      }
    }
    const change = () => (calm.matches ? close() : open())
    open()
    calm.addEventListener('change', change)
    return () => {
      gone = true
      calm.removeEventListener('change', change)
      scene.current?.dispose()
      scene.current = null
    }
  }, [goTo, plan])

  /* tie scroll to the walk, once the live layout is on the page */
  useEffect(() => {
    if (mode !== 'live' || !scene.current) {
      // leaving the live scene shortens the page: stay with the place being read
      if (left.current) sections.current[left.current]?.scrollIntoView({ block: 'start', behavior: 'instant' })
      left.current = 0
      return
    }
    let rests = [] // for each place, the stretch of the page [a, b] where the camera holds still
    let vh = 0
    let width = 0
    let queued = 0
    let current = ''
    let trip = null

    // cards that scroll can be focused; on a tablet the camera uses all the room above each card
    const fit = () => {
      cards.current.forEach((c) => c && (c.tabIndex = c.scrollHeight > c.clientHeight + 2 ? 0 : -1))
      const height = canvas.current?.clientHeight
      if (!scene.current || !height) return
      const room = (c) => {
        const below = c ? c.offsetHeight + parseFloat(getComputedStyle(c.parentElement).paddingBottom) : 0
        return Math.min(0.85, Math.max(0.4, (window.innerHeight - below) / height))
      }
      scene.current.rooms(window.matchMedia(TABLET).matches ? cards.current.slice(0, places.length).map(room) : null)
    }
    const measure = () => {
      if (!scene.current) return
      vh = window.innerHeight
      width = window.innerWidth
      const y = window.scrollY
      rests = sections.current.slice(0, places.length).map((el) => {
        const r = el.getBoundingClientRect()
        return { a: r.top + y, b: r.top + y + Math.max(0, r.height - vh) }
      })
      fit()
      scene.current.resize(canvas.current.clientWidth, canvas.current.clientHeight)
      apply()
    }
    // page position -> place along the walk, and back
    const placeAt = (y) => {
      let p = 0
      for (let i = 0; i < rests.length; i++) {
        if (y >= rests[i].a) p = i
        if (i && y > rests[i - 1].b && y < rests[i].a) p = i - 1 + ease((y - rests[i - 1].b) / (rests[i].a - rests[i - 1].b))
      }
      return p
    }
    const scrollFor = (p) => {
      const i = Math.min(rests.length - 1, Math.floor(p))
      const f = p - i
      if (f < 0.0005 || i === rests.length - 1) return rests[i].a + 1
      let [lo, hi] = [0, 1]
      for (let k = 0; k < 18; k++) {
        const t = (lo + hi) / 2
        if (ease(t) < f) lo = t
        else hi = t
      }
      return rests[i].b + lo * (rests[i + 1].a - rests[i].b)
    }
    const pageTop = (i, k) => (i ? rests[i].a + ((k + 0.1) / places[i].pages) * (rests[i].b - rests[i].a) + 1 : 0)

    const apply = () => {
      queued = 0
      if (!scene.current) return
      const y = window.scrollY
      const p = placeAt(y)
      const stop = Math.round(p)
      const read = (t) => clamp((y - t.a) / Math.max(1, t.b - t.a))
      scene.current.set(p, read(rests[stop]))
      rests.forEach((t, i) => {
        const el = cards.current[i]
        if (!el) return
        const enter = i ? clamp((y - (t.a - vh * 0.42)) / (vh * 0.34)) : 1
        const leave = i < rests.length - 1 ? clamp((t.b + vh * 0.42 - y) / (vh * 0.34)) : 1
        // on a longer trip the cards passed on the way stay out of sight
        const o = trip && trip.to !== i ? 0 : Math.min(enter, leave)
        const next = o.toFixed(2)
        if (el.dataset.o === next) return
        el.dataset.o = next
        el.style.opacity = next
        el.style.pointerEvents = o < 0.4 ? 'none' : ''
        el.style.transform = o === 1 ? '' : `translateY(${(1 - o) * (enter < leave ? 34 : -18)}px)`
      })
      const leaf = Math.min(places[stop].pages - 1, Math.floor(read(rests[stop]) * places[stop].pages))
      if (`${stop}/${leaf}` !== current) {
        current = `${stop}/${leaf}`
        left.current = stop
        setHere(stop)
        setPage(leaf)
      }
    }

    const halt = () => {
      if (!trip) return
      cancelAnimationFrame(trip.raf)
      trip = null
      apply()
    }
    travel.current = (i, k = 0, arrived) => {
      const goal = pageTop(i, k)
      const from = placeAt(window.scrollY)
      const span = Math.abs(i - from)
      halt()
      if (span < 0.01) {
        window.scrollTo({ top: goal, behavior: 'smooth' })
        arrived?.()
        return
      }
      const t0 = performance.now()
      const time = Math.min(6500, 700 + span * 750)
      trip = { to: i }
      const step = (now) => {
        const t = clamp((now - t0) / time)
        if (t === 1) {
          trip = null
          window.scrollTo({ top: goal, behavior: 'instant' })
          apply()
          arrived?.()
          return
        }
        window.scrollTo({ top: scrollFor(from + (i - from) * t * t * (3 - 2 * t)), behavior: 'instant' })
        trip.raf = requestAnimationFrame(step)
      }
      trip.raf = requestAnimationFrame(step)
    }

    const onScroll = () => {
      if (!queued) queued = requestAnimationFrame(apply)
    }
    const onResize = () => {
      // phone address bars change the height all the time; only re-measure for real changes
      if (window.innerWidth === width && Math.abs(window.innerHeight - vh) < 130) return
      measure()
    }
    const onKey = (e) => {
      if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || e.defaultPrevented) return
      const way = { ArrowRight: 1, ArrowLeft: -1 }[e.key]
      if (!way) return halt()
      const from = trip ? trip.to : Math.round(placeAt(window.scrollY))
      const to = from + (plan.rtl ? -way : way)
      if (to < 0 || to >= places.length) return
      e.preventDefault()
      goTo(to)
    }
    // focus moves the walker: tabbing into a card that is out of sight walks there
    const onFocus = (e) => {
      const i = cards.current.findIndex((c) => c?.contains(e.target))
      if (i < 0 || trip) return
      const leaf = Number(e.target.closest('[data-page]')?.dataset.page || 0)
      if (Math.abs(placeAt(window.scrollY) - i) > 0.3) travel.current(i, leaf)
      else if (places[i].pages > 1 && e.target.closest('[data-off]')) window.scrollTo({ top: pageTop(i, leaf), behavior: 'instant' })
    }
    const onMove = (e) => {
      if (tag.current) tag.current.style.transform = `translate(${e.clientX}px, ${e.clientY}px)`
    }

    // the page gets taller when it goes live: keep the reader at the same place
    const kept = sections.current.reduce((best, el, i) => (el && el.getBoundingClientRect().top < window.innerHeight * 0.4 ? i : best), 0)
    measure()
    if (kept && window.scrollY > 10) window.scrollTo({ top: pageTop(kept, 0), behavior: 'instant' })
    apply()
    scene.current.jump()
    scene.current.start()
    setReady(true)
    const sizes = new ResizeObserver(fit)
    cards.current.forEach((c) => c && sizes.observe(c))
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onResize)
    window.addEventListener('keydown', onKey)
    window.addEventListener('wheel', halt, { passive: true })
    window.addEventListener('touchstart', halt, { passive: true })
    window.addEventListener('pointermove', onMove, { passive: true })
    document.addEventListener('focusin', onFocus)
    return () => {
      travel.current = null
      if (trip) cancelAnimationFrame(trip.raf)
      cancelAnimationFrame(queued)
      sizes.disconnect()
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onResize)
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('wheel', halt)
      window.removeEventListener('touchstart', halt)
      window.removeEventListener('pointermove', onMove)
      document.removeEventListener('focusin', onFocus)
      cards.current.forEach((c) => {
        if (!c) return
        c.removeAttribute('style')
        c.removeAttribute('tabindex')
        delete c.dataset.o
      })
    }
  }, [mode, goTo, places, plan])

  const live = mode === 'live'
  const [wide, tall] = posterOf(places)
  const sign = live && hovered ? plan.landmarks[hovered] : null
  const colors = { '--accent': plan.colors.accent, '--card': plan.colors.card, '--ink': plan.colors.ink, '--lamp': plan.colors.lamp }

  return (
    <div className={`${s.island} ${fonts}`} data-mode={mode} dir={plan.rtl ? 'rtl' : 'ltr'} style={colors}>
      <div ref={canvas} className={s.canvas} data-ready={ready || undefined} />

      <IslandMap places={places} here={here} live={live} goTo={goTo} peek={peek} walkerRef={walker} />

      <main className={s.main}>
        {places.map((p, i) => {
          const still = i > 0 && stillOf(p)
          return (
            <section
              key={p.id}
              id={p.id}
              ref={(el) => { sections.current[i] = el }}
              className={i ? s.place : s.top}
              data-kind={p.kind}
              data-side={p.side}
              data-by-map={(p.side === 'left') === plan.rtl || undefined}
              style={{ '--dwell': `${dwell(p, i === places.length - 1)}vh`, '--road': i ? `${road(p, places[i - 1])}vh` : 0 }}
            >
              {i ? (
                <img className={s.still} src={still[0].src} alt={still[1]} width="1200" height="900" loading="lazy" decoding="async" />
              ) : (
                <picture className={s.poster}>
                  <source media="(max-width: 860px), (max-aspect-ratio: 1/1)" srcSet={tall.src} />
                  <img src={wide.src} alt="A small low-poly island in a calm sea, seen from above, with a lighthouse, a harbour and one pale footpath." width="1600" height="1000" fetchPriority="high" />
                </picture>
              )}
              <div className={s.hold}>
                <div ref={(el) => { cards.current[i] = el }} className={s.card} data-rtl={plan.rtl || undefined} dir={plan.rtl ? 'rtl' : 'ltr'}>
                  {i ? (
                    <Card place={p} index={i} next={places[i + 1]} plan={plan} resume={resume} live={live} goTo={goTo} light={light} page={i === here ? page : 0} toPage={(k) => goTo(i, k)} />
                  ) : (
                    <Hero plan={plan} resume={resume} live={live} goTo={goTo} />
                  )}
                </div>
              </div>
            </section>
          )
        })}
      </main>

      {live && (
        <div ref={tag} className={s.tag} data-on={(sign && (sign.place !== here || sign.name !== places[here].name)) || undefined} aria-hidden="true">
          <span dir="auto">{sign?.name}</span>
        </div>
      )}
    </div>
  )
}
