import { useEffect, useMemo, useRef, useState } from 'react'
import { fonts } from './fonts'
import { WORLD } from './land'
import { build } from './model'
import { StillBack, StillFront, Tree } from './Still'
import { SPOTS, treeOf } from './tree'
import { startYear } from './year'
import s from './four-seasons.module.css'

const Text = ({ of }) => of.map((p, i) => <p key={i}>{p}</p>)
const Points = ({ of }) =>
  of.length > 0 && (
    <ul className={s.points}>
      {of.map((t, i) => (
        <li key={i}>{t}</li>
      ))}
    </ul>
  )
const Out = ({ href, children }) => (href ? <a href={href}>{children}</a> : children)
// Years run from left to right in every script.
const When = ({ children }) => (
  <span className={s.when}>
    <bdi dir="ltr">{children}</bdi>
  </span>
)

// A part of the résumé, with the time of year it is read in above its title.
const Title = ({ id, time, children }) => (
  <h2 id={id} tabIndex={-1} className={s.title}>
    <span>{time}</span> {children}
  </h2>
)

const Entry = ({ x, grow, id }) => (
  <article className={s.entry} data-grow={grow} id={id} tabIndex={-1}>
    <h3>
      <Out href={x.org ? '' : x.url}>{x.title}</Out>
    </h3>
    {(x.org || x.when || x.side) && (
      <p className={s.facts}>
        {x.org && (
          <b>
            <Out href={x.url}>{x.org}</Out>
          </b>
        )}
        {x.side && <b>On the side</b>}
        {x.when && <When>{x.when}</When>}
      </p>
    )}
    <Text of={x.text} />
    <Points of={x.points} />
    {x.tags?.length > 0 && <p className={s.tags}>{x.tags.join(', ')}</p>}
  </article>
)

// a small flowering sprig, for a place of study
const Sprig = () => (
  <svg className={s.sprig} viewBox="0 0 64 56" aria-hidden="true">
    <path className={s.twig} d="M4 52C18 46 30 36 40 20M22 42C30 42 38 40 46 34" />
    <path className={s.leaf} d="M14 47C8 42 8 35 11 30C17 34 18 41 14 47ZM33 31C27 27 26 21 28 15C34 19 36 25 33 31Z" />
    {[
      [42, 15, 1],
      [50, 33, 0.8],
      [25, 26, 0.62],
    ].map(([x, y, k], i) => (
      <g key={i} transform={`translate(${x} ${y}) scale(${k})`}>
        {[
          [0, -7],
          [6.7, -2.2],
          [4.1, 5.7],
          [-4.1, 5.7],
          [-6.7, -2.2],
        ].map(([a, b], j) => (
          <circle key={j} className={s.petal} cx={a} cy={b} r="5" />
        ))}
        <circle className={s.heart} r="3" />
      </g>
    ))}
  </svg>
)

const across = (x) => `${(((x - WORLD.x) / WORLD.w) * 100).toFixed(3)}%`
const down = (y) => `${(((y - WORLD.y) / WORLD.h) * 100).toFixed(3)}%`

// The clusters or the fruit as links laid over the tree, each back to the entry it grew from.
const Picks = ({ label, kind, list, go }) =>
  list.length > 0 && (
    <nav className={s.over} data-picks={kind} aria-label={label}>
      <div className={s.world}>
        {list.map((p) => (
          <a key={p.to} href={`#${p.to}`} onClick={(e) => go(e, p.to)} style={{ left: across(p.x), top: down(p.y) }}>
            <span>{p.text}</span>
          </a>
        ))}
      </div>
    </nav>
  )

