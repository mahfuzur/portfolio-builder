// The printed track: a rounded line that winds across the board in rows, cut into squares.
// All lengths are in board units. Nothing here touches the page.

export const TRACK = 172 // width of the track
const LANE = 262 // from the middle of one row to the middle of the next
const EDGE = 64 // printed border, up to the outside of the track
const STEP = 5

const WEIGHT = { start: 1.36, home: 1.36, star: 1.12, chance: 0.94, plain: 0.82 }

// For each shape of window: the board's proportions, the space the name wants, and the length a square wants.
export const FORMATS = {
  desktop: { aspect: 1.56, centre: 0.5, least: 520, pitch: 186 },
  tablet: { aspect: 0.78, centre: 0.38, least: 690, pitch: 182 },
  phone: { aspect: 0.56, centre: 0.36, least: 700, pitch: 176 },
}

// A line through the points with its corners rounded off, as evenly spaced samples.
function rounded(points, radius) {
  const out = []
  const line = (a, b) => {
    const d = Math.hypot(b[0] - a[0], b[1] - a[1])
    const n = Math.max(1, Math.round(d / STEP))
    for (let i = 0; i < n; i++) out.push([a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n])
  }
  let from = points[0]
  for (let i = 1; i < points.length - 1; i++) {
    const [p, q, r] = [points[i - 1], points[i], points[i + 1]]
    const a = Math.hypot(q[0] - p[0], q[1] - p[1])
    const b = Math.hypot(r[0] - q[0], r[1] - q[1])
    const k = Math.min(radius, a / 2, b / 2)
    const u = [(p[0] - q[0]) / a, (p[1] - q[1]) / a]
    const v = [(r[0] - q[0]) / b, (r[1] - q[1]) / b]
    const s = [q[0] + u[0] * k, q[1] + u[1] * k]
    line(from, s)
    const c = [s[0] + v[0] * k, s[1] + v[1] * k]
    const n = Math.round((k * Math.PI) / 2 / STEP)
    for (let j = 0; j < n; j++) {
      const t = (j / n) * (Math.PI / 2)
      out.push([c[0] - v[0] * k * Math.cos(t) - u[0] * k * Math.sin(t), c[1] - v[1] * k * Math.cos(t) - u[1] * k * Math.sin(t)])
    }
    from = [c[0] - u[0] * k, c[1] - u[1] * k]
  }
  line(from, points.at(-1))
  out.push(points.at(-1))
  return out
}

function rowsOf(W, H, rows) {
  const m = EDGE + TRACK / 2
  const top = rows >> 1
  const centre = H - 2 * m - (rows - 2) * LANE
  const ys = Array.from({ length: rows }, (_, i) => m + i * LANE + (i >= top ? centre - LANE : 0))
  const points = []
  ys.forEach((y, i) => {
    const xs = [m, W - m]
    if (i % 2) xs.reverse()
    points.push([xs[0], y], [xs[1], y])
  })
  // the round pad and the house stand right in their corners
  points[0][0] -= 78
  points.at(-1)[0] += rows % 2 ? 66 : -66
  return { points, ys, top, centre, m }
}

const lengthOf = (line) => line.reduce((n, p, i) => (i ? n + Math.hypot(p[0] - line[i - 1][0], p[1] - line[i - 1][1]) : 0), 0)

