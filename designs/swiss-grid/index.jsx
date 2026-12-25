import { Fragment, useEffect, useMemo, useRef, useState } from 'react'
import Figure, { figures } from './Figure'
import { fontVars } from './fonts'
import { FIGURES, bearing, model } from './model'
import { snapSections } from './snap'
import s from './swiss.module.css'

const HEX = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i
const COLORS = ['paper', 'ink', 'red', 'grey', 'tint']
const OPENING = 900 // ms: the grid shows, the name locks in, the grid goes (the steps are in the CSS)
const STEP = 60 // ms between the two jumps of an arriving section

const cx = (...names) => names.filter(Boolean).join(' ')

// Long addresses may break after a slash, a dot or an at sign before they break inside a word.
const Address = ({ text }) => (
  <bdi dir="ltr">
    {text.split(/(?<=[/@.])/).map((part, i) => (
      <span key={i}>
        {i > 0 && <wbr />}
        {part}
      </span>
    ))}
  </bdi>
)

const MaybeLink = ({ url, children }) =>
  url ? (
    <a className={s.link} href={url}>
      {children}
    </a>
  ) : (
    children
  )

const Lines = ({ text = [], points = [] }) => (
  <>
    {text.map((t, i) => (
      <p key={i}>{t}</p>
    ))}
    {points.length > 0 && (
      <ul className={s.points}>
        {points.map((t, i) => (
          <li key={i}>{t}</li>
        ))}
      </ul>
    )}
  </>
)

// Years, then who and where, then the account. Experience and Education share it and read as one table.
const Rows = ({ rows }) => (
  <ul className={s.rows}>
    {rows.map((r, i) => (
      <li key={i} className={s.row}>
        {r.when && (
          <p className={cx(s.block, s.when)}>
            <bdi dir="ltr">{r.when}</bdi>
          </p>
        )}
        <div className={cx(s.block, s.who)}>
          <h3>{r.sub ? r.head : <MaybeLink url={r.url}>{r.head}</MaybeLink>}</h3>
          {r.sub && (
            <p>
              <MaybeLink url={r.url}>{r.sub}</MaybeLink>
            </p>
          )}
        </div>
        {(r.text.length > 0 || r.points.length > 0) && (
          <div className={cx(s.block, s.account)}>
            <Lines text={r.text} points={r.points} />
          </div>
        )}
      </li>
    ))}
  </ul>
)

const Meta = ({ p }) => (
  <>
    {p.note && <p className={s.quiet}>{p.note}</p>}
    {p.when && (
      <p className={s.quiet}>
        <bdi dir="ltr">{p.when}</bdi>
      </p>
    )}
    {p.keywords.length > 0 && <p className={s.quiet}>{p.keywords.join(', ')}</p>}
  </>
)

function Projects({ rows, no }) {
  const drawn = useMemo(() => figures(rows.slice(0, FIGURES).map((p) => p.seed)), [rows])
  const rest = rows.slice(FIGURES)
  return (
    <>
      <ol className={s.modules}>
        {drawn.map((f, i) => (
          <li key={i}>
            <div className={cx(s.block, s.drawn)}>
              <Figure {...f} />
            </div>
            <div className={cx(s.block, s.caption)}>
              <h3>
                <span className={s.no}>
                  {no}.{i + 1}
                </span>
                <MaybeLink url={rows[i].url}>{rows[i].name}</MaybeLink>
              </h3>
              <Lines text={[rows[i].description].filter(Boolean)} points={rows[i].highlights} />
              <Meta p={rows[i]} />
            </div>
          </li>
        ))}
      </ol>
      {rest.length > 0 && (
        <ol className={s.rows} start={FIGURES + 1}>
          {rest.map((p, i) => (
            <li key={i} className={s.row}>
              <p className={cx(s.block, s.when)}>
                {no}.{FIGURES + 1 + i}
              </p>
              <div className={cx(s.block, s.who)}>
                <h3>
                  <MaybeLink url={p.url}>{p.name}</MaybeLink>
                </h3>
                <Meta p={p} />
              </div>
              {(p.description || p.highlights.length > 0) && (
                <div className={cx(s.block, s.account)}>
                  <Lines text={[p.description].filter(Boolean)} points={p.highlights} />
                </div>
              )}
            </li>
          ))}
        </ol>
      )}
    </>
  )
}

