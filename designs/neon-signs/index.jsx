import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Barlow_Semi_Condensed, Sacramento, Tilt_Neon } from 'next/font/google'
import { host, paragraphs, period, place, plainUrl } from '../../lib/format'
import { Arrow, Book, Hand, Moon, Star, Swash, Word, Write } from './signs'
import { createBuzz } from './buzz'
import { BRICKS, painted } from './wall'
import s from './neon-signs.module.css'

const script = Sacramento({ subsets: ['latin'], weight: '400', variable: '--font-script' })
const tube = Tilt_Neon({ subsets: ['latin'], weight: '400', variable: '--font-tube' })
const paint = Barlow_Semi_Condensed({ subsets: ['latin'], weight: ['500', '700'], variable: '--font-paint' })

const SECTIONS = ['about', 'experience', 'projects', 'skills', 'education', 'after', 'contact']
const JOBS = 7 // painted before the "earlier" tube is offered
const PANELS = 6 // projects painted before the "more" tube is offered
const LINGER = 1000 // how long a sign burns on after the pointer has gone to another
const HEX = /^#[0-9a-f]{6}$/i
const RTL = /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufefc]/
const SCRIPT_FACE = /^[\u0020-\u00ff\u2018\u2019]*$/ // the letters the name's tube face has

const degree = (e) => [e.studyType, e.area].filter(Boolean).join(' in ')

// The first sentence goes on the wall under the name; what is left becomes the longer painted paragraph.
function opening(summary) {
  const all = paragraphs(summary)
  if (!all.length) return ['', []]
  const m = all[0].match(/^.{12,}?[.!?؟。।](?=\s|$)/su)
  const first = m ? m[0] : all[0]
  const left = all[0].slice(first.length).trim()
  return [first, [left, ...all.slice(1)].filter(Boolean)]
}

// A name too long for one line of script is bent into two, as even as its words allow.
function scriptLines(name) {
  const words = name.trim().split(/\s+/)
  if (words.length < 2 || [...name].length <= 10) return [words.join(' ')]
  let best = null
  for (let i = 1; i < words.length; i++) {
    const pair = [words.slice(0, i).join(' '), words.slice(i).join(' ')]
    const size = Math.max(...pair.map((x) => x.length))
    if (!best || size < best.size) best = { pair, size }
  }
  return best.pair
}

// Roughly how tall a painted text will be, in pixels: enough to decide which side of the wall has room.
const tall = (texts, chars = 34) => texts.filter(Boolean).reduce((sum, t) => sum + Math.ceil(t.length / chars) * 23, 0)

function model(resume, settings) {
  const { basics, work, projects, skills, education, interests, extras } = resume
  const [line, rest] = opening(basics.summary)
  const wanted = Array.isArray(settings?.sections) ? settings.sections : SECTIONS
  const on = (k) => wanted.includes(k)

  const links = [
    basics.email && ['Email', basics.email, `mailto:${basics.email}`],
    basics.url && ['Website', plainUrl(basics.url), basics.url],
    ...basics.profiles.filter((p) => p.url).map((p) => [p.network || host(p.url), p.username || plainUrl(p.url), p.url]),
  ].filter(Boolean)
  const outside = extras.outside || interests.map((i) => i.name).filter(Boolean).join(', ')
  const side = extras.sideProject
  const hasSkills = on('skills') && skills.length > 0
  const how = paragraphs(extras.how)

  const has = {
    about: on('about') && rest.length + paragraphs(extras.why).length + (hasSkills ? 0 : how.length) > 0,
    experience: on('experience') && work.length > 0,
    projects: on('projects') && projects.length > 0,
    skills: hasSkills,
    education: on('education') && education.length > 0,
    after: on('after') && Boolean(outside || side.name || extras.next),
    contact: on('contact') && links.length > 0,
  }

  // Where each sign hangs on a wide wall. The jobs take the right side; what is left spreads over the rest.
  const jobs = work.slice(0, JOBS)
  const rightTall = has.experience ? 60 + jobs.reduce((t, w) => t + 74 + tall([w.summary, ...w.highlights], 32), 0) : 0
  const midTall = 330 + (has.contact ? 210 : 0) + (line ? 90 : 0) + (has.about ? 60 + tall(rest) + tall([extras.why]) : 0)
  const left = [has.education && 'education', has.after && 'after'].filter(Boolean)
  const right = has.experience ? ['experience'] : []
  if (!right.length && left.length > 1) right.push(left.pop())
  else if (!right.length && has.contact && left.length) right.push('contact')
  const under = (has.projects || hasSkills) && rightTall > midTall + 260 // a long list of jobs: the rest goes beside it

  return {
    basics,
    line: on('about') ? line : '',
    about: [...rest, ...paragraphs(extras.why), ...(hasSkills ? [] : how)],
    how,
    outside: paragraphs(outside),
    side,
    next: paragraphs(extras.next),
    links,
    where: place(basics.location),
    work,
    projects,
    skills,
    education,
    has,
    left,
    right,
    under,
    rtl: RTL.test(basics.name),
    ids: SECTIONS.filter((k) => has[k]),
  }
}

