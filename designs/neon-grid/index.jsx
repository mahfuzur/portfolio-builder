import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { host, paragraphs } from '../../lib/format'
import { FONTS } from './fonts'
import { JOBS, PANES, model } from './model'
import { startRoom } from './room'
import s from './neon-grid.module.css'

const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i
const useBrowserLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect
const cx = (...names) => names.filter(Boolean).join(' ')

// The outline that comes alight, drawn over the resting one. room.js turns it up and down.
const Hot = () => (
  <span className={s.hot} aria-hidden="true">
    <i />
  </span>
)

// Small print: a post and its years, a label and a place. Each part keeps its own direction, the slashes follow the page's.
function Facts({ list, when }) {
  const parts = [...list.filter(Boolean).map((text) => ({ text })), ...(when ? [{ text: when, when }] : [])]
  if (!parts.length) return null
  return (
    <p className={s.facts}>
      {parts.map((p, i) => (
        <span key={i} className={p.when ? s.when : undefined}>
          <bdi>{p.text}</bdi>
        </span>
      ))}
    </p>
  )
}

// One job or one project: a plate that stands in the room, and everything there is to say about it.
function Entry({ x, open, extra, linked, reach, onHover }) {
  return (
    <li className={cx(s.entry, extra && s.extra)} data-open={open || undefined}>
      <div
        className={s.plate}
        data-lamp="plate"
        data-sub={x.id}
        data-linked={linked || undefined}
        onPointerEnter={() => onHover(x.id)}
        onPointerLeave={() => onHover(null)}
      >
        <span className={s.back} aria-hidden="true" />
        <span className={s.face} aria-hidden="true" />
        <Hot />
        <h3 className={s.plateTitle}>
          <button type="button" aria-expanded={open} tabIndex={reach ? undefined : -1} onFocus={() => onHover(x.id)} onBlur={() => onHover(null)}>
            <span dir="auto">{x.title}</span>
          </button>
        </h3>
        <div className={s.short} aria-hidden="true">
          <Facts list={[x.sub]} when={x.when} />
          {x.text && (
            <p className={s.blurb} dir="auto">
              {x.text}
            </p>
          )}
        </div>
      </div>
      <div className={s.detail} data-panel="" tabIndex={open ? 0 : undefined}>
        <p className={s.detailTitle} aria-hidden="true" dir="auto">
          {x.title}
        </p>
        <Facts list={[x.sub]} when={x.when} />
        {paragraphs(x.text).map((p, i) => (
          <p key={i} dir="auto">
            {p}
          </p>
        ))}
        {x.points.length > 0 && (
          <ul className={s.points}>
            {x.points.map((p, i) => (
              <li key={i} dir="auto">
                {p}
              </li>
            ))}
          </ul>
        )}
        {x.tags.length > 0 && (
          <ul className={s.words}>
            {x.tags.map((t, i) => (
              <li key={i} dir="auto">
                {t}
              </li>
            ))}
          </ul>
        )}
        {x.url && (
          <p>
            <a className={s.go} href={x.url} tabIndex={open ? undefined : -1}>
              Open {host(x.url)}
            </a>
          </p>
        )}
      </div>
    </li>
  )
}

// Experience and Projects: plates in a rack. Past the limit the rest wait behind one more plate.
function Rack({ id, title, list, limit, more, pin, linked, onHover, className, style }) {
  const held = pin?.id === id
  const rest = list.length - limit
  const hidden = list.slice(limit)
  return (
    <>
      <h2 id={`${id}-title`} className={s.title}>
        {title}
      </h2>
      <ol className={cx(s.list, className)} data-list="" data-panel="" data-one={list.length === 1 || undefined} style={style}>
        {list.map((x, i) => (
          <Entry key={x.id} x={x} extra={i >= limit} open={held && pin.sub === x.id} linked={linked.has(x.id)} reach={i < limit || held} onHover={onHover} />
        ))}
        {rest > 0 && !held && (
          <li className={cx(s.entry, s.moreEntry)}>
            <div className={s.plate} data-lamp="plate" data-sub="more" data-linked={hidden.some((x) => linked.has(x.id)) || undefined}>
              <span className={s.deck} aria-hidden="true" />
              <span className={s.face} aria-hidden="true" />
              <Hot />
              <h3 className={s.plateTitle}>
                <button type="button" aria-expanded={false}>
                  {rest} {more}
                </button>
              </h3>
            </div>
          </li>
        )}
      </ol>
    </>
  )
}

