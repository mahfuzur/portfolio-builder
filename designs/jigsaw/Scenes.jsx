// The built-in pictures: a hillside, a desk, a row of houses and a shelf, printed in three flat
// colours and ink. Each is drawn to the size it gets, from a seed, and says nothing about anyone.
// `top` is how much of the upper edge must stay clear for words.
import { dice } from './cut'

const C = {
  face: 'var(--face)',
  ink: 'var(--ink)',
  coral: 'var(--coral)',
  teal: 'var(--teal)',
  mustard: 'var(--mustard)',
  coralL: 'var(--coral-l)',
  tealL: 'var(--teal-l)',
  mustardL: 'var(--mustard-l)',
  olive: 'var(--olive)',
}
const B = 40 // everything is printed a little past its edge, so knobs are never blank
const f = (v) => Math.round(v * 10) / 10
const pick = (rnd, list) => list[Math.floor(rnd() * list.length)]

// a smooth line through points, closed down to y = base
function hill(points, base) {
  let d = `M${f(points[0][0])} ${f(points[0][1])}`
  for (let i = 1; i < points.length; i++) {
    const [x0, y0] = points[i - 1]
    const [x1, y1] = points[i]
    const m = (x0 + x1) / 2
    d += `C${f(m)} ${f(y0)} ${f(m)} ${f(y1)} ${f(x1)} ${f(y1)}`
  }
  return `${d}V${f(base)}H${f(points[0][0])}Z`
}

function Tree({ x, y, s, kind, fill }) {
  if (kind === 'tall')
    return (
      <g transform={`translate(${f(x)} ${f(y)}) scale(${f(s)})`}>
        <path d="M0 0V-30" stroke={C.ink} strokeWidth="2.4" />
        <path d="M0-66C11-48 13-34 10-20 7-12-7-12-10-20-13-34-11-48 0-66Z" fill={fill} />
        <path d="M0-14V-48M0-24l5-6M0-32l-5-6" stroke={C.ink} strokeWidth="1.4" fill="none" />
      </g>
    )
  return (
    <g transform={`translate(${f(x)} ${f(y)}) scale(${f(s)})`}>
      <path d="M0 0V-32" stroke={C.ink} strokeWidth="2.4" />
      <circle cy="-36" r="17" fill={fill} />
      <path d="M0-16V-44M0-26l7-7M0-32l-6-6" stroke={C.ink} strokeWidth="1.4" fill="none" />
    </g>
  )
}

function House({ x, y, w, h, wall, roof, kind, rnd }) {
  const rh = kind === 'flat' ? 9 : Math.min(w * 0.55, h * 0.5)
  const top = y - h
  const cols = Math.max(1, Math.floor((w - 8) / 20))
  const rows = Math.max(1, Math.floor((h - 34) / 27))
  const cell = w / cols
  const lit = Math.floor(rnd() * cols * rows)
  const glass = wall === C.ink ? C.mustard : wall === C.face ? C.teal : C.face
  return (
    <g>
      {kind === 'gable' && <rect x={f(x + w * 0.68)} y={f(top - rh * 0.95)} width="8" height={f(rh * 0.8)} fill={C.ink} />}
      <rect x={f(x)} y={f(top)} width={f(w + 0.6)} height={f(h + 1)} fill={wall} />
      {kind === 'gable' && <path d={`M${f(x - 4)} ${f(top + 1)}L${f(x + w / 2)} ${f(top - rh)}L${f(x + w + 4)} ${f(top + 1)}Z`} fill={roof} />}
      {kind === 'shed' && <path d={`M${f(x - 2)} ${f(top + 1)}V${f(top - rh * 0.75)}L${f(x + w + 3)} ${f(top - 5)}V${f(top + 1)}Z`} fill={roof} />}
      {kind === 'round' && <path d={`M${f(x)} ${f(top + 1)}A${f(w / 2)} ${f(Math.min(w / 2, rh))} 0 0 1 ${f(x + w)} ${f(top + 1)}Z`} fill={roof} />}
      {kind === 'flat' && <rect x={f(x - 3)} y={f(top - 7)} width={f(w + 6)} height="8" fill={roof} />}
      {Array.from({ length: cols * rows }, (_, i) => {
        const cx = x + cell * ((i % cols) + 0.5)
        const cy = top + 11 + Math.floor(i / cols) * 27
        return <path key={i} d={`M${f(cx - 5.5)} ${f(cy)}h11v14h-11z`} fill={i === lit && wall !== C.mustard ? C.mustard : glass} />
      })}
      <path d={`M${f(x + w / 2 - 6)} ${f(y + 1)}v-19a6 6 0 0 1 12 0v19z`} fill={wall === C.ink ? C.coral : C.ink} />
    </g>
  )
}

