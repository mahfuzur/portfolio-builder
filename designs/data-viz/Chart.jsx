import { useId } from 'react'
import { TURN, angle, arc, arcLength, chord, clamp, lerp, open, slice, smooth, spoke, under } from './geometry'
import { ties } from './ties'
import s from './dataviz.module.css'

const HUES = ['teal', 'ochre', 'brick', 'slate']
const hue = (x) => (x.other ? 'ink' : HUES[x.i % 4])
const hatched = (x) => x.other || x.i >= 4
const tint = (part, over = 'var(--sheet)') => `color-mix(in srgb, var(--ink) ${Math.round(part * 100)}%, ${over})`
const faded = (colour, dim) => (dim > 0.01 ? `color-mix(in srgb, var(--grey) ${Math.round(dim * 100)}%, ${colour})` : colour)

// The opening: one circle, which splits into jobs, from which the outer rings come away
function opening(g, p) {
  if (p >= 1) return { g, circle: 0, sweep: 1, jobs: 1, rings: 1, words: 1 }
  const part = (a, b) => smooth(clamp((p - a) / (b - a)))
  const [split, away] = [part(0.34, 0.6), part(0.52, 0.9)]
  const home = g.j1 > g.j0 ? (g.j0 + g.j1) / 2 : g.centre + 6
  const each = (o, f) => Object.fromEntries(Object.entries(o).map(([k, x]) => [k, f(x)]))
  return {
    g: {
      ...g,
      inner: each(g.inner, (x) => ({ ...x, r0: lerp(home - 1, x.r0, split), r1: lerp(home + 1, x.r1, split) })),
      dots: each(g.dots, (x) => ({ ...x, r: lerp(home, x.r, away) })),
      lanes: each(g.lanes, (x) => ({ ...x, r: lerp(home, x.r, away), width: lerp(1.5, x.width, away) })),
    },
    home,
    circle: 1 - split,
    sweep: part(0, 0.32),
    jobs: split,
    rings: away,
    words: part(0.84, 1),
  }
}

function Words({ list, id, alpha, before = [], t = 1 }) {
  const same = (a, b) => b && a.text === b.text && a.d === b.d && a.x === b.x && a.y === b.y && a.tone === b.tone
  const old = new Map(before.map((l) => [l.key, l]))
  const now = new Map(list.map((l) => [l.key, l]))
  const draw = (l, opacity, tag) => {
    if (opacity <= 0.01) return null
    if (l.line) return <path key={tag + l.key} d={l.d} className={s.leader} opacity={opacity} />
    const look = { fontSize: l.size, fontWeight: l.weight, opacity }
    if (!l.d)
      return (
        <text key={tag + l.key} x={l.x} y={l.y} textAnchor={l.anchor} className={s.word} data-tone={l.tone} style={look}>
          {l.text}
        </text>
      )
    return (
      <g key={tag + l.key}>
        <path id={`${id}${tag}${l.key}`} d={l.d} fill="none" />
        <text className={s.word} data-tone={l.tone} style={look}>
          <textPath href={`#${id}${tag}${l.key}`} startOffset="50%" textAnchor="middle">
            {l.text}
          </textPath>
        </text>
      </g>
    )
  }
  return (
    <>
      {t < 1 && before.map((l) => (same(l, now.get(l.key)) ? null : draw(l, alpha * clamp(1 - t / 0.3), 'o')))}
      {list.map((l) => draw(l, alpha * (t >= 1 || same(l, old.get(l.key)) ? 1 : smooth(clamp((t - 0.5) / 0.5))), 'n'))}
    </>
  )
}

