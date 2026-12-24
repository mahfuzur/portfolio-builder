import { useEffect, useMemo, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { fontVars } from './fonts'
import { Account, LEAF } from './Leaves'
import { buildFile, KINDS } from './model'
import { lift, turnLeaves, turnSingle, unfold } from './motion'
import s from './casefile.module.css'

const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i
const COLORS = ['folder', 'paper', 'ink', 'stamp', 'pencil', 'desk']

// With scripts off, and in print, there is no folder to work: every report and account runs down the
// page under its tab name.
const FLAT = `
.${s.desk}{display:block;height:auto;min-height:0;padding:16px}
.${s.folder}{display:block;max-width:760px;margin:0 auto;animation:none;min-height:0;transform:none}
.${s.stage}{display:block;min-height:0;overflow:visible}
.${s.section}{display:block;margin-bottom:32px;overflow:visible;height:auto}
.${s.spread}{display:block}
.${s.folder}::before,.${s.folder}::after{display:none}
.${s.group},.${s.entries}>li,.${s.account},.${s.certificate}{break-inside:avoid}
.${s.leaf}{display:block;min-height:0;height:auto;overflow:visible;animation:none;transform:none;margin-bottom:12px}
.${s.flatName},.${s.accounts}{display:block}
.${s.cover},.${s.tabs},.${s.pager},.${s.sleeves},.${s.contents},.${s.leaf}[data-type=tail],.${s.leaf}[data-type=contents],.${s.leaf}[data-type=sleeves],.${s.leafStamp}{display:none}
`.replace(/[;}]/g, '!important$&') // over the folder's own rules, whatever the width

const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

