import { useEffect, useLayoutEffect as useBrowserLayout, useMemo, useRef, useState } from 'react'
import { MODES, bodyShape, footShape, headShape, sizes } from './frame'
import { inFedero, width } from './letters'
import { About, Contact, Education, Experience, Projects, Skills } from './parts'
import { Vine } from './Vine'
import { planVine } from './stems'
import s from './nouveau.module.css'

const useLayoutEffect = typeof window === 'undefined' ? useEffect : useBrowserLayout
const INSIDE = { about: About, experience: Experience, projects: Projects, skills: Skills, education: Education, contact: Contact }
const DWELL = 420 // how long something has to stay in view, in thousandths of a second, to count as read

// A guess at a panel's height, in panel units, for the page as it is sent. A live page measures instead.
function guess(panel, phone) {
  const line = phone ? 34 : 50
  const lines = (t) => Math.ceil(String(t || '').length / line)
  const k = phone ? 27 : 30
  const { kind } = panel
  let h = 0
  if (kind === 'about') h = sizes(phone ? 'phone' : 'wide', panel).neck + 200 + k * [panel.sentence, ...panel.paras, ...panel.asides.map((a) => a.text + ' '.repeat(line))].reduce((n, t) => n + lines(t) * 1.15 + 0.6, 0)
  if (kind === 'experience') h = 430 + panel.jobs.reduce((n, j) => n + (j.summary || j.highlights.length ? 210 + k * 1.3 * [j.summary, ...j.highlights].reduce((m, t) => m + lines(t), 0) : 160), 0)
  if (kind === 'projects') h = 440 + Math.ceil(panel.projects.length / (phone ? 2 : 3)) * 300 + (panel.side ? 230 : 0)
  if (kind === 'skills') h = 470 + panel.groups.reduce((n, g) => n + 60 + Math.ceil(g.items.length / (phone ? 2 : 4)) * 130, 0) + lines(panel.how) * k
  if (kind === 'education') h = 600 + panel.studies.length * 90
  if (kind === 'contact') h = 560 + panel.links.length * 80 + lines(panel.next) * 36
  if (panel.bare) return Math.round(sizes(phone ? 'phone' : 'wide', panel).head + (phone ? 150 : 210))
  return Math.max(phone ? 560 : 780, Math.round(h))
}

function Title({ mode, id, text }) {
  const { W, cx, head, arc } = MODES[mode]
  const r = arc.r - arc.size * 0.33
  const size = Math.min(arc.size, (arc.r * 1.72) / width(text))
  return (
    <svg className={s.title} data-mode={mode} viewBox={`0 0 ${W} ${head}`} aria-hidden="true">
      <path id={`arc-${id}-${mode}`} d={`M${cx - r} ${arc.y}A${r} ${r} 0 0 1 ${cx + r} ${arc.y}`} fill="none" />
      <text className={inFedero(text) ? undefined : s.other} fontSize={size.toFixed(1)} dy={((size - arc.size) * 0.33).toFixed(1)}>
        <textPath href={`#arc-${id}-${mode}`} startOffset="50%">{text}</textPath>
      </text>
    </svg>
  )
}

// the gold band is itself a pen stroke: broad under the title, thin where its ends curl away
function band(mode) {
  const { cx, arc } = MODES[mode]
  const k = arc.half / 25
  const at = (deg, r) => {
    const a = ((deg - 90) * Math.PI) / 180
    return `${(cx + Math.cos(a) * r).toFixed(1)} ${(arc.y + Math.sin(a) * r).toFixed(1)}`
  }
  const o = arc.r + arc.half
  const i = arc.r - arc.half
  const end = (sign, sweep) => `C${at(sign * 72, o)} ${at(sign * 84, o + 6 * k)} ${at(sign * 88, o + 20 * k)}A${11 * k} ${11 * k} 0 1 ${sweep} ${at(sign * 81, o + 20 * k)}C${at(sign * 83, o + 5 * k)} ${at(sign * 76, i + 6 * k)} ${at(sign * 60, i)}`
  return `M${at(-60, o)}A${o} ${o} 0 0 1 ${at(60, o)}${end(1, 0)}A${i} ${i} 0 0 0 ${at(-60, i)}C${at(-76, i + 6 * k)} ${at(-83, o + 5 * k)} ${at(-81, o + 20 * k)}A${11 * k} ${11 * k} 0 1 0 ${at(-88, o + 20 * k)}C${at(-84, o + 6 * k)} ${at(-72, o)} ${at(-60, o)}Z`
}

const Edges = ({ window: w, edge }) => (
  <>
    {w.map((d, i) => <path key={`i${i}`} className={s.sillInk} d={d} />)}
    {w.map((d, i) => <path key={`g${i}`} className={s.sillGold} d={d} />)}
    {edge.map((d, i) => <path key={i} className={s.edge} d={d} />)}
  </>
)