const BODY = {
  about: ({ rows }) => (
    <div className={cx(s.block, s.about)}>
      {rows.map((t, i) => (
        <p key={i}>{t}</p>
      ))}
    </div>
  ),
  experience: Rows,
  education: Rows,
  projects: Projects,
  skills: ({ rows }) => (
    <ul className={s.skills}>
      {rows.map((k, i) => (
        <li key={i} className={s.block}>
          <h3>{k.name}</h3>
          {k.list.length > 0 && (
            <ul>
              {k.list.map((t, j) => (
                <li key={j}>{t}</li>
              ))}
            </ul>
          )}
        </li>
      ))}
    </ul>
  ),
  contact: ({ rows }) => (
    <ul className={s.rows}>
      {rows.map((r, i) => (
        <li key={i} className={cx(s.row, s.line)}>
          <p className={cx(s.block, s.when, s.quiet)}>{r.label}</p>
          <p className={cx(s.big, s.address)}>
            <a href={r.href}>
              <Address text={r.text} />
            </a>
          </p>
        </li>
      ))}
    </ul>
  ),
}

// The numbers of the grid as it stands at this width, read back from the page itself.
function Measures({ page }) {
  const [m, setM] = useState(null)
  useEffect(() => {
    const read = () => {
      const css = getComputedStyle(page.current)
      const cols = Number(css.getPropertyValue('--cols'))
      const gutter = parseFloat(css.getPropertyValue('--g'))
      const margin = parseFloat(css.paddingLeft)
      const column = (page.current.clientWidth - 2 * margin - (cols - 1) * gutter) / cols
      setM({ cols, list: [`${cols} columns`, `${Math.round(column)} px each`, `${gutter} px gutter`, '8 px baseline'] })
    }
    read()
    window.addEventListener('resize', read)
    return () => window.removeEventListener('resize', read)
  }, [page])
  if (!m) return null
  return (
    <div className={s.measures} aria-hidden="true">
      {Array.from({ length: m.cols }, (_, i) => (
        <span key={i}>{i + 1}</span>
      ))}
      {m.list.map((t) => (
        <b key={t}>
          <bdi dir="ltr">{t}</bdi>
        </b>
      ))}
    </div>
  )
}

