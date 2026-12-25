import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Icon, Water } from './Art'
import { Leaf } from './Leaves'
import { fonts } from './fonts'
import { DOTS, latest, model } from './model'
import s from './guide.module.css'

const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i
const COLOURS = ['page', 'ink', 'moss', 'rust', 'sky', 'ochre']
const ROMAN = ['', 'i', 'ii', 'iii', 'iv', 'v', 'vi', 'vii', 'viii', 'ix', 'x']

const short = (l) => (l.type === 'list' ? '✓' : l.type === 'more' ? '+' : l.section === 'introduction' ? ROMAN[l.nth] : l.nth)
const long = (l) => {
  if (l.type === 'front') return 'Frontispiece'
  if (l.type === 'list') return 'Checklist'
  if (l.type === 'more') return `${l.section === 'introduction' ? 'The keeper' : `Plate ${l.nth}`}, continued`
  if (l.type === 'how') return 'How to use this guide'
  return `Plate ${l.nth}${l.title ? `: ${l.title}` : ''}`
}

// Stepping through a section: numbered dots, or a count when there are too many to number.
function Steps({ section, at, onGo, before, after }) {
  const { leaves } = section
  const plates = leaves.filter((l) => l.type !== 'more' && l.type !== 'list')
  const many = plates.length > DOTS || leaves.length > DOTS + 1 // continued pages take a dot too
  const leaf = leaves[at]
  const count = leaf.type === 'list' ? 'Checklist' : section.id === 'introduction' ? `Page ${at + 1} of ${leaves.length}` : `Plate ${leaf.nth} of ${plates.length}${leaf.type === 'more' ? ', continued' : ''}`
  const prev = leaves[at - 1] || before
  const next = leaves[at + 1] || after
  if (!prev && !next) return null
  return (
    <nav className={s.steps} aria-label={`${section.tab}: plates`} data-many={many ? '' : undefined} data-some={leaves.length > 5 ? '' : undefined} data-more={leaves.length > 9 ? '' : undefined}>
      <button type="button" className={s.arrow} data-prev="" disabled={!prev} onClick={() => prev && onGo(prev.key, 'prev')} aria-label={prev ? `Back to ${prev.section === section.id ? long(prev) : prev.tab}` : 'Back'}>
        <svg viewBox="0 0 20 20" aria-hidden="true">
          <path d="M12.500 4 6.500 10l6 6" />
        </svg>
      </button>
      {leaves.length > 1 && !many && (
        <ol className={s.dots}>
          {leaves.map((l, i) => (
            <li key={l.key}>
              <button type="button" aria-label={long(l)} aria-current={i === at ? 'page' : undefined} onClick={() => onGo(l.key, 'dot')}>
                <span>{short(l)}</span>
              </button>
            </li>
          ))}
        </ol>
      )}
      {leaves.length > 1 && (
        <p className={s.count}>
          {leaves[0].type === 'list' && at > 0 && (
            <button type="button" onClick={() => onGo(leaves[0].key, 'heading')}>
              Checklist
            </button>
          )}
          <bdi>{count}</bdi>
        </p>
      )}
      <button type="button" className={s.arrow} data-next="" data-word={!leaves[at + 1] && next ? '' : undefined} disabled={!next} onClick={() => next && onGo(next.key, 'next')} aria-label={next ? `On to ${next.section === section.id ? long(next) : next.tab}` : 'On'}>
        {!leaves[at + 1] && next && <span>{next.tab}</span>}
        <svg viewBox="0 0 20 20" aria-hidden="true">
          <path d="M7.500 4l6 6-6 6" />
        </svg>
      </button>
    </nav>
  )
}

