import { useEffect, useMemo, useRef, useState } from 'react'
import { Andika, Noto_Sans, Noto_Sans_Arabic, Noto_Sans_Hebrew, Schoolbell } from 'next/font/google'
import { ems } from './alphabet'
import { Board } from './engine'
import { figure } from './figures'
import { plan } from './lessons'
import css from './blackboard.module.css'

const hand = Schoolbell({ subsets: ['latin'], weight: '400', variable: '--hand' })
const read = Andika({ subsets: ['latin', 'latin-ext'], weight: '400', variable: '--read' })
// scripts the other two cannot write; the browser only fetches these when the page needs them
const noto = Noto_Sans({ subsets: ['cyrillic', 'greek', 'vietnamese', 'devanagari'], weight: '400', variable: '--noto', preload: false })
const arabic = Noto_Sans_Arabic({ subsets: ['arabic'], weight: '400', variable: '--noto-arabic', preload: false })
const hebrew = Noto_Sans_Hebrew({ subsets: ['hebrew'], weight: '400', variable: '--noto-hebrew', preload: false })
const FONTS = [hand, read, noto, arabic, hebrew].map((f) => f.variable).join(' ')

const COLORS = { slate: '#1b2924', white: '#f3f0e4', yellow: '#f4d46a', blue: '#98cae0', pink: '#f3a49c' }
const CHALKS = ['white', 'yellow', 'blue', 'pink']
const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i

const cursor = (tool, colors) => {
  if (!tool) return undefined
  const svg =
    tool === 'eraser'
      ? "<svg xmlns='http://www.w3.org/2000/svg' width='96' height='56'><rect x='3' y='4' width='90' height='20' rx='4' fill='#c99a62'/><rect x='3' y='22' width='90' height='30' rx='4' fill='#565b5f'/><rect x='3' y='44' width='90' height='8' rx='4' fill='#b9bab2' fill-opacity='.6'/></svg>"
      : `<svg xmlns='http://www.w3.org/2000/svg' width='44' height='44'><path d='M4 4L36 32' stroke='#101' stroke-opacity='.35' stroke-width='13' stroke-linecap='round'/><path d='M5 5L34 30' stroke='${colors[tool]}' stroke-width='9' stroke-linecap='round'/></svg>`
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}") ${tool === 'eraser' ? '48 28, grab' : '4 4, crosshair'}`
}

// Handwriting: drawn stroke by stroke. The element keeps the real text.
// lines: [{ t, join }] when the line breaks are ours to choose.
function Write({ as: Tag = 'p', className = '', lines, style, children, ...data }) {
  const props = Object.fromEntries(Object.entries(data).map(([k, v]) => [`data-${k}`, v]))
  return (
    <Tag className={`${css.write} ${className}`} data-write="" dir="auto" style={style} {...props}>
      {lines ? lines.map((l, i) => <span key={i} data-line="">{l.t}{i < lines.length - 1 ? l.join : ''}</span>) : children}
    </Tag>
  )
}

// Reading text: put down word by word.
const Say = ({ as: Tag = 'p', className = '', color, children }) => (
  <Tag className={`${css.say} ${className}`} data-text="" data-color={color} dir="auto">
    {children}
  </Tag>
)

// A drawing. Its box decides its shape. The printed copy inside is what shows when the board cannot run.
function Fig({ name, className = '', dur, box: [w, h] = [120, 120] }) {
  return (
    <div className={`${css.fig} ${className}`} data-fig={name} data-dur={dur} aria-hidden="true">
      <svg className={css.printed} viewBox={`0 0 ${w} ${h}`}>
        {figure(name, w, h).map((m, i) =>
          m.t ? (
            <text key={i} x={m.x} y={m.y} fontSize={m.s} textAnchor={m.a ? 'middle' : 'start'} fill={`var(--${m.c || 'white'})`}>
              {m.t}
            </text>
          ) : (
            <path key={i} d={m.d} stroke={`var(--${m.c || 'white'})`} strokeWidth={m.w || 3} />
          )
        )}
      </svg>
    </div>
  )
}

