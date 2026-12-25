// Everything that is painted: the linen, the glaze with its crackle and its brushed band, the shards cut out of
// it, and the gold. No pictures are loaded; the same bowl always comes out the same.
import { BAND, FOOT, RIM, clear, dice, inside, pathOf } from './geometry'

export const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
export const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t)
const css = (c, a = 1) => `rgba(${c.map((v) => Math.round(Math.max(0, Math.min(255, v)))).join()},${a})`
const smooth = (a, b, x) => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}
const CLAY = [214, 196, 165]
const LACQUER = [72, 34, 16]

export function sheet(w, h) {
  const c = document.createElement('canvas')
  c.width = Math.max(1, Math.ceil(w))
  c.height = Math.max(1, Math.ceil(h))
  return c
}

// smooth noise between 0 and 1
function noise(seed) {
  const rnd = dice(seed)
  const g = new Float32Array(65536)
  for (let i = 0; i < 65536; i++) g[i] = rnd()
  return (x, y) => {
    const xi = Math.floor(x)
    const yi = Math.floor(y)
    let fx = x - xi
    let fy = y - yi
    fx *= fx * (3 - 2 * fx)
    fy *= fy * (3 - 2 * fy)
    const a = (yi & 255) << 8
    const b = ((yi + 1) & 255) << 8
    const p = xi & 255
    const q = (xi + 1) & 255
    return (g[a + p] * (1 - fx) + g[a + q] * fx) * (1 - fy) + (g[b + p] * (1 - fx) + g[b + q] * fx) * fy
  }
}

// ---- the linen: threads over and under each other, thicker here and there, in light from the upper left
export function linen(ctx, w, h, dpr, color) {
  const pitch = dpr > 1.5 ? 4 : 3 // one thread, in device pixels
  const count = 150
  const size = pitch * count
  const tile = sheet(size, size)
  const t = tile.getContext('2d')
  const img = t.createImageData(size, size)
  const rnd = dice('linen')
  const n = noise('linen/slubs')
  // each thread has its own tone, and thickens and thins along its length
  const warp = Array.from({ length: count }, () => 0.88 + rnd() * 0.24)
  const weft = Array.from({ length: count }, () => 0.88 + rnd() * 0.24)
  const base = rgb(color)
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const i = (x / pitch) | 0
      const j = (y / pitch) | 0
      const over = (i + j) % 2 === 0
      const across = over ? (x % pitch) / (pitch - 1) : (y % pitch) / (pitch - 1)
      const round = 1.24 - Math.abs(across - 0.34) * 0.62 // a thread is round: light on its near side
      const slub = over ? n(i * 7.3, y * 0.045) : n(x * 0.045 + 100, j * 7.3)
      const v = round * (over ? warp[i] : weft[j]) * (0.86 + slub * 0.3) * (over ? 1.05 : 0.93) * (0.96 + rnd() * 0.08)
      const o = (y * size + x) * 4
      for (let k = 0; k < 3; k++) img.data[o + k] = base[k] * v * 0.98 + 1
      img.data[o + 3] = 255
    }
  t.putImageData(img, 0, 0)
  ctx.fillStyle = ctx.createPattern(tile, 'repeat')
  ctx.fillRect(0, 0, w, h)
  // it does not lie quite flat: long, low waves from corner to corner
  const wave = (at, wide, slope, light, dark) => {
    ctx.save()
    ctx.translate(w * at, h / 2)
    ctx.rotate(slope)
    const s = wide * dpr
    const g = ctx.createLinearGradient(-s, 0, s, 0)
    g.addColorStop(0, 'rgba(0,0,0,0)')
    g.addColorStop(0.35, `rgba(255,238,212,${light})`)
    g.addColorStop(0.56, `rgba(0,0,0,${dark})`)
    g.addColorStop(1, 'rgba(0,0,0,0)')
    ctx.fillStyle = g
    ctx.fillRect(-s, -h * 2, s * 2, h * 4)
    ctx.restore()
  }
  wave(0.04, 190, 0.34, 0.028, 0.2)
  wave(0.5, 300, 0.46, 0.02, 0.14)
  wave(0.84, 150, 0.27, 0.026, 0.17)
  const far = Math.hypot(w, h)
  const light = ctx.createRadialGradient(w * 0.26, h * 0.12, 0, w * 0.26, h * 0.12, far * 0.9)
  light.addColorStop(0, 'rgba(255,232,196,0.11)')
  light.addColorStop(0.4, 'rgba(255,232,196,0.03)')
  light.addColorStop(1, 'rgba(0,0,0,0.4)')
  ctx.fillStyle = light
  ctx.fillRect(0, 0, w, h)
}

