import { useEffect, useMemo, useRef, useState } from 'react'
import { fonts } from './fonts'
import { model, say } from './model'
import { TABLES, spot } from './spread'
import { useDealer } from './useDealer'
import { Back, Face, Lattice, PersonBack, PersonFace } from './Card'
import { Felt } from './Felt'
import { Reader } from './Reader'
import c from './card.module.css'
import s from './card-spread.module.css'

export default function CardSpread({ resume, settings }) {
  const m = useMemo(() => model(resume, settings), [resume, settings])
  const { person, cards, byKey, suits, t } = m
  const d = useDealer(m)
  const { places, deck } = d.state
  const [view, setView] = useState('table') // or 'all', every card laid out
  const [open, setOpen] = useState(null) // the key of the card being read
  const [hot, setHot] = useState(null) // the card pointed at
  const [used, setUsed] = useState(false) // the hint has done its work
  const [spotKey, setSpotKey] = useState(null) // where Tab enters the fan
  const root = useRef(null)
  const centre = useRef(null)
  const allRef = useRef(null)
  const lower = useRef(null) // puts the card being read back down
  const closing = useRef(false)
  const refocus = useRef(null)
  const fresh = useRef(false) // the card being read came straight from the deck

  // every place on a wide table and a tablet is fixed; on a phone the fan closes up around what has been dealt
  const dealt = places.filter(Boolean)
  const spots = {}
  if (d.mode === 'phone') dealt.forEach((k, i) => (spots[k] = { i, ...spot('phone', i, dealt.length, m.rtl) }))
  else places.forEach((k, i) => k && (spots[k] = { i, ...spot(d.mode, i, places.length, m.rtl) }))
  const entry = dealt.includes(spotKey) ? spotKey : dealt[0]

  useEffect(() => {
    const before = document.body.style.background
    document.body.style.background = getComputedStyle(root.current).getPropertyValue('--felt')
    return () => {
      document.body.style.background = before
    }
  }, [])

  const choose = (key) => {
    if (closing.current) return
    fresh.current = false
    setUsed(true)
    setHot(null)
    if (key !== 'person') {
      fresh.current = d.fetch(key)
      setSpotKey(key)
    }
    setOpen(key)
  }
  const elementOf = (key) => (key === 'person' ? centre.current : d.cards.current.get(key))
  const close = async () => {
    if (!open || closing.current) return
    closing.current = true
    const key = open
    await lower.current?.()
    closing.current = false
    refocus.current = key
    setOpen(null)
  }
  // once the card lies on the table again, the keyboard is back on it
  useEffect(() => {
    if (open || !refocus.current) return
    elementOf(refocus.current)?.querySelector('button')?.focus({ preventScroll: true })
    refocus.current = null
  }, [open])
  // from the person's card on to the fan, along it, and round again
  const step = (by) => {
    const ring = [...(person.back ? ['person'] : []), ...dealt]
    const next = ring[(ring.indexOf(open) + by + ring.length) % ring.length]
    if (next !== open) choose(next)
  }

  const deal = () => {
    setUsed(true)
    d.deal()
  }
  // when what had the focus is about to go, the deck takes it
  const toDeck = () => root.current?.querySelector('[data-deck]')?.focus({ preventScroll: true })
  const dealAll = () => {
    setUsed(true)
    d.dealAll()
    toDeck()
  }
  const gather = () => {
    setUsed(true)
    if (document.activeElement?.closest('[data-deg]')) toDeck()
    d.gather()
  }
  const show = (next) => {
    setOpen(null)
    setView(next)
    requestAnimationFrame(() => {
      window.scrollTo(0, 0)
      if (next === 'all') allRef.current?.focus({ preventScroll: true })
      else toDeck()
    })
  }

  // D deals, S gathers and shuffles, Escape puts a card down
  const keys = useRef(null)
  keys.current = (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey || e.repeat || view !== 'table' || e.target.closest?.('input, textarea, select')) return
    const k = e.key.toLowerCase()
    if (k === 'escape' && open) close()
    else if (open) return
    else if (k === 'd') deal()
    else if (k === 's' && dealt.length) gather()
    else return
    e.preventDefault()
  }
  useEffect(() => {
    const on = (e) => keys.current(e)
    window.addEventListener('keydown', on)
    return () => window.removeEventListener('keydown', on)
  }, [])

  const along = (e) => {
    const i = dealt.indexOf(e.currentTarget.dataset.key)
    const to = { ArrowRight: m.rtl ? -1 : 1, ArrowUp: 1, ArrowLeft: m.rtl ? 1 : -1, ArrowDown: -1 }[e.key]
    let next = null
    if (to) next = dealt[(i + to + dealt.length) % dealt.length]
    else if (e.key === 'Home') next = dealt[0]
    else if (e.key === 'End') next = dealt[dealt.length - 1]
    if (!next) return
    e.preventDefault()
    setSpotKey(next)
    elementOf(next)?.querySelector('button')?.focus()
  }

  // The cards that tell the same jobs as the one pointed at
  const kin = hot && byKey[hot]?.entries?.find((e) => e.on.length)
  const kinKeys = hot ? [...new Set((byKey[hot]?.entries || []).flatMap((e) => e.on))].filter((k) => spots[k]) : []
  const threads = d.mode === 'phone' || !spots[hot] ? [] : kinKeys.map((k) => [spots[hot].i, spots[k].i])
  const names = (list) => (list.length < 3 ? list.join(' & ') : `${list.slice(0, -1).join(', ')} & ${list[list.length - 1]}`)

  const lastCard = byKey[d.state.last]
  const note = kin ? (
    say(t.shared, { name: kin.name, cards: names(kin.on.map((k) => byKey[k].title)) })
  ) : d.mode === 'phone' && used && lastCard ? (
    <>
      <b>{lastCard.title}</b> {lastCard.words.slice(0, 3).join(', ')}
    </>
  ) : (
    <>
      <bdi className={s.fine}>{t.hint}</bdi>
      <bdi className={s.coarse}>{t.hintTouch}</bdi>
    </>
  )

  const facts = [person.label, person.where].filter(Boolean)
  // a very long job title is left to the back of the card, where there is room for it
  const printed = [facts.join('  ·  '), person.where].find((x) => x && [...x].length <= 62) || ''
  const everything = view === 'all'
  const reading = open === 'person' ? person : byKey[open]

  return (
    <div ref={root} className={`${s.root} ${fonts}`} style={m.style} data-live={d.live || undefined} data-view={view} dir={m.rtl ? 'rtl' : undefined}>
      {/* without scripts nothing can be dealt, so the name card stands at the top of the list, once */}
      <noscript>
        <style>{`.${s.table}{height:auto!important;padding-top:56px}.${s.centre}{position:relative!important;left:0!important;top:0!important;margin:0 auto!important}.${s.pair}[data-person=told]{display:block!important}.${s.pair}[data-person=told] .${s.shown},.${s.pair}[data-person=bare]{display:none!important}`}</style>
      </noscript>
      <main className={s.table} onClick={(e) => open && !e.target.closest('button, a') && close()}>
        {d.live && <Felt mode={d.mode} places={places} rtl={m.rtl} text={printed} threads={threads} />}
        {facts.length > 0 && (
          <p className={s.facts} dir="auto">
            {facts.join(' · ')}
          </p>
        )}

        <div className={s.centre} ref={centre} data-away={open === 'person' || undefined}>
          <div className={s.flip}>
            <div className={s.up}>
              <PersonFace person={person} suits={suits} as="h1" />
            </div>
            <div className={s.down} aria-hidden="true">
              <Lattice />
            </div>
          </div>
          {person.back && <button type="button" className={s.cover} onClick={() => choose('person')} aria-label={say(t.read, { name: person.title })} />}
        </div>

        {d.live && cards.length > 0 && (
          <>
            {/* always in the deck's own order, whatever the shuffle; where a card lies is only style */}
            <ul className={s.fan} onMouseLeave={() => setHot(null)}>
              {cards
                .filter((x) => spots[x.key])
                .map((x) => {
                  const p = spots[x.key]
                  return (
                    <li
                      key={x.key}
                      ref={(el) => {
                        if (el) d.cards.current.set(x.key, el)
                        else d.cards.current.delete(x.key)
                      }}
                      data-deg={p.deg.toFixed(2)}
                      data-away={open === x.key || undefined}
                      style={{ '--x': p.x.toFixed(1), '--y': p.y.toFixed(1), '--r': `${p.deg.toFixed(2)}deg`, zIndex: p.i + 1 }}
                    >
                      <div className={s.nudge} data-turner="">
                        <div className={s.up} aria-hidden="true">
                          <Face card={x} suits={suits} />
                        </div>
                        <div className={s.down} aria-hidden="true">
                          <Lattice />
                        </div>
                      </div>
                      <button
                        type="button"
                        className={s.cover}
                        data-key={x.key}
                        tabIndex={x.key === entry ? 0 : -1}
                        aria-label={`${x.title}. ${x.number} ${x.unit}. ${x.words.slice(0, 3).join(', ')}`}
                        onClick={() => choose(x.key)}
                        onKeyDown={along}
                        onMouseEnter={() => setHot(x.key)}
                        onFocus={(e) => e.target.matches(':focus-visible') && setHot(x.key)}
                        onBlur={() => setHot(null)}
                      />
                    </li>
                  )
                })}
            </ul>

            <div className={s.deck} ref={d.deckRef} data-empty={!deck.length || undefined}>
              {[2, 1, 0].map((i) => (
                <div key={i} className={s.stack} style={{ '--i': i }} hidden={deck.length <= i} aria-hidden="true">
                  <Lattice />
                </div>
              ))}
              {d.riffle > 0 && (
                <div key={`r${d.riffle}`} className={s.riffle} aria-hidden="true">
                  <Lattice />
                  <Lattice />
                </div>
              )}
              <button type="button" className={s.cover} data-deck="" onClick={deal} aria-disabled={!deck.length} aria-label={`${deck.length ? t.deal : t.empty}. ${say(t.left, { n: deck.length })}`}>
                <span className={s.count} aria-hidden="true">
                  {deck.length || ''}
                </span>
              </button>
              <span className={s.deckLabel} aria-hidden="true">
                {deck.length ? t.deal : t.empty}
              </span>
            </div>
          </>
        )}

        {d.live && (
          <>
            {!open && <p className={s.note} dir="auto">{note}</p>}
            <div className={s.controls}>
              {d.free > 0 && deck.length > 1 && (
                <button type="button" onClick={dealAll}>
                  <i data-shape="tri" />
                  {t.dealAll}
                </button>
              )}
              {cards.length > 1 && (
                <button type="button" onClick={gather} disabled={!dealt.length}>
                  <i data-shape="disc" />
                  {t.gather}
                </button>
              )}
              <button type="button" onClick={() => show('all')}>
                <i data-shape="square" />
                {t.all}
              </button>
              {byKey.messenger && (
                <button type="button" onClick={() => choose('messenger')}>
                  <i data-shape="flap" />
                  {t.touch}
                </button>
              )}
            </div>
            <p className={s.unseen} aria-live="polite">
              {d.said}
            </p>
          </>
        )}

        {reading && (
          <Reader
            key={open}
            card={reading}
            m={m}
            origin={() => (fresh.current ? d.deckRef.current : elementOf(open))}
            from={() => elementOf(open)}
            register={(fn) => (lower.current = fn)}
            onClose={close}
            onStep={step}
            go={choose}
            alone={dealt.length + (person.back ? 1 : 0) < 2}
          />
        )}
      </main>

      {/* Every card, face beside back. It is the page without scripts and on paper, and
          "Lay out every card" shows it to everyone else. */}
      <section className={s.all} ref={allRef} tabIndex={-1} aria-label={t.deck}>
        <article className={s.pair} data-person={person.back ? 'told' : 'bare'}>
          <div className={s.shown} aria-hidden={person.back}>
            <PersonFace person={person} suits={suits} as={person.back ? 'p' : everything ? 'h1' : 'h2'} />
          </div>
          {person.back && (
            <div className={s.told}>
              <PersonBack person={person} level={everything ? 1 : 2} />
            </div>
          )}
        </article>
        {cards.map((x) => (
          <article key={x.key} id={`card-${x.key}`} className={s.pair}>
            <div className={s.shown} aria-hidden="true">
              <Face card={x} suits={suits} />
            </div>
            <div className={s.told}>
              <Back card={x} m={m} full />
            </div>
          </article>
        ))}
        {d.live && (
          <button type="button" className={s.home} onClick={() => show('table')}>
            {t.table}
          </button>
        )}
      </section>
    </div>
  )
}
