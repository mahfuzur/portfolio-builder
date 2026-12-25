import { useEffect, useMemo, useRef, useState } from 'react'
import { DM_Sans, Noto_Sans, Noto_Sans_Arabic, Noto_Sans_Hebrew, Shrikhand } from 'next/font/google'
import { groove, speckle } from './groove'
import { BANDS, isOther, isRtl, palette, scenes } from './model'
import s from './groove.module.css'

const display = Shrikhand({ subsets: ['latin', 'latin-ext'], weight: '400', adjustFontFallback: false, variable: '--sg-display' })
const sans = DM_Sans({ subsets: ['latin', 'latin-ext'], adjustFontFallback: false, variable: '--sg-sans' })
const noto = Noto_Sans({ weight: ['400', '900'], preload: false, adjustFontFallback: false, variable: '--sg-noto' })
const arabic = Noto_Sans_Arabic({ weight: ['400', '900'], preload: false, adjustFontFallback: false, variable: '--sg-arabic' })
const hebrew = Noto_Sans_Hebrew({ weight: ['400', '900'], preload: false, adjustFontFallback: false, variable: '--sg-hebrew' })
const FONTS = [display, sans, noto, arabic, hebrew].map((f) => f.variable).join(' ')

// Display lettering: the fat face for Latin letters, the heaviest Noto Sans for every other script.
function Big({ as: Tag = 'h3', className = '', children, ...rest }) {
  return (
    <Tag dir="auto" className={`${s.big} ${isOther(String(children)) ? s.other : ''} ${className}`} {...rest}>
      {children}
    </Tag>
  )
}
const Out = ({ href, children, ...rest }) =>
  href ? (
    <a className={s.link} href={href} {...rest}>
      {children}
    </a>
  ) : (
    children
  )

// Years keep their order, whichever way the page reads.
const When = ({ children }) => (
  <p className={s.when}>
    <span dir="ltr">{children}</span>
  </p>
)

// What did not fit in the open. The ribbon makes room for it when it unfolds.
function More({ of, children }) {
  return (
    <details className={s.more}>
      <summary aria-label={`More about ${of}`}>
        <span className={s.shut}>More</span>
        <span className={s.unfolded}>Less</span>
      </summary>
      {children}
    </details>
  )
}
function Words({ x, of, className = '' }) {
  return (
    <>
      <p dir="auto" className={className}>
        {x.shown}
        {x.rest && '…'}
      </p>
      {x.rest && (
        <More of={of}>
          <p dir="auto">…{x.rest}</p>
        </More>
      )}
    </>
  )
}
function Item({ x }) {
  const more = x.leadRest || x.more.length > 0
  return (
    <>
      {x.lead && (
        <p dir="auto">
          {x.lead}
          {x.leadRest && '…'}
        </p>
      )}
      {x.points.length > 0 && (
        <ul className={s.points}>
          {x.points.map((p, i) => (
            <li key={i} dir="auto">
              {p}
            </li>
          ))}
        </ul>
      )}
      {more && (
        <More of={x.title}>
          {x.leadRest && <p dir="auto">…{x.leadRest}</p>}
          {x.more.length > 0 && (
            <ul className={s.points}>
              {x.more.map((p, i) => (
                <li key={i} dir="auto">
                  {p}
                </li>
              ))}
            </ul>
          )}
        </More>
      )}
    </>
  )
}

// A still copy of the ribbon behind the page, for when the live one cannot run.
function StillRibbon({ colors }) {
  return (
    <svg className={s.still} viewBox="0 0 1000 1000" preserveAspectRatio="none" aria-hidden="true">
      {BANDS.map((b, i) => (
        <path key={b} d={`M-20 ${70 + i * 34}H${560}A${370 - i * 34} ${370 - i * 34} 0 0 1 ${930 - i * 34} ${440}V1020`} fill="none" stroke={colors[b]} strokeWidth="35" />
      ))}
    </svg>
  )
}