// ---- the whole bowl in one picture, before it is cut. k is device pixels to a unit.
export function glaze(k, colors, band, seed) {
  const half = Math.ceil((RIM + 6) * k)
  const size = half * 2
  const c = sheet(size, size)
  const ctx = c.getContext('2d')
  const img = ctx.createImageData(size, size)
  const d = img.data
  const n = noise(seed)
  const rnd = dice(`${seed}/crackle`)
  const base = rgb(colors.glaze)
  const deep = mix(base, [104, 114, 100], 0.5)
  const pale = mix(base, [232, 226, 208], 0.45)
  const lip = [132, 99, 68]
  const blue = rgb(colors.band)

  // crackle: the edges between irregular cells
  const cell = 37
  const cells = Math.ceil((RIM * 2 + 40) / cell) + 3
  const cx = new Float32Array(cells * cells)
  const cy = new Float32Array(cells * cells)
  for (let i = 0; i < cells * cells; i++) {
    cx[i] = ((i % cells) + 0.1 + 0.8 * rnd()) * cell - RIM - 40
    cy[i] = (Math.floor(i / cells) + 0.1 + 0.8 * rnd()) * cell - RIM - 40
  }
  const L = [-0.44, -0.58, 0.685]
  const hl = Math.hypot(L[0], L[1], L[2] + 1)
  const H = [L[0] / hl, L[1] / hl, (L[2] + 1) / hl]
  const line = Math.max(1.1, 1 / k)

  for (let py = 0; py < size; py++)
    for (let px = 0; px < size; px++) {
      const x = (px + 0.5 - half) / k
      const y = (py + 0.5 - half) / k
      const r = Math.sqrt(x * x + y * y)
      if (r > RIM + 5) continue
      const cloud = n(x * 0.011 + 40, y * 0.011 + 40)
      const grain = n(x * 0.13 + 90, y * 0.13 + 20)
      // the wall rises from the foot to the rim; the potter's fingers left low rings in it
      const wall = r < FOOT ? 0.1 * (r / FOOT) : 0.13 + 0.62 * smooth(FOOT, RIM, r)
      const tilt = wall + 0.045 * Math.sin(r * 0.17 + cloud * 3) + (grain - 0.5) * 0.03
      let nx = (-x / (r || 1)) * tilt
      let ny = (-y / (r || 1)) * tilt
      const nl = 1 / Math.sqrt(nx * nx + ny * ny + 1)
      nx *= nl
      ny *= nl
      const light = nx * L[0] + ny * L[1] + nl * L[2]
      const shine = Math.max(0, nx * H[0] + ny * H[1] + nl * H[2])

      // glaze lies thicker low down and thins towards the rim
      const thick = 0.55 * (1 - smooth(FOOT - 10, FOOT + 80, r)) + 0.3 * (cloud - 0.4) + 0.24 * Math.max(0, Math.sin(r * 0.17 + cloud * 3 + 1.2)) * 0.6
      let col = thick > 0 ? mix(base, deep, Math.min(1, thick)) : mix(base, pale, Math.min(1, -thick))
      if (r > 440) col = mix(col, pale, 0.3 * smooth(440, 492, r))

      // crackle
      const gx = x + (n(x * 0.021, y * 0.021) - 0.5) * 40
      const gy = y + (n(x * 0.021 + 70, y * 0.021) - 0.5) * 40
      const ix = Math.floor((gx + RIM + 40) / cell)
      const iy = Math.floor((gy + RIM + 40) / cell)
      let d1 = 1e9
      let d2 = 1e9
      for (let j = iy - 1; j <= iy + 1; j++)
        for (let i = ix - 1; i <= ix + 1; i++) {
          if (i < 0 || j < 0 || i >= cells || j >= cells) continue
          const q = j * cells + i
          const e = (cx[q] - gx) ** 2 + (cy[q] - gy) ** 2
          if (e < d1) {
            d2 = d1
            d1 = e
          } else if (e < d2) d2 = e
        }
      const gap = Math.sqrt(d2) - Math.sqrt(d1)
      const craze = (1 - smooth(line * 0.35, line * 1.35, gap)) * (0.05 + 0.27 * smooth(0.25, 0.8, n(x * 0.016 + 11, y * 0.016 + 66)))

      // the band, one turn of a wide brush: streaks along it, thin at its edges
      let on = 0
      if (band && r > BAND[0] - 14 && r < BAND[1] + 14) {
        const a = Math.atan2(y, x)
        const [ax, ay] = [Math.cos(a), Math.sin(a)]
        const wob = (n(ax * 3 + 20, ay * 3 + 20) - 0.5) * 9
        const hair = n(r * 0.42, ax * 2.2 + ay * 1.4 + 30)
        const fine = n(r * 1.1 + 50, ax * 5 + 60 + ay * 3)
        on = smooth(BAND[0] - 3 + wob, BAND[0] + 5 + wob + hair * 5, r) * (1 - smooth(BAND[1] - 6 + wob - hair * 7, BAND[1] + 3 + wob, r))
        on *= 0.8 + 0.2 * smooth(0.12, 0.5, hair * 0.6 + fine * 0.4)
        const ink = mix(blue, hair > 0.5 ? [30, 48, 70] : [84, 118, 142], Math.abs(hair - 0.5) * 0.62)
        col = mix(col, ink, on * 0.97)
      }
      col = mix(col, [58, 74, 66], craze * (1 - on * 0.75))
      // the rim, where the glaze ran thin and the clay shows
      if (r > 486) col = mix(col, lip, 0.85 * smooth(487 + cloud * 7, 499, r))

      const v = 0.56 + 0.62 * light + (grain - 0.5) * 0.035
      const s = 84 * shine ** 90 + 20 * shine ** 14 - 5
      const o = (py * size + px) * 4
      d[o] = col[0] * v + s
      d[o + 1] = col[1] * v + s * 0.98
      d[o + 2] = col[2] * v + s * 0.9
      d[o + 3] = 255
    }
  ctx.putImageData(img, 0, 0)
  ctx.setTransform(k, 0, 0, k, half, half)
  // the turned ring that frames the name
  ctx.lineWidth = 2.4
  ctx.strokeStyle = 'rgba(36,58,48,0.42)'
  ctx.beginPath()
  ctx.arc(0, 0, FOOT - 15, 0, 7)
  ctx.stroke()
  ctx.lineWidth = 1.6
  ctx.strokeStyle = 'rgba(244,250,238,0.5)'
  ctx.beginPath()
  ctx.arc(0.9, 1.3, FOOT - 13.4, 0, 7)
  ctx.stroke()
  return { c, ctx, half }
}

