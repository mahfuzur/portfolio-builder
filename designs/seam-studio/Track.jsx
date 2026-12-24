import { useMemo, useRef } from 'react'
import { RAIL, TILE, plot, railAt, stretch, tile } from './kit'
import { clamp, prefersReduced, useIsoLayoutEffect, useLoop } from './hooks'
import Picture from './Picture'
import s from './seam.module.css'

// The career as a marble track. Tiles stand in rows, four, two or one to a row,
// and a long ramp carries the marble from the end of one row to the start of the
// next. Scrolling moves the marble; the seam goes with it, so everything it has
// passed is built and everything ahead is still a plan.
const BOX = `0 0 ${TILE} ${TILE}`
const LONG = 1600
const STUB = stretch(120)
const AHEAD = stretch(LONG)
const RADIUS = 0.05 // of a tile

const smooth = (t) => t * t * (3 - 2 * t)

function Chapter({ c }) {
  return (
    <div className={s.words}>
      {c.when && (
        <p className={s.when}>
          <span dir="ltr">{c.when}</span>
        </p>
      )}
      <h3>{c.title}</h3>
      {c.place && <p className={s.place}>{c.url ? <a href={c.url}>{c.place}</a> : c.place}</p>}
      {c.text.map((t, i) => (
        <p key={i}>{t}</p>
      ))}
      {c.points.length > 0 && (
        <ul className={s.points}>
          {c.points.map((t, i) => (
            <li key={i}>{t}</li>
          ))}
        </ul>
      )}
      {c.list && (
        <ul className={s.older}>
          {c.list.map((o, i) => (
            <li key={i}>
              {o.when && <span dir="ltr">{o.when}</span>}
              <span>{[o.title, o.place].filter(Boolean).join(', ')}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

export default function Track({ m }) {
  const { chapters, words, direction } = m
  const rtl = direction === 'rtl'
  const run = useRef(null)
  const ball = useRef(null)
  const line = useRef(null)
  const q = useRef({ rows: null, p: null, still: false })
  const n = chapters.length
  const planned = chapters[n - 1].kind === 'next'
  const tiles = useMemo(() => chapters.map((c, i) => (c.kind === 'next' ? plot(i) : tile(c.form, i))), [chapters])

  useIsoLayoutEffect(() => {
    const el = run.current
    const c = q.current
    c.still = prefersReduced()
    const measure = () => {
      const w = el.clientWidth
      const rows = []
      for (const li of el.querySelectorAll('[data-tile]')) {
        const art = li.firstElementChild
        const top = li.offsetTop
        const size = art.offsetWidth
        const left = rtl ? w - li.offsetLeft - li.offsetWidth : li.offsetLeft
        const last = rows.at(-1)
        const t = { li, art, left, size, ahead: art.querySelector('[data-ahead]'), i: +li.dataset.tile }
        if (last && Math.abs(last.top - top) < 4) last.tiles.push(t)
        else rows.push({ top, size, tiles: [t], rail: top + (RAIL / TILE) * size })
      }
      const ramps = [...el.querySelectorAll('[data-ramp]')].filter((r) => r.offsetHeight)
      rows.forEach((r, i) => {
        r.ramp = ramps[i]
        r.stub = r.tiles[0].art.querySelector('[data-stub]')
        if (r.ramp) r.rampAt = [r.ramp.offsetTop + r.ramp.offsetHeight * 0.08, r.ramp.offsetTop + r.ramp.offsetHeight * 0.92]
        const end = r.tiles.at(-1)
        // the last tile is a plan and stays one: the marble stops as it reaches it
        r.end = i < rows.length - 1 ? w + r.size * 0.12 : planned ? end.left + end.size * 0.13 : Math.max(w + r.size * 0.12, end.left + end.size * 1.06)
      })
      // with room left in the last row the marble comes to rest on the bare track after it
      const lastRow = rows.at(-1)
      const end = lastRow.tiles.at(-1)
      if (!planned && end.left + end.size * 1.3 < w) lastRow.end = end.left + end.size * 1.12
      c.rows = rows
      c.w = w
      c.r = rows[0].size * RADIUS
      ball.current.style.setProperty('--r', `${c.r}px`)
      c.p = null
    }
    if (c.still) return // everything simply stands built, as it is without scripts
    el.setAttribute('data-live', '')
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => {
      ro.disconnect()
      el.removeAttribute('data-live')
    }
  }, [chapters])

  useLoop(run, (dt) => {
    const c = q.current
    if (c.still || !c.rows) return
    const { rows, w, r } = c
    const vh = window.innerHeight
    const down = -run.current.getBoundingClientRect().top
    const bottom = down + (document.documentElement.scrollHeight - vh - window.scrollY) // as far as this page can go

    // where in the scroll each row begins and ends, then how far along we are:
    // 0 to 1 is the first row, 1 to 2 the ramp after it, 2 to 3 the second row
    const span = rows.map((row, i) => {
      const a = row.rail - vh * 0.84
      let b = row.rail - vh * 0.44
      if (rows[i + 1]) b = Math.min(b, rows[i + 1].rail - vh * 0.84 - 160)
      return [a, b]
    })
    const last = span[span.length - 1]
    if (last[1] > bottom - 8) {
      last[1] = bottom - 8
      last[0] = Math.min(last[0], last[1] - 160)
    }
    let goal = 0
    for (let i = 0; i < rows.length; i++) {
      const [a, b] = span[i]
      if (down >= a) goal = i * 2 + clamp((down - a) / Math.max(1, b - a))
      if (rows[i + 1] && down >= b) goal = i * 2 + 1 + clamp((down - b) / Math.max(1, span[i + 1][0] - b))
    }
    if (c.p === null) c.p = goal
    const was = c.p
    c.p += (goal - c.p) * (1 - Math.exp(-dt * 9))
    if (Math.abs(goal - c.p) < 0.0004) c.p = goal
    if (was === c.p && c.drawn === rows) return
    c.drawn = rows

    const k = Math.min(rows.length - 1, Math.floor(c.p / 2))
    const row = rows[k]
    const next = rows[k + 1]
    const t = c.p - k * 2
    const start = r + 4
    let x
    let y
    const rolling = t <= 1 || !next
    if (rolling) {
      x = start + (row.end - start) * clamp(t)
      const on = row.tiles.find((z) => x >= z.left && x < z.left + z.size)
      y = row.top + (on ? railAt(on.i, (x - on.left) / on.size) / TILE : RAIL / TILE) * row.size - r
    } else {
      const lip = Math.max(start + r + 6, row.tiles[0].left * 0.85)
      const u = t - 1
      const roll = 0.74
      if (u < roll) {
        const v = u / roll
        x = w + r * 2 + (lip - w - r * 2) * v
        y = row.rampAt[0] + (row.rampAt[1] - row.rampAt[0]) * clamp((w - x) / (w - lip)) - r - 3
      } else {
        const v = (u - roll) / (1 - roll)
        x = lip + (start - lip) * smooth(clamp(v * 2))
        y = row.rampAt[1] - r - 3 + (next.rail - row.rampAt[1] + 3) * v * v
      }
    }
    const out = rtl ? w - x : x
    ball.current.style.transform = `translate3d(${out - r}px, ${y - r}px, 0) rotate(${(rtl ? -1 : 1) * (rolling ? 1 : -1) * (x / r)}rad)`
    line.current.style.opacity = rolling ? 1 : 0
    line.current.style.transform = `translate3d(${out}px, ${row.top}px, 0)`
    line.current.style.height = `${row.size}px`

    rows.forEach((z, i) => {
      for (const one of z.tiles) {
        const cut = i < k || (i === k && !rolling) ? one.size * 1.3 : i > k ? -60 : Math.min(one.size * 1.3, Math.max(-60, x - one.left))
        if (one.cut === cut) continue
        one.cut = cut
        one.art.style.setProperty('--cut', `${cut.toFixed(1)}px`)
        one.ahead?.style.setProperty('--cut', `${Math.max(-60, x - one.left - one.size).toFixed(1)}px`)
        one.li.toggleAttribute('data-read', cut > one.size * 0.08)
      }
      z.ramp?.toggleAttribute('data-built', i < k || (i === k && !rolling))
      z.stub?.toggleAttribute('data-built', i <= k)
    })
  })

  return (
    <section id="experience" className={s.track} aria-labelledby="experience-title">
      <h2 id="experience-title">{words.experience}</h2>
      <ol ref={run} className={s.run} data-cols={Math.min(4, Math.max(3, n))}>
        {chapters.flatMap((c, i) => [
          <li key={i} className={s.tile} data-tile={i} data-plan={c.kind === 'next' || undefined}>
            <div className={s.art} role="img" aria-label={`${words.drawing}: ${c.form || words.next}`}>
              <Picture parts={tiles[i].back} view={BOX} swell />
              <Picture parts={tiles[i].front} view={BOX} />
              <div className={s.stub} data-stub="">
                <Picture parts={STUB} view={`0 0 120 ${TILE}`} />
              </div>
              {i === n - 1 && (
                <div className={s.ahead} data-ahead="">
                  <Picture parts={AHEAD} view={`0 0 ${LONG} ${TILE}`} />
                </div>
              )}
            </div>
            <Chapter c={c} />
          </li>,
          i < n - 1 && (
            <li key={`ramp-${i}`} className={s.ramp} data-ramp="" aria-hidden="true">
              <svg viewBox="0 0 100 100" preserveAspectRatio="none">
                <path d="M100 8L0 92" />
              </svg>
            </li>
          ),
        ])}
        <li ref={line} className={s.trackSeam} aria-hidden="true" />
        <li ref={ball} className={s.ball} aria-hidden="true" />
      </ol>
    </section>
  )
}
