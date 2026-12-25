import { useCallback, useEffect, useLayoutEffect as useBrowserLayout, useMemo, useRef, useState } from 'react'
import { pen, stem } from './draw'
import { fontVars } from './fonts'
import { clamp, useGrowth } from './growth'
import { hang } from './model'
import Panel from './Panel'
import { Leaves, Rosette, plantStyles as p } from './plants'
import s from './nouveau.module.css'

const useLayoutEffect = typeof window === 'undefined' ? useEffect : useBrowserLayout
const HEX = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i
const COLORS = ['parchment', 'ink', 'sage', 'moss', 'gold', 'rose']

export default function ArtNouveau({ resume, settings }) {
  const { panels, rtl } = useMemo(() => hang(resume, settings), [resume, settings])
  const root = useRef(null)
  const [live, setLive] = useState(false) // the page is sent in full bloom; a live one starts from the root
  const [ready, setReady] = useState(false) // nothing is to be seen closing on arrival
  const [calm, setCalm] = useState(false)
  const still = calm || settings?.growth === 'still'
  const engine = useGrowth(still)

  useLayoutEffect(() => {
    const m = window.matchMedia('(prefers-reduced-motion: reduce)')
    const read = () => setCalm(m.matches)
    read()
    setLive(true)
    m.addEventListener('change', read)
    let b = 0
    const a = requestAnimationFrame(() => (b = requestAnimationFrame(() => setReady(true))))
    return () => {
      m.removeEventListener('change', read)
      cancelAnimationFrame(a)
      cancelAnimationFrame(b)
    }
  }, [])

  const colors = {}
  for (const k of COLORS) if (HEX.test(settings?.colors?.[k] || '')) colors[`--${k}`] = settings.colors[k]
  useEffect(() => {
    const before = document.body.style.background
    document.body.style.background = getComputedStyle(root.current).getPropertyValue('--parchment')
    return () => {
      document.body.style.background = before
    }
  }, [settings])

  return (
    <div ref={root} className={`${s.page} ${fontVars}`} dir={rtl ? 'rtl' : 'ltr'} style={colors} data-live={live ? '' : undefined} data-ready={ready ? '' : undefined}>
      <Leaves />
      <main className={s.hall}>
        {panels.map((x) => <Panel key={x.id} panel={x} live={live} engine={engine} still={still} />)}
      </main>
      {panels.length > 1 && <Progress panels={panels} live={live} engine={engine} still={still} />}
    </div>
  )
}

// A thin stem in the right margin with a bud for every panel. It climbs down the page with the visitor.
function Progress({ panels, live, engine, still }) {
  const nav = useRef(null)
  const line = useRef(null)
  const [here, setHere] = useState(0)
  const [reached, setReached] = useState(0)
  const n = panels.length
  const path = useMemo(() => {
    const pts = Array.from({ length: n * 14 + 1 }, (_, i) => [22 + 8 * Math.sin((i / 14) * Math.PI), (i / 14) * 100])
    return stem(pts, (u) => Math.min(1, 0.1 + u * 22) * (2.5 - 1.2 * u), 5)
  }, [n])

  useLayoutEffect(() => {
    if (!live) return
    let drawn = -1
    let cur = 0
    return engine.add((at) => {
      // where the reader's eye is, counted in panels
      const eye = at.here + at.vh * 0.45
      let f = 0
      let now = 0
      panels.forEach((x, i) => {
        const el = document.getElementById(x.id)
        const box = el.getBoundingClientRect()
        const top = box.top + at.here
        if (eye >= top) {
          now = i
          f = (i + clamp((eye - top) / box.height)) / n
        }
      })
      if (at.max > 4 && at.here >= at.max - 4) {
        now = n - 1
        f = 1
      }
      if (at.max <= 4) f = 1
      const to = 0.5 / n + f * (1 - 0.5 / n)
      cur = still ? to : cur + (to - cur) * (1 - Math.exp(-at.dt * 9))
      if (Math.abs(to - cur) < 0.002) cur = to
      if (cur !== drawn) {
        drawn = cur
        const d = pen(path, cur * path.total, 24)
        line.current.querySelectorAll('[data-line]').forEach((el) => el.setAttribute('d', d))
      }
      setHere(now)
      setReached((r) => Math.max(r, at.max <= 4 ? n - 1 : now))
      return cur !== to
    })
  }, [live, engine, panels, n, path, still])

  const go = useCallback(
    (e, id) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey) return
      const el = document.getElementById(id)
      if (!el) return
      e.preventDefault()
      window.history.replaceState(window.history.state, '', `#${id}`)
      el.focus({ preventScroll: true })
      el.scrollIntoView({ block: 'start', behavior: still ? 'auto' : 'smooth' })
    },
    [still]
  )

  return (
    <nav ref={nav} className={s.progress} aria-label="Panels" style={{ '--n': n }}>
      <svg ref={line} className={s.thread} viewBox={`0 0 44 ${n * 100}`} preserveAspectRatio="none" aria-hidden="true">
        <path className={s.track} d={pen(path)} />
        <path className={s.threadInk} data-line="" d={pen(path)} />
        <path className={s.threadMoss} data-line="" d={pen(path)} />
      </svg>
      <ul>
        {panels.map((x, i) => (
          <li key={x.id}>
            <a href={`#${x.id}`} aria-current={i === here ? 'true' : undefined} onClick={(e) => go(e, x.id)}>
              <svg viewBox="-40 -40 80 80" aria-hidden="true">
                <g className={`${p.moves} ${live && i > reached ? p.shut : ''}`}>
                  <Rosette />
                </g>
              </svg>
              <span><bdi>{x.spoken || x.title}</bdi></span>
            </a>
          </li>
        ))}
      </ul>
    </nav>
  )
}
