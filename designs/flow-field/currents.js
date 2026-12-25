// The currents. Pure geometry: no canvas, no time.
//
// plan() is given the screen, the box the words take up, the boxes of the edge names, and how many
// entries the section has. It returns
//   streams  one for each entry: a path it runs along, or a spot it turns about
//   grid     the field, sampled every few pixels: heading, how much shows there, which of the two
//            light colours it takes, and which stream it belongs to
// Every stream of a section has the same width and the same speed. Nothing about a person is measured.

const TAU = Math.PI * 2
const CELL = 12
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v))
export const lerp = (a, b, t) => a + (b - a) * t
export const smooth = (a, b, x) => {
  const t = clamp((x - a) / (b - a), 0, 1)
  return t * t * (3 - 2 * t)
}

export function random(text) {
  let h = 2166136261
  for (const c of String(text)) h = Math.imul(h ^ c.codePointAt(0), 16777619)
  return () => {
    h = (h + 0x6d2b79f5) | 0
    let t = Math.imul(h ^ (h >>> 15), 1 | h)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

// distance from a point to a box, negative inside it
const away = (r, x, y) => {
  const dx = Math.max(r.l - x, x - r.r)
  const dy = Math.max(r.t - y, y - r.b)
  return dx > 0 && dy > 0 ? Math.hypot(dx, dy) : Math.max(dx, dy)
}

// A smooth curve through a few points, walked at even steps.
function curve(knots, step = 10) {
  const fine = []
  const at = (i) => knots[clamp(i, 0, knots.length - 1)]
  for (let i = 0; i < knots.length - 1; i++) {
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)]
    for (let k = 0; k < 24; k++) {
      const t = k / 24
      const t2 = t * t
      const t3 = t2 * t
      fine.push([0, 1].map((j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t2 + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t3)))
    }
  }
  fine.push(knots[knots.length - 1])
  return even(fine, step)
}

// The same line with a point every `step` pixels along it.
function even(fine, step = 10) {
  const pts = [fine[0]]
  let left = step
  for (let i = 1; i < fine.length; i++) {
    let [px, py] = fine[i - 1]
    const [qx, qy] = fine[i]
    let d = Math.hypot(qx - px, qy - py)
    while (d >= left) {
      px += ((qx - px) * left) / d
      py += ((qy - py) * left) / d
      pts.push([px, py])
      d -= left
      left = step
    }
    left -= d
  }
  return pts
}

const svg = (pts) => 'M' + pts.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L')

// A path stream: `flow` is the way the water goes, `pts` the way its print is read (always left to right).
// Print may only stand where `free` says there is room.
function stream(flow, step, free) {
  const a = flow[0]
  const b = flow[flow.length - 1]
  const back = Math.abs(b[0] - a[0]) > 40 ? b[0] < a[0] : b[1] > a[1]
  const pts = back ? [...flow].reverse() : flow
  // the longest free run
  let best = [0, 0]
  let from = -1
  pts.forEach((p, i) => {
    const ok = free(p[0], p[1])
    if (ok && from < 0) from = i
    if (from >= 0 && (!ok || i === pts.length - 1)) {
      if (i - from > best[1] - best[0]) best = [from, i]
      from = -1
    }
  })
  return { kind: 'path', pts, flow, back, step, d: svg(pts), from: best[0] * step, to: best[1] * step }
}

// The point a stream passes at `s` pixels along its print.
export function pointAt(st, s) {
  if (st.kind === 'spot') return [st.x, st.y]
  const i = clamp(s / st.step, 0, st.pts.length - 1)
  const a = st.pts[Math.floor(i)]
  const b = st.pts[Math.min(st.pts.length - 1, Math.floor(i) + 1)]
  return [lerp(a[0], b[0], i % 1), lerp(a[1], b[1], i % 1)]
}
export function alongAt(st, x, y) {
  if (st.kind === 'spot') return 0
  let best = 0
  let d = Infinity
  st.pts.forEach((p, i) => {
    const e = (p[0] - x) ** 2 + (p[1] - y) ** 2
    if (e < d) [d, best] = [e, i]
  })
  return best * st.step
}

