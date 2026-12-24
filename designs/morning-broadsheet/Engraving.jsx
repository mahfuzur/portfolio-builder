// The paper's pictures. None shows a real place: the sunrise is drawn from counts in the résumé
// (a ridge for each post, a bird for each project) and the bands from each project's name.
import s from './broadsheet.module.css'

const r1 = (n) => Math.round(n * 10) / 10
const hash = (text) => {
  let h = 2166136261
  for (const c of String(text)) h = Math.imul(h ^ c.codePointAt(0), 16777619) >>> 0
  return h
}
const random = (seed) => {
  let a = seed
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const W = 900
const H = 600
export const MAX_RIDGES = 16
export const MAX_BIRDS = 14

function ridgePath(i, n, rand) {
  const depth = n === 1 ? 0.45 : i / (n - 1)
  const base = 398 + depth * 128
  const tall = 20 + depth * 34
  const p1 = rand() * 6.28
  const p2 = rand() * 6.28
  const long = 1.1 + rand() * 0.9
  const pts = []
  for (let x = -180; x <= W + 180; x += 60) {
    const t = x / W
    pts.push([x, r1(base - tall * Math.sin(t * 6.28 * long + p1) - tall * 0.42 * Math.sin(t * 6.28 * long * 2.3 + p2))])
  }
  // smooth through the midpoints
  let d = `M${pts[0][0]},${pts[0][1]}`
  for (let k = 1; k < pts.length - 1; k++) d += `Q${pts[k][0]},${pts[k][1]} ${(pts[k][0] + pts[k + 1][0]) / 2},${r1((pts[k][1] + pts[k + 1][1]) / 2)}`
  return d + `L${pts[pts.length - 1].join(',')}`
}

const CLOUD = 'M0,0a17,17 0 0 1 8,-31a27,27 0 0 1 46,-20a36,36 0 0 1 64,6a24,24 0 0 1 42,17a15,15 0 0 1 6,28z'

export function Sunrise({ name, ridges, birds }) {
  const rand = random(hash(name))
  const cx = Math.round(330 + rand() * 240)
  const cy = 372
  const R = 82
  const rays = []
  const n = 116
  for (let i = 0; i < n; i++) {
    const a = -Math.PI - 0.16 + ((Math.PI + 0.32) * i) / (n - 1)
    const from = R + (i % 4 === 0 ? 16 : i % 2 ? 58 : 30)
    const half = i % 2 ? 0.0052 : 0.0074
    const to = 900
    const at = (r, b) => `${r1(cx + r * Math.cos(b))},${r1(cy + r * Math.sin(b))}`
    rays.push(`M${at(from, a)}L${at(to, a - half)}L${at(to, a + half)}z`)
    // finer lines fill in between once the rays have spread, so the sky darkens towards the edge
    if (i < n - 1) {
      const m = a + (Math.PI + 0.32) / (n - 1) / 2
      const f = 300 + (i % 3) * 46
      rays.push(`M${at(f, m)}L${at(to, m - 0.0042)}L${at(to, m + 0.0042)}z`)
    }
  }
  const clouds = [
    [r1(cx - 330 + rand() * 60), r1(170 + rand() * 40), 1.25],
    [r1(cx + 170 + rand() * 50), r1(130 + rand() * 50), 1.5],
    [r1(cx - 90 + rand() * 60), r1(96 + rand() * 20), 0.85],
  ]
  const count = Math.min(ridges, MAX_RIDGES)
  const hills = Array.from({ length: count }, (_, i) => ridgePath(i, count, rand))
  // a loose skein, leading away from the sun
  const flock = Array.from({ length: Math.min(birds, MAX_BIRDS) }, (_, i) => {
    const side = i % 2 ? 1 : -1
    const k = Math.ceil(i / 2)
    return [r1(cx + 40 + k * 34 + rand() * 12), r1(238 + side * k * 15 - k * 6 + rand() * 6), r1(1.5 - k * 0.09)]
  })
  return (
    <svg className={s.sunrise} viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
      <path d={rays.join('')} fill="currentColor" />
      <circle cx={cx} cy={cy} r={R} fill="var(--paper)" stroke="currentColor" strokeWidth="3" />
      <circle cx={cx} cy={cy} r={R - 8} fill="none" stroke="currentColor" strokeWidth="1" />
      {clouds.map(([x, y, k], i) => (
        <g key={i} transform={`translate(${x} ${y}) scale(${k})`} fill="none" stroke="currentColor" strokeLinecap="round">
          <path d={CLOUD} fill="var(--paper)" strokeWidth="2" />
          <path d="M8,-6H156M22,-12H150M50,-18H146M74,-24H128M12,-18H34M96,-30H122" strokeWidth="1.5" />
        </g>
      ))}
      {hills.length === 0 && <path d={`M0,${cy + 30}H${W}V${H}H0z`} fill="var(--paper)" stroke="currentColor" strokeWidth="2.5" />}
      {hills.map((d, i) => {
        const id = `mb-ridge-${i}`
        const near = hills.length === 1 ? 0.6 : i / (hills.length - 1)
        const lines = hills.length > 6 ? 7 : 24
        return (
          <g key={i} fill="none" stroke="currentColor" strokeLinecap="round">
            <path d={`${d}V${H}H-180z`} fill="var(--paper)" stroke="none" />
            <path id={id} d={d} />
            <use href={`#${id}`} strokeWidth="3" />
            {Array.from({ length: lines }, (_, k) => (
              <use key={k} href={`#${id}`} x={(k + 1) * (i % 2 ? 5 : -5)} y={r1((k + 1) * (5.2 + near * 2.2) + k * k * 0.12)} strokeWidth={r1(1.1 + k * 0.05 + near * 0.5)} strokeDasharray={k < 9 ? `${90 + k * 26} ${22 - k * 2}` : undefined} strokeDashoffset={(i * 70 + k * 37) % 200} />
            ))}
          </g>
        )
      })}
      <g fill="currentColor" stroke="var(--paper)" strokeWidth="2.4" paintOrder="stroke">
        {flock.map(([x, y, k], i) => (
          <path key={i} transform={`translate(${x} ${y}) scale(${k})`} d="M-15,-5C-10,-10 -4,-7 0,0C4,-7 10,-10 15,-5C9,-6 4,-2 0,5C-4,-2 -9,-6 -15,-5z" />
        ))}
      </g>
    </svg>
  )
}

// A drawn band for the head of a feature: four engine-turned patterns, varied by the project's name.
export function Band({ name, index }) {
  const rand = random(hash(name))
  const kind = index % 4 // neighbours never share a pattern
  const w = 400
  const h = 34
  const mid = h / 2
  let art
  if (kind === 0) {
    const turns = 5 + Math.floor(rand() * 4)
    const lines = []
    for (let k = 0; k < 6; k++) {
      let d = ''
      for (let x = 0; x <= w; x += 5) d += `${x ? 'L' : 'M'}${x},${r1(mid + 13 * Math.sin((x / w) * Math.PI * 2 * turns + (k * Math.PI) / 6) * Math.cos((x / w) * Math.PI * turns + k * 0.18))}`
      lines.push(d)
    }
    art = <path d={lines.join('')} strokeWidth=".9" />
  } else if (kind === 1) {
    const u = [25, 40, 50][Math.floor(rand() * 3)]
    let d = ''
    for (let x = 0; x < w; x += u) {
      d += `M${x},${mid}L${x + u / 2},3L${x + u},${mid}L${x + u / 2},${h - 3}z`
      for (let k = 1; k < 5; k++) d += `M${r1(x + (u / 10) * k)},${r1(mid - ((mid - 3) / 5) * k)}L${r1(x + u / 2 + (u / 10) * k)},${r1(h - 3 - ((mid - 3) / 5) * k)}`
    }
    art = <path d={d} strokeWidth="1" />
  } else if (kind === 2) {
    const u = [40, 50][Math.floor(rand() * 2)]
    let d = ''
    for (let x = 0; x < w; x += u) {
      const c = x + u / 2
      d += `M${x + 1},${h - 3}a${u / 2 - 1},${h - 7} 0 0 1 ${u - 2},0`
      for (let k = 0; k <= 10; k++) {
        const a = Math.PI + (Math.PI * k) / 10
        d += `M${r1(c + 5 * Math.cos(a))},${r1(h - 3 + 5 * Math.sin(a))}L${r1(c + (u / 2 - 4) * Math.cos(a))},${r1(h - 3 + (h - 10) * Math.sin(a))}`
      }
    }
    art = <path d={d} strokeWidth="1.1" />
  } else {
    const u = 40
    let d = `M0,${mid}`
    for (let x = 0; x < w; x += u) d += `Q${x + u / 4},4 ${x + u / 2},${mid}T${x + u},${mid}`
    let leaves = ''
    for (let x = 0; x < w; x += u / 2) {
      const up = (x / (u / 2)) % 2 ? -1 : 1
      leaves += `M${x + 6},${mid + up * 4}q8,${up * 14} 17,${up * 9}q-4,${up * -11} -17,${up * -9}z`
    }
    art = (
      <>
        <path d={d} strokeWidth="1.4" />
        <path d={leaves} fill="currentColor" stroke="none" />
      </>
    )
  }
  return (
    <svg className={s.band} viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false" fill="none" stroke="currentColor">
      {art}
    </svg>
  )
}

// The weather block above "Outlook".
export function Weather() {
  const rays = Array.from({ length: 13 }, (_, i) => {
    const a = Math.PI + (Math.PI * i) / 12
    const out = i % 2 ? 40 : 48
    return `M${r1(70 + 29 * Math.cos(a))},${r1(50 + 29 * Math.sin(a))}L${r1(70 + out * Math.cos(a))},${r1(50 + out * Math.sin(a))}`
  }).join('')
  return (
    <svg className={s.weather} viewBox="0 0 180 72" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" strokeLinecap="round">
      <path d={rays} strokeWidth="2" />
      <circle cx="70" cy="50" r="23" strokeWidth="1.8" />
      <path d="M50,44H90M48,49H92M48,54H92" strokeWidth="1" />
      <g transform="translate(66 66) scale(.52)">
        <path d={CLOUD} fill="var(--paper)" strokeWidth="3.4" />
        <path d="M8,-7H156M22,-14H150M50,-21H146M74,-28H128" strokeWidth="2.2" />
      </g>
      <path d="M8,69H172" strokeWidth="1" />
    </svg>
  )
}

export function Fleuron({ className }) {
  return (
    <svg className={className} viewBox="0 0 120 12" aria-hidden="true" focusable="false" fill="currentColor">
      <path d="M0,6L46,4.6V7.4zM120,6L74,4.6V7.4zM60,0L66,6L60,12L54,6zM50,3.4L52.6,6L50,8.6L47.4,6zM70,3.4L72.6,6L70,8.6L67.4,6z" />
    </svg>
  )
}
