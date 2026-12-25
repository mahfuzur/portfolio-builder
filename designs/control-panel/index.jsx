import { useEffect, useMemo, useRef, useState } from 'react'
import { Overpass, Overpass_Mono } from 'next/font/google'
import { KINDS, build, passes, scale } from './model'
import { Chip, Empty, Panel, Roll, Tally } from './parts'
import Projects from './Projects'
import Range from './Range'
import Skills from './Skills'
import Timeline from './Timeline'
import s from './panel.module.css'

const sans = Overpass({ subsets: ['latin'], variable: '--cp-sans' })
const mono = Overpass_Mono({ subsets: ['latin'], variable: '--cp-mono' })

const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i
const COLORS = ['ground', 'panel', 'ink', 'muted', 'blue', 'green']
const NONE = { range: null, kinds: [], skills: [] }
const OPENING = 2400 // milliseconds until the first count is over
const same = (a, b) => Boolean(a && b && a[0] === b[0] && a[1] === b[1])
const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`

export default function ControlPanel({ resume, settings }) {
  const m = useMemo(() => build(resume, settings), [resume, settings])
  const [today, setToday] = useState(null)
  const [live, setLive] = useState(false)
  const [opening, setOpening] = useState(true)
  const [filter, setFilter] = useState(NONE)
  const [openJob, setOpenJob] = useState(null)
  const [tables, setTables] = useState({})
  const [said, setSaid] = useState('')
  const [copied, setCopied] = useState('')
  const rootRef = useRef(null)
  const mainRef = useRef(null)
  const sheetRef = useRef(null)
  const saidOnce = useRef(false)

  const axis = useMemo(() => scale(m, today), [m, today])
  const { range, kinds, skills } = filter
  const matched = m.entries.filter((e) => passes(e, filter, axis))
  const passing = new Set(matched.map((e) => e.id))
  const filtered = Boolean(range || kinds.length || skills.length)
  const skillName = (id) => m.skills.find((k) => k.id === id)?.label || ''

  const hasKinds = Object.keys(KINDS).filter((k) => m.entries.some((e) => e.kind === k))
  const hasRange = Boolean(axis && axis.n > 1)
  const showKinds = hasKinds.length > 1
  const hasBar = hasRange || showKinds || m.chips.length > 0

  // ---- the visitor's own clock, and the end of the first count
  useEffect(() => {
    const now = new Date()
    const year = now.getFullYear()
    setToday({ year, at: year + (now - new Date(year, 0, 1)) / 31557600000 })
    setLive(true)
    const t = setTimeout(() => setOpening(false), OPENING)
    return () => clearTimeout(t)
  }, [])

  useEffect(() => {
    const before = document.body.style.background
    document.body.style.background = getComputedStyle(rootRef.current).getPropertyValue('--ground')
    return () => {
      document.body.style.background = before
    }
  }, [settings])

  // ---- setting the filter
  const setRange = (r) => setFilter((f) => {
    const next = !r || same(r, [axis.a, axis.b]) ? null : r
    return same(next, f.range) || next === f.range ? f : { ...f, range: next }
  })
  const flip = (list, x) => (list.includes(x) ? list.filter((y) => y !== x) : [...list, x])
  const onKind = (k) => setFilter((f) => ({ ...f, kinds: flip(f.kinds, k) }))
  const onTag = (id) => setFilter((f) => ({ ...f, skills: flip(f.skills, id) }))
  // the button that clears may vanish with its message, so the keyboard is taken back to the panels
  const clear = () => {
    setFilter(NONE)
    if (!sheetRef.current?.open) mainRef.current?.focus({ preventScroll: true })
  }
  const onJob = (j) => {
    setOpenJob(j.id)
    let years = j.span ? [j.span.a, axis.lastYear(j.span)] : null
    if (axis && same(years, [axis.a, axis.b])) years = null
    setFilter((f) => {
      const next = { ...f, range: openJob === j.id && same(f.range, years) ? null : years }
      // a job the chips had ruled out can only be chosen by letting go of them
      return passes(j, next, axis) ? next : { ...NONE, range: next.range }
    })
  }

  // ---- what an empty panel says
  const empty = {
    text: (what) => {
      const kind = Object.keys(KINDS).find((k) => KINDS[k] === what)
      if (kinds.length && !kinds.includes(kind)) return `${what === 'Study' ? 'Study is' : `${what} are`} filtered out`
      if (!skills.length) return 'Nothing in this period'
      const which = skills.map(skillName).join(' or ')
      return range ? `Nothing in this period names ${which}` : `Nothing here names ${which}`
    },
    note: (list) => {
      const n = list.filter((e) => !e.span).length
      return range && n ? `${n === list.length ? (n === 1 ? 'It carries' : `All ${n} carry`) : plural(n, 'more carries', 'more carry')} no dates, so no period finds ${n === 1 ? 'it' : 'them'}.` : ''
    },
  }

  // ---- the result, told once the filter has come to rest
  const told = `${matched.length} of ${plural(m.entries.length, 'entry', 'entries')} shown${range ? `, ${range[0]} to ${range[1]}` : ''}${kinds.length ? `, ${kinds.map((k) => KINDS[k]).join(' and ')}` : ''}${skills.length ? `, naming ${skills.map(skillName).join(' or ')}` : ''}.`
  useEffect(() => {
    if (!saidOnce.current && !filtered) return undefined
    saidOnce.current = true
    const t = setTimeout(() => setSaid(told), 500)
    return () => clearTimeout(t)
  }, [told, filtered])

  const copy = async () => {
    let ok = true
    try {
      await navigator.clipboard.writeText(m.email)
    } catch {
      // frames are often refused the clipboard; the old way still works in most of them
      const box = document.createElement('textarea')
      box.value = m.email
      box.style.cssText = 'position:fixed;opacity:0'
      document.body.append(box)
      box.select()
      ok = document.execCommand('copy')
      box.remove()
    }
    setCopied(ok ? 'Address copied' : 'Copying was refused')
  }
  useEffect(() => {
    if (!copied) return undefined
    const t = setTimeout(() => setCopied(''), 2500)
    return () => clearTimeout(t)
  }, [copied])

  // ---- figures
  const perYear = hasRange
    ? Array.from({ length: axis.n }, (_, i) => {
        const year = axis.a + i
        const here = m.entries.filter((e) => e.span && e.span.a <= year && axis.lastYear(e.span) >= year)
        return { year, of: here.length, n: here.filter((e) => passes(e, { ...filter, range: null }, axis)).length }
      })
    : []
  const tally = (list, what) => <Tally n={list.filter((e) => passing.has(e.id)).length} of={list.length} what={what} />
  const matchedSkills = m.skills.filter((k) => matched.some((e) => e.kind !== 'study' && e.cites.includes(k.id))).length

  // ---- "Currently", or the last year of the chosen range when that is in the past
  const then = range && range[1] < axis.b ? range[1] : null
  const LABEL = { job: 'Role', project: 'Project', study: 'Study' }
  const role = m.current.map((c) => ({ label: 'Role', title: c.title, text: c.under }))
  const present = m.now.length ? m.now : role
  const thenRows = then === null ? [] : matched
    .filter((e) => e.span && e.span.a <= then && axis.lastYear(e.span) >= then)
    .map((e) => ({ label: LABEL[e.kind], title: e.title, text: e.under }))
  const showNow = (settings?.sections ? settings.sections.includes?.('currently') !== false : true) && (m.now.length > 0 || (axis && role.length > 0))

  const toggleTable = (k) => () => setTables((t) => ({ ...t, [k]: !t[k] }))
  const vars = {}
  for (const k of COLORS) if (HEX.test(settings?.colors?.[k] || '')) vars[`--${k}`] = settings.colors[k]

  const status = {
    open: 'Open to work',
    closed: 'Not looking for work',
    auto: m.current.length ? 'In a role now' : '',
    none: '',
  }[m.status]
  const hasSkills = m.skills.length > 0 || m.listed.length > 0
  const stack = [showNow, m.studies.length > 0].filter(Boolean).length
  const second = [m.projects.length > 0 && 'projects', hasSkills && 'skills', stack > 0 && 'stack'].filter(Boolean)
  const hasContact = Boolean(m.email || m.contact.length)
  const chosen = kinds.length + skills.length

  const kindChips = hasKinds.map((k) => (
    <Chip key={k} on={kinds.includes(k)} onClick={() => onKind(k)}>{KINDS[k]}</Chip>
  ))
  // a skill chosen from below the eight joins the row while it is on
  const chipList = [...m.chips, ...m.skills.filter((k) => skills.includes(k.id) && !m.chips.includes(k))]
  const skillChips = chipList.map((k) => (
    <Chip key={k.id} on={skills.includes(k.id)} onClick={() => onTag(k.id)} title={k.label}>{k.label}</Chip>
  ))
  const result = (
    <p className={s.result}>
      <Roll value={matched.length} places={String(m.entries.length).length} />
      <span> of {plural(m.entries.length, 'entry', 'entries')}</span>
    </p>
  )

  return (
    <div
      ref={rootRef}
      className={`${s.root} ${sans.variable} ${mono.variable}`}
      style={vars}
      dir={m.rtl ? 'rtl' : undefined}
      data-opening={opening || undefined}
    >
      <noscript>
        <style>{`.${s.filters}{display:none}.${s.fallback}{animation-delay:0s!important}`}</style>
      </noscript>

      {hasBar && (
        <div className={s.filters} role="region" aria-label="Filters">
          <div className={`${s.barIn} ${hasRange ? '' : s.noRange}`}>
            {hasRange && <Range axis={axis} range={range} onRange={setRange} perYear={perYear} rtl={m.rtl} />}
            <div className={s.chips}>
              <div className={s.chipRow}>
                {showKinds && (
                  <div className={s.group} role="group" aria-label="Kind">
                    <span className={s.groupName} aria-hidden="true">Kind</span>
                    {kindChips}
                  </div>
                )}
                <div className={s.outcome}>
                  <button type="button" className={`${s.button} ${s.clear}`} data-idle={!filtered} aria-disabled={!filtered} onClick={clear}>
                    Clear
                  </button>
                  {result}
                </div>
              </div>
              {m.chips.length > 0 && (
                <div className={`${s.group} ${s.skillChips}`} role="group" aria-label="Skill">
                  <span className={s.groupName} aria-hidden="true">Skill</span>
                  {skillChips}
                </div>
              )}
            </div>
            {(showKinds || m.chips.length > 0) && (
              <button type="button" className={`${s.button} ${s.sheetOpen} ${m.chips.length ? '' : s.phoneOnly}`} data-on={chosen > 0} onClick={() => sheetRef.current.showModal()}>
                Filters
                {chosen > 0 && <span className={s.badgeCount}>{chosen}<span className={s.hear}> chosen</span></span>}
              </button>
            )}
          </div>
        </div>
      )}

      <dialog ref={sheetRef} className={s.sheet} aria-label="Filters" onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}>
        <div className={s.sheetIn}>
          <div className={s.sheetHead}>
            <h2>Filters</h2>
            {result}
          </div>
          {showKinds && (
            <div className={s.sheetGroup} role="group" aria-label="Kind">
              <p>Kind</p>
              <div>{kindChips}</div>
            </div>
          )}
          {m.chips.length > 0 && (
            <div className={s.sheetGroup} role="group" aria-label="Skill">
              <p>Skill, most named first</p>
              <div>{skillChips}</div>
            </div>
          )}
          <div className={s.sheetFoot}>
            <button type="button" className={s.button} aria-disabled={!filtered} onClick={() => setFilter(NONE)}>Clear</button>
            <button type="button" className={`${s.button} ${s.primary}`} onClick={() => sheetRef.current.close()}>
              Show {plural(matched.length, 'entry', 'entries')}
            </button>
          </div>
        </div>
      </dialog>

      <main className={s.main} data-bare={(!second.length && !hasContact) || undefined} ref={mainRef} tabIndex={-1}>
        <p className={s.hear} role="status">{said}</p>

        <div className={s.first} data-alone={m.jobs.length === 0 || undefined}>
          <section className={`${s.panel} ${s.greeting}`} aria-label={m.name}>
            <div className={s.who}>
              <span className={s.badge} aria-hidden="true">{m.initials}</span>
              <h1 dir="auto">{m.name}</h1>
              {(m.label || m.where) && (
                <p className={s.label}>
                  {m.label && <span dir="auto">{m.label}</span>}
                  {m.where && <span dir="auto">{m.where}</span>}
                </p>
              )}
            </div>
            <div className={s.about}>
              {(status || m.current.length > 0) && (
                <div className={s.status}>
                  {status && (
                    <p className={s.statusLine}>
                      <i className={m.status === 'closed' ? `${s.dot} ${s.off}` : s.dot} aria-hidden="true" />
                      {status}
                    </p>
                  )}
                  {m.current.slice(0, 2).map((c, i) => (
                    <p key={i} className={s.current}>
                      <b dir="auto">{c.title}</b>
                      <span>
                        <bdi>{c.under}</bdi>
                        {c.under && c.since && ', '}
                        {c.since && <span className={s.words}>{c.under ? 'since ' : 'Since '}<span className={s.mono}>{c.since}</span></span>}
                      </span>
                    </p>
                  ))}
                </div>
              )}
              {m.lead && <p className={s.lead} dir="auto">{m.lead}</p>}
              {m.more.length > 0 && (
                <details className={s.moreAbout}>
                  <summary>More about me</summary>
                  {m.more.map((x, i) => (
                    <div key={i}>
                      {x.label && <h3>{x.label}</h3>}
                      {x.text.map((t, j) => <p key={j} dir="auto">{t}</p>)}
                    </div>
                  ))}
                </details>
              )}
            </div>
          </section>

          {m.jobs.length > 0 && (
            <Panel title="Experience" order={1} tally={tally(m.jobs, 'jobs')} table={Boolean(tables.work)} onTable={toggleTable('work')}>
              <p className={s.hear}>
                {`${plural(m.jobs.length, 'job')}${axis ? ` on a scale from ${axis.a} to ${axis.b}` : ''}. Choosing a job shows its detail and sets the years to match.`}
              </p>
              <Timeline
                {...{ axis, range, passing, onJob, skillName, onTag, empty, live }}
                jobs={m.jobs}
                onRange={setRange}
                table={Boolean(tables.work)}
                rtl={m.rtl}
                open={openJob}
                active={skills}
                onClear={clear}
              />
            </Panel>
          )}
        </div>

        {second.length > 0 && (
          <div className={s.second} data-row={second.join('-')}>
            {m.projects.length > 0 && (
              <Panel title="Projects" order={2} tally={tally(m.projects, 'projects')}>
                <Projects
                  {...{ passing, onTag, range, axis, empty, live }}
                  projects={m.projects}
                  termOf={m.termOf}
                  active={skills}
                  onYears={setRange}
                  onClear={clear}
                />
              </Panel>
            )}
            {hasSkills && (
              <Panel
                title="Skills"
                order={3}
                tally={m.skills.length > 0 && <Tally n={matchedSkills} of={m.skills.length} what="skills" />}
                table={Boolean(tables.skills)}
                onTable={m.skills.length > 0 ? toggleTable('skills') : undefined}
              >
                <Skills {...{ matched, onTag, live }} skills={m.skills} listed={m.listed} active={skills} table={Boolean(tables.skills)} />
              </Panel>
            )}
            {stack > 0 && (
              <div className={s.stack} data-n={stack}>
                {showNow && (
                  <Panel title={then === null ? 'Currently' : <span className={s.words}>In <Roll value={then} places={4} /></span>} label={then === null ? 'Currently' : `In ${then}`} order={4} className={s.present}>
                    {then !== null && !thenRows.length ? (
                      <Empty onClear={clear}>{`Nothing dated ${then}`}</Empty>
                    ) : (
                      <dl className={s.now}>
                        {(then === null ? present : thenRows).map((r, i) => (
                          <div key={i}>
                            <dt>{r.label}</dt>
                            {r.title && <dd dir="auto"><b>{r.url ? <a className={s.link} href={r.url}>{r.title}</a> : r.title}</b></dd>}
                            {r.text && <dd dir="auto">{r.text}</dd>}
                          </div>
                        ))}
                      </dl>
                    )}
                  </Panel>
                )}
                {m.studies.length > 0 && (
                  <Panel title="Education" order={5} tally={tally(m.studies, 'studies')}>
                    {m.studies.some((e) => passing.has(e.id)) ? (
                      <ul className={s.studies}>
                        {m.studies.filter((e) => passing.has(e.id)).map((e) => (
                          <li key={e.id}>
                            <b dir="auto">{e.title}</b>
                            <span>
                              {e.under && (e.url ? <a className={s.link} href={e.url}><bdi>{e.under}</bdi></a> : <bdi>{e.under}</bdi>)}
                              {!e.under && e.url && <a className={s.link} href={e.url}>Website</a>}
                              {e.years && <span className={s.mono}>{e.years}</span>}
                            </span>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <Empty onClear={clear} note={empty.note(m.studies)}>{empty.text('Study')}</Empty>
                    )}
                  </Panel>
                )}
              </div>
            )}
          </div>
        )}

        {hasContact && (
          <Panel title="Contact" order={6} className={s.contact}>
            <div className={s.contactIn}>
              {m.email && (
                <div className={s.mail}>
                  <a className={s.address} href={`mailto:${m.email}`}>{m.email}</a>
                  <button type="button" className={`${s.button} ${s.primary}`} onClick={copy}>
                    <span aria-live="polite">{copied || 'Copy address'}</span>
                  </button>
                </div>
              )}
              {m.contact.length > 0 && (
                <ul className={s.links}>
                  {m.contact.map((c, i) => (
                    <li key={i}>
                      <a href={c.href}>
                        <b dir="auto">{c.label}</b>
                        <span dir="ltr">{c.text}</span>
                      </a>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </Panel>
        )}
      </main>
    </div>
  )
}
