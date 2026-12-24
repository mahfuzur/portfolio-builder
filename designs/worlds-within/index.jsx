import { Fragment, useEffect, useMemo, useRef, useState } from 'react'
import { Azeret_Mono, Bricolage_Grotesque, Literata } from 'next/font/google'
import { paragraphs, period, plainUrl } from '../../lib/format'
import { FEATURES, OBJECTS, build } from './model'
import { palette } from './palette'
import { HOLD, JOBS, PLACES, SEED, THINGS } from './scenes'
import { createStage } from './stage'
import Still from './Still'
import s from './worlds-within.module.css'

const display = Bricolage_Grotesque({ subsets: ['latin', 'latin-ext'], variable: '--font-display' })
const text = Literata({ subsets: ['latin', 'latin-ext'], style: ['normal', 'italic'], variable: '--font-text' })
const mono = Azeret_Mono({ subsets: ['latin'], weight: ['400', '500'], variable: '--font-scale' })

// what the way into the next world is called
const WAY_IN = { valley: 'Go in through the window', room: 'Look into the box', box: 'Unfold the map', map: 'Go down to the dot', seed: 'Open the seed' }

// a point of the drawing, as a place on the page
const at = (x, y, w, h) => ({ '--x': x, '--y': y, ...(w && { '--w': w }), ...(h && { '--h': h }) })

const Text = ({ children }) => paragraphs(children).map((p, i) => <p key={i}>{p}</p>)
const Points = ({ items }) =>
  items.length > 0 && (
    <ul className={s.points}>
      {items.map((t, i) => (
        <li key={i}>{t}</li>
      ))}
    </ul>
  )
const Part = ({ title, children }) => (
  <div className={s.part}>
    <h3>{title}</h3>
    {children}
  </div>
)

// years read left to right in every script
const When = ({ children }) => children && <bdi dir="ltr">{children}</bdi>

function Job({ job, id, picked }) {
  const when = period(job.startDate, job.endDate)
  return (
    <li id={id} tabIndex={-1} className={picked ? s.picked : undefined}>
      <h3>{job.position || job.name}</h3>
      {(job.position || when) && (
        <p className={s.meta}>
          {job.position && (job.url ? <a href={job.url}>{job.name}</a> : <span>{job.name}</span>)}
          <When>{when}</When>
        </p>
      )}
      <Text>{job.summary}</Text>
      <Points items={job.highlights} />
    </li>
  )
}

function Project({ project: p, open, onToggle }) {
  const when = period(p.startDate, p.endDate)
  return (
    <details id={p.id} open={open} onToggle={(e) => onToggle(p.id, e.currentTarget.open)}>
      <summary>
        <span>{p.name}</span>
        {(p.side || when) && (
          <small>
            {p.side && 'Side project'}
            {p.side && when && ', '}
            <When>{when}</When>
          </small>
        )}
      </summary>
      <div className={s.inside}>
        <Text>{p.description}</Text>
        <Points items={p.highlights} />
        {p.keywords.length > 0 && <p className={s.quiet}>{p.keywords.join(', ')}</p>}
        {p.url && (
          <p>
            <a href={p.url}>{plainUrl(p.url)}</a>
          </p>
        )}
      </div>
    </details>
  )
}

const Contacts = ({ list }) => (
  <ul className={s.contacts}>
    {list.map((c, i) => (
      <li key={i}>
        <a href={c.href}>
          <span>{c.label}</span> {c.text !== c.label && <small>{c.text}</small>}
        </a>
      </li>
    ))}
  </ul>
)

