// The question tray, where a keyboard would be. Its height never changes: chips are
// measured and only as many are shown as fill two rows on a phone, three elsewhere.
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import s from './chat.module.css'

const GAP = 8

function pack(chips, widths, room, rows) {
  // the first two and the way to reach the person get their places first
  const order = chips.map((_, i) => i)
  const last = order.length - 1
  if (last > 2 && chips[last].id === 'reach') order.splice(2, 0, order.pop())
  const lines = Array.from({ length: rows }, () => ({ used: 0, items: [] }))
  for (const i of order) {
    const line = lines.find((l) => l.used + (l.items.length ? GAP : 0) + widths[i] <= room + 0.5)
    if (!line) continue
    line.used += (line.items.length ? GAP : 0) + widths[i]
    line.items.push(i)
  }
  return lines.map((l) => l.items.sort((a, b) => a - b).map((i) => chips[i])).filter((l) => l.length)
}

export default function Tray({ chips, busy, done, onAsk, onSkip, onRestart, trayRef }) {
  const area = useRef(null)
  const ruler = useRef(null)
  const [lines, setLines] = useState([])
  const [cut, setCut] = useState(false)
  const [at, setAt] = useState(0)
  const key = chips.map((c) => c.id + c.q).join('|')

  useLayoutEffect(() => {
    const fit = () => {
      const box = area.current
      const rows = Math.max(1, Math.floor((box.clientHeight + GAP) / (44 + GAP)))
      const spans = [...ruler.current.children]
      const room = box.clientWidth
      let widths = spans.map((x) => Math.min(room, Math.ceil(x.getBoundingClientRect().width)))
      let next = pack(chips, widths, room, rows)
      // very long names: let them be cut short, so there are still a few questions to pick from
      const few = next.flat().length < Math.min(rows > 1 ? 3 : 1, chips.length)
      if (few) {
        widths = widths.map((w) => Math.min(w, (room - GAP) / 2))
        next = pack(chips, widths, room, rows)
      }
      setLines(next)
      setCut(few)
    }
    fit()
    const watch = new ResizeObserver(fit)
    watch.observe(area.current)
    watch.observe(ruler.current) // the width changes when the typeface arrives
    return () => watch.disconnect()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])

  useEffect(() => setAt(0), [key])

  const shown = lines.flat()
  const move = (e) => {
    const buttons = [...area.current.querySelectorAll('button')]
    const i = buttons.indexOf(document.activeElement)
    if (i < 0) return
    const back = getComputedStyle(area.current).direction === 'rtl' ? 'ArrowRight' : 'ArrowLeft'
    const to = {
      Home: 0,
      End: buttons.length - 1,
      ArrowUp: i - 1,
      ArrowDown: i + 1,
      ArrowLeft: back === 'ArrowLeft' ? i - 1 : i + 1,
      ArrowRight: back === 'ArrowLeft' ? i + 1 : i - 1,
    }[e.key]
    if (to === undefined) return
    e.preventDefault()
    const n = (to + buttons.length) % buttons.length
    setAt(n)
    buttons[n].focus()
  }

  return (
    <div className={s.tray} data-chat-tray ref={trayRef} tabIndex={-1} role="group" aria-label="Questions you can ask">
      <div className={s.chips} ref={area} onKeyDown={move} data-done={done && !busy ? '' : undefined}>
        {busy ? (
          <button type="button" className={s.skip} onClick={onSkip}>
            Skip the typing
          </button>
        ) : (
          <>
            {done && <p className={s.doneNote}><bdi>That was everything. You have asked it all.</bdi></p>}
            {lines.map((line, n) => (
              <div key={n} className={s.line}>
                {line.map((c) => {
                  const i = shown.indexOf(c)
                  return (
                    <button
                      key={c.id}
                      type="button"
                      className={s.chip}
                      data-cut={cut || undefined}
                      title={cut ? c.q : undefined}
                      style={{ '--i': i }}
                      tabIndex={i === Math.min(at, shown.length - 1) ? 0 : -1}
                      onFocus={() => setAt(i)}
                      onClick={(e) => onAsk(c, e.currentTarget)}
                    >
                      <span dir="auto">{c.q}</span>
                    </button>
                  )
                })}
              </div>
            ))}
          </>
        )}
        <div className={s.rulerBox} aria-hidden="true">
          <div className={s.ruler} ref={ruler}>
            {chips.map((c) => (
              <span key={c.id} className={s.chip}>
                <span>{c.q}</span>
              </span>
            ))}
          </div>
        </div>
      </div>
      <div className={s.foot}>
        <a href="#page">Read as a page</a>
        {onRestart && (
          <button type="button" onClick={onRestart}>
            Start over
          </button>
        )}
      </div>
    </div>
  )
}
