import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { fontVars } from './fonts'
import Knob from './Knob'
import Listings from './Listings'
import { buildModel } from './model'
import { createSound } from './sound'
import Tube from './Tube'
import s from './tv.module.css'

const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i
const COLORS = ['case', 'dark', 'white', 'yellow', 'teal', 'red', 'wall', 'floor']
const SNOW = 250 // a quarter of a second of snow
const ROLL = 300
const REST = 700 // and never two bursts closer than this
const NO_SCRIPTS = `.${s.printout}{height:auto!important;visibility:visible!important}.${s.tips},.${s.handle}{display:none!important}.${s.page}{visibility:visible!important}.${s.listings}{transform:none!important}.${s.keys},.${s.knob}{pointer-events:none}`

// The grain of the veneer: long lines that drift and close round a knot or two. Always the same tree.
function Grain() {
  const out = []
  for (let i = 0; i < 34; i++) {
    const y = 8 + i * 17.5
    let d = ''
    for (let x = 0; x <= 1000; x += 50) {
      const knot = (kx, ky, r) => {
        const near = Math.exp(-((x - kx) ** 2) / 26000)
        return near * (y < ky ? -1 : 1) * r * Math.exp(-Math.abs(y - ky) / 90)
      }
      const at = y + Math.sin(x / 190 + i * 0.16) * 7 + Math.sin(x / 71 + i * 0.7) * 1.6 + knot(210, 545, 34) + knot(690, 32, 30) + knot(930, 330, 26)
      d += `${x ? 'L' : 'M'}${x} ${Math.round(at * 10) / 10}`
    }
    out.push(<path key={i} d={d} strokeWidth={i % 5 === 0 ? 3.4 : i % 3 === 0 ? 2.2 : 1.2} />)
  }
  return (
    <svg className={s.grain} viewBox="0 0 1000 600" preserveAspectRatio="none" aria-hidden="true">
      {out}
    </svg>
  )
}

