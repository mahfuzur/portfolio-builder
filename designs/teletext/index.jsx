import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Noto_Sans_Mono } from 'next/font/google'
import { buildFont } from './chargen'
import { MAGENTA, W, draw } from './mosaic'
import { COLS, SECTIONS, WIDE, cells, missing, service } from './pages'
import s from './teletext.module.css'

const noto = Noto_Sans_Mono({ subsets: ['latin'], weight: '400', variable: '--font-ttx-noto', display: 'swap', adjustFontFallback: false })

const PROMPTS = ['red', 'green', 'yellow', 'cyan']
const LETTERS = { r: 0, g: 1, y: 2, c: 3 }
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const two = (n) => String(n).padStart(2, '0')
const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

// Letters twice as wide as a cell each get two cells to stand in; everything else runs on.
function Letters({ children: t }) {
  if (!WIDE.test(t)) return t
  return t
    .split(/(\p{Emoji_Presentation}(?:\u200d?[\p{Extended_Pictographic}\u{1f3fb}-\u{1f3ff}\ufe0f])*|[\u1100-\u115f\u2e80-\u303e\u3041-\ua4cf\uac00-\ud7a3\uf900-\ufaff\ufe30-\ufe6f\uff01-\uff60\uffe0-\uffe6\u{20000}-\u{3ffff}])/u)
    .map((part, i) => (i % 2 ? <i key={i} style={{ width: `${cells(part) * 0.6}em` }}>{part}</i> : part))
}

function Line({ l, row = 0 }) {
  const style = { left: `${l.c * 0.6}em`, top: `${row + l.r}em`, width: `${(l.big ? l.w / 2 : l.w) * 0.6}em` }
  return (
    <span className={`${s.line} ${s[l.k]} ${l.tall ? (l.big ? s.big : s.tall) : ''} ${l.bar ? s.bar : ''}`} style={style} dir={l.rtl ? 'rtl' : undefined} aria-hidden={l.mute || undefined}>
      {l.mark && <b className={`${s.mark} ${s[l.mark] || ''}`} aria-hidden="true" />}
      <Letters>{l.t}</Letters>
      {!l.tight && ' '}
    </span>
  )
}

function Picture({ page }) {
  const art = useMemo(() => {
    const { scene, ...facts } = page.picture
    return draw(scene, { rows: page.band, ...facts })
  }, [page])
  return (
    <svg className={s.picture} style={{ height: `${page.band}em`, '--rows': page.band }} viewBox={`0 0 ${W} ${art.h}`} preserveAspectRatio="none" shapeRendering="crispEdges" aria-hidden="true">
      <rect width={W} height={art.h} fill={art.ground} />
      {art.paths.map(([c, d]) => (
        <path key={c} fill={c} d={d} />
      ))}
      {page.strip && page.picture.ground === MAGENTA && <rect x={page.strip.c * 2} y={0} width={page.strip.w * 2} height={page.strip.h * 3 + 3 > art.h ? art.h : page.strip.h * 3 + 3} fill="#000000" />}
    </svg>
  )
}

function Block({ b, go }) {
  const { lines } = b
  const box = (c, w) => ({ top: `${b.row}em`, height: `${b.h}em`, left: `${c * 0.6}em`, width: `${w * 0.6}em` })
  if (b.tag === 'entry' || b.tag === 'link') {
    const c = b.c ?? Math.min(...lines.map((l) => l.c))
    const w = b.w ?? COLS - 1 - c
    const inside = lines.map((l, i) => <Line key={i} l={{ ...l, c: l.c - c }} />)
    if (b.tag === 'entry' && !b.page)
      return (
        <span className={s.box} style={box(c, w)}>
          {inside}
        </span>
      )
    return (
      <a className={s.box} style={box(c, w)} href={b.tag === 'link' ? b.href : `#${b.page}`} onClick={b.tag === 'entry' ? (e) => go(e, b.page) : undefined}>
        {inside}
      </a>
    )
  }
  if (b.tag === 'group') {
    const [top, ...rest] = [lines.filter((l) => l.bar), ...lines.filter((l) => !l.bar)]
    return (
      <section data-tone={b.tone}>
        <h2>
          {top.map((l, i) => (
            <Line key={i} l={l} row={b.row} />
          ))}
        </h2>
        <p>
          {rest.map((l, i) => (
            <Line key={i} l={l} row={b.row} />
          ))}
        </p>
      </section>
    )
  }
  const Tag = b.tag === 'li' ? 'div' : b.tag
  return (
    <Tag aria-hidden={b.mute || undefined}>
      {lines.map((l, i) => (
        <Line key={i} l={l} row={b.row} />
      ))}
    </Tag>
  )
}