// ---- writing on the glaze. px is how many units one CSS pixel is.
const JOINED = /[\u0590-\u08ff\u0900-\u0dff\u0e00-\u109f\u1780-\u17ff\ufb1d-\ufdff\ufe70-\ufefc]/

function wrap(ctx, text, most) {
  const lines = []
  let line = ''
  for (const word of text.split(/\s+/)) {
    const next = line ? `${line} ${word}` : word
    if (ctx.measureText(next).width <= most || !line) line = next
    else {
      lines.push(line)
      line = word
    }
  }
  return [...lines, line]
}

export function writeLabels(ctx, m, g, px, fonts, small) {
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  const sizes = small ? [12.5, 11.5, 10.5] : [17, 15.5, 14, 13, 12, 11.5]

  // Is there room for these rows on this shard, clear of the foot, the band and every crack? Tries the middle first.
  const years = g.seams.filter((z) => !z.out).map((z) => z.spot)
  const room = (id, rows) => {
    const spot = g.spots[id]
    const { loops } = g.shards[id]
    const high = rows.reduce((h, r) => h + r.step, 0)
    for (const f of [0, -0.12, 0.12, -0.24, 0.24, -0.36, 0.36, -0.5, 0.5])
      for (const t of [0.5, 0.42, 0.58, 0.34, 0.66, 0.24, 0.76]) {
        const [cx, cy] = g.point(spot.r0 + (spot.r1 - spot.r0) * t, spot.mid + f * spot.half)
        let y = cy - high / 2
        const put = rows.map((r) => ({ ...r, x: cx, y: (y += r.step) - r.step / 2, a: 0 }))
        // nor under the year of a seam
        const under = years.some(([sx, sy]) => put.some((r) => Math.abs(r.x - sx) < r.w + 27 * px && Math.abs(r.y - sy) < r.step / 2 + 13 * px))
        const free = !under && put.every((r) =>
          [-1, -0.5, 0, 0.5, 1].every((e) =>
            [-1, 1].every((d) => {
              const [qx, qy] = [cx + (r.w + 5 * px) * e, r.y + (r.step * 0.42 + 3 * px) * d]
              return clear(spot, g.flip, qx, qy) && inside(loops, qx, qy)
            })
          )
        )
        if (free) return put
      }
    return null
  }
  // A narrow shard is widest between the band and the rim. There the year runs along the rim, upright in both halves.
  const along = (id, row) => {
    const spot = g.outer[id]
    if (!spot) return null
    for (const f of [0, -0.25, 0.25, -0.5, 0.5]) {
      const [x, y] = g.point((spot.r0 + spot.r1) / 2, spot.mid + f * spot.half)
      const a = Math.atan2(x, -y) + (y > 0 ? Math.PI : 0)
      const free = [-1, -0.5, 0, 0.5, 1].every((e) =>
        [-1, 1].every((d) => {
          const [ox, oy] = [(row.w + 5 * px) * e, row.step * 0.4 * d]
          return inside(g.shards[id].loops, x + ox * Math.cos(a) - oy * Math.sin(a), y + ox * Math.sin(a) + oy * Math.cos(a))
        })
      )
      if (free) return [{ ...row, x, y, a }]
    }
    return null
  }
  const measure = (font, text, step) => {
    ctx.font = font
    return { font, text, step, w: ctx.measureText(text).width / 2 }
  }
  const plain = (t) => t.replace(/[\u2066\u2069\u2060]/g, '')
  const start = (p) => (p.start || p.end || '').slice(0, 4)
  // from the fullest wording to the barest
  const wordings = [
    (p) => [p.title, p.at, plain(p.when)],
    (p) => [p.title, p.kind === 'more' ? '' : plain(p.when)],
    (p) => [p.short || '', plain(p.when)],
    (p) => ['', plain(p.when)],
  ]
  const layout = (p, wording) => {
    if (!wording) {
      const y = start(p)
      const size = (small ? 11 : 13) * px
      return y ? along(p.id, measure(`700 ${size}px ${fonts.sans}`, y, size * 1.3)) || room(p.id, [measure(`700 ${size}px ${fonts.sans}`, y, size * 1.3)]) : null
    }
    const [title, ...rest] = wording(p)
    const subs = rest.filter(Boolean)
    if (!title && !subs.length) return null
    for (const size of sizes) {
      const big = size * px
      const low = Math.max(small ? 10.5 : 11.5, size * 0.8) * px
      const bold = `700 ${big}px ${fonts.serif}`
      let last = ''
      for (const most of title ? [230, 190, 160, 130, 104, 80] : [0]) {
        ctx.font = bold
        const lines = title ? wrap(ctx, title, most * (small ? 0.62 : 1) * px) : []
        if (lines.length > 3) break
        if (title && lines.join('/') === last) continue
        last = lines.join('/')
        const rows = lines.map((t) => measure(bold, t, big * 1.24))
        for (const t of subs) rows.push(measure(`${title ? 400 : 700} ${low}px ${fonts.sans}`, t, low * 1.35))
        const put = room(p.id, rows)
        if (put) return put
      }
    }
    return null
  }
  // all the jobs are written in the same way, the fullest that fits every one of them; and so are the courses
  const list = [...m.periods, m.more].filter((p) => p && g.spots[p.id] && g.shards[p.id])
  for (const kind of ['job', 'course', 'more']) {
    const mine = list.filter((p) => p.kind === kind)
    if (!mine.length) continue
    let best = null
    for (const wording of [...wordings, null]) {
      const put = mine.map((p) => layout(p, wording))
      const count = put.filter(Boolean).length
      if (!best || count > best.count) best = { put, count }
      if (count === mine.length) break
    }
    for (const rows of best.put)
      for (const r of rows || []) {
        ctx.save()
        ctx.translate(r.x, r.y)
        ctx.rotate(r.a)
        ctx.font = r.font
        ctx.fillStyle = 'rgba(240,247,234,0.35)'
        ctx.fillText(r.text, 0.7 * px, 0.8 * px)
        ctx.fillStyle = '#1b2a23'
        ctx.fillText(r.text, 0, 0)
        ctx.restore()
      }
  }
}

