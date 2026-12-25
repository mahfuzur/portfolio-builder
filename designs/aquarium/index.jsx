import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { model } from './model'
import { createTank } from './tank'
import Label, { Words } from './Label'
import Mark from './Mark'
import { fonts } from './fonts'
import s from './aquarium.module.css'

const useEarly = typeof window === 'undefined' ? useEffect : useLayoutEffect
const same = (a, b) => a === b || (a && b && ['x', 'y', 'w', 'h'].every((k) => Math.abs((a[k] || 0) - (b[k] || 0)) < 1))

// A button that answers to being held as well as to a click, a tap, Enter and Space.
function Hold({ wait, onCall, children, ...rest }) {
  const timer = useRef(0)
  const done = useRef(false)
  const [down, setDown] = useState(false)
  const stop = () => {
    clearTimeout(timer.current)
    setDown(false)
  }
  useEffect(() => () => clearTimeout(timer.current), [])
  return (
    <button
      type="button"
      {...rest}
      data-down={down || undefined}
      onPointerDown={(e) => {
        if (e.button) return
        done.current = false
        setDown(true)
        clearTimeout(timer.current)
        timer.current = setTimeout(() => {
          done.current = true
          onCall()
        }, wait)
      }}
      onPointerUp={stop}
      onPointerLeave={stop}
      onPointerCancel={stop}
      onContextMenu={(e) => e.preventDefault()}
      onClick={() => {
        stop()
        if (!done.current) onCall()
        done.current = false
      }}
    >
      {children}
    </button>
  )
}

