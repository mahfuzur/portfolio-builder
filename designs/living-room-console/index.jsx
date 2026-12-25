import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { startBackdrop } from './backdrop'
import { fonts } from './fonts'
import { Arrow, Glyph, Key, PadMark } from './glyphs'
import { model, paint, PER_PAGE, readAddress, themeOf } from './model'
import { entering, nearest } from './move'
import { listenToPads } from './pad'
import Panel, { Address, Plain } from './Panel'
import s from './living-room.module.css'

const HOME = { sec: null, item: null }
const KEYS = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', Escape: 'back', m: 'menu', M: 'menu' }
const SIDEWAYS = { left: -1, right: 1 }

export default function LivingRoomConsole({ resume, settings }) {
  const m = useMemo(() => model(resume, settings), [resume, settings])
  const first = m.tiles.length ? `t:${m.tiles[0].key}` : 'card'

  const [view, setView] = useState(HOME)
  const [page, setPage] = useState(0)
  const [menu, setMenu] = useState(false)
  // the control in focus on each layer; a layer remembers its own while another is on top
  const [cur, setCur] = useState({ home: first, grid: 'i:0', reader: 'r', menu: 'm:0' })
  const [input, setInput] = useState('keys') // keys, pad or touch: what the hint line talks about
  const [theme, setTheme] = useState(themeOf(settings?.theme))
  const [motion, setMotion] = useState(settings?.motion === false ? 'off' : 'auto')
  const [calm, setCalm] = useState(false) // the visitor's device asks for less motion
  const [noPhoto, setNoPhoto] = useState(false)
  const [say, setSay] = useState('')
  const [scrolls, setScrolls] = useState(false) // whether what is open is longer than its panel

  const root = useRef(null)
  const canvas = useRef(null)
  const origin = useRef(null) // where the opened tile stood
  const engaged = useRef(false) // the visitor has started: only then does the page take keyboard focus
  const arriving = useRef(null) // the way the page of sub-tiles was turned
  const main = useRef({ home: first, grid: 'i:0', reader: 'r', menu: 'm:0' }) // last control that is not in the hint line

  const tile = m.tiles.find((t) => t.key === view.sec)
  const reading = tile && (tile.kind !== 'entries' || view.item !== null)
  const layer = menu ? 'menu' : reading ? 'reader' : tile ? 'grid' : 'home'
  const now = cur[layer]
  const moving = motion === 'on' || (motion === 'auto' && !calm)

  const point = (id, on = layer) => {
    if (!id.startsWith('h:') && !id.startsWith('p:')) main.current[on] = id
    setCur((c) => (c[on] === id ? c : { ...c, [on]: id }))
  }
  const find = (id) => root.current.querySelector(`[data-nav="${id}"]`)
  const reachable = () => [...root.current.querySelectorAll('[data-nav]')].filter((el) => !el.closest('[inert]') && !el.disabled)

  /* ---- opening and going back ---- */

  const openTile = (key) => {
    const t = m.tiles.find((x) => x.key === key)
    origin.current = find(`t:${key}`)?.getBoundingClientRect() || null
    setView({ sec: key, item: null })
    setPage(0)
    point('i:0', 'grid')
    point('r', 'reader')
    setSay(t.kind === 'entries' ? `${t.title}, ${t.entries.length} ${t.entries.length === 1 ? 'entry' : 'entries'}` : t.title)
  }
  const openItem = (i) => {
    setView((v) => ({ ...v, item: i }))
    point('r', 'reader')
    setSay(tile.entries[i].title)
  }
  const back = () => {
    if (menu) return setMenu(false)
    if (view.item !== null) {
      setPage(Math.floor(view.item / PER_PAGE))
      point(`i:${view.item}`, 'grid')
      return setView((v) => ({ ...v, item: null }))
    }
    if (view.sec) {
      point(`t:${view.sec}`, 'home')
      setView(HOME)
    }
  }
  const toggleMenu = (e) => {
    if (!menu) {
      point('m:0', 'menu')
      if (e?.detail) point(main.current[layer]) // opened with a pointer: the light goes back to its tile
    }
    setMenu(!menu)
  }

  const pages = tile?.entries ? Math.ceil(tile.entries.length / PER_PAGE) : 0
  // turning a page keeps the focus at the same height, on the side the new page came in from
  const turn = (by, dir) => {
    const next = page + by
    if (next < 0 || next >= pages) return
    if (dir) arriving.current = { dir, y: find(now).getBoundingClientRect().top + find(now).offsetHeight / 2 }
    else {
      main.current.grid = `i:${next * PER_PAGE}`
      // the button that was pressed may have just run out of pages
      if (next === 0 || next === pages - 1) point(main.current.grid)
    }
    setPage(next)
    setSay(`Page ${next + 1} of ${pages}`)
  }
  const step = (by) => {
    if (!tile?.entries) return
    const list = tile.entries.map((e, i) => (e.more ? i : -1)).filter((i) => i >= 0)
    const next = list[list.indexOf(view.item) + by]
    if (next !== undefined) openItem(next)
  }

  /* ---- moving ---- */

  const scroll = (by) => find('r')?.scrollBy({ top: by, behavior: moving && Math.abs(by) > 40 ? 'smooth' : 'auto' })

  const move = (dir) => {
    engaged.current = true
    const from = find(now)
    if (!from) return point(main.current[layer])
    const forward = SIDEWAYS[dir] * (m.dir === 'rtl' ? -1 : 1)
    if (now === 'r') return SIDEWAYS[dir] ? step(forward) : scroll((dir === 'down' ? 1 : -1) * 160)
    if (now === 'card' && dir === 'down' && m.tiles.length) return point(main.current.home === 'card' ? first : main.current.home)
    const next = nearest(from, reachable(), dir)
    if (next) return point(next.dataset.nav)
    if (layer === 'grid' && now.startsWith('i:') && SIDEWAYS[dir]) turn(forward, dir)
  }

  // the shoulder buttons go from panel to panel: card, tiles, hint line
  const jump = (by) => {
    engaged.current = true
    const ways = layer === 'home' ? ['card', ...(m.tiles.length ? [lastTile.current] : []), 'h:menu'] : [main.current[layer], 'h:back']
    const at = Math.max(0, ways.findIndex((w) => w === now || w.slice(0, 2) === now.slice(0, 2)))
    point(ways[(at + by + ways.length) % ways.length])
  }
  const lastTile = useRef(first)
  if (cur.home.startsWith('t:')) lastTile.current = cur.home

  const press = () => {
    engaged.current = true
    if (now === 'r') find('r:link')?.click()
    else find(now)?.click()
  }

  const act = (name) => {
    engaged.current = true
    if (name === 'open') press()
    else if (name === 'back') back()
    else if (name === 'menu') toggleMenu()
    else if (name === 'jump') jump(1)
    else if (name === 'jumpBack') jump(-1)
    else move(name)
  }

  // listeners are set once and always call the latest of these
  const latest = useRef({})
  latest.current = { act, press, layer, now }

  useEffect(() => {
    const onKey = (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.defaultPrevented) return
      const { act, press, now } = latest.current
      const loose = !root.current.contains(document.activeElement)
      if (e.key === 'Tab') engaged.current = true
      setInput('keys')
      if (KEYS[e.key]) {
        e.preventDefault()
        engaged.current = true
        act(KEYS[e.key])
      } else if ((e.key === 'Enter' && (loose || document.activeElement === find('r'))) || (e.key === ' ' && loose && now !== 'r')) {
        // with nothing focused yet, the lit tile is the one that opens
        e.preventDefault()
        press()
      }
    }
    // how the visitor points decides what the hint line says
    const onPointer = (e) => {
      if (e.type === 'pointerdown') engaged.current = true
      if (e.pointerType === 'touch' || e.pointerType === 'pen') setInput('touch')
      else if (e.type === 'pointerdown') setInput('keys')
      if (e.type !== 'pointermove' || e.pointerType !== 'mouse') return
      const el = e.target.closest?.('[data-nav]')
      const id = el?.dataset.nav
      if (id && !/^[hp]:|^r/.test(id) && id !== latest.current.now && !el.closest('[inert]')) latest.current.point(id)
    }
    const calmer = window.matchMedia('(prefers-reduced-motion: reduce)')
    const onCalm = () => setCalm(calmer.matches)
    onCalm()
    if (window.matchMedia('(pointer: coarse)').matches) setInput('touch')
    window.addEventListener('keydown', onKey)
    window.addEventListener('pointerdown', onPointer)
    window.addEventListener('pointermove', onPointer)
    calmer.addEventListener('change', onCalm)
    const stop = listenToPads({
      onPad: (there) => {
        setInput((i) => (there ? 'pad' : i === 'pad' ? 'keys' : i))
        setSay(there ? 'Gamepad ready' : 'Gamepad gone')
      },
      onPress: (name) => {
        setInput('pad')
        latest.current.act(name)
      },
      onScroll: (y, ms) => {
        if (latest.current.layer !== 'reader' || latest.current.now !== 'r') return false
        find('r')?.scrollBy({ top: y * ms * 1.1, behavior: 'instant' })
        return true
      },
    })
    return () => {
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('pointerdown', onPointer)
      window.removeEventListener('pointermove', onPointer)
      calmer.removeEventListener('change', onCalm)
      stop()
    }
  }, [])
  latest.current.point = point

  /* ---- after each change ---- */

  // the opened tile widens from where it stood
  useLayoutEffect(() => {
    const panel = root.current.querySelector('[data-panel]')
    const o = origin.current
    origin.current = null
    if (!panel || !o || !moving) return
    const p = panel.getBoundingClientRect()
    const inset = [o.top - p.top, p.right - o.right, p.bottom - o.bottom, o.left - p.left].map((v) => `${Math.max(0, v)}px`).join(' ')
    panel.animate([{ clipPath: `inset(${inset} round 16px)` }, { clipPath: 'inset(0px round 16px)' }], { duration: 360, easing: 'cubic-bezier(.2,.8,.2,1)' })
  }, [view.sec])

  // keyboard focus follows the light, once the visitor has started
  useLayoutEffect(() => {
    const turned = arriving.current
    arriving.current = null
    if (turned) {
      const el = entering([...root.current.querySelectorAll('[data-nav^="i:"]')], turned.dir, turned.y)
      if (el) return point(el.dataset.nav)
    }
    if (!engaged.current) return
    const el = find(now)
    if (!el || el === document.activeElement) return
    el.focus({ preventScroll: true })
    el.scrollIntoView({ block: 'nearest', behavior: 'instant' })
  }, [now, layer, page, view.item])

  useEffect(() => {
    const el = find('r')
    if (!el) return
    const ro = new ResizeObserver(() => setScrolls(el.scrollHeight > el.clientHeight + 4))
    ro.observe(el)
    return () => ro.disconnect()
  }, [layer, view])

  // the address names what is open, so it can be shared
  useEffect(() => {
    const read = () => {
      const asked = readAddress(window.location.hash, m.tiles)
      if (!asked) return
      setMenu(false)
      setView(asked)
      setPage(asked.item === null ? 0 : Math.floor(asked.item / PER_PAGE))
    }
    read()
    window.addEventListener('hashchange', read)
    return () => window.removeEventListener('hashchange', read)
  }, [m])
  const arrived = useRef(false)
  useEffect(() => {
    if (!arrived.current) {
      arrived.current = true
      return
    }
    const name = view.sec ? `#${view.sec}${view.item === null ? '' : `-${view.item + 1}`}` : window.location.pathname + window.location.search
    window.history.replaceState(window.history.state, '', name)
  }, [view])

  // the page behind takes the ground colour, so nothing else shows when it is pulled past its end
  useEffect(() => {
    const before = document.body.style.background
    document.body.style.background = getComputedStyle(root.current).getPropertyValue('--ground')
    return () => {
      document.body.style.background = before
    }
  }, [theme])

  useEffect(() => startBackdrop(canvas.current, moving), [theme, moving])

  /* ---- drawing ---- */

  const on = (id) => (now === id ? '' : undefined)
  const peek = m.tiles.find((t) => `t:${t.key}` === (cur.home.startsWith('t:') ? cur.home : lastTile.current))?.peek
  const target = layer === 'grid' && now.startsWith('i:') ? tile.entries[now.slice(2)] : null
  const link = view.item !== null ? tile.entries[view.item].url : ''
  const canOpen = !target || target.more
  const canStep = view.item !== null && tile.entries.filter((e) => e.more).length > 1

  const hint = (keys, button, text, dim) => (
    <span className={s.hint} data-dim={dim || undefined}>
      {input === 'pad' ? <PadMark button={button} /> : keys.map((k) => <Key key={k} name={k} />)}
      <span>{text}</span>
    </span>
  )

  const long = m.name.length > 30 || m.name.split(/\s+/).some((w) => w.length > 16)
  return (
    <div
      ref={root}
      className={`${s.room} ${fonts}`}
      dir={m.dir}
      data-theme={theme}
      data-motion={motion}
      data-input={input}
      style={paint(settings, theme)}
      onFocus={(e) => e.target.dataset.nav && point(e.target.dataset.nav)}
    >
      <canvas ref={canvas} className={s.backdrop} aria-hidden="true" />

      <main className={s.home} inert={layer !== 'home'} data-away={tile ? '' : undefined}>
        <header className={`${s.card} ${s.lit}`} data-on={on('card')} style={{ '--at': 0 }}>
          <span className={s.face} aria-hidden="true">
            {m.image && !noPhoto ? <img src={m.image} alt="" onError={() => setNoPhoto(true)} /> : m.initials}
          </span>
          <div className={s.who}>
            <h1 dir="auto" data-long={long || undefined}>
              {m.name}
            </h1>
            {m.role.length > 0 && (
              <p className={s.role} dir="auto">
                {m.role.join(', ')}
              </p>
            )}
            {m.line && (
              <p className={s.line} dir="auto">
                {m.line}
              </p>
            )}
          </div>
          <button type="button" className={s.pill} data-nav="card" aria-haspopup="dialog" onClick={toggleMenu}>
            {m.links.length ? 'Contact' : 'Menu'}
          </button>
          <span className={s.band} aria-hidden="true" />
        </header>

        {m.tiles.length > 0 && (
          <div className={s.middle}>
            <div className={s.row} role="group" aria-label="Sections" data-count={m.tiles.length} style={{ '--n': m.tiles.length }}>
              {m.tiles.map((t, i) => (
                <button
                  key={t.key}
                  type="button"
                  className={`${s.tile} ${s.lit}`}
                  data-nav={`t:${t.key}`}
                  data-on={on(`t:${t.key}`)}
                  style={{ '--at': (i + 1) / m.tiles.length }}
                  onClick={() => openTile(t.key)}
                >
                  <span className={s.glyph}>
                    <Glyph name={t.key} />
                  </span>
                  <span className={s.label}>
                    <span className={s.title}>{t.title}</span>
                    <span className={s.peek} dir="auto">
                      {t.peek}
                    </span>
                  </span>
                  <span className={s.band} aria-hidden="true" />
                </button>
              ))}
            </div>
            <p className={s.caption} aria-hidden="true" dir="auto">
              {peek}
            </p>
          </div>
        )}
        <noscript>
          <Plain tiles={m.tiles} links={m.links} />
        </noscript>
      </main>

      {tile && <Panel key={tile.key} tile={tile} view={view} page={page} cur={menu ? null : now} layer={reading ? 'reader' : 'grid'} inert={menu} open={openItem} turn={turn} step={step} back={back} />}

      <div className={s.shade} data-open={menu || undefined} onClick={() => setMenu(false)} />
      <div className={s.menu} role="dialog" aria-label="Quick menu" inert={!menu} data-open={menu || undefined}>
        <div className={s.menuHead}>
          <span className={s.menuGlyph}>
            <Glyph name="contact" />
          </span>
          <h2>{m.links.length ? 'Contact' : 'Menu'}</h2>
          <button type="button" className={s.close} data-nav="m:close" data-on={on('m:close')} aria-label="Close" onClick={() => setMenu(false)}>
            <svg className={s.mark} viewBox="0 0 32 32" aria-hidden="true">
              <path d="M8 8l16 16M24 8L8 24" />
            </svg>
          </button>
        </div>
        {m.links.length > 0 && (
          <ul className={s.links}>
            {m.links.map((l, i) => (
              <li key={i}>
                <a href={l.href} data-nav={`m:${i}`} data-on={on(`m:${i}`)}>
                  <span>
                    <bdi>{l.name}</bdi>
                  </span>
                  <span className={s.address} dir="ltr">
                    <Address text={l.text} />
                  </span>
                </a>
              </li>
            ))}
          </ul>
        )}
        <h3>Settings</h3>
        <ul className={s.links}>
          <li>
            <button type="button" data-nav={`m:${m.links.length}`} data-on={on(`m:${m.links.length}`)} onClick={() => setTheme(theme === 'night' ? 'day' : 'night')}>
              <span>Theme</span>
              <span className={s.value}>{theme === 'night' ? 'Night' : 'Day'}</span>
            </button>
          </li>
          <li>
            <button type="button" data-nav={`m:${m.links.length + 1}`} data-on={on(`m:${m.links.length + 1}`)} onClick={() => setMotion(moving ? 'off' : 'on')}>
              <span>Motion</span>
              <span className={s.value}>{moving ? 'On' : 'Off'}</span>
            </button>
          </li>
        </ul>
      </div>

      <footer className={s.hints} data-home={layer === 'home' || undefined}>
        <p className={s.unseen}>Arrow keys or a gamepad move between tiles, Enter opens, Escape goes back and M opens the quick menu.</p>
        <div className={s.hintText} aria-hidden="true">
          {input === 'touch' ? (
            layer === 'home' && <span className={s.hint}>Tap a tile to open it</span>
          ) : (
            <>
              {now !== 'r' && hint(['up', 'down', 'left', 'right'], 'stick', 'Move')}
              {now === 'r' && scrolls && hint(['up', 'down'], 'stick', canStep && input === 'pad' ? 'Scroll, next' : 'Scroll')}
              {now === 'r' && canStep && (input !== 'pad' || !scrolls) && hint(['left', 'right'], 'stick', 'Next')}
              {(now !== 'r' || link) && hint(['Enter'], 'south', now === 'r' ? 'Visit link' : 'Open', !canOpen)}
            </>
          )}
        </div>
        {layer !== 'home' && (
          <button type="button" data-nav="h:back" data-on={on('h:back')} onClick={back}>
            {input === 'touch' ? (
              <span className={s.hint}>
                <Arrow to="start" />
                <span>Back</span>
              </span>
            ) : (
              hint(['Esc'], 'east', 'Back')
            )}
          </button>
        )}
        <button type="button" data-nav="h:menu" data-on={on('h:menu')} aria-expanded={menu} onClick={toggleMenu}>
          {input === 'touch' ? (
            <span className={s.hint}>
              <PadMark button="menu" />
              <span>{m.links.length && layer === 'home' ? 'Contact' : 'Menu'}</span>
            </span>
          ) : (
            hint(['M'], 'menu', 'Menu')
          )}
        </button>
      </footer>

      <span className={s.lamplight} aria-hidden="true" />
      <p className={s.unseen} aria-live="polite">
        {say}
      </p>
    </div>
  )
}
