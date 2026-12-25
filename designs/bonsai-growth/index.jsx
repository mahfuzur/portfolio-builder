import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Scene, { box, ToolIcon } from './Scene'
import { startGrowing } from './engine'
import { fonts } from './fonts'
import { build } from './model'
import s from './bonsai.module.css'

const Text = ({ of }) => of.map((p, i) => <p key={i}>{p}</p>)
const Points = ({ of }) =>
  of.length > 0 && (
    <ul className={s.points}>
      {of.map((t, i) => (
        <li key={i}>{t}</li>
      ))}
    </ul>
  )
const Link = ({ href, children }) => (href ? <a href={href}>{children}</a> : children)
// years run from left to right in every script
const When = ({ children }) =>
  children ? (
    <span className={s.when}>
      <bdi dir="ltr">{children}</bdi>
    </span>
  ) : null

const Bud = () => (
  <svg viewBox="-9 -13 18 27" className={s.budMark} aria-hidden="true">
    <path d="M-1.5 6C-1 9-1 10 0 13" stroke="#6d7f45" strokeWidth="1.8" fill="none" />
    <path d="M0 7C-7 5-7-5 0-10 7-5 7 5 0 7z" fill="#c9745f" />
    <path d="M0 7C-3 3-3-5 0-10 3-5 4 3 0 7z" fill="#e6a18c" />
    <path d="M-5 5C-2 9 2 9 5 5 2 6-2 6-5 5z" fill="#6d7f45" />
  </svg>
)

// The projects of one branch: each bud opens a note.
const Notes = ({ list, title, open, onOpen, H = 'h4' }) => (
  <div className={s.notes}>
    {title && <p className={s.notesTitle}>{title}</p>}
    {list.map((p, i) => (
      <details key={i} open={open.has(p)} onToggle={(e) => onOpen(p, e.currentTarget.open)}>
        <summary>
          <Bud />
          <H>{p.name}</H>
          <When>{p.when}</When>
        </summary>
        <div className={s.note}>
          <Text of={p.text} />
          <Points of={p.points} />
          {p.tags.length > 0 && <p className={s.quiet}>{p.tags.join(', ')}</p>}
          {p.url && (
            <p>
              <a href={p.url}>{p.url.replace(/^https?:\/\/(www\.)?/i, '').replace(/\/$/, '')}</a>
            </p>
          )}
        </div>
      </details>
    ))}
  </div>
)

