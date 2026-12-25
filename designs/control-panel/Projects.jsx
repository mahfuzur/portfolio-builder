// Projects: eight rows to a page. A title opens its row; the years and the tags are filters.
import { useEffect, useState } from 'react'
import { Empty, EntryTable, Points, Tags } from './parts'
import { plainUrl } from '../../lib/format'
import s from './panel.module.css'

const ROWS = 8
const FEW = 4 // so few projects are shown opened: there is room, and nothing to scan

export default function Projects({ projects, passing, termOf, active, onTag, onYears, range, axis, empty, onClear, live }) {
  const shown = projects.filter((p) => passing.has(p.id))
  const [page, setPage] = useState(0)
  const [open, setOpen] = useState(() => (projects.length <= FEW ? projects.map((p) => p.id) : []))
  const flip = (id) => setOpen((o) => (o.includes(id) ? o.filter((x) => x !== id) : [...o, id]))
  const pages = Math.ceil(shown.length / ROWS)
  const list = shown.map((p) => p.id).join()
  // another filter, another list: back to its first page
  useEffect(() => setPage(0), [list])
  const at = Math.min(page, Math.max(0, pages - 1))
  const rows = shown.slice(at * ROWS, at * ROWS + ROWS)

  return (
    <>
      {rows.length ? (
        <ul className={s.projects}>
          {rows.map((p) => {
            const isOpen = open.includes(p.id)
            const more = p.text || p.points.length > 0 || p.url
            const all = p.span && [p.span.a, axis.lastYear(p.span)]
            const chosen = Boolean(range && all && range[0] === all[0] && range[1] === all[1])
            return (
              <li key={p.id} data-open={isOpen}>
                <div className={s.projectLine}>
                  <h3>
                    <button type="button" className={s.projectName} aria-expanded={isOpen} onClick={() => flip(p.id)}>
                      <svg viewBox="0 0 10 10" width="10" height="10" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M3 1.5 6.8 5 3 8.5" />
                      </svg>
                      <span dir="auto">{p.title}</span>
                    </button>
                  </h3>
                  {p.years && (
                    <button type="button" className={s.years} aria-pressed={chosen} aria-label={`Show ${p.years} only`} onClick={() => onYears(chosen ? null : all)}>
                      {p.years}
                    </button>
                  )}
                </div>
                {isOpen && (
                  <div className={s.projectMore}>
                    {p.text && <p dir="auto">{p.text}</p>}
                    <Points items={p.points} />
                    {p.url && <p><a className={s.link} href={p.url}>{plainUrl(p.url)}</a></p>}
                    {!more && !p.tags.length && <p className={s.note}>The résumé gives only a name for this one.</p>}
                  </div>
                )}
                <Tags tags={p.tags.map((t) => ({ id: termOf(t), label: t }))} active={active} onTag={onTag} />
              </li>
            )
          })}
        </ul>
      ) : (
        <Empty onClear={onClear} note={empty.note(projects)}>{empty.text('Projects')}</Empty>
      )}
      {pages > 1 && (
        <nav className={s.pager} aria-label="Pages of projects">
          <p className={s.mono}>
            {at * ROWS + 1}–{at * ROWS + rows.length} of {shown.length}
          </p>
          <button type="button" className={s.button} aria-disabled={at === 0} onClick={() => at > 0 && setPage(at - 1)}>
            Previous
          </button>
          <button type="button" className={s.button} aria-disabled={at === pages - 1} onClick={() => at < pages - 1 && setPage(at + 1)}>
            Next
          </button>
        </nav>
      )}
      {!live && projects.length > FEW && <div className={s.fallback}><EntryTable caption="Projects" entries={projects} heads={['Project']} full /></div>}
    </>
  )
}
