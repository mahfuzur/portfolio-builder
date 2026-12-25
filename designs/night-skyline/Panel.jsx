import { plainUrl } from '../../lib/format'
import s from './night-skyline.module.css'

const mark = (i) => (i === 0 ? 'G' : String(i))

const Close = ({ onClose }) => (
  <button type="button" className={s.close} onClick={onClose} aria-label="Close">
    <svg viewBox="0 0 16 16" aria-hidden="true">
      <path d="M3 3l10 10M13 3L3 13" />
    </svg>
  </button>
)

// What the lit building says: one line for each floor, in the order the windows come on
export function BuildingPanel({ b, floor, onFloor, onClose, close }) {
  const numbered = b.kind !== 'light' && b.lines.length > 1
  return (
    <>
      <header>
        <p className={s.title} dir="auto">
          {b.title}
        </p>{' '}
        {b.when && <p className={s.when} dir="ltr">{b.when}</p>}
        {b.beside && <div className={s.beside}>{b.beside}</div>}
        {close && <Close onClose={onClose} />}
      </header>
      {b.about ? (
        <div className={s.words}>
          {b.about.map((p, i) => (
            <div key={i}>
              {p.label && <p className={s.label}>{p.label}</p>}
              {p.text.map((t, k) => (
                <p key={k} dir="auto">
                  {t}
                </p>
              ))}
            </div>
          ))}
        </div>
      ) : (
        <ol className={s.lines} data-numbered={numbered || undefined}>
          {b.lines.map((l, i) =>
            l.text || l.skills.length ? (
              <li key={i} data-line={i} data-on={floor === i || undefined} data-role={(b.hasRole && i === 0) || undefined} style={{ '--f': i }} onPointerEnter={(e) => e.pointerType === 'mouse' && onFloor(i)} onClick={() => onFloor(i)}>
                {numbered && (
                  <span className={s.mark} aria-hidden="true">
                    {mark(i)}
                  </span>
                )}
                <div>
                  {l.href ? (
                    <p>
                      <span className={s.label}>{l.label}</span> <a href={l.href}>{l.text}</a>
                    </p>
                  ) : (
                    l.text && <p dir="auto">{l.text}</p>
                  )}
                  {l.rest && (
                    <ul className={s.rest}>
                      {l.rest.map((t, k) => (
                        <li key={k} dir="auto">
                          {t}
                        </li>
                      ))}
                    </ul>
                  )}
                  {l.skills.length > 0 && (
                    <ul className={s.chips} aria-label="Skills">
                      {l.skills.map((k, n) => (
                        <li key={n} data-family={k.family}>
                          {k.name}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </li>
            ) : null
          )}
        </ol>
      )}
      {(b.words?.length > 0 || b.url) && (
        <footer>
          {b.words?.length > 0 && <p dir="auto">{b.words.join(' · ')}</p>}
          {b.url && <a href={b.url}>{plainUrl(b.url)}</a>}
        </footer>
      )}
    </>
  )
}

// What a window colour stands for, and where it is lit
export function FamilyPanel({ f, onVisit, onClose }) {
  const met = f.groups.some((g) => g.skills.some((k) => k.met))
  const unmet = f.groups.some((g) => g.skills.some((k) => !k.met))
  return (
    <>
      <header>
        <p className={s.when}>
          {f.buildings.length === 0 ? 'No building names it' : `Lit in ${f.buildings.length} building${f.buildings.length > 1 ? 's' : ''}`}
        </p>
        <Close onClose={onClose} />
      </header>
      {f.groups.map((g, i) => (
        <div key={i} className={s.group}>
          <p className={s.title} dir="auto">
            {g.name}
          </p>
          {g.skills.length > 0 && (
            <ul className={s.chips}>
              {g.skills.map((k, n) => (
                <li key={n} data-family={f.key} data-unmet={!k.met || undefined}>
                  {k.name}
                </li>
              ))}
            </ul>
          )}
        </div>
      ))}
      {f.buildings.length > 0 && (
        <ul className={s.visits}>
          {f.buildings.map((b) => (
            <li key={b.id}>
              <button type="button" onClick={() => onVisit(b.id)} dir="auto">
                {b.title}
              </button>
            </li>
          ))}
        </ul>
      )}
      {met && unmet && <p className={s.note}>A hollow square is a skill no building names.</p>}
    </>
  )
}
