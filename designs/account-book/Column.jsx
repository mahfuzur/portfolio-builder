import { LINES } from './model'
import Wheels from './Wheels'
import s from './ledger.module.css'

const Amount = ({ parts, struck, heads }) => (
  <>
    {heads.map((h, i) => (
      <span key={h}>
        {struck?.[i] && struck[i] !== parts[i] && <s>{struck[i]}</s>}
        {parts[i]}
      </span>
    ))}
  </>
)

const When = ({ date }) =>
  date && (
    <>
      {date.from}
      {date.to && (
        <span>
          to {date.was && <s aria-hidden="true">{date.was}</s>} {date.to}
        </span>
      )}
    </>
  )

// One column of the ledger: a heading with its figure, and under it the table of lines the figure adds up.
export default function Column({ col, state, order, last, book, at, act, refs }) {
  const { num } = book
  const { id, entries, figure, heads } = col
  const isOpen = state === 'open'
  const { leaf, count, line, told } = at
  const start = leaf * LINES
  const end = Math.min(entries.length, start + LINES)
  const counting = isOpen && count !== null

  let value = figure && { value: figure.max, months: figure.months ? col.at(entries.length - 1).months : null }
  if (figure && counting) value = col.at(count - 1)
  else if (figure && isOpen && !counting && line !== null) value = col.at(line)

  const caption = isOpen && !counting && line !== null ? col.balance(line) : col.label
  const wheels = figure && <Wheels {...value} max={figure.max} unit={figure.unit} num={num} />
  const ids = `ab-${id}`
  // the widths of the fields this column has, for each of the three layouts
  const fields = (date, remarks, amount) => [col.hasDates && date, 'minmax(0, 1fr)', col.hasRemarks && remarks, heads.length > 0 && amount].filter(Boolean).join(' ')

  return (
    <section className={s.column} data-state={state} data-last={last || undefined} style={{ '--row': order }} data-id={id}>
      <div className={s.head} ref={(n) => void (refs.heads.current[id] = n)}>
        <h2>
          <button type="button" aria-expanded={isOpen} aria-controls={ids} onClick={() => act.toggle(id)} onKeyDown={act.headKey}>
            <span className={s.title}>{col.title}</span>
            {figure ? (
              <>
                <span className={s.sr}>, {figure.unit ? `${figure.said} ${col.label.replace(/^\w+ /, '')}` : `${col.label}, ${figure.said}`}</span>
                {wheels}
                <span className={s.caption} aria-hidden="true">
                  {caption}
                </span>
              </>
            ) : (
              <>
                <span className={s.sr}>, </span>
                <span className={s.words}>{col.words}</span>
              </>
            )}
          </button>
        </h2>
        {isOpen && figure && (
          <p className={s.hint}>
            <span className={s.fine}>Run down the lines, and the figure shows the balance at each.</span>
            <span className={s.coarse}>Tap a line, and the figure shows the balance at it.</span>
          </p>
        )}
      </div>

      <div
        id={ids}
        className={s.panel}
        onClick={isOpen ? undefined : () => act.toggle(id)}
        onPointerLeave={isOpen ? (e) => e.pointerType === 'mouse' && act.point(null) : undefined}
      >
        {isOpen && figure && (
          <div className={s.strip} aria-hidden="true" data-on={at.away || undefined}>
            <div>
              <b>{col.title}</b>
              <span>{caption}</span>
              {wheels}
            </div>
          </div>
        )}
        <table
          role="table"
          className={s.lines}
          data-nodates={!col.hasDates || undefined}
          data-one={heads.length === 1 || undefined}
          style={{ '--wide': fields('148px', 'minmax(0, 1.35fr)', '112px'), '--mid': fields('148px', '', '116px'), '--slim': fields('87px', '', heads.length > 1 ? '80px' : '48px') }}
          data-counts={(figure && !figure.unit) || heads.includes('no.') || undefined}
          onKeyDown={act.lineKey}
          onBlur={(e) => isOpen && e.relatedTarget && !e.currentTarget.contains(e.relatedTarget) && act.point(null)}
        >
          <caption className={s.sr}>
            {col.title}: {col.about}
          </caption>
          <thead role="rowgroup">
            <tr role="row">
              {col.hasDates && (
                <th role="columnheader" scope="col">
                  {col.dateHead}
                </th>
              )}
              <th role="columnheader" scope="col">
                Particulars
              </th>
              {col.hasRemarks && (
                <th role="columnheader" scope="col" className={s.remarksHead}>
                  Remarks
                </th>
              )}
              {heads.length > 0 && (
                <th role="columnheader" scope="col" className={s.amount}>
                  {heads.map((h) => (
                    <span key={h}>{h}</span>
                  ))}
                </th>
              )}
            </tr>
          </thead>

          {(col.forward.length > 0 || leaf > 0) && (
            <tbody role="rowgroup" className={s.forward}>
              {leaf > 0 ? (
                <tr role="row" className={s.carry}>
                  {col.hasDates && <td role="cell" />}
                  <td role="cell">Brought over from the leaf before</td>
                  {col.hasRemarks && <td role="cell" className={s.remarks} />}
                  <td role="cell" className={s.amount}>
                    <Amount parts={figure ? col.subtotal(start - 1) : []} heads={heads} />
                  </td>
                </tr>
              ) : (
                col.forward.map((f, i) => (
                  <tr role="row" key={i}>
                    {col.hasDates && (
                      <td role="cell" className={s.date}>
                        <When date={f.date} />
                      </td>
                    )}
                    <td role="cell" className={s.what}>
                      <span className={s.name}>{f.name}</span>
                      {f.sub && <span className={s.sub}>{f.sub}</span>}
                    </td>
                    {col.hasRemarks && (
                      <td role="cell" className={s.remarks}>
                        <p>Brought forward. Not added to the years in work.</p>
                      </td>
                    )}
                    <td role="cell" className={s.amount}>
                      <button type="button" className={s.see} onClick={() => act.show('study')}>
                        see Study
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          )}

          <tbody role="rowgroup" className={s.entries}>
            {entries.map((e, i) => {
              const here = i >= start && i < end
              const isTold = isOpen && told === `${id}-${i}`
              return (
                <tr
                  role="row"
                  key={i}
                  data-line={i}
                  data-off={!here || undefined}
                  data-first={i < 3 || undefined}
                  data-wait={(counting && i >= count) || undefined}
                  data-at={(isOpen && !counting && line === i) || undefined}
                  data-after={(isOpen && !counting && figure && line !== null && i > line) || undefined}
                  data-told={isTold || undefined}
                  onPointerEnter={isOpen ? (ev) => ev.pointerType === 'mouse' && act.point(i) : undefined}
                  onFocus={isOpen ? () => act.point(i, true) : undefined}
                  onClick={isOpen ? (ev) => act.tell(ev, id, i) : undefined}
                >
                  {col.hasDates && (
                    <td role="cell" className={s.date}>
                      {e.shelf !== undefined ? (
                        e.ditto ? (
                          <>
                            <span className={s.sr}>{e.shelf}</span>
                            <i aria-hidden="true">do.</i>
                          </>
                        ) : (
                          e.shelf
                        )
                      ) : (
                        <When date={e.date} />
                      )}
                    </td>
                  )}
                  <td role="cell" className={s.what}>
                    <button
                      type="button"
                      aria-expanded={e.tells ? isTold : undefined}
                      tabIndex={isOpen && at.rove === i ? 0 : -1}
                      className={s.name}
                      data-button={i}
                    >
                      {e.name}
                    </button>
                    {e.sub && <span className={s.sub}>{e.sub}</span>}
                  </td>
                  {col.hasRemarks && (
                    <td role="cell" className={s.remarks}>
                      {e.remark.map((p, k) => (
                        <p key={k} data-more={k > 0 || undefined}>
                          {p}
                        </p>
                      ))}
                      <div className={s.more}>
                        {e.points.length > 0 && (
                          <ul>
                            {e.points.map((p, k) => (
                              <li key={k}>{p}</li>
                            ))}
                          </ul>
                        )}
                        {e.note && <p className={s.note}>{e.note}</p>}
                        {e.link && (
                          <a href={e.link.href}>
                            {e.link.text}
                          </a>
                        )}
                      </div>
                    </td>
                  )}
                  {heads.length > 0 && (
                    <td role="cell" className={s.amount}>
                      <Amount parts={e.amount} struck={e.struck} heads={heads} />
                    </td>
                  )}
                </tr>
              )
            })}
          </tbody>

          {figure && (
            <tfoot role="rowgroup" data-wait={counting || undefined}>
              {end < entries.length ? (
                <tr role="row" className={s.carry}>
                  {col.hasDates && <td role="cell" />}
                  <td role="cell">Carried over</td>
                  {col.hasRemarks && <td role="cell" className={s.remarks} />}
                  <td role="cell" className={s.amount}>
                    <Amount parts={col.subtotal(end - 1)} heads={heads} />
                  </td>
                </tr>
              ) : null}
              <tr role="row" className={s.total} data-later={end < entries.length || undefined}>
                {col.hasDates && <td role="cell" />}
                <td role="cell">Total</td>
                {col.hasRemarks && <td role="cell" className={s.remarks} />}
                <td role="cell" className={s.amount}>
                  <Amount parts={col.total} heads={heads} />
                </td>
              </tr>
            </tfoot>
          )}
        </table>

        {!isOpen && entries.length > 3 && <p className={s.further}>{book.count(entries.length - 3, 'line more', 'lines more')}</p>}
        {isOpen && col.leaves > 1 && (
          <p className={s.leaves}>
            <button type="button" disabled={leaf === 0} onClick={() => act.turn(leaf - 1)}>
              Turn back
            </button>
            <span>
              Leaf {num(leaf + 1)} of {num(col.leaves)}
            </span>
            <button type="button" disabled={leaf === col.leaves - 1} onClick={() => act.turn(leaf + 1)}>
              Turn over
            </button>
          </p>
        )}
        {state === 'narrow' && (
          <span className={s.spine} aria-hidden="true">
            {figure ? col.label : col.words}
          </span>
        )}
      </div>
    </section>
  )
}