function Hillside({ w, h, top, words = [0, 0], rnd, tone, big }) {
  const room = Math.min(h - top, big ? 290 : 420)
  const sky = [C.face, C.mustardL, C.tealL, C.coralL][tone]
  const sun = tone === 1 ? C.coral : C.mustard
  const r = big ? Math.min(w * 0.27, h * 0.4, 210) : Math.min(room * 0.3, w * 0.13)
  const sx = big ? w * 0.5 : w * rnd.between(0.66, 0.8)
  const sy = big ? Math.max(words[0] + words[1] * 0.55, Math.min(h * 0.43, r + 34)) : top + room * 0.36
  const wave = (n, base, amp) =>
    Array.from({ length: n + 1 }, (_, i) => [-B + ((w + 2 * B) * i) / n, base + (i % 2 ? -amp : amp) * rnd.between(0.5, 1)])
  const far = wave(big ? 5 : 4, h - room * (big ? 0.66 : 0.5), room * 0.12)
  const mid = wave(3, h - room * (big ? 0.42 : 0.3), room * 0.11)
  const near = big
    ? [[-B, h - room * 0.34], [w * 0.2, h - room * 0.22], [w * 0.42, h - 10], [w * 0.6, h - 8], [w * 0.82, h - room * 0.24], [w + B, h - room * 0.3]]
    : wave(2, h - room * 0.1, room * 0.07)
  const at = (pts, x) => {
    for (let i = 1; i < pts.length; i++) {
      if (x <= pts[i][0]) {
        const t = (x - pts[i - 1][0]) / (pts[i][0] - pts[i - 1][0])
        const e = t * t * (3 - 2 * t)
        return pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * e
      }
    }
    return pts.at(-1)[1]
  }
  const s = big ? Math.min(1.05, room / 150) : Math.min(1.1, room / 130)
  const hx = w * rnd.between(0.24, 0.3)
  return (
    <>
      <rect x={-B} y={-B} width={w + 2 * B} height={h + 2 * B} fill={sky} />
      <circle cx={f(sx)} cy={f(sy)} r={f(r)} fill={sun} />
      {big && <circle cx={f(sx)} cy={f(sy)} r={f(r + 15)} fill="none" stroke={C.mustard} strokeWidth="2.5" strokeDasharray="1 11" strokeLinecap="round" />}
      <path d={hill(far, h + B)} fill={tone === 2 ? C.mustardL : C.tealL} />
      <path d={hill(mid, h + B)} fill={C.coral} />
      {[0, 1, 2, 3].map((i) => (
        <path key={i} d={`M${f(w * 0.46 + i * 26)} ${f(at(mid, w * 0.46 + i * 26) + 4)}C${f(w * 0.5 + i * 38)} ${f(h - room * 0.2)} ${f(w * 0.52 + i * 52)} ${f(h)} ${f(w * 0.53 + i * 74)} ${f(h + B)}`} fill="none" stroke={C.coralL} strokeWidth="2.6" />
      ))}
      {[0, 1, 2].map((i) => {
        const x = hx + i * 34 * s
        return <House key={i} x={x} y={at(mid, x) + 9 * s} w={30 * s} h={[36, 48, 32][i] * s} wall={[C.face, C.mustard, C.face][i]} roof={C.ink} kind={['gable', 'gable', 'shed'][i]} rnd={rnd} />
      })}
      <path d={hill(near, h + B)} fill={C.teal} />
      {big && <path d={`M${f(w * 0.3)} ${f(h + B)}C${f(w * 0.36)} ${f(h - 18)} ${f(w * 0.68)} ${f(h - 18)} ${f(w * 0.74)} ${f(h + B)}Z`} fill={C.face} />}
      {(big ? [0.04, 0.115, 0.185, 0.8, 0.87, 0.955] : [0.08, 0.19, 0.62, 0.9]).map((t, i) => {
        const x = w * t + rnd.between(-5, 5)
        return <Tree key={t} x={x} y={at(near, x) + 6} s={s * rnd.between(0.8, 1.1)} kind={i % 2 ? 'round' : 'tall'} fill={[C.mustard, C.olive, C.face][(i + tone) % 3]} />
      })}
      {(big ? (w < 400 ? [] : [[0.055, 4], [0.105, 18], [0.94, 10]]) : [[0.2, 0.2], [0.28, 0.12]]).map(([a, b], i) => (
        <path key={i} d={`M${f(w * a - 9)} ${f(big ? top - b : top + room * b - 5)}q6-3 9 5q3-8 9-5`} fill="none" stroke={C.ink} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      ))}
    </>
  )
}

