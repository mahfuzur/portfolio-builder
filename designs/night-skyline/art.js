// The shapes of the town, in units. The ground is y = 0, up is negative, the river starts at QUAY.
// No drawing copies a real building. What a height or a width stands for is in the README.
import { seed, wide } from './model'

export const QUAY = 22
export const RIVER = 112
export const SKY = 420

const r1 = (n) => Math.round(n * 10) / 10
const box = (x, y, w, h) => `M${r1(x)} ${r1(y)}h${r1(w)}v${r1(h)}h${r1(-w)}z`
// every outline runs clockwise, so shapes that overlap never cut holes in each other
const poly = (...p) => {
  const turn = p.reduce((n, [x, y], i) => n + x * p[(i + 1) % p.length][1] - p[(i + 1) % p.length][0] * y, 0)
  return `M${(turn < 0 ? [...p].reverse() : p).map(([x, y]) => `${r1(x)} ${r1(y)}`).join('L')}z`
}
const arch = (x, y, w, h) => `M${r1(x)} ${r1(y + h)}v${r1(-(h - w / 2))}a${r1(w / 2)} ${r1(w / 2)} 0 0 1 ${r1(w)} 0v${r1(h - w / 2)}z`
// the same arch the other way round is an opening
const opening = (x, y, w, h) => `M${r1(x + w)} ${r1(y + h)}v${r1(-(h - w / 2))}a${r1(w / 2)} ${r1(w / 2)} 0 0 0 ${r1(-w)} 0v${r1(h - w / 2)}z`
const disc = (x, y, r) => `M${r1(x - r)} ${r1(y)}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0z`
const pane = (p) => (p.shape === 'arch' ? arch(p.x, p.y, p.w, p.h) : p.shape === 'disc' ? disc(p.x + p.w / 2, p.y + p.h / 2, p.w / 2) : box(p.x, p.y, p.w, p.h))

// a row of equal windows between x0 and x1
function row(x0, x1, y, h, w, gap, more) {
  const n = Math.max(1, Math.floor((x1 - x0 + gap) / (w + gap)))
  const step = n > 1 ? (x1 - x0 - w) / (n - 1) : 0
  return Array.from({ length: n }, (_, i) => ({ x: n > 1 ? x0 + i * step : (x0 + x1 - w) / 2, y, w, h, ...more }))
}

// Room for the sign: the longest word, or half of a long name, whichever is wider
function room(title, least, most) {
  const words = title.split(/\s+/)
  const longest = Math.max(...words.map(wide))
  const all = wide(title)
  const need = all <= 13 ? all : Math.max(longest, all / 2 + 2)
  return Math.round(Math.min(most, Math.max(least, need * 10.6 + 34)))
}

function crane(x, y) {
  const top = y - 92
  return [
    `M${x - 3} ${y}V${top}M${x + 3} ${y}V${top}`,
    Array.from({ length: 8 }, (_, i) => `M${x - 3} ${y - i * 11}L${x + 3} ${y - (i + 1) * 11}`).join(''),
    `M${x} ${top - 16}L${x - 3} ${top}H${x + 3}zM${x + 30} ${top}H${x - 84}M${x + 30} ${top + 5}H${x - 84}`,
    `M${x} ${top - 16}L${x + 28} ${top}M${x} ${top - 16}L${x - 62} ${top}M${x - 58} ${top + 5}V${top + 26}`,
    box(x + 18, top + 3, 12, 11),
  ].join('')
}