// One page of the service: a heading, its text and its links, each set on the grid.
function Page({ page, sub = 0, go, head, children, className = '', ...rest }) {
  const groups = []
  for (const b of page.subs[sub]) {
    const last = groups[groups.length - 1]
    if (b.list && last?.list) last.items.push(b)
    else groups.push({ list: b.list, items: [b] })
  }
  return (
    <article className={`${s.page} ${className}`} {...rest}>
      <Picture page={page} />
      <h1 ref={head} tabIndex={-1}>
        {page.heading.map((l, i) => (
          <Line key={i} l={l} />
        ))}
      </h1>
      {children}
      {groups.map((g, i) =>
        g.list ? (
          <ul key={i}>
            {g.items.map((b, j) => (
              <li key={j} style={{ '--i': j }}>
                <Block b={b} go={go} />
              </li>
            ))}
          </ul>
        ) : (
          <Block key={i} b={g.items[0]} go={go} />
        )
      )}
    </article>
  )
}

function Clock() {
  const [now, setNow] = useState(null)
  useEffect(() => {
    let id
    const tick = () => {
      const d = new Date()
      setNow(d)
      id = setTimeout(tick, 1000 - d.getMilliseconds())
    }
    tick()
    return () => clearTimeout(id)
  }, [])
  if (!now) return null
  return (
    <>
      <span className={`${s.line} ${s.white}`} style={{ left: `${20 * 0.6}em` }}>{`${DAYS[now.getDay()]} ${two(now.getDate())} ${MONTHS[now.getMonth()]}`}</span>
      <span className={`${s.line} ${s.yellow}`} style={{ left: `${31 * 0.6}em` }}>{`${two(now.getHours())}:${two(now.getMinutes())}:${two(now.getSeconds())}`}</span>
    </>
  )
}

// The largest cell that fits, in whole pixels of the screen it is on.
function measure(w, h, coarse, dpr) {
  const snap = (n) => Math.floor(n * dpr) / dpr
  const mode = !coarse && w > 900 ? 'desk' : w > h ? 'side' : 'stack'
  if (mode === 'desk') {
    let ch = Math.min((h * 0.975) / 24, (w * 0.98) / 40 / 0.8)
    const tens = (Math.floor((ch * dpr) / 10) * 10) / dpr // ten dots to a cell: whole pixels for every dot
    ch = tens > ch * 0.9 ? tens : snap(ch)
    return { mode, ch, cw: snap(Math.min(ch * 0.8, (w * 0.98) / 40)) }
  }
  if (mode === 'side') {
    const ch = snap(Math.min(h / 24, 40))
    return { mode, ch, cw: snap(Math.min(ch * 0.84, (w - 250) / 40)) }
  }
  const cw = snap(Math.min(w / 40, 24))
  return { mode, cw, ch: snap(Math.min(cw * (w >= 600 ? 1.6 : 2.32), (h - (w >= 600 ? 380 : 276)) / 24)) }
}

