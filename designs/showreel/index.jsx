import { useEffect, useMemo, useRef, useState } from 'react'
import { Space_Grotesk, Space_Mono, Syne } from 'next/font/google'
import { plainUrl } from '../../lib/format'
import Art from './Art'
import { build } from './model'
import { startReel, timecode } from './reel'
import s from './showreel.module.css'

const syne = Syne({ subsets: ['latin', 'latin-ext'], weight: 'variable', variable: '--font-syne' })
const grotesk = Space_Grotesk({ subsets: ['latin', 'latin-ext'], weight: 'variable', variable: '--font-grotesk' })
const mono = Space_Mono({ subsets: ['latin', 'latin-ext'], weight: ['400', '700'], variable: '--font-mono' })

// A title set in capitals to fill the frame. Each word is its own piece so it can slide out from behind
// the wipe; the line breaks for the three crops of the frame are all in the page and the CSS picks one.
function Title({ as: Tag = 'h2', fit, className = '', children }) {
  return (
    <Tag className={`${s.title} ${fit.latin ? s.crop : ''} ${className}`} style={fit.style} dir="auto">
      {fit.parts.map((p, i) => (
        <span key={i} className={s.piece}>
          {p.space && ' '}
          {[...p.br].map((c) => (
            <br key={c} className={s[`br_${c}`]} />
          ))}
          <span className={s.word} style={{ '--i': i % 5 }}>
            {p.t}
          </span>
        </span>
      ))}
      {children}
    </Tag>
  )
}

function Picture({ scene }) {
  if (scene.media?.video) return <video className={s.media} src={scene.media.src} muted loop playsInline aria-hidden="true" tabIndex={-1} />
  if (scene.media) return <img className={s.media} src={scene.media.src} alt="" />
  return <Art art={scene.art} />
}

const Out = ({ url, children }) => (url ? <a href={url}>{children || plainUrl(url)}</a> : children)

function More({ scene, open, onClose, closeRef }) {
  const m = scene.more
  return (
    <div className={s.more} id={`${scene.id}-more`} data-open={open || undefined} role="region" aria-label={`More about ${scene.name}`} data-panel>
      <button ref={closeRef} type="button" className={`${s.button} ${s.close}`} onClick={onClose}>
        Close
      </button>
      <h3 dir="auto">{scene.name}</h3>
      {(scene.who || scene.when) && <p className={s.fine}>{[scene.who, scene.when].filter(Boolean).join(', ')}</p>}
      {m.voices?.map(([label, texts]) => (
        <div key={label} className={s.voice}>
          {label && <h4>{label}</h4>}
          {texts.map((t, i) => (
            <p key={i} dir="auto">
              {t}
            </p>
          ))}
        </div>
      ))}
      {m.text?.map((t, i) => (
        <p key={i} dir="auto">
          {t}
        </p>
      ))}
      {m.list?.length > 0 && (
        <ul>
          {m.list.map((t, i) => (
            <li key={i} dir="auto">
              {t}
            </li>
          ))}
        </ul>
      )}
      {m.tags?.length > 0 && <p className={s.fine}>{m.tags.join(', ')}</p>}
      {m.url && (
        <p>
          <a href={m.url}>{plainUrl(m.url)}</a>
        </p>
      )}
    </div>
  )
}

