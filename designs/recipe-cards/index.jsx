import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { recipes, sides } from './recipes'
import { arrange } from './pile'
import { Face, Hand } from './Card'
import { Chip, Mug, Pencil } from './Props'
import { fonts } from './fonts'
import s from './recipe-cards.module.css'

const HEX = /^#[0-9a-f]{3,8}$/i
const COLORS = ['linen', 'enamel', 'card', 'rule', 'line', 'ink']
const SPRING = 400
const MANY = 10 // more cards than this and the divider says how many

// How the pile is laid at each size: heights of a title, of a tab, and of a card that only shows its edge.
const MODES = {
  wide: { min: 21, max: 33, dense: 16, tab: 27, sliver: 5, finger: 22, chars: 38 },
  wideTouch: { min: 48, max: 50, dense: 48, tab: 48, sliver: 5, finger: 14, chars: 38, tap: 2 },
  tablet: { min: 48, max: 52, dense: 48, tab: 48, sliver: 5, finger: 8, chars: 42, tap: 2 },
  phone: { min: 48, max: 62, dense: 48, tab: 0, sliver: 5, finger: 8, chars: 32, tap: 2, stacked: true, alone: true },
}
const still = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches
const useIsoLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect

export default function RecipeCards({ resume, settings }) {
  const { tin, uses, lid, rtl } = useMemo(() => recipes(resume, settings), [resume, settings])
  const cards = useMemo(() => tin.flatMap((d) => d.cards), [tin])

  const [mode, setMode] = useState(null) // null until scripts run
  const [room, setRoom] = useState(0)
  const [current, setCurrent] = useState(tin[0]?.id)
  const [open, setOpen] = useState(null)
  const [side, setSide] = useState(0)
  const [thread, setThread] = useState(null) // the ingredient in hand
  const [peek, setPeek] = useState(null)
  const [stop, setStop] = useState(cards[0]?.id) // the one title the Tab key stops at
  const [lines, setLines] = useState(16)
  const [settled, setSettled] = useState(false)
  const [said, setSaid] = useState('')

  const root = useRef(null)
  const mouth = useRef(null)
  const scroller = useRef(null)
  const layerEls = useRef(new Map())
  const article = useRef(null)
  const sheet = useRef(null)
  const label = useRef(null)
  const row = useRef(null)
  const holder = useRef(null)
  const from = useRef(null)
  const now = useRef({})
  now.current = { open, thread }
  const busy = useRef(false)

  const m = MODES[mode] || MODES.wide
  const phone = mode === 'phone'
  const card = cards.find((c) => c.id === open)
  const fit = { lines, chars: m.chars, tap: m.tap || 1, stacked: m.stacked, gap: m.stacked ? 0 : 1 }
  const pages = card ? sides(card, fit).length : 1

  /* ---- the size of things ---- */

  useIsoLayoutEffect(() => {
    const wide = window.matchMedia('(min-width: 900px)')
    const small = window.matchMedia('(max-width: 599px)')
    const coarse = window.matchMedia('(pointer: coarse)')
    const read = () => setMode(wide.matches ? (coarse.matches ? 'wideTouch' : 'wide') : small.matches ? 'phone' : 'tablet')
    read()
    const all = [wide, small, coarse]
    all.forEach((q) => q.addEventListener('change', read))
    return () => all.forEach((q) => q.removeEventListener('change', read))
  }, [])

  useIsoLayoutEffect(() => {
    const el = mouth.current
    if (!el) return
    const read = () => setRoom(el.clientHeight)
    read()
    const ro = new ResizeObserver(read)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  useEffect(() => {
    const before = document.body.style.background
    document.body.style.background = getComputedStyle(root.current).getPropertyValue('--linen')
    return () => {
      document.body.style.background = before
    }
  }, [])

  // a long name or sentence is written smaller, until it fits the label
  useIsoLayoutEffect(() => {
    const el = label.current
    const fitIn = () => {
      let k = 1
      do el.style.setProperty('--k', k.toFixed(2))
      while (el.scrollHeight > el.clientHeight + 1 && (k -= 0.04) > 0.55)
    }
    fitIn()
    let on = true
    document.fonts?.ready.then(() => on && fitIn())
    const ro = new ResizeObserver(fitIn)
    ro.observe(el)
    return () => {
      on = false
      ro.disconnect()
    }
  }, [lid])

  // The one thing that moves unasked: the first card hops up and leans towards the reader.
  const hops = settings?.hop !== false && cards.length > 0
  useEffect(() => {
    if (!mode) return
    const a = requestAnimationFrame(() => setSettled(true))
    const t = hops && setTimeout(() => !now.current.open && setPeek(cards[0].id), still() ? 0 : 750)
    return () => {
      cancelAnimationFrame(a)
      clearTimeout(t)
    }
  }, [Boolean(mode), hops, cards])

  // how many ruled lines there are between a card's title and its foot
  useIsoLayoutEffect(() => {
    const el = holder.current
    if (!el) return
    const line = parseFloat(getComputedStyle(el).getPropertyValue('--l')) || 28
    setLines(Math.max(8, Math.floor((el.clientHeight - (phone ? 134 : 150)) / line)))
  }, [open, room, mode])

  /* ---- the pile ---- */

  const layers = useMemo(() => tin.flatMap((d) => [...(phone ? [] : [{ id: `tab-${d.id}`, section: d.id, tab: true }]), ...d.cards.map((c) => ({ id: c.id, section: d.id }))]), [tin, phone])
  const hop = useMemo(() => new Set(thread ? uses.get(thread).filter((id) => id !== open) : []), [thread, uses, open])
  const pile = useMemo(() => (mode && room ? arrange(layers, room, { ...m, sliver: phone && open ? 3 : m.sliver, current, hop, peek, open }) : null), [layers, room, m, mode, current, hop, peek, open])
  const place = new Map(pile ? layers.map((l, i) => [l.id, { ...pile.at[i], z: layers.length - i }]) : [])

  // when even one section is taller than the tin, the pile scrolls inside it
  useEffect(() => {
    const el = scroller.current
    if (!el || !pile) return
    const over = pile.height - room
    if (over <= 0) return void (el.scrollTop = 0)
    const wanted = hop.size ? layers.find((l) => hop.has(l.id)) : layers.find((l) => l.section === current && !l.tab)
    el.scrollTop = over - Math.max(0, (place.get(wanted?.id)?.y || 0) - m.min - m.tab - 18)
  }, [current, room, thread, phone, Boolean(pile)])

  // the row of dividers on a phone keeps the chosen one in sight
  useEffect(() => {
    const el = row.current?.querySelector('[aria-pressed="true"]')
    if (el) row.current.scrollTo({ left: el.offsetLeft - (row.current.clientWidth - el.offsetWidth) / 2, behavior: still() ? 'auto' : 'smooth' })
  }, [current, phone])

  const show = (id) => {
    setCurrent(id)
    setPeek(null)
    if (now.current.thread && phone) setThread(null)
    const d = tin.find((x) => x.id === id)
    setStop(d.cards[0].id)
    setSaid(`${d.label}, ${d.cards.length} ${d.cards.length === 1 ? 'card' : 'cards'}`)
    if (still()) return
    // its cards give a small jump, one after another
    d.cards.forEach((c, i) => layerEls.current.get(c.id)?.firstChild.animate([{ transform: 'none' }, { transform: 'translateY(-9px)' }, { transform: 'translateY(2px)' }, { transform: 'none' }], { duration: 320, delay: Math.min(i, 12) * 28, easing: 'ease-out' }))
  }

  const pick = (id) => {
    const el = layerEls.current.get(id)
    const place = cards.find((c) => c.id === id)
    if (!el || !place || busy.current) return
    from.current = el.getBoundingClientRect()
    if (thread && !uses.get(thread).includes(id)) setThread(null)
    setPeek(null)
    setSide(0)
    setCurrent(place.section)
    setStop(id)
    setOpen(id)
    setSaid('')
    // the ones behind rock forward to fill the gap
    if (still()) return
    const at = layers.findIndex((l) => l.id === id)
    layers.slice(at + 1, at + 14).forEach((l, i) =>
      layerEls.current
        .get(l.id)
        ?.firstChild.animate([{ transform: 'perspective(700px) rotateX(0deg)' }, { transform: 'perspective(700px) rotateX(-16deg)' }, { transform: 'perspective(700px) rotateX(5deg)' }, { transform: 'perspective(700px) rotateX(0deg)' }], {
          duration: SPRING,
          delay: 60 + i * 14,
          easing: 'ease-out',
        })
    )
  }

  // from its place in the tin: up and out, 12px past where it will rest, and down
  const path = (a, z) => {
    const k = a.width / z.width
    const x = a.left - z.left
    const y = a.top - z.top
    return [
      { transform: `translate(${x}px, ${y}px) scale(${k})`, clipPath: `inset(-20px -20px calc(100% - ${60 / k}px) -20px)` },
      { transform: `translate(${x * 0.8}px, ${y - 130}px) scale(${k + (1 - k) * 0.25}) rotate(-2deg)`, clipPath: 'inset(-20px -20px -40px -20px)' },
      { transform: 'translate(0, -12px) scale(1)', clipPath: 'inset(-20px -20px -40px -20px)' },
      { transform: 'none', clipPath: 'inset(-20px -20px -40px -20px)' },
    ]
  }

  useIsoLayoutEffect(() => {
    const el = article.current
    if (!open || !el) return
    el.focus({ preventScroll: true })
    if (still() || !from.current) return
    const [a, b, c, d] = path(from.current, el.getBoundingClientRect())
    el.animate(
      [
        { ...a, easing: 'cubic-bezier(.2,.7,.4,1)' },
        { ...b, offset: 0.34, easing: 'cubic-bezier(.35,0,.3,1)' },
        { ...c, offset: 0.76, easing: 'ease-in-out' },
        d,
      ],
      { duration: SPRING }
    )
  }, [open])

  const drop = useCallback(async (focus = true) => {
    const id = now.current.open
    const el = article.current
    if (!id || busy.current) return
    busy.current = true
    const slot = layerEls.current.get(id)
    if (el && slot && !still()) {
      const [a, b] = path(slot.getBoundingClientRect(), el.getBoundingClientRect())
      await el
        .animate([{ transform: 'none', clipPath: 'inset(-20px -20px -40px -20px)', easing: 'ease-in' }, { ...b, offset: 0.6, easing: 'ease-in' }, a], { duration: 280, fill: 'forwards' })
        .finished.catch(() => {})
    }
    busy.current = false
    setOpen(null)
    setThread(null)
    if (focus) requestAnimationFrame(() => layerEls.current.get(id)?.focus({ preventScroll: true }))
  }, [])

  useEffect(() => {
    if (!open) return
    const onKey = (e) => e.key === 'Escape' && drop()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, drop])

  const turn = async () => {
    const el = sheet.current
    const flip = (a, b, duration, easing) => el.animate([{ transform: `perspective(1600px) rotateY(${a}deg)` }, { transform: `perspective(1600px) rotateY(${b}deg)` }], { duration, easing, fill: 'forwards' })
    if (!el || still()) return setSide((x) => 1 - x)
    if (busy.current) return
    busy.current = true
    const a = flip(0, 90, 130, 'ease-in')
    await a.finished.catch(() => {})
    setSide((x) => 1 - x)
    const b = flip(-90, 0, 190, 'cubic-bezier(.2,.8,.4,1)')
    a.cancel()
    await b.finished.catch(() => {})
    b.cancel()
    busy.current = false
  }

  const take = (key) => {
    const next = thread === key ? null : key
    setThread(next)
    setPeek(null)
    if (!next) return setSaid('')
    const names = uses.get(key).filter((id) => id !== open).map((id) => cards.find((c) => c.id === id).title)
    setSaid(names.length ? `Also on ${names.length === 1 ? '1 other card' : `${names.length} other cards`}: ${names.join(', ')}` : 'Used only on this card')
  }

  // further back in the tin is further up the screen
  const onKeys = (e) => {
    const i = cards.findIndex((c) => c.id === e.target.dataset?.card)
    if (i < 0 || e.altKey || e.ctrlKey || e.metaKey) return
    const by = { ArrowUp: 1, ArrowRight: rtl ? -1 : 1, ArrowDown: -1, ArrowLeft: rtl ? 1 : -1, Home: -cards.length, End: cards.length }[e.key]
    if (!by) return
    e.preventDefault()
    let to = Math.min(cards.length - 1, Math.max(0, i + by))
    if (cards[to].id === open) to = Math.min(cards.length - 1, Math.max(0, to + Math.sign(by)))
    if (cards[to].id === open) return
    setCurrent(cards[to].section)
    setStop(cards[to].id)
    setPeek(null)
    layerEls.current.get(cards[to].id)?.focus({ preventScroll: true })
    // in a pile that scrolls, bring the title into view
    const el = scroller.current
    const over = pile.height - room
    const y = place.get(cards[to].id).y
    if (over > 0 && cards[to].section === current) el.scrollTop = Math.min(Math.max(el.scrollTop, pile.height - y - room + pile.f + 20), pile.height - y - 20)
  }

  /* ---- drawing ---- */

  const style = { '--cards': cards.length, '--tabs': tin.length, '--most': Math.max(1, ...tin.map((d) => d.cards.length)), '--f': `${pile?.f || 30}px` }
  for (const k of COLORS) if (HEX.test(settings?.colors?.[k] || '')) style[`--${k}`] = settings.colors[k]

  const put = (id) => {
    const p = place.get(id)
    if (!p) return {}
    const h = [...id].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 997, 7)
    return { '--y': `${p.y}px`, '--s': (1 - 0.085 * (p.y / Math.max(pile.height, 1))).toFixed(4), '--x': `${(h % 7) - 3}px`, '--r': `${((h % 5) - 2) * 0.14}deg`, zIndex: p.z }
  }
  const keep = (id) => (el) => {
    if (el) layerEls.current.set(id, el)
    else layerEls.current.delete(id)
  }
  const count = (d) => d.cards.length > MANY && <small>{d.cards.length}</small>
  const listed = (d) => d.cards.some((c) => hop.has(c.id))

  return (
    <div
      ref={root}
      dir={rtl ? 'rtl' : undefined}
      className={`${s.root} ${fonts}`}
      style={style}
      data-open={open ? '' : undefined}
      data-live={mode ? '' : undefined}
      data-settled={settled ? '' : undefined}
      data-marks={settings?.marks === false ? 'off' : undefined}
      onClick={(e) => open && e.target.isConnected && !e.target.closest('[data-hold]') && drop(false)}
    >
      <main className={s.stage}>
        <span className={s.cloth} aria-hidden="true" />
        <Mug className={s.mug} />
        <Pencil className={s.pencil} />

        <div className={s.tin}>
          <header className={s.lid}>
            <div className={s.lidIn}>
              <div ref={label} className={s.label} data-long={lid.name.length > 24 ? '' : undefined}>
                <p className={s.from}>
                  <Hand>From the kitchen of</Hand>
                </p>
                <Hand as="h1">{lid.name}</Hand>
                {lid.under.length > 0 && (
                  <p className={s.under}>
                    {lid.under.map((t, i) => (
                      <span key={i} dir="auto">
                        {t}
                      </span>
                    ))}
                  </p>
                )}
                {lid.sentence && (
                  <Hand as="p" className={s.sentence}>
                    {lid.sentence}
                  </Hand>
                )}
              </div>
            </div>
          </header>

          <div className={s.mouth} ref={mouth}>
            <span className={s.wall} aria-hidden="true">
              <i />
            </span>
            {phone && tin.length > 0 && (
              <nav ref={row} className={s.row} aria-label="Dividers" data-hold>
                {tin.map((d, i) => (
                  <button key={d.id} type="button" data-tone={i % 6} data-hop={listed(d) || undefined} aria-pressed={current === d.id} onClick={() => show(d.id)}>
                    {d.label}
                    {count(d)}
                  </button>
                ))}
              </nav>
            )}
            <div className={s.scroller} ref={scroller} data-over={(pile && pile.height > room + 1) || undefined}>
              <div className={s.pile} style={{ height: pile?.height || 0 }} data-hold={pile ? '' : undefined}>
                {pile?.blanks.map((y, i) => (
                  <span key={y} className={s.blank} aria-hidden="true" style={{ '--y': `${y}px`, '--s': 1 - 0.085 * (y / pile.height), '--x': `${((i * 3) % 7) - 3}px` }} />
                )).reverse()}
                {pile &&
                  tin.map((d, i) => (
                    <section key={d.id} aria-label={d.label}>
                      {phone ? (
                        <h2 className={s.sr}>{d.label}</h2>
                      ) : (
                        <h2 className={s.layer} data-tab data-tone={i % 6} style={{ ...put(`tab-${d.id}`), '--n': i }}>
                          <button type="button" aria-expanded={pile.at[layers.findIndex((l) => l.id === d.cards[0].id)].full || d.id === current} onClick={() => show(d.id)}>
                            {d.label}
                            {count(d)}
                          </button>
                          <span className={s.board} aria-hidden="true" />
                        </h2>
                      )}
                      <ul role="list" onKeyDown={onKeys}>
                        {d.cards.map((c) => {
                          const p = place.get(c.id)
                          return (
                            <li key={c.id}>
                              <button
                                type="button"
                                ref={keep(c.id)}
                                className={s.layer}
                                data-card={c.id}
                                data-full={p.full || undefined}
                                data-hop={hop.has(c.id) || undefined}
                                data-peek={peek === c.id || undefined}
                                data-out={open === c.id || undefined}
                                style={put(c.id)}
                                tabIndex={stop === c.id && open !== c.id ? 0 : -1}
                                aria-expanded={open === c.id}
                                onFocus={() => setStop(c.id)}
                                onClick={() => (p.full || !mode ? pick(c.id) : show(d.id))}
                              >
                                <span className={s.leaf}>
                                  <span className={s.strip}>
                                    <Hand className={s.name}>{c.title}</Hand>
                                    {c.meta && (
                                      <span className={s.meta} dir="auto">
                                        {c.meta}
                                      </span>
                                    )}
                                  </span>
                                  {peek === c.id && (
                                    <Hand className={s.start} aria-hidden="true">
                                      {c.blocks[0]?.text || c.note?.text || c.slots.map((x) => `${x.label}: ${x.text}`).join(', ')}
                                    </Hand>
                                  )}
                                </span>
                              </button>
                            </li>
                          )
                        })}
                      </ul>
                    </section>
                  ))}
              </div>
            </div>
          </div>

          <div className={s.front} aria-hidden="true">
            <span className={s.word}>Recipes</span>
            <Chip className={s.chip} />
          </div>
        </div>

        {card && (
          <div className={s.holder} ref={holder}>
            <article ref={article} key={card.id} className={s.card} tabIndex={-1} aria-labelledby="rc-open" data-hold>
              <div ref={sheet} className={s.sheet}>
                <div className={s.scroll} tabIndex={-1}>
                  <Face card={card} side={side} fit={fit} thread={thread} onThread={take} uses={uses} headingId="rc-open" />
                </div>
                <footer className={s.foot}>
                  <button type="button" onClick={() => drop()}>
                    Put it back
                  </button>
                  {thread && (
                    <p className={s.also}>
                      <Hand>{hop.size ? `also on ${hop.size} other ${hop.size === 1 ? 'card' : 'cards'} in the tin` : 'used only on this card'}</Hand>
                    </p>
                  )}
                  {pages > 1 && (
                    <button type="button" onClick={turn}>
                      {side ? 'Turn back' : 'Turn over'}
                    </button>
                  )}
                </footer>
              </div>
            </article>
          </div>
        )}
      </main>

      {/* Before scripts run, and if they never do, every recipe is printed under its divider. */}
      {!mode && (
        <div className={s.printout}>
          {tin.map((d) => (
            <section key={d.id}>
              <h2>{d.label}</h2>
              <ul role="list">
                {d.cards.map((c) => (
                  <li key={c.id}>
                    <Face card={c} />
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
      <p className={s.sr} role="status">
        {said}
      </p>
    </div>
  )
}