export default function Chart({ m, base, size, frame, focus, before, intro, words, wordsBefore, tab, onKey, onSeen, onLost, svg }) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, '')
  const { v } = base
  const o = opening(frame.g, intro)
  const g = o.g
  const to = (x) => angle(v, g.a, x)
  const { W, H, R, compact } = size
  const labelled = compact ? 10.5 : 12

  // ---- years
  const end = m.dated ? to(m.t1) : TURN
  const years = []
  if (m.dated) {
    // a line every five years; the years between appear where a stretch has been opened
    const shut = open(base, [])
    const was = (x) => angle(v, shut, x)
    let last = arcLength(R, 0)
    const long = m.t1 - m.t0 < 9
    for (let y = Math.ceil(m.t0); y <= m.t1; y++) {
      const a = to(y)
      const [y0, y1] = [Math.max(y - 0.5, m.t0), Math.min(y + 0.5, m.t1)]
      const px = arcLength(R, to(y1) - to(y0)) / (y1 - y0)
      const opened = (to(y1) - to(y0)) / (was(y1) - was(y0))
      const five = y % 5 === 0 || long
      const strength = five ? 1 : clamp((px - (compact ? 26 : 34)) / 6) * clamp((opened - 1.1) / 0.12)
      if (strength < 0.02) continue
      const here = arcLength(R, a)
      const room = Math.min(here - last, arcLength(R, end) - here) > (compact ? 28 : 36)
      if (room && strength > 0.5) last = here
      const led = words.some((l) => l.line && Math.abs(arcLength(R, l.a - a)) < 20) // a job's own label is there
      years.push({ y, a, five, strength, named: room && !led })
    }
  }
  const outer = R + (compact ? 9 : 10)
  const rim = (a, text, look, key) => (
    <text key={key} transform={`rotate(${a})translate(0 ${-outer})${under(a) ? 'rotate(180)' : ''}`} dy="0.35em" textAnchor="middle" className={s.word} data-tone={look.tone} style={{ fontSize: labelled, fontWeight: look.weight, opacity: look.opacity }}>
      {text}
    </text>
  )
  const inside = g.j1 > g.j0 ? g.j0 : g.p1 > g.p0 ? g.p0 : g.s0

  // ---- chords, the new ones growing and the old ones going
  const drawTies = (which, grown, alpha, tag) =>
    ties(m, v, g, which).map((t) =>
      t.tone && alpha > 0.01 ? (
        <path key={tag + t.key} d={chord(t.ra, t.a0, t.a1, t.rb, t.b0, t.b1, grown)} className={s.chord} style={{ '--hue': t.tone === 'ink' ? 'var(--ink)' : `var(--${hue(m.byId[t.tone])})`, opacity: alpha }} />
      ) : null,
    )

  const button = (x) => {
    let d
    if (x.ring === 'inner') d = slice(g.inner[x.id].r0 - 1, g.inner[x.id].r1 + 1, to(x.v0), to(x.v1), 0)
    else if (x.ring === 'outer') {
      const l = g.lanes[x.id]
      d = (x.spans.length ? x.spans : [[v[0], v[v.length - 1]]]).map(([p, q]) => slice(l.r - l.width / 2 - 2, l.r + l.width / 2 + 2, to(p), to(q), 0)).join('')
    }
    const tiesTo = [
      x.skills?.length && `Skills: ${x.skills.map((k) => k.title).join(', ')}`,
      x.projects?.length && `Projects: ${x.projects.map((k) => k.title).join(', ')}`,
      x.jobs?.length && `During: ${x.jobs.map((k) => k.title).join(', ')}`,
      x.uses?.length && `Named in: ${x.uses.map((k) => k.title).join(', ')}`,
    ].filter(Boolean)
    const kind = { job: 'Job', study: 'Study', project: 'Project', skill: 'Skill area' }[x.kind]
    const name = `${kind}: ${[x.title, x.org, x.years].filter(Boolean).join(', ')}.${tiesTo.length ? ` ${tiesTo.join('. ')}.` : ''}`
    const props = {
      'data-id': x.id,
      role: 'button',
      tabIndex: x.id === tab ? 0 : -1,
      'aria-label': name,
      'aria-pressed': focus === x.id,
      className: s.hit,
      onKeyDown: onKey,
      onFocus: onSeen,
      onBlur: onLost,
    }
    if (d) return <path key={x.id} d={d} {...props} />
    const c = g.dots[x.id]
    const [cx, cy] = [c.r * Math.sin((c.a * Math.PI) / 180), -c.r * Math.cos((c.a * Math.PI) / 180)]
    return <circle key={x.id} cx={cx} cy={cy} r={c.size + 4} {...props} />
  }

  const age = m.inner.filter((x) => x.kind === 'job')
  return (
    <svg ref={svg} className={s.svg} width={W} height={H} viewBox={`${-W / 2} ${-H / 2} ${W} ${H}`} role="group" aria-label={`Chart of ${m.name}. Arrow keys walk through it in date order.`}>
      <defs>
        {[...HUES, 'ink'].map((c) => (
          <pattern key={c} id={`${id}-${c}`} width="4.5" height="4.5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <rect width="4.5" height="4.5" fill="var(--sheet)" />
            <rect width="2.2" height="4.5" fill={`var(--${c})`} />
          </pattern>
        ))}
        <pattern id={`${id}-study`} width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width="6" height="6" fill="var(--sheet)" />
          <rect width="1.2" height="6" fill={tint(0.55)} />
        </pattern>
      </defs>
      <g aria-hidden="true">
        {o.circle > 0 && <circle r={o.home} className={s.first} pathLength="1" strokeDasharray={`${o.sweep} 1`} transform="rotate(-90)" opacity={o.circle} />}
        {!m.marks.length && <circle r={g.centre + 6} className={s.first} />}

        <g opacity={o.rings}>
          {years.map((k) => (
            <path key={k.y} d={spoke(k.a, inside, R + 3)} className={s.tick} opacity={k.strength * (k.five ? 1 : 0.55)} />
          ))}
          {m.dated && [0, end].map((a) => <path key={a} d={spoke(a, inside, R + 3)} className={s.edge} />)}
          {g.p1 > g.p0 && m.dots.length > 0 && <path d={arc(m.dots.length ? g.dots[m.dots[0].id].r : g.p0, 0, TURN)} className={s.track} />}
        </g>

        {before !== focus && drawTies(before, 1, clamp(1 - frame.t / 0.35), 'o')}
        {focus && drawTies(focus, smooth(clamp((frame.t - 0.25) / 0.75)), 1, 'n')}

        <g opacity={clamp(o.rings * 2)}>
          {m.lanes.map((x) => {
            const l = g.lanes[x.id]
            const colour = faded(`var(--${hue(x)})`, l.dim)
            const fill = hatched(x) && l.dim < 0.5 ? `url(#${id}-${hue(x)})` : colour
            const ends = x.spans.length ? [to(x.spans[0][0]), to(x.spans[x.spans.length - 1][1])] : [0, TURN]
            return (
              <g key={x.id}>
                <path d={arc(l.r, ...ends)} fill="none" stroke={colour} strokeWidth="1.2" strokeDasharray={x.spans.length ? undefined : '2 5'} />
                {x.spans.map(([p, q]) => (
                  <path key={p} d={slice(l.r - l.width / 2, l.r + l.width / 2, to(p), to(q), 0.5)} fill={fill} stroke={hatched(x) ? colour : 'none'} strokeWidth="0.8" />
                ))}
              </g>
            )
          })}
        </g>

        <g opacity={clamp(o.jobs * 3)}>
          {m.inner.map((x) => {
            const j = g.inner[x.id]
            const d = slice(j.r0, j.r1, to(x.v0), to(x.v1))
            if (x.kind === 'study') return <path key={x.id} d={d} fill={j.dim > 0.5 ? tint(0.05) : `url(#${id}-study)`} stroke={tint(0.45 + j.hot * 0.55 - j.dim * 0.25)} strokeWidth={1 + j.hot} />
            // tints of ink, the latest the deepest
            const deep = age.length > 1 ? lerp(0.27, 0.13, age.indexOf(x) / (age.length - 1)) : 0.2
            const undated = m.dated && !x.span
            return <path key={x.id} d={d} fill={tint(lerp(lerp(deep, 1, j.hot), 0.07, j.dim))} stroke={undated ? tint(0.5) : 'none'} strokeDasharray={undated ? '3 3' : undefined} />
          })}
        </g>

        <g opacity={clamp(o.rings * 2)}>
          {[...m.dots].sort((p, q) => g.dots[q.id].dim - g.dots[p.id].dim || g.dots[p.id].hot - g.dots[q.id].hot).map((x) => {
            const d = g.dots[x.id]
            const colour = faded('var(--ink)', d.dim * 0.85)
            const [cx, cy] = [d.r * Math.sin((d.a * Math.PI) / 180), -d.r * Math.cos((d.a * Math.PI) / 180)]
            return (
              <g key={x.id} style={{ color: colour }}>
                {x.span && <path d={arc(d.r, to(x.v0), to(x.v1))} className={s.whisker} strokeWidth={2 + d.hot * 1.5} />}
                <circle cx={cx} cy={cy} r={d.size} className={s.dot} data-hollow={x.span ? undefined : ''} />
              </g>
            )
          })}
        </g>

        <g opacity={o.words}>
          {m.dated && rim(0, m.startYear, { tone: 'ink', weight: 600, opacity: 1 }, 'start')}
          {m.dated && rim(end, m.endLabel, { tone: 'ink', weight: 600, opacity: 1 }, 'end')}
          {years.filter((k) => k.named).map((k) => rim(k.a, k.y, { tone: 'soft', weight: 400, opacity: k.strength }, k.y))}
          <Words list={words} before={wordsBefore} t={frame.t} id={id} alpha={1} />
        </g>
      </g>
      <g>{m.marks.map(button)}</g>
    </svg>
  )
}
export { hue, hatched }
