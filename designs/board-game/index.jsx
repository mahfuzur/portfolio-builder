import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Atkinson_Hyperlegible, Fredoka, Noto_Sans, Noto_Sans_Arabic, Noto_Sans_Hebrew } from 'next/font/google'
import { Peg, rugTile } from './art'
import Board from './Board'
import { Card, PlainPage } from './Card'
import Die from './Die'
import { Squares, Tray } from './Panels'
import { palette } from './colors'
import { buildModel } from './model'
import { layTrack } from './track'
import useCamera from './useCamera'
import s from './game.module.css'

const fredoka = Fredoka({ subsets: ['latin', 'latin-ext'], weight: 'variable', variable: '--bg-letters', adjustFontFallback: false })
const atkinson = Atkinson_Hyperlegible({ subsets: ['latin', 'latin-ext'], weight: ['400', '700'], variable: '--bg-text', adjustFontFallback: false })
const noto = Noto_Sans({ subsets: ['cyrillic', 'greek', 'devanagari', 'vietnamese'], weight: 'variable', variable: '--bg-noto', preload: false, adjustFontFallback: false })
const arabic = Noto_Sans_Arabic({ subsets: ['arabic'], weight: 'variable', variable: '--bg-arabic', preload: false, adjustFontFallback: false })
const hebrew = Noto_Sans_Hebrew({ subsets: ['hebrew'], weight: 'variable', variable: '--bg-hebrew', preload: false, adjustFontFallback: false })
const FONTS = [fredoka, atkinson, noto, arabic, hebrew].map((f) => f.variable).join(' ')

const WORDS = ['no steps', 'one', 'two', 'three', 'four', 'five', 'six']
const steps = (n) => `${WORDS[n]} ${n === 1 ? 'step' : 'steps'}`
const shuffled = (n) => {
  const a = Array.from({ length: n }, (_, i) => i)
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}
const useLayout = typeof window === 'undefined' ? useEffect : useLayoutEffect

export default function BoardGame({ resume, settings }) {
  const model = useMemo(() => buildModel(resume, settings), [resume, settings])
  const colors = useMemo(() => palette(settings?.colors), [settings])
  const [win, setWin] = useState(null) // the size of the window; null until the page runs

  useLayout(() => {
    const read = () => setWin({ w: window.innerWidth, h: window.innerHeight })
    read()
    window.addEventListener('resize', read)
    return () => window.removeEventListener('resize', read)
  }, [])

  useEffect(() => {
    const before = document.body.style.background
    document.body.style.background = win ? colors.vars['--rug'] : colors.vars['--cream']
    return () => {
      document.body.style.background = before
    }
  }, [colors, win])

  return (
    <div className={`${s.root} ${FONTS}`} style={colors.vars} dir={model.rtl ? 'rtl' : 'ltr'}>
      {win ? <Game model={model} colors={colors} win={win} unfold={settings?.unfold !== false} /> : <PlainPage model={model} />}
    </div>
  )
}