const Job = ({ job, H = 'h3', number }) => (
  <>
    <H className={s.title}>
      {number && (
        <span className={s.badge} aria-hidden="true">
          {number}
        </span>
      )}
      {job.title}
    </H>
    {(job.org || job.when) && (
      <p className={s.facts}>
        {job.org ? <Link href={job.url}>{job.org}</Link> : job.url && <a href={job.url}>{job.url.replace(/^https?:\/\//, '')}</a>}
        <When>{job.when}</When>
      </p>
    )}
    {job.line && <p className={s.line}>{job.line}</p>}
    {job.text && <Text of={job.text} />}
    {job.points && <Points of={job.points} />}
  </>
)

export default function BonsaiGrowth({ resume, settings }) {
  const m = useMemo(() => build(resume, settings), [resume, settings])
  const root = useRef(null)
  const grow = useRef(null)
  const [here, setHere] = useState('intro')
  const [open, setOpen] = useState(() => new Set())
  const { words: w, stations } = m
  const b = box(m.tree)

  useEffect(() => {
    const before = document.body.style.background
    document.body.style.background = m.colors.wall
    return () => {
      document.body.style.background = before
    }
  }, [m])

  useEffect(() => {
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)')
    const begin = () => {
      const y = window.scrollY
      const again = Boolean(grow.current)
      grow.current?.stop()
      grow.current = startGrowing({ root: root.current, m, onStation: setHere })
      if (again) window.scrollTo(0, y)
    }
    begin()
    calm.addEventListener('change', begin)
    return () => {
      calm.removeEventListener('change', begin)
      grow.current?.stop()
      grow.current = null
    }
  }, [m])

  const go = useCallback((id) => grow.current?.go(id), [])
  const rest = useCallback((id) => grow.current?.rest(id), [])
  const onOpen = (p, yes) =>
    setOpen((was) => {
      if (was.has(p) === yes) return was
      const next = new Set(was)
      if (yes) next.add(p)
      else next.delete(p)
      return next
    })
  const isOpen = (p) => open.has(p)
  const onBud = (p) => {
    const st = stations.find((x) => (x.list || x.job?.projects || []).includes(p))
    if (st && st.id !== here) go(st.id)
    onOpen(p, !open.has(p) || st?.id !== here)
  }

  // The tag of a station: a paper tag on wide screens, a numbered label on a phone.
  const tag = (of) => (
    <button type="button" className={s.tag} data-tag={of.id} data-side={of.side < 0 ? 'left' : 'right'} data-plain={of.number ? undefined : ''} data-row={of.share?.k || undefined} onClick={() => go(of.id)} onPointerEnter={(e) => e.pointerType === 'mouse' && rest(of.id)} onPointerLeave={() => rest(null)}>
      <span className={s.slip}>
        <span className={s.unseen}>{w.goTo} </span>
        {(of.number || of.share) && (
          <span className={s.number} aria-hidden="true">
            <b>{of.number}</b>
            {of.share && (
              <i>
                {of.share.first}–{of.share.last}
              </i>
            )}
          </span>
        )}
        <span className={s.words}>
          <b>{of.tag}</b>
          <When>{of.when}</When>
        </span>
        {of.share?.k === 0 && (
          <span className={s.more} aria-hidden="true">
            +{of.share.last - of.share.first}
          </span>
        )}
      </span>
      {of.job?.line && (
        <span className={s.hint} aria-hidden="true">
          {of.job.line}
        </span>
      )}
    </button>
  )
  const entry = (st, children, As = 'div') => (
    <As className={`${s.entry} ${s[st.kind] || ''}`} data-entry={st.id} data-hole={st.side ? (st.side < 0 ? 'end' : 'start') : undefined}>
      <div className={s.inner}>{children}</div>
    </As>
  )

  const jobs = stations.filter((x) => x.kind === 'work')
  const others = {
    about: (st) => (
      <section key={st.id}>
        {entry(
          st,
          <>
            <h2 className={s.title}>{w.about}</h2>
            <Text of={st.text} />
            {st.why.length > 0 && (
              <>
                {st.text.length > 0 && <h3 className={s.small}>{w.why}</h3>}
                <Text of={st.why} />
              </>
            )}
          </>
        )}
      </section>
    ),
    education: (st) => (
      <section key={st.id}>
        {tag({ ...st, number: 1 })}
        {entry(
          st,
          <>
            <h2 className={s.title}>
              <span className={s.badge} aria-hidden="true">
                1
              </span>
              {w.education}
            </h2>
            {st.list.map((e, i) => (
              <div key={i} className={s.course}>
                <h3 className={s.small}>{e.title}</h3>
                <p className={s.facts}>
                  {e.org && <Link href={e.url}>{e.org}</Link>}
                  <When>{e.when}</When>
                </p>
              </div>
            ))}
          </>
        )}
      </section>
    ),
    projects: (st) => (
      <section key={st.id}>
        {tag(st)}
        {entry(
          st,
          <>
            <h2 className={s.title}>{st.title}</h2>
            <Notes list={st.list} open={open} onOpen={onOpen} H="h3" />
          </>
        )}
      </section>
    ),
    bench: (st) => (
      <section key={st.id}>
        {tag(st)}
        {entry(
          st,
          <>
            {st.groups.length > 0 && (
              <>
                <h2 className={s.title}>{w.skills}</h2>
                <ul className={s.kit}>
                  {st.groups.map((g, i) => (
                    <li key={i} data-bare={i >= st.tools || undefined}>
                      {i < st.tools && <ToolIcon i={i} colors={m.colors} className={s.tool} />}
                      <div>
                        <h3 className={s.small}>{g.name}</h3>
                        {g.keywords.length > 0 && <p>{g.keywords.join(', ')}</p>}
                      </div>
                    </li>
                  ))}
                </ul>
              </>
            )}
            {st.how.length > 0 && (
              <>
                {st.groups.length > 0 ? <h3 className={s.small}>{w.how}</h3> : <h2 className={s.title}>{w.how}</h2>}
                <Text of={st.how} />
              </>
            )}
          </>
        )}
        {m.tools.map((t, i) => (
          <span key={i} className={s.toolTag} data-tool={i} aria-hidden="true">
            <span>{t}</span>
          </span>
        ))}
      </section>
    ),
    aside: (st) => (
      <section key={st.id}>
        {tag(st)}
        {entry(
          st,
          <>
            <h2 className={s.title}>{w.aside}</h2>
            {st.project && (
              <>
                <h3 className={s.small}>
                  <Link href={st.project.url}>{st.project.name}</Link>
                </h3>
                {st.project.description && <p>{st.project.description}</p>}
              </>
            )}
            {st.outside.length > 0 && (
              <>
                <h3 className={s.small}>{w.outside}</h3>
                <Text of={st.outside} />
              </>
            )}
          </>
        )}
      </section>
    ),
    end: (st) =>
      st.tag && (
        <section key={st.id}>
          {tag(st)}
          {entry(
            st,
            <>
              {st.next.length > 0 && (
                <>
                  <h2 className={s.title}>{w.next}</h2>
                  <div className={s.next}>
                    <Text of={st.next} />
                  </div>
                </>
              )}
              {st.contact.length > 0 && (
                <>
                  <h2 className={st.next.length ? s.small : s.title}>{w.contact}</h2>
                  <ul className={s.links}>
                    {st.contact.map(([k, text, href], i) => (
                      <li key={i}>
                        <a href={href}>
                          <span>{k}</span>
                          <bdi dir="ltr">{text}</bdi>
                        </a>
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </>
          )}
        </section>
      ),
  }

  const intro = stations[0]
  const firstJob = stations.findIndex((x) => x.kind === 'work')
  return (
    <main ref={root} className={`${s.root} ${fonts}`} style={m.vars} dir={m.dir}>
      <div className={s.track} data-track="">
        <div className={s.stage} data-stage="">
          <div className={s.sceneBox}>
            <div className={s.scene} data-scene="" data-w={b.w} data-x={b.x} data-y={b.y} dir="ltr" style={{ '--w': b.w, '--ratio': `${b.w} / ${b.h}` }}>
              <Scene m={m} onGo={go} onRest={rest} onBud={onBud} isOpen={isOpen} />
              <div className={s.label} data-label="" data-mirror={m.mirror < 0 || undefined} style={{ '--lx': (m.mirror < 0 ? 78 : -78) - b.x, '--ly': 3 - b.y, '--size': m.label.wide.size, '--wide': m.label.wide.wide, '--size-p': m.label.upright.size, '--wide-p': m.label.upright.wide }}>
                <h1 dir={m.dir}>{m.name}</h1>
              </div>
            </div>
          </div>
          <svg className={s.thread} aria-hidden="true">
            <path data-thread="" d="" />
          </svg>

          {entry(
            intro,
            <>
              {(intro.role || intro.where) && (
                <p className={s.role}>
                  {intro.role && <span>{intro.role}</span>}
                  {intro.where && <span>{intro.where}</span>}
                </p>
              )}
              {intro.line && <p className={s.lead}>{intro.line}</p>}
              <p className={s.start}>
                {/* the second wording is for reduced motion, where the tree is grown already */}
                <span className={s.moving}>{w.scroll}</span>
                <span className={s.calm}>{w.scrollCalm}</span>
                <button type="button" onClick={() => go('end')}>
                  <span className={s.moving}>{w.finish}</span>
                  <span className={s.calm}>{w.finishCalm}</span>
                </button>
              </p>
            </>,
            'header'
          )}

          {stations.slice(1).map((st, i) => {
            if (st.kind !== 'work') return others[st.kind](st)
            if (i + 1 !== firstJob) return null
            return (
              <section key="work">
                <h2 className={s.part}>{w.experience}</h2>
                <ol>
                  {jobs.map((j) => (
                    <li key={j.id}>
                      {tag(j)}
                      {entry(
                        j,
                        <>
                          <Job job={j.job} number={j.number} />
                          {j.job.many?.map((x, n) => (
                            <div key={n} className={s.course}>
                              <Job job={x} H="h4" />
                            </div>
                          ))}
                          {j.job.projects.length > 0 && <Notes list={j.job.projects} title={w.periodProjects} open={open} onOpen={onOpen} />}
                        </>,
                        'article'
                      )}
                    </li>
                  ))}
                </ol>
              </section>
            )
          })}
        </div>
      </div>
    </main>
  )
}
