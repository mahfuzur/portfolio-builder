import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { fit } from './fit'
import { fontVars } from './fonts'
import { impose } from './impose'
import { Chart } from './Locator'
import { copy as write } from './model'
import { travel } from './pan'
import { BackIssues, Brief, Corrections, Editorial, Imprint, Index, Job, Note } from './Pieces'
import Print from './Print'
import s from './gazette.module.css'

const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i
const COLORS = { paper: '#f4f1ea', ink: '#111111', signal: '#ff4a1c', cobalt: '#2437d8', highlighter: '#e6f03a', fine: '#8b877f' }
const useBrowserLayout = typeof window === 'undefined' ? useEffect : useLayoutEffect
const quiet = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

// Which of paper and ink reads better on a colour.
function on(color, paper, ink) {
  const light = (hex) => {
    const h = hex.length === 4 ? hex.replace(/[0-9a-f]/gi, '$&$&') : hex
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
    return 0.2126 * r + 0.7152 * g + 0.0722 * b
  }
  const ratio = (a, b) => (Math.max(light(a), light(b)) + 0.05) / (Math.min(light(a), light(b)) + 0.05)
  return ratio(color, paper) >= ratio(color, ink) ? paper : ink
}

export default function ExperimentalGazette({ resume, settings }) {
  const copy = useMemo(() => write(resume, settings), [resume, settings])
  const colors = useMemo(() => {
    const c = Object.fromEntries(Object.entries(COLORS).map(([k, v]) => [k, HEX.test(settings?.colors?.[k]) ? settings.colors[k] : v]))
    return { ...c, onSignal: on(c.signal, c.paper, c.ink), onCobalt: on(c.cobalt, c.paper, c.ink), onHighlighter: on(c.highlighter, c.paper, c.ink) }
  }, [settings])

  // every piece in reading order, with the colour of the slab it lies under
  const order = useMemo(() => {
    const list = [{ id: 'name', title: copy.name, slab: 0 }]
    if (copy.editorial) list.push({ id: 'editorial', title: 'Editorial', slab: 3 })
    copy.jobs.forEach((j, i) => list.push({ id: j.id, title: j.title, when: j.when, slab: [0, 2, 1][i % 3], group: 'Reports' }))
    if (copy.back) list.push({ id: copy.back.id, title: 'Back issues', slab: 2, group: 'Reports' })
    copy.projects.forEach((p, i) => list.push({ id: p.id, title: p.title, when: p.when, slab: p.over ? [1, 3, 0][copy.jobs.findIndex((j) => j.id === p.over) % 3] : [3, 0, 1, 2][i % 4], group: 'Field notes' }))
    copy.briefs.forEach((b, i) => list.push({ id: b.id, title: b.title, slab: [1, 3, 0, 2][i % 4], group: 'From the desk' }))
    if (copy.education) list.push({ id: copy.education.id, title: 'Corrections and clarifications', slab: 0, group: 'From the desk' })
    if (copy.contact.length) list.push({ id: 'imprint', title: 'Imprint', slab: 1, group: 'From the desk' })
    return list
  }, [copy])
  const slabOf = useMemo(() => Object.fromEntries(order.map((p) => [p.id, p.slab])), [order])

  const starts = settings?.start === 'read' ? 'read' : 'sheet'
  // 'wait' is what the server sends: the plain column, under an orange slab until the sheet is laid
  const [mode, setMode] = useState(starts === 'read' ? 'read' : 'wait')
  const [sized, setSized] = useState(null)
  const [plan, setPlan] = useState(null)
  const [boot, setBoot] = useState(starts === 'read' ? 'gone' : 'up')
  const [contents, setContents] = useState(false)
  const root = useRef(null)
  const view = useRef(null)
  const dialog = useRef(null)
  const trip = useRef(null)
  const spot = useRef(null) // where the view was, as a share of the sheet, so a resize keeps it
  const [fontsIn, setFontsIn] = useState(false)

  const sheet = mode === 'sheet'

  useEffect(() => {
    const before = document.body.style.background
    document.body.style.background = colors.paper
    return () => {
      document.body.style.background = before
    }
  }, [colors.paper])

  // the address can ask for the column
  useEffect(() => {
    if (window.location.hash === '#read') {
      setMode('read')
      setBoot('gone')
    } else if (starts !== 'read') setMode('sheet')
  }, [starts])

  // display type is measured, so its fonts have to be here first
  useEffect(() => {
    let live = true
    const family = getComputedStyle(root.current).getPropertyValue('--head')
    const text = [copy.name, ...copy.jobs.map((j) => j.name)].join(' ').slice(0, 400)
    const done = () => live && setFontsIn(true)
    const late = setTimeout(done, 2500)
    Promise.all([document.fonts.load(`900 100px ${family}`, text), document.fonts.ready]).then(done, done)
    return () => {
      live = false
      clearTimeout(late)
    }
  }, [copy])

  // 1. size the display type for this window
  useEffect(() => {
    if (!sheet || !fontsIn) return
    const box = view.current
    const size = () => {
      const w = box.clientWidth
      const h = box.clientHeight
      if (!w || !h) return
      setSized((old) => {
        // a phone's address bar coming and going is not a new window
        if (old && old.vw === w && Math.abs(old.vh - h) < 130 && w < 1000) return old
        if (old && old.vw === w && old.vh === h) return old
        return fit(copy, w, h, getComputedStyle(root.current).getPropertyValue('--head'))
      })
    }
    size()
    const ro = new ResizeObserver(size)
    ro.observe(box)
    return () => ro.disconnect()
  }, [sheet, fontsIn, copy])

  // 2. measure every piece at that size, and impose the sheet
  useBrowserLayout(() => {
    if (!sheet || !sized) return
    const measured = {}
    for (const el of root.current.querySelectorAll('[data-piece]')) measured[el.dataset.piece] = { w: el.offsetWidth, h: el.offsetHeight }
    if (measured.name) setPlan(impose(copy, sized, measured))
  }, [sheet, sized, copy])

  // 3. travel over it
  useBrowserLayout(() => {
    if (!sheet || !plan) return
    const box = view.current
    const at = spot.current
    const hash = decodeURIComponent(window.location.hash.slice(1))
    if (at) {
      box.scrollLeft = at.x * plan.W - box.clientWidth / 2
      box.scrollTop = at.y * plan.H - box.clientHeight / 2
    } else {
      box.scrollLeft = copy.rtl ? plan.W : 0
      box.scrollTop = 0
    }
    const t = travel({
      view: box,
      plan,
      copy,
      piece: (id) => document.getElementById(id),
      chart: (id) => root.current?.querySelectorAll(`[data-chart="${CSS.escape(id)}"]`) || [],
      frames: () => root.current?.querySelectorAll('[data-frame]') || [],
      tools: () => {
        const n = root.current?.querySelector('nav')
        return n ? { w: n.offsetWidth + 22, h: n.offsetHeight + 22 } : { w: 0, h: 0 }
      },
      still: quiet,
    })
    trip.current = t
    if (!at && hash && plan.place[hash]) t.centre(hash, true)
    const jump = () => {
      const id = decodeURIComponent(window.location.hash.slice(1))
      if (id === 'read') setMode('read')
      else t.centre(id)
    }
    window.addEventListener('hashchange', jump)
    setBoot((b) => (b === 'up' ? 'wiping' : b))
    return () => {
      spot.current = { x: (box.scrollLeft + box.clientWidth / 2) / plan.W, y: (box.scrollTop + box.clientHeight / 2) / plan.H }
      window.removeEventListener('hashchange', jump)
      t.end()
      trip.current = null
    }
  }, [sheet, plan, copy])

  useEffect(() => {
    if (boot !== 'wiping') return
    const t = setTimeout(() => setBoot('gone'), 1100)
    return () => clearTimeout(t)
  }, [boot])

  const travelTo = useCallback((id) => {
    trip.current?.centre(id)
    window.history.replaceState(window.history.state, '', `#${encodeURIComponent(id)}`)
  }, [])

  const follow = (e) => {
    const a = e.target.closest('a[href^="#"]')
    if (!a || !sheet || !plan || e.metaKey || e.ctrlKey || e.shiftKey) return
    const id = decodeURIComponent(a.getAttribute('href').slice(1))
    if (!plan.place[id]) return
    e.preventDefault()
    // closed first: a closing dialog hands the focus back to its button
    if (dialog.current?.open) dialog.current.close()
    travelTo(id)
    // the keyboard goes along
    document.getElementById(id)?.focus({ preventScroll: true })
  }

  const swap = () => {
    setContents(false)
    const to = sheet ? 'read' : 'sheet'
    window.history.replaceState(window.history.state, '', to === 'read' ? '#read' : window.location.pathname + window.location.search)
    if (to === 'sheet') setPlan(null)
    if (to === 'sheet') setSized(null)
    spot.current = null
    setBoot('gone')
    setMode(to)
    window.scrollTo(0, 0)
  }

  useEffect(() => {
    const d = dialog.current
    if (!d) return
    if (contents && !d.open) d.showModal()
    if (!contents && d.open) d.close()
  }, [contents, plan])

  const vars = {
    '--paper': colors.paper,
    '--ink': colors.ink,
    '--signal': colors.signal,
    '--cobalt': colors.cobalt,
    '--highlighter': colors.highlighter,
    '--fine': colors.fine,
    '--on-signal': colors.onSignal,
    '--on-cobalt': colors.onCobalt,
    '--on-highlighter': colors.onHighlighter,
    ...(sheet && sized ? { '--u': `${sized.k}px`, '--name': `${sized.name.size}px`, '--margin': `${sized.margin}px`, '--view-w': `${sized.vw}px` } : null),
  }
  // where each piece lies, and how large its headline is cut
  const laid = sheet
    ? [
        ...Object.values(plan?.place || {}).map((r) => `#${CSS.escape(r.id)}{left:${r.x.toFixed(1)}px;top:${r.y.toFixed(1)}px}`),
        ...Object.entries(sized?.heads || {}).map(([id, f]) => `#${CSS.escape(id)}{--cut:${f.toFixed(1)}px}`),
      ].join('\n')
    : ''
  const lines = sheet && sized ? sized.name.lines : null
  const slabs = (id) => slabOf[id]
  const next = order.find((p) => p.id !== 'name')
  const groups = [...new Set(order.map((p) => p.group || ''))]

  return (
    <div ref={root} className={`${fontVars} ${s.root} ${sheet ? s.sheet : s.read}`} style={vars} data-tier={sheet ? sized?.tier : undefined} data-laid={plan ? '1' : undefined} onClick={follow}>
      {laid && <style dangerouslySetInnerHTML={{ __html: laid }} />}
      <noscript>
        <style dangerouslySetInnerHTML={{ __html: `.${s.boot},.${s.tools}{display:none!important}` }} />
      </noscript>

      <nav className={s.tools} data-rtl={copy.rtl ? '1' : undefined} aria-label="Ways to read this paper">
        {sheet && plan && (
          <>
            <Chart plan={plan} order={order} className={s.corner} onAim={(x, y, jump) => trip.current?.aim(x, y, jump)} />
            <button type="button" className={s.whole} onClick={() => setContents(true)} aria-haspopup="dialog">
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M2 4H22V20H2Z M9 4V20 M2 12H22" />
                <rect x="4" y="6" width="8" height="8" />
              </svg>
              <span>Contents</span>
            </button>
          </>
        )}
        <button type="button" className={s.switch} onClick={swap}>
          {sheet ? 'Read in order' : 'Open the sheet'}
        </button>
      </nav>

      <main ref={view} className={s.view}>
        <div className={s.paper} style={plan && sheet ? { width: plan.W, height: plan.H } : undefined}>
          {plan && sheet && <Print plan={plan} rtl={copy.rtl} />}

          <header id="name" data-piece="name" tabIndex={sheet ? 0 : undefined} className={`${s.piece} ${s.masthead}`} dir={copy.rtl ? 'rtl' : undefined} style={lines ? { width: sized.name.width } : undefined}>
            <h1>
              {lines
                ? lines.map((l, i) => (
                    <span key={i} style={{ marginInlineStart: l.x }}>
                      {l.text}
                      {/-$/.test(l.text) ? '' : ' '}
                    </span>
                  ))
                : copy.name}
            </h1>
            <div className={s.tuck}>
              {copy.sentence && (
                <p className={s.sentence} dir="auto">
                  {copy.sentence}
                </p>
              )}
              {next && (
                <a className={s.more1} href={`#${next.id}`}>
                  <svg viewBox="0 0 120 60" aria-hidden="true">
                    <path d="M0 20H72V0L120 30L72 60V40H0Z" />
                  </svg>
                  <span>
                    <span className={s.byHand}>Hold and drag the sheet</span>
                    <span className={s.byTouch}>Drag the sheet any way</span>
                  </span>
                </a>
              )}
            </div>
          </header>

          {copy.editorial && <Editorial data={copy.editorial} rtl={copy.rtl} />}

          {(copy.jobs.length > 0 || copy.back) && (
            <section aria-labelledby="reports-h">
              <h2 id="reports-h" className={s.part}>
                Reports
              </h2>
              {copy.jobs.map((j, i) => (
                <Job key={j.id} job={j} slab={slabs(j.id)} next={copy.jobs[i + 1]} />
              ))}
              {copy.back && <BackIssues back={copy.back} />}
            </section>
          )}

          {copy.projects.length > 0 && (
            <section aria-labelledby="notes-h">
              <h2 id="notes-h" className={s.part}>
                Field notes
              </h2>
              {copy.projects.map((p) => (
                <Note key={p.id} note={p} slab={slabs(p.id)} />
              ))}
            </section>
          )}

          {copy.briefs.length > 0 && (
            <section aria-labelledby="desk-h">
              <h2 id="desk-h" className={s.part}>
                From the desk
              </h2>
              {copy.briefs.map((b) => (
                <Brief key={b.id} brief={b} slab={slabs(b.id)} />
              ))}
            </section>
          )}

          {copy.education && <Corrections education={copy.education} />}
          {copy.skills.length > 0 && <Index skills={copy.skills} />}
          {copy.contact.length > 0 && <Imprint copy={copy} />}
        </div>
      </main>

      {sheet && plan && (
        <dialog ref={dialog} className={s.contents} aria-label="The whole sheet" onClose={() => setContents(false)} onClick={(e) => e.target === dialog.current && setContents(false)}>
          <div className={s.contentsIn}>
            <p className={s.contentsName} dir="auto">
              {copy.name}
            </p>
            <button type="button" className={s.close} onClick={() => setContents(false)}>
              Close
            </button>
            <div className={s.plan}>
              <Chart
                plan={plan}
                order={order}
                wide
                onAim={(x, y, jump) => {
                  trip.current?.aim(x, y, jump)
                }}
              />
            </div>
            <div className={s.list}>
              {groups.map((g) => (
                <div key={g}>
                  {g && <h3>{g}</h3>}
                  <ul>
                    {order
                      .filter((p) => (p.group || '') === g)
                      .map((p) => (
                        <li key={p.id}>
                          <a href={`#${p.id}`}>
                            <i data-slab={p.slab} aria-hidden="true" />
                            <span dir="auto">{p.id === 'name' ? 'First corner' : p.title}</span>
                            {p.when && <small>{p.when}</small>}
                          </a>
                        </li>
                      ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        </dialog>
      )}

      {boot !== 'gone' && <div className={`${s.boot} ${boot === 'wiping' ? s.wiping : ''}`} aria-hidden="true" />}
    </div>
  )
}
