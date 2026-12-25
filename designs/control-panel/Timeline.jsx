// Experience: one lane per job along a year axis, and the chosen job's detail beneath.
import { useBrush } from './brush'
import { Empty, EntryTable, Points, Tags } from './parts'
import s from './panel.module.css'

const HEADS = ['Role', 'Organisation']

function Axis({ axis, rtl, range, onRange }) {
  const brush = useBrush({ axis, rtl, range, onRange })
  const years = Array.from({ length: axis.n }, (_, i) => axis.a + i).filter((y) => y % axis.wide === 0 || y % axis.slim === 0)
  return (
    <div className={s.axisRow}>
      <span className={s.axisHint}>Drag across the years</span>
      <div className={s.axis} aria-hidden="true" {...brush}>
        {years.map((y) => (
          <span key={y} className={`${y % axis.wide ? s.slimOnly : ''} ${y % axis.slim ? s.wideOnly : ''}`} style={{ insetInlineStart: `${axis.at(y + 0.5)}%` }}>
            {y}
          </span>
        ))}
      </div>
    </div>
  )
}

function Plot({ axis, range }) {
  const [lo, hi] = range || [axis.a, axis.b]
  const years = Array.from({ length: axis.n + 1 }, (_, i) => axis.a + i)
  return (
    <div className={s.plot} aria-hidden="true">
      <svg width="100%" height="100%">
        <rect className={s.shade} x="0" y="0" height="100%" width={`${axis.at(lo)}%`} />
        <rect className={s.shade} x={`${axis.at(hi + 1)}%`} y="0" height="100%" width={`${100 - axis.at(hi + 1)}%`} />
        {years.filter((y) => axis.n <= 26 || y % axis.wide === 0).map((y) => (
          <line key={y} className={s.grid} x1={`${axis.at(y)}%`} x2={`${axis.at(y)}%`} y1="0" y2="100%" />
        ))}
      </svg>
    </div>
  )
}

export default function Timeline({ jobs, axis, range, onRange, passing, open, onJob, table, rtl, skillName, active, onTag, empty, onClear, live }) {
  const shown = jobs.filter((j) => passing.has(j.id))
  const detail = shown.find((j) => j.id === open) || shown[0]
  // with nothing to add to its lane, a job has no detail to open
  const says = Boolean(detail && (detail.years || detail.text || detail.url || detail.points.length || detail.cites.length))
  const bar = (j) => {
    const x = axis.at(j.span.from)
    return { x: `${x}%`, width: `${Math.max(0.8, axis.at(axis.end(j.span)) - x)}%` }
  }
  return (
    <>
      {table ? (
        shown.length > 0 && <EntryTable caption="Jobs" entries={shown} heads={HEADS} />
      ) : (
        <div className={s.timeline} role="group" aria-label={axis ? 'Jobs on a year axis' : 'Jobs'}>
          <div className={jobs.length > 10 ? `${s.lanes} ${s.scrolls}` : s.lanes} tabIndex={jobs.length > 10 ? 0 : undefined}>
            {axis && <Axis axis={axis} rtl={rtl} range={range} onRange={onRange} />}
            <div className={s.laneBox}>
              {axis && <Plot axis={axis} range={range} />}
              <ul>
                {jobs.map((j) => {
                  const on = passing.has(j.id)
                  return (
                    <li key={j.id}>
                      <button type="button" className={s.lane} data-on={on} aria-pressed={detail?.id === j.id} onClick={() => onJob(j)}>
                        <span className={s.laneName}>
                          <b dir="auto">{j.title}</b>
                          {(j.under || j.years) && (
                            <span>
                              <bdi>{j.under}</bdi>
                              <span className={s.hear}> {j.years}</span>
                            </span>
                          )}
                        </span>
                        {j.span ? (
                          <span className={s.laneBar}>
                            <svg width="100%" height="16" aria-hidden="true">
                              <rect className={s.bar} height="16" rx="3" {...bar(j)} />
                            </svg>
                          </span>
                        ) : (
                          <span className={`${s.laneBar} ${s.noDates}`}>
                            <span>no dates given</span>
                          </span>
                        )}
                      </button>
                    </li>
                  )
                })}
              </ul>
            </div>
          </div>
        </div>
      )}
      {detail ? (
        !table && says && (
          <article className={s.detail} key={detail.id}>
            <div>
              <h3 dir="auto">{detail.title}</h3>
              <p className={s.detailMeta}>
                {detail.under && (detail.url ? <a className={s.link} href={detail.url}><bdi>{detail.under}</bdi></a> : <bdi>{detail.under}</bdi>)}
                {!detail.under && detail.url && <a className={s.link} href={detail.url}>Website</a>}
                {detail.years && <span className={s.mono}>{detail.years}</span>}
              </p>
              {detail.text && <p dir="auto">{detail.text}</p>}
              <Tags tags={detail.cites.map((id) => ({ id, label: skillName(id) }))} active={active} onTag={onTag} />
            </div>
            <Points items={detail.points} />
          </article>
        )
      ) : (
        <Empty onClear={onClear} note={empty.note(jobs)}>{empty.text('Jobs')}</Empty>
      )}
      {!live && <div className={s.fallback}><EntryTable caption="Jobs" entries={jobs} heads={HEADS} full /></div>}
    </>
  )
}
