import { Fragment, memo, useEffect, useMemo, useRef, useState } from 'react'
import { Bricolage_Grotesque, Source_Serif_4 } from 'next/font/google'
import Card from './Card'
import Plain from './Plain'
import { CapArt, HOLES, OpenCell, Pressed, Sealed, Shapes } from './Wax'
import { plan } from './layout'
import { buildModel, LIMIT, widthOf } from './model'
import s from './honeycomb.module.css'

const label = Bricolage_Grotesque({ subsets: ['latin', 'latin-ext'], variable: '--font-comb-label' })
const text = Source_Serif_4({ subsets: ['latin'], adjustFontFallback: false, variable: '--font-comb-text' })

const HEX = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i
const COLORS = ['wall', 'wax', 'warm', 'honey', 'amber', 'cap']
const KINDS = ['wide', 'middle', 'narrow'] // desktop, tablet, phone: the same names as in layout.js and the style sheet
const RING = 18

const hash = (id) => Array.from(id).reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 7)

// Unbuilt comb: a thin outline that repeats. One tile is one cell wide and two rows high.
const outline = (color) => {
  const d = 'M0 28.868L50 0L100 28.868V86.603L50 115.470L0 86.603ZM50 115.470V173.205'
  return `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 173.205' width='100' height='173.205'><path d='${d}' fill='none' stroke='${color}' stroke-width='1.500'/></svg>`)}")`
}

function useKind() {
  const [kind, setKind] = useState('wide')
  useEffect(() => {
    const wide = window.matchMedia('(min-width: 1100px)')
    const middle = window.matchMedia('(min-width: 700px)')
    const read = () => setKind(wide.matches ? 'wide' : middle.matches ? 'middle' : 'narrow')
    read()
    wide.addEventListener('change', read)
    middle.addEventListener('change', read)
    return () => {
      wide.removeEventListener('change', read)
      middle.removeEventListener('change', read)
    }
  }, [])
  return kind
}

const Lines = ({ lines }) =>
  lines.map((t, i) => (
    <span key={i} className={s.line}>
      {t}
    </span>
  ))

// A cell that opens. `warm` is 0, 1 (it lies beside the one being read) or 2 (it belongs to it).
const Cell = memo(function Cell({ c, at, warm, read, lid, open, tab, side, sheet, hive }) {
  return (
    <li
      className={s.cell}
      style={{ ...at, ...(lid >= 0 && { '--turn': lid }) }}
      data-cell={c.id}
      data-open={open || undefined}
      data-read={read || undefined}
      data-warm={warm || undefined}
      data-lid={lid >= 0 || undefined}
      onPointerEnter={(e) => e.pointerType === 'mouse' && hive.current.enter(c.id)}
      onPointerLeave={(e) => e.pointerType === 'mouse' && hive.current.leave(c.id)}
      onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && hive.current.blur(c.id)}
    >
      <button
        type="button"
        className={s.hit}
        data-hop={c.section}
        tabIndex={tab ? 0 : -1}
        aria-expanded={open}
        aria-controls={open ? `card-${c.id}` : undefined}
        aria-label={[c.title, c.under, c.when].filter(Boolean).join(', ')}
        onFocus={(e) => hive.current.focus(c, e.currentTarget.matches(':focus-visible'))}
        onClick={() => hive.current.press(c.id)}
      >
        <span className={s.label} dir="auto">
          <Lines lines={c.lines} />
          {c.sub && <small dir="ltr">{c.sub}</small>}
        </span>
      </button>
      <OpenCell hole={hash(c.id) % HOLES} project={c.section === 'projects'} />
      {open && <Card c={c} id={`card-${c.id}`} side={side} sheet={sheet} onClose={() => hive.current.close(true)} onGo={(id) => hive.current.go(id)} />}
    </li>
  )
})

// The last cell of a long section. It holds no item: touching it builds another ring.
const More = ({ c, at, tab, hive, onBuild }) => (
  <li className={`${s.cell} ${s.more}`} style={at} data-cell={c.id}>
    <button type="button" className={s.hit} data-hop={c.section} tabIndex={tab ? 0 : -1} onFocus={() => hive.current.focus(c, false)} onClick={onBuild}>
      <span className={s.label}>
        <span className={s.line}>{c.more} more</span>
        <small>build a ring</small>
      </span>
    </button>
    <Pressed />
  </li>
)

