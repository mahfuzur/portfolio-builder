import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import Explanation from './Explanation'
import Plate from './Plate'
import { Entry } from './Reading'
import { engrave } from './drawing/art'
import { fonts } from './fonts'
import { place } from './layout'
import { model } from './model'
import s from './atlas.module.css'

const useBrowserLayout = typeof window === 'undefined' ? useEffect : useLayoutEffect
const still = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches
const LETTERS = 'abcdefghijklmnopqrstuvwxyz'

// Which leaf speaks. The labels are those of the top one, except that muscle laid over vessels writes its
// skills in red beneath the labels of the posts.
function read(m, stack, pages) {
  const top = stack[stack.length - 1]
  const both = (a, b) => stack.includes(a) && stack.includes(b)
  const host = top === 'muscle' && both('muscle', 'vessel') && m.joined.skills ? 'vessel' : top
  const notes = host === 'vessel' && both('muscle', 'vessel') && m.joined.skills ? 'skills' : host === 'bone' && both('bone', 'vessel') && m.joined.next ? 'next' : ''
  const marks = (k, n) => (k ? place(k, m.plates[k][pages[k]], m.rtl, n) : [])
  return { stack, pages, top, host, notes, marks: marks(host, notes), muscle: notes === 'skills' ? marks('muscle') : [], vessel: notes === 'next' ? marks('vessel') : [] }
}

// The small a, b, c of a leaf that needs more than one plate.
function Pager({ m, leaf, page, on, onTurn, className }) {
  if (m.plates[leaf].length < 2) return null
  return (
    <div className={`${s.pager} ${className || ''}`} role="group" aria-label={`Plates of ${m.about[leaf].name}`}>
      {m.plates[leaf].map((_, n) => (
        <button key={n} type="button" aria-pressed={on && page === n} aria-label={`Plate ${LETTERS[n] || n + 1} of ${m.about[leaf].name}`} onClick={() => onTurn(leaf, n)}>
          {LETTERS[n] || n + 1}
        </button>
      ))}
    </div>
  )
}

