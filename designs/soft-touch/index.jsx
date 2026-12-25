import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import Hold, { Hardware, Ring } from './Hold'
import Icon from './icons'
import { fonts } from './fonts'
import { chunk, model, ON_FACE, PER_PAGE, rows } from './model'
import s from './soft.module.css'

const SPRING = 'linear(0, 0.36 8%, 0.8 16%, 1.07 24%, 1.13 31%, 1.09 40%, 1 52%, 0.975 62%, 0.99 74%, 1.004 86%, 1)'
const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

const Lamp = ({ word = true }) => (
  <span className={s.lamp} aria-hidden="true">
    <i />
    {word && <span>on</span>}
  </span>
)

const Paras = ({ items }) =>
  items.map((p, i) => (
    <p key={i} dir="auto">
      {p}
    </p>
  ))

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

const Visit = ({ url, name }) =>
  url ? (
    <a className={s.visit} href={url}>
      Visit<span className={s.sr}> {name}</span>
      <svg viewBox="0 0 16 16" aria-hidden="true" focusable="false">
        <path d="M4.5 11.5l7-7M6 4.5h5.5V10" />
      </svg>
    </a>
  ) : null

// The small rocker that pages through a long row of keys.
function Pager({ page, pages, onPage, what }) {
  if (pages < 2) return null
  return (
    <div className={s.pager} role="group" aria-label={`Pages of ${what}`}>
      <Hold className={s.pagerKey} disabled={page === 0} onLatch={() => onPage(page - 1)} aria-label={`Previous ${what}`}>
        <svg viewBox="0 0 16 16" aria-hidden="true" focusable="false">
          <path d="M10 3.5L5.5 8l4.5 4.5" />
        </svg>
      </Hold>
      <span className={s.pagerCount}>
        <bdi dir="ltr">
          {page + 1} / {pages}
        </bdi>
      </span>
      <Hold className={s.pagerKey} disabled={page === pages - 1} onLatch={() => onPage(page + 1)} aria-label={`More ${what}`}>
        <svg viewBox="0 0 16 16" aria-hidden="true" focusable="false">
          <path d="M6 3.5L10.5 8L6 12.5" />
        </svg>
      </Hold>
    </div>
  )
}

// The part of the display that scrolls when the words are longer than the well is deep.
function Deep({ children, className = '', again, name }) {
  const box = useRef(null)
  const [over, setOver] = useState(false)
  useEffect(() => {
    const el = box.current
    const look = () => setOver(el.scrollHeight > el.clientHeight + 2 && getComputedStyle(el).overflowY === 'auto')
    const ro = new ResizeObserver(look)
    ro.observe(el)
    for (const c of el.children) ro.observe(c)
    return () => ro.disconnect()
  }, [])
  useEffect(() => {
    box.current.scrollTop = 0
  }, [again])
  return (
    <div
      ref={box}
      className={`${s.deep} ${className}`}
      data-over={over ? '' : undefined}
      tabIndex={over ? 0 : undefined}
      role={over ? 'group' : undefined}
      aria-label={over ? name : undefined}
    >
      {children}
    </div>
  )
}

const Story = ({ item, heading }) => (
  <>
    {heading && (
      <header className={s.storyHead}>
        <h3 dir="auto">{item.title}</h3>
        {(item.sub || item.when) && (
          <p>
            {item.sub && <bdi>{item.sub}</bdi>}
            {item.when && (
              <bdi dir="ltr" className={s.when}>
                {item.when}
              </bdi>
            )}
          </p>
        )}
      </header>
    )}
    <Paras items={item.text} />
    <Points items={item.points} />
    {item.tags?.length > 0 && (
      <ul className={s.pills} aria-label="Keywords">
        {item.tags.map((t, i) => (
          <li key={i} dir="auto">
            {t}
          </li>
        ))}
      </ul>
    )}
    <Visit url={item.url} name={item.sub || item.title} />
  </>
)

