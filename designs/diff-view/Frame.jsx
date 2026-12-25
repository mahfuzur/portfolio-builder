// One comparison. Two full-width sheets lie on the same rows: "before" underneath, "after" on top,
// cut off at the divider. Where the divider stands is one CSS value, --diff-p (1 is all before,
// 0 is all after); the cut, the rule, the grip and the marks all follow from it.
import { memo, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import s from './diff-view.module.css'

const AT = { after: 0, both: 0.5, before: 1 }

// Type size for a large line: smaller as the text gets longer, and small enough for its longest word.
export function size(text, max, area) {
  const wide = (t) => [...t].reduce((n, c) => n + (/[\u1100-\u11ff\u2e80-\u9fff\uac00-\ud7af\uff00-\uff60]/.test(c) ? 2 : 1), 0)
  const longest = Math.max(1, ...text.split(/[\s-]+/).map((w) => (wide(w) > w.length ? 2 : wide(w))))
  return Math.round(Math.max(26, Math.min(max, area / Math.sqrt(wide(text)), 800 / longest)))
}

const Pieces = ({ pieces }) => pieces.map(([t, changed], i) => (changed ? <mark key={i}>{t}</mark> : t))

function Line({ row, side }) {
  const pieces = row[side]
  const text = <Pieces pieces={pieces} />
  if (row.name)
    return (
      <h1 className={s.name} dir="auto">
        {text}
      </h1>
    )
  return (
    <span className={s.text} dir="auto">
      {side === 'add' && row.label && <span className={s.label}>{row.label} </span>}
      {side === 'add' && row.href ? <a href={row.href}>{text}</a> : text}
    </span>
  )
}

export const Frame = memo(function Frame({ block, stop, onStop, narrow, rtl, intro, onIntroEnd }) {
  const ref = useRef(null)
  const hold = useRef(null)
  const [open, setOpen] = useState(false)
  const same = block.same || []
  const folds = same.length > 1

  // every row of the frame; the first holds the two small headings
  const rows = [
    // a run of unchanged lines is a dotted bar; opened, the lines follow it
    ...(folds ? [{ fold: true }] : []),
    ...(folds && !open ? [] : same.map((t) => ({ same: t }))),
    ...block.rows,
  ]
  const empty = !rows.some((r) => r.del || r.same || r.fold)
  const stops = narrow ? ['after', 'before'] : ['after', 'both', 'before']
  const at = narrow && stop === 'both' ? 'after' : stop
  const go = (to) => {
    onIntroEnd?.()
    onStop(block.id, to)
  }
  const step = (n) => go(stops[Math.max(0, Math.min(stops.length - 1, stops.indexOf(at) + n))])

  /* ---- the hand ---- */
  const begin = (e, swipe) => {
    const box = ref.current.getBoundingClientRect()
    hold.current = { id: e.pointerId, x: e.clientX, y: e.clientY, w: box.width, from: AT[at], p: AT[at], swipe, live: false }
  }
  const move = (e) => {
    const h = hold.current
    if (!h || h.id !== e.pointerId) return
    const dx = e.clientX - h.x
    if (!h.live) {
      if (Math.abs(dx) < (h.swipe ? 10 : 3)) return
      if (h.swipe && Math.abs(dx) < 1.5 * Math.abs(e.clientY - h.y)) return
      h.live = true
      onIntroEnd?.()
      if (h.swipe) ref.current.setPointerCapture(e.pointerId)
      ref.current.toggleAttribute('data-held', true)
    }
    h.p = Math.max(0, Math.min(1, h.from + ((rtl ? -1 : 1) * dx) / h.w))
    ref.current.style.setProperty('--diff-p', h.p)
  }
  const end = (e) => {
    const h = hold.current
    if (!h || h.id !== e.pointerId) return
    hold.current = null
    if (!h.live) {
      // a press on one of the arrowheads moves the divider one stop that way
      if (!h.swipe && e.type === 'pointerup') {
        const grip = e.currentTarget.querySelector('[data-grip]').getBoundingClientRect()
        const right = e.clientX > grip.left + grip.width / 2
        const dir = right === !rtl ? 1 : -1
        const i = stops.indexOf(at)
        step(i + dir < 0 || i + dir >= stops.length ? -dir : dir)
      }
      return
    }
    let to = stops.reduce((a, b) => (Math.abs(AT[b] - h.p) < Math.abs(AT[a] - h.p) ? b : a))
    // a short, clear pull is enough: it goes to the next stop in that direction
    if (to === at && Math.abs(h.p - h.from) > 0.14) {
      const i = stops.indexOf(at) + (h.p > h.from ? 1 : -1)
      to = stops[i] || to
    }
    flushSync(() => onStop(block.id, to))
    ref.current.removeAttribute('data-held')
    ref.current.style.removeProperty('--diff-p')
  }

  const onKey = (e) => {
    const right = rtl ? -1 : 1
    const n = { ArrowRight: right, ArrowLeft: -right, ArrowUp: 1, ArrowDown: -1 }[e.key]
    if (n) step(n)
    else if (e.key === 'Home') go('after')
    else if (e.key === 'End') go('before')
    else return
    e.preventDefault()
  }

  /* ---- one side's list ---- */
  const list = (side) => {
    const items = rows.map((r, i) => {
      const style = { gridRow: i + 2 }
      if (r.fold)
        return (
          <li key="fold" style={style} className={s.fold}>
            <button type="button" aria-expanded={open} tabIndex={side === 'del' ? -1 : undefined} onClick={() => setOpen(!open)}>
              {same.length} unchanged lines
            </button>
          </li>
        )
      if (r.same)
        return (
          <li key={i} style={style} className={s.same}>
            <span className={s.sr}>Unchanged: </span>
            <span className={s.text} dir="auto">
              {r.same}
            </span>
          </li>
        )
      if (r.head)
        return side === 'add' ? (
          <li key={i} style={style} className={s.head} dir="auto">
            {r.head}
          </li>
        ) : null
      if (!r[side]) return null
      return (
        <li key={i} style={r.name ? { ...style, '--size': size(r.add[0][0], 120, 480) } : style} className={side === 'del' ? s.del : s.add}>
          <span className={s.mark} aria-hidden="true">
            {side === 'del' ? '−' : '+'}
          </span>
          <span className={s.sr}>{side === 'del' ? 'Removed: ' : 'Added: '}</span>
          <Line row={r} side={side} />
        </li>
      )
    })
    return (
      <ul className={s.lines} aria-label={side === 'del' ? 'Before' : 'After'}>
        {items}
      </ul>
    )
  }

  const pick = (to, label) => (
    <button type="button" aria-pressed={at === to} data-to={to} onClick={() => go(to)}>
      {label}
    </button>
  )

  return (
    <div className={s.compare}>
      <div className={s.switch} role="group" aria-label={`Show ${block.title}`}>
        {pick('before', 'Before')}
        {pick('after', 'After')}
      </div>
      <div
        ref={ref}
        className={`${s.frame} ${block.id === 'about' ? s.first : ''} ${intro ? s.intro : ''}`}
        data-stop={stop}
        style={{ gridTemplateRows: `repeat(${rows.length + 1}, auto) 1fr` }}
        onPointerDown={(e) => e.pointerType === 'touch' && !hold.current && begin(e, true)}
        onPointerMove={move}
        onPointerUp={end}
        onPointerCancel={end}
        onAnimationEnd={(e) => e.target === e.currentTarget && onIntroEnd?.()}
      >
        <div className={`${s.sheet} ${s.before}`}>
          <p className={s.side} aria-hidden="true">
            Before
          </p>
          {empty ? (
            <p className={s.blank}>
              <span className={s.sr}>Before: nothing</span>
              <i aria-hidden="true" />
            </p>
          ) : (
            list('del')
          )}
          {block.before && (
            <p className={s.large} aria-hidden="true" style={{ '--size': 60 }}>
              {block.before}
            </p>
          )}
        </div>
        {/* a link hidden behind the divider comes into view when it is reached by keyboard */}
        <div className={`${s.sheet} ${s.after}`} onFocus={() => at === 'before' && go(narrow ? 'after' : 'both')}>
          <p className={s.side} aria-hidden="true">
            After
          </p>
          {list('add')}
          {block.result && (
            // the same words stand in the list, so this is for the eye only
            <div className={s.large} data-derived={!block.isResult || undefined} aria-hidden="true" style={{ '--size': size(block.result, 72, 400) }}>
              {block.isResult && <small>Result</small>}
              <p dir="auto">{block.result}</p>
            </div>
          )}
        </div>
        <div className={s.rule} aria-hidden="true" />
        <div
          className={s.handle}
          role="slider"
          tabIndex={0}
          aria-label={`Divider, ${block.title}`}
          aria-valuemin={0}
          aria-valuemax={stops.length - 1}
          aria-valuenow={stops.indexOf(at)}
          aria-valuetext={{ after: 'After only', both: 'Before and after', before: 'Before only' }[at]}
          onKeyDown={onKey}
          onPointerDown={(e) => {
            if (e.button) return
            e.stopPropagation()
            e.currentTarget.setPointerCapture(e.pointerId)
            begin(e, false)
          }}
          onPointerUp={end}
        >
          <span className={s.grip} data-grip>
            <svg viewBox="0 0 40 40" aria-hidden="true">
              <path d="M16 13 9 20l7 7zM24 13l7 7-7 7z" />
            </svg>
          </span>
        </div>
      </div>
    </div>
  )
})
