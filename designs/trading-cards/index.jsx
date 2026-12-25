import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { place } from '../../lib/format'
import { Card, Flat } from './Card'
import Pack, { Lights } from './Pack'
import { outline } from './emblem'
import { fonts } from './fonts'
import { buildSet, measure } from './set'
import s from './trading-cards.module.css'

const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i
const COLORS = ['table', 'stock', 'ink', 'role', 'work', 'skill', 'study', 'pack']
const PAGE = 9 // pockets on a binder page
const WORDS = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine']
const word = (n) => WORDS[n] || String(n)

const still = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches
const useBeforePaint = typeof window === 'undefined' ? useEffect : useLayoutEffect
const middle = (r) => ({ x: r.left + r.width / 2, y: r.top + r.height / 2 })
const clamp = (n, a, b) => Math.min(Math.max(n, a), Math.max(a, b))

function shuffled(list) {
  const out = [...list]
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}

// `seq` is the order of the whole set: the first `n` are out of the pack,
// and of those the last `size` lie on the table. The rest are in the binder.
const FRESH = { phase: 'sealed', seq: [], n: 0, size: 0, mixed: false, sort: '', page: 0, up: null, pose: null }

const MARK = { study: [4, 0.35], role: [3, 0.3], work: [6, 0.22], skill: [5, 0.28], title: [8, 0.2], contact: [7, 0.25] }