const TOWERS = ['tank', 'step', 'slope', 'fin', 'arch', 'terrace', 'flat']
function tower(b, n, F, i, shift) {
  const count = b.lines.length
  const style = TOWERS[(i + shift) % TOWERS.length]
  const inset = count >= 3 && (style === 'step' || style === 'terrace') ? Math.max(1, Math.round(count / 4)) : 0
  const by = inset ? 24 : 0
  const w = room(b.title, 128, 226) + by * (style === 'terrace' ? 2 : 1)
  const H = count * F
  const low = (count - inset) * F
  const x0 = by
  const x1 = style === 'terrace' ? w - by : w
  let body = box(0, -low, w, low)
  if (inset) body += box(x0, -H, x1 - x0, H - low) + box(-2, -low - 3, w + 4, 4)
  let roof = H
  const profile = [[0, 0], [0, low], ...(inset ? [[x0, low], [x0, H]] : [])]
  if (style === 'slope') {
    body += poly([0, -H], [0, -H - 26], [w + 3, -H - 6], [w + 3, -H])
    roof = H + 22
    profile.push([0, H + 26], [w, H + 6])
  } else if (style === 'arch') {
    body += `M0 ${-H}Q${w / 2} ${-H - 44} ${w} ${-H}z`
    roof = H + 20
    profile.push([w * 0.25, H + 16], [w * 0.75, H + 16], [w, H])
  } else if (style === 'fin') {
    body += box(w - 15, -H - 48, 15, 48) + box(-2, -H - 4, w, 4)
    roof = H + 4
    profile.push([w - 15, H], [w - 15, H + 48], [w, H + 48])
  } else if (style === 'tank') {
    body += box(-2, -H - 4, w + 4, 4) + box(12, -H - 42, 26, 24) + poly([10, -H - 42], [25, -H - 52], [40, -H - 42]) + box(14, -H - 18, 2.5, 18) + box(33, -H - 18, 2.5, 18)
    roof = H + 4
    profile.push([12, H], [12, H + 48], [38, H + 48], [38, H], [w, H])
  } else {
    body += box(x0 - 2, -H - 4, x1 - x0 + 4, 4) + box(x1 - 34, -H - 16, 22, 14)
    roof = H + 4
    profile.push([x1, H])
  }
  if (inset && x1 < w) profile.push([x1, low], [w, low])
  profile.push([w, 0])

  const floors = b.lines.map((_, f) => {
    const [a, z] = f >= count - inset ? [x0, x1] : [0, w]
    if (count === 1) {
      // a single storey: one large window and a door
      const ww = Math.min(58, w * 0.42)
      return [{ x: 18, y: -F * 0.74, w: ww, h: F * 0.46, big: true }]
    }
    if (f === 0) return row(a + 13, z - 13, -F * 0.78, F * 0.56, 19, 8, { shape: F > 34 ? 'arch' : 'box' })
    const rows = F >= 40 ? 2 : 1
    const pitch = F / rows
    const wide = style === 'slope' || style === 'flat'
    return Array.from({ length: rows }, (_, r) => row(a + 12, z - (style === 'fin' ? 24 : 12), -(f * F + (r + 1) * pitch) + pitch * 0.24, pitch * 0.54, wide ? 17 : 10, wide ? 7 : 11)).flat()
  })
  const marks = count === 1 ? box(w - 38, -F * 0.66, 18, F * 0.66) : ''
  return { w, H, F, body, doors: marks, floors, roof, sign: [x0, x1], lines: b.going ? crane(x1 - 12, -roof + (style === 'slope' ? 14 : 0)) : '', top: roof + (b.going ? 112 : 0), profile }
}