const Live = ({ name }) => <canvas className={css.live} data-live={name} aria-hidden="true" />

// Someone's own words, handwritten large. Longer ones are written smaller, and past 220
// characters they are set in the reading face.
function Aloud({ text, small }) {
  if (text.length > 220) return <Say className={css.roomy}>{text}</Say>
  const size = [css.loud, css.mid, css.soft][Math.min(2, (text.length <= 70 ? 0 : text.length <= 140 ? 1 : 2) + (small ? 1 : 0))]
  return (
    <Write className={size} dur={Math.min(3.5, 0.8 + text.length * 0.02)}>
      {text}
    </Write>
  )
}

// A handwritten title, underlined in yellow when it leads somewhere.
function Title({ as = 'h3', url, className, dur, children }) {
  const title = (
    <Write as={as} className={className} dur={dur} color={url ? 'yellow' : undefined} style={url ? { '--w': ems(children).toFixed(2) } : undefined}>
      {url ? <a href={url}>{children}</a> : children}
    </Write>
  )
  if (!url) return title
  return (
    <div className={css.linked}>
      {title}
      <Fig name="thin" className={css.thin} dur="0.15" box={[200, 8]} />
    </div>
  )
}

function Scene({ id, lesson, small, className = '', label, children }) {
  return (
    <section id={id} className={css.scene} data-scene="" data-lesson={lesson} data-lesson-small={small} aria-label={label}>
      <div className={css.panel}>
        <canvas className={css.ink} data-ink="" aria-hidden="true" />
        <div className={`${css.lay} ${className}`}>{children}</div>
      </div>
    </section>
  )
}

const Points = ({ items }) =>
  items.length > 0 && (
    <ul className={css.points}>
      {items.map((t, i) => (
        <li key={i}>
          <Fig name="tick" className={css.tick} dur="0.12" box={[18, 18]} />
          <Say>{t}</Say>
        </li>
      ))}
    </ul>
  )

// ---------- the boards ----------

const Hello = ({ m }) => (
  <Scene id="hello" className={`${css.hello} ${m.beside ? css.beside : css.across} ${m.rtl ? css.rtl : ''}`} label="Hello">
    <Write className={css.hi} dur="0.35" color="blue">
      {m.greeting}
    </Write>
    <Write as="h1" className={css.name} lines={m.name} dur="2.8" steady="" weight="0.066" style={{ '--em': m.widest, '--n': ((m.name.length * m.spacing) / 0.95).toFixed(2), '--lead': m.spacing }} />
    <Fig name="swash" className={css.swash} dur="0.35" box={[600, 30]} />
    <div className={css.sky}>
      <Live name="flight" />
    </div>
    {(m.label || m.where || m.lead) && (
      <div className={css.lead}>
        {m.label && (
          <Write className={css.label} dur="0.7">
            {m.label}
          </Write>
        )}
        {m.where && (
          <Write className={css.where} dur="0.4" color="blue">
            {m.where}
          </Write>
        )}
        {m.lead && <Say>{m.lead}</Say>}
      </div>
    )}
    <Fig name="invite" className={`${css.invite} ${css.byMouse}`} dur="1.1" box={[260, 118]} />
    <Fig name="inviteTouch" className={`${css.invite} ${css.byTouch}`} dur="1.1" box={[260, 118]} />
  </Scene>
)

const Why = ({ m }) => (
  <Scene id="why" lesson="0.2" className={`${css.why} ${m.answer.length > 220 ? css.lengthy : ''}`} label={m.question === 'Why?' ? 'Why I do this' : 'Who I am'}>
    <Write as="h2" className={css.question} dur="1" weight="0.07">
      {m.question}
    </Write>
    <Fig name="ask" className={css.ask} dur="0.4" box={[150, 90]} />
    <div className={css.answer}>
      {m.answer && <Aloud text={m.answer} />}
      {m.rest.map((t, i) => (m.answer ? <Say key={i} className={css.aside}>{t}</Say> : <Aloud key={i} text={t} small={m.rest.length > 1} />))}
    </div>
  </Scene>
)

