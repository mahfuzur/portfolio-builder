import { memo, useEffect, useRef, useSyncExternalStore } from 'react'
import s from './sketchbook.module.css'

export const TOOLS = [
  { id: 'ink', name: 'Pencil', w: 2.4 },
  { id: 'blue', name: 'Blue pencil', w: 3 },
  { id: 'red', name: 'Red pencil', w: 3 },
  { id: 'yellow', name: 'Highlighter', w: 20 },
  { id: 'rubber', name: 'Rubber', w: 0 },
]
const KEY = 'sketchbook-doodles'
const NONE = []

// One small store per page, so drawing on a page only re-renders that page.
export function createDoodles() {
  let all = {}
  const subs = new Set()
  const tell = () => subs.forEach((f) => f())
  return {
    load() {
      try {
        all = JSON.parse(localStorage.getItem(KEY)) || {}
        tell()
      } catch {}
    },
    save() {
      try {
        localStorage.setItem(KEY, JSON.stringify(all))
      } catch {}
    },
    get: (k) => all[k] || NONE,
    set(k, v) {
      all = { ...all, [k]: v }
      tell()
    },
    subscribe(f) {
      subs.add(f)
      return () => subs.delete(f)
    },
  }
}

const path = (pts, off = 0) => {
  if (pts.length < 2) return `M${pts[0][0]} ${pts[0][1]}l0.1 0.1`
  // the second pass wanders a little, like the side of the lead catching the paper
  const q = pts.map(([x, y], i) => [x + off * Math.sin(i * 1.7), y + off * Math.cos(i * 2.3)])
  let d = `M${q[0][0].toFixed(1)} ${q[0][1].toFixed(1)}`
  for (let i = 1; i < q.length - 1; i++)
    d += `Q${q[i][0].toFixed(1)} ${q[i][1].toFixed(1)} ${((q[i][0] + q[i + 1][0]) / 2).toFixed(1)} ${((q[i][1] + q[i + 1][1]) / 2).toFixed(1)}`
  const e = q[q.length - 1]
  return `${d}L${e[0].toFixed(1)} ${e[1].toFixed(1)}`
}

const Mark = memo(function Mark({ st }) {
  const lead = `url(#lead-${st.c})`
  if (st.c === 'yellow') return <path d={path(st.pts)} stroke="var(--yellow)" strokeWidth={st.w} opacity="0.85" />
  return (
    <>
      <path d={path(st.pts)} stroke={lead} strokeWidth={st.w} />
      <path d={path(st.pts, 1.1)} stroke={lead} strokeWidth={st.w * 0.6} opacity="0.5" />
    </>
  )
})

export const DoodleLayer = memo(function DoodleLayer({ store, id }) {
  const strokes = useSyncExternalStore(store.subscribe, () => store.get(id), () => NONE)
  return (
    <svg className={s.doodles} aria-hidden="true" data-doodles={id}>
      {strokes.map((st, i) => (
        <Mark key={i} st={st} />
      ))}
    </svg>
  )
})

export function useDrawing(root, store, tool, mode) {
  const cur = useRef(null)

  useEffect(() => store.load(), [store])

  useEffect(() => {
    if (!tool) return
    const el = root.current
    const spec = TOOLS.find((t) => t.id === tool)
    const at = (e) => {
      const { box, k } = cur.current
      return [Math.round(((e.clientX - box.left) / k) * 10) / 10, Math.round(((e.clientY - box.top) / k) * 10) / 10]
    }
    const down = (e) => {
      const page = e.target.closest('[data-page]')
      if (!page || e.button) return
      e.preventDefault()
      const id = `${mode}:${page.dataset.page}`
      // the rubber cleans the whole page it is put down on
      if (tool === 'rubber') {
        store.set(id, NONE)
        return store.save()
      }
      const box = page.getBoundingClientRect()
      cur.current = { id, box, k: box.width / page.offsetWidth, pid: e.pointerId }
      store.set(id, [...store.get(id), { c: tool, w: spec.w, pts: [at(e)] }])
    }
    const move = (e) => {
      const c = cur.current
      if (!c || e.pointerId !== c.pid) return
      const events = e.getCoalescedEvents?.() || []
      const pts = (events.length ? events : [e]).map(at)
      const list = store.get(c.id)
      const st = list[list.length - 1]
      const add = []
      let [lx, ly] = st.pts[st.pts.length - 1]
      for (const p of pts)
        if (Math.hypot(p[0] - lx, p[1] - ly) > 2) {
          add.push(p)
          ;[lx, ly] = p
        }
      if (add.length) store.set(c.id, [...list.slice(0, -1), { ...st, pts: [...st.pts, ...add] }])
    }
    const up = () => {
      if (!cur.current) return
      cur.current = null
      store.save()
    }
    el.addEventListener('pointerdown', down)
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
    window.addEventListener('pointercancel', up)
    return () => {
      el.removeEventListener('pointerdown', down)
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      window.removeEventListener('pointercancel', up)
      up()
    }
  }, [tool, mode, root, store])
}