const LOW = ['bridge', 'clock', 'hall', 'works', 'glass', 'pavilion']
export const SHAPES = LOW
function project(b, F, i, shapes) {
  const count = b.lines.length
  const want = shapes?.[b.title]
  const style = LOW.includes(want) ? want : LOW[i % LOW.length]
  const H = count * F
  let w = room(b.title, 118, 210)
  let roof = H
  let body = ''
  let holes = ''
  let hands = ''
  let base = 0
  let profile
  let extra = []
  if (style === 'bridge') {
    // a covered gallery on arches: the horizon shows through under it
    w = Math.max(w, 204)
    base = 40
    const n = Math.round(w / 66)
    const span = w / n
    body = box(-16, -base - H, w + 32, H + base)
    for (let k = 0; k < n; k++) holes += opening(k * span + 6, -34, span - 12, 34)
    body += poly([-22, -base - H], [-8, -base - H - 13], [w + 8, -base - H - 13], [w + 22, -base - H])
    roof = base + H + 13
    profile = [[-16, 0], [-16, base + H], [0, roof], [w, roof], [w + 16, base + H], [w + 16, 0]]
  } else if (style === 'clock') {
    w = Math.max(118, w)
    const c = w / 2
    const side = Math.min(H, F * Math.max(1, count - 1))
    body = box(0, -side, w, side) + box(c - 27, -H - 48, 54, H + 48) + box(c - 32, -H - 52, 64, 6) + poly([c - 24, -H - 52], [c - 9, -H - 68], [c + 9, -H - 68], [c + 24, -H - 52])
    roof = H + 68
    extra = [{ x: c - 15, y: -H - 40, w: 30, h: 30, shape: 'disc' }]
    hands = `M${c} ${-H - 25}V${-H - 36}M${c} ${-H - 25}H${c + 7}`
    profile = [[0, 0], [0, side], [c - 27, side], [c - 27, H + 52], [c, roof], [c + 27, H + 52], [c + 27, side], [w, side], [w, 0]]
  } else if (style === 'hall') {
    body = box(0, -H - 6, w, H + 6) + `M-6 ${-H - 6}Q${w / 2} ${-H - 62} ${w + 6} ${-H - 6}z` + box(w / 2 - 12, -H - 42, 24, 14)
    roof = H + 40
    profile = [[0, 0], [0, H + 6], [w * 0.25, H + 27], [w * 0.75, H + 27], [w, H + 6], [w, 0]]
  } else if (style === 'works') {
    const teeth = Math.max(3, Math.round(w / 46))
    const t = w / teeth
    body = box(0, -H - 4, w, H + 4) + box(w - 26, -H - 62, 11, 62)
    profile = [[0, 0]]
    for (let k = 0; k < teeth; k++) {
      body += poly([k * t, -H - 3], [k * t, -H - 26], [(k + 1) * t, -H - 3])
      profile.push([k * t, H], [k * t, H + 26])
    }
    profile.push([w, H], [w, 0])
    roof = H + 26
  } else if (style === 'glass') {
    body = box(0, -H, w, H) + poly([-5, -H], [w * 0.2, -H - 30], [w * 0.8, -H - 30], [w + 5, -H]) + box(w * 0.3, -H - 38, w * 0.4, 8)
    roof = H + 38
    profile = [[0, 0], [0, H], [w * 0.2, H + 30], [w * 0.8, H + 30], [w, H], [w, 0]]
  } else {
    body = box(6, -H, w - 12, H) + box(-8, -H - 8, w + 16, 8) + box(w / 2 - 22, -H - 24, 44, 16) + box(w / 2 - 28, -H - 28, 56, 5)
    roof = H + 28
    profile = [[6, 0], [6, H], [-8, H + 8], [w / 2 - 24, H + 8], [w / 2 - 24, H + 28], [w / 2 + 24, H + 28], [w / 2 + 24, H + 8], [w + 8, H + 8], [w - 6, 0]]
  }
  const floors = b.lines.map((_, f) => {
    const y = -(base + f * F) - F * 0.76
    const h = F * 0.54
    if (style === 'clock') {
      const inTower = f > 0 && f === count - 1
      const own = inTower ? row(w / 2 - 17, w / 2 + 17, y, h, 9, 5) : row(11, w - 11, y, h, 11, 11)
      return f === count - 1 ? [...own, ...extra] : own
    }
    if (style === 'glass') return row(9, w - 9, y - 2, F * 0.68, 13, 3)
    if (style === 'hall') return row(13, w - 13, y, h, 13, 12, { shape: 'arch' })
    if (style === 'bridge') return row(-4, w + 4, y, h, 12, 10)
    if (style === 'works') return row(12, w - 12, y, h, 22, 8)
    return row(17, w - 17, y, h, 15, 10)
  })
  return { w, H: base + H, F, base, body, holes, floors, roof, sign: [0, w], lines: b.going ? crane(w - 14, -(style === 'clock' ? H : roof)) : '', hands, top: roof + (b.going ? 104 : 0), profile }
}

