// Turns a thin path into a loose brush line whose weight is never quite even.
// Only plain arithmetic and square roots are used, so the server and every browser draw the same line.
// Paths may use the absolute commands M, L, Q, C and Z.

function parse(d) {
  const out = []
  let cur = null
  const re = /([MLQCZ])([^MLQCZ]*)/g
  for (let m = re.exec(d); m; m = re.exec(d)) {
    const n = (m[2].match(/-?\d*\.?\d+/g) || []).map(Number)
    if (m[1] === 'M') out.push((cur = { from: [n[0], n[1]], segs: [], closed: false }))
    else if (m[1] === 'Z') cur.closed = true
    else {
      const k = { L: 2, Q: 4, C: 6 }[m[1]]
      for (let i = 0; i + k <= n.length; i += k) cur.segs.push(n.slice(i, i + k))
    }
  }
  return out
}

const dist = (a, b) => Math.sqrt((a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2)

function at(p, s, t) {
  const u = 1 - t
  if (s.length === 2) return [p[0] * u + s[0] * t, p[1] * u + s[1] * t]
  if (s.length === 4) return [0, 1].map((i) => p[i] * u * u + 2 * s[i] * u * t + s[i + 2] * t * t)
  return [0, 1].map((i) => p[i] * u * u * u + 3 * s[i] * u * u * t + 3 * s[i + 2] * u * t * t + s[i + 4] * t * t * t)
}

const unit = (a, b) => {
  const l = dist(a, b) || 1
  return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]
}

// a pen lifts at every sharp corner: one path becomes several strokes
function strokes(sub) {
  const list = []
  let p = sub.from
  let pts = [p]
  let dir = null
  const segs = sub.segs.slice()
  if (sub.closed && dist(sub.from, segs.length ? segs[segs.length - 1].slice(-2) : sub.from) > 0.5) segs.push(sub.from)
  for (const s of segs) {
    const end = s.slice(-2)
    if (dist(p, end) < 0.01) continue
    const start = unit(p, at(p, s, 0.05))
    if (dir && dir[0] * start[0] + dir[1] * start[1] < 0.75) {
      list.push(pts)
      pts = [p]
    }
    const n = s.length === 2 ? 1 : 12
    for (let i = 1; i <= n; i++) pts.push(at(p, s, i / n))
    dir = unit(at(p, s, 0.95), end)
    p = end
  }
  list.push(pts)
  return list.filter((x) => x.length > 1)
}

function resample(pts, step) {
  let total = 0
  for (let i = 1; i < pts.length; i++) total += dist(pts[i - 1], pts[i])
  const n = Math.max(3, Math.round(total / step))
  const out = [pts[0]]
  let i = 1
  let gone = 0
  for (let k = 1; k < n; k++) {
    const want = (total * k) / n
    while (i < pts.length - 1 && gone + dist(pts[i - 1], pts[i]) < want) {
      gone += dist(pts[i - 1], pts[i])
      i++
    }
    const l = dist(pts[i - 1], pts[i]) || 1
    const t = (want - gone) / l
    out.push([pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * t, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * t])
  }
  out.push(pts[pts.length - 1])
  return { pts: out, total }
}

const f = (n) => String(Math.round(n * 10) / 10)

// the closed outline of one stroke
function outline(raw, w, rnd) {
  let len = 0
  for (let i = 1; i < raw.length; i++) len += dist(raw[i - 1], raw[i])
  const small = len < 70 && raw.length > 2
  const loop = dist(raw[0], raw[raw.length - 1]) < 1
  let line = raw
  // a closed curve runs on a little past where it began, as a hand does
  if (loop) line = [...raw, ...raw.slice(1, 3)]
  const { pts, total } = resample(line, small ? 4 : 10)
  const n = pts.length - 1
  const left = []
  const right = []
  let wob = (rnd() - 0.5) * 1.2
  let fat = rnd()
  for (let i = 0; i <= n; i++) {
    const a = pts[Math.max(0, i - 1)]
    const b = pts[Math.min(n, i + 1)]
    const [dx, dy] = unit(a, b)
    wob = wob * 0.6 + (rnd() - 0.5) * (small ? 0.4 : 1.1)
    fat = fat * 0.55 + rnd() * 0.45
    const end = Math.min(i, n - i) / Math.max(1, Math.min(3, n / 2))
    const taper = 0.45 + 0.55 * Math.min(1, end)
    const half = (w / 2) * (0.5 + fat) * taper
    const over = total > 24 ? 1.4 : 0
    const push = i === 0 ? -over : i === n ? over : 0
    const x = pts[i][0] - dy * wob + dx * push
    const y = pts[i][1] + dx * wob + dy * push
    left.push([x - dy * half, y + dx * half])
    right.unshift([x + dy * half, y - dx * half])
  }
  const ring = [...left, ...right]
  const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]
  const s = mid(ring[ring.length - 1], ring[0])
  let d = `M${f(s[0])} ${f(s[1])}`
  ring.forEach((p, i) => {
    const m = mid(p, ring[(i + 1) % ring.length])
    d += `Q${f(p[0])} ${f(p[1])} ${f(m[0])} ${f(m[1])}`
  })
  return d + 'Z'
}

export function brush(d, w = 3.4, seed = 1) {
  let a = (seed * 2654435761) >>> 0
  const rnd = () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
  return parse(d)
    .flatMap(strokes)
    .map((s) => outline(s, w, rnd))
    .join('')
}
