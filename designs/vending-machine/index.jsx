import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Card, List } from './Card'
import { Engine } from './engine'
import { fonts } from './fonts'
import { layout } from './layout'
import { model, stock } from './model'
import { Pack, Token } from './Pack'
import { drawBack, drawFront } from './paint'
import { Sound } from './sound'
import { Packing } from './Story'
import s from './vending.module.css'

const HEX = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i
const COLORS = { corridor: '#101418', body: '#d83a34', interior: '#1f2a33', light: '#f4f7ee', display: '#7dff9b', accent: '#ffd23f' }
const NARROW = '(max-width: 600px)'
const IN_TRAY = 4
const TOKENS = 5

const quiet = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches
const interactive = (el) => el?.closest?.('a, button, input, textarea, select, [contenteditable]')

export default function VendingMachine({ resume, settings }) {
  const m = useMemo(() => model(resume, settings), [resume, settings])
  const colors = useMemo(() => Object.fromEntries(Object.entries(COLORS).map(([k, v]) => [k, HEX.test(settings?.colors?.[k] || '') ? settings.colors[k] : v])), [settings])
  const auto = settings?.flap === 'auto'

  const [most, setMost] = useState(6)
  const plan = useMemo(() => stock(m, most), [m, most])
  const [size, setSize] = useState(null) // { W, G }
  const geo = useMemo(() => size && layout(plan, size.W, size.G), [plan, size])

  const [live, setLive] = useState(false)
  const [typed, setTyped] = useState('')
  const [said, setSaid] = useState(null) // { code, text, bad }
  const [bodies, setBodies] = useState([]) // what has left its slot: { key, code, item, width, height, landed }
  const [coins, setCoins] = useState([])
  const [gone, setGone] = useState(null) // with reduced motion: the slot that has just faded
  const [open, setOpen] = useState(null) // { item, code } or { contact: true }
  const [list, setList] = useState(false)
  const [read, setRead] = useState(() => new Set())
  const [sound, setSound] = useState(false)
  const [pushed, setPushed] = useState(false)

  const root = useRef(null)
  const machine = useRef(null)
  const well = useRef(null)
  const glass = useRef(null)
  const cup = useRef(null)
  const rear = useRef(null)
  const front = useRef(null)
  const engine = useRef(null)
  const noise = useRef(null)
  const spins = useRef({})
  const count = useRef(0)
  const visits = useRef(0) // how many items this visit has seen fall
  const timers = useRef(new Set())
  const now = useRef({})
  now.current = { typed, plan, geo, bodies, coins, open, list, colors, m, auto }

  const later = useCallback((fn, ms) => {
    const id = setTimeout(() => {
      timers.current.delete(id)
      fn()
    }, ms)
    timers.current.add(id)
  }, [])

  const draw = useCallback(() => {
    const { geo: g, colors: c } = now.current
    if (!g) return
    for (const el of [rear.current, front.current]) {
      if (!el) continue
      const dpr = Math.min(2, window.devicePixelRatio || 1)
      const w = Math.round(g.W * dpr)
      const h = Math.round(g.G * dpr)
      if (el.width !== w || el.height !== h) {
        el.width = w
        el.height = h
      }
      const ctx = el.getContext('2d')
      if (!ctx) continue
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      if (el === rear.current) drawBack(ctx, g, c, spins.current)
      else drawFront(ctx, g, spins.current)
    }
  }, [])

  // ---- what happens at the end of a drop
  const openItem = useCallback((key) => {
    const b = now.current.bodies.find((x) => x.key === key)
    if (!b) return
    noise.current?.flap()
    setPushed(true)
    later(() => setPushed(false), 420)
    setList(false)
    setOpen({ item: b.item, code: b.code })
    setRead((r) => new Set(r).add(b.item.id))
    setBodies((l) => l.filter((x) => x.key !== key))
    engine.current?.remove(key)
    setSaid({ code: b.code, text: 'OPENED' })
  }, [later])

  // the flap opens on the item that landed last
  const flap = useCallback(() => {
    const lying = now.current.bodies.filter((b) => b.landed)
    if (lying.length) return openItem(lying[lying.length - 1].key)
    setPushed(true)
    later(() => setPushed(false), 260)
    noise.current?.flap()
    if (!now.current.bodies.length) setSaid({ code: '', text: 'TRAY IS EMPTY' })
  }, [openItem, later])

  // ---- the machine is switched on
  useEffect(() => {
    noise.current = new Sound()
    const e = new Engine({
      hit: (speed, b) => {
        if (b.area === 'cup') return noise.current.clink(speed)
        noise.current.thud(speed)
        if (speed > 420) machine.current?.animate([{ translate: '0 0' }, { translate: `0 ${Math.min(3, speed / 420)}px` }, { translate: '0 0' }], { duration: 130, composite: 'add' })
      },
      frame: (list) => {
        let any = false
        for (const b of list) {
          if (!b.code || spins.current[b.code] === (b.turn || 0)) continue
          spins.current[b.code] = b.turn || 0
          any = true
        }
        if (any) draw()
      },
      turned: (key) => {
        // a tall machine is longer than a phone: follow the item down
        const b = now.current.bodies.find((x) => x.key === key)
        const box = well.current?.getBoundingClientRect()
        if (b && box && box.bottom > window.innerHeight) window.scrollBy({ top: box.bottom - window.innerHeight + 12, behavior: 'smooth' })
      },
      land: (key, b) => {
        if (b.area === 'cup') {
          const { coins: all } = now.current
          if (key === all[all.length - 1]?.key) later(() => setOpen({ contact: true }), 160)
          return
        }
        // kept in the order they land: the flap opens the last one
        setBodies((l) => [...l.filter((x) => x.key !== key), ...l.filter((x) => x.key === key).map((x) => ({ ...x, landed: true }))])
        setSaid({ code: b.code, text: 'PUSH THE FLAP' })
        if (now.current.auto) later(() => openItem(key), 420)
      },
    })
    engine.current = e
    const narrow = window.matchMedia(NARROW)
    const pick = () => setMost(narrow.matches ? 4 : 6)
    pick()
    narrow.addEventListener('change', pick)

    const measure = () => {
      const w = well.current?.getBoundingClientRect()
      const g = glass.current
      if (!w || !g?.clientWidth) return
      const W = g.clientWidth
      const G = g.clientHeight
      const H = well.current.clientHeight
      e.setArea('well', { left: 5, right: W - 5, floor: H - 7, top: G - 10 })
      if (cup.current) e.setArea('cup', { left: 5, right: cup.current.clientWidth - 5, floor: cup.current.clientHeight - 5, top: 8 })
      setSize((z) => (z && z.W === W && z.G === G ? z : { W, G }))
    }
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(well.current)
    ro.observe(glass.current)
    setLive(true)

    const before = document.body.style.background
    document.body.style.background = now.current.colors.corridor
    const pending = timers.current
    return () => {
      document.body.style.background = before
      e.destroy()
      engine.current = null
      noise.current.close()
      ro.disconnect()
      narrow.removeEventListener('change', pick)
      pending.forEach(clearTimeout)
      pending.clear()
    }
  }, [draw, later, openItem])

  // a new arrangement of the shelves starts with an empty tray
  useEffect(() => {
    spins.current = {}
    setTyped('')
    setBodies((l) => {
      l.forEach((b) => engine.current?.remove(b.key))
      return l.length ? [] : l
    })
  }, [plan])
  useEffect(draw, [draw, geo, colors])

  // ---- vending
  const flicker = useCallback(() => {
    if (quiet()) return
    root.current?.querySelectorAll('[data-dim]').forEach((el) => el.animate([{ opacity: 0 }, { opacity: 0.6 }, { opacity: 0.08 }, { opacity: 0.38 }, { opacity: 0 }], { duration: 300, easing: 'steps(6)' }))
  }, [])

  const vend = useCallback((code) => {
    const { geo: g, bodies: out } = now.current
    const spot = g?.byCode[code]
    if (!spot) return
    setTyped('')
    setOpen(null)
    setList(false)
    const there = out.find((b) => b.item.id === spot.item.id)
    if (there) {
      if (there.landed) openItem(there.key)
      return
    }
    flicker()
    if (quiet()) {
      setSaid({ code, text: 'OPENED' })
      setGone(spot.item.id)
      later(() => {
        setOpen({ item: spot.item, code })
        setRead((r) => new Set(r).add(spot.item.id))
      }, 320)
      return
    }
    const slow = visits.current++ === 0
    noise.current?.motor(slow ? 1 : 0.62)
    setSaid({ code, text: 'TURNING' })
    const key = `drop-${count.current++}`
    const kind = spot.item.pack
    engine.current.vend({ key, code, kind, x: spot.x, home: spot.x, y: spot.y, lip: spot.lip, width: spot.width, height: spot.height, dir: spot.dir, slow })
    // when the tray is full, what has lain there longest makes room
    const old = []
    let room = g.W - 14 - spot.width - out.reduce((n, b) => n + b.width, 0)
    for (const b of out.filter((x) => x.landed)) {
      if (room >= 0 && out.length - old.length < IN_TRAY) break
      old.push(b.key)
      room += b.width
      engine.current.remove(b.key)
    }
    setBodies((l) => [...l.filter((b) => !old.includes(b.key)), { key, code, item: spot.item, width: spot.width, height: spot.height }])
  }, [flicker, later, openItem])

  const pay = useCallback(() => {
    const { contact } = now.current.m
    if (!contact.length) return
    setTyped('')
    setList(false)
    setSaid({ code: 'COINS', text: 'GET IN TOUCH' })
    if (quiet() || !cup.current) return setOpen({ contact: true })
    const lying = engine.current.bodies.filter((b) => b.area === 'cup')
    if (lying.length) {
      if (lying.every((b) => b.landed)) setOpen({ contact: true })
      return
    }
    setOpen(null)
    const W = cup.current.clientWidth
    const some = contact.slice(0, TOKENS)
    const r = Math.min(20, (W - 12) / (some.length * 2 + 0.6))
    const next = some.map((token, i) => ({ key: `coin-${count.current++}`, token, r }))
    setCoins(next)
    next.forEach((c, i) => engine.current.token({ key: c.key, r, x: W * 0.5 + (i % 2 ? 9 : -7), y: -r - 6, vx: (i % 2 ? 1 : -1) * (50 + i * 22), w: i % 2 ? 5 : -4, wait: i * 0.13 }))
  }, [])

  // ---- the keypad, drawn and real
  const press = useCallback((k) => {
    noise.current?.key()
    const { typed: t, plan: p } = now.current
    if (/^[A-Z]$/.test(k)) {
      setTyped(k)
      setSaid(null)
    } else if (/^[1-9]$/.test(k)) {
      if (t.length === 1) setTyped(t + k)
      else {
        setTyped('')
        setSaid({ code: '', text: p.rows.length ? 'LETTER FIRST' : 'EMPTY', bad: true })
      }
    } else if (k === 'back') {
      setTyped(t.slice(0, -1))
      setSaid(null)
    }
  }, [])
  const enter = useCallback(() => {
    const { typed: t, plan: p } = now.current
    if (!t) return flap()
    const slot = p.slots.find((x) => x.code === t)
    if (slot) return vend(t)
    noise.current?.wrong()
    const row = p.rows.find((r) => r.letter === t[0])
    const last = p.rows[p.rows.length - 1]?.letter
    setTyped('')
    setSaid({
      code: 'TRY AGAIN',
      bad: true,
      text: !row ? (last === 'A' ? 'ONLY ROW A' : `ROWS A TO ${last}`) : row.slots.length === 1 ? `ONLY ${row.letter}1 HERE` : `${row.letter}1 TO ${row.letter}${row.slots.length}`,
    })
  }, [flap, vend])

  const close = useCallback(() => {
    const was = now.current.open
    setOpen(null)
    setList(false)
    setGone(null)
    const back = was?.code ? `[data-code="${was.code}"]` : was?.contact ? '[data-coins]' : '[data-list]'
    root.current?.querySelector(back)?.focus({ preventScroll: true })
  }, [])

  useEffect(() => {
    const onKey = (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey || e.isComposing) return
      if (/^(input|textarea|select)$/i.test(e.target.tagName) || e.target.isContentEditable) return
      if (e.key === 'Escape') {
        if (now.current.open || now.current.list) close()
        else setTyped('')
        return
      }
      if (e.repeat) return
      // the key's own letter, or its place on the keyboard when that types another script
      const k = /^[a-z0-9]$/i.test(e.key) ? e.key.toUpperCase() : /^Key[A-Z]$|^Digit\d$/.test(e.code) && !/^[\x20-\x7e]+$/.test(e.key) ? e.code.slice(-1) : ''
      if (k === '0') return pay()
      if (k) return press(k)
      if (e.key === 'Backspace') return press('back')
      if (e.key === 'Enter') {
        if (now.current.typed) {
          e.preventDefault() // the code goes first, even when a button has the focus
          enter()
        } else if (!interactive(e.target) && now.current.bodies.some((b) => b.landed)) flap()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [press, enter, flap, close, pay])

  // ---- what the display says
  const first = plan.rows[0]
  const chosen = typed.length === 2 && plan.slots.find((x) => x.code === typed)
  const top = typed ? typed + (typed.length === 1 ? '_' : '') : said?.code || (said ? '' : 'HELLO')
  const under = typed.length === 1 ? 'NOW A NUMBER' : typed ? (chosen ? chosen.item.short : 'PRESS ENTER') : said ? said.text : first ? `TRY ${first.slots[0].code}, ENTER` : m.contact.length ? 'PRESS 0' : ''
  const waiting = bodies.some((b) => b.landed)
  const aloud = said && !typed ? { TURNING: `${said.code} is on its way.`, 'PUSH THE FLAP': `${said.code} has landed in the tray. Push the flap to open it.`, OPENED: '' }[said.text] ?? `${said.code} ${said.text}`.trim().toLowerCase() : ''

  const order = plan.slots
  const nextOf = (code) => order[(order.findIndex((x) => x.code === code) + 1) % order.length]
  const letters = plan.rows.map((r) => r.letter)
  const digits = Array.from({ length: most }, (_, i) => String(i + 1))
  // one line while that is big enough to be a sign; a header without a job title has more room
  const two = m.header.one > (m.sub.length || most === 4 ? 10 : 15)

  const style = Object.fromEntries(Object.entries(colors).map(([k, v]) => [`--${k}`, v]))
  const sticker = m.sticker && (
    <p className={s.sticker} data-long={m.sticker.length > 90 || undefined} dir="auto">
      {m.sticker}
    </p>
  )
  const onGlass = plan.free > 0 && first
  const small = geo && geo.packH < 66 // no room for words on the packs
  const slotW = geo ? geo.W / (first?.cols || 3) : 0

  return (
    <div ref={root} className={`${s.vending} ${fonts}`} style={style} data-live={live || undefined} data-open={open || list ? '' : undefined} data-rtl={m.rtl || undefined}>
      <div className={s.corridor} aria-hidden="true">
        <i className={s.wall} />
        <i className={s.door} />
        <i className={s.socket} />
        <i className={s.glow} />
        <i className={s.floor} />
      </div>

      <main className={s.stage}>
        <div className={s.machine} ref={machine} style={{ '--shelves': plan.shelves, '--keys': Math.max(1, letters.length) }}>
          <header className={s.header} data-two={two || undefined} data-tall={m.tall || undefined} data-plain={!m.sub.length || undefined}>
            <div className={s.name}>
              <h1 dir="auto" style={{ '--em': two ? m.header.two : m.header.one }}>
                {two && m.header.lines.length > 1 ? (
                  <>
                    {m.header.lines[0]}
                    {!m.header.lines[0].endsWith('-') && ' '}
                    <br />
                    {m.header.lines[1]}
                  </>
                ) : (
                  m.name
                )}
              </h1>
            </div>
            {m.sub.length > 0 && (
              <p className={s.sub} dir={m.rtl ? 'rtl' : undefined}>
                {m.label && <b dir="auto">{m.label}</b>}
                {m.where && <span dir="auto">{m.where}</span>}
              </p>
            )}
            <i className={s.dim} data-dim="" />
          </header>

          <div className={s.well} ref={well}>
            <div className={s.glass} ref={glass}>
              <canvas ref={rear} className={s.canvas} aria-hidden="true" />
              {geo?.shelves.map((shelf, i) => (
                <i key={i} className={s.rail} style={{ top: shelf.lip, height: geo.rail }} />
              ))}
              {geo &&
                plan.rows.map((row) => (
                  <ul key={row.letter} className={s.row} aria-label={`Row ${row.letter}, ${row.word}`}>
                    {row.slots.map(({ code, item }) => {
                      const spot = geo.byCode[code]
                      const out = bodies.some((b) => b.item.id === item.id && !b.landed)
                      return (
                        <li key={item.id}>
                          <button
                            type="button"
                            className={s.slot}
                            data-code={code}
                            data-on={typed === code || said?.code === code || undefined}
                            data-read={read.has(item.id) || undefined}
                            data-out={out || undefined}
                            data-gone={gone === item.id || undefined}
                            aria-label={`${code}, ${item.said}${read.has(item.id) ? ', opened' : ''}`}
                            style={{ left: spot.left, top: spot.lip - geo.rowH + geo.rail, width: spot.slotW, height: geo.rowH, '--rail': `${geo.rail}px` }}
                            onClick={() => vend(code)}
                          >
                            <Pack item={item} width={spot.width} height={spot.height} id={item.id} bare={small} />
                            <span className={s.tag} aria-hidden="true">
                              <b>{code}</b>
                              {small ? <span dir="auto">{item.short}</span> : code.endsWith('1') && <span>{row.word}</span>}
                            </span>
                          </button>
                        </li>
                      )
                    })}
                  </ul>
                ))}
              <canvas ref={front} className={s.canvas} data-front="" aria-hidden="true" />
              <i className={s.tube} />
            </div>

            <div className={s.tray} />
            <div className={s.bodies} aria-hidden="true">
              {bodies.map((b) => (
                <span key={b.key} className={s.body} ref={(n) => engine.current?.attach(b.key, n)}>
                  <Pack item={b.item} width={b.width} height={b.height} id={b.key} bare={small} lid={b.item.pack === 'can'} />
                </span>
              ))}
            </div>
            <div className={s.pane}>
              {geo && onGlass && m.sticker && (
                <div className={s.stick} style={{ left: slotW * first.slots.length, top: geo.top, width: slotW * plan.free, height: geo.rowH - geo.rail }}>
                  {sticker}
                </div>
              )}
            </div>
            <i className={s.dim} data-dim="" />
            <button type="button" className={s.flap} data-ready={waiting || undefined} data-pushed={pushed || undefined} onClick={flap} aria-label={waiting ? 'Push the flap and open what is in the tray' : 'Tray flap'}>
              <span>Push</span>
            </button>
          </div>

          <div className={s.panel}>
            <div className={s.display} data-bad={(said?.bad && !typed) || undefined} aria-hidden="true">
              <b>{top || '\u00a0'}</b>
              <span>{under || '\u00a0'}</span>
            </div>
            <p className={s.sr} role="status">{aloud}</p>

            <div className={s.pad} data-full={letters.length > 7 || undefined} role="group" aria-label="Keypad">
              <div className={s.letters}>
                {letters.map((k) => (
                  <button key={k} type="button" onClick={() => press(k)} aria-label={`Letter ${k}`}>{k}</button>
                ))}
              </div>
              <div className={s.digits}>
                {digits.map((k) => (
                  <button key={k} type="button" onClick={() => press(k)} aria-label={`Number ${k}`}>{k}</button>
                ))}
                <button type="button" className={s.clear} onClick={() => press('back')}>Clear</button>
                <button type="button" className={s.enter} onClick={enter}>Enter</button>
              </div>
            </div>

            {!onGlass && sticker && <div className={s.onDoor}>{sticker}</div>}

            {m.contact.length > 0 && (
              <div className={s.return}>
                <button type="button" className={s.lever} data-coins="" onClick={pay} aria-label="Coin return: ways to get in touch">
                  <i />
                  <span>
                    Coin return
                    <small>Get in touch</small>
                  </span>
                </button>
                <div className={s.cup} ref={cup} aria-hidden="true" onClick={pay}>
                  {coins.map((c) => (
                    <span key={c.key} className={s.body} ref={(n) => engine.current?.attach(c.key, n)}>
                      <Token token={c.token} size={c.r * 2} />
                    </span>
                  ))}
                </div>
              </div>
            )}

            <i className={s.vent} aria-hidden="true" />
            <div className={s.tools}>
              <p>Type a letter and a number, then Enter. Or pick a slot.</p>
              <button type="button" data-list="" onClick={() => { setOpen(null); setList(true) }}>
                Packing list
              </button>
              {settings?.sound !== false && (
                <button type="button" aria-pressed={sound} onClick={() => setSound(noise.current?.toggle() || false)}>
                  Sound {sound ? 'on' : 'off'}
                </button>
              )}
            </div>
          </div>
          <i className={s.feet} aria-hidden="true" />
        </div>
      </main>

      {open && (
        <Card
          key={open.code ? open.item.id : 'contact'}
          open={open}
          contact={m.contact}
          rtl={m.rtl}
          onClose={close}
          next={open.code && order.length > 1 ? nextOf(open.code) : null}
          tray={bodies.filter((b) => b.landed)}
          onNext={vend}
          onTray={openItem}
        />
      )}
      {list && (
        <List onClose={close} name={m.name}>
          <Packing plan={plan} contact={m.contact} H="h3" T="h4" S="h5" />
        </List>
      )}

      {/* shown when scripts are off or never arrive, and on paper */}
      <div className={s.printed}>
        <h1 dir="auto">{m.name}</h1>
        {m.sub.length > 0 && <p dir="auto">{m.sub.join(', ')}</p>}
        <Packing plan={plan} contact={m.contact} />
      </div>
    </div>
  )
}
