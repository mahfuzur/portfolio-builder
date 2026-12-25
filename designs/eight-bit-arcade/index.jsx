import { useEffect, useMemo, useRef, useState } from 'react'
import { Pixelify_Sans, Press_Start_2P } from 'next/font/google'
import Article from './Article'
import Game from './Game'
import { model } from './levels'
import s from './index.module.css'

const press = Press_Start_2P({ subsets: ['latin', 'latin-ext', 'cyrillic', 'greek'], weight: '400', variable: '--font-press', adjustFontFallback: false })
const pix = Pixelify_Sans({ subsets: ['latin', 'latin-ext', 'cyrillic'], weight: ['400', '600'], variable: '--font-pix', adjustFontFallback: false })

const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i
const COLORS = { black: '#0b0b12', white: '#f4f4e8', red: '#e4453a', cyan: '#3ac7e0', yellow: '#f7d038', green: '#4cc45a' }

// Runs before the first paint: with scripts on, the text waits off screen for the game instead of flashing by.
// If the game has not started after eight seconds the text comes back.
const EARLY = `(function(r){r.setAttribute('data-wait','');setTimeout(function(){if(!r.hasAttribute('data-view'))r.removeAttribute('data-wait')},8000)})(document.currentScript.parentNode)`

export default function EightBitArcade({ resume, settings }) {
  const m = useMemo(() => model(resume, settings), [resume, settings])
  const palette = useMemo(
    () => Object.fromEntries(Object.entries(COLORS).map(([k, v]) => [k === 'black' ? 'k' : k[0], HEX.test(settings?.colors?.[k] || '') ? settings.colors[k] : v])),
    [settings]
  )
  const [view, setView] = useState(null) // 'game', 'read', or nothing until the page runs
  const [canPlay, setCanPlay] = useState(true)
  const back = useRef(null)

  useEffect(() => {
    const able = Boolean(document.createElement('canvas').getContext?.('2d'))
    setCanPlay(able)
    setView(able && settings?.start !== 'read' ? 'game' : 'read')
  }, [settings])

  useEffect(() => {
    const before = document.body.style.background
    document.body.style.background = palette.k
    return () => {
      document.body.style.background = before
    }
  }, [palette])

  const read = () => {
    setView('read')
    window.scrollTo(0, 0)
    requestAnimationFrame(() => back.current?.querySelector('[data-back]')?.focus({ preventScroll: true }))
  }
  useEffect(() => {
    if (view !== 'read' || !canPlay) return
    const onKey = (e) => e.key === 'Escape' && setView('game')
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [view, canPlay])

  const style = Object.fromEntries(Object.entries(palette).map(([k, v]) => [`--${k}`, v]))
  return (
    <div className={`${s.root} ${press.variable} ${pix.variable}`} style={style} data-view={view || undefined} suppressHydrationWarning>
      <script dangerouslySetInnerHTML={{ __html: EARLY }} />
      {view && canPlay && <Game m={m} palette={palette} settings={settings} on={view === 'game'} onRead={read} />}
      <div className={s.text} ref={back}>
        <Article m={m} open={view !== 'game'} onBack={view === 'read' && canPlay ? () => setView('game') : null} />
      </div>
    </div>
  )
}