const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

// Which signs are burning. One sign follows the pointer, the keyboard or the finger; any number can be kept on.
function useWall(ids, settings) {
  const flicker = settings?.flicker !== false
  const [ready, setReady] = useState(false)
  const [hot, setHot] = useState(null)
  const [pins, setPins] = useState(() => (Array.isArray(settings?.lit) ? settings.lit.filter((k) => ids.includes(k)) : []))
  const [going, setGoing] = useState([])
  const [how, setHow] = useState({}) // the way each sign last came on: "cold" stutters, "quick" does not
  const live = useRef({ hot: null, pins: [], going: [] })
  const last = useRef(-Infinity)
  const timers = useRef({})
  const buzz = useRef(null)
  const [sound, setSound] = useState(false)

  live.current = { hot, pins, going }
  const lit = useCallback((id) => hot === id || pins.includes(id) || going.includes(id), [hot, pins, going])
  const isLit = (id) => live.current.hot === id || live.current.pins.includes(id) || live.current.going.includes(id)

  // Only one sign on the whole wall may stutter in any second, so quick movements never add up to fast flashing.
  const strike = useCallback(
    (id) => {
      const now = performance.now()
      const cold = flicker && !calm() && now - last.current > 1300
      if (cold) last.current = now
      setHow((h) => ({ ...h, [id]: cold ? 'cold' : 'quick' }))
      buzz.current?.strike(cold)
    },
    [flicker]
  )

  const light = useCallback(
    (id, atOnce = false) => {
      const before = live.current.hot
      if (before === id) return
      if (!isLit(id)) strike(id)
      clearTimeout(timers.current[id])
      setGoing((g) => g.filter((x) => x !== id))
      if (before && !atOnce) {
        setGoing((g) => [...g.filter((x) => x !== before), before])
        clearTimeout(timers.current[before])
        timers.current[before] = setTimeout(() => setGoing((g) => g.filter((x) => x !== before)), LINGER)
      }
      setHot(id)
    },
    [strike]
  )

  const pin = useCallback((id) => setPins((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id])), [])
  const out = useCallback(() => {
    setHot(null)
    setPins([])
    setGoing([])
  }, [])
  const every = ids.length > 0 && ids.every((k) => pins.includes(k))
  const all = () => {
    if (every) return out()
    setHow((h) => ({ ...h, ...Object.fromEntries(ids.filter((k) => !isLit(k)).map((k) => [k, 'quick'])) }))
    buzz.current?.strike(false)
    setPins(ids)
  }

  useEffect(() => {
    setReady(true)
    const t = timers.current
    // on a phone there is no pointer to find it with, so the way to write is lit from the start
    let first
    if (window.matchMedia('(max-width: 600px)').matches && ids.includes('contact')) {
      first = setTimeout(() => !live.current.hot && light('contact'), calm() ? 0 : 1500)
    }
    const onKey = (e) => e.key === 'Escape' && out()
    window.addEventListener('keydown', onKey)
    return () => {
      clearTimeout(first)
      Object.values(t).forEach(clearTimeout)
      window.removeEventListener('keydown', onKey)
    }
  }, [ids, light, out])

  const count = 1 + ids.filter((k) => k !== 'about' && lit(k)).length
  useEffect(() => {
    if (sound) buzz.current?.hum(count)
  }, [sound, count])
  useEffect(() => {
    const onHide = () => (document.hidden ? buzz.current?.pause() : buzz.current?.resume())
    document.addEventListener('visibilitychange', onHide)
    return () => {
      document.removeEventListener('visibilitychange', onHide)
      buzz.current?.close()
      buzz.current = null
    }
  }, [])
  const toggleSound = () => {
    if (sound) {
      buzz.current?.close()
      buzz.current = null
    } else buzz.current = createBuzz()
    setSound(Boolean(buzz.current))
  }

  return { ready, lit, how, pins, light, pin, all, every, sound, toggleSound, flicker }
}

