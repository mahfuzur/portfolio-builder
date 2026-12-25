import { useEffect, useMemo, useRef, useState } from 'react'
import { Bricolage_Grotesque, Figtree } from 'next/font/google'
import { build, SHOWN, whereText } from './model'
import { createHelix } from './helix'
import s from './helix.module.css'

const figtree = Figtree({ subsets: ['latin'], weight: 'variable', variable: '--font-figtree', adjustFontFallback: false })
const bricolage = Bricolage_Grotesque({ subsets: ['latin'], weight: 'variable', variable: '--font-bricolage', adjustFontFallback: false })

const HEX = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i
const COLORS = ['page', 'text', 'skill', 'work', 'rung', 'facing']

// roughly how wide the longest unbreakable part of a name is, in letters
const longest = (name) =>
  Math.max(4, ...name.split(/[\s-]+/).map((w) => (/[\p{sc=Han}\p{sc=Hiragana}\p{sc=Katakana}\p{sc=Hangul}]/u.test(w) ? Math.min(Array.from(w).length, 4) * 1.8 : Array.from(w).length)))

// dates and the page's own English keep their order inside a right-to-left page
const Ltr = ({ children, keep }) => (
  <bdi dir="ltr" className={keep ? s.keep : undefined}>
    {children}
  </bdi>
)

const Sr = ({ children }) => <span className={s.sr}>{children}</span>

// The space between the strands in one row, and the point its rung is drawn at.
// Until the drawing starts, and when it cannot, this is a plain flat rung.
const Step = ({ id, a, b }) => (
  <span className={s.step} aria-hidden="true">
    <i data-mark={id} className={`${a ? '' : s.openA} ${b ? '' : s.openB}`} />
  </span>
)

function Skill({ skill, chosen, onChoose }) {
  return (
    <button type="button" className={s.pick} aria-pressed={chosen === skill.id} onClick={() => onChoose(chosen === skill.id ? null : skill.id)}>
      {skill.name}
    </button>
  )
}

function Work({ r }) {
  // the second and third rung of one piece of work name it in short
  if (r.again)
    return (
      <p className={s.again}>
        <span aria-hidden="true">{r.title ? `${r.title}, again` : 'The same work'}</span>
        <Sr>{r.name}</Sr>
      </p>
    )
  return (
    <>
      {r.title && (
        <p className={r.lead ? s.title : s.of}>
          {r.lead && r.url ? <a href={r.url}>{r.title}</a> : r.title}
          <Sr>{r.text || r.when ? ': ' : ''}</Sr>
        </p>
      )}
      {r.lead && r.when && (
        <p className={s.when}>
          <Ltr>{r.when}</Ltr>
        </p>
      )}
      {r.text && <p>{r.text}</p>}
      {r.lead && r.tags?.length > 0 && <p className={s.tags}>{r.tags.join(', ')}</p>}
    </>
  )
}

function Pair({ r, over, quiet, chosen, onChoose }) {
  const lit = r.skill && chosen === r.skill.id
  return (
    <li className={`${s.pair} ${over ? s.over : ''}`} data-chosen={lit ? '' : undefined}>
      <div className={s.left}>
        {r.study ? (
          <>
            <p className={s.course}>{r.study.url ? <a href={r.study.url}>{r.study.name}</a> : r.study.name}</p>
            {(r.study.at || r.study.when) && (
              <p className={s.when}>
                {r.study.at}
                {r.study.at && r.study.when && ', '}
                <Ltr keep>{r.study.when}</Ltr>
              </p>
            )}
            <Sr>{r.title ? ', followed by: ' : ''}</Sr>
          </>
        ) : r.skill ? (
          <>
            <Skill skill={r.skill} chosen={chosen} onChoose={onChoose} />
            <Sr>, used for: </Sr>
          </>
        ) : (
          <>
            {!quiet && <p className={s.none}>no skill named</p>}
            <Sr>{quiet ? 'No skill named, for: ' : ', for: '}</Sr>
          </>
        )}
      </div>
      <Step id={r.id} a={r.skill || r.study} b={!r.study || r.title} />
      <div className={s.right}>
        {r.study ? (
          r.title && (
            <>
              <p className={s.title}>{r.title}</p>
              {r.when && (
                <p className={s.when}>
                  <Ltr>from {r.when}</Ltr>
                </p>
              )}
            </>
          )
        ) : (
          <Work r={r} />
        )}
      </div>
    </li>
  )
}

