import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { fonts } from './fonts'
import { model, newest } from './model'
import { Mini } from './Plant'
import { Sheet } from './Sheet'
import s from './herbarium.module.css'

const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i
const COLOURS = ['folder', 'sheet', 'ink', 'leaf', 'petal', 'stamp']
const NONE = new Set()

export default function Herbarium({ resume, settings }) {
  // Work that has not ended is counted to the newest date in the résumé until the browser can say what
  // day it is, so the page made during the build and the first one drawn agree.
  const [now, setNow] = useState(() => newest(resume))
  const { sheets, groups, name, rtl } = useMemo(() => model(resume, settings, now), [resume, settings, now])
  const [live, setLive] = useState(false)
  const [calm, setCalm] = useState(false)
  const [touch, setTouch] = useState(false)
  const [here, setHere] = useState(sheets[0].key)
  const [opened, setOpened] = useState({}) // what has been looked at, sheet by sheet: it stays open
  const [all, setAll] = useState(settings?.open === true)
  const [looking, setLooking] = useState('')
  const [peek, setPeek] = useState(null)
  const root = useRef(null)
  const nav = useRef(null)
  const focus = useRef(false)

  const colours = {}
  for (const k of COLOURS) if (HEX.test(settings?.colors?.[k] || '')) colours[`--${k}`] = settings.colors[k]
  const desk = colours['--folder'] || '#d8cdb4'

  const turn = useCallback(
    (key, move) => {
      if (!sheets.some((x) => x.key === key)) return
      focus.current = Boolean(move)
      setPeek(null)
      setLooking('')
      setHere(key)
    },
    [sheets]
  )
  const onTurn = useCallback(
    (e, key, move = true) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.button > 0) return
      e.preventDefault()
      turn(key, move)
    },
    [turn]
  )

  useEffect(() => {
    const read = () => {
      const key = decodeURIComponent(window.location.hash.slice(1))
      if (key) turn(key)
    }
    const still = window.matchMedia('(prefers-reduced-motion: reduce)')
    const coarse = window.matchMedia('(hover: none)')
    const quiet = () => {
      setCalm(still.matches)
      if (still.matches) setAll(true)
    }
    const finger = () => setTouch(coarse.matches)
    const d = new Date()
    setNow(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`)
    quiet()
    finger()
    read()
    setLive(true)
    still.addEventListener('change', quiet)
    coarse.addEventListener('change', finger)
    window.addEventListener('hashchange', read)
    return () => {
      still.removeEventListener('change', quiet)
      coarse.removeEventListener('change', finger)
      window.removeEventListener('hashchange', read)
    }
    // the sheets keep their names when the date changes, so this runs once
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    const before = document.body.style.background
    document.body.style.background = desk
    return () => {
      document.body.style.background = before
    }
  }, [desk])

  // after a turn: the top of the sheet, its address, its tab in view, and the keyboard on the new sheet
  const first = useRef(true)
  useEffect(() => {
    if (!live) return
    const centre = (behavior) => {
      const tab = nav.current?.querySelector('[aria-current]')
      if (tab) nav.current.scrollTo({ left: tab.offsetLeft - nav.current.clientWidth / 2 + tab.offsetWidth / 2, behavior })
    }
    centre(calm || first.current ? 'auto' : 'smooth')
    if (first.current) document.fonts?.ready.then(() => centre('auto')) // the tabs change width when their typeface arrives
    if (first.current) {
      first.current = false
      return
    }
    window.history.replaceState(window.history.state, '', window.location.pathname + window.location.search + (here === sheets[0].key ? '' : `#${here}`))
    window.scrollTo(0, 0)
    if (focus.current) root.current.querySelector(`#${CSS.escape(here)}`)?.focus({ preventScroll: true })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [here, live])

  const at = Math.max(0, sheets.findIndex((x) => x.key === here))
  useEffect(() => {
    const onKey = (e) => {
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) return
      const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key]
      const next = step && sheets[at + (rtl ? -step : step)]
      if (next) turn(next.key, !e.target.closest?.('nav'))
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [sheets, at, rtl, turn])

  const onLook = useCallback(
    (id) => {
      setLooking(id)
      setOpened((old) => (old[here]?.has(id) ? old : { ...old, [here]: new Set(old[here]).add(id) }))
    },
    [here]
  )
  const onAll = () => {
    setLooking('')
    if (all) setOpened({})
    setAll(!all)
  }

  // hovering a tab, or reaching it by keyboard, holds its sheet up for a look
  const hold = (e, sheet) => {
    if (sheet.key === here || (e.type === 'pointerenter' ? e.pointerType !== 'mouse' : !e.target.matches(':focus-visible'))) return
    const r = e.currentTarget.getBoundingClientRect()
    const o = root.current.getBoundingClientRect()
    const x = r.left - o.left + r.width / 2
    setPeek({ key: sheet.key, x: Math.min(o.width - 116, Math.max(116, x)), y: r.top - o.top })
  }
  const held = peek && sheets.find((x) => x.key === peek.key)

  return (
    <div ref={root} className={`${s.root} ${fonts}`} style={colours} dir={rtl ? 'rtl' : 'ltr'} data-live={live ? '' : undefined}>
      <noscript>
        <style>{`.${s.root} *{animation-duration:0s!important;animation-delay:0s!important}`}</style>
      </noscript>
      <main className={s.folder}>
        {(live ? [sheets[at]] : sheets).map((x) => (
          <Sheet
            key={x.key}
            sheet={x}
            name={name}
            live={live}
            growing={live && !calm}
            flip={rtl}
            touch={touch}
            opened={opened[x.key] || NONE}
            all={all}
            looking={looking}
            onLook={onLook}
            onAll={onAll}
            onTurn={onTurn}
            next={sheets[sheets.indexOf(x) + 1]}
          />
        ))}
      </main>
      <p className={s.sr} aria-live="polite">
        {live ? `Sheet ${at + 1} of ${sheets.length}, ${sheets[at].tab}: ${sheets[at].full}` : ''}
      </p>

      {sheets.length > 1 && (
        <nav ref={nav} className={s.tabs} data-dense={sheets.length > 18 ? '' : undefined} aria-label="Sheets in this folder" onPointerLeave={() => setPeek(null)}>
          <ul>
            {groups.map((g) => (
              <li key={g.id} data-many={g.sheets.length > 1 ? '' : undefined}>
                {g.sheets.length > 1 && <span className={s.divider}>{g.name}</span>}
                {g.sheets.map((x) => (
                  <a
                    key={x.key}
                    href={`#${x.key}`}
                    aria-current={x.key === here ? 'page' : undefined}
                    aria-label={g.sheets.length > 1 ? `${g.name} ${x.nth}: ${x.full}` : undefined}
                    onClick={(e) => onTurn(e, x.key, false)}
                    onPointerEnter={(e) => hold(e, x)}
                    onFocus={(e) => hold(e, x)}
                    onBlur={() => setPeek(null)}
                  >
                    {g.sheets.length > 1 ? x.nth : g.name}
                  </a>
                ))}
              </li>
            ))}
          </ul>
        </nav>
      )}
      {held && (
        <div className={s.peek} style={{ left: peek.x, top: peek.y }} aria-hidden="true">
          <Mini sheet={held} flip={rtl} />
          <p>{held.full}</p>
        </div>
      )}
    </div>
  )
}