// One sign and the notice it lights. Pointer, keyboard and finger all end in the same two calls: light and pin.
function Sign({ id, wall, color, className = '', heading, art, side = 0, children }) {
  const touched = useRef(false) // was it already burning when the finger came down?
  const burning = wall.lit(id)
  const kept = wall.pins.includes(id)
  const label = `sign-${id}`
  return (
    <section
      className={`${s.sign} ${className}`}
      data-id={id}
      data-state={burning ? 'on' : 'off'}
      data-how={wall.how[id]}
      data-kept={kept || undefined}
      data-side={side}
      style={{ '--c': `var(--${color})`, '--spill': `var(--${color}-spill)` }}
      aria-labelledby={label}
      onPointerEnter={(e) => e.pointerType === 'mouse' && wall.light(id)}
      onPointerDown={(e) => {
        touched.current = e.pointerType === 'mouse' || burning
      }}
      onFocus={(e) => e.target.matches(':focus-visible') && wall.light(id)}
      onClickCapture={(e) => {
        // a finger on a dark notice only lights it: nobody should follow a link they could not read
        if (touched.current || e.detail === 0) return
        e.preventDefault()
        e.stopPropagation()
        touched.current = true
        wall.light(id, true)
      }}
    >
      <span className={`${s.spill} ${s.on}`} aria-hidden="true" />
      <h2 className={s.head} id={label}>
        <button type="button" aria-pressed={kept} aria-label={heading} className={s.button} onClick={() => wall.pin(id)}>
          {art}
          <span className={s.tag} aria-hidden="true">
            {kept ? 'Kept on' : 'Keep on'}
          </span>
        </button>
      </h2>
      {children}
    </section>
  )
}

// Paint on the bricks: dark until its sign burns, but always there.
function Notice({ seed = 1, className = '', children, ground = true }) {
  return (
    <div className={`${s.notice} ${className}`}>
      {ground && <i className={s.ground} style={{ clipPath: painted(seed) }} aria-hidden="true" />}
      <div className={s.ink}>{children}</div>
    </div>
  )
}

// A short tube that lights whatever did not fit.
function Extra({ open, onClick, children }) {
  return (
    <button type="button" className={s.extra} aria-expanded={open} data-open={open || undefined} onClick={onClick}>
      <Word>{children}</Word>
    </button>
  )
}

const Points = ({ items }) =>
  items.length > 0 && (
    <ul className={s.points}>
      {items.map((t, i) => (
        <li key={i} dir="auto">
          {t}
        </li>
      ))}
    </ul>
  )

const Text = ({ items }) =>
  items.map((t, i) => (
    <p key={i} dir="auto">
      {t}
    </p>
  ))

