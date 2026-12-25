import { useCallback, useEffect, useMemo, useState } from 'react'
import { flushSync } from 'react-dom'
import { Pixelify_Sans, Silkscreen } from 'next/font/google'
import { Inks } from './art'
import { Bits, rgb } from './bits'
import Desk from './Desk'
import Flat from './Flat'
import { readFiles } from './model'
import s from './index.module.css'

const text = Pixelify_Sans({ subsets: ['latin', 'latin-ext', 'cyrillic'], weight: '400', variable: '--font-obd-text', adjustFontFallback: false })
const small = Silkscreen({ subsets: ['latin', 'latin-ext'], weight: '400', variable: '--font-obd-small', adjustFontFallback: false })

const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i
const COLORS = { white: '#f5f5ee', black: '#121212', page: '#2b2b2e', frame: '#6a6a70' }
const TONES = { light: 0.75, medium: 0.5, dark: 0.25 }

// Rounded buttons, stepped like everything else: how far in each row of points starts, from the corner down.
const STEPS = [4, 2, 1, 1]
const pill = (ink) => {
  const b = new Bits(13, 13)
  for (let i = 0; i < 13; i++) {
    const row = Math.min(i, 12 - i)
    const from = STEPS[row] ?? 0
    const to = row ? (STEPS[row - 1] ?? 1) : 7 // the edge runs up to where the row outside it began
    for (let x = from; x < Math.max(from + 1, to); x++) b.set(x, i).set(12 - x, i)
  }
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='13' height='13' shape-rendering='crispEdges'><path fill='${ink}' d='${b.path(1)}'/></svg>`
  return `url("data:image/svg+xml,${encodeURIComponent(svg).replace(/'/g, '%27')}")`
}
const CUT = (() => {
  const corner = [[8, 0], [8, 2], [4, 2], [4, 4], [2, 4], [2, 8], [0, 8]]
  const far = (n) => (n ? `calc(100% - ${n}px)` : '100%')
  const back = [...corner].reverse()
  return `polygon(${[
    ...back.map(([x, y]) => `${x}px ${y}px`),
    ...corner.map(([x, y]) => `${far(x)} ${y}px`),
    ...back.map(([x, y]) => `${far(x)} ${far(y)}`),
    ...corner.map(([x, y]) => `${x}px ${far(y)}`),
  ].join(', ')})`
})()

export default function OneBitDesktop({ resume, settings }) {
  const m = useMemo(() => readFiles(resume, settings), [resume, settings])
  const [live, setLive] = useState(false)
  const [run, setRun] = useState(0) // starting again is a new desk
  const [only, setOnly] = useState(null)

  const { colors, inks, style } = useMemo(() => {
    const colors = Object.fromEntries(Object.entries(COLORS).map(([k, v]) => [k, HEX.test(settings?.colors?.[k] || '') ? settings.colors[k] : v]))
    const inks = { black: rgb(colors.black), white: rgb(colors.white) }
    const style = Object.fromEntries(Object.entries(colors).map(([k, v]) => [`--${k}`, v]))
    // --black and --white trade places on whatever is picked; these two never do
    style['--dark'] = colors.black
    style['--lite'] = colors.white
    style['--weave'] = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='4' height='4' shape-rendering='crispEdges'%3E%3Cpath d='M0 0h2v2H0zM2 2h2v2H2z'/%3E%3C/svg%3E")`
    style['--pill'] = pill(colors.black)
    style['--cut'] = CUT
    // the greys are small woven tiles in the two colours
    for (const [k, light] of Object.entries(TONES)) style[`--tone-${k}`] = `url("${new Bits(4, 4).tone(0, 0, 4, 4, light).url(inks.black, inks.white)}")`
    return { colors, inks, style }
  }, [settings])

  useEffect(() => {
    const before = document.body.style.background
    document.body.style.background = colors.page
    setLive(true)
    return () => {
      document.body.style.background = before
    }
  }, [colors.page])

  const print = useCallback((id) => {
    flushSync(() => setOnly(id))
    const done = () => {
      window.removeEventListener('afterprint', done)
      setOnly(null)
    }
    window.addEventListener('afterprint', done)
    window.print()
  }, [])

  return (
    <div className={`${s.root} ${text.variable} ${small.variable}`} style={style} data-live={live ? '' : undefined} dir={m.rtl ? 'rtl' : undefined}>
      <Inks.Provider value={inks}>
        <div className={s.screen}>
          {live && (
            <Desk
              key={run}
              m={m}
              pattern={TONES[settings?.pattern] ? settings.pattern : 'medium'}
              single={settings?.openWith === 'single'}
              startUp={settings?.startUp !== false}
              onPrint={print}
              onRestart={() => setRun((n) => n + 1)}
            />
          )}
        </div>
        <div className={s.pages}>
          <Flat m={m} only={only} />
        </div>
      </Inks.Provider>
    </div>
  )
}
