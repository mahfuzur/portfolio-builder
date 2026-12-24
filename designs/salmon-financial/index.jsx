import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import { plainUrl } from '../../lib/format'
import { Fig, Range, Ticks } from './Numerals'
import { covered, decadesOf, inWords, inYears, latestDate, printDate } from './figures'
import { fontVars } from './fonts'
import Listing, { Chips } from './Listing'
import { build, plain, tagKey } from './model'
import s from './salmon.module.css'

const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i
const COLORS = ['stock', 'ink', 'claret', 'tint', 'rule', 'bar']

// The reader's own date. The built page cannot know it, so until the script runs open posts are counted
// to the latest date the résumé mentions, and the page says so.
const still = () => () => {}
const readDate = () => {
  const d = new Date()
  return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map((n) => String(n).padStart(2, '0')).join('-')
}
const noDate = () => ''

// how wide a name sets, in letters; scripts set on a square count double
const setWidth = (t) => [...t].reduce((n, c) => n + (/[\u1100-\u11ff\u2e80-\u9fff\uac00-\ud7af\uff00-\uff60]/.test(c) ? 2 : /[\p{Lu}mw]/u.test(c) ? 1.25 : 1), 0)
// the longer line when the name is broken in two as evenly as its words allow
const broken = (name) => {
  const w = name.replace(/([-‐])(?=\S)/g, '$1 ').split(/\s+/)
  if (w.length < 2) return setWidth(name)
  return Math.min(...w.slice(1).map((_, i) => Math.max(setWidth(w.slice(0, i + 1).join(' ')), setWidth(w.slice(i + 1).join(' ')))))
}

// one option per tag, the most used first
function tagOptions(rows) {
  const seen = new Map()
  for (const t of rows.flatMap((r) => r.tags)) {
    const key = tagKey(t)
    seen.set(key, { value: key, label: t, count: (seen.get(key)?.count || 0) + 1 })
  }
  return [...seen.values()].sort((a, b) => b.count - a.count)
}
const hasTag = (r, key) => r.tags.some((t) => tagKey(t) === key)
const periodGroup = (rows) => ({
  key: 'period',
  label: 'Period',
  options: [...new Set(rows.flatMap((r) => decadesOf(r.span)))].sort((a, b) => a - b).map((d) => ({ value: String(d), label: <Fig>{`${d}s`}</Fig>, said: `${d}s` })),
  test: (r, v) => decadesOf(r.span).includes(Number(v)),
})
const kindGroup = (rows) => {
  const open = rows.filter((r) => r.open).length
  return {
    key: 'kind',
    label: 'Kind',
    options: open && open < rows.length ? [{ value: 'open', label: 'Open', count: open }, { value: 'closed', label: 'Closed', count: rows.length - open }] : [],
    test: (r, v) => r.open === (v === 'open'),
  }
}

const When = ({ children }) => (
  <span dir="ltr">
    <Fig>{children}</Fig>
  </span>
)

const Out = ({ href, children }) => (
  <a className={s.link} href={href}>
    {children}
  </a>
)

function Enquiries({ contact, foot }) {
  if (!contact.length) return null
  const Title = foot ? 'h2' : 'p'
  return (
    <div className={`${s.enquiries} ${foot ? s.enquiriesFoot : ''}`}>
      <Title className={s.enquiriesTitle}>Enquiries</Title>
      <ul>
        {contact.map((c, i) => (
          <li key={i}>
            <a href={c.href}>
              <span>{c.label}</span> <b><Fig>{c.text}</Fig></b>
            </a>
          </li>
        ))}
      </ul>
    </div>
  )
}

const Remarks = ({ points }) =>
  points.length > 0 && (
    <>
      <h3>Remarks</h3>
      <ul className={s.remarks}>
        {points.map((t, i) => <li key={i}><Fig>{t}</Fig></li>)}
      </ul>
    </>
  )

// label and value lines beside an account
const Facts = ({ lines }) => (
  <dl className={s.facts}>
    {lines.filter(([, v]) => v).map(([k, v]) => (
      <div key={k}>
        <dt>{k}</dt>
        <dd dir="auto">{typeof v === 'string' ? <Fig>{v}</Fig> : v}</dd>
      </div>
    ))}
  </dl>
)