/* ---------- where the streams of each pattern run ---------- */

// Lanes from edge to edge, the first uppermost. Where the words stand in their way they part round them.
function lanes({ w, h, box, open, n, rtl, sway }) {
  const out = []
  const mid = (box.l + box.r) / 2
  const reach = (box.r - box.l) / 2
  const above = Math.ceil(n / 2)
  const under = n - above
  let gap = 0
  const rows = []
  if (open) {
    const height = open.b - open.t
    gap = Math.min(height / n, 128)
    const top = open.t + (height - gap * n) / 2
    for (let i = 0; i < n; i++) rows.push([top + gap * (i + 0.5), top + gap * (i + 0.5)])
  } else {
    const [t, b] = [box.t - 26, box.b + 26]
    const up = Math.min((t - 18) / above, 58)
    const down = under ? Math.min((h - 30 - b) / under, 58) : up
    gap = Math.min(up, down)
    const wide = Math.min((h * 0.86) / n, 150)
    for (let i = 0; i < n; i++) {
      const side = (box.t + box.b) / 2 + (i - (n - 1) / 2) * wide
      rows.push([side, i < above ? t - (above - i - 0.5) * up : b + (i - above + 0.5) * down])
    }
  }
  const span = open ? [open.l, open.r] : [0, w]
  for (const [side, near] of rows) {
    const flow = []
    for (let x = span[0] - 40; x <= span[1] + 40; x += 10) {
      const t = open ? 0 : 1 - smooth(reach + 24, Math.min(w / 2 - 20, reach + 300), Math.abs(x - mid))
      const calm = open ? 1 : 0.35 + 0.65 * (1 - t)
      flow.push([x, lerp(side, near, t) + Math.sin((x / Math.max(w, 700)) * TAU * 1.15 + sway) * Math.min(gap * 0.3, open ? 24 : 15) * calm])
    }
    out.push(even(rtl ? flow.reverse() : flow))
  }
  return { flows: out, body: Math.min(gap * 0.27, 30), reach: Math.max(gap * 0.6, 64) }
}

// One source low in the middle, a branch for each stream.
function fan({ w, h, box, open, n, inner }) {
  const flows = []
  if (open) {
    const x0 = (open.l + open.r) / 2
    const wide = open.r - open.l
    const y0 = open.b + 6
    const tall = y0 - open.t
    for (let i = 0; i < n; i++) {
      const a = n === 1 ? 0.12 : lerp(-1, 1, i / (n - 1)) * Math.min(1.24, 0.42 + n * 0.16)
      const far = Math.min((wide / 2 + 40) / Math.max(0.05, Math.abs(Math.sin(a))), (tall + 40) / Math.max(0.05, Math.cos(a)))
      const [dx, dy] = [Math.sin(a) * far, -Math.cos(a) * far]
      flows.push(curve([[x0, y0], [x0 + dx * 0.16, y0 + dy * 0.24 - 10], [x0 + dx * 0.52, y0 + dy * 0.58 - 8], [x0 + dx, y0 + dy]]))
    }
    return { flows, body: clamp((tall * 1.1) / n / 4, 8, 20), reach: 34 }
  }
  const x0 = (box.l + box.r) / 2
  const reach = (box.r - box.l) / 2
  const left = Math.ceil(n / 2)
  const room = Math.min(x0 - inner[0], inner[1] - x0) - reach - 34
  const step = Math.min(78, room / Math.max(1, left - 0.4))
  const low = h - box.b
  for (let i = 0; i < n; i++) {
    const s = i < left ? -1 : 1
    const k = i < left ? left - 1 - i : i - left // 0 runs closest to the words
    const x = reach + 34 + (k + 0.3) * step
    const top = lerp(reach * 0.62, w / 2 - 70, (k + 0.5) / left)
    flows.push(
      curve([
        [x0 + s * 4, h + 14],
        [x0 + s * x * 0.3, h - low * (0.34 - k * 0.05)],
        [x0 + s * x * 0.82, box.b + low * (0.24 + k * 0.09)],
        [x0 + s * x, lerp(box.b, box.t, 0.35)],
        [x0 + s * lerp(x, top, 0.35), box.t + 10],
        [x0 + s * top, -30],
      ])
    )
  }
  return { flows, body: clamp(step * 0.24, 9, 17), reach: step * 0.55 }
}