export default function AnatomyAtlas({ resume, settings }) {
  const m = useMemo(() => model(resume, settings), [resume, settings])
  const first = useMemo(() => Object.fromEntries(m.leaves.map((k) => [k, 0])), [m])
  const [now, setNow] = useState({ stack: [], pages: first })
  const [before, setBefore] = useState(null)
  const [sel, setSel] = useState('')
  const [strip, setStrip] = useState(false) // phone: a label was chosen on the plate, its text is further down
  const [art, setArt] = useState(null)
  const touched = useRef(false)
  const outer = useRef(null)
  const inner = useRef(null)
  const lead = useRef(null)
  const root = useRef(null)
  const held = useRef(false) // a label had the keyboard's focus when the leaves changed
  const latest = useRef(now)
  latest.current = now

  const view = useMemo(() => read(m, now.stack, now.pages), [m, now])
  const past = useMemo(() => before && read(m, before.state.stack, before.state.pages), [m, before])

  const go = useCallback((change) => {
    const old = latest.current
    const next = change(old)
    if (!next) return
    latest.current = next
    held.current = Boolean(document.activeElement?.closest?.('[data-key]'))
    setBefore(still() ? null : { state: old, n: Math.random() })
    setNow(next)
    setStrip(false)
  }, [])

  const toggle = useCallback((k) => {
    touched.current = true
    go(({ stack, pages }) => ({ pages, stack: stack.includes(k) ? stack.filter((x) => x !== k) : [...stack, k] }))
  }, [go])
  // turning to another plate of a leaf brings that leaf to the top
  const turn = (k, n) => {
    touched.current = true
    go(({ stack, pages }) => (stack[stack.length - 1] === k && pages[k] === n ? null : { pages: { ...pages, [k]: n }, stack: [...stack.filter((x) => x !== k), k] }))
  }

  // a choice only stands while its label is on the plate
  useEffect(() => {
    if (sel && !view.marks.some((x) => x.item.key === sel)) setSel('')
  }, [sel, view])

  // the leaves are drawn once the page is up; without scripts the bare plate stands
  useEffect(() => {
    setArt(engrave((m.plates.vessel || []).map((page) => place('vessel', page, m.rtl).filter((x) => x.organ !== undefined))))
  }, [m])

  // shortly after, the first leaf lays itself over the figure to show how it is done
  useEffect(() => {
    if (!art || !m.opening) return
    const t = setTimeout(() => {
      if (!touched.current) go((o) => (o.stack.length ? null : { ...o, stack: [m.opening] }))
    }, still() ? 0 : 1100)
    return () => clearTimeout(t)
  }, [art, m, go])

  // the wipe: the new sheet is uncovered from the outer edge to the binding, over the old one
  useBrowserLayout(() => {
    if (!before) return
    const from = m.rtl ? 100 : -100
    const time = { duration: 450, easing: 'cubic-bezier(0.45, 0.05, 0.4, 1)', fill: 'backwards' }
    const slide = (el, x) => el.animate([{ transform: `translateX(${x}%)` }, { transform: 'none' }], time)
    const runs = [slide(outer.current, from), slide(inner.current, -from), slide(lead.current, from)]
    runs[0].onfinish = () => setBefore(null)
    return () => runs.forEach((r) => r.cancel())
  }, [before, m])

  // if that label went with its leaf, the focus goes to the tab of the leaf now on top
  useBrowserLayout(() => {
    if (held.current && document.activeElement === document.body) {
      const tab = root.current.querySelector('[data-top] [role=switch]') || root.current.querySelector('[role=switch]')
      tab?.focus({ preventScroll: true })
    }
    held.current = false
  }, [now])

  useEffect(() => {
    const onKey = (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.target.closest?.('input, textarea, select, [contenteditable]')) return
      if (e.key === 'Escape') return setSel(''), setStrip(false)
      const k = m.leaves[Number(e.key) - 1]
      if (k && !e.repeat) toggle(k)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [m, toggle])

  useEffect(() => {
    const old = document.body.style.background
    document.body.style.background = m.style['--paper'] || '#efe6d2'
    return () => {
      document.body.style.background = old
    }
  }, [m])

  const pick = (key, from) => {
    touched.current = true
    const on = sel !== key
    setSel(on ? key : '')
    setStrip(on && from === 'plate')
  }
  const item = view.marks.find((x) => x.item.key === sel)?.item
  const { host, notes, stack } = view
  const toRow = () => {
    setStrip(false)
    document.getElementById(`aa-row-${sel}`)?.scrollIntoView({ block: 'center', behavior: still() ? 'auto' : 'smooth' })
  }

  const says = !host ? '' : notes === 'skills' ? 'In red under each label: the skills that appear in its text.' : notes === 'next' ? 'In blue under each label: the first post that followed.' : m.about[host].line
  const spoken = item ? `Caption: ${[item.name, item.sub].filter(Boolean).join('. ')}` : !stack.length ? 'The bare plate.' : `${m.about[view.top].name} on top: ${m.about[view.top].about}. ${notes ? says : ''}`

  return (
    <div ref={root} className={`${s.atlas} ${fonts}`} dir={m.rtl ? 'rtl' : 'ltr'} style={m.style}>
      <noscript>
        <style>{`.${s.tabs},.${s.hint}{display:none!important}`}</style>
      </noscript>
      <svg className={s.defs} aria-hidden="true" focusable="false">
        <defs dangerouslySetInnerHTML={{ __html: art?.defs || '' }} />
      </svg>

      <main>
        <div className={s.spread} data-bare={m.leaves.length || m.rest.length || m.notes.length ? undefined : ''}>
          <header className={s.head}>
            <p className={s.plateNo}>Plate I</p>
            <h1 dir="auto" data-long={m.basics.name.length > 28 ? '' : undefined}>{m.basics.name}</h1>
            {m.role.length > 0 && (
              <p className={s.role}>
                {m.role.map((t, i) => <bdi key={i}>{t}</bdi>)}
              </p>
            )}
          </header>

          <div className={s.stage}>
            {before && (
              <div className={s.under} aria-hidden="true" inert>
                <Plate m={m} art={art} view={past} sel="" onPick={() => {}} />
              </div>
            )}
            <div className={s.outer} ref={outer} data-wiping={before ? '' : undefined}>
              <div className={s.inner} ref={inner}>
                <Plate m={m} art={art} view={view} sel={sel} onPick={pick} live />
              </div>
            </div>
            {before && (
              <div className={s.clip} aria-hidden="true">
                <div className={s.lead} ref={lead} />
              </div>
            )}
          </div>

          {m.caption && <p className={s.caption} dir="auto">{m.caption}</p>}

          <div className={s.side}>
            {m.leaves.length > 0 && (
              <div className={s.tabs} role="group" aria-label="Leaves">
                {m.leaves.map((k, i) => {
                  const down = stack.includes(k)
                  const top = view.top === k
                  return (
                    <div key={k} className={s.tab} data-leaf={k} data-down={down ? '' : undefined} data-top={top ? '' : undefined}>
                      <button type="button" role="switch" aria-checked={down} aria-label={`${m.about[k].name}: ${m.about[k].about}`} onClick={() => toggle(k)}>
                        <span className={s.key} aria-hidden="true">{i + 1}</span>
                        <span className={s.tabName}>{m.about[k].name}</span>
                        <span className={s.tabAbout}>{m.about[k].about}</span>
                        <span className={s.state} aria-hidden="true">{top ? 'on top' : down ? 'beneath' : 'lifted'}</span>
                      </button>
                      <Pager m={m} leaf={k} page={now.pages[k]} on={down} onTurn={turn} />
                    </div>
                  )
                })}
              </div>
            )}

            <section className={s.reading} data-leaf={item ? (item.kind === 'job' ? 'vessel' : host) : host || undefined} aria-label="Caption">
              {host && <Pager m={m} leaf={host} page={now.pages[host]} on onTurn={turn} className={s.tabletPager} />}
              {item ? (
                <>
                  <p className={s.figNo}>Fig. {item.n}</p>
                  <h2 dir="auto">{item.name}</h2>
                  {item.sub && <p className={s.under2} dir="auto">{item.sub}</p>}
                  <Entry item={item} m={m} />
                </>
              ) : host ? (
                <>
                  <h2>{notes === 'skills' ? 'Muscle and vessels' : notes === 'next' ? 'Bone and vessels' : m.about[host].name}</h2>
                  <p className={s.en} dir="ltr">{says}</p>
                  <p className={`${s.hint} ${s.en}`} dir="ltr">{host === 'nerve' ? 'Follow a line to its end to write or visit.' : 'Choose a label to read its caption.'}{host === 'muscle' && m.joined.skills && !stack.includes('vessel') ? ' Lay the vessels too, and each post shows the skills it drew on.' : ''}{host === 'vessel' && m.joined.skills && !notes ? ' Lay the muscle leaf too, and each post shows the skills it drew on.' : ''}</p>
                </>
              ) : (
                <>
                  {m.rest.length > 0 ? m.rest.map((t, i) => <p key={i} dir="auto">{t}</p>) : m.notes[0]?.[1].map((t, i) => <p key={i} dir="auto">{t}</p>)}
                  {m.leaves.length > 0 && <p className={`${s.hint} ${s.en}`} dir="ltr">The figure is the same for everybody. Lay a leaf over it to see this person.</p>}
                </>
              )}
            </section>
          </div>

          {host && (
            <section className={s.list} data-leaf={host} aria-label={`${m.about[host].name}, numbered`}>
              <header>
                <h2>{notes === 'skills' ? 'Muscle and vessels' : m.about[host].name}</h2>
                <Pager m={m} leaf={host} page={now.pages[host]} on onTurn={turn} />
              </header>
              <p className={s.en} dir="ltr">{says}</p>
              <ol>
                {view.marks.map(({ item: x }) => {
                  const on = x.key === sel
                  const drawn = notes === 'skills' ? (x.all || x.skills).map((k) => k.name).join(', ') : notes === 'next' && x.next ? `then ${x.next.name}` : ''
                  const words = (
                    <>
                      <span className={s.num}>{x.n}</span>
                      <span className={s.words}>
                        <bdi className={s.name}>{x.name}</bdi>
                        {(x.sub || x.link) && <bdi className={s.sub}>{x.sub || x.link}</bdi>}
                        {drawn && <bdi className={s.drawn} data-leaf={notes === 'skills' ? 'muscle' : 'vessel'}>{drawn}</bdi>}
                      </span>
                    </>
                  )
                  return (
                    <li key={x.key} id={`aa-row-${x.key}`} data-on={on ? '' : undefined}>
                      {x.kind === 'line' ? (
                        <a className={s.row} href={x.url}>{words}</a>
                      ) : (
                        <button type="button" className={s.row} aria-expanded={on} onClick={() => pick(x.key, 'list')}>{words}</button>
                      )}
                      {on && x.kind !== 'line' && <div className={s.open}><Entry item={x} m={m} /></div>}
                    </li>
                  )
                })}
              </ol>
            </section>
          )}
        </div>

        <Explanation m={m} art={art} />
      </main>

      {strip && item && (
        <button type="button" className={s.strip} data-leaf={host} onClick={toRow}>
          <span className={s.num}>{item.n}</span>
          <span className={s.words}>
            <bdi className={s.name}>{item.name}</bdi>
            {(item.sub || item.link) && <bdi className={s.sub}>{item.sub || item.link}</bdi>}
          </span>
          <span className={s.more}>Read</span>
        </button>
      )}
      <p className={s.sr} aria-live="polite">{art ? spoken : ''}</p>
    </div>
  )
}
