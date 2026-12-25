// Lays the river round the words. It reads where the text blocks came to stand and returns every piece of water as
// a ribbon: points along the middle, each with its half width, its direction, and how far down the current it is.

export const hash = (text) => {
  let h = 2166136261
  for (const c of String(text)) h = Math.imul(h ^ c.codePointAt(0), 16777619)
  return h >>> 0
}
export const dice = (seed) => {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
// smooth noise along a line, 0 to 1
export const waver = (seed) => {
  const at = (i) => {
    const x = Math.sin(i * 127.1 + (seed % 9973) * 0.317) * 43758.5453
    return x - Math.floor(x)
  }
  return (x) => {
    const i = Math.floor(x)
    const f = x - i
    const u = f * f * (3 - 2 * f)
    return at(i) * (1 - u) + at(i + 1) * u
  }
}
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v))
export const mix = (a, b, t) => a + (b - a) * t
const ease = (t) => t * t * (3 - 2 * t)

// The width of the channel in CSS pixels. river.module.css holds the same two sums for the page before scripts run.
export const width = (f, col, narrow) => (narrow ? 12 + f * 56 : 24 + f * (col * 0.385 - 24))
// Quick where the river is narrow, slow where it is broad.
const speed = (h) => clamp(118 * Math.sqrt(12 / Math.max(h, 1)), 34, 125)

// Points { x, y, h } -> a ribbon.
export function ribbon(pts, more) {
  const n = pts.length
  const out = { ...more, n, x: new Float32Array(n), y: new Float32Array(n), h: new Float32Array(n), nx: new Float32Array(n), ny: new Float32Array(n), s: new Float32Array(n), t: new Float32Array(n), k: new Float32Array(n) }
  for (let i = 0; i < n; i++) {
    const a = pts[Math.max(0, i - 1)]
    const b = pts[Math.min(n - 1, i + 1)]
    const l = Math.hypot(b.x - a.x, b.y - a.y) || 1
    out.x[i] = pts[i].x
    out.y[i] = pts[i].y
    out.h[i] = pts[i].h
    // the normal points to the right of the screen when the water runs down it
    out.nx[i] = (b.y - a.y) / l
    out.ny[i] = -(b.x - a.x) / l
    if (i) {
      const d = Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y)
      out.s[i] = out.s[i - 1] + d
      out.t[i] = out.t[i - 1] + d / speed((pts[i].h + pts[i - 1].h) / 2)
    }
  }
  // how sharply it turns: above zero where the middle of the turn lies on the normal's side
  const reach = 6
  for (let i = 0; i < n; i++) {
    const a = Math.max(0, i - reach)
    const b = Math.min(n - 1, i + reach)
    const turn = out.nx[a] * out.ny[b] - out.ny[a] * out.nx[b]
    out.k[i] = -turn / Math.max(1, out.s[b] - out.s[a])
  }
  return out
}

// the place in a sorted list where a value falls: [index, fraction]
export function find(list, v, n = list.length) {
  let a = 0
  let b = n - 1
  if (v <= list[0]) return [0, 0]
  if (v >= list[b]) return [Math.max(0, b - 1), 1]
  while (b - a > 1) {
    const m = (a + b) >> 1
    if (list[m] <= v) a = m
    else b = m
  }
  return [a, (v - list[a]) / (list[b] - list[a] || 1)]
}
export const at = (r, [i, f]) => {
  const j = Math.min(r.n - 1, i + 1)
  return { i, x: mix(r.x[i], r.x[j], f), y: mix(r.y[i], r.y[j], f), h: mix(r.h[i], r.h[j], f), nx: r.nx[i], ny: r.ny[i], s: mix(r.s[i], r.s[j], f), t: mix(r.t[i], r.t[j], f) }
}

