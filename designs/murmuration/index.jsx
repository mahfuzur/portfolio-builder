import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { createFlock } from './flock'
import { fonts } from './fonts'
import { build } from './model'
import { paintPunt, paintReeds, paintShore, paintTrees } from './scenery'
import { names, perch, random, ring, ringOf, word } from './shapes'
import { Blocks, Outline } from './Words'
import s from './murmuration.module.css'

const useLayout = typeof window === 'undefined' ? useEffect : useLayoutEffect
const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i
const COLORS = { lowSky: '#f6b98a', highSky: '#3d4a63', ink: '#1a1c24', haze: '#8f93a3', reed: '#b98f3e', water: '#dfe6ea' }
const FOOT = 18 // how far the reflections reach below the waterline
const TURN = 760 // milliseconds the flock wheels before the next shape is called
const START = [{ id: 'about', at: -1 }]

// The reeds: a dark bed along the whole shore, and a bright stand between the two landmarks.
const swell = (x) => 0.66 + 0.2 * Math.sin(x * 0.011 + 0.6) + 0.14 * Math.sin(x * 0.037)
const stand = (w, trees, punt) => (w < 700 ? [w * 0.3, w * 0.72] : [trees.offsetWidth + 20, w - punt.offsetWidth - 60])
const bright = (a, b) => (x) => (x <= a || x >= b ? 0 : 0.3 + 0.62 * Math.pow(Math.sin((Math.PI * (x - a)) / (b - a)), 0.7) * swell(x))

const clamp = (v, a, b) => Math.min(b, Math.max(a, v))
const number = (v, a, b, d) => (typeof v === 'number' && Number.isFinite(v) ? clamp(v, a, b) : d)

const Mark = () => (
  <svg viewBox="0 0 24 12" width="24" height="12" aria-hidden="true">
    <path d="M1.5 8.5C4 3.5 8.5 2.5 12 9.5C15.5 2.5 20 3.5 22.5 8.5C19.5 6 15 6 12 11C9 6 4.5 6 1.5 8.5Z" />
  </svg>
)

// The marks of the way here: the first, and the last five when the way has grown long.
function marks(trail) {
  const all = trail.map((stop, i) => ({ ...stop, i }))
  return all.length > 7 ? [all[0], null, ...all.slice(-5)] : all
}

