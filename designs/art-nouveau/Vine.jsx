import { memo, useLayoutEffect as useBrowserLayout, useEffect, useRef } from 'react'
import { pen } from './draw'
import { clamp, reach } from './growth'
import { Bloom, plantStyles as p } from './plants'
import s from './nouveau.module.css'

const useLayoutEffect = typeof window === 'undefined' ? useEffect : useBrowserLayout

const Leaf = ({ plant, x, y, turn, scale = 1, flip }) => (
  <g transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${turn.toFixed(1)}) scale(${scale.toFixed(2)} ${((flip ? -1 : 1) * scale).toFixed(2)})`}>
    <g className={s.leaf} data-leaf="">
      <use href={`#an-${plant}`} />
    </g>
  </g>
)

const TIP = 60 // the growing end of a stem is drawn out to a point over this length

// Lines are drawn once and shown twice, dark and a little broader below, flat colour above. So where two lines meet
// no outline runs between them.
const Enamel = ({ ids }) => (
  <>
    <g className={s.under}>{ids.map((i) => <use key={i} href={`#${i}`} />)}</g>
    <g className={s.over}>{ids.map((i) => <use key={i} href={`#${i}`} />)}</g>
  </>
)

const flag = (el, on) => {
  if (el && (el.dataset.on === '') !== on) on ? el.setAttribute('data-on', '') : el.removeAttribute('data-on')
}
const bloom = (el, on) => el && el.classList.toggle(p.shut, !on)

// The stems of one panel. Drawn whole by default; a live page takes over and draws only what has grown.
export const Vine = memo(function Vine({ id, plan, plant, mode, live, engine, seen, count }) {
  const svg = useRef(null)
  const grown = useRef(false)

  useLayoutEffect(() => {
    if (!live) return
    const el = svg.current
    const lines = [...el.querySelectorAll('[data-chunk]')]
    const twigs = [...el.querySelectorAll('[data-shoot]')]
    const leaves = plan.shoots.map((_, i) => el.querySelector(`[data-of="${i}"] [data-leaf]`))
    const blooms = [...el.querySelectorAll('[data-bloom]')]
    const n = plan.chunks.length
    const m = plan.shoots.length
    const cur = Array(n).fill(0)
    const drawn = Array(n + m).fill(-1)
    let first = grown.current // a new plan for a panel already growing takes up where the old one was

    const update = (at) => {
      const box = el.getBoundingClientRect()
      const top = box.top + at.here
      const k = box.width / plan.W
      if (!at.still && top > at.far + at.vh * 1.3) return false
      let busy = false
      const intro = first ? 1 : clamp((at.since - 0.2) / 2.2)
      for (let i = 0; i < n; i++) {
        const c = plan.chunks[i]
        const to = at.still ? 1 : reach(at, top + c.p[0][1] * k) * (intro * (2 - intro))
        if (at.still || first) cur[i] = to
        else cur[i] += (to - cur[i]) * (1 - Math.exp(-at.dt * 8))
        if (Math.abs(to - cur[i]) < 0.002) cur[i] = to
        else busy = true
        if (cur[i] !== drawn[i]) {
          drawn[i] = cur[i]
          const f = cur[i]
          lines[i].setAttribute('d', pen(c, f * c.total, TIP))
        }
      }
      if (intro < 1 && !at.still) busy = true
      for (let i = 0; i < m; i++) {
        const t = plan.shoots[i]
        const g = clamp((cur[t.chunk] * plan.chunks[t.chunk].total - t.at) / Math.min(t.total * 1.1 + 16, plan.chunks[t.chunk].total - t.at - 1))
        if (g !== drawn[n + i]) {
          drawn[n + i] = g
          twigs[i].setAttribute('d', pen(t, g * t.total, 16))
        }
        if (t.leaf) flag(leaves[i], g > 0.8 && (at.still || t.item === undefined || seen.current.has(t.item)))
      }
      const done = at.still || (cur.every((c) => c > 0.99) && seen.current.size >= count)
      blooms.forEach((b, i) => {
        const after = plan.blooms[i]?.after ?? 0
        flag(b.parentNode, cur[after] > (plan.blooms[i] ? 0.96 : 0.12))
        bloom(b, done)
      })
      first = false
      grown.current = true
      return busy
    }
    return engine.add(update)
  }, [plan, live, engine, seen, count])

  const d = [...plan.chunks.map((c) => pen(c, c.total, TIP))]
  const t = plan.shoots.map((c) => pen(c, c.total, 16))
  return (
    <svg ref={svg} className={s.vine} data-mode={mode} viewBox={`0 0 ${plan.W} ${Math.round(plan.H)}`} preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <g id={`${id}-stems`}>
          {d.map((v, i) => <path key={i} data-chunk="" d={v} />)}
        </g>
        <g id={`${id}-twigs`}>
          {t.map((v, i) => <path key={i} data-shoot="" d={v} />)}
        </g>
      </defs>
      <Enamel ids={[`${id}-stems`, `${id}-twigs`]} />
      {plan.shoots.map((c, i) => c.leaf && <g key={i} data-of={i}><Leaf {...c.leaf} /></g>)}
      {plan.blooms.map((b, i) => (
        <g key={i} transform={`translate(${b.x.toFixed(1)} ${b.y.toFixed(1)}) rotate(${b.turn}) scale(${b.scale})`}>
          <g className={s.leaf}>
            <g data-bloom="" className={p.moves}>
              <Bloom plant={plant} />
            </g>
          </g>
        </g>
      ))}
      <g transform={`translate(${plan.foot.x} ${plan.foot.y.toFixed(1)}) scale(${plan.foot.scale})`}>
        <g className={s.leaf}>
          <g data-bloom="" className={p.moves}>
            <Bloom plant={plant} />
          </g>
        </g>
      </g>
    </svg>
  )
})

