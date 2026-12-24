import { Fragment, useEffect, useMemo, useRef, useState } from 'react'
import { JetBrains_Mono } from 'next/font/google'
import { host, paragraphs, period, place, plainUrl, slugify } from '../../lib/format'
import s from './console.module.css'

const mono = JetBrains_Mono({ subsets: ['latin'], weight: ['400', '700'], variable: '--font-console' })

// Every command that prints a part of the résumé, and what help says about it.
const INFO = {
  about: 'Who I am',
  story: 'How I got here',
  work: 'Things I worked on',
  stack: 'What I work with',
  how: 'How I work',
  resume: 'The short history',
  contact: 'Where to find me',
}
const ALWAYS = [
  ['theme', 'Switch between dark and paper'],
  ['clear', 'Clear the screen'],
]
// common guesses, quietly understood
const ALIASES = {
  ls: 'work',
  'ls work': 'work',
  'ls work/': 'work',
  projects: 'work',
  me: 'about',
  bio: 'about',
  history: 'story',
  journey: 'story',
  experience: 'story',
  cv: 'resume',
  education: 'resume',
  skills: 'stack',
  links: 'contact',
  email: 'contact',
}
const FIRST = 8 // projects listed before "work all" is offered
const HEX = /^#[0-9a-f]{3,8}$/i

// Turns a résumé into what this design can say. A part with nothing in it gets no command.
function model(resume, settings) {
  const { basics, work, projects, skills, education, interests, extras } = resume
  const has = {
    about: Boolean(basics.summary || extras.why || extras.outside || interests.length),
    story: work.length + education.length > 0,
    work: projects.length > 0,
    stack: skills.length > 0,
    how: Boolean(extras.how || extras.next),
    resume: work.length + education.length > 0,
    contact: Boolean(basics.email || basics.url || basics.profiles.length),
  }
  const wanted = Array.isArray(settings?.sections) ? settings.sections : Object.keys(INFO)
  const sections = [...new Set(wanted)].filter((k) => INFO[k] && has[k])

  // each project is a folder; two projects with one name still get two folders
  const seen = new Map()
  const folders = projects.map((p, i) => {
    const id = slugify(p.name) || String(i + 1)
    const n = (seen.get(id) || 0) + 1
    seen.set(id, n)
    return { ...p, id: n > 1 ? `${id}-${n}` : id, when: period(p.startDate, p.endDate) }
  })

  // the path so far, oldest first. Résumés list the newest first, so turn them round.
  const degree = (e) => [e.studyType, e.area].filter(Boolean).join(' in ')
  let story = [
    ...[...education].reverse().map((e) => ({
      start: e.startDate,
      when: period(e.startDate, e.endDate),
      title: degree(e) || e.institution,
      text: degree(e) ? e.institution : '',
      points: [],
    })),
    ...[...work].reverse().map((w) => ({
      start: w.startDate,
      when: period(w.startDate, w.endDate),
      title: [w.position, w.name].filter(Boolean).join(' · '),
      text: w.summary,
      points: w.highlights,
    })),
  ]
  if (story.every((x) => x.start)) story = story.sort((a, b) => a.start.localeCompare(b.start))

  const history = [
    ...work.map((w) => [w.name, [w.position, period(w.startDate, w.endDate)].filter(Boolean).join(', ')]),
    ...education.map((e) => [e.institution, [degree(e), period(e.startDate, e.endDate)].filter(Boolean).join(', ')]),
  ]

  const contact = [
    basics.email && ['Email', basics.email, `mailto:${basics.email}`],
    basics.url && ['Website', plainUrl(basics.url), basics.url],
    ...basics.profiles.map((p) => [p.network || host(p.url), plainUrl(p.url), p.url]),
  ].filter(Boolean)

  return {
    basics,
    sections,
    commands: [...sections.map((k) => [k, INFO[k]]), ...ALWAYS],
    folders,
    story,
    history,
    contact,
    skills,
    about: [...paragraphs(basics.summary), ...paragraphs(extras.why)],
    outside: extras.outside || interests.map((i) => i.name).join(', '),
    side: extras.sideProject,
    how: [...paragraphs(extras.how), ...paragraphs(extras.next)],
    where: place(basics.location),
  }
}