const Place = ({ stop }) =>
  stop.at && (
    <Say className={css.at} color={stop.url ? 'yellow' : 'blue'}>
      {stop.url ? <a href={stop.url}>{stop.at}</a> : stop.at}
    </Say>
  )

const Path = ({ m }) => {
  const n = m.stops.length
  return (
    <Scene id="path" lesson={Math.min(2.4, 0.4 + n * 0.4)} small="0.5" className={css.path} label="How I got here">
      <Write as="h2" className={css.h2} dur="0.9">
        How I got here
      </Write>
      <div className={`${css.journey} ${n > 4 ? css.tight : n < 3 ? css.few : ''}`} style={{ '--cols': n === 1 ? 3 : m.per + 1, '--rows': m.rows }} data-journey="">
        <Live name="career" />
        {Array.from({ length: m.rows }, (_, r) => (
          <div key={r} className={css.track} data-track="" style={{ '--r': r * 3 + 2 }} aria-hidden="true" />
        ))}
        <ol>
          {m.stops.map((s, i) => {
            const r = Math.floor(i / m.per)
            const j = i % m.per
            // rows run to and fro, the way one long line would be drawn
            return (
              <li key={i} data-stop={r} style={{ '--i': n === 1 ? 2 : (r % 2 ? m.per - 1 - j : j) + 1, '--r': r * 3 + (j % 2 ? 1 : 3) }} className={j % 2 ? css.above : css.below}>
                <div className={css.date}>
                  {s.cap && <Fig name="cap" className={css.cap} dur="0.4" box={[64, 44]} />}
                  {s.when && (
                    <Write className={css.when} color="yellow" dur="0.35">
                      {s.when}
                    </Write>
                  )}
                </div>
                <div className={css.told}>
                <Write as="h3" className={css.stop} dur="0.6">
                  {s.title}
                </Write>
                <Place stop={s} />
                {s.text && <Say className={css.stopText}>{s.text}</Say>}
                {m.roomy && <Points items={s.points} />}
                </div>
              </li>
            )
          })}
        </ol>
      </div>
    </Scene>
  )
}

const Notes = ({ stops }) => (
  <Scene id="path-more" lesson="0.2" className={css.more} label="What I did there">
    <Write as="h2" className={css.h2} dur="0.9">
      What I did there
    </Write>
    <div className={css.columns}>
      {stops.map((s, i) => (
        <article key={i}>
          {s.when && (
            <Write className={css.when} color="yellow" dur="0.3">
              {s.when}
            </Write>
          )}
          <Write as="h3" className={css.stop} dur="0.6">
            {[s.title, s.at].filter(Boolean).join(', ')}
          </Write>
          <Points items={s.points} />
        </article>
      ))}
    </div>
  </Scene>
)

const Life = ({ m }) => (
  <Scene id="life" lesson="0.25" className={`${css.life} ${m.text ? '' : css.noText}`} label="Life outside work">
    <div>
      <Write as="h2" className={css.h2} dur="1">
        Life outside work
      </Write>
      {m.text && <Aloud text={m.text} small />}
      {m.more.length > 0 && <Say className={css.aside}>Also: {m.more.join(', ')}</Say>}
    </div>
    <ul className={css.things} data-n={m.things.length}>
      {m.things.map((t, i) => (
        <li key={i}>
          <Fig name={t.figure} className={css.thing} dur="1" box={[200, 200]} />
          {t.name && (
            <Write className={css.thingName} dur="0.5">
              {t.name}
            </Write>
          )}
          {t.note && (
            <Say className={css.small} color="blue">
              {t.note}
            </Say>
          )}
        </li>
      ))}
    </ul>
  </Scene>
)

