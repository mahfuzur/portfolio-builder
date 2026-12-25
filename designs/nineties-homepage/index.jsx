import { createContext, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { useRouter } from 'next/router'
import { plainUrl } from '../../lib/format'
import { Digger, Envelope, Ribbon, Star } from './art'
import { fonts } from './fonts'
import Guestbook from './Guestbook'
import { build, face, fill } from './model'
import Stars, { tile } from './Stars'
import { countVisit, read, write } from './store'
import s from './nineties.module.css'

const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i
const COLORS = ['night', 'heading', 'cell', 'text', 'link', 'visited']
const useBeforePaint = typeof window === 'undefined' ? useEffect : useLayoutEffect

const Paras = ({ list }) =>
  list.map((p, i) => (
    <p key={i} dir="auto">
      {p}
    </p>
  ))
const Rule = () => <div className={s.thin} aria-hidden="true" />

const Site = createContext(null)
// a link to a page of this site; once that page has been open the link is purple
function Go({ to, back, children, ...rest }) {
  const { seen } = useContext(Site)
  return (
    <a href={`#${to}`} data-back={back} className={seen.includes(to) ? `${s.link} ${s.seen}` : s.link} {...rest}>
      {children}
    </a>
  )
}
function New({ id }) {
  const { m } = useContext(Site)
  if (id !== m.newest) return null
  return (
    <>
      {' '}
      <b className={s.new}>{m.w.new}</b>
    </>
  )
}
const Title = ({ page, children }) => (
  <h2 id={`title-${page.id}`} tabIndex={-1} className={s.title} data-face={face(page.title)}>
    {children || page.title}
  </h2>
)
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
const Facts = ({ rows }) => {
  const shown = rows.filter(([, value]) => value)
  return (
    shown.length > 0 && (
      <table className={s.facts}>
        <tbody>
          {shown.map(([k, value]) => (
            <tr key={k}>
              <th scope="row">{k}</th>
              <td>{value}</td>
            </tr>
          ))}
        </tbody>
      </table>
    )
  )
}

export default function NinetiesHomepage({ resume, settings }) {
  const m = useMemo(() => build(resume, settings), [resume, settings])
  const { w } = m
  // Null until the scripts run. Till then the style sheet shows the page the address names, or Home.
  const [at, setAt] = useState(null)
  const [seen, setSeen] = useState([])
  const [visits, setVisits] = useState(null)
  const [still, setStill] = useState(false)
  const root = useRef(null)
  const nav = useRef(null)
  const cell = useRef(null)
  const spots = useRef({}) // how far down each page was when it was left
  const move = useRef(null) // what the last press was: "link", "back", or null for the browser's own buttons
  const router = useRouter()

  // --- the address says which page is open
  useEffect(() => {
    const turn = () => {
      let hash = window.location.hash.slice(1)
      try {
        hash = decodeURIComponent(hash)
      } catch {}
      const id = m.inside[hash] || hash
      const page = m.pages.find((p) => p.id === id) || m.pages[0]
      setAt((was) => (was?.id === page.id && was.hash === hash ? was : { id: page.id, hash, from: was?.id }))
      setSeen((was) => (was.includes(page.id) ? was : [...was, page.id]))
    }
    turn()
    window.addEventListener('hashchange', turn)
    return () => window.removeEventListener('hashchange', turn)
  }, [m])

  // Back and Forward inside this page are ours; without this the router would scroll as well.
  useEffect(() => {
    const here = window.location.pathname
    router.beforePopState(() => window.location.pathname !== here)
    return () => router.beforePopState(() => true)
  }, [router])

  // --- a new page is in the cell: bring its top into view, and take the keyboard along if its link is gone
  useBeforePaint(() => {
    if (!at) return
    const how = move.current
    move.current = null
    const inner = at.hash !== at.id && m.inside[at.hash] && document.getElementById(at.hash)
    if (inner) {
      inner.scrollIntoView({ behavior: 'instant' })
      if (how === 'link') inner.focus({ preventScroll: true })
      return
    }
    if (!at.from || at.from === at.id) return
    const page = document.getElementById(at.id)
    const link = page.querySelector(`a[href="#${at.from}"]`)
    const focus = document.activeElement
    if (window.self === window.top || focus !== document.body) {
      if (!focus || focus === document.body || focus.closest('[hidden]')) ((how !== 'link' && link) || page.querySelector('h2')).focus({ preventScroll: true })
    }
    if (how !== 'link' && spots.current[at.id] !== undefined) {
      window.scrollTo({ top: spots.current[at.id], behavior: 'instant' })
      return
    }
    const box = cell.current.getBoundingClientRect()
    if (box.top >= 0 && box.top < window.innerHeight * 0.55) return
    const buttons = nav.current?.getBoundingClientRect()
    const top = buttons && buttons.bottom <= box.top ? buttons.top : box.top // on a phone the buttons stand above the cell
    window.scrollTo({ top: window.scrollY + top - 6, behavior: 'instant' })
  }, [at, m])

  const onPress = (e) => {
    const link = e.target.closest?.('a[href^="#"]')
    if (!link || !at) return
    spots.current[at.id] = window.scrollY
    move.current = link.dataset.back ? 'back' : 'link'
  }

  useEffect(() => {
    setVisits(countVisit())
    setStill(read('still', false) === true)
  }, [])

  const colors = useMemo(() => {
    const out = {}
    for (const c of COLORS) if (HEX.test(settings?.colors?.[c] || '')) out[`--${c}`] = settings.colors[c]
    return out
  }, [settings])

  useEffect(() => {
    const before = document.body.style.background
    document.body.style.background = getComputedStyle(root.current).getPropertyValue('--night')
    return () => {
      document.body.style.background = before
    }
  }, [colors])

  const render = {
    home: (page) => (
      <>
        <div className={m.news.length ? s.home : undefined}>
          <div className={s.about}>
            <Title page={page}>{m.home.line || m.home.about.length ? w.about : w.come}</Title>
            {m.home.line && (
              <p>
                <b>{m.home.line}</b>
              </p>
            )}
            <Paras list={m.home.about} />
            {!m.home.line && !m.home.about.length && !m.home.parts.length && m.nav.length > 1 && (
              <>
                <p>{w.here}</p>
                <ul className={s.jobs}>
                  {m.nav.slice(1).map((n) => (
                    <li key={n.id}>
                      <Go to={n.id}>{n.title}</Go>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </div>
          {m.news.length > 0 && (
            <section className={s.box} aria-labelledby="fresh">
              <h3 id="fresh" className={s.bar}>
                {w.fresh}
              </h3>
              <ul className={s.news}>
                {m.news.map((n) => (
                  <li key={n.id}>
                    <span className={s.date}>{n.year}</span>{' '}
                    <span>
                      <Go to={n.id}>{n.title}</Go>
                      <New id={n.id} />
                      {n.note && <span className={s.note}>{n.note}</span>}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          )}
          {m.home.parts.length > 0 && (
            <div className={s.parts}>
              {m.home.parts.map((p) => (
                <section key={p.title} className={p.wide ? s.wholeRow : undefined}>
                  <Rule />
                  <h3 className={s.h3}>{p.title}</h3>
                  <Paras list={p.paras} />
                  {p.list.length > 0 && (
                    <p>
                      <b>{w.interests}:</b> {p.list.join(' · ')}
                    </p>
                  )}
                </section>
              ))}
            </div>
          )}
        </div>
      </>
    ),

    work: (page) => (
      <>
        <Title page={page} />
        {page.parts.length > 1 && (
          <p className={s.anchors}>
            [{' '}
            {page.parts.map((part, i) => (
              <span key={part.id}>
                {i > 0 && ' | '}
                <Go to={part.id}>{part.title}</Go>
              </span>
            ))}{' '}
            ]
          </p>
        )}
        {page.parts.map((part, i) => (
          <section key={part.id || i} id={part.id || undefined} className={s.part}>
            {part.title && <h3 className={s.h3}>{part.title}</h3>}
            <ul className={part.jobs.length > 7 ? `${s.jobs} ${s.many}` : s.jobs}>
              {part.jobs.map((j) => (
                <li key={j.id}>
                  <Go to={j.id}>{j.title}</Go>
                  <New id={j.id} />
                  {(j.employer || j.span) && <span className={s.note}>{[j.employer, j.span].filter(Boolean).join(', ')}</span>}
                </li>
              ))}
            </ul>
          </section>
        ))}
      </>
    ),

    made: (page) => (
      <>
        <Title page={page}>
          {page.title}
          {page.n > 1 && <span className={s.of}> ({fill(w.page, page)})</span>}
        </Title>
        <ul className={s.things}>
          {page.list.map((p) => (
            <li key={p.id} className={s.box}>
              <h3 className={s.bar}>
                <span dir="auto">{p.title}</span> <span className={s.when}>{p.side ? w.side : p.span}</span>
              </h3>
              <div className={s.pad}>
                <Paras list={p.paras.slice(0, 1)} />
                <p className={s.moreLine}>
                  <Go to={p.id} aria-label={`${w.more}: ${p.title}`}>
                    {w.more}
                  </Go>
                  <New id={p.id} />
                </p>
              </div>
            </li>
          ))}
        </ul>
        {page.of > 1 && (
          <p className={s.anchors}>
            [ {page.prev && <Go to={page.prev}>{w.previousPage}</Go>}
            {page.prev && page.next && ' | '}
            {page.next && <Go to={page.next}>{w.nextPage}</Go>} ] <span className={s.of}>{fill(w.page, page)}</span>
          </p>
        )}
      </>
    ),

    item: (page) => {
      const x = page.item
      return (
        <>
          <p className={s.back}>
            <Go to={page.up} back="yes">
              <span aria-hidden="true">{m.dir === 'rtl' ? '»' : '«'} </span>
              {w.back}
            </Go>
          </p>
          <Title page={page} />
          <Facts
            rows={[
              [w.where, x.employer],
              [w.when, x.spanLong],
              [w.kind, x.side ? w.side : x.keywords?.join(', ')],
              [
                w.web,
                x.url && (
                  <a href={x.url} className={s.link}>
                    {plainUrl(x.url)}
                  </a>
                ),
              ],
            ]}
          />
          <Paras list={x.paras} />
          <Points items={x.highlights} />
          {x.around?.length > 0 && (
            <>
              <h3 className={s.h3}>{w.same}</h3>
              <ul className={s.jobs}>
                {x.around.map((o) => (
                  <li key={o.id}>
                    <Go to={o.id}>{o.title}</Go>
                    {(o.employer || o.span) && <span className={s.note}>{[o.employer, o.span].filter(Boolean).join(', ')}</span>}
                  </li>
                ))}
              </ul>
            </>
          )}
          {(page.before || page.after) && (
            <>
              <Rule />
              <ul className={s.turn}>
                {[
                  [page.before, w.previous],
                  [page.after, w.following],
                ].map(
                  ([to, word]) =>
                    to && (
                      <li key={word}>
                        {word}: <Go to={to.id}>{[to.title, to.employer].filter(Boolean).join(', ')}</Go>
                      </li>
                    ),
                )}
              </ul>
            </>
          )}
        </>
      )
    },

    know: (page) => (
      <>
        <Title page={page} />
        {m.groups.map((g, i) => (
          <section key={i} className={s.group}>
            {g.title && <h3 className={s.h3}>{g.title}</h3>}
            <ul className={s.squares}>
              {g.list.map((k, n) => (
                <li key={n} data-hue={(i * 2 + n) % 6}>
                  <span dir="auto">{k}</span>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </>
    ),

    school: (page) => (
      <>
        <Title page={page} />
        <ul className={s.school}>
          {m.school.map((e, i) => (
            <li key={i}>
              {e.ribbon && <Ribbon />}
              <div>
                <h3 className={s.h3}>{e.title}</h3>
                {e.at && <p>{e.at}</p>}
                {e.span && <p>{e.span}</p>}
                {e.url && (
                  <p>
                    <a href={e.url} className={s.link}>
                      {plainUrl(e.url)}
                    </a>
                  </p>
                )}
              </div>
            </li>
          ))}
        </ul>
      </>
    ),

    mail: (page) => (
      <>
        <Title page={page} />
        {m.links.length > 0 && (
          <div className={s.mail}>
            <ul className={s.links}>
              {m.links.map((l, i) => (
                <li key={i}>
                  <a href={l.href} className={s.button}>
                    {l.name}
                  </a>
                  <span className={s.address}>{l.text}</span>
                </li>
              ))}
            </ul>
            <Envelope />
          </div>
        )}
        {m.hasBook && m.links.length > 0 && <Rule />}
        {m.hasBook && <Guestbook w={w} email={m.email} book={m.book} heading={m.links.length > 0} />}
      </>
    ),

    soon: (page) => (
      <div className={s.soon}>
        <Title page={page} />
        <Digger />
        <p>
          <b>{w.soon}</b>
        </p>
      </div>
    ),
  }
  render.job = render.item
  render.thing = render.item

  const now = m.pages.find((p) => p.id === at?.id)
  const open = now ? now.parent || now.id : null
  const count = m.nav.length

  return (
    <Site.Provider value={{ m, seen }}>
      <div
        ref={root}
        dir={m.dir}
        className={`${s.site} ${fonts}`}
        style={{ ...colors, backgroundImage: tile }}
        data-still={still || undefined}
        data-live={at ? '' : undefined}
        onClickCapture={onPress}
      >
        <Stars still={still} />

        <header className={s.top} id="top">
          <h1 className={s.heading} data-size={m.size} style={{ '--longest': Math.max(m.longest, 4) }}>
            <span className={s.welcome} data-face={face(w.welcome)}>
              <Star />
              <span>{w.welcome}</span>
              <Star />
            </span>{' '}
            <span className={s.name} data-face={face(m.name)} dir="auto">
              {m.name}
            </span>
          </h1>
          <div className={s.rainbow} aria-hidden="true" />
        </header>

        <div className={s.table}>
          {(m.sentence || m.updated) && (
            <div className={`${s.cell} ${s.head}`}>
              <div>
                {m.sentence && (
                  <p className={s.sentence} dir="auto">
                    {m.sentence}
                  </p>
                )}
                {m.updated && <p className={s.updated}>{m.updated}</p>}
              </div>
            </div>
          )}

          <div className={s.side}>
            {count > 1 && (
              <nav ref={nav} className={`${s.cell} ${s.nav}`} aria-label={m.name}>
                <ul style={{ '--across': count > 3 ? Math.ceil(count / 2) : count }}>
                  {m.nav.map((n) => (
                    <li key={n.id}>
                      <a href={`#${n.id}`} className={s.button} data-page={n.id} aria-current={open === n.id ? 'page' : undefined}>
                        {n.title}
                      </a>
                    </li>
                  ))}
                </ul>
              </nav>
            )}
            {settings?.construction !== false && (
              <div className={`${s.cell} ${s.sign}`}>
                <div>
                  <Digger />
                  <p>{w.construction}</p>
                </div>
              </div>
            )}
          </div>

          <main ref={cell} className={`${s.cell} ${s.main}`}>
            <div>
              {m.pages.map((page) => (
                <article
                  key={page.id}
                  id={page.id}
                  className={s.page}
                  data-home={page.id === 'home' || undefined}
                  hidden={Boolean(at) && at.id !== page.id}
                  aria-labelledby={`title-${page.id}`}
                >
                  {render[page.kind](page)}
                </article>
              ))}
            </div>
          </main>

          <footer className={`${s.cell} ${s.foot}`}>
            <div>
              <div className={`${s.counter} ${s.script}`}>
                {visits !== 0 && (
                  <span className={s.digits} dir="ltr" aria-hidden="true">
                    {[...String(visits || 0).padStart(6, '0')].map((d, i) => (
                      <span key={i}>{d}</span>
                    ))}
                  </span>
                )}
                <p>
                  {visits === null ? '\u00a0' : visits === 0 ? w.hello : visits === 1 ? w.first : fill(w.visits, { n: visits })}
                  {visits !== 0 && <small>{w.counted}</small>}
                </p>
              </div>
              <ul className={s.footLinks}>
                {m.hasBook && (
                  <li>
                    <a href="#guestbook" className={s.link}>
                      {m.email ? w.sign : w.guestbook}
                    </a>
                  </li>
                )}
                <li className={`${s.script} ${s.moving}`}>
                  <button
                    type="button"
                    className={s.textButton}
                    onClick={() => {
                      setStill(!still)
                      write('still', !still)
                    }}
                  >
                    {still ? w.blink : w.still}
                  </button>
                </li>
              </ul>
              {settings?.badges !== false && (
                <ul className={s.badges}>
                  {[w.badge1, w.badge2, w.badge3].map((text, i) => {
                    const [one, two] = text.split('|')
                    return (
                      <li key={i} data-badge={i + 1}>
                        {one.trim()} <b>{two?.trim()}</b>
                      </li>
                    )
                  })}
                </ul>
              )}
            </div>
          </footer>
        </div>
      </div>
    </Site.Provider>
  )
}
