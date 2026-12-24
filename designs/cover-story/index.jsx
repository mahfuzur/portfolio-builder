import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { fontVars } from './fonts'
import { SECTIONS, firstYear, makeIssue, paginate, seasonOf, slice, tidy } from './issue'
import { CYCLE, hash } from './pictures'
import { Picture, SPREADS } from './Spreads'
import { measurer, roughWidth } from './type'
import s from './cover-story.module.css'

const useBrowserLayout = typeof window === 'undefined' ? useEffect : useLayoutEffect
const INK = '#0a0a0a'
const PAPER = '#f6f5f1'
const TURN = 450 // milliseconds for one turn
const FLICK = 120 // and for one spread while an arrow is held down
const HOLD = 480 // how long an arrow is held before the pages start to riffle
const still = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

const modeOf = (w, h) => (w / h > 1.1 ? 'spread' : w < 600 ? 'phone' : 'tablet')
const PRESS = { w: 1280, h: 900, mode: 'spread', live: false, fonts: 0, width: roughWidth }

// The size of the window, and the real widths of the letters once the faces have arrived.
function useView(rootRef, text) {
  const [view, setView] = useState(PRESS)
  useBrowserLayout(() => {
    let alive = true
    const read = () => {
      const { clientWidth: w, clientHeight: h } = document.documentElement
      const high = window.innerHeight || h
      setView((v) => (v.live && v.w === w && v.h === high ? v : { ...v, w, h: high, mode: modeOf(w, high), live: true }))
    }
    read()
    window.addEventListener('resize', read)
    const family = getComputedStyle(rootRef.current).getPropertyValue('--display')
    const ready = () => alive && setView((v) => ({ ...v, fonts: v.fonts + 1, width: measurer(family) }))
    Promise.all([document.fonts.load(`40px ${family}`, text), document.fonts.ready]).then(ready, ready)
    return () => {
      alive = false
      window.removeEventListener('resize', read)
    }
  }, [rootRef, text])
  return view
}

// Finds where a page's text runs past the foot of its column: a [block, word] position, or null when it all fits.
function fullAt(body) {
  const box = body.getBoundingClientRect()
  const past = (r) => r.bottom > box.bottom + 1.5 || r.right > box.right + 2 || r.left < box.left - 2
  const blocks = [...body.querySelectorAll('[data-b]')]
  const first = blocks.findIndex((el) => past(el.getBoundingClientRect()) || [...el.getClientRects()].some(past))
  if (first < 0) return null
  const el = blocks[first]
  const at = [Number(el.dataset.b), Number(el.dataset.start)]
  const node = el.tagName === 'P' && el.childNodes.length === 1 && el.firstChild.nodeType === 3 ? el.firstChild : null
  if (!node) return at
  // the same words the pager counts
  const words = [...node.data.matchAll(/\s*(?:[\u3040-\u30ff\u3400-\u9fff\uf900-\ufaff]|[^\s\u3040-\u30ff\u3400-\u9fff\uf900-\ufaff]+)/gu)]
  const range = document.createRange()
  let lo = 0
  let hi = words.length
  while (lo < hi) {
    const mid = (lo + hi) >> 1
    const end = words[mid].index + words[mid][0].length
    range.setStart(node, end - 1)
    range.setEnd(node, end)
    if (past(range.getBoundingClientRect())) hi = mid
    else lo = mid + 1
  }
  return [at[0], at[1] + lo]
}

