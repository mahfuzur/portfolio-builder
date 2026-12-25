import { brush } from './brush'
import { drift } from './Picture'
import s from './mid.module.css'

// The skills as a hanging mobile. A thread runs from the ceiling through every arm; on a phone the thread stays
// and the shapes hang beside it, left and right in turn.
const BITS = [
  'M10 34C6 12 30 2 50 8C70 14 92 8 96 28C100 52 74 60 54 56C34 52 14 58 10 34Z',
  'M8 14C16 4 30 10 38 22C48 36 64 38 82 30C98 24 106 38 96 48C78 66 44 62 24 46C12 36 2 24 8 14Z',
  'M52 4C72 4 84 16 84 33C84 50 70 62 52 62C34 62 20 50 20 33C20 16 32 4 52 4Z',
  'M4 33C22 6 82 6 100 33C82 60 22 60 4 33Z',
  'M52 2L98 34L52 64L6 34Z',
  'M14 56C6 26 30 2 58 8C88 14 102 40 92 58C70 64 40 62 14 56Z',
]
const INK = BITS.map((d, i) => brush(d, 3, 60 + i))
const FILLS = ['tomato', 'teal', 'mustard', 'walnut']
// the first arm hangs in front of the large mustard shape, where cream shows and mustard would not
const paint = (arm, k) => (arm === 0 && k % 4 === 2 ? 'cream' : FILLS[k % 4])

export default function Mobile({ arms }) {
  let n = 0
  return (
    <ul className={s.mobile}>
      {arms.map((arm, a) => {
        const items = arm.items
        const count = items.length
        // hang each arm from between two of its shapes, first to one side and then to the other
        const before = count < 2 ? 1 : Math.min(count - 1, Math.max(1, Math.floor(count / 2) + (a % 2 ? 1 : 0)))
        const pivot = count < 2 ? 0.5 : before / count
        const sag = (i) => {
          const x = (i + 0.5) / count
          return 26 * (2 * x - 1) ** 2
        }
        return (
          <li key={a} className={s.arm} data-host="" data-pic="" style={{ '--count': count, '--before': pivot * count, ...drift(a + 3) }}>
            {arm.name && (
              <h3 className={s.armName} dir="auto">
                <span>{arm.name}</span>
              </h3>
            )}
            <div className={s.swing}>
              <div className={s.lean}>
                {count > 1 && (
                  <svg className={s.rod} viewBox="0 0 100 30" preserveAspectRatio="none" aria-hidden="true" focusable="false">
                    <path d={`M${50 / count} ${sag(0) + 2}Q50 ${2 - sag(0)} ${100 - 50 / count} ${sag(0) + 2}`} />
                  </svg>
                )}
                <ul className={s.bits}>
                  {items.map((name, i) => {
                    const k = n++
                    const form = (k * 5 + a) % BITS.length
                    return (
                      <li key={i} style={{ '--from': `${count > 1 ? sag(i).toFixed(1) : 0}px`, '--drop': `${[34, 74, 48, 92, 40][(k + a) % 5]}px` }}>
                        <span className={s.bit} aria-hidden="true">
                          <svg className={s.colour} viewBox="0 0 104 66" focusable="false">
                            <path d={BITS[form]} fill={`var(--${paint(a, k)})`} />
                          </svg>
                          <svg className={s.line} viewBox="0 0 104 66" focusable="false">
                            <path d={INK[form]} />
                          </svg>
                        </span>
                        <span className={s.bitName} dir="auto">
                          {name}
                        </span>
                      </li>
                    )
                  })}
                </ul>
              </div>
            </div>
          </li>
        )
      })}
    </ul>
  )
}