const Side = ({ m }) => (
  <Scene id="side" lesson="0.25" className={css.side} label="On the side">
    <Write className={css.h3} color="blue" dur="0.5">
      On the side
    </Write>
    <Write as="h2" className={m.name.length <= 22 ? css.sideName : m.name.length <= 50 ? css.sideLong : css.mid} dur="1.5" weight="0.066" style={{ '--em': Math.max(2.5, ...m.name.split(/\s+/).map((t) => ems(t))).toFixed(2) }}>
      {m.name}
    </Write>
    <Fig name={m.figure} className={css.sideFig} dur="1.2" box={[260, 260]} />
    <div className={css.sideText}>
      {m.description && <Say className={css.roomy}>{m.description}</Say>}
      {m.url && (
        <a className={css.see} href={m.url}>
          <Write as="span" dur="0.5" color="yellow">
            Go and see it
          </Write>
          <Fig name="under" className={css.under} dur="0.2" box={[220, 14]} />
        </a>
      )}
    </div>
  </Scene>
)

const How = ({ m }) => {
  const title = m.text || m.steps.length ? 'How I work' : 'What I want next'
  return (
    <Scene id="how" lesson="0.3" className={css.how} label={title}>
      <Write as="h2" className={css.h2} dur="0.8">
        {title}
      </Write>
      {m.steps.length > 0 && (
        <ol className={css.steps} data-n={m.steps.length} style={{ '--steps': m.steps.length }}>
          {m.steps.map((t, i) => (
            <li key={i}>
              {i > 0 && <Fig name="ask" className={css.then} dur="0.3" box={[90, 60]} />}
              <Fig name={t.figure} className={css.stepFig} dur="1" box={[170, 170]} />
              <Write className={m.steps.length > 2 ? css.stop : css.soft} dur="1">
                {t.text}
              </Write>
            </li>
          ))}
        </ol>
      )}
      {m.text && (
        <div className={css.oneStep}>
          <Fig name={m.figure} className={css.stepFig} dur="1" box={[170, 170]} />
          <div>
            <Aloud text={m.text} />
          </div>
        </div>
      )}
      {m.next && (
        <div className={css.next}>
          {title === 'How I work' && (
            <>
              <Write as="h3" className={css.h3} color="blue" dur="0.5">
                What I want next
              </Write>
              <Fig name="ask" className={css.nextArrow} dur="0.3" box={[90, 60]} />
            </>
          )}
          <div>
            <Aloud text={m.next} small={title === 'How I work'} />
          </div>
        </div>
      )}
    </Scene>
  )
}

const Example = ({ p }) => (
  <article data-short={p.text.length < 90 || undefined}>
    <Fig name={p.figure} className={css.sketch} dur="0.8" />
    <div>
      <Title url={p.url} className={css.jobTitle} dur="0.7">
        {p.name}
      </Title>
      {(p.when || p.note) && (
        <Say className={css.small} color="blue">
          {p.when && <span data-color="yellow">{p.when}</span>}
          {p.when && p.note ? '  ' : ''}
          {p.note}
        </Say>
      )}
      {p.text && <Say className={css.situation}>{p.text}</Say>}
    </div>
  </article>
)

const Glossary = ({ skills }) => (
  <dl className={css.kit}>
    {skills.map((k, i) => (
      <div key={i}>
        <Say as="dt" color="yellow">
          {k.name}
        </Say>
        {k.keywords.length > 0 && <Say as="dd">{k.keywords.join(', ')}</Say>}
      </div>
    ))}
  </dl>
)

const Work = ({ m }) => {
  const n = m.examples.length
  if (!n)
    return (
      <Scene id="work" lesson="0.15" className={css.more} label="What I work with">
        <Write as="h2" className={css.h2} dur="0.8">
          What I work with
        </Write>
        <div className={css.wideKit}>
          <Glossary skills={m.skills} />
        </div>
      </Scene>
    )
  return (
    <Scene id="work" lesson="0.15" className={`${css.work} ${m.skills.length ? '' : css.noKit} ${n > 3 ? css.many : ''}`} label="Worked examples">
      <div className={css.workSide}>
        <Write as="h2" className={css.workTitle} dur="0.8">
          {n > 1 ? 'Worked examples' : 'A worked example'}
        </Write>
        {m.skills.length > 0 && <Glossary skills={m.skills} />}
      </div>
      <div className={css.jobs}>
        {m.examples.map((p, i) => (
          <Example key={i} p={p} />
        ))}
      </div>
    </Scene>
  )
}

