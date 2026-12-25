// The whole town as one thin line along the top. The bright part is what the window shows; press or drag to travel.
import { useEffect, useImperativeHandle, useRef, useState } from 'react'
import s from './night-skyline.module.css'

export default function Outline({ scroller, buildings, art, family, active, dir, handle, onTravel }) {
  const [map, setMap] = useState(null)
  const box = useRef(null)
  const clip = useRef(null)
  const held = useRef(false)

  // measured, because the gaps between buildings follow the width of the window
  useEffect(() => {
    const el = scroller.current
    const measure = () => {
      const all = el.scrollWidth
      if (all <= el.clientWidth + 4) return setMap(null)
      const edge = el.getBoundingClientRect()
      const shift = dir === 'rtl' ? el.scrollLeft + all - el.clientWidth : el.scrollLeft
      let d = `M0 118`
      const spots = {}
      buildings.forEach((b, i) => {
        const r = el.querySelector(`[data-id="${b.id}"]`).getBoundingClientRect()
        const x = r.left - edge.left + shift
        const k = r.width / art[i].w
        spots[b.id] = { x: x + r.width / 2, top: 118 - Math.max(...art[i].profile.map((p) => p[1])) * 0.3 }
        spots[b.id].d = 'L' + art[i].profile.map(([px, py]) => `${Math.round(x + px * k)} ${Math.round((118 - py * 0.3) * 10) / 10}`).join('L')
      })
      const order = [...buildings].sort((a, b) => spots[a.id].x - spots[b.id].x)
      for (const b of order) d += spots[b.id].d
      setMap({ all, view: el.clientWidth, d: `${d}L${all} 118`, spots })
    }
    measure()
    const watch = new ResizeObserver(measure)
    watch.observe(el)
    watch.observe(el.firstElementChild)
    return () => watch.disconnect()
  }, [scroller, buildings, art, dir])

  const move = () => {
    const el = scroller.current
    if (!el || !clip.current) return
    const x = dir === 'rtl' ? el.scrollLeft + el.scrollWidth - el.clientWidth : el.scrollLeft
    clip.current.style.transform = `translateX(${(x / el.scrollWidth) * 100}%)`
  }
  useImperativeHandle(handle, () => ({ move }))
  useEffect(move, [map])

  if (!map) return null
  const travel = (e) => {
    const r = box.current.getBoundingClientRect()
    onTravel((e.clientX - r.left) / r.width)
  }
  const line = (cls) => (
    <svg className={cls} viewBox={`0 0 ${map.all} 120`} preserveAspectRatio="none" focusable="false">
      <path d={map.d} />
    </svg>
  )
  return (
    <div
      ref={box}
      className={s.outline}
      aria-hidden="true"
      onPointerDown={(e) => {
        held.current = true
        e.currentTarget.setPointerCapture(e.pointerId)
        travel(e)
      }}
      onPointerMove={(e) => held.current && travel(e)}
      onPointerUp={() => (held.current = false)}
      onPointerCancel={() => (held.current = false)}
    >
      {line(s.whole)}
      <span ref={clip} className={s.window} style={{ '--part': map.view / map.all }}>
        <i />
      </span>
      {buildings.map((b) =>
        (family && b.lines.some((l) => l.families.includes(family))) || active === b.id ? (
          <b key={b.id} data-family={family && b.lines.some((l) => l.families.includes(family)) ? family : 'warm'} style={{ left: `${(map.spots[b.id].x / map.all) * 100}%` }} />
        ) : null
      )}
    </div>
  )
}
