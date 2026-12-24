// The frame around every gallery page: fonts, colours, the bar at the top and the note at the bottom.
import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import { sans, serif } from './fonts'
import s from './gallery.module.css'

const THEMES = ['light', 'dark', 'system']
const KEY = 'portfolio-builder-theme'
// Runs before the page is painted, so a saved choice never flashes the other theme first.
const early = `try{var t=localStorage.getItem('${KEY}');if(t==='light'||t==='dark')document.documentElement.dataset.theme=t}catch(e){}`

export default function Shell({ total, built, children }) {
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
        <Link href="/" className={s.mark}>
          Portfolio Builder
        </Link>
        <span className={s.tally}>
          {total} designs · {built} built
        </span>
        <div className={`${s.seg} ${s.theme}`} role="group" aria-label="Theme">
          {THEMES.map((t) => (
            <button key={t} type="button" aria-pressed={theme === t} onClick={() => choose(t)}>
              {t}
            </button>
          ))}
        </div>
      </header>
      {children}
      <footer className={s.foot}>
        <p>Open source under the MIT licence. Take a design, fill it with your résumé, host it yourself.</p>
        <p>Every person shown in a demo is invented.</p>
      </footer>
    </div>
  )
}
