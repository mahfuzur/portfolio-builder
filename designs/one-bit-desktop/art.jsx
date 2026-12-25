// The drawn parts: icons, the still lifes, the ruler of years and the dithered photo.
import { createContext, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { isWhite } from './bits'
import { iconPaths, tokenPaths } from './icons'
import { arrange, still } from './solids'
import s from './papers.module.css'

// { black, white } as [r, g, b], for pictures that are drawn as bitmaps
export const Inks = createContext({ black: [18, 18, 18], white: [245, 245, 238] })
export const useBefore = typeof window === 'undefined' ? useEffect : useLayoutEffect

function Paths({ paths, size, points }) {
  return (
    <svg width={size} height={size} viewBox={`0 0 ${points} ${points}`} shapeRendering="crispEdges" aria-hidden="true">
      <path d={paths.paper} fill="var(--white)" />
      <path d={paths.ink} fill="var(--black)" />
    </svg>
  )
}
export const Icon = ({ kind, variant }) => <Paths paths={iconPaths(kind, variant)} size={64} points={32} />
export const Token = ({ shape }) => <Paths paths={tokenPaths(shape, 14)} size={28} points={14} />

// what a file's icon depends on besides its kind
export const variantOf = (file, { open = false, full = false } = {}) =>
  file.kind === 'folder' ? open : file.kind === 'bin' ? full : file.icon === 'project' || file.icon === 'side' ? file.solids[0] : undefined

export function Still({ solids, seed, w, h, sky, view, gap, aim, className }) {
  const { black, white } = useContext(Inks)
  const src = useMemo(() => still(w, h, arrange(solids, seed, gap), { sky, view, aim }).url(black, white), [solids, seed, w, h, sky, view, gap, aim, black, white])
  return (
    <div className={className} style={{ height: h * 2 + 2 }}>
      <img src={src} width={w * 2} height={h * 2} alt="" draggable={false} />
    </div>
  )
}

// A photo in points of black and white. Where its pixels may not be read (another site's picture),
// filters do the same work over a woven tile.
export function Photo({ src, size = 72 }) {
  const { black, white } = useContext(Inks)
  const canvas = useRef(null)
  const [way, setWay] = useState('wait')
  useEffect(() => {
    let off = false
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.onload = () => {
      if (off) return
      const c = canvas.current
      const g = c.getContext('2d', { willReadFrequently: true })
      const side = Math.min(img.naturalWidth, img.naturalHeight)
      g.fillStyle = '#fff'
      g.fillRect(0, 0, size, size)
      // cropped to a square, a little above the middle, where faces are
      g.drawImage(img, (img.naturalWidth - side) / 2, (img.naturalHeight - side) * 0.3, side, side, 0, 0, size, size)
      try {
        const px = g.getImageData(0, 0, size, size)
        const d = px.data
        const grey = Array.from({ length: size * size }, (_, i) => (d[i * 4] * 0.3 + d[i * 4 + 1] * 0.59 + d[i * 4 + 2] * 0.11) / 255)
        const sorted = [...grey].sort((a, b) => a - b)
        const lo = sorted[Math.floor(sorted.length * 0.03)]
        const hi = Math.max(lo + 0.1, sorted[Math.floor(sorted.length * 0.97)])
        grey.forEach((v, i) => d.set([...(isWhite((v - lo) / (hi - lo), i % size, Math.floor(i / size)) ? white : black), 255], i * 4))
        g.putImageData(px, 0, 0)
        setWay('drawn')
      } catch {
        setWay('filter')
      }
    }
    img.onerror = () => {
      if (off) return
      // it may still load without permission to read it
      const again = new Image()
      again.onload = () => !off && setWay('filter')
      again.onerror = () => !off && setWay('none')
      again.src = src
    }
    img.src = src
    return () => {
      off = true
    }
  }, [src, size, black, white])
  if (way === 'none') return null
  return (
    <div className={s.photo} style={{ width: size * 2, height: size * 2 }}>
      {way === 'filter' ? (
        <div className={s.filtered}>
          <img src={src} alt="" draggable={false} />
        </div>
      ) : (
        <canvas ref={canvas} width={size} height={size} aria-hidden="true" />
      )}
    </div>
  )
}

// One square a year over the whole career, black where this paper falls. The scale is the
// same on every paper, so two of them side by side can be read against each other.
export function Ruler({ years, file }) {
  if (!years || !file.from) return null
  const now = new Date().getFullYear()
  const end = years.open ? Math.max(years.to, now) : years.to
  const n = end - years.from + 1
  if (n < 2) return null
  const a = +file.from.slice(0, 4)
  const b = file.to ? +file.to.slice(0, 4) : now
  const cell = n <= 18 ? 16 : n <= 36 ? 8 : 4
  return (
    <div className={s.ruler} aria-hidden="true">
      <div className={s.cells}>
        {Array.from({ length: n }, (_, i) => (
          <i key={i} style={{ width: cell }} data-on={years.from + i >= a && years.from + i <= b ? '' : undefined} />
        ))}
      </div>
      <div className={s.ends} style={{ width: cell * n + 2 }}>
        <span>{years.from}</span>
        <span>{end}</span>
      </div>
    </div>
  )
}

// The name at the largest whole multiple of the face's own pixel (an eleventh of its size)
// that keeps it to two lines without breaking a word.
export function BigName({ children, most = 8 }) {
  const ref = useRef(null)
  useBefore(() => {
    const el = ref.current
    const fit = () => {
      if (!el.clientWidth) return
      el.style.overflowWrap = 'normal'
      for (let k = most; k >= 3; k--) {
        el.style.fontSize = `${k * 11}px`
        if (el.scrollWidth <= el.clientWidth && el.offsetHeight <= k * 11 * 2.1) break
      }
      el.style.overflowWrap = ''
    }
    fit()
    let w = el.clientWidth
    const ro = new ResizeObserver(() => {
      if (el.clientWidth === w) return
      w = el.clientWidth
      fit()
    })
    ro.observe(el.parentElement)
    return () => ro.disconnect()
  }, [children, most])
  return (
    <span ref={ref} className={s.name} dir="auto">
      {children}
    </span>
  )
}
