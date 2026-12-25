// Draws the sheet the river runs over: washes, hachured banks, sandbars, woods, fields, hills, and the small things
// built on the water. All of it is invented from the shape of the river and a number made from the résumé's words.
import { clamp, dice, mix, outline, waver } from './course'

const f = (v) => Math.round(v * 10) / 10
export const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
export const blend = (a, b, t) => {
  const [p, q] = [rgb(a), rgb(b)]
  return `#${p.map((v, i) => Math.round(mix(v, q[i], t)).toString(16).padStart(2, '0')).join('')}`
}
const tag = (d, attrs) => (d ? `<path d="${d}" ${attrs}/>` : '')
const poly = (pts) => `M${pts.map(([x, y]) => `${f(x)} ${f(y)}`).join('L')}Z`

// Which parts of the sheet are taken, in squares of eight pixels: 1 water, 2 words, 4 something drawn.
function plots(g) {
  const S = 8
  const w = Math.ceil(g.W / S) + 1
  const h = Math.ceil(g.H / S) + 1
  const cell = new Uint8Array(w * h)
  const fill = (x0, y0, x1, y1, v) => {
    for (let j = Math.max(0, Math.floor(y0 / S)); j <= Math.min(h - 1, Math.floor(y1 / S)); j++)
      for (let i = Math.max(0, Math.floor(x0 / S)); i <= Math.min(w - 1, Math.floor(x1 / S)); i++) cell[j * w + i] |= v
  }
  for (const r of [g.main, ...g.streams, ...g.channels])
    for (let i = 0; i < r.n; i++) fill(r.x[i] - r.h[i] * 0.8, r.y[i] - r.h[i] * 0.8, r.x[i] + r.h[i] * 0.8, r.y[i] + r.h[i] * 0.8, 1)
  // the banks themselves stay free of trees
  for (let i = 0; i < g.main.n; i += 2) {
    const e = Math.max(g.main.h[i] * 0.8, 8) + (g.narrow ? 34 : 26)
    fill(g.main.x[i] - e, g.main.y[i] - e, g.main.x[i] + e, g.main.y[i] + e, 4)
  }
  fill(g.pool.x - g.pool.r, g.pool.y - g.pool.r, g.pool.x + g.pool.r, g.pool.y + g.pool.r, 1)
  if (g.pond) fill(g.pond.x, g.pond.y, g.pond.r, g.pond.b, 1)
  for (let i = 0; i < w; i++) fill(i * S, g.shore(i * S), i * S, g.H, 1)
  for (const b of g.words) fill(b.x, b.y, b.r, b.b, 2)
  const hits = (x0, y0, x1, y1, v = 7) => {
    // whole things stay on the sheet; loose strokes may run off its edge
    if (v === 7 && (x0 < 0 || y0 < 0 || x1 > g.W || y1 > g.H)) return true
    for (let j = Math.max(0, Math.floor(y0 / S)); j <= Math.min(h - 1, Math.floor(y1 / S)); j++)
      for (let i = Math.max(0, Math.floor(x0 / S)); i <= Math.min(w - 1, Math.floor(x1 / S)); i++) if (cell[j * w + i] & v) return true
    return false
  }
  return { fill, hits }
}

// the mean of a value and its neighbours, twice over
const smooth = (list, reach) => {
  const pass = (a) => a.map((_, i) => {
    let [sum, n] = [0, 0]
    for (let j = Math.max(0, i - reach); j <= Math.min(a.length - 1, i + reach); j++, n++) sum += a[j]
    return sum / n
  })
  return pass(pass(list))
}

// Old survey sheets show a slope with short strokes, thick at the top of it and gone at its foot.
const wedge = (x, y, dx, dy, w) => `M${f(x - dy * w)} ${f(y + dx * w)}L${f(x + dy * w)} ${f(y - dx * w)}`

