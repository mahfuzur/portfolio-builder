// The two rings, as curved bands on wide screens and as straight sliders on phones. Both are drawings:
// the controls themselves are two range inputs, which is what a keyboard or a screen reader gets.
import { useRef } from 'react'
import { ROLL } from './model'
import { r2 } from './Finder'
import s from './rings.module.css'

const RAD = Math.PI / 180
const FOCUS_STEP = 11 // degrees between two subjects on the outer ring
const ITEM_STEP = 3.1 // degrees between two click stops on the inner one
const DEPTH = 124 // from the bottom of the screen to the inner edge of the inner ring

export const radius = (width) => Math.max(1120, width * 0.92)
export const bowl = (width, half) => {
  const r = radius(width) - DEPTH
  return DEPTH + r - Math.sqrt(Math.max(0, r * r - half * half))
}

const arc = (cx, cy, r, half) => {
  const x = Math.min(half, r * 0.98)
  const y = Math.sqrt(r * r - x * x)
  return `M${r2(cx - x)} ${r2(cy + y)}A${r} ${r} 0 0 0 ${r2(cx + x)} ${r2(cy + y)}`
}

// Follows one pointer along a ring. A press that does not move is a click: `onTap` gets where it was.
export function useDrag({ onStart, onMove, onEnd, onTap }) {
  const drag = useRef(null)
  return {
    onPointerDown: (e) => {
      if (e.button > 0) return
      e.currentTarget.setPointerCapture?.(e.pointerId)
      drag.current = { id: e.pointerId, x: e.clientX, moved: false }
      onStart()
    },
    onPointerMove: (e) => {
      const d = drag.current
      if (!d || d.id !== e.pointerId) return
      const dx = e.clientX - d.x
      if (!d.moved && Math.abs(dx) < 5) return
      d.moved = true
      onMove(dx)
    },
    onPointerUp: (e) => {
      const d = drag.current
      drag.current = null
      if (!d) return
      if (d.moved) onEnd()
      else onTap(e)
    },
    onPointerCancel: () => {
      if (drag.current) onEnd()
      drag.current = null
    },
  }
}

export function Rings({ width, subjects, slot, item, kept, dom, turn, rtl }) {
  const w = width
  const R = radius(w)
  const H = Math.ceil(bowl(w, w / 2)) + 8
  const cx = w / 2
  const cy = H - 5 - R
  const dir = rtl ? -1 : 1
  const half = w / 2 + 40
  const frames = subjects[slot].frames
  const roll = Math.floor(item / ROLL)
  const stops = frames.slice(roll * ROLL, (roll + 1) * ROLL)
  const spin = (r, deg) => ({ x: cx + r * Math.sin(deg * RAD), y: cy + r * Math.cos(deg * RAD), turn: -deg })
  const put = (r, deg) => {
    const p = spin(r, deg)
    return `translate(${r2(p.x)} ${r2(p.y)})rotate(${r2(p.turn)})`
  }

  const angle = (e) => {
    const box = dom.rings.getBoundingClientRect()
    return Math.atan2(e.clientX - box.left - cx, e.clientY - box.top - cy) / RAD
  }
  const focus = useDrag({
    onStart: () => turn.start('focus'),
    onMove: (dx) => turn.move('focus', (-dx * dir) / (R * FOCUS_STEP * RAD)),
    onEnd: () => turn.end('focus'),
    onTap: (e) => turn.tap('focus', (angle(e) * dir) / FOCUS_STEP),
  })
  const items = useDrag({
    onStart: () => turn.start('item'),
    onMove: (dx) => turn.move('item', (-dx * dir) / (R * ITEM_STEP * RAD)),
    onEnd: () => turn.end('item'),
    onTap: (e) => turn.tap('item', (angle(e) * dir) / ITEM_STEP),
  })
  // read by the engine, which turns the two groups itself
  dom.spin = { cx: r2(cx), cy: r2(cy), focus: FOCUS_STEP * dir, item: ITEM_STEP * dir, roll }

  return (
    <svg
      ref={(el) => {
        dom.rings = el
      }}
      className={s.rings}
      width={w}
      height={H}
      viewBox={`0 0 ${w} ${H}`}
      aria-hidden="true"
    >
      <defs>
        <radialGradient id="vf-turned" gradientUnits="userSpaceOnUse" cx={cx} cy={cy} r={R}>
          {/* the light runs over each band as over a turned cylinder */}
          <stop offset={1 - 122 / R} stopColor="#000" stopOpacity=".75" />
          <stop offset={1 - 112 / R} stopColor="#fff" stopOpacity=".2" />
          <stop offset={1 - 100 / R} stopColor="#fff" stopOpacity=".05" />
          <stop offset={1 - 72 / R} stopColor="#000" stopOpacity=".5" />
          <stop offset={1 - 64 / R} stopColor="#000" stopOpacity=".6" />
          <stop offset={1 - 57 / R} stopColor="#fff" stopOpacity=".16" />
          <stop offset={1 - 28 / R} stopColor="#fff" stopOpacity=".03" />
          <stop offset={1 - 20 / R} stopColor="#fff" stopOpacity=".22" />
          <stop offset={1 - 9 / R} stopColor="#fff" stopOpacity=".02" />
          <stop offset="1" stopColor="#000" stopOpacity=".8" />
        </radialGradient>
      </defs>

      {/* outer ring */}
      <path className={s.metal} d={arc(cx, cy, R - 32, half)} strokeWidth="64" />
      <g
        ref={(el) => {
          dom.focusRing = el
        }}
      >
        <circle className={s.knurl} cx={cx} cy={cy} r={R - 12} strokeWidth="24" strokeDasharray="3.4 3.1" />
        {subjects.map((x, k) => (
          <g key={x.key} transform={put(R - 38, k * FOCUS_STEP * dir)} className={s.mark} data-here={k === slot || undefined}>
            <text className={s.part} y="0">
              {x.label}
            </text>
            <text className={s.metres} y="13.500">
              {x.metres}
            </text>
          </g>
        ))}
        {subjects.slice(1).flatMap((_, k) =>
          [0.32, 0.5, 0.68].map((t) => <path key={`${k}${t}`} className={s.tick} d="M0 -6V6" transform={put(R - 41, (k + t) * FOCUS_STEP * dir)} />)
        )}
      </g>

      {/* inner ring */}
      <path className={s.metal} d={arc(cx, cy, R - 71 - 24, half)} strokeWidth="48" />
      <g
        ref={(el) => {
          dom.itemRing = el
        }}
      >
        <circle className={s.knurl} cx={cx} cy={cy} r={R - 111} strokeWidth="16" strokeDasharray="7 4" />
        {stops.length > 1 &&
          stops.map((f, k) => (
            <g key={f.id} transform={put(R - 81, k * ITEM_STEP * dir)} className={s.stop} data-here={roll * ROLL + k === item || undefined} data-kept={kept.has(f.id) || undefined}>
              <text>{k + 1}</text>
              <path d="M0 4.500V9.500" />
              {k < stops.length - 1 && <path className={s.tick} d="M0 5.500V9.500" transform={`rotate(${r2((-ITEM_STEP * dir) / 2)} 0 ${-(R - 81)})`} />}
            </g>
          ))}
      </g>

      <path className={s.shade} d={arc(cx, cy, R - 61, half)} strokeWidth="122" />
      {/* the fixed mark both rings are read against */}
      <path className={s.index} d={`M${cx - 6} ${cy + R - 70}h12l-6 9z`} />
      <path className={s.glow} data-ring="focus" d={arc(cx, cy, R - 32, half)} strokeWidth="64" />
      <path className={s.glow} data-ring="item" d={arc(cx, cy, R - 95, half)} strokeWidth="48" />

      <path data-turns="focus" className={s.hit} d={arc(cx, cy, R - 32, half)} strokeWidth="66" {...focus} />
      <path data-turns="item" className={s.hit} data-still={frames.length < 2 || undefined} d={arc(cx, cy, R - 95, half)} strokeWidth="50" {...items} />
    </svg>
  )
}

