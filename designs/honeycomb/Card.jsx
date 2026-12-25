// The wax card that spreads out from a cell. On a phone it is a sheet from the bottom of the screen.
import { useEffect, useLayoutEffect, useRef } from 'react'
import { plainUrl } from '../../lib/format'
import s from './honeycomb.module.css'

const useIsoLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect
const GAP = 12

export function CardText({ c, Heading = 'h3' }) {
  return (
    <>
      <p className={s.kicker}>
        <span>{c.kicker}</span>
        {c.when && <span>{c.when}</span>}
      </p>
      <Heading className={s.title}>{c.title}</Heading>
      {c.under && <p className={s.underTitle}>{c.under}</p>}
      {c.text?.map((t, i) => (
        <p key={i}>{t}</p>
      ))}
      {c.points?.length > 0 && (
        <ul className={s.points}>
          {c.points.map((t, i) => (
            <li key={i}>{t}</li>
          ))}
        </ul>
      )}
      {c.tags?.length > 0 && <p className={s.tags}>{c.tags.join(' · ')}</p>}
      {c.url && (
        <p>
          <a className={s.out} href={c.url}>
            {plainUrl(c.url)}
          </a>
        </p>
      )}
    </>
  )
}

export default function Card({ c, id, side, sheet, onClose, onGo }) {
  const ref = useRef(null)

  // Placed before it is painted: on the side that points away from its cluster if there is room, and never past an edge.
  useIsoLayoutEffect(() => {
    const card = ref.current
    const cell = card.parentElement
    const place = () => {
      const box = cell.getBoundingClientRect()
      if (sheet) {
        for (const k of ['left', 'top', 'width']) card.style[k] = ''
        // keep the tapped cell in sight above the sheet
        const over = box.bottom + 16 - (window.innerHeight - card.offsetHeight)
        if (over > 0) window.scrollBy({ top: Math.min(over, Math.max(0, box.top - 12)), behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
        return
      }
      const vw = document.documentElement.clientWidth
      const vh = window.innerHeight
      const edge = box.width / 2 - 2
      const room = { left: box.left + 2 - GAP * 2, right: vw - box.right + 2 - GAP * 2 }
      const other = side === 'left' ? 'right' : 'left'
      const to = room[side] >= 300 || room[side] >= room[other] ? side : other
      const width = Math.min(352, Math.max(room[to], 260))
      card.style.width = `${width}px`
      const height = card.offsetHeight
      const middle = box.top + box.height / 2
      const top = Math.max(GAP, Math.min(middle - height / 2, vh - height - GAP))
      card.dataset.side = to
      card.style.left = `${box.width / 2 + (to === 'right' ? edge + GAP : -edge - GAP - width)}px`
      card.style.top = `${top - box.top}px`
      card.style.setProperty('--neck', `${Math.max(26, Math.min(middle - top, height - 26))}px`)
    }
    place()
    window.addEventListener('resize', place)
    return () => window.removeEventListener('resize', place)
  }, [c, side, sheet])

  // for its first moments the card lets the pointer through, so a hand sweeping along a row goes from cell to cell
  useEffect(() => {
    const card = ref.current
    const t = setTimeout(() => (card.dataset.solid = ''), 320)
    return () => clearTimeout(t)
  }, [])

  return (
    <div ref={ref} id={id} className={s.card} role="group" aria-label={c.title}>
      <div className={s.scroll}>
        <CardText c={c} />
        {c.kin?.length > 0 && (
          <div className={s.kin}>
            <p>{c.section === 'experience' ? 'Projects built against this cell' : c.kin[0].how === 'named' ? 'Grew from the work at' : 'Begun during the years at'}</p>
            {c.kin.map((k) => (
              <button key={k.id} type="button" onClick={() => onGo(k.id)}>
                {k.title}
              </button>
            ))}
          </div>
        )}
      </div>
      {/* from the keyboard Escape closes a card, so that Tab leads on to the next cluster */}
      <button type="button" className={s.close} tabIndex={-1} onClick={onClose} aria-label="Close">
        <svg viewBox="0 0 20 20" aria-hidden="true">
          <path d="M5 5l10 10M15 5L5 15" />
        </svg>
      </button>
    </div>
  )
}