export function drawLand(g, c) {
  const rnd = dice(Math.floor(g.rnd() * 1e9))
  const land = plots(g)
  const n1 = waver(Math.floor(rnd() * 9000))
  const pen = blend(c.ink, c.bank, 0.42)
  const grass = blend(c.bank, c.land, 0.25)
  const out = []
  const rivers = [...g.streams, ...g.channels, g.main]

  /* washes: green along every water, laid in two coats */
  // on the inside of a sharp turn a coat may not reach past the middle of the turn, or it would fold over
  const coat = (more) =>
    rivers
      .map((r) => {
        const w = Array.from({ length: r.n }, (_, i) => Math.max(5, Math.min((r.kind === 'main' ? 1 : 0.5) * more * (0.65 + 0.7 * n1(r.s[i] / 130 + more)), 0.75 / Math.abs(r.k[i] || 1e-6) - r.h[i])))
        const low = w.map((_, i) => Math.min(...w.slice(Math.max(0, i - 9), i + 10)))
        const even = smooth(low, 10)
        // where the river parts into channels its coats run out, and theirs begin
        const parts = r.kind === 'main' && g.delta
        return outline(r, (i) => even[i] * (r.kind === 'channel' ? clamp((r.s[i] - 24) / 80, 0, 1) : parts ? clamp((r.s[r.n - 1] - r.s[i]) / 110, 0, 1) : 1), 2)
      })
      .join('')
  const k = g.narrow ? 0.45 : 1
  out.push(tag(coat(66 * k), `fill="${c.bank}" opacity=".13"`), tag(coat(34 * k), `fill="${c.bank}" opacity=".2"`))

  /* hills round the spring, in ranks of hachures */
  let hatch = ''
  const hill = (cx, cy, rx, ry, turns) => {
    for (let ring = 0; ring < turns; ring++) {
      const q = 0.34 + ring * (0.66 / turns)
      const steps = Math.round((Math.PI * 2 * Math.max(rx, ry) * q) / 6)
      for (let i = 0; i < steps; i++) {
        const a = (i / steps) * Math.PI * 2 + rnd() * 0.05
        // spurs and hollows, so that the ranks do not lie as plain rings
        const rough = 0.74 + 0.34 * n1(a * 1.9 + cx * 0.01) + 0.2 * n1(a * 4.6 + cx * 0.03 + ring * 0.5) + (rnd() - 0.5) * 0.07
        const [x, y] = [cx + Math.cos(a) * rx * q * rough, cy + Math.sin(a) * ry * q * rough]
        const l = ((rx * 0.78) / turns) * (0.6 + rnd() * 0.6)
        const [dx, dy] = [Math.cos(a), Math.sin(a) * 0.8]
        if (land.hits(x - 5, y - 5, x + 5, y + 5, 3) || land.hits(x + dx * l - 5, y + dy * l - 5, x + dx * l + 5, y + dy * l + 5, 3)) continue
        // the light comes from the upper left, so the far side is drawn heavier
        const w = 0.45 + 0.85 * clamp(0.5 + (dx + dy) * 0.5, 0, 1)
        hatch += `${wedge(x, y, dx, dy, w)}L${f(x + dx * l)} ${f(y + dy * l)}Z`
      }
    }
    land.fill(cx - rx * 0.8, cy - ry * 0.8, cx + rx * 0.8, cy + ry * 0.8, 4)
  }
  const p = g.pool
  const back = g.rtl !== g.narrow && !g.narrow ? -1 : 1
  if (g.narrow) {
    hill(p.x + 128 * (g.rtl ? -1 : 1), p.y - 44, 96, 66, 4)
    hill(p.x - 116 * (g.rtl ? -1 : 1), p.y - 34, 84, 74, 4)
  } else {
    hill(p.x + 176 * back, p.y - 112, 176, 118, 5)
    hill(p.x - 120 * back, p.y - 176, 132, 84, 4)
    if (g.W > 1100) {
      hill(p.x + 250 * back, p.y + 196, 128, 112, 4)
      hill(g.col.x - 128 * back + (back < 0 ? g.col.w : 0), g.runs[0].y0 + 190, 122, 140, 4)
    }
  }
  // the pool lies in its own small hollow
  for (let i = 0; i < 74; i++) {
    const a = (i / 74) * Math.PI * 2
    const r0 = p.r + 26 * (g.narrow ? 0.6 : 1) + rnd() * 5
    const l = (g.narrow ? 11 : 20) * (0.7 + rnd() * 0.6)
    const [dx, dy] = [-Math.cos(a), -Math.sin(a)]
    const [x, y] = [p.x - dx * (r0 + 5), p.y - dy * (r0 + 5)]
    if (Math.sin(a) > 0.72 || land.hits(x - 2, y - 2, x + 2, y + 2)) continue
    hatch += `${wedge(x, y, dx, dy, 0.8 + 0.5 * Math.cos(a - 0.8))}L${f(x + dx * l * 0.8)} ${f(y + dy * l * 0.8)}Z`
  }
  out.push(tag(hatch, `fill="${pen}" opacity=".72"`))

  /* banks: hachures where the water cuts, sand where it lets go */
  const bands = {}
  const add = (y, d) => (bands[Math.floor(y / 900)] = (bands[Math.floor(y / 900)] || '') + d)
  let sand = ''
  let dots = ''
  let ripples = ''
  for (const r of rivers) {
    const big = r.kind === 'main'
    const least = big ? 0 : 0.4
    for (const side of [1, -1]) {
      // sand first: a run of points where the bank lies on the inside of a turn
      const bars = big
        ? smooth(
            Array.from({ length: r.n }, (_, i) => (r.h[i] > (g.narrow ? 8 : 15) ? clamp((r.k[i] * side - 0.0009) * 480, 0, 1) * Math.min(g.gap - (g.narrow ? 4 : 8), 18 + r.h[i] * 0.3) * (0.8 + 0.5 * n1(r.s[i] / 60)) : 0)),
            g.narrow ? 5 : 8
          )
        : null
      const bar = (i) => (bars ? bars[i] * clamp((r.s[r.n - 1] - r.s[i] - 20) / 90, 0, 1) : 0)
      let run = []
      const close = () => {
        if (run.length > 9) {
          const shape = [...run.map(([i, w]) => [r.x[i] + side * r.nx[i] * (r.h[i] + w), r.y[i] + side * r.ny[i] * (r.h[i] + w)]), ...run.map(([i]) => [r.x[i], r.y[i]]).reverse()]
          sand += poly(shape)
          for (const [i, w] of run)
            for (let n = 0; n < w / 5.5; n++) {
              const e = r.h[i] + Math.pow(rnd(), 0.7) * (w - 1)
              dots += `M${f(r.x[i] + side * r.nx[i] * e + rnd() * 4)} ${f(r.y[i] + side * r.ny[i] * e + rnd() * 4)}h0`
            }
          const inner = run.filter(([, w]) => w > 11)
          if (inner.length > 6) ripples += `M${inner.map(([i, w]) => `${f(r.x[i] + side * r.nx[i] * (r.h[i] + w * 0.45))} ${f(r.y[i] + side * r.ny[i] * (r.h[i] + w * 0.45))}`).join('L')}`
        }
        run = []
      }
      for (let i = 0; i < r.n; i++) {
        const w = bar(i)
        if (w > 0.6) run.push([i, w])
        else close()
      }
      close()
      for (let s = 3, i = 0; s < r.s[r.n - 1]; s += (big ? 4.6 : 5.4) + rnd() * 1.6) {
        while (i < r.n - 1 && r.s[i] < s) i++
        if (bar(i) > 5) continue
        const cut = clamp(0.35 - r.k[i] * side * 150, least, 1)
        const l = (g.narrow ? 7 : big ? 13 : 8) * (0.5 + 0.9 * cut) * (0.55 + 0.9 * n1(s / 24 + side * 50))
        const [dx, dy] = [r.nx[i] * side, r.ny[i] * side]
        const [x, y] = [r.x[i] + dx * (r.h[i] + 0.5), r.y[i] + dy * (r.h[i] + 0.5)]
        if (land.hits(x + dx * (l + 2) - 1, y + dy * (l + 2) - 1, x + dx * (l + 2) + 1, y + dy * (l + 2) + 1, 2)) continue
        add(y, `${wedge(x, y, dx, dy, 0.5 + 0.5 * cut)}L${f(x + dx * l)} ${f(y + dy * l)}Z`)
      }
    }
  }
  // the coast
  let beach = ''
  const strip = []
  for (let x = -10; x <= g.W + 10; x += 6) {
    const y = g.shore(x)
    const w = 12 + 20 * n1(x / 90)
    strip.push([x, y - w])
    for (let n = 0; n < w / 7; n++) dots += `M${f(x + rnd() * 6)} ${f(y - rnd() * w)}h0`
  }
  beach = poly([...strip, [g.W + 10, g.shore(g.W) + 20], ...[...strip].reverse().map(([x]) => [x, g.shore(x) + 12])])
  out.push(tag(sand + beach, `fill="${c.sand}" stroke="${blend(c.sand, c.ink, 0.35)}" stroke-width=".7" stroke-opacity=".5"`))
  out.push(tag(ripples, `fill="none" stroke="${blend(c.sand, c.ink, 0.4)}" stroke-width=".7" stroke-dasharray="14 5 5 7" opacity=".6"`))
  out.push(tag(dots, `fill="none" stroke="${blend(c.sand, c.ink, 0.62)}" stroke-width="1.2" stroke-linecap="round" opacity=".75"`))
  for (const d of Object.values(bands)) out.push(tag(d, `fill="${pen}" opacity=".8"`))

  /* fields, woods, single trees and tufts, wherever nothing else stands */
  let plotsD = ''
  let rows = ''
  let hedge = ''
  const country = [g.runs[Math.min(1, g.runs.length - 1)].y0 + 60, g.sea.y - 60]
  const parcels = g.narrow ? 0 : Math.round((country[1] - country[0]) / 150)
  for (let i = 0; i < parcels; i++) {
    const [w, h, a] = [78 + rnd() * 120, 70 + rnd() * 100, (rnd() - 0.5) * 0.7]
    const [x, y] = [rnd() * g.W, mix(country[0], country[1], (i + rnd()) / parcels)]
    const R = (Math.abs(Math.cos(a)) * w + Math.abs(Math.sin(a)) * h) / 2 + 14
    const Q = (Math.abs(Math.sin(a)) * w + Math.abs(Math.cos(a)) * h) / 2 + 14
    if (land.hits(x - R, y - Q, x + R, y + Q)) continue
    const turn = (u, v) => [x + u * Math.cos(a) - v * Math.sin(a), y + u * Math.sin(a) + v * Math.cos(a)]
    const corners = [turn(-w / 2, -h / 2), turn(w / 2, -h / 2 + 8), turn(w / 2 - 6, h / 2), turn(-w / 2 + 5, h / 2 - 5)]
    plotsD += poly(corners)
    // two strips to a field, ploughed across each other, with a balk between them
    const half = (rnd() * 0.3 - 0.15) * w
    for (let v = -h / 2 + 11; v < h / 2 - 8; v += 6.5) {
      const [p0, p1] = [turn(-w / 2 + 8, v), turn(half - 5, v + 3)]
      rows += `M${f(p0[0])} ${f(p0[1])}L${f(p1[0])} ${f(p1[1])}`
    }
    for (let u = half + 6; u < w / 2 - 8; u += 6.5) {
      const [p0, p1] = [turn(u, -h / 2 + 13), turn(u, h / 2 - 8)]
      rows += `M${f(p0[0])} ${f(p0[1])}L${f(p1[0])} ${f(p1[1])}`
    }
    corners.forEach(([ax, ay], n) => {
      const [bx, by] = corners[(n + 1) % 4]
      const l = Math.hypot(bx - ax, by - ay)
      for (let t = 0; t < l; t += 8 + rnd() * 7) hedge += `M${f(mix(ax, bx, t / l))} ${f(mix(ay, by, t / l))}h0`
    })
    land.fill(x - R, y - Q, x + R, y + Q, 4)
  }
  out.push(tag(plotsD, `fill="${blend(c.sand, c.bank, 0.35)}" fill-opacity=".3" stroke="${pen}" stroke-width=".7" stroke-opacity=".5"`))
  out.push(tag(rows, `fill="none" stroke="${c.bank}" stroke-width="1" stroke-dasharray="3 3.500" opacity=".65"`))
  out.push(tag(hedge, `fill="none" stroke="${blend(c.bank, c.ink, 0.28)}" stroke-width="5.500" stroke-linecap="round" opacity=".7"`))

  const trees = []
  const tree = (x, y, r, fir) => {
    const pad = r + 5
    if (land.hits(x - pad, y - pad, x + pad, y + pad) || y > g.shore(x) - 40) return
    trees.push([x, y, r, fir])
  }
  const woods = Math.round((g.W * (g.sea.y - p.y)) / (g.narrow ? 150000 : 88000))
  for (let i = 0; i < woods; i++) {
    const [cx, cy] = [rnd() * g.W, mix(p.y - 100, g.sea.y - 60, (i + rnd()) / woods)]
    if (land.hits(cx, cy, cx, cy)) continue
    const high = cy < country[0] + 200
    const many = 5 + Math.floor(rnd() * rnd() * 46)
    const size = 20 + many * 2.7
    for (let n = 0; n < many; n++) {
      const a = rnd() * 6.3
      const d = Math.sqrt(rnd()) * size
      const [x, y] = [cx + Math.cos(a) * d * 1.25, cy + Math.sin(a) * d * 0.8]
      tree(x, y, 5.5 + rnd() * 5, high ? rnd() < 0.8 : rnd() < 0.12)
    }
  }
  trees.sort((a, b) => a[1] - b[1])
  let [shade, crown, line, stroke] = ['', '', '', '']
  for (const [x, y, r, fir] of trees) {
    if (fir) {
      crown += `M${f(x)} ${f(y - r * 1.7)}L${f(x + r * 0.72)} ${f(y + r * 0.5)}L${f(x - r * 0.72)} ${f(y + r * 0.5)}Z`
      line += `M${f(x)} ${f(y - r * 1.7)}L${f(x + r * 0.72)} ${f(y + r * 0.5)}H${f(x - r * 0.72)}ZM${f(x)} ${f(y + r * 0.5)}v${f(r * 0.45)}`
      stroke += `M${f(x + r * 0.08)} ${f(y - r * 0.9)}l${f(r * 0.2)} ${f(r * 0.6)}M${f(x + r * 0.2)} ${f(y - r * 0.25)}l${f(r * 0.2)} ${f(r * 0.55)}M${f(x - r * 0.05)} ${f(y - r * 0.2)}l${f(r * 0.12)} ${f(r * 0.55)}`
      continue
    }
    shade += `M${f(x - r * 0.5)} ${f(y + r * 0.8)}a${f(r * 1.1)} ${f(r * 0.4)} 0 1 0 ${f(r * 1.9)} 0a${f(r * 1.1)} ${f(r * 0.4)} 0 1 0 ${f(-r * 1.9)} 0Z`
    let d = ''
    const lobes = 7
    const a0 = rnd() * 6
    for (let i = 0; i <= lobes; i++) {
      const a = a0 + (i / lobes) * Math.PI * 2
      const q = `${f(x + Math.cos(a) * r * 0.86)} ${f(y + Math.sin(a) * r * 0.8)}`
      d += i ? `A${f(r * 0.46)} ${f(r * 0.46)} 0 0 1 ${q}` : `M${q}`
    }
    crown += `${d}Z`
    line += `${d}Z`
    stroke += `M${f(x + r * 0.2)} ${f(y - r * 0.3)}q${f(r * 0.5)} ${f(r * 0.3)} ${f(r * 0.25)} ${f(r * 0.8)}M${f(x - r * 0.1)} ${f(y + r * 0.1)}q${f(r * 0.3)} ${f(r * 0.2)} ${f(r * 0.1)} ${f(r * 0.5)}`
  }
  let tufts = ''
  const grasses = Math.round((g.W * g.sea.y) / 15000)
  for (let i = 0; i < grasses; i++) {
    const [x, y] = [rnd() * g.W, rnd() * (g.sea.y - 60)]
    if (land.hits(x - 9, y - 9, x + 9, y + 9)) continue
    tufts += `M${f(x - 4)} ${f(y - 5)}L${f(x - 1.5)} ${f(y)}M${f(x)} ${f(y - 7)}V${f(y)}M${f(x + 4)} ${f(y - 5)}L${f(x + 1.5)} ${f(y)}`
  }
  out.push(
    tag(tufts, `fill="none" stroke="${blend(c.bank, c.ink, 0.2)}" stroke-width=".9" stroke-linecap="round" opacity=".75"`),
    tag(shade, `fill="${c.ink}" opacity=".13"`),
    tag(crown, `fill="${grass}"`),
    tag(stroke, `fill="none" stroke="${pen}" stroke-width=".9" stroke-linecap="round" opacity=".7"`),
    tag(line, `fill="none" stroke="${pen}" stroke-width=".95" stroke-linejoin="round" opacity=".9"`)
  )
  return out.join('')
}