export default function SeventiesGroove({ resume, settings }) {
  const { colors, vars } = useMemo(() => palette(settings), [settings])
  const m = useMemo(() => scenes(resume, settings), [resume, settings])
  const rtl = useMemo(() => isRtl(resume), [resume])
  const grain = settings?.grain !== false
  const root = useRef(null)
  const svg = useRef(null)
  const [tile, setTile] = useState('')

  useEffect(() => {
    const before = document.body.style.background
    document.body.style.background = colors.paper
    return () => {
      document.body.style.background = before
    }
  }, [colors.paper])

  useEffect(() => {
    if (grain) setTile(speckle(colors.ink, colors.paper))
  }, [grain, colors.ink, colors.paper])

  useEffect(() => {
    const quiet = window.matchMedia('(prefers-reduced-motion: reduce)')
    let stop = groove(root.current, svg.current, { rtl, calm: quiet.matches })
    const swap = () => {
      stop()
      stop = groove(root.current, svg.current, { rtl, calm: quiet.matches })
    }
    quiet.addEventListener('change', swap)
    return () => {
      quiet.removeEventListener('change', swap)
      stop()
    }
  }, [m, rtl])

  // Page Down, Page Up and the arrows go scene by scene, and screen by screen inside a tall one.
  useEffect(() => {
    const onKey = (e) => {
      const way = { PageDown: 1, ArrowDown: 1, PageUp: -1, ArrowUp: -1 }[e.key]
      if (!way || e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return
      const h = window.innerHeight
      const y = window.scrollY
      const tops = [...root.current.querySelectorAll('[data-scene]')].map((n) => Math.round(n.getBoundingClientRect().top + y))
      const end = document.documentElement.scrollHeight - h
      const stops = way > 0 ? tops.filter((t) => t > y + 8) : tops.filter((t) => t < y - 8).reverse()
      const next = stops.length ? stops[0] : way > 0 ? end : 0
      const page = y + way * h * 0.85
      const to = way > 0 ? Math.min(next, page < next - h * 0.12 ? page : next) : Math.max(next, page > next + h * 0.12 ? page : next)
      e.preventDefault()
      window.scrollTo({ top: Math.max(0, Math.min(end, to)), behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const { hero } = m
  const slabs = ['about', 'experience', 'projects'].filter((k) => m[k])
  const lone = !slabs.length || slabs[0] !== 'about'
  const letters = hero.letters

  return (
    <div ref={root} className={`${s.root} ${FONTS}`} style={vars} dir={rtl ? 'rtl' : undefined}>
      <noscript>
        <style>{`.${s.still}, .${s.intro}, .${s.slab}, .${s.title}, .${s.loop}, .${s.head}, .${s.strand}, .${s.row} { animation-delay: 0s !important; }`}</style>
      </noscript>
      <StillRibbon colors={colors} />
      <div className={s.page}>
        <i data-size="band" className={s.sizeBand} />
        <i data-size="fat" className={s.sizeFat} />
        <i data-size="turn" className={s.sizeTurn} />
        <i data-size="corner" className={s.sizeCorner} />
        <svg ref={svg} className={s.ribbon} aria-hidden="true" focusable="false">
          <defs>
            <pattern id="sg-grain" width="280" height="280" patternUnits="userSpaceOnUse">
              {tile && <image href={tile} width="280" height="280" />}
            </pattern>
          </defs>
          <g data-flip="">
            {BANDS.map((b) => (
              <path key={b} data-disc="" fill={colors[b]} />
            ))}
            {BANDS.map((b) => (
              <path key={b} data-band={b} fill={colors[b]} />
            ))}
            <path data-panel="" fill={colors.cream} />
            <path data-loops="" fill={colors.brown} />
            {grain && <path data-grain="" fill="url(#sg-grain)" />}
          </g>
        </svg>

        <main className={s.main}>
          <header data-scene="" className={s.hero} data-lone={lone ? '' : undefined} data-two={letters.wideLines > 1 ? '' : undefined}>
            <h1
              data-name=""
              data-horizon={letters.narrowLines > 1 ? 0.42 : 0.6}
              className={`${s.name} ${isOther(hero.name) ? s.other : ''}`}
              style={{ '--wide': letters.wide, '--narrow': letters.narrow }}
              dir="auto"
            >
              {letters.pieces.map((p, i) => (
                <span key={i}>
                  {(p.wide || p.narrow) && <br className={p.wide && p.narrow ? undefined : p.wide ? s.onWide : s.onNarrow} />}
                  {p.text}
                  {p.space && i < letters.pieces.length - 1 ? ' ' : ''}
                </span>
              ))}
            </h1>
            {(hero.label || hero.place || hero.sentence) && (
              <div className={s.intro}>
                {(hero.label || hero.place) && (
                  <p className={s.label}>
                    {hero.label && <span dir="auto">{hero.label}</span>}
                    {hero.place && <span dir="auto">{hero.place}</span>}
                  </p>
                )}
                {hero.sentence && (
                  <p dir="auto" className={s.sentence}>
                    {hero.sentence}
                  </p>
                )}
              </div>
            )}
            <i data-hero-end="" />
          </header>

          {m.about && (
            <section data-scene="" data-part="about" className={`${s.scene} ${s.about}`} aria-labelledby="sg-about">
              <div data-slab="" className={`${s.slab} ${s.cream}`}>
                <div className={s.reveal}>
                  <h2 id="sg-about" className={`${s.big} ${s.title}`}>
                    About
                  </h2>
                  {m.about.text.map((p, i) => (
                    <Words key={i} x={p} of="me" className={s.lead} />
                  ))}
                  {(m.about.outside || m.about.interests.length > 0) && (
                    <div className={s.outside}>
                      <h3 className={s.small}>Outside work</h3>
                      {m.about.outside && <Words x={m.about.outside} of="life outside work" />}
                      {m.about.interests.length > 0 && (
                        <ul className={s.tags}>
                          {m.about.interests.map((x, i) => (
                            <li key={i} dir="auto">
                              {x}
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </section>
          )}

          {m.experience?.map((jobs, n) => (
            <section
              key={n}
              data-scene=""
              data-part="experience"
              className={`${s.scene} ${s.experience}`}
              data-many={m.experience.length > 1 ? '' : undefined}
              data-first={n === 0 ? '' : undefined}
              data-last={n === m.experience.length - 1 ? '' : undefined}
              aria-label={n ? `Experience, part ${n + 1}` : undefined}
              aria-labelledby={n ? undefined : 'sg-experience'}
            >
              <div data-slab="" className={`${s.slab} ${s.orange}`}>
                <div className={s.reveal}>
                  {n === 0 && (
                    <h2 id="sg-experience" className={`${s.big} ${s.title}`}>
                      Experience
                    </h2>
                  )}
                  <ol className={s.pills}>
                    {jobs.map((j, i) => (
                      <li key={i}>
                        <article data-pill="" className={s.pill} data-bare={j.lead || j.points.length || j.more.length ? undefined : ''}>
                          <div>
                            <Big className={s.item}>{j.title}</Big>
                            <div>
                              {j.at && (
                                <p dir="auto" className={s.at}>
                                  <Out href={j.url}>{j.at}</Out>
                                </p>
                              )}
                              {j.when && <When>{j.when}</When>}
                            </div>
                          </div>
                          {(j.lead || j.points.length > 0 || j.more.length > 0) && (
                            <div className={s.words}>
                              <Item x={j} />
                            </div>
                          )}
                        </article>
                      </li>
                    ))}
                  </ol>
                </div>
              </div>
            </section>
          ))}

          {m.projects?.map((loops, n) => (
            <section
              key={n}
              data-scene=""
              data-part="projects"
              className={`${s.scene} ${s.projects}`}
              data-many={m.projects.length > 1 ? '' : undefined}
              data-one={m.projects.flat().length === 1 ? '' : undefined}
              data-first={n === 0 ? '' : undefined}
              data-last={n === m.projects.length - 1 ? '' : undefined}
              aria-label={n ? `Projects, part ${n + 1}` : undefined}
              aria-labelledby={n ? undefined : 'sg-projects'}
            >
              <div data-slab="" className={`${s.slab} ${s.open}`}>
                {n === 0 && (
                  <h2 id="sg-projects" className={`${s.big} ${s.title} ${s.reveal}`}>
                    Projects
                  </h2>
                )}
                <ol className={s.loops}>
                  {loops.map((p, i) => (
                    <li key={i} data-loop="" className={s.loop}>
                      <article className={s.reveal}>
                        {p.when && <When>{p.when}</When>}
                        <Big className={s.item}>{p.title}</Big>
                        <div className={s.words}>
                          <Item x={p} />
                        </div>
                        {p.keywords.length > 0 && (
                          <p dir="auto" className={s.keywords}>
                            {p.keywords.join('\u00a0· ')}
                          </p>
                        )}
                        {p.url && (
                          <a className={s.visit} href={p.url} aria-label={`Visit ${p.title}`}>
                            Visit
                          </a>
                        )}
                      </article>
                    </li>
                  ))}
                </ol>
              </div>
            </section>
          ))}

          {m.skills && (
            <section data-scene="" data-part="skills" data-plain={m.skills.groups.length ? undefined : ''} className={`${s.scene} ${s.flat} ${s.skills}`} aria-labelledby="sg-skills">
              <div className={`${s.head} ${s.reveal}`}>
                <h2 id="sg-skills" className={`${s.big} ${s.title}`}>
                  {m.skills.groups.length ? 'Skills' : 'How I work'}
                </h2>
                {m.skills.how && (
                  <div className={s.how}>
                    {m.skills.groups.length > 0 && <h3 className={s.small}>How I work</h3>}
                    <Words x={m.skills.how} of="how I work" />
                  </div>
                )}
              </div>
              {m.skills.groups.length > 0 && (
                <ul className={s.strands}>
                  {m.skills.groups.map((g, i) => (
                    <li key={i} data-strand="" className={s.strand}>
                      <div className={s.reveal}>
                        <Big className={s.item}>{g.name}</Big>
                        {g.keywords.length > 0 && (
                          <ul className={s.riders}>
                            {g.keywords.map((k, n) => (
                              <li key={n} dir="auto">
                                {k}
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          )}

          {m.education && (
            <section
              data-scene=""
              data-part="education"
              className={`${s.scene} ${s.education}`}
              data-after={!m.skills?.groups.length ? '' : undefined}
              aria-labelledby="sg-education"
            >
              <div data-slab="" className={`${s.slab} ${s.arch}`}>
                <div className={s.reveal}>
                  <h2 id="sg-education" className={`${s.big} ${s.title}`}>
                    Education
                  </h2>
                  <ol>
                    {m.education.map((e, i) => (
                      <li key={i}>
                        <Big className={s.item}>{e.course}</Big>
                        {(e.at || e.url) && (
                          <p dir="auto" className={s.at}>
                            <Out href={e.url}>{e.at || 'Visit'}</Out>
                          </p>
                        )}
                        {e.when && <When>{e.when}</When>}
                      </li>
                    ))}
                  </ol>
                </div>
              </div>
            </section>
          )}

          {m.contact && (
            <section data-scene="" data-part="contact" className={`${s.scene} ${s.flat} ${s.contact}`} aria-labelledby="sg-contact">
              <div className={`${s.head} ${s.reveal}`}>
                <h2 id="sg-contact" className={`${s.big} ${s.title}`}>
                  Contact
                </h2>
                {m.contact.next && (
                  <div className={s.how}>
                    <h3 className={s.small}>What I want next</h3>
                    <Words x={m.contact.next} of="what I want next" />
                  </div>
                )}
              </div>
              <div className={s.rows}>
                {m.contact.rows.map((r) => (
                  <div key={r.band} data-row="" className={s.row} data-empty={r.links.length ? undefined : ''} style={{ '--ground': `var(--${r.band})`, '--text': `var(--on-${r.band})` }}>
                    {r.links.map((l, i) => (
                      <a key={i} href={l.href} className={s.ride}>
                        <span className={s.what}>{l.label}</span>
                        <span className={s.where} dir="auto">
                          {l.text}
                        </span>
                      </a>
                    ))}
                  </div>
                ))}
              </div>
            </section>
          )}
        </main>
      </div>
    </div>
  )
}
