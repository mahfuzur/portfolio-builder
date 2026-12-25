// The drawing itself: the ridge line, the hatching and what each label may say, worked out for one size of screen.
//
// Everything is drawn once at full-route scale, in pixels. The camera then moves and stretches that drawing, so
// nothing here runs while the visitor walks. Shapes come from a stage's length and, for the small unevenness that
// makes a line look drawn by hand, from the letters of its title. The unevenness means nothing.
const clamp = (v, a, b) => Math.min(b, Math.max(a, v))
const lerp = (a, b, t) => a + (b - a) * t
const smooth = (t) => t * t * (3 - 2 * t)

function seeded(text) {
  let h = 2166136261
  for (const c of String(text)) h = Math.imul(h ^ c.codePointAt(0), 16777619)
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507)
    h = Math.imul(h ^ (h >>> 13), 3266489909)
    h ^= h >>> 16
    return (h >>> 0) / 4294967296
  }
}

// value noise along the line
function rough(seed) {
  const r = seeded(seed)
  const v = Array.from({ length: 256 }, () => r() * 2 - 1)
  return (x) => {
    const i = Math.floor(x)
    return lerp(v[i & 255], v[(i + 1) & 255], smooth(x - i))
  }
}

export const BUILT = { W: 1200, H: 470, header: 64, signH: 250 }
const TOP = 0.76 // how far into a stage its highest point stands

