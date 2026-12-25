import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { PLACES } from './model'
import { cutDeck, put } from './spread'

const useIsoLayout = typeof window === 'undefined' ? useEffect : useLayoutEffect
export const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches
export const middle = (el) => {
  const r = el.getBoundingClientRect()
  return { x: r.left + r.width / 2, y: r.top + r.height / 2 }
}

// The hands: what is in the deck, what lies on the table, and the moves between them.
export function useDealer(m) {
  const keys = m.cards.map((c) => c.key)
  const places = Math.min(PLACES, keys.length)
  const [state, setState] = useState({ deck: cutDeck(keys, false), places: Array(places).fill(null), next: 0, last: null })
  const [live, setLive] = useState(false)
  const [mode, setMode] = useState('wide')
  const [riffle, setRiffle] = useState(0)
  const [said, setSaid] = useState('')
  const now = useRef(state)
  const cards = useRef(new Map()) // key -> the element on the table
  const deckRef = useRef(null)
  const timers = useRef(new Set())
  const busy = useRef(false)
  const arriving = useRef(null)

  const commit = (next) => {
    now.current = next
    setState(next)
  }
  const later = (fn, ms) => {
    const id = setTimeout(() => {
      timers.current.delete(id)
      fn()
    }, ms)
    timers.current.add(id)
  }
  const hush = () => {
    timers.current.forEach(clearTimeout)
    timers.current.clear()
  }

  // a card on the table goes back to the deck, turning flat as it goes
  const back = (el, delay = 0) => {
    const deck = deckRef.current
    if (!el || !deck || calm()) return Promise.resolve()
    const a = middle(el)
    const b = middle(deck)
    const deg = parseFloat(getComputedStyle(el).rotate) || 0
    const base = getComputedStyle(el).translate
    const [x, y = '0px'] = base.split(' ').map(parseFloat)
    const move = el.animate(
      [
        { translate: `${x}px ${y}px`, rotate: `${deg}deg`, opacity: 1 },
        { opacity: 1, offset: 0.85 },
        { translate: `${x + b.x - a.x}px ${y + b.y - a.y}px`, rotate: `${deg + 270}deg`, opacity: 0 },
      ],
      { duration: 480, delay, easing: 'cubic-bezier(.5,0,.75,.4)', fill: 'forwards' }
    )
    return move.finished.catch(() => {})
  }

  const place = (key) => {
    arriving.current = key || now.current.deck[0]
    commit(put(now.current, key))
    const card = m.byKey[now.current.last]
    if (card) setSaid(m.t.dealt.replace('{card}', card.title))
  }

  const deal = useCallback(async () => {
    if (busy.current || !now.current.deck.length) return
    const old = now.current.places[now.current.next]
    if (old) {
      busy.current = true
      await back(cards.current.get(old))
      busy.current = false
    }
    place()
  }, [m])

  const run = (n, gap = 150) => {
    if (n < 1) return
    place()
    if (n > 1) later(() => run(n - 1, gap), calm() ? 0 : gap)
  }
  const free = () => now.current.places.filter((k) => !k).length
  const dealAll = () => {
    if (busy.current) return
    hush()
    run(Math.min(free(), now.current.deck.length))
  }

  const gather = async () => {
    if (busy.current) return
    busy.current = true
    hush()
    const out = now.current.places.filter(Boolean)
    await Promise.all(out.map((k, i) => back(cards.current.get(k), i * 45)))
    commit({ deck: cutDeck(keys, true), places: Array(places).fill(null), next: 0, last: null })
    setRiffle((n) => n + 1)
    setSaid(m.t.gathered)
    later(
      () => {
        busy.current = false
        run(Math.max(1, m.opening, out.length))
      },
      calm() ? 0 : 820
    )
  }

  // Brings a card that is still in the deck to the table, for someone who asked for it by name.
  const fetch = (key) => {
    if (now.current.places.includes(key)) return false
    hush()
    commit(put(now.current, key))
    return true
  }

  // The opening: shuffle, wait for the centre card to turn itself over, then deal the first few.
  useIsoLayout(() => {
    const phone = window.matchMedia('(max-width: 599px)')
    const tall = window.matchMedia('(min-width: 600px) and (max-aspect-ratio: 1/1)')
    const measure = () => setMode(phone.matches ? 'phone' : tall.matches ? 'tall' : 'wide')
    measure()
    phone.addEventListener('change', measure)
    tall.addEventListener('change', measure)
    commit({ deck: cutDeck(keys, m.shuffle), places: Array(places).fill(null), next: 0, last: null })
    setLive(true)
    if (m.opening) later(() => run(Math.min(m.opening, places), 330), calm() ? 0 : 1250)
    return () => {
      hush()
      phone.removeEventListener('change', measure)
      tall.removeEventListener('change', measure)
    }
  }, [m])

  // A card that has just been put in its place is shown arriving there: flat, one and a half
  // turns, fast out of the deck and slow into the arc, turning face up on the way.
  useIsoLayout(() => {
    const key = arriving.current
    arriving.current = null
    const el = key && cards.current.get(key)
    if (!el || !deckRef.current || calm()) return
    const a = middle(el)
    const b = middle(deckRef.current)
    const style = getComputedStyle(el)
    const deg = parseFloat(el.dataset.deg) || 0
    const [x, y = 0] = style.translate.split(' ').map(parseFloat)
    el.animate(
      [
        { translate: `${x + b.x - a.x}px ${y + b.y - a.y}px`, rotate: `${deg - 540}deg` },
        { translate: `${x}px ${y}px`, rotate: `${deg}deg` },
      ],
      { duration: 1150, easing: 'cubic-bezier(.13,.74,.2,1)' }
    )
    el.querySelector('[data-turner]')?.animate([{ transform: 'rotateY(180deg)' }, { transform: 'rotateY(180deg)', offset: 0.12 }, { transform: 'rotateY(0deg)' }], {
      duration: 720,
      easing: 'cubic-bezier(.3,.1,.3,1)',
    })
  }, [state])

  return { state, live, mode, riffle, said, cards, deckRef, deal, dealAll, gather, fetch, free: free() }
}
