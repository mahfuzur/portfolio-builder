// Skills: a bar for each, one block per job or project that names it. Behind it, in grey, the count with no filter.
import { useState } from 'react'
import { Roll } from './parts'
import s from './panel.module.css'

const FIRST = 8 // bars shown before "Show all"; one or two more than that are not worth a button

export default function Skills({ skills, listed, matched, active, onTag, table, live }) {
  const [all, setAll] = useState(false)
  const most = Math.max(1, ...skills.map((k) => k.total))
  const places = String(most).length
  const rows = skills.map((k) => {
    const cite = matched.filter((e) => e.cites.includes(k.id))
    const jobs = cite.filter((e) => e.kind === 'job').length
    const projects = cite.filter((e) => e.kind === 'project').length
    return { ...k, jobs, projects, n: jobs + projects }
  })
  // a chosen skill is always on show, even one from below the fold
  const fold = rows.length > FIRST + 2
  const shown = all || !fold ? rows : rows.filter((k, i) => i < FIRST || active.includes(k.id))
  const share = (n) => `${(n / most) * 100}%`

  const asTable = (list) => (
    <div className={s.tableWrap}>
      <table className={s.table}>
        <caption className={s.hear}>How many jobs and projects name each skill</caption>
        <thead>
          <tr>
            <th scope="col">Skill</th>
            <th scope="col">Jobs</th>
            <th scope="col">Projects</th>
          </tr>
        </thead>
        <tbody>
          {list.map((k) => (
            <tr key={k.id}>
              <th scope="row"><span dir="auto">{k.label}</span></th>
              <td className={s.mono}>{k.jobs}</td>
              <td className={s.mono}>{k.projects}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )

  return (
    <>
      {rows.length > 0 && (
        <p className={s.hear}>
          {`${rows.length} ${rows.length === 1 ? 'skill' : 'skills'} named by jobs or projects. The most named is ${skills[0].label}, by ${skills[0].total}. Choosing a skill filters every panel.`}
        </p>
      )}
      {rows.length > 0 && table && asTable(rows)}
      {rows.length > 0 && !table && (
        <>
          <p className={s.key} aria-hidden="true">
            <span><i className={s.keyJob} />a job names it</span>
            <span><i className={s.keyProject} />a project does</span>
          </p>
          <ul className={s.skills}>
            {shown.map((k) => (
              <li key={k.id}>
                <button type="button" className={s.skill} aria-pressed={active.includes(k.id)} onClick={() => onTag(k.id)}>
                  <span className={s.skillName} dir="auto">{k.label}</span>
                  <svg width="100%" height="12" aria-hidden="true">
                    <rect className={s.ghost} height="12" x="0" width={share(k.total)} rx="2" />
                    <rect className={s.bar} height="12" x="0" width={share(k.jobs)} rx="2" />
                    <rect className={s.barProject} height="12" x={share(k.jobs)} width={share(k.projects)} rx="2" />
                    {most <= 20 && Array.from({ length: k.total - 1 }, (_, i) => <line key={i} className={s.notch} x1={share(i + 1)} x2={share(i + 1)} y1="0" y2="12" />)}
                  </svg>
                  <span className={s.skillCount}>
                    <Roll value={k.n} places={places} />
                    <span className={s.hear}> jobs and projects</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
          {fold && (
            <button type="button" className={`${s.button} ${s.more}`} aria-expanded={all} onClick={() => setAll(!all)}>
              {all ? 'Show the first eight' : `Show all ${rows.length}`}
            </button>
          )}
        </>
      )}
      {listed.length > 0 && (
        <div className={s.listed}>
          {rows.length > 0 && <h3>Also has</h3>}
          <dl>
            {listed.map((f, i) => (
              <div key={i}>
                <dt dir="auto">{f.name}</dt>
                {f.terms.length > 0 && <dd dir="auto">{'\u2002'}{f.terms.join(', ')}</dd>}
              </div>
            ))}
          </dl>
        </div>
      )}
      {!live && rows.length > 0 && <div className={s.fallback}>{asTable(rows)}</div>}
    </>
  )
}