export default function CoverStory({ resume, settings = {} }) {
  const wanted = useMemo(() => (Array.isArray(settings.sections) ? SECTIONS.filter((k) => settings.sections.includes(k)) : SECTIONS), [settings.sections])
  const issue = useMemo(() => makeIssue(resume, wanted), [resume, wanted])
  const black = settings.edition === 'black'
  const grain = settings.grain !== false
  const look = useMemo(() => (black ? { ink: PAPER, paper: INK, grain } : { ink: INK, paper: PAPER, grain }), [black, grain])

  const rootRef = useRef(null)
  const panelRef = useRef(null)
  const letters = useMemo(() => issue.stories.map((x) => x.title).join(' ').slice(0, 2000), [issue])
  const view = useView(rootRef, letters)

  // the date of the issue is the day it is read
  const [today, setToday] = useState(null)
  useEffect(() => setToday(new Date()), [])
  const dateline = useMemo(() => {
    const first = firstYear(resume)
    const own = String(settings.issue ?? '').trim().slice(0, 12)
    const n = own || (first ? (today ? String(Math.max(1, today.getFullYear() - first + 1)) : '') : '1')
    const season = String(settings.season ?? '').trim().slice(0, 24) || (today ? seasonOf(today, resume.basics.location?.countryCode) : '')
    return { n, number: n && `No. ${n}`, season }
  }, [resume, settings.issue, settings.season, today])

  // ---- paging: a story that does not fit its spread runs on to another
  const sheet = `${view.live}/${view.w}x${view.h}/${view.fonts}/${dateline.n}`
  const [found, setFound] = useState({ sheet: '', ends: {} })
  const ends = found.sheet === sheet ? found.ends : null
  const shrink = found.sheet === sheet ? found.shrink || 1 : 1
  const spreads = useMemo(() => {
    const list = issue.stories.flatMap((story) => paginate(story.blocks, ends?.[story.id]).map((page, k) => ({ story, k, page, id: k ? `${story.id}-${k + 1}` : story.id })))
    const seed = hash(issue.name)
    const start = Object.fromEntries(list.map((x, i) => [x.id, i + 1]).reverse())
    const drawn = {}
    let turn = seed % CYCLE.length
    return list.map((x, i) => {
      const { story, k } = x
      if (!drawn[story.id]) {
        const dark = story.kind === 'feature' && story.variant === 2
        const spec = { title: story.title, flip: (hash(story.title) + turn) % 2 === 1, reverse: !dark && turn % 2 === 0 }
        if (story.kind === 'cover') Object.assign(spec, { kind: settings.cover === 'shadow' ? 'shade' : 'front', flip: issue.rtl, reverse: false })
        else if (story.kind === 'back') Object.assign(spec, { title: issue.name, kind: settings.cover === 'shadow' ? 'shade' : 'front', flip: issue.rtl, reverse: true })
        else if (story.kind === 'contents') Object.assign(spec, { kind: 'letter', flip: false, reverse: true, text: dateline.n.length <= 3 ? dateline.n : '', title: issue.name })
        else if (story.quote) Object.assign(spec, { kind: 'lamp', reverse: true, flip: false })
        else if (story.kind !== 'index') spec.kind = CYCLE[turn++ % CYCLE.length]
        drawn[story.id] = spec
      }
      return {
        ...x,
        i,
        total: list.length,
        shrink,
        blocks: slice(story.blocks, x.page),
        pageOf: (id) => String(start[id] || '').padStart(2, '0'),
        spec: { ...drawn[story.id], detail: k, side: i % 2 },
      }
    })
  }, [issue, ends, shrink, dateline.n, settings.cover])

  // read every page that is laid out, move what does not fit to the next, and look again
  useBrowserLayout(() => {
    if (!view.live) return
    const next = { ...(ends || {}) }
    let changed = false
    let smaller = shrink
    spreads.forEach((x) => {
      const body = rootRef.current.querySelector(`[data-spread="${x.i}"] [data-body]`)
      let cut = body && fullAt(body)
      if (!cut) return
      // the index is set smaller before it is allowed to run on
      if (x.story.kind === 'index' && x.k === 0 && shrink > 0.45) {
        smaller = shrink * 0.95
        changed = true
        return
      }
      const { from, to } = x.page
      cut = tidy(x.story.blocks, from, cut)
      // a page always takes something, even in a window too small for it
      if (cut[0] < from[0] || (cut[0] === from[0] && cut[1] <= from[1])) cut = [from[0], from[1] + 12]
      const flowing = ['p', 'li'].includes(x.story.blocks[cut[0]]?.t)
      if (!flowing && cut[1] > 0) cut = [cut[0] + 1, 0]
      if (cut[0] > to[0] || (cut[0] === to[0] && cut[1] >= to[1])) return
      const known = (next[x.story.id] || []).slice(0, x.k)
      while (known.length < x.k) known.push(null)
      next[x.story.id] = [...known, cut]
      changed = true
    })
    if (changed) setFound({ sheet, ends: next, shrink: smaller })
  }, [spreads, view.live, sheet, ends, shrink])

  // ---- turning
  const [at, setAt] = useState({ id: 'cover', from: null, dir: 1, ms: 0 })
  const indexOf = useCallback((id) => {
    const i = spreads.findIndex((x) => x.id === id)
    // a "continued" page can vanish when the window grows
    return i >= 0 ? i : Math.max(0, spreads.findIndex((x) => id === x.story.id || id.startsWith(`${x.story.id}-`)))
  }, [spreads])
  const cur = indexOf(at.id)
  const last = spreads.length - 1
  const live = useRef({})
  useBrowserLayout(() => {
    live.current = { cur, last, spreads }
  })
  const heads = useRef(new Map())
  const settle = useRef(false) // whether the headline should take the focus once the page has turned

  const go = useCallback((to, ms = TURN) => {
    const { cur, last, spreads } = live.current
    const i = Math.min(last, Math.max(0, to))
    if (i === cur) return false
    live.current = { ...live.current, cur: i }
    setAt({ id: spreads[i].id, from: spreads[cur].id, dir: i > cur ? 1 : -1, ms: still() ? 0 : ms })
    return true
  }, [])

  const arrive = useCallback(() => {
    const { cur, spreads } = live.current
    const { id } = spreads[cur]
    window.history.replaceState(window.history.state, '', cur ? `#${id}` : window.location.pathname + window.location.search)
    heads.current.get(id)?.focus({ preventScroll: true })
  }, [])

  // the wipe: a black panel crosses, and the new spread is uncovered along its trailing edge
  useBrowserLayout(() => {
    if (!at.from) return
    const done = () => {
      setAt((a) => (a === at ? { ...a, from: null } : a))
      if (settle.current) arrive()
    }
    if (!at.ms) return done()
    const page = rootRef.current.querySelector(`[data-spread="${cur}"]`)
    const wide = at.ms < TURN ? 16 : 38
    const right = at.dir * (issue.rtl ? -1 : 1) > 0
    const how = { duration: at.ms, easing: at.ms < TURN ? 'linear' : 'cubic-bezier(.55,.05,.35,1)', fill: 'both' }
    const off = `${100 + wide}%`
    const uncover = page.animate({ clipPath: right ? [`inset(0 0 0 ${off})`, 'inset(0 0 0 0%)'] : [`inset(0 ${off} 0 0)`, 'inset(0 0% 0 0)'] }, how)
    panelRef.current.style.width = `${wide}%`
    const cross = panelRef.current.animate({ left: right ? ['100%', `-${wide}%`] : [`-${wide}%`, '100%'] }, how)
    uncover.onfinish = done
    return () => {
      uncover.onfinish = null
      uncover.cancel()
      cross.cancel()
    }
    // `cur` belongs to `at`: re-paging in the middle of a turn must not start it again
  }, [at]) // eslint-disable-line react-hooks/exhaustive-deps

  // holding an arrow riffles through the issue; letting go stops on whatever is showing
  const held = useRef({})
  const release = useCallback(() => {
    const h = held.current
    clearTimeout(h.wait)
    clearInterval(h.run)
    held.current = {}
    if (h.run) {
      settle.current = true
      setAt((a) => ({ ...a, from: null }))
      arrive()
    }
  }, [arrive])
  const press = useCallback((dir) => {
    clearTimeout(held.current.wait)
    clearInterval(held.current.run)
    settle.current = true
    go(live.current.cur + dir)
    const h = { dir }
    h.wait = setTimeout(() => {
      settle.current = false
      h.run = setInterval(() => go(live.current.cur + dir, FLICK - 10), still() ? 260 : FLICK)
    }, HOLD)
    held.current = h
  }, [go])

  const jump = useCallback((hash) => {
    const id = decodeURIComponent(hash.replace(/^#/, ''))
    const i = live.current.spreads.findIndex((x) => x.id === id)
    if (i < 0) return false
    settle.current = true
    if (!go(i)) arrive()
    return true
  }, [go, arrive])

  useEffect(() => {
    const forward = issue.rtl ? 'ArrowLeft' : 'ArrowRight'
    const back = issue.rtl ? 'ArrowRight' : 'ArrowLeft'
    const down = (e) => {
      if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return
      const dir = e.key === forward || e.key === 'PageDown' ? 1 : e.key === back || e.key === 'PageUp' ? -1 : 0
      if (dir) {
        e.preventDefault()
        if (!e.repeat || !held.current.dir) press(dir)
      } else if (e.key === 'Home' || e.key === 'End') {
        e.preventDefault()
        settle.current = true
        go(e.key === 'Home' ? 0 : live.current.last)
      }
    }
    const up = (e) => /^(Arrow|Page)/.test(e.key) && release()
    const moved = () => jump(window.location.hash || '#cover')
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    window.addEventListener('pointerup', release)
    window.addEventListener('pointercancel', release)
    window.addEventListener('blur', release)
    window.addEventListener('hashchange', moved)
    return () => {
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
      window.removeEventListener('pointerup', release)
      window.removeEventListener('pointercancel', release)
      window.removeEventListener('blur', release)
      window.removeEventListener('hashchange', moved)
      clearTimeout(held.current.wait)
      clearInterval(held.current.run)
      held.current = {}
    }
  }, [issue.rtl, go, press, release, jump])

  // an address such as #index opens the issue there, without a turn and without taking the focus
  useEffect(() => {
    const id = decodeURIComponent(window.location.hash.slice(1))
    if (id && issue.stories.some((x) => id === x.id || id.startsWith(`${x.id}-`))) setAt({ id, from: null, dir: 1, ms: 0 })
  }, [issue])

  useEffect(() => {
    const before = document.body.style.background
    document.body.style.background = black ? INK : PAPER
    return () => {
      document.body.style.background = before
    }
  }, [black])

  // a swipe does what the arrows do
  const touch = useRef(null)
  const swipe = {
    onTouchStart: (e) => {
      touch.current = e.touches.length === 1 ? [e.touches[0].clientX, e.touches[0].clientY] : null
    },
    onTouchEnd: (e) => {
      if (!touch.current || e.touches.length || (window.visualViewport?.scale || 1) > 1.05) return
      const dx = e.changedTouches[0].clientX - touch.current[0]
      const dy = e.changedTouches[0].clientY - touch.current[1]
      touch.current = null
      if (Math.abs(dx) < 44 || Math.abs(dx) < Math.abs(dy) * 1.3) return
      settle.current = true
      go(live.current.cur + (dx < 0 ? 1 : -1) * (issue.rtl ? -1 : 1))
    },
  }
  const follow = (e) => {
    const a = e.target.closest('a[href^="#"]')
    if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return
    if (jump(a.getAttribute('href'))) e.preventDefault()
  }

  const arrow = (dir) => ({
    type: 'button',
    'aria-disabled': dir > 0 ? cur === last : cur === 0,
    onPointerDown: (e) => {
      if (e.button) return
      // the cover's wide button shrinks as soon as the page turns, so the pointer has to stay with it
      e.currentTarget.setPointerCapture?.(e.pointerId)
      press(dir)
    },
    onContextMenu: (e) => e.pointerType !== 'mouse' && e.preventDefault(),
    // a keyboard or a screen reader presses without a pointer
    onClick: (e) => {
      if (e.detail) return
      settle.current = true
      go(cur + dir)
    },
  })

  const out = at.from ? indexOf(at.from) : -1
  const two = (n) => String(n).padStart(2, '0')
  const Arrow = ({ flip }) => (
    <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" style={flip ? { transform: 'scaleX(-1)' } : undefined}>
      <path d="M2 12h19M13.5 4.5 21 12l-7.5 7.5" fill="none" stroke="currentColor" strokeWidth="2" />
    </svg>
  )

  return (
    <div
      ref={rootRef}
      className={`${s.root} ${fontVars}`}
      dir={issue.rtl ? 'rtl' : 'ltr'}
      data-live={view.live ? view.mode : undefined}
      data-edition={black ? 'black' : 'paper'}
      data-grain={grain ? '' : undefined}
      onClick={follow}
      {...swipe}
    >
      <main className={s.issue}>
        {spreads.map((x) => {
          const View = SPREADS[x.story.kind]
          const { kind, variant } = x.story
          const look3 = kind === 'feature' && x.k === 0 ? variant : 0
          return (
            <section
              key={x.id}
              id={x.id}
              data-spread={x.i}
              data-kind={kind}
              data-side={x.i % 2 ? 'end' : 'start'}
              data-more={x.k > 0 ? '' : undefined}
              data-dark={kind === 'feature' && variant === 2 ? '' : undefined}
              data-foot={look3 === 1 ? '' : undefined}
              data-state={x.i === cur ? 'here' : x.i === out ? 'out' : undefined}
              aria-labelledby={`${x.id}-head`}
              className={s.spread}
            >
              <View
                issue={issue}
                spread={x}
                view={view}
                dateline={dateline}
                head={{ id: `${x.id}-head`, number: `${x.i + 1} of ${x.total}.`, focusRef: (el) => (el ? heads.current.set(x.id, el) : heads.current.delete(x.id)) }}
                picture={x.spec.kind ? <Picture spec={x.spec} near={Math.abs(x.i - cur) <= 1 || x.i === out} view={view} look={look} /> : null}
              />
            </section>
          )
        })}
        <div ref={panelRef} className={s.wipe} aria-hidden="true" />
      </main>
      <nav className={s.nav} aria-label="Pages" data-place={cur === 0 ? 'cover' : undefined}>
        <button {...arrow(-1)} aria-label="Previous page" className={s.back}>
          <Arrow flip={!issue.rtl} />
        </button>
        <p className={s.folio} dir="ltr">
          <span>{two(cur + 1)}</span> / <span>{two(spreads.length)}</span>
        </p>
        <button {...arrow(1)} aria-label="Next page" className={s.next}>
          {cur === 0 && <span aria-hidden="true">Open the issue</span>}
          <Arrow flip={issue.rtl} />
        </button>
      </nav>
    </div>
  )
}
