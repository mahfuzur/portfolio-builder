import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { fonts } from './fonts'
import { opened, piece, strip } from './layout'
import { hash, model } from './model'
import Outline from './Needle'
import { clearest, cloth, mix, offcuts, palette, wrongSide } from './prints'
import Stitched from './Stitched'
import { Button, Plain, Under } from './Under'
import s from './quilt.module.css'

const useBefore = typeof window === 'undefined' ? useEffect : useLayoutEffect
const WIDTHS = { wide: 'w', middle: 'm', narrow: 'n' }
const EASE = 'cubic-bezier(.3,.7,.2,1)'
const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

// "row / column / rows / columns", the way CSS grid wants it
const area = (p) => `${p.y + 1} / ${p.x + 1} / span ${p.h} / span ${p.w}`

// what comes next is only pinned on for now
const Pins = () => (
  <svg className={s.pins} viewBox="0 0 60 40" aria-hidden="true">
    <path d="M40 12L6 30M54 18L20 36" />
    <circle cx="41" cy="11.5" r="3.5" />
    <circle cx="55" cy="17.5" r="3.5" />
  </svg>
)

export default function PatchworkQuilt({ resume, settings }) {
  const m = useMemo(() => model(resume, settings), [resume, settings])
  const c = useMemo(() => palette(settings?.colors), [settings])
  const main = useMemo(() => {
    const at = (cols) => piece(m.patches, m.name, cols, m.seed)
    return { wide: at(6), middle: at(4), narrow: at(2) }
  }, [m])
  const edge = useMemo(() => (m.squares.length ? { wide: strip(m.squares, 12), middle: strip(m.squares, 8), narrow: strip(m.squares, 2) } : null), [m])
  const all = useMemo(() => Object.fromEntries([m.name, ...m.patches, ...m.squares].map((p) => [p.id, p])), [m])
  const rtl = m.dir === 'rtl'

  const root = useRef(null)
  const [width, setWidth] = useState('wide')
  const [open, setOpen] = useState(null)
  const [sewing, setSewing] = useState(null)
  const [read, setRead] = useState(() => new Set())
  const [size, setSize] = useState({ tall: 3, flap: 80 }) // rows the open patch needs, height of its folded cloth
  const before = useRef(null) // where the sheets lay before a change
  const was = useRef(null) // which patch was open before it

  useEffect(() => {
    const wide = window.matchMedia('(min-width: 1000px)')
    const middle = window.matchMedia('(min-width: 620px)')
    const set = () => setWidth(wide.matches ? 'wide' : middle.matches ? 'middle' : 'narrow')
    set()
    wide.addEventListener('change', set)
    middle.addEventListener('change', set)
    return () => {
      wide.removeEventListener('change', set)
      middle.removeEventListener('change', set)
    }
  }, [])

  useEffect(() => {
    const old = document.body.style.background
    document.body.style.background = c.table
    return () => {
      document.body.style.background = old
    }
  }, [c.table])

  const sheets = () => [...root.current.querySelectorAll('[data-sheet]')]
  const face = (id) => root.current.querySelector(`[data-face="${id}"]`)

  const turn = useCallback(
    (id) => {
      before.current = new Map(sheets().map((el) => [el.dataset.sheet, el.getBoundingClientRect()]))
      was.current = open
      setSewing(null)
      setOpen(id)
      if (id) setRead((r) => new Set(r).add(id))
    },
    [open]
  )

  const choose = (id) => {
    if (open === id) return turn(null)
    // a second press does not wait for the needle, and a patch that has been sewn round opens at once
    if (sewing === id || read.has(id) || calm()) return turn(id)
    setSewing(id)
  }
  const jump = (id) => {
    const el = face(id)
    el.focus({ preventScroll: true })
    el.scrollIntoView({ block: 'center', behavior: calm() ? 'instant' : 'smooth' })
    choose(id)
  }

  useEffect(() => {
    const onKey = (e) => {
      if (e.key !== 'Escape' || (!open && !sewing)) return
      if (sewing) return setSewing(null)
      const inside = document.activeElement?.closest?.(`[data-patch="${open}"]`)
      if (inside) face(open)?.focus({ preventScroll: true })
      turn(null)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, sewing, turn])

  // The open patch takes as many rows as its text needs. True when it has them.
  const measured = () => {
    if (!open) return true
    const el = root.current.querySelector(`[data-patch="${open}"]`)
    const css = getComputedStyle(el.parentElement)
    const row = parseFloat(css.gridAutoRows)
    const gap = parseFloat(css.rowGap) || 0
    const under = el.querySelector('[data-under]')
    const isName = open === 'name'
    const flap = isName ? 0 : el.querySelector('[data-label]').offsetHeight + 28
    // the text of the name block lies beside it on a wide quilt and under it on a phone
    const top = isName ? under.offsetTop : flap + 14
    const p = all[open]
    const little = !isName && !p.text?.length && !p.points?.length && !p.list && !p.links
    // three rows; fewer where there is little to say or the squares are very large
    const tall = Math.max(row > 320 ? 1 : little || row > 240 ? 2 : 3, Math.ceil((top + under.offsetHeight + gap) / (row + gap)))
    if (tall === size.tall && flap === size.flap) return true
    setSize({ tall, flap })
    return false
  }

  useBefore(() => {
    if (!measured()) return
    const from = before.current
    if (!from) return
    before.current = null
    const still = calm()
    for (const a of root.current.getAnimations({ subtree: true })) if (a.id === 'shift') a.cancel()
    const id = open || was.current
    // when a patch higher up has closed, stay with the one that was chosen
    if (open && was.current && from.get(id)) {
      const now = root.current.querySelector(`[data-sheet="${id}"]`).getBoundingClientRect()
      window.scrollBy({ top: now.top - from.get(id).top, behavior: 'instant' })
    }
    if (!still) {
      const near = (r) => r.bottom > -200 && r.top < window.innerHeight + 200
      for (const el of sheets()) {
        const a = from.get(el.dataset.sheet)
        const b = el.getBoundingClientRect()
        if (!a || (!near(a) && !near(b))) continue
        const x = rtl ? a.right - b.right : a.left - b.left
        const y = a.top - b.top
        const grows = Math.abs(a.width - b.width) > 1 || Math.abs(a.height - b.height) > 1
        if (!grows && Math.abs(x) + Math.abs(y) < 1) continue
        const start = { transform: `translate(${x}px, ${y}px)` }
        const end = { transform: 'none' }
        if (grows) {
          Object.assign(start, { width: `${a.width}px`, height: `${a.height}px` })
          Object.assign(end, { width: `${b.width}px`, height: `${b.height}px` })
        }
        el.animate([start, end], { duration: grows ? 620 : 520, easing: EASE }).id = 'shift'
      }
      if (open) {
        // the text is laid down a line at a time
        const under = root.current.querySelector(`[data-patch="${open}"] [data-under]`)
        const lines = Math.max(2, Math.round(under.offsetHeight / 28))
        under.animate([{ clipPath: 'inset(0 0 100% 0)' }, { clipPath: 'inset(0 0 0% 0)' }], {
          duration: Math.min(1300, lines * 80),
          delay: 300,
          easing: `steps(${lines}, end)`,
          fill: 'backwards',
        }).id = 'shift'
      }
    }
    // bring the whole of it into view if it fits, or its top if it does not
    const r = root.current.querySelector(`[data-patch="${id}"]`).getBoundingClientRect()
    const high = window.innerHeight
    let by = 0
    if (r.top < 8 || (open && r.height > high - 16)) by = r.top - 8
    else if (r.bottom > high - 8 && open) by = r.bottom - high + 8
    if (Math.abs(by) > 1) window.scrollBy({ top: by, behavior: still ? 'instant' : 'smooth' })
  }, [open, size, width])

  // a window that changes size may need more rows, or fewer
  useEffect(() => {
    if (!open) return
    let wait
    const again = () => {
      clearTimeout(wait)
      wait = setTimeout(measured, 80)
    }
    window.addEventListener('resize', again)
    return () => {
      clearTimeout(wait)
      window.removeEventListener('resize', again)
    }
  })

  const patch = (p, base, now) => {
    const isOpen = open === p.id
    const isName = p.kind === 'name'
    const cut = cloth(p, c, hash(p.title + p.id), p.group)
    const at = now.pos[p.id]
    const style = { '--thread': cut.thread, '--back': wrongSide(p, c),'--tilt': `${((hash(p.title) % 5) - 2) * 0.45}deg` }
    for (const [w, short] of Object.entries(WIDTHS)) style[`--${short}`] = area(w === width ? at : base[w].pos[p.id])
    const opens = !isName || p.opens
    const Face = opens ? 'button' : 'div'
    const Head = isName ? 'div' : 'h2'
    const title = isName ? p.label : p.title
    if (isName) {
      // the room its label takes at the foot of the block
      const lines = (p.label ? (p.label.length > 34 ? 2 : 1) : 0) + (p.where ? 1 : 0) + (opens ? 1.2 : 0)
      style['--foot'] = `${lines ? Math.round(32 + lines * 19) : 0}px`
    }
    const sub = isName ? p.where : p.scraps ? `${p.sub} more` : p.sub
    return (
      <div key={p.id} data-patch={p.id} data-kind={p.kind} data-open={isOpen || undefined} className={s.patch} style={style}>
        <div className={s.sheet} data-sheet={p.id}>
          <div className={s.cut}>
            <div className={s.cloth} style={p.scraps ? undefined : cut.style} aria-hidden="true">
              {p.scraps && offcuts(p, c).map((st, i) => <i key={i} style={st} />)}
            </div>
            <div className={s.lip} aria-hidden="true" />
            {opens && (
              <div className={s.under} id={`under-${p.id}`} role="region" aria-label={p.title} data-under>
                {isOpen && <Under patch={p} jump={jump} />}
              </div>
            )}
          </div>
          {p.ring && (
            <svg className={s.ring} viewBox="-50 -50 100 100" aria-hidden="true">
              <circle r="47" className={s.disc} />
              <circle r="39" className={s.hoop} />
              <text y="11" textAnchor="middle">
                {p.ring}
              </text>
            </svg>
          )}
          {p.id === 'next' && <Pins />}
          {isName && <Stitched name={p.title} line={p.line} dir={m.dir} sew={settings?.sewName !== false} />}
          <Head className={s.head}>
            <Face
              className={s.face}
              data-face={p.id}
              {...(opens && { type: 'button', 'aria-expanded': isOpen, 'aria-controls': `under-${p.id}`, onClick: () => choose(p.id) })}
            >
              {(title || sub || opens) && (
                <span className={s.label} data-label>
                  {isName && opens && <span className={s.sr}>{`About ${p.title}: `}</span>}
                  {title && <b dir="auto">{title}</b>}
                  {sub && <span dir="auto">{sub}</span>}
                  {/* the ring beside it already says the year of a course */}
                  {p.when && (
                    <span className={p.ring && !isOpen ? s.sr : undefined}>
                      <bdi dir="ltr">{p.when}</bdi>
                    </span>
                  )}
                  {(isOpen || (isName && opens)) && (
                    <span className={s.shut} aria-hidden="true">
                      {isOpen ? 'Close' : 'More about me'}
                    </span>
                  )}
                </span>
              )}
            </Face>
          </Head>
          {p.kind === 'contact' && !isOpen && (
            <ul className={s.maker}>
              {p.links.slice(0, 4).map((l, i) => (
                <li key={i}>
                  <a href={l.href}>
                    <Button />
                    <span>{l.name}</span>
                  </a>
                </li>
              ))}
            </ul>
          )}
          <Outline
            state={sewing === p.id ? 'sewing' : read.has(p.id) ? 'sewn' : ''}
            count={Math.round((at.w + at.h) * (p.kind === 'skill' ? 9 : 20))}
            rtl={rtl}
            thread={cut.thread}
            onDone={() => turn(p.id)}
          />
        </div>
      </div>
    )
  }

  const board = (list, base, extra) => {
    const here = base[width]
    const now = open && here.pos[open] ? opened(here, open, size.tall, 'contact', extra ? 6 : 4) : here
    // Tab goes along the rows as they lie at this width, after the name
    const place = (p) => (p.kind === 'name' ? -1 : here.pos[p.id].y * here.cols + here.pos[p.id].x)
    const order = [...list].sort((a, b) => place(a) - place(b))
    const style = {}
    for (const [w, short] of Object.entries(WIDTHS)) style[`--cols-${short}`] = base[w].cols
    return (
      <div className={`${s.board} ${extra}`} style={style}>
        {order.map((p) => patch(p, base, now))}
        {Object.keys(WIDTHS).flatMap((w) =>
          (w === width ? now : base[w]).fill.map((p) => <div key={`${w}-${p.x}-${p.y}-${p.w}`} aria-hidden="true" className={`${s.rest} ${s[w]}`} style={{ gridArea: area(p) }} />)
        )}
      </div>
    )
  }

  const vars = {
    '--calico': c.calico,
    '--indigo': c.indigo,
    '--red': c.red,
    '--red-deep': mix(c.red, '#000000', 0.28),
    '--mustard': c.mustard,
    '--ink': c.ink,
    '--soft': mix(c.ink, c.calico, 0.12),
    '--sashing': c.sashing,
    '--quilting': mix(c.sashing, c.ink, 0.42),
    '--table': c.table,
    '--label': mix(c.calico, '#ffffff', 0.55),
    '--on-mustard': clearest(c.mustard, c.ink, '#ffffff', '#1d1613'),
    '--flap': `${size.flap}px`,
  }

  return (
    <div ref={root} className={`${s.page} ${fonts}`} style={vars} dir={m.dir}>
      <noscript>
        <style>{`.${s.quilt}{display:none!important}`}</style>
        <Plain m={m} />
      </noscript>
      <main className={s.quilt}>
        <div className={s.top}>
          {board([m.name, ...m.patches], main, '')}
          {edge && (
            <section aria-label="Skills" className={s.border}>
              {board(m.squares, edge, s.strip)}
            </section>
          )}
        </div>
      </main>
      <p className={s.sr} role="status">
        {open ? `${all[open].title}, open` : ''}
      </p>
    </div>
  )
}