// The name. Five copies lie on one another: the grey glass, two halos, the coloured gas and its white core.
function NameSign({ name, flicker, wall, hasMore }) {
  const lines = useMemo(() => scriptLines(name), [name])
  const system = !SCRIPT_FACE.test(name)
  const guess = Math.max(...lines.map((l) => [...l].reduce((t, c) => t + (system ? (c.charCodeAt(0) > 0x2e80 ? 1.02 : 0.64) : /[A-Z]/.test(c) ? 0.62 : c === ' ' ? 0.24 : 0.38), 0)))
  const [em, setEm] = useState(guess)
  const [dead, setDead] = useState(-1)
  const glass = useRef(null)

  // the tube is bent to fit once the real letters can be measured
  useEffect(() => {
    let gone = false
    document.fonts.ready.then(() => {
      if (gone || !glass.current) return
      const size = parseFloat(getComputedStyle(glass.current).fontSize)
      const wide = Math.max(...[...glass.current.children].map((l) => l.offsetWidth))
      if (size && wide) setEm(wide / size)
    })
    return () => {
      gone = true
    }
  }, [lines])

  // one letter fails for an instant every twenty seconds or so
  useEffect(() => {
    if (!flicker) return
    const spots = [...lines.join('')].map((c, i) => (c === ' ' ? -1 : i)).filter((i) => i >= 0)
    let t
    const wait = () => {
      t = setTimeout(() => {
        if (!document.hidden && !calm()) setDead(spots[Math.floor(Math.random() * spots.length)])
        t = setTimeout(() => {
          setDead(-1)
          wait()
        }, 140)
      }, 17000 + Math.random() * 6000)
    }
    wait()
    return () => clearTimeout(t)
  }, [flicker, lines])

  const copy = (letters) => {
    let i = -1
    return lines.map((l, n) => (
      <span key={n} className={s.line} dir="auto">
        {letters && !system
          ? [...l].map((c, k) => {
              i++
              return (
                <span key={k} className={i === dead ? s.dead : undefined}>
                  {c}
                </span>
              )
            })
          : l}
      </span>
    ))
  }
  const layers = [s.nameFar, s.nameNear, s.nameGas, s.nameCore]
  const body = (
    <span className={s.nameBox} data-face={system ? 'system' : 'script'} data-lines={lines.length} style={{ '--em': em }}>
      <span className={s.nameGlass} aria-hidden="true" ref={glass}>
        {copy(false)}
      </span>
      {layers.map((c) => (
        <span key={c} className={`${c} ${s.nameOn}`} aria-hidden="true">
          {copy(true)}
        </span>
      ))}
      <Swash />
    </span>
  )
  return (
    <h1 className={s.name}>
      {hasMore ? (
        <button type="button" aria-pressed={wall.pins.includes('about')} aria-label={name} className={s.button} onClick={() => wall.pin('about')}>
          {body}
        </button>
      ) : (
        <>
          <span className={s.sr}>{name}</span>
          {body}
        </>
      )}
    </h1>
  )
}

function Job({ w }) {
  const when = period(w.startDate, w.endDate)
  return (
    <li className={s.job}>
      <h3 dir="auto">{w.name || w.position}</h3>
      {w.name && w.position && (
        <p className={s.role} dir="auto">
          {w.position}
        </p>
      )}
      {when && <p className={s.when}>{when}</p>}
      {w.summary && <p dir="auto">{w.summary}</p>}
      <Points items={w.highlights} />
      {w.url && (
        <p>
          <a href={w.url}>{plainUrl(w.url)}</a>
        </p>
      )}
    </li>
  )
}

