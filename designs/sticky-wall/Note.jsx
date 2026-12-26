// One note: the sheet in front and the sheets stuck behind it.
import { foreign } from './writing'
import { Star, Underline } from './Doodles'
import s from './sticky.module.css'

export function Txt({ children, className = '' }) {
  const text = String(children || '')
  return (
    <span dir="auto" className={foreign(text) ? `${className} ${s.noto}` : className}>
      {text}
    </span>
  )
}

function Front({ note, still }) {
  const f = note.front
  const size = f.f ? { '--f': f.f } : undefined
  const Head = still ? 'h3' : 'h2' // on the wall it stands right under the name, in the Keep row under the row's own heading
  if (note.size === 'cream')
    return (
      <div className={s.me}>
        {f.star && <Star className={s.star} />}
        <h1 className={s.name} style={{ '--f': f.nameSize }}>
          <Txt>{f.name}</Txt>
        </h1>
        <Underline className={s.nameLine} seed={2} />
        {f.text && (
          <p className={s.line}>
            <Txt>{f.text}</Txt>
          </p>
        )}
        {(f.role || f.where) && (
          <p className={s.role}>
            {f.role && <Txt>{f.role}</Txt>}
            {f.where && <Txt className={s.where}>{f.where}</Txt>}
          </p>
        )}
      </div>
    )
  if (note.size === 's')
    return (
      <p className={s.word} data-long={[...f.word].length > 11 || f.word.split(' ').some((w) => w.length > 8) || undefined}>
        <Txt>{f.word}</Txt>
      </p>
    )
  if (note.size === 'tabs')
    return (
      <>
        <div className={s.tearTop}>
          <p>{f.more ? 'More places to find me' : 'Take a tab'}</p>
          <Underline seed={5} />
        </div>
        <ul className={s.tabs}>
          {f.tabs.map((t, i) => {
            const inside = (
              <span className={s.tabText}>
                <Txt className={s.tabName}>{t.name}</Txt>
                <Txt className={s.tabLink}>{t.text}</Txt>
              </span>
            )
            return <li key={i}>{still ? <span className={s.tab}>{inside}</span> : <a className={s.tab} href={t.href} title={t.text} draggable={false}>{inside}</a>}</li>
          })}
          {/* a short fringe has lost a few tabs already */}
          {Array.from({ length: Math.max(0, 4 - f.tabs.length) }, (_, i) => (
            <li key={`gone${i}`} className={s.gone} aria-hidden="true" />
          ))}
        </ul>
      </>
    )
  return (
    <div className={s.write} style={size}>
      {f.head && (
        <Head className={s.head}>
          {f.head}
          <Underline seed={f.head.length} />
        </Head>
      )}
      {f.title && (
        <h3 className={s.title}>
          <Txt>{f.title}</Txt>
          {f.underline && <Underline seed={3} />}
        </h3>
      )}
      {f.text && (
        <p className={f.head ? '' : s.sub}>
          <Txt>{f.text}</Txt>
        </p>
      )}
      {f.foot && <p className={s.foot}><bdi dir="ltr">{f.foot}</bdi></p>}
      {f.corner && <p className={s.corner}>{f.corner}</p>}
    </div>
  )
}

function Line({ line, still, live }) {
  if (line.kind === 'link')
    return still ? (
      <p className={s.link}>{line.t}</p>
    ) : (
      <p>
        <a className={s.link} href={line.href} tabIndex={live ? undefined : -1} draggable={false}>
          <Txt>{line.t}</Txt>
        </a>
      </p>
    )
  return (
    <p className={line.kind === 'tags' ? s.tags : line.dot ? s.dot : ''}>
      <Txt>{line.t}</Txt>
    </p>
  )
}

export function Sheets({ note, page = 0, open = false, still = false, wall = true }) {
  const n = 1 + note.backs.length
  return (
    <>
      {[null, ...note.backs].map((lines, i) => {
        const depth = (i - page + n) % n
        return (
          <div key={i} className={s.sheet} data-depth={Math.min(depth, 3)} data-paper={note.paper} data-back={i > 0 || undefined} data-turned={(open && depth === 0) || undefined}>
            {lines ? (
              <div className={s.small}>
                {lines.map((line, k) => (
                  <Line key={k} line={line} still={still} live={!wall || (open && depth === 0)} />
                ))}
                {n > 2 && (
                  <span className={s.count} aria-hidden="true">
                    {i} of {n - 1}
                  </span>
                )}
              </div>
            ) : (
              <Front note={note} still={still} />
            )}
          </div>
        )
      })}
    </>
  )
}