export function Sliders({ subjects, slot, item, kept, dom, turn, rtl }) {
  const frames = subjects[slot].frames
  const roll = Math.floor(item / ROLL)
  const stops = frames.slice(roll * ROLL, (roll + 1) * ROLL)
  const dir = rtl ? -1 : 1
  return (
    <div className={s.sliders} aria-hidden="true">
      <Track name="focus" dom={dom} turn={turn} dir={dir} count={subjects.length} at={0}>
        {subjects.map((x, k) => (
          <span key={x.key} style={{ insetInlineStart: place(k, subjects.length) }} data-here={k === slot || undefined}>
            {x.label}
          </span>
        ))}
      </Track>
      <Track name="item" dom={dom} turn={turn} dir={dir} count={stops.length} at={item - roll * ROLL} still={frames.length < 2}>
        {stops.length > 1 &&
          stops.map((f, k) => (
            <span key={f.id} className={s.no} style={{ insetInlineStart: place(k, stops.length) }} data-here={roll * ROLL + k === item || undefined} data-kept={kept.has(f.id) || undefined}>
              {stops.length < 13 || k === 0 || k === stops.length - 1 || roll * ROLL + k === item ? k + 1 : ''}
            </span>
          ))}
      </Track>
    </div>
  )
}

export const place = (k, n) => (n < 2 ? '50%' : `${r2((k / (n - 1)) * 100)}%`)

function Track({ name, dom, turn, dir, count, at, still, children }) {
  const box = useRef(null)
  const drag = useDrag({
    onStart: () => turn.start(name),
    onMove: (dx) => turn.move(name, count < 2 ? 0 : (dx * dir * (count - 1)) / box.current.clientWidth),
    onEnd: () => turn.end(name),
    onTap: (e) => {
      if (count < 2) return
      const b = box.current.getBoundingClientRect()
      const t = (dir > 0 ? e.clientX - b.left : b.right - e.clientX) / b.width
      turn.tapTo(name, t * (count - 1))
    },
  })
  return (
    <div className={s.track} data-turns={name} data-still={still || undefined} {...drag}>
      <div ref={box} className={s.run}>
        <i className={s.rail} />
        {children}
        <b
          ref={(el) => {
            dom[`${name}Thumb`] = el
          }}
          className={s.thumb}
          style={{ insetInlineStart: place(at, count) }}
        />
      </div>
    </div>
  )
}