function resolve(raw, m) {
  const cmd = raw.trim().toLowerCase().replace(/\s+/g, ' ')
  if (!cmd) return null
  if (['whoami', 'help', 'theme', 'clear'].includes(cmd)) return cmd
  if (m.sections.includes('work')) {
    if (cmd === 'work all' || cmd === 'ls -a') return 'work all'
    const open = cmd.match(/^(?:open|cd|cat)\s+(?:work\/)?(.+?)\/?$/)
    if (open) {
      const key = open[1]
      const i = m.folders.findIndex((p, n) => p.id === key || String(n + 1) === key || p.name.toLowerCase() === key)
      if (i >= 0) return `project ${i}`
    }
  }
  const target = ALIASES[cmd] || cmd
  return m.sections.includes(target) ? target : 'unknown'
}

export default function Console({ resume, settings }) {
  const m = useMemo(() => model(resume, settings), [resume, settings])
  const boot = useMemo(
    () => [
      { id: 0, cmd: 'whoami', out: 'whoami', boot: true },
      // the second line says what can be asked: about does when there is one, help otherwise
      { id: 1, cmd: m.sections.includes('about') ? 'about' : 'help', out: m.sections.includes('about') ? 'about' : 'help', boot: true },
    ],
    [m]
  )
  const [entries, setEntries] = useState(boot)
  const [value, setValue] = useState('')
  const [theme, setTheme] = useState(settings?.theme === 'paper' ? 'paper' : 'dark')
  const [palette, setPalette] = useState(false)
  const [query, setQuery] = useState('')
  const [sel, setSel] = useState(0)
  const history = useRef([])
  const hpos = useRef(-1)
  const nextId = useRef(boot.length)
  const rootRef = useRef(null)
  const logRef = useRef(null)
  const inputRef = useRef(null)
  const paletteRef = useRef(null)
  const lastRef = useRef(null)

  const run = (raw) => {
    const out = resolve(raw, m)
    if (!out) return
    history.current.unshift(raw.trim())
    hpos.current = -1
    setValue('')
    if (out === 'clear') return setEntries([])
    if (out === 'theme') setTheme((t) => (t === 'dark' ? 'paper' : 'dark'))
    setEntries((e) => [...e, { id: nextId.current++, cmd: raw.trim(), out }])
  }

  useEffect(() => {
    if (entries.length && !entries[entries.length - 1].boot) {
      const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      lastRef.current?.scrollIntoView({ block: 'start', behavior: reduce ? 'auto' : 'smooth' })
    }
  }, [entries])

  // the page behind the console takes the console's colour, so nothing else shows when the page is pulled past its end
  useEffect(() => {
    const before = document.body.style.background
    document.body.style.background = getComputedStyle(rootRef.current).getPropertyValue('--bg')
    return () => {
      document.body.style.background = before
    }
  }, [theme])

  useEffect(() => {
    const onKey = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setPalette((p) => !p)
        setQuery('')
        setSel(0)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  useEffect(() => {
    if (palette) paletteRef.current?.focus()
    // on touch screens focusing would open the keyboard over the page; inside a gallery frame it would take focus from the gallery
    else if (window.self === window.top && window.matchMedia('(pointer: fine)').matches) inputRef.current?.focus({ preventScroll: true })
  }, [palette])

  const shown = m.commands.filter(([c, d]) => (c + ' ' + d).toLowerCase().includes(query.toLowerCase()))
  const pick = (i) => {
    const c = shown[i]
    setPalette(false)
    if (c) run(c[0])
  }

  const onInputKey = (e) => {
    if (e.key === 'Enter') run(value)
    else if (e.key === 'ArrowUp') {
      e.preventDefault()
      const h = history.current
      if (hpos.current < h.length - 1) setValue(h[++hpos.current])
    } else if (e.key === 'ArrowDown') {
      e.preventDefault()
      if (hpos.current > 0) setValue(history.current[--hpos.current])
      else {
        hpos.current = -1
        setValue('')
      }
    } else if (e.key === 'Tab' && value) {
      const hit = [...m.commands, ['help']].find(([c]) => c.startsWith(value.toLowerCase()))
      if (hit) {
        e.preventDefault()
        setValue(hit[0])
      }
    }
  }

  // `end` is the punctuation after a command in a sentence: it stays on the command's line
  const Cmd = ({ c, end, children }) => {
    const link = (
      <button type="button" className={s.link} onClick={() => run(c)}>
        {children || c}
      </button>
    )
    if (!end) return link
    return (
      <span className={s.keep}>
        {link}
        {end}
      </span>
    )
  }
  const Points = ({ items }) =>
    items.length > 0 && (
      <ul className={s.points}>
        {items.map((t, i) => (
          <li key={i}>{t}</li>
        ))}
      </ul>
    )

  const render = (out) => {
    if (out === 'whoami')
      return (
        <>
          <h1>{m.basics.name}</h1>
          {(m.basics.label || m.where) && <p className={s.role}>{m.basics.label || m.where}</p>}
          {m.basics.label && m.where && <p>{m.where}</p>}
        </>
      )
    if (out === 'help')
      return (
        <ul className={s.help}>
          {m.commands.map(([c, d]) => (
            <li key={c}>
              <Cmd c={c} />
              <span className={s.dim}>{d}</span>
            </li>
          ))}
        </ul>
      )
    if (out === 'about') {
      const more = m.sections.filter((k) => k !== 'about')
      return (
        <>
          {m.about.map((p, i) => (
            <p key={i}>{p}</p>
          ))}
          {m.outside && (
            <p>
              <span className={s.dim}>away from work&nbsp;&nbsp;</span>
              {m.outside}
            </p>
          )}
          {m.side.name && (
            <p>
              <span className={s.dim}>side project&nbsp;&nbsp;</span>
              {m.side.url ? <a href={m.side.url}>{m.side.name}</a> : m.side.name}
              {m.side.description && `: ${m.side.description}`}
            </p>
          )}
          <p className={`${s.dim} ${s.ask}`}>
            {more.length > 0 && (
              <>
                Ask me more:{' '}
                {more.map((k, i) => (
                  <Fragment key={k}>
                    <Cmd c={k} end={i < more.length - 1 ? ',' : '.'} />{' '}
                  </Fragment>
                ))}
              </>
            )}
            <span className={s.keep}>
              {more.length > 0 ? 'Or type ' : 'Type '}
              <Cmd c="help" end="." />
            </span>
          </p>
        </>
      )
    }
    if (out === 'story')
      return (
        <ol className={m.story.some((x) => x.when) ? s.storyList : `${s.storyList} ${s.undated}`}>
          {m.story.map((x, i) => (
            <li key={i}>
              <span className={s.dim}>{x.when}</span>
              <div>
                <b>{x.title}</b>
                {x.text && <p>{x.text}</p>}
                <Points items={x.points} />
              </div>
            </li>
          ))}
        </ol>
      )
    if (out === 'work' || out === 'work all') {
      const list = out === 'work' ? m.folders.slice(0, FIRST) : m.folders
      const rest = m.folders.length - list.length
      return (
        <>
          <ul className={s.help}>
            {list.map((p) => (
              <li key={p.id}>
                <Cmd c={`open ${p.id}`}>{p.id}/</Cmd>
                <span>{p.description || p.name}</span>
              </li>
            ))}
          </ul>
          {rest > 0 && (
            <p className={s.dim}>
              {rest} more: <Cmd c="work all" />
            </p>
          )}
        </>
      )
    }
    if (out.startsWith('project ')) {
      const p = m.folders[+out.split(' ')[1]]
      const facts = [p.when, ...p.keywords].filter(Boolean)
      return (
        <div>
          <h2>{p.name}</h2>
          {p.description && <p>{p.description}</p>}
          <Points items={p.highlights} />
          {facts.length > 0 && <p className={s.dim}>{facts.join(' · ')}</p>}
          {p.url && (
            <p>
              See it: <a href={p.url}>{plainUrl(p.url)}</a>
            </p>
          )}
        </div>
      )
    }
    if (out === 'stack')
      return (
        <dl className={s.kv}>
          {m.skills.map((k, i) => (
            <div key={i}>
              <dt className={s.dim}>{k.name}</dt>
              <dd>{k.keywords.join(', ')}</dd>
            </div>
          ))}
        </dl>
      )
    if (out === 'how') return m.how.map((p, i) => <p key={i}>{p}</p>)
    if (out === 'resume')
      return (
        <dl className={s.kv}>
          {m.history.map(([k, v], i) => (
            <div key={i}>
              <dt>{k}</dt>
              <dd className={s.dim}>{v}</dd>
            </div>
          ))}
        </dl>
      )
    if (out === 'contact')
      return (
        <dl className={s.kv}>
          {m.contact.map(([k, text, href], i) => (
            <div key={i}>
              <dt className={s.dim}>{k}</dt>
              <dd>
                <a href={href}>{text}</a>
              </dd>
            </div>
          ))}
        </dl>
      )
    if (out === 'theme') return <p className={s.dim}>Theme switched.</p>
    return (
      <p>
        Command not found. Try <Cmd c="help" end="." />
      </p>
    )
  }

  const colors = settings?.colors?.[theme] || {}
  const style = {}
  if (HEX.test(colors.accent || '')) style['--ok'] = colors.accent
  if (HEX.test(colors.highlight || '')) style['--dir'] = colors.highlight

  return (
    <div ref={rootRef} className={`${s.console} ${mono.variable}`} data-theme={theme} style={style}>
      <header>
        <span>{host(m.basics.url) || m.basics.name}</span>
        <button type="button" className={s.kbd} onClick={() => setPalette(true)}>
          Commands <kbd>Ctrl K</kbd>
        </button>
      </header>

      <main onClick={(e) => (e.target === e.currentTarget || e.target === logRef.current) && inputRef.current?.focus()}>
        <div ref={logRef} aria-live="polite">
          {entries.map((en, i) => (
            <section
              key={en.id}
              className={en.boot ? `${s.entry} ${s.boot} ${s[`boot${en.id}`]}` : s.entry}
              ref={i === entries.length - 1 ? lastRef : null}
            >
              <div className={s.line}>
                <span className={s.ps}>$</span>{' '}
                <span className={s.typed} style={{ '--n': en.cmd.length }}>
                  {en.cmd}
                </span>
              </div>
              <div className={s.out}>{render(en.out)}</div>
            </section>
          ))}
        </div>

        {/* with scripts off nothing can be typed, so the links are given plainly */}
        {m.contact.length > 0 && (
          <noscript>
            <ul className={s.points}>
              {m.contact.map(([k, text, href], i) => (
                <li key={i}>
                  {k}: <a href={href}>{text}</a>
                </li>
              ))}
            </ul>
          </noscript>
        )}

        <div className={s.prompt}>
          <label htmlFor="cmd" className={s.ps}>
            $<span className={s.sr}> Command</span>
          </label>
          <input
            id="cmd"
            ref={inputRef}
            value={value}
            onChange={(e) => setValue(e.target.value)}
            onKeyDown={onInputKey}
            placeholder="type a command, or tap one below"
            autoComplete="off"
            autoCapitalize="off"
            autoCorrect="off"
            spellCheck={false}
          />
        </div>
        <nav className={s.row} aria-label="Commands">
          {m.commands
            .filter(([c]) => c !== 'clear')
            .map(([c]) => (
              <button key={c} type="button" className={s.chip} onClick={() => run(c)}>
                {c}
              </button>
            ))}
        </nav>
      </main>

      {palette && (
        <div className={s.scrim} onClick={() => setPalette(false)}>
          <div className={s.palette} role="dialog" aria-label="Command palette" onClick={(e) => e.stopPropagation()}>
            <input
              ref={paletteRef}
              value={query}
              aria-label="Search commands"
              placeholder="Search commands"
              onChange={(e) => {
                setQuery(e.target.value)
                setSel(0)
              }}
              onKeyDown={(e) => {
                if (e.key === 'ArrowDown') {
                  e.preventDefault()
                  setSel((n) => (n + 1) % Math.max(1, shown.length))
                } else if (e.key === 'ArrowUp') {
                  e.preventDefault()
                  setSel((n) => (n + shown.length - 1) % Math.max(1, shown.length))
                } else if (e.key === 'Enter') pick(sel)
                else if (e.key === 'Escape') setPalette(false)
              }}
            />
            <ul>
              {shown.map(([c, d], i) => (
                <li key={c}>
                  <button type="button" aria-current={i === sel} onMouseEnter={() => setSel(i)} onClick={() => pick(i)}>
                    <b>{c}</b>
                    <span className={s.dim}>{d}</span>
                  </button>
                </li>
              ))}
              {!shown.length && <li className={`${s.dim} ${s.empty}`}>No command matches.</li>}
            </ul>
          </div>
        </div>
      )}
    </div>
  )
}
