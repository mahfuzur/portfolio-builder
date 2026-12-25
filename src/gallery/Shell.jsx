// The frame around every gallery page: fonts, colours, the bar at the top and the note at the bottom.
import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import { sans, serif } from './fonts'
import { Mark, Monitor, Moon, Sun } from './Icons'
import s from './gallery.module.css'

const THEMES = [
  ['light', 'Light theme', Sun],
  ['dark', 'Dark theme', Moon],
  ['system', 'Follow this device', Monitor],
]
const KEY = 'portfolio-builder-theme'
export const DENSITY = 'portfolio-builder-density'
// Runs before the page is painted, so a saved choice never flashes the other theme or the other card size first.
const early = `try{var d=document.documentElement,t=localStorage.getItem('${KEY}');if(t==='light'||t==='dark')d.dataset.theme=t;if(localStorage.getItem('${DENSITY}')==='compact')d.dataset.density='compact'}catch(e){}`

export default function Shell({ children }) {
  const ref = useRef(null)
  const [theme, setTheme] = useState('system')

  // pick up a choice made on an earlier visit
  useEffect(() => {
    const saved = document.documentElement.dataset.theme
    if (saved === 'light' || saved === 'dark') setTheme(saved)
  }, [])

  // the page behind takes the gallery's colour, so nothing else shows when the page is pulled past its end
  useEffect(() => {
    const paint = () => {
      document.body.style.background = getComputedStyle(ref.current).getPropertyValue('--bg')
    }
    const before = document.body.style.background
    const system = window.matchMedia('(prefers-color-scheme: dark)')
    paint()
    system.addEventListener('change', paint)
    return () => {
      system.removeEventListener('change', paint)
      document.body.style.background = before
    }
  }, [theme])

  const choose = (next) => {
    if (next === 'system') delete document.documentElement.dataset.theme
    else document.documentElement.dataset.theme = next
    try {
      if (next === 'system') localStorage.removeItem(KEY)
      else localStorage.setItem(KEY, next)
    } catch {
      // storage can be switched off; the choice then lasts for this visit only
    }
    setTheme(next)
  }

  return (
    <div ref={ref} className={`${s.shell} ${sans.variable} ${serif.variable}`}>
      <script dangerouslySetInnerHTML={{ __html: early }} />
      <header className={s.bar}>
        <div className={s.barIn}>
          <Link href="/" className={s.mark}>
            <Mark />
            Portfolio Builder
          </Link>
          <nav className={s.nav} aria-label="Main">
            <Link href="/#designs">Designs</Link>
            <Link href="/#how">How it works</Link>
          </nav>
          <div className={`${s.toggle} ${s.theme}`} role="group" aria-label="Theme">
            {THEMES.map(([key, label, Icon]) => (
              <button key={key} type="button" aria-pressed={theme === key} aria-label={label} title={label} onClick={() => choose(key)}>
                <Icon />
              </button>
            ))}
          </div>
        </div>
      </header>
      {children}
      <footer className={s.foot}>
        <div className={s.footIn}>
          <div className={s.footAbout}>
            <p className={s.mark}>
              <Mark />
              Portfolio Builder
            </p>
            <p>Open-source portfolio designs. Take one, fill it with your résumé and host it yourself.</p>
          </div>
          <nav className={s.footNav} aria-label="Footer">
            <Link href="/#designs">All designs</Link>
            <Link href="/#how">How it works</Link>
          </nav>
          <p className={s.footNote}>MIT licence. Every person shown in a demo is invented.</p>
        </div>
      </footer>
    </div>
  )
}
