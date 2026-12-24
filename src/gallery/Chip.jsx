// A design that is not built yet is shown as a colour chip: its ground colour with its other colours beneath.
import { inkOn } from './colors'
import s from './gallery.module.css'

export default function Chip({ colors, number, large }) {
  const [ground, ...rest] = colors
  return (
    <div className={large ? `${s.chip} ${s.chipLarge}` : s.chip} style={{ background: ground, color: inkOn(ground, rest) }} aria-hidden="true">
      <span className={s.chipNo}>{number}</span>
      <div className={s.chipRest}>
        {rest.map((c) => (
          <i key={c} style={{ background: c }} />
        ))}
      </div>
    </div>
  )
}