export default function TvChannels({ resume, settings }) {
  const m = useMemo(() => buildModel(resume, settings), [resume, settings])
  const total = m.channels.length
  const [on, setOn] = useState({ at: 0, card: 0 })
  const [phase, setPhase] = useState('') // '', 'snow', 'roll'
  const [stepped, setStepped] = useState(false)
  const [live, setLive] = useState(false)
  const [open, setOpen] = useState(false)
  const [loud, setLoud] = useState(false)
  const root = useRef(null)
  const handle = useRef(null)
  const first = useRef(null)
  const now = useRef(on)
  const lastBurst = useRef(-1e9)
  const timers = useRef([])
  const sound = useRef(null)

  const show = useCallback((next) => {
    now.current = next
    setOn(next)
    setStepped(true)
  }, [])

  const tune = useCallback(
    (i) => {
      if (i === now.current.at || i < 0 || i >= total) return
      show({ at: i, card: 0 })
      sound.current?.channel()
      window.history.replaceState(window.history.state, '', `#channel-${i + 1}`)
      timers.current.forEach(clearTimeout)
      timers.current = []
      const t = performance.now()
      const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      // turned quickly, the set cuts from picture to picture and the snow does not flash again and again
      if (still || t - lastBurst.current < REST) return setPhase('')
      lastBurst.current = t
      setPhase('snow')
      timers.current = [setTimeout(() => setPhase('roll'), SNOW), setTimeout(() => setPhase(''), SNOW + ROLL + 40)]
    },
    [show, total]
  )
  const step = useCallback(
    (by, stop) => {
      const i = now.current.at + by
      if (stop && (i < 0 || i >= total)) return
      tune((i + total) % total)
    },
    [tune, total]
  )
  // the next card, and after the last one the next channel
  const turn = useCallback(
    (by) => {
      const { at, card } = now.current
      const next = card + by
      if (next >= 0 && next < m.channels[at].cards.length) {
        show({ at, card: next })
        sound.current?.key()
      } else if (by > 0 && total > 1) step(1)
      else if (by > 0) show({ at, card: 0 })
    },
    [m, show, step, total]
  )

  useEffect(() => {
    setLive(true)
    const read = () => {
      const n = Number(window.location.hash.match(/^#channel-(\d+)$/)?.[1])
      if (n >= 1 && n <= total && n - 1 !== now.current.at) show({ at: n - 1, card: 0 })
    }
    read()
    window.addEventListener('hashchange', read)
    return () => {
      window.removeEventListener('hashchange', read)
      timers.current.forEach(clearTimeout)
    }
  }, [show, total])

  useEffect(() => {
    let typed = ''
    let wait = 0
    const key = (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey || e.defaultPrevented) return
      const el = e.target instanceof Element ? e.target : document.body
      if (e.key === 'Escape' && open) {
        setOpen(false)
        handle.current?.focus()
        return
      }
      if (open || el.closest('input, textarea, select, [role="region"]')) return
      const onKnob = el.closest('[role="slider"]')
      if (e.key === 'ArrowUp') step(1, true)
      else if (e.key === 'ArrowDown') step(-1, true)
      else if (e.key === 'ArrowRight') onKnob ? step(1, true) : turn(1)
      else if (e.key === 'ArrowLeft') onKnob ? step(-1, true) : turn(-1)
      else if (onKnob && e.key === 'Home') tune(0)
      else if (onKnob && e.key === 'End') tune(total - 1)
      else if (e.key === ' ' && !el.closest('button, a')) {
        if (!e.repeat) turn(1)
      } else if (/^\d$/.test(e.key)) {
        // past nine channels a 1 waits a moment, in case 10, 11 or 12 is meant
        clearTimeout(wait)
        const n = Number(typed + e.key)
        typed = ''
        if (n * 10 <= total && n > 0) {
          typed = String(n)
          wait = setTimeout(() => {
            typed = ''
            tune(n - 1)
          }, 700)
        } else if (n > 0 && n <= total) tune(n - 1)
      } else return
      e.preventDefault()
    }
    window.addEventListener('keydown', key)
    return () => {
      clearTimeout(wait)
      window.removeEventListener('keydown', key)
    }
  }, [open, step, total, tune, turn])

  // the listings are a sheet only on small screens; on a larger one there is nothing to slide up
  useEffect(() => {
    if (!open) return
    first.current?.focus({ preventScroll: true })
    const roomy = window.matchMedia('(min-width: 1000px), (min-width: 600px) and (max-aspect-ratio: 1/1)')
    const shut = () => roomy.matches && setOpen(false)
    roomy.addEventListener('change', shut)
    return () => roomy.removeEventListener('change', shut)
  }, [open])

  useEffect(() => {
    if (!loud) return
    sound.current = createSound()
    sound.current?.channel()
    return () => {
      sound.current?.close()
      sound.current = null
    }
  }, [loud])

  const style = {}
  for (const k of COLORS) if (HEX.test(settings?.colors?.[k] || '')) style[`--${k}`] = settings.colors[k]

  // the page behind the room takes the wall's colour
  const wall = style['--wall']
  useEffect(() => {
    const before = document.body.style.background
    document.body.style.background = getComputedStyle(root.current).backgroundColor
    return () => {
      document.body.style.background = before
    }
  }, [wall])

  const c = m.channels[on.at]
  const maker = typeof settings?.maker === 'string' ? settings.maker.trim().slice(0, 18) : 'Marrowby'
  const last = on.card === c.cards.length - 1
  return (
    <div ref={root} className={`${s.room} ${fontVars}`} style={style} data-live={live ? '' : undefined} data-open={open ? '' : undefined}>
      <noscript>
        <style>{NO_SCRIPTS}</style>
      </noscript>
      <svg className={s.defs} aria-hidden="true">
        <filter id="tv-soft" x="0" y="0" width="1" height="1">
          <feGaussianBlur stdDeviation="1.500" />
        </filter>
      </svg>
      <div className={s.floor} aria-hidden="true" />
      <main className={s.set} inert={open}>
        <svg className={s.aerial} viewBox="0 0 300 120" aria-hidden="true">
          <path d="M146 112L40 12M154 112L272 22" />
          <circle cx="40" cy="12" r="5" />
          <circle cx="272" cy="22" r="5" />
          <path className={s.puck} d="M108 120Q108 98 150 98Q192 98 192 120Z" />
        </svg>
        <svg className={s.legs} viewBox="0 0 880 110" preserveAspectRatio="none" aria-hidden="true">
          <path className={s.legBack} d="M190 0H222L206 78H196ZM658 0H690L684 78H674Z" />
          <path className={s.legFront} d="M70 0H112L62 98H46ZM768 0H810L834 98H818Z" />
          <path className={s.ferrule} d="M50.500 84H69L62 98H46ZM811 84H830L834 98H818Z" />
          <path className={s.rail} d="M60 0H820V10H60Z" />
        </svg>
        <div className={s.cabinet}>
          <Grain />
          <div className={s.front}>
            <div className={s.well}>
              <Tube m={m} at={on.at} card={on.card} phase={phase} stepped={stepped} next={() => turn(1)} />
            </div>
            <div className={s.panel}>
              <div className={s.grille} aria-hidden="true">
                {Array.from({ length: 9 }, (_, i) => (
                  <i key={i} />
                ))}
              </div>
              {maker && (
                <p className={s.maker} aria-hidden="true">
                  {maker}
                </p>
              )}
              <p className={s.now} aria-hidden="true">
                <b>{c.title}</b>
                <span>{c.part ? `${c.plain}, ${c.part.toLowerCase()}` : c.plain}</span>
              </p>
              <div className={s.keys}>
                <button type="button" onClick={() => turn(-1)} disabled={live && on.card === 0} aria-label="Card before">
                  <span className={s.keycap}>
                    <svg viewBox="0 0 20 20" aria-hidden="true">
                      <path d="M13 3L5 10L13 17Z" />
                    </svg>
                  </span>
                  <span>Back</span>
                </button>
                <button type="button" onClick={() => turn(1)} disabled={live && total === 1 && c.cards.length === 1} aria-label={last && total > 1 ? 'Next channel' : 'Next card'}>
                  <span className={s.keycap}>
                    <svg viewBox="0 0 20 20" aria-hidden="true">
                      <path d="M7 3L15 10L7 17Z" />
                    </svg>
                  </span>
                  <span>Next</span>
                </button>
                <button type="button" onClick={() => setLoud(!loud)} aria-pressed={loud}>
                  <span className={s.keycap}>
                    <i className={s.lamp} />
                  </span>
                  <span>Sound</span>
                </button>
              </div>
              <Knob channels={m.channels} at={on.at} tune={tune} step={step} />
            </div>
          </div>
        </div>
      </main>
      <div className={s.scrim} onClick={() => setOpen(false)} />
      <Listings m={m} at={on.at} tune={tune} live={live} open={open} setOpen={setOpen} handle={handle} first={first} />
    </div>
  )
}