// Two stems that rise from the bottom of an oval and close at its top. `pace` says how far they have come.
export function Ring({ ring, live, engine, pace, className, view, stretch, children, band, crown, scale = 1 }) {
  const svg = useRef(null)
  useLayoutEffect(() => {
    if (!live) return
    const el = svg.current
    const lines = [...el.querySelectorAll('[data-ring]')]
    const leaves = [...el.querySelectorAll('[data-leaf]')]
    const tops = [...el.querySelectorAll('[data-crown]')]
    const all = ring.concat(band || [])
    let cur = 0
    let drawn = -1
    let first = true
    return engine.add((at) => {
      const to = at.still ? 1 : pace(at, el)
      cur = at.still ? 1 : Math.max(cur, first && !band ? to : cur + (to - cur) * (1 - Math.exp(-at.dt * 12)))
      if (Math.abs(to - cur) < 0.002) cur = to
      first = false
      if (cur !== drawn) {
        drawn = cur
        all.forEach((st, i) => {
          const d = pen(st, cur * st.total, cur < 1 ? 30 : 0)
          lines[i].setAttribute('d', d)
          lines[i + all.length].setAttribute('d', d)
        })
        let k = 0
        ring.forEach((st) => st.nodes.forEach((n) => flag(leaves[k++], cur * st.total > n.at + 6)))
        tops.forEach((t) => bloom(t, cur > 0.985))
      }
      return cur !== to || (Boolean(band) && to < 1) // the halo runs on a clock, the wreath on the scroll
    })
  }, [ring, band, live, engine, pace])

  const all = ring.concat(band || [])
  const d = all.map((st) => pen(st))
  const tone = (i) => (i < ring.length ? undefined : s.golden)
  return (
    <svg ref={svg} className={className} viewBox={view} preserveAspectRatio={stretch ? 'none' : undefined} aria-hidden="true">
      <g className={s.under}>
        {d.map((v, i) => <path key={i} data-ring="" d={v} />)}
      </g>
      <g className={s.over}>
        {d.map((v, i) => <path key={i} data-ring="" className={tone(i)} d={v} />)}
      </g>
      {ring.map((st, j) => st.nodes.map((n, i) => <Leaf key={`${j}${i}`} {...n} plant={n.sym || n.plant} scale={(n.outward ? 1 : 0.8) * scale} />))}
      {crown && (
        <g transform={crown}>
          <g data-crown="" className={p.moves}>
            {children}
          </g>
        </g>
      )}
    </svg>
  )
}

// A single line that uncoils once: the tendril the halo lets fall.
export function Tendril({ line, live, engine, pace }) {
  const g = useRef(null)
  useLayoutEffect(() => {
    if (!live) return
    const paths = [...g.current.querySelectorAll('path')]
    let drawn = -1
    return engine.add((at) => {
      const f = at.still ? 1 : pace(at)
      if (f !== drawn) {
        drawn = f
        const d = pen(line, f * line.total, 40)
        paths.forEach((el) => el.setAttribute('d', d))
      }
      return f < 1
    })
  }, [line, live, engine, pace])
  const d = pen(line, line.total, 40)
  return (
    <g ref={g}>
      <g className={s.under}>
        <path d={d} />
      </g>
      <g className={s.over}>
        <path d={d} />
      </g>
    </g>
  )
}
