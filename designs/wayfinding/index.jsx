import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Overpass, Overpass_Mono } from 'next/font/google'
import { plainUrl } from '../../lib/format'
import { Arrow, Pictogram } from './Glyphs'
import { build, heading, longestWord, minutes, minutesSpoken, width } from './model'
import s from './wayfinding.module.css'

const sans = Overpass({ subsets: ['latin'], variable: '--font-sign' })
const mono = Overpass_Mono({ subsets: ['latin'], variable: '--font-code' })

const PHONE = '(max-width: 699px)'
const SNAP = 90 // milliseconds for a panel to change
const ZONE_PICTOGRAM = { about: 'figure', experience: 'desk', projects: 'folder', skills: 'tool', education: 'book', contact: 'info' }

const Out = ({ href, children, className }) => (
  <a className={className} href={href} {...(/^https?:/.test(href) ? { target: '_blank', rel: 'noreferrer' } : {})}>
    {children}
  </a>
)

const Code = ({ zone, children }) => (
  <span className={s.code} data-zone={zone.key} data-long={String(children).length > 3 ? String(children).length : undefined} style={{ '--field': zone.key === 'about' ? '#111111' : zone.field, '--ink': zone.key === 'about' ? 'var(--sign)' : zone.ink }}>
    {children}
  </span>
)

function InfoMark() {
  return <Pictogram name="info" />
}

// One line of the sign: a letter or number, a bold line, a lighter one, and an arrow.
function Line({ zone, code, title, second, time, href, gate, arrow, here, set, current, shown, expanded, on }) {
  return (
    <a
      className={s.line}
      href={href}
      data-gate={gate}
      data-here={here || undefined}
      data-shown={shown || undefined}
      aria-current={current ? 'location' : undefined}
      aria-expanded={expanded}
      onPointerEnter={on.enter}
      onClick={on.click}
    >
      {code ? (
        <Code zone={zone}>{code}</Code>
      ) : (
        <span className={s.code} data-info="">
          <InfoMark />
        </span>
      )}
      <span className={s.words}>
        <b dir="auto">{title}</b>
        {second && <span dir="auto">{second}</span>}
      </span>
      <span className={s.point}>
        <Arrow to={arrow} here={here} set={set} />
        {time && (
          <span className={s.time} dir="ltr">
            <span aria-hidden="true">{minutes(time)}</span>
            <span className={s.sr}>{`, ${minutesSpoken(time)}`}</span>
          </span>
        )}
      </span>
      <span className={s.sr}>{here ? ', you are here' : arrow > 0 && arrow < 225 ? ', ahead' : ', back'}</span>
    </a>
  )
}

// The three big marks of a gate: where this is, what it is, and the way to the next one.
function Marks({ gate, zone, next }) {
  return (
    <div className={s.marks}>
      <span className={s.big} data-size={gate.code.length || 1} aria-hidden="true">
        {gate.code || <InfoMark />}
      </span>
      {gate.code && <Pictogram name={ZONE_PICTOGRAM[zone.key]} className={s.picture} />}
      {next && (
        <a className={s.onward} href={`#${next.id}`}>
          <Arrow to={heading(next.index - gate.index)} set={0} />
          <span className={s.onwardText}>
            <span className={s.sr}>{next.index > gate.index ? 'Next, ahead: ' : 'Back to the start: '}</span>
            <b className={s.onwardCode}>{next.code || 'i'}</b>
            <span className={s.sr}>{` ${next.title}`}</span>
          </span>
        </a>
      )}
    </div>
  )
}

function Signs({ gate, zoneOf }) {
  if (!gate.signs) return null
  return (
    <ul className={s.signs}>
      {gate.signs.map((x) => (
        <li key={x.to}>
          <a href={`#${x.href}`} className={s.sign2}>
            <Arrow to={heading(x.to - gate.index)} />
            <Code zone={zoneOf(x.to)}>{x.code}</Code>
            <span className={s.words}>
              <b dir="auto">{x.title}</b>
              <span>{x.note}</span>
            </span>
            <span className={s.sr}>{x.to > gate.index ? ', ahead' : ', back'}</span>
          </a>
        </li>
      ))}
    </ul>
  )
}

