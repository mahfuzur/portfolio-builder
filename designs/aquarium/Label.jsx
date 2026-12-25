import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import Mark from './Mark'
import s from './aquarium.module.css'

const GAP = 14
const overlap = (a, b) => Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y))

// Finds the place beside the creature that covers least: not the animal, not the placard, never outside the glass.
export function place(box, size, area, sign, dir) {
  const cx = box.x + box.w / 2, cy = box.y + box.h / 2
  const edge = 12
  const spots = [
    { x: dir > 0 ? box.x + box.w + GAP : box.x - GAP - size.w, y: cy - size.h * 0.35, cost: 0 },
    { x: dir > 0 ? box.x - GAP - size.w : box.x + box.w + GAP, y: cy - size.h * 0.35, cost: 900 },
    { x: dir > 0 ? box.x + box.w + GAP : box.x - GAP - size.w, y: cy - size.h * 0.85, cost: 500 },
    { x: dir > 0 ? box.x - GAP - size.w : box.x + box.w + GAP, y: cy - size.h * 0.85, cost: 1400 },
    { x: cx - size.w / 2, y: box.y + box.h + GAP, cost: 1800 },
    { x: cx - size.w / 2, y: box.y - GAP - size.h, cost: 1800 },
  ].map((p) => {
    const x = Math.max(edge, Math.min(area.w - edge - size.w, p.x))
    const y = Math.max(edge + 14, Math.min(area.h - edge - size.h, p.y))
    const r = { x, y, w: size.w, h: size.h }
    return { x, y, cost: p.cost + overlap(r, box) * 1.4 + (sign ? overlap(r, sign) * 3 : 0) }
  })
  return spots.reduce((a, b) => (b.cost < a.cost ? b : a))
}

const Links = ({ list }) => (
  <ul className={s.links}>
    {list.map((l) => (
      <li key={l.href + l.text}>
        {l.kind && <span className={s.linkKind}>{l.kind}</span>}
        <a href={l.href} dir="auto">{l.text}</a>
      </li>
    ))}
  </ul>
)

// What one creature stands for, in words. Used in the label and in the list.
export function Words({ item, onFrond, tab }) {
  return (
    <>
      {item.paras.map((p, i) => <p key={i} dir="auto">{p}</p>)}
      {item.points.length > 0 && <ul className={s.points}>{item.points.map((p, i) => <li key={i} dir="auto">{p}</li>)}</ul>}
      {item.fronds.length > 0 && (
        <ul className={s.fronds} onPointerLeave={() => onFrond?.(-1)}>
          {item.fronds.map((f, i) => <li key={i} dir="auto" onPointerEnter={() => onFrond?.(i)} onPointerDown={() => onFrond?.(i)}>{f}</li>)}
        </ul>
      )}
      {item.tags.length > 0 && <p className={s.tags} dir="auto">{item.tags.join(' · ')}</p>}
      {item.links.length > 0 && (tab === undefined ? <Links list={item.links} /> : (
        <ul className={s.links}>
          {item.links.map((l) => (
            <li key={l.href + l.text}>
              {l.kind && <span className={s.linkKind}>{l.kind}</span>}
              <a href={l.href} tabIndex={tab} dir="auto">{l.text}</a>
            </li>
          ))}
        </ul>
      ))}
    </>
  )
}

export default function Label({ open, m, area, sign, focus, onClose, onStep, onFrond }) {
  const ref = useRef(null)
  const body = useRef(null)
  const [at, setAt] = useState(null)
  const [scrolls, setScrolls] = useState(false)
  const { item, box, dir } = open
  const kind = item && m.kinds.find((k) => k.id === item.kind)

  useLayoutEffect(() => {
    const el = ref.current
    // on a phone the label goes above or below, and is no taller than the room there
    const room = Math.max(box.y - 26, area.h - box.y - box.h - 12) - GAP
    el.style.maxHeight = item && area.w < 620 && area.h > 300 ? `${Math.max(190, room)}px` : ''
    const size = { w: el.offsetWidth, h: el.offsetHeight }
    setAt(place(box, size, area, sign, dir))
    setScrolls(body.current.scrollHeight > body.current.clientHeight + 2)
    body.current.scrollTop = 0
  }, [open, item, box, dir, area, sign])
  const placed = Boolean(at) // before that it is hidden and cannot take the focus
  useEffect(() => {
    if (focus && placed) ref.current.querySelector(`[data-step="${focus}"]`)?.focus()
  }, [focus, placed])

  const head = item ? kind.word : m.label || m.where
  const many = item && kind.items.length > 1
  return (
    <section ref={ref} className={s.label} data-kind={item ? item.kind : 'about'} style={at ? { left: at.x, top: at.y, visibility: 'visible' } : undefined} aria-label={item ? `${kind.word}: ${item.title}` : m.name}>
      <header className={s.labelHead}>
        {item && <Mark kind={item.kind} className={s.labelMark} />}
        <p className={s.labelKind} dir="auto">{head}</p>
        <button type="button" className={s.close} onClick={onClose} aria-label="Close this label">
          <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M5 5L15 15M15 5L5 15" /></svg>
        </button>
      </header>
      <div ref={body} className={s.labelBody} tabIndex={scrolls ? 0 : undefined} role={scrolls ? 'group' : undefined} aria-label={scrolls ? 'Text of this label' : undefined}>
        <h2 className={s.labelTitle} dir="auto">{item ? item.title : m.name}</h2>
        {item?.sub && <p className={s.labelSub} dir="auto">{item.sub}</p>}
        {item?.meta && <p className={s.labelMeta}>{item.meta}</p>}
        {item && <Words item={item} onFrond={onFrond} />}
        {!item && m.note.map((n, i) => (
          <div key={i}>
            {n.head && <h3 className={s.noteHead}>{n.head}</h3>}
            {n.text.map((p, k) => <p key={k} dir="auto">{p}</p>)}
          </div>
        ))}
      </div>
      {many && (
        <footer className={s.labelFoot}>
          <button type="button" data-step="-1" onClick={() => onStep(item, -1)} aria-label={`Previous: ${kind.items[(item.n + kind.items.length - 1) % kind.items.length].title}`}>
            <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M12.5 4L6.5 10L12.5 16" /></svg>
          </button>
          <span>{item.n + 1} of {kind.items.length} {kind.creature[1]}</span>
          <button type="button" data-step="1" onClick={() => onStep(item, 1)} aria-label={`Next: ${kind.items[(item.n + 1) % kind.items.length].title}`}>
            <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M7.5 4L13.5 10L7.5 16" /></svg>
          </button>
        </footer>
      )}
    </section>
  )
}