export default function SwissGrid({ resume, settings }) {
  const m = useMemo(() => model(resume, settings), [resume, settings])
  const page = useRef(null)
  const index = useRef(null)
  const facts = useRef(null)
  const [at, setAt] = useState(0) // the section in view
  const [inside, setInside] = useState(false) // false while the opening screen is still up
  const [named, setNamed] = useState(true) // the index spells out its sections on the opening screen
  const [ready, setReady] = useState(false)
  const [pinned, setPinned] = useState(false)
  const [held, setHeld] = useState(false)
  const grid = pinned || held

  // the page behind the design takes its paper colour
  useEffect(() => {
    const before = document.body.style.background
    document.body.style.background = getComputedStyle(page.current).getPropertyValue('--paper')
    return () => {
      document.body.style.background = before
    }
  }, [settings])

  useEffect(() => {
    const t = setTimeout(() => setReady(true), OPENING)
    return () => clearTimeout(t)
  }, [])

  // Sections snap to their top rule.
  useEffect(() => snapSections(page.current), [])

  // Which section is in view, and whether the index still lines up with the facts on the opening screen.
  useEffect(() => {
    let frame = 0
    const read = () => {
      frame = 0
      const all = [...page.current.querySelectorAll('section')]
      if (!all.length) return
      const line = window.innerHeight / 3
      const end = window.scrollY > 0 && window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2
      const past = all.filter((el) => el.getBoundingClientRect().top <= line).length
      setInside(past > 0)
      setAt(end ? all.length - 1 : Math.max(0, past - 1))
      setNamed(Math.abs(facts.current.getBoundingClientRect().top - index.current.getBoundingClientRect().top) < 24)
    }
    const ask = () => {
      frame = frame || requestAnimationFrame(read)
    }
    read()
    window.addEventListener('scroll', ask, { passive: true })
    window.addEventListener('resize', ask)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', ask)
      window.removeEventListener('resize', ask)
    }
  }, [m])

  // Arrival: the blocks of a section stand two modules low, jump one, and 60 ms later jump the other.
  // They are only ever moved, never hidden, and with reduced motion they are never moved.
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const timers = []
    const waiting = [...page.current.querySelectorAll('section')].filter((el) => el.getBoundingClientRect().top >= window.innerHeight)
    const seen = new IntersectionObserver(
      (list) =>
        list.forEach(({ isIntersecting, target }) => {
          if (!isIntersecting) return
          seen.unobserve(target)
          target.dataset.low = '1'
          timers.push(setTimeout(() => delete target.dataset.low, STEP))
        }),
      { rootMargin: '0px 0px -20% 0px' }
    )
    waiting.forEach((el) => {
      el.dataset.low = '2'
      seen.observe(el)
    })
    return () => {
      seen.disconnect()
      timers.forEach(clearTimeout)
      waiting.forEach((el) => delete el.dataset.low)
    }
  }, [m])

  // Hold G. The letter is matched first, then the key's place, for keyboards without a Latin G.
  useEffect(() => {
    const isG = (e) => e.key.toLowerCase() === 'g' || (e.code === 'KeyG' && !/^[a-z]$/i.test(e.key))
    const down = (e) => {
      if (isG(e) && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey) setHeld(true)
    }
    const up = (e) => isG(e) && setHeld(false)
    const drop = () => setHeld(false)
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    window.addEventListener('blur', drop)
    return () => {
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
      window.removeEventListener('blur', drop)
    }
  }, [])

  const style = { '--n': m.sections.length }
  for (const k of COLORS) if (HEX.test(settings?.colors?.[k] || '')) style[`--${k}`] = settings.colors[k]

  return (
    <div
      ref={page}
      className={cx(s.page, fontVars)}
      style={style}
      dir={m.rtl ? 'rtl' : 'ltr'}
      data-grid={grid || undefined}
      data-opening={(settings?.opening !== false && !ready) || undefined}
    >
      <header className={s.open}>
        <h1 className={cx(s.name, s[`desk${m.steps.desk}`], s[`tablet${m.steps.tablet}`], m.tall && s.tall)}>
          <span>
            {m.name.split(/\s+/).map((word, i) => (
              <Fragment key={i}>
                {i > 0 && ' '}
                <span className={s.word} style={{ '--in': bearing(word) }}>
                  {word}
                </span>
              </Fragment>
            ))}
          </span>
        </h1>

        <div className={s.bar}>
          {m.sections.length > 0 && (
            <nav ref={index} className={s.index} aria-label="Sections" data-named={named || undefined}>
              <ol>
                {m.sections.map((x, i) => (
                  <li key={x.id}>
                    <a href={`#${x.id}`} data-at={i === at || undefined} aria-current={inside && i === at ? 'location' : undefined}>
                      <span className={s.no}>{x.no}</span> <span className={s.label}>{x.title}</span>
                    </a>
                  </li>
                ))}
              </ol>
            </nav>
          )}
          <button type="button" className={s.toggle} aria-pressed={pinned} title="Or hold G" onClick={() => setPinned((v) => !v)}>
            Grid
          </button>
        </div>

        {m.lead && <p className={s.lead}>{m.lead}</p>}

        <div ref={facts} className={s.facts}>
          {m.facts.map((f, i) => (
            <p key={i}>
              {f.head && <b>{f.head}</b>}
              {f.lines.map((t, j) => (
                <span key={j}>
                  <bdi dir={/^\d/.test(t) ? 'ltr' : 'auto'}>{t}</bdi>
                </span>
              ))}
            </p>
          ))}
        </div>
      </header>

      <main>
        {m.sections.map((x) => {
          const Body = BODY[x.id]
          return (
            <section key={x.id} id={x.id} className={s.section} aria-labelledby={`${x.id}-title`}>
              <h2 id={`${x.id}-title`} className={s.big}>
                <span className={s.no}>{x.no}</span> <span>{x.title}</span>
              </h2>
              <Body rows={x.rows} no={x.no} />
            </section>
          )
        })}
      </main>

      {grid && <Measures page={page} />}
    </div>
  )
}
