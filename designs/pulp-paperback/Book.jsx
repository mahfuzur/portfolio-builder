import { memo, useCallback, useEffect, useImperativeHandle, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Block, BookContext } from './Blocks'
import { BackCover, Cover, Inside } from './Cover'
import { TYPE_NOTE } from './model'
import { anchorOf, pageOf, paginate } from './paginate'
import { STRIPS, castOn, pose, run, settle } from './turning'
import b from './book.module.css'
import blocks from './blocks.module.css'

const SINGLE = '(max-width: 699px)'
const READER = 'Turn a page by its edge, or with the arrow keys. Fold down a top corner to keep your place. The fold stays, and leaves a notch on the edge of the book that will take you back.'
const READER_ONE = 'Tap the right half of a page to go on and the left half to go back. Fold a top corner to keep your place.'
const READER_ONE_RTL = 'Tap the left half of a page to go on and the right half to go back. Fold a top corner to keep your place.'
const RIFFLED = 6

const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

// Which faces there are and where they lie. A face is the cover, a page, or an inside of the cover.
// Side by side, view k has face 2k-1 on the read side and face 2k on the unread one.
// One at a time, view k is the cover, page k or the back cover.
function bindFaces(count, single) {
  if (single) {
    const last = count + 1
    const face = (v) => (v < 0 || v > last ? null : v === 0 ? { k: 'cover' } : v === last ? { k: 'back' } : { k: 'page', n: v })
    return {
      last,
      back: () => null,
      fore: face,
      viewOf: (n) => n,
      turned: (n, view) => n < view,
      reverse: (v) => (v === 0 ? { k: 'inside' } : { k: 'bare' }),
      visible: (v) => [v],
    }
  }
  const even = count + (count % 2)
  const faces = [{ k: 'cover' }, { k: 'inside' }, ...Array.from({ length: even }, (_, i) => ({ k: 'page', n: i + 1 })), { k: 'insideBack' }, { k: 'back' }]
  const last = faces.length / 2
  return {
    last,
    back: (v) => faces[2 * v - 1] || null,
    fore: (v) => faces[2 * v] || null,
    viewOf: (n) => Math.floor(n / 2) + 1,
    turned: (n, view) => Math.floor((n + 1) / 2) < view,
    reverse: (v) => faces[2 * v + 1] || null,
    visible: (v) => [2 * v - 2, 2 * v - 1],
  }
}

const Page = memo(function Page({ n, page, section, title, single, fold, pageNumber }) {
  const recto = n % 2 === 1
  const opens = page?.items[0]?.from === 0 && page.items[0].b.key.endsWith(':0')
  const side = single || recto ? 'fore' : 'back'
  return (
    <div className={b.page} data-side={side} data-fold={fold || undefined}>
      <div className={b.sheet}>
        {page && (recto ? !opens : page.section !== 'contents' || !opens) && (
          <p className={b.running}>
            <span>{recto ? section?.name : title}</span>
          </p>
        )}
        <div className={`${b.text} ${blocks.text}`}>
          {page?.items.map((it) =>
            it.from === 0 && it.to === it.of ? (
              <Block key={it.b.key} b={it.b} pageOf={pageNumber} />
            ) : (
              <div key={it.b.key} className={b.run} style={{ height: `calc(var(--lh) * ${it.to - it.from})` }}>
                <div style={{ marginTop: `calc(var(--lh) * ${-it.from})` }}>
                  <Block b={it.b} pageOf={pageNumber} />
                </div>
              </div>
            )
          )}
        </div>
        {page && <p className={b.folio}>{n}</p>}
      </div>
      <i className={b.flap} />
    </div>
  )
})

