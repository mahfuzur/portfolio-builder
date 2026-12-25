// The dot-matrix display: two lines of dots, eleven dots high each.
// Doto is drawn on a five by seven grid, ten dots to the em, so its letters sit exactly on the
// unlit dots behind them. Scripts Doto does not have are drawn from a Noto face onto finer dots.
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import s from './pinball.module.css'

const useLayout = typeof window === 'undefined' ? useEffect : useLayoutEffect
const LATIN = /^[\u0020-\u024f\u2010-\u2026\u20ac\u2122]*$/

// one line; when it is wider than the display it runs along it, one dot at a time
export function Line({ text, as: Tag = 'p', className = '', still, rtl, reveal = 1, size }) {
  const box = useRef(null)
  const run = useRef(null)
  const [dots, setDots] = useState(0)
  const [wide, setWide] = useState(0)
  const latin = LATIN.test(text)

  useLayout(() => {
    const el = run.current?.firstElementChild
    if (!el) return
    const measure = () => {
      const dot = parseFloat(getComputedStyle(box.current).fontSize) / 10
      const w = el.getBoundingClientRect().width / box.current.getBoundingClientRect().width
      setDots(w > 1.004 ? Math.round((w * box.current.clientWidth) / dot) + 14 : 0)
    }
    measure()
    let gone = false
    document.fonts?.ready.then(() => !gone && box.current && measure())
    return () => {
      gone = true
    }
  }, [text, size, wide])

  const moving = dots > 0 && !still
  const one = latin ? text : <Dots text={text} size={size} onWidth={setWide} />
  return (
    <Tag className={`${s.dotline} ${className}`} ref={box} data-wrap={(dots > 0 && still) || undefined} data-rtl={rtl || undefined}>
      {!latin && <span className={s.sr}>{text}</span>}
      <span
        className={s.run}
        ref={run}
        aria-hidden={latin ? undefined : true}
        data-moving={moving || undefined}
        key={moving ? text : 'still'}
        style={{ '--n': dots, '--steps': `steps(${dots || 1})`, '--sec': `${(dots / 34).toFixed(1)}s`, clipPath: reveal < 1 ? `inset(0 ${rtl ? 0 : (1 - reveal) * 100}% 0 ${rtl ? (1 - reveal) * 100 : 0}%)` : undefined }}
      >
        <span>{one}</span>
        {moving && <span aria-hidden="true">{one}</span>}
      </span>
    </Tag>
  )
}

const ROWS = 22
function Dots({ text, size, onWidth }) {
  const ref = useRef(null)
  useEffect(() => {
    const c = ref.current
    let gone = false
    const draw = () => {
      if (gone) return
      const css = getComputedStyle(c)
      const cell = parseFloat(css.fontSize) / 20
      const font = `700 18px ${css.fontFamily}`
      const off = document.createElement('canvas')
      const x = off.getContext('2d', { willReadFrequently: true })
      x.font = font
      const cols = Math.max(2, Math.ceil(x.measureText(text).width) + 2)
      off.width = cols
      off.height = ROWS
      x.font = font
      x.textBaseline = 'alphabetic'
      x.fillText(text, 1, 17)
      const { data } = x.getImageData(0, 0, cols, ROWS)
      const k = window.devicePixelRatio || 1
      c.width = Math.round(cols * cell * k)
      c.height = Math.round(ROWS * cell * k)
      c.style.width = `${cols * cell}px`
      const g = c.getContext('2d')
      g.scale(k, k)
      g.fillStyle = css.color
      g.beginPath()
      for (let j = 0; j < ROWS; j++)
        for (let i = 0; i < cols; i++)
          if (data[(j * cols + i) * 4 + 3] > 105) {
            g.moveTo((i + 1) * cell, (j + 0.5) * cell)
            g.arc((i + 0.5) * cell, (j + 0.5) * cell, cell * 0.46, 0, 7)
          }
      g.fill()
      onWidth(cols)
    }
    draw()
    // the Noto file is fetched only now that it is known to be needed
    document.fonts?.load(`700 18px ${getComputedStyle(c).fontFamily}`, text).then(draw, () => {})
    return () => {
      gone = true
    }
  }, [text, size, onWidth])
  return <canvas ref={ref} className={s.glyphs} />
}
