import { useEffect, useRef, useState } from 'react'
import { layBulbs, rim } from './bulbs'
import { hash, random } from './letters'
import s from './marquee.module.css'

const RUN = 1500 // the bulbs catch from the first letter to the last over this long
const REST = 1000 / 14 // how often the sign is redrawn once it is lit

const quiet = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

// one lit bulb and its bloom, drawn once and stamped everywhere
function stamps(hot, warm) {
  const R = 64
  const make = (stops) => {
    const c = document.createElement('canvas')
    c.width = c.height = R * 2
    const g = c.getContext('2d')
    const f = g.createRadialGradient(R, R, 0, R, R, R)
    for (const [at, color] of stops) f.addColorStop(at, color)
    g.fillStyle = f
    g.fillRect(0, 0, R * 2, R * 2)
    return c
  }
  const rgb = (hex, a) => {
    const v = hex.length < 6 ? hex.slice(1, 4).replace(/./g, '$&$&') : hex.slice(1, 7)
    return `rgba(${parseInt(v.slice(0, 2), 16)},${parseInt(v.slice(2, 4), 16)},${parseInt(v.slice(4, 6), 16)},${a})`
  }
  return {
    core: make([
      [0, '#ffffff'],
      [0.3, rgb(hot, 1)],
      [0.62, rgb(warm, 1)],
      [0.86, rgb(warm, 0.85)],
      [1, rgb(warm, 0)],
    ]),
    bloom: make([
      [0, rgb(warm, 0.6)],
      [0.22, rgb(warm, 0.26)],
      [0.55, rgb(warm, 0.07)],
      [1, rgb(warm, 0)],
    ]),
  }
}