export default function SalmonFinancial({ resume, settings }) {
  const date = useSyncExternalStore(still, readDate, noDate)
  const today = date || latestDate(resume)
  const m = useMemo(() => build(resume, settings, today, Boolean(date)), [resume, settings, today, date])
  const [section, setSection] = useState('all')
  const [find, setFind] = useState('')
  const [filters, setFilters] = useState({ work: {}, projects: {}, skills: {} })
  const root = useRef(null)

  const colors = useMemo(() => Object.fromEntries(COLORS.filter((k) => HEX.test(settings?.colors?.[k])).map((k) => [`--${k}`, settings.colors[k]])), [settings])

  // the page behind the paper takes the paper's colour
  useEffect(() => {
    const before = document.body.style.background
    document.body.style.background = getComputedStyle(root.current).getPropertyValue('--stock')
    return () => {
      document.body.style.background = before
    }
  }, [colors])

  const query = useMemo(() => plain(find).trim().split(/\s+/).filter(Boolean), [find])
  const shared = { query: query.length ? query : null, clearQuery: () => setFind(''), rtl: m.rtl }
  const setFor = (key) => (value) => setFilters((f) => ({ ...f, [key]: value }))

  // from an index to the lines behind its count
  const showBehind = (table, tag) => {
    setSection('all')
    setFind('')
    setFor(table)({ sector: tag })
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    requestAnimationFrame(() => document.getElementById(`sf-${table}`)?.scrollIntoView({ block: 'start', behavior: calm ? 'auto' : 'smooth' }))
  }

  // ---- posts held
  const posts = useMemo(() => {
    const rows = m.posts
    const any = (f) => rows.some(f)
    const axis = any((r) => r.span) && m.axis
    const none = <span className={s.dash}>–</span>
    const cols = [
      any((r) => r.role) && { key: 'role', label: 'Role', sort: (r) => r.role, cell: (r) => (r.role ? <Fig>{r.role}</Fig> : <i className={s.dash}>Role not stated</i>) },
      { key: 'organisation', label: 'Organisation', sort: (r) => r.organisation, cell: (r) => <Fig>{r.organisation}</Fig> },
      any((r) => r.tags.length) && { key: 'sector', label: 'Sector', sort: (r) => r.tags.join(', '), cell: (r) => (r.tags.length ? r.tags.join(', ') : none) },
      any((r) => r.from) && { key: 'from', label: 'From', down: true, sort: (r) => r.from, cell: (r) => (r.from ? <When>{printDate(r.from)}</When> : none) },
      any((r) => r.from || r.to) && { key: 'to', label: 'To', down: true, sort: (r) => (r.open ? (r.from ? '9999' : '') : r.to), cell: (r) => (r.to ? <When>{printDate(r.to)}</When> : r.from ? <em className={s.now}>to date</em> : none) },
      axis && {
        key: 'years',
        label: 'Years held',
        down: true,
        sort: (r) => (r.span ? r.span.months : ''),
        cell: (r) => (r.span ? <span className={`${s.fig} ${s.held}`}>{inYears(r.span)}{!r.span.exact && !m.exact && any((x) => x.span?.exact) && <span className={s.ghost} aria-hidden="true">.0</span>}</span> : none),
      },
      axis && { key: 'range', label: 'Range', head: <Ticks axis={axis} />, cell: (r) => <Range axis={axis} span={r.span} /> },
    ].filter(Boolean)
    const detail = (r) => {
      if (!r.span && !r.summary && !r.points.length && !r.url) return null
      return (
        <div className={s.account}>
          <div className={s.prose}>
            <p className={s.full}><Fig>{[r.role, r.organisation].filter(Boolean).join(', ')}</Fig></p>
            {r.summary && <p><Fig>{r.summary}</Fig></p>}
            <Remarks points={r.points} />
          </div>
          <Facts
            lines={[
              ['Sector', r.tags.join(', ')],
              ['Period', r.span && `${printDate(r.from)} to ${r.to ? printDate(r.to) : 'date'}`],
              ['Held', r.span && inWords(r.span)],
              ['Share of all years covered', r.span && !m.least && m.posts.length > 1 && m.total > 0 && r.span.months > 0 && `${Math.max(1, Math.round((r.span.months / m.total) * 100))} per cent`],
              ['New issues in the same years', r.alongside.length > 0 && r.alongside.map((p) => p.name).join(', ')],
              ['Address', r.url && <Out href={r.url}>{plainUrl(r.url)}</Out>],
            ]}
          />
        </div>
      )
    }
    const count = (list) => {
      const dated = list.filter((r) => r.span)
      const base = [{ value: String(list.length) }, ' of ', { value: String(rows.length) }, ' listed']
      if (!axis) return base
      const months = covered(dated.map((r) => r.span))
      const under = !m.exact && dated.length > 0 && months < 12
      const value = m.exact ? (months / 12).toFixed(1) : String(under ? 1 : Math.floor(months / 12))
      return [...base, under ? ', under ' : dated.some((r) => r.span.least) ? ', at least ' : ', ', { value }, value === '1' ? ' year covered' : ' years covered']
    }
    const dates = rows.map((r) => r.span).filter(Boolean)
    return {
      rows,
      cols,
      detail,
      count,
      groups: [{ key: 'sector', label: 'Sector', options: tagOptions(rows), test: hasTag }, kindGroup(rows), periodGroup(rows)],
      caption: [
        dates.length ? `Years held and range, ${Math.min(...dates.map((x) => x.firstYear))} to ${Math.max(...dates.map((x) => x.lastYear))}.` : rows.length > 1 ? 'As supplied, newest first.' : 'The post on the record.',
        rows.some((r) => detail(r)) && 'Press a line for the full account.',
      ].filter(Boolean).join(' '),
    }
  }, [m])

  // ---- new issues
  const issues = useMemo(() => {
    const rows = m.issues
    const any = (f) => rows.some(f)
    const none = <span className={s.dash}>–</span>
    const axis = any((r) => r.span) && m.axis
    const cols = [
      { key: 'issue', label: 'Project', sort: (r) => r.name, cell: (r) => <Fig>{r.name}</Fig> },
      any((r) => r.kinds.length) && { key: 'kind', label: 'Kind', sort: (r) => r.kinds.join(', '), cell: (r) => (r.kinds.length ? r.kinds.join(', ') : none) },
      any((r) => r.dated) && {
        key: 'when',
        label: 'Years',
        down: true,
        sort: (r) => r.span?.a ?? '',
        cell: (r) => (r.dated ? <><Fig>{r.years}</Fig>{axis && <Range axis={axis} span={r.span} slim />}</> : none),
      },
      any((r) => r.result) && { key: 'result', label: 'Result', cell: (r) => <span className={s.two}><Fig>{r.result}</Fig></span> },
    ].filter(Boolean)
    const detail = (r) => {
      // nothing to open when the line already says it all
      if (!r.url && !r.span && r.points.length === 0) return null
      return (
        <div className={s.account}>
          <div className={s.prose}>
            <p className={s.full}><Fig>{r.name}</Fig></p>
            {r.description && <p><Fig>{r.description}</Fig></p>}
            <Remarks points={r.points} />
          </div>
          <Facts
            lines={[
              ['Kind', r.kinds.join(', ')],
              ['Years', r.years],
              ['Address', r.url && <Out href={r.url}>{plainUrl(r.url)}</Out>],
            ]}
          />
        </div>
      )
    }
    const all = rows.filter((r) => r.span)
    const count = (list) => {
      const base = [{ value: String(list.length) }, ' of ', { value: String(rows.length) }, ' listed']
      if (!all.length) return base
      const dated = list.filter((r) => r.span)
      const from = dated.length ? Math.min(...dated.map((r) => r.span.firstYear)) : ''
      const to = dated.length ? Math.max(...dated.map((r) => r.span.lastYear)) : ''
      return [...base, ', from ', { value: String(from) }, ' to ', { value: String(to) }]
    }
    return {
      rows,
      cols,
      detail,
      count,
      groups: [{ key: 'sector', label: 'Sector', options: tagOptions(rows), test: hasTag }, kindGroup(rows), periodGroup(rows)],
      caption: rows.length === 1 ? 'The project on the record.' : 'Projects brought to completion or under way.',
    }
  }, [m])

  // ---- indices
  const indices = useMemo(() => {
    const rows = m.indices
    const tally = (table, key) => (r) =>
      r[key] ? (
        <button type="button" data-own="" className={s.tally} onClick={() => showBehind(table, r.key)} aria-label={`${r.name}: show ${r[key]} in ${table === 'work' ? 'posts held' : 'new issues'}`}>
          {r[key]}
        </button>
      ) : (
        <span className={s.dash}>–</span>
      )
    const terms = rows.reduce((n, r) => n + r.terms.length, 0)
    return {
      rows,
      cols: [
        { key: 'family', label: 'Family', sort: (r) => r.name, cell: (r) => <><b className={s.family}><Fig>{r.name}</Fig></b>{r.terms.length > 0 && <span className={s.terms}><Fig>{r.terms.join(', ')}</Fig></span>}</> },
        m.posts.length > 0 && m.indices.some((r) => r.posts) && { key: 'posts', label: 'Posts', down: true, sort: (r) => r.posts, cell: tally('work', 'posts') },
        m.issues.length > 0 && m.indices.some((r) => r.issues) && { key: 'issues', label: 'Issues', down: true, sort: (r) => r.issues, cell: tally('projects', 'issues') },
      ].filter(Boolean),
      groups: [],
      count: (list) => [
        { value: String(list.length) },
        ' of ',
        { value: String(rows.length) },
        ' listed',
        ...(terms ? [', ', { value: String(list.reduce((n, r) => n + r.terms.length, 0)) }, terms === 1 ? ' skill' : ' skills'] : []),
      ],
      caption: m.indices.some((r) => r.posts || r.issues) ? 'Skill families, and the lines above that name them.' : 'Skill families and what is in each.',
    }
  }, [m]) // eslint-disable-line react-hooks/exhaustive-deps

  const has = { work: m.posts.length > 0, projects: m.issues.length > 0, skills: m.indices.length > 0, education: m.education.length > 0 }
  const sections = [
    ['work', 'Posts held'],
    ['projects', 'New issues'],
    ['skills', 'Indices'],
    ['education', 'Qualifications'],
  ].filter(([k]) => has[k])
  const lines = m.posts.length + m.issues.length + m.indices.length
  const see = (k) => has[k] && (section === 'all' || section === k)
  const extra = section === 'all'
  const outside = m.outside.text.length > 0 || m.outside.interests.length > 0
  const side = see('skills') || see('education')
  // two short notices, printed under whichever lower column ends first
  const notices = extra && (m.side || outside) && (
    <div className={s.notices}>
      {m.side && (
        <section className={s.notice}>
          <h2>Unlisted</h2>
          <p>
            <b>{m.side.url ? <Out href={m.side.url}><Fig>{m.side.name}</Fig></Out> : <Fig>{m.side.name}</Fig>}</b>
            {m.side.description && <span><Fig>{m.side.description}</Fig></span>}
          </p>
        </section>
      )}
      {outside && (
        <section className={s.notice}>
          <h2>After hours</h2>
          {m.outside.text.length ? m.outside.text.map((t, i) => <p key={i}><Fig>{t}</Fig></p>) : <p><Fig>{m.outside.interests.join('. ')}</Fig></p>}
        </section>
      )}
    </div>
  )
  // the paper's own words are English, and keep their order inside a right-to-left page
  const own = m.rtl ? { dir: 'ltr' } : {}
  const noticesAside = side && see('projects') && m.issues.length > m.indices.length + m.education.length + 3

  const one = setWidth(m.name)
  const sparse = lines <= 1 && !side && !notices && m.standfirst.length < 60
  const letters = m.analysis.reduce((n, p) => n + p.text.length, 0)
  // one post makes a one-line table, so the analysis may take a third column
  const columns = letters < 260 ? 1 : m.posts.length <= 1 && letters > 700 ? 3 : 2

  return (
    <div ref={root} className={`${s.paper} ${sparse ? s.sparse : ''} ${fontVars}`} style={colors} dir={m.rtl ? 'rtl' : undefined}>
      <noscript>
        <style>{`.${s.detail}{display:table-row!important}.${s.listings},.${s.filters}{display:none!important}@media(max-width:699px){.${s.detail}{display:block!important}}`}</style>
      </noscript>
      <div className={s.sheet}>
        <header className={s.header}>
          <div className={s.plate}>
            <h1 className={one > 26 ? s.longName : ''} style={{ '--one': one, '--two': broken(m.name) }}>{m.name}</h1>
            {(m.label || m.place || m.axis) && (
              <div className={s.ear}>
                {m.label && <p><Fig>{m.label}</Fig></p>}
                {m.place && <p>{m.place}</p>}
                {m.axis && <p className={s.asOf} {...own}><Fig>{`Figures to ${date ? `${Number(date.slice(8))} ${printDate(date.slice(0, 7))}` : printDate(today)}`}</Fig></p>}
              </div>
            )}
          </div>
          <Enquiries contact={m.contact} />
        </header>

        <main>
          {(m.standfirst || m.analysis.length > 0) && (
            <div className={`${s.front} ${columns === 3 ? s.frontWide : ''} ${m.standfirst.length > 110 ? s.longLead : ''}`}>
              {m.standfirst && <p className={s.standfirst}><Fig>{m.standfirst}</Fig></p>}
              {m.analysis.length > 0 && (
                <section className={s.analysis} aria-labelledby="sf-analysis">
                  <p className={s.kicker}>Analysis</p>
                  <h2 id="sf-analysis" {...own}><Fig>{m.headline || 'In the person’s own words'}</Fig></h2>
                  <div className={s.columns} data-columns={columns}>
                    {m.analysis.map((p, i) => (
                      <p key={i} {...(p.own ? own : {})}>
                        {p.head && <b>{p.head}. </b>}
                        <Fig>{p.text}</Fig>
                      </p>
                    ))}
                  </div>
                </section>
              )}
            </div>
          )}

          {lines > 1 && (
            <div className={s.listings} role="search" aria-label="Listings">
              {sections.length > 1 && (
                <Chips label="Section" value={section} options={[{ value: 'all', label: 'All' }, ...sections.map(([value, label]) => ({ value, label }))]} onPick={setSection} />
              )}
              <label className={s.find}>
                <span>Find</span>
                <input type="search" value={find} onChange={(e) => setFind(e.target.value)} placeholder="a word in any line" autoComplete="off" spellCheck="false" />
              </label>
            </div>
          )}

          {see('work') && <Listing id="work" title="Posts held" {...posts} {...shared} filters={filters.work} setFilters={setFor('work')} className={posts.cols.length < 4 ? s.plainTable : ''} />}

          {(see('projects') || side || notices) && (
            <div className={`${s.lower} ${(see('projects') || notices) && side ? s.both : ''}`}>
              {(see('projects') || (notices && !noticesAside)) && (
                <div>
                  {see('projects') && <Listing id="projects" title="New issues" {...issues} {...shared} filters={filters.projects} setFilters={setFor('projects')} />}
                  {!noticesAside && notices}
                </div>
              )}
              {side && (
                <div className={s.side}>
                  {see('skills') && <Listing id="skills" title="Indices" {...indices} {...shared} filters={filters.skills} setFilters={setFor('skills')} />}
                  {see('education') && (
                    <section className={s.notice}>
                      <h2>Appointments and qualifications</h2>
                      <ul>
                        {m.education.map((e, i) => (
                          <li key={i}>
                            <b>{e.url ? <Out href={e.url}><Fig>{e.title}</Fig></Out> : <Fig>{e.title}</Fig>}</b>
                            {(e.at || e.when) && <span><Fig>{[e.at, e.when].filter(Boolean).join(', ')}</Fig></span>}
                          </li>
                        ))}
                      </ul>
                    </section>
                  )}
                  {noticesAside && notices}
                </div>
              )}
            </div>
          )}
        </main>

        <footer className={s.foot}>
          <Enquiries contact={m.contact} foot />
          {(m.axis || m.indices.some((r) => r.posts || r.issues)) && (
            <p className={s.notes} {...own}>
              <b>Notes to the tables. </b>
              {m.axis && 'Years are counted in whole months from the dates supplied, and time that overlaps is counted once. '}
              {m.axis && [...m.posts, ...m.issues].some((r) => r.span && !r.span.exact) && 'Where a date is only a year, whole years are counted. '}
              {m.hasOpen && 'A post with no end date is counted to the date under the nameplate. '}
              {m.posts.some((r) => r.tags.length) && 'A sector is listed when the entry itself names it.'}
            </p>
          )}
        </footer>
      </div>
    </div>
  )
}
