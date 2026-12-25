// The painting behind the conversation. It is painted afresh for each scene and each size of window.
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { frame, paint, slots } from './places'
import s from './novel.module.css'

const useLayout = typeof window === 'undefined' ? useEffect : useLayoutEffect

export default function Backdrop({ scene, colors, mirror, box, opening, tags, onTag, onPainted }) {
  const sheet = useRef(null)
  const glow = useRef(null)
  const [size, setSize] = useState(null)

  // the size of the window, and how much of it the text box leaves
  useLayout(() => {
    const el = sheet.current.parentElement
    let timer
    const measure = () => {
      const style = box.current && getComputedStyle(box.current)
      const low = style ? parseFloat(style.minHeight) || 0 : 0
      const inset = style ? parseFloat(style.marginBottom) || 0 : 0
      const next = { w: el.clientWidth, h: el.clientHeight, clear: Math.max(120, el.clientHeight - low - inset) }
      setSize((was) => (was && was.w === next.w && was.h === next.h && was.clear === next.clear ? was : next))
    }
    measure()
    const watch = new ResizeObserver(() => {
      clearTimeout(timer)
      timer = setTimeout(measure, 120)
    })
    watch.observe(el)
    return () => {
      clearTimeout(timer)
      watch.disconnect()
    }
  }, [box])

  const { place, time, variant, things, chosen, thing, open } = scene
  const key = [place, time, variant, things, chosen, thing, open].join('|')
  useLayout(() => {
    if (!size?.w || !size.h) return
    const ratio = Math.min(2, window.devicePixelRatio || 1)
    const draw = (canvas, more) => {
      if (!canvas) return
      canvas.width = Math.round(size.w * ratio)
      canvas.height = Math.round(size.h * ratio)
      paint(canvas, { place, time, variant, things, chosen, thing, open, colors, ratio, clear: size.clear, mirror, ...more })
    }
    try {
      draw(sheet.current)
      draw(glow.current, { only: 'light' })
    } catch {
      // without a canvas the colour of dusk stays behind the words, which are all still there
    }
    onPainted?.()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, size, colors, mirror, opening])

  let marks = null
  if (tags && things && size?.w) {
    const g = frame(size.w, size.h, size.clear)
    marks = slots(g.shape, things.length).map(([x, y, k], i) => {
      const at = (x - g.left) * g.scale
      return (
        <button key={i} type="button" tabIndex={-1} aria-hidden="true" className={s.mark} data-hot={tags.hot === i || undefined} style={{ left: mirror ? size.w - at : at, top: (y - 46 * k) * g.scale }} onClick={() => onTag(i)}>
          <span>{i + 1}</span>
        </button>
      )
    })
  }

  return (
    <div className={s.backdrop}>
      <canvas ref={sheet} role="img" aria-label={scene.picture} />
      {opening && <canvas ref={glow} className={s.glow} aria-hidden="true" />}
      {marks}
    </div>
  )
}