export function buildView(m, { W, H, header, signH }) {
  const phone = W < 600
  const tablet = !phone && W < 1000
  const ruler = phone ? 34 : 42
  const axis = H - ruler
  const foot = phone ? 36 : 66
  const base = axis - foot
  const behind = m.stages.some((s) => s.behind)
  const L = phone ? 22 : 46
  const R = phone ? 22 : 64

  // the signpost: full size close in, smaller in the view of the whole route
  const signW = phone ? 0 : tablet ? 440 : 540
  const leg = 60
  const skyRoom = base - header - leg - 18
  const signWide = phone ? 0 : Math.min(tablet ? 0.6 : 0.64, skyRoom / signH)
  let signClose = phone ? 0 : Math.min(1, (skyRoom + 24) / signH)
  const signLeft = 16
  let legWide = leg

  // the ground before the first climb is long enough for the signpost to stand clear of it
  const first = m.stages[0]
  let lead = 0
  let wide = (W - L - R) / m.end
  // when the whole route is low enough, the signpost simply stands above it on a longer post
  const lowest = Math.max(0.01, ...m.stages.map((s) => s.size)) * wide * 1.15 + 104 + (behind ? 50 : 0)
  if (!phone && m.stages.length && lowest + signH * signWide < base - header - 8) legWide = Math.max(leg, lowest)
  const above = legWide > leg
  if (!phone && m.ways.length > 1 && legWide === leg) {
    for (let k = 0; k < 6; k++) {
      const clear = first ? first.a + (first.b - first.a) * 0.12 : m.lead
      lead = Math.max(0, (signW - signLeft) * signWide + 14 - clear * wide)
      wide = (W - L - R - lead) / m.end
    }
  }
  // and in any case the marker at the trailhead stands clear of the first waypoint
  for (let k = 0; k < 6 && m.ways.length > 1; k++) {
    lead = Math.max(lead, (phone ? 24 : 78) - m.ways[1].u * wide)
    wide = (W - L - R - lead) / m.end
  }
  const u0 = -lead / wide
  const x0 = L + lead
  const wayU = m.ways.map((w, i) => (i ? w.u : u0 + (phone ? 0 : 30 / wide)))

  // ---- heights ----
  const longest = Math.max(0.01, ...m.stages.map((s) => s.size))
  const room = base - header - (phone ? 80 : 104) - (behind ? (phone ? 18 : 50) : 0)
  const rise = clamp(Math.min(room / longest, wide * (m.stages.length === 1 ? 0.6 : phone ? 1.7 : 1.15)), 0.5, 1e6) // pixels for each year of length
  const wobble = rough(m.name + m.ways.length)
  const shape = (s, u) => {
    const p = (u - s.a) / (s.b - s.a)
    const top = s.size * rise
    const c = s.open ? 1 : TOP
    const f = (s.wobble ||= rough(s.title + s.n))
    if (p <= c) {
      const t = p / c
      const uneven = (f(t * 5) * 0.075 + f(40 + t * 13) * 0.03) * Math.sin(Math.PI * t)
      return top * Math.max(0, 0.5 * t + 0.5 * smooth(t) + uneven)
    }
    const t = (p - c) / (1 - c)
    return top * Math.max(0, 1 - (0.45 * t + 0.55 * smooth(t)) + f(90 + t * 5) * 0.05 * Math.sin(Math.PI * t))
  }
  const last = m.route[m.route.length - 1]
  const small = phone ? 1.4 : 2.6
  const height = (u) => {
    const x = u * wide
    const bumps = wobble(x / 34) * small + wobble(80 + x / 9) * small * 0.45
    let h = 0
    for (const s of m.route) if (u >= s.a && u <= s.b) h = Math.max(h, shape(s, u))
    if (last?.open && u > last.b) h = last.size * rise
    return h + bumps
  }

  // ---- how far in the camera goes ----
  const close = clamp(W / (phone ? 2.6 : 4.6), wide * 1.7, wide * 9)
  const kyClose = clamp((room + 30 + foot * 0.6) / Math.max(20, longest * rise), 1, 1.7)

  // a signpost that stands above the route does so close in as well
  const legClose = above ? longest * rise * kyClose + 74 : leg
  if (above) signClose = Math.min(1, (base - header - legClose - 12) / signH)

  // ---- the ridge as points ----
  const from = u0 - (L + 40) / wide
  const to = m.end + (R + 60) / wide
  const N = Math.round(clamp(((to - from) * close) / 4, 500, 2000))
  const pts = []
  for (let i = 0; i <= N; i++) {
    const u = lerp(from, to, i / N)
    pts.push([u * wide, height(u)])
  }
  // the camera reads heights from the same points, so the marker always stands on the line
  const ridge = (u) => {
    const f = clamp(((u - from) / (to - from)) * N, 0, N - 0.001)
    const i = Math.floor(f)
    return lerp(pts[i][1], pts[i + 1][1], f - i)
  }
  const path = (list) => 'M' + list.map(([x, h]) => `${x.toFixed(1)} ${(-h).toFixed(1)}`).join('L')
  const DEEP = 1200
  const fill = `${path(pts)}L${(to * wide).toFixed(1)} ${DEEP}L${(from * wide).toFixed(1)} ${DEEP}Z`

  // solid where the résumé gives dates, dashed where it does not and beyond the last of it
  const isDashed = (u) => u > m.solidTo + 0.001 || m.route.some((s) => !s.known && u >= s.a && u <= s.b)
  const solid = []
  const dashed = []
  let piece = [pts[0]]
  let state = isDashed(from)
  for (let i = 1; i <= N; i++) {
    const d = isDashed(pts[i][0] / wide)
    piece.push(pts[i])
    if (d !== state || i === N) {
      ;(state ? dashed : solid).push(path(piece))
      piece = [pts[i]]
      state = d
    }
  }

  // jobs that ran beside the route: a ridge behind it
  const back = m.stages
    .filter((s) => s.behind)
    .map((s) => {
      const line = Array.from({ length: 80 }, (_, i) => {
        const u = lerp(s.a, s.b, i / 79)
        return [u * wide, shape(s, u)]
      })
      return { n: s.n, line: path(line), fill: `${path(line)}L${(s.b * wide).toFixed(1)} 0L${(s.a * wide).toFixed(1)} 0Z` }
    })

  // ---- hatching ----
  // Strokes hang from the line: long and close together where the ground falls away, short and sparse where it climbs.
  // One set is cut for the whole route and one for close in, and the camera fades from the first to the second.
  const hatch = (qx, qy, seed) => {
    const r = seeded(m.name + seed)
    const scale = wide * qx
    let d = ''
    for (let x = from * scale; x < to * scale; ) {
      const u = x / scale
      const h = ridge(u)
      const slope = (ridge(u + 7 / wide) - ridge(u - 7 / wide)) / 14
      const fall = clamp(-slope, 0, 2.2)
      const climb = clamp(slope, 0, 2.2)
      const stroke = (x1, long, lean) => {
        const len = Math.min(long, (h * qy + foot) * (0.42 + r() * 0.36))
        d += `M${(x1 / qx).toFixed(1)} ${(4 / qy - ridge(x1 / scale)).toFixed(1)}l${((-len * lean) / qx).toFixed(2)} ${(len / qy).toFixed(1)}`
      }
      const long = 7 + fall * 58 * qy + climb * 9 + r() * (6 + fall * 20)
      const lean = 0.14 + fall * 0.16
      stroke(x, long, lean)
      let gap = clamp(11 - fall * 9, 3.6, 11) + r() * 2
      if (qx > 1.2) {
        // close in there is room for the short strokes between the long ones
        gap *= 1.35
        stroke(x + gap * 0.35, long * (0.4 + r() * 0.3), lean)
        stroke(x + gap * 0.68, long * (0.25 + r() * 0.3), lean)
      }
      x += gap
    }
    return d
  }
  const coarse = hatch(1, 1, 'far')
  const fine = hatch(close / wide, kyClose, 'near')

  // ---- what may be lettered ----
  const spanOf = (s, scale) => (s.b - s.a) * scale
  // Neighbouring stages that are shorter than a year, or too narrow on this screen to name, share one label.
  const min = phone ? 50 : 78
  const names = []
  const front = m.route
  for (let i = 0; i < front.length; ) {
    const slight = (s) => spanOf(s, wide) < min || (s.known && s.size < 0.97 && m.anyDated)
    if (!slight(front[i])) {
      names.push({ from: front[i], to: front[i] })
      i++
      continue
    }
    let j = i
    while (j < front.length && slight(front[j])) j++
    const run = front.slice(i, j)
    const w = (run[run.length - 1].b - run[0].a) * wide
    const parts = clamp(Math.floor(w / (phone ? 74 : 104)), 1, Math.max(1, run.length >> 1))
    let at = 0
    for (let p = 0; p < parts; p++) {
      const next = Math.round(((p + 1) * run.length) / parts)
      names.push({ from: run[at], to: run[next - 1] })
      at = next
    }
    i = j
  }
  const peak = (a, b) => {
    let h = 0
    for (let i = 0; i <= 40; i++) h = Math.max(h, ridge(lerp(a, b, i / 40)))
    return h
  }
  const labels = names.map(({ from: f, to: t }) => {
    const w = (t.b - f.a) * wide
    const stops = m.ways.map((x, i) => [x, wayU[i]]).filter(([, u]) => u >= f.a && u <= t.b)
    // clear of the line, and of the marker when it stands below the label
    const bottom = Math.min(base - peak(f.a, t.b) - (phone ? 9 : 14), ...stops.map(([, u]) => base - ridge(u) - (phone ? 42 : 54)))
    return {
      id: `${f.n}-${t.n}`,
      s: f === t ? f : null,
      many: f === t ? '' : `Stages ${f.n}–${t.n}`,
      years: f === t ? '' : joinYears(f.when, t.when),
      room: w,
      w: f === t ? Math.min(200, Math.max(w - (phone ? 4 : 10), 30)) : 150,
      u: (f.a + t.b) / 2,
      a: f.a,
      b: t.b,
      bottom,
      bare: f === t && w < min,
    }
  }).filter((l) => !(phone && l.bare))
  // a name for each ridge behind, where there is room for one
  // (above the names in front of it: about how high those are is enough here, and the page measures them later)
  const tall = (l) => (l.bare ? 16 : l.many ? 36 : Math.ceil((l.s.title.length * 8.4) / l.w) * 20 + Math.ceil((l.s.sub.length * 7) / l.w) * 17 + 18)
  const backLabels = m.stages.filter((s) => s.behind).map((s) => ({ id: `b${s.n}`, s, w: Math.min(190, spanOf(s, wide) - 8), u: s.a + (s.b - s.a) * (s.open ? 0.8 : 0.6), bottom: base - s.size * rise - 10, bare: spanOf(s, wide) < min })).filter((l) => !l.bare)
  for (const l of backLabels) {
    l.raw = l.bottom
    for (const o of labels) if (Math.abs(o.u - l.u) * wide < (o.w + l.w) / 2) l.bottom = Math.min(l.bottom, o.bottom - tall(o) - 6)
  }

  // stages so close together that their numbers would cover each other are dots until the camera moves in
  const crowd = m.ways.map((w, i) => {
    if (w.kind !== 'stage') return 1
    const next = Math.min(...m.ways.map((x, k) => (k !== i && x.kind === 'stage' ? Math.abs(wayU[k] - wayU[i]) * wide : 999)))
    return next < (phone ? 15 : 21) ? 0.5 : 1
  })

  const nears = m.stages.map((s) => ({ id: `c${s.n}`, s, w: Math.round(Math.min(phone ? 230 : 380, Math.max(spanOf(s, close) - 20, 40))), row: s.behind ? 1 : 0 })).filter((l) => l.w > 90)

  // names beside huts, cairns and springs, close in only, and only where the neighbours leave room
  const tags = m.ways
    .map((w, i) => {
      if (['trailhead', 'stage'].includes(w.kind)) return null
      const x = wayU[i]
      const right = (i < m.ways.length - 1 ? wayU[i + 1] - x : 1) * close
      const left = (x - (i ? wayU[i - 1] : x - 1)) * close
      const low = w.kind === 'cairn' || w.kind === 'more'
      const nextLow = m.ways.findIndex((y, k) => k > i && ['cairn', 'more'].includes(y.kind))
      const free = low ? (nextLow < 0 ? 190 : (wayU[nextLow] - x) * close - 34) : Math.min(left, right) * 2 - 24
      const width = Math.min(phone ? 130 : 180, free)
      return width < 62 ? null : { i, w: Math.round(width), low }
    })
    .filter(Boolean)
  // huts can be named on the whole route too, in the ground under their years
  const underHuts = m.huts.map((h) => ({ i: h.i, w: Math.min(170, (h.b - h.a) * wide - 14), title: h.school })).filter((h) => !phone && h.w > 84)

  // ---- years ----
  const every = [1, 2, 5, 10, 20].find((k) => k * wide > (phone ? 40 : 46)) || 50
  const years = m.years.map((y) => ({ ...y, wide: y.y % every === 0 }))

  // a few trees on the open ground, for scale to the eye only
  const trees = []
  const t = seeded(m.name + 'trees')
  const count = phone ? 14 : 34
  for (let i = 0; i < count; i++) {
    const u = lerp(from, to, (i + 0.15 + t() * 0.7) / count)
    const deep = 0.22 + t() * 0.6
    if (wayU.every((x) => Math.abs(x - u) * wide > (phone ? 9 : 15)) && !underHuts.some((h) => Math.abs(m.ways[h.i].u - u) * wide < h.w / 2 + 10)) trees.push({ u, deep, size: 0.75 + t() * 0.45, far: t() > 0.5 })
  }

  return {
    W, H, header, phone, tablet, axis, base, foot, L, R, x0, u0, wide, close, kyClose, rise, room, longest, ruler,
    signW, signWide, signClose, signLeft, legClose, legWide,
    wayU, ridge, back, backHeight: (s, u) => shape(s, u), fill, solid, dashed, coarse, fine,
    labels, backLabels, crowd, nears, tags, underHuts, years, trees,
  }
}

