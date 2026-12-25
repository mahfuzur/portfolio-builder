// The desktop: icons and windows that are picked up, put down and opened.
import { useEffect, useMemo, useRef, useState } from 'react'
import { Icon, useBefore, variantOf } from './art'
import { Everything } from './Flat'
import Menu from './Menu'
import Paper from './papers'
import Window from './Window'
import s from './desk.module.css'

const STEP = 8 // everything that is carried moves by this much
const LIST_OVER = 12
const PATTERNS = ['light', 'medium', 'dark']
const PAPER_W = { note: 688, folder: 528, bin: 528, printer: 400, education: 576, skills: 496, all: 640 }
const CELL_W = 136
const CELL_H = 108

const snap = (v) => Math.round(v / STEP) * STEP
const clamp = (v, lo, hi) => Math.max(lo, Math.min(Math.max(lo, hi), v))
const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

// Two lines under an icon. What does not fit is cut from the middle, so the year at the end stays.
function twoLines(text, room) {
  const wide = (t) => [...t].reduce((n, c) => n + (c.codePointAt(0) > 0x2e80 ? 16 : /[il.,:;'|!1 ]/i.test(c) ? 6 : /[mwn&]/i.test(c) ? 12 : 10), 0)
  const lines = ['']
  for (const word of text.split(/\s+/)) {
    const next = lines.at(-1) ? `${lines.at(-1)} ${word}` : word
    if (wide(next) <= room || !lines.at(-1)) lines[lines.length - 1] = next
    else lines.push(word)
  }
  if (lines.length <= 2 && lines.every((l) => wide(l) <= room)) return lines
  const chars = [...text]
  let head = ''
  let tail = ''
  if (wide(lines[0]) <= room) head = lines[0]
  else for (const c of chars) if (wide(head + c) <= room) head += c; else break
  const rest = [...text.slice(head.length).trim()]
  while (rest.length && wide(`..${rest.at(-1)}${tail}`) <= room) tail = rest.pop() + tail
  return [head, `${rest.length ? '..' : ''}${tail.trim()}`]
}

function FileIcon({ file, room = 128, picked, open, full, ...rest }) {
  const label = file.kind === 'job' ? [file.name, file.year].filter(Boolean).join(' ') : file.title
  const [a, b] = useMemo(() => twoLines(label, room), [label, room])
  return (
    <button type="button" className={s.icon} data-file={file.id} data-on={picked ? '' : undefined} aria-label={label} {...rest}>
      <Icon kind={file.icon} variant={variantOf(file, { open, full })} />
      <span className={s.label} aria-hidden="true">
        <span dir="auto">{a}</span>
        {b && (
          <>
            <br />
            <span dir="auto">{b}</span>
          </>
        )}
      </span>
    </button>
  )
}

export default function Desk({ m, pattern: firstPattern, single, startUp, onPrint, onRestart }) {
  const [size, setSize] = useState(null) // the field below the menu bar
  const [touch, setTouch] = useState(false)
  const [stage, setStage] = useState('wait')
  const [wins, setWins] = useState([])
  const [zooms, setZooms] = useState([])
  const [moved, setMoved] = useState({}) // icon id -> where it was put
  const [where, setWhere] = useState({}) // paper id -> 'desk' or 'bin'; without an entry it is in its folder
  const [picked, setPicked] = useState(null)
  const [asList, setAsList] = useState({})
  const [pattern, setPattern] = useState(firstPattern)
  const [carry, setCarry] = useState(null) // moving something with the keys
  const [job, setJob] = useState(null) // what the printer is busy with
  const [said, setSaid] = useState('')
  const [clock, setClock] = useState('')

  const field = useRef(null)
  const ghost = useRef(null)
  const origin = useRef({})
  const live = useRef({})
  const stop = useRef(null)
  const timers = useRef(new Set())
  const dragged = useRef(false)
  const zoomId = useRef(0)

  const compact = size ? size.w < 640 || size.h < 400 : false
  const rtl = m.rtl

  const files = useMemo(
    () => ({
      ...m.files,
      printer: { id: 'printer', kind: 'printer', icon: 'printer', title: 'Printer' },
      bin: { id: 'bin', kind: 'bin', icon: 'bin', title: 'Wastebasket' },
      all: { id: 'all', kind: 'all', title: 'All files' },
    }),
    [m]
  )
  const papersIn = (id) => (id === 'bin' ? Object.keys(where).filter((k) => where[k] === 'bin') : files[id].items.filter((k) => !where[k]))
  const standing = [...m.desk, 'printer', 'bin']
  const loose = Object.keys(where).filter((k) => where[k] === 'desk')
  const listed = (id) => (asList[id] ?? papersIn(id).length > LIST_OVER) && papersIn(id).length > 0

  // handlers below run from timers and listeners, so they read the latest state here
  live.current = { wins, size, compact, where, moved, files }

  const later = (fn, ms) => {
    const t = setTimeout(() => {
      timers.current.delete(t)
      fn()
    }, ms)
    timers.current.add(t)
  }

  // ---- size, time, start-up ----

  useBefore(() => {
    const el = field.current
    const read = () => setSize((z) => (z && z.w === el.clientWidth && z.h === el.clientHeight ? z : { w: el.clientWidth, h: el.clientHeight }))
    read()
    const ro = new ResizeObserver(read)
    ro.observe(el)
    const mq = window.matchMedia('(pointer: coarse)')
    const see = () => setTouch(mq.matches)
    see()
    mq.addEventListener('change', see)
    return () => {
      ro.disconnect()
      mq.removeEventListener('change', see)
    }
  }, [])

  useEffect(() => {
    const tell = () => {
      const d = new Date()
      setClock(`${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`)
    }
    tell()
    const t = setInterval(tell, 5000)
    return () => clearInterval(t)
  }, [])

  useEffect(() => {
    let off = false
    const set = timers.current
    const up = () => {
      if (off) return
      setStage('up')
      open('note', { quiet: true })
    }
    const go = () => {
      if (off) return
      if (!startUp || calm()) return up()
      setStage('bands')
      later(up, 620)
    }
    // the outlines need the finished size of the note, and that needs the faces
    const face = getComputedStyle(field.current).fontFamily
    Promise.race([Promise.all([document.fonts.load(`22px ${face}`), document.fonts.ready]), new Promise((r) => setTimeout(r, 1500))]).then(go, go)
    return () => {
      off = true
      set.forEach(clearTimeout)
      set.clear()
      stop.current?.()
    }
    // start-up happens once
  }, [])

  // a smaller screen pulls everything back into view
  useEffect(() => {
    if (!size || compact) return
    setWins((ws) =>
      ws.map((w) => {
        if (w.phase === 'measure') return w
        if (!w.w || !w.h) return { ...w, w: widthOf(w.id, size.w), phase: 'measure' }
        const wide = Math.min(w.w, size.w - 16)
        const tall = Math.min(w.h, size.h - 16)
        return { ...w, w: wide, h: tall, x: clamp(w.x, 72 - wide, size.w - 96), y: clamp(w.y, 0, size.h - 48) }
      })
    )
  }, [size, compact, files])

  // ---- windows ----

  const box = (el) => {
    const r = el.getBoundingClientRect()
    const f = field.current.getBoundingClientRect()
    return { x: r.left - f.left, y: r.top - f.top, w: r.width, h: r.height }
  }
  const middle = () => ({ x: live.current.size.w / 2 - 32, y: live.current.size.h / 2 - 24, w: 64, h: 48 })
  // a window leaves the icons uncovered
  const widthOf = (id, room) => Math.min(PAPER_W[id] || PAPER_W[files[id].kind] || 480, Math.max(320, Math.floor((room - CELL_W - 24) / STEP) * STEP))
  const homeOf = (id) => {
    const el = origin.current[id]?.isConnected ? origin.current[id] : field.current.querySelector(`[data-file="${id}"]`)
    return el?.isConnected ? el : null
  }

  // four nested outlines, one after another, 40ms apiece
  const zoom = (from, to, then) => {
    if (calm()) return then?.()
    const key = zoomId.current++
    const steps = [0.18, 0.42, 0.7, 1].map((t) => ({
      left: Math.round(from.x + (to.x - from.x) * t),
      top: Math.round(from.y + (to.y - from.y) * t),
      width: Math.round(from.w + (to.w - from.w) * t),
      height: Math.round(from.h + (to.h - from.h) * t),
    }))
    setZooms((z) => [...z, { key, steps }])
    later(() => {
      setZooms((z) => z.filter((x) => x.key !== key))
      then?.()
    }, 200)
  }

  const top = (ws) => ws.reduce((n, w) => Math.max(n, w.z), 10)
  const front = (id) =>
    setWins((ws) => {
      const w = ws.find((x) => x.id === id)
      return !w || w.z === top(ws) ? ws : ws.map((x) => (x.id === id ? { ...x, z: top(ws) + 1 } : x))
    })

  function open(id, { from, quiet } = {}) {
    if (from) origin.current[id] = from
    const { size: z, compact: c } = live.current
    setSaid(quiet ? '' : `${files[id].title}, open`)
    const inline = c && id === 'note'
    setWins((all) => {
      // on a phone the note is under the other windows, so asking for it puts them away
      const ws = inline ? all.filter((w) => w.id === 'note') : all
      if (ws.some((w) => w.id === id)) return ws.map((w) => (w.id === id ? { ...w, z: top(ws) + 1, focus: quiet ? w.focus : (w.focus || 0) + 1 } : w))
      return [...ws, { id, z: top(ws) + 1, x: 0, y: 0, w: widthOf(id, z.w), h: 0, phase: c && !inline ? 'zoom' : 'measure', focus: quiet ? 0 : 1 }]
    })
    if (c && !inline && !live.current.wins.some((w) => w.id === id)) grow(id, { x: 0, y: 0, w: z.w, h: z.h })
  }

  const grow = (id, to) => {
    const home = homeOf(id)
    zoom(home ? box(home) : middle(), to, () => setWins((ws) => ws.map((w) => (w.id === id ? { ...w, phase: 'open' } : w))))
  }

  // where a new window goes: the spot that hides least of what is already open
  const spot = (id, w, h) => {
    const { size: z, wins: ws } = live.current
    const side = CELL_W + 8
    const x0 = rtl ? side : 8
    const x1 = Math.max(x0, z.w - w - (rtl ? 8 : side))
    const y1 = Math.max(8, z.h - h - 12)
    if (id === 'note') return { x: snap((x0 + x1) / 2), y: snap(clamp((z.h - h) * 0.36, 8, y1)) }
    const others = ws.filter((o) => o.id !== id && o.phase !== 'measure' && o.w)
    const newest = others.reduce((a, b) => (!a || b.z > a.z ? b : a), null)
    let best = null
    for (let y = 8; y <= y1; y += STEP)
      for (let x = x0; x <= x1; x += STEP) {
        let cost = 0
        for (const o of others) {
          const over = Math.max(0, Math.min(x + w + 12, o.x + o.w + 12) - Math.max(x, o.x)) * Math.max(0, Math.min(y + h + 12, o.y + o.h + 12) - Math.max(y, o.y))
          cost += (over / Math.min(w * h, o.w * o.h)) * (files[o.id].parent ? 4000 : files[o.id].kind === 'folder' ? 900 : 220)
          // never square on top of another title bar
          if (Math.abs(x - o.x) < 24 && Math.abs(y - o.y) < 24) cost += 400
        }
        // two papers of one kind like to start level with each other
        if (newest && files[newest.id].parent && files[id].parent) cost += Math.min(Math.abs(y - newest.y), Math.abs(x - newest.x)) * 2
        cost += (x - x0) * 0.12 + y * 0.2
        if (!best || cost < best.cost) best = { cost, x: snap(x), y: snap(y) }
      }
    return best || { x: x0, y: 8 }
  }

  const measured = (id, el) => {
    const { size: z, compact: c } = live.current
    if (c) return grow(id, box(el))
    const w = el.offsetWidth
    // where two papers cannot lie next to each other, each leaves room for one above or below
    const stacked = files[id].parent && z.w - CELL_W - 24 < 2 * w + 12 && z.h > 800
    const h = Math.min(Math.ceil(el.offsetHeight / STEP) * STEP, z.h - 16, id === 'note' ? 720 : stacked ? Math.floor((z.h - 32) / 2 / STEP) * STEP : 704)
    const to = { ...spot(id, w, h), w, h }
    setWins((ws) => ws.map((x) => (x.id === id ? { ...x, ...to, phase: 'zoom' } : x)))
    grow(id, to)
  }

  const close = (id) => {
    const w = live.current.wins.find((x) => x.id === id)
    if (!w) return
    const el = field.current.querySelector(`[data-win="${id}"]`)
    const from = el && box(el)
    const inside = el?.contains(document.activeElement)
    setWins((ws) => ws.filter((x) => x.id !== id))
    setCarry(null)
    const home = homeOf(id)
    if (home && from) zoom(from, box(home))
    if (inside) later(() => (homeOf(id) || field.current.querySelector('[data-win] [role="group"]') || field.current.querySelector('[data-file]'))?.focus({ preventScroll: true }), 0)
  }

  // ---- papers and where they are ----

  const throwAway = (id) => {
    setWhere((p) => ({ ...p, [id]: 'bin' }))
    if (live.current.wins.some((w) => w.id === id)) close(id)
    setSaid(`${files[id].title} is in the wastebasket`)
    setPicked(null)
  }
  const putBack = (id) => {
    setWhere(({ [id]: _, ...rest }) => rest)
    setMoved(({ [id]: _, ...rest }) => rest)
    setSaid(`${files[id].title} is back in ${files[files[id].parent].title}`)
  }
  const cleanUp = () => {
    setWhere({})
    setMoved({})
    setSaid('Everything is back in its place')
  }

  const print = (id) => {
    if (job) return
    setJob({ id, title: id ? files[id].title : 'All files' })
    setSaid(`Printing ${id ? files[id].title : 'all files'}`)
    later(
      () => {
        setJob(null)
        later(() => onPrint(id), 30)
      },
      calm() ? 60 : 1000
    )
  }

  const drop = (id, from, at, target) => {
    const f = files[id]
    const into = target?.replace(/^win:/, '')
    if (into === 'printer' && id !== 'printer' && id !== 'bin') return print(id)
    if (into === 'bin' && id !== 'bin') {
      if (f.parent) throwAway(id)
      else setSaid(`${f.title} stays on the desktop`)
      return
    }
    if (into && into === f.parent) return from === f.parent ? undefined : putBack(id)
    if (target?.startsWith('win:')) return
    const { size: z } = live.current
    if (f.parent) setWhere((p) => ({ ...p, [id]: 'desk' }))
    setMoved((p) => ({ ...p, [id]: { x: clamp(snap(at.x), 0, z.w - CELL_W), y: clamp(snap(at.y), 0, z.h - 72) } }))
  }

  // ---- carrying things by hand ----

  // Only a dotted outline moves. What it stands for is redrawn where it is let go.
  const drag = (e, rect, { hold, resize, begin, done, seek }) => {
    if (e.button || !e.isPrimary) return
    stop.current?.()
    const id = e.pointerId
    const sx = e.clientX
    const sy = e.clientY
    let on = false
    let held = !hold
    let at = rect
    let lit = null
    const g = ghost.current
    const light = (el) => {
      if (el === lit) return
      lit?.removeAttribute('data-lit')
      lit = el
      lit?.setAttribute('data-lit', '')
    }
    const paint = () => {
      g.style.display = 'block'
      g.style.left = `${at.x}px`
      g.style.top = `${at.y}px`
      g.style.width = `${at.w}px`
      g.style.height = `${at.h}px`
    }
    const start = () => {
      on = true
      window.getSelection()?.removeAllRanges()
      dragged.current = true
      begin?.()
      paint()
    }
    const timer = hold ? setTimeout(() => ((held = true), start()), 300) : 0
    const target = (x, y) => {
      const el = document.elementFromPoint(x, y)
      return field.current.contains(el) ? el.closest('[data-drop]') : null
    }
    const move = (ev) => {
      if (ev.pointerId !== id) return
      const dx = ev.clientX - sx
      const dy = ev.clientY - sy
      if (!on) {
        if (!held) return Math.hypot(dx, dy) > 8 && end()
        if (Math.hypot(dx, dy) < 5) return
        start()
      }
      const z = live.current.size
      at = resize
        ? { ...rect, w: clamp(snap(rect.w + dx), 256, z.w - rect.x), h: clamp(snap(rect.h + dy), 160, z.h - rect.y) }
        : { ...rect, x: snap(rect.x + dx), y: Math.max(0, snap(rect.y + dy)) }
      paint()
      if (seek) light(seek(target(ev.clientX, ev.clientY)))
    }
    const up = (ev) => {
      if (ev.pointerId !== id) return
      const was = on
      const el = seek && target(ev.clientX, ev.clientY)
      end()
      if (was) done(at, el?.dataset.drop)
    }
    const key = (ev) => ev.key === 'Escape' && (ev.preventDefault(), ev.stopPropagation(), end())
    const still = (ev) => on && ev.preventDefault()
    const end = () => {
      clearTimeout(timer)
      light(null)
      g.style.display = 'none'
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      window.removeEventListener('pointercancel', end)
      window.removeEventListener('keydown', key, true)
      window.removeEventListener('touchmove', still)
      stop.current = null
      // the click that follows a drag is not a click
      setTimeout(() => (dragged.current = false), 0)
    }
    stop.current = end
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
    window.addEventListener('pointercancel', end)
    window.addEventListener('keydown', key, true)
    window.addEventListener('touchmove', still, { passive: false })
  }

  const grab = (e, id) => {
    const w = live.current.wins.find((x) => x.id === id)
    drag(e, { x: w.x, y: w.y, w: w.w, h: w.h }, { done: (at) => settle(id, at) })
  }
  const stretch = (e, id) => {
    const w = live.current.wins.find((x) => x.id === id)
    drag(e, { x: w.x, y: w.y, w: w.w, h: w.h }, { resize: true, done: (at) => setWins((ws) => ws.map((x) => (x.id === id ? { ...x, w: at.w, h: at.h } : x))) })
  }
  const settle = (id, at) => {
    const z = live.current.size
    setWins((ws) => ws.map((x) => (x.id === id ? { ...x, x: clamp(at.x, 72 - x.w, z.w - 72), y: clamp(at.y, 0, z.h - 40) } : x)))
  }

  // ---- icons ----

  const tapOpens = single || touch || compact
  const iconProps = (id, group) => ({
    picked: picked === id,
    open: files[id].kind === 'folder' && wins.some((w) => w.id === id),
    full: id === 'bin' && papersIn('bin').length > 0,
    'data-drop': files[id].kind === 'folder' || id === 'printer' || id === 'bin' ? id : undefined,
    onPointerDown: (e) => {
      if (compact) return
      const el = e.currentTarget
      drag(e, box(el), {
        hold: e.pointerType === 'touch' && group !== 'desk',
        begin: () => setPicked(id),
        seek: (t) => {
          const key = t?.dataset.drop
          return key === 'printer' || key === 'bin' || (files[id].parent && key === files[id].parent && group !== key) ? (t === el ? null : t) : null
        },
        done: (at, target) => drop(id, group, at, target === id ? undefined : target),
      })
    },
    onClick: (e) => {
      if (dragged.current) return
      // a second click on what is already picked opens it, however slow it comes
      if (tapOpens || picked === id) {
        setPicked(id)
        open(id, { from: e.currentTarget })
      } else setPicked(id)
    },
    onKeyDown: (e) => iconKey(e, id),
    onFocus: (e) => e.currentTarget.matches(':focus-visible') && setPicked(id),
  })

  const iconKey = (e, id) => {
    if (e.key === 'Enter') {
      e.preventDefault()
      return open(id, { from: e.currentTarget })
    }
    if (e.key === ' ') {
      e.preventDefault()
      return setPicked(id)
    }
    const way = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]
    if (!way) return
    e.preventDefault()
    const here = box(e.currentTarget)
    let best = null
    for (const el of e.currentTarget.closest('[data-group]').querySelectorAll('[data-file]')) {
      if (el === e.currentTarget) continue
      const b = box(el)
      const dx = b.x - here.x
      const dy = b.y - here.y
      const ahead = dx * way[0] + dy * way[1]
      if (ahead < 4) continue
      const cost = ahead + 2.5 * Math.abs(dx * way[1] + dy * way[0])
      if (!best || cost < best.cost) best = { cost, el }
    }
    best?.el.focus()
  }

  const placeOf = (id) => {
    if (moved[id]) return { x: clamp(moved[id].x, 0, size.w - CELL_W), y: clamp(moved[id].y, 0, size.h - 72) }
    const rows = Math.max(1, Math.floor((size.h - 12) / CELL_H))
    const i = standing.indexOf(id)
    // papers put on the desk from the menu start on the far side
    if (i < 0) {
      const j = loose.indexOf(id)
      const x = 8 + Math.floor(j / rows) * CELL_W
      return { x: rtl ? size.w - CELL_W - x : x, y: 12 + (j % rows) * CELL_H }
    }
    const x = 8 + Math.floor(i / rows) * CELL_W
    return { x: rtl ? x : size.w - CELL_W - x, y: 12 + (i % rows) * CELL_H }
  }

  // ---- what the menus act on ----

  const shown = wins.filter((w) => w.phase !== 'measure')
  const active = shown.reduce((a, b) => (!a || b.z > a.z ? b : a), null)
  const subject = picked || active?.id || null
  const paper = subject && files[subject]?.parent ? subject : null
  const folder = active && files[active.id].kind === 'folder' ? active.id : picked && files[picked]?.kind === 'folder' ? picked : null
  const pair = [...shown].filter((w) => w.id !== 'note' && files[w.id].kind !== 'folder').sort((a, b) => b.z - a.z).slice(0, 2)

  const beside = () => {
    const wide = size.w - CELL_W - 24
    const across = wide >= 720
    const [b, a] = pair
    const x0 = rtl ? CELL_W + 16 : 8
    const w = across ? Math.floor((wide - 8) / 2 / STEP) * STEP : Math.floor(wide / STEP) * STEP
    const h = Math.min(640, across ? size.h - 24 : Math.floor((size.h - 32) / 2 / STEP) * STEP)
    const at = (k) => (across ? { x: x0 + k * (w + 8), y: 8, w, h } : { x: x0, y: 8 + k * (h + 8), w, h })
    setWins((ws) => ws.map((x) => (x.id === a.id ? { ...x, ...at(0), z: top(ws) + 1 } : x.id === b.id ? { ...x, ...at(1), z: top(ws) + 2 } : x)))
    setSaid(`${files[a.id].title} and ${files[b.id].title}, side by side`)
  }

  // the keyboard's way of dragging: arrows shift the outline, Enter puts the thing down
  const lift = (kind, id) => {
    const el = field.current.querySelector(kind === 'icon' ? `[data-file="${id}"]` : `[data-win="${id}"]`)
    if (el) later(() => setCarry({ kind, id, rect: box(el), back: el }), 0)
  }
  const land = (keep) => {
    const { kind, id, rect } = carry
    setCarry(null)
    if (keep) {
      if (kind === 'icon') {
        if (files[id].parent) setWhere((p) => ({ ...p, [id]: 'desk' }))
        setMoved((p) => ({ ...p, [id]: { x: clamp(snap(rect.x), 0, size.w - CELL_W), y: clamp(snap(rect.y), 0, size.h - 72) } }))
      } else if (kind === 'size') setWins((ws) => ws.map((x) => (x.id === id ? { ...x, w: rect.w, h: rect.h } : x)))
      else settle(id, { x: snap(rect.x), y: snap(rect.y) })
      setSaid('Put down')
    }
    later(() => field.current.querySelector(kind === 'icon' ? `[data-file="${id}"]` : `[data-win="${id}"] [role="group"]`)?.focus({ preventScroll: true }), 0)
  }
  const nudge = (dx, dy) =>
    setCarry((c) => {
      const r = c.rect
      if (c.kind === 'size') return { ...c, rect: { ...r, w: clamp(snap(r.w) + dx, 256, size.w - r.x), h: clamp(snap(r.h) + dy, 160, size.h - r.y) } }
      return { ...c, rect: { ...r, x: clamp(snap(r.x) + dx, 72 - r.w, size.w - 72), y: clamp(snap(r.y) + dy, 0, size.h - 40) } }
    })

  const thing = picked ? files[picked].title : active ? files[active.id].title : ''
  const menus = [
    {
      label: m.initials,
      say: `${m.initials} menu`,
      mark: true,
      items: [
        { label: 'Read the note', run: () => open('note') },
        { label: 'List all files', run: () => open('all') },
        '-',
        { label: 'Start again', run: onRestart },
      ],
    },
    {
      label: 'File',
      items: [
        { label: 'Open', off: !picked, run: () => open(picked) },
        { label: 'Print', off: !subject || subject === 'bin', run: () => print(subject === 'printer' || subject === 'all' ? null : subject) },
        !compact && { label: 'Move', off: !picked, run: () => lift('icon', picked) },
        '-',
        !compact && { label: 'Put on desktop', off: !paper || where[paper] === 'desk', run: () => (setWhere((p) => ({ ...p, [paper]: 'desk' })), setPicked(paper), setSaid(`${files[paper].title} is on the desktop`)) },
        { label: 'Put back', off: !paper || !where[paper], run: () => putBack(paper) },
        { label: 'Throw away', off: !paper || where[paper] === 'bin', run: () => throwAway(paper) },
        '-',
        { label: 'Close', off: !active, run: () => close(active.id) },
        { label: 'Close all', off: !active, run: () => (setWins([]), setSaid('All windows closed')) },
      ],
    },
    {
      label: 'View',
      items: [
        { label: 'By icon', off: !folder, on: Boolean(folder) && !listed(folder), run: () => setAsList((v) => ({ ...v, [folder]: false })) },
        { label: 'By name', off: !folder, on: Boolean(folder) && listed(folder), run: () => setAsList((v) => ({ ...v, [folder]: true })) },
        '-',
        ...PATTERNS.map((p) => ({ label: { light: 'Light grey', medium: 'Middle grey', dark: 'Dark grey' }[p], tone: p, on: pattern === p, run: () => setPattern(p) })),
        '-',
        { label: 'Clean up', off: !Object.keys(moved).length && !Object.keys(where).length, run: cleanUp },
      ],
    },
    !compact && {
      label: 'Window',
      items: [
        { label: 'Move', off: !active, run: () => lift('win', active.id) },
        { label: 'Size', off: !active, run: () => lift('size', active.id) },
        { label: 'Side by side', off: pair.length < 2, run: beside },
        shown.length > 0 && '-',
        ...[...shown].sort((a, b) => files[a.id].title.localeCompare(files[b.id].title)).map((w) => ({ label: files[w.id].title, on: w === active, run: () => open(w.id) })),
      ],
    },
  ].filter(Boolean)

  // ---- drawing ----

  const inFolder = (id) => {
    const inside = papersIn(id)
    if (!inside.length)
      return (
        <p className={s.empty}>
          <bdi>{id === 'bin' ? (compact ? 'Nothing here.' : 'Nothing here. Drop a paper on the basket to put it aside. It can always be put back.') : 'Nothing here. Its papers are on the desktop or in the wastebasket.'}</bdi>
        </p>
      )
    if (listed(id)) {
      const jobs = files[inside[0]].kind === 'job'
      return (
        <div className={s.list} data-group="" data-three={jobs && inside.some((k) => files[k].under) ? '' : undefined}>
          {inside.map((k, i) => {
            const { picked: on, open: _o, full: _f, ...rest } = iconProps(k, id)
            const f = files[k]
            return (
              <button key={k} type="button" className={s.row} data-file={k} data-on={on ? '' : undefined} tabIndex={(inside.includes(picked) ? picked === k : i === 0) ? 0 : -1} {...rest}>
                <span dir="auto">{f.name}</span>
                {f.under && <span dir="auto">{f.under}</span>}
                <span>{f.year}</span>
              </button>
            )
          })}
        </div>
      )
    }
    return (
      <div className={s.grid} data-group="">
        {inside.map((k, i) => (
          <FileIcon key={k} file={files[k]} room={144} tabIndex={(inside.includes(picked) ? picked === k : i === 0) ? 0 : -1} {...iconProps(k, id)} />
        ))}
      </div>
    )
  }

  const hint = () => {
    const verb = tapOpens ? 'Tap' : 'Double-click'
    if (!files.note.first) return ''
    return `${verb} ${files.note.first} to open it.${files.note.compare && !compact ? ' Lay two papers side by side to compare them, or drop one on the printer.' : ''}`
  }

  const inside = (f) => {
    if (f.kind === 'folder' || f.kind === 'bin') return inFolder(f.id)
    if (f.kind === 'all') return <Everything m={m} inWindow />
    if (f.kind === 'printer')
      return (
        <div className={s.jobs}>
          <p>
            <bdi>{compact ? 'Pick what to print.' : 'Drop a paper or a folder on the printer, or pick one here.'}</bdi>
          </p>
          <ul>
            {[null, ...m.desk].map((id) => (
              <li key={id || 'all'}>
                <button type="button" onClick={() => print(id)}>
                  {id ? files[id].title : 'Everything'}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )
    return <Paper file={f} years={m.years} compact={compact} hint={hint()} />
  }

  const stripOf = (f) => {
    if (f.kind === 'folder' || f.kind === 'bin') {
      const n = papersIn(f.id).length
      const all = f.items?.length === n
      const spans = f.items?.map((k) => files[k].from).filter(Boolean).map((d) => d.slice(0, 4)).sort() || []
      if (!n) return ['Empty', '']
      return [all ? f.count : `${n} ${n === 1 ? 'paper' : 'papers'}`, spans.length ? `since ${spans[0]}` : '']
    }
    if (f.place && !compact) return [`${f.place[0]} of ${f.place[1]}`, files[f.parent].title]
    return null
  }

  // on a phone the papers of a folder follow each other without going back to it
  const footOf = (f) => {
    if (!compact || !f.parent) return null
    const row = files[f.parent].items
    const i = row.indexOf(f.id)
    if (row.length < 2) return null
    const turn = (to) => {
      origin.current[to] = origin.current[f.id]
      setPicked(to)
      setWins((ws) => (ws.some((w) => w.id === to) ? ws.filter((w) => w.id !== f.id).map((w) => (w.id === to ? { ...w, z: top(ws) + 1 } : w)) : ws.map((w) => (w.id === f.id ? { ...w, id: to, focus: (w.focus || 0) + 1 } : w))))
    }
    return (
      <div className={s.foot}>
        <button type="button" disabled={i === 0} onClick={() => turn(row[i - 1])} aria-label="Previous paper">
          <i data-way="back" />
        </button>
        <span>
          {i + 1} of {row.length}
        </span>
        <button type="button" disabled={i === row.length - 1} onClick={() => turn(row[i + 1])} aria-label="Next paper">
          <i data-way="on" />
        </button>
      </div>
    )
  }

  const win = (w, inline) => {
    const f = files[w.id]
    return (
      <Window
        key={w.id}
        win={w}
        title={f.title}
        strip={stripOf(f)}
        active={active?.id === w.id}
        compact={compact}
        inline={inline}
        plain={f.kind === 'note'}
        rtl={rtl}
        foot={footOf(f)}
        onFront={(id) => {
          front(id)
          setPicked((p) => (p && field.current.querySelector(`[data-win="${id}"] [data-file="${p}"]`) ? p : null))
        }}
        onClose={close}
        onGrab={grab}
        onSize={stretch}
        onMeasured={measured}
      >
        {inside(f)}
      </Window>
    )
  }

  const icons = [...standing, ...loose]
  const note = wins.find((w) => w.id === 'note')
  const lone = icons.includes(picked) ? picked : icons[0]
  return (
    <div className={s.desk} data-stage={stage} data-touch={touch ? '' : undefined} data-compact={compact ? '' : undefined}>
      <div className={s.pattern} style={{ backgroundImage: `var(--tone-${pattern})` }} />
      <h1 className={s.hid}>
        {m.name}
        {m.label && `, ${m.label}`}
      </h1>
      <button type="button" className={s.skip} onClick={() => open('all')}>
        List all files
      </button>
      <div className={s.top}>{stage === 'up' && <Menu menus={menus} blink={!calm()} right={<span className={s.clock}>{!compact && thing ? <b dir="auto">{thing}</b> : null}{clock}</span>} />}</div>
      <main
        ref={field}
        className={s.field}
        onPointerDown={(e) => !e.target.closest('[data-file], [data-win]') && setPicked(null)}
      >
        {stage === 'up' && size && (
          <div className={s.floor} inert={compact && wins.some((w) => w.id !== 'note')}>
            {compact && note && win(note, true)}
            <div className={s.icons} data-group="" role="group" aria-label="Desktop">
              {icons.map((id) => {
                const at = compact ? null : placeOf(id)
                return <FileIcon key={id} file={files[id]} room={compact ? 118 : undefined} tabIndex={id === lone ? 0 : -1} style={at ? { left: at.x, top: at.y } : undefined} {...iconProps(id, 'desk')} />
              })}
            </div>
          </div>
        )}
        {wins.filter((w) => !(compact && w.id === 'note')).map((w) => win(w))}
        {zooms.map((z) => (
          <div key={z.key} className={s.zoom} aria-hidden="true">
            {z.steps.map((r, i) => (
              <i key={i} style={{ ...r, animationDelay: `${i * 40}ms` }} />
            ))}
          </div>
        ))}
        <div ref={ghost} className={s.ghost} aria-hidden="true" />
        {carry && (
          <>
            <div className={s.ghost} style={{ display: 'block', left: carry.rect.x, top: carry.rect.y, width: carry.rect.w, height: carry.rect.h }} aria-hidden="true" />
            <div
              className={s.carry}
              role="group"
              tabIndex={0}
              ref={(el) => el && !el.contains(document.activeElement) && el.focus({ preventScroll: true })}
              aria-label={`${carry.kind === 'size' ? 'Sizing' : 'Moving'} ${files[carry.id].title}. Arrow keys ${carry.kind === 'size' ? 'change it' : 'move it'}, Enter puts it down, Escape leaves it as it was.`}
              onKeyDown={(e) => {
                const k = e.shiftKey ? 5 * STEP : STEP
                const d = { ArrowLeft: [-k, 0], ArrowRight: [k, 0], ArrowUp: [0, -k], ArrowDown: [0, k] }[e.key]
                if (d) nudge(...d)
                else if (e.key === 'Enter' && e.target === e.currentTarget) land(true)
                else if (e.key === 'Escape') land(false)
                else return
                e.preventDefault()
                e.stopPropagation()
              }}
            >
              <span>Arrow keys {carry.kind === 'size' ? 'change the size' : 'move it'}</span>
              <button type="button" onClick={() => land(true)}>
                Put down
              </button>
              <button type="button" onClick={() => land(false)}>
                Cancel
              </button>
            </div>
          </>
        )}
        {job && (
          <div className={s.printing} role="status">
            <div className={s.slot} aria-hidden="true">
              <i>
                <b />
                <b />
                <b />
                <b />
              </i>
            </div>
            <p>
              Printing
              <span dir="auto">{twoLines(job.title, 280).join(' ')}</span>
            </p>
          </div>
        )}
      </main>
      <p className={s.hid} aria-live="polite">
        {said}
      </p>
    </div>
  )
}