export default function DoubleHelix({ resume, settings }) {
  const m = useMemo(() => build(resume, settings), [resume, settings])
  const [live, setLive] = useState(false)
  const [full, setFull] = useState({}) // genes read in full
  const [chosen, setChosen] = useState(null)
  const rootRef = useRef(null)
  const svgRef = useRef(null)
  const stripRef = useRef(null)
  const helix = useRef(null)

  const colors = settings?.colors || {}
  const style = { '--longest': longest(m.name) }
  for (const k of COLORS) if (typeof colors[k] === 'string' && HEX.test(colors[k])) style[`--${k}`] = colors[k]

  // every rung there is to draw: the pairs, then the flat ladder of skills
  const rungs = [
    ...m.genes.flatMap((g) => g.rungs.map((r) => ({ id: String(r.id), a: Boolean(r.skill || r.study), b: Boolean(!r.study || r.title), skill: r.skill?.id }))),
    ...m.groups.flatMap((g) => g.skills.map((k) => ({ id: `s${k.id}`, a: true, b: k.count > 0, skill: k.id, flat: true }))),
  ]
  const quiet = !m.strand.length // nothing to say about missing skills when there are none at all
  const bare = quiet && !m.genes.some((g) => g.study)

  useEffect(() => {
    const before = document.body.style.background
    document.body.style.background = getComputedStyle(rootRef.current).getPropertyValue('--page')
    return () => {
      document.body.style.background = before
    }
  }, [])

  useEffect(() => {
    const quietly = window.matchMedia('(prefers-reduced-motion: reduce)')
    const start = () => {
      helix.current?.stop()
      helix.current = createHelix({ root: rootRef.current, svg: svgRef.current, strip: stripRef.current, still: quietly.matches })
    }
    start()
    setLive(true)
    quietly.addEventListener('change', start)
    document.fonts?.ready.then(() => helix.current?.measure())
    return () => {
      quietly.removeEventListener('change', start)
      helix.current?.stop()
      helix.current = null
    }
  }, [m])

  useEffect(() => {
    helix.current?.measure()
  }, [live, full])

  useEffect(() => {
    helix.current?.choose(chosen)
    if (chosen === null) return
    const onKey = (e) => e.key === 'Escape' && setChosen(null)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [chosen, live])

  // go to the next or the previous rung that carries the chosen skill
  const step = (dir) => {
    const rows = [...rootRef.current.querySelectorAll(`.${s.pair}[data-chosen]`)].filter((el) => el.offsetParent)
    const line = window.innerHeight * 0.46
    const at = rows.map((el) => {
      const b = el.querySelector('[data-mark]').getBoundingClientRect()
      return b.top + b.height / 2 - line
    })
    let i = dir > 0 ? at.findIndex((y) => y > 6) : at.findLastIndex((y) => y < -6)
    if (i < 0) i = dir > 0 ? 0 : rows.length - 1
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (rows.length) window.scrollBy({ top: at[i], behavior: calm ? 'auto' : 'smooth' })
  }

  const drag = (e) => {
    if (e.type === 'pointerdown') e.currentTarget.setPointerCapture(e.pointerId)
    if (e.buttons === 1) helix.current?.jump(e.clientY)
  }

  // following a skill opens every gene that has more of it than it shows
  const choose = (id) => {
    setChosen(id)
    const hidden = id === null ? [] : m.genes.filter((g) => g.rungs.some((r, i) => i >= SHOWN && r.skill?.id === id))
    if (hidden.length) setFull((f) => ({ ...f, ...Object.fromEntries(hidden.map((g) => [g.id, true])) }))
  }

  const picked = chosen === null ? null : m.strand[chosen]
  const pairProps = { quiet, chosen, onChoose: choose }

  return (
    <div
      ref={rootRef}
      dir={m.rtl ? 'rtl' : 'ltr'}
      className={`${s.root} ${figtree.variable} ${bricolage.variable}`}
      style={style}
      data-live={live ? '' : undefined}
      data-bare={bare ? '' : undefined}
      data-picked={picked ? '' : undefined}
    >
      <svg ref={svgRef} className={s.field} aria-hidden="true" focusable="false">
        <path data-part="teeth" className={s.teeth} />
        <path data-part="back1" className={s.strandA} />
        <path data-part="back2" className={s.strandB} />
        {rungs.map((r) => (
          <g
            key={r.id}
            className={s.rung}
            data-pair={r.id}
            data-a={r.a ? 'full' : 'hollow'}
            data-b={r.b ? 'full' : 'hollow'}
            data-skill={r.skill}
            data-flat={r.flat ? '' : undefined}
            data-chosen={chosen !== null && r.skill === chosen ? '' : undefined}
          >
            <path className={s.bar} />
            <path className={s.inner} />
            <path className={s.bar} />
            <path className={s.inner} />
          </g>
        ))}
        <path data-part="gap" className={s.gap} />
        <path data-part="front1" className={s.strandA} />
        <path data-part="front2" className={s.strandB} />
        {/* the sockets on the strands: shown for the pair that is looked at, and wherever an end is empty */}
        {rungs.map((r) => (
          <g key={r.id} data-ends={r.id}>
            <circle className={r.a ? s.endA : s.endOpen} />
            <circle className={r.b ? s.endB : s.endOpen} />
          </g>
        ))}
      </svg>

      <nav className={s.skip} aria-label="Go to">
        <ul>
          {m.genes.map((g) => (
            <li key={g.id}>
              <a href={`#${g.id}`}>{g.name}</a>
            </li>
          ))}
          {m.groups.length > 0 && (
            <li>
              <a href="#every-skill">Every skill</a>
            </li>
          )}
          {(m.links.length > 0 || m.more.length > 0) && (
            <li>
              <a href="#loose-ends">{m.links.length ? 'Contact' : 'More'}</a>
            </li>
          )}
        </ul>
      </nav>

      <main>
        <header className={s.top} data-zone="top">
          <div className={s.open} data-open="top">
            <h1>{m.name}</h1>
            {m.meta.length > 0 && (
              <p className={s.meta}>
                {m.meta.map((t) => (
                  <span key={t}>{t}</span>
                ))}
              </p>
            )}
            {m.lead && <p className={s.lead}>{m.lead}</p>}
            {m.about.length > 0 && (
              <div className={s.about}>
                {m.about.map((p, i) => (
                  <p key={i}>{p}</p>
                ))}
              </div>
            )}
          </div>
        </header>

        <div className={`${s.gene} ${s.probe}`} aria-hidden="true">
          <span data-probe="" />
        </div>

        {m.genes.length > 0 && (
          <div className={s.key} aria-hidden="true">
            <span>{quiet ? '' : 'Skill'}</span>
            <span>{quiet ? 'Work' : 'Work that used it'}</span>
          </div>
        )}

        {m.genes.map((g) => {
          const rest = g.rungs.length - SHOWN
          return (
            <section key={g.id} id={g.id} className={s.gene} tabIndex={-1} aria-labelledby={`${g.id}-name`} data-full={full[g.id] ? '' : undefined}>
              <div className={s.head}>
                <div className={s.who}>
                  <h2 id={`${g.id}-name`}>{g.url ? <a href={g.url}>{g.name}</a> : g.name}</h2>
                  {g.role && <p className={s.role}>{g.role}</p>}
                  {g.when && (
                    <p className={s.when}>
                      <Ltr>{g.when}</Ltr>
                    </p>
                  )}
                </div>
                {g.text && <p className={s.said}>{g.text}</p>}
              </div>
              <ol className={s.pairs}>
                {g.rungs.map((r, i) => (
                  <Pair key={r.id} r={r} over={i >= SHOWN} {...pairProps} />
                ))}
              </ol>
              {rest > 0 && (
                <button type="button" className={s.more} aria-expanded={Boolean(full[g.id])} onClick={() => setFull((f) => ({ ...f, [g.id]: !f[g.id] }))}>
                  {full[g.id] ? 'Fold the sequence' : `Read the full sequence: ${rest} more`}
                </button>
              )}
            </section>
          )
        })}

        {m.groups.length > 0 && (
          <section id="every-skill" className={s.ladder} tabIndex={-1} aria-labelledby="every-skill-name" data-zone="ladder">
            <div className={`${s.gene} ${s.ladderHead}`}>
              <h2 id="every-skill-name">Every skill, once</h2>
            </div>
            {m.groups.map((g, i) => (
              <div key={i} className={s.gene}>
                <div className={s.head}>{g.name && <h3>{g.name}</h3>}</div>
                <ul className={s.pairs}>
                  {g.skills.map((k) => (
                    <li key={k.id} className={s.pair}>
                      <div className={s.left}>
                        <Skill skill={k} chosen={chosen} onChoose={choose} />
                      </div>
                      <Step id={`s${k.id}`} a b={k.count > 0} />
                      <div className={`${s.right} ${k.count ? '' : s.none}`}>
                        <Sr>: </Sr>
                        <p>
                          <Ltr>{whereText(k)}</Ltr>
                        </p>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </section>
        )}

        <footer id="loose-ends" className={s.foot} data-zone="foot" tabIndex={-1}>
          <div className={s.open} data-open="foot">
            {m.more.length > 0 && (
              <dl className={s.notes} data-count={m.more.length}>
                {m.more.map(([name, text]) => (
                  <div key={name} className={text.length > 320 ? s.long : undefined}>
                    <dt>{name}</dt>
                    <dd>{text}</dd>
                  </div>
                ))}
              </dl>
            )}
            {m.links.length > 0 && (
              <>
                <h2>Contact</h2>
                <ul className={s.links}>
                  {m.links.map((l, i) => (
                    <li key={i} data-link={i % 2 ? 'b' : 'a'}>
                      <a href={l.href}>
                        <span>{l.name}</span>
                        <bdi>{l.text}</bdi>
                      </a>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </div>
        </footer>
      </main>

      <svg ref={stripRef} className={s.strip} aria-hidden="true" focusable="false" onPointerDown={drag} onPointerMove={drag}>
        <rect data-part="here" className={s.here} rx="3" />
        <path data-part="ticks" className={s.ticks} />
        <path data-part="s1" className={s.lineA} />
        <path data-part="s2" className={s.lineB} />
        <path data-part="markline" className={s.markline} />
        <path data-part="mark" className={s.mark} />
      </svg>

      <div className={s.follow} role="status">
        {picked && (
          <div>
            <p>
              <b>{picked.name}</b>
              <Ltr>{whereText(picked)}</Ltr>
            </p>
            {picked.count > 1 && (
              <>
                <button type="button" onClick={() => step(-1)} aria-label={`Previous pair with ${picked.name}`}>
                  <Arrow up />
                </button>
                <button type="button" onClick={() => step(1)} aria-label={`Next pair with ${picked.name}`}>
                  <Arrow />
                </button>
              </>
            )}
            <button type="button" className={s.clear} onClick={() => setChosen(null)}>
              Clear
            </button>
          </div>
        )}
      </div>
    </div>
  )
}

const Arrow = ({ up }) => (
  <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
    <path d={up ? 'M8 14V2M3 7l5-5 5 5' : 'M8 2v12M3 9l5 5 5-5'} fill="none" stroke="currentColor" strokeWidth="2" />
  </svg>
)