export default function NeonSigns({ resume, settings }) {
  const m = useMemo(() => model(resume, settings), [resume, settings])
  const wall = useWall(m.ids, settings)
  const root = useRef(null)
  const [earlier, setEarlier] = useState(false)
  const [more, setMore] = useState(false)
  const { has } = m

  useEffect(() => {
    const before = document.body.style.background
    document.body.style.background = '#1d1214'
    return () => {
      document.body.style.background = before
    }
  }, [])

  const style = { '--bricks': BRICKS }
  for (const k of ['pink', 'cyan', 'amber']) if (HEX.test(settings?.colors?.[k] || '')) style[`--${k}`] = settings.colors[k]

  const signs = {
    experience: () => (
      <Sign key="experience" id="experience" wall={wall} color="amber" className={s.experience} heading="Experience" art={<Arrow word="Experience" />}>
        <Notice seed={3} className={s.jobs}>
          <ol>
            {m.work.slice(0, JOBS).map((w, i) => (
              <Job key={i} w={w} />
            ))}
          </ol>
          {m.work.length > JOBS && (
            <>
              <Extra open={earlier} onClick={() => setEarlier((v) => !v)}>
                Earlier
              </Extra>
              <ol className={wall.ready && !earlier ? s.folded : undefined}>
                {m.work.slice(JOBS).map((w, i) => (
                  <Job key={i} w={w} />
                ))}
              </ol>
            </>
          )}
        </Notice>
      </Sign>
    ),
    education: () => (
      <Sign key="education" id="education" wall={wall} color="amber" className={s.education} heading="Education" side={1} art={<Book word="Education" />}>
        <Notice seed={5}>
          <ul className={s.plain}>
            {m.education.map((e, i) => {
              const when = period(e.startDate, e.endDate)
              return (
                <li key={i}>
                  <h3 dir="auto">{e.institution || degree(e)}</h3>
                  {e.institution && degree(e) && <p dir="auto">{degree(e)}</p>}
                  {when && <p className={s.when}>{when}</p>}
                  {e.url && (
                    <p>
                      <a href={e.url}>{plainUrl(e.url)}</a>
                    </p>
                  )}
                </li>
              )
            })}
          </ul>
        </Notice>
      </Sign>
    ),
    after: () => (
      <Sign key="after" id="after" wall={wall} color="pink" className={s.after} heading="After hours" art={<Moon word="After hours" />}>
        <Notice seed={8}>
          <Text items={m.outside} />
          {m.side.name && (
            <>
              <h3 dir="auto">{m.side.name}</h3>
              {m.side.description && <p dir="auto">{m.side.description}</p>}
              {m.side.url && (
                <p>
                  <a href={m.side.url}>{plainUrl(m.side.url)}</a>
                </p>
              )}
            </>
          )}
          {m.next.length > 0 && (
            <>
              <h3>What next</h3>
              <Text items={m.next} />
            </>
          )}
        </Notice>
      </Sign>
    ),
    contact: () => (
      <Sign key="contact" id="contact" wall={wall} color="cyan" className={s.contact} heading="Write: contact" side={1} art={<Write word="write" />}>
        <Notice seed={11}>
          <ul className={s.links}>
            {m.links.map(([k, text, href], i) => (
              <li key={i}>
                <a href={href}>
                  <span>{k}</span>
                  <b>{text}</b>
                </a>
              </li>
            ))}
          </ul>
        </Notice>
      </Sign>
    ),
  }

  // The wide wall in three columns, less whichever have nothing in them.
  const cols = [m.left.length && 'left', 'mid', m.right.length && 'right'].filter(Boolean)
  const wide = { left: 'minmax(0, 288px)', mid: 'minmax(0, 1fr)', right: 'minmax(0, 378px)' }
  const areas = [`"${cols.join(' ')}"`]
  for (const row of [has.skills && 'skill', has.projects && 'band']) if (row) areas.push(`"${cols.map((c) => (c === 'right' && m.under ? 'right' : row)).join(' ')}"`)

  return (
    <div
      ref={root}
      className={`${s.root} ${script.variable} ${tube.variable} ${paint.variable}`}
      data-ready={wall.ready || undefined}
      data-flicker={wall.flicker || undefined}
      data-rtl={m.rtl || undefined}
      style={style}
    >
      <noscript>
        <style>{`.${s.root} .${s.ink}{opacity:1!important;animation:none!important}.${s.root} .${s.on}{opacity:1!important;animation:none!important}.${s.fuses},.${s.hint}{display:none!important}`}</style>
      </noscript>
      <div className={s.lintel}>
        {m.ids.length > 0 ? (
          <p className={s.hint}>
            <span className={s.forMouse}>Bring the pointer near a sign to light it. Click to keep it on.</span>
            <span className={s.forTouch}>Tap a sign to light it. Tap again to keep it on.</span>
          </p>
        ) : (
          <span />
        )}
        <div className={s.fuses} role="group" aria-label="Fuse box">
          {m.ids.length > 1 && (
            <button type="button" aria-pressed={wall.every} onClick={wall.all}>
              <i aria-hidden="true" />
              All signs
            </button>
          )}
          <button type="button" aria-pressed={wall.sound} onClick={wall.toggleSound}>
            <i aria-hidden="true" />
            Buzz
          </button>
        </div>
      </div>

      <main className={s.wall} data-cols={cols.length} data-few={m.ids.length < 3 || undefined} style={{ '--cols': cols.map((c) => wide[c]).join(' '), '--areas': areas.join(' ') }}>
        <div className={s.mid}>
          <section
            className={s.about}
            data-id="about"
            data-state={has.about && wall.lit('about') ? 'on' : 'off'}
            data-how={wall.how.about}
            onPointerEnter={(e) => e.pointerType === 'mouse' && has.about && wall.light('about')}
            onFocus={(e) => has.about && e.target.matches(':focus-visible') && wall.light('about')}
          >
            <span className={`${s.nameSpill} ${s.nameOn}`} aria-hidden="true" />
            <NameSign name={m.basics.name} flicker={wall.flicker} wall={wall} hasMore={has.about} />
            {(m.line || m.basics.label || m.where) && (
              <div className={s.lettering}>
                {m.line && (
                  <p className={m.line.length > 120 ? `${s.sentence} ${s.long}` : s.sentence} dir="auto">
                    {m.line}
                  </p>
                )}
                {(m.basics.label || m.where) && (
                  <p className={s.trade} dir="auto">
                    {[m.basics.label, m.where].filter(Boolean).join(' · ')}
                  </p>
                )}
              </div>
            )}
            {has.about && (
              <Notice seed={2} className={s.longer}>
                <Text items={m.about} />
              </Notice>
            )}
          </section>

          {has.contact && !m.right.includes('contact') && signs.contact()}
        </div>

        {has.skills && (
          <Sign id="skills" wall={wall} color="pink" className={s.skills} heading="Skills" art={<Hand word="Skills" />}>
            <Notice seed={7}>
              <div className={s.columns} style={{ '--n': Math.min(3, m.skills.length) }}>
                {m.skills.map((k, i) => (
                  <div key={i}>
                    <h3 dir="auto">{k.name}</h3>
                    {k.keywords.length > 0 && (
                      <ul className={s.plain}>
                        {k.keywords.map((w, n) => (
                          <li key={n} dir="auto">
                            {w}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                ))}
              </div>
              {m.how.length > 0 && (
                <div className={s.how}>
                  <h3>How I work</h3>
                  <Text items={m.how} />
                </div>
              )}
            </Notice>
          </Sign>
        )}

        {m.right.length > 0 && <div className={s.right}>{m.right.map((k) => signs[k]())}</div>}

        {has.projects && (
          <Sign id="projects" wall={wall} color="cyan" className={s.projects} heading="Projects" art={<Star word="Projects" />}>
            {m.projects.map((p, i) => {
              const when = period(p.startDate, p.endDate)
              const spare = i >= PANELS
              return (
                <div key={i} className={spare && wall.ready && !more ? `${s.panel} ${s.folded}` : s.panel} style={{ '--i': i % PANELS, '--tilt': `${[-1.2, 0.9, -0.6, 1.3, -0.9, 0.7][i % 6]}deg` }}>
                  <Notice seed={20 + i}>
                    <h3 className={s.tubeName} dir="auto">
                      {p.name}
                    </h3>
                    {when && <p className={s.when}>{when}</p>}
                    {p.description && <p dir="auto">{p.description}</p>}
                    <Points items={p.highlights} />
                    {p.keywords.length > 0 && (
                      <p className={s.keys} dir="auto">
                        {p.keywords.join(', ')}
                      </p>
                    )}
                    {p.url && (
                      <p>
                        <a href={p.url}>{plainUrl(p.url)}</a>
                      </p>
                    )}
                  </Notice>
                </div>
              )
            })}
            {m.projects.length > PANELS && (
              <div className={s.moreCell}>
                <Extra open={more} onClick={() => setMore((v) => !v)}>
                  More
                </Extra>
              </div>
            )}
          </Sign>
        )}

        {m.left.length > 0 && <div className={s.left}>{m.left.map((k) => signs[k]())}</div>}
      </main>
      <div className={s.street} aria-hidden="true" />
    </div>
  )
}
