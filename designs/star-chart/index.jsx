import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { buildModel } from './model'
import { layChart } from './chart'
import { rgb } from './draw'
import { startSky } from './sky'
import { isForeign, opening } from './text'
import { List, way } from './List'
import { Note } from './Note'
import { Arrow, Rose } from './Marks'
import { fontVars } from './fonts'
import s from './chart.module.css'

const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i
const COLORS = { sky: '#10254a', deep: '#0a1730', ink: '#f2ead2', grid: '#4d6a9c', chosen: '#e0b65a', path: '#c8705a' }
const useBrowserLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect

// Marks the page before it is first painted, so that the plain index does not flash up on its way to becoming the
// sky. If the sky has not arrived after six seconds the index is shown after all.
const MARK = `(function(r){r.setAttribute('data-live','');setTimeout(function(){if(!r.hasAttribute('data-ready'))r.removeAttribute('data-live')},6000)})(document.currentScript.parentElement)`

// The window, and the point in it that counts as its middle: clear of what is pinned along the edges.
function windowOf(el) {
  const w = el.clientWidth
  const h = el.clientHeight
  const kind = w < 640 ? 'phone' : w < 1000 ? 'tablet' : 'desktop'
  const low = h < 560
  const foot = kind === 'phone' ? 100 : kind === 'tablet' ? 150 : low ? 60 : 96
  const top = kind === 'phone' ? 64 : 30
  return { kind, w, h, fx: w / 2, fy: top + (h - top - foot) / 2, room: [kind === 'phone' ? 64 : 76, foot], sheet: kind === 'phone' }
}

