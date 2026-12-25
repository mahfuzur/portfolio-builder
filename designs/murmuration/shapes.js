// Where each bird goes when the flock holds a shape. Everything here returns plain lists of points,
// [x0, y0, x1, y1, ...], in the coordinates of the sky.

export function random(seed) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

// Spreads n points evenly over the ink of a drawing: no two closer than r, and r shrinks until all have a place.
// The edge of the ink is filled first and closer, which keeps the letters sharp with few birds.
function scatter(ink, w, n, ox, oy, rand) {
  const shuffle = (list) => {
    for (let i = list.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1))
      const t = list[i]
      list[i] = list[j]
      list[j] = t
    }
    return list
  }
  const all = new Set(ink)
  const edge = shuffle(ink.filter((p) => !(all.has(p - 2) && all.has(p + 2) && all.has(p - 2 * w) && all.has(p + 2 * w))))
  shuffle(ink)
  const out = new Float32Array(n * 2)
  let count = 0
  const even = Math.sqrt(ink.length / n) * 0.95
  let r = even * 0.86
  for (let pass = 0; pass < 14 && count < n; pass++) {
    const from = pass ? ink : edge
    const until = pass ? n : n * 0.62
    if (pass === 1) r = even
    const cell = r / Math.SQRT2
    const grid = new Map()
    const key = (x, y) => Math.floor(x / cell) + Math.floor(y / cell) * 8192
    for (let i = 0; i < count; i++) {
      const k = key(out[i * 2], out[i * 2 + 1])
      if (grid.has(k)) grid.get(k).push(i)
      else grid.set(k, [i])
    }
    for (let p = 0; p < from.length && count < until; p++) {
      const x = from[p] % w
      const y = (from[p] - x) / w
      const cx = Math.floor(x / cell)
      const cy = Math.floor(y / cell)
      let clear = true
      for (let gy = cy - 2; clear && gy <= cy + 2; gy++)
        for (let gx = cx - 2; clear && gx <= cx + 2; gx++) {
          const near = grid.get(gx + gy * 8192)
          if (near) for (const i of near) if ((out[i * 2] - x) ** 2 + (out[i * 2 + 1] - y) ** 2 < r * r) clear = false
        }
      if (!clear) continue
      out[count * 2] = x
      out[count * 2 + 1] = y
      const k = key(x, y)
      if (grid.has(k)) grid.get(k).push(count)
      else grid.set(k, [count])
      count++
    }
    r *= 0.86
  }
  for (; count < n; count++) {
    const p = ink[Math.floor(rand() * ink.length)] || 0
    out[count * 2] = p % w
    out[count * 2 + 1] = Math.floor(p / w)
  }
  for (let i = 0; i < n; i++) {
    out[i * 2] += ox + rand() - 0.5
    out[i * 2 + 1] += oy + rand() - 0.5
  }
  return out
}

const LEAD = 0.92 // from one line of letters to the next, in letter heights

// The word, as large as the sky allows, but never so large that the birds in it lose touch with each other.
export function word(options, zone, n, family, { low = false, most = 26, rand }) {
  const c = document.createElement('canvas')
  const g = c.getContext('2d', { willReadFrequently: true })
  if (!g || !options.length) return null
  const font = (px) => `900 ${px}px ${family}`
  let best = null
  const maxW = zone.w * (low ? 0.8 : 0.94)
  const maxH = zone.h * (low ? 0.46 : 0.92)
  for (const lines of options) {
    g.font = font(100)
    const m = lines.map((t) => g.measureText(t))
    const wide = Math.max(...m.map((x) => x.actualBoundingBoxLeft + x.actualBoundingBoxRight), 1)
    const up = m[0].actualBoundingBoxAscent
    const down = m[m.length - 1].actualBoundingBoxDescent
    const tall = up + down + (lines.length - 1) * LEAD * 100
    const px = Math.min((maxW / wide) * 100, (maxH / Math.max(tall, 1)) * 100)
    if (!best || px > best.px) best = { lines, px, wide, up, tall }
  }
  const draw = (px) => {
    const k = px / 100
    c.width = Math.ceil(best.wide * k) + 8
    c.height = Math.ceil(best.tall * k) + 8
    g.font = font(px)
    g.textAlign = 'center'
    g.fillStyle = '#000'
    best.lines.forEach((t, i) => {
      const m = g.measureText(t)
      const x = c.width / 2 + (m.actualBoundingBoxLeft - m.actualBoundingBoxRight) / 2
      g.fillText(t, x, 4 + best.up * k + i * LEAD * px)
    })
    const a = g.getImageData(0, 0, c.width, c.height).data
    const ink = []
    for (let i = 3; i < a.length; i += 4) if (a[i] > 120) ink.push((i - 3) >> 2)
    return ink
  }
  let px = best.px
  let ink = draw(px)
  if (ink.length / n > most) ink = draw((px *= Math.sqrt((most * n) / ink.length)))
  if (!ink.length) return null
  const x = zone.x + (zone.w - c.width) / 2
  const y = low ? zone.y + zone.h - c.height - 8 : zone.y + (zone.h - c.height) * 0.66
  return { points: scatter(ink, c.width, n, x, y, rand), gap: Math.sqrt(ink.length / n), stem: px * 0.16 }
}