export default function FieldGuide({ resume, settings }) {
  const m = useMemo(() => model(resume, settings), [resume, settings])
  const { sections } = m
  const all = useMemo(() => sections.flatMap((x) => x.leaves.map((l) => ({ ...l, tab: x.tab }))), [sections])
  const [open, setOpen] = useState('introduction-1')
  const [live, setLive] = useState(false)
  const [seen, setSeen] = useState(() => new Set())
  // A stay that has not ended is measured to the newest date in the résumé until the browser
  // can say what day it is, so the page made during the build and the first one drawn agree.
  const [now, setNow] = useState(() => latest(resume))
  const root = useRef(null)
  const want = useRef(null)

  const seed = typeof settings?.seed === 'string' ? settings.seed : ''
  const colours = {}
  for (const k of COLOURS) if (HEX.test(settings?.colors?.[k] || '')) colours[`--${k}`] = settings.colors[k]
  const sky = colours['--sky'] || '#a9c4cf'

  const find = useCallback((id) => all.find((l) => l.key === id) || sections.find((x) => x.id === id)?.leaves[0], [all, sections])
  const show = useCallback(
    (id, focus) => {
      const leaf = find(id)
      if (!leaf) return
      want.current = focus || null
      setOpen(leaf.key)
      setSeen((old) => (old.has(leaf.key) ? old : new Set(old).add(leaf.key)))
    },
    [find]
  )
  const go = useCallback(
    (e, id, focus) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey) return
      e.preventDefault()
      show(id, focus)
    },
    [show]
  )

  useEffect(() => {
    const d = new Date()
    setNow(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`)
    const read = () => {
      const id = decodeURIComponent(window.location.hash.slice(1))
      if (id && find(id)) show(id)
    }
    read()
    setLive(true)
    window.addEventListener('hashchange', read)
    return () => window.removeEventListener('hashchange', read)
  }, [find, show])

  useEffect(() => {
    const old = document.body.style.background
    document.body.style.background = `color-mix(in srgb, ${sky} 82%, #f4efe1)`
    return () => {
      document.body.style.background = old
    }
  }, [sky])

  // after a turn: start at the top of the page, remember the place, and keep the keyboard where it was
  const first = useRef(true)
  useEffect(() => {
    if (first.current) {
      first.current = false
      return
    }
    const hash = open === 'introduction-1' ? '' : `#${open}`
    window.history.replaceState(window.history.state, '', window.location.pathname + window.location.search + hash)
    window.scrollTo(0, 0)
    const panel = root.current.querySelector(`#${open}`)?.closest('[role="tabpanel"]')
    const how = want.current
    want.current = null
    if (!panel || !how) return
    const target =
      how === 'heading'
        ? panel.querySelector(`#${open} [data-heading]`)
        : how === 'tab'
          ? root.current.querySelector('[role="tab"][aria-selected="true"]')
          : how === 'prev' || how === 'next'
            ? panel.querySelector(`[data-${how}]:not(:disabled)`) || panel.querySelector('[data-next]:not(:disabled), [data-prev]:not(:disabled)')
            : null
    if (target && document.activeElement !== target) target.focus({ preventScroll: true })
  }, [open])

  const at = all.findIndex((l) => l.key === open)
  const here = all[at] || all[0]
  useEffect(() => {
    const onKey = (e) => {
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) return
      if (e.target.closest?.('textarea, input, [role="tablist"]')) return
      const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key]
      if (!step) return
      const next = all[at + (m.rtl ? -step : step)]
      if (next) show(next.key, e.target.closest?.('button, a') ? 'next' : null)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [all, at, m.rtl, show])

  const onTabs = (e) => {
    const i = sections.findIndex((x) => x.id === here.section)
    const n = sections.length
    const forward = m.rtl ? 'ArrowLeft' : 'ArrowRight'
    const back = m.rtl ? 'ArrowRight' : 'ArrowLeft'
    const to = { ArrowDown: (i + 1) % n, [forward]: (i + 1) % n, ArrowUp: (i + n - 1) % n, [back]: (i + n - 1) % n, Home: 0, End: n - 1 }[e.key]
    if (to === undefined) return
    e.preventDefault()
    show(sections[to].id, 'tab')
  }

  return (
    <div ref={root} className={`${s.root} ${fonts}`} style={colours} dir={m.rtl ? 'rtl' : 'ltr'} data-live={live ? '' : undefined}>
      <Water />
      <div className={s.book}>
        <div className={s.cover} aria-hidden="true" />
        <div className={s.rail}>
          <div className={s.tabs} role="tablist" aria-label="Sections of this guide" onKeyDown={onTabs}>
            {sections.map((x) => (
              <a key={x.id} id={`tab-${x.id}`} role="tab" href={`#${x.id}`} data-tab={x.id} aria-selected={x.id === here.section} aria-controls={x.id} aria-label={x.short ? x.tab : undefined} tabIndex={!live || x.id === here.section ? 0 : -1} onClick={(e) => go(e, x.id, null)}>
                <Icon id={x.id} />
                <span data-short={x.short}>{x.tab}</span>
              </a>
            ))}
          </div>
        </div>
        <main className={s.pages}>
          {sections.map((x, si) => {
            const mine = x.leaves.findIndex((l) => l.key === open)
            return (
              <section key={x.id} id={x.id} role="tabpanel" aria-labelledby={`tab-${x.id}`} className={s.section} data-open={x.id === here.section ? '' : undefined}>
                {x.id !== 'introduction' && <h2 className={s.running}>{x.tab}</h2>}
                {x.leaves.map((leaf) => (
                  <article key={leaf.key} id={leaf.key} className={s.leaf} data-type={leaf.type} data-open={leaf.key === open ? '' : undefined}>
                    <Leaf leaf={leaf} seed={seed} go={go} live={live} open={leaf.key === open} section={x.tab} now={leaf.current ? now : undefined} seen={leaf.type === 'list' ? seen : undefined} />
                  </article>
                ))}
                <Steps section={x} at={Math.max(0, mine)} onGo={show} before={all[all.findIndex((l) => l.key === x.leaves[0].key) - 1]} after={sections[si + 1] && { ...sections[si + 1].leaves[0], tab: sections[si + 1].tab }} />
              </section>
            )
          })}
        </main>
        <div className={s.ribbon} aria-hidden="true" />
      </div>
      <p className={s.quiet} aria-live="polite">
        {live && at > 0 ? `${here.tab}. ${long(here)}` : ''}
      </p>
    </div>
  )
}