// Jobs, and the More button: small keys on top, and what the latched one stands for beneath them.
function Keys({ items, perPage, what, title }) {
  const [sel, setSel] = useState(0)
  const pane = useRef(null)
  const pages = chunk(items, perPage)
  const page = Math.floor(sel / perPage)
  const pick = (i) => {
    setSel(i)
    // on a phone the words may open below the edge of the screen
    requestAnimationFrame(() => {
      const r = pane.current?.getBoundingClientRect()
      if (r && r.top > window.innerHeight - 140) pane.current.scrollIntoView({ block: 'center', behavior: calm() ? 'auto' : 'smooth' })
    })
  }
  return (
    <>
      <Title pager={<Pager page={page} pages={pages.length} what={what} onPage={(p) => pick(p * perPage)} />}>{title}</Title>
      {items.length > 1 && (
        <ul className={s.keys} data-n={Math.min(items.length, 5)} data-script="">
          {items.map((x, i) => (
            <li key={i} data-away={Math.floor(i / perPage) !== page ? '' : undefined}>
              <Hold className={s.key} on={i === sel} stays aria-pressed={i === sel} onLatch={() => pick(i)}>
                <Ring />
                <span className={s.keyCap} data-plain={x.when ? undefined : ''}>
                  <span className={s.keyName} dir="auto">
                    {x.key}
                  </span>
                  <span className={s.keyFoot}>
                    {x.when && <bdi dir="ltr">{x.when}</bdi>}
                    <Lamp />
                  </span>
                </span>
              </Hold>
            </li>
          ))}
        </ul>
      )}
      <Deep again={sel} name={title}>
        <div ref={pane}>
          {items.map((x, i) => (
            <article key={i} className={s.pane} data-open={i === sel ? '' : undefined} data-bare={items.length === 1 && !x.text.length && !x.points.length ? '' : undefined}>
              <Story item={x} heading />
            </article>
          ))}
        </div>
      </Deep>
    </>
  )
}

// Projects: raised tiles. The held one sinks, takes the full width and tells its story.
function Tiles({ items, title }) {
  const [sel, setSel] = useState(0)
  const list = useRef(null)
  const before = useRef(null)
  const n = PER_PAGE.projects
  const page = Math.floor(sel / n)
  const pages = Math.ceil(items.length / n)
  const here = items.map((_, i) => i).filter((i) => Math.floor(i / n) === page)
  const shut = here.filter((i) => i !== sel)
  const wide = shut.length % 2 ? shut[shut.length - 1] : -1

  const pick = (i) => {
    before.current = [...list.current.children].map((c) => [c.offsetLeft, c.offsetTop, c.offsetParent !== null])
    setSel(i)
  }
  // the tiles glide to where the sunk one leaves room for them
  useLayoutEffect(() => {
    const old = before.current
    before.current = null
    if (!old) return
    const kids = [...list.current.children]
    const open = kids[sel]
    const box = list.current.parentElement
    if (box.scrollHeight > box.clientHeight + 2) box.scrollTop = Math.max(0, open.offsetTop - 24)
    const r = open.getBoundingClientRect()
    if (r.top < 0 || r.top > window.innerHeight - 160) open.scrollIntoView({ block: 'nearest', behavior: calm() ? 'auto' : 'smooth' })
    if (calm()) return
    kids.forEach((c, i) => {
      if (i === sel || !old[i][2]) return
      const [x, y] = [old[i][0] - c.offsetLeft, old[i][1] - c.offsetTop]
      if (!x && !y) return
      const frames = [{ transform: `translate(${x}px, ${y}px)` }, { transform: 'none' }]
      try {
        c.animate(frames, { duration: 700, easing: SPRING })
      } catch {
        c.animate(frames, { duration: 400, easing: 'cubic-bezier(.34, 1.4, .64, 1)' })
      }
    })
  }, [sel])

  return (
    <>
      <Title pager={<Pager page={page} pages={pages} what="projects" onPage={(p) => pick(p * n)} />}>{title}</Title>
      <Deep again={page} name={title}>
        <ul ref={list} className={s.tiles}>
          {items.map((p, i) => {
            const on = i === sel
            const head = (
              <>
                <span className={s.tileName} dir="auto">
                  {p.title}
                </span>
                <span className={s.keyFoot}>
                  {p.when && <bdi dir="ltr">{p.when}</bdi>}
                  {items.length > 1 && <Lamp />}
                </span>
              </>
            )
            return (
              <li key={i} className={s.tile} data-open={on ? '' : undefined} data-wide={i === wide ? '' : undefined} data-away={here.includes(i) ? undefined : ''}>
                <h3>
                  {items.length > 1 ? (
                    <Hold className={s.tileKey} on={on} stays aria-pressed={on} onLatch={() => pick(i)}>
                      <Ring />
                      <span className={s.tileCap} data-plain={p.when ? undefined : ''}>
                        {head}
                      </span>
                    </Hold>
                  ) : (
                    <span className={s.tileCap} data-plain={p.when ? undefined : ''}>
                      {head}
                    </span>
                  )}
                </h3>
                <div className={s.tileStory}>
                  <Story item={p} />
                </div>
              </li>
            )
          })}
        </ul>
      </Deep>
    </>
  )
}

const Title = ({ children, pager }) => (
  <header className={s.title}>
    <h2>{children}</h2>
    {pager}
  </header>
)

const Pills = ({ items }) => (
  <ul className={s.pills}>
    {items.map((t, i) => (
      <li key={i} dir="auto">
        {t}
      </li>
    ))}
  </ul>
)