// The skills run along the band: over the top half and then under the bottom half, upright in both.
export function writeBand(ctx, m, px, fonts, small, color) {
  if (!m.words.length) return
  const r = (BAND[0] + BAND[1]) / 2
  const room = Math.PI * r - 70
  const least = (small ? 11.5 : 13) * px
  const at = (size) => {
    ctx.font = `700 ${size}px ${fonts.serif}`
    const gap = size * 1.5
    const halves = [[], []]
    let used = 0
    let h = 0
    let left = 0
    for (const word of m.words) {
      const w = ctx.measureText(word).width * 1.03
      if (w > room) {
        left++
        continue
      }
      if (used + (used ? gap : 0) + w > room) {
        if (h) {
          left++
          continue
        }
        h = 1
        used = 0
      }
      used += (used ? gap : 0) + w
      halves[h].push([word, w])
    }
    return { size, gap, halves, left }
  }
  let plan = null
  for (let size = 33; size >= least; size -= 1.5) {
    plan = at(size)
    if (!plan.left) break
  }
  if (!plan || plan.left) plan = at(least)
  // one half only: share it out over both, so that the band is written all the way round
  if (!plan.halves[1].length && plan.halves[0].length > 1) {
    const all = plan.halves[0]
    const cutAt = Math.ceil(all.length / 2)
    plan.halves = [all.slice(0, cutAt), all.slice(cutAt)]
  }
  const { size } = plan
  ctx.font = `700 ${size}px ${fonts.serif}`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  const way = m.rtl ? -1 : 1
  plan.halves.forEach((words, bottom) => {
    if (!words.length) return
    const total = words.reduce((a, [, w]) => a + w, 0)
    const gap = Math.min(size * 5, (room - total) / words.length)
    let s = (-(total + gap * (words.length - 1)) / 2) * way
    // s runs from left to right along the arc; turn it into a place and a slope
    const put = (text, mid) => {
      const a = bottom ? -mid / r : mid / r
      ctx.save()
      ctx.rotate(a)
      ctx.translate(0, bottom ? r : -r)
      ctx.fillText(text, 0, size * 0.04)
      ctx.restore()
    }
    words.forEach(([word, w], i) => {
      ctx.fillStyle = color
      if (JOINED.test(word)) put(word, s + (w / 2) * way)
      else {
        let x = way > 0 ? s : s - w
        for (const ch of Array.from(word)) {
          const cw = ctx.measureText(ch).width * 1.03
          put(ch, x + cw / 2)
          x += cw
        }
      }
      s += (w + gap) * way
      if (i < words.length - 1) {
        ctx.save()
        const a = ((s - (gap / 2) * way) / r) * (bottom ? -1 : 1)
        ctx.rotate(a)
        ctx.globalAlpha = 0.7
        ctx.beginPath()
        ctx.arc(0, bottom ? r : -r, size * 0.11, 0, 7)
        ctx.fill()
        ctx.restore()
      }
    })
  })
}