export default function TradingCards({ resume, settings }) {
  const set = useMemo(() => buildSet(resume, settings), [resume, settings])
  const { cards, total } = set
  const byId = useMemo(() => new Map(cards.map((c) => [c.id, c])), [cards])
  const story = useMemo(() => cards.map((c) => c.id), [cards])
  const perDeal = Number.isInteger(settings?.perDeal) && settings.perDeal > 0 && settings.perDeal < 10 ? settings.perDeal : 5

  const [live, setLive] = useState(false) // a plain list until scripts run
  const [width, setWidth] = useState('desktop')
  const [now, setNow] = useState('')
  const [said, setSaid] = useState('')
  const [st, setSt] = useState(FRESH)
  const scale = useMemo(() => measure(cards, now), [cards, now])

  const root = useRef(null)
  const pack = useRef(null)
  const spot = useRef(null)
  const moves = useRef(null) // where everything was just before a change
  const lifts = useRef([]) // cards on their way up to be read, or back down
  const tear = useRef({ p: 0, frame: 0, from: null, busy: false })
  const swipe = useRef(null)
  const quiet = useRef(0) // no tilting while a card turns
  const latest = useRef(st)
  latest.current = st

  const colors = {}
  for (const k of COLORS) if (HEX.test(settings?.colors?.[k])) colors[`--${k}`] = settings.colors[k]
  const table = colors['--table'] || '#18203a'

  useEffect(() => {
    const was = document.body.style.background
    document.body.style.background = table
    return () => {
      document.body.style.background = was
    }
  }, [table])

  const one = width === 'phone'
  const per = one ? 1 : perDeal

  useBeforePaint(() => {
    const phone = window.matchMedia('(max-width: 599px)')
    const tablet = window.matchMedia('(max-width: 1079px)')
    const read = () => setWidth(phone.matches ? 'phone' : tablet.matches ? 'tablet' : 'desktop')
    read()
    const d = new Date()
    setNow(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`)
    const k = Math.min(phone.matches ? 1 : perDeal, story.length)
    setSt(settings?.start === 'dealt' ? { ...FRESH, phase: 'open', seq: story, n: k, size: k } : { ...FRESH, seq: story })
    setLive(true)
    phone.addEventListener('change', read)
    tablet.addEventListener('change', read)
    return () => {
      phone.removeEventListener('change', read)
      tablet.removeEventListener('change', read)
    }
  }, [story, perDeal, settings?.start])

  // ── moving things ───────────────────────────────────────────────────────────
  // Note where every card and the pack are, then change the state. The effect below
  // brings each card from its old place, or out of the pack, to its new one.
  const act = useCallback((change, extra) => {
    const prev = new Map()
    root.current.querySelectorAll('[data-card]').forEach((el) => prev.set(el.dataset.card, el.querySelector('[data-flight]').getBoundingClientRect()))
    moves.current = { prev, pack: pack.current.getBoundingClientRect(), ...extra }
    quiet.current = performance.now() + 700
    setSt((x) => ({ ...x, up: null, pose: null, ...change(x) }))
  }, [])

  // Lift one card to read it, or none; whichever was up goes back.
  // A lifted card is laid out again at its reading size, so its words stay sharp.
  const lift = useCallback((id, pose = null) => {
    quiet.current = performance.now() + 450
    const x = latest.current
    lifts.current = [...new Set([x.up, id])].filter(Boolean).map((k) => {
      const el = root.current.querySelector(`[data-card="${k}"] [data-flight]`)
      return [el, el?.getBoundingClientRect()]
    })
    setSt((y) => ({ ...y, up: id, pose }))
  }, [])

  useBeforePaint(() => {
    const m = moves.current
    const l = lifts.current
    moves.current = null
    lifts.current = []
    if (still()) return
    const ease = 'cubic-bezier(.22,.72,.2,1)'
    for (const [el, was] of l) {
      if (!el?.isConnected) continue
      el.getAnimations().forEach((a) => a.cancel())
      const box = el.getBoundingClientRect()
      const a = middle(was)
      const b = middle(box)
      el.animate([{ transform: `translate(${a.x - b.x}px, ${a.y - b.y}px) scale(${was.width / box.width})` }, { transform: 'none' }], { duration: 400, easing: ease })
    }
    if (!m) return

    const box = pack.current.getBoundingClientRect()
    if (Math.abs(box.top - m.pack.top) > 2 || Math.abs(box.width - m.pack.width) > 2) {
      const a = middle(m.pack)
      const b = middle(box)
      pack.current.animate([{ transform: `translate(${a.x - b.x}px, ${a.y - b.y}px) scale(${m.pack.width / box.width})` }, { transform: 'none' }], { duration: m.opening ? 760 : 520, easing: 'cubic-bezier(.5,.05,.2,1)' })
    }

    const fresh = []
    let filed = 0
    root.current.querySelectorAll('[data-card]').forEach((el) => {
      const was = m.prev.get(el.dataset.card)
      const flight = el.querySelector('[data-flight]')
      const r = el.getBoundingClientRect()
      if (!was) {
        if (el.dataset.where === 'table') fresh.push([el, flight, r])
        else flight.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 240 })
        return
      }
      const a = middle(was)
      const b = middle(r)
      if (Math.abs(a.x - b.x) + Math.abs(a.y - b.y) < 2 && Math.abs(was.width - r.width) < 2) return
      el.style.zIndex = 30
      const go = flight.animate([{ transform: `translate(${a.x - b.x}px, ${a.y - b.y}px) scale(${was.width / r.width})` }, { transform: 'none' }], { duration: 460, delay: Math.min(filed++ * 34, 300), easing: ease, fill: 'backwards' })
      go.onfinish = go.oncancel = () => (el.style.zIndex = '')
    })

    const gap = Math.min(125, 1100 / Math.max(1, fresh.length))
    fresh.forEach(([el, flight, r], i) => {
      const first = m.opening && i === 0
      const from = first || !m.opening ? m.pack : box
      const c = middle(r)
      const mouth = { x: from.left + from.width / 2, y: from.top + (from.width / r.width) * r.height * 0.5 + from.height * 0.18 }
      const small = (from.width * 0.84) / r.width
      const duration = first ? 1050 : 720
      const delay = first ? 60 : (m.opening ? 520 : filed ? 160 : 0) + i * gap
      if (first) el.style.zIndex = 40
      const x = mouth.x - c.x
      const y = mouth.y - c.y
      const go = flight.animate(
        [
          { transform: `translate(${x}px, ${y}px) scale(${small})`, easing: 'cubic-bezier(.3,0,.5,1)' },
          { transform: `translate(${x * 0.86}px, ${y - from.height * (first ? 0.34 : 0.42)}px) scale(${(small + 1) / 2})`, offset: 0.34, easing: ease },
          { transform: 'none' },
        ],
        { duration, delay, fill: 'backwards' }
      )
      go.onfinish = go.oncancel = () => (el.style.zIndex = '')
      // the pack is still on its way: nothing may show where it will lie
      if (m.opening && !first) flight.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 40, delay, fill: 'backwards' })
      // one full turn about its own upright axis
      flight.querySelector('[data-turn]').animate(
        [
          { transform: 'perspective(900px) rotateZ(0deg) rotateX(0deg) rotateY(-360deg)', '--tc-turn': '-336deg' },
          { transform: `perspective(900px) rotateZ(${byId.get(el.dataset.card).lean}deg) rotateX(0deg) rotateY(0deg)`, '--tc-turn': '24deg' },
        ],
        { duration: duration * 0.92, delay: delay + duration * 0.08, easing: 'cubic-bezier(.35,.3,.25,1)', fill: 'backwards' }
      )
    })
  }, [st, width])

  // which page of the binder a card's pocket is on
  const sorted = useCallback((sort) => (sort ? [...story.filter((id) => byId.get(id).kind === sort), ...story.filter((id) => byId.get(id).kind !== sort)] : story), [story, byId])
  const pageOf = useCallback((id, sort) => Math.max(0, Math.floor(sorted(sort).indexOf(id) / PAGE)), [sorted])

  const deal = useCallback(
    (all, extra) => {
      const x = latest.current
      const k = all ? total - x.n : Math.min(per, total - x.n)
      if (!all && k < 1) return
      const next = all ? x.seq : x.seq.slice(x.n, x.n + k)
      setSaid(`${all ? 'Every card is on the table.' : `Dealt ${next.map((id) => `${byId.get(id).label}: ${byId.get(id).title}`).join('. ')}.`}`)
      act((y) => ({ phase: 'open', n: y.n + k, size: all ? total : k, page: !all && y.size ? pageOf(y.seq[y.n - y.size], y.sort) : y.page }), extra)
    },
    [act, byId, pageOf, per, total]
  )
  const file = useCallback(() => {
    setSaid('Every card on the table is now in the binder.')
    act((y) => ({ size: 0, page: y.size ? pageOf(y.seq[y.n - y.size], y.sort) : y.page }))
  }, [act, pageOf])
  const back = useCallback(() => {
    const x = latest.current
    if (x.n - x.size < 1) return
    act((y) => ({ n: y.n - y.size, size: 1 }))
  }, [act])
  const again = useCallback(() => {
    setSaid('All the cards went back in the pack, and the first are dealt.')
    act(() => ({ seq: story, mixed: false, n: Math.min(per, total), size: Math.min(per, total), page: 0, sort: '' }))
  }, [act, per, story, total])
  const mix = () => {
    const mixed = !st.mixed
    const rest = st.seq.slice(st.n)
    setSt({ ...st, mixed, seq: [...st.seq.slice(0, st.n), ...(mixed ? shuffled(rest) : story.filter((id) => rest.includes(id)))] })
    setSaid(mixed ? 'The pack is shuffled.' : 'The pack is back in story order.')
    if (!still()) pack.current.animate([0, -9, 8, -6, 4, 0].map((x) => ({ transform: `translateX(${x}px) rotate(${x / 4}deg)` })), { duration: 420 })
  }

  // ── tearing the pack ────────────────────────────────────────────────────────
  const setTear = (p) => {
    tear.current.p = p
    pack.current?.style.setProperty('--tear', p)
  }
  const ripTo = useCallback((goal, done) => {
    cancelAnimationFrame(tear.current.frame)
    const from = tear.current.p
    const time = 520 * Math.abs(goal - from)
    const start = performance.now()
    const step = (t) => {
      const q = time ? Math.min(1, Math.max(0, (t - start) / time)) : 1
      setTear(from + (goal - from) * (1 - (1 - q) ** 2))
      if (q < 1) tear.current.frame = requestAnimationFrame(step)
      else done?.()
    }
    tear.current.frame = requestAnimationFrame(step)
  }, [])
  const open = useCallback(
    (all) => {
      if (tear.current.busy || latest.current.phase !== 'sealed') return
      tear.current.busy = true
      const done = () => {
        window.scrollTo(0, 0)
        deal(all, { opening: true })
      }
      if (still()) done()
      else ripTo(1, done)
    },
    [deal, ripTo]
  )
  useEffect(() => {
    const t = tear.current
    return () => cancelAnimationFrame(t.frame)
  }, [])

  const primary = useCallback(() => {
    const x = latest.current
    if (x.phase === 'sealed') open()
    else if (x.n < total) deal()
    else if (x.size) file()
    else again()
  }, [again, deal, file, open, total])

  const onPack = {
    onPointerDown: (e) => {
      if (st.phase !== 'sealed' || e.button || tear.current.busy) return
      e.currentTarget.setPointerCapture(e.pointerId)
      tear.current.from = e.clientX
      tear.current.moved = false
    },
    onPointerMove: (e) => {
      const t = tear.current
      const r = pack.current.getBoundingClientRect()
      if (e.pointerType === 'mouse' && !still()) {
        spot.current.style.setProperty('--sx', ((e.clientX - r.left) / r.width - 0.5) * 2)
        spot.current.style.setProperty('--sy', ((e.clientY - r.top) / r.height - 0.5) * 2)
      }
      if (t.from === null || t.busy) return
      const d = (e.clientX - t.from) * (set.rtl ? -1 : 1)
      if (Math.abs(d) > 6) t.moved = true
      if (t.moved) setTear(clamp(d / (r.width * 0.8), 0, 1))
    },
    onPointerUp: () => {
      const t = tear.current
      if (t.from === null) return
      t.from = null
      if (t.moved && t.p < 0.45) ripTo(0)
      else open()
    },
    onPointerCancel: () => {
      tear.current.from = null
      if (!tear.current.busy && st.phase === 'sealed') ripTo(0)
    },
    onClick: () => st.phase === 'open' && primary(),
  }

  // ── turning a card over ─────────────────────────────────────────────────────
  const turn = useCallback(
    (id) => {
      if (swipe.current?.swallow) return
      if (latest.current.up === id) return lift(null)
      const el = root.current.querySelector(`[data-card="${id}"]`)
      if (!el) return
      const r = el.getBoundingClientRect()
      const W = document.documentElement.clientWidth
      const H = window.innerHeight
      let w = Math.min(372, W - 24, (H - 24) / 1.4)
      if (Math.abs(w / r.width - 1) < 0.12 && r.width < W - 20) w = r.width
      const c = middle(r)
      const x = clamp(c.x - w / 2, 12, W - w - 12) - r.left
      const y = clamp(c.y - w * 0.7, 12, H - w * 1.4 - 12) - r.top
      lift(id, { '--x': `${x.toFixed(1)}px`, '--y': `${y.toFixed(1)}px`, '--w': `${w.toFixed(1)}px` })
    },
    [lift]
  )
  // a new card starts at its first line, and shows when there is more below
  useBeforePaint(() => {
    const text = st.up && root.current.querySelector('[data-turned] [data-story]')
    if (!text) return
    text.scrollTop = 0
    text.closest('[data-card]').toggleAttribute('data-long', text.scrollHeight > text.clientHeight + 2)
  }, [st.up])

  const mark = useCallback((n) => {
    root.current.style.setProperty('--marked', n ? 1 : 0)
    if (n) root.current.style.setProperty('--mark', n / Math.max(1, longest.current))
  }, [])
  const longest = useRef(1)
  longest.current = scale.longest

  useEffect(() => {
    if (!live) return
    const away = (e) => {
      if (latest.current.up && !e.target.closest?.('[data-turned]')) lift(null)
    }
    const keys = (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey || e.target.closest?.('input, textarea, select')) return
      const x = latest.current
      if (e.key === 'Escape' && x.up) return away({ target: document.body })
      if (e.key === 'd' || e.key === 'D') {
        e.preventDefault()
        if (!e.repeat) primary()
        return
      }
      const side = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]
      if (!side || x.phase !== 'open') return
      const here = document.activeElement?.closest?.('[data-card]')
      if (x.up && side[1]) {
        const text = root.current.querySelector('[data-turned] [data-story]')
        if (!text) return
        e.preventDefault()
        return text.scrollBy({ top: side[1] * 90, behavior: still() ? 'auto' : 'smooth' })
      }
      const all = [...root.current.querySelectorAll('[data-card]')]
      if (!all.length || (!here && document.activeElement !== document.body && document.activeElement)) return
      e.preventDefault()
      let to = all[0]
      if (here) {
        const a = middle(here.getBoundingClientRect())
        let best = Infinity
        to = null
        for (const el of all) {
          if (el === here) continue
          const b = middle(el.getBoundingClientRect())
          const along = (b.x - a.x) * side[0] + (b.y - a.y) * side[1]
          const across = Math.abs((b.x - a.x) * side[1]) + Math.abs((b.y - a.y) * side[0])
          if (along < 8 || (side[0] && across > here.offsetHeight * 0.6)) continue
          const far = along + across * 2.2
          if (far < best) [best, to] = [far, el]
        }
        // past the end of a row: on to the next card, or the one before
        if (!to && side[0]) to = all[all.indexOf(here) + side[0] * (set.rtl ? -1 : 1)]
      }
      if (!to) return
      to.querySelector('[data-turner]').focus()
      if (x.up) turn(to.dataset.card)
    }
    // a lifted card was placed for the old window, so it goes back when the window changes width
    let wide = window.innerWidth
    const resize = () => {
      if (window.innerWidth === wide) return
      wide = window.innerWidth
      if (latest.current.up) lift(null)
    }
    window.addEventListener('resize', resize)
    document.addEventListener('pointerdown', away)
    window.addEventListener('keydown', keys)
    return () => {
      window.removeEventListener('resize', resize)
      document.removeEventListener('pointerdown', away)
      window.removeEventListener('keydown', keys)
    }
  }, [lift, live, primary, set.rtl, turn])

  // a card leans towards the pointer, and its foil turns with it
  const tilt = (e) => {
    const el = e.pointerType === 'mouse' && e.target.closest?.('[data-card]')
    if (!el || el.dataset.turned || performance.now() < quiet.current || still()) return
    const r = el.getBoundingClientRect()
    el.dataset.tilt = ''
    el.style.setProperty('--ry', `${(((e.clientX - r.left) / r.width - 0.5) * 22).toFixed(1)}deg`)
    el.style.setProperty('--rx', `${((0.5 - (e.clientY - r.top) / r.height) * 16).toFixed(1)}deg`)
  }
  const level = (e) => {
    const el = e.target.closest?.('[data-card]')
    if (!el || el.contains(e.relatedTarget)) return
    delete el.dataset.tilt
    el.style.setProperty('--ry', '0deg')
    el.style.setProperty('--rx', '0deg')
  }

  // on a phone a swipe brings the next card, or takes the last one back
  const single = one && st.size === 1
  const onRow = single && {
    onPointerDown: (e) => {
      if (st.up || e.button) return
      swipe.current = { x: e.clientX, y: e.clientY, d: 0 }
    },
    onPointerMove: (e) => {
      const w = swipe.current
      if (!w || w.x === undefined) return
      w.d = e.clientX - w.x
      if (Math.abs(w.d) > 8) {
        w.swallow = true
        e.currentTarget.querySelector('[data-flight]').style.transform = `translateX(${w.d}px) rotate(${w.d / 28}deg)`
      }
    },
    onPointerUp: (e) => endSwipe(e.currentTarget),
    onPointerLeave: (e) => endSwipe(e.currentTarget),
    onPointerCancel: (e) => endSwipe(e.currentTarget, true),
  }
  const endSwipe = (row, stop) => {
    const w = swipe.current
    if (!w || w.x === undefined) return
    const flight = row.querySelector('[data-flight]')
    const d = w.d * (set.rtl ? -1 : 1)
    if (!stop && d < -56) primary()
    else if (!stop && d > 56) back()
    if (flight) flight.style.transform = ''
    swipe.current = { swallow: w.swallow }
    setTimeout(() => (swipe.current = null), 60)
  }

  // ── what to draw ────────────────────────────────────────────────────────────
  const sealed = st.phase === 'sealed'
  const left = sealed ? total : total - st.n
  const onTable = st.seq.slice(st.n - st.size, st.n)
  const inBinder = new Set(st.seq.slice(0, st.n - st.size))
  // with everything filed the table is cleared, except where the pack shares its row
  const slots = st.size ? Math.max(st.size, Math.min(per, total)) : left ? Math.min(per, total) : width === 'tablet' ? 2 : 0
  const pages = Math.ceil(total / PAGE)
  const spread = width === 'desktop' ? 2 : 1
  const leaf = Math.floor(clamp(st.page, 0, pages - 1) / spread) * spread
  const pockets = sorted(st.sort)
  const next = Math.min(per, left)
  const label = left ? (next === left ? `Deal the last ${next === 1 ? 'card' : word(next)}` : next === 1 ? 'Deal the next card' : `Deal the next ${word(next)}`) : st.size ? (st.size === 1 ? 'File this card' : 'File these cards') : 'Start again'
  const where = place(resume.basics.location)
  const tabs = set.kinds.filter((k) => k.kind !== 'title' && k.kind !== 'contact')
  const half = Math.ceil(set.kinds.length / 2)
  const flip = (to) => act(() => ({ page: to }))

  const kinds = (list, side) => (
    <ul className={s.kinds} data-side={side}>
      {list.map((k) => (
        <li key={k.kind} data-kind={k.kind}>
          <svg viewBox="0 0 200 200" aria-hidden="true">
            {outline(MARK[k.kind][0], 9, MARK[k.kind][1]).map((p) => (
              <polygon key={p} points={p} />
            ))}
          </svg>
          <b>{k.n}</b>
          <span>{k.n === 1 ? k.one : k.many}</span>
        </li>
      ))}
    </ul>
  )

  return (
    <main ref={root} className={`${s.root} ${fonts}`} style={colors} data-phase={st.phase} data-live={live || undefined} dir={set.rtl ? 'rtl' : 'ltr'} onPointerMove={tilt} onPointerOut={level}>
      <header className={s.header}>
        <p dir="auto">{[resume.basics.label, where].filter(Boolean).join(' · ') || `${total} ${total === 1 ? 'card' : 'cards'}`}</p>
        {resume.basics.email && <a href={`mailto:${resume.basics.email}`}>Write to me</a>}
      </header>

      <div className={s.stage} style={{ '--n': set.kinds.length }}>
        <svg className={s.inlay} viewBox="0 0 200 200" aria-hidden="true">
          {outline(6, 15, 0.16, 98).map((p) => (
            <polygon key={p} points={p} />
          ))}
        </svg>

        {sealed && kinds(set.kinds.slice(0, half), 'a')}
        <div className={s.spot} ref={spot} data-left={left}>
          <Lights />
          <Pack name={resume.basics.name} label={resume.basics.label} slogan={set.slogan} badge={left} badgeWord={sealed ? (total === 1 ? 'card' : 'cards') : 'left'} open={!sealed} empty={!left} packRef={pack}>
            {live && <div className={s.grab} {...onPack} />}
          </Pack>
        </div>
        {sealed && kinds(set.kinds.slice(half), 'b')}

        {sealed && (
          <div className={s.start}>
            {live ? (
              <>
                <button type="button" className={s.main} onClick={() => open()}>
                  Tear it open
                </button>
                <button type="button" className={s.quiet} onClick={() => open(true)}>
                  Deal every card
                </button>
                <p>
                  {one ? 'Pull along the notch, or tap the pack' : 'Pull along the notch'}
                  <span>
                    , or press <kbd>D</kbd>
                  </span>
                </p>
              </>
            ) : (
              <a className={s.main} href="#every-card">
                See every card
              </a>
            )}
          </div>
        )}

        {!sealed && (
          <>
            <ol className={s.row} data-single={single || (one && !st.size) || undefined} data-many={st.size > per || undefined} data-clear={!slots || undefined} aria-label="On the table" {...onRow}>
              {Array.from({ length: slots }, (_, i) => {
                const card = byId.get(onTable[i])
                return (
                  <li key={card ? card.id : `slot-${i}`}>
                    <i className={s.slot} />
                    {card && <Card card={card} scale={scale} where="table" turned={st.up === card.id} pose={st.up === card.id ? st.pose : undefined} onTurn={turn} onMark={mark} />}
                  </li>
                )
              })}
              <li className={s.hold} aria-hidden="true" />
            </ol>

            <div className={s.controls}>
              <button type="button" className={s.main} onClick={primary}>
                {label}
              </button>
              {st.size < total && (
                <button type="button" className={s.quiet} onClick={() => deal(true)}>
                  Deal all
                </button>
              )}
              {left > 1 && (
                <button type="button" className={s.quiet} aria-pressed={st.mixed} onClick={mix}>
                  Shuffle
                </button>
              )}
              <p>
                {one && single ? 'Swipe for the next, tap to turn over' : 'Turn a card over for the story'}
                <span>
                  . <kbd>D</kbd> deals, arrow keys move
                </span>
              </p>
            </div>

            <section className={s.binder} aria-label="Binder">
              <div className={s.tabs} role="group" aria-label="Sort the binder">
                <button type="button" aria-pressed={!st.sort} onClick={() => act(() => ({ sort: '', page: 0 }))}>
                  In order
                </button>
                {tabs.map((k) => (
                  <button key={k.kind} type="button" data-kind={k.kind} aria-pressed={st.sort === k.kind} onClick={() => act(() => ({ sort: k.kind, page: 0 }))}>
                    {k.many}
                  </button>
                ))}
              </div>
              <div className={s.cover} data-spread={spread === 2 && pages > 1 ? 2 : 1}>
                {Array.from({ length: Math.min(spread, pages) }, (_, i) => {
                  const p = leaf + i
                  const here = pockets.slice(p * PAGE, p * PAGE + PAGE)
                  return (
                    <ol key={i} className={s.page} data-side={i} aria-label={`Binder page ${p + 1} of ${pages}`}>
                      {Array.from({ length: PAGE }, (_, j) => {
                        const card = byId.get(here[j])
                        const inside = card && inBinder.has(card.id)
                        return (
                          <li key={card ? card.id : j} data-full={inside || undefined} data-kind={card?.kind}>
                            {card && !inside && (
                              <p className={s.ghost}>
                                <b>{card.no}</b>
                                <span>{onTable.includes(card.id) ? 'on the table' : 'in the pack'}</span>
                              </p>
                            )}
                            {inside && <Card card={card} scale={scale} where="binder" turned={st.up === card.id} pose={st.up === card.id ? st.pose : undefined} onTurn={turn} onMark={mark} />}
                          </li>
                        )
                      })}
                    </ol>
                  )
                })}
                {pages > 1 && spread === 2 && (
                  <div className={s.rings} aria-hidden="true">
                    <i />
                    <i />
                    <i />
                  </div>
                )}
              </div>
              {pages > spread && (
                <div className={s.leaves}>
                  <button type="button" aria-label="Page back" disabled={leaf === 0} onClick={() => flip(leaf - spread)}>
                    <svg viewBox="0 0 24 24" aria-hidden="true">
                      <path d="M15 4 7 12l8 8" />
                    </svg>
                  </button>
                  <p>
                    {spread === 2 && leaf + 1 < pages ? `Pages ${leaf + 1} and ${leaf + 2}` : `Page ${leaf + 1}`} of {pages}
                  </p>
                  <button type="button" aria-label="Page on" disabled={leaf + spread >= pages} onClick={() => flip(leaf + spread)}>
                    <svg viewBox="0 0 24 24" aria-hidden="true">
                      <path d="m9 4 8 8-8 8" />
                    </svg>
                  </button>
                </div>
              )}
            </section>
          </>
        )}
      </div>

      {/* the whole set as a list: for a page without scripts, and for paper */}
      <section className={s.plain} id="every-card">
        <h2>Every card</h2>
        <ol>
          {cards.map((c) => (
            <li key={c.id}>
              <Flat card={c} scale={scale} />
            </li>
          ))}
        </ol>
      </section>
      <p className={s.said} role="status">
        {said}
      </p>
    </main>
  )
}