function Section({ id, m }) {
  const title = m.labels[id]
  if (id === 'work') return <Keys items={m.jobs} perPage={PER_PAGE.work} what="jobs" title={title} />
  if (id === 'more') return <Keys items={m.more} perPage={PER_PAGE.work} what="keys" title={title} />
  if (id === 'projects') return <Tiles items={m.tiles} title={title} />
  return (
    <>
      <Title>{title}</Title>
      <Deep name={title}>
        {id === 'about' && (
          <div className={s.about} data-long={m.about.join('').length > 420 ? '' : undefined}>
            <Paras items={m.about} />
          </div>
        )}
        {id === 'skills' && (
          <div className={s.areas}>
            {m.areas.map((k, i) => (
              <section key={i} className={s.area}>
                <h3 dir="auto">{k.name}</h3>
                <Pills items={k.keywords} />
              </section>
            ))}
            {m.loose.length > 0 && (
              <section className={s.area}>
                <Pills items={m.loose} />
              </section>
            )}
          </div>
        )}
        {id === 'education' &&
          m.plates.map((rowsOf, i) => (
            <dl key={i} className={s.rating}>
              {rowsOf.map(([k, v, url]) => (
                <div key={k}>
                  <dt>{k}</dt>
                  <dd dir={k === 'Years' ? 'ltr' : 'auto'}>{url ? <a href={url}>{v}</a> : v}</dd>
                </div>
              ))}
            </dl>
          ))}
      </Deep>
    </>
  )
}

// The switch at the lower right. Off, the links are only flush outlines in the surface; on, they come up as keys.
function Contact({ m }) {
  const [on, setOn] = useState(false)
  const [page, setPage] = useState(0)
  const pages = chunk(m.links, PER_PAGE.links)
  const box = useRef(null)
  // a tap on a key that is still down: the rocker that raises it nods
  const nod = (e) => {
    if (on || e.target.closest('button') || calm()) return
    box.current.animate([{ transform: 'none' }, { transform: 'translateY(-6px)' }, { transform: 'translateY(2px)' }, { transform: 'none' }], { duration: 480, easing: 'ease-out' })
  }
  return (
    <section className={s.contact} aria-label={m.labels.contact} data-up={on ? '' : undefined}>
      <div ref={box} className={s.rockerBox} data-script="">
        <Hold className={s.rocker} on={on} role="switch" aria-checked={on} aria-controls="st-links" aria-label={m.labels.contact} onLatch={() => setOn(!on)}>
          <Ring />
          <span className={s.rockerCap} aria-hidden="true">
            <span className={s.rockerOff}>off</span>
            <Lamp />
          </span>
        </Hold>
        <span className={s.under} aria-hidden="true" dir="auto">
          {m.labels.contact}
        </span>
      </div>
      <div className={s.links} onClick={nod}>
        <ul id="st-links" data-n={pages[page].length}>
          {m.links.map((l, i) => (
            <li key={i} data-away={Math.floor(i / PER_PAGE.links) !== page ? '' : undefined} data-name={l.name} style={{ '--i': i % PER_PAGE.links }}>
              <a href={l.href} title={l.text}>
                <span dir="auto">{l.name}</span>
                <small dir="auto">{l.text}</small>
              </a>
            </li>
          ))}
        </ul>
        <div data-script="">
          <Pager page={page} pages={pages.length} onPage={setPage} what="links" />
        </div>
      </div>
    </section>
  )
}

// Without scripts nothing can be held, so the controls go and every section stands open in its own well.
const at = `.${s.root}`
const unscripted = `
${at} [data-script], ${at} .${s.rim}, ${at} .${s.tile} .${s.lamp} { display: none }
${at} [data-away], ${at} .${s.pane}, ${at} .${s.tileStory} { display: block }
${at} .${s.links} a { visibility: visible }
${at} .${s.links} li::before { visibility: hidden }
${at} .${s.pane} + .${s.pane} { margin-top: 30px }
${at} .${s.plate} { flex: none }
${at} .${s.display} { overflow: visible; background: none }
${at} .${s.display}::before { display: none }
${at} .${s.section} { display: flex; position: relative; inset: auto; margin-bottom: 28px; padding-bottom: 30px; border-radius: 44px; background: var(--floor); box-shadow: var(--well); animation: none }
${at} .${s.deep} { overflow: visible; padding-bottom: 12px }
${at} .${s.tile} { grid-column: 1 / -1; background: var(--surface); box-shadow: var(--dip) }
${at} .${s.tile} h3 { height: auto }
${at} .${s.tileCap} { flex-flow: row wrap; min-height: 0; height: auto; padding: 20px 22px 0; background: none; box-shadow: none }
${at} .${s.tileName} { font-size: 22px }
`

