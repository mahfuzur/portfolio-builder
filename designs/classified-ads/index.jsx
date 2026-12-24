import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { place } from '../../lib/format'
import Ad from './Ad'
import { Cross, Hand, Star } from './Dingbats'
import { fonts } from './fonts'
import { fill, length, makeUp, shorten } from './model'
import { columnsFor, deal, guess, setName } from './plan'
import s from './classified.module.css'

const useBrowserLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect

// Runs while the page is still being read. It marks the page as one that scripts will set in columns; if
// they have not done so after six seconds the mark goes, and every ad stands in its long version.
const MARK = `(function(r){r.setAttribute('data-live','');setTimeout(function(){if(!r.hasAttribute('data-ready'))r.removeAttribute('data-live')},6000)})(document.currentScript.parentElement)`

const LINES = 3 // the most a closed ad may take

// Rings live in the address as #ringed=4173,2210
const readRings = () => {
  const m = window.location.hash.match(/ringed=([\d,]*)/)
  return m && m[1].split(',').filter(Boolean)
}
const writeRings = (ids) => window.history.replaceState(window.history.state, '', `#ringed=${ids.join(',')}`)

export default function ClassifiedAds({ resume, settings }) {
  const page = useMemo(() => makeUp(resume, settings), [resume, settings])
  const { basics, words, categories, ads } = page
  const [ready, setReady] = useState(false)
  const [geom, setGeom] = useState(null) // the room there is: { width, cols }
  const [sizes, setSizes] = useState(null) // what every closed ad measures in a column of that width
  const [open, setOpen] = useState({})
  const [rings, setRings] = useState([])
  const [kind, setKind] = useState('')
  const [query, setQuery] = useState('')
  const [hide, setHide] = useState(false)
  const [current, setCurrent] = useState({})
  const [note, setNote] = useState('')
  const [name, setName_] = useState(() => setName(basics.name, guess))
  const root = useRef(null)
  const sheet = useRef(null)
  const strip = useRef(null)
  const display = useRef(null)
  const hold = useRef(null) // an ad to keep where it is in the window while the strip above it grows
  const touched = useRef(false) // whether the visitor has ringed or rubbed out anything
  const room = useRef(null)
  const helpId = useId()

  /* ---- setting the sheet ---- */

  useBrowserLayoutEffect(() => {
    const el = root.current
    el.setAttribute('data-live', '')
    const look = () => {
      // the room inside the edges of the page: the sheet itself is narrower when the display ad stands beside it
      const st = getComputedStyle(el)
      const width = el.clientWidth - parseFloat(st.paddingLeft) - parseFloat(st.paddingRight)
      const rem = parseFloat(getComputedStyle(document.documentElement).fontSize)
      const touch = window.matchMedia('(pointer: coarse)').matches
      return { width, cols: columnsFor(width, rem, touch, ads.length, page.jobs) }
    }
    const letters = () => {
      const st = getComputedStyle(display.current)
      const ctx = document.createElement('canvas').getContext('2d')
      ctx.font = `${st.fontWeight} 100px ${st.fontFamily}`
      setName_(setName(basics.name, (t) => ctx.measureText(t.toUpperCase()).width / 100))
    }
    const set = () => {
      letters()
      room.current = look()
      setSizes(null)
      setGeom(room.current)
      setReady(true)
    }
    let gone = false
    let started = false
    const start = () => {
      if (gone || started) return
      started = true
      setRings((readRings() || page.ringed).filter((id) => ads.some((a) => a.id === id)))
      set()
    }
    // the ads are cut to measure, so wait for their typeface, but not for long
    const late = setTimeout(start, 1500)
    document.fonts.ready.then(start)

    const again = () => started && !gone && set()
    const ro = new ResizeObserver(() => {
      if (!started || gone) return
      const next = look()
      if (room.current.width === next.width && room.current.cols === next.cols) return
      room.current = next
      flushSync(() => {
        setSizes(null)
        setGeom(next)
      })
    })
    ro.observe(el)
    const onHash = () => {
      const ids = readRings()
      if (ids) setRings(ids.filter((id) => ads.some((a) => a.id === id)))
    }
    document.fonts.addEventListener('loadingdone', again)
    window.addEventListener('hashchange', onHash)
    return () => {
      gone = true
      clearTimeout(late)
      ro.disconnect()
      document.fonts.removeEventListener('loadingdone', again)
      window.removeEventListener('hashchange', onHash)
    }
  }, [page, ads, basics.name])

  // Everything stands closed in one column of the right width. Cut each ad to three lines and take its height.
  useBrowserLayoutEffect(() => {
    if (!ready || !geom || sizes) return
    const el = sheet.current
    const cut = {}
    for (const ad of ads) {
      if (ad.items?.length) continue
      const copy = el.querySelector(`[data-ad="${ad.id}"] [data-copy]`)
      const line = parseFloat(getComputedStyle(copy).lineHeight)
      const slots = [copy.querySelector('h3 > span'), copy.querySelector('[data-facts]'), copy.querySelector('[data-text]')]
      const tooTall = () => copy.getBoundingClientRect().height > line * (LINES + 0.5)
      if (!tooTall()) continue
      const print = (n) => shorten(ad, n).forEach((t, i) => slots[i] && (slots[i].textContent = t))
      let lo = 1
      let hi = length(ad) - 1
      while (lo < hi) {
        const mid = Math.ceil((lo + hi) / 2)
        print(mid)
        if (tooTall()) hi = mid - 1
        else lo = mid
      }
      print(lo)
      cut[ad.id] = lo
    }
    const h = {}
    for (const ad of ads) h[ad.id] = el.querySelector(`[data-ad="${ad.id}"]`).getBoundingClientRect().height
    const tall = (node) => (node ? node.getBoundingClientRect().height + parseFloat(getComputedStyle(node).marginBottom) : 0)
    const bar = tall(el.querySelector('[data-bar]'))
    const cont = tall(el.querySelector('[data-cont]'))
    root.current.setAttribute('data-ready', '')
    setSizes({ cut, h, bar, cont })
  }, [ready, geom, sizes, ads])

  /* ---- filtering ---- */

  const q = query.trim().toLowerCase()
  const filtering = Boolean(kind || q)
  const matches = useMemo(() => new Set(ads.filter((a) => (!kind || a.cat === kind) && (!q || a.find.includes(q))).map((a) => a.id)), [ads, kind, q])
  const closedUp = hide && filtering
  const shown = useMemo(() => (closedUp ? ads.filter((a) => matches.has(a.id)) : ads), [ads, closedUp, matches])

  const columns = useMemo(
    () =>
      sizes && geom
        ? deal(
            shown.map((ad) => ({ ad, h: sizes.h[ad.id] })),
            geom.cols,
            sizes.bar,
            sizes.cont,
          )
        : null,
    [shown, sizes, geom],
  )
  // With very little to print the ads take the first column and the display ad stands beside them, as tall as they are.
  const beside = useMemo(() => {
    if (!sizes || !geom || geom.cols < 3 || page.jobs > 2) return false
    const all = ads.reduce((sum, a) => sum + sizes.h[a.id], 0) + categories.length * sizes.bar
    return all < 560
  }, [sizes, geom, page.jobs, ads, categories.length])
  const laid =
    beside && columns
      ? deal(
          shown.map((ad) => ({ ad, h: sizes.h[ad.id] })),
          1,
          sizes.bar,
          sizes.cont,
        )
      : columns

  /* ---- ringing ---- */

  const ring = useCallback((ad, el) => {
    const node = el || root.current.querySelector(`[data-ad="${ad.id}"]`)
    if (node) hold.current = { id: ad.id, y: node.getBoundingClientRect().top }
    setRings((r) => (r.includes(ad.id) ? r.filter((x) => x !== ad.id) : [...r, ad.id]))
    setNote('')
    touched.current = true
  }, [])
  useBrowserLayoutEffect(() => {
    if (touched.current) writeRings(rings)
    const h = hold.current
    hold.current = null
    const node = h && root.current.querySelector(`[data-ad="${h.id}"]`)
    if (!node) return
    const moved = node.getBoundingClientRect().top - h.y
    if (Math.abs(moved) > 0.5) window.scrollBy({ top: moved, behavior: 'instant' })
  }, [rings])

  const copyAddress = async () => {
    writeRings(rings)
    try {
      await navigator.clipboard.writeText(window.location.href)
      setNote(words.copied)
    } catch {
      setNote(words.uncopied)
    }
  }

  const rub = (ids) => {
    touched.current = true
    setNote('')
    setRings((r) => r.filter((x) => !ids.includes(x)))
    strip.current.focus({ preventScroll: true })
  }

  const visit = (ad) => {
    flushSync(() => {
      if (!matches.has(ad.id)) setHide(false)
      setCurrent((c) => ({ ...c, [ad.cat]: ad.id }))
    })
    const node = root.current.querySelector(`[data-ad="${ad.id}"]`)
    node?.scrollIntoView({ block: 'center', behavior: 'instant' })
    node?.querySelector('[tabindex="0"]')?.focus({ preventScroll: true })
  }

  /* ---- keyboard: each category is one stop ---- */

  const stopOf = (cat) => {
    const list = shown.filter((a) => a.cat === cat)
    const kept = list.find((a) => a.id === current[cat])
    return (kept || list.find((a) => matches.has(a.id)) || list[0])?.id
  }

  const onKey = (e, ad) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return
    const li = e.currentTarget
    const ctl = e.target.closest('[data-ctl]')
    if (!ctl) return
    if ((e.key === 'Enter' || e.key === ' ') && ctl.getAttribute('role') === 'button') {
      e.preventDefault()
      if (ctl.dataset.ctl === 'rest') {
        li.querySelector('[data-ctl="open"]').focus()
        setOpen((o) => ({ ...o, [ad.id]: 2 }))
      } else setOpen((o) => ({ ...o, [ad.id]: o[ad.id] ? 0 : 1 }))
      return
    }
    if (e.key === 'r' || e.key === 'R') {
      e.preventDefault()
      ring(ad, li)
      return
    }
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      const all = [...li.querySelectorAll('[data-ctl]')]
      e.preventDefault()
      all[(all.indexOf(ctl) + (e.key === 'ArrowRight' ? 1 : -1) + all.length) % all.length].focus()
      return
    }
    // with a filter on, step over the ads it dimmed
    const same = shown.filter((a) => a.cat === ad.cat)
    const lit = same.filter((a) => matches.has(a.id) || a.id === ad.id)
    const list = lit.length > 1 || matches.has(ad.id) ? lit : same
    const at = list.indexOf(ad)
    const to = { ArrowDown: at + 1, ArrowUp: at - 1, Home: 0, End: list.length - 1 }[e.key]
    if (to === undefined) return
    e.preventDefault()
    const next = list[Math.max(0, Math.min(list.length - 1, to))]
    flushSync(() => setCurrent((c) => ({ ...c, [ad.cat]: next.id })))
    root.current.querySelector(`[data-ad="${next.id}"] [tabindex="0"]`)?.focus()
  }

  // the page behind the sheet is the same paper
  useEffect(() => {
    const before = document.body.style.background
    document.body.style.background = page.colors.sheet
    return () => {
      document.body.style.background = before
    }
  }, [page.colors.sheet])

  /* ---- drawing ---- */

  const mode = laid ? 'live' : ready ? 'measure' : 'plain'
  const drawAd = (ad) => (
    <Ad
      key={ad.id}
      ad={ad}
      mode={mode}
      cut={sizes?.cut[ad.id]}
      open={mode === 'live' ? open[ad.id] || 0 : 0}
      ringed={rings.includes(ad.id)}
      dim={mode === 'live' && filtering && !matches.has(ad.id)}
      current={mode === 'live' && stopOf(ad.cat) === ad.id}
      q={mode === 'live' ? q : ''}
      words={words}
      describedBy={helpId}
      onOpen={(a, n) => {
        setOpen((o) => ({ ...o, [a.id]: n }))
        setCurrent((c) => ({ ...c, [a.cat]: a.id }))
      }}
      onRing={(a) => {
        ring(a)
        setCurrent((c) => ({ ...c, [a.cat]: a.id }))
      }}
      onKey={onKey}
    />
  )
  const title = (cat) => categories.find((c) => c.key === cat).title
  const faded = (cat) => filtering && !ads.some((a) => a.cat === cat && matches.has(a.id))

  const total = ads.length
  const breaks = { wide: name.wide.at, narrow: name.narrow.at, tall: name.tall.at }
  const where = place(basics.location)
  const tally = filtering ? fill(words.matches, { n: matches.size, all: total }) : fill(words.ads, { n: total })
  const vars = Object.fromEntries(Object.entries(page.colors).map(([k, v]) => [`--${k}`, v]))
  const cols = laid ? (beside ? 3 : geom.cols) : geom?.cols

  return (
    <div
      ref={root}
      className={`${s.root} ${fonts}`}
      dir={page.dir}
      style={{ ...vars, '--cols': cols }}
      data-beside={beside || undefined}
      suppressHydrationWarning
    >
      <script dangerouslySetInnerHTML={{ __html: MARK }} />
      <header className={s.head}>
        <p className={s.title}>{words.page}</p>
        {total > 0 && (
          <p className={s.hint} dir="auto">
            {ads.some((a) => a.more) ? words.hint : words.hintRing}
          </p>
        )}
        {where && (
          <p className={s.folio} dir="auto">
            {where}
          </p>
        )}
      </header>

      {total > 2 && (
        <div className={s.tools} role="search">
          {categories.length > 1 && (
            <div
              className={s.kinds}
              role="group"
              aria-label="Categories"
              style={{ '--n': categories.length + 1, '--phone': categories.length === 3 ? 2 : Math.min(3, categories.length + 1) }}
            >
              {[{ key: '', title: words.all, ads }, ...categories].map((c) => (
                <button key={c.key} type="button" aria-pressed={kind === c.key} onClick={() => setKind(c.key === kind ? '' : c.key)}>
                  {c.title} <span>{c.ads.length}</span>
                </button>
              ))}
            </div>
          )}
          <div className={s.find}>
            <input
              type="search"
              value={query}
              aria-label={words.field}
              placeholder={words.field}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => e.key === 'Escape' && setQuery('')}
              autoComplete="off"
              spellCheck={false}
            />
            <button type="button" role="switch" aria-checked={hide} className={s.switch} onClick={() => setHide(!hide)}>
              <i aria-hidden="true">{hide && <Cross />}</i>
              {words.hide}
            </button>
            <p className={s.tally} role="status" dir="auto">
              {tally}
            </p>
          </div>
        </div>
      )}

      <section className={s.display} aria-label={basics.name}>
        <div className={s.inner}>
          {basics.label && (
            <p className={s.label}>
              <Star />
              <span dir="auto">{basics.label}</span>
              <Star />
            </p>
          )}
          <div className={s.fit}>
            <h1
              ref={display}
              className={s.name}
              dir="auto"
              data-tall={/[^\u0000-\u024f\u2010-\u2027]/.test(basics.name) || undefined}
              style={{ '--wide': name.wide.ems, '--narrow': name.narrow.ems, '--tall': name.tall.ems }}
            >
              {name.all.map((p, i) => (
                <span key={i}>
                  {Object.keys(breaks).map((k) => breaks[k].includes(i) && <br key={k} data-at={k} />)}
                  {p}
                </span>
              ))}
            </h1>
          </div>
          {page.line && (
            <p className={s.line} dir="auto" data-size={page.line.length > 230 ? 's' : page.line.length > 110 ? 'm' : 'l'}>
              {page.line}
            </p>
          )}
        </div>
      </section>

      {total > 0 && (
        <section className={s.strip} aria-label={words.shortlist} ref={strip} tabIndex={-1}>
          <h2>{words.shortlist}</h2>
          {rings.length ? (
            <ul>
              {rings.map((id) => {
                const ad = ads.find((a) => a.id === id)
                return (
                  <li key={id}>
                    <button type="button" className={s.go} onClick={() => visit(ad)}>
                      <b dir="auto">{ad.title}</b>
                      {ad.of && `, ${ad.of}`} <span>{`${words.box} ${id}`}</span>
                    </button>
                    <button
                      type="button"
                      className={s.rub}
                      aria-label={`Rub out the ring round ${ad.title}${ad.of && `, ${ad.of}`}, ${words.box} ${id}`}
                      onClick={() => rub([id])}
                    >
                      <Cross />
                    </button>
                  </li>
                )
              })}
            </ul>
          ) : (
            <p>{words.empty}</p>
          )}
          <div className={s.does}>
            <button type="button" onClick={copyAddress} disabled={!rings.length}>
              {note || words.copy}
            </button>
            <button type="button" onClick={() => rub(rings)} disabled={!rings.length}>
              {words.clear}
            </button>
          </div>
          <p className={s.sr} role="status">
            {note}
          </p>
        </section>
      )}

      <p id={helpId} className={s.help}>
        <b>Keys</b> ↑ ↓ next ad. Enter opens it. R rings it. ← → its margin and box number.
      </p>

      <div className={s.sheet} ref={sheet} data-mode={mode}>
        {laid ? (
          laid.map((col, i) => (
            <div className={s.column} key={i} style={{ '--pad': `${(col.pad / 2).toFixed(2)}px` }}>
              {col.parts.map((part) => (
                <section
                  key={part.cat}
                  className={faded(part.cat) ? s.faded : undefined}
                  aria-label={part.cont ? `${title(part.cat)}, ${words.cont}` : undefined}
                >
                  {part.cont ? (
                    <p className={`${s.bar} ${s.cont}`}>
                      {title(part.cat)} <span>{words.cont}</span>
                    </p>
                  ) : (
                    <h2 className={s.bar}>{title(part.cat)}</h2>
                  )}
                  <ul>{part.ads.map(drawAd)}</ul>
                </section>
              ))}
              {(beside || col.blank > 0) && (
                <div className={s.blank} style={{ height: beside ? undefined : col.blank }} aria-hidden="true">
                  <Star />
                  <Star />
                  <Star />
                </div>
              )}
              <Replies links={page.links} words={words} copy={i < laid.length - 1} />
            </div>
          ))
        ) : (
          <div className={s.column}>
            {categories.map((c) => (
              <section key={c.key}>
                <h2 className={s.bar} data-bar="">
                  {c.title}
                </h2>
                <ul>{c.ads.map(drawAd)}</ul>
              </section>
            ))}
            {mode === 'measure' && (
              <p className={`${s.bar} ${s.cont}`} data-cont="">
                x
              </p>
            )}
            <Replies links={page.links} words={words} />
          </div>
        )}
        {laid && !laid.length && <p className={s.none}>{tally}</p>}
      </div>
    </div>
  )
}

// The notice at the foot of every column. It says the same each time, so only the last one is read out
// and reached with the keyboard.
function Replies({ links, words, copy }) {
  if (!links.length) return null
  const Tag = copy ? 'div' : 'address'
  return (
    <Tag className={s.replies} aria-hidden={copy || undefined}>
      <p>
        <Hand />
        {words.replies}
      </p>
      <ul>
        {links.map(([k, text, href], i) => (
          <li key={i}>
            <a href={href} tabIndex={copy ? -1 : undefined}>
              {k && <span>{k}</span>} <b dir="ltr">{text}</b>
            </a>
          </li>
        ))}
      </ul>
    </Tag>
  )
}
