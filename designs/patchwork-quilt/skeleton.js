// Finds the line a needle would follow through a drawn word.
// The word is painted on a small canvas in its own face, thinned to its centre line (Zhang and Suen's method),
// and walked stroke by stroke. It works for any script the visitor's computer can write.

// strokes of the given text: [{ points: [[x, y, width], …] }] in pixels, from the start of the baseline
export function strokes(text, font, size, rtl) {
  const k = Math.min(5, Math.max(1.6, 100 / size)) // finer for small writing
  const canvas = document.createElement('canvas')
  const g = canvas.getContext('2d', { willReadFrequently: true })
  g.font = font
  const m = g.measureText(text)
  const pad = Math.ceil(size * 0.35)
  const up = Math.ceil(m.actualBoundingBoxAscent) + 3
  const W = (canvas.width = Math.ceil((m.width + pad * 2) * k))
  const H = (canvas.height = Math.ceil((up + Math.ceil(m.actualBoundingBoxDescent) + 3) * k))
  if (W * H > 6e6 || !m.width) return []
  g.setTransform(k, 0, 0, k, 0, 0)
  g.font = font
  g.direction = rtl ? 'rtl' : 'ltr'
  g.textAlign = 'left'
  g.fillText(text, pad, up)
  const data = g.getImageData(0, 0, W, H).data
  const on = new Uint8Array(W * H)
  let live = []
  for (let y = 1; y < H - 1; y++)
    for (let x = 1; x < W - 1; x++)
      if (data[(y * W + x) * 4 + 3] > 127) {
        on[y * W + x] = 1
        live.push(y * W + x)
      }

  // how far each point is from the edge of the stroke, for the width of the stitch there
  const far = new Float32Array(W * H).fill(1e6)
  for (let i = 0; i < on.length; i++) if (!on[i]) far[i] = 0
  const near = (i, j, d) => far[j] + d < far[i] && (far[i] = far[j] + d)
  for (const i of live) near(i, i - 1, 1), near(i, i - W, 1), near(i, i - W - 1, 1.414), near(i, i - W + 1, 1.414)
  for (let n = live.length - 1; n >= 0; n--) {
    const i = live[n]
    near(i, i + 1, 1), near(i, i + W, 1), near(i, i + W + 1, 1.414), near(i, i + W - 1, 1.414)
  }

  const ring = [-W, -W + 1, 1, W + 1, W, W - 1, -1, -W - 1]
  for (let changed = true; changed; ) {
    changed = false
    for (const half of [0, 1]) {
      const off = []
      for (const i of live) {
        const p = ring.map((d) => on[i + d])
        const b = p.reduce((a, v) => a + v, 0)
        if (b < 2 || b > 6) continue
        let a = 0
        for (let j = 0; j < 8; j++) if (!p[j] && p[(j + 1) % 8]) a++
        if (a !== 1) continue
        const [n, , e, , s, , w] = p
        if (half ? n && w && (e || s) : e && s && (n || w)) continue
        off.push(i)
      }
      if (off.length) {
        changed = true
        for (const i of off) on[i] = 0
        live = live.filter((i) => on[i])
      }
    }
  }

  // walk: from the loose ends first, always straight on where there is a choice
  const done = new Uint8Array(W * H)
  const next = (i) => ring.map((d) => i + d).filter((j) => on[j])
  const paths = []
  const onward = (path) => {
    const at = path[path.length - 1]
    const come = path[Math.max(0, path.length - 7)]
    let dx = (at % W) - (come % W)
    let dy = Math.floor(at / W) - Math.floor(come / W)
    for (;;) {
      const i = path[path.length - 1]
      const free = next(i).filter((j) => !done[j])
      if (!free.length) break
      const turn = (j) => {
        const x = (j % W) - (i % W)
        const y = Math.floor(j / W) - Math.floor(i / W)
        return (x * dx + y * dy) / Math.hypot(x, y) - (x && y ? 0.05 : 0)
      }
      const j = free.reduce((a, b) => (turn(b) > turn(a) ? b : a))
      // the side points of a thick corner are not strokes of their own
      for (const o of free) if (o !== j && next(o).every((q) => q === i || q === j || done[q])) done[o] = 1
      done[j] = 1
      path.push(j)
      const back = path[Math.max(0, path.length - 7)]
      dx = (j % W) - (back % W)
      dy = Math.floor(j / W) - Math.floor(back / W)
      const l = Math.hypot(dx, dy) || 1
      dx /= l
      dy /= l
    }
    // it is tied where it ends on a stroke already walked, or on its own beginning
    const tie = next(path[path.length - 1]).find((j) => done[j] && j !== path[path.length - 2])
    if (tie === undefined) return 0
    path.push(tie)
    return 1
  }
  const walk = (start) => {
    const path = [start]
    done[start] = 1
    let ties = onward(path)
    // and the other way, for a walk that began in the middle of a stroke
    path.reverse()
    ties += onward(path)
    path.reverse()
    paths.push({ path, tied: ties > 0 })
  }
  const by = rtl ? (a, b) => (b % W) - (a % W) : (a, b) => (a % W) - (b % W)
  live.sort(by)
  for (const i of live) if (!done[i] && next(i).length <= 1) walk(i)
  for (const i of live) if (!done[i]) walk(i)

  const out = []
  for (const { path, tied } of paths) {
    const wide = far[path[path.length >> 1]]
    if (tied &&path.length < wide * 0.95 + 2) continue // left over from thinning
    const raw = path.map((i) => [(i % W) + 0.5, Math.floor(i / W) + 0.5, far[i]])
    // thinning shortens a stroke a little at its loose ends: give that back
    const longer = (a, b) => {
      const d = Math.hypot(a[0] - b[0], a[1] - b[1])
      const by = d ? (a[2] * 0.45) / d : 0
      return [a[0] + (a[0] - b[0]) * by, a[1] + (a[1] - b[1]) * by, a[2]]
    }
    if (raw.length > 8) {
      const last = raw.length - 1
      if (next(path[0]).length <= 1) raw.unshift(longer(raw[0], raw[6]))
      if (next(path[last]).length <= 1) raw.push(longer(raw[raw.length - 1], raw[raw.length - 7]))
    }
    const r = Math.max(2, Math.round(k * size * 0.035))
    const points = raw.map((p, i) => {
      const a = Math.min(r, i, raw.length - 1 - i)
      const sum = [0, 0, 0]
      for (let j = i - a; j <= i + a; j++) for (let q = 0; q < 3; q++) sum[q] += raw[j][q]
      const [x, y, w] = sum.map((v) => v / (a * 2 + 1))
      return [x / k - pad, y / k - up, (w * 2) / k]
    })
    points.tied = tied // only a mark that stands alone, like the dot of an i, may become a knot
    out.push(points)
  }
  const first = (p) => (rtl ? -Math.max(...p.map((q) => q[0])) : Math.min(...p.map((q) => q[0])))
  return out.map((p) => [first(p), p]).sort((a, b) => a[0] - b[0]).map((x) => x[1])
}

// points at even steps along a stroke: [x, y, angle, width]
export function steps(points, pitch, tied) {
  let long = 0
  for (let i = 1; i < points.length; i++) long += Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1])
  if (points.length < 2 || (!tied && long < pitch * 0.45)) return [[points[0][0], points[0][1], null, points[0][2]]] // a dot
  const n = Math.max(1, Math.round(long / pitch))
  const step = long / n
  const out = []
  let at = 0
  let want = 0
  for (let i = 1; i < points.length && out.length < n; i++) {
    const [ax, ay] = points[i - 1]
    const [bx, by, w] = points[i]
    const d = Math.hypot(bx - ax, by - ay)
    while (want <= at + d && out.length < n) {
      const t = d ? (want - at) / d : 0
      out.push([ax + (bx - ax) * t, ay + (by - ay) * t, 0, w])
      want += step
    }
    at += d
  }
  const end = points[points.length - 1]
  out.forEach((p, i) => {
    const q = out[i + 1] || end
    p[2] = Math.atan2(q[1] - p[1], q[0] - p[0])
    p[4] = step
  })
  return out
}
