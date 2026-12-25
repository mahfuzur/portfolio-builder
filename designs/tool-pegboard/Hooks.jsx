// What hangs on the board: one thing for each skill, or a canvas roll for a whole group of them.
import { Outline, Shadow, Tool } from './Drawn'
import { usePull } from './usePull'
import s from './board.module.css'

// "Fernbank Studio, Kiln Yard" in one breath, for the tag and for screen readers
export const usedAt = (skill) => skill.places.map((p) => p.name).join(', ')
const said = (skill) => (skill.places.length ? `used at ${usedAt(skill)}` : skill.group ? `part of ${skill.group}` : '')

export function Hook({ skill, out, benched, shown, onPress, onTake, onRead }) {
  const { places, group } = skill
  const read = places.length > 0
  const take = shown && !out // pulled in front of a tool that still hangs
  return (
    <li className={s.cell} data-hook={skill.id} data-out={out ? '' : undefined} data-shown={shown ? '' : undefined} data-other={skill.other ? '' : undefined}>
      <span className={s.prong} aria-hidden="true" />
      <Outline name={skill.tool} />
      <div className={s.tag}>
        <span className={s.string} aria-hidden="true" />
        <span className={s.kraft}>
          {read ? (
            <>
              <small>Used at</small>
              <span className={s.lines}>
                {places.map((p, i) => (
                  <span key={i}>{p.name}</span>
                ))}
              </span>
            </>
          ) : group ? (
            <>
              <small>Part of</small>
              <span className={s.lines}>{group}</span>
            </>
          ) : (
            <span className={s.lines}>{skill.name}</span>
          )}
          {(read || take) && (
            <span className={s.acts}>
              {read && (
                <button type="button" onClick={() => onRead(skill)} aria-label={`Where ${skill.name} was used`}>
                  Read more
                </button>
              )}
              {take && (
                <button type="button" onClick={() => onTake(skill)} aria-label={`Take down: ${skill.name}`}>
                  Take down
                </button>
              )}
            </span>
          )}
        </span>
      </div>
      <Shadow name={skill.tool} />
      <button type="button" className={s.tool} data-body={skill.id} data-tool={skill.tool} data-grip="" onClick={(e) => onPress(skill, e.detail === 0)}>
        <Tool name={skill.tool} />
        <span className={s.sr}>
          {`${benched ? 'Hang back' : 'Take down'}: ${[skill.name, said(skill)].filter(Boolean).join(', ')}`}
        </span>
      </button>
      <span className={s.tip} aria-hidden="true" />
      <span className={s.label} dir="auto" aria-hidden="true">
        <span>{skill.name}</span>
      </span>
    </li>
  )
}

export function Roll({ roll }) {
  const pull = usePull()
  return (
    <li className={`${s.cell} ${s.rollCell}`}>
      <span className={s.prong} aria-hidden="true" />
      <div className={s.roll}>
        <span className={s.strap} aria-hidden="true" />
        <div className={s.canvas} {...pull.state}>
          <ul ref={pull.inner}>
            {roll.tools.map((t) => (
              <li key={t.id}>
                <Tool name={t.tool} />
                <span dir="auto">
                  <b>{t.name}</b>
                  {t.places.length > 0 && <small>Used at {usedAt(t)}</small>}
                </span>
              </li>
            ))}
          </ul>
        </div>
        <button type="button" className={s.rolled} {...pull.grip}>
          <b dir="auto">{roll.name}</b>
          <small>{roll.tools.length} skills</small>
          <small>{pull.open ? 'Roll it up' : 'Pull down'}</small>
        </button>
      </div>
    </li>
  )
}
