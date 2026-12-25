// What is printed, stuck and stamped on each page of the booklet.
import { Compass, DateStamp, PenLine, Rosette, Seal, Stamp } from './Stamps'
import { InkPad, HandStamp } from './Desk'
import s from './passport.module.css'

const say = (list) => list.filter(Boolean).join(', ')
const typedName = (n) => n.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase()

// Every stamp is a button. The endorsement follows it as plain text for screen readers, for print
// and for a page without scripts; the handwritten one is written on the facing page.
function StampButton({ label, note, brief, i, tilt, className, book, page, id, children }) {
  const open = book.note?.id === id
  return (
    <>
      <button
        type="button"
        className={`${s.stamp} ${className || ''}`}
        style={{ '--tilt': `${tilt}deg`, '--i': i }}
        aria-label={label}
        aria-expanded={open}
        data-first={(page.first && i === 0) || undefined}
        onClick={() => book.read(id, note, page.no - 1)}
      >
        <span className={s.landing}>{children}</span>
      </button>
      <div className={s.after} data-ps-after="">
        {brief || (
          <>
            <p>
              {note.title}
              {note.meta.length > 0 && `. ${note.meta.join('. ')}`}
            </p>
            {note.cards.map((t, k) => (
              <p key={k}>{t}</p>
            ))}
          </>
        )}
      </div>
    </>
  )
}

function Cover({ model, book }) {
  return (
    <div className={s.cover}>
      <Compass mark={model.mark} />
      <p className={s.coverTitle}>
        Travel document
        <span>for one working life</span>
      </p>
      <nav aria-label="Contents">
        <ol className={s.contents}>
          {[{ nav: 'Identity', page: 1 }, ...model.contents].map((c) => (
            <li key={c.nav}>
              <button type="button" onClick={() => book.go(c.page, true)}>
                <span>{c.nav}</span>
                <i aria-hidden="true" />
                <span aria-label={`page ${c.page + 1}`}>{c.page + 1}</span>
              </button>
            </li>
          ))}
        </ol>
      </nav>
    </div>
  )
}

function Identity({ model }) {
  const { counts } = model
  const long = [...model.name].length > 22
  const machine = typedName(model.name)
  const latin = /^[\x20-\x7e]+$/.test(machine)
  const line = (t) => t.replace(/[^A-Z0-9]+/g, '<').padEnd(60, '<')
  const facts = [
    model.label && ['Occupation', model.label],
    model.base && ['Base', model.base],
    counts.since && ['First entry', counts.since],
    model.employer && ['Now with', model.employer],
  ].filter(Boolean)
  return (
    <div className={s.identity} data-spare={(!facts.length && !model.observation) || undefined}>
      <div className={s.portrait}>
        <Rosette seed={model.seed} id="ps-face" copies={8}>
          <circle r="31" className={s.hub} />
          <text y="13" fontSize={[...model.mark].length > 1 ? 34 : 40} textAnchor="middle">
            {model.mark}
          </text>
        </Rosette>
      </div>
      <dl className={s.facts}>
        <div>
          <dt>Name</dt>
          <dd>
            <h1 data-long={long || undefined}>{model.name}</h1>
          </dd>
        </div>
        {facts.map(([k, v]) => (
          <div key={k}>
            <dt>{k}</dt>
            <dd>{v}</dd>
          </div>
        ))}
      </dl>
      {model.observation && (
        <div className={s.observations}>
          <h3>Observations</h3>
          <p data-long={model.observation.length > 100 || undefined}>{model.observation}</p>
        </div>
      )}
      <div className={s.machine} aria-hidden="true">
        {latin && <span>{line(machine)}</span>}
        <span>{line([counts.since && `FROM ${counts.since}`, counts.entries && `ENTRIES ${counts.entries}`, counts.visas && `VISAS ${counts.visas}`].filter(Boolean).join('  ') || 'ONE WORKING LIFE')}</span>
      </div>
    </div>
  )
}

