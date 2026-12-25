import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { fonts } from './fonts'
import { build } from './model'
import Words from './Words'
import s from './turning.module.css'

const FINE = 1 / 6 // of a side: what Shift and an arrow key turn

// without a moving object: the pebble as a flat drawing, with the same letters on it
function Pebble({ lines }) {
  const most = Math.max(...lines.map((l) => Array.from(l).length))
  return (
    <svg className={s.pebble} viewBox="0 0 480 350" aria-hidden="true">
      <ellipse cx="248" cy="318" rx="176" ry="15" className={s.under0} />
      <path d="M58 136C66 62 142 22 236 20c104-2 186 44 192 122 5 82-78 136-186 138C130 282 49 222 58 136Z" className={s.clay} />
      <path d="M58 136c-9 86 72 146 184 144 108-2 191-56 186-138 0 66-84 108-190 110C140 254 66 214 58 136Z" className={s.dusk} />
      {lines.map((l, i) => (
        <text key={i} x="243" y={(lines.length > 1 ? 136 : 166) + i * 58} fontSize={Math.min(56, 480 / Math.max(most, 1))} textAnchor="middle" className={s.cut}>
          {l}
        </text>
      ))}
    </svg>
  )
}

export default function TurningObject({ resume, settings }) {
  const data = useMemo(() => build(resume, settings), [resume, settings])
  const { sides, colors, dir } = data
  const way = dir === 'rtl' ? -1 : 1
  const n = sides.length

  const [mode, setMode] = useState('plain') // plain, or live with the object
  const [waiting, setWaiting] = useState(true)
  const [side, setSide] = useState(0)
  const [chosen, setChosen] = useState(-1) // a part picked out for good
  const [under, setUnder] = useState(-1) // a part under the pointer
  const [turned, setTurned] = useState(false)
  const [news, setNews] = useState('')

  const root = useRef(null)
  const stage = useRef(null)
  const object = useRef(null)
  const words = useRef([])
  const scrollers = useRef([])
  const now = useRef(0)
  const calm = useRef(false)

  useEffect(() => {
    let able = false
    try {
      const probe = document.createElement('canvas').getContext('webgl2')
      able = Boolean(probe)
      probe?.getExtension('WEBGL_lose_context')?.loseContext()
    } catch {}
    calm.current = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    setMode(able ? 'live' : 'plain')
    setWaiting(false)
  }, [])

  useEffect(() => {
    const was = document.body.style.background
    document.body.style.background = colors.space
    return () => {
      document.body.style.background = was
    }
  }, [colors.space])

  /* ---- the object ---- */
  useEffect(() => {
    if (mode !== 'live') return
    let gone = false
    let made = null
    let seen = true
    const el = stage.current
    const page = root.current
    const at = Math.max(0, sides.findIndex((x) => `#${x.id}` === window.location.hash))
    now.current = at
    setSide(at)

    const place = () => {
      const m = made?.place()
      if (!m) return
      page.style.setProperty('--ox', `${el.offsetLeft + m.x}px`)
      page.style.setProperty('--oy', `${el.offsetTop + m.y}px`)
      page.style.setProperty('--u', `${m.unit}px`)
    }
    const fade = (turn) => {
      words.current.forEach((w, i) => {
        if (!w) return
        const d = Math.abs((((turn - i + n / 2) % n) + n) % n - n / 2)
        w.style.opacity = Math.max(0, 1 - Math.max(0, d - 0.04) * 3.2).toFixed(3)
      })
      const i = ((Math.round(turn) % n) + n) % n
      if (i !== now.current) {
        now.current = i
        setSide(i)
        setChosen(-1)
        setUnder(-1)
        setTurned(true)
      }
    }
    fade(at)
    const rest = (i) => {
      const id = `#${sides[i].id}`
      if (window.location.hash === id || (!window.location.hash && i === 0)) return
      try {
        window.history.replaceState(window.history.state, '', id)
      } catch {}
    }
    const watch = () => made?.pause(document.hidden || !seen)

    const start = async () => {
      const style = getComputedStyle(page)
      const family = { sans: `${style.getPropertyValue('--to-sans')}, system-ui, sans-serif`, mono: `${style.getPropertyValue('--to-mono')}, ui-monospace, monospace` }
      const ready = Promise.all([document.fonts.load(`700 80px ${family.sans}`, `${data.name} Experience`), document.fonts.load(`600 40px ${family.mono}`, '0123456789 Earlier')]).catch(() => {})
      let late = false
      const [{ createScene }] = await Promise.all([import('./scene'), Promise.race([ready, new Promise((r) => setTimeout(() => r((late = true)), 2500))])])
      if (gone) return
      made = createScene(el, {
        sides: sides.map((x) => ({ kind: x.id, spec: x.spec })),
        way,
        colors,
        fonts: family,
        calm: calm.current,
        opening: data.start,
        start: at,
        reserve: () => ({ left: (dir === 'ltr' ? 1 : -1) * (parseFloat(getComputedStyle(page).getPropertyValue('--reserve')) || 0), below: parseFloat(getComputedStyle(page).getPropertyValue('--below')) || 0 }),
        onTurn: fade,
        onRest: rest,
        onLost: () => setMode('plain'),
      })
      object.current = made
      page.object = made
      place()
      watch()
      if (late) ready.then(() => !gone && made.recut(family))
    }
    start().catch(() => !gone && setMode('plain'))

    const size = new ResizeObserver(place)
    size.observe(el)
    const sight = new IntersectionObserver(([e]) => {
      seen = e.isIntersecting
      watch()
    })
    sight.observe(el)
    const jump = () => {
      const i = sides.findIndex((x) => `#${x.id}` === window.location.hash)
      if (i >= 0) made?.go(i)
    }
    document.addEventListener('visibilitychange', watch)
    window.addEventListener('hashchange', jump)
    return () => {
      gone = true
      size.disconnect()
      sight.disconnect()
      document.removeEventListener('visibilitychange', watch)
      window.removeEventListener('hashchange', jump)
      made?.dispose()
      object.current = null
    }
  }, [mode, data, sides, colors, dir, way, n])

  // what is picked out in the column is picked out on the object
  const part = under >= 0 ? under : chosen
  useEffect(() => {
    object.current?.warm(side, part)
  }, [side, part])

  const first = useRef(true)
  useEffect(() => {
    if (mode !== 'live') return
    if (first.current) {
      first.current = false
      return
    }
    setNews(`${sides[side].title}, side ${side + 1} of ${n}`)
  }, [mode, side, sides, n])

  /* ---- the column: does it go on below? ---- */
  const more = useCallback((el) => {
    if (!el) return
    const over = el.scrollHeight - el.clientHeight
    el.dataset.above = el.scrollTop > 4
    el.dataset.below = over - el.scrollTop > 4
    if (over > 4) el.tabIndex = 0
    else el.removeAttribute('tabindex')
  }, [])
  useEffect(() => {
    if (mode !== 'live') return
    const all = () => scrollers.current.forEach(more)
    all()
    document.fonts?.ready.then(all)
    window.addEventListener('resize', all)
    return () => window.removeEventListener('resize', all)
  }, [mode, sides, more])

  const go = useCallback((i) => object.current?.go(i), [])

  // brings the words of a part into view
  const show = (i, p) => {
    const box = scrollers.current[i]
    const entry = box?.querySelector(`[data-part="${p}"]`)
    if (!entry) return
    const top = box.scrollTop + entry.getBoundingClientRect().top - box.getBoundingClientRect().top - 28
    box.scrollTo({ top, behavior: calm.current ? 'auto' : 'smooth' })
  }

  /* ---- hands ---- */
  const hand = useRef(null)
  const spot = (e) => {
    const b = stage.current.getBoundingClientRect()
    return [e.clientX - b.left, e.clientY - b.top]
  }
  const down = (e) => {
    if (e.button || !object.current || hand.current) return
    const [x, y] = spot(e)
    hand.current = { id: e.pointerId, x, y, hit: object.current.hit(x, y), moved: false }
    stage.current.setPointerCapture?.(e.pointerId)
    object.current.grab(x, y)
    stage.current.dataset.held = 'true'
  }
  const move = (e) => {
    const o = object.current
    if (!o) return
    const [x, y] = spot(e)
    const h = hand.current
    if (h) {
      if (h.id !== e.pointerId) return
      if (!h.moved && Math.hypot(x - h.x, y - h.y) < 5) return
      h.moved = true
      setUnder(-1)
      o.drag(x, y)
      return
    }
    if (e.pointerType !== 'mouse') return
    const hit = o.hit(x, y)
    const p = hit && hit.part >= 0 ? hit.part : -1
    setUnder(p)
    stage.current.dataset.over = p >= 0 ? 'part' : hit && hit.part === -2 ? 'beside' : ''
  }
  const up = (e) => {
    const h = hand.current
    if (!h || h.id !== e.pointerId) return
    hand.current = null
    delete stage.current.dataset.held
    const o = object.current
    if (!o) return
    o.drop()
    if (h.moved || e.type !== 'pointerup' || !h.hit) return
    if (h.hit.part >= 0) {
      setChosen(h.hit.part)
      show(h.hit.side, h.hit.part)
    } else if (h.hit.part === -2 && n > 1) {
      // a press beside the object turns it that way, for a hand that cannot drag
      const right = h.x > parseFloat(root.current.style.getPropertyValue('--ox')) - stage.current.offsetLeft
      o.by(right ? way : -way)
      setTurned(true)
    }
  }

  /* ---- keys ---- */
  useEffect(() => {
    if (mode !== 'live') return
    const press = (e) => {
      const o = object.current
      if (!o || e.ctrlKey || e.metaKey || e.altKey || e.target.closest?.('input, textarea, select')) return
      const on = e.target === stage.current
      const d = e.key === 'ArrowRight' ? way : e.key === 'ArrowLeft' ? -way : 0
      if (d) {
        if (e.shiftKey) o.nudge(d * FINE)
        else if (n > 1) o.by(d)
      } else if (on && e.key === 'Home') o.go(0)
      else if (on && e.key === 'End') o.go(n - 1)
      else if (on && e.key === 'ArrowUp') o.lean(-0.12)
      else if (on && e.key === 'ArrowDown') o.lean(0.12)
      else return
      e.preventDefault()
    }
    const release = () => object.current?.leaning && !hand.current && object.current.level()
    window.addEventListener('keydown', press)
    window.addEventListener('keyup', release)
    return () => {
      window.removeEventListener('keydown', press)
      window.removeEventListener('keyup', release)
    }
  }, [mode, n, way])

  const live = mode === 'live'
  const main = sides[n - 1].links?.[0]
  const vars = Object.fromEntries(Object.entries(colors).map(([k, v]) => [`--${k}`, v]))

  return (
    <div ref={root} className={`${s.root} ${fonts}`} data-mode={mode} data-waiting={waiting || undefined} dir={dir} style={vars}>
      <noscript>
        <style>{`.${s.root}[data-waiting] { animation: none; }`}</style>
      </noscript>

      {live && n > 1 && (
        <nav className={s.sides} aria-label="Sides of the object">
          {sides.map((x, i) => (
            <button key={x.id} type="button" aria-current={i === side ? 'true' : undefined} onClick={() => go(i)}>
              {x.title}
            </button>
          ))}
        </nav>
      )}

      {live ? (
        <div
          ref={stage}
          className={s.stage}
          tabIndex={0}
          role="group"
          aria-label="Clay object"
          aria-describedby="turning-hint"
          onPointerDown={down}
          onPointerMove={move}
          onPointerUp={up}
          onPointerCancel={up}
          onPointerLeave={() => setUnder(-1)}
        />
      ) : (
        <header className={s.flat}>
          <Pebble lines={sides[0].about.lines} />
        </header>
      )}

      <main className={s.column}>
        {sides.map((x, i) => (
          <section
            key={x.id}
            id={live ? undefined : x.id}
            ref={(el) => {
              words.current[i] = el
            }}
            data-side={x.id}
            data-facing={i === side || undefined}
            onFocus={() => live && i !== side && go(i)}
          >
            {x.about?.line && (
              <p className={s.line} data-long={x.about.line.length > 95 || undefined}>
                {x.about.line}
              </p>
            )}
            <div
              className={s.scroll}
              ref={(el) => {
                scrollers.current[i] = el
              }}
              role={live ? 'region' : undefined}
              aria-label={live ? x.title : undefined}
              onScroll={(e) => more(e.currentTarget)}
            >
              <Words side={x} name={data.name} picked={live && i === side ? part : -1} onWarm={(p) => live && i === side && setUnder(p)} onPick={live ? (p) => setChosen((c) => (c === p ? -1 : p)) : undefined} />
            </div>
            {live && x.links && (
              <a className={s.framed} href={main.href} tabIndex={-1} aria-hidden="true">
                <b>{main.kind}</b>
                {main.text.length <= 24 && (
                  <span>
                    {main.text.split(/(?<=@)/).map((t, k) => (
                      <span key={k}>
                        {t}
                        <wbr />
                      </span>
                    ))}
                  </span>
                )}
              </a>
            )}
          </section>
        ))}
      </main>

      {live && (
        <>
          <p id="turning-hint" className={s.hint} data-done={turned || undefined}>
            {n > 1 ? 'Drag to turn, or press beside it' : 'Drag to turn'}
          </p>
          <p className={s.said} role="status">
            {news}
          </p>
        </>
      )}
    </div>
  )
}