const blob = (x, y, r, squash, wob, more = 0) => {
  const pts = []
  for (let i = 0; i < 40; i++) {
    const a = (i / 40) * Math.PI * 2
    const q = r * (0.9 + 0.2 * wob(i < 20 ? i / 5 : (40 - i) / 5)) + more
    pts.push([x + Math.cos(a) * q, y + Math.sin(a) * q * squash])
  }
  return poly(pts)
}

/* ---------- the plain water, which is all there is when nothing can move ---------- */

export function drawWater(g, c) {
  const wob = waver(5)
  const small = [...g.streams, ...g.channels].map((r) => outline(r)).join('')
  const whole = outline(g.main) + blob(g.pool.x, g.pool.y, g.pool.r, 0.86, wob)
  const coast = []
  for (let x = -10; x <= g.W + 10; x += 6) coast.push([x, g.shore(x)])
  const sea = poly([...coast, [g.W + 10, g.H], [-10, g.H]])
  const pen = `fill="none" stroke="${blend(c.deep, c.ink, 0.35)}" stroke-width="2.6" stroke-linejoin="round"`
  const pale = blend(c.river, c.land, 0.42)
  let out = `<defs><linearGradient id="rj-sea" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="${f(g.sea.y)}" y2="${f(Math.min(g.H, g.sea.y + 620))}"><stop offset="0" stop-color="${c.river}"/><stop offset="1" stop-color="${c.deep}"/></linearGradient></defs>`
  out += tag(small + whole + sea, pen)
  out += tag(g.streams.map((r) => outline(r)).join(''), `fill="${pale}"`)
  out += tag(sea, 'fill="url(#rj-sea)"')
  out += tag(g.channels.map((r) => outline(r)).join('') + whole, `fill="${c.river}"`)
  if (g.pond) {
    // still water, tied to nothing
    const [x, y, rx] = [g.pond.x + g.pond.w * (g.narrow ? 0.3 : 0.36), g.pond.y + g.pond.h / 2, Math.min(g.pond.w * 0.27, 104)]
    const q = Math.min(0.42, (g.pond.h * 0.44) / rx)
    out += tag(blob(x, y, rx, q, wob, 9), `fill="${c.bank}" opacity=".3"`) + tag(blob(x, y, rx, q, wob), `fill="${c.river}" stroke="${blend(c.deep, c.ink, 0.35)}" stroke-width="1.4"`)
    out += [0.76, 0.54, 0.32].map((k) => tag(blob(x, y, rx * k, q, wob), `fill="none" stroke="${blend(c.river, c.land, 0.6)}" stroke-width=".9" opacity=".8"`)).join('')
    out += tag(reeds(x + rx * 0.82, y + rx * q * 0.6, 7, dice(3)), `fill="none" stroke="${blend(c.bank, c.ink, 0.5)}" stroke-width="1.2" stroke-linecap="round"`)
  }
  return out
}

