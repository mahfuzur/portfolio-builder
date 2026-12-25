import { useEffect, useId, useMemo, useRef, useState } from 'react'
import * as fonts from './fonts'
import { build, monthNow } from './model'
import { cliff, contact, edge, EDGE, hills, SOIL, soil, TURF, turf } from './draw'
import { cx, Fill, Fossil, Glyph, Name, Others, Paragraphs, Patterns, Points, Ranges, Rock, Scale } from './parts'
import s from './rock-strata.module.css'

const ROCK_NAMES = { sandstone: 'Sandstone', shale: 'Shale', mudstone: 'Mudstone', limestone: 'Limestone', conglomerate: 'Conglomerate', siltstone: 'Siltstone', basement: 'Crystalline basement' }

// A job without an end reaches the present, so the page must know the month. The month it was built with is
// written into it and read back first, so that what the browser draws agrees with what it was sent.
function useMonth() {
  const [month, setMonth] = useState(() => (typeof document === 'undefined' ? monthNow() : document.querySelector('[data-strata-month]')?.dataset.strataMonth || monthNow()))
  useEffect(() => setMonth(monthNow()), [])
  return month
}

export default function RockStrata({ resume, settings }) {
  const month = useMonth()
  const m = useMemo(() => build(resume, settings, month), [resume, settings, month])
  const id = `rs${useId().replace(/\W/g, '')}`
  const root = useRef(null)
  const [active, setActive] = useState(null) // the bed at the middle of the screen
  const [taller, setTaller] = useState([]) // beds their writing has pushed past their true thickness

  useEffect(() => {
    const before = document.body.style.background
    document.body.style.background = getComputedStyle(root.current).getPropertyValue('--paper')
    return () => {
      document.body.style.background = before
    }
  }, [m])

  // Scrolling: which bed is at the middle, and how far each plane is shifted against the page.
  useEffect(() => {
    const el = root.current
    const still = window.matchMedia('(prefers-reduced-motion: reduce)')
    const beds = [...el.querySelectorAll('[data-bed]')]
    const rocks = [...el.querySelectorAll('[data-rock]')]
    const fossils = [...el.querySelectorAll('[data-fossil]')]
    const sky = el.querySelector('[data-sky]')
    let frame = 0
    const draw = () => {
      frame = 0
      const h = window.innerHeight
      const spot = beds.findIndex((b) => {
        const r = b.getBoundingClientRect()
        return r.top <= h / 2 && r.bottom > h / 2
      })
      setActive(spot < 0 ? null : spot)
      if (still.matches) return
      for (const b of rocks) {
        const r = b.getBoundingClientRect()
        if (r.bottom < -60 || r.top > h + 60) continue
        // -1 as the bed comes in at the foot of the screen, 1 as it leaves at the top
        const t = (h / 2 - (r.top + r.bottom) / 2) / ((h + r.height) / 2)
        b.style.setProperty('--lag', `${(t * 36).toFixed(1)}px`)
      }
      for (const f of fossils) {
        const r = f.getBoundingClientRect()
        if (r.bottom < -60 || r.top > h + 60) continue
        const t = ((r.top + r.bottom) / 2 - h / 2) / (h / 2)
        f.style.setProperty('--run', (Math.max(-1, Math.min(1, t)) * 14).toFixed(1))
      }
      const down = -sky.parentElement.getBoundingClientRect().top
      if (down < h) sky.style.setProperty('--sink', `${(Math.max(0, down) / 2).toFixed(1)}px`)
    }
    const ask = () => {
      if (!frame) frame = requestAnimationFrame(draw)
    }
    const reset = () => {
      if (still.matches) {
        for (const x of [...rocks, sky]) x.removeAttribute('style')
        for (const f of fossils) f.style.removeProperty('--run')
      }
      ask()
    }
    ask()
    window.addEventListener('scroll', ask, { passive: true })
    window.addEventListener('resize', ask)
    still.addEventListener('change', reset)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', ask)
      window.removeEventListener('resize', ask)
      still.removeEventListener('change', reset)
    }
  }, [m])

  // Two things only the browser can measure. Where the writing needs more height than the years give, the scale
  // beside that bed says so. And each fossil is lowered to the years it belongs to, as far as there is room.
  useEffect(() => {
    const beds = [...root.current.querySelectorAll('[data-bed]')]
    const settle = (bed) => {
      const finds = [...bed.querySelectorAll('[data-depth]')]
      if (!finds.length) return
      for (const f of finds) f.style.marginTop = ''
      const box = bed.getBoundingClientRect()
      const room = finds[0].parentElement.getBoundingClientRect()
      const gap = 22
      const sizes = finds.map((f) => f.offsetHeight)
      const tops = []
      sizes.forEach((h, i) => {
        const wish = box.top + Number(finds[i].dataset.depth) * box.height - h / 2 - room.top
        tops.push(Math.max(i ? tops[i - 1] + sizes[i - 1] + gap : 0, wish))
      })
      let floor = room.height
      for (let i = tops.length - 1; i >= 0; i--) {
        tops[i] = Math.max(0, Math.min(tops[i], floor - sizes[i]))
        floor = tops[i] - gap
      }
      tops.forEach((y, i) => {
        const free = y - (i ? tops[i - 1] + sizes[i - 1] + gap : 0)
        if (free > 0.5) finds[i].style.marginTop = `${Math.floor(free)}px`
      })
    }
    const watch = new ResizeObserver(() => {
      beds.forEach(settle)
      setTaller((was) => {
        const is = beds.map((b, i) => b.offsetHeight > m.beds[i].trueHeight * 1.03 + 2)
        return is.join() === was.join() ? was : is
      })
    })
    beds.forEach((b) => watch.observe(b))
    return () => watch.disconnect()
  }, [m])

  // Links inside the page glide, unless the visitor asked for stillness.
  const follow = (e) => {
    const a = e.target.closest?.('a[href^="#"]')
    if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
    const to = document.getElementById(a.getAttribute('href').slice(1))
    if (!to) return
    e.preventDefault()
    to.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' })
    if (!to.matches('a, button')) to.tabIndex = -1
    to.focus({ preventScroll: true })
  }

  const { beds, bars, finds, education } = m
  const column = beds.length > 0 || education.length > 0
  const words = m.rest.length > 0
  const far = useMemo(() => (column ? cliff(m.beds, m.education.length > 0, m.name) : null), [m, column])
  const ridge = useMemo(() => hills(m.name), [m.name])
  const usedRocks = new Set(beds.map((b) => b.rock))
  const anyFossil = finds.fossils.length > 0 || beds.some((b) => b.fossils.length)
  const contacts = [...beds.slice(1).map((b) => b.contact.kind), education.length > 0 && beds.length > 0 && m.baseContact.kind].filter(Boolean)
  const dated = beds.some((b) => b.span)
  const open = (b, i) => (taller.length ? taller[i] : !b.toScale)
  const anyOpen = beds.some((b, i) => b.span && open(b, i))
  const anyTrue = beds.some((b, i) => b.span && !open(b, i))

  return (
    <div
      ref={root}
      className={cx(s.page, fonts.text.variable, fonts.scale.variable, !bars.length && s.noChart, !dated && s.noScale)}
      style={{ ...m.colors, '--bars': bars.length }}
      dir={m.rtl ? 'rtl' : undefined}
      data-strata-month={month}
      onClick={follow}
    >
      <Patterns id={id} />

      <main>
        {/* ---------------------------------------------------------------- the surface */}
        <header className={s.surface} id="surface">
          <div className={s.view} aria-hidden="true">
            <div className={s.sky} data-sky="">
              <span className={s.sun} />
              <svg className={s.hills} viewBox="0 0 1600 150" preserveAspectRatio="none">
                <path d={`${ridge[0]}V170H-40z`} className={s.hillFar} />
                <path d={`${ridge[1]}V170H-40z`} className={s.hillNear} />
              </svg>
              {far && (
                <svg className={s.cliff} viewBox={`0 0 ${far.w} ${far.h}`}>
                  {far.layers.map((l, i) => (
                    <g key={i} className={s[l.rock]}>
                      <path className={s.face} d={l.d} />
                      <path d={l.d} fill={`url(#${id}-${l.rock})`} opacity="0.75" />
                      <path className={s.bedding} d={l.d} />
                    </g>
                  ))}
                  <path className={s.scree} d={far.scree} />
                  <path className={s.wall} d={far.outline} />
                </svg>
              )}
            </div>
          </div>
          <div className={s.standing}>
            <h1 style={{ '--word': m.word }}>{m.name}</h1>
            {(m.label.length > 0 || m.lead) && (
              <div className={s.said}>
                {m.label.length > 0 && (
                  <p className={s.role}>
                    {m.label.map((t, i) => (
                      <span key={i}>{t}</span>
                    ))}
                  </p>
                )}
                {m.lead && <p className={s.lead}>{m.lead}</p>}
              </div>
            )}
          </div>
        </header>

        {/* ---------------------------------------------------------------- the topsoil */}
        <section className={cx(s.topsoil, !words && s.thin)} aria-label="Topsoil">
          <svg className={s.turf} width="100%" height={TURF.h} aria-hidden="true">
            <defs>
              <pattern id={`${id}-turf`} width={TURF.w} height={TURF.h} patternUnits="userSpaceOnUse">
                <path d={turf.blades} className={s.blades} />
                <path d={turf.ground} className={s.ground} />
              </pattern>
              <pattern id={`${id}-roots`} width={SOIL.w} height={SOIL.h} patternUnits="userSpaceOnUse">
                <path d={soil.roots} className={s.roots} />
              </pattern>
              <pattern id={`${id}-soil`} width={SOIL.w} height={SOIL.h} patternUnits="userSpaceOnUse">
                <path d={soil.stones} className={s.stones} />
              </pattern>
            </defs>
            <rect width="100%" height={TURF.h} fill={`url(#${id}-turf)`} />
          </svg>
          <svg className={s.soil} width="100%" height={SOIL.h} style={{ clipPath: `polygon(0 0,100% 0,${edge('plain', m.name).reverse().map(([x, y]) => `${x}% calc(100% - ${y}px)`).join(',')})` }} aria-hidden="true">
            <rect width="100%" height="100%" className={s.humus} />
            <rect width="100%" height="100%" fill={`url(#${id}-soil)`} />
            <rect width="100%" height={SOIL.h} fill={`url(#${id}-roots)`} />
          </svg>
          <div className={s.earth}>
            {words && (
              <div className={cx(s.plate, s.own)}>
                <Paragraphs items={m.rest} />
              </div>
            )}
            {m.jumps.length > 2 && (
              <nav className={s.jumps} aria-label="Down the column">
                <span aria-hidden="true">Dig to</span>
                <ul>
                  {m.jumps.map((j) => (
                    <li key={j.href}>
                      <a href={j.href} title={j.title} aria-label={`${j.text}: ${j.title}`}>
                        {j.years ? <bdi dir="ltr">{j.text}</bdi> : j.text}
                      </a>
                    </li>
                  ))}
                </ul>
              </nav>
            )}
          </div>
        </section>

        {/* ---------------------------------------------------------------- the column */}
        {column && (
          <div className={s.column}>
            {beds.map((b, i) => (
              <article key={b.id} id={b.id} className={s.bed} style={{ minHeight: b.height }} data-bed={i} aria-labelledby={`${b.id}-title`}>
                <Scale bed={b} stretched={open(b, i)} />
                <div className={s.body} data-rock="">
                  <Rock id={id} rock={b.rock} kind={b.contact.kind} seed={`${b.name}${i}`} />
                  {b.contact.text && <p className={cx(s.gap, s.ours)}>{b.contact.text}</p>}
                  <div className={s.inside}>
                    <div className={s.plate}>
                      {(b.when || b.length) && (
                        <p className={s.range}>
                          <bdi dir="ltr">
                            <b>{b.when}</b>
                            {b.length && ` · ${b.length}`}
                          </bdi>
                        </p>
                      )}
                      <h2 id={`${b.id}-title`}>{b.position || <Name url={b.url}>{b.name}</Name>}</h2>
                      {b.position && (
                        <p className={s.at}>
                          <Name url={b.url}>{b.name}</Name>
                        </p>
                      )}
                      {b.summary && <p>{b.summary}</p>}
                      <Points items={b.highlights} />
                      <Others list={b.others} title="Also in this bed" />
                    </div>
                    {bars.some((k) => k.used.includes(i)) && (
                      <div className={s.chips}>
                        <p id={`${b.id}-chips`}>In use here</p>
                        <ul aria-labelledby={`${b.id}-chips`}>
                          {m.skills
                            .filter((k) => k.used.includes(i))
                            .map((k) => (
                              <li key={k.id}>
                                <a href={`#${k.id}`}>{k.name}</a>
                              </li>
                            ))}
                        </ul>
                      </div>
                    )}
                    {b.fossils.length > 0 && (
                      <ul className={s.fossils} aria-label="Projects in this bed">
                        {b.fossils.map((p) => (
                          <Fossil key={p.n} p={p} rock={b.rock} depth={p.depth} />
                        ))}
                      </ul>
                    )}
                  </div>
                </div>
                <Ranges bars={bars} i={i} active={active} />
              </article>
            ))}

            {education.length > 0 && (
              <section className={cx(s.bed, s.base)} id="basement" aria-label="Education">
                <div className={cx(s.scale, s.unmeasured)} aria-hidden="true" />
                <div className={s.body} data-rock="">
                  <Rock id={id} rock="basement" kind={m.baseContact.kind} seed={`${m.name}basement`} />
                  {m.baseContact.text && <p className={cx(s.gap, s.ours)}>{m.baseContact.text}</p>}
                  <div className={s.inside}>
                    {education.map((e, i) => (
                      <article key={i} className={s.plate}>
                        {e.when && (
                          <p className={s.range}>
                            <bdi dir="ltr">
                              <b>{e.when}</b>
                            </bdi>
                          </p>
                        )}
                        <h2>{e.where ? e.title : <Name url={e.url}>{e.title}</Name>}</h2>
                        {e.where && (
                          <p className={s.at}>
                            <Name url={e.url}>{e.where}</Name>
                          </p>
                        )}
                      </article>
                    ))}
                  </div>
                </div>
                {bars.length > 0 && <div className={s.ranges} aria-hidden="true" />}
              </section>
            )}
            <div className={s.closing} aria-hidden="true" />
          </div>
        )}

        {finds.fossils.length > 0 && (
          <section className={s.finds} aria-labelledby={`${id}-finds`}>
            <div className={s.findsHead}>
              <h2 id={`${id}-finds`}>Loose finds</h2>
              <p className={s.ours}>{finds.fossils.some((p) => p.when) ? 'Projects that lie outside every bed, or have no date to place them by.' : 'Projects with no date, so no bed can claim them.'}</p>
            </div>
            <ul className={s.fossils}>
              {finds.fossils.map((p) => (
                <Fossil key={p.n} p={p} />
              ))}
            </ul>
            <Others list={finds.others} title="Also found loose" />
          </section>
        )}

        {m.notes.length > 0 && (
          <section className={s.notes} aria-labelledby={`${id}-notes`}>
            <h2 id={`${id}-notes`}>Field notes</h2>
            <dl>
              {m.notes.map((x) => (
                <div key={x.title}>
                  <dt>{x.title}</dt>
                  <dd>
                    {x.name && (
                      <p>
                        <b>
                          <Name url={x.url}>{x.name}</Name>
                        </b>
                      </p>
                    )}
                    <Paragraphs items={x.text} />
                  </dd>
                </div>
              ))}
            </dl>
          </section>
        )}
      </main>

      {/* ---------------------------------------------------------------- the key, when there is anything to explain */}
      {(column || m.links.length > 0 || m.skills.length > 0) && (
        <footer className={s.key} id="key">
          <h2>Key</h2>

          {m.links.length > 0 && (
            <section className={s.links} aria-labelledby={`${id}-links`}>
              <h3 id={`${id}-links`}>Where to find me</h3>
              <ul>
                {m.links.map((l, i) => (
                  <li key={i}>
                    <span>{l.name}</span>
                    <a href={l.href}>{l.text}</a>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {m.skills.length > 0 && (
            <section className={s.skills} aria-labelledby={`${id}-skills`}>
              <h3 id={`${id}-skills`}>{bars.length ? 'Ranges' : 'Skills'}</h3>
              <ul>
                {m.legend.map((k) => (
                  <li key={k.id} id={k.id}>
                    {bars.length > 0 && <i className={k.used.length ? s.swBar : s.swUnknown} aria-hidden="true" />}
                    <div>
                      <h4>{k.name}</h4>
                      {k.range && <p className={cx(s.range, s.ours)}>{k.range}</p>}
                      {k.keywords.length > 0 && <p>{k.keywords.join(', ')}</p>}
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {column && (
            <section className={s.rocks} aria-labelledby={`${id}-rocks`}>
              <h3 id={`${id}-rocks`}>Rock</h3>
              <ul>
                {[...usedRocks, education.length > 0 && 'basement'].filter(Boolean).map((rock) => (
                  <li key={rock}>
                    <svg className={cx(s.swatch, s[rock])} width="72" height="44" aria-hidden="true">
                      <rect width="72" height="44" className={s.face} />
                      <rect width="72" height="44" fill={`url(#${id}-${rock})`} />
                    </svg>
                    <div>
                      <h4>{ROCK_NAMES[rock]}</h4>
                      <p>
                        {(rock === 'basement' ? education.map((e) => ({ id: 'basement', name: e.institution })) : beds.filter((b) => b.rock === rock)).map((b, i) => (
                          <span key={i}>
                            {i > 0 && ', '}
                            <a href={`#${b.id}`}>{b.name}</a>
                          </span>
                        ))}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {column && (
            <section className={s.marks} aria-labelledby={`${id}-marks`}>
              <h3 id={`${id}-marks`}>Marks</h3>
              <ul>
                {anyTrue && (
                  <li>
                    <i className={s.swScale} aria-hidden="true" />
                    <p className={s.ours}>Filled scale: drawn true, {m.perYear} pixels to the year.</p>
                  </li>
                )}
                {anyOpen && (
                  <li>
                    <i className={cx(s.swScale, s.swOpen)} aria-hidden="true" />
                    <p className={s.ours}>Open scale: a bed drawn thicker than its time, so its writing fits.</p>
                  </li>
                )}
                {beds.some((b) => !b.span) && (
                  <li>
                    <i className={cx(s.swScale, s.swNone)} aria-hidden="true" />
                    <p className={s.ours}>Blank scale: no dates given, so the thickness means nothing.</p>
                  </li>
                )}
                {[
                  ['break', 'Wavy line: a break between one post and the next.'],
                  ['overlap', 'Toothed line: two posts laid down at the same time.'],
                ].map(
                  ([kind, text]) =>
                    contacts.includes(kind) && (
                      <li key={kind}>
                        <svg className={cx(s.swLine, s.contact, s.strong)} viewBox={`0 0 ${kind === 'break' ? 40 : 30} ${EDGE}`} preserveAspectRatio="none" aria-hidden="true">
                          <path d={contact(edge(kind, kind))} />
                        </svg>
                        <p className={s.ours}>{text}</p>
                      </li>
                    )
                )}
                {anyFossil && (
                  <li>
                    <svg className={s.swFossil} viewBox="0 0 120 120" aria-hidden="true">
                      <Glyph kind={0} name="a find among beds" />
                    </svg>
                    <p className={s.ours}>Fossil: a project, with a rib, vein or bone for each letter of its name.{beds.some((b) => b.fossils.length) && ' In a bed it lies as near its own years as the writing allows.'}</p>
                  </li>
                )}
              </ul>
            </section>
          )}

          <p className={s.up}>
            <a href="#surface">Back to the surface</a>
          </p>
        </footer>
      )}
    </div>
  )
}
