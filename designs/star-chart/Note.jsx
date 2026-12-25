// The slip of paper beside a star.
import { plainUrl } from '../../lib/format'
import { way } from './List'
import { pair } from './text'
import { Arrow, Cross, Star } from './Marks'
import s from './chart.module.css'

export function Note({ m, star, box, onStar, onGo, onClose }) {
  const g = m.groups.find((x) => x.id === star.group)
  const i = g.stars.indexOf(star)
  const n = g.stars.length
  const skill = Boolean(star.skill)
  const title = skill ? g.name : star.title || ''
  const over = skill ? 'Skills' : g.kind === 'person' ? (i ? star.over : '') : star.head && star.title === g.name ? g.sub : g.kind === 'study' && star.over ? star.over : pair(g.name, g.kind === 'job' ? g.when : g.sub)
  const under = g.kind === 'person' && i === 0 ? star.over : ''
  const words = star.text && !(g.kind === 'study') ? [star.text] : star.paras
  const tie = g.kind === 'project' && g.tie && m.jobs.find((j) => j.id === g.tie)
  const made = g.kind === 'job' && i === 0 ? g.projects : []
  const label = title || star.text
  return (
    <div className={s.note} ref={box} role="dialog" aria-label={label} tabIndex={-1} data-note="">
      <div className={s.slip} key={star.id}>
        <div className={s.noteWords} data-scrolls="">
          {over && (
            <p className={s.over} dir={way(over)}>
              {over}
            </p>
          )}
          {title && (
            <h2 dir={way(title)} data-small={[...title].length > 44 || undefined}>
              {title}
            </h2>
          )}
          {under && <p className={s.over}>{under}</p>}
          {words.map((p, k) => (
            <p key={k} className={star.text ? s.said : undefined} dir={way(p)}>
              {p}
            </p>
          ))}
          {skill ? (
            <ul className={s.all}>
              {g.stars.map((x) => (
                <li key={x.id} aria-current={x === star || undefined}>
                  <button type="button" onClick={() => onStar(x.id)}>
                    {x.title}
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            star.list.length > 0 && (
              <ul className={s.noteList}>
                {star.list.map((t, k) => (
                  <li key={k} dir={way(t)}>
                    <Star mark="four" />
                    <span>{t}</span>
                  </li>
                ))}
              </ul>
            )
          )}
          {star.keywords?.length > 0 && <p className={s.kinds}>{star.keywords.join(', ')}</p>}
          {made.length > 0 && (
            <div className={s.made}>
              <p>{made.length === 1 ? 'A project from this time' : 'Projects from this time'}</p>
              {made.map((p) => (
                <button type="button" key={p.id} onClick={() => onGo(p.id)}>
                  {p.name}
                </button>
              ))}
            </div>
          )}
          {tie && star.head && (
            <div className={s.made}>
              <p>Tied to</p>
              <button type="button" onClick={() => onGo(tie.id)}>
                {tie.name}
              </button>
            </div>
          )}
          {star.url && (
            <p className={s.link}>
              <a href={star.url} aria-label={`${title}: ${plainUrl(star.url)}`}>
                {plainUrl(star.url)}
              </a>
            </p>
          )}
        </div>
        {n > 1 && (
          <div className={s.steps}>
            <button type="button" onClick={() => onStar(g.stars[(i + n - 1) % n].id)} aria-label="The star before">
              <Arrow back />
            </button>
            <span>
              Star {i + 1} of {n}
            </span>
            <button type="button" onClick={() => onStar(g.stars[(i + 1) % n].id)} aria-label="The next star">
              <Arrow />
            </button>
          </div>
        )}
      </div>
      <button type="button" className={s.shut} onClick={onClose} aria-label="Close this note">
        <Cross />
      </button>
    </div>
  )
}