export default function Aquarium({ resume, settings }) {
  const m = useMemo(() => model(resume, settings), [resume, settings])
  const [live, setLive] = useState(false)
  const [plain, setPlain] = useState(false) // no canvas: the placard and the list, nothing else
  const [still, setStill] = useState(false)
  const [open, setOpen] = useState(null) // { item, box, dir }; the note about the person has no item
  const [list, setList] = useState(false)
  const [hint, setHint] = useState('fresh') // 'fresh', 'lost' or ''
  const [area, setArea] = useState({ w: 0, h: 0, sign: null })
  const [over, setOver] = useState(null)
  const [coming, setComing] = useState('')

  const root = useRef(null)
  const glass = useRef(null)
  const canvas = useRef(null)
  const sign = useRef(null)
  const tag = useRef(null)
  const tank = useRef(null)
  const press = useRef(null)
  const next = useRef({})
  const listHead = useRef(null)
  const listButton = useRef(null)
  const lostTimer = useRef(0)
  const stepped = useRef(0)

  // the tank
  useEarly(() => {
    const t = createTank(canvas.current, m, {
      onOpen: (item, box, dir) => {
        setComing('')
        setOpen({ item, box, dir })
        setHint('')
      },
      onLost: () => {
        setComing('')
        setHint('lost')
        clearTimeout(lostTimer.current)
        lostTimer.current = setTimeout(() => setHint((h) => (h === 'lost' ? '' : h)), 6000)
      },
      onHover: setOver,
    })
    if (!t) {
      setPlain(true)
      return
    }
    tank.current = t
    const quiet = window.matchMedia('(prefers-reduced-motion: reduce)')
    const follow = () => setStill(quiet.matches)
    t.still(quiet.matches)
    follow()
    quiet.addEventListener('change', follow)
    let known = null
    const measure = () => {
      if (!glass.current || !sign.current) return
      const g = glass.current.getBoundingClientRect(), p = sign.current.getBoundingClientRect()
      const covers = p.top < g.bottom - 20 && p.height > 0
      const box = covers ? { x: p.left - g.left, y: p.top - g.top, w: p.width, h: p.height } : null
      const now = { w: g.width, h: g.height, sign: box }
      if (known && Math.abs(known.w - now.w) < 1 && Math.abs(known.h - now.h) < 1 && same(known.sign, now.sign)) return
      known = now
      setOpen(null)
      setArea(now)
      t.resize(g.width, g.height, box)
    }
    const watch = new ResizeObserver(measure)
    watch.observe(glass.current)
    watch.observe(sign.current)
    measure()
    setLive(true)
    return () => {
      watch.disconnect()
      quiet.removeEventListener('change', follow)
      clearTimeout(lostTimer.current)
      clearTimeout(press.current?.timer)
      t.destroy()
      tank.current = null
    }
  }, [m])
  useEffect(() => tank.current?.still(still), [still])

  useEffect(() => {
    const was = document.body.style.background
    document.body.style.background = m.colors.wood
    return () => {
      document.body.style.background = was
    }
  }, [m])

  const close = useCallback(() => {
    setOpen(null)
    setComing('')
    tank.current?.letGo()
  }, [])
  // closing a label from inside it gives the focus back to the silhouette it came from
  const shut = useCallback(() => {
    const inside = document.activeElement?.closest?.(`.${s.label}`)
    const kind = open?.item?.kind
    close()
    if (inside) (root.current.querySelector(kind ? `[data-key="${kind}"]` : '[data-note]') || listButton.current)?.focus()
  }, [open, close])
  const summon = useCallback((item) => {
    setOpen(null)
    setList(false)
    next.current[item.kind] = item.n + 1
    if (!tank.current?.call(item.id)) return
    setComing(item.title)
  }, [])
  // the key calls the next of its kind
  const callKind = (k) => {
    stepped.current = 0
    summon(k.items[(next.current[k.id] || 0) % k.items.length])
  }
  const step = (item, d) => {
    // the label goes away while the next one swims over, so the focus is handed on to the new one
    stepped.current = document.activeElement?.matches?.(':focus-visible') ? d : 0
    const all = m.kinds.find((k) => k.id === item.kind).items
    summon(all[(item.n + d + all.length) % all.length])
  }
  const callNote = () => {
    if (open && !open.item) return close()
    close()
    setList(false)
    setHint('')
    const p = area.sign
    // in front of the water the note opens beside the placard; under the glass it opens above it
    setOpen(p ? { item: null, box: p, dir: m.rtl ? -1 : 1 } : { item: null, box: { x: 0, y: area.h - 4, w: area.w, h: 4 }, dir: 1 })
  }

  useEffect(() => {
    if (!open && !list) return
    const key = (e) => {
      if (e.key !== 'Escape') return
      if (list) {
        setList(false)
        listButton.current?.focus()
        return
      }
      shut()
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [open, list, shut])
  useEffect(() => {
    if (list) listHead.current?.focus()
  }, [list])

  // ---------------------------------------------------------------- the glass
  const spot = (e) => {
    const g = glass.current.getBoundingClientRect()
    return [e.clientX - g.left, e.clientY - g.top]
  }
  const onDown = (e) => {
    if (e.button || !tank.current || press.current) return
    if (e.target !== canvas.current) return
    const [x, y] = spot(e)
    try {
      canvas.current.setPointerCapture(e.pointerId)
    } catch {}
    tank.current.ring(x, y)
    const p = { id: e.pointerId, x, y, held: false }
    p.timer = setTimeout(() => {
      p.held = true
      send(p.x, p.y, true)
    }, m.hold)
    press.current = p
  }
  const send = (x, y, held) => {
    setOpen(null)
    setOver(null)
    const item = tank.current?.press(x, y, held)
    setComing(item?.title || '')
    if (item) next.current[item.kind] = item.n + 1
  }
  const onMove = (e) => {
    const [x, y] = spot(e)
    const p = press.current
    if (p?.id === e.pointerId) {
      p.x = x
      p.y = y
      if (p.held) tank.current?.follow(x, y)
    } else if (e.pointerType === 'mouse' && e.target === canvas.current) {
      tank.current?.hover(x, y)
      if (tag.current) tag.current.style.transform = `translate(${Math.min(x + 16, area.w - 200)}px, ${y + 18}px)`
    }
  }
  const onUp = (e) => {
    const p = press.current
    if (p?.id !== e.pointerId) return
    clearTimeout(p.timer)
    press.current = null
    if (p.held) tank.current?.lift()
    else if (e.type === 'pointerup') send(p.x, p.y, false)
    else {
      close()
      tank.current?.unring()
    }
  }

  const colors = Object.fromEntries(Object.entries(m.colors).map(([k, v]) => [`--${k}`, v]))
  const things = m.kinds.length > 0
  const swims = m.kinds.some((k) => k.id === 'work' || k.id === 'projects')
  const listed = plain || list
  const talk = hint === 'lost' ? 'It lost interest. Keep holding, or give the glass one short tap.' : 'Hold a finger to the glass and the nearest one comes over. A tap works too.'

  return (
    <main ref={root} className={`${s.root} ${fonts}`} style={colors} data-live={live || undefined} data-plain={plain || undefined} data-rtl={m.rtl || undefined} data-aquarium="">
      <noscript>
        <style>{`[data-aquarium]{height:auto!important;min-height:100vh;overflow:visible!important;display:flex!important;flex-direction:column}
[data-aquarium] canvas,[data-aquarium] [data-script]{display:none!important}
[data-aquarium] [data-list]{position:static!important;clip-path:none!important;opacity:1!important;overflow:visible!important;pointer-events:auto!important;animation:none!important}
[data-aquarium]{align-items:center;padding:16px}
[data-aquarium]>*{width:100%!important;max-width:760px}
[data-aquarium]>div:first-of-type{display:none}
[data-aquarium] [data-sign]{display:block!important;position:relative!important;inset:auto!important;order:-1;max-height:none!important;margin:0 0 16px!important}`}</style>
      </noscript>

      <div ref={glass} className={s.glass} onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp} onPointerLeave={() => { tank.current?.hover(); setOver(null) }}>
        <canvas ref={canvas} className={s.water} aria-hidden="true" onContextMenu={(e) => e.preventDefault()} />
        <div className={s.pane} aria-hidden="true" />
        {things && swims && (
          <p className={s.hint} data-on={hint === 'fresh' || hint === 'lost' || undefined} data-lost={hint === 'lost' || undefined} data-script="" aria-hidden="true">{talk}</p>
        )}
        <p ref={tag} className={s.tag} hidden={!over || Boolean(open)} aria-hidden="true" dir="auto">{over?.title}</p>

      </div>

      <div ref={sign} className={s.placard} data-sign="" style={{ '--n': m.kinds.length }}>
        <i className={s.screws} aria-hidden="true" />
        <div className={s.who}>
          <h1 className={s.name} data-long={m.name.length > 24 || undefined} dir="auto">
            {m.note.length > 0 && live ? <Hold wait={m.hold} onCall={callNote} tabIndex={-1}>{m.name}</Hold> : m.name}
          </h1>
          {(m.label || m.where) && <p className={s.role} dir="auto">{[m.label, m.where].filter(Boolean).join(' · ')}</p>}
          {m.sentence && <p className={s.sentence} dir="auto">{m.sentence}</p>}
          {m.note.length > 0 && !plain && (
            <Hold wait={m.hold} onCall={callNote} className={s.more} data-note="" data-script="" aria-expanded={Boolean(open && !open.item)}>
              More about me
            </Hold>
          )}
        </div>
        {things && !plain && (
          <ul className={s.key} data-script="" aria-label="Who lives here">
            {m.kinds.map((k) => (
              <li key={k.id}>
                <Hold wait={m.hold} onCall={() => callKind(k)} data-key={k.id} aria-pressed={open?.item?.kind === k.id}>
                  <Mark kind={k.id} className={s.mark} />
                  <span className={s.word}>{k.word}</span>
                  <span className={s.count}>{k.items.length} {k.creature[k.items.length === 1 ? 0 : 1]}</span>
                </Hold>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className={s.listing} data-list="" data-open={listed || undefined} id="aquarium-list" role={list ? 'dialog' : undefined} aria-label="Everything in the tank, as a list">
        <div className={s.sheet}>
          <h2 ref={listHead} tabIndex={-1} className={s.listTitle}>Everything in the tank</h2>
          {m.note.length > 0 && (
            <section className={s.block}>
              <h3>About</h3>
              {m.note.map((n, i) => (
                <div key={i}>
                  {n.head && <h4>{n.head}</h4>}
                  {n.text.map((p, k) => <p key={k} dir="auto">{p}</p>)}
                </div>
              ))}
            </section>
          )}
          {m.kinds.map((k) => (
            <section key={k.id} className={s.block}>
              <h3><Mark kind={k.id} className={s.blockMark} />{k.word}</h3>
              <ul>
                {k.items.map((x) => (
                  <li key={x.id}>
                    {k.id !== 'contact' && <h4 dir="auto">{x.title}</h4>}
                    {(x.sub || x.meta) && <p className={s.quiet} dir="auto">{[x.sub, x.meta].filter(Boolean).join(', ')}</p>}
                    <Words item={x} tab={live && !listed ? -1 : 0} />
                  </li>
                ))}
              </ul>
            </section>
          ))}
          {!things && !m.note.length && <p>{m.name}</p>}
        </div>
      </div>

      <div className={s.labels} aria-live="polite" data-script="">
        {coming && !open && <p className={s.unseen}>{coming}</p>}
        {open && <Label key={open.item?.id || 'about'} open={open} m={m} area={area} sign={area.sign} focus={stepped.current} onClose={shut} onStep={step} onFrond={(i) => tank.current?.light(i)} />}
      </div>

      {!plain && (
        <div className={s.rail} data-script="">
          {things && <p className={s.plate}>Please <em>do</em> touch the glass</p>}
          <button ref={listButton} type="button" aria-expanded={list} aria-controls="aquarium-list" onClick={() => { close(); setList((v) => !v) }}>
            {list ? 'Back to the tank' : 'Read as a list'}
          </button>
          {things && (
            <button type="button" aria-pressed={still} onClick={() => setStill((v) => !v)}>
              {still ? 'Let it move' : 'Hold it still'}
            </button>
          )}
        </div>
      )}
    </main>
  )
}