const BODY = { ink: '#4a4d57', blue: 'var(--blue)', red: 'var(--red)' }
function Tool({ id }) {
  if (id === 'rubber')
    return (
      <svg viewBox="0 0 44 96" aria-hidden="true">
        <rect x="7" y="8" width="30" height="40" rx="7" fill="#e9a3a0" />
        <path d="M7 26V15a7 7 0 0 1 7-7h16a7 7 0 0 1 7 7v11z" fill="#d98c8a" />
        <rect x="6" y="36" width="32" height="60" fill="#f4f1e6" />
        <path d="M6 46h32M6 74h32" stroke="var(--blue)" strokeWidth="7" />
      </svg>
    )
  if (id === 'yellow')
    return (
      <svg viewBox="0 0 44 96" aria-hidden="true">
        <path d="M15 20l12-9v13H15z" fill="#e3b400" />
        <path d="M12 24h20l5 16H7z" fill="#33363e" />
        <rect x="7" y="40" width="30" height="56" fill="#ffd92e" />
        <path d="M12 40v56" stroke="#fff3a8" strokeWidth="4" />
      </svg>
    )
  const c = BODY[id]
  return (
    <svg viewBox="0 0 44 96" aria-hidden="true">
      <path d="M22 4L10 38h24z" fill="#ecd2a6" />
      <path d="M22 4l-4.6 13h9.2z" fill={c} />
      <path d="M10 38q3-5 6 0 3-6 6 0 3-6 6 0 3-5 6 0v58H10z" fill={c} />
      <path d="M17 40v56" stroke="#fff" strokeOpacity=".35" strokeWidth="3" />
      <path d="M29 40v56" stroke="#000" strokeOpacity=".2" strokeWidth="3" />
    </svg>
  )
}

// `pages`: the pages now open, as [doodle id, what to call it]
export function Tray({ tool, setTool, store, open, setOpen, pages, touch, pad }) {
  // which of the open pages have marks on them
  const marked = useSyncExternalStore(
    store.subscribe,
    () => pages.map(([id]) => (store.get(id).length ? 1 : 0)).join(''),
    () => ''
  )
  useEffect(() => {
    if (!tool) return
    const esc = (e) => {
      if (e.key !== 'Escape') return
      setTool(null)
      setOpen(false)
    }
    window.addEventListener('keydown', esc)
    return () => window.removeEventListener('keydown', esc)
  }, [tool, setTool, setOpen])
  const now = TOOLS.find((t) => t.id === tool)
  return (
    <div className={s.tray} data-open={open || undefined} role="group" aria-label="Pencils to draw on the pages with">
      <button
        type="button"
        className={s.trayToggle}
        aria-expanded={open}
        aria-label={open ? 'Stop drawing' : 'Draw on the page'}
        onClick={() => {
          setOpen(!open)
          setTool(open ? null : 'ink')
        }}
      >
        <svg viewBox="0 0 40 40" aria-hidden="true">
          {open ? <path d="M11 11l18 18M29 11L11 29" /> : <path d="M9 31l3-9L26 8l6 6-14 14zM23 11l6 6M12 22l6 6" />}
        </svg>
      </button>
      <div className={s.tools}>
        {TOOLS.map((t) => (
          <button key={t.id} type="button" className={s.tool} aria-pressed={tool === t.id} aria-label={t.name} title={t.name} onClick={() => setTool(tool === t.id ? null : t.id)}>
            <Tool id={t.id} />
          </button>
        ))}
      </div>
      <p className={s.traySay} role="status" dir="ltr">
        {tool === 'rubber' ? 'Press on a page to rub it clean.' : tool ? `${now.name} in hand.${pad ? ' Tap it again to put it back.' : touch ? '' : ' Esc puts it back.'}` : ''}
      </p>
      {marked.includes('1') && (
        <div className={s.trayNote}>
          {pages.map(([id, name], i) =>
            marked[i] === '1' ? (
              <button
                key={id}
                type="button"
                onClick={() => {
                  store.set(id, NONE)
                  store.save()
                }}
              >
                Clear {name}
              </button>
            ) : null
          )}
        </div>
      )}
    </div>
  )
}