const joinYears = (a, b) => {
  const from = a.split('–')[0]
  const to = b.split('–').pop()
  return from && to ? (from === to ? from : `${from}–${to}`) : ''
}

// Where the camera is for a marker at `pos` with the zoom at `z` (0 is the whole route, 1 is close in).
export function look(v, m, pos, z) {
  const scale = v.wide * Math.pow(v.close / v.wide, z)
  const wideX = v.x0 + pos * v.wide
  const edgeL = v.phone ? 30 : 74
  const edgeR = v.phone ? 40 : 90
  // near the middle of the screen, except where that would run off either end of the route
  const fits = (m.end - v.u0) * v.close < v.W
  const closeX = Math.max(Math.min(v.W * 0.46, edgeL + (pos - v.u0) * v.close), v.W - edgeR - (m.end - pos) * v.close)
  const x = lerp(wideX, fits ? wideX : closeX, z)
  const ky = lerp(1, v.kyClose, z)
  // close in, the ground sinks where it would reach the names at the top
  let top = 0
  if (z > 0) for (let i = 0; i <= 32; i++) top = Math.max(top, v.ridge(clamp(pos + ((i / 32) * v.W - x) / scale, v.u0, m.end)))
  const over = Math.max(0, top * ky - (v.room + 26), v.ridge(pos) * ky - (v.room - 10))
  return { scale, q: scale / v.wide, x, ox: x - pos * scale, ky, oy: over * smooth(z), z }
}

export { clamp, lerp, smooth }
