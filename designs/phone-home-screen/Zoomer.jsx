import { useCallback, useEffect, useLayoutEffect, useRef } from 'react'
import s from './phone.module.css'

export const ZOOM = 420
const useIsoLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect

// where an element sits inside `root`, untouched by any transform
function spot(el, root) {
  let x = 0
  let y = 0
  for (let e = el; e && e !== root; e = e.offsetParent) {
    x += e.offsetLeft
    y += e.offsetTop
  }
  return { x, y, w: el.offsetWidth, h: el.offsetHeight }
}

// A page with small windows in it. Each window is a whole screen, shrunk: the one and only copy of that screen.
// Opening it moves the camera, so the page grows round the window until the window fills the glass.
//
// children   the page, with an element marked data-anchor={id} where each window goes
// screens    [{ id, node, round }]: round is the corner radius as a share of the screen's width
// open       the id of the window the camera is in, or null
export default function Zoomer({ children, screens, open, live, backdrop, tag: Tag = 'div', className = '' }) {
  const box = useRef(null)
  const scroller = useRef(null)
  const page = useRef(null)
  const back = useRef(null)
  const els = useRef({})
  const near = useRef(null)
  const now = useRef(open)
  const last = useRef(null)
  const timer = useRef(0)
  const rounds = useRef({})
  for (const x of screens) rounds.current[x.id] = x.round

  const place = useCallback((still) => {
    const W = box.current.clientWidth
    const H = box.current.clientHeight
    if (!W || !H) return
    const top = scroller.current.scrollTop
    const at = {}
    for (const a of page.current.querySelectorAll('[data-anchor]')) at[a.dataset.anchor] = { ...spot(a, page.current), tilt: Number(a.dataset.tilt || 0) }
    const o = at[now.current]
    const S = o ? W / o.w : 1
    const X = o ? -o.x * S : 0
    const Y = o ? top - o.y * S : 0
    if (still) box.current.setAttribute('data-still', '')
    page.current.style.transform = `translate(${X}px, ${Y}px) scale(${S})`
    if (back.current) back.current.style.transform = `translate(${X}px, ${o ? -(o.y - top) * S : 0}px) scale(${S})`
    for (const [id, el] of Object.entries(els.current)) {
      const a = at[id]
      if (!el) continue
      el.toggleAttribute('data-lost', !a)
      if (!a) continue
      if (id === now.current) {
        el.style.transform = `translate(0px, ${top}px) rotate(0deg) scale(1)`
        el.style.clipPath = 'inset(0px 0px 0px 0px round 0px)'
        continue
      }
      // leaning in a little on the window under the pointer
      const lean = id === near.current && !o ? 1.05 : 1
      const w = a.w * lean
      const h = a.h * lean
      const t = (a.tilt * Math.PI) / 180
      const [cx, cy] = [a.x + a.w / 2, a.y + a.h / 2]
      const x = cx - (w / 2) * Math.cos(t) + (h / 2) * Math.sin(t)
      const y = cy - (w / 2) * Math.sin(t) - (h / 2) * Math.cos(t)
      const k = w / W
      el.style.transform = `translate(${X + x * S}px, ${Y + y * S}px) rotate(${a.tilt}deg) scale(${k * S})`
      el.style.clipPath = `inset(0px 0px ${Math.max(0, H - h / k)}px 0px round ${(rounds.current[id] ?? 0.28) * W}px)`
    }
    if (still) {
      void box.current.offsetWidth
      box.current.removeAttribute('data-still')
    }
  }, [])

  // open and close
  useIsoLayoutEffect(() => {
    if (!live) return
    const moved = now.current !== open
    now.current = open
    if (open) last.current = open
    for (const [id, el] of Object.entries(els.current)) el?.toggleAttribute('data-top', id === last.current)
    clearTimeout(timer.current)
    box.current.removeAttribute('data-settled')
    place(!moved)
    // once inside, nothing outside the window needs painting
    if (open) timer.current = setTimeout(() => box.current?.setAttribute('data-settled', ''), moved ? ZOOM + 60 : 0)
    return () => clearTimeout(timer.current)
  }, [open, live, place])

  // follow every change of size: the glass, the fonts arriving, more thumbnails
  useIsoLayoutEffect(() => {
    if (!live) return
    const watch = new ResizeObserver(() => place(true))
    watch.observe(box.current)
    watch.observe(page.current)
    return () => watch.disconnect()
  }, [live, place])

  const lean = (e) => {
    const id = e.type === 'pointerleave' ? null : e.target.closest?.('[data-goes]')?.dataset.goes || null
    if (e.pointerType === 'touch' || id === near.current) return
    near.current = id
    if (!now.current) place()
  }

  return (
    <div ref={box} className={`${s.zoomer} ${className}`}>
      {backdrop && (
        <div ref={back} className={s.backdrop} aria-hidden="true">
          {backdrop}
        </div>
      )}
      <div ref={scroller} className={s.scroller} data-open={open ? '' : undefined}>
        <div className={s.layer}>
          <Tag ref={page} className={s.page} inert={live && Boolean(open)} onPointerOver={lean} onPointerLeave={lean}>
            {children}
          </Tag>
          {screens.map((x) => (
            <section
              key={x.id}
              ref={(el) => {
                els.current[x.id] = el
              }}
              data-screen={x.id}
              data-in={open === x.id ? '' : undefined}
              className={s.screen}
              aria-labelledby={`h-${x.id}`}
              inert={live && open !== x.id}
            >
              {x.node}
            </section>
          ))}
        </div>
      </div>
    </div>
  )
}