// ---- one shard, cut out of the bowl, with the pale clay of its broken edges; and its shadow
export function cutShard(shard, edges, tex, k) {
  const pad = 5
  const [x0, y0, x1, y1] = shard.box
  const w = x1 - x0 + pad * 2
  const h = y1 - y0 + pad * 2
  const path = new Path2D(pathOf(shard.loops))
  const face = sheet(w * k, h * k)
  const f = face.getContext('2d')
  f.setTransform(k, 0, 0, k, (pad - x0) * k, (pad - y0) * k)
  f.save()
  f.clip(path, 'evenodd')
  f.drawImage(tex.c, -tex.half / k, -tex.half / k, (tex.half * 2) / k, (tex.half * 2) / k)
  f.lineJoin = 'round'
  const broken = new Path2D(edges.map((e) => `M${e.pts.map((p) => p.join(' ')).join('L')}`).join(''))
  const chip = shard.kind === 'chip'
  f.lineWidth = chip ? 7 : 9
  f.strokeStyle = 'rgba(48,62,54,0.42)'
  f.stroke(broken)
  f.lineWidth = chip ? 4.6 : 6.4
  f.strokeStyle = css(CLAY)
  f.stroke(broken)
  f.lineWidth = 1.6
  f.strokeStyle = 'rgba(255,250,236,0.75)'
  f.stroke(broken)
  f.restore()

  const q = k / 2 // a shadow is soft, half the detail will do
  const soft = 34
  const shade = sheet((w + soft * 2) * q, (h + soft * 2) * q)
  const s = shade.getContext('2d')
  // drawn off the sheet, so that only the shadow lands on it
  const away = shade.width + 50
  s.shadowColor = '#000'
  s.shadowBlur = 20 * q
  s.shadowOffsetX = away
  s.setTransform(q, 0, 0, q, (soft + pad - x0) * q - away, (soft + pad - y0) * q)
  s.fill(path, 'evenodd')
  return { face, shade, path, x: x0 - pad, y: y0 - pad, w, h, soft }
}

