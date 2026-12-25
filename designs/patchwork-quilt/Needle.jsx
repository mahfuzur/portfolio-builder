// The needle, and the running stitch it leaves round a patch.
import { useEffect, useId, useRef } from 'react'
import s from './quilt.module.css'

const LONG = 64

// lies along the x axis with its eye at 0
export const needleAt = (clip) => (
  <g clipPath={clip}>
    <path className={s.steel} d={`M0 -2.4C8 -3.6 20 -2.8 ${LONG} 0C20 2.8 8 3.6 0 2.4Q-2 0 0 -2.4Z`} />
    <path className={s.shine} d={`M13 -.9L${LONG - 10} -.3`} />
    <path className={s.eye} d="M2.5 0H9.5" />
  </g>
)

// `count` stitches of 10 units each: 6.4 on top of the cloth, 3.6 below it
const ON = 6.4
const dashes = (to) => {
  const whole = Math.floor(to / 10)
  const part = Math.min(ON, to - whole * 10)
  return `${`${ON} ${10 - ON} `.repeat(whole)}${part.toFixed(2)} 99999`
}

// state: '' nothing yet, 'sewing' on its way round, 'sewn' done
export default function Outline({ state, count, rtl, thread, onDone }) {
  const svg = useRef(null)
  const needle = useRef(null)
  const tail = useRef(null)
  const clip = useRef(null)
  const done = useRef(onDone)
  const id = useId()
  useEffect(() => {
    done.current = onDone
  })

  useEffect(() => {
    if (state !== 'sewing') return
    const lines = svg.current.querySelectorAll('rect')
    const { clientWidth: W, clientHeight: H } = svg.current
    const w = W - 12
    const h = H - 12
    const round = 2 * (w + h)
    // where the needle is after going `at` pixels round
    const where = (at) => {
      if (at < w) return [6 + at, 6, 0]
      if ((at -= w) < h) return [6 + w, 6 + at, 90]
      if ((at -= h) < w) return [6 + w - at, 6 + h, 180]
      return [6, 6 + h - (at - w), 270]
    }
    const pitch = round / count
    const total = Math.min(1700, (count / 30) * 1000) // thirty a second, a little faster round the big ones
    let frame
    let t0
    const tick = (t) => {
      t0 ??= t
      const part = Math.min(1, (t - t0) / total)
      const to = part * count * 10
      for (const l of lines) l.setAttribute('stroke-dasharray', dashes(to))
      const at = part * round
      const [x, y, turn] = where(Math.min(at, round - 0.01))
      needle.current.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${turn})`)
      // the needle shows only where it is above the cloth; its eye has not gone in yet
      let d = `M-3 -6H13V6H-3Z`
      for (let i = Math.floor(at / pitch); i * pitch < at + LONG; i++) {
        const a = Math.max(13, i * pitch - at)
        const b = (i + ON / 10) * pitch - at
        if (b > a) d += `M${a.toFixed(1)} -6H${b.toFixed(1)}V6H${a.toFixed(1)}Z`
      }
      clip.current.setAttribute('d', d)
      const slack = 9 + 5 * Math.sin(t / 90)
      tail.current.setAttribute('d', `M4 0C-4 ${-slack} ${-pitch * 0.9} ${-slack} ${(-pitch * 0.5).toFixed(1)} 0`)
      if (part < 1) frame = requestAnimationFrame(tick)
      else done.current()
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [state, count])

  if (!state) return null
  const lines = { x: 6, y: 6, rx: 3, pathLength: count * 10, strokeDasharray: state === 'sewn' ? `${ON} ${10 - ON}` : '0 99999' }
  return (
    <svg ref={svg} className={s.outline} style={{ color: thread, transform: rtl ? 'scaleX(-1)' : undefined }} aria-hidden="true">
      <rect {...lines} className={s.threadShade} />
      <rect {...lines} className={s.thread} />
      <rect {...lines} className={s.threadShine} />
      {state === 'sewing' && (
        <>
          <clipPath id={id}>
            <path ref={clip} />
          </clipPath>
          <g ref={needle}>
            <path ref={tail} className={s.tail} />
            {needleAt(`url(#${id})`)}
          </g>
        </>
      )}
    </svg>
  )
}