function About({ a, held }) {
  const deep = a.rest.length + a.notes.length > 0 || a.side
  return (
    <>
      <div className={s.hello}>
        <Facts list={a.label} />
        <h1 id="about-title" className={s.name}>
          <button type="button" aria-expanded={held}>
            <span dir="auto">{a.name}</span>
          </button>
        </h1>
        {a.sentence && (
          <p className={s.sentence} dir="auto">
            {a.sentence}
          </p>
        )}
      </div>
      {deep && (
        <div className={s.deep}>
          {a.rest.length > 0 && (
            <div className={s.rest}>
              {a.rest.map((p, i) => (
                <p key={i} dir="auto">
                  {p}
                </p>
              ))}
            </div>
          )}
          {a.notes.map(([title, text]) => (
            <div key={title} className={s.note}>
              <h2>{title}</h2>
              {text.map((p, i) => (
                <p key={i} dir="auto">
                  {p}
                </p>
              ))}
            </div>
          ))}
          {a.side && (
            <div className={s.note}>
              <h2>Side project</h2>
              <p dir="auto">
                {a.side.url ? (
                  <a className={s.link} href={a.side.url} tabIndex={held ? undefined : -1}>
                    {a.side.name || host(a.side.url)}
                  </a>
                ) : (
                  <b>{a.side.name}</b>
                )}
              </p>
              {a.side.description && <p dir="auto">{a.side.description}</p>}
            </div>
          )}
        </div>
      )}
    </>
  )
}