// ---- gold: a raised line of uneven width, lit on the side towards the light
export function ribbon(edge, seed) {
  const rnd = dice(`${seed}/${edge.id}`)
  // even steps along the crack
  const pts = [edge.pts[0]]
  const step = 5
  for (let i = 1; i < edge.pts.length; i++) {
    const [x0, y0] = edge.pts[i - 1]
    const [x1, y1] = edge.pts[i]
    const n = Math.max(1, Math.round(Math.hypot(x1 - x0, y1 - y0) / step))
    for (let j = 1; j <= n; j++) pts.push([x0 + ((x1 - x0) * j) / n, y0 + ((y1 - y0) * j) / n])
  }
  // the lacquer rounds off the sharpest corners
  const soft = pts.map((p, i) => (i && i < pts.length - 1 ? [(pts[i - 1][0] + p[0] * 2 + pts[i + 1][0]) / 4, (pts[i - 1][1] + p[1] * 2 + pts[i + 1][1]) / 4] : p))
  const base = edge.kind === 'chip' ? 3 : edge.kind === 'large' ? 4.9 : 4.1
  let slow = rnd()
  let aim = rnd()
  const out = []
  for (let i = 0; i < soft.length; i++) {
    if (i % 5 === 0) aim = rnd()
    slow += (aim - slow) * 0.3
    const a = soft[Math.max(0, i - 1)]
    const b = soft[Math.min(soft.length - 1, i + 1)]
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1
    out.push({ x: soft[i][0], y: soft[i][1], nx: -(b[1] - a[1]) / l, ny: (b[0] - a[0]) / l, w: base * (0.66 + slow * 0.8) + (rnd() - 0.5) * 0.5, grain: rnd() })
  }
  const mid = out[out.length >> 1]
  return { id: edge.id, edge, pts: out, mid: Boolean(edge.arc), angle: (Math.atan2(mid.x, -mid.y) + Math.PI * 2) % (Math.PI * 2) }
}

