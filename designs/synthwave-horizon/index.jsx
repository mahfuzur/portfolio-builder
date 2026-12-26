import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { FONTS } from './fonts'
import { dirOf, isLatin, makeModel } from './model'
import s from './synthwave.module.css'

const cx = (...list) => list.filter(Boolean).join(' ')
const Text = ({ as: Tag = 'p', children, ...rest }) => (
  <Tag dir={dirOf(children)} {...rest}>
    {children}
  </Tag>
)

// Paragraphs, small headings and points, with points gathered into lists.
function Blocks({ blocks, as: Head = 'h4' }) {
  const out = []
  blocks.forEach((b, i) => {
    if (b.li) {
      const open = out[out.length - 1]
      if (open?.list) open.list.push(b.li)
      else out.push({ list: [b.li] })
    } else out.push({ ...b, key: i })
  })
  return out.map((b, i) =>
    b.list ? (
      <ul key={i} className={s.points}>
        {b.list.map((t, k) => (
          <Text as="li" key={k}>
            {t}
          </Text>
        ))}
      </ul>
    ) : b.h ? (
      <Text as={Head} key={i} className={s.small}>
        {b.href ? <a href={b.href}>{b.h}</a> : b.h}
      </Text>
    ) : (
      <Text key={i}>{b.p}</Text>
    )
  )
}

const Rows = ({ rows }) => (
  <ul className={s.rows}>
    {rows.map((r, i) => (
      <li key={i}>
        {r.when && (
          <bdi dir="ltr" className={s.when}>
            {r.when}
          </bdi>
        )}
        <Text as="b">{r.title}</Text>
        {r.sub && <Text as="span">{r.sub}</Text>}
        {r.href && <a href={r.href}>See it</a>}
      </li>
    ))}
  </ul>
)
// Skills are signed like destinations.
const Places = ({ places }) => (
  <ul className={s.places} data-many={places.length > 8 || undefined}>
    {places.map((p, i) => (
      <li key={i}>
        <svg viewBox="0 0 16 16" aria-hidden="true">
          <path d="M8 15V3M2.5 8.2 8 2.5l5.5 5.7" />
        </svg>
        <Text as="span">{p}</Text>
      </li>
    ))}
  </ul>
)
const Links = ({ links }) => (
  <ul className={s.links}>
    {links.map((l, i) => (
      <li key={i}>
        <a href={l.href}>
          <span>{l.label}</span>
          <b dir="ltr">{l.text}</b>
        </a>
      </li>
    ))}
  </ul>
)

// Everything one board says. `whole` is the reading panel and the plain page: nothing left out.
function Words({ item, whole, head: Head = 'h3' }) {
  const { kind } = item
  const blocks = whole ? item.blocks : item.short
  return (
    <>
      <header>
        {item.when && (
          <p className={s.when}>
            <bdi dir="ltr">{item.when}</bdi>
          </p>
        )}
        {kind !== 'contact' && <Text as={Head}>{item.title}</Text>}
        {item.sub && <Text className={s.sub}>{item.sub}</Text>}
      </header>
      {(blocks.length > 0 || item.rows || item.places?.length > 0 || item.links) && (
        <div className={s.body} data-body>
          {item.links && <Links links={item.links} />}
          {item.rows && <Rows rows={item.rows} />}
          {item.places?.length > 0 && <Places places={item.places} />}
          {/* right under an h2: in the reading panel, and on the contact board, which has no title of its own */}
          <Blocks blocks={blocks} as={Head === 'h2' || kind === 'contact' ? 'h3' : 'h4'} />
        </div>
      )}
      {item.tags?.length > 0 && (
        <ul className={s.tags}>
          {item.tags.map((t, i) => (
            <Text as="li" key={i}>
              {t}
            </Text>
          ))}
        </ul>
      )}
    </>
  )
}

function Board({ item, live, alone, onRead }) {
  return (
    <article className={s.board} data-board data-kind={item.kind} data-alone={alone || undefined} dir={item.kind === 'contact' ? 'ltr' : dirOf(item.title)}>
      <Words item={item} whole={!live} />
      {(item.link || live) && (
        <footer data-more={item.more || undefined} data-link={item.link ? '' : undefined}>
          {item.link && (
            <a className={s.go} href={item.link.href}>
              {item.link.text}
            </a>
          )}
          {live && (
            <button type="button" className={s.read} onClick={() => onRead(item)}>
              Read on<span className={s.sr}>: {item.title}</span>
            </button>
          )}
        </footer>
      )}
    </article>
  )
}