function Frame({ mode, z, H, about, bare }) {
  const head = headShape(mode, z)
  const foot = footShape(mode, z)
  const body = bodyShape(z, H - z.head - z.foot)
  return (
    <div className={s.frame} data-mode={mode} style={{ '--w': z.W, '--head': z.head, '--foot': z.foot }}>
      <svg className={s.body} viewBox={`0 0 ${z.W} ${body.h}`} preserveAspectRatio="none">
        <path className={s.tint} d={body.fill} />
        {!bare && <path className={s.window} d={body.window} />}
        <Edges window={bare ? [] : body.sides} edge={body.edges} />
      </svg>
      <svg className={s.head} viewBox={`0 0 ${z.W} ${z.head}`}>
        <path className={s.tint} d={`${head.edge}Z`} />
        {!bare && <path className={s.window} d={`${head.window}Z`} />}
        <Edges window={bare ? [] : [head.window]} edge={[head.edge]} />
        {!about && <path className={s.band} d={band(mode)} />}
      </svg>
      <svg className={s.foot} viewBox={`0 0 ${z.W} ${z.foot}`}>
        <path className={s.tint} d={`${foot.edge}Z`} />
        {!bare && <path className={s.window} d={`${foot.window}Z`} />}
        <Edges window={bare ? [] : [foot.window]} edge={[foot.edge]} />
      </svg>
    </div>
  )
}

export default function Panel({ panel, live, engine, still }) {
  const root = useRef(null)
  const seen = useRef(new Set())
  const [count, setCount] = useState(0)
  const [at, setAt] = useState(null) // what a live page has measured
  const about = panel.kind === 'about'
  const z = useMemo(() => ({ wide: sizes('wide', panel), phone: sizes('phone', panel) }), [panel])

  useLayoutEffect(() => {
    if (!live) return
    const el = root.current
    const measure = () => {
      const box = el.getBoundingClientRect()
      const mode = el.clientWidth >= 600 ? 'wide' : 'phone'
      const k = box.width / MODES[mode].W
      const rtl = getComputedStyle(el).direction === 'rtl'
      const items = [...el.querySelectorAll('[data-hang]')].map((h) => {
        const r = h.getBoundingClientRect()
        const left = rtl ? box.right - r.right : r.left - box.left
        // an oval set to the far side hangs from the far stem; either way the stalk meets it on the shoulder
        const far = mode === 'wide' && left + r.width / 2 > box.width * 0.54
        const x = far ? left + r.width * 0.955 : left + r.width * 0.045
        return { x: Math.round(x / k), y: Math.round((r.top - box.top + r.height * 0.2) / k), far }
      })
      const w = el.querySelector('[data-wreath]')
      const next = { mode, H: Math.round(box.height / k), items, wreath: w && { w: w.offsetWidth, h: w.offsetHeight } }
      setAt((old) => (JSON.stringify(old) === JSON.stringify(next) ? old : next))
      setCount(el.querySelectorAll('[data-item]').length)
    }
    measure()
    const watch = new ResizeObserver(measure)
    watch.observe(el)
    return () => watch.disconnect()
  }, [live, panel])

  // reading is staying: something has to be in view for a moment before it counts
  useEffect(() => {
    if (!live || !count) return
    const items = [...root.current.querySelectorAll('[data-item]')]
    const timers = new Map()
    const watch = new IntersectionObserver(
      (list) =>
        list.forEach(({ target, isIntersecting }) => {
          clearTimeout(timers.get(target))
          if (!isIntersecting) return
          timers.set(
            target,
            setTimeout(() => {
              seen.current.add(items.indexOf(target))
              target.dataset.read = ''
              watch.unobserve(target)
              engine.kick()
            }, DWELL)
          )
        }),
      { rootMargin: '-8% 0px -8% 0px' }
    )
    items.forEach((el, i) => !seen.current.has(i) && watch.observe(el))
    return () => {
      watch.disconnect()
      timers.forEach(clearTimeout)
    }
  }, [live, count, engine])

  const modes = at ? [at.mode] : ['wide', 'phone']
  const plans = useMemo(
    () =>
      Object.fromEntries(
        modes.map((mode) => {
          const H = at?.H || guess(panel, mode === 'phone')
          return [mode, { H, plan: planVine({ mode, z: z[mode], H, kind: panel.kind, plant: panel.plant, items: at?.items }) }]
        })
      ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [at, panel, z]
  )
  const Inside = INSIDE[panel.kind]
  const wreath = at?.wreath || { w: 420, h: Math.max(400, 230 + (panel.links?.length || 0) * 76) }

  return (
    <section ref={root} id={panel.id} className={s.panel} data-kind={panel.kind} data-bare={panel.bare ? '' : undefined} aria-labelledby={`${panel.id}-title`} tabIndex={-1} data-still={still ? '' : undefined}>
      <div aria-hidden="true">
        {['wide', 'phone'].map((mode) => <Frame key={mode} mode={mode} z={z[mode]} H={plans[mode]?.H || 900} about={about} bare={panel.bare} />)}
        {!about && ['wide', 'phone'].map((mode) => <Title key={mode} mode={mode} id={panel.id} text={panel.title} />)}
      </div>
      {!about && <h2 id={`${panel.id}-title`} className={s.sr}>{panel.spoken || panel.title}</h2>}
      <div className={s.inside}>
        <Inside panel={panel} live={live} engine={engine} mode={at?.mode} wreath={wreath} />
      </div>
      {modes.map((mode) => <Vine key={mode} id={`vine-${panel.id}-${mode}`} mode={mode} plan={plans[mode].plan} plant={panel.plant} live={live} engine={engine} seen={seen} count={count} />)}
    </section>
  )
}
