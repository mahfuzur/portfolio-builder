// The two counters. A counter is a row of narrow slots with a printed tape of digits behind each.
// Where every tape stands is worked out from the clock alone, so a pause can hold a digit halfway.
import { forwardRef, useImperativeHandle, useRef } from 'react'
import s from './sixty.module.css'

const DIGITS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 0]
const wrap = (x) => ((x % 10) + 10) % 10

// Where the tapes stand for a number that may lie between two whole ones: the last tape moves with it, and the
// others only while the one to their right goes between 9 and 0.
export function standing(value, places) {
  const out = []
  let turning = value % 1
  let whole = Math.floor(value)
  for (let i = places - 1; i >= 0; i--) {
    const digit = whole % 10
    out[i] = digit + turning
    if (digit !== 9) turning = 0
    whole = Math.floor(whole / 10)
  }
  return out
}

// Every tape straight to its new digit, the short way round.
export const between = (a, b, p) => a.map((x, i) => x + (((((b[i] - x) % 10) + 15) % 10) - 5) * p)

const Tape = forwardRef(function Tape({ places, value, className = '' }, ref) {
  const slots = useRef([])
  const now = useRef(standing(value, places))
  useImperativeHandle(ref, () => ({
    at: () => now.current,
    put(next) {
      now.current = next
      next.forEach((x, i) => {
        const el = slots.current[i]
        if (el) el.style.transform = `translateY(${(-wrap(x) * 100) / DIGITS.length}%)`
      })
    },
  }))
  const first = useRef(now.current).current
  return (
    <span className={`${s.tape} ${className}`} dir="ltr" aria-hidden="true">
      {first.map((x, i) => (
        <span key={i} className={s.slot}>
          <span ref={(el) => void (slots.current[i] = el)} className={s.strip} style={{ transform: `translateY(${(-wrap(x) * 100) / DIGITS.length}%)` }}>
            {DIGITS.map((d, n) => (
              <i key={n}>{d}</i>
            ))}
          </span>
        </span>
      ))}
    </span>
  )
})

export default Tape
