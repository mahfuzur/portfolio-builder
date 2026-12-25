import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Back, Face, Figure, Lattice, PersonBack, PersonFace } from './Card'
import { calm, middle } from './useDealer'
import s from './card-spread.module.css'

const useIsoLayout = typeof window === 'undefined' ? useEffect : useLayoutEffect

// The chosen card: it lifts from where it lay, turns over and doubles in size. A card with
// much on its back is laid flat, on its side, and its back scrolls.
//
// `origin` is the element it lifts from (its place in the arc, or the deck) and `from` the
// place it goes back to; `register` hands the parent a way to put it down, which resolves
// when the card is there.
export function Reader({ card, m, origin, from, register, onClose, onStep, go, alone }) {
  const { t, person, suits } = m
  const root = useRef(null)
  const turner = useRef(null)
  const sheet = useRef(null)
  const [face, setFace] = useState(false)
  const isPerson = card === person
  const flat = card.long

  // how the card looks from here when it is still lying there
  const lying = (el) => {
    const box = root.current
    if (!el || !box) return null
    const a = middle(el)
    const b = middle(box)
    const across = box.offsetWidth > box.offsetHeight // on a phone nothing is laid flat
    const deg = parseFloat(el.dataset.deg) || 0
    return {
      translate: `${a.x - b.x}px ${a.y - b.y}px`,
      rotate: `${across ? deg - 90 : deg}deg`,
      scale: String(el.offsetWidth / (across ? box.offsetHeight : box.offsetWidth)),
    }
  }

  useIsoLayout(() => {
    const start = calm() ? null : lying(origin())
    if (start) {
      root.current.animate([start, { translate: '0px 0px', rotate: '0deg', scale: '1' }], { duration: 760, easing: 'cubic-bezier(.3,.05,.15,1)' })
      turner.current.animate([{ transform: 'rotateY(0deg)' }, { transform: 'rotateY(0deg)', offset: 0.08 }, { transform: 'rotateY(180deg)' }], { duration: 700, easing: 'cubic-bezier(.4,.05,.25,1)' })
    }
    root.current.focus({ preventScroll: true })
    register(async () => {
      const end = calm() ? null : lying(from())
      if (!end || !root.current) return
      const moves = [
        root.current.animate([{ translate: '0px 0px', rotate: '0deg', scale: '1' }, end], { duration: 460, easing: 'cubic-bezier(.45,0,.3,1)', fill: 'forwards' }),
        turner.current.animate([{ transform: 'rotateY(0deg)' }], { duration: 400, easing: 'cubic-bezier(.45,0,.3,1)', fill: 'forwards' }),
      ]
      await Promise.all(moves.map((x) => x.finished.catch(() => {})))
    })
  }, [])

  const onKey = (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return
    const fwd = m.rtl ? 'ArrowLeft' : 'ArrowRight'
    const bwd = m.rtl ? 'ArrowRight' : 'ArrowLeft'
    if (e.key === fwd) onStep(1)
    else if (e.key === bwd) onStep(-1)
    else if (e.key === 'ArrowDown') sheet.current?.scrollBy({ top: 90 })
    else if (e.key === 'ArrowUp') sheet.current?.scrollBy({ top: -90 })
    else return
    e.preventDefault()
  }

  return (
    <div className={s.reader} data-flat={flat || undefined} data-face={face || undefined} role="dialog" aria-label={card.title} onKeyDown={onKey} onClick={(e) => e.stopPropagation()}>
      <div className={s.lift} ref={root} tabIndex={-1}>
        <div className={s.shade} />
        <div className={s.turner} ref={turner}>
          <div className={s.front} aria-hidden={!face}>
            {isPerson ? <PersonFace person={person} suits={suits} /> : <Face card={card} suits={suits} />}
          </div>
          <div className={s.rear} inert={face}>
            <Lattice>
              <div className={s.sheet} ref={sheet} tabIndex={0} role="group" aria-label={card.title}>
                {isPerson ? <PersonBack person={person} /> : <Back card={card} m={m} go={go} />}
                {/* fills what a short back leaves empty, and gives way to a long one */}
                <div className={s.tail} style={{ '--own': `var(--${card.color || 'vermilion'})` }}>
                  <Figure name={card.figure || 'person'} suits={suits} />
                </div>
              </div>
            </Lattice>
          </div>
        </div>
      </div>
      <div className={s.tools}>
        {!alone && (
          <button type="button" className={s.arrow} onClick={() => onStep(-1)} aria-label={t.before}>
            <svg viewBox="0 0 20 20" aria-hidden="true">
              <path d="M14 2v16L4 10z" />
            </svg>
          </button>
        )}
        <button type="button" onClick={() => setFace((f) => !f)}>
          {t.turn}
        </button>
        <button type="button" onClick={onClose}>
          {t.put}
        </button>
        {!alone && (
          <button type="button" className={s.arrow} onClick={() => onStep(1)} aria-label={t.after}>
            <svg viewBox="0 0 20 20" aria-hidden="true">
              <path d="M6 2v16l10-8z" />
            </svg>
          </button>
        )}
      </div>
    </div>
  )
}
