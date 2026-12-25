import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { plainUrl } from '../../lib/format'
import { fonts } from './fonts'
import { createLight } from './light'
import { model, options, rgb } from './model'
import s from './glass.module.css'

const rest = (rtl) => [rtl ? 0.72 : 0.28, 0.5, 0.45] // where a light stands that was fixed before anybody came
const cx = (...c) => c.filter(Boolean).join(' ')

// One pane of the window. Its title and inscription are ordinary text; `leading` is the glass that is shown when there
// is no canvas to paint it (no scripts, no graphics card). Without children the pane is plain glazing.
function Pane({ id, kind, title, level: H = 'h2', fixed, panes, children, className }) {
  const plain = !children
  if (plain)
    return (
      <div className={cx(s.pane, s[kind], s.plain, className)} data-pane={kind} data-id={id} data-plain="" onClick={(e) => panes.press(id, e)} aria-hidden="true">
        <div className={s.leading} />
      </div>
    )
  return (
    <section className={cx(s.pane, s[kind], className)} data-pane={kind} data-id={id} aria-labelledby={`sg-${id}`} aria-describedby={panes.live ? (fixed ? 'sg-out' : 'sg-in') : undefined} tabIndex={0} {...panes.on(id)}>
      <div className={s.leading} aria-hidden="true" />
      {title && (
        <H id={`sg-${id}`} className={s.title} data-panel="">
          <bdi>{title}</bdi>
        </H>
      )}
      {children}
    </section>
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

// years read from left to right in every script
const When = ({ as: As = 'p', children }) =>
  children ? (
    <As className={s.date}>
      <bdi dir="ltr">{children}</bdi>{' '}
    </As>
  ) : null

const Project = ({ p }) => (
  <li>
    <h3 dir="auto">{p.name}</h3>
    <When>{p.when}</When>
    {p.description && <p dir="auto">{p.description}</p>}
    <Points items={p.highlights} />
    {p.keywords.length > 0 && (
      <p className={s.small} dir="auto">
        {p.keywords.join(' · ')}
      </p>
    )}
    {p.url && (
      <p>
        <a href={p.url}>{plainUrl(p.url)}</a>
      </p>
    )}
  </li>
)

// Letters in the longer line when a name is broken in two at its best place.
function halves(name) {
  const breaks = [...name.matchAll(/[\s-]+/g)].map((b) => b.index + b[0].length)
  return Math.min([...name].length, ...breaks.map((i) => Math.max(i, name.length - i)))
}

export default function StainedGlass({ resume, settings }) {
  const set = useMemo(() => options(settings), [settings])
  const m = useMemo(() => model(resume, set.sections), [resume, set])
  const t = set.titles
  const [mode, setMode] = useState('') // '' before the scripts, 'gl' with moving light, 'even' lit without it, 'flat' no canvas
  const [fixed, setFixed] = useState(() => Object.fromEntries(set.lit.flatMap((k) => (k === 'projects' ? [k, 'more'] : k)).map((k) => [k, rest(m.rtl)])))
  const [all, setAll] = useState(false)
  const [said, setSaid] = useState('')
  const now = useRef({ fixed, all })
  const root = useRef(null)
  const win = useRef(null)
  const canvas = useRef(null)
  const floor = useRef(null)
  const light = useRef(null)

  useEffect(() => {
    now.current = { fixed, all }
    light.current?.change()
  }, [fixed, all])

  useEffect(() => {
    const before = document.body.style.background
    document.body.style.background = set.colors.stone
    return () => {
      document.body.style.background = before
    }
  }, [set])

  useEffect(() => {
    const still = window.matchMedia('(prefers-reduced-motion: reduce)')
    let stop = () => {}
    const start = () => {
      stop()
      const el = root.current
      const colors = Object.fromEntries(Object.entries(set.colors).map(([k, v]) => [k, rgb(v)]))
      const l = createLight({
        root: el,
        win: win.current,
        canvas: canvas.current,
        floor: floor.current,
        colors,
        stone: colors.stone,
        seed: m.name,
        even: still.matches,
        dawn: set.dawn,
        rtl: m.rtl,
        isFixed: (id) => now.current.fixed[id] || null,
        all: () => now.current.all,
        onLost: () => {
          stop()
          setMode('flat')
        },
      })
      light.current = l
      if (!l) {
        setMode('flat')
        return
      }
      setMode(still.matches ? 'even' : 'gl')

      let frame = 0
      const again = () => {
        cancelAnimationFrame(frame)
        frame = requestAnimationFrame(() => l.layout())
      }
      const size = new ResizeObserver(again)
      size.observe(el)
      size.observe(win.current)
      window.addEventListener('resize', again)
      // a letterform that arrives late changes how wide a title is
      document.fonts.addEventListener('loadingdone', again)
      const scroll = () => l.scroll()
      window.addEventListener('scroll', scroll, { passive: true })

      let held = false
      const go = (x, y) => {
        held = true
        l.point(x / window.innerWidth, y / window.innerHeight)
      }
      const move = (e) => e.pointerType !== 'touch' && go(e.clientX, e.clientY)
      const finger = (e) => e.touches[0] && go(e.touches[0].clientX, e.touches[0].clientY)
      // let go of, the lamp drifts back to where the eyes are
      const lift = (e) => !e.touches.length && l.point(0.5, 0.42)
      el.addEventListener('pointermove', move)
      el.addEventListener('touchstart', finger, { passive: true })
      el.addEventListener('touchmove', finger, { passive: true })
      el.addEventListener('touchend', lift, { passive: true })
      // a visitor who scrolls before touching the lamp gets it carried along at reading height
      const ride = () => {
        if (!held && window.scrollY < 40) return
        if (!held) l.point(0.5, 0.42)
        window.removeEventListener('scroll', ride)
      }
      window.addEventListener('scroll', ride, { passive: true })

      stop = () => {
        cancelAnimationFrame(frame)
        size.disconnect()
        window.removeEventListener('resize', again)
        document.fonts.removeEventListener('loadingdone', again)
        window.removeEventListener('scroll', scroll)
        window.removeEventListener('scroll', ride)
        el.removeEventListener('pointermove', move)
        el.removeEventListener('touchstart', finger)
        el.removeEventListener('touchmove', finger)
        el.removeEventListener('touchend', lift)
        l.destroy()
        light.current = null
        stop = () => {}
      }
    }
    start()
    still.addEventListener('change', start)
    return () => {
      still.removeEventListener('change', start)
      stop()
    }
  }, [set, m])

  const toggle = useCallback((id, title) => {
    const { fixed: f } = now.current
    const next = { ...f }
    if (next[id]) delete next[id]
    else next[id] = light.current?.spot(id) || rest(false)
    setFixed(next)
    setAll(false)
    setSaid(title ? `${title}: ${next[id] ? 'kept lit' : 'follows the lamp again'}` : '')
  }, [])

  const live = mode === 'gl'
  const names = { about: m.name, experience: t.experience, projects: t.projects, more: t.more, skills: t.skills, education: t.education, contact: t.contact }
  const panes = {
    live,
    // a press on the glass fixes a light behind it; links, and words being selected, are left alone
    press: (id, e) => {
      if (!live || e.target.closest('a, button') || String(window.getSelection()).trim()) return
      toggle(id, names[id])
    },
    on: (id) => ({
      onClick: (e) => panes.press(id, e),
      onKeyDown: (e) => {
        if (!live || e.target !== e.currentTarget || (e.key !== 'Enter' && e.key !== ' ')) return
        e.preventDefault()
        toggle(id, names[id])
      },
      // only a keyboard's focus carries the lamp along: a press already has it there
      onFocus: (e) => e.target.matches(':focus-visible') && light.current?.focus(id),
      onBlur: () => light.current?.focus(null),
    }),
  }
  const p = (id) => ({ id, fixed: Boolean(fixed[id]), panes })

  const [left, right] = m.ruby
  const rows = m.links.length > 4 ? Math.ceil(m.links.length / 2) : m.links.length
  const longest = Math.max(...m.name.split(/[\s-]+/).map((w) => [...w].length))
  const vars = {
    '--stone': set.colors.stone,
    '--pale': set.colors.inscription,
    '--ruby': set.colors.ruby,
    '--cobalt': set.colors.cobalt,
    '--amber': set.colors.amber,
    '--green': set.colors.green,
    '--rows': rows,
    '--two': m.links.length > 4 ? 1 : 0,
    '--longest': Math.max(5, longest),
    '--line': halves(m.name),
  }
  const keepAll = all || Object.keys(names).every((k) => fixed[k])

  return (
    <main ref={root} className={cx(fonts, s.room)} data-mode={mode || undefined} dir={m.rtl ? 'rtl' : 'ltr'} style={vars}>
      <noscript>
        <style dangerouslySetInnerHTML={{ __html: `.${s.room} .${s.leading}{opacity:1!important;animation:none!important}` }} />
      </noscript>
      <canvas ref={canvas} className={s.canvas} aria-hidden="true" />
      <div ref={win} className={cx(s.window, left.length > 0 && !right.length && s.oneRuby, !left.length && s.noRuby)}>
        <Pane {...p('about')} kind="about" className={s.areaAbout}>
          <div className={cx(s.inscription, s.first, !(m.about.notes.length || m.about.links.length) && s.nameOnly, [...m.name].length > 18 && s.longName)} data-panel="" data-fit="fill">
            <h1 id="sg-about" className={s.name} dir="auto">
              {m.name}
            </h1>
            <div className={s.lead}>
              {(m.label || m.where) && (
                <p className={s.role} dir="auto">
                  {m.label}
                  {m.label && m.where && <br />}
                  {m.where}
                </p>
              )}
              {m.about.sentence && (
                <p className={s.sentence} dir="auto">
                  {m.about.sentence}
                </p>
              )}
            </div>
            {(m.about.notes.length > 0 || m.about.links.length > 0) && (
              <div className={s.notes}>
                {m.about.notes.map((n, i) => (
                  <p key={i} dir="auto">
                    {n.label && <b>{n.label}. </b>}
                    {n.text}
                  </p>
                ))}
                {m.about.links.length > 0 && (
                  <p className={s.also}>
                    {m.about.links.map((l, i) => (
                      <a key={i} href={l.url}>
                        {l.label}
                      </a>
                    ))}
                  </p>
                )}
              </div>
            )}
          </div>
        </Pane>

        <Pane {...p('experience')} kind="experience" title={t.experience} className={s.areaWork}>
          {m.jobs.length > 0 && (
            <div className={s.inscription} data-panel="" data-fit="fill">
              <ol className={s.entries}>
                {m.jobs.map((j, i) => (
                  <li key={i}>
                    <When>{j.when}</When>
                    <h3 dir="auto">{j.position || j.name}</h3>
                    {j.position && (
                      <p className={s.at} dir="auto">
                        {j.url ? <a href={j.url}>{j.name}</a> : j.name}
                      </p>
                    )}
                    {j.summary && <p dir="auto">{j.summary}</p>}
                    <Points items={j.highlights} />
                  </li>
                ))}
              </ol>
              {m.earlier.length > 0 && (
                <ol className={s.earlier}>
                  {m.earlier.map((j, i) => (
                    <li key={i} dir="auto">
                      <When as="span">{j.when}</When>
                      {[j.position, j.name].filter(Boolean).join(', ')}
                    </li>
                  ))}
                </ol>
              )}
            </div>
          )}
        </Pane>

        <Pane {...p('projects')} kind="projects" title={t.projects} className={s.areaLeft}>
          {left.length > 0 && (
            <div className={s.inscription} data-panel="" data-fit="fill">
              <ul className={s.entries}>
                {left.map((x, i) => (
                  <Project key={i} p={x} />
                ))}
              </ul>
            </div>
          )}
        </Pane>
        {/* one project needs one pane; none at all leaves two of plain glazing */}
        {(right.length > 0 || !left.length) && (
          <Pane {...p('more')} kind="projects" title={t.more} className={s.areaRight}>
            {right.length > 0 && (
              <div className={s.inscription} data-panel="" data-fit="fill">
                <ul className={s.entries}>
                  {right.map((x, i) => (
                    <Project key={i} p={x} />
                  ))}
                </ul>
              </div>
            )}
          </Pane>
        )}

        <Pane {...p('skills')} kind="skills" title={t.skills} className={s.areaSkills}>
          {m.skills.length > 0 && (
            <>
              {m.how.length > 0 && (
                <div className={cx(s.inscription, s.how)} data-panel="">
                  {m.how.map((x, i) => (
                    <p key={i} dir="auto">
                      {x}
                    </p>
                  ))}
                </div>
              )}
              <ul className={s.pieces} data-fit="fill">
                {m.skills.map((k, i) => (
                  <li key={i} className={s.piece} data-panel="">
                    <h3 dir="auto">{k.name}</h3>
                    {k.keywords.length > 0 && <p dir="auto">{k.keywords.join(', ')}</p>}
                  </li>
                ))}
              </ul>
            </>
          )}
        </Pane>

        <Pane {...p('education')} kind="education" title={t.education} className={s.areaSchool}>
          {m.education.length > 0 && (
            <div className={cx(s.inscription, s.school)} data-panel="" data-fit="fill">
              <ul>
                {m.education.map((e, i) => (
                  <li key={i} dir="auto">
                    <When as="span">{e.when}</When>
                    {e.title && <b>{e.title}</b>}
                    {e.title && ', '}
                    {e.url ? <a href={e.url}>{e.institution}</a> : e.institution}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </Pane>

        {m.links.length > 0 ? (
          <section className={s.round} data-pane="about" data-round="" data-id="contact" aria-labelledby="sg-contact" aria-describedby={live ? (fixed.contact ? 'sg-out' : 'sg-in') : undefined} tabIndex={0} {...panes.on('contact')}>
            <div className={s.leading} aria-hidden="true" />
            <h2 id="sg-contact" className={s.roundTitle}>
              {t.contact}
            </h2>
            <ul className={cx(s.links, m.links.length > 4 && s.two)}>
              {m.links.map((l, i) => (
                <li key={i}>
                  <a href={l.url} title={l.detail}>
                    <span dir="auto">{l.label}</span>
                  </a>
                </li>
              ))}
            </ul>
          </section>
        ) : (
          <div className={cx(s.round, s.rosette)} data-pane="about" data-round="" data-plain="" data-id="contact" onClick={(e) => panes.press('contact', e)} aria-hidden="true">
            <div className={s.leading} />
          </div>
        )}
        <div className={s.sky} data-sky="" aria-hidden="true" onClick={(e) => panes.press('contact', e)}>
          <div className={s.leading} />
        </div>
      </div>

      <div className={s.floor}>
        <div className={s.sill}>
          {live && (
            <>
              <p className={s.hint} dir="auto">
                <span className={s.forMouse}>The pointer is a lamp behind the glass. Click a pane to keep it lit.</span>
                <span className={s.forTouch}>Your finger is a lamp. Tap a pane to keep it lit.</span>
              </p>
              <button
                type="button"
                className={s.switch}
                onClick={() => {
                  if (keepAll) setFixed({})
                  setAll(!keepAll)
                  setSaid(keepAll ? 'The lights are out. The lamp is yours.' : 'Every pane is lit.')
                }}
              >
                {keepAll ? 'Put out the lights' : 'Light every pane'}
              </button>
            </>
          )}
        </div>
        <canvas ref={floor} className={s.flags} aria-hidden="true" />
      </div>
      <p id="sg-in" hidden>
        Press Enter to keep this pane lit.
      </p>
      <p id="sg-out" hidden>
        This pane is kept lit. Press Enter to let it follow the lamp.
      </p>
      <p className={s.said} role="status">
        {said}
      </p>
    </main>
  )
}
