// The drawing. React lays out its parts once for each size of screen; paint() then moves them, frame by frame,
// without React: the ground by one transform, everything standing on it by its own, so signs and lettering keep
// their size while the ground stretches.
import { forwardRef, useImperativeHandle, useMemo, useRef } from 'react'
import { Glyph } from './Icons'
import { clamp, lerp, look, smooth } from './view'
import s from './drawing.module.css'

// A long name goes onto a second board, and a third.
export function boards(name) {
  const words = name.split(/\s+/)
  if (name.length <= 17) return [name]
  const rows = ['']
  for (const w of words) {
    const last = rows[rows.length - 1]
    if (last && (last + ' ' + w).length > 17 && rows.length < 3) rows.push(w)
    else rows[rows.length - 1] = last ? `${last} ${w}` : w
  }
  return rows
}
// Letters of most scripts are about half as wide as they are high; Chinese, Japanese and Korean ones are square.
const wide = (t) => [...t].reduce((n, c) => n + (/[\u1100-\u11ff\u2e80-\u9fff\uac00-\ud7af\uff00-\uffef]/.test(c) ? 1 : /[A-ZÀ-Þ]/.test(c) ? 0.62 : 0.5), 0)

function Board({ point, children, className, style }) {
  return (
    <div className={className} style={style}>
      <svg className={s.wood} viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        <path className={s.woodEdge} d={point ? 'M.6 4L94 2L99.400 50L94 98L.6 96L1.400 50Z' : 'M.8 3L99.400 2L98.800 97L.5 98Z'} />
        <path className={s.woodGrain} d={point ? 'M3 17C30 10 60 24 93 15M2 84C24 92 50 78 94 86M97 44L90 47L97 53' : 'M3 12C36 6 60 15 97 9M3 91C40 86 70 95 97 89'} />
      </svg>
      <span dir="auto">{children}</span>
    </div>
  )
}

// A name that has one word wider than its place is set smaller, so that the word stays whole.
const whole = (title, w, size) => {
  const widest = Math.max(...title.split(/\s+/).map(wide)) * size * 1.12
  return widest > w ? { fontSize: Math.max(12, (size * w) / widest) } : undefined
}

const at = (x, y, k = 1) => `translate(${x.toFixed(1)} ${y.toFixed(1)})${k === 1 ? '' : ` scale(${k.toFixed(3)})`}`

// Positions of everything for one place of the camera. The first drawing and every frame use the same sums.
function place(m, v, pos, z) {
  const c = look(v, m, pos, z)
  const flip = m.rtl ? (x) => v.W - x : (x) => x
  const X = (u) => c.ox + u * c.scale
  const Y = (h) => v.base - h * c.ky + c.oy
  const icon = lerp(v.phone ? 0.5 : 0.78, v.phone ? 0.85 : 1.15, z)
  return { ...c, flip, X, Y, icon }
}

