import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Index, More, Ornament, Story, Strip } from './Block'
import { fit } from './fit'
import { fonts } from './fonts'
import { edition } from './model'
import { layout } from './plans'
import s from './block.module.css'

const FRAME = 42 // a "frame" of the snap, in ms: the length of one frame of film, so it is seen on any screen
const STAGGER = 60 // between blocks in the opening
const DEVICES = { profile: 'quarter', work: 'cut', projects: 'cut', background: 'quarter' }

// Runs while the page is still being read. It marks the page as one that scripts will lay out; if they
// have not done so after six seconds the mark goes, and every section stands in full under its heading.
const MARK = `(function(r){r.setAttribute('data-live','');setTimeout(function(){if(!r.hasAttribute('data-ready'))r.removeAttribute('data-live')},6000)})(document.currentScript.parentElement)`

const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

export default function BlockDaily({ resume, settings }) {
  const ed = useMemo(() => edition(resume, settings), [resume, settings])
  const { sections, words, links, basics } = ed
  // which section is on the table, and which of its blocks is opened
  const [page, setPage] = useState({ at: 0, open: null })
  const [live, setLive] = useState(false)
  const root = useRef(null)
  const tabs = useRef([])
  const grids = useRef([])
  const keep = useRef(null) // where the opened block stood in the window, to hold it there
  const last = useRef(0)
  const at = Math.min(page.at, sections.length - 1)
  const section = sections[at]

  const go = useCallback(
    (i, focus) => {
      const next = (i + sections.length) % sections.length
      // focus must not be left on something in a page that goes away
      const inside = grids.current.some((g, n) => n !== next && g?.contains(document.activeElement))
      keep.current = null
      setPage((p) => (p.at === next ? p : { at: next, open: null }))
      if (focus || inside) tabs.current[next]?.focus({ preventScroll: true })
      window.history.replaceState(window.history.state, '', `#${sections[next].key}`)
      window.scrollTo({ top: 0, behavior: 'instant' })
    },
    [sections]
  )

  const open = (key) => {
    const id = key || page.open
    keep.current = { id, y: grids.current[at].querySelector(`[data-block="${id}"]`).getBoundingClientRect().top }
    setPage({ at, open: key })
  }

  // first paint with scripts: take the section named in the address, then deal the blocks out
  useLayoutEffect(() => {
    const el = root.current
    el.setAttribute('data-live', '')
    setLive(true)
    const named = () => sections.findIndex((x) => `#${x.key}` === window.location.hash)
    if (named() > 0) setPage({ at: named(), open: null })

    let timer
    let gone = false
    const start = () => {
      if (gone || el.hasAttribute('data-ready')) return
      fit(grids.current.find((g) => g?.offsetParent))
      el.setAttribute('data-ready', '')
      if (calm()) return
      el.setAttribute('data-opening', '')
      timer = setTimeout(() => el.removeAttribute('data-opening'), STAGGER * 12 + 300)
    }
    // the headlines are measured, so wait for their typeface, but not for long
    const late = setTimeout(start, 1200)
    document.fonts.ready.then(() => requestAnimationFrame(start))

    const onHash = () => named() >= 0 && go(named())
    window.addEventListener('hashchange', onHash)
    return () => {
      gone = true
      clearTimeout(timer)
      clearTimeout(late)
      el.removeAttribute('data-ready')
      el.removeAttribute('data-opening')
      window.removeEventListener('hashchange', onHash)
    }
  }, [sections, go])

  // A new plan is on the table: fit the copy, then show it as bare keylines for one frame before the colour floods in.
  useLayoutEffect(() => {
    const el = root.current
    const grid = grids.current[at]
    fit(grid)
    if (keep.current) {
      const block = grid.querySelector(`[data-block="${keep.current.id}"]`)
      const bar = tabs.current[0].parentElement.getBoundingClientRect().height
      // hold the block where it was; if its top would sit under the tabs or low in the window, bring it up
      const y = Math.min(Math.max(keep.current.y, bar), window.innerHeight * 0.4)
      window.scrollBy({ top: block.getBoundingClientRect().top - y, behavior: 'instant' })
      keep.current = null
    }
    const now = performance.now()
    const quick = now - last.current < 400 // a held key must not make the page flicker
    last.current = now
    if (!el.hasAttribute('data-ready') || quick || calm()) return
    el.removeAttribute('data-opening')
    el.setAttribute('data-flash', '')
    const t = setTimeout(() => el.removeAttribute('data-flash'), FRAME)
    return () => {
      clearTimeout(t)
      el.removeAttribute('data-flash')
    }
  }, [at, page.open])

  // refit when the sheet changes size or a late typeface arrives
  useEffect(() => {
    const grid = grids.current[at]
    let width = 0
    let height = 0
    const again = () => fit(grid)
    const ro = new ResizeObserver(() => {
      const w = grid.clientWidth
      const h = window.innerHeight
      if (w === width && h === height) return
      width = w
      height = h
      again()
    })
    ro.observe(grid)
    document.fonts.addEventListener('loadingdone', again)
    return () => {
      ro.disconnect()
      document.fonts.removeEventListener('loadingdone', again)
    }
  }, [at])

  // the page behind the design takes the colour of the section
  useEffect(() => {
    const before = document.body.style.background
    document.body.style.background = section.paint.bg
    return () => {
      document.body.style.background = before
    }
  }, [section.paint.bg])

  // number keys pick a section from anywhere
  useEffect(() => {
    const onKey = (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.repeat || e.target.closest?.('input, textarea, select, [contenteditable]')) return
      const n = Number(e.key)
      if (Number.isInteger(n) && n >= 1 && n <= sections.length) go(n - 1)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [sections, go])

  const onTabKey = (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return
    const forward = ed.direction === 'rtl' ? -1 : 1
    const to = { ArrowRight: at + forward, ArrowLeft: at - forward, Home: 0, End: sections.length - 1, ' ': at }[e.key]
    if (to === undefined) return
    e.preventDefault()
    go(to, true)
  }

  return (
    <div
      ref={root}
      className={`${s.daily} ${fonts}`}
      dir={ed.direction}
      style={{ '--ink': ed.ink, '--paper': ed.paper, '--on': section.paint.bg }}
      suppressHydrationWarning
    >
      <script dangerouslySetInnerHTML={{ __html: MARK }} />
      <nav className={s.bar} aria-label={words.tabs}>
        <div className={s.tabs} role={live ? 'tablist' : undefined} aria-label={live ? words.tabs : undefined} onKeyDown={onTabKey}>
          {sections.map((x, i) => (
            <a
              key={x.key}
              ref={(el) => {
                tabs.current[i] = el
              }}
              href={`#${x.key}`}
              id={`tab-${x.key}`}
              className={s.tab}
              data-on={i === at ? '' : undefined}
              style={{ '--own': x.paint.bg, '--text': x.paint.fg }}
              {...(live && { role: 'tab', 'aria-selected': i === at, 'aria-controls': x.key, tabIndex: i === at ? 0 : -1 })}
              onClick={(e) => {
                if (e.metaKey || e.ctrlKey || e.shiftKey) return
                e.preventDefault()
                go(i)
              }}
            >
              <span className={s.number} aria-hidden="true">
                {i + 1}
              </span>
              {x.label}
            </a>
          ))}
        </div>
      </nav>
      <main>
        {sections.map((x, i) => {
          const opened = i === at ? page.open : null
          const { grid, blocks } = layout(x.plan, opened)
          const shared = (key) => ({ place: blocks[key], open: opened === key, onOpen: open, words })
          return (
            <section
              key={x.key}
              id={x.key}
              className={s.page}
              data-on={i === at ? '' : undefined}
              style={{ '--ground': x.paint.bg, '--ground-text': x.paint.fg }}
              {...(live && { role: 'tabpanel', 'aria-labelledby': `tab-${x.key}` })}
            >
              <h2 className={s.title}>{x.label}</h2>
              <div
                ref={(el) => {
                  grids.current[i] = el
                }}
                className={s.grid}
                style={grid}
              >
                {x.stories.map((story) => (
                  <Story key={story.key} story={story} section={x} device={story.lead && DEVICES[x.key]} {...shared(story.key)} />
                ))}
                {x.facts.length > 0 && <Strip facts={x.facts} paint={ed.strip} {...shared('s')} />}
                {x.more.length > 0 && <More stories={x.more} {...shared('M')} />}
                <Ornament kind={x.key === 'work' ? 'initial' : 'quarters'} section={x} initial={x.initial} place={blocks['#']} />
                {links.length > 0 && <Index name={basics.name} links={links} Heading={x.key === 'profile' ? 'h2' : 'h3'} {...shared('X')} />}
              </div>
            </section>
          )
        })}
      </main>
    </div>
  )
}
