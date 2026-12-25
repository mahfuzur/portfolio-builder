// Text set in a circle. Two floats cut the lines to the curve; the block is then moved down until it is centred,
// in the largest of a few sizes that goes in. A text that is still too long scrolls.
import { useEffect, useLayoutEffect, useRef } from 'react'
import s from './round.module.css'

const useBefore = typeof window === 'undefined' ? useEffect : useLayoutEffect
const PAD = 0.045 // paper left clear along the rim, as a part of the width
const STEPS = [1.26, 1.18, 1.1, 1.04, 0.98, 0.92, 0.87]

// what lies outside the circle in the left half, in per cent of that half; the right half is its mirror image
const edge = (flip) => {
  const pts = []
  for (let i = 0; i <= 40; i++) {
    const y = i / 40
    const r = 0.5 - PAD
    const dy = Math.abs(y - 0.5)
    const x = dy >= r ? 1 : 1 - Math.sqrt(r * r - dy * dy) / 0.5
    pts.push(`${((flip ? 1 - x : x) * 100).toFixed(2)}% ${(y * 100).toFixed(1)}%`)
  }
  const side = flip ? '100%' : '0%'
  return `polygon(${side} 0%, ${pts.join(', ')}, ${side} 100%)`
}
const LEFT = edge(false)
const RIGHT = edge(true)

export default function Round({ children, stamp, foot, dir }) {
  const box = useRef(null)
  const words = useRef(null)
  const text = useRef(null)

  useBefore(() => {
    const el = box.current
    const fit = () => {
      const side = el.clientWidth
      if (!side) return // the small layout is on
      const base = Math.min(19, Math.max(14.5, side * 0.0485))
      const low = side - foot
      el.removeAttribute('data-long')
      el.scrollTop = 0
      let good = false
      for (const k of STEPS) {
        el.style.fontSize = `${Math.max(13, base * k).toFixed(2)}px`
        let top = side * 0.16
        let high = 0
        for (let i = 0; i < 6; i++) {
          words.current.style.paddingTop = `${top.toFixed(1)}px`
          high = text.current.offsetHeight
          const next = Math.max(side * 0.075, (side * 0.05 + low - high) / 2)
          if (Math.abs(next - top) < 1) break
          top = next
        }
        good = top + high <= low + 1 && text.current.scrollWidth <= side
        if (good) break
      }
      if (!good) {
        words.current.style.paddingTop = ''
        el.style.fontSize = `${Math.max(13, base * 0.9).toFixed(2)}px`
        el.setAttribute('data-long', '')
      }
      if (good) el.removeAttribute('tabindex')
      else el.setAttribute('tabindex', '0')
    }
    fit()
    let here = true
    document.fonts?.ready.then(() => here && fit())
    const watch = new ResizeObserver(fit)
    watch.observe(el)
    return () => {
      here = false
      watch.disconnect()
    }
  }, [stamp, foot])

  return (
    <div ref={box} className={s.round} dir={dir}>
      <i className={s.left} style={{ shapeOutside: LEFT }} aria-hidden="true" />
      <i className={s.right} style={{ shapeOutside: RIGHT }} aria-hidden="true" />
      <div ref={words} className={s.words}>
        <div ref={text} key={stamp} className={s.text}>
          {children}
        </div>
      </div>
    </div>
  )
}