function Houses({ w, h, top, rnd, tone }) {
  const sky = [C.mustardL, C.tealL, C.face, C.coralL][tone]
  const room = h - top
  const ground = h - Math.min(20, room * 0.14)
  const out = []
  const walls = [C.coral, C.face, C.teal, C.mustard, C.ink, C.face]
  let x = -B + rnd.between(0, 14)
  let i = Math.floor(rnd() * 6)
  while (x < w + B) {
    const hw = rnd.between(38, 74)
    const wall = walls[i % walls.length]
    const kind = pick(rnd, ['gable', 'gable', 'flat', 'shed', 'round'])
    const hh = Math.max(34, Math.min(170, room) * rnd.between(0.36, 0.62))
    out.push(<House key={i} x={x} y={ground} w={hw} h={hh} wall={wall} roof={wall === C.ink ? C.coral : wall === C.coral ? C.ink : wall === C.teal ? C.mustard : pick(rnd, [C.coral, C.teal, C.ink])} kind={kind} rnd={rnd} />)
    x += hw
    if (rnd() < 0.24) {
      out.push(<Tree key={`t${i}`} x={x + 17} y={ground} s={rnd.between(0.75, 1)} kind={pick(rnd, ['tall', 'round'])} fill={sky === C.tealL ? C.olive : C.teal} />)
      x += 34
    }
    i++
  }
  const mx = w * rnd.between(0.12, 0.88)
  return (
    <>
      <rect x={-B} y={-B} width={w + 2 * B} height={h + 2 * B} fill={sky} />
      <circle cx={f(mx)} cy={f(top + room * 0.24)} r={f(Math.min(24, room * 0.16))} fill={tone === 0 ? C.coral : C.mustard} />
      {out}
      <rect x={-B} y={f(ground)} width={w + 2 * B} height={h + B - ground} fill={C.ink} />
      <path d={`M${-B} ${f((ground + h) / 2)}H${w + B}`} stroke={C.face} strokeWidth="2.4" strokeDasharray="15 13" />
    </>
  )
}

