// The country itself: where the path runs, how high the ground is, where water collects.
// Heights are counted in contour lines. Five lines make one dark line, and a dark line is
// a round number of years, so a contour is a date.
import { clamp, makeNoise, mix, randomFrom, smooth, trace } from './geom'

export const CELL = 10
const KNOB = 1.5 // the last lines of a summit, which close around its own triangle
const RELIEF = 22 // lines from a summit down to the lowland around it
const DIP = 5 // lines a pass lies below the lower of its two mountains
const PAD = { left: 430, right: 620, top: 440, bottom: 520 }

// how many years a dark line stands for: the closest spacing that keeps the ridge walkable
function scaleOf(mountains) {
  const tops = mountains.map((m) => m.to)
  const step = Math.max(0, ...tops.slice(1).map((t, i) => Math.abs(t - tops[i])))
  return [1, 2, 5, 10].find((y) => (step * 5) / y <= 30) || 20
}

export function makeLand(story) {
  const rnd = randomFrom(story.name)
  const noise = makeNoise(rnd)
  const { mountains, stops } = story

  /* ---------- heights ---------- */

  const every = story.dated ? scaleOf(mountains) : 0
  const base = every ? 5 * Math.floor(Math.min(...mountains.map((m) => m.to)) / every - 7) : 0
  const level = (date) => (date * 5) / every - base
  const tops = mountains.map((m, i) => (every ? level(m.to) : 32 + 5 * i))
  if (!tops.length) tops.push(26)

  /* ---------- the ridge ---------- */

  const spots = stops.map(() => null)
  const find = (kind, more) => stops.findIndex((s) => s.kind === kind && more(s))
  const knots = [] // x, y, height, floor, width
  const low = tops[0] - RELIEF
  let x = 0
  let y = 0
  for (let i = 0; i < story.tarns; i++) {
    const at = [i * 290, i % 2 ? 90 : 30]
    spots[find('tarn', (s) => s.i === i)] = { at, r: 62 + rnd() * 16, turn: rnd() * 6 }
    knots.push([at[0] + 78, at[1] - 66, low + 3, low, 120])
    ;[x, y] = [at[0] + 78, at[1] - 66]
  }
  if (story.tarns) {
    knots.push([x + 170, y - 48, low + 8, low, 110])
    x += 330
    y -= 170
  } else {
    knots.push([x, y, low + 4, low, 120])
    x += 210
    y -= 120
  }
  const phase = (rnd() - 0.5) * 0.7
  const heading = (i) => -0.92 * Math.cos(i * 0.95 + (i ? phase : 0))
  const crowns = []
  const passes = []
  tops.forEach((top, i) => {
    const mine = stops.filter((s) => s.kind === 'summit' && s.m === i)
    const n = Math.max(1, mine.length)
    const a = heading(i) * 0.8
    const [dx, dy] = [Math.cos(a), Math.sin(a)]
    const here = []
    for (let j = 0; j < n; j++) {
      const side = n > 1 ? (j % 2 ? 24 : -24) : 0
      const p = [x + dx * j * 118 - dy * side, y + dy * j * 118 + dx * side]
      if (j) {
        const q = here[j - 1]
        knots.push([(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, top - 2.6, top - RELIEF, 165])
      }
      knots.push([...p, top - KNOB, top - RELIEF, n > 1 ? 165 : 205])
      here.push(p)
      if (mine[j]) spots[mine[j].no] = { at: p }
    }
    crowns.push(here)
    x += dx * (n - 1) * 118
    y += dy * (n - 1) * 118
    if (i < tops.length - 1) {
      const b = (heading(i) + heading(i + 1)) / 2
      const reach = 232
      const pass = [x + Math.cos(b) * reach, y + Math.sin(b) * reach]
      const sunk = Math.min(top, tops[i + 1])
      knots.push([...pass, sunk - DIP, (top + tops[i + 1]) / 2 - RELIEF, 92])
      passes.push({ at: pass, a: b })
      const s = find('pass', (q) => q.m === i)
      if (s >= 0) spots[s] = { at: pass, a: b }
      x = pass[0] + Math.cos(b) * reach
      y = pass[1] + Math.sin(b) * reach
    }
  })
  const last = tops[tops.length - 1]
  const view = find('view', () => true)
  if (view >= 0) {
    const a = heading(tops.length - 1) * 0.6 - 0.15
    const p = mountains.length ? [x + Math.cos(a) * 205, y + Math.sin(a) * 205] : [x, y]
    if (mountains.length) knots.push([...p, last - 3.4, last - RELIEF, 120])
    spots[view] = { at: p }
  }

  // ground off the path: a low knoll for skills no job mentions, and level places for huts without a date
  const common = find('common', () => true)
  const foot = crowns[0][0]
  if (common >= 0) spots[common] = { at: [foot[0] + 30, foot[1] + 470], knoll: true }
  const huts = stops.filter((s) => s.kind === 'hut' && s.m < 0)
  const cols = Math.max(3, Math.ceil(huts.length / 4))
  huts.forEach((s, i) => {
    const c = i % cols
    const r = Math.floor(i / cols)
    spots[s.no] = { at: [foot[0] - 250 - c * 178 - (r % 2) * 40 + rnd() * 24, foot[1] + 390 + r * 118 + rnd() * 26 + (c % 2) * 30] }
  })

  /* ---------- the sheet: everything moved so that its corner is 0,0 ---------- */

  const all = [...knots, ...spots.filter(Boolean).map((s) => s.at)]
  const flip = story.rtl ? -1 : 1
  const xs = all.map((p) => p[0] * flip)
  const ys = all.map((p) => p[1])
  const [padL, padR] = story.rtl ? [PAD.right, PAD.left] : [PAD.left, PAD.right]
  const ox = padL - Math.min(...xs)
  const oy = PAD.top - Math.min(...ys)
  const W = Math.ceil((Math.max(...xs) + ox + padR) / CELL) * CELL
  const H = Math.ceil((Math.max(...ys) + oy + PAD.bottom) / CELL) * CELL
  const move = (p) => [p[0] * flip + ox, p[1] + oy]
  for (const s of spots)
    if (s) {
      s.at = move(s.at)
      if (s.a !== undefined && flip < 0) s.a = Math.PI - s.a
    }
  for (const p of passes) {
    p.at = move(p.at)
    if (flip < 0) p.a = Math.PI - p.a
  }
  const peaks = crowns.map((c) => c.map(move))
  const middles = crowns.map((c) => move([c.reduce((a, p) => a + p[0], 0) / c.length, c.reduce((a, p) => a + p[1], 0) / c.length]))

  // a ridge never runs straight: between a summit and a pass it swings a little to one side
  let swing = rnd() < 0.5 ? -1 : 1
  for (let i = knots.length - 1; i > 0; i--) {
    const [a, b] = [knots[i - 1], knots[i]]
    const [dx, dy] = [b[0] - a[0], b[1] - a[1]]
    const len = Math.hypot(dx, dy)
    if (len < 190) continue
    const by = (swing * len * (0.09 + rnd() * 0.06)) / len
    knots.splice(i, 0, [(a[0] + b[0]) / 2 - dy * by, (a[1] + b[1]) / 2 + dx * by, mix(a[2], b[2], 0.5), mix(a[3], b[3], 0.5), mix(a[4], b[4], 0.42)])
    swing = -swing
  }

  // the ridge as one smooth line of close points: x, y, height, floor, width, distance walked
  const pts = knots.map((k) => [...move(k), k[2], k[3], k[4]])
  const ridge = []
  for (let i = 0; i < pts.length - 1; i++) {
    const [p0, p1, p2, p3] = [pts[i - 1] || pts[i], pts[i], pts[i + 1], pts[i + 2] || pts[i + 1]]
    const n = Math.max(3, Math.round(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / 13))
    for (let s = 0; s < n; s++) {
      const t = s / n
      const c = (a) => 0.5 * (2 * p1[a] + (p2[a] - p0[a]) * t + (2 * p0[a] - 5 * p1[a] + 4 * p2[a] - p3[a]) * t * t + (3 * p1[a] - p0[a] - 3 * p2[a] + p3[a]) * t * t * t)
      const e = t * t * (3 - 2 * t)
      ridge.push([c(0), c(1), mix(p1[2], p2[2], e), mix(p1[3], p2[3], e), mix(p1[4], p2[4], e)])
    }
  }
  ridge.push([...pts[pts.length - 1]])
  let walked = 0
  ridge.forEach((p, i) => {
    if (i) walked += Math.hypot(p[0] - ridge[i - 1][0], p[1] - ridge[i - 1][1])
    p.push(walked)
  })
  const nearest = (px, py) => {
    let best = Infinity
    let at = 0
    for (let i = 0; i < ridge.length; i++) {
      const d = (ridge[i][0] - px) ** 2 + (ridge[i][1] - py) ** 2
      if (d < best) [best, at] = [d, i]
    }
    return at
  }

  /* ---------- the ground ---------- */

  const nx = W / CELL + 1
  const ny = H / CELL + 1
  const ground = new Float32Array(nx * ny)
  const water = new Float32Array(nx * ny).fill(-1)
  const wood = new Float32Array(nx * ny)
  const tarns = spots.filter((s) => s?.r)
  const knoll = spots.find((s) => s?.knoll)
  const knobs = peaks.flat()
  for (let i = 0; i < nx; i++) {
    const px = i * CELL
    const close = []
    for (let r = 0; r < ridge.length; r++) if (Math.abs(ridge[r][0] - px) < 760) close.push(r)
    if (!close.length) close.push(ridge[0][0] > px === ridge[0][0] < ridge[ridge.length - 1][0] ? 0 : ridge.length - 1)
    for (let j = 0; j < ny; j++) {
      const py = j * CELL
      let near = Infinity
      let at = 0
      let sum = 0
      let top = 0
      let floor = 0
      let wide = 0
      for (const r of close) {
        const p = ridge[r]
        const d = (p[0] - px) ** 2 + (p[1] - py) ** 2
        if (d < near) [near, at] = [d, r]
        const w = 1 / (d + 500) ** 2
        sum += w
        top += w * p[2]
        floor += w * p[3]
        wide += w * p[4]
      }
      top /= sum
      floor /= sum
      wide /= sum
      // the distance to the line itself, not to its nearest point
      for (const b of [at - 1, at + 1]) {
        if (!ridge[b]) continue
        const [ax, ay] = ridge[at]
        const vx = ridge[b][0] - ax
        const vy = ridge[b][1] - ay
        const t = clamp(((px - ax) * vx + (py - ay) * vy) / (vx * vx + vy * vy))
        near = Math.min(near, (ax + vx * t - px) ** 2 + (ay + vy * t - py) ** 2)
      }
      const d = Math.sqrt(near)
      const off = 1 - Math.exp(-((d / 105) ** 2)) // nothing disturbs the ridge itself
      const spur = noise(px / 165 + 7, py / 165) * 0.52 + noise(px / 74, py / 74 + 31) * 0.15
      const bump = Math.exp(-(((d * (1 + spur * off)) / wide) ** 1.42))
      let h = floor + (top - floor) * bump
      for (const q of knobs) {
        const e = (q[0] - px) ** 2 + (q[1] - py) ** 2
        if (e < 14000) h += KNOB * Math.exp(-e / 1500)
      }
      h += off * (noise(px / 330 + 3, py / 330 + 9) * 4.2 + noise(px / 118 + 50, py / 118) * 1.5) + noise(px / 900, py / 900 + 70) * 3 * off
      if (knoll) {
        const k = ((px - knoll.at[0]) / 1.35) ** 2 + (py - knoll.at[1]) ** 2
        h = mix(h, mix(h, floor + 1.5, 0.75) + 8.4 * Math.exp(-(k / 118 ** 2)), Math.exp(-((k / 200 ** 2) ** 2)))
      }
      let wet = -1
      for (const t of tarns) {
        const dx = (px - t.at[0]) / 1.35
        const dy = py - t.at[1]
        const a = Math.atan2(dy, dx) + t.turn
        const r = Math.hypot(dx, dy) / (t.r * (1 + 0.16 * Math.sin(2 * a) + 0.1 * Math.sin(3 * a + 1) + 0.05 * Math.sin(5 * a)))
        wet = Math.max(wet, 1 - r)
        h = mix(h, floor - 0.6 + 1.2 * r * r, 1 - smooth(0.9, 2.1, r))
      }
      const n = j * nx + i
      ground[n] = h
      water[n] = wet
      const rise = h - floor
      let w = noise(px / 260 + 90, py / 260 + 13) + noise(px / 90 + 5, py / 90 + 60) * 0.3 - 0.12
      w -= smooth(9, 14, rise) * 1.2 + smooth(-0.35, -0.05, wet) * 1.5
      if (knoll) w -= 1.4 * (1 - smooth(130, 210, Math.hypot((px - knoll.at[0]) / 1.35, py - knoll.at[1])))
      wood[n] = w
    }
  }

  const read = (grid, px, py) => {
    const gx = clamp(px / CELL, 0, nx - 1.001)
    const gy = clamp(py / CELL, 0, ny - 1.001)
    const i = Math.floor(gx)
    const j = Math.floor(gy)
    const u = gx - i
    const v = gy - j
    const n = j * nx + i
    return mix(mix(grid[n], grid[n + 1], u), mix(grid[n + nx], grid[n + nx + 1], u), v)
  }

  /* ---------- streams: from each pass, downhill on both sides ---------- */

  const streams = []
  const starts = passes.flatMap(({ at, a }) => [1, -1].map((s) => [at[0] - Math.sin(a) * 74 * s, at[1] + Math.cos(a) * 74 * s, -Math.sin(a) * s, Math.cos(a) * s]))
  // and one that leaves each tarn for the edge of the sheet
  for (const t of tarns.slice(0, 1)) starts.push([t.at[0] - flip * t.r * 0.9, t.at[1] + t.r * 0.7, -flip * 0.55, 0.83])
  for (const [sx, sy, bx, by] of starts) {
    let [px, py] = [sx, sy]
    let [vx, vy] = [bx, by]
    const line = [[px, py]]
    for (let n = 0; n < 260; n++) {
      const gx = read(ground, px + 14, py) - read(ground, px - 14, py)
      const gy = read(ground, px, py + 14) - read(ground, px, py - 14)
      const g = Math.hypot(gx, gy) + 0.9
      const wander = noise(px / 60 + 11, py / 60) * 0.5
      const pull = 0.45 + n * 0.006 // on flat ground, and the further it has come, the more it keeps its course
      vx = vx * 0.72 + 0.28 * (-gx / g + bx * pull - by * wander)
      vy = vy * 0.72 + 0.28 * (-gy / g + by * pull + bx * wander)
      const v = Math.hypot(vx, vy) || 1
      px += (vx / v) * 9
      py += (vy / v) * 9
      if (line.some((p, k) => k < line.length - 12 && Math.hypot(p[0] - px, p[1] - py) < 20)) break
      if (px < -20 || py < -20 || px > W + 20 || py > H + 20) break
      if (line.length > 3 && read(water, px, py) > 0) break
      if (knoll && Math.hypot((px - knoll.at[0]) / 1.35, py - knoll.at[1]) < 165) break
      const meets = streams.some((s) => s.some((p) => Math.hypot(p[0] - px, p[1] - py) < 11))
      line.push([px, py])
      if (meets) break
    }
    while (line.length && read(water, ...line[0]) > 0.01) line.shift()
    if (line.length > 14) streams.push(line)
  }
  // running water cuts a little valley, which is what turns the contours into arrowheads
  for (const line of streams) {
    const cut = new Map()
    line.forEach(([px, py], n) => {
      const deep = Math.min(1, n / 9)
      for (let j = Math.max(0, Math.floor(py / CELL) - 5); j <= Math.min(ny - 1, Math.floor(py / CELL) + 6); j++)
        for (let i = Math.max(0, Math.floor(px / CELL) - 5); i <= Math.min(nx - 1, Math.floor(px / CELL) + 6); i++) {
          const d2 = (i * CELL - px) ** 2 + (j * CELL - py) ** 2
          const c = 1.7 * deep * Math.exp(-d2 / 900)
          const k = j * nx + i
          if (c > (cut.get(k) || 0)) cut.set(k, c)
        }
    })
    for (const [k, c] of cut) ground[k] -= c
  }

  // the shader reads the grid through a soft filter; the same filter here keeps drawn and traced lines together
  const soft = new Float32Array(ground.length)
  const pass = new Float32Array(ground.length)
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) pass[j * nx + i] = (ground[j * nx + Math.max(0, i - 1)] + 4 * ground[j * nx + i] + ground[j * nx + Math.min(nx - 1, i + 1)]) / 6
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) soft[j * nx + i] = (pass[Math.max(0, j - 1) * nx + i] + 4 * pass[j * nx + i] + pass[Math.min(ny - 1, j + 1) * nx + i]) / 6
  const heightAt = (px, py) => read(soft, px, py)

  /* ---------- huts, each on its mountain's slope at the height of its own date ---------- */

  const clearOf = (px, py, room) =>
    spots.every((s) => !s || Math.hypot(s.at[0] - px, s.at[1] - py) > room) && streams.every((l) => l.every((p) => Math.hypot(p[0] - px, p[1] - py) > 26)) && read(water, px, py) < -0.3
  stops.forEach((s) => {
    if (s.kind !== 'hut' || s.m < 0) return
    const crown = stops.filter((q) => q.kind === 'summit' && q.m === s.m).map((q) => spots[q.no].at)
    const want = clamp(every && s.level !== null ? level(s.level) : tops[s.m] - 9, tops[s.m] - 15, tops[s.m] - 5)
    let best = null
    for (const c of crown)
      for (let b = 0; b < 28; b++) {
        const a = (b / 28) * Math.PI * 2 + rnd() * 0.1
        for (let d = 84; d < 250; d += 9) {
          const px = c[0] + Math.cos(a) * d
          const py = c[1] + Math.sin(a) * d
          if (heightAt(px, py) > want) continue
          const r = ridge[nearest(px, py)]
          const away = Math.hypot(r[0] - px, r[1] - py)
          if (away < 68 || !clearOf(px, py, 78)) break
          const cost = Math.abs(d - 135) + (Math.sin(a) < 0 ? 26 : 0) + rnd() * 30
          if (!best || cost < best.cost) best = { cost, at: [px, py] }
          break
        }
      }
    if (!best) {
      // a crowded mountain: anywhere on its flank that is free
      for (let n = 0; n < 400 && !best; n++) {
        const c = crown[n % crown.length]
        const a = rnd() * Math.PI * 2
        const d = 90 + n * 0.7
        const p = [c[0] + Math.cos(a) * d, c[1] + Math.sin(a) * d]
        if (clearOf(p[0], p[1], 78 - n * 0.09)) best = { at: p }
      }
      best ||= { at: [crown[0][0], crown[0][1] + 150] }
    }
    // the side track from the ridge to the hut
    const r = ridge[nearest(best.at[0], best.at[1])]
    spots[s.no] = { at: best.at, track: [r[0], r[1]] }
  })
  for (const s of spots) s.u = ridge[nearest(s.at[0], s.at[1])][5]

  const along = (u) => {
    let a = 0
    let b = ridge.length - 1
    while (b - a > 1) {
      const m = (a + b) >> 1
      if (ridge[m][5] <= u) a = m
      else b = m
    }
    const t = clamp((u - ridge[a][5]) / Math.max(1e-6, ridge[b][5] - ridge[a][5]))
    return [mix(ridge[a][0], ridge[b][0], t), mix(ridge[a][1], ridge[b][1], t)]
  }

  return { W, H, nx, ny, ground, soft, water, wood, ridge, spots, streams, tops, peaks, middles, every, base, relief: RELIEF, level, heightAt, waterAt: (a, b) => read(water, a, b), nearest: (a, b) => ridge[nearest(a, b)][5], along, knoll, tarns }
}

// every contour of the land, or of one part of it, as lines: [height, line][]
export function contours(land, box, step = 1) {
  let lo = Infinity
  let hi = -Infinity
  for (const h of land.soft) {
    if (h < lo) lo = h
    if (h > hi) hi = h
  }
  const out = []
  for (let l = Math.ceil(lo / step) * step; l <= hi; l += step) for (const line of trace(land.soft, land.nx, land.ny, CELL, l, box)) if (line.length > 4) out.push([l, line])
  return out
}

// the outline of everything above zero in a grid, closed along the edges of the sheet so that it can be filled
export function areas(land, grid) {
  const nx = land.nx + 2
  const ny = land.ny + 2
  const wide = new Float32Array(nx * ny).fill(-0.5)
  for (let j = 0; j < land.ny; j++) wide.set(grid.subarray(j * land.nx, (j + 1) * land.nx), (j + 1) * nx + 1)
  return trace(wide, nx, ny, CELL, 0).map((line) => line.map((p) => [p[0] - CELL, p[1] - CELL]))
}
