import s from './sheet.module.css'

const TEN = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]

// A figure in digit windows. Behind each window is a drum with the ten numerals round it, and its angle is the
// figure itself, so the units turn ten times as far as the tens in the same time.
export default function Drums({ value, places, className = '' }) {
  return (
    <span className={`${s.drums} ${className}`} aria-hidden="true" dir="ltr">
      {Array.from({ length: places }, (_, i) => {
        const p = 10 ** (places - 1 - i)
        return (
          <span key={i} className={s.window} data-idle={(p > 1 && value < p) || undefined}>
            <span className={s.drum} style={{ '--at': Math.floor(value / p) }}>
              {TEN.map((n) => (
                <i key={n} style={{ '--n': n }}>
                  {n}
                </i>
              ))}
            </span>
          </span>
        )
      })}
    </span>
  )
}
