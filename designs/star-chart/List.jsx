// The index of constellations: the whole chart as plain text. It is the page itself until the sky can be drawn, what
// a screen reader reads in place of the canvas, what is printed, and the panel behind the Index button.
import { plainUrl } from '../../lib/format'
import { isRtl } from './text'
import { Cross, Star } from './Marks'
import s from './chart.module.css'

export const way = (t) => (isRtl(t) ? 'rtl' : 'ltr')

function Link({ url, name, tab }) {
  return (
    <p>
      <a href={url} tabIndex={tab} aria-label={`${name}: ${plainUrl(url)}`}>
        {plainUrl(url)}
      </a>
    </p>
  )
}

// The name of an entry. On the live chart it is a button that goes there.
function Name({ text, mark, live, tab, onClick }) {
  const inside = (
    <>
      <Star mark={mark} className={s.entryStar} />
      <span dir={way(text)}>{text}</span>
    </>
  )
  return (
    <h3>
      {live ? (
        <button type="button" tabIndex={tab} onClick={onClick}>
          {inside}
        </button>
      ) : (
        <span className={s.entryName}>{inside}</span>
      )}
    </h3>
  )
}

function Group({ g, live, tab, inked, onGo, onStar }) {
  const [first, ...rest] = g.stars
  // stars that say something the heading and the paragraphs have not said already
  const told = rest.filter((x) => x.text && !first.paras.includes(x.text))
  const course = g.kind === 'study' && first.head && first.title !== g.name ? [first.title, ...rest.filter((x) => x.size === 3).map((x) => x.title)].join(', ') : ''
  const starName = (x, i) => x.text || (i === 0 && g.kind === 'project' ? 'About this project' : x.title)
  return (
    <li className={s.entry} data-inked={inked || undefined}>
      <Name text={g.name} mark={first.mark} live={live} tab={tab} onClick={() => onGo(g.id)} />
      {g.sub && <p className={s.entrySub} dir={way(g.sub)}>{g.sub}</p>}
      {course && !live && <p dir={way(course)}>{course}</p>}
      {first.paras.map((p, i) => (
        <p key={i} dir={way(p)}>
          {p}
        </p>
      ))}
      {live ? (
        <ul className={s.points}>
          {g.stars.map((x, i) => (
            <li key={x.id}>
              <button type="button" tabIndex={tab} onClick={() => onStar(x.id)}>
                <Star mark={x.mark} />
                <span dir={way(starName(x, i))}>{starName(x, i)}</span>
              </button>
            </li>
          ))}
        </ul>
      ) : g.kind === 'skills' ? (
        <p>{g.stars.map((x) => x.title).join(', ')}</p>
      ) : (
        (told.length > 0 || first.text) && (
          <ul className={s.points}>
            {(first.text ? [first, ...told] : told).map((x) => (
              <li key={x.id}>
                <Star mark={x.mark} />
                <span dir={way(x.text)}>{x.text}</span>
              </li>
            ))}
          </ul>
        )
      )}
      {first.list.length > 0 && (
        <ul className={s.points}>
          {first.list.map((t, i) => (
            <li key={i}>
              <Star mark="four" />
              <span dir={way(t)}>{t}</span>
            </li>
          ))}
        </ul>
      )}
      {!live && first.keywords?.length > 0 && <p className={s.entrySub}>{first.keywords.join(', ')}</p>}
      {g.kind !== 'study' || g.stars.length < 2 || first.head ? first.url && <Link url={first.url} name={g.name} tab={tab} /> : g.stars.filter((x) => x.url).map((x) => <Link key={x.id} url={x.url} name={x.title} tab={tab} />)}
    </li>
  )
}

export function List({ m, live, open, inked, onGo, onStar, onClose, panel }) {
  // closed, the list is still there to be read, but the Tab key does not wander into it
  const tab = live && !open ? -1 : undefined
  const [first, ...said] = m.person.stars
  const parts = [
    { title: 'Along the path', list: [m.study, ...m.jobs].filter(Boolean) },
    { title: 'Projects', list: m.projects },
    { title: 'Skills', list: m.clusters },
  ].filter((p) => p.list.length)
  return (
    <main className={s.index} data-open={open || undefined} ref={panel} data-scrolls="" aria-label={live ? 'Index of constellations' : undefined}>
      <div className={s.indexIn}>
        {live && (
          <div className={s.indexTop}>
            <p>Index of constellations</p>
            <button type="button" className={s.round} tabIndex={tab} onClick={onClose} aria-label="Close the index" data-first="">
              <Cross />
            </button>
          </div>
        )}
        <header className={s.head}>
          <Star mark="glory" className={s.headStar} />
          <h1 dir={way(m.person.name)}>{m.person.name}</h1>
          {(m.label || m.where) && <p className={s.headSub}>{[m.label, m.where].filter(Boolean).join(', ')}</p>}
          {first.paras.map((p, i) => (
            <p key={i} dir={way(p)}>
              {p}
            </p>
          ))}
          {live && (
            <button type="button" className={s.toHome} tabIndex={tab} onClick={() => onGo('person')}>
              Show on the chart
            </button>
          )}
        </header>
        {said.length > 0 && (
          <section>
            <h2>Around the name</h2>
            <ul className={s.entries}>
              {said.map((x) => (
                <li key={x.id} className={s.entry}>
                  <Name text={x.title} mark={x.mark} live={live} tab={tab} onClick={() => onStar(x.id)} />
                  {x.over && <p className={s.entrySub} dir={way(x.over)}>{x.over}</p>}
                  {x.paras.map((p, i) => (
                    <p key={i} dir={way(p)}>
                      {p}
                    </p>
                  ))}
                  {x.list.length > 0 && <p>{x.list.join('; ')}</p>}
                  {x.url && <Link url={x.url} name={x.title} tab={tab} />}
                </li>
              ))}
            </ul>
          </section>
        )}
        {parts.map((p) => (
          <section key={p.title}>
            <h2>{p.title}</h2>
            <ul className={s.entries}>
              {p.list.map((g) => (
                <Group key={g.id} g={g} live={live} tab={tab} inked={inked?.has(g.id)} onGo={onGo} onStar={onStar} />
              ))}
            </ul>
          </section>
        ))}
        {m.links.length > 0 && (
          <section>
            <h2>Contact</h2>
            <ul className={s.mail}>
              {m.links.map((l) => (
                <li key={l.href}>
                  <span>{l.name}</span>
                  <a href={l.href} tabIndex={tab}>
                    {l.text}
                  </a>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </main>
  )
}