export default function Book({ book, large, onLarge, focus, api, onReady }) {
  const root = useRef(null)
  const ruler = useRef(null)
  const readerOne = book.rtl ? READER_ONE_RTL : READER_ONE
  const bookRef = useRef(null)
  const leafRefs = useRef([])
  const [layout, setLayout] = useState(null)
  // from and to are views; while leaves are in the air they differ from what lies on the table
  const [turn, setTurn] = useState({ to: 0, leaves: [], id: 0 })
  const [marks, setMarks] = useState([])
  const [tease, setTease] = useState(null)
  const drag = useRef(null)
  const dragged = useRef(false)
  const state = useRef({})

  // ---- setting the type: measure every block, then cut the pages
  const compose = useCallback(() => {
    const el = ruler.current
    if (!el) return
    const single = window.matchMedia(SINGLE).matches
    const probe = el.firstElementChild
    const line = parseFloat(getComputedStyle(probe).lineHeight)
    const height = probe.getBoundingClientRect().height
    if (!height || !line) return
    const heights = new Map()
    el.querySelectorAll('[data-key]').forEach((x) => heights.set(x.dataset.key, x.getBoundingClientRect().height))
    const hint = { t: 'hint', key: 'contents:hint', text: readerOne }
    const sections = single && book.sections[0]?.id === 'contents' ? [{ ...book.sections[0], blocks: [...book.sections[0].blocks, hint] }, ...book.sections.slice(1)] : book.sections
    let made = paginate(sections, heights, { height, line })
    // an empty last page is given the note on the type
    if (!single && made.pages.length % 2) made = paginate([...sections, TYPE_NOTE], heights, { height, line })
    const now = { ...made, single, faces: bindFaces(made.pages.length, single), key: `${single}|${height}|${line}|${made.pages.map((p) => p.items.length).join()}` }
    const { layout: was, view: v } = state.current
    if (was?.key === now.key && was.book === book) return
    now.book = book
    state.current.layout = now
    setLayout(now)
    if (!was) return
    // the reader keeps their place when the type or the window changes
    let to = 0
    if (v === was.faces.last) to = now.faces.last
    else if (v > 0) {
      const seen = was.faces.visible(v).map((n) => was.pages[n - 1]).find(Boolean)
      to = now.faces.viewOf(Math.max(1, seen ? pageOf(now.pages, anchorOf(seen)) : 1))
    }
    state.current.view = to
    setTurn((t) => ({ to, leaves: [], id: t.id + 1 }))
  }, [book, readerOne])

  useLayoutEffect(() => {
    compose()
    let live = true
    document.fonts?.ready.then(() => live && compose())
    const watch = new ResizeObserver(() => compose())
    watch.observe(ruler.current.firstElementChild)
    return () => {
      live = false
      watch.disconnect()
    }
  }, [compose, large])

  useEffect(() => {
    if (layout) onReady()
  }, [layout, onReady])

  // ---- the folded corners, kept in this browser
  useEffect(() => {
    try {
      const kept = JSON.parse(localStorage.getItem(book.storeKey) || '[]')
      if (Array.isArray(kept)) setMarks(kept.filter((m) => typeof m?.b === 'string' && typeof m.f === 'number').slice(0, 200))
    } catch {
      // private windows and old data: start with a clean book
    }
  }, [book])

  const keep = (next) => {
    setMarks(next)
    try {
      localStorage.setItem(book.storeKey, JSON.stringify(next))
    } catch {
      // the folds last as long as the page is open
    }
  }

  const folds = useMemo(() => {
    const at = new Map()
    if (layout) marks.forEach((m) => { const n = pageOf(layout.pages, m); if (n) at.set(n, [...(at.get(n) || []), m]) })
    return at
  }, [layout, marks])

  const partner = (n) => (n % 2 ? n + 1 : n - 1)
  const foldOf = (n) => (folds.has(n) ? 'down' : !layout.single && folds.has(partner(n)) ? 'cut' : tease === n ? 'tease' : '')
  const toggleFold = (n) => {
    // a leaf has one top corner: folded from either side, it is folded
    const held = [n, layout.single ? 0 : partner(n)].find((x) => folds.has(x))
    setTease(null)
    if (held) keep(marks.filter((m) => !folds.get(held).includes(m)))
    else {
      const a = anchorOf(layout.pages[n - 1])
      if (a) keep([...marks, a])
    }
  }

  // ---- turning
  const view = turn.to
  useLayoutEffect(() => {
    state.current = { view, layout }
  })

  const go = useCallback((to, { still } = {}) => {
    const { view: from, layout: now } = state.current
    if (!now) return
    const f = now.faces
    to = Math.max(0, Math.min(f.last, to))
    if (to === from) return
    drag.current = null
    state.current.view = to
    if (still || calm()) return setTurn((t) => ({ to, leaves: [], id: t.id + 1 }))
    const forward = to > from
    const [low, high] = forward ? [from, to] : [to, from]
    const steps = high - low === 1 ? 1 : RIFFLED
    const at = Array.from({ length: steps + 1 }, (_, i) => Math.round(low + ((high - low) * i) / steps))
    // the first and last leaves are the real ones, covers included
    if (steps > 1) {
      at[1] = low + 1
      at[steps - 1] = high - 1
    }
    let leaves = Array.from({ length: steps }, (_, i) => {
      const front = f.fore(at[i])
      const back = now.single ? f.reverse(at[i]) : f.back(at[i + 1])
      return { front, back, hard: front?.k === 'cover' || front?.k === 'insideBack' || back?.k === 'back' }
    }).filter((l) => l.front && l.back)
    if (!forward) leaves = leaves.reverse()
    setTurn((t) => ({ to, from, leaves, forward, id: t.id + 1 }))
  }, [])

  const land = useCallback(() => {
    castOn(bookRef.current, 0)
    setTurn((t) => ({ to: t.to, leaves: [], id: t.id }))
  }, [])

  useLayoutEffect(() => {
    if (!turn.leaves.length || turn.held) return
    const leaves = turn.leaves.map((l, i) => ({ el: leafRefs.current[i], hard: l.hard })).filter((l) => l.el)
    return run({ leaves, book: bookRef.current, forward: turn.forward, rtl: book.rtl, onDone: land })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [turn.id])

  const showSection = useCallback((id, options) => {
    const { layout: now } = state.current
    if (!now) return false
    if (id === 'back') return go(now.faces.last, options), true
    if (!now.starts[id]) return false
    go(now.faces.viewOf(now.starts[id]), options)
    return true
  }, [go])

  // a link in the document has the keyboard: open the book where that link is printed
  const showTwin = useCallback((key) => {
    const { layout: now, view: at } = state.current
    if (!now) return
    if (key.startsWith('back:')) return go(now.faces.last)
    const n = pageOf(now.pages, { b: key, f: 0 })
    if (n && now.faces.viewOf(n) !== at) go(now.faces.viewOf(n))
  }, [go])
  useImperativeHandle(api, () => ({ showSection, showTwin }), [showSection, showTwin])

  useEffect(() => {
    const onKey = (e) => {
      if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return
      const at = state.current.view
      const ahead = book.rtl ? 'ArrowLeft' : 'ArrowRight'
      const behind = book.rtl ? 'ArrowRight' : 'ArrowLeft'
      const to = { [ahead]: at + 1, PageDown: at + 1, [behind]: at - 1, PageUp: at - 1, Home: 0, End: Infinity, Escape: 0 }[e.key]
      if (to === undefined) return
      e.preventDefault()
      go(to)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [go, book.rtl])

  // ---- a leaf held by the hand
  const settling = useRef(null)
  useEffect(() => () => settling.current?.(), [])

  const onPointerDown = (e) => {
    dragged.current = false
    if (e.button || !e.isPrimary || !layout || e.target.closest('[data-still]')) return
    const mouse = e.pointerType === 'mouse'
    if (mouse && !e.target.closest('[data-pull]')) return
    const start = { x: e.clientX, y: e.clientY, id: e.pointerId, q: null, last: e.clientX, at: e.timeStamp, speed: 0 }
    const wide = bookRef.current.getBoundingClientRect().width / (layout.single ? 1 : 2)
    const sign = book.rtl ? -1 : 1
    const move = (ev) => {
      if (ev.pointerId !== start.id) return
      const dx = (ev.clientX - start.x) * sign
      if (start.q === null) {
        if (Math.abs(dx) < 9 || Math.abs(dx) < Math.abs(ev.clientY - start.y)) return
        const forward = dx < 0
        const from = state.current.view
        const to = from + (forward ? 1 : -1)
        dragged.current = true
        if (to < 0 || to > layout.faces.last || calm()) {
          if (calm()) go(to)
          return stop()
        }
        const low = Math.min(from, to)
        const front = layout.faces.fore(low)
        const back = layout.single ? layout.faces.reverse(low) : layout.faces.back(low + 1)
        start.forward = forward
        start.from = from
        start.to = to
        start.q = forward ? 0 : 1
        state.current.view = to
        const leaf = { front, back, hard: front.k === 'cover' || front.k === 'insideBack' }
        setTurn((t) => ({ to, from, leaves: [leaf], forward, held: true, id: t.id + 1 }))
      }
      const along = Math.min(1, Math.max(0, Math.abs(dx) / (wide * 1.7)))
      start.speed = ((ev.clientX - start.last) * sign) / Math.max(1, ev.timeStamp - start.at)
      start.last = ev.clientX
      start.at = ev.timeStamp
      start.q = start.forward === dx < 0 ? (start.forward ? along : 1 - along) : start.forward ? 0 : 1
      if (leafRefs.current[0]) {
        pose(leafRefs.current[0], start.q, { rtl: book.rtl })
        castOn(bookRef.current, start.q)
      }
    }
    const stop = () => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      window.removeEventListener('pointercancel', up)
    }
    const up = (ev) => {
      if (ev.pointerId !== start.id) return
      stop()
      if (start.q === null) return
      const thrown = Math.abs(start.speed) > 0.35 ? start.speed < 0 === start.forward : null
      const done = thrown ?? (start.forward ? start.q > 0.3 : start.q < 0.7)
      const end = done ? start.to : start.from
      const el = leafRefs.current[0]
      if (!el) return land()
      settling.current = settle({
        el, book: bookRef.current, q: start.q, to: start.forward === done ? 1 : 0, rtl: book.rtl,
        onDone: () => {
          state.current.view = end
          castOn(bookRef.current, 0)
          setTurn((t) => ({ to: end, leaves: [], id: t.id + 1 }))
        },
      })
    }
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
    window.addEventListener('pointercancel', up)
  }

  // a dragged leaf is drawn a moment after the drag begins: give it its pose before it is seen
  useLayoutEffect(() => {
    if (turn.held && turn.leaves.length && leafRefs.current[0]) pose(leafRefs.current[0], turn.forward ? 0.02 : 0.98, { rtl: book.rtl })
  }, [turn, book.rtl])

  const onClick = (e) => {
    if (dragged.current) {
      dragged.current = false
      e.preventDefault()
      return
    }
    if (e.target.closest('a, button') || !layout) return
    const touch = (e.nativeEvent.pointerType || (window.matchMedia('(pointer: coarse)').matches ? 'touch' : 'mouse')) !== 'mouse'
    const box = bookRef.current.getBoundingClientRect()
    let part = (e.clientX - box.left) / box.width
    if (part < 0 || part > 1 || e.clientY < box.top || e.clientY > box.bottom) return
    if (book.rtl) part = 1 - part
    // beside a closed book there is only the seat
    if (!layout.single && ((view === 0 && part < 0.5) || (view === layout.faces.last && part > 0.5))) return
    // with a mouse, words on facing pages can be selected, so only the edges turn; the covers always do
    if (!layout.single && !touch && view > 0 && view < layout.faces.last) return
    go(view + (part > 0.5 || view === 0 ? 1 : -1))
  }

  // ---- what lies on the table
  const context = useMemo(() => ({ inBook: true, focus, go: (id, e) => { e.preventDefault(); if (!dragged.current) showSection(id) } }), [focus, showSection])

  const pageNumber = useCallback((id) => layout?.starts[id], [layout])
  const names = useMemo(() => new Map([...book.sections, TYPE_NOTE].map((x) => [x.id, x])), [book])

  const face = (f) => {
    if (!f) return null
    if (f.k === 'cover') return <Cover book={book} />
    if (f.k === 'back') return <BackCover book={book} />
    if (f.k === 'inside') return <Inside note={layout.single || !layout.pages.length ? '' : READER} />
    if (f.k === 'insideBack') return <Inside back />
    if (f.k === 'bare') return <div className={b.page} data-bare />
    const page = layout.pages[f.n - 1]
    return <Page n={f.n} page={page} section={names.get(page?.section)} title={book.title} single={layout.single} fold={page || !layout.single ? foldOf(f.n) : ''} pageNumber={pageNumber} />
  }

  const f = layout?.faces
  const flying = turn.leaves.length > 0
  let back = null
  let fore = null
  if (layout) {
    if (!flying) [back, fore] = [f.back(view), f.fore(view)]
    else if (turn.forward) [back, fore] = [f.back(turn.from), f.fore(turn.to)]
    else [back, fore] = [f.back(turn.to), f.fore(turn.from)]
  }

  const count = layout?.pages.length || 0
  const last = f?.last || 1
  const place = view === 0 ? 'front' : view === last ? 'end' : 'open'
  const thick = layout ? Math.min(layout.single ? 11 : 25, (layout.single ? 4 : 6) + count * (layout.single ? 0.22 : 0.42)) : 0
  const read = layout ? (layout.single ? Math.max(0, Math.min(1, (view - 1) / Math.max(1, count))) : view / last) : 0

  const onPages = layout && place === 'open' ? f.visible(view).filter((n) => n > 0 && layout.pages[n - 1]) : []

  // the notches, spread down the edge in page order and never on top of each other
  const notches = useMemo(() => {
    if (!layout) return []
    const all = [...folds.keys()].sort((x, y) => x - y).map((n) => ({ n, turned: layout.faces.turned(n, view) }))
    for (const side of [true, false]) {
      const list = all.filter((x) => x.turned === side)
      const gap = Math.min(0.068, 0.74 / Math.max(1, list.length))
      list.forEach((x, i) => (x.y = Math.max(0.14 + (0.72 * x.n) / Math.max(1, count), i ? list[i - 1].y + gap : 0)))
      for (let i = list.length - 1, top = 0.9; i >= 0; i--, top -= gap) list[i].y = Math.min(list[i].y, top)
    }
    return all
  }, [layout, folds, view, count])

  return (
    <div ref={root} className={b.stage} data-place={place} data-single={layout?.single || undefined} data-rtl={book.rtl || undefined} data-ready={layout ? '' : undefined} onPointerDown={onPointerDown} onClick={onClick}>
      {/* the measuring column: every block at the width of a page */}
      <div ref={ruler} className={b.ruler} aria-hidden="true">
        <div className={`${b.probe} ${blocks.text}`} />
        <BookContext.Provider value={{ inBook: true, focus: null, go: null }}>
          <div className={`${b.column} ${blocks.text}`}>
            {[...book.sections, TYPE_NOTE].flatMap((x) => x.blocks).map((x) => (
              <div key={x.key} data-key={x.key} className={b.measured}>
                <Block b={x} />
              </div>
            ))}
            <div data-key="contents:hint" className={b.measured}>
              <Block b={{ t: 'hint', text: readerOne }} />
            </div>
          </div>
        </BookContext.Provider>
      </div>

      {layout && (
        <div className={b.zoom}>
          <div ref={bookRef} className={b.book} style={{ '--thick-back': `${(thick * read).toFixed(1)}px`, '--thick-fore': `${(thick * (1 - read)).toFixed(1)}px` }}>
            <div className={b.slips} data-still>
              <button type="button" className={b.slip} data-slip="contents" onClick={() => showSection('contents')} hidden={!layout.starts.contents}>
                <span>Contents</span>
              </button>
              <button type="button" className={b.slip} data-slip="large" aria-pressed={large} onClick={() => onLarge(!large)}>
                <span>Large print</span>
              </button>
            </div>

            <BookContext.Provider value={context}>
              <div className={b.half} data-half="back" data-empty={!back || undefined} aria-hidden="true">
                <i className={b.edge} />
                {back?.k === 'page' && <i className={b.under} />}
                {back && <div className={b.face} data-pull={view === last || undefined}>{face(back)}</div>}
                <i className={b.cast} />
              </div>
              <div className={b.half} data-half="fore" data-empty={!fore || undefined} aria-hidden="true">
                <i className={b.edge} />
                {fore?.k === 'page' && <i className={b.under} />}
                {fore && <div className={b.face} data-pull={view === 0 || undefined}>{face(fore)}</div>}
                <i className={b.cast} />
              </div>
              {flying && (
                <div className={b.air} aria-hidden="true">
                  {turn.leaves.map((l, i) => (
                    <Leaf key={`${turn.id}-${i}`} put={(el) => (leafRefs.current[i] = el)} strips={l.hard || turn.leaves.length > 1 ? 1 : STRIPS} rtl={book.rtl} hard={l.hard} front={face(l.front)} back={face(l.back)} />
                  ))}
                </div>
              )}
            </BookContext.Provider>

            {place === 'open' && !layout.single && <i className={b.gutter} aria-hidden="true" />}

            {/* what the hand can do. Real buttons, so the keyboard can do it too. */}
            {view > 0 && <button type="button" className={b.turner} data-turn="back" data-pull aria-label="Previous page" onClick={() => !dragged.current && go(view - 1)} />}
            {view < last && <button type="button" className={b.turner} data-turn="fore" data-pull aria-label={view === 0 ? 'Open the book' : 'Next page'} onClick={() => !dragged.current && go(view + 1)} />}
            {onPages.map((n) => {
              const down = folds.has(n) || (!layout.single && folds.has(partner(n)))
              return (
                <button
                  key={n}
                  type="button"
                  className={b.corner}
                  data-still
                  data-side={layout.single || n % 2 ? 'fore' : 'back'}
                  aria-pressed={down}
                  aria-label={`Fold the corner of page ${n}`}
                  onClick={() => toggleFold(n)}
                  onPointerEnter={(e) => e.pointerType === 'mouse' && !down && setTease(n)}
                  onPointerLeave={() => setTease(null)}
                />
              )
            })}
            <div className={b.notches} data-still>
              {notches.map((x) => (
                <button key={x.n} type="button" className={b.notch} data-side={x.turned ? 'back' : 'fore'} style={{ '--y': x.y.toFixed(4) }} aria-label={`Turn to page ${x.n}, ${names.get(layout.pages[x.n - 1].section)?.name}`} onClick={() => go(f.viewOf(x.n))}>
                  <span>{x.n}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

// A leaf in the air. Each strip shows its own slice of the page on both faces and carries the next strip.
function Leaf({ put, strips, rtl, hard, front, back }) {
  const slice = (i, content, isBack) => {
    // the slice nearest the spine is at the near end of the front and the far end of the back
    const fromLeft = isBack !== Boolean(rtl) ? strips - 1 - i : i
    return (
      <div className={b.side} data-reverse={isBack || undefined}>
        <div className={b.slice} style={{ left: `calc(var(--pw) * ${-fromLeft / strips})` }}>
          {content}
        </div>
        <i className={b.shade} />
      </div>
    )
  }
  const strip = (i) => (
    <div className={b.strip} data-strip data-first={i === 0 || undefined} style={{ width: `calc(var(--pw) / ${strips})` }}>
      {slice(i, front, false)}
      {slice(i, back, true)}
      {i + 1 < strips && strip(i + 1)}
    </div>
  )
  return (
    <div ref={put} className={b.leaf} data-hard={hard || undefined}>
      {strip(0)}
    </div>
  )
}
