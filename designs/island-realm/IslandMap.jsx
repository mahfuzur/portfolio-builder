import { useEffect, useRef, useState } from 'react'
import { COAST, ROUTE, SHALLOWS } from './map-data'
import { PATH } from './places'
import s from './island.module.css'

// The site's navigation is a map of the island. On small screens it folds into a button.
export default function IslandMap({ places, here, live, goTo, peek, walkerRef }) {
  const [open, setOpen] = useState(false)
  const root = useRef(null)
  const wait = useRef(0)

  useEffect(() => {
    if (!open) return
    const away = (e) => (e.key === 'Escape' || (e.type === 'pointerdown' && !root.current.contains(e.target))) && setOpen(false)
    window.addEventListener('keydown', away)
    window.addEventListener('pointerdown', away)
    return () => {
      window.removeEventListener('keydown', away)
      window.removeEventListener('pointerdown', away)
    }
  }, [open])
  useEffect(() => () => clearTimeout(wait.current), [])

  const pick = (e, i) => {
    e.preventDefault()
    clearTimeout(wait.current)
    setOpen(false)
    goTo(i)
  }
  // the walker follows keyboard focus along the list, once it rests on a name
  const focus = (e, i) => {
    clearTimeout(wait.current)
    if (live && e.currentTarget.matches(':focus-visible')) wait.current = setTimeout(() => peek(i), 260)
  }

  return (
    <nav ref={root} className={s.map} data-open={open || undefined} aria-label="Places on the island">
      <button type="button" className={s.mapButton} aria-expanded={open} aria-label={open ? 'Close the map' : 'Open the map'} onClick={() => setOpen((o) => !o)}>
        <svg viewBox="-27 -24 54 48" width="28" height="25" aria-hidden="true">
          {open ? <path d="M-13-13L13 13M13-13L-13 13" stroke="currentColor" strokeWidth="5" strokeLinecap="round" /> : <><path d={COAST} fill="currentColor" /><path d="M-7 13C2 16 14 10 12 0S-8-8-14-2" fill="none" stroke="var(--card)" strokeWidth="2.6" strokeLinecap="round" /><circle cx="-14" cy="-2" r="4.6" className={s.me} stroke="var(--card)" strokeWidth="1.6" /></>}
        </svg>
      </button>
      <div className={s.mapBody}>
        <svg viewBox="-28 -24 54 47" aria-hidden="true">
          <path d={SHALLOWS} className={s.shallows} />
          <path d={COAST} className={s.coast} />
          <path d="M-9-12l3-6 2 3 2-5 4 8z" className={s.peak} />
          <path d={ROUTE} className={s.route} />
          {places.map((p, i) => i > 0 && (
            <g key={p.id} className={s.spot} data-on={(live && i === here) || undefined} onClick={(e) => pick(e, i)}>
              <title>{p.name}</title>
              <circle cx={PATH[p.at][0]} cy={PATH[p.at][1]} r="2.8" fill="transparent" />
              <circle cx={PATH[p.at][0]} cy={PATH[p.at][1]} r="1.2" />
            </g>
          ))}
          <g ref={walkerRef} className={s.me} transform={`translate(${PATH[0]})`} style={live ? undefined : { display: 'none' }}>
            <circle r="3.1" opacity="0.25" />
            <circle r="1.7" stroke="#fff" strokeWidth="0.6" />
          </g>
        </svg>
        <ul>
          {places.map((p, i) => (
            <li key={p.id}>
              <a href={`#${p.id}`} aria-current={live && here === i ? 'location' : undefined} onFocus={(e) => focus(e, i)} onBlur={() => clearTimeout(wait.current)} onClick={(e) => pick(e, i)}>
                <bdi>{p.name}</bdi>
              </a>
            </li>
          ))}
        </ul>
      </div>
    </nav>
  )
}
