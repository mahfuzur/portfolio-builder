// The plastic under the glass: a power switch, vents, and on phones and tablets the six keys.
import { Arrow } from './glyphs'
import s from './boot-screen.module.css'

const KEYS = [
  ['Escape', 'Esc', 'esc'],
  ['ArrowUp', 'Up', 'up'],
  ['Enter', 'Enter', 'enter'],
  ['ArrowLeft', 'Left', 'left'],
  ['ArrowDown', 'Down', 'down'],
  ['ArrowRight', 'Right', 'right'],
]

export default function Deck({ onKey, onPower }) {
  return (
    <div className={s.deck}>
      <div className={s.vents} aria-hidden="true" />
      <div className={s.keys} role="group" aria-label="Keys">
        {KEYS.map(([key, name, area]) => (
          <button key={key} type="button" className={s.cap} data-key={area} aria-label={name} onClick={() => onKey(key)}>
            <span>{key.startsWith('Arrow') ? <Arrow to={area} /> : name}</span>
          </button>
        ))}
      </div>
      <button type="button" className={s.power} onClick={onPower} aria-label="Power: restart and repeat the self-test">
        <span className={s.lamp} />
        <span className={s.switch} />
      </button>
    </div>
  )
}