function Skills({ groups, held, tag, linked, onTag }) {
  return (
    <>
      <h2 id="skills-title" className={s.title}>
        <button type="button" aria-expanded={held}>
          Skills
        </button>
      </h2>
      <div className={s.groups}>
        {groups.map((g, i) => (
          <div key={i}>
            {g.name && (
              <h3 className={s.groupName} dir="auto">
                {g.name}
              </h3>
            )}
            <ul className={s.tags}>
              {g.tags.map((t) => (
                <li key={t.id}>
                  <button
                    type="button"
                    className={s.tag}
                    data-lamp="tag"
                    data-tag={t.id}
                    data-linked={linked.has(t.id) || undefined}
                    tabIndex={held ? undefined : -1}
                    aria-describedby={tag?.id === t.id && t.found.length ? 'skills-found' : undefined}
                    onPointerEnter={() => onTag(t)}
                    onPointerLeave={(e) => e.pointerType === 'mouse' && onTag(null)}
                    onFocus={() => onTag(t)}
                    onBlur={() => onTag(null)}
                  >
                    <Hot />
                    <span dir="auto">{t.name}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      {/* says in words what the pulses show */}
      {groups.some((g) => g.tags.some((t) => t.links.length)) && (
        <p id="skills-found" className={s.found} aria-live="polite">
          {tag?.found.length ? (
            <>
              <span>{tag.name} is mentioned in</span> {tag.found.slice(0, 4).join(', ')}
              {tag.found.length > 4 && ` and ${tag.found.length - 4} more`}
            </>
          ) : null}
        </p>
      )}
    </>
  )
}

function Education({ schools, held }) {
  return (
    <>
      <h2 id="education-title" className={s.title}>
        <button type="button" aria-expanded={held}>
          Education
        </button>
      </h2>
      <ul className={s.schools}>
        {schools.map((e, i) => (
          <li key={i}>
            <h3 dir="auto">{e.title}</h3>
            <p className={s.facts}>
              {e.sub && <span>{e.url ? <a className={s.link} href={e.url} tabIndex={held ? undefined : -1}>{e.sub}</a> : <bdi>{e.sub}</bdi>}</span>}
              {e.when && <span className={s.when}>
                  <bdi>{e.when}</bdi>
                </span>}
            </p>
          </li>
        ))}
      </ul>
    </>
  )
}

function Contact({ keys, held }) {
  return (
    <>
      <h2 id="contact-title" className={s.title}>
        <button type="button" aria-expanded={held}>
          Contact
        </button>
      </h2>
      <ul className={s.keys}>
        {keys.map((k, i) => {
          const inner = (
            <>
              <Hot />
              {k.name && <b>{k.name}</b>}
              {k.text && k.text !== k.name && <span dir="auto">{k.text}</span>}
            </>
          )
          return (
            <li key={i}>
              {k.href ? (
                <a className={s.key} data-lamp="key" href={k.href}>
                  {inner}
                </a>
              ) : (
                <div className={s.key}>{inner}</div>
              )}
            </li>
          )
        })}
      </ul>
    </>
  )
}

const LABELS = { about: 'About', experience: 'Experience', projects: 'Projects', skills: 'Skills', education: 'Education', contact: 'Contact' }
const HINTS = {
  room: ['Move to light a module.', 'Click to hold it.'],
  tall: ['Drag to light the room.', 'Tap a module to hold it.'],
  file: ['Scroll to walk on.', 'Tap to hold.'],
}
const NONE = new Set()

export default function NeonGrid({ resume, settings }) {
  const m = useMemo(() => model(resume, settings), [resume, settings])
  const root = useRef(null)
  const room = useRef(null)
  const [mode, setMode] = useState('flat') // flat (no scripts, or a very low window), room, tall, file
  const [pin, setPin] = useState(null) // { id, sub }
  const [tag, setTag] = useState(null)
  const [job, setJob] = useState(null)

  const now = useRef(null)
  now.current = { mode, pin }

  const colors = settings?.colors || {}
  const pick = (k, d) => (HEX.test(colors[k] || '') ? colors[k] : d)
  const paint = { room: pick('room', '#060a14'), slab: pick('slab', '#0c1424'), line: pick('line', '#14425a'), light: pick('light', '#22e6ff') }
  const number = (v, d, min, max) => (typeof v === 'number' && v >= min && v <= max ? v : d)
  const drift = number(settings?.drift, 4, 0, 60)
  const tilt = number(settings?.tilt, 3, 0, 6)

  // what a skill or a job under the pointer sets pulsing
  const linked = useMemo(() => {
    if (tag) return new Set(tag.links)
    if (job) return new Set(m.groups.flatMap((g) => g.tags.filter((t) => t.links.includes(job)).map((t) => t.id)))
    return NONE
  }, [tag, job, m])

  useEffect(() => {
    const r = startRoom(root.current, { ids: m.list, rtl: m.rtl, colors: { line: paint.line, light: paint.light }, drift, tilt, onMode: setMode, onRelease: () => setPin(null) })
    room.current = r
    r.hold(now.current.mode, now.current.pin)
    return () => {
      room.current = null
      r.stop()
    }
  }, [m, paint.line, paint.light, drift, tilt])

  useEffect(() => {
    const before = document.body.style.background
    document.body.style.background = paint.room
    return () => {
      document.body.style.background = before
    }
  }, [paint.room])

  // the room measures its modules again whenever React has changed what they hold
  useBrowserLayoutEffect(() => {
    room.current?.hold(mode, pin)
  }, [mode, pin, m])

  const release = useCallback(() => setPin(null), [])

  const onClick = (e) => {
    const r = room.current
    if (mode === 'flat' || !r) return
    const at = (sel) => e.target.closest(sel)
    const el = at('[data-module]')
    if (at('[data-close]')) el.querySelector('[aria-expanded="true"]')?.focus({ preventScroll: true })
    if (!el || at('[data-close]')) return release()
    const id = el.dataset.module
    const held = pin?.id === id
    const link = at('a')
    if (link) {
      // a finger has no hover: the first tap on a dim module only brings it here
      if (held || r.isNear(id)) return
      e.preventDefault()
    }
    if (at('[data-tag]') && held) return
    if (r.walk(id)) return
    let sub = at('[data-sub]')?.dataset.sub || null
    const list = id === 'experience' ? m.jobs : id === 'projects' ? m.panes : null
    const fan = sub === 'more'
    if (list) {
      if (fan) sub = list[id === 'experience' ? JOBS : PANES].id
      if (held && !sub) return
      sub = sub || r.sub() || list[0].id
      if (held && pin.sub === sub) return e.detail === 0 ? release() : undefined
    } else if (held) return e.detail === 0 && at('[aria-expanded]') ? release() : undefined
    setPin({ id, sub, fan })
  }

  const style = { '--room': paint.room, '--slab': paint.slab, '--line': paint.line, '--light': paint.light }
  const body = {
    about: () => <About a={m.about} held={pin?.id === 'about'} />,
    experience: () => (
      <Rack id="experience" title="Experience" list={m.jobs} limit={JOBS} more="earlier" pin={pin} linked={linked} onHover={setJob} className={cx(s.stack, m.jobs.length > 3 && s.many)} style={{ '--n': Math.min(m.jobs.length, JOBS + 1) }} />
    ),
    projects: () => (
      <Rack
        id="projects"
        title="Projects"
        list={m.panes}
        limit={PANES}
        more="more"
        pin={pin}
        linked={linked}
        onHover={setJob}
        className={cx(s.panes, s[`cols${Math.min(m.panes.length === 4 ? 2 : m.panes.length, 3)}`], m.panes.length > 3 && s.twoRows)}
      />
    ),
    skills: () => <Skills groups={m.groups} held={pin?.id === 'skills'} tag={tag} linked={linked} onTag={setTag} />,
    education: () => <Education schools={m.schools} held={pin?.id === 'education'} />,
    contact: () => <Contact keys={m.keys} held={pin?.id === 'contact'} />,
  }

  return (
    <div ref={root} className={cx(s.root, FONTS)} style={style} dir={m.rtl ? 'rtl' : 'ltr'} data-mode={mode} data-held={pin ? '' : undefined}>
      <div className={s.stage} data-stage="">
        <canvas className={s.floor} data-floor="" aria-hidden="true" />
        <main className={s.eye} onClick={onClick}>
          <div className={s.world} data-world="">
            {m.list.map((id, i) => {
              const held = pin?.id === id
              return (
                <section
                  key={id}
                  className={cx(s.module, s[id])}
                  data-module={id}
                  data-hold={held ? '' : undefined}
                  data-fan={held && pin.fan ? '' : undefined}
                  aria-labelledby={`${id}-title`}
                  style={{ '--i': i }}
                >
                  <div className={s.slab} data-lamp="slab">
                    <span className={s.back} aria-hidden="true" />
                    <span className={s.face} aria-hidden="true" />
                    <Hot />
                    {id === 'about' && (
                      <svg className={s.trace} aria-hidden="true">
                        <rect width="100%" height="100%" pathLength="1" />
                      </svg>
                    )}
                    <div className={s.in} data-in="" tabIndex={held && id === 'about' ? 0 : undefined}>
                      {body[id]()}
                    </div>
                    {held && (
                      <button type="button" className={s.close} data-close="" aria-label={`Let go of ${LABELS[id]}`}>
                        <svg viewBox="0 0 20 20" aria-hidden="true">
                          <path d="M4 4l12 12M16 4L4 16" />
                        </svg>
                      </button>
                    )}
                  </div>
                </section>
              )
            })}
          </div>
        </main>
        {HINTS[mode] && (
          <p className={s.hint} dir="ltr">
            {HINTS[mode].map((h) => (
              <span key={h}>{h}</span>
            ))}
          </p>
        )}
      </div>
    </div>
  )
}
