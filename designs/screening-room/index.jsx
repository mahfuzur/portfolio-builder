import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import Banner from './Banner'
import { fontVars } from './fonts'
import { CAP, model } from './model'
import { PAIRS } from './posters'
import Printed from './Printed'
import { bump, fit, pad, scrollPage, slide } from './rail'
import s from './screening.module.css'
import Shelf from './Shelf'

const useIsoLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect
const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i
const GAP = 12

export default function ScreeningRoom({ resume, settings }) {
  const m = useMemo(() => model(resume, settings), [resume, settings])
  const { lead, shelves, rtl } = m
  const reel = settings?.opening === false ? [] : m.reel

  // where the ring is: a shelf, a card on each shelf, and inside an opened season an episode (-1 is the season itself)
  const [at, setAt] = useState({ shelf: 0, pos: [], open: false, ep: -1, more: false })
  const [up, setUp] = useState(false)
  const [stuck, setStuck] = useState(false)
  const root = useRef(null)
  const screen = useRef(null)
  const move = useRef(null) // what the last action asks of the page once it is drawn
  const live = useRef(null)

  const posOf = (a, i) => Math.min(a.pos[i] || 0, shelves[i].cards.length - 1)
  const shelfEl = (i) => root.current?.querySelector(`[data-shelf="${i}"]`)
  const cardEl = (i, k) => shelfEl(i)?.querySelector(`[data-card="${k}"]`)
  const stripEl = (i) => shelfEl(i)?.querySelector('[data-strip]')
  const episodeStrip = () => root.current?.querySelector('[data-episodes]')

  // every action goes through here: note where the card stands, change the state, and let the effect below follow it
  const go = useCallback((next, { focus = true, settle = true } = {}) => {
    const a = { ...live.current.at, ...next }
    if (next.card !== undefined) {
      a.pos = [...a.pos]
      a.pos[a.shelf] = next.card
      delete a.card
    }
    const el = cardEl(a.shelf, posOf(a, a.shelf))
    move.current = { focus, settle, top: el?.getBoundingClientRect().top }
    setAt(a)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shelves])

  const along = (shelf, dir) => {
    const { at } = live.current
    const k = posOf(at, shelf) + dir
    if (k < 0 || k >= shelves[shelf].cards.length) return bump(stripEl(shelf)?.firstElementChild, dir)
    go({ shelf, card: k, open: at.open && shelf === at.shelf, ep: -1, more: false })
  }

  // left and right: along the episodes when a season with episodes is open, along the shelf otherwise
  const step = (dir) => {
    const { at } = live.current
    const eps = at.open ? shelves[at.shelf].cards[posOf(at, at.shelf)].episodes || [] : []
    if (!eps.length) return along(at.shelf, dir)
    const last = at.more || eps.length <= CAP ? eps.length - 1 : CAP // one further is "more from this season"
    const ep = at.ep + dir
    if (ep < -1 || ep > last) return bump(episodeStrip()?.firstElementChild, dir)
    go({ ep })
  }

  const rise = (dir) => {
    const { at } = live.current
    if (at.open && dir < 0) return close()
    const shelf = at.shelf + dir
    if (shelf < 0 || shelf >= shelves.length) return bump(shelfEl(at.shelf), dir, 'Y')
    go({ shelf, open: false, ep: -1, more: false })
  }

  const close = () => go({ open: false, ep: -1, more: false })

  const on = {
    along,
    close,
    press: (shelf, card) => {
      const { at } = live.current
      const same = at.open && at.shelf === shelf && posOf(at, shelf) === card
      if (same && at.ep >= 0) return go({ ep: -1 })
      go({ shelf, card, open: !same, ep: -1, more: false })
    },
    rest: (shelf, card) => go({ shelf, card, open: false, ep: -1, more: false }, { focus: false, settle: false }),
    jump: (shelf, card) => go({ shelf, card, open: true, ep: -1, more: false }),
    episode: (ep) => go({ ep }),
    unfold: () => go({ more: true, ep: CAP }),
    // the ring follows the Tab key too; a pointer's focus is left to its click
    focus: (e, shelf, card) => {
      const { at } = live.current
      if (move.current || !e.target.matches(':focus-visible')) return
      if (at.shelf === shelf && posOf(at, shelf) === card && at.ep < 0) return
      go({ shelf, card, open: at.open && at.shelf === shelf && posOf(at, shelf) === card, ep: -1 })
    },
    focusEpisode: (e, ep) => {
      if (!move.current && live.current.at.ep !== ep && e.target.matches(':focus-visible')) go({ ep })
    },
  }

  const onKey = (e) => {
    if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || !shelves.length) return
    if (e.target !== document.body && !root.current?.contains(e.target)) return
    const { at } = live.current
    const free = e.target === document.body || e.target === root.current
    const act = {
      [rtl ? 'ArrowLeft' : 'ArrowRight']: () => step(1),
      [rtl ? 'ArrowRight' : 'ArrowLeft']: () => step(-1),
      ArrowDown: () => rise(1),
      ArrowUp: () => rise(-1),
      Escape: at.open && close,
      // Enter on a button or a link is left to the browser
      Enter: free && (() => cardEl(at.shelf, posOf(at, at.shelf))?.click()),
    }[e.key]
    if (!act) return
    e.preventDefault()
    act()
  }

  useIsoLayoutEffect(() => {
    live.current = { at, onKey }
  })

  // after an action: hold the page still if a panel above has gone, shift the strip, move focus, show the shelf
  useIsoLayoutEffect(() => {
    const mv = move.current
    if (!mv || !shelves.length) return
    const k = posOf(at, at.shelf)
    const card = cardEl(at.shelf, k)
    if (mv.top !== undefined && card) {
      const drift = card.getBoundingClientRect().top - mv.top
      if (Math.abs(drift) > 1) window.scrollBy(0, drift)
    }
    const eps = episodeStrip()
    if (eps) pad(eps)
    slide(stripEl(at.shelf), k)
    if (eps && at.ep >= 0) slide(eps, at.ep)
    const target = at.ep >= 0 ? eps?.querySelector(`[data-ep="${at.ep}"]`) : card
    if (mv.focus) target?.focus({ preventScroll: true })
    if (mv.settle) settle()
    move.current = null
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [at])

  // scrolls just enough to show the shelf, and its panel, under the pinned screen
  const settle = () => {
    const { at } = live.current
    const el = shelfEl(at.shelf)
    const css = getComputedStyle(screen.current)
    const pinned = css.position === 'sticky' ? screen.current.offsetHeight + parseFloat(css.top) : 0
    const y = window.scrollY
    if (at.shelf === 0 && !at.open) return scrollPage(0)
    const box = el.getBoundingClientRect()
    const panel = el.querySelector('#opened')?.getBoundingClientRect()
    const ceiling = (panel ? panel.top - GAP * 2 : box.top) + y - pinned
    const floor = box.bottom + y - window.innerHeight
    const to = Math.min(ceiling, Math.max(y, floor))
    if (Math.abs(to - y) > 1) scrollPage(to)
  }

  useEffect(() => {
    setUp(true)
    const before = document.body.style.background
    document.body.style.background = getComputedStyle(root.current).getPropertyValue('--ground')
    const key = (e) => live.current.onKey(e)
    window.addEventListener('keydown', key)
    return () => {
      document.body.style.background = before
      window.removeEventListener('keydown', key)
    }
  }, [])

  // is the screen in its low, pinned form?
  useIsoLayoutEffect(() => {
    const look = () => {
      const el = screen.current
      const css = getComputedStyle(el)
      setStuck(css.position === 'sticky' && el.getBoundingClientRect().top <= parseFloat(css.top) + 1)
    }
    look()
    window.addEventListener('scroll', look, { passive: true })
    window.addEventListener('resize', look)
    return () => {
      window.removeEventListener('scroll', look)
      window.removeEventListener('resize', look)
    }
  }, [at.open])

  // strips keep whole cards and headlines keep their fit when the window or the fonts change
  useIsoLayoutEffect(() => {
    const strips = [...root.current.querySelectorAll('[data-strip]')]
    const all = () => {
      strips.forEach(pad)
      shelves.forEach((_, i) => slide(stripEl(i), posOf(live.current.at, i), true))
      const eps = episodeStrip()
      if (eps) pad(eps)
    }
    all()
    const ro = new ResizeObserver(all)
    strips.forEach((el) => ro.observe(el))
    return () => ro.disconnect()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shelves])

  useIsoLayoutEffect(() => {
    const run = () => fit(root.current?.querySelector('[data-head]'))
    run()
    const ro = new ResizeObserver(run)
    ro.observe(screen.current.querySelector('[data-picture]'))
    let gone = false
    document.fonts?.ready.then(() => !gone && run())
    return () => {
      gone = true
      ro.disconnect()
    }
  }, [at, stuck, lead])

  // ---- what the screen shows
  const shelf = shelves[at.shelf]
  const card = shelf && at.open ? shelf.cards[posOf(at, at.shelf)] : null
  const episode = card?.episodes?.[at.ep]
  const folded = card && at.ep >= 0 && !at.more && at.ep >= CAP
  const total = card?.episodes?.length
  let feature = card?.feature
  if (episode && !folded) feature = { kicker: `${card.title}, ${card.season.toLowerCase()}, episode ${at.ep + 1} of ${total}`, head: episode, spoken: true }
  const look = card?.look || (card ? { ...lead.look, color: 'pine' } : lead.look)

  const style = { '--light': PAIRS[look.color].ground }
  reel.forEach((r, i) => (style[`--light${i + 1}`] = PAIRS[r.look.color].ground))
  if (HEX.test(settings?.colors?.focus || '')) style['--amber'] = settings.colors.focus
  if (HEX.test(settings?.colors?.tag || '')) style['--teal'] = settings.colors.tag

  return (
    <div ref={root} className={`${s.room} ${fontVars}`} dir={rtl ? 'rtl' : 'ltr'} style={style} data-reel={reel.length > 0 || undefined} data-few={shelves.length < 3 || undefined}>
      <noscript>
        <style dangerouslySetInnerHTML={{ __html: `.${s.shelves}{display:none}.${s.printed}{animation:none!important;visibility:visible!important;height:auto!important}` }} />
      </noscript>
      <Banner lead={lead} feature={feature} look={look} frame={episode && !folded ? at.ep + 1 : 0} reel={reel} stuck={stuck} open={at.open} screenRef={screen} />
      <div className={s.light} aria-hidden="true">
        <i />
      </div>
      <main className={s.shelves}>
        {shelves.map((sh, i) => (
          <Shelf
            key={sh.id}
            shelf={sh}
            index={i}
            pos={posOf(at, i)}
            active={i === at.shelf}
            open={at.open && i === at.shelf}
            ep={i === at.shelf ? at.ep : -1}
            more={at.more}
            on={on}
          />
        ))}
      </main>
      <p className={s.sr} role="status">
        {card && at.ep < 0 && `Opened ${card.season ? `${card.season}, ` : ''}${card.title}${total ? `. ${total} episode${total > 1 ? 's' : ''}` : ''}`}
      </p>
      {!up && <Printed shelves={shelves} />}
    </div>
  )
}