export default function CaseFile({ resume, settings }) {
  const file = useMemo(() => buildFile(resume, settings), [resume, settings])
  const [at, setAt] = useState({ sec: 0, spr: 0 }) // the spread the file lies open at
  const [leaf, setLeaf] = useState(0) // on a phone: which leaf of the section is showing
  const [open, setOpen] = useState(null) // the exhibit that has been taken out
  const [focus, setFocus] = useState(0) // the tab the arrow keys have reached
  const [opened, setOpened] = useState(settings?.opening === false)
  const root = useRef(null)
  const stage = useRef(null)
  const panels = useRef([])
  const tabs = useRef([])
  const holder = useRef(null)
  const cut = useRef(null) // ends whatever is folding now

  const { sections, exhibits } = file
  const section = sections[at.sec]

  const colors = {}
  for (const k of COLORS) if (HEX.test(settings?.colors?.[k] || '')) colors[`--${k}`] = settings.colors[k]

  // how the file folds at this width: Y (spine upright), X (spine across), or one leaf at a time
  const fold = () => getComputedStyle(stage.current).getPropertyValue('--fold').trim()
  const leavesOf = (sec, spr) => [...panels.current[sec].querySelectorAll(`[data-spread="${spr}"]`)]

  const go = (sec, spr = 0, then) => {
    cut.current?.()
    if (sec === at.sec && spr === at.spr) {
      if (open !== null) flushSync(() => setOpen(null))
      if (fold() === 'one') panels.current[sec].scrollTo({ left: 0 })
      return then?.()
    }
    const how = calm() ? 'none' : fold()
    const forward = sec > at.sec || (sec === at.sec && spr > at.spr)
    const put = (list) => list.map((n) => lift(n, stage.current))
    flushSync(() => setOpened(true))
    const before = how === 'one' ? lift(leavesOf(at.sec, Math.floor(leaf / 2))[leaf % 2], stage.current) : how !== 'none' && put(leavesOf(at.sec, at.spr))
    flushSync(() => {
      setOpen(null)
      setAt({ sec, spr })
      setFocus(sec)
      setLeaf(spr * 2)
    })
    if (stage.current.getBoundingClientRect().top < 0) window.scrollTo(0, 0)
    if (fold() === 'one') leavesOf(sec, spr)[0].scrollIntoView({ inline: 'start', block: 'nearest', behavior: 'instant' })
    const done = () => {
      cut.current = null
      then?.()
    }
    if (how === 'none') return done()
    const plan = { before, forward, mirrored: file.rtl, gap: Math.max(1, Math.abs(sec - at.sec)), axis: how }
    if (how === 'one') cut.current = turnSingle(stage.current, { ...plan, after: lift(leavesOf(sec, spr)[0], stage.current) }, done)
    else cut.current = turnLeaves(stage.current, { ...plan, after: put(leavesOf(sec, spr)) }, done)
  }

  // the sleeve an exhibit sits in on the spread now showing
  const sleeveOf = (i) => [...stage.current.querySelectorAll(`.${s.spread}[data-current] [data-sleeve="${i}"]`)][0]

  const take = (i) => {
    cut.current?.()
    const sleeve = sleeveOf(i)
    if (!sleeve) return bring(i)
    if (fold() === 'one') sleeve.closest(`.${s.leaf}`).scrollIntoView({ inline: 'start', block: 'nearest', behavior: 'instant' })
    flushSync(() => {
      setOpened(true)
      setLeaf(at.spr * 2 + 1)
      setOpen(i)
    })
    const sheet = holder.current.querySelector(`.${s.account}`)
    sheet.focus({ preventScroll: true })
    if (fold() !== 'one') sheet.scrollIntoView({ block: 'nearest', behavior: calm() ? 'instant' : 'smooth' })
    if (calm()) return
    cut.current = unfold(holder.current, sheet, sleeve.querySelector(`.${s.item}`), false, () => (cut.current = null))
  }
  // from a reference elsewhere in the file: turn to the exhibit's own sleeve first
  const bring = (i) => {
    const sec = sections.findIndex((x) => x.id === 'exhibits')
    if (sec >= 0) go(sec, Math.floor(i / 4), () => latest.current.take(i))
  }
  const putBack = () => {
    if (open === null) return
    cut.current?.()
    const sleeve = sleeveOf(open)
    const finish = () => {
      cut.current = null
      const had = holder.current?.contains(document.activeElement)
      flushSync(() => setOpen(null))
      if (had) sleeve?.focus({ preventScroll: true })
    }
    if (calm() || !sleeve) return finish()
    cut.current = unfold(holder.current, holder.current.querySelector(`.${s.account}`), sleeve.querySelector(`.${s.item}`), true, finish)
  }
  const act = { go, take, bring, putBack }
  const latest = useRef(act)
  useEffect(() => {
    latest.current = act
  })

  useEffect(() => {
    const onKey = (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.target.closest?.('input, textarea, select, [contenteditable]')) return
      if (e.key === 'Escape') latest.current.putBack()
      else if (/^[1-9]$/.test(e.key) && Number(e.key) <= sections.length) latest.current.go(Number(e.key) - 1)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [sections])

  useEffect(() => () => cut.current?.(), [])

  useEffect(() => {
    const before = document.body.style.background
    document.body.style.background = getComputedStyle(root.current).getPropertyValue('--desk')
    return () => {
      document.body.style.background = before
    }
  }, [])

  const onTabKey = (e) => {
    const step = { ArrowDown: 1, ArrowUp: -1, ArrowRight: file.rtl ? -1 : 1, ArrowLeft: file.rtl ? 1 : -1 }[e.key]
    const n = sections.length
    const to = step ? (focus + step + n) % n : e.key === 'Home' ? 0 : e.key === 'End' ? n - 1 : -1
    if (to < 0) return
    e.preventDefault()
    setFocus(to)
    tabs.current[to].focus()
  }

  // a sideways swipe on a phone
  const onSwipe = (e) => {
    const n = Math.round(Math.abs(e.currentTarget.scrollLeft) / e.currentTarget.clientWidth)
    if (n === leaf || cut.current) return
    setLeaf(n)
    setAt((a) => ({ ...a, spr: Math.floor(n / 2) }))
  }
  const swipeTo = (n) =>
    leavesOf(at.sec, Math.floor(n / 2))[n % 2].scrollIntoView({ inline: 'start', block: 'nearest', behavior: calm() ? 'instant' : 'smooth' })

  const spreads = section.spreads.length
  const pages = [
    { cls: s.wide, i: at.spr, n: spreads, to: (i) => go(at.sec, i), unit: 'Spread' },
    { cls: s.narrow, i: leaf, n: section.count, to: swipeTo, unit: 'Leaf' },
  ]

  return (
    <main ref={root} className={`${s.desk} ${fontVars}`} dir={file.rtl ? 'rtl' : 'ltr'} style={colors}>
      <noscript>
        <style dangerouslySetInnerHTML={{ __html: FLAT }} />
      </noscript>
      <style media="print" dangerouslySetInnerHTML={{ __html: FLAT }} />

      <div className={`${s.folder} ${opened ? '' : s.opening}`} style={{ '--turned': at.sec, '--left': sections.length - 1 - at.sec }}>
        <div className={s.tabs} role="tablist" aria-label="Sections of the file" onKeyDown={onTabKey}>
          {sections.map((x, i) => (
            <button
              key={x.id}
              ref={(n) => {
                tabs.current[i] = n
              }}
              type="button"
              role="tab"
              id={`cf-tab-${x.id}`}
              aria-controls={`cf-${x.id}`}
              aria-selected={i === at.sec}
              tabIndex={i === focus ? 0 : -1}
              className={s.tab}
              onClick={() => go(i)}
            >
              <span>
                <i aria-hidden="true">{i + 1}</i>
                {x.label}
              </span>
            </button>
          ))}
        </div>

        <div ref={stage} className={s.stage}>
          {sections.map((x, i) => (
            <section
              key={x.id}
              id={`cf-${x.id}`}
              ref={(n) => {
                panels.current[i] = n
              }}
              role="tabpanel"
              aria-labelledby={`cf-tab-${x.id}`}
              className={s.section}
              data-current={i === at.sec || undefined}
              onScroll={i === at.sec ? onSwipe : undefined}
            >
              <p className={s.flatName}>{x.label}</p>
              {x.spreads.map((pair, n) => {
                const here = i === at.sec && n === at.spr
                return (
                  <div key={n} className={s.spread} data-current={here || undefined}>
                    {pair.map((l, side) => {
                      const Leaf = LEAF[l.type]
                      const out = here && open !== null && l.items?.some((e) => e.i === open) && (l.type === 'sleeves' || l.type === 'contents')
                      return (
                        <div key={side} className={`${s.leaf} ${side ? s.second : s.first}`} data-type={l.type} data-spread={n}>
                          <div className={s.lies} inert={out}>
                            <Leaf leaf={l} file={file} sec={i} act={act} open={here ? open : null} />
                          </div>
                          {out && (
                            <div ref={holder} className={s.holder}>
                              <article className={s.account} data-kind={exhibits[open].kind} tabIndex={-1} aria-label={`Exhibit ${exhibits[open].letter}, ${KINDS[exhibits[open].kind]}: ${exhibits[open].name}`}>
                                <Account x={exhibits[open]} history={sections.some((q) => q.id === 'history')} />
                              </article>
                              <button type="button" className={s.back} onClick={putBack}>
                                Put it back
                              </button>
                            </div>
                          )}
                        </div>
                      )
                    })}
                  </div>
                )
              })}
              {x.id === file.accountsIn && (
                <div className={s.accounts}>
                  {exhibits.map((e) => (
                    <article key={e.i} className={s.account} data-kind={e.kind}>
                      <Account x={e} history={sections.some((q) => q.id === 'history')} />
                    </article>
                  ))}
                </div>
              )}
            </section>
          ))}
        </div>

        {!opened && (
          <div className={s.cover} aria-hidden="true" onAnimationEnd={() => setOpened(true)}>
            <div className={s.coverLabel}>
              <b>{file.name}</b>
              {file.label && <span>{file.label}</span>}
            </div>
            <span className={s.coverStamp}>{file.initials}</span>
          </div>
        )}

        {pages.map(
          ({ cls, i, n, to, unit }) =>
            n > 1 && (
              <nav key={unit} className={`${s.pager} ${cls}`} data-away={open !== null || undefined} aria-label={`${section.label}, leaves`}>
                <button type="button" disabled={i === 0} onClick={() => to(i - 1)}>
                  Back
                </button>
                <span aria-live="polite">
                  {unit} {i + 1} of {n}
                </span>
                <button type="button" disabled={i === n - 1} onClick={() => to(i + 1)}>
                  Next
                </button>
              </nav>
            )
        )}
      </div>
    </main>
  )
}