// The bulbs of the canopy: the name, and the frame of the letter-board. The heading underneath keeps the real text.
export default function Sign({ m, canopy, sign, board, wet, family, out, onLit }) {
  const ref = useRef(null)
  const state = useRef(null)
  const touch = useRef(null)
  const [dead, setDead] = useState([])
  const lit = useRef(onLit)
  lit.current = onLit

  useEffect(() => {
    const canvas = ref.current
    const ctx = canvas.getContext('2d')
    const pool = wet.current
    const still = quiet()
    let gone = false
    let frame = 0
    let born = 0
    let last = 0
    let lastPool = 0
    let done = false
    let tube = false // the name could not be set in bulbs: its own letters light up instead
    let seen = true
    let width = 0
    let height = 0
    let dpr = 1
    const css = getComputedStyle(canvas)
    const stamp = stamps(css.getPropertyValue('--hot').trim() || '#fff6dc', css.getPropertyValue('--warm').trim() || '#ffd27a')

    const build = () => {
      const home = canopy.current.getBoundingClientRect()
      const scale = home.width ? canopy.current.offsetWidth / home.width : 1
      const at = (el) => {
        const r = el.getBoundingClientRect()
        return { x: (r.left - home.left) * scale, y: (r.top - home.top) * scale, w: r.width * scale, h: r.height * scale }
      }
      width = canopy.current.offsetWidth
      height = canopy.current.offsetHeight
      const narrow = window.matchMedia('(max-width: 639px)').matches
      dpr = Math.min(2, window.devicePixelRatio || 1)
      canvas.width = Math.round(width * dpr)
      canvas.height = Math.round(height * dpr)
      const u = parseFloat(css.scrollMarginTop) / 100 || 1 // the style sheet keeps one unit of the front here, in pixels
      const laid = !m.joined && layBulbs((narrow ? m.narrow : m.wide).rows, family, at(sign.current), { rtl: m.rtl, least: narrow ? 5.6 : 6 })
      tube = !laid
      const rnd = random(hash(m.name))
      const span = Math.max(1, width)
      const kept = state.current?.fixed || 0
      const bulbs = (laid ? laid.bulbs : []).map((b) => {
        const along = m.rtl ? 1 - b.x / span : b.x / span
        return { ...b, r: laid.step * 0.4, on: along * (RUN - 330) + rnd() * 330, base: rnd() < 0.045 ? 0.5 + rnd() * 0.16 : 0.94 + rnd() * 0.06, seed: rnd() * 100, dead: false }
      })
      // the ones that fail: apart from each other, never at the very start
      const chosen = []
      for (let tries = 0; chosen.length < out && tries < 200 && bulbs.length > 30; tries++) {
        const b = bulbs[Math.floor(rnd() * bulbs.length)]
        if (chosen.every((c) => Math.hypot(c.x - b.x, c.y - b.y) > laid.tall * 1.3)) chosen.push(b)
      }
      chosen.slice(kept).forEach((b, i) => Object.assign(b, { dead: true, seed: i * 3.7 + 2, base: 0.97 }))
      const edge = 8 * u
      const f = at(board.current)
      const frameBulbs = rim({ x: f.x - edge, y: f.y - edge, w: f.w + edge * 2, h: f.h + edge * 2 }, narrow ? 15 : 20 * u).map((b, i) => ({ ...b, r: (narrow ? 2.6 : 3.3) * Math.max(0.9, u), on: (tube ? 300 : RUN) + (b.x / span) * 260, base: 0.96, seed: rnd() * 100, rim: i }))
      state.current = { bulbs, rim: frameBulbs, fixed: kept }
      setDead(bulbs.filter((b) => b.dead).map((b) => ({ x: b.x, y: b.y })))
    }

    const level = (b, t) => {
      if (still) return b.dead ? 0 : b.base
      if (b.caught) {
        // a fresh bulb: a stumble, then steady
        const d = t - b.caught
        return d < 90 ? d / 90 : d < 420 ? 0.35 : d < 560 ? 0.35 + ((d - 420) / 140) * 0.75 : 1
      }
      const d = t - b.on
      if (d < 0) return 0
      if (b.dead) {
        if (d < 260) return Math.sin((d / 260) * Math.PI) * 0.6 // caught, and gone again
        const cycle = (t / 1000 + b.seed) % 8.5
        return cycle < 1.1 ? Math.sin((cycle / 1.1) * Math.PI) ** 2 * 0.3 : 0
      }
      if (d < 150) return (d / 150) * 1.2 * b.base
      const k = t / 1000
      let v = b.base * (1 - 0.045 + 0.045 * Math.sin(k * 7.3 + b.seed) * Math.sin(k * 2.9 + b.seed * 1.7))
      // the frame of the board runs round slowly: a third of its bulbs rests, and the rest moves on
      if (b.rim !== undefined) v *= (b.rim + Math.floor(k * 1.6)) % 3 === 0 ? 0.62 : 1
      return v
    }

    const paint = (t) => {
      const st = state.current
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.clearRect(0, 0, width, height)
      const all = [st.rim, st.bulbs]
      // sockets and cold glass
      for (const list of all)
        for (const b of list) {
          b.v = level(b, t)
          ctx.fillStyle = '#0d0810'
          ctx.beginPath()
          ctx.arc(b.x, b.y, b.r * 1.22, 0, 7)
          ctx.fill()
          if (b.v < 0.5) {
            ctx.fillStyle = '#6b5a63'
            ctx.beginPath()
            ctx.arc(b.x, b.y, b.r * 0.86, 0, 7)
            ctx.fill()
            ctx.fillStyle = 'rgba(255,240,225,.5)'
            ctx.beginPath()
            ctx.arc(b.x - b.r * 0.28, b.y - b.r * 0.3, b.r * 0.22, 0, 7)
            ctx.fill()
          }
        }
      ctx.globalCompositeOperation = 'lighter'
      for (const list of all)
        for (const b of list) {
          if (b.v < 0.02) continue
          const r = b.r * 5.4
          ctx.globalAlpha = Math.min(1, b.v * b.v * 0.62)
          ctx.drawImage(stamp.bloom, b.x - r, b.y - r, r * 2, r * 2)
        }
      ctx.globalCompositeOperation = 'source-over'
      for (const list of all)
        for (const b of list) {
          if (b.v < 0.02) continue
          const r = b.r * (0.95 + b.v * 0.13)
          ctx.globalAlpha = Math.min(1, b.v)
          ctx.drawImage(stamp.core, b.x - r, b.y - r, r * 2, r * 2)
        }
      ctx.globalAlpha = 1
      // the pavement is wet: it has the canopy upside down, drawn small and left soft
      if (pool && t - lastPool > 240) {
        lastPool = t
        const w = Math.max(80, Math.round(width / 4))
        const h = Math.max(20, Math.round(height / 4))
        if (pool.width !== w) pool.width = w
        if (pool.height !== h) pool.height = h
        const g = pool.getContext('2d')
        g.setTransform(1, 0, 0, -1, 0, h)
        g.clearRect(0, 0, w, h)
        g.drawImage(canvas, 0, 0, w, h)
      }
    }

    const tick = (now) => {
      if (gone) return
      frame = 0
      if (!seen || document.hidden) return
      if (!born) born = now + 350
      const t = now - born
      const busy = !done || state.current.bulbs.some((b) => b.caught && t - b.caught < 700)
      if (busy || now - last > REST) {
        last = now
        paint(t)
      }
      if (!done && t > (tube ? 700 : RUN + 380)) {
        done = true
        lit.current(tube ? 'tube' : 'on')
      }
      frame = requestAnimationFrame(tick)
    }
    const wake = () => {
      if (!frame && !gone && state.current && !still) frame = requestAnimationFrame(tick)
    }

    const start = () => {
      if (gone) return
      build()
      if (still) {
        paint(1e6)
        lit.current(tube ? 'tube' : 'on')
      } else {
        if (!tube) lit.current('start')
        wake()
      }
      resize.observe(canopy.current)
      look.observe(canvas)
      document.addEventListener('visibilitychange', wake)
    }
    let settle = 0
    const resize = new ResizeObserver(() => {
      if (canopy.current.offsetWidth === width && canopy.current.offsetHeight === height) return
      clearTimeout(settle)
      settle = setTimeout(() => {
        if (gone) return
        build()
        if (done || still) lit.current(tube ? 'tube' : 'on')
        if (still) paint(1e6)
      }, 60)
    })
    const look = new IntersectionObserver(([e]) => {
      seen = e.isIntersecting
      wake()
    })

    const wanted = document.fonts?.load ? document.fonts.load(`100px ${family}`, m.letters) : Promise.resolve()
    Promise.race([wanted, new Promise((r) => setTimeout(r, 2500))]).then(start, start)

    // a dead bulb that is touched catches
    touch.current = (x, y) => {
      const b = state.current.bulbs.find((q) => q.dead && q.x === x && q.y === y)
      if (!b) return
      b.dead = false
      state.current.fixed++
      if (still) {
        paint(1e6)
      } else b.caught = performance.now() - born
      setDead((d) => d.filter((q) => q.x !== x || q.y !== y))
      wake()
    }
    return () => {
      gone = true
      cancelAnimationFrame(frame)
      clearTimeout(settle)
      resize.disconnect()
      look.disconnect()
      document.removeEventListener('visibilitychange', wake)
      state.current = null
    }
  }, [m, family, out, canopy, sign, board, wet])

  return (
    <>
      <canvas ref={ref} className={s.bulbs} aria-hidden="true" />
      {dead.map((b) => (
        <button
          key={`${b.x},${b.y}`}
          type="button"
          className={s.dead}
          style={{ left: b.x, top: b.y }}
          aria-label="A dead bulb. Give it a tap."
          onClick={(e) => {
            // pressed by key: the button is about to go, so hand the focus on
            if (e.detail === 0) {
              const others = [...e.currentTarget.parentElement.querySelectorAll(`.${s.dead}`)].filter((n) => n !== e.currentTarget)
              ;(others[0] || canopy.current.querySelector('button'))?.focus({ preventScroll: true })
            }
            touch.current(b.x, b.y)
          }}
        />
      ))}
    </>
  )
}