export default function SoftTouch({ resume, settings }) {
  const m = useMemo(() => model(resume, settings), [resume, settings])
  const [now, setNow] = useState(m.pads[0])
  const [tap, setTap] = useState(m.tap)
  const [said, setSaid] = useState('')
  const root = useRef(null)
  const display = useRef(null)
  const hint = useRef(null)

  const hardware = useMemo(
    () => ({
      tap,
      sound: m.sound,
      missed: () => {
        // let go too soon: the line that says how it works nods
        if (hint.current && !calm())
          hint.current.animate([{ transform: 'none' }, { transform: 'translateY(-5px)' }, { transform: 'translateY(2px)' }, { transform: 'none' }], {
            duration: 480,
            easing: 'ease-out',
          })
      },
    }),
    [tap, m.sound],
  )

  // the switching-on is over: from here the controls move only when they are touched
  useEffect(() => {
    const t = setTimeout(() => root.current && (root.current.dataset.ready = ''), 2200)
    return () => clearTimeout(t)
  }, [])

  useEffect(() => {
    const before = document.body.style.background
    document.body.style.background = m.colors['--surface']
    return () => {
      document.body.style.background = before
    }
  }, [m.colors])

  const latch = (id) => {
    root.current.dataset.ready = ''
    setNow(id)
    setSaid(`${m.labels[id]} is on. The display shows it.`)
    requestAnimationFrame(() => {
      const top = display.current?.getBoundingClientRect().top
      if (top > window.innerHeight * 0.72) window.scrollBy({ top: top - window.innerHeight * 0.45, behavior: calm() ? 'auto' : 'smooth' })
    })
  }

  return (
    <Hardware.Provider value={hardware}>
      <div
        ref={root}
        className={`${s.root} ${fonts}`}
        dir={m.dir}
        style={{ ...m.colors, '--name': m.nameWidth }}
        data-pads={m.pads.length}
        data-longname={m.nameWidth > 14 ? '' : undefined}
      >
        <noscript>
          <style>{unscripted}</style>
        </noscript>

        <main className={s.field}>
          <div className={s.side}>
            <header className={s.plate}>
              <h1 dir="auto">{m.name}</h1>
              {(m.label || m.where) && (
                <p className={s.role}>
                  {m.label && <bdi>{m.label}</bdi>}
                  {m.where && <bdi>{m.where}</bdi>}
                </p>
              )}
              {m.sentence && (
                <p className={s.sentence} dir="auto">
                  {m.sentence}
                </p>
              )}
            </header>

            {m.pads.length > 0 && (
              <nav className={s.cluster} aria-label="Sections" data-script="">
                <div className={s.pads}>
                  {rows(m.pads).map((row, r) => (
                    <div key={r} className={s.padRow}>
                      {row.map((id, c) => {
                        const below = [...m.labels[id]].length > ON_FACE
                        return (
                          <div key={id} className={s.padBox} style={{ '--col': c + r * 0.5 }}>
                            <Hold className={s.pad} on={id === now} stays aria-pressed={id === now} aria-label={m.labels[id]} onLatch={() => latch(id)}>
                              <Ring />
                              <span className={s.cap}>
                                <Lamp />
                                <Icon name={id} className={s.icon} />
                                {!below && (
                                  <span className={s.face} dir="auto">
                                    {m.labels[id]}
                                  </span>
                                )}
                              </span>
                            </Hold>
                            {below && (
                              <span className={s.under} aria-hidden="true" dir="auto">
                                {m.labels[id]}
                              </span>
                            )}
                          </div>
                        )
                      })}
                    </div>
                  ))}
                </div>
                {m.holds && (
                  <div className={s.how}>
                    <p ref={hint} dir="ltr">
                      {tap ? 'A tap is enough now.' : 'Hold until it clicks.'}
                    </p>
                    <button type="button" role="switch" aria-checked={tap} className={s.slide} onClick={() => setTap(!tap)}>
                      <span>Tap instead</span>
                      <i aria-hidden="true" />
                    </button>
                  </div>
                )}
              </nav>
            )}
          </div>
          <div className={s.side}>
            {m.pads.length > 0 && (
              <div ref={display} className={s.display}>
                {m.pads.map((id) => (
                  <section key={id} className={s.section} data-open={id === now ? '' : undefined} aria-label={m.labels[id]}>
                    <Section id={id} m={m} />
                  </section>
                ))}
                <span className={s.rim} aria-hidden="true" />
              </div>
            )}

            {m.links.length > 0 && <Contact m={m} />}
          </div>
        </main>
        <p className={s.sr} role="status">
          {said}
        </p>
      </div>
    </Hardware.Provider>
  )
}