function Panel({ item, onClose }) {
  const ref = useRef(null)
  useEffect(() => {
    const el = ref.current
    el.showModal()
    // the road stays where it is while something is being read
    const hold = (e) => e.target === el && e.preventDefault()
    el.addEventListener('wheel', hold, { passive: false })
    el.addEventListener('touchmove', hold, { passive: false })
    return () => {
      el.removeEventListener('wheel', hold)
      el.removeEventListener('touchmove', hold)
    }
  }, [])
  return (
    <dialog ref={ref} className={s.panel} aria-label={item.title} onClose={onClose} onClick={(e) => e.target === ref.current && ref.current.close()}>
      <div dir={item.kind === 'contact' ? 'ltr' : dirOf(item.title)} data-kind={item.kind}>
        <button type="button" className={s.close} onClick={() => ref.current.close()}>
          Back to the road
        </button>
        <Words item={item} whole head="h2" />
        {item.link && (
          <a className={s.go} href={item.link.href}>
            {item.link.text}
          </a>
        )}
      </div>
    </dialog>
  )
}

export default function SynthwaveHorizon({ resume, settings }) {
  const model = useMemo(() => makeModel(resume, settings), [resume, settings])
  // 'plain' is what the server sends, and what stays without scripts or WebGL; 'live' is the drive
  const [mode, setMode] = useState('plain')
  const [phase, setPhase] = useState('wait') // wait, then ready
  const [here, setHere] = useState({ section: -1, start: true })
  const [reading, setReading] = useState(null)
  const root = useRef(null)
  const stage = useRef(null)
  const canvas = useRef(null)
  const drive = useRef(null)
  const live = mode === 'live'

  useEffect(() => {
    let ok = false
    try {
      const probe = document.createElement('canvas').getContext('webgl2')
      ok = Boolean(probe)
      probe?.getExtension('WEBGL_lose_context')?.loseContext()
    } catch {}
    if (ok) setMode('live')
    else setPhase('ready')
  }, [])

  const { colors } = model
  useEffect(() => {
    const was = document.body.style.background
    document.body.style.background = colors.night
    return () => {
      document.body.style.background = was
    }
  }, [colors.night])

  useEffect(() => {
    if (!live) return
    let gone = false
    const giveUp = () => {
      if (gone) return
      setMode('plain')
      setPhase('ready')
    }
    import('./drive')
      .then(({ startDrive }) => {
        if (gone) return
        drive.current = startDrive({
          root: root.current,
          stage: stage.current,
          canvas: canvas.current,
          model,
          onReady: () => setPhase('ready'),
          onLost: giveUp,
          onHere: (section, start) => setHere({ section, start }),
        })
      })
      .catch(giveUp)
    return () => {
      gone = true
      drive.current?.stop()
      drive.current = null
    }
  }, [live, model])

  const travel = (id) => (e) => {
    if (drive.current?.goSection(id)) e.preventDefault()
  }
  const read = useCallback((item) => setReading(item), [])

  const vars = Object.fromEntries(Object.entries(colors).map(([k, v]) => [`--${k}`, v]))
  const at = model.sections[here.section]
  return (
    <div ref={root} id="top" className={cx(s.root, FONTS)} data-mode={mode} data-phase={phase} data-start={here.start || undefined} style={vars}>
      <div className={s.flat} aria-hidden="true">
        <i className={s.sun} />
        <i className={s.grid} />
      </div>
      {live && <canvas ref={canvas} className={s.canvas} aria-hidden="true" />}

      {model.sections.length > 0 && (
        <div className={s.bar}>
          <a className={s.home} href="#top" onClick={travel('top')} dir={dirOf(model.name)}>
            {model.name}
          </a>
          <span className={s.now} aria-hidden="true">
            {at?.title}
          </span>
          <nav aria-label="Horizons">
            {model.sections.map((sec, i) => (
              <a
                key={sec.id}
                href={`#${sec.id}`}
                onClick={travel(sec.id)}
                data-state={i === here.section ? 'here' : i < here.section ? 'passed' : 'ahead'}
                aria-current={live && i === here.section ? 'location' : undefined}
              >
                <i aria-hidden="true" />
                <span>{sec.title}</span>
              </a>
            ))}
          </nav>
        </div>
      )}

      <main ref={stage} className={s.stage}>
        <div className={s.sky}>
          <h1 data-name dir={dirOf(model.name)}>
            {model.name}
          </h1>
          <p data-line className={cx(s.line, !isLatin(model.line) && s.plainLine)} dir={dirOf(model.line)}>
            {model.line}
          </p>
        </div>
        {model.sections.map((sec) => (
          <section key={sec.id} id={sec.id} aria-labelledby={`${sec.id}-sign`} data-count={Math.min(sec.items.length, 3)}>
            <h2 id={`${sec.id}-sign`}>{sec.title}</h2>
            {sec.items.map((item, i) => (
              <Board key={i} item={item} live={live} alone={sec.items.length === 1} onRead={read} />
            ))}
          </section>
        ))}
      </main>

      {live && model.sections.length > 0 && (
        <p className={s.hint}>
          Scroll to drive
          <svg viewBox="0 0 24 22" aria-hidden="true">
            <path d="m4 3 8 7 8-7M4 11l8 7 8-7" />
          </svg>
        </p>
      )}
      {reading && <Panel item={reading} onClose={() => setReading(null)} />}
    </div>
  )
}