const Caption = ({ as: Tag = 'h2', id, at, children, project }) => {
  const longest = Math.max(...children.split(/[\s-]+/).map(widthOf))
  const size = longest > 13 ? 'small' : longest > 10 || widthOf(children) > 16 ? 'medium' : undefined
  return (
    <Tag id={id} className={s.caption} style={at} data-size={size}>
      <span dir="auto">{children}</span>
      <Pressed project={project} />
    </Tag>
  )
}

export default function Honeycomb({ resume, settings }) {
  const m = useMemo(() => buildModel(resume, settings), [resume, settings])
  const [rings, setRings] = useState({})
  const [open, setOpen] = useState(null) // { id, pinned }
  const [read, setRead] = useState([])
  const [capped, setCapped] = useState([])
  const [tabs, setTabs] = useState({})
  const [thin, setThin] = useState({ over: false, held: false })
  const kind = useKind()
  const rootRef = useRef(null)
  const timer = useRef(0)
  const arrive = useRef(null)

  // what is on the comb now: a long section shows its first ring or two and a cell that builds the next
  const shown = useMemo(() => {
    const cut = (list, section, limit) => {
      const n = limit + (rings[section] || 0) * RING
      return list.length > n ? [...list.slice(0, n), { id: `${section}-more`, section, more: list.length - n }] : list
    }
    return {
      about: m.notes,
      experience: cut(m.jobs, 'experience', LIMIT.experience),
      projects: cut(m.projects, 'projects', LIMIT.projects),
      education: cut(m.schools, 'education', LIMIT.education),
      skills: m.skillGroups.map((g) => ({ ...g, items: cut(g.items, g.id, LIMIT.skills) })),
      contact: m.links,
    }
  }, [m, rings])
  const plans = useMemo(() => Object.fromEntries(KINDS.map((k) => [k, plan(m, shown, k)])), [m, shown])

  // one place for each of the three layouts; the style sheet picks one by the width of the window
  const at = useMemo(() => {
    const out = {}
    const add = (id, get) => {
      const style = {}
      for (const k of KINDS) {
        const p = plans[k]
        const v = get(p)
        if (!v) continue
        style[`--${k}-x`] = v[0] / 2
        style[`--${k}-y`] = v[1] - p.first
        if (v.length > 2) style[`--${k}-turn`] = `${v[2]}deg`
        if (v.length > 2) style[`--${k}-size`] = 1
      }
      out[id] = style
    }
    for (const id of Object.keys(plans.wide.sites)) add(id, (p) => p.sites[id])
    for (const p of shown.projects) if (KINDS.some((k) => plans[k].walls[p.id])) add(`wall-${p.id}`, (q) => q.walls[p.id])
    add('cap', (p) => [p.cols, p.cap.mid])
    return out
  }, [plans, shown])

  const openable = useMemo(() => [...m.notes, ...m.jobs, ...m.projects, ...m.schools], [m])
  const byId = useMemo(() => new Map(openable.map((c) => [c.id, c])), [openable])
  const active = open && byId.get(open.id)
  const near = active ? plans[kind].around[active.id] || [] : []
  const kin = active?.kin?.map((k) => k.id) || []
  const warmth = (id) => (kin.includes(id) ? 2 : near.includes(id) ? 1 : 0)

  const lastSpot = useRef(null)
  if (active) lastSpot.current = active.id

  const show = (id, pinned) => {
    clearTimeout(timer.current)
    setOpen({ id, pinned })
    setRead((list) => (list.includes(id) ? list : [...list, id]))
  }
  const button = (id) => rootRef.current?.querySelector(`[data-cell="${id}"] > [data-hop]`)
  const hive = useRef(null)
  hive.current = {
    enter(id) {
      if (open?.pinned) return
      clearTimeout(timer.current)
      if (open?.id !== id) timer.current = setTimeout(() => show(id, false), 110)
    },
    leave() {
      clearTimeout(timer.current)
      if (open && !open.pinned) timer.current = setTimeout(() => setOpen(null), 180)
    },
    focus(c, byKeyboard) {
      setTabs((t) => (t[c.section] === c.id ? t : { ...t, [c.section]: c.id }))
      if (byKeyboard && open?.id !== c.id) show(c.id, false)
    },
    blur(id) {
      if (open?.id === id && !open.pinned) setOpen(null)
    },
    press(id) {
      if (open?.id === id && open.pinned) setOpen(null)
      else show(id, true)
    },
    close(back) {
      clearTimeout(timer.current)
      if (open && back) button(open.id)?.focus({ preventScroll: true })
      setOpen(null)
    },
    // from a job to its project and back
    go(id) {
      const hidden = byId.get(id)
      if (!button(id) && hidden) {
        const list = hidden.section === 'projects' ? m.projects : m.jobs
        const n = list.findIndex((c) => c.id === id)
        setRings((r) => ({ ...r, [hidden.section]: Math.ceil((n + 1 - LIMIT[hidden.section]) / RING) }))
      }
      arrive.current = id
      show(id, true)
    },
  }

  // after a jump, or when a new ring is built, the focus goes to the cell in question
  useEffect(() => {
    if (!arrive.current) return
    const target = button(arrive.current)
    arrive.current = null
    if (!target) return
    target.focus({ preventScroll: true })
    const box = target.getBoundingClientRect()
    if (box.top < 0 || box.bottom > window.innerHeight) {
      const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      target.scrollIntoView({ block: 'center', behavior: still ? 'auto' : 'smooth' })
    }
  })

  // Capping. Once every cell of a cluster has been read and the last one is let go, a lid grows over them all.
  useEffect(() => {
    for (const k of ['about', 'experience', 'projects', 'education']) {
      const all = openable.filter((c) => c.section === k)
      if (!all.length || capped.includes(k) || active?.section === k) continue
      if (all.every((c) => read.includes(c.id))) setCapped((list) => (list.includes(k) ? list : [...list, k]))
    }
  }, [read, active, capped, openable])
  const lidOf = (c) => (capped.includes(c.section) ? read.filter((id) => byId.get(id)?.section === c.section).indexOf(c.id) : -1)

  useEffect(() => {
    const onKey = (e) => {
      if (e.key !== 'Escape') return
      hive.current.close(rootRef.current?.contains(document.activeElement) && document.activeElement !== document.body)
      setThin({ over: false, held: false })
    }
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('keydown', onKey)
      clearTimeout(timer.current)
    }
  }, [])

  const wall = HEX.test(settings?.colors?.wall || '') ? settings.colors.wall : '#2a1c0f'
  useEffect(() => {
    const before = document.body.style.background
    document.body.style.background = wall
    return () => {
      document.body.style.background = before
    }
  }, [wall])

  // Arrow keys go to the nearest cell in that direction, whichever cluster it is in.
  const onArrow = (e) => {
    const dir = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowDown: [0, 1], ArrowUp: [0, -1] }[e.key]
    if (!dir || !e.target.matches?.('[data-hop]')) return
    e.preventDefault()
    const middle = (el) => {
      const b = el.getBoundingClientRect()
      return [b.left + b.width / 2, b.top + b.height / 2]
    }
    const [x, y] = middle(e.target)
    let best = null
    let low = Infinity
    for (const el of rootRef.current.querySelectorAll('[data-hop]')) {
      const [a, b] = middle(el)
      const along = (a - x) * dir[0] + (b - y) * dir[1]
      const across = Math.abs((a - x) * dir[1]) + Math.abs((b - y) * dir[0])
      if (el === e.target || along < 8) continue
      const cost = along + across * 2.2
      if (cost < low) [best, low] = [el, cost]
    }
    best?.focus()
  }

  const style = { '--outline': outline(HEX.test(settings?.colors?.wax || '') ? settings.colors.wax : '#f0d9a0') }
  for (const k of COLORS) if (HEX.test(settings?.colors?.[k] || '')) style[`--${k}`] = settings.colors[k]
  const size = {}
  for (const k of KINDS) {
    size[`--${k}-rows`] = plans[k].rows
    size[`--${k}-odd`] = plans[k].first % 2
    size[`--${k}-name`] = Number(plans[k].cap.size.toFixed(3))
    size[`--${k}-cap`] = plans[k].cap.rows
  }

  const firstOf = (list) => list[0]?.id
  const middleOf = (list) => {
    const xs = list.map((c) => plans[kind].sites[c.id]?.[0]).filter((x) => x !== undefined)
    return xs.reduce((n, x) => n + x, 0) / (xs.length || 1)
  }
  // Cards open away from the cluster they belong to; level with its middle, in the direction of reading.
  const work = [...shown.experience, ...shown.projects]
  const sideOf = (c, list) => {
    const d = (plans[kind].sites[c.id]?.[0] ?? 0) - middleOf(list)
    return Math.abs(d) < 0.4 ? (m.rtl ? 'left' : 'right') : d < 0 ? 'left' : 'right'
  }

  const build = (section, next) => {
    setRings((r) => ({ ...r, [section]: (r[section] || 0) + 1 }))
    arrive.current = next || null
  }

  const cells = (list, whole, around = list) => {
    const here = list.some((c) => c.id === tabs[list[0]?.section]) ? tabs[list[0].section] : firstOf(list)
    return list.map((c) =>
      c.more ? (
        <More key={c.id} c={c} at={at[c.id]} tab={here === c.id} hive={hive} onBuild={() => build(c.section, whole[list.length - 1]?.id)} />
      ) : (
        <Cell key={c.id} c={c} at={at[c.id]} warm={warmth(c.id)} read={read.includes(c.id)} lid={lidOf(c)} open={open?.id === c.id} tab={here === c.id} side={sideOf(c, around)} sheet={kind === 'narrow'} hive={hive} />
      )
    )
  }
  const section = (k, list, whole, around) =>
    list.length > 0 && (
      <section aria-labelledby={`comb-${k}`}>
        <Caption id={`comb-${k}`} at={at[`caption-${k}`]} project={k === 'projects'}>
          {m.captions[k]}
        </Caption>
        <ul>{cells(list, whole, around)}</ul>
      </section>
    )

  const beneath = m.rest.length > 0
  const lifted = beneath && (thin.over || thin.held)

  return (
    <div ref={rootRef} className={`${s.root} ${label.variable} ${text.variable}`} style={style} data-sheet={(active && kind === 'narrow') || undefined} dir={m.rtl ? 'rtl' : undefined}>
      <noscript>
        <style dangerouslySetInnerHTML={{ __html: `.${s.comb}{display:none!important}` }} />
        <Plain m={m} />
      </noscript>
      <Shapes />
      <main className={s.comb} onClick={(e) => open && !e.target.closest('[data-cell]') && setOpen(null)} onKeyDown={onArrow}>
        <div className={s.field} style={size} dir="ltr">
          <div className={s.unbuilt} aria-hidden="true" />
          <div className={s.glow} style={at[lastSpot.current] || at.cap} data-on={active ? '' : undefined} aria-hidden="true" />

          <header
            className={s.cap}
            style={at.cap}
            data-thin={lifted || undefined}
            onPointerEnter={(e) => beneath && e.pointerType === 'mouse' && setThin((t) => ({ ...t, over: true }))}
            onPointerLeave={(e) => e.pointerType === 'mouse' && setThin((t) => ({ ...t, over: false }))}
            onClick={(e) => beneath && !e.target.closest('button') && window.matchMedia('(hover: none)').matches && setThin((t) => ({ over: false, held: !t.held }))}
          >
            {KINDS.map((k) => (
              <CapArt key={k} className={s[k]} sites={plans[k].cap.sites.map(([x, r]) => [m.rtl ? -x : x, r])} rows={plans[k].cap.rows} />
            ))}
            <div className={s.capText} dir={m.rtl ? 'rtl' : undefined}>
              <h1 dir="auto">{m.name}</h1>
              <div className={s.turns}>
                <div className={s.front} aria-hidden={lifted || undefined}>
                  {m.role && <p className={s.role}>{m.role}</p>}
                  {m.where && <p className={s.where}>{m.where}</p>}
                  {m.line && <p className={s.say}>{m.line}</p>}
                  {openable.length > 0 && (
                    <p className={s.hint}>
                      <span className={s.byHover}>Rest on a cell to read it. </span>
                      <span className={s.byTouch}>Tap a cell to read it. </span>
                      Honey marks what you have read.
                    </p>
                  )}
                </div>
                {beneath && (
                  <div className={s.beneath} inert={!lifted}>
                    {m.rest.map((t, i) => (
                      <p key={i}>{t}</p>
                    ))}
                  </div>
                )}
              </div>
              {beneath && (
                <button
                  type="button"
                  className={s.lift}
                  aria-expanded={lifted}
                  onFocus={(e) => e.currentTarget.matches(':focus-visible') && setThin((t) => ({ ...t, over: true }))}
                  onBlur={() => setThin((t) => ({ ...t, over: false }))}
                  onClick={() => setThin((t) => ({ over: false, held: !t.held }))}
                >
                  {thin.held ? 'Seal the cap again' : lifted ? 'Keep the cap thin' : 'Look under the cap'}
                </button>
              )}
            </div>
          </header>

          {shown.about.length > 0 && (
            <section aria-label={m.captions.about}>
              <ul>{cells(shown.about, m.notes)}</ul>
            </section>
          )}
          {section('experience', shown.experience, m.jobs, work)}
          {section('projects', shown.projects, m.projects, m.projects.some((p) => p.job) ? work : shown.projects)}
          {shown.skills.length > 0 && (
            <section aria-labelledby="comb-skills">
              <h2 id="comb-skills" className={s.sr}>
                {m.captions.skills}
              </h2>
              {shown.skills.map((g, i) => (
                <div key={g.id} role="group" aria-labelledby={`comb-${g.id}`}>
                  <Caption as="h3" id={`comb-${g.id}`} at={at[`caption-${g.id}`]}>
                    {g.name || m.captions.skills}
                  </Caption>
                  <ul>
                    {g.items.map((c) =>
                      c.more ? (
                        <More key={c.id} c={c} at={at[c.id]} tab hive={hive} onBuild={() => build(c.section)} />
                      ) : (
                        <li key={c.id} className={s.skill} style={at[c.id]} data-size={c.size} data-warm={warmth(c.id) || undefined}>
                          <span dir="auto">{c.lid}</span>
                          <Sealed />
                        </li>
                      )
                    )}
                  </ul>
                </div>
              ))}
            </section>
          )}
          {section('education', shown.education, m.schools)}
          {m.links.length > 0 && (
            <section aria-labelledby="comb-contact">
              <Caption id="comb-contact" at={at['caption-contact']}>
                {m.captions.contact}
              </Caption>
              <ul>
                {m.links.map((c, i) => (
                  <li key={c.id} className={s.cell} style={at[c.id]} data-cell={c.id} data-read="" data-still="" data-warm={warmth(c.id) || undefined}>
                    <a className={s.hit} href={c.href} data-hop="contact" tabIndex={(tabs.contact ?? m.links[0].id) === c.id ? 0 : -1} onFocus={() => setTabs((t) => ({ ...t, contact: c.id }))}>
                      <span className={s.label} dir="auto">
                        <Lines lines={c.lines} />
                        <small className={s.detail}>
                          {c.detail.split('@').map((part, n) => (
                            <Fragment key={n}>
                              {n > 0 && (
                                <>
                                  @<wbr />
                                </>
                              )}
                              {part}
                            </Fragment>
                          ))}
                        </small>
                      </span>
                    </a>
                    <OpenCell hole={hash(c.id) % HOLES} />
                    <span className={s.slip} aria-hidden="true">
                      {c.detail}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {/* the wall between a project and its job is laid in amber */}
          <div aria-hidden="true">
            {shown.projects.map((p) => at[`wall-${p.id}`] && <i key={p.id} className={s.shared} style={at[`wall-${p.id}`]} data-on={active && (active.id === p.id || active.id === p.job) ? '' : undefined} />)}
          </div>
        </div>
      </main>
    </div>
  )
}