function boathouse(b, F) {
  const w = room(b.title, 118, 200)
  const H = b.lines.length * F + 8
  return {
    w, H, F, base: 0,
    body: box(0, -H, w, H) + poly([-9, -H + 2], [w / 2, -H - 34], [w + 9, -H + 2]) + box(w / 2 - 1, -H - 50, 2, 18) + box(-14, -3, w + 28, 5) + box(-9, 0, 4, 30) + box(w + 5, 0, 4, 30),
    floors: b.lines.map((_, f) => (f ? row(16, w - 16, -(f * F) - F * 0.76, F * 0.54, 12, 10) : [{ x: 16, y: -F * 0.8, w: w * 0.36, h: F * 0.56, big: true }, { x: w * 0.62, y: -F * 0.8, w: 14, h: F * 0.56 }])),
    roof: H + 34, top: H + 50, sign: [0, w], lines: '',
    profile: [[0, 0], [0, H], [w / 2, H + 34], [w, H], [w, 0]],
  }
}

// The old quarter: each school is a small cluster of gables, the first of them around a dome
function school(b, F, i) {
  const w = Math.max(room(b.title, 200, 250), 200)
  const n = b.lines.length
  const H = n * F
  const c = w / 2
  let body = box(0, -H, w, H)
  let profile
  let roof
  const gable = (x, ww, up, rise) => poly([x - 4, -up], [x + ww / 2, -up - rise], [x + ww + 4, -up]) + box(x, -up, ww, up)
  if (i % 3 === 0) {
    body += gable(0, 52, H + 6, 34) + gable(w - 52, 52, H + 6, 34) + box(c - 40, -H - 14, 80, 14) + `M${c - 36} ${-H - 14}a36 36 0 0 1 72 0z` + box(c - 6, -H - 60, 12, 12) + box(c - 1, -H - 72, 2, 14)
    roof = H + 60
    profile = [[0, 0], [0, H + 6], [26, H + 40], [52, H + 6], [c - 40, H + 6], [c - 30, H + 34], [c, H + 60], [c + 30, H + 34], [c + 40, H + 6], [w - 52, H + 6], [w - 26, H + 40], [w, H + 6], [w, 0]]
  } else if (i % 3 === 1) {
    const g = w / 3
    body += gable(0, g, H, 40) + gable(g, g, H + 16, 48) + gable(2 * g, g, H + 4, 38) + box(g - 9, -H - 44, 8, 40) + box(w - 16, -H - 40, 8, 38)
    roof = H + 64
    profile = [[0, 0], [0, H], [g / 2, H + 40], [g, H], [g * 1.5, H + 64], [g * 2, H + 4], [g * 2.5, H + 42], [w, H], [w, 0]]
  } else {
    body += poly([-6, -H], [20, -H - 34], [w - 60, -H - 34], [w - 40, -H]) + box(w - 46, -H - 34, 40, H + 34) + poly([w - 52, -H - 34], [w - 26, -H - 82], [w, -H - 34]) + box(40, -H - 48, 9, 20)
    roof = H + 82
    profile = [[0, 0], [0, H], [20, H + 34], [w - 60, H + 34], [w - 46, H + 34], [w - 26, H + 82], [w - 6, H + 34], [w - 6, 0]]
  }
  return { w, H, F, base: 0, body, floors: b.lines.map((_, f) => row(13, w - 13, -(f * F) - F * 0.76, F * 0.56, 12, 13, { shape: 'arch' })), roof, top: roof + 10, sign: [0, w], lines: '', profile }
}

function house() {
  const w = 104
  return {
    w, H: 46, F: 46, base: 0,
    body: box(0, -46, w, 60) + poly([-9, -44], [18, -88], [w - 18, -88], [w + 9, -44]) + box(w - 34, -104, 13, 30) + box(w - 36, -106, 17, 4),
    floors: [[{ x: 25, y: -36, w: 30, h: 26, big: true }]],
    roof: 104, top: 106, sign: [0, w], lines: '',
    profile: [[0, 0], [0, 44], [18, 88], [w - 18, 88], [w, 44], [w, 0]],
  }
}