// Warm air: one column, going up. Its places lie one above the other, the first uppermost.
function column({ w, h, box, open, rtl, inner, sway }) {
  const x = open ? (open.l + open.r) / 2 : rtl ? (box.r + inner[1]) / 2 : (box.l + inner[0]) / 2
  const [t, b] = open ? [open.t, open.b] : [0, h]
  const flow = []
  for (let y = b + 20; y >= t - 30; y -= 10) flow.push([x + Math.sin((y / 210) * 1.5 + sway) * lerp(16, 5, (y - t) / (b - t)), y])
  return { flows: [flow], body: 22, reach: open ? 90 : 74, t, b, x, w }
}

// Whirlpools, all of one size, set where they are furthest from the words, the names, the edges and each other.
function pools({ w, h, box, open, names, n }) {
  const zone = open || { l: 0, t: 0, r: w, b: h }
  const most = open ? Math.min(132, (zone.b - zone.t) / 2) : 112
  const room = (x, y, others) => {
    let c = Math.min(x - zone.l, zone.r - x, y - zone.t, zone.b - y) - 6
    c = Math.min(c, away(box, x, y) - 16)
    for (const r of names) c = Math.min(c, away(r, x, y) - 10)
    for (const o of others) c = Math.min(c, Math.hypot(o[0] - x, o[1] - y) / 2 - 3)
    return c
  }
  const cx = (box.l + box.r) / 2
  const cy = open ? (zone.t + zone.b) / 2 : (box.t + box.b) / 2
  const pull = (x, y) => Math.abs(y - cy) * 0.03 + Math.abs(x - cx) * 0.004
  const spots = []
  for (let i = 0; i < n; i++) {
    let best = null
    for (let y = zone.t + 18; y < zone.b - 12; y += 14)
      for (let x = zone.l + 18; x < zone.r - 12; x += 14) {
        const v = Math.min(most, room(x, y, spots)) - pull(x, y)
        if (!best || v > best[2]) best = [x, y, v]
      }
    spots.push(best ? [best[0], best[1]] : [cx, zone.t + 20])
  }
  // let them shoulder each other into better places
  for (let round = 0; round < 90; round++) {
    const step = lerp(16, 1.5, round / 90)
    spots.forEach((p, i) => {
      const others = spots.filter((_, j) => j !== i)
      let v = Math.min(most, room(p[0], p[1], others)) - pull(p[0], p[1])
      for (let a = 0; a < 8; a++) {
        const q = [p[0] + Math.cos((a / 8) * TAU) * step, p[1] + Math.sin((a / 8) * TAU) * step]
        const u = Math.min(most, room(q[0], q[1], others)) - pull(q[0], q[1])
        if (u > v) {
          v = u
          p[0] = q[0]
          p[1] = q[1]
        }
      }
    })
  }
  const r = clamp(Math.min(...spots.map((p, i) => room(p[0], p[1], spots.filter((_, j) => j !== i)))), 24, most)
  const row = r * 1.1
  spots.sort((a, b) => (Math.abs(a[1] - b[1]) > row ? a[1] - b[1] : a[0] - b[0]))
  return { spots, r }
}

/* ---------- the field ---------- */