const reeds = (x, y, n, rnd) => {
  let d = ''
  for (let i = 0; i < n; i++) {
    const [a, l] = [x + (i - n / 2) * 3.4 + rnd() * 2, 13 + rnd() * 12]
    const lean = (rnd() - 0.35) * 7
    d += `M${f(a)} ${f(y + rnd() * 4)}q${f(lean * 0.2)} ${f(-l * 0.6)} ${f(lean)} ${f(-l)}`
  }
  return d
}

/* ---------- what stands in or over the water ---------- */

// Returns the drawing and the places where the current curls behind something.
export function drawOver(g, c, letterSize) {
  const rnd = dice(91 + Math.floor(g.H))
  const pen = blend(c.ink, c.bank, 0.15)
  const wood = blend(c.sand, '#ffffff', 0.25)
  const out = []
  const eddies = []
  const { main } = g
  const at = (i) => ({ x: main.x[i], y: main.y[i], h: main.h[i], nx: main.nx[i], ny: main.ny[i] })
  const plank = (d, w = 1.1) => tag(d, `fill="${wood}" stroke="${pen}" stroke-width="${w}" stroke-linejoin="round"`)

  /* the years of a job, lettered along the water that leads to its bend */
  g.years.forEach(({ run, before, text }, n) => {
    const [y0, y1] = g.narrow ? [run.y0 + 60, Math.min(run.y1, run.y0 + 320)] : [before ? before.y1 - 40 : run.y0, run.y0 + 60]
    const size = letterSize(run.h0 * 2)
    if (!size || y1 - y0 < 200) return
    const pts = []
    for (let i = 0; i < main.n; i += 3) if (main.y[i] >= y0 && main.y[i] <= y1) pts.push([main.x[i], main.y[i]])
    if (pts.length < 4) return
    // read from left to right wherever the water leads
    if (!g.narrow && pts[0][0] > pts[pts.length - 1][0]) pts.reverse()
    out.push(
      `<path id="rj-y${n}" d="M${pts.map(([x, y]) => `${f(x)} ${f(y)}`).join('L')}" fill="none"/>` +
        `<text font-size="${size}" dy="${f(size * 0.33)}" direction="ltr" text-anchor="middle"><textPath href="#rj-y${n}" startOffset="50%">${text.replace(/[&<>]/g, '')}</textPath></text>`
    )
  })

  /* stones, thick at the first run and thinner after it */
  let [stone, lit] = ['', '']
  const rock = (x, y, r) => {
    const pts = []
    const a0 = rnd() * 6
    for (let i = 0; i < 7; i++) {
      const a = a0 + (i / 7) * Math.PI * 2
      const q = r * (0.76 + rnd() * 0.36)
      pts.push([x + Math.cos(a) * q * 1.2, y + Math.sin(a) * q * 0.86])
    }
    stone += poly(pts)
    lit += `M${f(x + r * 0.1)} ${f(y - r * 0.5)}L${f(x + r * 0.35)} ${f(y + r * 0.1)}L${f(x + r * 0.1)} ${f(y + r * 0.6)}M${f(x + r * 0.65)} ${f(y - r * 0.2)}l${f(-r * 0.1)} ${f(r * 0.5)}`
  }
  const hero = g.runs[0]
  const top = g.lineY ?? mix(g.pool.y + g.pool.r, hero.y1, 0.5)
  for (let i = 0; i < main.n; i++) {
    const m = at(i)
    const first = m.y > top - 40 && m.y < top + 130
    const upper = m.y > g.pool.y + g.pool.r && m.y < hero.y1 + 40
    if (rnd() > (first ? 0.62 : upper ? 0.13 : m.h < 16 ? 0.035 : 0.006)) continue
    const side = rnd() < 0.5 ? -1 : 1
    const r = (g.narrow ? 2.4 : 3.6) + rnd() * (first ? 5.5 : 4) * (g.narrow ? 0.6 : 1)
    const d = first && rnd() < 0.42 ? m.h * 0.45 : m.h + r * 0.3 + rnd() * 5
    const [x, y] = [m.x + m.nx * d * side, m.y + m.ny * d * side]
    if (g.words.some((b) => x + r * 1.4 + 5 > b.x && x - r * 1.4 - 5 < b.r && y + r + 3 > b.y && y - r - 3 < b.b)) continue
    rock(x, y, r)
    if (d < m.h && r > 5) eddies.push([x, y + r + 6, Math.min(15, m.h), side])
  }
  // round the pool
  for (let i = 0; i < 15; i++) {
    const a = -2.9 + (i / 14) * 5.2 + rnd() * 0.1
    if (rnd() < 0.72) rock(g.pool.x + Math.cos(a) * (g.pool.r + 3), g.pool.y + Math.sin(a) * (g.pool.r * 0.86 + 3), (g.narrow ? 4 : 5.5) + rnd() * (g.narrow ? 5 : 8))
  }

  /* a footbridge for each place of study */
  for (const b of g.bridges) {
    const { x, y, h, nx, ny } = b.p
    const l = h + (g.narrow ? 11 : 19)
    const w = g.narrow ? 7 : 10
    const pt = (u, v) => `${f(x + nx * u + ny * v)} ${f(y + ny * u - nx * v)}`
    out.push(tag(`M${pt(-l, w + 5)}L${pt(l, w + 5)}L${pt(l, -w + 5)}L${pt(-l, -w + 5)}Z`, `fill="${c.ink}" opacity=".2"`))
    out.push(plank(`M${pt(-l, w)}Q${pt(0, w + 5)} ${pt(l, w)}L${pt(l, -w)}Q${pt(0, -w + 5)} ${pt(-l, -w)}Z`))
    let boards = ''
    for (let u = -l + 5; u < l - 2; u += 5) {
      const arch = 2.5 * (1 - (u / l) ** 2)
      boards += `M${pt(u, w + arch)}L${pt(u, -w + arch)}`
    }
    out.push(tag(boards, `stroke="${pen}" stroke-width=".7" opacity=".75"`))
    out.push(tag(`M${pt(-l - 3, w + 2)}Q${pt(0, w + 8)} ${pt(l + 3, w + 2)}M${pt(-l - 3, -w)}Q${pt(0, -w + 6)} ${pt(l + 3, -w)}`, `fill="none" stroke="${pen}" stroke-width="2.200" stroke-linecap="round"`))
  }

  /* a landing stage for each employer */
  g.stages.forEach((q, n) => {
    const { x, y, h, nx } = q.p
    const s = q.side
    const bank = x + s * h * Math.max(0.9, Math.abs(nx))
    const reach = clamp(h * 1.05, g.narrow ? 9 : 16, g.narrow ? 24 : 58)
    const w = g.narrow ? 5 : 8
    const [a, b] = [bank + s * (g.narrow ? 7 : 16), bank - s * reach]
    let posts = ''
    let boards = ''
    for (let u = Math.min(a, b) + 4; u < Math.max(a, b) - 1; u += 4.5) boards += `M${f(u)} ${f(y - w)}V${f(y + w)}`
    for (const u of [b + s * 2, (bank + b) / 2]) posts += `M${f(u)} ${f(y - w - 2)}h0M${f(u)} ${f(y + w + 2)}h0`
    out.push(tag(`M${f(a)} ${f(y + 4)}H${f(b)}V${f(y + w + 5)}H${f(a)}Z`, `fill="${c.ink}" opacity=".25"`))
    out.push(plank(`M${f(a)} ${f(y - w)}H${f(b)}V${f(y + w)}H${f(a)}Z`), tag(boards, `stroke="${pen}" stroke-width=".7" opacity=".7"`))
    out.push(tag(posts, `stroke="${pen}" stroke-width="4" stroke-linecap="round"`))
    if (!g.narrow) {
      const to = s > 0 ? q.run.text.x - 7 : q.run.text.r + 7
      out.push(tag(`M${f(a + s * 4)} ${f(y)}H${f(to)}`, `stroke="${pen}" stroke-width="1.600" stroke-dasharray="1 5" stroke-linecap="round"`))
      if (h > 34) boat(b - s * 6, y + 18, 11, 0.16 * s + (n % 2 ? 0.1 : -0.1))
    }
    const size = Math.min(h * 0.42, g.narrow ? 12 : 27)
    if (size > 5) eddies.push([b + s * size * 0.4, y + w + size + 6, size, s])
  })

  function boat(x, y, r, a) {
    const pt = (u, v) => `${f(x + u * Math.cos(a) - v * Math.sin(a))} ${f(y + u * Math.sin(a) + v * Math.cos(a))}`
    out.push(
      tag(`M${pt(0, -r)}Q${pt(r * 0.62, -r * 0.1)} ${pt(r * 0.34, r)}L${pt(-r * 0.34, r)}Q${pt(-r * 0.62, -r * 0.1)} ${pt(0, -r)}Z`, `fill="${wood}" stroke="${pen}" stroke-width="1.200" stroke-linejoin="round"`),
      tag(`M${pt(-r * 0.4, -r * 0.05)}L${pt(r * 0.4, -r * 0.05)}M${pt(-r * 0.4, r * 0.45)}L${pt(r * 0.4, r * 0.45)}`, `stroke="${pen}" stroke-width="1.600"`)
    )
  }

  /* reeds: none by the quick water, more by the slow */
  let reed = ''
  for (let i = 0; i < main.n; i++) {
    const m = at(i)
    if (m.h < (g.narrow ? 9 : 24) || rnd() > 0.022) continue
    const side = rnd() < 0.5 ? -1 : 1
    const [x, y] = [m.x + side * m.nx * (m.h - 3), m.y + side * m.ny * (m.h - 3) + 4]
    if (g.stages.some((q) => Math.abs(q.p.y - y) < 44) || g.words.some((b) => x > b.x - 16 && x < b.r + 16 && y > b.y - 4 && y < b.b + 30)) continue
    reed += reeds(x, y, g.narrow ? 4 : 5 + Math.floor(rnd() * 5), rnd)
  }
  for (const r of g.channels) if (r.kind === 'channel') for (let i = Math.floor(r.n * 0.5); i < r.n - 24; i += 26 + Math.floor(rnd() * 20)) if (!g.words.some((b) => r.x[i] + r.h[i] + 18 > b.x && r.x[i] < b.x && r.y[i] > b.y && r.y[i] < b.b)) reed += reeds(r.x[i] - r.h[i], r.y[i], 5, rnd)
  out.push(
    tag(stone, `fill="${blend(c.land, c.ink, 0.17)}" stroke="${pen}" stroke-width="1.100" stroke-linejoin="round"`),
    tag(lit, `fill="none" stroke="${pen}" stroke-width=".9" stroke-linecap="round" opacity=".7"`),
    tag(reed, `fill="none" stroke="${blend(c.bank, c.ink, 0.55)}" stroke-width="1.200" stroke-linecap="round"`)
  )

  /* boats made fast inside the harbour wall */
  if (g.quay) {
    const mid = g.narrow ? g.W * 0.72 : g.quay.x + g.quay.w * 0.42
    boat(mid, g.quay.y - (g.narrow ? 22 : 30), g.narrow ? 11 : 15, 1.45)
    boat(mid + (g.narrow ? 50 : 82), g.quay.y - (g.narrow ? 24 : 34), g.narrow ? 11 : 15, 1.68)
  } else boat(g.W * (g.rtl ? 0.36 : 0.64), g.sea.y + 236, g.narrow ? 13 : 18, 1.3)
  return { over: out.join(''), eddies }
}

/* ---------- the whole river in small ---------- */

export function drawSmall(g) {
  const coast = []
  for (let x = 0; x <= g.W; x += 20) coast.push([x, g.shore(x)])
  return `${outline(g.main, 9, 6)}${[...g.streams, ...g.channels].map((r) => outline(r, 6, 6)).join('')}${poly([...coast, [g.W, g.H], [0, g.H]])}`
}