export default function StarChart({ resume, settings }) {
  const m = useMemo(() => buildModel(resume, settings), [resume, settings])
  const colors = useMemo(() => Object.fromEntries(Object.entries(COLORS).map(([k, v]) => [k, HEX.test(settings?.colors?.[k] || '') ? settings.colors[k] : v])), [settings])
  const withKey = settings?.key !== false
  const [live, setLive] = useState(false)
  const [world, setWorld] = useState(null)
  const [at, setAt] = useState({ current: 'person', inked: 0 })
  const [inked, setInked] = useState(() => new Set())
  const [star, setStar] = useState(null)
  const [moved, setMoved] = useState(false)
  const [list, setList] = useState(false)
  const [mail, setMail] = useState(false) // the cartouche, unfolded on a phone
  const root = useRef(null)
  const canvas = useRef(null)
  const locator = useRef(null)
  const layer = useRef(null)
  const note = useRef(null)
  const panel = useRef(null)
  const listButton = useRef(null)
  const mailButton = useRef(null)
  const sky = useRef(null)
  const kept = useRef(null)
  const opener = useRef(null)
  const wantFocus = useRef(false)
  const faces = useRef(null)

  useEffect(() => {
    const before = document.body.style.background
    document.body.style.background = colors.deep
    return () => {
      document.body.style.background = before
    }
  }, [colors.deep])

  // The page arrives as a plain index. Once the letters are here, and if there is a canvas, it becomes the sky.
  useEffect(() => {
    let gone = false
    if (!document.createElement('canvas').getContext?.('2d')) {
      root.current.removeAttribute('data-live')
      return
    }
    const style = getComputedStyle(root.current)
    const face = (k) => style.getPropertyValue(k).trim()
    const rest = ['--sc-noto', '--sc-arabic', '--sc-hebrew', '--sc-devanagari', '--sc-bengali'].map(face)
    const stack = (k) => [face(k), ...rest, 'serif'].join(', ')
    faces.current = { caps: ['', stack('--sc-cinzel')], note: ['', stack('--sc-alegreya')], ital: ['italic ', stack('--sc-alegreya')] }
    const all = JSON.stringify(resume)
    const wait = [
      document.fonts.load(`20px ${face('--sc-cinzel')}`),
      document.fonts.load(`20px ${face('--sc-alegreya')}`),
      document.fonts.load(`italic 20px ${face('--sc-alegreya')}`),
      ...(isForeign(all) ? rest.map((f) => document.fonts.load(`20px ${f}`, all)) : []),
    ]
    Promise.race([Promise.allSettled(wait), new Promise((r) => setTimeout(r, 2500))]).then(() => !gone && setLive(true))
    return () => {
      gone = true
    }
  }, [resume])

  const lay = useCallback(() => {
    const view = windowOf(root.current)
    if (view.w < 40 || view.h < 40) return
    const pen = document.createElement('canvas').getContext('2d')
    const known = new Map()
    const measure = (text, size, font) => {
      const key = `${font}|${text}`
      if (!known.has(key)) {
        pen.font = `${faces.current[font][0]}100px ${faces.current[font][1]}`
        known.set(key, pen.measureText(text).width / 100)
      }
      return known.get(key) * size
    }
    const now = new Date()
    kept.current = sky.current?.state() || kept.current
    try {
      setWorld({ view, ...layChart({ m, kind: view.kind, view, now: now.getFullYear() + now.getMonth() / 12, measure, withKey }) })
    } catch (e) {
      // the index says everything the sky does
      console.warn('The sky could not be laid out, so the index is shown instead.', e)
      root.current.removeAttribute('data-live')
      setLive(false)
    }
  }, [m, withKey])

  useBrowserLayoutEffect(() => {
    if (!live) return
    lay()
    let was = windowOf(root.current)
    let timer = 0
    const watch = new ResizeObserver(() => {
      const next = windowOf(root.current)
      if (next.w === was.w && next.h === was.h) return
      // a phone's own bars come and go: that moves the window, not the stars
      const slight = next.w === was.w && Math.abs(next.h - was.h) < 140
      clearTimeout(timer)
      if (slight) sky.current?.resize(next)
      else {
        was = next
        timer = setTimeout(lay, 160)
      }
    })
    watch.observe(root.current)
    return () => {
      clearTimeout(timer)
      watch.disconnect()
    }
  }, [live, lay])

  useBrowserLayoutEffect(() => {
    if (!world) return
    setStar(null)
    const it = startSky({
      canvas: canvas.current,
      locator: locator.current,
      layer: layer.current,
      noteEl: note,
      world,
      view: windowOf(root.current),
      colors: Object.fromEntries(Object.entries(colors).map(([k, v]) => [k, rgb(v)])),
      faces: faces.current,
      reduced: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
      kept: kept.current,
      on: {
        sky: (next) => {
          setAt(next)
          if (sky.current) setInked(new Set(sky.current.state().ink))
        },
        moved: () => setMoved(true),
        lost: () => setStar(null),
        star: (id) => {
          setMail(false)
          opener.current = null
          setStar(id)
        },
      },
    })
    sky.current = it
    return () => {
      kept.current = it.state()
      it.stop()
      sky.current = null
    }
  }, [world, colors])

  // the note has to be on the page before the sky can make room for it
  useBrowserLayoutEffect(() => {
    sky.current?.open(star)
    if (star && wantFocus.current) note.current?.focus({ preventScroll: true })
    wantFocus.current = false
  }, [star])

  const go = useCallback((id, quick) => {
    setStar(null)
    setMail(false)
    setMoved(true)
    sky.current?.go(id, { quick })
  }, [])
  const show = (id, from) => {
    if (from !== undefined) {
      opener.current = from
      wantFocus.current = true
    }
    setMail(false)
    setStar(id)
  }
  const shut = () => {
    const back = opener.current
    opener.current = null
    setStar(null)
    if (back?.isConnected) back.focus({ preventScroll: true })
    else if (note.current?.contains(document.activeElement)) listButton.current?.focus({ preventScroll: true })
  }
  const shutList = () => {
    setList(false)
    listButton.current?.focus({ preventScroll: true })
  }
  useBrowserLayoutEffect(() => {
    if (!list) return
    panel.current.scrollTop = 0
    panel.current.querySelector('[data-first]')?.focus({ preventScroll: true })
  }, [list])

  // arrows move the sky from anywhere but a text that scrolls
  useEffect(() => {
    if (!world) return
    const key = (e) => {
      if (e.altKey || e.ctrlKey || e.metaKey) return
      if (e.key === 'Escape') {
        if (star) shut()
        else if (list) shutList()
        else if (mail) {
          setMail(false)
          mailButton.current?.focus()
        } else return
        e.preventDefault()
        return
      }
      const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]
      if (!d) return
      const box = e.target.closest?.('[data-scrolls]')
      if (box && box.scrollHeight > box.clientHeight + 1) return
      e.preventDefault()
      setMoved(true)
      if (star) setStar(null)
      sky.current?.pan(d[0] * Math.min(260, world.view.w * 0.3), d[1] * Math.min(200, world.view.h * 0.22))
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  })

  const phone = world?.kind === 'phone'
  const order = m.groups
  const here = Math.max(0, order.findIndex((g) => g.id === at.current))
  const now = order[here]
  const next = order[(here + 1) % order.length]
  const before = order[(here + order.length - 1) % order.length]
  const open = star && m.groups.flatMap((g) => g.stars).find((x) => x.id === star)
  const joinable = order.length - (m.person.stars.length < 2 && order.length > 1 ? 1 : 0)
  const count = Math.min(joinable, at.inked - (joinable < order.length ? 1 : 0))
  const away = now.id !== 'person'
  const readable = !(now.id === 'person' && m.person.blank)
  const hint = !moved
  const sub = hint && order.length > 1 ? phone ? 'Drag to join the stars' : 'Drag the sky to join the stars' : now.kind === 'person' ? now.sub : now.sub || (now.kind === 'skills' ? 'Skills' : '')

  return (
    <div
      ref={root}
      className={`${s.root} ${fontVars}`}
      style={Object.fromEntries(Object.entries(colors).map(([k, v]) => [`--${k}`, v]))}
      data-ready={world ? '' : undefined}
      data-kind={world?.kind}
      dir={m.rtl ? 'rtl' : undefined}
      suppressHydrationWarning
    >
      <script dangerouslySetInnerHTML={{ __html: MARK }} />
      {live && (
        <div className={s.sky} inert={phone && list ? true : undefined}>
          <canvas ref={canvas} className={s.canvas} aria-hidden="true" />
          {world && (
            <>
              <div className={s.top}>
                <button type="button" className={s.home} data-shown={away || undefined} tabIndex={away ? undefined : -1} aria-hidden={away ? undefined : true} onClick={() => go('person')} dir={way(m.person.name)}>
                  {opening(m.person.name, 40)}
                </button>
                <button type="button" ref={listButton} className={s.toList} aria-expanded={list} onClick={() => (list ? shutList() : (setMail(false), setList(true)))}>
                  <span className={s.toListName}>{phone ? 'Index' : 'Index of constellations'}</span>
                  <span className={s.count}>
                    <bdi dir="ltr">
                      {count} of {joinable}
                      <span className={phone ? s.unseen : undefined}> joined</span>
                    </bdi>
                  </span>
                </button>
              </div>

              <div className={s.window}>
                <div className={s.layer} ref={layer} role="group" aria-label="Constellations, in the order of the path">
                  {world.groups.map((it) => (
                    <button
                      type="button"
                      key={it.id}
                      className={s.reach}
                      style={{ left: it.x + it.box[0] - 12, top: it.y + it.box[1] - 12, width: it.box[2] - it.box[0] + 24, height: it.box[3] - it.box[1] + 24 }}
                      aria-label={[it.g.name, it.g.sub].filter(Boolean).join(', ')}
                      onFocus={(e) => e.target.matches(':focus-visible') && !star && go(it.id, true)}
                      onClick={(e) => (it.id === 'person' && m.person.blank ? go(it.id) : show(it.g.stars[0].id, e.currentTarget))}
                    />
                  ))}
                </div>
              </div>

              {open && <Note m={m} star={open} box={note} onStar={(id) => show(id)} onGo={(id) => go(id)} onClose={shut} />}

              <div className={s.foot} data-low={open && phone ? '' : undefined}>
                {m.links.length > 0 ? (
                  <div className={s.mailBox} data-open={mail || undefined}>
                    {phone && (
                      <button type="button" ref={mailButton} className={s.compass} aria-expanded={mail} aria-label="Contact" onClick={() => setMail(!mail)}>
                        <Rose />
                      </button>
                    )}
                    {(!phone || mail) && (
                      <div className={s.cartouche}>
                        {!phone && <Rose className={s.rose} />}
                        <div className={s.cartoucheIn}>
                          <h2>Contact</h2>
                          <ul>
                            {m.links.map((l) => (
                              <li key={l.href}>
                                <a href={l.href} title={l.text}>
                                  <span className={s.linkName}>{l.name}</span>
                                  <span className={s.linkText}>{l.text}</span>
                                </a>
                              </li>
                            ))}
                          </ul>
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  <span className={s.mailBox} />
                )}

                {order.length > 1 && (
                  <div className={s.plate}>
                    <button type="button" className={s.step} onClick={() => go(before.id)} aria-label={`Back to ${before.name}`}>
                      <Arrow back />
                    </button>
                    <button type="button" className={s.now} disabled={!readable} onClick={(e) => show(now.stars[0].id, e.currentTarget)} aria-label={readable ? `Read the note: ${now.name}` : now.name}>
                      <span className={s.nowName} dir={way(now.name)}>
                        {now.name}
                      </span>
                      {sub && <span className={s.nowSub} dir={way(sub)}>{sub}</span>}
                    </button>
                    <button type="button" className={s.step} onClick={() => go(next.id)} aria-label={`On to ${next.name}`}>
                      <Arrow />
                    </button>
                  </div>
                )}
                <canvas ref={locator} className={s.locator} aria-hidden="true" title="Where the view is on the whole sky" />
              </div>
            </>
          )}
        </div>
      )}
      <List
        m={m}
        live={Boolean(world)}
        open={list}
        inked={inked}
        panel={panel}
        onClose={shutList}
        onGo={(id) => {
          if (phone) setList(false)
          go(id)
        }}
        onStar={(id) => {
          if (phone) setList(false)
          show(id, phone ? listButton.current : document.activeElement)
        }}
      />
    </div>
  )
}