const TONES = 9
export function goldTones(colors) {
  const gold = rgb(colors.gold)
  const light = rgb(colors.goldLight)
  const dark = mix(gold, [70, 38, 8], 0.62)
  return (b) =>
    Array.from({ length: TONES }, (_, i) => {
      const t = i / (TONES - 1)
      const c = t < 0.5 ? mix(dark, gold, t * 2) : mix(gold, light, (t - 0.5) * 2)
      return css(mix(c, mix(light, [255, 250, 226], 0.4), b * 0.58))
    })
}

// p: how much of it has run, 0 to 1. b: how brightly it shines, 0 to 1.
export function drawGold(ctx, rib, p, b, tones, colors) {
  const n = rib.pts.length - 1
  const from = rib.mid ? Math.round((n / 2) * (1 - p)) : 0
  const to = rib.mid ? Math.round(n - (n / 2) * (1 - p)) : Math.round(n * p)
  if (to <= from) return
  const pts = rib.pts.slice(from, to + 1)
  const outline = (grow, dx = 0, dy = 0) => {
    ctx.beginPath()
    pts.forEach((q, i) => ctx[i ? 'lineTo' : 'moveTo'](q.x + q.nx * (q.w + grow) + dx, q.y + q.ny * (q.w + grow) + dy))
    for (let i = pts.length - 1; i >= 0; i--) ctx.lineTo(pts[i].x - pts[i].nx * (pts[i].w + grow) + dx, pts[i].y - pts[i].ny * (pts[i].w + grow) + dy)
    ctx.closePath()
  }
  outline(1, 2, 3)
  ctx.fillStyle = 'rgba(14,20,16,0.34)'
  ctx.fill()
  outline(1.2)
  ctx.fillStyle = css(LACQUER)
  ctx.fill()
  const paths = tones.map(() => null)
  const lit = (nx, ny, grain, out) => {
    const d = (nx * -0.6 + ny * -0.8) * out
    return Math.max(0, Math.min(TONES - 1, Math.round((0.52 + d * 0.42 + (grain - 0.5) * 0.2) * (TONES - 1))))
  }
  const quad = (tone, a, b2, e0, e1) => {
    const path = (paths[tone] ||= new Path2D())
    path.moveTo(a.x + a.nx * a.w * e0, a.y + a.ny * a.w * e0)
    path.lineTo(b2.x + b2.nx * b2.w * e0, b2.y + b2.ny * b2.w * e0)
    path.lineTo(b2.x + b2.nx * b2.w * e1, b2.y + b2.ny * b2.w * e1)
    path.lineTo(a.x + a.nx * a.w * e1, a.y + a.ny * a.w * e1)
    path.closePath()
  }
  for (let i = 1; i < pts.length; i++) {
    const [a, c] = [pts[i - 1], pts[i]]
    // outer flanks fall away, the crown is flat
    quad(lit(c.nx, c.ny, c.grain, 1), a, c, 1, 0.42)
    quad(lit(c.nx, c.ny, 1 - c.grain, 0.12), a, c, 0.5, -0.5)
    quad(lit(c.nx, c.ny, c.grain, -1), a, c, -0.42, -1)
  }
  paths.forEach((path, i) => {
    if (!path) return
    ctx.fillStyle = tones[i]
    ctx.fill(path)
    ctx.lineWidth = 0.5
    ctx.strokeStyle = tones[i]
    ctx.stroke(path)
  })
  // a drop where it starts and ends, which also closes the places where three lines meet
  for (const q of [pts[0], pts[pts.length - 1]]) {
    ctx.beginPath()
    ctx.arc(q.x, q.y, q.w * 1.06, 0, 7)
    ctx.fillStyle = tones[5]
    ctx.fill()
  }
  // the glow
  const halo = css(mix(rgb(colors.gold), rgb(colors.goldLight), 0.25 + b * 0.3))
  ctx.save()
  ctx.globalCompositeOperation = 'lighter'
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  ctx.strokeStyle = halo
  ctx.beginPath()
  pts.forEach((q, i) => ctx[i ? 'lineTo' : 'moveTo'](q.x, q.y))
  for (let i = 0; i < 11; i++) {
    ctx.lineWidth = 11 + i * i * 0.72
    ctx.globalAlpha = (0.021 - i * 0.0013) * (0.6 + b * 3)
    ctx.stroke()
  }
  ctx.restore()
}
