import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Cabin, Cardo } from 'next/font/google'
import { CELL, model } from './model'
import { MOTIFS } from './motifs'
import { linenStyles } from './linen'
import NameBand from './NameBand'
import Stitch from './Stitch'
import s from './cross-stitch.module.css'

const cardo = Cardo({ subsets: ['latin', 'latin-ext'], weight: ['400', '700'], style: ['normal'], variable: '--cs-cardo' })
const cabin = Cabin({ subsets: ['latin', 'latin-ext'], weight: 'variable', variable: '--cs-cabin' })

const COLOURS = { linen: '#e7dec9', red: '#b2262b', indigo: '#2c3e72', moss: '#5e7a39', gold: '#c8942a', ink: '#3a2c22' }
const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i
const REST = 120 // milliseconds the pointer has to rest on a cell; sweeping across or scrolling past starts nothing
const SOLID = 400 // after this a card can be entered with the pointer. Before it, the cells beneath still answer

const useIsoLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect
const phone = () => window.matchMedia('(max-width: 599px)').matches

function Facts({ item, level = 'h3' }) {
  const H = level
  const { title, sub, when, paras = [], points = [], tags = [], links = [], skills = [], rest = [] } = item
  return (
    <>
      <H dir="auto">{title}</H>
      {(sub || when) && (
        <p className={s.when}>
          {sub && <span dir="auto">{sub}</span>}
          {when && <span dir="ltr">{when}</span>}
        </p>
      )}
      {paras.map((p, i) => <p key={i} dir="auto">{p}</p>)}
      {points.length > 0 && <ul className={s.points}>{points.map((p, i) => <li key={i} dir="auto">{p}</li>)}</ul>}
      {skills.length > 0 && (
        <ul className={s.shelf}>
          {skills.map((x, i) => (
            <li key={i}>
              <span dir="auto">{x.skill}</span>
              {x.group && <small dir="auto">{x.group}</small>}
            </li>
          ))}
        </ul>
      )}
      {tags.length > 0 && <p className={s.tags}>{tags.map((t, i) => <span key={i} dir="auto">{t}</span>)}</p>}
      {links.map((l, i) => <p key={i}><a href={l.url} dir="ltr">{l.text}</a></p>)}
      {rest.length > 0 && <ul className={s.rest}>{rest.map((r, i) => <li key={i}><Facts item={r} level="h4" /></li>)}</ul>}
    </>
  )
}

const long = (x) => [...(x.paras || []), ...(x.points || [])].join('').length > 480 || x.rest?.length > 0

// A charted picture stitched for its own sake: nothing is said by it, so it takes no keyboard focus.
function Loose({ shared, ...rest }) {
  const [on, setOn] = useState(false)
  return (
    <span className={s.loose} onPointerEnter={() => setOn(true)} onPointerLeave={(e) => e.pointerType === 'mouse' && setOn(false)}>
      <Stitch {...rest} {...shared} active={on} />
    </span>
  )
}

const PLANTS = [MOTIFS.sprig, MOTIFS.daisy].map((m) => [m.px.map(([x, y, c]) => [x + 2, y + 24 - m.h, c])])
// The bare linen at either side of a last row that is not full: 16 crosses for every cell missing.
const bare = (n, columns) => (n % columns ? (columns - (n % columns)) * 16 : 0)
function Garden({ n, columns, shared }) {
  const six = bare(n, columns)
  const three = bare(n, 3)
  const most = Math.max(six, three) / 16
  if (!most) return null
  return ['start', 'end'].map((side) => (
    <span key={side} className={`${s.garden} ${s[side]}`} style={{ '--six': six, '--three': three }} aria-hidden="true">
      {[...Array(most)].map((_, i) => <Loose key={i} w={16} h={24} art={PLANTS[i % 2]} shared={shared} />)}
    </span>
  ))
}

