import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { startWalk } from './engine'
import { fonts } from './fonts'
import { fitBanner, fitName } from './lettering'
import { buildWalk, readSettings } from './model'
import { Bag, Caption, Page, Patch, Rail, Satchel } from './Pieces'
import { hour } from './scene'
import s from './side-scroller.module.css'

const SHOWN = 14 // badges in the row before the rest become a number

const addTo = (id) => (set) => (set.has(id) ? set : new Set(set).add(id))
const hash = () => {
  try {
    return decodeURIComponent(window.location.hash.slice(1))
  } catch {
    return ''
  }
}

export default function SideScroller({ resume, settings }) {
  const set = useMemo(() => readSettings(settings), [settings])
  const walk = useMemo(() => buildWalk(resume, set), [resume, set])
  const [ready, setReady] = useState(false)
  const [broken, setBroken] = useState(false)
  const [page, setPage] = useState(false)
  const [bag, setBag] = useState(false)
  const [padded, setPadded] = useState(false)
  const [stage, setStage] = useState(0)
  const [furthest, setFurthest] = useState(0)
  const [current, setCurrent] = useState({ stop: 0 })
  const [found, setFound] = useState(() => new Set())
  const [opened, setOpened] = useState(() => new Set())
  const [arch, setArch] = useState(null)
  const root = useRef(null)
  const band = useRef(null)
  const canvas = useRef(null)
  const letters = useRef(null)
  const rail = useRef(null)
  const engine = useRef(null)

  useEffect(() => {
    let gone = false
    const quiet = window.matchMedia('(prefers-reduced-motion: reduce)')
    const begin = async () => {
      const face = getComputedStyle(root.current).getPropertyValue('--sign').trim()
      const text = getComputedStyle(root.current).getPropertyValue('--text').trim()
      const words = walk.name + walk.stages.map((x) => x.title).join('') + walk.stops.map((x) => x.plank).join('') + walk.banner + 'A…'
      // the signs are painted once, so their letters have to be here first; but nobody waits long for a font
      await Promise.race([
        Promise.all([document.fonts.load(`700 20px ${face}`, words), document.fonts.load(`800 20px ${face}`, words), document.fonts.load(`600 20px ${text}`, words)]).catch(() => {}),
        new Promise((r) => setTimeout(r, 2500)),
      ])
      if (gone) return
      const at = hash()
      const from = walk.stages.findIndex((x) => x.id === at)
      try {
        engine.current = startWalk({
          canvas: canvas.current,
          walk,
          settings: set,
          face,
          reduced: quiet.matches,
          from,
          tell: {
            stop: (i) => setCurrent({ stop: i }),
            parcel: (id) => {
              setOpened(addTo(id))
              setCurrent((c) => ({ parcel: id, after: c.stop ?? c.after }))
            },
            badge: (id) => setFound(addTo(id)),
            stage: (i) => {
              setStage(i)
              setFurthest((n) => Math.max(n, i))
              if (hash() !== 'page') window.history.replaceState(window.history.state, '', `#${encodeURIComponent(walk.stages[i].id)}`)
            },
            progress: (i, part) => rail.current?.style.setProperty('--at', ((i + part) / walk.stages.length).toFixed(4)),
            arch: (a) =>
              setArch({
                ...a,
                name: fitName(walk.name, face, a.width - 24 * a.scale, a.board),
                line: walk.banner && fitBanner(walk.banner, text, a.width - 116 * a.scale, a.banner - 6 * a.scale, Math.min(22, (a.scale < 0.8 ? 24 : 20) * a.scale)),
              }),
            lettering: (x, there) => {
              const el = letters.current
              if (!el) return
              el.style.visibility = there ? 'visible' : 'hidden'
              if (there) el.style.transform = `translate3d(${x.toFixed(1)}px,0,0)`
            },
            satchel: () => (walk.badges.length || walk.parcels.length) && setBag(true),
            back: () => setBag(false),
            pad: setPadded,
          },
        })
      } catch {
        // no canvas: the page to read says everything the walk does
        setBroken(true)
        setPage(true)
      }
      if (at === 'page') setPage(true)
      setReady(true)
    }
    begin()
    const again = () => {
      engine.current?.end()
      begin()
    }
    quiet.addEventListener('change', again)
    return () => {
      gone = true
      quiet.removeEventListener('change', again)
      engine.current?.end()
      engine.current = null
    }
  }, [walk, set])

  useEffect(() => {
    const onHash = () => {
      const at = hash()
      setPage(at === 'page')
      const i = walk.stages.findIndex((x) => x.id === at)
      if (i >= 0) engine.current?.goStage(i)
    }
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [walk])

  useEffect(() => {
    engine.current?.pause(page || bag)
  }, [page, bag, ready])

  // the page behind takes the mat's colour, so nothing else shows when it is pulled past its end
  const mat = hour(walk.stages[page ? 0 : stage].t, set.colors).mat
  useEffect(() => {
    const before = document.body.style.background
    return () => {
      document.body.style.background = before
    }
  }, [])
  useEffect(() => {
    document.body.style.background = mat
  }, [mat])

  const turnTo = (reading) => {
    setPage(reading)
    window.history.replaceState(window.history.state, '', reading ? '#page' : `#${encodeURIComponent(walk.stages[stage].id)}`)
    requestAnimationFrame(() => {
      window.scrollTo(0, 0)
      if (reading) root.current?.querySelector('main h1')?.focus({ preventScroll: true })
      else band.current?.focus({ preventScroll: true })
    })
  }
  const closeBag = useCallback(() => setBag(false), [])

  // after a click with a mouse the keys belong to the walker again; from the keyboard, focus stays where it is
  const toBand = (e) => e?.detail > 0 && band.current?.focus({ preventScroll: true })

  const parcel = current.parcel && walk.parcels.find((p) => p.id === current.parcel)
  const here = current.stop ?? current.after // the signpost read last, even while a parcel is open
  const signs = walk.stops.length - 1
  const step = (n, e) => {
    engine.current?.goStop(here + n)
    toBand(e)
  }
  const go = (i, e) => {
    engine.current?.goStage(i)
    toBand(e)
  }
  // a held button walks; pressed from a keyboard or by a screen reader it goes to the next signpost
  const holding = (dir) => ({
    onPointerDown: (e) => {
      e.currentTarget.setPointerCapture?.(e.pointerId)
      engine.current?.hold(e.pointerId, dir)
    },
    onPointerUp: (e) => engine.current?.hold(e.pointerId),
    onPointerCancel: (e) => engine.current?.hold(e.pointerId),
    onLostPointerCapture: (e) => engine.current?.hold(e.pointerId),
    onContextMenu: (e) => e.preventDefault(),
    onClick: (e) => e.detail === 0 && step(dir === 'forward' ? 1 : -1),
  })

  const got = walk.badges.filter((b) => found.has(b.id))
  const hasBag = walk.badges.length + walk.parcels.length > 0
  const entries = parcel ? parcel.entries : walk.stops[here].entries
  const [left, right] = walk.dir === 'rtl' ? ['forward', 'back'] : ['back', 'forward']
  const style = { '--mat': mat }
  for (const k of ['coat', 'ink', 'grass', 'earth']) style[`--${k}`] = set.colors[k]

  return (
    <div ref={root} className={`${s.root} ${fonts}`} dir={walk.dir} style={style} data-ready={ready || undefined} data-page={page || undefined}>
      <noscript>
        <style>{`.${s.page}{max-height:none!important;visibility:visible!important}.${s.walk}{display:none!important}`}</style>
      </noscript>

      {/* the page to read has a main of its own; the stylesheet never shows the two at once */}
      <div className={s.walk} role="main">
        <div className={s.above}>
          <Caption id={parcel ? parcel.id : here} entries={entries}>
            {!parcel && walk.stops[here].kind === 'start' && (
              <div className={s.said}>
                <p className={`${s.how} ${s.en}`}>
                  <span className={s.byKey}>
                    {padded ? (
                      <>
                        Push the stick {walk.dir === 'rtl' ? 'left' : 'right'} to walk. The south button jumps for a parcel, and the shoulders change stage.
                      </>
                    ) : (
                      <>
                        Hold <kbd>{walk.dir === 'rtl' ? '←' : '→'}</kbd> to walk. Signposts open here as you pass them.
                        {walk.parcels.length > 0 && (
                          <>
                            {' '}
                            <kbd>Space</kbd> jumps for a parcel.
                          </>
                        )}
                      </>
                    )}
                  </span>
                  <span className={s.byHand}>Hold {walk.dir === 'rtl' ? '←' : '→'} at the bottom to walk. Signposts open here as you pass them{walk.parcels.length > 0 && ', and a jump catches a parcel'}.</span>
                </p>
              </div>
            )}
          </Caption>
          <div className={s.tools}>
            {signs > 0 && (
              <div className={s.pager} role="group" aria-label="Signposts">
                <button type="button" aria-label="Previous signpost" disabled={here === 0} onClick={(e) => step(-1, e)}>
                  <Arrow back />
                </button>
                <span className={s.en}>{here ? `Sign ${here} of ${signs}` : 'Start'}</span>
                <button type="button" aria-label="Next signpost" disabled={here === signs} onClick={(e) => step(1, e)}>
                  <Arrow />
                </button>
              </div>
            )}
            <a
              className={s.link}
              href="#page"
              onClick={(e) => {
                e.preventDefault()
                turnTo(true)
              }}
            >
              Read as page
            </a>
          </div>
        </div>

        <div ref={band} className={s.band} tabIndex={0} role="group" aria-label="The walk. Arrow keys walk, Space jumps, S opens the satchel.">
          <canvas ref={canvas} aria-hidden="true" />
          <div ref={letters} className={s.letters}>
            <h1
              dir="auto"
              style={arch && { top: arch.top, height: arch.board, width: arch.width, marginLeft: -arch.width / 2, fontSize: arch.name.size }}
            >
              {(arch?.name.rows || [walk.name]).map((t, i) => (
                <span key={i}>{t} </span>
              ))}
            </h1>
            {arch?.line && (
              <p
                dir="auto"
                aria-hidden="true"
                style={{ top: arch.top + arch.board + 18 * arch.scale, height: arch.banner, width: arch.width, marginLeft: -arch.width / 2, fontSize: arch.line.size }}
              >
                {arch.line.rows.map((t, i) => (
                  <span key={i}>{t}</span>
                ))}
              </p>
            )}
          </div>
          <svg className={s.lip} viewBox="0 0 1200 12" preserveAspectRatio="none" aria-hidden="true">
            <path d="M0 0H1200V7L1040 5.5L860 8L640 6L450 8.5L250 6L90 8L0 6.5Z" />
          </svg>
          <svg className={`${s.lip} ${s.low}`} viewBox="0 0 1200 12" preserveAspectRatio="none" aria-hidden="true">
            <path d="M0 12H1200V5L1010 6.5L800 4L590 6.5L380 4.5L170 6.5L0 4.5Z" />
          </svg>
        </div>

        <div className={s.below}>
          <Rail stages={walk.stages} stage={stage} furthest={furthest} onGo={go} railRef={rail} />
          <div className={s.carry}>
            {hasBag && (
              <button type="button" className={s.bagButton} onClick={() => setBag(true)}>
                <Bag />
                <span>
                  Satchel
                  {walk.badges.length > 0 && (
                    <small className={s.en}>
                      {got.length} of {walk.badges.length}
                    </small>
                  )}
                </span>
              </button>
            )}
            {walk.badges.length > 0 && (
              <ul className={s.row} aria-hidden="true">
                {got.slice(-SHOWN).map((b) => (
                  <li key={b.id}>
                    <Patch badge={b} size={34} />
                  </li>
                ))}
                {got.length > SHOWN && <li className={s.more}>+{got.length - SHOWN}</li>}
                {walk.badges.slice(got.length, SHOWN).map((b, i) => (
                  <li key={`slot${i}`} className={s.slot} />
                ))}
              </ul>
            )}
            <p className={`${s.keys} ${s.en}`} aria-hidden="true">
              <kbd>←</kbd>
              <kbd>→</kbd> walk <kbd>Space</kbd> jump{hasBag && <> <kbd>S</kbd> satchel</>}
            </p>
          </div>
          <div className={s.hands}>
            <button type="button" aria-label={left === 'forward' ? 'Walk on' : 'Walk back'} {...holding(left)}>
              <Arrow back={walk.dir !== 'rtl'} />
            </button>
            <button type="button" aria-label={right === 'forward' ? 'Walk on' : 'Walk back'} {...holding(right)}>
              <Arrow back={walk.dir === 'rtl'} />
            </button>
            {hasBag && (
              <button type="button" className={s.handBag} onClick={() => setBag(true)}>
                <Bag />
                {walk.badges.length > 0 ? <span>{got.length}<i> of {walk.badges.length}</i></span> : <span className={s.sr}>Satchel</span>}
              </button>
            )}
            <button
              type="button"
              className={s.jump}
              onPointerDown={() => engine.current?.leap()}
              onContextMenu={(e) => e.preventDefault()}
              onClick={(e) => e.detail === 0 && engine.current?.leap()}
            >
              Jump
            </button>
          </div>
        </div>
      </div>

      <Page walk={walk} colors={set.colors} onBack={ready && !broken ? () => turnTo(false) : null} />

      {bag && (
        <Satchel
          walk={walk}
          found={found}
          opened={opened}
          onClose={closeBag}
          onOpen={(id) => {
            setOpened(addTo(id))
            engine.current?.openParcel(id)
          }}
        />
      )}
    </div>
  )
}

// Points along the walk: forwards, or back. Mirrored by the stylesheet when the walk runs right to left.
const Arrow = ({ back }) => (
  <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" className={back ? s.arrowBack : s.arrow}>
    <path d="M3.5 9.5H12V4L21 12L12 20V14.5H3.5Z" />
  </svg>
)