export default function Murmuration({ resume, settings }) {
  const model = useMemo(() => build(resume, settings), [resume, settings])
  const colors = useMemo(() => Object.fromEntries(Object.entries(COLORS).map(([k, v]) => [k, HEX.test(settings?.colors?.[k] || '') ? settings.colors[k] : v])), [settings])
  const birds = Math.round(number(settings?.birds, 300, 6000, 2400))
  const hold = number(settings?.hold, 1, 60, 4)
  const rtl = model.dir === 'rtl'

  const [live, setLive] = useState(false) // scripts run, so the flock takes over from the outline
  const [ready, setReady] = useState(false) // the letters the birds copy have arrived
  const [size, setSize] = useState(null)
  const [trail, setTrail] = useState(START)
  const [up, setUp] = useState(false) // the water has risen and the words are out
  const [taken, setTaken] = useState(null)
  const [still, setStill] = useState(false)
  const [loop, setLoop] = useState(null) // the ring and the names set round it

  const stage = useRef(null)
  const caption = useRef(null)
  const panel = useRef(null)
  const trees = useRef(null)
  const water = useRef(null)
  const cv = { birds: useRef(null), shore: useRef(null), back: useRef(null), front: useRef(null), trees: useRef(null), punt: useRef(null), left: useRef(null), right: useRef(null) }
  const flock = useRef(null)
  const timer = useRef(0)
  const busy = useRef(false)
  const opened = useRef(false)
  const stillNow = useRef(false)
  const drawn = useRef(null)

  const stop = trail[trail.length - 1]
  const node = model.nodes[stop.id]
  const ways = useMemo(() => model.ways(stop), [model, stop])

  /* ---------- waking up ---------- */

  useEffect(() => {
    const before = document.body.style.background
    document.body.style.background = colors.highSky
    return () => {
      document.body.style.background = before
    }
  }, [colors])

  useEffect(() => {
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)')
    const follow = () => {
      stillNow.current = calm.matches
      setStill(calm.matches)
    }
    follow()
    calm.addEventListener('change', follow)
    setLive(true)

    const el = stage.current
    flock.current = createFlock(cv.birds.current, { count: Math.ceil((birds * 4) / 3), colors, hold })
    let wait = 0
    const measure = () => setSize((was) => (was && was.w === el.clientWidth && was.h === el.clientHeight ? was : { w: el.clientWidth, h: el.clientHeight }))
    const grown = new ResizeObserver(() => {
      clearTimeout(wait)
      wait = setTimeout(measure, 120)
    })
    grown.observe(el)
    // always a new object, so a new flock is given its size and its first shape
    setSize({ w: el.clientWidth, h: el.clientHeight })

    // nothing flies while nobody can see it
    let seen = true
    const pause = () => flock.current?.pause(document.hidden || !seen)
    const eye = new IntersectionObserver(([e]) => {
      seen = e.isIntersecting
      pause()
    })
    eye.observe(el)
    document.addEventListener('visibilitychange', pause)

    let gone = false
    const family = getComputedStyle(caption.current.querySelector('h1')).fontFamily
    const letters = document.fonts?.load(`900 100px ${family}`, resume.basics.name).catch(() => {})
    Promise.race([letters, new Promise((r) => setTimeout(r, 2500))]).then(() => !gone && setReady(true))

    return () => {
      gone = true
      clearTimeout(wait)
      clearTimeout(timer.current)
      calm.removeEventListener('change', follow)
      document.removeEventListener('visibilitychange', pause)
      grown.disconnect()
      eye.disconnect()
      flock.current?.stop()
      flock.current = null
      busy.current = false
      opened.current = false
      drawn.current = null
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [birds, hold, colors])

  /* ---------- the marsh, painted when the size changes ---------- */

  useLayout(() => {
    if (!size) return
    const { w } = size
    const box = (ref) => [ref.current.clientWidth, ref.current.clientHeight]
    const label = trees.current.offsetHeight
    const small = w < 700
    paintShore(cv.shore.current, ...box(cv.shore), '#8d7c83')
    paintTrees(cv.trees.current, ...box(cv.trees), { label, face: trees.current.offsetWidth, foot: FOOT }, colors.ink, '#5d5663')
    paintPunt(cv.punt.current, ...box(cv.punt), { label, foot: FOOT }, colors.ink)
    paintReeds(cv.back.current, ...box(cv.back), { step: small ? 5 : 6, seed: 5, crest: swell }, '#5a4a36')
    const [a, b] = stand(w, trees.current, water.current)
    paintReeds(cv.front.current, ...box(cv.front), { from: a, to: b, step: small ? 6 : 5, seed: 8, crest: bright(a, b) }, colors.reed)
    for (const [ref, seed] of [[cv.left, 17], [cv.right, 23]]) {
      const [cw, ch] = box(ref)
      if (cw) paintReeds(ref.current, cw, ch, { from: 0, to: cw * 0.72, step: 7, seed, crest: (x) => Math.max(0.12, 1 - Math.pow(x / (cw * 0.8), 1.3)) }, colors.reed)
    }
    // half the flock on a phone, all of it on a laptop, a third more on a very wide screen
    const share = w < 1200 ? 0.5 + 0.5 * clamp((w - 390) / 810, 0, 1) : 1 + clamp((w - 1440) / 1440, 0, 1 / 3)
    flock.current?.resize(w, size.h, Math.round(birds * share))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [size, colors, birds])

  /* ---------- arriving: the water rises, the birds are called into the next shape ---------- */

  useLayout(() => {
    if (!size) return
    const el = stage.current
    const height = node.bare ? 0 : panel.current.offsetHeight
    const low = parseFloat(getComputedStyle(el).getPropertyValue('--low')) || 96
    el.style.setProperty('--h', `${Math.max(height, low)}px`)
    const more = panel.current.scrollHeight - panel.current.clientHeight > 4
    panel.current.toggleAttribute('data-more', more)
    if (more) panel.current.tabIndex = 0
    else panel.current.removeAttribute('tabindex')
    if (!ready) return

    const top = el.querySelector('header').offsetHeight + 6
    const pad = clamp(size.w * 0.05, 16, 70)
    const zone = { x: pad, y: top, w: size.w - pad * 2, h: Math.max(60, caption.current.offsetTop - top - 16) }
    // where the sky comes down between the trees and the punt, words keep to the gap between them
    const crowns = size.h - Math.max(height, low) - cv.trees.current.clientHeight + 44
    if (!node.ring && size.w >= 700 && zone.y + zone.h > crowns) {
      const gap = Math.max(320, size.w - cv.trees.current.clientWidth * 1.46)
      if (gap < zone.w) Object.assign(zone, { x: (size.w - gap) / 2, w: gap })
    }
    const n = flock.current?.size || 0
    const rand = random(node.id.length * 131 + stop.at + 7)
    const family = getComputedStyle(caption.current.querySelector('h1')).fontFamily
    let shape = null
    let round = null
    if (node.ring) {
      const geo = ringOf(zone, size.w < 700 ? 34 : 44)
      const face = getComputedStyle(el).fontFamily
      const text = names(node.ring, geo, face, 15)
      if (n) shape = { ...ring(geo, n, rand), rest: 'word' }
      round = { geo, text }
    } else if (node.perch) {
      const front = bright(...stand(size.w, trees.current, water.current))
      const crest = (x) => Math.max(swell(x) * cv.back.current.clientHeight * 0.9, front(x) * cv.front.current.clientHeight * 0.9)
      if (n) shape = { ...perch(size.w, size.h - Math.max(height, low), crest, n, rand), rest: 'perch' }
    } else if (n) {
      const got = word(node.word, zone, n, family, { low: node.low, most: size.w < 700 ? 17 : 25, rand })
      shape = got && { ...got, rest: 'word', low: node.low, stray: size.w < 700 ? 15 : 42 }
    }
    setLoop(round)

    const again = drawn.current === stop // only the size changed
    drawn.current = stop
    const calm = stillNow.current
    const first = !opened.current
    opened.current = true
    flock.current?.form(shape, zone, again ? 0 : first ? 0.7 : 0.12)
    clearTimeout(timer.current)
    if (calm || again) setUp(true)
    else timer.current = setTimeout(() => setUp(true), first ? 1100 : 320)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stop, size, ready])

  useEffect(() => {
    stillNow.current = still
    flock.current?.still(still)
  }, [still, ready, birds, hold, colors])

  /* ---------- choosing ---------- */

  const leave = useCallback((next, side, way) => {
    if (busy.current) return
    const arrive = () => {
      busy.current = false
      setTaken(null)
      if (panel.current) panel.current.scrollTop = 0
      setTrail(next)
    }
    if (stillNow.current) return arrive()
    busy.current = true
    setTaken(way)
    setUp(false)
    clearTimeout(timer.current)
    flock.current?.lean(0)
    flock.current?.fly(side)
    timer.current = setTimeout(arrive, TURN)
  }, [])

  const choose = useCallback(
    (way) => {
      const to = ways[way]
      if (!to) return
      // back at the start the trail begins again
      const next = to.id === 'about' ? START.map((x) => ({ ...x })) : [...trail, { id: to.id, at: to.at }]
      leave(next, (way === 'trees') === rtl ? 1 : -1, way)
    },
    [ways, trail, rtl, leave]
  )
  const back = useCallback((i) => i >= 0 && i < trail.length - 1 && leave(trail.slice(0, i + 1), 0, null), [trail, leave])

  useEffect(() => {
    const onKey = (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.shiftKey || e.repeat) return
      const [left, right] = rtl ? ['water', 'trees'] : ['trees', 'water']
      if (e.key === 'ArrowLeft') choose(left)
      else if (e.key === 'ArrowRight') choose(right)
      else if (e.key === 'Backspace') back(trail.length - 2)
      else return
      e.preventDefault()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [choose, back, trail, rtl])

  // a landmark that is no longer there hands the keyboard to the other one
  const held = useRef(null)
  useLayout(() => {
    if (held.current && !ways[held.current]) {
      const other = held.current === 'trees' ? water.current : trees.current
      if (ways[held.current === 'trees' ? 'water' : 'trees']) other.focus({ preventScroll: true })
    }
  }, [ways])

  const landmark = (way, ref) => {
    const to = ways[way]
    const side = (way === 'trees') === rtl ? 1 : -1
    const hint = to && model.nodes[to.id].hint
    return (
      <button
        ref={ref}
        type="button"
        className={`${s.landmark} ${way === 'trees' ? s.wooded : s.punted}`}
        data-off={!to || undefined}
        data-taken={taken === way || undefined}
        tabIndex={to ? undefined : -1}
        aria-hidden={to ? undefined : true}
        onClick={() => choose(way)}
        onPointerEnter={() => flock.current?.lean(side)}
        onPointerLeave={() => flock.current?.lean(0)}
        onFocus={() => {
          held.current = way
          flock.current?.lean(side)
        }}
        onBlur={(e) => {
          if (e.relatedTarget) held.current = null
          flock.current?.lean(0)
        }}
      >
        <i className={s.lamp} aria-hidden="true" />
        <span key={`${stop.id}${stop.at}`} className={s.say}>
          <b>{to?.label}</b>
          {hint && hint !== to.label && <small dir="auto">{hint}</small>}
        </span>
      </button>
    )
  }

  const vars = Object.fromEntries(Object.entries(colors).map(([k, v]) => [`--${k}`, v]))
  const { geo, text } = loop || {}
  const arc = (dx, sweep) => `M${geo.cx - geo.rx - dx} ${geo.cy}A${geo.rx + dx} ${geo.ry + dx} 0 0 ${sweep} ${geo.cx + geo.rx + dx} ${geo.cy}`

  return (
    <div className={`${s.root} ${fonts}`} style={vars}>
      <main ref={stage} className={s.stage} dir={model.dir} data-up={up || undefined} data-still={still || undefined} data-live={live || undefined}>
        <div className={s.sky} aria-hidden="true" />

        <div className={s.land} aria-hidden="true" style={{ '--gone': clamp(stop.at + 1, 0, 14) }}>
          <canvas ref={cv.shore} className={s.shore} />
          <div className={s.flood} />
          <canvas ref={cv.back} className={`${s.reeds} ${s.sway}`} />
          <canvas ref={cv.trees} className={s.stand} data-off={!ways.trees || undefined} />
          <canvas ref={cv.punt} className={s.punt} data-off={!ways.water || undefined} />
          <canvas ref={cv.front} className={`${s.reeds} ${s.front} ${s.sway}`} />
        </div>

        <canvas ref={cv.birds} className={s.birds} aria-hidden="true" />

        {text && (
          <svg className={s.ring} aria-hidden="true" direction="ltr">
            <path id="mu-over" d={arc(15, 1)} />
            <path id="mu-under" d={arc(15 + text.px * 0.74, 0)} />
            <text fontSize={text.px}>
              <textPath href="#mu-over" startOffset="50%">
                {text.top}
              </textPath>
            </text>
            <text fontSize={text.px}>
              <textPath href="#mu-under" startOffset="50%">
                {text.foot}
              </textPath>
            </text>
          </svg>
        )}

        <header className={s.top}>
          <nav aria-label="The way here">
            <ol>
              {marks(trail).map((m, k) =>
                m ? (
                  <li key={k}>
                    <button type="button" aria-current={m.i === trail.length - 1 ? 'step' : undefined} aria-label={m.i === trail.length - 1 ? `Here: ${node.title}` : `Back to ${model.nodes[m.id].title}`} onClick={() => back(m.i)}>
                      <Mark />
                      <span aria-hidden="true" dir="auto">
                        {model.nodes[m.id].title}
                      </span>
                    </button>
                  </li>
                ) : (
                  <li key={k} className={s.gap} aria-hidden="true">
                    …
                  </li>
                )
              )}
            </ol>
          </nav>
          {stop.id !== 'about' && (
            <p className={s.who} dir="auto">
              {resume.basics.name}
            </p>
          )}
          <button type="button" className={s.calm} onClick={() => setStill((v) => !v)}>
            {still ? 'Let them fly' : 'Hold still'}
          </button>
        </header>

        <div ref={caption} className={s.caption} aria-live="polite" data-whole={node.whole || undefined}>
          <h1 dir="auto">
            {node.title}
            {node.tag && <span> · {node.tag}</span>}
          </h1>
          {node.line && <p dir="auto">{node.line}</p>}
        </div>

        <nav className={s.ways} aria-label="Where the flock flies next">
          {landmark('trees', trees)}
          {landmark('water', water)}
        </nav>

        <div ref={panel} className={s.panel} role={node.bare ? undefined : 'region'} aria-label={node.bare ? undefined : node.title}>
          <div className={s.sheet}>
            <Blocks node={node} />
          </div>
        </div>

        <canvas ref={cv.left} className={`${s.corner} ${s.sway}`} aria-hidden="true" />
        <canvas ref={cv.right} className={`${s.corner} ${s.far} ${s.sway}`} aria-hidden="true" />
      </main>

      {!live && <Outline model={model} />}
      <noscript>
        <style>{`.${s.stage}{display:none}.${s.plain}{position:static;visibility:visible;animation:none}`}</style>
      </noscript>
    </div>
  )
}