const Scene = forwardRef(function Scene({ m, v, cur, fast, signRef, children }, ref) {
  const root = useRef(null)
  const first = useMemo(() => place(m, v, v.wayU[0], 0), [m, v])
  const ground = (c) => `matrix(${((m.rtl ? -1 : 1) * c.q).toFixed(5)} 0 0 ${c.ky.toFixed(4)} ${c.flip(c.ox).toFixed(2)} ${(v.base + c.oy).toFixed(2)})`
  const cairnAt = (c, i) => {
    const x = c.X(v.wayU[i])
    const y = c.Y(v.ridge(v.wayU[i]))
    const deep = clamp((v.axis - y) * 0.52, v.phone ? 14 : 24, v.phone ? 46 : 96)
    return [x, y, x + lerp(v.phone ? 6 : 16, v.phone ? 18 : 40, c.z), y + deep]
  }
  const sidePath = (c, i) => {
    const [x, y, x2, y2] = cairnAt(c, i)
    const f = c.flip
    return `M${f(x).toFixed(1)} ${(y + 2).toFixed(1)}C${f(x - 9).toFixed(1)} ${lerp(y, y2, 0.45).toFixed(1)} ${f(x2 + 5).toFixed(1)} ${lerp(y, y2, 0.4).toFixed(1)} ${f(x2).toFixed(1)} ${(y2 - 3).toFixed(1)}`
  }
  const isCairn = (w) => w.kind === 'cairn' || w.kind === 'more'
  const spot = (c, i) => {
    const w = m.ways[i]
    if (isCairn(w)) {
      const [, , x, y] = cairnAt(c, i)
      return [x, y]
    }
    if (w.kind === 'trailhead') return [c.X(v.u0), c.Y(v.ridge(v.u0))]
    // a hut, a spring or the register stands a step ahead of where the marker stops, so that it is not hidden by it
    if (w.kind !== 'stage') {
      const u = v.wayU[i] + lerp(v.phone ? 5 : 12, v.phone ? 30 : 42, c.z) / c.scale
      return [c.X(u), c.Y(v.ridge(u))]
    }
    const h = w.behind ? Math.max(v.backHeight(w, v.wayU[i]), v.ridge(v.wayU[i])) : v.ridge(v.wayU[i])
    return [c.X(v.wayU[i]), c.Y(h)]
  }
  const treeAt = (c, t) => {
    const y = c.Y(v.ridge(t.u))
    return at(c.flip(c.X(t.u)), y + (v.axis - y) * t.deep, t.size * c.icon * 0.8)
  }

  useImperativeHandle(ref, () => ({
    // where a waypoint is on the screen now, for taps
    spots(pos, z) {
      const c = place(m, v, pos, z)
      return m.ways.map((w, i) => {
        const [x, y] = spot(c, i)
        return { i, x: c.flip(x), y, tick: c.flip(c.X(v.wayU[i])) }
      })
    },
    // a ridge behind the route takes its name above the names in front of it
    settle() {
      const all = [...root.current.querySelectorAll('[data-p="name"]')]
      const boxOf = (n) => ({ x: +n.dataset.u * v.wide, w: n.offsetWidth, y: +(n.dataset.raw || n.dataset.y), h: n.offsetHeight })
      const set = all.filter((n) => !n.dataset.back).map(boxOf)
      for (const n of all.filter((n) => n.dataset.back)) {
        const b = boxOf(n)
        for (const o of set.sort((p, q) => q.y - p.y)) if (Math.abs(o.x - b.x) < (o.w + b.w) / 2 + 4 && b.y > o.y - o.h - 6 && b.y - b.h < o.y) b.y = o.y - o.h - 6
        n.dataset.y = b.y
        set.push(b)
      }
    },
    // `reveal` runs from 0 to 1 while the names appear in the opening
    paint(pos, z, reveal = 1) {
      const el = root.current
      if (!el) return null
      const c = place(m, v, pos, z)
      const q = (k) => el.querySelectorAll(`[data-p="${k}"]`)
      // the parts are looked up once for each layout, and again when a new one (fonts, size, date) replaces it
      if (el.layout !== v) {
        el.layout = v
        el.parts = Object.fromEntries(['ground', 'coarse', 'fine', 'year', 'way', 'side', 'tick', 'tree', 'name', 'near', 'tag', 'under', 'break', 'sign', 'pin', 'plumb', 'now', 'bracket', 'no'].map((k) => [k, [...q(k)]]))
      }
      const p = el.parts
      const set = (n, k, val) => n && n.setAttribute(k, val)
      const X = (u) => c.flip(c.X(u))
      const show = (n, o) => {
        n.style.opacity = o.toFixed(3)
        n.style.visibility = o < 0.01 ? 'hidden' : ''
      }

      p.ground.forEach((n) => set(n, 'transform', ground(c)))
      p.coarse.forEach((n) => show(n, 0.55 * (1 - smooth(clamp(z * 2.2 - 0.4, 0, 1)))))
      p.fine.forEach((n) => show(n, 0.68 * smooth(clamp(z * 1.8 - 0.6, 0, 1))))
      p.year.forEach((n, i) => {
        const y = v.years[i]
        set(n, 'transform', at(X(y.u), 0))
        show(n, y.wide ? 1 : clamp(z * 2.4 - 1, 0, 1))
      })
      p.break.forEach((n, i) => set(n, 'transform', at(X(m.breaks[i].u), v.axis)))
      p.now.forEach((n) => set(n, 'transform', at(X(m.nowU), 0)))
      p.tree.forEach((n, i) => set(n, 'transform', treeAt(c, v.trees[i])))
      p.way.forEach((n) => {
        const i = +n.dataset.i
        const [x, y] = spot(c, i)
        set(n, 'transform', at(c.flip(x), y, c.icon * lerp(v.crowd[i], 1, z)))
      })
      p.no.forEach((n) => show(n, clamp(z * 3 - 1.2, 0, 1)))
      p.side.forEach((n) => set(n, 'd', sidePath(c, +n.dataset.i)))
      p.tick.forEach((n, i) => set(n, 'transform', at(X(v.wayU[i]), v.axis)))

      // names on the whole route
      const far = clamp(1 - z * 2.6, 0, 1)
      p.name.forEach((n) => {
        const x = X(+n.dataset.u)
        const seen = clamp((reveal * 1.3 - (m.rtl ? v.W - x : x) / v.W) * 5, 0, 1)
        n.style.transform = `translate(${x.toFixed(1)}px, ${(+n.dataset.y + c.oy - (c.ky - 1) * 40).toFixed(1)}px) translate(-50%, ${n.dataset.under ? '0' : '-100%'})`
        show(n, far * seen)
      })
      p.bracket.forEach((n) => {
        const a = c.X(+n.dataset.a)
        const b = c.X(+n.dataset.b)
        set(n, 'd', `M${c.flip(a + 3)} ${+n.dataset.y + 9}V${+n.dataset.y + 4}H${c.flip(b - 3)}V${+n.dataset.y + 9}`)
        show(n, far * reveal)
      })
      // close in, the name of a stage stays over the part of it that is in the picture
      const near = clamp(z * 2.4 - 1.2, 0, 1)
      p.near.forEach((n, i) => {
        const l = v.nears[i]
        const a = Math.max(8, c.X(l.s.a))
        const b = Math.min(v.W - 8, c.X(l.s.b))
        const x = clamp((c.X(l.s.a) + c.X(l.s.b)) / 2, Math.min(a + l.w / 2, b), Math.max(b - l.w / 2, a))
        n.style.transform = `translate(${c.flip(x).toFixed(1)}px, 0) translate(-50%, 0)`
        n.style.setProperty('--run', `${Math.max(0, b - a - 14).toFixed(0)}px`)
        n.style.setProperty('--off', `${((c.flip((a + b) / 2) - c.flip(x))).toFixed(1)}px`)
        show(n, near * clamp((b - a - l.w * 0.72) / (l.w * 0.25), 0, 1))
      })
      p.tag.forEach((n, i) => {
        const t = v.tags[i]
        const [x, y] = spot(c, t.i)
        const dx = t.low ? 28 * c.icon : 0
        n.style.transform = t.low
          ? `translate(${c.flip(x + dx).toFixed(1)}px, ${(y - 12).toFixed(1)}px) translate(${m.rtl ? '-100%' : '0'}, -50%)`
          : `translate(${c.flip(x).toFixed(1)}px, ${(y - 36 * c.icon).toFixed(1)}px) ${n.dataset.on ? `translate(${m.rtl ? `calc(-100% + ${v.phone ? 6 : 16}px)` : v.phone ? '-6px' : '-16px'}, -100%)` : 'translate(-50%, -100%)'}`
        // a neighbour's name gives way to the marker
        const covered = !t.low && !n.dataset.on && Math.abs(c.x - x) < t.w / 2 + 24
        show(n, covered ? 0 : near)
      })
      p.under.forEach((n, i) => {
        const h = v.underHuts[i]
        const w = v.wayU[h.i]
        n.style.transform = `translate(${X(w).toFixed(1)}px, ${(c.Y(v.ridge(w)) + 10).toFixed(1)}px) translate(-50%, 0)`
        show(n, far * reveal)
      })

      // the signpost
      const sx = c.X(v.u0)
      p.sign.forEach((n) => {
        const k = lerp(v.signWide, v.signClose, z)
        n.style.transform = `translate(${c.flip(sx).toFixed(1)}px, ${(c.Y(v.ridge(v.u0)) + 3).toFixed(1)}px)`
        n.style.setProperty('--k', k.toFixed(4))
        n.style.setProperty('--leg', `${lerp(v.legWide, v.legClose, z).toFixed(1)}px`)
      })

      const y = c.Y(v.ridge(pos))
      const x = c.flip(c.x)
      p.pin.forEach((n) => (n.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`))
      if (m.ways.length > 1 || v.phone) p.plumb.forEach((n) => set(n, 'd', `M${x.toFixed(1)} ${(y + 5).toFixed(1)}V${v.axis + v.ruler}`))
      return { x, y, signSeen: sx > -v.signW * 0.12 }
    },
  }), [m, v])

  const c = first
  const pct = (x) => `${((x / v.W) * 100).toFixed(2)}%`
  const pcy = (y) => `${((y / v.H) * 100).toFixed(2)}%`
  const rows = boards(m.name)
  const size = Math.min(64, (v.signW - 84) / Math.max(4, ...rows.map(wide)))

  return (
    <div ref={root} className={s.drawing} data-fast={fast || undefined}>
      <svg className={s.svg} viewBox={`0 0 ${v.W} ${v.H}`} aria-hidden="true">
        <defs>
          <clipPath id="tp-ground">
            <rect x="0" y="0" width={v.W} height={v.axis} />
          </clipPath>
        </defs>
        {v.years.map((y) => (
          <g key={y.y} data-p="year" transform={at(c.flip(c.X(y.u)), 0)} style={{ opacity: y.wide ? 1 : 0 }}>
            <path className={s.column} d={`M0 ${v.header}V${v.axis}`} />
            <path className={s.yearTick} d={`M0 ${v.axis}v5`} />
            <text className={s.year} y={v.H - (v.phone ? 9 : 10)}>
              {y.y}
            </text>
          </g>
        ))}
        <g clipPath="url(#tp-ground)">
          {v.back.length > 0 && (
            <g data-p="ground" transform={ground(c)}>
              {v.back.map((b) => (
                <g key={b.n}>
                  <path className={s.backFill} d={b.fill} />
                  <path className={s.backLine} d={b.line} />
                </g>
              ))}
            </g>
          )}
          <g data-p="ground" transform={ground(c)}>
            <path className={s.slope} d={v.fill} />
            <path data-p="coarse" className={s.hatch} style={{ opacity: 0.55 }} d={v.coarse} />
            <path data-p="fine" className={s.hatch} style={{ opacity: 0 }} d={v.fine} />
            {m.huts.map((h, i) => {
              const pts = Array.from({ length: 24 }, (_, k) => {
                const u = h.a + ((h.b - h.a) * k) / 23
                return `${(u * v.wide).toFixed(1)} ${(7 - v.ridge(u)).toFixed(1)}`
              })
              return <path key={i} className={s.study} d={`M${pts.join('L')}`} />
            })}
            {v.solid.map((d, i) => (
              <path key={i} className={s.ridge} d={d} />
            ))}
            {v.dashed.map((d, i) => (
              <path key={i} className={`${s.ridge} ${s.dashed}`} d={d} />
            ))}
          </g>
          {v.trees.map((t, i) => (
            <g key={i} data-p="tree" transform={treeAt(c, t)} className={s.tree}>
              <path d={t.far ? 'M0 0V-5M-6-5H6L0-22Z' : 'M0 0V-4M-6-4L0-13L6-4ZM-4.500-10L0-19L4.500-10'} />
            </g>
          ))}
        </g>
        <path className={s.axis} d={`M0 ${v.axis}H${v.W}`} />
        <path data-p="plumb" className={s.plumb} d="" />
        {m.nowU !== null && (
          <g data-p="now" transform={at(c.flip(c.X(m.nowU)), 0)}>
            <path className={s.nowLine} d={`M0 ${v.header + 20}V${v.axis + 6}`} />
          </g>
        )}
        {m.breaks.map((b, i) => (
          <g key={i} data-p="break" transform={at(c.flip(c.X(b.u)), v.axis)}>
            <title>{b.text}</title>
            <path className={s.break} d="M-9 9L-3-9L3-9L-3 9Z" />
            <path className={s.yearTick} d="M-9 9L-3-9M-3 9L3-9" />
          </g>
        ))}
        {v.labels
          .filter((l) => l.many || l.bare)
          .map((l) => (
            <path key={l.id} data-p="bracket" data-a={l.a} data-b={l.b} data-y={l.bottom} className={s.bracket} d={`M${c.flip(c.X(l.a) + 3)} ${l.bottom + 9}V${l.bottom + 4}H${c.flip(c.X(l.b) - 3)}V${l.bottom + 9}`} />
          ))}
        {m.ways.map((w, i) => isCairn(w) && <path key={w.id} data-p="side" data-i={i} data-on={i === cur} className={s.side} d={sidePath(c, i)} />)}
        {m.ways.map((w, i) => {
          if (w.kind === 'trailhead' && !v.phone) return null
          const [x, y] = spot(c, i)
          return (
            <g key={w.id} data-p="way" data-i={i} data-on={i === cur} className={s.way} transform={at(c.flip(x), y, c.icon * v.crowd[i])}>
              {i === cur && <circle className={s.ring} data-always={isCairn(w) || undefined} r="24" cy={w.kind === 'stage' ? 0 : -14} />}
              {w.kind === 'stage' ? (
                <>
                  <circle className={s.stop} r="11" />
                  <text className={s.stopNo} y="4.4" data-p={v.crowd[i] < 1 ? 'no' : undefined} style={v.crowd[i] < 1 ? { opacity: 0 } : undefined}>{w.n}</text>
                </>
              ) : (
                <Glyph kind={w.kind} side={w.side} s={s} />
              )}
            </g>
          )
        })}
        {m.ways.map((w, i) => (
          <g key={w.id} data-p="tick" transform={at(c.flip(c.X(v.wayU[i])), v.axis)} data-on={i === cur} className={s.tick}>
            <path d={i === cur ? 'M0-7V11' : 'M0-3V7'} />
          </g>
        ))}
      </svg>

      <div className={s.names} dir={m.rtl ? 'rtl' : 'ltr'} aria-hidden="true">
        {!v.phone && (
          <div data-p="sign" className={s.sign} style={{ left: 0, top: 0, transform: `translate(${c.flip(c.X(v.u0))}px, ${c.Y(v.ridge(v.u0)) + 3}px)`, '--k': v.signWide.toFixed(3), '--leg': `${v.legWide}px` }}>
            <div className={s.post} />
            <div ref={signRef} dir={m.rtl ? 'rtl' : 'ltr'} className={s.signBoards} style={{ width: v.signW, [m.rtl ? 'right' : 'left']: -v.signLeft }}>
              <div className={s.postTop} />
              {rows.map((r, i) => (
                <Board key={i} point className={s.board} style={{ fontSize: size, marginInlineEnd: i % 2 ? 26 : 0 }}>
                  {r}
                </Board>
              ))}
              {m.sentence && <Board className={s.plate}>{m.sentence}</Board>}
            </div>
          </div>
        )}
        {[...v.labels, ...v.backLabels].map((l) => (
          <div key={l.id} data-p="name" data-u={l.u} data-y={l.bottom} data-raw={l.raw} data-back={l.s?.behind || undefined} className={s.name} style={{ width: l.w, left: 0, top: 0, transform: `translate(${c.flip(c.X(l.u))}px, ${l.bottom}px) translate(-50%, -100%)` }}>
            {l.bare ? (
              <span className={s.years}>{l.s.n}</span>
            ) : l.many ? (
              <>
                <b className={s.many}>{l.many}</b>
                {l.years && <span className={s.years} dir="ltr">{l.years}</span>}
              </>
            ) : (
              <>
                <b dir="auto" style={whole(l.s.title, l.w, v.phone ? 13 : 17)}>
                  {l.s.title}
                </b>
                {l.s.sub && !v.phone && <span>{l.s.sub}</span>}
                {l.s.when && <span className={s.years} dir="ltr">{l.s.when}</span>}
              </>
            )}
          </div>
        ))}
        {v.underHuts.map((h) => (
          <div key={h.i} data-p="under" className={s.under} style={{ width: h.w }}>
            {h.title}
          </div>
        ))}
        {v.nears.map((l) => (
          <div key={l.id} data-p="near" data-row={l.row} className={s.near} style={{ width: l.w, opacity: 0, visibility: 'hidden' }}>
            <b dir="auto">{l.s.title}</b>
            <span dir={m.rtl ? 'rtl' : 'ltr'}>
              {!(v.phone && l.w < 170) && l.s.sub}
              {l.s.when && <i dir="ltr">{l.s.when}</i>}
            </span>
          </div>
        ))}
        {v.tags.map((t) => {
          const w = m.ways[t.i]
          return (
            <div key={t.i} data-p="tag" data-low={t.low || undefined} data-on={t.i === cur || undefined} data-spring={w.kind === 'spring' || undefined} className={s.tag} style={{ width: t.w, opacity: 0, visibility: 'hidden' }}>
              <span>{w.kind === 'hut' ? w.school : w.title}</span>
            </div>
          )
        })}
      </div>
      {children}
    </div>
  )
})

export default Scene
