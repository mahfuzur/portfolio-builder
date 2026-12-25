import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import Microtext from './Microtext'
import { BASE, OPEN, OPEN_GAP } from './solve'
import s from './poster.module.css'

const clamp = (v, a, b) => Math.max(a, Math.min(b, v))

// How large the type is and which part of the sheet is on screen. Whole columns fit on a phone and a tablet and the
// rest of the sheet is cropped, so the page only ever scrolls up and down; a wide screen shows columns cut at its edges.
// k: scale, shift: px from the left of the window to the left of the sheet, side: px cropped at both sides
function frame(vw, plan, at) {
  const em = plan.colW / BASE
  const pad = vw < 700 ? 16 : 24
  const fit = clamp(Math.floor((vw - 2 * pad + OPEN_GAP * 16) / ((em + OPEN_GAP) * 16)), 1, plan.cols)
  const size = Math.min(18, (vw - 2 * pad) / (fit * (em + OPEN_GAP) - OPEN_GAP))
  const k = size / BASE
  const step = (em + OPEN_GAP) * size
  const total = step * plan.cols - OPEN_GAP * size
  if (total <= vw - 2 * pad) return { k, shift: (vw - total) / 2, side: 0 }
  if (vw < 1000) {
    // the column that was touched, and as many after it as fit
    const first = clamp(at.slot, 0, plan.cols - fit)
    const side = (vw - fit * step + OPEN_GAP * size) / 2
    return { k, shift: side - first * step, side }
  }
  const whole = at.slot * step // the column under the pointer is not cut
  const shift = clamp(at.px - whole - at.x * em * size, pad - whole, vw - pad - whole - em * size)
  return { k, shift: clamp(shift, vw - pad - total, pad), side: 0 }
}

// The sheet at reading size, as a page that scrolls. It is the same live text, scaled by less and with its lines
// opened up, so the words under the pointer are the words that were under the glass.
export default function Reading({ model, plan, clip, at, onBack, onPlain }) {
  const root = useRef(null)
  const page = useRef(null)
  const back = useRef(null)
  const [vw, setVw] = useState(0)
  const [band, setBand] = useState(0)

  useLayoutEffect(() => {
    const read = () => setVw(root.current.clientWidth)
    read()
    const ro = new ResizeObserver(read)
    ro.observe(root.current)
    return () => ro.disconnect()
  }, [])

  const f = vw ? frame(vw, plan, at) : null
  const line = f ? f.k * BASE * OPEN : 0

  // the line that was under the pointer stays where the pointer is
  useLayoutEffect(() => {
    if (!line) return
    const top = page.current.getBoundingClientRect().top + window.scrollY
    window.scrollTo(0, Math.max(0, top + (at.row + 0.5) * line - at.py))
  }, [line, at])

  // from the keyboard the way back has the focus; after a click the page has it, without a ring round everything
  useEffect(() => {
    const el = at.byKey ? back.current : root.current
    el.focus({ preventScroll: true })
  }, [at])

  // which part of the résumé is on screen, for the bar
  useEffect(() => {
    if (!line) return
    const look = () => {
      const row = (160 - page.current.getBoundingClientRect().top) / line
      let i = 0
      while (i + 1 < plan.starts.length && plan.starts[i + 1] <= row) i++
      setBand(i)
    }
    look()
    window.addEventListener('scroll', look, { passive: true })
    return () => window.removeEventListener('scroll', look)
  }, [line, plan])

  const section = model.keys.find((k) => k.key === model.bands[band].key)?.label

  return (
    <main className={s.reading} ref={root} tabIndex={-1} aria-label="The poster at reading size">
      <div className={s.bar}>
        <button type="button" className={s.button} onClick={onBack} ref={back}>Back to the poster<kbd>Esc</kbd></button>
        <p><b dir="auto">{model.name}</b>{section && <span>{section}</span>}</p>
        <button type="button" className={s.textButton} onClick={onPlain}>Read as a page</button>
      </div>
      {f && (
        <div className={s.page} ref={page} style={{ height: plan.rows * line, marginLeft: f.side, marginRight: f.side }}>
          <div className={s.scaled} style={{ transform: `translateX(${f.shift - f.side}px) scale(${f.k})` }}>
            <Microtext model={model} plan={plan} clip={clip} lead={OPEN} gap={OPEN_GAP} real={at.col} links />
          </div>
        </div>
      )}
    </main>
  )
}
