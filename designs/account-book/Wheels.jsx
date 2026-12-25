import s from './ledger.module.css'

// One wheel: every numeral it can stop at, in a strip, with a window one numeral high.
const Wheel = ({ at, faces, blank }) => (
  <span className={s.wheel} data-blank={blank || undefined}>
    <span className={s.numerals} style={{ '--at': at }}>
      {faces.map((f, i) => (
        <i key={i}>{f}</i>
      ))}
    </span>
  </span>
)

const upTo = (n, face) => Array.from({ length: n + 1 }, (_, i) => face(i))

// A figure on rolling wheels, one per digit. `max` is the largest value it will be asked to show, so
// each strip runs on past nine and a change always rolls through the numerals between.
export default function Wheels({ value, max, months, unit, num }) {
  const places = String(max).length
  return (
    <span className={s.figure} aria-hidden="true">
      <span className={s.big}>
        {Array.from({ length: places }, (_, i) => {
          const p = 10 ** (places - 1 - i)
          const at = Math.floor(value / p)
          return <Wheel key={i} at={at} faces={upTo(Math.floor(max / p), (n) => num(n % 10))} blank={p > 1 && at === 0} />
        })}
      </span>
      {(unit || months !== null) && (
        <span className={s.small}>
          {unit && <span className={s.unit}>{unit}</span>}
          {months !== null && (
            <span className={s.months}>
              <Wheel at={months} faces={upTo(11, num)} />
              mo
            </span>
          )}
        </span>
      )}
    </span>
  )
}