function Entries({ page, book }) {
  const { list } = page
  // stamps land in date order; without dates, in the order the jobs were given
  const marks = list.flatMap((j, n) => [
    { key: `${n}in`, t: j.start ?? j.end },
    ...(j.current ? [] : [{ key: `${n}out`, t: j.end }]),
  ])
  if (marks.every((m) => m.t !== null)) marks.sort((a, b) => a.t - b.t)
  const turn = Object.fromEntries(marks.map((m, i) => [m.key, i]))
  return (
    <ol className={s.entries} data-jobs={list.length}>
      {list.map((j, n) => (
        <li key={j.id} data-ps-job="" style={{ '--dx': j.entry.dx, '--dy': j.entry.dy, '--ex': j.exit.dx, '--ey': j.exit.dy, '--i': turn[`${n}in`] }} data-current={j.current || undefined}>
          <h3 className={s.sr} data-ps-after="">
            {j.name}
          </h3>
          <PenLine seed={j.id + j.name} open={j.current} />
          <PenLine seed={j.id + j.name} open={j.current} tall />
          <div className={s.in}>
            <StampButton id={`${j.id}-in`} label={say(['Entry stamp', j.name, j.from])} note={j.note} i={turn[`${n}in`]} tilt={j.entry.tilt} book={book} page={page}>
              <Stamp id={`${j.id}-in`} {...j.entry} name={j.name} date={j.from} word="ENTRY" />
            </StampButton>
          </div>
          <p className={s.role}>
            {j.role && <span>{j.role}</span>}
            {j.current && j.from && <em>to date</em>}
          </p>
          {!j.current && (
            <div className={s.out}>
              <StampButton id={`${j.id}-out`} label={say(['Exit stamp', j.name, j.to])} note={j.note} brief={<p>{`Left ${j.name}, ${j.to}.`}</p>} i={turn[`${n}out`]} tilt={j.exit.tilt} book={book} page={page}>
                <Stamp id={`${j.id}-out`} {...j.exit} name={j.name} date={j.to} word="EXIT" out />
              </StampButton>
            </div>
          )}
        </li>
      ))}
    </ol>
  )
}

function Collected({ page, book }) {
  return (
    <ol className={s.collected}>
      {page.list.map((j, i) => (
        <li key={j.id}>
          <h3 className={s.sr} data-ps-after="">
            {j.name}
          </h3>
          <StampButton id={j.id} label={say(['Entry and exit', j.name, j.from, j.to])} note={j.note} i={i} tilt={j.entry.tilt} book={book} page={page}>
            <DateStamp from={j.from.slice(-4)} to={j.to.slice(-4)} ink={j.entry.ink} rough={j.entry.rough} hit={j.entry.hit} />
          </StampButton>
        </li>
      ))}
    </ol>
  )
}

function Visas({ page, book }) {
  return (
    <ol className={s.visas} data-ps-visas="">
      {page.list.map((p, i) =>
        p.major ? (
          <li key={p.id} className={s.visaSlot}>
            <h3 className={s.sr} data-ps-after="">
              {p.name}
            </h3>
            <StampButton id={p.id} label={say(['Visa', p.name, p.when])} note={p.note} i={i} tilt={p.press.tilt / 9} className={s.visaButton} book={book} page={page}>
              <span className={s.visa} data-ink={p.press.ink}>
                <span className={s.visaIn}>
                  <Rosette seed={p.name} id={`ps-${p.id}`} className={s.visaRose} copies={5} />
                  <span className={s.visaKind}>
                    Visa
                    {p.words.length > 0 && <i>{p.words.join(', ')}</i>}
                  </span>
                  <b data-long={[...p.name].length > 30 || undefined}>{p.name}</b>
                  {p.text && <span className={s.visaText}>{p.text}</span>}
                  {(p.from || p.to) && (
                    <span className={s.visaDates}>
                      {p.from && (
                        <span>
                          <i>From</i> {p.from}
                        </span>
                      )}
                      {p.to && p.to !== p.from && (
                        <span>
                          <i>Until</i> {p.to}
                        </span>
                      )}
                    </span>
                  )}
                </span>
              </span>
            </StampButton>
          </li>
        ) : (
          <li key={p.id} className={s.transit} data-alone={(i === page.list.length - 1 && page.list.filter((x) => !x.major).length % 2 === 1) || undefined}>
            <h3 className={s.sr} data-ps-after="">
              {p.name}
            </h3>
            <StampButton id={p.id} label={say([p.side ? 'Side project stamp' : 'Transit stamp', p.name, p.when])} note={p.note} i={i} tilt={p.press.tilt} book={book} page={page}>
              <Stamp id={p.id} {...p.press} name={p.name} date={p.to || p.from} word={p.side ? 'SIDE TRIP' : 'TRANSIT'} />
            </StampButton>
          </li>
        )
      )}
    </ol>
  )
}

const Declarations = ({ page }) => (
  <dl className={s.declarations}>
    {page.list.map((d, i) => (
      <div key={i}>
        <dt>{d.label}</dt>
        {d.texts.map((t, k) => (
          <dd key={k}>{t}</dd>
        ))}
      </div>
    ))}
  </dl>
)