// A ring lying in the air, with room round it for the names.
export function ringOf(zone, margin) {
  const wide = Math.max(40, zone.w / 2 - margin)
  const ry = Math.max(30, Math.min(zone.h / 2 - margin, 190, wide * 0.6))
  return { cx: zone.x + zone.w / 2, cy: zone.y + zone.h * 0.5 + Math.max(0, zone.h / 2 - margin - ry) * 0.35, rx: Math.min(wide, ry * 3.2), ry }
}

export function ring({ cx, cy, rx, ry }, n, rand) {
  const out = new Float32Array(n * 2)
  const band = Math.min(ry * 0.34, 46)
  for (let i = 0; i < n; i++) {
    // more birds at the middle of the band than at its edges, and a band that thickens and thins
    const a = ((i + rand()) / n) * Math.PI * 2
    const d = (rand() + rand() - 1) * band * (0.62 + 0.3 * Math.sin(a * 3 + 1)) - band * 0.62
    out[i * 2] = cx + Math.cos(a) * (rx + d)
    out[i * 2 + 1] = cy + Math.sin(a) * (ry + d)
  }
  return { points: out, gap: 4 }
}

// Birds come down into the reeds. `crest(x)` is how high the reeds stand there; most birds sit near the tips.
export function perch(w, base, crest, n, rand) {
  const out = new Float32Array(n * 2)
  const most = Math.max(...Array.from({ length: 60 }, (_, i) => crest((i / 60) * w)))
  for (let i = 0; i < n; i++) {
    let x = rand() * w
    // the taller the reeds, the more birds in them
    for (let k = 0; k < 6 && rand() > Math.pow(crest(x) / most, 1.5); k++) x = rand() * w
    out[i * 2] = x
    out[i * 2 + 1] = base - crest(x) * (0.2 + 0.86 * Math.pow(rand(), 0.6))
  }
  return { points: out, gap: 5 }
}

// The names on the ring: one arc over it, one under it. Tries every name first, then the names of the
// groups, then as many names as fit. The panel lists them all in any case.
export function names({ groups, names: all }, geo, family, gapOut) {
  const g = document.createElement('canvas').getContext('2d')
  if (!g) return null
  const { rx, ry } = geo
  const half = (a, b) => (Math.PI * (3 * (a + b) - Math.sqrt((3 * a + b) * (a + 3 * b)))) / 2
  const split = (list) => {
    const at = Math.ceil(list.length / 2)
    return [list.slice(0, at), list.slice(at)]
  }
  const tryAt = (list, px) => {
    g.font = `500 ${px}px ${family}`
    const [top, foot] = split(list).map((l) => l.join('  ·  '))
    const room = half(rx + gapOut, ry + gapOut) * 0.8
    return g.measureText(top).width <= room && g.measureText(foot).width <= room ? { top, foot, px } : null
  }
  for (const list of [all, groups]) for (const px of [18, 17, 16, 15, 14]) {
    const hit = tryAt(list, px)
    if (hit) return hit
  }
  for (let n = groups.length - 1; n > 0; n--) {
    const hit = tryAt(groups.slice(0, n), 14)
    if (hit) return hit
  }
  return null
}