function Pot({ x, y, s, fill }) {
  return (
    <g transform={`translate(${f(x)} ${f(y)}) scale(${f(s)})`}>
      <path d="M0-26C-4-44-20-48-26-66-10-66-1-54 0-40 0-58 8-76 24-82 26-62 12-50 0-26Z" fill={C.teal} />
      <path d="M0-24C-1-42-10-54-18-60M0-30C2-50 12-66 19-74" stroke={C.face} strokeWidth="1.6" fill="none" />
      <path d="M-15-28H15L11 0H-11Z" fill={fill} />
      <path d="M-17-30H17V-23H-17Z" fill={C.ink} />
    </g>
  )
}

// books standing between x0 and x1 on the line y
function Books({ x0, x1, y, tall, rnd, k = 0 }) {
  const out = []
  let x = x0
  let i = k
  const cols = [C.coral, C.teal, C.ink, C.mustard, C.face, C.olive]
  while (x < x1 - 12) {
    const bw = Math.min(rnd.between(12, 25), x1 - x)
    const bh = tall * rnd.between(0.62, 1)
    const c = cols[i % cols.length]
    const mark = c === C.face || c === C.mustard ? C.ink : C.face
    out.push(
      <g key={i}>
        <rect x={f(x)} y={f(y - bh)} width={f(bw - 1.4)} height={f(bh)} fill={c} />
        <path d={`M${f(x)} ${f(y - bh * 0.82)}h${f(bw - 1.4)}M${f(x)} ${f(y - bh * 0.2)}h${f(bw - 1.4)}`} stroke={mark} strokeWidth="2" />
      </g>,
    )
    x += bw
    i++
  }
  return out
}

function Desk({ w, h, top, rnd, tone }) {
  const room = h - top
  const s = Math.max(0.55, Math.min(1.35, room / 150))
  const y = h - Math.min(34, room * 0.2)
  const wall = [C.tealL, C.mustardL, C.coralL, C.face][tone]
  const lx = w * 0.3
  const wx = w * 0.72
  const ww = Math.min(118 * s, w * 0.3)
  const wh = Math.min(room * 0.52, 104 * s)
  const wy = y - 34 * s - wh
  return (
    <>
      <rect x={-B} y={-B} width={w + 2 * B} height={h + 2 * B} fill={wall} />
      <g>
        <rect x={f(wx - ww / 2)} y={f(wy)} width={f(ww)} height={f(wh)} fill={C.face} />
        <circle cx={f(wx + ww * 0.17)} cy={f(wy + wh * 0.42)} r={f(wh * 0.21)} fill={C.mustard} />
        <path d={`M${f(wx - ww / 2)} ${f(wy + wh * 0.8)}q${f(ww * 0.25)}-${f(wh * 0.34)} ${f(ww * 0.55)}-${f(wh * 0.08)}t${f(ww * 0.45)}-${f(wh * 0.06)}V${f(wy + wh)}H${f(wx - ww / 2)}Z`} fill={C.teal} />
        <path d={`M${f(wx - ww / 2)} ${f(wy)}h${f(ww)}v${f(wh)}h${f(-ww)}zM${f(wx)} ${f(wy)}v${f(wh)}M${f(wx - ww / 2)} ${f(wy + wh / 2)}h${f(ww)}`} fill="none" stroke={C.ink} strokeWidth={f(3.4 * s)} />
      </g>
      {/* light, then the lamp */}
      <path d={`M${f(lx + 34 * s)} ${f(y - 92 * s)}L${f(lx + 2 * s)} ${f(y)}H${f(lx + 128 * s)}L${f(lx + 72 * s)} ${f(y - 92 * s)}Z`} fill={C.mustard} opacity=".55" />
      <g transform={`translate(${f(lx)} ${f(y)}) scale(${f(s)})`}>
        <path d="M-24 0a24 10 0 0 1 48 0z" fill={C.ink} />
        <path d="M0-6L-20-62 32-112" fill="none" stroke={C.ink} strokeWidth="4.5" strokeLinejoin="round" />
        <circle cx="-20" cy="-62" r="5" fill={C.mustard} />
        <path d="M28-118L76-104 78-88 24-98Z" fill={C.coral} />
      </g>
      <g transform={`translate(${f(w * 0.1)} ${f(y)}) scale(${f(s)})`}>
        <rect x="-32" y="-13" width="66" height="13" fill={C.teal} />
        <rect x="-26" y="-25" width="58" height="12" fill={C.coral} />
        <rect x="-30" y="-36" width="52" height="11" fill={C.ink} />
        <path d="M-32-6.500h66M-26-19h58M-30-30.500h52" stroke={C.face} strokeWidth="1.600" />
      </g>
      <g transform={`translate(${f(w * 0.52)} ${f(y)}) scale(${f(s)})`}>
        <path d="M-15-28H13V-6a6 6 0 0 1-6 6H-9a6 6 0 0 1-6-6Z" fill={C.face} />
        <path d="M13-22h5a6 6 0 0 1 0 13h-5" fill="none" stroke={C.face} strokeWidth="4" />
        <path d="M-15-19H13" stroke={C.coral} strokeWidth="4" />
        <path d="M-6-34q-5-7 0-13t0-13M4-34q-5-7 0-13" fill="none" stroke={C.ink} strokeWidth="1.800" strokeLinecap="round" />
      </g>
      <Pot x={w * 0.92} y={y} s={s * rnd.between(0.85, 1)} fill={C.coral} />
      <rect x={-B} y={f(y)} width={w + 2 * B} height={h + B - y} fill={C.ink} />
      <path d={`M${-B} ${f(y + 3)}H${w + B}`} stroke={C.coral} strokeWidth="6" />
    </>
  )
}