// `large` is for the zones whose own name is the headline of their one gate
const Meta = ({ gate, zone, large }) => (
  <p className={s.meta} data-large={large || undefined}>
    <b dir="auto">{zone.title}</b>
    {gate.of > 1 && <span dir="ltr">{`${gate.nth} of ${gate.of}`}</span>}
    <span dir="ltr">
      <span aria-hidden="true">{minutes(gate.read)}</span>
      <span className={s.sr}>{minutesSpoken(gate.read)}</span>
    </span>
  </p>
)

function About({ gate, zone }) {
  const facts = [gate.label, gate.where].filter(Boolean)
  return (
    <div className={s.text}>
      <h1 className={s.name} style={{ '--w': width(gate.title) }} dir="auto">
        {gate.title}
      </h1>
      {gate.sentence && (
        <p className={s.sentence} data-long={gate.sentence.length > 150 || undefined} dir="auto">
          {gate.sentence}
        </p>
      )}
      {(facts.length > 0 || gate.rest.length > 0) && (
        <div className={s.row}>
          {facts.length > 0 && (
            <p className={s.facts} data-wide={gate.rest.length === 0 || undefined}>
              {facts.map((f, i) => (
                <span key={i} dir="auto">
                  {f}
                </span>
              ))}
            </p>
          )}
          {gate.rest.length > 0 && (
            <div className={s.prose}>
              {gate.rest.map((p, i) => (
                <p key={i} dir="auto">
                  {p}
                </p>
              ))}
            </div>
          )}
        </div>
      )}
      {gate.notes.map(([title, text]) => (
        <div key={title} className={s.row}>
          <h2 className={s.facts}>{title}</h2>
          <div className={s.prose}>
            {text.split(/\n\s*\n/).map((p, i) => (
              <p key={i} dir="auto">
                {p}
              </p>
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}

function Item({ gate, zone, zoneOf }) {
  const bare = !gate.plates.length && !gate.signs && !gate.url
  return (
    <div className={s.text} data-bare={bare || undefined}>
      <Meta gate={gate} zone={zone} />
      <h3 className={s.title} data-long={gate.title.length > 34 || undefined} style={{ '--w': longestWord(gate.title) }} dir="auto">
        {gate.title}
      </h3>
      {gate.second && (
        <p className={s.second} dir="auto">
          {gate.second}
        </p>
      )}
      {gate.when && (
        <p className={s.when}>
          <bdi dir="ltr">{gate.when}</bdi>
        </p>
      )}
      {!bare && (
        <div className={s.plates}>
          {gate.plates.length > 0 && (
            <ul>
              {gate.plates.map((p, i) => (
                <li key={i} className={s.plate} dir="auto">
                  {p}
                </li>
              ))}
            </ul>
          )}
          {gate.url && (
            <Out href={gate.url} className={s.away}>
              <span dir="ltr">{plainUrl(gate.url)}</span>
              <Arrow to={45} />
            </Out>
          )}
          <Signs gate={gate} zoneOf={zoneOf} />
        </div>
      )}
    </div>
  )
}

const Skills = ({ gate, zone }) => (
  <div className={s.text}>
    <Meta gate={gate} zone={zone} large />
    <ul className={s.groups}>
      {gate.groups.map((g, i) => (
        <li key={i}>
          <span className={s.tile}>
            <Pictogram name={g.pictogram} />
          </span>
          <div className={s.group}>
            <h3 dir="auto" style={{ '--w': longestWord(g.name) }}>
              {g.name}
            </h3>
            {g.keywords.length > 0 && <p dir="auto">{g.keywords.join(', ')}</p>}
          </div>
        </li>
      ))}
    </ul>
  </div>
)

const Contact = ({ gate, zone }) => (
  <div className={s.text}>
    <Meta gate={gate} zone={zone} large />
    <ul className={s.ways}>
      {gate.contact.map((c, i) => (
        <li key={i}>
          <Out href={c.href}>
            <Pictogram name={c.kind} />
            <span className={s.words}>
              <span dir="auto">{c.name}</span>
              <b dir="ltr" data-long={c.text.length > 26 || undefined}>
                {c.text}
              </b>
            </span>
            <Arrow to={45} />
          </Out>
        </li>
      ))}
    </ul>
  </div>
)

export default function Wayfinding({ resume, settings }) {
  const m = useMemo(() => {
    const model = build(resume, settings)
    // signs in a gate need the address of the gate they point at
    for (const g of model.gates) if (g.signs) g.signs = g.signs.map((x) => ({ ...x, href: model.gates[x.to].id }))
    return model
  }, [resume, settings])
  const { gates, zones, lines } = m
  const last = gates.length - 1

  const [pinned, setPinned] = useState(0)
  const [preview, setPreview] = useState(null) // { gate, by: 'mouse' | 'key' }
  const [open, setOpen] = useState(null) // the line whose gates are listed in the second column
  const [menu, setMenu] = useState(false) // the sign on a phone

  const root = useRef(null)
  const main = useRef(null)
  const bar = useRef(null)
  const looking = useRef(null) // the same as preview, for handlers that run before the next render
  const stay = useRef(0) // where the page stood before the preview
  const point = useRef({ x: 0, y: 0 })
  const timer = useRef(0)
  const touch = useRef(null)
  const sliding = useRef(null)

  const zoneOf = useCallback((i) => zones.find((z) => z.key === gates[i].zone), [zones, gates])
  const panel = useCallback((i) => document.getElementById(gates[i].id), [gates])

  // where a gate begins on the page, whatever slide it is in the middle of
  const topOf = useCallback((i) => main.current.getBoundingClientRect().top + panel(i).offsetTop, [panel])
  // the gate that fills most of the screen
  const standing = useCallback(() => {
    const line = window.innerHeight * 0.45
    return gates.reduce((at, g, i) => (topOf(i) <= line ? i : at), 0)
  }, [gates, topOf])

  // The panel slides in over the flat colour of the one it replaces, in three steps.
  const slide = useCallback(
    (from, to, sideways) => {
      const el = panel(to)
      if (from === to || !el?.animate || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
      main.current.style.background = getComputedStyle(panel(from)).backgroundColor
      const way = to > from ? 1 : -1
      const start = sideways ? `translateX(${way * (m.rtl ? -100 : 100)}%)` : `translateY(${way * 100}vh)`
      sliding.current = el.animate([{ transform: start, zIndex: 1 }, { transform: 'none', zIndex: 1 }], { duration: SNAP, easing: 'steps(3, start)' })
    },
    [panel, m.rtl]
  )
  const jump = useCallback(
    (i, sideways) => {
      const from = standing()
      const gap = parseFloat(getComputedStyle(panel(i)).scrollMarginTop) || 0
      window.scrollTo({ top: topOf(i) + window.scrollY - gap, behavior: 'instant' })
      slide(from, i, sideways)
    },
    [panel, slide, standing, topOf]
  )

  const look = useCallback((next) => {
    looking.current = next
    setPreview(next)
  }, [])
  const show = (i, by) => {
    if (looking.current?.gate === i) return
    if (!looking.current) stay.current = window.scrollY
    look({ gate: i, by })
    jump(i)
  }
  const goBack = useCallback(() => {
    if (!looking.current) return
    const from = standing()
    window.scrollTo({ top: stay.current, behavior: 'instant' })
    look(null)
    slide(from, standing())
  }, [look, slide, standing])
  const pin = (i) => {
    clearTimeout(timer.current)
    look(null)
    setPinned(i)
    setMenu(false)
  }

  useEffect(() => {
    const before = document.body.style.background
    document.body.style.background = m.sign
    return () => {
      document.body.style.background = before
    }
  }, [m.sign])

  // Scrolling is walking: the arrows follow, unless a preview has only borrowed the page.
  useEffect(() => {
    let frame = 0
    const read = () => {
      frame = 0
      if (!looking.current) setPinned(standing())
    }
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(read)
    }
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => {
      cancelAnimationFrame(frame)
      clearTimeout(timer.current)
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
    }
  }, [standing])

  useEffect(() => {
    const onKey = (e) => {
      if (e.key !== 'Escape') return
      if (menu) {
        setMenu(false)
        bar.current?.focus()
      }
      goBack()
      setOpen(null)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [menu, goBack])

  // ---- the sign under a pointer ----
  const enter = (line, i, isLine) => (e) => {
    if (e.pointerType !== 'mouse') return
    clearTimeout(timer.current)
    const go = () => {
      setOpen(line.id)
      show(i, 'mouse')
    }
    // On the way across to the second column the pointer may cut a corner of the next line: give it a moment.
    const dx = (e.clientX - point.current.x) * (m.rtl ? -1 : 1)
    const crossing = isLine && open && open !== line.id && dx > 0 && dx > Math.abs(e.clientY - point.current.y) * 0.6
    if (crossing) timer.current = setTimeout(go, 140)
    else go()
  }
  const leaveSign = (e) => {
    if (e.pointerType !== 'mouse') return
    clearTimeout(timer.current)
    if (looking.current?.by !== 'key') {
      goBack()
      setOpen(null)
    }
  }
  const click = (line, i) => (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
    // The link itself does the travelling, so Back works. It must find the panel at rest, or it lands beside it:
    // a slide still running is dropped, and a tap, which has had no preview, gets its slide a moment later.
    sliding.current?.cancel()
    const from = standing()
    if (looking.current) window.scrollTo({ top: stay.current, behavior: 'instant' }) // what Back should return to
    else requestAnimationFrame(() => slide(from, i))
    pin(i)
    setOpen(line.id)
  }
  // turning the wheel over the sign walks on from the gate in view
  const wheel = (e) => {
    const list = e.target.closest(`.${s.column}`)
    if (looking.current && !(list && list.scrollHeight > list.clientHeight)) pin(looking.current.gate)
  }

  // ---- the sign under a keyboard ----
  const focus = (e) => {
    const i = Number(e.target.dataset?.gate)
    if (Number.isNaN(i) || !e.target.matches(':focus-visible') || window.matchMedia(PHONE).matches) return
    setOpen(e.target.closest('li[data-line]').dataset.line)
    show(i, 'key')
  }
  const blur = (e) => {
    if (e.currentTarget.contains(e.relatedTarget)) return
    if (looking.current?.by === 'key') {
      // tabbing on into the page: the browser has already gone to the right place
      if (main.current.contains(e.relatedTarget)) look(null)
      else goBack()
      setOpen(null)
    } else if (!looking.current && main.current.contains(e.relatedTarget) && e.relatedTarget.matches(':focus-visible')) setOpen(null)
  }

  // ---- a sideways swipe goes one gate on ----
  const touchStart = (e) => {
    const t = e.touches[0]
    touch.current = e.touches.length === 1 ? { x: t.clientX, y: t.clientY } : null
  }
  const touchEnd = (e) => {
    const from = touch.current
    touch.current = null
    if (!from) return
    const t = e.changedTouches[0]
    const dx = t.clientX - from.x
    if (Math.abs(dx) < 60 || Math.abs(dx) < Math.abs(t.clientY - from.y) * 1.8) return
    const now = standing()
    const to = Math.min(last, Math.max(0, now + (dx < 0 !== m.rtl ? 1 : -1)))
    if (to === now) return
    jump(to, true)
    pin(to)
  }

  const pinnedLine = lines.findIndex((l) => l.gates.some((g) => g.index === pinned))
  const here = gates[pinned]
  const now = lines[pinnedLine]
  const shownGate = preview && gates[preview.gate]
  const label = (g) => g.code || 'i'
  const gapless = { '--count': lines.length }

  return (
    <div ref={root} className={`${s.wayfinding} ${sans.variable} ${mono.variable}`} dir={m.rtl ? 'rtl' : 'ltr'} style={{ '--sign': m.sign }}>
      {/* without scripts the sign on a phone cannot drop open, so it stands open at the top of the page */}
      <noscript>
        <style>{`
          .${s.lines} > li:hover > .${s.column}, .${s.lines} > li:focus-within > .${s.column}{display:block}
          @media (max-width: 999px){ .${s.line}[data-gate] ~ .${s.column}{display:block} }
          @media (max-width: 699px){
            .${s.board}{position:static;height:auto}
            .${s.bar}{display:none}
            .${s.sheet}{display:block;position:static;max-height:none}
            .${s.line}[data-gate] ~ .${s.column}{display:flex}
            .${s.gate}{scroll-margin-top:0}
          }
        `}</style>
      </noscript>

      <nav className={s.board} aria-label="Gates" data-menu={menu || undefined}>
        <button ref={bar} type="button" className={s.bar} aria-expanded={menu} aria-controls="directions" onClick={() => setMenu(!menu)}>
          {here.code ? (
            <Code zone={zoneOf(pinned)}>{here.code}</Code>
          ) : (
            <span className={s.code} data-info="">
              <InfoMark />
            </span>
          )}
          <span className={s.sr}>You are at </span>
          <b>{now.title}</b>
          <span className={s.barWord}>{menu ? 'Close' : 'Directions'}</span>
          <Arrow to={menu ? 0 : 180} />
        </button>
        <div id="directions" className={s.sheet} onPointerMove={(e) => (point.current = { x: e.clientX, y: e.clientY })}>
          <ul className={s.lines} style={gapless} onPointerLeave={leaveSign} onWheel={wheel} onFocus={focus} onBlur={blur}>
            {lines.map((line, n) => {
              const first = line.gates[0]
              const many = line.gates.length > 1
              const inside = n === pinnedLine
              return (
                <li key={line.id} data-line={line.id} data-open={open === line.id || undefined} data-inside={inside || undefined}>
                  <Line
                    zone={line.zone}
                    code={line.code}
                    title={line.title}
                    second={line.second}
                    href={`#${first.id}`}
                    gate={first.index}
                    arrow={inside ? 90 : heading(n - pinnedLine)}
                    here={inside}
                    current={inside && !many}
                    set={n}
                    shown={line.gates.some((g) => g === shownGate)}
                    on={{ enter: enter(line, first.index, true), click: click(line, first.index) }}
                  />
                  {many && (
                    <ul className={s.column} aria-label={`${line.title} gates`}>
                      {line.gates.map((g) => (
                        <li key={g.id}>
                          <Line
                            zone={line.zone}
                            code={g.code}
                            title={g.title}
                            second={g.zone === 'projects' ? g.when || g.second : g.second || g.when}
                            time={g.read}
                            href={`#${g.id}`}
                            gate={g.index}
                            arrow={g.index === pinned ? 90 : heading(g.index - pinned)}
                            here={g.index === pinned}
                            current={g.index === pinned}
                            shown={g === shownGate}
                            on={{ enter: enter(line, g.index), click: click(line, g.index) }}
                          />
                        </li>
                      ))}
                    </ul>
                  )}
                </li>
              )
            })}
          </ul>
          <p className={s.hint} aria-hidden="true" dir="ltr">
            <span data-for="mouse">Point at a line to look. Click to stay.</span>
            <span data-for="touch">Tap a line to go there.</span>
          </p>
        </div>
      </nav>

      <main ref={main} className={s.main} onTouchStart={touchStart} onTouchEnd={touchEnd} onPointerDown={() => setOpen(null)}>
        {zones.map((zone) => {
          const alone = zone.gates.length === 1
          return (
            <section key={zone.key} aria-label={zone.title}>
              {zone.key !== 'about' && <h2 className={s.sr}>{zone.title}</h2>}
              {zone.gates.map((gate) => (
                <article
                  key={gate.id}
                  id={gate.id}
                  className={s.gate}
                  data-zone={zone.key}
                  tabIndex={-1}
                  aria-label={gate.code ? `Gate ${gate.code}` : 'Information point'}
                  data-alone={alone || undefined}
                  style={{ '--field': zone.field, '--ink': zone.ink }}
                >
                  <Marks gate={gate} zone={zone} next={last > 0 ? gates[gate.index === last ? 0 : gate.index + 1] : null} />
                  {zone.key === 'about' && <About gate={gate} zone={zone} />}
                  {zone.key === 'skills' && <Skills gate={gate} zone={zone} />}
                  {zone.key === 'contact' && <Contact gate={gate} zone={zone} />}
                  {['experience', 'projects', 'education'].includes(zone.key) && <Item gate={gate} zone={zone} zoneOf={zoneOf} />}
                </article>
              ))}
            </section>
          )
        })}
      </main>

      {shownGate && preview.gate !== pinned && (
        <p className={s.note} aria-hidden="true">
          {preview.by === 'key' ? 'Press Enter to stay at ' : 'Click to stay at '}
          <b>{label(shownGate)}</b>
        </p>
      )}
    </div>
  )
}
