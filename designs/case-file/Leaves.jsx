// What lies on each leaf of the file. A leaf is one side of an open spread.
import { plainUrl } from '../../lib/format'
import { Clip, Drawn, Fastener, Seal, Tick } from './Objects'
import { day, initials, KINDS } from './model'
import s from './casefile.module.css'

const Points = ({ items }) =>
  items.length > 0 && (
    <ul className={s.points}>
      {items.map((t, i) => (
        <li key={i}>{t}</li>
      ))}
    </ul>
  )

const Head = ({ children, sheet = 1, of = 1 }) => (
  <header className={s.head}>
    <h2>
      {children}
      {sheet > 1 && ', continued'}
    </h2>
    {of > 1 && (
      <span>
        Sheet {sheet} of {of}
      </span>
    )}
  </header>
)

const Paper = ({ children, className = '' }) => (
  <div className={`${s.paper} ${className}`}>
    <Fastener />
    {children}
  </div>
)

function Summary({ leaf, file }) {
  const parts = [
    ['Remarks', leaf.remarks],
    ['Reason given for the work', leaf.reason],
    ['Method', leaf.method],
    ['Wanted next', leaf.next ? [leaf.next] : []],
  ].filter((p) => p[1].length)
  return (
    <Paper className={parts.length || leaf.margin ? '' : s.half}>
      <div className={s.subject}>
        <div className={s.frame} aria-hidden="true">
          <Clip />
          <b>{file.initials}</b>
        </div>
        <p className={s.field}>Subject</p>
        <h1 className={s.name}>{leaf.name}</h1>
        {leaf.rows.length > 0 && (
          <dl className={s.rows}>
            {leaf.rows.map(([k, v]) => (
              <div key={k}>
                <dt className={s.field}>{k}</dt>
                <dd>{v}</dd>
              </div>
            ))}
          </dl>
        )}
      </div>
      {parts.map(([title, text], i) => (
        <section key={title} className={i ? s.part : `${s.part} ${s.lead}`}>
          <h2 className={s.field}>{title}</h2>
          {text.map((p, n) => (
            <p key={n}>{p}</p>
          ))}
        </section>
      ))}
      {leaf.margin && (
        <p className={s.margin}>
          <span className={s.unseen}>Margin note, outside work: </span>
          {leaf.margin}
        </p>
      )}
    </Paper>
  )
}

function Sleeve({ x, act, opened }) {
  return (
    <button
      type="button"
      className={s.sleeve}
      data-sleeve={x.i}
      aria-expanded={opened}
      aria-label={`Exhibit ${x.letter}, ${KINDS[x.kind]}: ${x.name}`}
      onClick={(e) => act.take(x.i, e.currentTarget)}
    >
      <span className={s.pocket}>
        <Drawn x={x} className={s.item} />
        <span className={s.film} />
      </span>
      <span className={s.label}>
        <b>Exhibit {x.letter}</b>
        <span>{x.name}</span>
      </span>
    </button>
  )
}

const Sleeves = ({ leaf, act, open }) => (
  <>
    <Fastener />
    <div className={s.sleeves} data-count={leaf.items.length}>
      {leaf.items.map((x) => (
        <Sleeve key={x.i} x={x} act={act} opened={open === x.i} />
      ))}
    </div>
  </>
)

// stands in for the exhibits when there are none: what else is in the file
function Contents({ leaf, file, act, open }) {
  const say = { history: 'entry', capabilities: 'group', records: 'item', contact: 'route', exhibits: 'exhibit' }
  const many = { history: 'entries', capabilities: 'groups', records: 'items', contact: 'routes', exhibits: 'exhibits' }
  const rest = file.sections.slice(1)
  return (
    <>
      <Fastener />
      {rest.length > 0 && (
        <div className={s.slip}>
          <h2 className={s.field}>Contents of this file</h2>
          <ol className={s.contents}>
            {rest.map((sec, i) => (
              <li key={sec.id}>
                <button type="button" onClick={() => act.go(i + 1)}>
                  <b>{i + 2}</b>
                  <span>{sec.label}</span>
                  <i>
                    {file.counts[sec.id]} {file.counts[sec.id] === 1 ? say[sec.id] : many[sec.id]}
                  </i>
                </button>
              </li>
            ))}
          </ol>
        </div>
      )}
      {leaf.items.length > 0 ? (
        <div className={s.sleeves} data-count="1">
          <Sleeve x={leaf.items[0]} act={act} opened={open === leaf.items[0].i} />
        </div>
      ) : (
        <LeafStamp file={file} />
      )}
    </>
  )
}

const Refs = ({ refs, act }) =>
  refs.length > 0 && (
    <p className={s.refs}>
      {refs.map(({ exhibit, named }) => (
        <button key={exhibit.i} type="button" onClick={() => act.bring(exhibit.i)} aria-label={`${named ? 'See' : 'Same years: see'} Exhibit ${exhibit.letter}, ${exhibit.name}`}>
          {named ? 'See' : 'Cf.'} Exhibit {exhibit.letter}
        </button>
      ))}
    </p>
  )

