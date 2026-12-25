// A card taken from the rack: it rises out of its pocket, comes forward, and spins half a turn to show its back.
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import Front from './Front'
import Back from './Back'
import s from './cards.module.css'

const LIFT = 190
const TURN = 500
const useIsoLayout = typeof window === 'undefined' ? useEffect : useLayoutEffect

export default function Opened({ card, from, sender, onClosed }) {
  const box = useRef(null)
  const flyer = useRef(null)
  const flip = useRef(null)
  const scrim = useRef(null)
  const foot = useRef(null)
  const away = useRef(null)
  const runs = useRef([])
  const closing = useRef(false)
  const [settled, setSettled] = useState(false)

  useIsoLayout(() => {
    const d = box.current
    d.showModal()
    // the name and the message are read out as focus arrives here
    away.current.focus({ preventScroll: true })
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setSettled(true)
      return () => d.close()
    }
    const to = flyer.current.getBoundingClientRect()
    const dx = from.left + from.width / 2 - (to.left + to.width / 2)
    const dy = from.top + from.height / 2 - (to.top + to.height / 2)
    const sx = from.width / to.width
    const sy = from.height / to.height
    const all = LIFT + TURN
    const mid = LIFT / all
    const opts = { duration: all, fill: 'both', easing: 'linear' }
    const soft = 'cubic-bezier(.4,.05,.25,1)'
    runs.current = [
      flyer.current.animate(
        [
          { transform: `translate(${dx}px, ${dy}px) scale(${sx}, ${sy})`, easing: 'cubic-bezier(.3,0,.4,1)' },
          { transform: `translate(${dx}px, ${dy - from.height * 0.34}px) scale(${sx * 1.05}, ${sy * 1.05})`, offset: mid, easing: soft },
          { transform: 'translate(0px, 0px) scale(1, 1)' },
        ],
        opts
      ),
      flip.current.animate([{ transform: 'rotateY(0deg)' }, { transform: 'rotateY(0deg)', offset: mid, easing: soft }, { transform: 'rotateY(180deg)' }], opts),
      scrim.current.animate([{ opacity: 0 }, { opacity: 1 }], opts),
      foot.current.animate([{ opacity: 0 }, { opacity: 0, offset: 0.8 }, { opacity: 1 }], opts),
    ]
    let gone = false
    runs.current[0].finished.then(() => !gone && !closing.current && setSettled(true)).catch(() => {})
    return () => {
      gone = true
      runs.current.forEach((a) => a.cancel())
      d.close()
    }
  }, [from])

  const close = () => {
    if (closing.current) return
    closing.current = true
    if (!runs.current.length) return onClosed()
    setSettled(false)
    runs.current.forEach((a) => {
      a.updatePlaybackRate(-1.15)
      a.play()
    })
    runs.current[0].finished.then(onClosed).catch(() => {})
  }

  const id = `open-${card.id}`
  return (
    <dialog
      ref={box}
      className={s.dialog}
      aria-labelledby={`${id}-title`}
      aria-describedby={`${id}-text`}
      data-settled={settled || undefined}
      onCancel={(e) => {
        e.preventDefault()
        close()
      }}
      onClick={(e) => !e.target.closest('[data-card]') && close()}
    >
      <div ref={scrim} className={s.scrim} />
      <div className={s.table}>
        <div ref={flyer} className={s.flyer} data-card="" data-kind={card.kind}>
          <div ref={flip} className={s.flip}>
            <div className={s.front} aria-hidden="true">
              <Front card={card} id={id} stretch />
            </div>
            <div className={s.back}>
              <Back card={card} id={id} sender={sender} titleId={`${id}-title`} textId={`${id}-text`} />
            </div>
          </div>
        </div>
        <div ref={foot} className={s.foot}>
          <button type="button" className={s.away} onClick={close} ref={away}>
            Put it back
          </button>
        </div>
      </div>
    </dialog>
  )
}
