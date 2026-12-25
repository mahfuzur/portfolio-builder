import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { plainUrl } from '../../lib/format'
import { buildModel, isForeign, isRtl } from './model'
import { layChart } from './chart'
import { startVoyage } from './voyage'
import { Ground, Ink } from './Sheet'
import { Cartouche, Hand, Ship, Symbol } from './marks'
import { fontVars } from './fonts'
import s from './atlas.module.css'

const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i
const COLORS = ['paper', 'ink', 'sea', 'land', 'route', 'border']
const useBrowserLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect

const lang = (text) => ({ dir: isRtl(text) ? 'rtl' : undefined, 'data-foreign': isForeign(text) || undefined })

// The capitals of the cartouche are as large as the longest word of the name lets them be.
function nameSize(name) {
  const longest = Math.max(...name.split(/(?<=-)|\s+/).map((w) => [...w].length))
  const lines = Math.ceil([...name].length / 16)
  return { '--big': Math.min(1, 8.4 / Math.max(longest, 1), lines > 3 ? 0.72 : 1).toFixed(3) }
}

function Blocks({ blocks }) {
  const out = []
  blocks.forEach((b, i) => {
    if (b.kind === 'p') return out.push(<p key={i}>{b.text}</p>)
    const lastOne = out[out.length - 1]
    const item = <li key={i}>{b.text}</li>
    if (lastOne?.type === 'ul') out[out.length - 1] = <ul key={lastOne.key}>{[...lastOne.props.children, item]}</ul>
    else out.push(<ul key={i}>{[item]}</ul>)
  })
  return out
}

