import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Fira_Code, Fira_Sans } from 'next/font/google'
import { period } from '../../lib/format'
import { SECTIONS, fileText, isRtl, lineText, makeFiles } from './files'
import { makeSchedule } from './typing'
import Preview from './Preview'
import Source from './Source'
import Tabs from './Tabs'
import Tree from './Tree'
import s from './editor.module.css'

// no automatic stand-in for the code face: it is not a monospace, and scripts Fira Code lacks would be set in it
const code = Fira_Code({ subsets: ['latin'], variable: '--font-code', adjustFontFallback: false })
const sans = Fira_Sans({ subsets: ['latin'], weight: ['400', '500', '600'], variable: '--font-ui' })

const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i
const VIEWS = ['source', 'both', 'preview']
const COLORS = ['editor', 'sidebar', 'text', 'field', 'value', 'heading', 'note']
// the same condition as the phone layout in editor.module.css
const PHONE = '(max-width: 640px), (max-height: 480px)'

const useLayout = typeof window === 'undefined' ? useEffect : useLayoutEffect
const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

// places a cursor can stand in a text: between letters as people count them, not inside one
function stops(text) {
  const out = [0]
  if (typeof Intl !== 'undefined' && Intl.Segmenter) for (const g of new Intl.Segmenter().segment(text)) out.push(g.index + g.segment.length)
  else for (const c of text) out.push(out.at(-1) + c.length)
  return out
}

