import { Fragment, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { fontVars } from './fonts'
import { random, sortPost } from './letters'
import { Circular, Letter, Reply } from './Letter'
import { openTimeline } from './opening'
import { Keys, Knife, Postmark, Stamp } from './Pieces'
import s from './letterbox.module.css'

const useBrowserLayout = typeof window === 'undefined' ? useEffect : useLayoutEffect
const HEX = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i
const COLORS = ['table', 'cream', 'manila', 'ink', 'red', 'blue']
const still = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

// The line a paper knife leaves: never quite straight, and the same each time for one envelope.
function cutLine(seed) {
  const rnd = random(seed + 3)
  const n = 34
  return Array.from({ length: n + 1 }, (_, i) => `${((i / n) * 100).toFixed(1)}% ${(4 + rnd() * 3.6).toFixed(1)}px`)
}

// The front of an envelope. Its top few pixels are a separate strip of the same paper, which the knife cuts off.
function Envelope({ row, read }) {
  const line = useMemo(() => cutLine(row.seed), [row.seed])
  const front = { clipPath: `polygon(${line.join(',')},100% 100%,0% 100%)` }
  const top = { clipPath: `polygon(-1% -2px,101% -2px,${[...line].reverse().join(',')})` }
  const kind = { 'data-kind': row.kind, 'data-tone': row.tone }
  return (
    <span className={s.envelope} aria-hidden="true" data-read={read ? '' : undefined} {...kind}>
      <span className={s.lining} data-lining={row.lining} {...kind} />
      <span className={s.front} style={front} {...kind}>
        <svg viewBox="0 0 100 100" preserveAspectRatio="none">
          <path d="M0 0L45 92Q50 98 55 92L100 0" vectorEffect="non-scaling-stroke" />
        </svg>
      </span>
      <span className={s.edge} data-edge="">
        <i style={top} {...kind} />
      </span>
      <span className={s.sliver} data-sliver="">
        <i style={top} {...kind} />
      </span>
    </span>
  )
}

export default function LetterBox({ resume, settings }) {
  const post = useMemo(() => sortPost(resume, settings), [resume, settings])
  const { groups, head, rtl, openFirst, count, letters, writeBack, last } = post
  const { name } = head
  const [live, setLive] = useState(false)
  const [phase, setPhase] = useState({}) // row id -> 'open' or 'closing'; a row not in here is shut
  const [read, setRead] = useState(() => new Set())
  const [bundle, setBundle] = useState(false)
  const root = useRef(null)
  const stage = useRef(null)
  const knife = useRef(null)
  const rest = useRef(null)
  const before = useRef({})
  const cuts = useRef(new Map()) // rows about to be opened, and how
  const running = useRef(new Map())
  const key = `letter-box:${name}`
  const remember = settings?.remember !== false

  const drop = useCallback((id) => {
    setPhase((p) => {
      const next = { ...p }
      delete next[id]
      return next
    })
  }, [])

  // A movement cut short jumps to its end, so nothing is ever left half folded.
  const settle = useCallback((id) => {
    const t = running.current.get(id)
    if (!t) return
    running.current.delete(id)
    t.tl.kill()
    t.tl.clean()
    if (t.closing) drop(id)
  }, [drop])

  const open = useCallback(
    (id, how) => {
      settle(id)
      cuts.current.set(id, how)
      setPhase((p) => ({ ...p, [id]: 'open' }))
      setRead((r) => {
        if (r.has(id)) return r
        const next = new Set(r).add(id)
        if (remember)
          try {
            localStorage.setItem(key, JSON.stringify([...next]))
          } catch {} // private windows may refuse; the letters still open
        return next
      })
    },
    [key, remember, settle]
  )

  const toggle = (id) => {
    if (phase[id] === 'open') {
      settle(id)
      setPhase((p) => ({ ...p, [id]: 'closing' }))
    } else open(id, { cut: !read.has(id), scroll: true })
  }

  // Take over from the plain page: seal everything, bring back what was read, and open the first letter.
  useBrowserLayout(() => {
    setLive(true)
    if (remember)
      try {
        const kept = JSON.parse(localStorage.getItem(key))
        if (Array.isArray(kept)) setRead(new Set(kept))
      } catch {}
  }, [key, remember])

  const started = useRef(false)
  useEffect(() => {
    if (!openFirst) return
    let on = true
    let timer
    const go = () => {
      if (!on || started.current) return
      started.current = true
      let was = []
      try {
        was = (remember && JSON.parse(localStorage.getItem(key))) || []
      } catch {}
      open(openFirst, { cut: !(Array.isArray(was) && was.includes(openFirst)), k: 1.4 })
    }
    if (still()) go()
    else
      Promise.race([document.fonts?.ready, new Promise((r) => setTimeout(r, 1500))]).then(() => {
        if (on) timer = setTimeout(go, 350)
      })
    return () => {
      on = false
      clearTimeout(timer)
    }
  }, [openFirst, key, remember, open])

  // React has drawn the row open; now show how it got there.
  useBrowserLayout(() => {
    const was = before.current
    before.current = phase
    for (const id of Object.keys(phase)) {
      if (phase[id] === was[id]) continue
      const strip = root.current.querySelector(`[data-row="${id}"]`)
      const hold = root.current.querySelector(`[data-hold="${id}"]`)
      const closing = phase[id] === 'closing'
      if (!strip || !hold || still()) {
        if (closing) drop(id)
        continue
      }
      const how = closing ? {} : cuts.current.get(id) || {}
      cuts.current.delete(id)
      const kind = strip.dataset.kind
      const tl = openTimeline({
        strip,
        hold,
        stage: stage.current,
        knife: knife.current,
        rest: rest.current,
        rtl,
        ...how,
        cut: Boolean(how.cut) && kind !== 'circular',
        onDone: () => {
          running.current.delete(id)
          if (closing) drop(id)
        },
      })
      running.current.set(id, { tl, closing })
      if (closing) tl.progress(1, true).timeScale(1.9).reverse()
    }
  }, [phase, rtl, drop])

  useEffect(() => {
    const all = running.current
    return () => {
      for (const t of all.values()) {
        t.tl.kill()
        t.tl.clean()
      }
      all.clear()
    }
  }, [])

  useEffect(() => {
    const was = document.body.style.background
    document.body.style.background = getComputedStyle(root.current).getPropertyValue('--table')
    return () => {
      document.body.style.background = was
    }
  }, [settings])

  // Up and down walk through the post, wherever a letter is open.
  const onKeyDown = (e) => {
    if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(e.key) || !e.target.matches('[data-stop]')) return
    const stops = [...e.currentTarget.querySelectorAll('[data-stop]')].filter((x) => x.offsetParent)
    const i = stops.indexOf(e.target)
    const to = { ArrowDown: i + 1, ArrowUp: i - 1, Home: 0, End: stops.length - 1 }[e.key]
    e.preventDefault()
    stops[to]?.focus()
  }

  const colors = {}
  for (const k of COLORS) if (HEX.test(settings?.colors?.[k] || '')) colors[`--${k}`] = settings.colors[k]

  const drawRow = (row) => {
    const isOpen = phase[row.id] === 'open'
    const shown = !live || row.kind === 'reply' || Boolean(phase[row.id])
    const slit = read.has(row.id)
    const reply = row.kind === 'reply'
    const jut = { '--l': row.left, '--r': row.right }
    return (
      <Fragment key={row.id}>
        <tr
          role="row"
          id={reply ? 'reply' : undefined}
          tabIndex={reply ? -1 : undefined}
          className={s.row}
          data-row={row.id}
          data-kind={row.kind}
          data-open={shown ? '' : undefined}
          data-read={slit ? '' : undefined}
          data-last={row.id === last ? '' : undefined}
          style={jut}
        >
          <th role="rowheader" scope="row" className={s.from}>
            <Envelope row={row} read={slit} />
            <span dir="auto">{row.from}</span>
          </th>
          <td role="cell" className={s.about}>
            {reply ? (
              <span className={s.words}>{row.about}</span>
            ) : (
              <button type="button" data-stop="" aria-expanded={live ? isOpen : undefined} onClick={() => toggle(row.id)}>
                <span className={s.words} dir="auto">
                  {row.about}
                </span>
                {live && row.letter && <span className={s.only}>, {slit ? 'opened' : 'sealed'}</span>}
              </button>
            )}
          </td>
          <td role="cell" className={s.date}>
            {row.kind === 'circular' ? (
              <span className={s.paid}>Printed paper</span>
            ) : reply ? null : (
              <>
                <Stamp seed={row.seed} className={s.stamp} />
                {row.post ? <Postmark post={row.post} date={row.date} tilt={row.tilt} /> : <span className={s.only}>No date</span>}
              </>
            )}
          </td>
        </tr>
        <tr role="row" className={s.inside} data-kind={row.kind} data-shown={shown ? '' : undefined} data-wait={live || reply ? undefined : ''} style={jut}>
          <td role="cell" colSpan={3}>
            <div className={s.hold} data-hold={row.id}>
              {reply ? <Reply row={row} name={name} /> : row.kind === 'circular' ? <Circular row={row} name={name} /> : <Letter row={row} name={name} />}
            </div>
          </td>
        </tr>
      </Fragment>
    )
  }

  return (
    <div ref={root} className={`${s.table} ${fontVars}`} dir={rtl ? 'rtl' : 'ltr'} data-live={live ? '' : undefined} style={colors}>
      <noscript>
        <style>{`.${s.inside}{display:block!important;animation:none!important}.${s.inside}>td{height:auto!important;overflow:visible!important;visibility:visible!important;animation:none!important}.${s.edge}{display:none!important}.${s.row}:not([data-kind=reply]) .${s.lining}{visibility:visible!important}`}</style>
      </noscript>
      <div ref={stage} className={s.stage}>
        <header className={s.top}>
          <div className={s.plate}>
            <i />
            <i />
            <i />
            <i />
            <h1 style={{ '--long': Math.max(12, name.length) }} dir="auto">
              {name}
            </h1>
            {head.line.length > 0 && (
              <p>
                {head.line.map((x, i) => (
                  <span key={i} dir="auto">
                    {x}
                  </span>
                ))}
              </p>
            )}
            <div className={s.slot} aria-hidden="true">
              <span>Letters</span>
            </div>
          </div>
          {settings?.tableObjects !== false && (
            <>
              <div ref={rest} className={s.rest} aria-hidden="true">
                <Knife id="lb-rest" />
              </div>
              <Keys />
            </>
          )}
        </header>

        {count > 0 && (
          <main>
            <table role="table" className={s.post} onKeyDown={onKeyDown}>
              <caption dir="ltr">
                {count > 1 && letters > 1 ? 'The post, newest first. Open any envelope' : 'The post has come'}
                {writeBack ? (
                  <>
                    , or <a href="#reply">write back</a>.
                  </>
                ) : (
                  '.'
                )}
              </caption>
              <thead role="rowgroup">
                <tr role="row" className={s.heads}>
                  <th role="columnheader" scope="col">
                    From
                  </th>
                  <th role="columnheader" scope="col">
                    About
                  </th>
                  <th role="columnheader" scope="col">
                    Date
                  </th>
                </tr>
              </thead>
              {groups.map((g) => (
                <tbody key={g.id} role="rowgroup" data-old={g.old ? '' : undefined} data-away={live && g.old && !bundle ? '' : undefined}>
                  {g.label && (
                    <tr role="row" className={s.divider}>
                      <th role="rowheader" scope="rowgroup" colSpan={3}>
                        <span>{g.label}</span>
                      </th>
                    </tr>
                  )}
                  {g.bundle ? (
                    <tr role="row" className={s.bundle} data-untied={bundle || !live ? '' : undefined}>
                      <th role="rowheader" scope="row" className={s.from}>
                        <span>Earlier post</span>
                      </th>
                      <td role="cell" className={s.about}>
                        <button type="button" data-stop="" aria-expanded={live ? bundle : undefined} onClick={() => setBundle((b) => !b)}>
                          <span className={s.words}>{g.bundle.count === 1 ? 'One older letter' : `${g.bundle.count} older letters`}</span>
                        </button>
                      </td>
                      <td role="cell" className={s.date}>
                        <span>{g.bundle.years}</span>
                      </td>
                    </tr>
                  ) : (
                    g.rows.map(drawRow)
                  )}
                </tbody>
              ))}
            </table>
          </main>
        )}
        <div ref={knife} className={s.knife} aria-hidden="true">
          <Knife id="lb-hand" />
        </div>
      </div>
    </div>
  )
}
