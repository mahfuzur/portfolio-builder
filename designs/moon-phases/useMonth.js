// The ring's place along the band, and everything that follows from it.
// `p` runs from 0 (new moon) to 7 (waning crescent). It is written to the band as --p, which the
// stylesheet turns into positions, and to the disc in the ring as the direction of the light.
import { useCallback, useEffect, useRef, useState } from 'react'
import { inks, light, moonlight, N, survey } from './moon'
import { nearest } from './model'

const LAST = 7
const angle = (p) => (p / 8) * Math.PI * 2
const litPart = (p) => (1 - Math.cos(angle(p))) / 2
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)
const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

export function useMonth({ filled, start, colors, rtl, opening }) {
  const [active, setActive] = useState(start)
  const [ready, setReady] = useState(false) // the canvases are painted
  const [live, setLive] = useState(false) // scripts are running
  const [used, setUsed] = useState(false) // the visitor has moved the ring
  const band = useRef(null)
  const disc = useRef(null)
  const ghost = useRef(null)
  const still = useRef([]) // the eight canvases of the row
  const probe = useRef(null)
  const wash = useRef(null)
  const engine = useRef(null)

  useEffect(() => {
    let gone = false
    let frame = 0
    let map = null
    let last = 0
    const side = rtl ? -1 : 1
    const ink = inks(colors)
    const ctx = disc.current?.getContext?.('2d')
    const image = ctx?.createImageData(N, N)
    const st = { p: start, wash: litPart(start), speed: 0, shown: -1, trip: null, show: null, drawn: null }

    const paint = (turn, glint) => {
      if (!map) return
      light(map, image, ink, turn, side, glint)
      ctx.putImageData(image, 0, 0)
    }

    // the moon in the ring. Asked for less motion, it only ever shows whole phases, one fading into the next.
    const draw = () => {
      if (!map) return
      if (calm()) {
        const phase = nearest([0, 1, 2, 3, 4, 5, 6, 7], st.p)
        if (st.drawn === `calm${phase}`) return
        const g = ghost.current
        if (st.drawn && g) {
          g.getContext('2d').clearRect(0, 0, N, N)
          g.getContext('2d').drawImage(disc.current, 0, 0)
          g.getAnimations?.().forEach((a) => a.cancel())
          g.animate?.([{ opacity: 1 }, { opacity: 0 }], { duration: 320, easing: 'linear' })
        }
        st.drawn = `calm${phase}`
        return paint(angle(phase), 0.3)
      }
      const turn = angle(st.p) + (st.show ? st.show.turn : 0)
      const glint = 0.3 + Math.min(0.7, st.speed * 0.5)
      const key = `${turn.toFixed(4)} ${glint.toFixed(2)}`
      if (key === st.drawn) return
      st.drawn = key
      paint(turn, glint)
    }

    const place = () => {
      const el = band.current
      if (!el) return
      el.style.setProperty('--p', st.p.toFixed(4))
      el.style.setProperty('--wash', st.wash.toFixed(3))
    }

    const tick = (now) => {
      frame = 0
      const dt = Math.min(50, now - last || 16)
      last = now
      const before = st.p
      if (st.trip) {
        const t = Math.min(1, (now - st.trip.at) / st.trip.for)
        st.p = st.trip.from + (st.trip.to - st.trip.from) * ease(t)
        if (t === 1) st.trip = null
      }
      if (st.want !== undefined) {
        st.p += (st.want - st.p) * (1 - Math.exp(-dt / 38))
        if (Math.abs(st.want - st.p) < 0.0008) st.p = st.want
      }
      if (st.show) {
        const t = Math.max(0, Math.min(1, (now - st.show.at) / 1500))
        st.show.turn = 0.62 * Math.sin(Math.PI * t) ** 2
        if (t === 1) st.show = null
      }
      const speed = (Math.abs(st.p - before) / dt) * 1000
      st.speed += (speed - st.speed) * (1 - Math.exp(-dt / 120))
      if (st.speed < 0.01) st.speed = 0
      // the wash on the sky lags behind, so a quick trip past the full moon is one slow swell
      const lit = litPart(st.p)
      st.wash += (lit - st.wash) * (1 - Math.exp(-dt / 420))
      if (Math.abs(lit - st.wash) < 0.002) st.wash = lit
      place()
      draw()
      if (st.trip || st.show || st.speed || st.wash !== lit || (st.want !== undefined && st.want !== st.p)) run()
    }
    const run = () => {
      if (!frame && !gone) {
        if (!last || performance.now() - last > 100) last = performance.now()
        frame = requestAnimationFrame(tick)
      }
    }

    const show = (i) => {
      if (st.shown === i) return
      st.shown = i
      setActive(i)
    }

    const api = {
      get p() {
        return st.p
      },
      // send the ring to a phase; its text comes at once and the light follows
      go(i, quietly) {
        if (!filled.includes(i)) return
        st.want = undefined
        st.show = null
        show(i)
        if (calm() || quietly) {
          st.p = i
          st.trip = null
          st.speed = 0
          if (quietly || calm()) st.wash = litPart(i)
          place()
          draw()
        } else {
          st.trip = { from: st.p, to: i, at: performance.now(), for: 420 + 270 * Math.abs(i - st.p) }
        }
        run()
      },
      step(by) {
        const here = filled.indexOf(st.shown)
        const to = filled[Math.max(0, Math.min(filled.length - 1, here + by))]
        if (to !== undefined) api.go(to)
      },
      // under the hand
      drag(p) {
        st.trip = null
        st.show = null
        st.want = Math.max(0, Math.min(LAST, p))
        show(nearest(filled, st.want))
        run()
      },
      drop(push = 0) {
        const from = st.want === undefined ? st.p : st.want
        api.go(nearest(filled, from + Math.max(-1, Math.min(1, push))))
      },
      stepWidth: () => probe.current?.getBoundingClientRect().width || 1,
      // on a phone the ring stays and the band is pulled under it
      bandMoves: () => getComputedStyle(probe.current).getPropertyValue('--pulled').trim() === '1',
      side,
    }
    st.shown = start
    engine.current = api
    setLive(true)

    // the seven moons that hold still, and the eighth under the ring
    const paintRow = () => {
      if (!map) return
      const work = document.createElement('canvas')
      work.width = work.height = N
      const wctx = work.getContext('2d')
      const wimg = wctx.createImageData(N, N)
      const density = Math.min(3, window.devicePixelRatio || 1)
      still.current.forEach((c, i) => {
        if (!c) return
        const w = Math.min(N, Math.max(32, Math.round(c.clientWidth * density)))
        if (c.width === w && c.dataset.done) return
        c.width = c.height = w
        light(map, wimg, ink, angle(i), side, 0.3)
        wctx.putImageData(wimg, 0, 0)
        const out = c.getContext('2d')
        out.imageSmoothingQuality = 'high'
        out.drawImage(work, 0, 0, w, w)
        c.dataset.done = '1'
      })
    }

    let timer = 0
    const pause = () => new Promise((r) => (timer = setTimeout(r, 0)))
    if (ctx) {
      pause()
        .then(() => survey(pause, () => gone))
        .then((made) => {
          if (gone || !made) return
          map = made
          paintRow()
          draw()
          moonlight(wash.current)
          setReady(true)
          // on load the far limb of the new moon catches the light, then goes dark again
          if (opening && st.p === 0 && !st.trip && st.want === undefined && !calm()) {
            st.show = { at: performance.now() + 500, turn: 0 }
            timer = setTimeout(run, 500)
          }
        })
    }

    let later = 0
    const onResize = () => {
      clearTimeout(later)
      later = setTimeout(paintRow, 160)
    }
    window.addEventListener('resize', onResize)
    return () => {
      gone = true
      cancelAnimationFrame(frame)
      clearTimeout(timer)
      clearTimeout(later)
      window.removeEventListener('resize', onResize)
      still.current.forEach((c) => c && delete c.dataset.done)
      engine.current = null
    }
  }, [filled, start, colors, rtl, opening])

  const go = useCallback((i, quietly) => engine.current?.go(i, quietly), [])
  return { active, ready, live, used, setUsed, go, engine, band, disc, ghost, still, probe, wash }
}
