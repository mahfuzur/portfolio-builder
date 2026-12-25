import { useEffect, useMemo, useRef, useState } from 'react'
import { hash, isJoined, random, widthOf } from './letters'
import s from './marquee.module.css'

// One sentence as set letters. Joined scripts go up word by word, all others letter by letter,
// each a little off its place, as if put there from the pavement with a pole.
function Letters({ line, old, hold }) {
  const rows = useMemo(() => {
    const rnd = random(hash(line.text) + 7)
    return line.rows.map((row) => {
      const words = isJoined(row)
      const units = words ? row.split(/(\s+)/) : Array.from(row)
      return units.filter(Boolean).map((t) => ({ t, space: !t.trim(), r: (rnd() - 0.5) * (words ? 0.8 : 2.6), y: (rnd() - 0.5) * 0.035, g: rnd() * 0.045, tint: rnd() < 0.13 }))
    })
  }, [line])
  // widest rail in font sizes: the style sheet makes the letters as large as that allows
  const em = Math.max(...line.rows.map((r) => widthOf('staatliches', r) + Array.from(r).length * 0.052), 6)
  return (
    <span className={old ? `${s.layer} ${s.old}` : s.layer} ref={hold} style={{ '--em': em.toFixed(2) }} aria-hidden="true">
      {rows.map((row, i) => (
        <span key={i} className={s.rail}>
          {row.map((c, j) =>
            c.space ? (
              <i key={j} className={s.space} />
            ) : (
              <b key={j} data-l={i} className={c.tint ? s.worn : undefined} style={{ transform: `translateY(${c.y.toFixed(3)}em) rotate(${c.r.toFixed(2)}deg)`, marginInline: `${(0.012 + c.g / 2).toFixed(3)}em` }}>
                {c.t}
              </b>
            )
          )}
        </span>
      ))}
    </span>
  )
}

export default function Board({ lines, rtl, hold }) {
  const [now, setNow] = useState({ i: 0, was: null, n: 0 })
  const fresh = useRef(null)
  const gone = useRef(null)
  const pole = useRef(null)
  const many = lines.length > 1

  // the change of programme: in reading order, old letters come down just ahead of the new ones going up
  useEffect(() => {
    if (now.was === null) return
    const finish = () => setNow((v) => (v.n === now.n ? { ...v, was: null } : v))
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return finish()
    const home = pole.current.parentElement.getBoundingClientRect()
    const jobs = []
    const list = (layer, up) =>
      layer.current.querySelectorAll('b').forEach((el) => {
        const r = el.getBoundingClientRect()
        const near = rtl ? home.right - r.right : r.left - home.left
        const far = rtl ? home.right - r.left : r.right - home.left
        jobs.push({ el, up, row: Number(el.dataset.l), key: up ? far : near, x: r.left + r.width / 2 - home.left, y: r.bottom - home.top })
      })
    list(gone, false)
    list(fresh, true)
    // rails are matched from the top: a rail that only one of the two sentences uses still gets its turn
    jobs.sort((p, q) => p.row - q.row || p.key - q.key)
    const total = Math.min(3000, Math.max(900, jobs.length * 27))
    const step = total / jobs.length
    const lead = 260
    const running = jobs.map(({ el, up }, k) =>
      up
        ? el.animate([{ opacity: 0, translate: '0 .5em' }, { opacity: 1, translate: '0 -.05em', offset: 0.7 }, { opacity: 1, translate: '0 0' }], { duration: 130, delay: lead + k * step, fill: 'backwards', easing: 'ease-out' })
        : el.animate([{ opacity: 1, translate: '0 0' }, { opacity: 0, translate: '0 .35em' }], { duration: 90, delay: lead + k * step, fill: 'forwards' })
    )
    const end = lead + total + 340
    const spot = (j) => `translate(${j.x.toFixed(1)}px, ${j.y.toFixed(1)}px)`
    const far = home.height * 3.4
    const last = jobs[jobs.length - 1]
    running.push(
      pole.current.animate(
        [
          { opacity: 1, transform: `translate(${jobs[0].x}px, ${far}px)`, offset: 0, easing: 'ease-out' },
          ...jobs.map((j, k) => ({ opacity: 1, transform: spot(j), offset: (lead + k * step) / end })),
          { opacity: 1, transform: spot(last), offset: (lead + total + 40) / end, easing: 'ease-in' },
          { opacity: 1, transform: `translate(${last.x}px, ${far}px)`, offset: 1 },
        ],
        { duration: end }
      )
    )
    const t = setTimeout(finish, end)
    return () => {
      clearTimeout(t)
      running.forEach((a) => a.cancel())
    }
  }, [now, rtl])

  const line = lines[now.i]
  const face = (
    <>
      <span className={s.sr} aria-live={many ? 'polite' : undefined}>
        {line.text}
      </span>
      {now.was !== null && <Letters key={`o${now.n}`} line={lines[now.was]} old hold={gone} />}
      <Letters key={`n${now.n}`} line={line} hold={fresh} />
      <span className={s.pole} ref={pole} aria-hidden="true" />
    </>
  )
  if (!many)
    return (
      <p className={s.board} ref={hold}>
        {face}
      </p>
    )
  return (
    <button type="button" className={s.board} ref={hold} onClick={() => setNow((v) => ({ i: (v.i + 1) % lines.length, was: v.i, n: v.n + 1 }))}>
      {face}
      <span className={s.count} aria-hidden="true">
        {lines.map((_, i) => (
          <i key={i} data-on={i === now.i || undefined} />
        ))}
      </span>
      <span className={s.sr}>Change the letters</span>
    </button>
  )
}
