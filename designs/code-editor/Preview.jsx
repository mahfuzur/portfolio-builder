// The reading side: one file as ordinary formatted text, with real headings, lists and tables.
// Every block carries data-b, the number of the source block it was made from, so the editor can tie the two together.
import { Fragment } from 'react'
import { paragraphs, period, plainUrl } from '../../lib/format'
import s from './preview.module.css'

// The part of a text that has been typed so far. The rest keeps its place and stays readable to screen readers.
function Typed({ text, cut }) {
  if (cut === undefined || cut >= text.length) return text
  const n = Math.max(0, cut)
  return (
    <>
      {text.slice(0, n)}
      <i className={s.caret} aria-hidden="true" />
      <span className={s.untyped}>{text.slice(n)}</span>
    </>
  )
}

const Points = ({ items }) =>
  items.length > 0 && (
    <ul className={s.points}>
      {items.map((x, i) => (
        <li key={i}>{x}</li>
      ))}
    </ul>
  )

const Name = ({ url, children }) => (url ? <a href={url}>{children}</a> : children)

// `reach` is the last block typed so far; `cut` how far into its line the typing has come.
// `open` opens another file; without it (no scripts) the list links to the same file further down the page.
export default function Preview({ file, reach = Infinity, cut, open, only }) {
  const { id, data, title } = file
  const at = (b, ...names) => ({ 'data-b': b, className: [s.block, ...names, b > reach ? s.wait : ''].filter(Boolean).join(' ') })
  const h2 = <h2 className={s.title}>{title}</h2>

  if (id === 'readme') {
    let b = 1
    const longest = Math.max(...data.name.split(/[\s-]+/).map((w) => [...w].length), 4)
    return (
      <article className={s.page}>
        <h1 {...at(0, s.name)} style={{ '--w': longest, '--most': data.name.length > 22 ? '10cqi' : '15cqi' }}>
          {/* the source line starts with "# " */}
          <Typed text={data.name} cut={reach === 0 ? cut - 2 : undefined} />
        </h1>
        {data.sentence && (
          <p {...at(b, s.lead)}>
            <Typed text={data.sentence} cut={reach === b++ ? cut : undefined} />
          </p>
        )}
        {data.facts.length > 0 && (
          <p {...at(b++, s.facts)}>
            {data.facts.map((x, i) => (
              <span key={i}>{x}</span>
            ))}
          </p>
        )}
        {data.files.length > 0 && (
          <div {...at(b, s.folder)}>
            <h2 className={s.small}>In this folder</h2>
            <ul>
              {data.files.map((f) => {
                const row = (
                  <>
                    <b>{f.name}</b>
                    <span>
                      <bdi>{f.says}</bdi>
                    </span>
                  </>
                )
                return (
                  <li key={f.id} data-file={f.id}>
                    {open ? (
                      <button type="button" onClick={() => open(f.id)}>
                        {row}
                      </button>
                    ) : (
                      <a href={`#${f.id}-file`}>{row}</a>
                    )}
                  </li>
                )
              })}
            </ul>
          </div>
        )}
      </article>
    )
  }

  if (id === 'about')
    return (
      <article className={`${s.page} ${s.prose}`}>
        {data.map((p, i) => (
          <section key={i} {...at(i)}>
            {i === 0 && h2}
            {p.title && <h3>{p.title}</h3>}
            {p.link && (
              <p className={s.strong}>
                <Name url={p.link.url}>{p.link.name}</Name>
              </p>
            )}
            {p.ps.map((x, n) => (
              <p key={n} className={i === 0 && n === 0 ? s.open : undefined}>
                {x}
              </p>
            ))}
            <Points items={p.items} />
          </section>
        ))}
      </article>
    )

  if (id === 'experience') {
    const dated = data.some((j) => j.startDate || j.endDate)
    return (
      <article className={s.page}>
        <div {...at(0)}>{h2}</div>
        <ol className={dated ? s.jobs : `${s.jobs} ${s.undated}`}>
          {data.map((j, i) => (
            <li key={i} {...at(i + 1)}>
              {dated && <span className={s.when}>{period(j.startDate, j.endDate)}</span>}
              <div>
                <h3>{j.position || <Name url={j.url}>{j.name}</Name>}</h3>
                {j.position && (
                  <p className={s.place}>
                    <Name url={j.url}>{j.name}</Name>
                  </p>
                )}
                {paragraphs(j.summary).map((p, n) => (
                  <p key={n}>{p}</p>
                ))}
                <Points items={j.highlights} />
              </div>
            </li>
          ))}
        </ol>
      </article>
    )
  }

  if (id === 'projects')
    return (
      <article className={s.page}>
        {h2}
        <ul className={only ? `${s.cards} ${s.wide}` : s.cards}>
          {data.map((p, i) => {
            const when = p.startDate || p.endDate ? period(p.startDate, p.endDate) : ''
            return (
              <li key={i} {...at(i, s.card)}>
                {when && <span className={s.when}>{when}</span>}
                <h3>{p.name}</h3>
                {paragraphs(p.description).map((x, n) => (
                  <p key={n}>{x}</p>
                ))}
                <Points items={p.highlights} />
                {p.keywords.length > 0 && <p className={s.tags}>{p.keywords.join(', ')}</p>}
                {p.url && (
                  <a className={s.see} href={p.url}>
                    {plainUrl(p.url)}
                  </a>
                )}
              </li>
            )
          })}
        </ul>
      </article>
    )

  if (id === 'skills') {
    const bare = data.every((k) => !k.keywords.length)
    return (
      <article className={s.page}>
        {h2}
        <table className={s.table}>
          <thead {...at(0)}>
            <tr>
              <th scope="col">Area</th>
              {!bare && <th scope="col">Skill</th>}
            </tr>
          </thead>
          {data.map((k, i) => (
            <tbody key={i} {...at(i + 1)}>
              {(k.keywords.length ? k.keywords : ['']).map((x, n) => (
                <tr key={n}>
                  {n === 0 && (
                    <th scope="rowgroup" rowSpan={k.keywords.length || 1}>
                      {k.name}
                    </th>
                  )}
                  {!bare && <td>{x}</td>}
                </tr>
              ))}
            </tbody>
          ))}
        </table>
      </article>
    )
  }

  if (id === 'education') {
    const dated = file.when.some(Boolean)
    return (
      <article className={s.page}>
        {h2}
        <ul className={dated ? s.jobs : `${s.jobs} ${s.undated}`}>
          {data.map((e, i) => {
            const degree = [e.studyType, e.area].filter(Boolean).join(' ')
            return (
              <li key={i} {...at(i)}>
                {dated && <span className={s.when}>{file.when[i]}</span>}
                <div>
                  <h3>{degree || <Name url={e.url}>{e.institution}</Name>}</h3>
                  {degree && (
                    <p className={s.place}>
                      <Name url={e.url}>{e.institution}</Name>
                    </p>
                  )}
                </div>
              </li>
            )
          })}
        </ul>
      </article>
    )
  }

  // contact
  return (
    <article className={s.page}>
      {h2}
      <ul className={s.contact}>
        {data.map((r, i) => (
          <Fragment key={i}>
            <li {...at(i)}>
              {r.href ? (
                <a href={r.href} data-main={r.label === 'email' || undefined}>
                  <span>{r.label}</span>
                  <b>{r.href.startsWith('mailto:') ? r.text : plainUrl(r.text)}</b>
                </a>
              ) : (
                <p>
                  <span>{r.label}</span>
                  <b>{r.text}</b>
                </p>
              )}
            </li>
          </Fragment>
        ))}
      </ul>
    </article>
  )
}