const Endorsements = ({ page }) => (
  <>
    <p className={s.lead}>
      <bdi dir="ltr">The holder is qualified in:</bdi>
    </p>
    <ol className={s.skills}>
      {page.list.map((g, i) => (
        <li key={i}>
          <h3>
            <span aria-hidden="true">{String(g.no).padStart(2, '0')}</span>
            {g.name}
          </h3>
          {g.keywords.length > 0 && (
            <ul>
              {g.keywords.map((w, k) => (
                <li key={k}>{w}</li>
              ))}
            </ul>
          )}
        </li>
      ))}
    </ol>
  </>
)

const Seals = ({ page }) => (
  <ol className={s.seals} data-count={page.list.length}>
    {page.list.map((e, i) => (
      <li key={i}>
        <Seal id={`${page.no}-${i}`} name={e.name} year={e.year} points={e.points} />
        <div>
          <h3>{e.degree || e.name}</h3>
          {e.degree && <p>{e.url ? <a href={e.url}>{e.name}</a> : e.name}</p>}
          {!e.degree && e.url && (
            <p>
              <a href={e.url}>Website</a>
            </p>
          )}
          {e.when && (
            <p className={s.when}>
              <bdi>{e.when}</bdi>
            </p>
          )}
        </div>
      </li>
    ))}
  </ol>
)

const Notify = ({ page, model }) => (
  <>
    <p className={s.lead}>
      <bdi dir="ltr">To reach the holder of this document, notify:</bdi>
    </p>
    <p className={s.holder}>{model.name}</p>
    <dl className={s.notify}>
      {page.list.map(([k, text, href], i) => (
        <div key={i}>
          <dt>{k}</dt>
          <dd>
            <a href={href}>{text}</a>
          </dd>
        </div>
      ))}
    </dl>
  </>
)

function Visits({ book }) {
  const { visits } = book
  return (
    <div className={s.visits} data-ps-live="">
      <p className={s.lead}>
        <bdi dir="ltr">
          {visits.list.length === 0
            ? 'The holder welcomes visitors. Press your stamp anywhere on this page.'
            : `${visits.list.length === 1 ? 'One stamp' : `${visits.list.length} stamps`} of yours, kept in this browser.`}
        </bdi>
      </p>
      <div ref={visits.area} className={s.pressArea} onClick={visits.press} onPointerMove={visits.move} onPointerLeave={visits.leave}>
        <ul>
          {visits.list.map((v) => (
            <li key={v.id} className={s.seen} style={{ left: `${v.x * 100}%`, top: `${v.y * 100}%`, '--tilt': `${v.tilt}deg` }} data-fresh={v.fresh || undefined}>
              <span className={s.sr}>Seen {v.date}</span>
              <Stamp id={`seen-${v.id}`} shape={v.shape} ink={v.ink} rough={v.rough} hit={v.hit} name="Seen" date={v.date} word="" plain />
            </li>
          ))}
        </ul>
        <span ref={visits.tool} className={s.tool} aria-hidden="true">
          <HandStamp className={s.toolArt} />
        </span>
      </div>
      {/* its place is kept while the page is clear, so nothing moves under a second press */}
      <button type="button" className={s.clear} data-off={!visits.list.length || undefined} onClick={visits.clear}>
        Clear my stamps
      </button>
    </div>
  )
}

export const KINDS = {
  cover: Cover,
  identity: Identity,
  entries: Entries,
  collected: Collected,
  visas: Visas,
  declarations: Declarations,
  endorsements: Endorsements,
  seals: Seals,
  notify: Notify,
  visits: Visits,
}

// The pen's work: on the facing page, or on a strip along the bottom of a phone.
export function Endorsement({ note, over, close }) {
  const { cards } = note
  const many = cards.length > 1
  const text = cards[note.card] || ''
  return (
    <div className={s.note} key={`${note.id}-${note.card}`} data-full={text.length > 300 || undefined}>
      <p className={s.noteHead}>
        <b>{note.title}</b>
        {note.meta.map((m, i) => (
          <bdi key={i}>{m}</bdi>
        ))}
      </p>
      {text && (
        <p className={s.hand}>
          {text.split(' ').map((w, i) => (
            <span key={i} style={{ '--n': i }}>
              {w}{' '}
            </span>
          ))}
        </p>
      )}
      <p className={s.noteFoot}>
        {note.url && <a href={note.url}>See it</a>}
        {many && (
          <button type="button" onClick={over}>
            {note.card + 1 < cards.length ? `Read on (${note.card + 1} of ${cards.length})` : 'From the start'}
          </button>
        )}
        <button type="button" onClick={close}>
          Close
        </button>
      </p>
    </div>
  )
}

export { InkPad, HandStamp }
