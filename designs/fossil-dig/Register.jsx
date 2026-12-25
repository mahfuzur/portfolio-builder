// The finds register: an index of everything in the square, and the entry that is open.
import { plainUrl } from '../../lib/format'
import { Picture } from './icons'
import s from './dig.module.css'

export function Story({ find }) {
  return (
    <>
      {find.parts.map((part, i) => (
        <div key={i} className={s.part}>
          {part.head && <h4>{part.head}</h4>}
          {part.text.map((t, k) => (
            <p key={k} dir="auto">
              {t}
            </p>
          ))}
        </div>
      ))}
      {find.points.length > 0 && (
        <ul className={s.points}>
          {find.points.map((t, i) => (
            <li key={i} dir="auto">
              {t}
            </li>
          ))}
        </ul>
      )}
      {find.words?.length > 0 && (
        <p className={s.words} dir="auto">
          {find.words.join(', ')}
        </p>
      )}
      {find.url && (
        <p>
          <a className={s.link} href={find.url}>
            {plainUrl(find.url)}
          </a>
        </p>
      )}
    </>
  )
}

function Beside({ m, find, onOpen }) {
  if (!find.beside) return null
  const bone = m.finds[find.beside.find]
  return (
    <p className={s.beside}>
      <button type="button" onClick={() => onOpen(bone.id)}>
        {find.beside.why === 'dates' ? 'Same years as find' : 'Goes with find'} {bone.n}
      </button>
    </p>
  )
}

function Skills({ m, find, found, onOpen }) {
  return (
    <dl className={s.scatter}>
      {m.groups.map((g, i) => (
        <div key={i}>
          {g.name && <dt dir="auto">{g.name}</dt>}
          <dd>
            {g.finds.map((id) => {
              const f = m.finds[id]
              return (
                <button key={id} type="button" className={s.word} data-found={found.has(id) || undefined} aria-current={id === find.id || undefined} onClick={() => onOpen(id)}>
                  <span className={s.no}>{f.n}</span>
                  {found.has(id) ? <span dir="auto">{f.title}</span> : <span className={s.blank}>{m.groups.length < 9 ? 'under sand' : '…'}</span>}
                </button>
              )
            })}
          </dd>
        </div>
      ))}
    </dl>
  )
}

export function Entry({ m, find, cell, found, colors, onOpen, onUncover }) {
  const is = found.has(find.id)
  const title = m.sections.find((x) => x.key === find.section).title
  const skills = find.section === 'skills'
  const left = skills ? m.groups.flatMap((g) => g.finds).filter((id) => !found.has(id)) : []
  const where = find.tray ? 'in the tray' : find.clean ? 'on the surface' : cell ? `cell ${cell}` : ''
  return (
    <article className={s.entry} data-found={is || undefined}>
      <header className={s.entryHead}>
        <span className={s.bigTag} data-found={is || undefined}>
          {find.n}
        </span>
        <p className={s.kicker}>
          <b>{title}</b>
          <span>{[is && find.remains, where].filter(Boolean).join(', ')}</span>
        </p>
      </header>
      {is && !skills && <Picture find={find} colors={colors} w={96} h={96} className={s.picture} />}
      {is ? (
        <h3 dir="auto">{find.title}</h3>
      ) : (
        <h3 className={s.unknown}>Not yet uncovered</h3>
      )}
      {is && find.sub && (
        <p className={s.sub} dir="auto">
          {find.sub}
        </p>
      )}
      {!is && !skills && (
        <>
          <p dir="ltr" className={s.note}>{cell ? `It lies under the sand in ${cell}. Brush it clear, or have it cleared for you.` : 'It lies under the sand.'}</p>
          <button type="button" className={s.plain} onClick={() => onUncover([find.id])}>
            Uncover it
          </button>
        </>
      )}
      {is && !skills && <Story find={find} />}
      {is && <Beside m={m} find={find} onOpen={onOpen} />}
      {skills && <Skills m={m} find={find} found={found} onOpen={onOpen} />}
      {skills && left.length > 0 && (
        <button type="button" className={s.plain} onClick={() => onUncover(left)}>
          {left.length === 1 ? 'Uncover the last one' : `Uncover all ${left.length === m.groups.flatMap((g) => g.finds).length ? left.length : `${left.length} that are left`}`}
        </button>
      )}
    </article>
  )
}

export function Index({ m, places, found, open, onOpen }) {
  return (
    <div className={s.index}>
      {m.sections.map((sec) => {
        const done = sec.finds.filter((f) => found.has(f.id)).length
        const short = sec.finds.length <= 5 && sec.key !== 'skills'
        return (
          <section key={sec.key} data-short={short || undefined}>
            <h3>
              {sec.title}
              <span>{done === sec.finds.length ? 'all uncovered' : done ? `${sec.finds.length - done} still under sand` : 'not yet uncovered'}</span>
            </h3>
            <ul>
              {sec.finds.map((f) => {
                const is = found.has(f.id)
                const what = is ? f.title : 'not yet uncovered'
                return (
                  <li key={f.id}>
                    <button type="button" data-found={is || undefined} aria-current={f.id === open || undefined} onClick={() => onOpen(f.id)} aria-label={`Find ${f.n}, ${what}`}>
                      <span className={s.no}>{f.n}</span>
                      {short && (
                        <span className={s.what} dir={is ? 'auto' : undefined}>
                          {what}
                        </span>
                      )}
                      {short && <span className={s.at}>{places?.get(f.id)?.cell || ''}</span>}
                    </button>
                  </li>
                )
              })}
            </ul>
          </section>
        )
      })}
    </div>
  )
}
