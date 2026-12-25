import { Fragment, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { host, plainUrl } from '../../lib/format'
import Candle from './Candle'
import { ACROSS, BUNCH, deckle, ORNAMENTS } from './drawings'
import { fontVars } from './fonts'
import { useLight } from './light'
import { dirOf, headline, setMenu, TRACK } from './menu'
import s from './house-menu.module.css'

const HEX = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i
const COLORS = ['cloth', 'card', 'ink', 'gold', 'glow', 'wine']
const CARD = { clipPath: deckle(3) }
const CORE = { clipPath: deckle(0.5) }

const useBrowserLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect
const cx = (...names) => names.filter(Boolean).join(' ')
const outside = (url) => (url.startsWith('mailto:') ? {} : { target: '_blank', rel: 'noreferrer' })

// ---- gold ------------------------------------------------------------------------------

const Rule = ({ className }) => <span className={cx(s.gold, s.rule, className)} data-gold="" aria-hidden="true" />

const Ornament = ({ name }) => (
  <span className={cx(s.gold, s.ornament)} data-gold="" aria-hidden="true" style={{ width: ACROSS[name], maskImage: ORNAMENTS[name], WebkitMaskImage: ORNAMENTS[name] }} />
)

const Tail = () => <span className={cx(s.gold, s.tail)} data-gold="" aria-hidden="true" style={{ maskImage: BUNCH, WebkitMaskImage: BUNCH }} />

const Divide = ({ name }) => (
  <div className={s.divide} data-divide="" aria-hidden="true">
    <Rule />
    <Ornament name={name} />
    <Rule />
  </div>
)

// ---- a line pressed into the card without ink ----------------------------------------------

const Pressed = ({ children, words, className }) =>
  children ? (
    <p className={cx(s.pressed, className)} dir={dirOf(children)}>
      <span className={s.unseen}>{words.offmenu}: </span>
      <span className={s.stamp} data-pressed="" data-text={children}>
        {children}
      </span>
    </p>
  ) : null

// ---- dishes ----------------------------------------------------------------------------

function Dish({ id, dish, open, pinned, onPin, className }) {
  const more = useId()
  const { label, name, place, years, text, garnish = [], url } = dish
  const long = name.length > 44
  const title = long ? <span data-name="">{name}</span> : name
  const says = Boolean(text || garnish.length || url)
  return (
    <li
      className={cx(s.dish, className, says && s.says)}
      data-dish={id}
      data-open={open ? '' : undefined}
      data-pinned={pinned ? '' : undefined}
      dir={dirOf(place || text || name)}
      onClick={says ? (e) => !e.target.closest('a') && !String(window.getSelection()) && onPin(id, e.currentTarget) : undefined}
    >
      {label && <p className={s.label}>{label}</p>}
      <h3 className={cx(s.name, long && s.longName)}>
        {says ? (
          <button type="button" aria-expanded={open} aria-controls={more}>
            {title}
          </button>
        ) : (
          title
        )}
        {says && <span className={s.pin} aria-hidden="true" />}
      </h3>
      {(place || years) && (
        <p className={cx(s.row, !years && s.alone)}>
          {place && <span className={s.place}>{place}</span>}
          {years && <span className={s.dots} aria-hidden="true" />}
          {years && (
            <span className={s.years}>
              <bdi dir="ltr">{years}</bdi>
            </span>
          )}
        </p>
      )}
      {says && (
        <div className={s.more} id={more}>
          <div className={s.inner} data-inner="">
            {text && <p className={s.text}>{text}</p>}
            {garnish.length > 0 && (
              <p className={s.garnish}>
                {garnish.map((g, i) => (
                  <Fragment key={i}>
                    {i > 0 && ' · '}
                    <bdi dir={dirOf(g) || 'ltr'}>{g}</bdi>
                  </Fragment>
                ))}
              </p>
            )}
            {url && (
              <p className={s.visit}>
                <a href={url} {...outside(url)}>
                  {plainUrl(url).length > 34 ? host(url) : plainUrl(url)}
                </a>
              </p>
            )}
          </div>
        </div>
      )}
    </li>
  )
}

// lets a long address break after a slash instead of in the middle of a word
const breakable = (text) =>
  (text.match(/[^/]*\/|[^/]+$/g) || []).map((part, i) => (
    <Fragment key={i}>
      {i > 0 && <wbr />}
      {part}
    </Fragment>
  ))

const Course = ({ title, note, className, children }) => (
  <section className={cx(s.course, className)}>
    <h2 className={s.title}>
      {title}
      {note && note.toLowerCase() !== title.toLowerCase() && (
        <>
          <span className={s.unseen}>: </span>
          <span className={s.note}>{note}</span>
        </>
      )}
    </h2>
    {children}
  </section>
)

const Linked = ({ url, children }) =>
  url ? (
    <a href={url} {...outside(url)}>
      {children}
    </a>
  ) : (
    children
  )

// Dishes that did not get a place of their own, gathered in one centred paragraph.
const Also = ({ title, items }) =>
  items.length > 0 && (
    <div className={s.also}>
      <h3>{title}</h3>
      <p>
        {items.map((it, i) => (
          <Fragment key={i}>
            {i > 0 && <span className={s.sep}> · </span>}
            <span className={it.name.length < 28 ? s.unbroken : undefined}>
              <Linked url={it.url}>
                <bdi className={s.alsoName}>{it.name}</bdi>
              </Linked>
              {it.years && (
                <>
                  {', '}
                  <bdi dir="ltr" className={s.unbroken}>
                    {it.years}
                  </bdi>
                </>
              )}
            </span>
            {it.text && <span className={s.alsoText}>, {it.text.replace(/\.$/, '')}</span>}
          </Fragment>
        ))}
      </p>
    </div>
  )

// ---- the card --------------------------------------------------------------------------

export default function HouseMenu({ resume, settings }) {
  const root = useRef(null)
  const panels = useRef(null)
  const [ready, setReady] = useState(false) // before this, and without scripts, every dish is open
  const [touch, setTouch] = useState(false)
  const [still, setStill] = useState(false)
  const [lit, setLit] = useState(null)
  const [pinned, setPinned] = useState(() => new Set())
  const [read, setRead] = useState(() => new Set()) // touch: dishes the light has reached stay open
  const [shut, setShut] = useState(() => new Set()) // and those the visitor closed stay closed

  const m = useMemo(() => setMenu(resume, settings), [resume, settings])
  const { words } = m
  const count = Object.values(m.panels).filter(Boolean).length
  const size = useMemo(() => headline(m.name, count), [m, count])

  const vars = { '--name-wide': `${size.wide}px`, '--name-tablet': `${size.tablet}px`, '--name-phone': `${size.phone}px`, '--track': dirOf(m.name) === 'rtl' ? '0em' : `${TRACK}em` }
  for (const c of COLORS) {
    const v = settings?.colors?.[c]
    if (typeof v === 'string' && HEX.test(v)) vars[`--${c}`] = v
  }
  const cloth = vars['--cloth'] || '#1c1714'

  useEffect(() => {
    const before = document.body.style.background
    document.body.style.background = cloth
    return () => {
      document.body.style.background = before
    }
  }, [cloth])

  useBrowserLayoutEffect(() => {
    const noPointer = window.matchMedia('(hover: none)')
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)')
    const sync = () => {
      setTouch(noPointer.matches)
      setStill(calm.matches)
    }
    sync()
    setReady(true)
    noPointer.addEventListener('change', sync)
    calm.addEventListener('change', sync)
    return () => {
      noPointer.removeEventListener('change', sync)
      calm.removeEventListener('change', sync)
    }
  }, [])

  const light = useLight(root, {
    ready,
    touch,
    still,
    onLit: setLit,
    onRead: (ids) => setRead((was) => (ids.every((id) => was.has(id)) ? was : new Set([...was, ...ids]))),
  })

  // Keep room under each panel for its longest description, so the card does not change length
  // while the light moves over it. Also notes which descriptions run past their first line.
  useBrowserLayoutEffect(() => {
    const el = panels.current
    if (!ready || !el) return
    let width = 0
    const measure = () => {
      const list = [...el.children]
      root.current.dataset.measuring = ''
      for (const p of list) {
        p.style.minHeight = ''
        p.style.removeProperty('--air')
        p.style.removeProperty('--tail')
      }
      const found = list.map((p) => ({
        height: p.getBoundingClientRect().height,
        inner: [...p.querySelectorAll('[data-inner], [data-name]')].map((n) => [n, n.scrollHeight - n.clientHeight]),
      }))
      const needs = found.map(({ height, inner }) => {
        for (const [n, extra] of inner) n.dataset.long = extra > 6 ? 'yes' : 'no'
        const extras = inner.map(([, extra]) => extra)
        // with a pointer one dish is open at a time; on a touch screen they all end up open
        return Math.ceil(height + (touch ? extras.reduce((a, b) => a + b, 0) : Math.max(0, ...extras)))
      })
      // panels side by side: the shorter ones are set with more air, so they end closer together
      const beside = list.filter((p) => p.offsetTop === list[0].offsetTop)
      const tallest = Math.max(...needs.slice(0, beside.length), list.length === 1 ? Math.floor(el.getBoundingClientRect().height) : 0)
      list.forEach((p, i) => {
        if (!touch) p.style.minHeight = `${needs[i]}px`
        const places = p.querySelectorAll('[data-dish], [data-divide], [data-group]').length * 2
        const spare = i < beside.length ? tallest - needs[i] : 0
        const air = places && spare > 0 ? Math.min(20, spare / places) : 0
        if (air) p.style.setProperty('--air', `${air.toFixed(1)}px`)
        // still a good deal left: a drawing closes the panel
        const left = spare - air * places - 50
        if (left > 110) p.style.setProperty('--tail', `${Math.min(230, Math.floor(left))}px`)
      })
      void el.offsetHeight
      delete root.current.dataset.measuring
    }
    const size = new ResizeObserver(([e]) => {
      if (Math.abs(e.contentRect.width - width) < 1) return
      width = e.contentRect.width
      measure()
    })
    size.observe(el)
    let gone = false
    document.fonts?.ready.then(() => !gone && measure())
    return () => {
      gone = true
      size.disconnect()
    }
  }, [ready, touch, m])

  const isOpen = (id) => !ready || pinned.has(id) || (!shut.has(id) && (lit === id || (touch && read.has(id))))

  const pin = (id, el) => {
    const was = pinned.has(id)
    const flip = (on) => (set) => {
      const next = new Set(set)
      if (on) next.add(id)
      else next.delete(id)
      return next
    }
    setPinned(flip(!was))
    setShut(flip(was))
    if (!was) setLit(id)
    light.current.goTo?.(el)
  }
  // a dish closed by hand opens again the next time the light comes to it
  useEffect(() => {
    if (!touch) setShut((was) => (was.size && !was.has(lit) ? new Set() : was))
  }, [lit, touch])

  const dish = (course, className) => (d, i) => {
    const id = `${course}-${i}`
    return <Dish key={id} id={id} dish={d} open={isOpen(id)} pinned={pinned.has(id)} onPin={pin} className={className} />
  }

  const left = m.panels.left && (
    <div className={cx(s.panel, s.left)} key="left">
      {m.begin.length > 0 && (
        <Course title={words.begin} note={words.beginNote}>
          <ul className={s.dishes}>{m.begin.map(dish('begin'))}</ul>
        </Course>
      )}
      {m.sides.length + m.bare.length + m.alsoSides.length > 0 && (
        <>
          {m.begin.length > 0 && <Divide name="sprig" />}
          <Course title={words.sides} note={words.sidesNote} className={s.sides}>
            {m.sides.map((g, i) => (
              <div key={i} className={s.group} data-group="">
                <h3>{g.name}</h3>
                <ul>
                  {g.keywords.map((k, j) => (
                    <li key={j}>{k}</li>
                  ))}
                </ul>
              </div>
            ))}
            {m.bare.length > 0 && (
              <ul className={cx(s.group, s.bare)}>
                {m.bare.map((k, i) => (
                  <li key={i}>{k}</li>
                ))}
              </ul>
            )}
            <Also title={words.alsoSides} items={m.alsoSides.map((g) => ({ name: g.name, text: g.keywords.join(', ') }))} />
          </Course>
        </>
      )}
      <Tail />
      <Pressed words={words} className={s.atFoot}>
        {m.pressed.left}
      </Pressed>
    </div>
  )

  const centre = m.panels.centre && (
    <div className={cx(s.panel, s.centre)} key="centre">
      {m.mains.length > 0 && (
        <Course title={words.mains} note={words.mainsNote}>
          <ul className={s.dishes}>{m.mains.map(dish('mains', s.main))}</ul>
          <Also title={words.also} items={m.alsoMains} />
        </Course>
      )}
      {m.season && (
        <>
          {m.mains.length > 0 && <Divide name="fork" />}
          <section className={s.season}>
            <h2>{words.season}</h2>
            <p dir={dirOf(m.season)}>{m.season}</p>
          </section>
        </>
      )}
      <Tail />
      <Pressed words={words} className={s.atFoot}>
        {m.pressed.centre}
      </Pressed>
    </div>
  )

  const right = m.panels.right && (
    <div className={cx(s.panel, s.right)} key="right">
      {m.specials.length > 0 && (
        <div className={s.box}>
          <div className={s.boxHead} aria-hidden="true">
            <Rule />
            <Ornament name="star" />
            <Rule />
          </div>
          <Rule className={s.boxStart} />
          <Rule className={s.boxEnd} />
          <Rule className={s.boxFoot} />
          <Course title={words.specials} note={words.specialsNote}>
            <ul className={cx(s.dishes, s.specials)}>{m.specials.map(dish('specials'))}</ul>
            <Also title={words.also} items={m.alsoSpecials} />
          </Course>
        </div>
      )}
      {m.cellar.length > 0 && (
        <div className={cx(s.cellar, !m.finish.length && s.whole)}>
          {m.specials.length > 0 && <Divide name="glass" />}
          <Course title={words.cellar} note={words.cellarNote}>
            <ul className={s.wines}>
              {m.cellar.map((e, i) => (
                <li key={i} dir={dirOf(e.name)}>
                  {e.year && <span className={s.vintage}>{e.year}</span>}
                  <div>
                    <h3>
                      <Linked url={e.url}>{e.name}</Linked>
                    </h3>
                    {e.place && <p className={s.place}>{e.place}</p>}
                    {e.text && <p className={s.laid} dir={dirOf(e.text)}>{e.text}</p>}
                  </div>
                </li>
              ))}
            </ul>
          </Course>
        </div>
      )}
      {m.finish.length > 0 && (
        <div className={cx(s.finish, !m.cellar.length && s.whole)}>
          {m.specials.length + m.cellar.length > 0 && <Divide name="cherries" />}
          <Course title={words.finish} note={words.finishNote}>
            <ul className={s.sweets}>
              {m.finish.map((l, i) => (
                <li key={i}>
                  <a href={l.url} {...outside(l.url)}>
                    <span className={s.sweet}>{l.name}</span> <span className={s.dots} aria-hidden="true" />
                    <span className={s.where}>
                      <bdi dir="ltr">{breakable(l.text)}</bdi>
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          </Course>
        </div>
      )}
      <Tail />
      <Pressed words={words} className={s.atFoot}>
        {m.pressed.right}
      </Pressed>
    </div>
  )

  return (
    <div
      ref={root}
      className={cx(fontVars, s.root)}
      style={vars}
      dir={dirOf(m.name)}
      data-ready={ready ? '' : undefined}
      data-panels={count}
      data-sides={!m.panels.left ? 'no-left' : !m.panels.right ? 'no-right' : undefined}
    >
      <div className={s.table}>
        <Candle className={s.candle} />
        <main className={s.card} data-card="">
          <span className={s.onCloth} aria-hidden="true" />
          <div className={s.paper} aria-hidden="true">
            <span className={s.shadow} />
            <span className={s.core} style={CORE} />
            <span className={s.sheet} style={CARD}>
              <span className={s.folds}>
                {Array.from({ length: count }, (_, i) => (
                  <i key={i} />
                ))}
              </span>
              <span className={s.warm} />
              <span className={s.glow} />
              <span className={s.band} data-band="" />
            </span>
          </div>

          <header className={s.head}>
            <h1 className={cx(s.house, !size.plain && s.other)}>{m.name}</h1>
            {m.sentence && (
              <p className={s.sentence} dir={dirOf(m.sentence)}>
                {m.sentence}
              </p>
            )}
            {m.title.length > 0 && (
              <p className={s.trade}>
                {m.title.map((t, i) => (
                  <Fragment key={i}>
                    {i > 0 && <span className={s.sep}> · </span>}
                    <span>{t}</span>
                  </Fragment>
                ))}
              </p>
            )}
            <Pressed words={words} className={s.headStart}>
              {m.pressed.headStart}
            </Pressed>
            <Pressed words={words} className={s.headEnd}>
              {m.pressed.headEnd}
            </Pressed>
          </header>

          {count > 0 && (
            <>
              <Divide name="star" />
              <div className={s.panels} ref={panels}>
                {left}
                {centre}
                {right}
              </div>
            </>
          )}

          {m.hasPressed && (
            <footer className={cx(s.foot, !m.pressed.headEnd && !m.pressed.headStart && !m.pressed.foot.length && s.onlyHint)}>
              <Rule />
              {/* the two beside the name move here when the card is too narrow to hold them */}
              <div className={s.stamps}>
                {[m.pressed.headEnd, m.pressed.headStart, ...m.pressed.foot].map((line, i) => (
                  <Pressed key={i} words={words} className={i < 2 && s.elsewhere}>
                    {line}
                  </Pressed>
                ))}
              </div>
              <p className={s.hint} dir={dirOf(words.hint)}>{words.hint}</p>
            </footer>
          )}
        </main>
      </div>
      <span className={s.dusk} aria-hidden="true" />
    </div>
  )
}