export function layTrack(squares, format, rtl) {
  const f = FORMATS[format]
  const weights = squares.map((q) => WEIGHT[q.type])
  const total = weights.reduce((a, b) => a + b, 0)
  const need = total * f.pitch

  // the number of rows that leaves the name the share of the board it wants
  let best = null
  for (let rows = 2; rows <= 16; rows++) {
    const least = 2 * (EDGE + TRACK / 2) + (rows - 2) * LANE + f.least
    let H = least
    const measure = (h) => {
      const r = rowsOf(h * f.aspect, h, rows)
      return { ...r, line: rounded(r.points, LANE / 2) }
    }
    let lay = measure(H)
    if (lengthOf(lay.line) < need) {
      let lo = H
      let hi = 9000
      for (let i = 0; i < 26; i++) {
        H = (lo + hi) / 2
        if (lengthOf(measure(H).line) < need) lo = H
        else hi = H
      }
      lay = measure(H)
    }
    const stretch = lengthOf(lay.line) / need
    const cost = Math.abs(lay.centre / H - f.centre) * 2 + Math.abs(stretch - 1) * 1.6 + (rows % 2 ? 0 : 0.3)
    if (!best || cost < best.cost) best = { ...lay, H, W: H * f.aspect, rows, cost }
  }

  let { line, W, H, ys, top, centre, m } = best
  if (rtl) line = line.map(([x, y]) => [W - x, y])

  // distance along the line, then a slow sway so the rows wind instead of running like tram lines
  let run = [0]
  for (let i = 1; i < line.length; i++) run.push(run[i - 1] + Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]))
  const all = run.at(-1)
  const unit = (i) => {
    const a = line[Math.max(0, i - 1)]
    const b = line[Math.min(line.length - 1, i + 1)]
    const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1
    return [(b[0] - a[0]) / d, (b[1] - a[1]) / d]
  }
  line = line.map((p, i) => {
    const [ux, uy] = unit(i)
    const w = Math.sin((run[i] / all) * Math.PI * 2 * Math.max(2, best.rows * 1.5)) * 11 * Math.min(1, run[i] / 200, (all - run[i]) / 200)
    return [p[0] - uy * w, p[1] + ux * w]
  })
  run = [0]
  for (let i = 1; i < line.length; i++) run.push(run[i - 1] + Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]))
  const length = run.at(-1)

  let cursor = 0
  const at = (d) => {
    while (cursor > 0 && run[cursor] > d) cursor--
    while (cursor < run.length - 2 && run[cursor + 1] < d) cursor++
    const k = Math.min(1, Math.max(0, (d - run[cursor]) / (run[cursor + 1] - run[cursor] || 1)))
    const [a, b] = [line[cursor], line[cursor + 1]]
    const [ux, uy] = unit(cursor)
    const [vx, vy] = unit(Math.min(line.length - 1, cursor + 1))
    const tx = ux + (vx - ux) * k
    const ty = uy + (vy - uy) * k
    const n = Math.hypot(tx, ty) || 1
    return { x: a[0] + (b[0] - a[0]) * k, y: a[1] + (b[1] - a[1]) * k, tx: tx / n, ty: ty / n }
  }

  const px = (n) => Math.round(n * 10) / 10
  let d = 0
  const cells = squares.map((q, i) => {
    const size = (weights[i] / total) * length
    const [from, to] = [d, d + size]
    d = to
    // the outline of a square, drawn `inset` units inside its edges
    const shape = (inset) => {
      const n = Math.max(3, Math.round(size / 18))
      const left = []
      const right = []
      for (let k = 0; k <= n; k++) {
        const p = at(from + inset + ((size - 2 * inset) * k) / n)
        const w = TRACK / 2 - inset
        left.push(`${px(p.x - p.ty * w)} ${px(p.y + p.tx * w)}`)
        right.push(`${px(p.x + p.ty * w)} ${px(p.y - p.tx * w)}`)
      }
      return `M${left.join('L')}L${right.reverse().join('L')}Z`
    }
    // small stars set in the coloured frame of a starred square, evenly round it
    const studs = () => {
      const w = TRACK / 2 - 15
      const out = []
      for (const k of [0, 1, 2, 3]) {
        const p = at(from + 15 + ((size - 30) * k) / 3)
        out.push([px(p.x - p.ty * w), px(p.y + p.tx * w)], [px(p.x + p.ty * w), px(p.y - p.tx * w)])
        if (k === 0 || k === 3) for (const v of [-w / 3, w / 3]) out.push([px(p.x + p.ty * v), px(p.y - p.tx * v)])
      }
      return out
    }
    const mid = at((from + to) / 2)
    const angle = (Math.atan2(mid.ty, mid.tx) * 180) / Math.PI
    // lettering stays within 45 degrees of upright, whichever way the track runs
    const quarter = Math.round(angle / 90)
    const across = Math.abs(quarter % 2) === 0
    return {
      x: px(mid.x),
      y: px(mid.y),
      angle: px(angle),
      tilt: px(angle - quarter * 90),
      w: px(across ? size : TRACK),
      h: px(across ? TRACK : size),
      size,
      shape,
      studs,
    }
  })

  // the middle of the board, between the rows and beside the run that joins them
  const side = top % 2 === 1 ? 'right' : 'left' // where the joining run is, before mirroring
  const open = rtl ? (side === 'right' ? 'left' : 'right') : side
  const pad = m + TRACK / 2
  const box = {
    x: open === 'left' ? pad + 26 : EDGE + 14,
    w: W - pad - 26 - EDGE - 14,
    y: ys[top - 1] + TRACK / 2 + 30,
    h: centre - TRACK - 60,
  }
  return { W: px(W), H: px(H), cells, box, edge: EDGE, rows: best.rows, pitch: length / total }
}