export default function WorldsWithin({ resume, settings }) {
  const m = useMemo(() => build(resume, settings), [resume, settings])
  const P = useMemo(() => palette(settings?.colors), [settings])
  const [zoom, setZoom] = useState(false)
  const [active, setActive] = useState(0)
  const [open, setOpen] = useState({})
  const [picked, setPicked] = useState('')
  const rootRef = useRef(null)
  const canvasRef = useRef(null)
  const stage = useRef(null)
  const signsRef = useRef(null)
  const count = m.levels.length

  useEffect(() => {
    const before = document.body.style.background
    document.body.style.background = P.dusk
    return () => {
      document.body.style.background = before
    }
  }, [P])

  // the zoom runs only where motion is welcome; everywhere else the page stays as it was sent
  useEffect(() => {
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)')
    const set = () => setZoom(!calm.matches && Boolean(document.createElement('canvas').getContext('2d')))
    set()
    calm.addEventListener('change', set)
    return () => calm.removeEventListener('change', set)
  }, [])

  useEffect(() => {
    if (!zoom) return
    stage.current = createStage({ root: rootRef.current, canvas: canvasRef.current, m, P, onLevel: setActive })
    return () => {
      stage.current?.destroy()
      stage.current = null
    }
  }, [zoom, m, P])

  // a panel that is longer than its paper can be reached and scrolled from the keyboard
  useEffect(() => {
    const bodies = [...rootRef.current.querySelectorAll('[data-scroll]')]
    const watch = new ResizeObserver(() => {
      for (const el of bodies) {
        if (el.scrollHeight > el.clientHeight + 2) el.tabIndex = 0
        else el.removeAttribute('tabindex')
      }
    })
    for (const el of bodies) [el, ...el.children].forEach((x) => watch.observe(x))
    return () => watch.disconnect()
  }, [m, zoom])

  const travel = (e, k, into) => {
    if (!stage.current) return
    e.preventDefault()
    if (into) stage.current.into(k)
    else stage.current.go(k)
  }
  // focus moving into another world, by Tab or by a screen reader, takes the view there
  const follow = (e, k) => {
    if (stage.current && stage.current.level() !== k && e.target.matches(':focus-visible')) stage.current.go(k)
  }
  const show = (e, id) => {
    const el = document.getElementById(id)
    if (!el) return
    e.preventDefault()
    if (el.tagName === 'DETAILS') setOpen((o) => ({ ...o, [id]: true }))
    setPicked(id)
    const target = el.tagName === 'DETAILS' ? el.querySelector('summary') : el
    target.focus({ preventScroll: true })
    requestAnimationFrame(() => {
      const body = el.closest('[data-scroll]')
      if (stage.current) body.scrollTo({ top: el.offsetTop - 18, behavior: 'smooth' })
      else el.scrollIntoView({ block: 'nearest' })
    })
  }
  const toggle = (id, on) => setOpen((o) => (Boolean(o[id]) === on ? o : { ...o, [id]: on }))

  const projects = (level) =>
    level.projects.length > 0 && (
      <Part title="Projects">
        {level.projects.map((p) => (
          <Project key={p.id} project={p} open={Boolean(open[p.id])} onToggle={toggle} />
        ))}
      </Part>
    )
  const jobs = (level, k) =>
    level.jobs.length > 0 && (
      <ol className={s.jobs}>
        {level.jobs.map((j, i) => (
          <Job key={i} job={j} id={`job-${k}-${i}`} picked={picked === `job-${k}-${i}`} />
        ))}
      </ol>
    )
  const how = (kind) => m.how && m.howIn === kind && <Part title="How I work"><Text>{m.how}</Text></Part>

  const inPanel = (level, k) => {
    if (level.kind === 'valley')
      return (
        <>
          {(m.label || m.where) && (
            <p className={s.role}>
              {m.label && m.label !== m.ridge && <b>{m.label}</b>}
              {m.where && <span>{m.where}</span>}
            </p>
          )}
          {m.about.map((p, i) => (
            <p key={i}>{p}</p>
          ))}
          {how('valley')}
          {m.outside && (
            <Part title="Away from work">
              <Text>{m.outside}</Text>
            </Part>
          )}
          {m.contact.length > 0 && (
            <div className={s.narrowOnly}>
              <Part title="Contact">
                <Contacts list={m.contact} />
              </Part>
            </div>
          )}
          <p className={s.quiet}>
            <bdi>Scroll to go in. Each world holds a smaller one, and deeper is earlier.</bdi>
          </p>
        </>
      )
    if (level.kind === 'seed')
      return (
        <>
          {m.why && (
            <Part title="Why I do this">
              <Text>{m.why}</Text>
            </Part>
          )}
          {m.next && (
            <Part title="What comes next">
              <Text>{m.next}</Text>
            </Part>
          )}
          {m.rings && (
            <p className={s.quiet}>
              <bdi>{`Each ring is a year, from ${m.rings.first} at the seed to ${m.rings.last} at the edge. A dark ring is a year when something began.`}</bdi>
            </p>
          )}
          <p className={s.quiet}>
            <bdi>Zoom in once more: the inside of the seed is the sky above the valley.</bdi>
          </p>
        </>
      )
    return (
      <>
        {jobs(level, k)}
        {projects(level)}
        {level.kind === 'map' && m.skills.length > 0 && (
          <Part title="Skills">
            <dl className={s.skills}>
              {m.skills.map((g, i) => (
                <div key={i}>
                  <dt>{g.name}</dt>
                  {g.keywords.length > 0 && <dd>{g.keywords.join(', ')}</dd>}
                </div>
              ))}
            </dl>
          </Part>
        )}
        {how(level.kind)}
        {level.kind === 'map' && m.education.length > 0 && (
          <Part title="Education">
            <ul className={s.jobs}>
              {m.education.map((e, i) => {
                const degree = [e.studyType, e.area].filter(Boolean).join(', ')
                const when = period(e.startDate, e.endDate)
                const school = e.url ? <a href={e.url}>{e.institution}</a> : e.institution
                return (
                  <li key={i}>
                    <h4>{degree || school}</h4>
                    {(degree || when) && (
                      <p className={s.meta}>
                        {degree && <span>{school}</span>}
                        <When>{when}</When>
                      </p>
                    )}
                  </li>
                )
              })}
            </ul>
          </Part>
        )}
      </>
    )
  }

  const inWorld = (level, k) => {
    if (level.kind === 'valley')
      return (
        <>
          <h1 style={{ '--letters': m.nameLine.letters }} data-lines={m.nameLine.lines}>
            {m.name.split(/\s+/).map((w, i) => (
              <Fragment key={i}>
                {i > 0 && ' '}
                <span>{w}</span>
              </Fragment>
            ))}
          </h1>
          {m.ridge && <p className={s.ridge} data-long={m.ridge.length > 80 || undefined}>{m.ridge}</p>}
          {m.contact.length > 0 && (
            <ul className={s.signs} style={at(1436, 602)}>
              {m.contact.slice(0, 5).map((c, i) => (
                <li key={i}>
                  <a href={c.href} title={c.text}>
                    {c.label}
                  </a>
                </li>
              ))}
            </ul>
          )}
        </>
      )
    if (level.kind === 'seed')
      return (
        m.rings &&
        m.rings.begun
          .map((y) => [y, SEED.inner + ((SEED.outer - SEED.inner) * (y - m.rings.first)) / (m.rings.last - m.rings.first)])
          .reduce((kept, r) => (kept.length && r[1] - kept[kept.length - 1][1] < 50 ? kept : [...kept, r]), [])
          .map(([y, r]) => (
            <span key={y} aria-hidden="true" className={s.year} style={at(SEED.x + r * 0.62, SEED.y - r * 0.785)}>
              {y}
            </span>
          ))
      )

    const shown = level.jobs.slice(0, FEATURES)
    const label = (j, i, spot) => (
      <a key={`j${i}`} href={`#job-${k}-${i}`} className={s.job} data-below={level.kind === 'map' || undefined} style={at(...spot)} onClick={(e) => show(e, `job-${k}-${i}`)}>
        <span>
          <b>{j.name}</b>
          <small>
            <When>{period(j.startDate, j.endDate)}</When>
          </small>
        </span>
      </a>
    )
    if (level.kind === 'map') {
      const schools = m.education.slice(0, 2)
      const spots = PLACES.slice(schools.length + shown.length)
      return (
        <>
          {schools.map((e, i) => (
            <span key={`e${i}`} aria-hidden="true" className={s.school} style={at(...PLACES[i], 230)}>
              <b>{e.institution}</b>
              <small>
                <When>{period(e.startDate, e.endDate)}</When>
              </small>
            </span>
          ))}
          {shown.map((j, i) => label(j, i, [...PLACES[schools.length + i], 225]))}
          {m.places.slice(0, spots.length).map((p, i) => (
            <span key={`p${i}`} aria-hidden="true" className={s.place} data-size={Math.min(3, p.used + 1)} style={at(...spots[i], 240)}>
              {p.name}
            </span>
          ))}
        </>
      )
    }
    return (
      <>
        {shown.map((j, i) => label(j, i, JOBS[level.kind][i]))}
        {level.projects.slice(0, OBJECTS).map((p, i) => {
          const { x, y, label: tag } = THINGS[level.kind][i]
          const top = Math.min(y - 112, tag[1] - 26)
          const bottom = Math.max(y, tag[1] + 26)
          return (
            <a key={p.id} href={`#${p.id}`} className={s.thing} data-tag={tag[1] < y ? 'top' : 'bottom'} style={at(x, (top + bottom) / 2, 168, bottom - top)} onClick={(e) => show(e, p.id)}>
              <span>{p.name}</span>
            </a>
          )
        })}
      </>
    )
  }

  const vars = Object.fromEntries(Object.entries(P).map(([k, v]) => [`--${k}`, v]))

  return (
    <div
      ref={rootRef}
      dir={m.rtl ? 'rtl' : 'ltr'}
      className={`${s.root} ${display.variable} ${text.variable} ${mono.variable}`}
      data-zoom={zoom || undefined}
      style={{ ...vars, '--count': count }}
    >
      <nav className={s.rail} aria-label="Levels">
        <ol>
          {m.levels.map((l, k) => (
            <li key={k}>
              <a href={`#level-${k + 1}`} aria-current={zoom && active === k ? 'step' : undefined} onClick={(e) => travel(e, k)}>
                <span>
                  <span className={s.sr}>{`Level ${k + 1}: `}</span>
                  {l.title}
                </span>
              </a>
            </li>
          ))}
        </ol>
        {m.contact.length > 0 && (
          <details
            ref={signsRef}
            className={s.railSigns}
            onKeyDown={(e) => {
              if (e.key !== 'Escape' || !signsRef.current.open) return
              signsRef.current.open = false
              signsRef.current.querySelector('summary').focus()
            }}
            onBlur={(e) => {
              if (!e.currentTarget.contains(e.relatedTarget)) e.currentTarget.open = false
            }}
          >
            <summary>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M11 2h2v3h6l3 3-3 3h-6v2h7v6h-7v3h-2v-3H5l-3-3 3-3h6v-2H4V5h7z" />
              </svg>
              <span className={s.sr}>Contact</span>
            </summary>
            <Contacts list={m.contact} />
          </details>
        )}
      </nav>

      {zoom && (
        <div className={s.stage} aria-hidden="true">
          <canvas ref={canvasRef} />
          <div className={s.scale}>
            <span data-bar="" />
            <span data-bar-text="" />
          </div>
        </div>
      )}

      <main>
        {m.levels.map((level, k) => {
          const { hit, tag } = HOLD[level.kind]
          const way = level.kind === 'box' && m.levels[k + 1].kind === 'seed' ? 'Look at the seed' : WAY_IN[level.kind]
          const world = (
            <div key="world" className={s.world}>
              <Still P={P} m={m} k={k} className={s.still} />
              <div data-labels="" className={s.labels}>
                {inWorld(level, k)}
                <a
                  href={`#level-${((k + 1) % count) + 1}`}
                  className={s.way}
                  style={{ ...at(...hit), '--tx': tag[0], '--ty': tag[1] }}
                  onClick={(e) => travel(e, k, true)}
                  onFocus={(e) => e.target.matches(':focus-visible') && stage.current?.focus(true)}
                  onBlur={() => stage.current?.focus(false)}
                >
                  <span>{way}</span>
                </a>
              </div>
            </div>
          )
          const panel = (
            <div key="panel" data-panel="" className={s.panel}>
              <div className={s.paper}>
                <div data-scroll="" className={s.body}>
                  <h2 id={`title-${k + 1}`}>
                    <span>{`Level ${k + 1} of ${count}`}</span> {level.title}
                  </h2>
                  {level.when && (
                    <p className={s.when}>
                      <When>{level.when}</When>
                    </p>
                  )}
                  {inPanel(level, k)}
                </div>
              </div>
            </div>
          )
          return (
            <section
              key={k}
              id={`level-${k + 1}`}
              className={s.level}
              data-kind={level.kind}
              data-on={active === k || undefined}
              aria-labelledby={`title-${k + 1}`}
              onFocus={(e) => follow(e, k)}
            >
              {k === 0 ? [world, panel] : [panel, world]}
            </section>
          )
        })}
      </main>
    </div>
  )
}