const MoreWork = ({ list }) => (
  <Scene id="work-more" lesson="0.15" className={css.more} label="More worked examples">
    <Write as="h2" className={css.h2} dur="0.8">
      {list.length > 1 ? 'More examples' : 'One more example'}
    </Write>
    <div className={`${css.jobs} ${css.columns}`}>
      {list.map((p, i) => (
        <Example key={i} p={p} />
      ))}
    </div>
  </Scene>
)

const Turn = ({ m, onPhoto }) => (
  <Scene id="turn" className={`${css.turn} ${m.links.length ? '' : css.noLinks}`} label="Your turn">
    <Write as="h2" className={css.your} dur="1" weight="0.066">
      Your turn.
    </Write>
    {m.links.length > 0 && (
      <div className={css.links} data-many={m.links.length > 5 || undefined} style={{ '--count': Math.min(6, m.links.length) }}>
        <Say>Say hello. This is where to find me:</Say>
        <ul>
          {m.links.map((l, i) => (
            <li key={i}>
              <a className={css.big} href={l.href} style={{ '--w': ems(l.text).toFixed(2) }}>
                <Write as="span" dur="0.7" color="yellow">
                  {l.text}
                </Write>
                <Fig name="under" className={css.under} dur="0.2" box={[320, 14]} />
              </a>
            </li>
          ))}
        </ul>
      </div>
    )}
    <div className={css.plotWrap}>
      <Fig name="plot" className={css.plot} dur="1.4" box={[560, 260]} />
      <div className={`${css.plotTools} ${css.solid}`}>
        <p>What you draw stays in your browser. If you like it, take it with you.</p>
        <button type="button" className={css.pill} onClick={onPhoto}>
          Keep a photo of the board
        </button>
      </div>
    </div>
  </Scene>
)