function lighthouse(b) {
  const w = 128
  const c = w / 2
  const n = b.lines.length
  const F = Math.max(18, Math.min(34, 150 / n))
  const base = 14 + Math.max(0, 104 - n * F) // a short list of addresses still gets a proper tower
  const H = base + n * F + 8
  return {
    w, H, F, base,
    body: poly([c - 27, 0], [c - 16, -H], [c + 16, -H], [c + 27, 0]) + box(c - 24, -H - 5, 48, 5) + box(c - 11, -H - 30, 22, 26) + poly([c - 16, -H - 29], [c, -H - 45], [c + 16, -H - 29]) + box(c - 1, -H - 54, 2, 12) + `M-14 8Q0 -14 ${c - 30} -12H${c + 30}Q${w} -12 ${w + 16} 8z`,
    floors: b.lines.map((_, f) => [{ x: c - 5, y: -base - f * F - F * 0.8, w: 10, h: Math.min(17, F * 0.6), shape: 'arch' }, ...(f === n - 1 ? [{ x: c - 8, y: -H - 26, w: 16, h: 18 }] : [])]),
    beam: [c, -H - 17],
    roof: H + 50, top: H + 54, sign: [-10, w + 10], lines: '',
    profile: [[c - 27, 0], [c - 16, H], [c - 11, H + 30], [c, H + 45], [c + 11, H + 30], [c + 16, H], [c + 27, 0]],
  }
}

// Window bars, drawn over the glass in the colour of the wall
const bars = (p) => (p.big ? `M${r1(p.x + p.w / 2)} ${r1(p.y)}v${r1(p.h)}M${r1(p.x)} ${r1(p.y + p.h * 0.42)}h${r1(p.w)}` : '')

// What one window throws on the water: a short wide dash, further down for a higher window, knocked sideways by the swell
function glint(p, k, scale) {
  const up = -(p.y + p.h / 2)
  const y = QUAY + 5 + up * scale
  const push = ((seed(`${k}:${Math.round(p.x)}:${Math.round(up)}`) % 100) / 100 - 0.5) * 9
  const w = p.w * 1.25
  return box(p.x + p.w / 2 - w / 2 + push, y, w, Math.max(3, p.h * scale * 1.15))
}

export function build(buildings, settings) {
  const most = Math.max(1, ...buildings.filter((b) => b.kind === 'tower').map((b) => b.lines.length))
  const F = Math.max(17.5, Math.min(most === 1 ? 90 : 60, 212 / most))
  const lowF = Math.max(20, Math.min(34, F * 0.62))
  const shift = seed(buildings.map((b) => b.title).join()) % TOWERS.length
  const nth = {}
  return buildings.map((b) => {
    const i = (nth[b.kind] = (nth[b.kind] ?? -1) + 1)
    const a =
      b.kind === 'tower' ? tower(b, most, F, i, shift)
      : b.kind === 'project' ? project(b, lowF, i, settings?.shapes)
      : b.kind === 'side' ? boathouse(b, lowF)
      : b.kind === 'school' ? school(b, Math.max(lowF, 30), i)
      : b.kind === 'light' ? lighthouse(b)
      : house()
    const scale = Math.min(0.42, (RIVER - 24) / Math.max(210, a.H + 20))
    // one drawing for each colour on each floor
    const lights = a.floors.flatMap((panes, f) => {
      const own = b.kind === 'house' ? ['home'] : b.lines[f].families.length ? b.lines[f].families : ['plain']
      // fewer windows than colours: every window is split into strips, one for each colour
      const all = panes.length < own.length ? panes.flatMap((p) => own.map((_, k) => ({ ...p, shape: '', x: p.x + (p.w / own.length) * k, w: p.w / own.length }))) : panes
      return own.map((family, k) => {
        const mine = all.filter((_, n) => n % own.length === k)
        return { f, family, glass: mine.map(pane).join(''), glint: mine.map((p) => glint(p, b.id, scale)).join('') }
      })
    })
    return {
      ...a,
      base: a.base || 0,
      panes: a.floors.flat().map(pane).join(''),
      bars: a.floors.flat().map(bars).join(''),
      lights,
      shade: a.H * scale + 14,
    }
  })
}
