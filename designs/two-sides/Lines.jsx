// The line between two things that face each other. It runs from one title to the divide, along it if the
// other stands higher or lower, and on to the partner. Something without a partner gets a dotted line to nothing.
import { useEffect, useState } from 'react'
import s from './two-sides.module.css'

const shown = (el) => el && !el.closest('[data-off]') && el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden'

export default function Lines({ item, box, redraw, wait }) {
  const [lines, setLines] = useState([])
  const [ready, setReady] = useState(!wait)

  useEffect(() => {
    if (ready) return
    const t = setTimeout(() => setReady(true), wait)
    return () => clearTimeout(t)
  }, [ready, wait])

  useEffect(() => {
    const el = box.current
    if (!item || !ready || !el) {
      setLines([])
      return
    }
    const rtl = getComputedStyle(el).direction === 'rtl'
    const find = (id) => el.querySelector(`[data-item="${CSS.escape(id)}"]`)
    // where a line leaves a title: the end of its first line on the work side, its start on the life side
    const tip = (node, side) => {
      if (!node) return null
      const base = el.getBoundingClientRect()
      const end = (side === 'work') !== rtl
      const text = [...node.querySelectorAll('[data-tip]')].find(shown)
      if (text) {
        const r = text.getClientRects()[0]
        return { x: (end ? r.right + 12 : r.left - 12) - base.left, y: r.top + r.height / 2 - base.top }
      }
      // on a phone the partner is only a bar in the strip
      const cell = node.closest('[data-row]')?.querySelectorAll('[data-mark]')[side === 'work' ? 0 : 1]?.firstElementChild
      if (!shown(cell) || node.closest('[data-off]')) return null
      const r = cell.getBoundingClientRect()
      return { x: (end ? r.right + 4 : r.left - 4) - base.left, y: r.top + r.height / 2 - base.top, bar: true }
    }
    const draw = () => {
      const me = find(item.id)
      const from = tip(me, item.side)
      const base = el.getBoundingClientRect()
      const paper = el.querySelector('[data-paper]').getBoundingClientRect()
      const mid = (rtl ? paper.right : paper.left) - base.left
      if (!from || paper.width < 2 || paper.width > base.width - 2) return setLines([])
      const other = item.side === 'work' ? 'life' : 'work'
      if (!item.partners.length) {
        const gap = [...me.closest('[data-row]').querySelectorAll('[data-gap]')].find(shown)
        let to = mid
        if (gap && item.layer !== 'projects') {
          const g = gap.getBoundingClientRect()
          const end = (other === 'work') !== rtl
          to = (end ? g.right : g.left) - base.left
        }
        return setLines([{ key: `${item.id}-none`, none: true, mid, to, a: from, side: item.side, open: to === mid }])
      }
      setLines(
        item.partners
          .map((p) => ({ key: `${item.id}-${p.id}`, label: p.label, mid, a: from, b: tip(find(p.id), other), side: item.side }))
          .filter((l) => l.b)
      )
    }
    draw()
    redraw.current = draw
    const watch = new ResizeObserver(draw)
    watch.observe(el)
    // a layer that opens or closes moves the rows after the box has been measured
    el.addEventListener('transitionend', draw)
    return () => {
      watch.disconnect()
      el.removeEventListener('transitionend', draw)
      if (redraw.current === draw) redraw.current = null
    }
  }, [item, ready, box, redraw])

  return (
    <div className={s.lines} aria-hidden="true">
      <svg>
        {lines.map((l) => {
          if (l.none) {
            const work = l.side === 'work'
            return (
              <g key={l.key} className={s.none}>
                <path className={work ? s.lineWork : s.lineLife} d={`M${l.a.x} ${l.a.y}H${l.mid}`} />
                {l.to !== l.mid && <path className={work ? s.lineLife : s.lineWork} d={`M${l.mid} ${l.a.y}H${l.to}`} />}
                {l.open && <circle className={work ? s.lineWork : s.lineLife} cx={l.mid} cy={l.a.y} r="5" />}
              </g>
            )
          }
          const [w, f] = l.side === 'work' ? [l.a, l.b] : [l.b, l.a]
          // a hair's difference in height is not a step
          if (Math.abs(w.y - f.y) < 5) f.y = w.y
          if (w.bar) w.y = f.y
          if (f.bar) f.y = w.y
          const nudge = w.x < f.x ? 1.5 : -1.5
          // each half of the line keeps to its own ground, all the way down the divide
          return (
            <g key={l.key} className={s.drawn} data-from={l.side}>
              <path className={s.lineWork} pathLength="1" d={`M${w.x} ${w.y}H${l.mid - nudge}V${f.y}`} />
              <path className={s.lineLife} pathLength="1" d={`M${l.mid + nudge} ${w.y}V${f.y}H${f.x}`} />
            </g>
          )
        })}
      </svg>
      {lines.map(
        (l) =>
          l.label &&
          l.label !== 'now' && (
            <span key={l.key} className={s.plate} style={{ left: l.mid, top: (l.a.y + l.b.y) / 2 }}>
              {l.label}
            </span>
          )
      )}
    </div>
  )
}