function Game({ model, colors, win, unfold }) {
  const { squares, deck } = model
  const last = squares.length - 1
  const format = win.w < 600 ? 'phone' : win.w / win.h < 1.05 ? 'tablet' : 'desktop'
  const low = win.h < 520
  const track = useMemo(() => layTrack(squares, format, model.rtl), [squares, format, model.rtl])
  const still = useMemo(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches, [])

  const keyboard = useMemo(() => window.matchMedia('(pointer: fine)').matches, [])

  const [opening, setOpening] = useState(unfold && !still)
  const [die, setDie] = useState({ face: 5, lit: 5 })
  const [kept, setKept] = useState(0)
  const [busy, setBusy] = useState(false)
  const [rolled, setRolled] = useState(false)
  const [at, setAt] = useState(0)
  const [card, setCard] = useState(null) // { i, stopped, chance }
  const [panel, setPanel] = useState('')
  const [seen, setSeen] = useState(() => new Set([0]))
  const [held, setHeld] = useState(() => new Set(squares[0].tools?.map((t) => t.id)))
  const [said, setSaid] = useState('')

  const stage = useRef(null)
  const plane = useRef(null)
  const rug = useRef(null)
  const token = useRef(null)
  const dieRef = useRef(null)
  const dieButton = useRef(null)
  const cardHead = useRef(null)
  const cameFrom = useRef(null)
  const listButton = useRef(null)
  const alive = useRef(true)
  const working = useRef(false)
  const pile = useRef([])

  // the part of the window the board is seen in: what the card, the list and the die leave free
  const sheet = format === 'phone' || (format === 'tablet' && !low)
  const dock = low ? 78 : format === 'phone' ? 116 : 134
  const free = useMemo(() => {
    const r = { l: 0, t: 0, r: win.w, b: win.h - dock }
    if (card && sheet) r.b = Math.max(150, Math.round(win.h * (format === 'phone' ? 0.36 : 0.46)))
    else if (card) (model.rtl ? (r.l = 460) : (r.r = win.w - 460))
    if (panel === 'list' && !sheet) (model.rtl ? (r.r = Math.max(r.l + 300, win.w - 372)) : (r.l = Math.min(372, r.r - 300)))
    return r
  }, [win, dock, card, sheet, format, panel, model.rtl])
  const near = format === 'phone' ? 0.78 : format === 'tablet' ? 0.92 : low ? 0.7 : 1

  const camera = useCamera({ stage, plane, rug, track, free, near, still })

  // where the peg stands on a square: to one side, so the lettering can be read
  const stand = useCallback(
    (i) => {
      const c = track.cells[i]
      const q = squares[i]
      if (q.type === 'start') return [c.x - 16, c.y + 34]
      if (q.type === 'home') return [c.x, c.y + 50]
      if (q.type === 'star') return [c.x + c.w / 2 - 34, c.y + c.h / 2 - 8]
      return [c.x, c.y + 36]
    },
    [track, squares]
  )
  const place = useCallback((x, y, up = 0, sx = 1, sy = 1) => {
    const el = token.current
    if (!el) return
    el.style.transform = `translate(${x}px, ${y}px)`
    el.children[0].style.transform = `scale(${1 - Math.min(0.45, up / 260)})`
    el.children[1].style.transform = `translateY(${-up}px) scale(${sx}, ${sy})`
  }, [])
  useLayoutEffect(() => {
    if (!working.current) place(...stand(at))
  }, [at, stand, place])

  useEffect(() => {
    alive.current = true
    return () => {
      alive.current = false
    }
  }, [])

  const run = (ms, fn) =>
    new Promise((done) => {
      const from = performance.now()
      const step = (now) => {
        if (!alive.current) return
        const t = Math.min(1, (now - from) / ms)
        fn(t)
        if (t < 1) requestAnimationFrame(step)
        else done()
      }
      requestAnimationFrame(step)
    })

  // one square forward: up, over, and a squash on landing
  const hop = async (from, to, ms = 270, high = 78) => {
    const [a, b] = [stand(from), stand(to)]
    await run(ms, (t) => {
      const e = t * t * (3 - 2 * t) * 0.6 + t * 0.4
      const up = 4 * t * (1 - t) * high
      const squash = t > 0.84 ? 1 - (t - 0.84) * 1.5 : 1 + Math.sin(t * Math.PI) * 0.07
      place(a[0] + (b[0] - a[0]) * e, a[1] + (b[1] - a[1]) * e, up, 2 - squash, squash)
    })
  }
  const settle = (i) => {
    const [x, y] = stand(i)
    return run(260, (t) => {
      const k = Math.sin(t * Math.PI * 2.5) * 0.16 * (1 - t)
      place(x, y, 0, 1 + k, 1 - k)
    })
  }

  const nextChance = () => {
    if (!pile.current.length) pile.current = shuffled(deck.length)
    return pile.current.pop()
  }

  const arrive = (i, left, rolledText) => {
    const q = squares[i]
    setSeen((x) => new Set(x).add(i))
    if (q.tools?.length) setHeld((x) => new Set([...x, ...q.tools.map((t) => t.id)]))
    const name = q.type === 'plain' ? 'a plain square' : q.type === 'chance' ? 'a chance square' : q.title
    const verb = q.type === 'star' || q.type === 'home' ? 'stopped at' : 'landed on'
    setSaid(`${rolledText}, ${verb} ${name}${left ? `, ${steps(left)} kept` : ''}.`)
    if (q.type !== 'plain') setCard({ i, stopped: left > 0, chance: q.type === 'chance' ? nextChance() : undefined })
  }

  const go = async () => {
    if (working.current || opening) return
    working.current = true
    setBusy(true)
    setCard(null)
    setPanel('')
    setRolled(true)

    if (at === last) {
      // home again: the peg goes back for another game
      setSeen(new Set([0]))
      setHeld(new Set(squares[0].tools?.map((t) => t.id)))
      setKept(0)
      setDie({ face: 5, lit: 5 })
      if (!still) await run(900, (t) => {
        const [a, b] = [stand(last), stand(0)]
        const e = t * t * (3 - 2 * t)
        const [x, y] = [a[0] + (b[0] - a[0]) * e, a[1] + (b[1] - a[1]) * e]
        place(x, y, Math.sin(t * Math.PI) * 220)
        camera.follow(x, y)
      })
      setAt(0)
      place(...stand(0))
      camera.whole()
      setSaid('Back at Start.')
      working.current = false
      return setBusy(false)
    }

    let left = kept
    let text = `Moved ${steps(kept)}`
    const here = stand(at)
    camera.follow(here[0], here[1])
    if (!left) {
      const n = 1 + Math.floor(Math.random() * 6)
      left = n
      text = `Rolled ${WORDS[n]}`
      setDie({ face: n, lit: n })
      if (!still) {
        const wide = win.w > 600
        const spot = { x: Math.min(win.w - 60, win.w / 2 + (wide ? 190 : 92)), y: (win.h - dock) / 2 + (wide ? 90 : 120), scale: rolled ? 1.4 : 1.8, drift: win.w * 0.24 }
        await dieRef.current.throwTo(n, spot, rolled ? 1050 : 1550, () => {
          camera.jolt(rolled ? 4 : 9)
          run(300, (t) => place(here[0], here[1], Math.sin(t * Math.PI) * (rolled ? 18 : 40)))
        })
      }
    }
    if (!alive.current) return
    setKept(0)
    let i = at
    while (left > 0 && i < last) {
      const to = i + 1
      const [x, y] = stand(to)
      camera.follow(x, y)
      if (!still) await hop(i, to)
      i = to
      left--
      setDie((d) => ({ ...d, lit: left }))
      const t = squares[i].type
      if (t === 'star' || t === 'home') break // the rule: nobody jumps a starred square
    }
    if (i === last) left = 0
    if (still) place(...stand(i))
    else await settle(i)
    if (!alive.current) return
    working.current = false
    setAt(i)
    setKept(left)
    setBusy(false)
    arrive(i, left, text)
  }

  const open = useCallback(
    (i, from) => {
      if (working.current) return
      const active = document.activeElement
      if (!cameFrom.current || !cardHead.current) cameFrom.current = from || (active === document.body ? null : active)
      const q = squares[i]
      setSeen((x) => new Set(x).add(i))
      setCard({ i, chance: q.type === 'chance' ? nextChance() : undefined })
      if (sheet) setPanel('')
      const c = track.cells[i]
      camera.follow(c.x, c.y)
      requestAnimationFrame(() => cardHead.current?.focus({ preventScroll: true }))
    },
    [squares, track, sheet, camera] // eslint-disable-line react-hooks/exhaustive-deps
  )
  const shut = () => {
    setCard(null)
    const back = cameFrom.current?.isConnected ? cameFrom.current : dieButton.current
    cameFrom.current = null
    back?.focus({ preventScroll: true })
  }
  const show = (which) => {
    if (sheet) setCard(null)
    setPanel((p) => (p === which ? '' : which))
  }
  const shutPanel = () => {
    setPanel('')
    listButton.current?.focus({ preventScroll: true })
  }

  const keys = useRef(null)
  keys.current = (e) => {
    if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return
    if (e.key === 'Escape') {
      if (card) shut()
      else if (panel) shutPanel()
      return
    }
    const on = e.target.closest?.('button, a, input, summary')
    if ((e.key === ' ' || e.key === 'Enter') && !on) {
      e.preventDefault()
      if (!e.repeat) go()
    }
    if (e.target.closest?.('[role="group"]')) return // the arrows scroll the card's own text
    const pan = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]
    if (pan) {
      e.preventDefault()
      camera.pan(pan[0] * 120, pan[1] * 120)
    }
    if (e.key === '+' || e.key === '=') camera.zoom(1.25)
    if (e.key === '-') camera.zoom(0.8)
    if (e.key === '0') camera.whole()
  }
  useEffect(() => {
    const down = (e) => keys.current(e)
    window.addEventListener('keydown', down)
    return () => window.removeEventListener('keydown', down)
  }, [])

  const tile = useMemo(() => rugTile(colors.raw), [colors])
  const pressText = at === last ? 'Play again' : kept ? 'Go on' : 'Roll'
  const hint = busy ? '' : at === last ? 'You are home' : kept ? `${kept} ${kept === 1 ? 'step' : 'steps'} kept` : !rolled && format === 'desktop' && keyboard ? 'or press Space' : ''
  const face = (copy) => <Board model={model} track={track} format={format} onSquare={open} copy={copy} />

  return (
    <main className={s.game} data-format={format} data-low={low || undefined} data-sheet={sheet || undefined}>
      <p className={s.sr} role="status">
        {said}
      </p>
      <div ref={rug} className={s.rug} style={{ backgroundImage: tile }} aria-hidden="true" />

      <div className={s.dock}>
        <Tray model={model} held={held} inline={format === 'desktop' && !low && win.w >= 1080} open={panel === 'tray'} onToggle={() => show('tray')} />
        <div className={s.dieSpot}>
          <button ref={dieButton} type="button" className={s.die} onClick={go} aria-disabled={busy || opening}>
            <Die ref={dieRef} face={die.face} lit={die.lit} />
            <span className={s.press}>
              {pressText}
              {hint && (
                <small>
                  <bdi>{hint}</bdi>
                </small>
              )}
            </span>
          </button>
        </div>
        <div className={s.tools}>
          <button ref={listButton} type="button" aria-expanded={panel === 'list'} onClick={() => show('list')}>
            <svg viewBox="0 0 28 28" aria-hidden="true">
              <path d="M4 5h5v5H4ZM4 17h5v5H4ZM13 7.500h11M13 19.500h11" />
            </svg>
            Squares
          </button>
          <button type="button" onClick={() => (camera.isWhole() ? camera.follow(...stand(at)) : camera.whole())}>
            <svg viewBox="0 0 28 28" aria-hidden="true">
              <path d="M4 10V4h6M18 4h6v6M24 18v6h-6M10 24H4v-6M10 10h8v8h-8Z" />
            </svg>
            {format === 'desktop' && win.w >= 1000 ? 'Whole board' : 'Board'}
          </button>
        </div>
      </div>

      {panel === 'list' && <Squares model={model} at={at} seen={seen} current={card?.i} onOpen={open} onClose={shutPanel} />}
      {card && (
        <Card
          key={`${card.i}-${card.chance}`}
          q={squares[card.i]}
          model={model}
          chance={deck[card.chance]}
          kept={kept}
          stopped={card.stopped}
          sheet={sheet}
          refHead={cardHead}
          onOpen={open}
          onClose={shut}
          onAnother={() => setCard({ ...card, stopped: false, chance: nextChance() })}
        />
      )}

      <div ref={stage} className={s.stage} onScroll={(e) => e.currentTarget.scrollTo(0, 0)}>
        <div ref={plane} className={`${s.plane} ${opening ? s.opening : ''}`} style={{ width: track.W, height: track.H }}>
          <div className={s.whole}>{face(false)}</div>
          {opening && (
            <div className={s.flap} aria-hidden="true" onAnimationEnd={(e) => e.target === e.currentTarget && setOpening(false)}>
              <div className={s.flapFront}>
                <div style={{ left: -track.W / 2 }}>{face(true)}</div>
              </div>
              <div className={s.flapBack} />
            </div>
          )}
          <div ref={token} className={`${s.token} ${opening ? s.waiting : ''}`} aria-hidden="true">
            <i />
            <span>
              <Peg />
            </span>
          </div>
        </div>
      </div>
    </main>
  )
}