export default function CodeEditor({ resume, settings }) {
  const wanted = useMemo(() => (Array.isArray(settings?.sections) ? SECTIONS.filter((k) => settings.sections.includes(k)) : SECTIONS), [settings])
  const files = useMemo(() => makeFiles(resume, wanted), [resume, wanted])
  const rtl = useMemo(() => isRtl(resume), [resume])
  const typing = settings?.typing !== false
  const foldOver = Number.isInteger(settings?.foldOver) && settings.foldOver >= 0 ? settings.foldOver : 8

  // what a folded job says after its first line; a job of one line has nothing to fold
  const labels = useMemo(() => {
    const out = {}
    const lines = files.find((f) => f.id === 'experience')?.lines || []
    resume.work.forEach((j, i) => {
      if (lines.filter((l) => l.b === i + 1).length > 1) out[i + 1] = [j.position && j.name, j.startDate || j.endDate ? period(j.startDate, j.endDate) : ''].filter(Boolean).join(', ') || j.name
    })
    return out
  }, [files, resume])

  const [ready, setReady] = useState(false)
  const [phone, setPhone] = useState(false)
  const [drawer, setDrawer] = useState(false)
  const [view, setView] = useState(VIEWS.includes(settings?.view) ? settings.view : 'both')
  const [tabs, setTabs] = useState(['readme'])
  const [active, setActive] = useState('readme')
  const [seen, setSeen] = useState(['readme'])
  const [folds, setFolds] = useState(() => new Set(resume.work.length > foldOver ? Object.keys(labels).map(Number) : []))
  const [run, setRun] = useState(typing ? { id: 'readme', n: 0 } : null) // the file being typed, and how much of it
  const [places, setPlaces] = useState({}) // file -> where its cursor stands
  const [hover, setHover] = useState(null)

  const rootRef = useRef(null)
  const sourceRef = useRef(null)
  const previewRef = useRef(null)
  const ribbonRef = useRef(null)
  const filesRef = useRef(null)
  const leader = useRef(null) // the pane being scrolled by hand; the other one follows
  const scrolls = useRef({})

  const file = files.find((f) => f.id === active)
  const rows = useMemo(() => {
    if (!file) return []
    const all = file.lines.map((line, i) => [i, line])
    return file.id === 'experience' ? all.filter(([, l]) => l.first || !folds.has(l.b)) : all
  }, [file, folds])

  /* ---- the cursor ---- */

  // It starts after the last word of the readme, and at the end of the first entry's first line in the others.
  const pos = useMemo(() => {
    if (!file) return { line: 0, col: 0 }
    const p = places[file.id]
    if (p && rows.some(([i]) => i === p.line)) return p
    if (p) {
      // its line was folded away: stand on the entry's first line
      const at = file.lines.findIndex((l) => l.b === file.lines[p.line]?.b)
      return { line: at, col: lineText(file.lines[at]).length }
    }
    // past the note at the top of the jobs, the bracket above the first project and the column names of the skills
    const i = { readme: file.lines.length - 1, experience: 1, projects: 2, skills: 1 }[file.id] ?? 0
    return { line: i, col: lineText(file.lines[i]).length }
  }, [file, places, rows])
  const moveTo = (line, col) => setPlaces((p) => ({ ...p, [active]: { line, col } }))

  /* ---- typing ---- */

  const stop = useMemo(() => {
    if (!run || run.id !== active) return null
    let left = run.n
    for (let r = 0; r < rows.length; r++) {
      const len = lineText(rows[r][1]).length
      if (left <= len) return { row: r, cut: left }
      left -= len + 1
    }
    return null
  }, [run, active, rows])
  const reach = stop ? rows[stop.row][1].b : Infinity

  const finish = useCallback(() => setRun(null), [])
  const running = run?.id
  useEffect(() => {
    if (!running || running !== active) return
    if (reduced()) return finish()
    const text = rows.map(([, l]) => lineText(l))
    const plan = makeSchedule(text, running === 'readme')
    let raf
    let t0
    const tick = (t) => {
      t0 ??= t
      const n = plan.at(t - t0)
      if (n >= plan.total) return finish()
      setRun((r) => (r && r.n !== n ? { ...r, n } : r))
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running, active, finish])

  /* ---- opening, closing and moving files ---- */

  const open = useCallback(
    (id) => {
      setTabs((t) => (t.includes(id) ? t : [...t, id]))
      setActive(id)
      setHover(null)
      setDrawer(false)
      if (seen.includes(id)) setRun(null)
      else {
        setSeen((x) => [...x, id])
        setRun(typing && !reduced() ? { id, n: 0 } : null)
      }
    },
    [seen, typing]
  )
  const close = useCallback(
    (id) => {
      const i = tabs.indexOf(id)
      const rest = tabs.filter((x) => x !== id)
      setTabs(rest)
      if (id !== active) return active
      const next = rest[Math.min(i, rest.length - 1)] ?? null
      setActive(next)
      setHover(null)
      setRun(null)
      return next
    },
    [tabs, active]
  )

  const onFold = useCallback((b) => {
    setFolds((f) => {
      const next = new Set(f)
      if (!next.delete(b)) next.add(b)
      return next
    })
    setRun(null)
  }, [])
  const foldable = active === 'experience' ? Object.keys(labels).map(Number) : []
  const allFolded = foldable.length > 0 && foldable.every((b) => folds.has(b))

  const download = () => {
    const url = URL.createObjectURL(new Blob([fileText(file)], { type: `${file.mime};charset=utf-8` }))
    const a = document.createElement('a')
    a.href = url
    a.download = file.name
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  /* ---- the page around it ---- */

  useEffect(() => {
    setReady(true)
    const mq = window.matchMedia(PHONE)
    const onChange = () => {
      setPhone(mq.matches)
      if (!mq.matches) setDrawer(false)
    }
    onChange()
    mq.addEventListener('change', onChange)
    const before = document.body.style.background
    document.body.style.background = getComputedStyle(rootRef.current).getPropertyValue('--editor')
    return () => {
      mq.removeEventListener('change', onChange)
      document.body.style.background = before
    }
  }, [])

  // the drawer takes the keyboard while it is open and gives it back when it closes
  const wasOpen = useRef(false)
  useEffect(() => {
    if (drawer) rootRef.current.querySelector('[role="tree"] [tabindex="0"]')?.focus()
    else if (wasOpen.current) filesRef.current?.focus({ preventScroll: true })
    wasOpen.current = drawer
  }, [drawer])

  /* ---- one entry on both sides ---- */

  const hot = !file ? null : stop ? reach : (hover ?? file.lines[pos.line].b)

  // The ribbon joins the lines of the lit entry to the block made from them.
  const draw = useCallback(() => {
    const path = ribbonRef.current
    const src = sourceRef.current
    const pre = previewRef.current
    if (!path || !src || !pre) return
    const box = path.ownerSVGElement.getBoundingClientRect()
    const lit = src.querySelectorAll('[data-hot]')
    const block = pre.querySelector(`[data-b="${path.dataset.hot}"]`)
    const was = pre.querySelector('[data-lit]')
    if (was !== block) was?.removeAttribute('data-lit')
    block?.setAttribute('data-lit', '')
    if (!lit.length || !block || !box.width) return path.setAttribute('d', '')
    const clamp = (y) => Math.min(box.height, Math.max(0, y - box.top))
    const a1 = clamp(lit[0].getBoundingClientRect().top)
    const a2 = clamp(lit[lit.length - 1].getBoundingClientRect().bottom)
    const r = block.getBoundingClientRect()
    const spill = parseFloat(getComputedStyle(block).getPropertyValue('--spill')) || 0
    const b1 = clamp(r.top - spill)
    const b2 = clamp(r.bottom + spill)
    // nothing to join when either end is out of sight
    if (a2 - a1 < 1 || b2 - b1 < 1) return path.setAttribute('d', '')
    // a scrollbar that takes up room would leave a gap, so the band starts at its inner edge
    const x = src.clientWidth - src.offsetWidth
    const w = box.width
    const m = w / 2
    path.setAttribute('d', `M${x},${a1}H0C${m},${a1} ${m},${b1} ${w},${b1}V${b2}C${m},${b2} ${m},${a2} 0,${a2}H${x}Z`)
  }, [])
  useLayout(draw)
  useEffect(() => {
    const ro = new ResizeObserver(draw)
    for (const el of [sourceRef.current, previewRef.current]) if (el) ro.observe(el)
    document.fonts?.ready.then(draw)
    return () => ro.disconnect()
  }, [draw, active])

  // Scrolling one side brings the other to the same entry.
  const follow = (from) => {
    draw()
    const src = sourceRef.current
    const pre = previewRef.current
    if (from === 'source' && src) scrolls.current[active] = { ...scrolls.current[active], source: src.scrollTop }
    if (from === 'preview' && pre) scrolls.current[active] = { ...scrolls.current[active], preview: pre.scrollTop }
    if (leader.current !== from || !src?.clientHeight || !pre?.clientHeight) return
    const [lead, other] = from === 'source' ? [src, pre] : [pre, src]
    const max = lead.scrollHeight - lead.clientHeight
    if (max < 1) return
    const spans = (pane) => {
      const top = pane.getBoundingClientRect().top - pane.scrollTop
      const out = new Map()
      for (const el of pane.querySelectorAll('[data-b]')) {
        const r = el.getBoundingClientRect()
        const old = out.get(el.dataset.b)
        out.set(el.dataset.b, [old ? old[0] : r.top - top, r.bottom - top])
      }
      return out
    }
    const a = spans(lead)
    const b = spans(other)
    const pts = [[0, 0]]
    const add = (x, y) => {
      const [px, py] = pts[pts.length - 1]
      if (x > px) pts.push([x, Math.max(y, py)])
    }
    for (const [k, [x1, x2]] of a) {
      const o = b.get(k)
      if (!o) continue
      add(x1, o[0])
      add(x2, o[1])
    }
    add(lead.scrollHeight, other.scrollHeight)
    // the line both sides agree on moves from the top of the pane to its foot, so both reach their ends together
    const share = Math.min(1, lead.scrollTop / max)
    const y = lead.scrollTop + share * lead.clientHeight
    const found = pts.findIndex((p) => p[0] >= y)
    const i = found < 0 ? pts.length - 1 : Math.max(1, found)
    const [x1, y1] = pts[i - 1]
    const [x2, y2] = pts[i]
    other.scrollTop = y1 + ((y - x1) / (x2 - x1)) * (y2 - y1) - share * other.clientHeight
  }
  const lead = (which) => {
    const set = () => (leader.current = which)
    return { onWheel: set, onTouchStart: set, onPointerDown: set, onKeyDownCapture: set, onScroll: () => follow(which) }
  }
  // each file is found again where it was left
  useLayout(() => {
    const at = scrolls.current[active] || {}
    leader.current = null
    if (sourceRef.current) sourceRef.current.scrollTop = at.source || 0
    if (previewRef.current) previewRef.current.scrollTop = at.preview || 0
  }, [active, view])

  const over = (e) => {
    if (e.pointerType !== 'mouse') return
    const b = e.target.closest('[data-b]')
    setHover(b ? Number(b.dataset.b) : null)
  }
  const out = () => setHover(null)

  // keeps the cursor's line in sight without moving anything but this pane
  const wantSight = useRef(false)
  useLayout(() => {
    if (!wantSight.current) return
    wantSight.current = false
    const pane = sourceRef.current
    const line = pane?.querySelector(`[data-line="${pos.line}"]`)
    if (!line) return
    const p = pane.getBoundingClientRect()
    const r = line.getBoundingClientRect()
    if (r.top < p.top + 8) pane.scrollTop += r.top - p.top - 8
    else if (r.bottom > p.bottom - 8) pane.scrollTop += r.bottom - p.bottom + 8
  }, [pos])

  const onSourceClick = (e) => {
    if (e.target.closest('button') || !window.getSelection().isCollapsed) return
    const el = e.target.closest('[data-line]')
    if (!el) return
    if (stop) return finish()
    const line = Number(el.dataset.line)
    if (el.dataset.fold === 'shut') onFold(Number(el.dataset.b))
    const text = lineText(file.lines[line])
    let node
    let offset
    if (document.caretPositionFromPoint) {
      const c = document.caretPositionFromPoint(e.clientX, e.clientY)
      node = c?.offsetNode
      offset = c?.offset
    } else if (document.caretRangeFromPoint) {
      const c = document.caretRangeFromPoint(e.clientX, e.clientY)
      node = c?.startContainer
      offset = c?.startOffset
    }
    const box = el.querySelector(`.${s.code}`)
    let col = text.length
    if (node && box.contains(node)) {
      const range = document.createRange()
      range.setStart(box, 0)
      range.setEnd(node, offset)
      col = Math.min(text.length, range.toString().length)
    }
    moveTo(line, col)
  }

  const onSourceKey = (e) => {
    if (e.target !== e.currentTarget || e.altKey || e.metaKey || e.shiftKey) return
    const keys = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Home', 'End', 'Enter']
    if (!keys.includes(e.key) || (e.ctrlKey && e.key !== 'Home' && e.key !== 'End')) return
    e.preventDefault()
    if (stop) return finish()
    const r = rows.findIndex(([i]) => i === pos.line)
    const text = lineText(rows[r][1])
    const to = (row, col) => {
      wantSight.current = true
      const [i, line] = rows[row]
      const points = stops(lineText(line))
      moveTo(i, points.filter((x) => x <= col).at(-1))
    }
    const all = stops(text)
    const here = all.findIndex((x) => x >= pos.col)
    if (e.key === 'Enter') return labels[rows[r][1].b] && active === 'experience' && onFold(rows[r][1].b)
    if (e.key === 'ArrowUp') to(Math.max(0, r - 1), pos.col)
    if (e.key === 'ArrowDown') to(Math.min(rows.length - 1, r + 1), pos.col)
    if (e.key === (rtl ? 'ArrowRight' : 'ArrowLeft')) here > 0 ? to(r, all[here - 1]) : r > 0 && to(r - 1, Infinity)
    if (e.key === (rtl ? 'ArrowLeft' : 'ArrowRight')) here < all.length - 1 ? to(r, all[here + 1]) : r < rows.length - 1 && to(r + 1, 0)
    if (e.key === 'Home') to(e.ctrlKey ? 0 : r, 0)
    if (e.key === 'End') to(e.ctrlKey ? rows.length - 1 : r, Infinity)
  }

  // a click on something read puts the cursor on the line that says it
  const onPreviewClick = (e) => {
    if (stop) return finish()
    if (e.target.closest('a, button') || !window.getSelection().isCollapsed) return
    const b = e.target.closest('[data-b]')
    if (!b || phone) return
    const i = file.lines.findIndex((l) => l.b === Number(b.dataset.b) && lineText(l))
    if (i < 0) return
    wantSight.current = true
    moveTo(i, lineText(file.lines[i]).length)
  }

  const colors = {}
  for (const k of COLORS) if (HEX.test(settings?.colors?.[k] || '')) colors[`--${k}`] = settings.colors[k]

  const line = stop ? rows[stop.row][0] : pos.line
  const col = stop ? stop.cut : pos.col
  const pressed = phone && view === 'both' ? 'preview' : view

  return (
    <div ref={rootRef} className={`${s.root} ${code.variable} ${sans.variable}`} style={colors}>
      <div className={s.app} data-view={view} data-file={active || undefined}>
        <Tree name={resume.basics.name} files={files} active={active} seen={seen} open={open} drawer={drawer} phone={phone} onClose={() => setDrawer(false)} />
        {drawer && <div className={s.shade} onClick={() => setDrawer(false)} />}

        <main className={s.main} inert={drawer}>
          <div className={s.top}>
            <button ref={filesRef} type="button" className={s.files} aria-expanded={drawer} onClick={() => setDrawer(true)}>
              <span aria-hidden="true">
                <i />
                <i />
                <i />
              </span>
              Files
            </button>
            <Tabs files={files} tabs={tabs} active={active} open={open} close={close} setTabs={setTabs} />
          </div>

          {active !== 'readme' && <h1 className={s.hide}>{resume.basics.name}</h1>}
          {file ? (
            <div className={s.panes} role="tabpanel" id="editor-panel" aria-labelledby={`tab-${active}`}>
              <section ref={previewRef} className={s.preview} aria-label={`${file.name}, preview`} tabIndex={0} dir={rtl ? 'rtl' : undefined} onPointerOver={over} onPointerLeave={out} onClick={onPreviewClick} {...lead('preview')}>
                <Preview key={active} file={file} reach={reach} cut={active === 'readme' ? stop?.cut : undefined} open={open} only={view === 'preview'} />
              </section>
              <svg className={s.ribbon} aria-hidden="true">
                <path ref={ribbonRef} data-hot={hot} />
              </svg>
              <Source
                key={`${active}-source`}
                ref={sourceRef}
                file={file}
                rows={rows}
                stop={stop}
                pos={pos}
                hot={hot}
                folds={folds}
                labels={active === 'experience' ? labels : undefined}
                onFold={onFold}
                rtl={rtl}
                onPointerOver={over}
                onPointerLeave={out}
                onClick={onSourceClick}
                onKeyDown={onSourceKey}
                {...lead('source')}
              />
            </div>
          ) : (
            <div className={s.none}>
              <p>No file is open. Pick one:</p>
              <ul>
                {files.map((f) => (
                  <li key={f.id} data-file={f.id}>
                    <button type="button" onClick={() => open(f.id)}>
                      {f.name}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <footer className={s.status}>
            {file && (
              <>
                <p className={s.where}>
                  Line {line + 1}, column {col + 1}
                </p>
                <p className={s.format}>{file.format}</p>
                {foldable.length > 0 && (
                  <button type="button" className={s.act} data-source-only="" onClick={() => setFolds(new Set(allFolded ? [] : foldable))}>
                    {allFolded ? 'Unfold all' : 'Fold all'}
                  </button>
                )}
                <button type="button" className={s.act} onClick={download} aria-label={`Download ${file.name}`}>
                  Download
                </button>
                <div className={s.switch} role="group" aria-label="Show">
                  {VIEWS.map((v) => (
                    <button key={v} type="button" data-v={v} aria-pressed={pressed === v} onClick={() => setView(v)}>
                      {v[0].toUpperCase() + v.slice(1)}
                    </button>
                  ))}
                </div>
              </>
            )}
          </footer>
        </main>
      </div>

      {/* Every file in reading form, one after another, for when scripts do not run. The editor removes it once it works. */}
      {!ready && (
        <div className={s.plain} dir={rtl ? 'rtl' : undefined}>
          {files.map((f) => (
            <div key={f.id} id={`${f.id}-file`} data-file={f.id}>
              <Preview file={f} />
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
