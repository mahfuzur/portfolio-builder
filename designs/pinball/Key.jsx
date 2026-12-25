// The key to the table: what each kind of target holds, and how much of it is lit.
import { GROUPS } from './model'
import s from './pinball.module.css'

const ICON = {
  about: <path d="M7 5V23M21 5V23M14 21V10M10 14L14 9.5L18 14" />,
  experience: <path d="M6 4V24M11 5V12M11 16V23M22 14H16M19 10.5L15.5 14L19 17.5" />,
  projects: <><circle cx="14" cy="14" r="10" /><circle cx="14" cy="14" r="5" className={s.iconFill} /></>,
  skills: <path d="M22 4V24M17 6V11M17 17V22M5 14H12M9 10.5L12.5 14L9 17.5" />,
  education: <path d="M6 24V12A8 8 0 0 1 22 12V20M12 24V12A2 2 0 0 1 16 12V20" />,
  contact: <><circle cx="14" cy="14" r="10" /><circle cx="14" cy="14" r="3" className={s.iconFill} /></>,
}

export function Key({ m, isRead, aimed, onGo, count, onReset }) {
  const total = m.items.length
  return (
    <>
      <p className={s.count}>
        <b>{count}</b> of {total} lit
        {count > 0 && <button type="button" className={s.plain} onClick={onReset}>Reset</button>}
      </p>
      <ul className={s.key}>
        {m.keys.map((k) => {
          const items = m.items.filter((i) => i.group === k)
          const left = items.filter((i) => !isRead(i.id)).length
          return (
            <li key={k}>
              <button type="button" onClick={(e) => onGo(k, e.detail === 0 ? 'key' : 'click')} data-aim={aimed === k || undefined} data-lit={left === 0 || undefined}>
                <svg viewBox="0 0 28 28" aria-hidden="true">{ICON[k]}</svg>
                <span>
                  <b>{GROUPS[k].title}</b>
                  <small>{GROUPS[k].on}</small>
                </span>
                <span className={s.pips} aria-hidden="true">
                  {items.map((i) => <i key={i.id} data-lit={isRead(i.id) || undefined} />)}
                </span>
                <span className={s.sr}>{left === 0 ? 'All read' : `${left} of ${items.length} unread`}</span>
              </button>
            </li>
          )
        })}
      </ul>
    </>
  )
}

export function HowTo({ pressed, done }) {
  return (
    <div className={s.how}>
      <h2>{done ? 'All lit' : 'Hold to aim'}</h2>
      <div className={s.keys} aria-hidden="true">
        <kbd data-on={pressed.left || undefined}>Shift</kbd>
        <kbd data-on={pressed.right || undefined}>Shift</kbd>
      </div>
      <ol>
        <li>
          <b>Hold</b> <span className={s.byKey}>either Shift key.</span><span className={s.byTouch}>either half of the table.</span> The flipper catches the ball and the next story lights up.
        </li>
        <li>
          <b>Let go.</b> The ball flies there, and the story opens.
        </li>
      </ol>
      <p>Or press any target. Quick taps just flip, for playing.</p>
    </div>
  )
}
