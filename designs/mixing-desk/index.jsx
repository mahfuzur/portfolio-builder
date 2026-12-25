import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Bank, { Paints } from './Bank'
import Master from './Master'
import Rack from './Rack'
import Sheet from './Sheet'
import { fonts } from './fonts'
import { build, list, pen } from './model'
import { useDesk } from './useDesk'
import bank from './bank.module.css'
import master from './master.module.css'
import rack from './rack.module.css'
import sheet from './sheet.module.css'
import s from './desk.module.css'

const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i
const COLORS = { console: '#1e2023', tape: '#efe6cf', amber: '#ffb347', green: '#63d37e', red: '#e5484d', legend: '#a9afb5' }

// with scripts off nothing turns: the sheet prints in full, the rack stands open and every bank is on show
const unscripted =
  `.${sheet.story}{display:block!important}.${sheet.paper}{position:static!important;overflow:visible!important}` +
  `@media(min-width:1100px){.${s.desk}[data-bank]{grid-template:'tape tape tape' auto 'bank master sheet' auto/minmax(0,1fr) 236px minmax(320px,32%)!important}.${bank.bank},.${master.master}{align-self:start!important;position:sticky;top:12px}}.${s.tape}{position:relative!important;bottom:auto!important}@media(min-width:640px){.${bank.strip},.${bank.blank},.${bank.legend}{display:flex!important;grid-row:var(--all)!important}}.${bank.strip}{display:flex!important}.${bank.pages},.${bank.how},.${master.selector},.${master.switch},.${master.rack},.${master.jump}{display:none!important}` +
  `.${rack.rack}{display:block!important;position:static!important;width:auto!important;max-width:none!important;height:auto!important;max-height:none!important;grid-column:1/-1;transform:none!important}.${rack.head} button{display:none}`

function Desk({ m, sweep }) {
  const desk = useDesk(m, sweep)
  const { root, patch, recall } = desk
  const [side, setSide] = useState(m.patches[0]?.side || 'jobs')
  const [page, setPage] = useState(0)
  const paper = useRef(null)
  const box = useRef(null)
  const left = useRef({}) // where each side of the switch was last set
  const keep = useRef(null) // the line that was pressed, and where it was on the screen

  const line = useCallback((id) => root.current.querySelector(`[data-line="${id}"]`), [root])

  const pick = useCallback(
    (p, fromSheet) => {
      keep.current = { id: p.id, top: fromSheet ? line(p.id).getBoundingClientRect().top : null }
      left.current[p.side] = p
      setSide(p.side)
      recall(p)
    },
    [line, recall],
  )
  const flip = (to) => {
    if (to === side) return
    pick(left.current[to] || m.patches.find((p) => p.side === to))
  }

  // Opening one story closes another, so a pressed line would slide away: hold it where it was. A patch set from the
  // master brings its line into view, unless the sheet is a long way down the page (then the master has a link to it).
  useEffect(() => {
    const k = keep.current
    keep.current = null
    if (!k) return
    const el = line(k.id)
    const own = getComputedStyle(paper.current).overflowY !== 'visible'
    const scroller = own ? paper.current : window
    const top = el.getBoundingClientRect().top
    if (k.top !== null) return scroller.scrollBy({ top: top - k.top, behavior: 'instant' })
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const behavior = calm ? 'instant' : 'smooth'
    if (own) scroller.scrollTo({ top: Math.max(0, scroller.scrollTop + top - scroller.getBoundingClientRect().top - 95), behavior })
    else if (window.innerWidth >= 640 && (top < 0 || top > window.innerHeight * 0.7)) scroller.scrollBy({ top: top - 90, behavior })
  }, [patch, line])

  const toStory = (e) => {
    e.preventDefault()
    const el = line(patch.id)
    el.scrollIntoView({ block: 'start', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' })
    el.querySelector('button').focus({ preventScroll: true })
  }

  const used = patch ? patch.on.map((i) => m.strips[i].label) : []
  const spoken = patch ? `Patch: ${patch.title}. ${patch.id === 'intro' ? '' : used.length ? `Skills used: ${list(used)}.` : m.strips.length ? 'It names no skill on this desk.' : ''}` : ''
  const single = m.patches.length < 2
  return (
    <main ref={root} className={`${s.room} ${fonts}`} dir={m.rtl ? 'rtl' : undefined}>
      <noscript>
        <style>{unscripted}</style>
      </noscript>
      <Paints />
      <div className={s.desk} data-bank={m.strips.length ? '' : undefined} data-single={single ? '' : undefined} data-sheet={m.patches.length || m.notes.length ? '' : undefined}>
        <header className={s.tape} data-alone={m.lead || m.role.length ? undefined : ''}>
          <h1 style={{ '--pen': pen(m.name, 1).toFixed(4) }}>{m.name}</h1>
          {(m.lead || m.role.length > 0) && (
            <div>
              {m.role.length > 0 && <p className={s.role}>{m.role.join(', ')}</p>}
              {m.lead && <p className={s.lead} data-long={m.lead.length > 130 ? '' : undefined}>{m.lead}</p>}
            </div>
          )}
        </header>
        {(m.patches.length > 0 || m.links.length > 0 || m.schools.length > 0) && <Master m={m} desk={desk} side={side} flip={flip} pick={pick} toStory={toStory} openRack={() => box.current.showModal()} />}
        {m.strips.length > 0 && <Bank m={m} desk={desk} page={page} setPage={setPage} />}
        {(m.patches.length > 0 || m.notes.length > 0) && <Sheet m={m} patch={patch} pick={pick} scroller={paper} />}
        {m.schools.length > 0 && <Rack m={m} box={box} />}
      </div>
      <p className={s.spoken} role="status">
        {desk.live.current.swept ? spoken : ''}
      </p>
    </main>
  )
}

export default function MixingDesk({ resume, settings }) {
  const m = useMemo(() => build(resume, settings), [resume, settings])
  const colors = Object.fromEntries(Object.entries(COLORS).map(([k, own]) => [`--${k}`, HEX.test(settings?.colors?.[k]) ? settings.colors[k] : own]))
  useEffect(() => {
    const before = document.body.style.background
    document.body.style.background = '#0c0d0f'
    return () => {
      document.body.style.background = before
    }
  }, [])
  return (
    <div style={{ display: 'contents', ...colors }}>
      <Desk key={m.name} m={m} sweep={settings?.sweep !== false} />
    </div>
  )
}
