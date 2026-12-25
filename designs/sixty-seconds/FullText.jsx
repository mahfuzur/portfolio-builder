// Everything the résumé says, as an ordinary page. Lines that are also in the minute carry the second they come at.
import { paragraphs, period } from '../../lib/format'
import { LABELS, degree, linksOf, span, stamp } from './minute'
import s from './sixty.module.css'

export default function FullText({ resume, sections, times, rate, onPlayFrom, tab }) {
  const { basics, work, projects, skills, education, interests, extras } = resume
  const side = extras.sideProject
  const outside = paragraphs(extras.outside)

  // the second at which this entry comes up in the minute
  const mark = (id, name) =>
    times && times[id] !== undefined ? (
      <button type="button" className={s.mark} tabIndex={tab} onClick={() => onPlayFrom(times[id])}>
        <span className={s.sr}>Play from</span>
        {stamp(times[id] * rate)}
        <span className={s.sr}>, {name}</span>
      </button>
    ) : null
  const link = (href, words) => (
    <a className={s.link} href={href} tabIndex={tab}>
      {words}
    </a>
  )
  const text = (whole) => paragraphs(whole).map((p, i) => <p key={i} dir="auto">{p}</p>)
  const list = (of) =>
    of.length > 0 && (
      <ul className={s.points}>
        {of.map((h, i) => (
          <li key={i} dir="auto">
            {h}
          </li>
        ))}
      </ul>
    )

  const body = {
    about: [
      basics.summary && ['summary', 'In short', text(basics.summary)],
      extras.why && ['why', 'Why', text(extras.why)],
      extras.how && ['how', 'How I work', text(extras.how)],
      (outside.length > 0 || interests.length > 0) && [
        'outside',
        'Outside work',
        outside.length > 0 ? text(extras.outside) : <p key="t" dir="auto">{interests.map((x) => [x.name, x.keywords.length && `(${x.keywords.join(', ')})`].filter(Boolean).join(' ')).join(', ')}</p>,
      ],
      extras.next && ['next', 'Next', text(extras.next)],
    ].filter(Boolean),
    experience: work.map((w, i) => [
      `work-${i}`,
      w.position || w.name,
      <>
        <p className={s.meta} dir="auto">
          {[w.position && w.name, period(w.startDate, w.endDate)].filter(Boolean).join(', ')}
        </p>
        {text(w.summary)}
        {list(w.highlights)}
        {w.url && link(w.url, w.name)}
      </>,
    ]),
    projects: [
      ...projects.map((p, i) => [
        `projects-${i}`,
        p.name,
        <>
          {(p.startDate || p.endDate) && <p className={s.meta}>{span(p)}</p>}
          {text(p.description)}
          {list(p.highlights)}
          {p.keywords.length > 0 && <p className={s.meta} dir="auto">{p.keywords.join(', ')}</p>}
          {p.url && link(p.url, `See ${p.name}`)}
        </>,
      ]),
      ...(side.name
        ? [
            [
              'side',
              side.name,
              <>
                <p className={s.meta}>Side project</p>
                {text(side.description)}
                {side.url && link(side.url, `See ${side.name}`)}
              </>,
            ],
          ]
        : []),
    ],
    skills: skills.map((g, i) => [i ? `skills-${i}` : 'skills', g.name, g.keywords.length > 0 && <p dir="auto">{g.keywords.join(', ')}</p>]),
    education: education.map((e, i) => [
      `education-${i}`,
      degree(e) || e.institution,
      <>
        <p className={s.meta} dir={degree(e) ? 'auto' : undefined}>
          {[degree(e) && e.institution, span(e)].filter(Boolean).join(', ')}
        </p>
        {e.url && link(e.url, e.institution)}
      </>,
    ]),
  }
  const links = linksOf(resume)

  return (
    <>
      {['about', 'experience', 'projects', 'skills', 'education']
        .filter((k) => sections.includes(k) && body[k].length)
        .map((k) => (
          <section key={k} className={s.part} aria-labelledby={`sixty-${k}`}>
            <h2 id={`sixty-${k}`}>{LABELS[k]}</h2>
            <div>
              {body[k].map(([id, title, inside]) => (
                <article key={id} className={s.entry}>
                  <div className={s.title}>
                    <h3 dir="auto">{title}</h3>
                    {mark(id, title)}
                  </div>
                  {inside}
                </article>
              ))}
            </div>
          </section>
        ))}
      {sections.includes('contact') && links.length > 0 && (
        <section className={s.part} aria-labelledby="sixty-contact">
          <h2 id="sixty-contact">{LABELS.contact}</h2>
          <ul className={s.ways}>
            {links.map((l) => (
              <li key={l.key}>
                <span className={s.meta}>{l.label}</span>
                {link(l.href, l.text)}
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  )
}
