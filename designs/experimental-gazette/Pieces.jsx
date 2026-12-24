// The pieces of the paper. The same markup serves the sheet and the plain column.
import { plainUrl } from '../../lib/format'
import s from './gazette.module.css'

const dir = (rtl) => (rtl ? 'rtl' : undefined)

// The flat slab a piece lies under until it is reached.
const Cover = () => <span className={s.cover} aria-hidden="true" />

function Piece({ id, className, slab, head, children, ...rest }) {
  return (
    <article id={id} data-piece={id} data-slab={slab} tabIndex={0} aria-labelledby={head} className={`${s.piece} ${className}`} {...rest}>
      {children}
      <Cover />
    </article>
  )
}

const Out = ({ href, children }) => (
  <a className={s.out} href={href}>
    {children || plainUrl(href)}
    <i aria-hidden="true">↗</i>
  </a>
)

export function Job({ job, slab, next }) {
  const head = `${job.id}-h`
  return (
    <Piece id={job.id} head={head} className={s.job} slab={slab} data-look={job.no % 3} data-rich={job.rich ? '1' : undefined} dir={dir(job.rtl)}>
      <div className={s.climb}>
        <h3 id={head} className={s.head}>
          {job.lines.map((l, i) => (
            <span key={i}>{l} </span>
          ))}
        </h3>
        <i className={s.bar} aria-hidden="true" />
      </div>
      <div className={s.col}>
        {job.position && (
          <p className={s.role} dir="auto">
            <mark>{job.position}</mark>
          </p>
        )}
        <p className={s.meta}>
          <span>Report {job.no}</span>
          {job.when && <b>{job.when}</b>}
          {job.url && <Out href={job.url} />}
        </p>
        {(job.lede || job.rest.length > 0) && (
          <div className={s.story} dir="auto">
            <span className={s.ground} aria-hidden="true" />
            {job.lede && <p className={s.lede}>{job.lede}</p>}
            {job.rest.map((p, i) => (
              <p key={i} className={s.thread}>
                {p}
              </p>
            ))}
          </div>
        )}
        {!job.highlights.length && <span className={s.block} aria-hidden="true" />}
        {job.highlights.length > 0 && (
          <div className={s.drop}>
            <i className={s.wire} aria-hidden="true" />
            <div className={s.findings}>
              <h4>Findings</h4>
              <ol>
                {job.highlights.map((h, i) => (
                  <li key={i} dir="auto">
                    {h}
                  </li>
                ))}
              </ol>
            </div>
          </div>
        )}
        {next && (
          <a className={s.next} href={`#${next.id}`}>
            Next report <i aria-hidden="true">→</i>
          </a>
        )}
      </div>
    </Piece>
  )
}

export function Note({ note, slab }) {
  const head = `${note.id}-h`
  const result = note.highlights.length > 0
  const boxed = result || note.keywords.length > 0 || note.url
  return (
    <Piece id={note.id} head={head} className={s.note} slab={slab} data-look={note.no % 2} dir={dir(note.rtl)}>
      <h3 id={head} className={s.name} dir="auto">
        {note.title}
      </h3>
      <div className={s.strand}>
        <p className={s.meta}>
          <span>Field note {note.no}</span>
          {note.when && <b>{note.when}</b>}
        </p>
        {note.overWhy && (
          <p className={s.see}>
            <a href={`#${note.over}`}>{note.overWhy}</a>
          </p>
        )}
        {note.text.map((t, i) => (
          <p key={i} className={s.body} dir="auto">
            {t}
          </p>
        ))}
      </div>
      {boxed && (
        <div className={s.result}>
          {result && <h4>Result</h4>}
          {note.highlights.map((h, i) => (
            <p key={i} dir="auto">
              {h}
            </p>
          ))}
          {note.keywords.length > 0 && (
            <ul className={s.tags}>
              {note.keywords.map((t, i) => (
                <li key={i}>{t}</li>
              ))}
            </ul>
          )}
          {note.url && <Out href={note.url} />}
        </div>
      )}
    </Piece>
  )
}