function Shelf({ w, h, top, rnd, tone, plain }) {
  const wall = plain ? C.face : [C.tealL, C.coralL, C.mustardL, C.face][tone]
  const room = h - top
  const two = room > 210
  const y = h - 16
  const one = (base, tall, k) => {
    const gap = w * rnd.between(0.4, 0.56)
    return (
      <g key={base}>
        <Books x0={k ? w * 0.3 : 18} x1={gap} y={base} tall={tall} rnd={rnd} k={k} />
        <Pot x={k ? w * 0.13 : gap + 40} y={base} s={Math.min(1, tall / 84)} fill={k ? C.coral : C.mustard} />
        <Books x0={k ? w * 0.72 : gap + 82} x1={w - (k ? 26 : 74)} y={base} tall={tall * 0.94} rnd={rnd} k={k + 2} />
        {!k && (
          <g transform={`translate(${f(w - 40)} ${f(base)}) scale(${f(Math.min(1, tall / 84))})`}>
            <path d="M-16 0h32v-5h-32zM0-5v-9" stroke={C.ink} strokeWidth="4" fill={C.ink} />
            <circle cy="-36" r="21" fill={C.teal} />
            <path d="M-13-44q8-10 15-5t-2 12q-12 5-13-7zM4-26q9-7 12-1t-9 8z" fill={C.mustard} />
            <path d="M-15-58a26 26 0 1 0 34 38" fill="none" stroke={C.ink} strokeWidth="3" />
          </g>
        )}
        <path d={`M${-B} ${f(base)}H${w + B}V${f(base + 9)}H${-B}Z`} fill={C.coral} />
        <path d={`M${-B} ${f(base + 9)}H${w + B}`} stroke={C.ink} strokeWidth="3" />
      </g>
    )
  }
  const tall = Math.min(100, (two ? room / 2 : room) - 34)
  return (
    <>
      <rect x={-B} y={-B} width={w + 2 * B} height={h + 2 * B} fill={wall} />
      {two && one(y - room / 2 + 6, tall, 3)}
      {one(y, tall, 0)}
    </>
  )
}

