// The frame around every gallery page: fonts, colours, the bar at the top and the note at the bottom.
import Link from 'next/link'
import { useEffect, useRef } from 'react'
import { sans, serif } from './fonts'
import s from './gallery.module.css'

export default function Shell({ total, built, children }) {
  const ref = useRef(null)
  // the page behind takes the gallery's colour, so nothing else shows when the page is pulled past its end
  useEffect(() => {
    const before = document.body.style.background
    document.body.style.background = getComputedStyle(ref.current).getPropertyValue('--bg')
    return () => {
      document.body.style.background = before
    }
  }, [])
  return (
    <div ref={ref} className={`${s.shell} ${sans.variable} ${serif.variable}`}>
      <header className={s.bar}>
        <Link href="/" className={s.mark}>
          Portfolio Builder
        </Link>
        <span className={s.tally}>
          {total} designs · {built} built
        </span>
      </header>
      {children}
      <footer className={s.foot}>
        <p>Open source under the MIT licence. Take a design, fill it with your résumé, host it yourself.</p>
        <p>Every person shown in a demo is invented.</p>
      </footer>
    </div>
  )
}