export function Editorial({ data, rtl }) {
  return (
    <Piece id="editorial" head="editorial-h" className={s.editorial} slab="3" dir={dir(rtl)}>
      <h2 id="editorial-h" className={s.kicker}>
        <mark>Editorial</mark>
      </h2>
      {data.lead && (
        <p className={s.lead} dir="auto" data-long={data.lead.length > 420 ? '2' : data.lead.length > 210 ? '1' : undefined}>
          {data.lead}
        </p>
      )}
      <div className={s.after}>
        {data.more.length > 0 && (
          <div className={s.more}>
            {data.more.map((p, i) => (
              <p key={i} dir="auto">
                {p}
              </p>
            ))}
          </div>
        )}
        {data.why.length > 0 && (
          <div className={s.why}>
            <h3>Why it matters here</h3>
            {data.why.map((p, i) => (
              <p key={i} dir="auto">
                {p}
              </p>
            ))}
          </div>
        )}
      </div>
    </Piece>
  )
}

export function Brief({ brief, slab }) {
  const head = `${brief.id}-h`
  return (
    <Piece id={brief.id} head={head} className={s.brief} slab={slab} data-look={brief.look} data-long={brief.text.join(' ').length > 160 ? '1' : undefined}>
      <h3 id={head} className={s.briefHead}>
        {brief.title}
      </h3>
      {brief.name && (
        <p className={s.briefName} dir="auto">
          {brief.name}
        </p>
      )}
      {brief.text.map((t, i) => (
        <p key={i} className={s.briefText} dir="auto">
          {t}
        </p>
      ))}
      {brief.url && <Out href={brief.url} />}
    </Piece>
  )
}

export function BackIssues({ back }) {
  return (
    <Piece id={back.id} head="back-h" className={s.back} slab="2">
      <h3 id="back-h" className={s.backHead}>
        Back issues
      </h3>
      <ul>
        {back.items.map((x, i) => (
          <li key={i}>
            <span className={s.backWhen}>{x.when}</span>
            <span dir="auto">
              <b>{x.title}</b>
              {x.text && <> {x.text}</>}
            </span>
          </li>
        ))}
      </ul>
    </Piece>
  )
}

export function Corrections({ education }) {
  return (
    <Piece id={education.id} head="corrections-h" className={s.corrections} slab="0">
      <h2 id="corrections-h">Corrections and clarifications</h2>
      <p className={s.dry}>For the record, on education:</p>
      <ul>
        {education.items.map((e, i) => (
          <li key={i} dir="auto">
            {e.what && <b>{e.what}. </b>}
            {e.url ? <a href={e.url}>{e.where}</a> : e.where}
            {e.when && <>, {e.when}</>}.
          </li>
        ))}
      </ul>
    </Piece>
  )
}

export function Imprint({ copy }) {
  return (
    <Piece id="imprint" head="imprint-h" className={s.imprint} slab="1" dir={dir(copy.rtl)}>
      <h2 id="imprint-h" className={s.imprintHead}>
        Imprint
      </h2>
      <p className={s.colophon} dir="auto">
        {copy.name}
        {copy.where && <span>{copy.where}</span>}
      </p>
      <ul className={s.addresses}>
        {copy.contact.map((c, i) => (
          <li key={i}>
            <a href={c.href}>
              <span>{c.label}</span>
              <b>{c.text}</b>
            </a>
          </li>
        ))}
      </ul>
    </Piece>
  )
}

export function Index({ skills }) {
  return (
    <section id="index" className={s.index} aria-labelledby="index-h">
      <h2 id="index-h">Index of skills</h2>
      <dl>
        {skills.map((g, i) => (
          <div key={i}>
            <dt dir="auto">{g.name}</dt>
            {g.keywords.map((w, j) => (
              <dd key={j} dir="auto">
                {w}
              </dd>
            ))}
          </div>
        ))}
      </dl>
    </section>
  )
}