export default function FourSeasons({ resume, settings }) {
  const m = useMemo(() => build(resume, settings), [resume, settings])
  const root = useRef(null)
  const stage = useRef(null)
  const world = useRef(null)
  const back = useRef(null)
  const front = useRef(null)
  const year = useRef(null)
  const [live, setLive] = useState(false) // the canvases are drawing
  const [here, setHere] = useState('spring')
  const c = m.colors

  useEffect(() => {
    year.current = startYear({ root: root.current, stage: stage.current, world: world.current, back: back.current, front: front.current, model: m, onSeason: setHere })
    setLive(Boolean(year.current))
    return () => {
      year.current?.stop()
      year.current = null
      setLive(false)
    }
  }, [m])

  // past either end of the page there is only sky or ground
  useEffect(() => {
    const before = document.body.style.background
    document.body.style.background = c.low[['spring', 'summer', 'autumn', 'winter'].indexOf(here)]
    return () => {
      document.body.style.background = before
    }
  }, [here, c])

  const go = (e, id) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button) return
    const el = root.current.querySelector(`#${id}`)
    if (!el) return
    e.preventDefault()
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (id === 'spring') window.scrollTo({ top: 0, behavior: still ? 'auto' : 'smooth' })
    else el.scrollIntoView({ block: 'start', behavior: still ? 'auto' : 'smooth' })
    el.focus({ preventScroll: true })
    window.history.replaceState(window.history.state, '', `#${id}`)
  }

  // A link reached with the keyboard is never left behind the grass or the picture.
  const reveal = (e) => {
    const band = year.current?.band()
    if (!band || !e.target.matches('a:focus-visible')) return
    const r = e.target.getBoundingClientRect()
    const off = r.top < band[0] + 12 ? r.top - band[0] - 40 : r.bottom > band[1] - 24 ? r.bottom - band[1] + 90 : 0
    if (off) window.scrollBy({ top: off })
  }

  const crown = m.crown.map((jobs, i) => ({
    to: `job-${jobs[0] + 1}`,
    text: jobs.map((j) => [m.jobs[j].title, m.jobs[j].org].filter(Boolean).join(', ')).join('; '),
    x: SPOTS[i][0],
    y: SPOTS[i][1],
  }))
  const { fruit } = treeOf()
  const hung = m.fruit.map((p, i) => ({ to: `project-${i + 1}`, text: p.title, x: fruit[i].x, y: fruit[i].y + fruit[i].stem + 12 }))
  if (m.basket.length) hung.push({ to: 'basket', text: `In the basket: ${m.basket.length} more`, x: 104, y: 14 })

  const [spring, summer, autumn, winter] = m.seasons
  const style = {
    ...m.fit,
    '--ink': c.bark,
    '--soft': c.soft,
    '--high': c.high[0],
    '--low': c.low[0],
    '--ground': c.ground[0],
    '--spring': c.leaves[2][0],
    '--summer': c.summer,
    '--autumn': c.autumn,
    '--winter': c.snowLit,
    '--petal': c.petal2,
    '--heart': c.heart,
    '--paper': c.petal,
  }

  return (
    <div ref={root} className={`${s.root} ${fonts}`} dir={m.dir} style={style} data-live={live || undefined} data-now={here}>
      <noscript>
        <style>{`.${s.season}+.${s.season}{margin-block-start:96px!important;min-height:0!important}.${s.last}{padding-block-end:64px!important}`}</style>
      </noscript>

      <div ref={stage} className={`${s.stage} ${s.back}`} aria-hidden="true">
        <div ref={world} className={s.world}>
          <StillBack c={c} />
        </div>
        <canvas ref={back} />
      </div>
      <div className={`${s.stage} ${s.front}`} aria-hidden="true">
        <div className={s.world}>
          <Tree c={c} />
          <StillFront c={c} />
        </div>
        <canvas ref={front} />
      </div>

      <nav className={s.marker} aria-label="Seasons">
        <ul>
          {m.seasons.map((x) => (
            <li key={x.id}>
              <a href={`#${x.id}`} onClick={(e) => go(e, x.id)} aria-current={x.id === here ? 'true' : undefined} aria-label={x.parts ? `${x.name}: ${x.parts}` : x.name}>
                <span>{x.name}</span>
                <svg viewBox="-20 -36 40 42" data-leaf={x.id} aria-hidden="true">
                  <path d="M0 5C.3 0 .2 -4 0 -8" className={s.stalk} />
                  <path d="M0 0C6 -3 11 -11 9 -20C7.500 -27 3 -31 0 -34C-3 -31 -7.500 -27 -9 -20C-11 -11 -6 -3 0 0Z" />
                  {x.id === 'winter' && <path className={s.cap} d="M-9 -20C-7.500 -27 -3 -31 0 -34C3 -31 7.500 -27 9 -20C5 -23 3 -18 0 -21C-3 -24 -5 -17 -9 -20Z" />}
                </svg>
              </a>
            </li>
          ))}
        </ul>
      </nav>

      <main onFocus={reveal}>
        <section className={s.season} data-season="spring" id="spring" tabIndex={-1} aria-label={spring.name}>
          <header className={s.hero}>
            <h1 className={s.name}>{m.name}</h1>
            {(m.label || m.where) && (
              <p className={s.role}>
                {m.label && <b>{m.label}</b>}
                {m.where && <span>{m.where}</span>}
              </p>
            )}
            {m.sentence && <p className={m.sentence.length > 170 ? `${s.lead} ${s.longer}` : s.lead}>{m.sentence}</p>}
            {live && <p className={s.hint}>Scroll to turn the year</p>}
          </header>
          {m.more.length + m.why.length > 0 && (
            <div className={s.words} data-about="">
              <Title id="about" time="Early spring">
                About
              </Title>
              <Text of={m.more} />
              {m.why.length > 0 && (
                <>
                  {m.more.length > 0 && <h3>Why I do this</h3>}
                  <Text of={m.why} />
                </>
              )}
            </div>
          )}
          {m.learned.length > 0 && (
            <div className={s.words}>
              <Title id="education" time="Late spring">
                Education
              </Title>
              {m.learned.map((x, i) => (
                <article key={i} className={`${s.entry} ${s.learned}`} data-grow={`edu:${i}`}>
                  <Sprig />
                  <div>
                    <h3>
                      <Out href={x.url}>{x.title}</Out>
                    </h3>
                    {(x.sub || x.when) && (
                      <p className={s.facts}>
                        {x.sub && <span>{x.sub}</span>}
                        {x.when && <When>{x.when}</When>}
                      </p>
                    )}
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        <section className={s.season} data-season="summer" id="summer" tabIndex={summer.parts ? -1 : undefined} aria-label={summer.name} aria-hidden={summer.parts ? undefined : 'true'}>
          <Picks label="Jobs, in the crown of the tree" kind="summer" list={crown} go={go} />
          {m.jobs.length > 0 && (
            <div className={s.words}>
              <Title id="experience" time="Summer">
                Experience
              </Title>
              {m.jobs.map((x, i) => (
                <Entry key={i} x={x} grow={`job:${i}`} id={`job-${i + 1}`} />
              ))}
            </div>
          )}
        </section>

        <section className={s.season} data-season="autumn" id="autumn" tabIndex={autumn.parts ? -1 : undefined} aria-label={autumn.name} aria-hidden={autumn.parts ? undefined : 'true'}>
          <Picks label="Projects, in the fruit of the tree" kind="autumn" list={hung} go={go} />
          {m.fruit.length > 0 && (
            <div className={s.words}>
              <Title id="projects" time="Autumn">
                Projects
              </Title>
              {m.fruit.map((x, i) => (
                <Entry key={i} x={x} grow={`made:${i}`} id={`project-${i + 1}`} />
              ))}
            </div>
          )}
          {m.basket.length > 0 && (
            <div className={`${s.words} ${s.basket}`} data-grow="basket:0" id="basket" tabIndex={-1}>
              <h3>In the basket</h3>
              {m.basket.map((x, i) => (
                <Entry key={i} x={x} />
              ))}
            </div>
          )}
          {m.groups.length > 0 && (
            <div className={s.words}>
              <Title id="skills" time="Late autumn">
                Skills
              </Title>
              {m.groups.map((k, i) => (
                <div key={i} className={s.group} data-grow={`drift:${i}`}>
                  {k.name && <h3>{k.name}</h3>}
                  {k.keywords.length > 0 && (
                    <ul>
                      {k.keywords.map((t, j) => (
                        <li key={j}>{t}</li>
                      ))}
                    </ul>
                  )}
                </div>
              ))}
            </div>
          )}
          {m.how.length > 0 && (
            <div className={s.words}>
              <Title id="how" time="Late autumn">
                How I work
              </Title>
              <Text of={m.how} />
            </div>
          )}
        </section>

        <section className={`${s.season} ${s.last}`} data-season="winter" id="winter" tabIndex={winter.parts ? -1 : undefined} aria-label={winter.name} aria-hidden={winter.parts ? undefined : 'true'}>
          {m.outside.length + m.likes.length > 0 && (
            <div className={s.words}>
              <Title id="away" time="Winter">
                Away from work
              </Title>
              <Text of={m.outside} />
              <Points of={m.likes} />
            </div>
          )}
          {m.next.length > 0 && (
            <div className={s.words}>
              <Title id="next" time="Winter">
                What comes next
              </Title>
              <Text of={m.next} />
            </div>
          )}
          {m.links.length > 0 && (
            <div className={s.words}>
              <Title id="contact" time="Winter">
                Contact
              </Title>
              <ul className={s.links}>
                {m.links.map((l, i) => (
                  <li key={i}>
                    <span>{l.kind}</span>
                    <a href={l.href}>
                      <bdi dir="ltr">{l.text}</bdi>
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      </main>
    </div>
  )
}