export default function CrossStitch({ resume, settings }) {
  const m = useMemo(() => model(resume, settings), [resume, settings])
  const palette = useMemo(() => {
    const own = settings?.colors || {}
    return Object.fromEntries(Object.entries(COLOURS).map(([k, v]) => [k, HEX.test(own[k] || '') ? own[k] : v]))
  }, [settings])
  const colours = useMemo(() => ({ R: palette.red, I: palette.indigo, M: palette.moss, G: palette.gold, linen: palette.linen }), [palette])
  const styles = useMemo(() => linenStyles(s.root, colours), [colours])

  const root = useRef(null)
  const [hover, setHover] = useState(null)
  const [focus, setFocus] = useState(null)
  const [solid, setSolid] = useState(false)
  const [reduced, setReduced] = useState(false)
  const [pitch, setPitch] = useState('')
  const active = hover ?? focus
  const pointer = useRef({ over: null, timer: 0, down: null })
  const hold = useRef(null) // where the chosen cell stood before its card opened beneath the row

  useEffect(() => {
    const q = window.matchMedia('(prefers-reduced-motion: reduce)')
    const set = () => setReduced(q.matches)
    set()
    q.addEventListener('change', set)
    return () => q.removeEventListener('change', set)
  }, [])

  useEffect(() => {
    const before = document.body.style.background
    document.body.style.background = palette.linen
    return () => {
      document.body.style.background = before
    }
  }, [palette])

  // Keeps the cloth true to its grid: whatever holds text is let out to a whole number of crosses, and the
  // sheet to a whole number of border repeats. Also notices when the size of a cross changes.
  useEffect(() => {
    const el = root.current
    const probe = el.querySelector('[data-probe]')
    const parts = [...el.querySelectorAll('[data-snap]')].reverse() // inner ones first, the sheet last
    const fit = () => {
      const p = probe.getBoundingClientRect().width / 100
      if (!p) return
      for (const x of parts) {
        const now = parseFloat(x.style.getPropertyValue('--snap')) || 0
        const natural = x.getBoundingClientRect().height - now
        const [repeat, extra] = x.dataset.snap === 'sheet' ? getComputedStyle(x).getPropertyValue('--repeat').split(' ').map(Number) : [1, 0]
        const need = (Math.ceil((natural / p - extra) / repeat - 0.01) * repeat + extra) * p - natural
        if (Math.abs(need - now) > 0.05) x.style.setProperty('--snap', `${need}px`)
      }
      setPitch(`${p}@${window.devicePixelRatio}`)
    }
    const ro = new ResizeObserver(fit)
    parts.forEach((x) => ro.observe(x))
    ro.observe(probe)
    return () => ro.disconnect()
  }, [m])

  const choose = useCallback((id) => {
    if (phone()) {
      const b = root.current.querySelector(`[data-cell="${id}"]`)
      if (b) hold.current = { b, top: b.getBoundingClientRect().top }
    }
    setHover(null)
    setFocus(id)
  }, [])

  // ---- pointing ----
  const itemOf = (t) => t.closest?.('[data-item]')?.dataset.item || null
  const onPointerOver = (e) => {
    if (e.pointerType !== 'mouse' || phone()) return
    const id = itemOf(e.target)
    const p = pointer.current
    if (id === p.over) return
    p.over = id
    clearTimeout(p.timer)
    p.timer = setTimeout(() => {
      setHover(id)
      if (id) setFocus((f) => (f === id ? f : null))
    }, REST)
  }
  const onPointerLeave = () => {
    const p = pointer.current
    p.over = null
    clearTimeout(p.timer)
    p.timer = setTimeout(() => setHover(null), REST)
  }
  useEffect(() => {
    const p = pointer.current
    return () => clearTimeout(p.timer)
  }, [])

  useEffect(() => {
    if (!active) return
    setSolid(false)
    const t = setTimeout(() => setSolid(true), SOLID)
    // a tap or click anywhere else puts the card away. Not before the press is over: on a phone the page
    // closes up behind the card, and what was pressed would slip from under the finger
    const outside = (e) => {
      if (itemOf(e.target)) return
      if (phone()) hold.current = { b: e.target, top: e.target.getBoundingClientRect().top }
      setFocus(null)
      if (itemOf(document.activeElement)) document.activeElement.blur()
    }
    document.addEventListener('click', outside)
    return () => {
      clearTimeout(t)
      document.removeEventListener('click', outside)
    }
  }, [active])

  // ---- choosing: click, tap, Enter, or arriving with the keyboard ----
  const onPointerDown = (e) => {
    const id = itemOf(e.target)
    pointer.current.down = { id, type: e.pointerType, open: active === id }
  }
  const onClick = (e, id) => {
    const down = pointer.current.down
    pointer.current.down = null
    const wasOpen = down ? down.open && down.type !== 'mouse' : active === id
    if (wasOpen) {
      setHover(null)
      return setFocus(null)
    }
    e.currentTarget.focus({ preventScroll: true })
    choose(id)
  }
  const onFocus = (e) => {
    const id = itemOf(e.target)
    if (id && id !== focus) choose(id)
  }
  const onBlur = (e) => {
    // going to another cell is that cell's business; on a phone the card waits for the click (see above)
    if (!phone() && itemOf(e.target) && !itemOf(e.relatedTarget || document.body)) setFocus(null)
  }
  const onKeyDown = (e) => {
    if (e.key === 'Escape' && active) {
      clearTimeout(pointer.current.timer)
      const inside = itemOf(document.activeElement)
      if (inside === active) root.current.querySelector(`[data-cell="${active}"]`)?.focus({ preventScroll: true })
      setHover(null)
      return setFocus(null)
    }
    const from = e.target.closest?.('[data-cell]')
    const way = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowDown: [0, 1], ArrowUp: [0, -1] }[e.key]
    if (!from || !way || e.altKey || e.ctrlKey || e.metaKey) return
    e.preventDefault()
    const mid = (b) => {
      const r = b.getBoundingClientRect()
      return [r.left + r.width / 2, r.top + r.height / 2]
    }
    const [x, y] = mid(from)
    let best = null
    let least = Infinity
    for (const b of root.current.querySelectorAll('[data-cell]')) {
      if (b === from) continue
      const [bx, by] = mid(b)
      const along = (bx - x) * way[0] + (by - y) * way[1]
      const across = Math.abs((bx - x) * way[1]) + Math.abs((by - y) * way[0])
      if (along < 4 || (way[0] && across > 20)) continue
      const d = along + across * (way[0] ? 1 : 0.35)
      if (d < least) [best, least] = [b, d]
    }
    best?.focus()
  }

  // ---- where the card goes ----
  useIsoLayoutEffect(() => {
    const h = hold.current
    hold.current = null
    if (!active) {
      if (h) window.scrollBy({ top: h.b.getBoundingClientRect().top - h.top, behavior: 'instant' })
      return
    }
    const button = root.current.querySelector(`[data-cell="${active}"]`)
    const card = button?.parentNode.querySelector('[data-card]')
    if (!card) return
    const c = button.getBoundingClientRect()
    card.style.maxHeight = ''
    if (phone()) {
      card.style.left = card.style.top = ''
      card.style.setProperty('--pin', `${c.left + c.width / 2 - card.getBoundingClientRect().left}px`)
      // the cell stays where the finger is, then the page moves just enough to show the card
      if (h?.b === button) window.scrollBy({ top: c.top - h.top, behavior: 'instant' })
      const now = button.getBoundingClientRect()
      const more = Math.min(card.getBoundingClientRect().bottom + 16 - window.innerHeight, now.top - 12)
      if (more > 0) window.scrollBy({ top: more, behavior: reduced ? 'instant' : 'smooth' })
      return
    }
    const p = c.width / (button.dataset.wide || CELL)
    const sheet = root.current.querySelector('[data-snap="sheet"]').getBoundingClientRect()
    const square = button.querySelector('canvas').parentNode.getBoundingClientRect()
    const rtl = getComputedStyle(root.current).direction === 'rtl'
    // under the picture, or above it when there is more room there; always touching the cell, so the pointer can cross
    const below = window.innerHeight - square.bottom - p - 12
    const above = square.top - 12
    const wanted = card.offsetHeight
    const down = wanted <= below || below >= above
    card.style.maxHeight = `${Math.max(240, Math.floor(down ? below : above))}px`
    const height = card.offsetHeight
    const start = rtl ? c.right - p * 4 - card.offsetWidth : c.left + p * 4
    const left = Math.max(sheet.left + p * 3, Math.min(sheet.right - p * 3 - card.offsetWidth, start))
    card.style.left = `${left - c.left}px`
    card.style.top = `${(down ? square.bottom + p : square.top - height) - c.top}px`
    card.style.setProperty('--pin', `${Math.max(20, Math.min(card.offsetWidth - 20, c.left + c.width / 2 - left))}px`)
    card.tabIndex = card.scrollHeight > card.clientHeight + 1 ? 0 : -1
    card.scrollTop = 0
  }, [active, reduced, pitch])

  const shared = useMemo(() => ({ colours, pitch, reduced }), [colours, pitch, reduced])

  const cell = (item, w = CELL, h = CELL, extra = '', style) => (
    <li key={item.id} className={`${s.cell} ${extra}`} data-item={item.id} style={style}>
      <button type="button" data-cell={item.id} data-wide={w} aria-expanded={active === item.id} aria-describedby={`cs-${item.id}`} onClick={(e) => onClick(e, item.id)}>
        <Stitch w={w} h={h} art={item.art} active={active === item.id} {...shared} />
        <span className={w === CELL ? s.caption : s.sr}>{w === CELL ? <span dir="auto">{item.label}</span> : item.title}</span>
      </button>
      <div
        id={`cs-${item.id}`}
        data-card=""
        tabIndex={-1}
        className={`${s.card} ${active === item.id ? s.open : ''} ${long(item) ? s.long : ''} ${solid || focus === item.id ? s.solid : ''}`}
      >
        <Facts item={item} />
      </div>
    </li>
  )

  const Heading = (text) => (
    <h2 className={s.tape}>
      <span>{text}</span>
    </h2>
  )

  const row = (key, title, half) => {
    const items = m.rows[key]
    if (!items.length) return null
    return (
      <section key={key} className={half ? s.half : undefined}>
        {Heading(title)}
        <div className={s.plot}>
          <ul className={s.cells}>{items.map((x) => cell(x))}</ul>
          <Garden n={items.length} columns={half ? 3 : 6} shared={shared} />
        </div>
      </section>
    )
  }

  const { tag } = m
  const hint = (
    <p className={s.hint} dir="ltr">
      <span className={s.mouse}>Rest on a charted picture to see it stitched and read what it stands for.</span>
      <span className={s.touch}>Tap a charted picture to see it stitched and read what it stands for.</span>
    </p>
  )
  const hasCells = m.notes.length + m.rows.experience.length + m.rows.projects.length + m.rows.education.length + (m.letters?.length || 0) > 0
  const before = Math.ceil(m.notes.length / 2)
  const tagged = tag.line || tag.label || tag.where

  // education and contact share the last row on a wide screen, when the books leave room for it
  const last = m.order.indexOf('education')
  const paired = m.order[last + 1] === 'contact' && m.rows.education.length > 0 && m.rows.education.length <= 3 && m.contact.length > 0

  const parts = {
    about: () =>
      (tagged || hasCells) && (
        <section key="about" className={s.about}>
          <h2 className={s.sr}>About</h2>
          <div className={s.tagBox} data-snap="">
            <div className={s.tag}>
              {tag.label && <p className={s.role} dir="auto">{tag.label}</p>}
              {tag.line && <p className={tag.line.length > 130 ? `${s.line} ${s.fine}` : s.line} dir="auto">{tag.line}</p>}
              {tag.where && <p className={s.where} dir="auto">{tag.where}</p>}
              {hasCells && hint}
            </div>
          </div>
          {m.notes.length > 0 && (
            <ul className={s.notes}>{m.notes.map((n, i) => cell(n, CELL, CELL, '', { '--order': i < before ? 0 : 2, '--order3': i < 1 ? 0 : 2 }))}</ul>
          )}
        </section>
      ),
    experience: () => row('experience', 'Experience'),
    projects: () => row('projects', 'Projects'),
    skills: () =>
      m.skills.length > 0 && (
        <section key="skills">
          {Heading('Skills')}
          {m.letters ? (
            <ul className={s.letters}>
              {m.letters.map((l) =>
                l.skills.length ? (
                  cell(l, 7, 11, s.letter)
                ) : (
                  <li key={l.id} className={`${s.cell} ${s.letter} ${s.idle}`} aria-hidden="true">
                    <Stitch w={7} h={11} art={l.art} active={false} strength={0.55} {...shared} />
                  </li>
                )
              )}
            </ul>
          ) : (
            <div className={s.listed} data-snap="">
              <dl className={s.paper}>
                {m.skills.map((g, i) => (
                  <div key={i}>
                    {g.name && <dt dir="auto">{g.name}</dt>}
                    {g.keywords.map((k, n) => <dd key={n} dir="auto">{k}</dd>)}
                  </div>
                ))}
              </dl>
            </div>
          )}
        </section>
      ),
    education: () => row('education', 'Education', paired),
    contact: () =>
      m.contact.length > 0 && (
        <section key="contact" className={paired ? s.half : undefined}>
          {Heading('Contact')}
          <Corner art={m.signature} shared={shared}>
            <div className={s.listed} data-snap="">
              <ul className={`${s.paper} ${s.contact}`}>
                {m.contact.map((c, i) => (
                  <li key={i}>
                    <span dir="auto">{c.kind}</span>
                    <a href={c.url} dir="ltr">{c.text}</a>
                  </li>
                ))}
              </ul>
            </div>
          </Corner>
        </section>
      ),
  }

  const plain =
    `.${s.stitch},.${s.garden},.${s.hint}{display:none!important}` +
    `.${s.late}{visibility:visible!important}` +
    `.${s.cells},.${s.notes},.${s.letters}{display:block!important;width:auto!important}` +
    `.${s.cell}{display:block!important}.${s.idle},.${s.cell}>button{display:none!important}` +
    `.${s.card}{position:static!important;width:auto!important;max-width:none!important;height:auto!important;max-height:none!important;clip-path:none!important;background:#fffaf0;overflow:visible!important;margin:0 0 16px!important;padding:18px 22px!important;pointer-events:auto!important}.${s.card}::before{display:none}`

  return (
    <div
      ref={root}
      dir={m.dir}
      className={`${s.root} ${cardo.variable} ${cabin.variable}`}
      style={{ '--linen': palette.linen, '--red': palette.red, '--indigo': palette.indigo, '--moss': palette.moss, '--gold': palette.gold, '--ink': palette.ink }}
      onPointerOver={onPointerOver}
      onPointerLeave={onPointerLeave}
      onPointerDown={onPointerDown}
      onFocus={onFocus}
      onBlur={onBlur}
      onKeyDown={onKeyDown}
    >
      <style dangerouslySetInnerHTML={{ __html: styles }} />
      <noscript>
        <style dangerouslySetInnerHTML={{ __html: plain }} />
      </noscript>
      <span className={s.probe} data-probe="" aria-hidden="true" />
      <div className={s.sheet} data-snap="sheet">
        <div className={s.frame} aria-hidden="true">
          {['top', 'bottom', 'left', 'right', 'nw', 'ne', 'sw', 'se'].map((k) => <span key={k} className={s[k]} />)}
        </div>
        <main>
          <header>
            <NameBand name={m.name} names={m.names} colours={colours} />
          </header>
          {!m.order.includes('about') && hasCells && <div className={s.about}><div className={s.tagBox} data-snap=""><div className={s.tag}>{hint}</div></div></div>}
          {m.order.map((k, i) => {
            if (paired && k === 'contact') return null
            if (paired && k === 'education')
              return (
                <div key="pair" className={s.pair}>
                  {parts.education()}
                  {parts.contact()}
                </div>
              )
            return parts[k]()
          })}
        </main>
      </div>
    </div>
  )
}

// The corner where a stitcher signs. The initials are worked while the visitor is at the addresses beside them.
function Corner({ art, shared, children }) {
  const [on, setOn] = useState(false)
  return (
    <div className={s.corner} onPointerEnter={() => setOn(true)} onPointerLeave={(e) => e.pointerType === 'mouse' && setOn(false)} onFocus={() => setOn(true)} onBlur={() => setOn(false)}>
      {children}
      <Stitch w={CELL} h={24} art={art} active={on} {...shared} />
    </div>
  )
}
