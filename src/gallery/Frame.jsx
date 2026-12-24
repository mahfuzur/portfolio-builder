// A live demo inside the gallery: the real page in a frame, at desktop, tablet or phone size, scaled to fit.
import { useEffect, useRef, useState } from 'react'
import s from './gallery.module.css'

const SIZES = { desktop: [1280, 800], tablet: [820, 1180], phone: [390, 760] }
const TALLEST = 800 // a frame never stands taller than this on the page

export default function Frame({ slug, name }) {
  const [size, setSize] = useState('desktop')
  const [width, setWidth] = useState(0)
  const box = useRef(null)

  useEffect(() => {
    const ro = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width))
    ro.observe(box.current)
    return () => ro.disconnect()
  }, [])

  const [w, h] = SIZES[size]
  const scale = width ? Math.min(1, width / w, TALLEST / h) : 0
  return (
    <div className={s.frame}>
      <div className={s.frameBar}>
        <div className={s.seg} role="group" aria-label="Demo size">
          {Object.keys(SIZES).map((k) => (
            <button key={k} type="button" aria-pressed={size === k} onClick={() => setSize(k)}>
              {k}
            </button>
          ))}
        </div>
        <a className={s.open} href={`/demo/${slug}`}>
          Open full screen
        </a>
      </div>
      <div ref={box} className={s.stage}>
        {scale > 0 && (
          <div className={s.screen} style={{ width: w * scale, height: h * scale }}>
            <iframe src={`/demo/${slug}`} title={`${name}, live demo`} style={{ width: w, height: h, transform: `scale(${scale})` }} />
          </div>
        )}
      </div>
    </div>
  )
}