// grass and flowers along the foot of a page of text
function Meadow({ w, h, top, rnd }) {
  const room = Math.min(h - top, 130)
  const n = Math.round(w / 26)
  return (
    <>
      <rect x={-B} y={-B} width={w + 2 * B} height={h + 2 * B} fill={C.face} />
      {Array.from({ length: n }, (_, i) => {
        const x = -8 + ((w + 16) * i) / (n - 1) + rnd.between(-7, 7)
        const t = Math.abs(x / w - 0.5) * 2
        const s = Math.max(0.2, room * (0.3 + 0.62 * t) * rnd.between(0.65, 1))
        const c = pick(rnd, [C.coral, C.mustard, C.teal, C.coral])
        if (i % 3 === 1)
          return (
            <g key={i}>
              <path d={`M${f(x)} ${f(h + 6)}V${f(h - s + 5)}M${f(x)} ${f(h - s * 0.4)}q10-2 12-12M${f(x)} ${f(h - s * 0.25)}q-10-2-12-12`} fill="none" stroke={C.teal} strokeWidth="2.6" />
              <circle cx={f(x)} cy={f(h - s)} r={f(Math.min(9, 4 + s * 0.1))} fill={c} />
              <circle cx={f(x)} cy={f(h - s)} r="2.800" fill={c === C.mustard ? C.ink : C.face} />
            </g>
          )
        return <path key={i} d={`M${f(x - 6)} ${f(h + 6)}q2-${f(s * 0.5)}-6-${f(s * 0.72)}q9 ${f(s * 0.2)} 9 ${f(s * 0.5)}q1-${f(s * 0.5)} 8-${f(s * 0.8)}q-4 ${f(s * 0.4)} 0 ${f(s * 0.86)}z`} fill={i % 2 ? C.teal : C.olive} />
      })}
      <path d={`M${-B} ${h - 5}q${f(w * 0.25)}-9 ${f(w * 0.5 + B)}-2t${f(w * 0.5 + B)}-1V${h + B}H${-B}Z`} fill={C.teal} />
    </>
  )
}

// The lamp's cord, hanging from the desk down through every job to a plug: a hint for assembling.
function Cord({ x, from, to, rnd }) {
  const n = Math.max(2, Math.round((to - from) / 74))
  const step = (to - from - 42) / n
  let d = `M${f(x)} ${f(from)}`
  for (let i = 0; i < n; i++) {
    const a = (i % 2 ? -1 : 1) * rnd.between(5, 9)
    d += `c${f(a)} ${f(step * 0.35)} ${f(a)} ${f(step * 0.65)} 0 ${f(step)}`
  }
  return (
    <>
      <path d={d} fill="none" stroke={C.ink} strokeWidth="3.600" />
      <g transform={`translate(${f(x)} ${f(to - 42)})`}>
        <path d="M-9 0h18v11a9 9 0 0 1-18 0z" fill={C.coral} />
        <path d="M-4.500 19v9M4.500 19v9" stroke={C.ink} strokeWidth="3" />
      </g>
    </>
  )
}

const KINDS = { hillside: Hillside, houses: Houses, desk: Desk, shelf: Shelf, meadow: Meadow, cord: Cord }
export const PICTURES = ['houses', 'hillside', 'shelf', 'desk']

// Every scene once, out of sight; panels, pieces and the lid all point at these.
export function SceneStore({ scenes, className }) {
  return (
    <svg className={className} width="0" height="0" aria-hidden="true" focusable="false">
      <defs>
        {scenes.map(({ id, kind, seed, flip, ...rest }) => {
          const Kind = KINDS[kind]
          return (
            <g key={id} id={id} transform={flip ? `translate(${rest.w} 0) scale(-1 1)` : undefined}>
              <Kind {...rest} rnd={dice(seed)} />
            </g>
          )
        })}
      </defs>
    </svg>
  )
}

// One scene as a picture of its own, for the page without scripts.
export function Scene({ kind, seed, w, h, className, ...rest }) {
  const Kind = KINDS[kind]
  return (
    <svg className={className} viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false">
      <Kind w={w} h={h} top={0} tone={0} {...rest} rnd={dice(seed)} />
    </svg>
  )
}