export function plan({ pattern, count, w, h, box, names, rtl, seed }) {
  const rand = random(seed)
  const sway = rand() * TAU
  const speed = 42 * clamp(w / 1100, 0.72, 1.12)
  const hand = rtl ? -1 : 1

  // The words lie in the middle on a wide screen. On a narrower one there is no room beside them,
  // and the pattern takes the larger of the two open parts: above the words, or next to them.
  let open = null
  if (w < 1100 && (pattern === 'lanes' || pattern === 'pools' || pattern === 'fan' || pattern === 'column')) {
    // a phone keeps the top strip for the button that stops the current
    const over = { l: 0, t: w < 700 ? 40 : 14, r: w, b: box.t - 12 }
    const next = rtl ? { l: box.r + 14, t: 6, r: w, b: h - 56 } : { l: 0, t: 6, r: box.l - 14, b: h - 56 }
    const area = (r) => Math.max(0, r.r - r.l) * Math.max(0, r.b - r.t)
    open = area(over) >= area(next) ? over : next
    if (open.b - open.t < 40) open.b = open.t + 40
  }

  // the x between which nothing is in the way of the edge names
  const inner = [14, w - 14]
  for (const r of names) {
    if (r.r - r.l > w * 0.3 || (open && r.t > open.b)) continue
    if ((r.l + r.r) / 2 < w / 2) inner[0] = Math.max(inner[0], r.r + 12)
    else inner[1] = Math.min(inner[1], r.l - 12)
  }

  const about = { w, h, box, open, n: count, rtl, names, inner, sway }
  let streams = []
  let paths = null
  let spots = null
  let orbit = null
  if (pattern === 'lanes' || pattern === 'fan') {
    paths = pattern === 'lanes' ? lanes(about) : fan(about)
    const root = paths.flows[0][0]
    const free = (x, y) =>
      x > inner[0] && x < inner[1] && y > 16 && y < h - 16 && (!open || (x > open.l + 12 && x < open.r - 12)) && (pattern === 'lanes' || Math.hypot(x - root[0], y - root[1]) > (open ? 30 + count * 11 : 120))
    streams = paths.flows.map((f) => stream(f, 10, free))
  } else if (pattern === 'column') {
    paths = column(about)
    const tall = paths.b - paths.t
    const flow = stream(paths.flows[0], 10, () => true)
    streams = Array.from({ length: count }, (_, i) => {
      const y = paths.t + tall * lerp(0.5 - 0.3 * Math.min(1, (count - 1) / 2), 0.5 + 0.3 * Math.min(1, (count - 1) / 2), count > 1 ? i / (count - 1) : 0.5)
      return { kind: 'spot', x: pointAt(flow, alongAt(flow, paths.x, y))[0], y, r: Math.min(70, tall / count / 2), wide: open ? 260 : 170, rise: true }
    })
  } else if (pattern === 'pools') {
    spots = pools(about)
    const small = spots.r < 58
    streams = spots.spots.map(([x, y]) => ({ kind: 'spot', x, y, r: spots.r, small, wide: small ? 132 : spots.r * 1.45 }))
  }

  const cx = (box.l + box.r) / 2
  const cy = (box.t + box.b) / 2
  const a = (box.r - box.l) / 2 + 26
  const b = (box.b - box.t) / 2 + 30
  if (!streams.length) orbit = { cx, cy, a: Math.min(a * 1.22, w / 2 - 22), b: Math.min(b * 1.5, h / 2 - 30), hand }

  // a little unevenness, so that no current runs like a ruler; its seed is the person's name
  const waves = Array.from({ length: 3 }, (_, i) => {
    const k = TAU / (420 / (i + 1))
    const dir = rand() * TAU
    return [Math.cos(dir) * k, Math.sin(dir) * k, rand() * TAU, 0.1 / (i + 1)]
  })

  const cols = Math.ceil(w / CELL) + 2
  const rows = Math.ceil(h / CELL) + 2
  const vx = new Float32Array(cols * rows)
  const vy = new Float32Array(cols * rows)
  const show = new Float32Array(cols * rows)
  const tint = new Float32Array(cols * rows)
  const id = new Int8Array(cols * rows).fill(-1)

  // every second point of every path, flat, for the nearest-point search
  const marks = []
  if (paths && pattern !== 'column') paths.flows.forEach((f, i) => f.forEach((p, k) => k % 2 === 0 && marks.push(i, p[0], p[1], f[Math.min(f.length - 1, k + 1)][0] - f[Math.max(0, k - 1)][0], f[Math.min(f.length - 1, k + 1)][1] - f[Math.max(0, k - 1)][1])))

  for (let j = 0; j < rows; j++)
    for (let i = 0; i < cols; i++) {
      const x = i * CELL
      const y = j * CELL
      const c = j * cols + i
      let [u, v, s, t, who] = [0, 0, 0, 0, -1]

      if (pattern === 'swirl' || pattern === 'drain') {
        const [px, py] = [(x - cx) / a, (y - cy) / b]
        const rho = Math.max(0.02, (Math.abs(px) ** 3 + Math.abs(py) ** 3) ** (1 / 3))
        // the way round, along lines that follow the shape of the words
        let [gx, gy] = [(Math.sign(px) * px * px) / a, (Math.sign(py) * py * py) / b]
        const g = Math.hypot(gx, gy) || 1
        gx /= g
        gy /= g
        const turn = Math.atan2(py, px * hand)
        if (pattern === 'swirl') {
          const arm = Math.sin(2 * turn - 4.6 * Math.log(rho))
          const round = 0.5 + 0.75 / Math.max(1, rho)
          u = -gy * round * hand + gx * 0.2 * arm
          v = gx * round * hand + gy * 0.2 * arm
          s = 0.62 + 0.38 * Math.cos(2 * turn - 4.6 * Math.log(rho))
          t = smooth(-0.35, 0.35, Math.sin(2 * turn - 4.6 * Math.log(rho) + 0.9))
        } else {
          const fall = 0.5 + 0.7 / Math.max(1, rho)
          const arm = 5 * turn + 5.5 * Math.log(rho)
          u = -gy * 0.62 * hand - gx * fall
          v = gx * 0.62 * hand - gy * fall
          // the runnels lie along the way the water falls
          s = 0.45 + 0.55 * smooth(-0.6, 0.7, Math.cos(arm))
          t = smooth(-0.3, 0.3, Math.cos(arm / 1 + 1.2))
        }
      } else if (pattern === 'column') {
        const tall = paths.b - paths.t
        const k = (y - paths.t) / tall
        const mid = paths.x + Math.sin((y / 210) * 1.5 + sway) * lerp(16, 5, k)
        const d = x - mid
        const wide = lerp(62, 34, clamp(k, 0, 1))
        const up = Math.exp(-((d / wide) ** 2))
        const reach = Math.exp(-Math.abs(d) / 330)
        u = -Math.sign(d) * (1 - up) * reach * (k > 0.26 ? 0.62 * smooth(0.26, 0.9, k) : -1.05 * smooth(0.26, 0, k))
        v = -1.3 * up + 0.3 * (1 - up) * smooth(20, 260, Math.abs(d)) * smooth(1.02, 0.7, k)
        s = 0.34 + 0.66 * up
        t = 0.5 + 0.5 * Math.sign(d) * smooth(wide * 0.1, wide * 0.5, Math.abs(d))
        if (Math.abs(d) < paths.reach && k < 1.04) {
          let near = Infinity
          streams.forEach((q, n) => Math.abs(q.y - y) < near && ((near = Math.abs(q.y - y)), (who = n)))
        }
      } else if (pattern === 'pools') {
        s = 0.3
        let close = Infinity
        spots.spots.forEach(([ox, oy], n) => {
          const [dx, dy] = [x - ox, y - oy]
          const d = Math.hypot(dx, dy) || 1
          const q = d / spots.r
          const spin = (n % 2 ? -1 : 1) * hand
          const f = q < 0.74 ? smooth(0, 0.74, q) : Math.exp(-(q - 0.74) * 2.1)
          const pull = q < 1.7 ? clamp(0.76 - q, -0.5, 0.5) * 0.75 : 0
          u += (-dy / d) * f * spin * 1.25 + (dx / d) * pull
          v += (dx / d) * f * spin * 1.25 + (dy / d) * pull
          if (q < close) {
            close = q
            if (q < 1.2) who = n
            t = n % 2
            s = q < 0.52 ? lerp(0.04, 0.5, smooth(0.36, 0.52, q)) : lerp(1, 0.3, smooth(1, 1.4, q))
          }
        })
      } else {
        let best = Infinity
        let at = 0
        for (let m = 0; m < marks.length; m += 5) {
          const e = (marks[m + 1] - x) ** 2 + (marks[m + 2] - y) ** 2
          if (e < best) [best, at] = [e, m]
        }
        const len = Math.hypot(marks[at + 3], marks[at + 4]) || 1
        const [tx, ty] = [marks[at + 3] / len, marks[at + 4] / len]
        const [ox, oy] = [marks[at + 1] - x, marks[at + 2] - y]
        // sideways distance only: past the end of a path the water just goes on
        const side = ox * -ty + oy * tx
        const over = Math.max(0, Math.abs(side) - paths.body)
        const inside = Math.exp(-((over / (paths.body * 0.7 + 3)) ** 2))
        const pull = Math.sign(side) * Math.min(1, over / 26) * 0.42
        const run = 0.35 + 0.75 * inside
        u = tx * run - ty * pull
        v = ty * run + tx * pull
        s = 0.2 + 0.8 * inside
        t = marks[at] % 2
        if (Math.sqrt(best) < Math.max(paths.reach, paths.body + 6)) who = marks[at]
      }

      for (const [kx, ky, ph, amp] of waves) {
        const o = Math.cos(kx * x + ky * y + ph) * amp
        const k = Math.hypot(kx, ky)
        u += (o * ky) / k
        v -= (o * kx) / k
      }

      // quiet where there are words
      const near = away(box, x, y)
      s *= smooth(4, 40, near)
      let clear = 1
      for (const r of names) clear = Math.min(clear, 0.05 + 0.95 * smooth(-6, 22, away(r, x, y)))
      s *= clear
      if (clear < 0.4 || near < 4) who = -1
      if (open && y > open.b + 8 && pattern !== 'column') {
        s *= 0.55
        who = -1
      }

      vx[c] = u * speed
      vy[c] = v * speed
      show[c] = s
      tint[c] = t
      id[c] = who
    }

  return { pattern, w, h, streams, orbit, open, grid: { cols, rows, vx, vy, show, tint, id }, speed }
}

export const CELLS = CELL

export function idAt({ grid }, x, y) {
  const i = Math.round(x / CELL)
  const j = Math.round(y / CELL)
  return i < 0 || j < 0 || i >= grid.cols || j >= grid.rows ? -1 : grid.id[j * grid.cols + i]
}

// Where the light rests when nobody holds it: on a stream, or on its way round the words.
export function rest(p, i, t = 0.5) {
  const st = p.streams[i]
  if (st?.kind === 'path') return pointAt(st, lerp(st.from, st.to, t))
  if (st) return st.rise ? [st.x, st.y + (0.5 - t) * Math.min(80, st.r * 1.6)] : [st.x + Math.cos(t * TAU) * st.r * 0.74, st.y + Math.sin(t * TAU) * st.r * 0.74]
  const o = p.orbit || { cx: p.w / 2, cy: p.h / 2, a: p.w * 0.3, b: p.h * 0.3, hand: 1 }
  const q = t * TAU
  const [c, s] = [Math.cos(q) * o.hand, Math.sin(q)]
  const k = (Math.abs(c) ** 3 + Math.abs(s) ** 3) ** (-1 / 3)
  return [o.cx + c * k * o.a, o.cy + s * k * o.b]
}
