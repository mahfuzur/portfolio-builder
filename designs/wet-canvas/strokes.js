import { rgb } from './pigments'

// The same text always gives the same number, so a title always gives the same picture.
export function hash(text) {
  let h = 2166136261
  for (const ch of String(text)) h = Math.imul(h ^ ch.codePointAt(0), 16777619)
  h = Math.imul(h ^ (h >>> 15), 2246822507)
  return (h ^ (h >>> 13)) >>> 0
}

export function seeded(seed) {
  let s = seed >>> 0
  return () => {
    s = (s + 0x6d2b79f5) >>> 0
    let t = Math.imul(s ^ (s >>> 15), 1 | s)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2)

// Points through a Catmull-Rom curve, evenly spaced along its length.
function resample(pts, step) {
  if (pts.length === 1) pts = [pts[0], [pts[0][0] + 0.01, pts[0][1]]]
  const at = (i) => pts[Math.max(0, Math.min(pts.length - 1, i))]
  const fine = []
  for (let i = 0; i < pts.length - 1; i++) {
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)]
    const n = pts.length === 2 ? 1 : 14
    for (let k = i ? 1 : 0; k <= n; k++) {
      const t = k / n
      fine.push(
        [0, 1].map(
          (j) =>
            0.5 *
            (2 * b[j] +
              (c[j] - a[j]) * t +
              (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t +
              (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t)
        )
      )
    }
  }
  const out = [fine[0]]
  let left = step
  let total = 0
  for (let i = 1; i < fine.length; i++) {
    let [px, py] = fine[i - 1]
    const [qx, qy] = fine[i]
    let len = Math.hypot(qx - px, qy - py)
    total += len
    while (len >= left && len > 0) {
      px += ((qx - px) * left) / len
      py += ((qy - py) * left) / len
      out.push([px, py])
      len = Math.hypot(qx - px, qy - py)
      left = step
    }
    left -= len
  }
  if (out.length < 2 || left < step * 0.8) out.push(fine[fine.length - 1])
  return { pts: out, total }
}

/*
 * A stroke is { p: [[x, y], ...], r, c: [hex, hex], at, d, dry, body, opacity, from, seed }.
 * x and y are fractions of the canvas, r is a fraction of its height,
 * `at` and `d` are the start and duration in seconds.
 * steady: a long stroke that keeps its pace and never runs out of paint.
 */
export function compile(strokes, w, h) {
  return strokes.map((s, i) => {
    const r = s.r * h
    const { pts, total } = resample(
      s.p.map(([x, y]) => [x * w, y * h]),
      Math.max(1.5, r * 0.24)
    )
    // a stroke may run far past the canvas (the river does): only the part that touches it is painted
    const near = ([x, y]) => x > -2 * r && x < w + 2 * r && y > -2 * r && y < h + 2 * r
    const first = pts.findIndex(near)
    const from = Math.max(0, first - 1)
    const to = first < 0 ? 0 : Math.min(pts.length - 1, pts.findLastIndex(near) + 1)
    return {
      pts,
      from,
      to,
      total,
      r,
      at: s.at || 0,
      d: s.d || 0.001,
      seed: s.seed ?? (i * 1.37) % 11,
      dry: s.dry ?? 0.8,
      body: s.body ?? 1,
      opacity: s.opacity ?? 1,
      load: s.load ?? 1,
      run: s.run,
      taper: s.taper,
      steady: s.steady,
      c1: rgb(s.c[0]),
      c2: rgb(s.c[1] || s.c[0]),
      done: from,
    }
  })
}

export const duration = (compiled) => compiled.reduce((m, s) => Math.max(m, s.at + s.d), 0)

function segment(s, i) {
  const n = s.pts.length - 1
  const t = i / n
  const [ax, ay] = s.pts[i]
  const [bx, by] = s.pts[i + 1]
  // on a bend the outside edge has further to go, so stretch the stamp to close the gap
  let bend = 0
  if (i) {
    const [px, py] = s.pts[i - 1]
    const turn = Math.atan2(by - ay, bx - ax) - Math.atan2(ay - py, ax - px)
    bend = Math.min(0.7, Math.abs(Math.atan2(Math.sin(turn), Math.cos(turn))))
  }
  return {
    bend,
    ax,
    ay,
    bx,
    by,
    // brushes press in at the start; runs gather a bead at the bottom; tapered marks lift at both ends
    r: s.r * (s.run ? 0.62 + 0.38 * t * t : s.taper ? 0.3 + 0.7 * Math.sin(Math.PI * t) : 0.82 + 0.18 * Math.min(1, t * 6)),
    along: t * s.total,
    seed: s.seed,
    dry: s.dry,
    body: s.body,
    run: s.run,
    opacity: s.opacity,
    load: s.steady ? s.load : s.load * (1 - t * t),
    c1: s.c1,
    c2: s.c2,
  }
}

// Lays down everything due by time t. Paint does not come off, so time only runs forward.
export function advance(surface, compiled, t) {
  let last = null
  for (const s of compiled) {
    if (t < s.at) continue
    const k = Math.min(1, (t - s.at) / s.d)
    const end = s.from + Math.round((s.steady ? k : ease(k)) * (s.to - s.from))
    while (s.done < end) {
      last = segment(s, s.done++)
      surface.stamp(last)
    }
  }
  return last
}

// The same strokes with a plain 2D context, for browsers without WebGL2.
export function paint2d(ctx, compiled) {
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  for (const s of [...compiled].sort((a, b) => a.at - b.at)) {
    const rand = seeded(Math.round(s.seed * 1000) + 7)
    const thin = s.taper ? 0.6 : 1
    const n = Math.max(3, Math.min(56, Math.round(s.r * 0.9)))
    for (let b = 0; b < n; b++) {
      const off = ((b + rand()) / n) * 2 - 1
      const mix = Math.min(1, Math.max(0, rand() * 0.7 + (Math.sin(off * 4 + s.seed) + 1) * 0.25))
      const lift = 0.9 + rand() * 0.12
      const c = s.c1.map((v, i) => Math.round(Math.min(1, (v + (s.c2[i] - v) * mix) * lift) * 255))
      ctx.strokeStyle = `rgba(${c.join(',')},${0.9 * s.opacity})`
      ctx.lineWidth = Math.max(1, ((2 * s.r) / n) * 1.9)
      const stop = Math.max(2, Math.round(s.pts.length * (1 - rand() * 0.1 * s.dry)))
      ctx.beginPath()
      for (let i = 0; i < stop; i++) {
        const [x, y] = s.pts[i]
        const [x0, y0] = s.pts[Math.max(0, i - 1)]
        const [x1, y1] = s.pts[Math.min(s.pts.length - 1, i + 1)]
        const l = Math.hypot(x1 - x0, y1 - y0) || 1
        const k = off * s.r * 0.94 * thin
        ctx.lineTo(x - ((y1 - y0) / l) * k, y + ((x1 - x0) / l) * k)
      }
      ctx.stroke()
    }
  }
}