function Rolled({ title, rows }) {
  if (!rows.length) return null
  return (
    <div className={s.also}>
      <h3>{title}</h3>
      <ul>
        {rows.map(([a, b, when, url], i) => (
          <li key={i}>
            <b dir="auto">
              <Out url={url}>{a}</Out>
            </b>
            <span dir="auto">{b}</span>
            <span>
              <bdi>{when}</bdi>
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}

export default function Showreel({ resume, settings }) {
  const reel = useMemo(() => build(resume, settings), [resume, settings])
  const { scenes, chapters } = reel
  const [live, setLive] = useState(false)
  const [current, setCurrent] = useState(0)
  const [open, setOpen] = useState(-1)
  const [still, setStill] = useState(false)
  const rootRef = useRef(null)
  const trackRef = useRef(null)
  const stageRef = useRef(null)
  const frameRef = useRef(null)
  const overlayRef = useRef(null)
  const codeRef = useRef(null)
  const lineRef = useRef(null)
  const headRef = useRef(null)
  const engine = useRef(null)
  const opener = useRef(null)
  const closeRef = useRef(null)
  const openRef = useRef(-1)

  // the page behind the reel is black too, so nothing else shows when it is pulled past its end
  useEffect(() => {
    const before = document.body.style.background
    document.body.style.background = reel.black
    return () => {
      document.body.style.background = before
    }
  }, [reel])

  useEffect(() => setLive(true), [])

  useEffect(() => {
    if (!live) return
    const all = [...frameRef.current.querySelectorAll('[data-scene]')]
    const marks = [...lineRef.current.querySelectorAll('[data-mark]')]
    const run = startReel({
      root: rootRef.current,
      track: trackRef.current,
      stage: stageRef.current,
      frame: frameRef.current,
      scenes: all,
      wipes: scenes.map((x) => x.wipe),
      overlay: overlayRef.current,
      code: codeRef.current,
      head: headRef.current,
      marks,
      rtl: reel.rtl,
      onScene: setCurrent,
    })
    engine.current = run
    // an address that names a scene opens the reel there
    const asked = scenes.findIndex((x) => `#${x.id}` === decodeURIComponent(window.location.hash))
    if (asked > 0) run.jump(asked)

    const onKey = (e) => {
      if (e.altKey || e.ctrlKey || e.metaKey) return
      if (openRef.current >= 0) return e.key === 'Escape' && setOpen(-1)
      const on = e.target.closest?.('button')
      const back = reel.rtl ? 'ArrowRight' : 'ArrowLeft'
      const fore = reel.rtl ? 'ArrowLeft' : 'ArrowRight'
      let d = 0
      if (['ArrowDown', 'PageDown', fore].includes(e.key) || (e.key === ' ' && !e.shiftKey && !on)) d = 1
      else if (['ArrowUp', 'PageUp', back].includes(e.key) || (e.key === ' ' && e.shiftKey && !on)) d = -1
      else if (e.key === 'Home') d = -2
      else if (e.key === 'End') d = 2
      if (!d) return
      e.preventDefault()
      if (Math.abs(d) === 2) run.jump(d > 0 ? scenes.length - 1 : 0)
      else run.step(d)
    }
    const onHide = () => setStill(document.hidden)
    window.addEventListener('keydown', onKey)
    document.addEventListener('visibilitychange', onHide)
    return () => {
      window.removeEventListener('keydown', onKey)
      document.removeEventListener('visibilitychange', onHide)
      run.stop()
      engine.current = null
    }
  }, [live, reel, scenes])

  // reading pauses the reel: the page will not scroll under an open panel
  useEffect(() => {
    openRef.current = open
    if (open < 0) {
      opener.current?.focus({ preventScroll: true })
      opener.current = null
      return
    }
    closeRef.current?.focus({ preventScroll: true })
    const panel = closeRef.current?.closest('[data-panel]')
    const hold = (e) => {
      if (!panel?.contains(e.target) || panel.scrollHeight <= panel.clientHeight + 1) e.preventDefault()
    }
    const away = (e) => !panel?.contains(e.target) && setOpen(-1)
    window.addEventListener('wheel', hold, { passive: false })
    window.addEventListener('touchmove', hold, { passive: false })
    window.addEventListener('click', away)
    return () => {
      window.removeEventListener('wheel', hold)
      window.removeEventListener('touchmove', hold)
      window.removeEventListener('click', away)
    }
  }, [open])

  // clips the person supplied stop when their scene is not on, and hold still for reduced motion
  useEffect(() => {
    if (!live) return
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    frameRef.current.querySelectorAll('video').forEach((v) => {
      const on = !calm && !still && open < 0 && !v.closest('[data-off]')
      if (on) v.play().catch(() => {})
      else v.pause()
    })
  }, [live, current, still, open])

  const read = (e, i) => {
    e.stopPropagation()
    engine.current?.rest()
    opener.current = e.currentTarget
    setOpen(i)
  }
  const go = (e, i) => {
    if (!engine.current || e.metaKey || e.ctrlKey || e.shiftKey) return
    e.preventDefault()
    setOpen(-1)
    engine.current.jump(i)
    window.history.replaceState(window.history.state, '', i ? `#${scenes[i].id}` : window.location.pathname + window.location.search)
  }
  // back to the top, and the bars close in again
  const replay = () => {
    const el = rootRef.current
    window.history.replaceState(window.history.state, '', window.location.pathname + window.location.search)
    engine.current?.rewind()
    el.removeAttribute('data-opening')
    void el.offsetWidth
    el.setAttribute('data-opening', '')
    lineRef.current.querySelector('a')?.focus({ preventScroll: true })
  }
  // tabbing into a scene that is not on brings the reel to it
  const onFocus = (e) => {
    if (!engine.current || !e.target.matches(':focus-visible')) return
    const el = e.target.closest('[data-scene]')
    if (el?.hasAttribute('data-off')) engine.current.jump(Number(el.dataset.scene))
  }
  // the line in the lower bar is a jog wheel for a hand on the mouse
  const drag = useRef(null)
  const onDown = (e) => {
    if (e.button) return
    drag.current = { x: e.clientX, on: false, id: e.pointerId }
  }
  const onMove = (e) => {
    const d = drag.current
    if (!d) return
    if (!d.on && Math.abs(e.clientX - d.x) > 5) {
      d.on = true
      setOpen(-1)
      lineRef.current.setPointerCapture(d.id)
    }
    if (d.on) engine.current?.scrub(e.clientX - lineRef.current.getBoundingClientRect().left)
  }
  const onUp = () => {
    const d = drag.current
    drag.current = null
    if (d?.on) {
      // the click that ends a drag is not a click on a mark
      const stop = (e) => {
        e.preventDefault()
        e.stopPropagation()
      }
      window.addEventListener('click', stop, { capture: true, once: true })
      setTimeout(() => window.removeEventListener('click', stop, { capture: true }), 0)
    }
  }

  const now = scenes[current]
  const nowChapter = chapters.find((c) => c.scenes.includes(current))

  const inside = (x, i) => {
    const button = x.more && (
      <button type="button" className={`${s.button} ${s.read}`} aria-expanded={open === i} aria-controls={`${x.id}-more`} aria-label={`Read more: ${x.name}`} onClick={(e) => read(e, i)}>
        Read more
      </button>
    )
    if (x.type === 'slate')
      return (
        <>
          <div className={s.pic}>
            <Title as="h1" fit={x.title} className={s.name} />
            {x.strips.length > 0 && (
              <ol className={s.strips} data-few={x.strips.length < 3 || undefined} aria-label="Showcases in this reel">
                {x.strips.map((t) => {
                  const at = scenes.indexOf(t)
                  return (
                    <li key={t.id} style={t.style}>
                      <a href={`#${t.id}`} onClick={(e) => go(e, at)}>
                        {t.media ? null : <Art art={t.art} slit={x.strips.length > 2} />}
                        <span dir="auto">{t.name}</span>
                      </a>
                    </li>
                  )
                })}
              </ol>
            )}
          </div>
          <div className={`${s.cred} ${s.slateCred}`}>
            {x.fields.length > 0 && (
              <dl>
                {x.fields.map(([k, v]) => (
                  <div key={k}>
                    <dt>{k}</dt>
                    <dd dir="auto">{v}</dd>
                  </div>
                ))}
              </dl>
            )}
            {x.line && <p dir="auto">{x.line}</p>}
          </div>
        </>
      )
    if (x.type === 'show')
      return (
        <>
          <div className={s.pic}>
            <Picture scene={x} />
            <Title fit={x.title} />
          </div>
          <div className={s.cred}>
            <p className={s.when}>
              <bdi>{x.when || x.kind}</bdi>
              {x.count[1] > 1 && (
                <span dir="ltr">
                  {x.count[0]} of {x.count[1]}
                </span>
              )}
            </p>
            {x.who && (
              <p className={s.who} dir="auto">
                {x.who}
              </p>
            )}
            {x.line && (
              <p className={s.result} dir="auto">
                {x.line}
              </p>
            )}
            {button}
          </div>
          {x.more && <More scene={x} open={open === i} onClose={() => setOpen(-1)} closeRef={open === i ? closeRef : null} />}
        </>
      )
    if (x.type === 'about')
      return (
        <>
          <div className={s.pic}>
            <h2 className={s.sr}>About</h2>
            <div className={s.rows} style={x.size}>
              {x.rows.map(([label, text], n) => (
                <div key={n} style={{ '--i': n, '--way': n % 2 ? 1 : -1 }}>
                  {label && <h3>{label}</h3>}
                  <p dir="auto">{text}</p>
                </div>
              ))}
            </div>
          </div>
          <div className={`${s.cred} ${s.aboutCred}`}>{button}</div>
          <More scene={x} open={open === i} onClose={() => setOpen(-1)} closeRef={open === i ? closeRef : null} />
        </>
      )
    if (x.type === 'roll')
      return (
        <div className={`${s.pic} ${s.rollPic}`}>
          <div className={s.rollIn} data-roll>
            <h2>{x.name}</h2>
            {x.groups.length > 0 && (
              <div className={s.groups}>
                {x.groups.map((g, n) => (
                  <div key={n}>
                    <h3 dir="auto">{g.name}</h3>
                    <ul>
                      {g.keywords.map((k, j) => (
                        <li key={j} dir="auto">
                          {k}
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            )}
            <Rolled title="Also worked as" rows={x.alsoWorked} />
            <Rolled title="Also made" rows={x.alsoMade} />
          </div>
        </div>
      )
    if (x.type === 'school')
      return (
        <div className={s.pic}>
          <div className={s.schoolIn} style={{ '--n': x.schools.length }}>
            <h2>Studied at</h2>
            {x.schools.map((e, n) => (
              <div key={n}>
                <h3 dir="auto">
                  <Out url={e.url}>{e.name}</Out>
                </h3>
                {(e.what || e.when) && (
                  <p dir="auto">
                    {e.what}
                    {e.what && e.when && ', '}
                    <bdi>{e.when}</bdi>
                  </p>
                )}
              </div>
            ))}
            {x.others.length > 0 && <p className={s.others}>{x.others.map((o) => o.filter(Boolean).join(', ')).join('; ')}</p>}
          </div>
        </div>
      )
    return (
      <>
        <div className={s.pic}>
          <Art art={x.art} />
          <Title fit={x.title} />
        </div>
        <div className={`${s.cred} ${s.endCred}`}>
          {x.links.length > 0 && (
            <ul data-many={x.links.length > 4 || undefined}>
              {x.links.map((l, n) => (
                <li key={n}>
                  <a href={l.url}>
                    <span>{l.label}</span>
                    <b>{l.text}</b>
                  </a>
                </li>
              ))}
            </ul>
          )}
          <button type="button" className={`${s.button} ${s.replay}`} onClick={replay}>
            Replay the reel
          </button>
        </div>
      </>
    )
  }

  return (
    <div
      ref={rootRef}
      className={`${s.root} ${syne.variable} ${grotesk.variable} ${mono.variable}`}
      style={reel.root}
      dir={reel.rtl ? 'rtl' : undefined}
      data-live={live || undefined}
      data-still={still || open >= 0 || undefined}
      data-opening=""
    >
      <main ref={trackRef} className={s.track}>
        <div ref={stageRef} className={s.stage}>
          <div className={s.field} aria-hidden="true" />
          <header className={s.top}>
            <span dir="auto">{reel.name}</span>
            <span>
              {now.part}
              {nowChapter.scenes.length > 1 && ` ${nowChapter.scenes.indexOf(current) + 1}/${nowChapter.scenes.length}`}
            </span>
          </header>

          <div ref={frameRef} className={s.frame} onFocus={onFocus}>
            {scenes.map((x, i) => (
              <section key={x.id} id={x.id} data-scene={i} className={`${s.scene} ${s[x.type]} ${x.lighter ? s.lighter : ''}`} style={x.style}>
                {inside(x, i)}
              </section>
            ))}
            <svg ref={overlayRef} className={s.overlay} aria-hidden="true">
              <rect style={{ display: 'none' }} />
              <polygon style={{ display: 'none' }} />
              <circle style={{ display: 'none' }} fill="none" />
            </svg>
          </div>

          <footer className={s.low}>
            <div className={s.info}>
              <span ref={codeRef} className={s.code}>
                {timecode(0)}
              </span>
              <span className={s.now} dir="auto">
                {now.cue || now.name}
              </span>
            </div>
            <nav ref={lineRef} className={s.line} aria-label="Chapters" onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}>
              <ol>
                {chapters.map((c) => (
                  <li key={c.scenes[0]} style={{ '--n': c.scenes.length }}>
                    {c.scenes.map((i) => (
                      <a
                        key={i}
                        data-mark
                        href={`#${scenes[i].id}`}
                        draggable={false}
                        aria-current={i === current ? 'step' : undefined}
                        aria-label={`${c.part}: ${scenes[i].name}`}
                        title={scenes[i].name}
                        data-past={i <= current || undefined}
                        style={{ '--c': reel.colors[i] }}
                        onClick={(e) => go(e, i)}
                      />
                    ))}
                    <span aria-hidden="true">{c.part}</span>
                  </li>
                ))}
              </ol>
              <i ref={headRef} className={s.head} aria-hidden="true" />
            </nav>
          </footer>
        </div>
      </main>
    </div>
  )
}