const Report = ({ leaf, act, file }) => (
  <Paper className={leaf.entries.length === 1 && !leaf.entries[0].summary && !leaf.entries[0].highlights.length ? s.half : ''}>
    <Head sheet={leaf.sheet} of={leaf.of}>
      History
    </Head>
    <ol className={s.entries} data-dated={leaf.entries.some((j) => j.when.length) || undefined}>
      {leaf.entries.map((j) => (
        <li key={j.n}>
          <p className={s.when}>
            <b>{j.n}</b>
            {j.when.map((w) => (
              <span key={w}>{w} </span>
            ))}
          </p>
          <div>
            <h3>{j.position || j.name}</h3>
            {j.position && <p className={s.at}>{j.url ? <a href={j.url}>{j.name}</a> : j.name}</p>}
            {j.summary && <p>{j.summary}</p>}
            <Points items={j.highlights} />
            {file.sections.some((x) => x.id === 'exhibits') && <Refs refs={j.refs} act={act} />}
          </div>
        </li>
      ))}
    </ol>
  </Paper>
)

const Periods = ({ leaf }) => (
  <Paper className={s.graph}>
    <header className={s.head}>
      <h3>Periods, to scale</h3>
    </header>
    <div className={s.plot} data-many={leaf.rows.length > 9 || undefined}>
      <div className={s.years} aria-hidden="true">
        {leaf.years.map(({ y, x }) => (
          <span key={y} style={{ insetInlineStart: `${x}%` }}>
            {y}
          </span>
        ))}
      </div>
      <ul>
        {leaf.rows.map((r) => (
          <li key={r.mark} data-exhibit={r.exhibit || undefined}>
            {/* a name starts where its bar starts, or ends where its bar ends when that is far along */}
            <p style={r.x > 45 ? { textAlign: 'end', paddingInlineEnd: `${Math.max(0, 100 - r.x - r.w)}%` } : { paddingInlineStart: `${r.x}%` }}>
              <b>{r.mark}</b> {r.name}
              <span className={s.unseen}>, {r.when}</span>
            </p>
            <i data-open={r.open || undefined} style={{ marginInlineStart: `${r.x}%`, width: `${Math.min(r.w, 100 - r.x)}%` }} />
          </li>
        ))}
      </ul>
    </div>
  </Paper>
)

const Register = ({ leaf, act }) => (
  <Paper>
    <Head sheet={leaf.sheet} of={leaf.of}>
      Exhibits
    </Head>
    {leaf.sheet === 1 && (
      <p className={s.intro}>
        {leaf.total === 1 ? 'One exhibit is held.' : `${leaf.total} exhibits are held, each in its own sleeve.`} Take one out to read the account inside.
      </p>
    )}
    <ol className={s.register}>
      {leaf.items.map((x) => (
        <li key={x.i}>
          <b aria-hidden="true">{x.letter}</b>
          <div>
            <h3>
              <button type="button" onClick={() => act.take(x.i)}>
                {x.name}
              </button>
            </h3>
            <p>{[`One ${KINDS[x.kind]}`, x.when].filter(Boolean).join(', ')}</p>
            {x.keywords.length > 0 && <p>Filed under: {x.keywords.join(', ')}</p>}
          </div>
        </li>
      ))}
    </ol>
  </Paper>
)

const Form = ({ leaf }) => (
  <Paper>
    <Head sheet={leaf.sheet} of={leaf.of}>
      Capabilities
    </Head>
    {leaf.groups.map((g, i) => (
      <section key={i} className={s.group}>
        <h3>
          {g.name}
          {g.keywords.length === 0 && <Tick n={i} />}
        </h3>
        {g.keywords.length > 0 && (
          <ul>
            {g.keywords.map((k, n) => (
              <li key={n}>
                <span className={s.box}>
                  <Tick n={n + i} />
                </span>
                {k}
              </li>
            ))}
          </ul>
        )}
      </section>
    ))}
  </Paper>
)

const Method = ({ leaf, act }) => (
  <Paper>
    {leaf.method.length > 0 && (
      <section className={s.statement}>
        <header className={s.head}>
          <h3>Statement of method</h3>
        </header>
        {leaf.method.map((p, i) => (
          <p key={i}>{p}</p>
        ))}
      </section>
    )}
    {leaf.cross.length > 0 && (
      <section className={s.cross}>
        <header className={s.head}>
          <h3>Seen in the exhibits</h3>
        </header>
        <ul>
          {leaf.cross.map(([k, list]) => (
            <li key={k}>
              <span>{k}</span>
              <span className={s.letters}>
                {list.map((x) => (
                  <button key={x.i} type="button" aria-label={`Exhibit ${x.letter}, ${x.name}`} onClick={() => act.bring(x.i)}>
                    {x.letter}
                  </button>
                ))}
              </span>
            </li>
          ))}
        </ul>
      </section>
    )}
  </Paper>
)