export default function OldAtlas({ resume, settings }) {
  const m = useMemo(() => buildModel(resume, settings), [resume, settings])
  const [live, setLive] = useState(false)
  const [world, setWorld] = useState(null)
  const [trip, setTrip] = useState({ reached: 0, stop: 0, overview: false, moved: false, open: null })
  const [leaf, setLeaf] = useState(0)
  const [list, setList] = useState(false) // the Voyages list, on a phone
  const root = useRef(null)
  const win = useRef(null)
  const layer = useRef(null)
  const ship = useRef(null)
  const legs = useRef([])
  const years = useRef([])
  const frames = { cart: useRef(null), reader: useRef(null), key: useRef(null), imprint: useRef(null) }
  const noteEl = useRef(null)
  const voyage = useRef(null)
  const kept = useRef(null)
  const listButton = useRef(null)
  const listHead = useRef(null)
  const panel = useRef(null)

  const style = {}
  for (const k of COLORS) if (HEX.test(settings?.colors?.[k] || '')) style[`--${k}`] = settings.colors[k]
  const paper = style['--paper'] || '#ead9b5'

  useEffect(() => {
    const before = document.body.style.background
    document.body.style.background = paper
    return () => {
      document.body.style.background = before
    }
  }, [paper])

  // The page arrives as a plain itinerary. Once the types are here it becomes the chart.
  useEffect(() => {
    let gone = false
    const css = getComputedStyle(root.current)
    const face = (k) => css.getPropertyValue(k).trim()
    const all = JSON.stringify(resume)
    const wait = [
      document.fonts.load(`20px ${face('--oa-caps')}`),
      document.fonts.load(`20px ${face('--oa-fell')}`),
      document.fonts.load(`italic 20px ${face('--oa-fell')}`),
      ...(isForeign(all) ? [document.fonts.load(`20px ${face('--oa-noto')}`, all), document.fonts.load(`20px ${face('--oa-arabic')}`, all), document.fonts.load(`20px ${face('--oa-hebrew')}`, all)] : []),
    ]
    Promise.race([Promise.allSettled(wait), new Promise((r) => setTimeout(r, 2500))]).then(() => !gone && setLive(true))
    return () => {
      gone = true
    }
  }, [resume])

  // Measures the framed texts at their real size, then lays the chart out round them.
  const lay = useCallback(() => {
    const el = win.current
    if (!el) return
    const w = root.current.clientWidth
    const h = root.current.clientHeight
    const kind = w < 640 || h < 520 ? 'phone' : w < 1000 ? 'tablet' : 'desktop'
    root.current.dataset.kind = kind
    const css = getComputedStyle(root.current)
    const pen = document.createElement('canvas').getContext('2d')
    const stack = (k) => `${css.getPropertyValue(k)}, ${css.getPropertyValue('--oa-noto')}, ${css.getPropertyValue('--oa-arabic')}, serif`
    const FACE = { caps: ['', stack('--oa-caps'), 0.03], fell: ['', stack('--oa-fell'), 0], sea: ['italic ', stack('--oa-fell'), 0.16] }
    const measure = (text, size, font) => {
      const [slant, family, gap] = FACE[font]
      pen.font = `${slant}${size}px ${family}`
      return pen.measureText(text).width + [...text].length * gap * size
    }
    const sizes = {}
    for (const [k, ref] of Object.entries(frames)) sizes[k] = ref.current ? { w: ref.current.offsetWidth, h: ref.current.offsetHeight } : { w: 0, h: 0 }
    const now = new Date()
    kept.current = voyage.current?.state() || kept.current
    setWorld(layChart({ m, kind, view: { w: el.clientWidth, h: el.clientHeight }, sizes, now: now.getFullYear() + now.getMonth() / 12, measure }))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [m])

  useBrowserLayoutEffect(() => {
    if (!live) return
    lay()
    let size = [root.current.clientWidth, root.current.clientHeight]
    let timer = 0
    const watch = new ResizeObserver(() => {
      const next = [root.current.clientWidth, root.current.clientHeight]
      if (next[0] === size[0] && next[1] === size[1]) return
      const slight = next[0] === size[0] && Math.abs(next[1] - size[1]) < 130
      size = slight ? size : next
      clearTimeout(timer)
      if (slight) voyage.current?.resize(win.current.clientWidth, win.current.clientHeight)
      else timer = setTimeout(lay, 180)
    })
    watch.observe(root.current)
    return () => {
      clearTimeout(timer)
      watch.disconnect()
    }
  }, [live, lay])

  useBrowserLayoutEffect(() => {
    if (!world) return
    const v = startVoyage({
      win: win.current,
      layer: layer.current,
      ship: ship.current,
      legs,
      years,
      world,
      view: { w: win.current.clientWidth, h: win.current.clientHeight },
      phone: world.kind === 'phone',
      reduced: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
      resume: kept.current,
      on: setTrip,
    })
    voyage.current = v
    return () => {
      kept.current = v.state()
      v.stop()
    }
  }, [world])

  useBrowserLayoutEffect(() => setLeaf(0), [trip.open])
  useBrowserLayoutEffect(() => {
    voyage.current?.note(trip.open ? noteEl.current : null)
  }, [trip.open, leaf, world])

  // the margin keeps the place that is open in sight
  useEffect(() => {
    const item = panel.current?.querySelector('[aria-current]')
    if (!item || !panel.current.clientHeight) return
    const a = item.getBoundingClientRect()
    const b = panel.current.getBoundingClientRect()
    if (a.top < b.top) panel.current.scrollTop += a.top - b.top - 12
    else if (a.bottom > b.bottom) panel.current.scrollTop += a.bottom - b.bottom + 12
  }, [trip.open])

  const sail = (id) => {
    setList(false)
    voyage.current?.sail(id)
  }
  const shutList = () => {
    setList(false)
    listButton.current?.focus()
  }

  // ---- notes ----
  const total = m.ports.length
  const note = (id, { title, over, sub, leaves = [], foot, always }) => {
    if (live && trip.open !== id) return null
    const pages = leaves.length || 1
    const n = live ? Math.min(leaf, pages - 1) : 0
    if (!live && !leaves.length && !foot && !always && !sub) return null
    return (
      <div className={s.note} id={`note-${id}`} ref={live ? noteEl : undefined} role={live ? 'group' : undefined} aria-label={live ? title : undefined} data-scrolls="">
        <Hand className={s.hand} />
        <div className={s.slip}>
          <div className={s.noteHead}>
            {over && <p className={s.over}>{over}</p>}
            <h3 {...lang(title)}>{title}</h3>
            {sub && (
              <p className={s.sub} {...lang(sub)}>
                {sub}
              </p>
            )}
          </div>
          {live ? leaves[n] && <div className={s.words} dir="auto"><Blocks blocks={leaves[n]} /></div> : leaves.map((l, i) => <div key={i} className={s.words} dir="auto"><Blocks blocks={l} /></div>)}
          {live && pages > 1 && (
            <button type="button" className={s.turn} onClick={() => setLeaf((n + 1) % pages)}>
              {n + 1 < pages ? 'Turn the leaf' : 'Back to the first leaf'} <span>{n + 1} of {pages}</span>
            </button>
          )}
          {foot}
        </div>
        {live && (
          <button type="button" className={s.close} aria-label="Close this note" onClick={() => voyage.current?.close()}>
            <svg viewBox="0 0 20 20" aria-hidden="true">
              <path d="M5 5L15 15M15 5L5 15" />
            </svg>
          </button>
        )}
      </div>
    )
  }
  const see = (url, name) => (
    <p className={s.see}>
      <a href={url} aria-label={`${name}: ${plainUrl(url)}`}>
        {plainUrl(url)}
      </a>
    </p>
  )

  const homeNote = () =>
    note('stop-0', {
      title: m.home.name,
      over: 'Home port',
      sub: m.home.where && m.home.where !== m.home.name ? m.home.where : '',
      always: true,
      foot: m.home.schools.length ? (
        <ul className={s.schools}>
          {m.home.schools.map((e, i) => (
            <li key={i}>
              {e.degree && <b>{e.degree}</b>}
              <span>
                {[m.home.schools.length > 1 || !e.degree ? e.name : '', e.when].filter(Boolean).join(', ')}
              </span>
              {e.url && see(e.url, e.name)}
            </li>
          ))}
        </ul>
      ) : (
        <p>The voyage sets out from here.</p>
      ),
    })
  const portNote = (p, i) =>
    note(`stop-${i + 1}`, {
      title: p.name,
      over: [total > 1 ? `Port ${i + 1} of ${total}` : 'Port of call', p.when].filter(Boolean).join(', '),
      sub: p.title,
      leaves: p.leaves,
      always: true,
      foot: (p.lights.length > 0 || p.skills.length > 0 || p.url) && (
        <div className={s.foot}>
          {p.skills.length > 0 && (
            <ul className={s.used} aria-label="Skills used here">
              {p.skills.map((n) => (
                <li key={n}>
                  <Symbol n={n} /> {resume.skills[n].name}
                </li>
              ))}
            </ul>
          )}
          {live && p.lights.length > 0 && (
            <ul className={s.toLights} aria-label="Projects from here">
              {p.lights.map((n) => (
                <li key={n}>
                  <button type="button" onClick={() => sail(`light-${n}`)}>
                    {m.lights[n].name}
                  </button>
                </li>
              ))}
            </ul>
          )}
          {p.url && see(p.url, p.name)}
        </div>
      ),
    })
  const lightNote = (l, i) =>
    note(`light-${i}`, {
      title: l.name,
      over: ['A light', l.when].filter(Boolean).join(', '),
      leaves: l.leaves,
      always: true,
      foot: (l.keywords.length > 0 || l.url || l.port >= 0) && (
        <div className={s.foot}>
          {l.keywords.length > 0 && <p className={s.words2}>{l.keywords.join(', ')}</p>}
          {l.port >= 0 && <p className={s.words2}>At {m.ports[l.port].name}</p>}
          {l.url && see(l.url, l.name)}
        </div>
      ),
    })

  // ---- everything else that can be sailed to ----
  const also = [
    m.reader.length && { id: 'reader', name: 'A Note to the Reader', gloss: 'why this work' },
    m.explained && { id: 'key', name: 'The Explanation', gloss: m.skills.length ? 'skills, and the signs used' : 'the signs used' },
    m.directions.length && { id: 'directions', name: 'Sailing Directions', gloss: 'how the work is done', note: { leaves: m.directions, over: 'By the compass' } },
    (m.weather.length || m.waters.length) && {
      id: 'weather',
      name: 'In Fair Weather',
      gloss: 'outside work',
      note: { leaves: m.weather, over: 'Out at sea', foot: m.waters.length > 0 && <p className={s.words2}>Waters on this chart: {m.waters.join(', ')}</p> },
    },
    m.islet && { id: 'islet', name: m.islet.name, gloss: 'a side project', note: { leaves: m.islet.leaves, over: 'An islet apart', foot: m.islet.url && see(m.islet.url, m.islet.name) } },
    m.beyond.length && { id: 'beyond', name: 'Parts Unknown', gloss: 'what comes next', note: { leaves: m.beyond, over: 'Not yet charted' } },
    m.links.length && { id: 'imprint', name: 'Correspondence', gloss: 'where to write' },
  ].filter(Boolean)

  const go = (id, label, extra) => (
    <button
      type="button"
      className={s.go}
      onClick={() => sail(id)}
      aria-expanded={id === 'reader' || id === 'key' || id === 'imprint' ? undefined : trip.open === id}
      aria-controls={trip.open === id ? `note-${id}` : undefined}
      aria-current={trip.open === id ? 'location' : undefined}
    >
      <span className={s.goName} {...lang(label)}>
        {label}
      </span>
      {extra && <span className={s.goMore}>{extra}</span>}
    </button>
  )

  // where the next-port button leads
  const next = trip.stop < total ? { id: `stop-${trip.stop + 1}`, name: m.ports[trip.stop].name } : m.beyond.length && trip.open !== 'beyond' && !trip.overview && total ? { id: 'beyond', name: 'Parts Unknown' } : null
  const small = world?.kind === 'phone'
  const place = (k) => {
    const f = world?.frames[k]
    return f ? { left: f.x, top: f.y } : undefined
  }
  const usedSomewhere = m.ports.some((p) => p.skills.length)

  return (
    <div
      ref={root}
      className={`${s.atlas} ${fontVars}`}
      style={style}
      data-atlas=""
      data-live={live || undefined}
      data-ready={world ? '' : undefined}
      data-list={list || undefined}
      data-sheet={(live && trip.open && !list) || undefined}
      data-rtl={m.rtl || undefined}
    >
      <noscript>
        <style>{'[data-atlas]{animation:none!important;opacity:1!important}'}</style>
      </noscript>

      <main className={s.win} ref={win} tabIndex={live ? 0 : undefined} role={live ? 'region' : undefined} aria-label={live ? 'The chart. Arrow keys move it.' : undefined}>
        <div className={s.layer} ref={layer} style={world ? { width: world.W, height: world.H } : undefined}>
          {world && <Ground world={world} rhumbs={settings?.rhumbs !== false} />}
          {world && <Ink world={world} m={m} reached={trip.reached} legRefs={legs} yearRefs={years} />}
          {world && (
            <div className={s.ship} ref={ship} aria-hidden="true">
              <svg viewBox="0 0 130 116">
                <Ship />
              </svg>
            </div>
          )}

          <header className={s.cart} ref={frames.cart} style={place('cart')}>
            {world && <Cartouche w={world.frames.cart.w} h={world.frames.cart.h} small={small} className={s.scrolls} />}
            <div className={s.plate}>
              <p className={s.kicker}>A Chart of the Working Life of</p>
              <h1 style={nameSize(m.name)} {...lang(m.name)}>
                {m.name}
              </h1>
              {m.label && (
                <p className={s.label} {...lang(m.label)}>
                  {m.label}
                </p>
              )}
              {m.dedication && (
                <p className={s.dedication} dir="auto">
                  {m.dedication}
                </p>
              )}
            </div>
          </header>

          {m.reader.length > 0 && (
            <section className={s.reader} ref={frames.reader} style={place('reader')}>
              <h2>A Note to the Reader</h2>
              {m.reader.map((t, i) => (
                <p key={i} dir={isRtl(t) ? 'rtl' : 'auto'}>
                  {t}
                </p>
              ))}
            </section>
          )}

          {m.explained && (
            <section className={s.key} ref={frames.key} style={place('key')}>
              <h2>The Explanation</h2>
              <ul className={s.signs}>
                <li>
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M5 22V3M5 4C10 1 14 7 21 4V12C14 15 10 9 5 12" className={s.signRed} />
                  </svg>
                  <span>The home port, where the voyage begins</span>
                </li>
                {total > 0 && (
                  <>
                    <li>
                      <svg viewBox="0 0 24 24" aria-hidden="true">
                        <path d="M3 14C2 9 7 5 11 6C15 3 22 7 21 13C22 18 16 20 12 18C8 21 4 19 3 14ZM8 14L10.500 9.500L13 14M12.500 13L15 9L17.500 14" />
                      </svg>
                      <span>A port of call: a place of work{live && world?.sized ? '. The broader the island, the longer the stay' : ''}</span>
                    </li>
                    <li className={s.onlyLive}>
                      <svg viewBox="0 0 24 24" aria-hidden="true">
                        <path d="M2 17h.01M6.500 13h.01M11.500 11.500h.01M16.500 11h.01M21 7.500h.01" className={s.signDots} />
                      </svg>
                      <span>The course, inked as you sail it</span>
                    </li>
                  </>
                )}
                {m.lights.length > 0 && (
                  <li>
                    <svg viewBox="0 0 24 24" aria-hidden="true">
                      <path d="M8.500 21L10 9H14L15.500 21ZM9.500 9V5.500L12 3L14.500 5.500V9M6 5L2.500 4M6 8L2.500 9.500M18 5L21.500 4M18 8L21.500 9.500M5 21H19" />
                    </svg>
                    <span>A light: a project</span>
                  </li>
                )}
              </ul>
              {m.skills.length > 0 && (
                <>
                  <ul className={s.skills}>
                    {m.skills.map((k, i) => (
                      <li key={i}>
                        <Symbol n={i} />
                        <div>
                          <b>{k.name}</b>
                          {k.keywords.length > 0 && <span>{k.keywords.join(', ')}</span>}
                        </div>
                      </li>
                    ))}
                  </ul>
                  {usedSomewhere && <p className={`${s.small} ${s.onlyLive}`}>Each sign is set again at the ports whose account speaks of that skill.</p>}
                </>
              )}
            </section>
          )}

          {m.links.length > 0 && (
            <footer className={s.imprint} ref={frames.imprint} style={place('imprint')}>
              <h2>Correspondence to</h2>
              <ul>
                {m.links.map((l, i) => (
                  <li key={i}>
                    <span>{l.name}</span> <a href={l.href}>{l.text}</a>
                  </li>
                ))}
              </ul>
            </footer>
          )}
        </div>
      </main>

      <nav
        ref={panel}
        className={s.panel}
        aria-label="Places on the chart"
        data-scrolls=""
        onKeyDown={(e) => {
          if (e.key === 'Escape' && list) {
            e.stopPropagation()
            shutList()
          }
        }}
      >
        <div className={s.group}>
        <div className={s.panelHead}>
          <h2 ref={listHead} tabIndex={live ? -1 : undefined}>
            Voyages
          </h2>
          {live && <p>Drag the chart to sail it, or choose a port.</p>}
          {live && (
            <button type="button" className={s.closeList} onClick={shutList}>
              Close
            </button>
          )}
        </div>
        <ol className={s.ports}>
          <li data-been={live || undefined}>
            {live && go('stop-0', m.home.name, m.home.plain ? '' : 'Home port')}
            {homeNote()}
          </li>
          {m.ports.map((p, i) => (
            <li key={i} data-been={trip.reached > i || undefined}>
              {live && go(`stop-${i + 1}`, p.name, p.when)}
              {portNote(p, i)}
            </li>
          ))}
        </ol>
        </div>
        {m.lights.length > 0 && (
          <div className={s.group}>
            <h2 className={s.head2}>Lights</h2>
            <ul className={s.others}>
              {m.lights.map((l, i) => (
                <li key={i}>
                  {live && go(`light-${i}`, l.name, l.when)}
                  {lightNote(l, i)}
                </li>
              ))}
            </ul>
          </div>
        )}
        {also.some((a) => live || a.note) && (
          <div className={s.group}>
            <h2 className={s.head2}>Also on this chart</h2>
            <ul className={s.others}>
              {also
                .filter((a) => live || a.note)
                .map((a) => (
                  <li key={a.id}>
                    {live && go(a.id, a.name, a.gloss)}
                    {a.note && note(a.id, { title: a.name, sub: live ? '' : a.gloss, ...a.note })}
                  </li>
                ))}
            </ul>
          </div>
        )}
      </nav>

      {live && (
        <div className={s.bar}>
          <button
            type="button"
            ref={listButton}
            className={s.listButton}
            aria-expanded={list}
            onClick={() => {
              setList(!list)
              if (!list) requestAnimationFrame(() => listHead.current?.focus())
            }}
          >
            Voyages
          </button>
          {next ? (
            <button type="button" className={s.next} onClick={() => sail(next.id)}>
              <span>{next.id === 'beyond' ? 'Sail beyond' : trip.stop || trip.open === 'stop-0' || trip.moved ? 'Next port' : 'Set sail'}</span>
              <b {...lang(next.name)}>{next.name}</b>
            </button>
          ) : (
            total > 0 && (
              <button type="button" className={s.next} onClick={() => sail('stop-0')}>
                <span>The course is run</span>
                <b>Sail home</b>
              </button>
            )
          )}
          <button type="button" className={s.whole} aria-pressed={trip.overview} onClick={() => (setList(false), voyage.current?.whole(!trip.overview))}>
            {trip.overview ? 'Closer' : 'Whole chart'}
          </button>
        </div>
      )}
      <p className={s.sr} role="status">
        {live && trip.moved && trip.stop > 0 ? `The ship lies at ${m.ports[trip.stop - 1].name}.` : ''}
      </p>
    </div>
  )
}