export default function Teletext({ resume, settings }) {
  const m = useMemo(() => service(resume, settings), [resume, settings])
  const every = Number.isFinite(settings?.turnEvery) ? (settings.turnEvery > 0 ? Math.max(5, Math.round(settings.turnEvery)) : 0) : 10
  const station = cells(String(settings?.service || '')) ? String(settings.service).slice(0, 9) : 'BEAMLEAF'

  const [view, setView] = useState({ n: 100, sub: 0, how: 'build', key: 0 })
  const [old, setOld] = useState(null) // the page being painted over
  const [size, setSize] = useState(null)
  const [keyed, setKeyed] = useState('')
  const [hunt, setHunt] = useState(null)
  const [held, setHeld] = useState(false)
  const [left, setLeft] = useState(every)
  const [said, setSaid] = useState('')
  const root = useRef(null)
  const title = useRef(null)
  const hunting = useRef(0)
  const asked = useRef(false) // the visitor asked for this page, so the keyboard goes along to it
  const inView = useRef(true)

  const page = useMemo(() => m.numbers.get(view.n) || missing(view.n, m), [m, view.n])
  const before = useMemo(() => old && (m.numbers.get(old.n) || missing(old.n, m)), [m, old])
  const count = page.subs.length
  const sub = Math.min(view.sub, count - 1)

  /* --- the page behind the frame is black too, and the letters are made here --- */
  useEffect(() => {
    const was = document.body.style.background
    document.body.style.background = '#000000'
    let face
    try {
      face = new FontFace('Forty Column', buildFont())
      document.fonts.add(face)
      face.load().catch(() => {})
    } catch {
      // Noto Sans Mono sets the page instead
    }
    return () => {
      document.body.style.background = was
      if (face) document.fonts.delete(face)
    }
  }, [])

  useEffect(() => {
    const el = root.current
    const coarse = window.matchMedia('(pointer: coarse)')
    const fit = () => el.clientWidth && setSize(measure(el.clientWidth, el.clientHeight, coarse.matches, window.devicePixelRatio || 1))
    fit()
    const ro = new ResizeObserver(fit)
    ro.observe(el)
    coarse.addEventListener('change', fit)
    const io = new IntersectionObserver(([e]) => (inView.current = e.isIntersecting))
    io.observe(el)
    return () => {
      ro.disconnect()
      io.disconnect()
      coarse.removeEventListener('change', fit)
    }
  }, [])

  /* --- the address says which page is on --- */
  useEffect(() => {
    const read = () => {
      const n = /^#[1-9]\d\d$/.test(window.location.hash) ? Number(window.location.hash.slice(1)) : 100
      const still = calm()
      setView((v) => {
        if (v.n === n) return v
        return { n, sub: 0, how: still ? 'still' : n === 100 ? 'build' : 'rows', key: v.key + 1, from: v }
      })
      setHeld(still)
      setLeft(every)
    }
    read()
    window.addEventListener('hashchange', read)
    return () => window.removeEventListener('hashchange', read)
  }, [every])

  // the last page stays until the new one has been painted over it
  useEffect(() => {
    if (view.how !== 'rows' || !view.from) return
    setOld(view.from)
    const id = setTimeout(() => setOld(null), 420)
    return () => clearTimeout(id)
  }, [view])

  useEffect(() => {
    if (!asked.current) return
    asked.current = false
    title.current?.focus({ preventScroll: true })
  }, [view.n])

  /* --- asking for a page: the counter runs through its neighbours, then catches it --- */
  const ask = useCallback(
    (n) => {
      clearInterval(hunting.current)
      setKeyed(String(n))
      const land = () => {
        setHunt(null)
        setKeyed('')
        asked.current = true
        if (window.location.hash === `#${n}`) {
          asked.current = false
          setView((v) => ({ ...v, n, sub: 0, how: calm() ? 'still' : n === 100 ? 'build' : 'rows', key: v.key + 1, from: null }))
          setLeft(every)
        } else if (view.n === n) {
          asked.current = false
          setView((v) => ({ ...v, sub: 0, how: calm() ? 'still' : n === 100 ? 'build' : 'rows', key: v.key + 1, from: null }))
        } else window.location.hash = String(n)
      }
      if (calm()) return land()
      let step = 0
      const from = Math.max(100, n - 9)
      setHunt(from)
      hunting.current = setInterval(() => {
        step++
        if (step > 8) {
          clearInterval(hunting.current)
          land()
        } else setHunt(from + step)
      }, 37)
    },
    [every, view.n]
  )
  useEffect(() => () => clearInterval(hunting.current), [])

  const digit = useCallback(
    (d) => {
      const next = (hunt === null ? keyed : '') + d
      if (hunt !== null) {
        clearInterval(hunting.current)
        setHunt(null)
      }
      if (next.length === 1 && d === '0') return // pages begin at 100
      if (next.length === 3) ask(Number(next))
      else setKeyed(next)
    },
    [ask, hunt, keyed]
  )
  // a number left half keyed goes away
  useEffect(() => {
    if (!keyed || keyed.length > 2) return
    const id = setTimeout(() => setKeyed(''), 6000)
    return () => clearTimeout(id)
  }, [keyed])

  /* --- sub-pages --- */
  const turn = useCallback(
    (by, hand) => {
      if (count < 2) return
      const to = (sub + by + count) % count
      setView((v) => ({ ...v, sub: to, how: 'swap', from: null }))
      setLeft(every)
      if (hand) {
        setHeld(true) // whoever turns by hand is reading
        setSaid(`${to + 1} of ${count}`)
      }
    },
    [count, every, sub]
  )
  const hold = useCallback(() => {
    if (count < 2) return
    setHeld((h) => !h)
    setLeft(every)
  }, [count, every])

  const turning = Boolean(size) && count > 1 && !held && every > 0
  useEffect(() => {
    if (!turning) return
    const id = setInterval(() => {
      const on = document.activeElement
      const reading = on && on !== document.body && on.tagName === 'A' && root.current.contains(on)
      if (!document.hidden && inView.current && !reading) setLeft((n) => n - 1)
    }, 1000)
    return () => clearInterval(id)
  }, [turning, view.n])
  useEffect(() => {
    if (turning && left <= 0) turn(1)
  }, [left, turn, turning])

  const prompt = useCallback((i) => page.fast[i] && ask(page.fast[i].n), [ask, page])

  useEffect(() => {
    const onKey = (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return
      const k = e.key.toLowerCase()
      if (/^\d$/.test(k)) digit(k)
      else if (k in LETTERS) prompt(LETTERS[k])
      else if (k === 'h') hold()
      else if (k === 'arrowright') turn(1, true)
      else if (k === 'arrowleft') turn(-1, true)
      else if (k === 'backspace' || k === 'escape') setKeyed((was) => (k === 'escape' || hunt !== null ? '' : was.slice(0, -1)))
      else return
      e.preventDefault()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [digit, hold, hunt, prompt, turn])

  const go = (e, n) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button) return
    e.preventDefault()
    ask(n)
  }

  const keys = size && size.mode !== 'desk'
  const digits = {}
  for (const k of m.sections) digits[String(SECTIONS[k].n)[0]] = SECTIONS[k].short
  const style = size ? { '--cw': `${size.cw}px`, '--ch': `${size.ch}px`, '--sx': size.cw / (size.ch * 0.6) } : undefined

  return (
    <main ref={root} className={`${s.root} ${noto.variable}`} data-mode={size?.mode || 'none'} style={style}>
      <div className={s.live}>
        <div className={s.frame}>
          <div className={s.grid}>
            <header aria-hidden="true">
              <span className={`${s.line} ${s.white}`} style={{ left: '.6em' }}>
                P{(keyed || String(view.n)).padEnd(3, '-')}
              </span>
              <span className={`${s.line} ${s.station}`} style={{ left: `${6 * 0.6}em` }}>
                {station}
              </span>
              <span className={`${s.line} ${s.cyan}`} style={{ left: `${16 * 0.6}em` }}>
                {hunt ?? view.n}
              </span>
              <Clock />
            </header>

            {before && old && (
              <div className={s.old} inert aria-hidden="true">
                <Page page={before} sub={Math.min(old.sub, before.subs.length - 1)} go={go} />
              </div>
            )}

            <Page
              key={`${view.key}-${view.n}`}
              page={page}
              sub={sub}
              go={go}
              head={title}
              className={size ? s[view.how] || '' : ''}
              data-front={view.n === 100 || undefined}
            >
              {view.n !== 100 && (
                <div className={s.status} style={{ top: `${page.band + 1}em` }}>
                  <span className={`${s.line} ${s.green}`} style={{ left: '.6em' }}>
                    {page.about}
                  </span>
                  {count > 1 && (
                    <div className={s.pager} role="group" aria-label="Sub-pages">
                      <span className={s.wait} aria-hidden="true">
                        {turning && <i style={{ width: `${(left / every) * 100}%` }} />}
                      </span>
                      {!keys && (
                        <button type="button" onClick={() => turn(-1, true)} aria-label="Sub-page before">
                          ←
                        </button>
                      )}
                      <span aria-label={`Sub-page ${sub + 1} of ${count}`}>
                        {sub + 1}/{count}
                      </span>
                      {!keys && (
                        <button type="button" onClick={() => turn(1, true)} aria-label="Sub-page after">
                          →
                        </button>
                      )}
                      {keys ? (
                        <span className={held ? s.held : s.hidden}>HOLD</span>
                      ) : (
                        <button type="button" onClick={hold} aria-pressed={held} className={held ? s.held : ''}>
                          HOLD
                        </button>
                      )}
                    </div>
                  )}
                </div>
              )}
            </Page>

            {page.hint && (
              <p className={`${s.hint} ${s[view.how] || ''}`} key={`h${view.key}`} aria-hidden="true">
                <span className={`${s.line} ${s.green}`} style={{ left: '.6em' }}>
                  {keys ? 'Key a page number below' : 'Key a page number, or R G Y C'}
                </span>
              </p>
            )}

            <nav className={s.fast} aria-label="Shortcuts">
              {page.fast.map((f, i) =>
                !f ? (
                  <span key={i} className={s.none} />
                ) : keys ? (
                  <span key={i} className={s[PROMPTS[i]]} aria-hidden="true">
                    {f.label}
                  </span>
                ) : (
                  <a key={i} href={`#${f.n}`} className={s[`on${PROMPTS[i]}`]} onClick={(e) => go(e, f.n)}>
                    {f.label}
                  </a>
                )
              )}
            </nav>
          </div>
        </div>

        {keys && (
          <div className={s.pad}>
            <div className={s.colours}>
              {page.fast.map((f, i) => (
                <button key={i} type="button" className={s[`key${PROMPTS[i]}`]} disabled={!f} onClick={() => prompt(i)} aria-label={f ? f.label : `No ${PROMPTS[i]} shortcut here`} />
              ))}
            </div>
            <div className={s.keys}>
              {['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'].map((d) => (
                <button key={d} type="button" onClick={() => digit(d)} data-key={d} aria-label={digits[d] ? `${d}, ${digits[d]}` : d}>
                  <b>{d}</b>
                  {digits[d] && <small>{digits[d]}</small>}
                </button>
              ))}
              <button type="button" data-key="hold" onClick={hold} aria-pressed={held && count > 1} disabled={count < 2}>
                Hold
              </button>
              <button type="button" data-key="back" onClick={() => turn(-1, true)} disabled={count < 2} aria-label="Sub-page before">
                ←
              </button>
              <button type="button" data-key="on" onClick={() => turn(1, true)} disabled={count < 2} aria-label="Sub-page after">
                →
              </button>
              <button type="button" data-key="index" onClick={() => ask(100)}>
                Index
              </button>
            </div>
          </div>
        )}
      </div>
      <p className={s.sr} role="status">
        {said}
      </p>

      {/* with scripts off, every page of the service is set out in number order */}
      <noscript>
        <style>{`.${s.live}{display:none!important}.${s.root}{height:auto!important;overflow:visible!important}`}</style>
        {m.pages.map((p) =>
          p.subs.map((_, i) => (
            <div key={`${p.n}-${i}`} id={i ? undefined : String(p.n)} className={s.sheet}>
              <Page page={p} sub={i}>
                {p.n !== 100 && (
                  <p className={s.status} style={{ top: `${p.band + 1}em` }}>
                    <span className={`${s.line} ${s.cyan}`} style={{ left: '.6em' }}>
                      {p.n}
                    </span>
                    <span className={`${s.line} ${s.green}`} style={{ left: '3em' }}>
                      {p.about}
                    </span>
                    {p.subs.length > 1 && (
                      <span className={`${s.line} ${s.white}`} style={{ left: '18.6em', width: '4.8em' }}>
                        {i + 1}/{p.subs.length}
                      </span>
                    )}
                  </p>
                )}
              </Page>
            </div>
          ))
        )}
      </noscript>
    </main>
  )
}
