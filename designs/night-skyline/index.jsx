import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { build } from './art'
import Building from './Building'
import { fonts } from './fonts'
import { model, wide } from './model'
import Outline from './Outline'
import { BuildingPanel, FamilyPanel } from './Panel'
import Reading from './Reading'
import { Hills, Trees } from './Scenery'
import s from './night-skyline.module.css'

const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i
const COLORS = ['sky', 'horizon', 'building', 'warm', 'cool', 'teal']
const LINGER = 450 // how long a panel waits for the pointer to come back
const useIsoLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect
const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

export default function NightSkyline({ resume, settings }) {
  const m = useMemo(() => model(resume, settings), [resume, settings])
  const art = useMemo(() => build(m.buildings, settings), [m, settings])
  const open = useMemo(() => m.buildings.filter((b) => !b.quiet), [m]) // the ones with something to say

  const [night, setNight] = useState('dusk') // dusk, home (the first window), night
  const [ready, setReady] = useState(false)
  const [view, setView] = useState('town')
  const [active, setActive] = useState(null) // { id, by: 'hover' | 'focus' | 'pin' | 'opening', bare }
  const [floor, setFloor] = useState(null)
  const [family, setFamily] = useState(null)
  const [tab, setTab] = useState(open[0]?.id)
  const [say, setSay] = useState('')
  const [place, setPlace] = useState(null)
  const [hush, setHush] = useState(false) // the name steps back behind a panel

  const root = useRef(null)
  const stage = useRef(null)
  const scroller = useRef(null)
  const panel = useRef(null)
  const nameRef = useRef(null)
  const listHead = useRef(null)
  const listButton = useRef(null)
  const outline = useRef(null)
  const timer = useRef(0)
  const target = useRef(null) // where a smooth journey will end
  const mode = useRef('float')
  const base = useRef(0) // the scroll position the panel was placed for
  const drag = useRef(null)
  const over = useRef(null) // the building under the pointer
  const touched = useRef(false)

  const shown = active && !active.bare ? m.buildings.find((b) => b.id === active.id) : null
  const fam = family ? m.families.find((f) => f.key === family) : null
  const showing = shown ? shown.id : fam ? fam.key : null

  // ---- the opening: the sky goes down a shade, home comes on, then the newest building shows how it is done
  useEffect(() => {
    setReady(true)
    const first = m.buildings.find((b) => b.kind !== 'house' && b.kind !== 'light')
    const show = () => {
      if (touched.current || settings?.opening === false || !first) return
      const roomy = stage.current.clientWidth >= 1100 && stage.current.clientHeight >= 640
      setActive({ id: first.id, by: 'opening', bare: !roomy })
    }
    if (calm()) {
      setNight('night')
      show()
      return
    }
    const steps = [setTimeout(() => setNight('home'), 500), setTimeout(() => setNight('night'), 1100), setTimeout(show, 1500)]
    return () => steps.forEach(clearTimeout)
  }, [m, settings])

  useEffect(() => {
    const before = document.body.style.background
    document.body.style.background = '#0a0b17'
    return () => {
      document.body.style.background = before
      clearTimeout(timer.current)
      clearTimeout(over.current?.timer)
    }
  }, [])

  // ---- lighting
  const light = useCallback((id, by) => {
    touched.current = true
    clearTimeout(timer.current)
    setActive((a) => (a?.id === id && a.by === 'pin' && by === 'hover' ? a : { id, by }))
    setTab(id)
  }, [])
  const dark = useCallback(() => {
    clearTimeout(timer.current)
    setActive(null)
    setFloor(null)
  }, [])
  // a pinned or focused building stays on when the pointer goes; a hovered one waits a moment, then dims
  const leave = useCallback(() => {
    clearTimeout(timer.current)
    timer.current = setTimeout(() => {
      setActive((a) => (a?.by === 'hover' ? null : a))
      setFloor(null)
    }, LINGER)
  }, [])

  // ---- travelling
  const lean = m.dir === 'rtl' ? -1 : 1
  const journey = useCallback((delta, smooth = true) => {
    const el = scroller.current
    const span = el.scrollWidth - el.clientWidth
    const [min, max] = lean < 0 ? [-span, 0] : [0, span]
    const to = Math.min(max, Math.max(min, el.scrollLeft + delta))
    target.current = to
    el.scrollTo({ left: to, behavior: smooth && !calm() ? 'smooth' : 'auto' })
    return to
  }, [lean])
  const reach = useCallback((id, always) => {
    const el = scroller.current
    const r = el.querySelector(`[data-id="${id}"]`)?.getBoundingClientRect()
    if (!r) return
    const v = el.getBoundingClientRect()
    const margin = Math.min(110, v.width * 0.1)
    if (!always && r.left > v.left + margin && r.right < v.right - margin) {
      target.current = el.scrollLeft
      return
    }
    journey(r.left + r.width / 2 - (v.left + v.width / 2))
  }, [journey])

  const goTo = useCallback((id, by = 'pin') => {
    reach(id)
    light(id, by)
    setFloor(null)
  }, [reach, light])

  // Does the name lie under the panel? Then it steps back. The panel also travels with its building.
  const follow = useCallback(() => {
    const el = scroller.current
    const p = panel.current
    outline.current?.move()
    if (p && mode.current === 'float') p.style.transform = `translateX(${base.current - el.scrollLeft}px)`
    const n = nameRef.current?.getBoundingClientRect()
    const r = p?.getBoundingClientRect()
    setHush(Boolean(r && n && r.left < n.right && r.right > n.left && r.top < n.bottom && r.bottom > n.top))
  }, [])

  // ---- where the panel stands: over the building, or beside it when the sky above is too low; docked on a phone
  const settle = useCallback(() => {
    const p = panel.current
    const v = stage.current
    if (!p || !v?.clientWidth) return follow()
    const W = v.clientWidth
    const H = v.clientHeight
    const el = scroller.current
    const stand = (kind, box) => {
      mode.current = kind
      setPlace(kind)
      for (const k of ['width', 'left', 'top', 'maxHeight']) p.style[k] = box ? `${Math.round(box[k])}px` : ''
      p.style.transform = ''
      follow()
    }
    base.current = target.current ?? el.scrollLeft
    if (W < 700) return stand('dock')
    const drift = base.current - el.scrollLeft
    const top = outline.current ? 58 : 28
    const edge = v.getBoundingClientRect()
    const ground = el.querySelector(`.${s.ground}`).getBoundingClientRect().top - edge.top
    let width = Math.min(660, W - 56)
    const tall = () => {
      // as wide as its words, up to the room there is
      p.style.maxHeight = 'none'
      p.style.width = 'max-content'
      width = Math.min(width, Math.max(300, p.offsetWidth + 1))
      p.style.width = `${width}px`
      return p.offsetHeight
    }
    if (!shown) width = Math.min(560, width)
    let need = tall()
    if (!shown) {
      return stand('still', { width, left: lean < 0 ? 28 : W - width - 28, top, maxHeight: ground - top - 20 })
    }
    const b = el.querySelector(`[data-id="${shown.id}"]`)
    const r = b.getBoundingClientRect()
    const sign = b.querySelector(`.${s.sign}`).getBoundingClientRect()
    const from = Math.min(r.left, sign.left) - edge.left - drift
    const to = Math.max(r.right, sign.right) - edge.left - drift
    const roof = sign.top - edge.top - 14
    const inside = (x) => Math.max(28, Math.min(W - width - 28, x))

    // the name keeps its place in the sky when there is room next to it
    const n = nameRef.current.getBoundingClientRect()
    const free = lean < 0 ? n.left - edge.left - drift - 32 : W - (n.right - edge.left - drift) - 32
    let x = inside((from + to) / 2 - width / 2)
    const beside = lean < 0 ? x + width > n.left - edge.left - drift - 20 : x < n.right - edge.left - drift + 20
    const meets = beside && (roof - need < top || roof - need < n.bottom - edge.top + 12)
    const named = meets && free - 28 >= 480 && free < W
    if (named) {
      width = Math.min(width, free - 28)
      need = tall()
      x = lean < 0 ? free - width : W - free
    }
    let y = roof - need
    let most = need
    if (y < top) {
      // beside: on the side with more room, clear of the building itself
      const after = W - to > from
      const space = (after ? W - to : from) - 42
      if (space >= 340) {
        width = Math.min(width, space)
        tall()
        x = after ? to + 14 : from - width - 14
        // still over the name's end: move past it when the words fit there
        const past = named ? W - free : 0
        if (lean > 0 && after && past > x && W - 28 - past >= 420) {
          x = past
          width = Math.min(width, W - 28 - past)
        }
      } else if (!named) x = inside(after ? to + 14 : from - width - 14)
      y = top + 8
      const room = ground - y - 12
      most = room < 200 ? H - y - 16 : room
    }
    stand('float', { width, left: x, top: y, maxHeight: most })
  }, [shown, lean, follow])

  useIsoLayoutEffect(() => {
    if (view === 'town') settle()
  }, [showing, settle, view])
  useEffect(() => {
    const again = () => {
      target.current = null
      settle()
    }
    const watch = new ResizeObserver(again)
    watch.observe(stage.current)
    document.fonts?.ready.then(again)
    return () => watch.disconnect()
  }, [settle])

  // the line for the picked floor comes into view when the panel is longer than its place
  useEffect(() => {
    const p = panel.current
    const li = floor === null ? null : p?.querySelector(`[data-line="${floor}"]`)
    const box = p?.querySelector(`.${s.scroll}`)
    if (!li || !box || box.scrollHeight <= box.clientHeight) return
    const a = li.getBoundingClientRect()
    const b = box.getBoundingClientRect()
    if (a.top < b.top) box.scrollTop -= b.top - a.top + 8
    else if (a.bottom > b.bottom) box.scrollTop += a.bottom - b.bottom + 8
  }, [floor])

  // ---- wheel: up and down become sideways, unless the panel under the pointer has more to show
  useEffect(() => {
    const el = scroller.current
    const v = stage.current
    if (view !== 'town') return
    const onWheel = (e) => {
      if (e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return
      const own = e.target.closest?.(`.${s.scroll}`)
      if (own && own.scrollHeight > own.clientHeight + 1) return
      const before = el.scrollLeft
      target.current = null
      el.scrollLeft += e.deltaY * (e.deltaMode === 1 ? 32 : 1) * lean
      if (el.scrollLeft !== before) e.preventDefault()
    }
    const onEnd = () => {
      target.current = null
    }
    v.addEventListener('wheel', onWheel, { passive: false })
    el.addEventListener('scrollend', onEnd)
    return () => {
      v.removeEventListener('wheel', onWheel)
      el.removeEventListener('scrollend', onEnd)
    }
  }, [view, lean])

  // ---- keys: left and right between buildings, up and down between floors
  const pick = useCallback((n) => {
    setFloor(n)
    const l = shown?.lines[n]
    if (l) setSay([l.label, l.text, ...(l.rest || []), ...l.skills.map((k) => k.name)].filter(Boolean).join('. '))
  }, [shown])
  useEffect(() => {
    if (view !== 'town') return
    const onKey = (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.defaultPrevented) return
      const here = document.activeElement
      const link = here?.closest?.('[data-building]')
      if (e.key === 'Escape') {
        if (active || family) {
          const back = panel.current?.contains(here)
          const id = active?.id
          const colour = family
          dark()
          if (!active) setFamily(null)
          if (back) root.current.querySelector(id ? `[data-building="${id}"]` : `[data-swatch="${colour}"]`)?.focus({ preventScroll: true })
        }
        return
      }
      if (here && here !== document.body && !link) return
      if ((e.key === 'Enter' || e.key === ' ') && link) {
        e.preventDefault()
        light(link.dataset.building, 'pin')
        return
      }
      const list = open.map((b) => b.id)
      const now = list.indexOf(link?.dataset.building ?? active?.id ?? '')
      const step = { ArrowRight: lean, ArrowLeft: -lean }[e.key]
      let next = null
      if (step) next = now < 0 ? (step > 0 ? 0 : null) : Math.min(list.length - 1, Math.max(0, now + step))
      else if (e.key === 'Home') next = 0
      else if (e.key === 'End') next = list.length - 1
      else if ((e.key === 'ArrowUp' || e.key === 'ArrowDown') && shown && !shown.about) {
        e.preventDefault()
        const up = e.key === 'ArrowUp'
        pick(floor === null ? 0 : Math.min(shown.lines.length - 1, Math.max(0, floor + (up ? 1 : -1))))
        return
      }
      if (next === null || !list[next]) return
      e.preventDefault()
      goTo(list[next], 'focus')
      root.current.querySelector(`[data-building="${list[next]}"]`)?.focus({ preventScroll: true })
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [view, active, family, floor, shown, open, lean, dark, light, goTo, pick])

  // ---- mouse: hover lights, a click keeps it on, a drag moves the town
  const floorAt = (b, a, e) => {
    const r = e.currentTarget.getBoundingClientRect()
    const unit = r.width / a.w
    const n = Math.floor(((r.bottom - e.clientY) / unit - a.base) / a.F)
    return b.lines.length > 1 ? Math.min(b.lines.length - 1, Math.max(0, n)) : null
  }
  const events = (b, a) => ({
    onPointerEnter: (e) => {
      if (e.pointerType !== 'mouse' || drag.current?.moved) return
      light(b.id, 'hover')
      setFloor(null)
      // first the windows come on, floor by floor; then the pointer picks one out
      const wait = active?.id === b.id || calm() ? 0 : b.lines.length * 80 + 260
      clearTimeout(over.current?.timer)
      const now = (over.current = { floor: floorAt(b, a, e), free: false })
      now.timer = setTimeout(() => {
        now.free = true
        setFloor(now.floor)
      }, wait)
    },
    onPointerMove: (e) => {
      if (e.pointerType !== 'mouse' || drag.current?.moved || !over.current) return
      over.current.floor = floorAt(b, a, e)
      if (over.current.free) setFloor(over.current.floor)
    },
    onPointerLeave: (e) => {
      if (e.pointerType !== 'mouse') return
      clearTimeout(over.current?.timer)
      over.current = null
      leave()
    },
    onFocus: (e) => {
      if (!e.currentTarget.matches(':focus-visible') || active?.id === b.id) return
      goTo(b.id, 'focus')
    },
    onBlur: (e) => {
      if (active?.by === 'focus' && !panel.current?.contains(e.relatedTarget)) dark()
    },
    onClick: (e) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey) return
      e.preventDefault()
      if (drag.current?.moved) return
      if (active?.id === b.id && active.by === 'pin') return dark()
      reach(b.id)
      light(b.id, 'pin')
      setFloor(null)
    },
  })

  const onDown = (e) => {
    drag.current = e.pointerType === 'mouse' && e.button === 0 ? { x: e.clientX, from: scroller.current.scrollLeft, moved: false } : null
  }
  const onMove = (e) => {
    const d = drag.current
    if (!d || !(e.buttons & 1)) return
    if (!d.moved && Math.abs(e.clientX - d.x) > 6) {
      d.moved = true
      scroller.current.dataset.held = ''
      touched.current = true
    }
    if (d.moved) {
      target.current = null
      scroller.current.scrollLeft = d.from - (e.clientX - d.x)
    }
  }
  useEffect(() => {
    // the click that ends a drag must not open a building, so the drag is forgotten a moment later
    const up = () => {
      delete scroller.current?.dataset.held
      setTimeout(() => {
        drag.current = null
      })
    }
    window.addEventListener('pointerup', up)
    return () => window.removeEventListener('pointerup', up)
  }, [])
  const onSky = (e) => {
    if (e.target.closest('a, button') || drag.current?.moved) return
    dark()
  }

  // ---- switches
  const toggle = (key) => {
    const next = family === key ? null : key
    touched.current = true
    dark()
    setFamily(next)
    const f = m.families.find((x) => x.key === next)
    if (f?.buildings.length) {
      // when none of its windows is in the picture, go to the nearest one
      const v = scroller.current.getBoundingClientRect()
      const near = f.buildings.map((b) => {
        const r = scroller.current.querySelector(`[data-id="${b.id}"]`).getBoundingClientRect()
        return { id: b.id, off: Math.max(v.left - r.right, r.left - v.right, -1) }
      })
      if (near.every((n) => n.off > -1)) reach(near.sort((a, b) => a.off - b.off)[0].id, true)
    }
    setSay(f ? `${f.title}: lit in ${f.buildings.length} of the buildings` : 'Lights out')
  }
  const showList = () => {
    dark()
    setView('list')
    requestAnimationFrame(() => {
      window.scrollTo(0, 0)
      listHead.current?.focus({ preventScroll: true })
    })
  }
  const showTown = () => {
    setView('town')
    requestAnimationFrame(() => {
      window.scrollTo(0, 0)
      listButton.current?.focus({ preventScroll: true })
    })
  }

  const style = {}
  for (const k of COLORS) if (HEX.test(settings?.colors?.[k] || '')) style[`--${k}`] = settings.colors[k]
  const one = m.name.join(' ')
  const plain = m.families.length ? 'plain' : 'warm'
  const docked = place === 'dock'

  return (
    <main ref={root} dir={m.dir} className={`${s.root} ${fonts}`} style={style} data-ready={ready || undefined} data-view={view}>
      <noscript>
        <style>{`.${s.dusk}{display:none}.${s.light},.${s.beam}{opacity:1!important}.${s.swatches},.${s.hint}{display:none!important}`}</style>
      </noscript>
      <svg className={s.defs} aria-hidden="true" focusable="false">
        <linearGradient id="ns-beam-l" x1="1" x2="0">
          <stop stopColor="#fff0c8" stopOpacity=".55" />
          <stop offset="1" stopColor="#fff0c8" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="ns-beam-r">
          <stop stopColor="#fff0c8" stopOpacity=".55" />
          <stop offset="1" stopColor="#fff0c8" stopOpacity="0" />
        </linearGradient>
      </svg>

      <div ref={stage} className={s.stage} data-night={night} data-bare={!m.families.length || undefined} data-family={family || undefined} hidden={view === 'list'}>
        <div className={s.sky} aria-hidden="true">
          <span className={s.stars} />
          <span className={s.clouds} />
          <Hills />
          <span className={s.river} />
          <span className={s.dusk} />
        </div>

        <div ref={scroller} className={s.scroller} onScroll={follow} onPointerDown={onDown} onPointerMove={onMove} onClick={onSky} onDragStart={(e) => e.preventDefault()}>
          <div className={s.town}>
            <span className={s.ground} aria-hidden="true" />
            <div ref={nameRef} className={s.name} data-hush={hush || undefined}>
              <h1 dir="auto" style={{ '--one': Math.max(9, wide(one)), '--two': Math.max(6, ...m.name.map(wide)) }} data-lines={wide(one) > 17 ? m.name.length : 1}>
                {m.name.map((t, i) => (
                  <span key={i}>{t} </span>
                ))}
              </h1>
              {m.role && (
                <p className={s.role} dir="auto">
                  {m.role}
                </p>
              )}
              {m.sentence && (
                <p className={s.sentence} dir="auto">
                  {m.sentence}
                </p>
              )}
            </div>
            <h2 className={s.sr}>The town: newest work first, education at the far end</h2>
            {m.buildings.map((b, i) => (
              <div key={b.id} className={s.plot} data-kind={b.kind} data-joined={b.joined || undefined} data-after={m.buildings[i - 1]?.kind}>
                {!b.joined && i > 0 && <Trees of={b.title + i} n={i === 1 ? 5 : 3} wide={i === 1 ? 190 : 96} />}
                <Building
                  b={b}
                  a={art[i]}
                  lit={active?.id === b.id}
                  floor={active?.id === b.id ? floor : null}
                  tab={tab === b.id}
                  plain={plain}
                  events={events(b, art[i])}
                />
              </div>
            ))}
            <div className={s.end} aria-hidden="true">
              <Trees of={`${one}end`} n={6} wide={230} />
            </div>
          </div>
        </div>
        <span className={s.ripples} aria-hidden="true" />

        {ready && <Outline scroller={scroller} buildings={m.buildings} art={art} family={family} active={active?.id} dir={m.dir} handle={outline} onTravel={(share) => {
          const el = scroller.current
          touched.current = true
          const x = share * el.scrollWidth - el.clientWidth / 2
          journey(x - (lean < 0 ? el.scrollLeft + el.scrollWidth - el.clientWidth : el.scrollLeft), false)
          target.current = null
        }} />}

        {showing && (
          <aside
            ref={panel}
            className={s.panel}
            aria-label={shown ? shown.title : fam.title}
            data-family={shown ? undefined : fam.key}
            data-dock={docked || undefined}
            onPointerEnter={() => clearTimeout(timer.current)}
            onPointerLeave={(e) => e.pointerType === 'mouse' && leave()}
            onBlur={(e) => {
              if (active?.by === 'focus' && !e.currentTarget.contains(e.relatedTarget) && !e.relatedTarget?.closest?.('[data-building]')) dark()
            }}
          >
            <div className={s.scroll} key={showing}>
              {shown ? (
                <BuildingPanel b={shown} floor={floor} onFloor={setFloor} onClose={dark} close={docked || active.by === 'pin'} />
              ) : (
                <FamilyPanel f={fam} onVisit={(id) => goTo(id)} onClose={() => setFamily(null)} />
              )}
            </div>
          </aside>
        )}

        <div className={s.bank}>
          {m.families.length > 0 && (
            <div className={s.swatches} role="group" aria-label="Light one family of skills across the town">
              {m.families.map((f) => (
                <button key={f.key} type="button" data-swatch={f.key} data-family={f.key} aria-pressed={family === f.key} onClick={() => toggle(f.key)}>
                  <i aria-hidden="true" />
                  <span dir="auto">{f.title}</span>
                </button>
              ))}
            </div>
          )}
          {open.length > 0 && (
            <p className={s.hint}>
              <span className={s.fine}>Pass over a building to light it</span>
              <span className={s.coarse}>Tap a building to light it</span>
            </p>
          )}
          <nav className={s.fixed} aria-label="Page">
            {open.length > 0 && (
              <a ref={listButton} className={s.button} href="#list" onClick={(e) => {
                e.preventDefault()
                showList()
              }}>
                Read as a list
              </a>
            )}
            {m.contact && (
              <a className={s.button} href={`#${m.contact}-text`} onClick={(e) => {
                e.preventDefault()
                setFamily(null)
                goTo(m.contact)
              }}>
                Contact
              </a>
            )}
          </nav>
        </div>
        <p className={s.sr} role="status">
          {say}
        </p>
      </div>

      <div id="list" className={s.list} hidden={ready && view !== 'list'}>
        <Reading resume={resume} on={m.on} ids={m.ids} headRef={listHead} onBack={ready ? showTown : null} />
      </div>
    </main>
  )
}