const Certificates = ({ leaf }) => (
  <>
    <Fastener />
    <h2 className={s.unseen}>Records</h2>
    {leaf.items.map((e, i) => {
      const what = [e.studyType, e.area].filter(Boolean).join(' in ')
      const years = [day(e.startDate), day(e.endDate)].filter(Boolean).join(' to ')
      return (
        <article key={i} className={s.certificate}>
          <Seal text={initials(e.institution).slice(0, 3)} />
          <p className={s.field}>{what ? 'Certificate held' : 'Attendance'}</p>
          <h3>{what || e.institution}</h3>
          {what && <p>{e.url ? <a href={e.url}>{e.institution}</a> : e.institution}</p>}
          {!what && e.url && (
            <p>
              <a href={e.url}>{plainUrl(e.url)}</a>
            </p>
          )}
          {years && <p>{years}</p>}
        </article>
      )
    })}
  </>
)

const Interests = ({ leaf }) => (
  <Paper>
    <header className={s.head}>
      <h3>Register of interests</h3>
    </header>
    <p className={s.intro}>The following have been declared.</p>
    <ol className={s.declared}>
      {leaf.items.map((x, i) => (
        <li key={i}>
          <b aria-hidden="true">{i + 1}</b>
          <span>
            {x.name}
            {x.keywords.length > 0 && <i>{x.keywords.join(', ')}</i>}
          </span>
        </li>
      ))}
    </ol>
  </Paper>
)

const Routing = ({ leaf }) => (
  <Paper>
    <Head>Contact</Head>
    <p className={s.intro}>Enquiries should be sent by {leaf.rows.length > 1 ? 'any of these routes.' : 'this route.'}</p>
    <ul className={s.routing}>
      {leaf.rows.map((r, i) => (
        <li key={i}>
          <a href={r.href}>
            <span className={s.field}>{r.route}</span>
            <span>{r.text}</span>
          </a>
        </li>
      ))}
    </ul>
  </Paper>
)

const Enquiry = ({ leaf }) => (
  <>
    <Fastener />
    <div className={`${s.slip} ${s.enquiry}`}>
      <h3 className={s.slipTitle}>Enquiry slip</h3>
      <dl className={s.rows}>
        <div>
          <dt className={s.field}>To</dt>
          <dd>{leaf.name}</dd>
        </div>
        {leaf.next.length > 0 && (
          <div>
            <dt className={s.field}>Wanted next</dt>
            <dd>
              {leaf.next.map((p, i) => (
                <p key={i}>{p}</p>
              ))}
            </dd>
          </div>
        )}
      </dl>
      {leaf.email && (
        <a className={s.stampButton} href={`mailto:${leaf.email}`}>
          Write now
        </a>
      )}
    </div>
  </>
)

// a bare leaf still carries the mark of the file it belongs to
const LeafStamp = ({ file }) => (
  <span className={s.leafStamp} aria-hidden="true">
    {file.initials}
  </span>
)

function Tail({ file, sec, act }) {
  const next = file.sections[sec + 1]
  const to = next ? sec + 1 : 0
  return (
    <>
      <Fastener />
      {file.sections.length > 1 && (
        <div className={`${s.slip} ${s.tail}`}>
          <p className={s.field}>{next ? `End of ${file.sections[sec].label}` : 'End of file'}</p>
          <button type="button" className={s.textButton} onClick={() => act.go(to)}>
            Turn to {file.sections[to].label}
          </button>
        </div>
      )}
      <LeafStamp file={file} />
    </>
  )
}

export const LEAF = {
  summary: Summary,
  sleeves: Sleeves,
  contents: Contents,
  report: Report,
  periods: Periods,
  register: Register,
  form: Form,
  method: Method,
  certificates: Certificates,
  interests: Interests,
  routing: Routing,
  enquiry: Enquiry,
  tail: Tail,
}

// the full account of one exhibit, typed on the inside of the object
export function Account({ x, history, level: H = 'h3' }) {
  return (
    <>
      <Drawn x={x} className={s.accountArt} />
      <p className={s.exhibitNo}>
        Exhibit {x.letter}, {KINDS[x.kind]}
      </p>
      <H className={s.accountName}>{x.name}</H>
      {x.when && <p className={s.accountWhen}>{x.when}</p>}
      {x.description && <p>{x.description}</p>}
      <Points items={x.highlights} />
      {x.keywords.length > 0 && (
        <p>
          <span className={s.field}>Filed under</span> {x.keywords.join(', ')}
        </p>
      )}
      {x.refs && history && (
        <p>
          <span className={s.field}>History</span> entry {x.refs.job.n}, {x.refs.job.name}
          {!x.refs.named && ' (same years)'}
        </p>
      )}
      {x.url && (
        <p>
          <span className={s.field}>See it</span> <a href={x.url}>{plainUrl(x.url)}</a>
        </p>
      )}
      <p className={s.pencilled}>{x.note}</p>
    </>
  )
}