export default function Blackboard({ resume, settings }) {
  const m = useMemo(() => plan(resume, settings), [resume, settings])
  const colors = useMemo(() => {
    const own = settings?.colors || {}
    return Object.fromEntries(Object.entries(COLORS).map(([k, v]) => [k, HEX.test(own[k] || '') ? own[k] : v]))
  }, [settings])
  const rootRef = useRef(null)
  const board = useRef(null)
  const nav = useRef(null)
  const [scene, setScene] = useState('hello')
  const [erased, setErased] = useState(false)
  const [tool, setTool] = useState(null) // null | 'eraser' | a chalk colour

  useEffect(() => {
    const b = new Board(rootRef.current, { colors, onScene: setScene, onErased: setErased })
    board.current = b
    b.start()
    // with a mouse the chalk is already in your hand; on touch it would block scrolling
    if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) setTool('white')
    return () => {
      board.current = null
      b.destroy()
    }
  }, [m, colors])

  useEffect(() => {
    board.current?.setTool(tool === 'eraser' ? 'eraser' : tool && 'chalk', tool)
  }, [tool, m, colors])

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && setTool(null)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  // the page behind the board is slate too, so nothing else shows when it is pulled past its end
  useEffect(() => {
    const before = document.body.style.background
    document.body.style.background = colors.slate
    return () => {
      document.body.style.background = before
    }
  }, [colors])

  // on a narrow rail, keep the current lesson in sight
  useEffect(() => {
    const el = nav.current
    const now = el?.querySelector('[aria-current]')
    if (now && el.scrollWidth > el.clientWidth) el.scrollTo({ left: now.offsetLeft - (el.clientWidth - now.offsetWidth) / 2 })
  }, [scene])

  const go = (e, id) => {
    e.preventDefault()
    window.history.replaceState(window.history.state, '', `#${id}`)
    board.current?.goto(id)
  }
  const pick = (t) => setTool((cur) => (cur === t ? null : t))
  const keepPhoto = () => {
    board.current?.photo()?.toBlob((blob) => {
      if (!blob) return
      const a = document.createElement('a')
      a.href = URL.createObjectURL(blob)
      a.download = 'blackboard.png'
      a.click()
      setTimeout(() => URL.revokeObjectURL(a.href), 2000)
    })
  }

  const { all } = m
  const boards = {
    why: () => <Why key="why" m={all.why} />,
    path: () => [<Path key="path" m={all.path} />, all.path.notes.length > 0 && <Notes key="path-more" stops={all.path.notes} />],
    life: () => <Life key="life" m={all.life} />,
    side: () => <Side key="side" m={all.side} />,
    how: () => <How key="how" m={all.how} />,
    work: () => [<Work key="work" m={all.work} />, all.work.more.length > 0 && <MoreWork key="work-more" list={all.work.more} />],
    turn: () => <Turn key="turn" m={all.turn} onPhoto={keepPhoto} />,
  }
  const lesson = m.rail.findIndex(([, , covers]) => covers.includes(scene))

  return (
    <div
      ref={rootRef}
      className={`${css.root} ${FONTS}`}
      data-tool={tool || 'none'}
      style={{ ...Object.fromEntries(Object.entries(colors).map(([k, v]) => [`--${k}`, v])), '--cursor': cursor(tool, colors) }}
    >
      <noscript>
        <style>{`.${css.lay}{animation:none!important}.${css.tray}>*,.${css.pill}{visibility:hidden!important}`}</style>
      </noscript>
      <div className={css.board} aria-hidden="true">
        <canvas data-el="slate" className={css.layer} />
        <canvas data-el="ghost" className={css.layer} />
      </div>

      <header className={css.rail} data-el="rail">
        <nav aria-label="Lessons on the board" ref={nav}>
          {m.rail.map(([id, name], i) => (
            <a key={id} href={`#${id}`} onClick={(e) => go(e, id)} aria-current={i === lesson ? 'true' : undefined}>
              {id === 'turn' && <span className={css.wideOnly}>Your </span>}
              {id === 'turn' ? <span className={css.lastWord}>turn</span> : name}
            </a>
          ))}
        </nav>
        <span className={css.count} aria-hidden="true">
          lesson {Math.max(0, lesson) + 1} of {m.rail.length}
        </span>
      </header>

      <main>
        <Hello m={m.hello} />
        {m.order.map((id) => boards[id]())}
      </main>

      <canvas data-el="dust" className={`${css.layer} ${css.dust}`} aria-hidden="true" />
      <div data-el="felt" className={css.felt} aria-hidden="true"><i /></div>
      <div data-el="hand" className={css.hand} aria-hidden="true"><i /></div>
      <div className={css.frame} aria-hidden="true" />

      <div className={css.tray} data-el="tray" role="toolbar" aria-label="Chalk tray: draw on the board">
        <canvas data-el="crumbs" className={css.crumbs} aria-hidden="true" />
        <div className={css.sticks}>
          {CHALKS.map((c) => (
            <button key={c} type="button" aria-label={`${c[0].toUpperCase()}${c.slice(1)} chalk`} title={`${c} chalk`} aria-pressed={tool === c} style={{ '--c': `var(--${c})` }} onClick={() => pick(c)}><i /></button>
          ))}
        </div>
        <button type="button" className={css.block} aria-label="Eraser" title="Eraser" aria-pressed={tool === 'eraser'} onClick={() => pick('eraser')}><i /></button>
        <p className={css.hint} aria-live="polite">
          {tool === null && <span className={css.idle}>Pick up a chalk to draw</span>}
          {tool && <span className={css.byMouse}>{tool === 'eraser' ? 'Drag to wipe the board' : 'Drag anywhere to draw'}</span>}
          {tool && <span className={css.byTouch}>{tool === 'eraser' ? 'Tap the eraser again to scroll' : 'Tap the chalk again to scroll'}</span>}
        </p>
        <button type="button" className={css.again} data-show={erased || undefined} tabIndex={erased ? 0 : -1} onClick={() => board.current?.rewrite()}>
          Write it again
        </button>
      </div>
    </div>
  )
}