export function survey(root, seed) {
  const home = root.getBoundingClientRect()
  const box = (el) => {
    const r = el.getBoundingClientRect()
    return { x: r.left - home.left, y: r.top - home.top, w: r.width, h: r.height, r: r.right - home.left, b: r.bottom - home.top }
  }
  const all = (sel, from = root) => [...from.querySelectorAll(sel)].filter((el) => el.getClientRects().length > 0)
  const W = root.clientWidth
  const H = Math.ceil(home.height)
  const narrow = getComputedStyle(root).getPropertyValue('--ribbon').trim() === '1'
  const rtl = root.dir === 'rtl'
  const col = box(root.querySelector('[data-column]'))
  const wide = (f) => width(f, col.w, narrow)
  const gap = narrow ? 13 : 38
  const noise = waver(seed)
  const rnd = dice(seed)

  /* ---------- the main river: x and half width for every y ---------- */

  const runs = all('[data-run]').map((el, i) => {
    const text = box(el.querySelector('[data-text]'))
    const b = box(el)
    // -1 when the river runs to the left of the words
    const sgn = narrow ? (rtl ? 1 : -1) : text.x + text.w / 2 > col.x + col.w / 2 ? -1 : 1
    const h0 = wide(+el.dataset.f0) / 2
    const h1 = wide(+el.dataset.f1) / 2
    const y0 = i ? text.y : b.y
    const waves = Math.max(1, Math.round((text.b - y0) / 560))
    const swell = Array.from({ length: waves }, (_, n) => 0.62 + 0.38 * noise(i * 7.3 + n * 3.1 + 40))
    return { el, id: el.id, i, text, y0, y1: text.b, sgn, h0, h1, waves, swell, edge: sgn < 0 ? text.x : text.r }
  })

  // on a phone the river is a ribbon in the margin
  const lane = narrow ? (rtl ? W - runs[0].text.r : runs[0].text.x) : 0
  const ribbonX = (y, h) => {
    const free = Math.max(0, (lane - gap - 2 * h) / 2)
    const sway = Math.min(free + 5, 24) * (0.72 * Math.sin(y / 118 + (seed % 7)) + 0.28 * Math.sin(y / 47 + 1.3))
    const x = lane / 2 - gap / 2 + 3 + sway
    return rtl ? W - x : x
  }
  const inRun = (r, y) => {
    const t = clamp((y - r.y0) / (r.y1 - r.y0 || 1), 0, 1)
    const h = mix(r.h0, r.h1, t)
    if (narrow) return { x: ribbonX(y, h), h }
    const wave = Math.min(r.waves - 1, Math.floor(t * r.waves))
    // a broad river cannot turn as sharply as a brook
    const long = (r.y1 - r.y0) / r.waves
    const most = Math.min(66, long * 0.17, (long * long) / (30 * Math.max(h, 12)))
    const bulge = (most * r.swell[wave] * (1 - Math.cos(2 * Math.PI * (t * r.waves - wave)))) / 2
    return { x: r.edge + r.sgn * (gap + h + bulge), h }
  }

  // the pool where it rises
  const hero = runs[0]
  const pool = narrow
    ? { x: rtl ? W * 0.62 : W * 0.38, y: hero.text.y - 104, r: 46 }
    : { x: hero.edge + hero.sgn * (W < 1000 ? 176 : 196), y: hero.y0 + (W < 1000 ? 250 : 236), r: W < 1000 ? 66 : 74 }

  const mouthEl = all('[data-mouth]')[0]
  const mouth = mouthEl && box(mouthEl)
  const sea = box(root.querySelector('[data-sea]'))
  const last = runs[runs.length - 1]
  const hEnd = wide(+root.dataset.f) / 2
  const delta = !narrow && Boolean(mouth)
  const shore = (x) => sea.y + 34 + (noise(x / 170 + 9) - 0.5) * (narrow ? 22 : 54) + (noise(x / 41 + 77) - 0.5) * 12
  const endY = delta ? mouth.y + hEnd * 2.2 + 110 : sea.y + 84
  const endX = delta ? col.x + col.w / 2 : narrow ? ribbonX(endY, hEnd) : col.x + col.w * (last.sgn < 0 ? 0.36 : 0.64)

  const place = (y) => {
    if (y < hero.y1) {
      const t = clamp((y - pool.y) / (hero.y1 - pool.y), 0, 1)
      if (narrow) {
        const u = ease(clamp((y - pool.y) / 110, 0, 1))
        return { x: mix(pool.x, ribbonX(y, hero.h0), u), h: mix(5, hero.h0, clamp(t * 2.4, 0, 1)) }
      }
      const to = hero.edge + hero.sgn * (gap + hero.h1 + 8)
      const sway = Math.sin(t * Math.PI * 3) * 30 * Math.sin(t * Math.PI)
      return { x: mix(pool.x, to, ease(t)) + sway * hero.sgn, h: mix(8, hero.h1, t) }
    }
    for (let i = 1; i < runs.length; i++) {
      const [a, b] = [runs[i - 1], runs[i]]
      if (y < b.y0) {
        const t = ease((y - a.y1) / (b.y0 - a.y1 || 1))
        const [p, q] = [inRun(a, a.y1), inRun(b, b.y0)]
        const h = mix(p.h, q.h, t)
        return { x: narrow ? ribbonX(y, h) : mix(i === 1 ? hero.edge + hero.sgn * (gap + hero.h1 + 8) : p.x, q.x, t), h }
      }
      if (y <= b.y1) return inRun(b, y)
    }
    const p = runs.length > 1 ? inRun(last, last.y1) : place(hero.y1 - 0.01)
    const t = clamp((y - last.y1) / (endY - (delta ? 90 : 0) - last.y1 || 1), 0, 1)
    // on a phone the channels of the delta leave the ribbon one after another, and it grows thinner
    const left = narrow && mouth ? 1 - 0.55 * clamp((y - mouth.y) / (mouth.h || 1), 0, 1) : 1
    const h = mix(p.h, hEnd, t) * left
    return { x: narrow ? ribbonX(y, h) : mix(p.x, endX, ease(t)), h }
  }

  const pts = []
  for (let y = pool.y; y <= endY; y += 5) pts.push({ ...place(y), y })
  // evens out the joints between reaches, over a length that goes with the breadth of the water
  for (let pass = 0; pass < 2 && !narrow; pass++) {
    const sum = [0]
    for (const p of pts) sum.push(sum[sum.length - 1] + p.x)
    pts.forEach((p, i) => {
      const e = Math.min(Math.round((p.h * 0.62) / 5), i, pts.length - 1 - i)
      p.x = (sum[i + e + 1] - sum[i - e]) / (2 * e + 1)
    })
  }
  const main = ribbon(pts, { kind: 'main', from: pool.r * 0.5, to: delta ? 0 : 46 })
  const onMain = (y) => at(main, find(main.y, y))

  /* ---------- side streams, each entering from the edge of the sheet ---------- */

  const tw = narrow ? 5 : 8 // the same half width for every one: a side stream is not measured
  const streams = all('[data-stream]').map((el) => {
    const r = box(el)
    const run = runs.find((q) => q.el.contains(el))
    const side = -run.sgn // the side of the river the words are on, and the stream comes from
    const mid = r.y + r.h * (narrow ? 0.4 : 0.42)
    const meet = onMain(mid + (narrow ? 13 : 22))
    const from = side > 0 ? W + 24 : -24
    const outer = side > 0 ? run.text.r : run.text.x
    const own = hash(el.dataset.name + el.dataset.n)
    const wob = waver(own)
    const p = []
    const steps = Math.ceil(Math.abs(from - meet.x) / 6)
    for (let i = 0; i <= steps; i++) {
      const t = i / steps
      const x = mix(from, meet.x, t)
      const out = Math.max(0, (x - outer) * side)
      const near = Math.abs(x - meet.x)
      const sway = (wob(x / 74) - 0.5) * (narrow ? 13 : 20 + Math.min(70, out * 0.55))
      const turn = ease(clamp(1 - (near - meet.h * 0.2) / (narrow ? 60 : 110), 0, 1))
      p.push({ x, y: mix(mid + sway - out * 0.24, meet.y, turn), h: mix(tw * 0.55, tw, clamp(t * 1.6, 0, 1)) })
    }
    return ribbon(p, { kind: 'stream', from: 0, to: 0, side, meet, s0: meet.s })
  })

  /* ---------- the delta ---------- */

  const channels = []
  if (delta) {
    const cols = all('[data-channel]').map(box)
    const each = clamp((hEnd * 1.5) / cols.length, 7, 21)
    cols.forEach((c, i) => {
      const x0 = endX + (((rtl ? cols.length - 1 - i : i) - (cols.length - 1) / 2) * 2 * hEnd) / cols.length
      const x1 = rtl ? c.r - 20 : c.x + 20
      const wob = waver(seed + i * 71)
      const p = []
      for (let y = endY - 40; y <= sea.y + 96; y += 5) {
        const t = ease(clamp((y - endY) / (c.y - 14 - endY), 0, 1))
        const past = clamp((y - c.y) / 80, 0, 1)
        const fan = clamp((y - sea.y + 60) / 120, 0, 1)
        p.push({ x: mix(x0, x1, t) + (wob(y / 96) - 0.5) * 15 * past, y, h: mix(hEnd / cols.length, each, t) + fan * fan * 13 })
      }
      // it rises out of the river unseen, and takes over the river's pace
      channels.push(ribbon(p, { kind: 'channel', from: 38, to: 46, t0: main.t[main.n - 1] - 40 / speed(hEnd) }))
    })
  } else {
    all('[data-branch]').forEach((el) => {
      const r = box(el)
      const own = waver(hash(el.dataset.branch))
      const y0 = r.y + r.h * 0.34
      const start = onMain(y0 - 12)
      const to = rtl ? -24 : W + 24
      const steps = Math.ceil(Math.abs(to - start.x) / 6)
      const p = []
      for (let i = 0; i <= steps; i++) {
        const x = mix(start.x, to, i / steps)
        const turn = ease(clamp(Math.abs(x - start.x) / 60, 0, 1))
        p.push({ x, y: mix(start.y, y0 + (own(x / 70) - 0.5) * 14 + (i / steps) * 8, turn), h: mix(7, 5, i / steps) })
      }
      channels.push(ribbon(p, { kind: 'branch', from: 0, to: 0, s0: start.s }))
    })
  }

  /* ---------- things on the banks ---------- */

  const marks = (sel) => all(sel).map((el) => {
    const r = box(el)
    const run = runs.find((q) => q.el.contains(el))
    return { el, y: r.y, run, p: onMain(r.y + Math.min(24, r.h * 0.45)), side: run ? -run.sgn : 1 }
  })
  const stages = marks('[data-stage]')
  const bridges = marks('[data-bridge]')
  const pondEl = all('[data-pond]')[0]
  const pond = pondEl && box(pondEl)
  const quayEl = all('[data-quay]')[0]
  const quay = quayEl && box(quayEl)
  const years = runs.filter((r) => r.el.dataset.years).map((r) => ({ run: r, before: runs[r.i - 1], text: r.el.dataset.years }))
  const words = all('[data-keep]').map(box)

  // the way of the leaf: down the river, then out through one mouth
  const way = []
  for (let i = 0; i < main.n; i++) way.push({ x: main.x[i], y: main.y[i], h: main.h[i] })
  if (delta) {
    const c = channels[Math.floor(channels.length / 2)]
    for (let i = 0; i < c.n; i++) if (c.y[i] > endY + 4) way.push({ x: c.x[i], y: c.y[i], h: c.h[i] })
  }

  return {
    W, H, col, narrow, rtl, runs, pool, main, streams, channels, stages, bridges, pond, quay, years, words, sea, shore, delta, gap, lane, rnd, noise,
    way: ribbon(way),
    poolWave: waver(5),
    onMain,
    lineY: all('[data-line]').map((el) => box(el).y)[0],
    stops: all('[data-stop]').map((el) => ({ id: el.id, y: box(el.querySelector('[data-text]') || el).y })),
  }
}

// The outline of a ribbon as an SVG path, `more` pixels wider on each side.
const r1 = (v) => Math.round(v * 10) / 10
export function outline(r, more = 0, step = 2) {
  const left = []
  const right = []
  for (let i = 0; i < r.n; i = i === r.n - 1 ? r.n : Math.min(r.n - 1, i + step)) {
    const h = r.h[i] + (typeof more === 'function' ? more(i) : more)
    left.push(`${r1(r.x[i] + r.nx[i] * h)} ${r1(r.y[i] + r.ny[i] * h)}`)
    right.push(`${r1(r.x[i] - r.nx[i] * h)} ${r1(r.y[i] - r.ny[i] * h)}`)
  }
  return `M${left.join('L')}L${right.reverse().join('L')}Z`
}
