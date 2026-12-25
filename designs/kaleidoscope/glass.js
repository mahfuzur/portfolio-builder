// The glass: which pieces a name is made of, and where every piece lies when the collar stands at a given turn.
// Nothing here is random and nothing needs a browser, so the drawing in a scripts-off page, the letters under the
// view and the moving picture all come out the same.

const TAU = Math.PI * 2
const clamp = (v, a, b) => Math.min(b, Math.max(a, v))
const mix = (a, b, t) => a + (b - a) * t
const smooth = (t) => {
  const x = clamp(t, 0, 1)
  return x * x * (3 - 2 * x)
}
const frac = (v) => v - Math.floor(v)

// ---- the seven shapes, about one unit in radius. `reach` is how far the furthest point lies from the middle
export const SHAPES = [
  { d: 'M1 0A1 1 0 1 1 -1 0A1 1 0 1 1 1 0Z', reach: 1 }, // disc
  { d: 'M-1.75 0L-.25 -.24L1.75 0L.25 .24Z', reach: 1.75 }, // sliver
  { d: 'M1.12 0L-.56 -.97L-.56 .97Z', reach: 1.12 }, // triangle
  { d: 'M-1.3 0L.2 -.76L1 0L.2 .76Z', reach: 1.3 }, // kite
  { d: 'M1 0L.5 -.866L-.5 -.866L-1 0L-.5 .866L.5 .866Z', reach: 1 }, // hexagon
  { d: 'M-1.05 -.3L.3 -.92L1.12 .12L-.34 .84Z', reach: 1.13 }, // shard
  { d: 'M-1.36 0Q0 -1.1 1.36 0Q0 1.1 -1.36 0Z', reach: 1.36 }, // petal
]
const SIZES = [0.088, 0.108, 0.128, 0.148, 0.168]

// ---- colour, mixed in OKLab so that a blend of two glasses never goes through mud
const lin = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)
const gam = (c) => (c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055)

export function lab(hex) {
  const h = hex.length === 4 ? hex.replace(/[0-9a-f]/gi, '$&$&') : hex
  const [r, g, b] = [1, 3, 5].map((i) => lin(parseInt(h.slice(i, i + 2), 16) / 255))
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b)
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b)
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b)
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ]
}
export function css([L, A, B], alpha = 1) {
  const l = (L + 0.3963377774 * A + 0.2158037573 * B) ** 3
  const m = (L - 0.1055613458 * A - 0.0638541728 * B) ** 3
  const s = (L - 0.0894841775 * A - 1.291485548 * B) ** 3
  const rgb = [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ].map((c) => Math.round(255 * clamp(gam(clamp(c, 0, 1)), 0, 1)))
  return alpha >= 1 ? `rgb(${rgb.join(',')})` : `rgba(${rgb.join(',')},${alpha.toFixed(3)})`
}
// turn the hue by some degrees, add lightness, multiply the strength of the colour
export function tint([L, A, B], deg = 0, light = 0, strength = 1) {
  const a = (deg * Math.PI) / 180
  return [clamp(L + light, 0, 1), (A * Math.cos(a) - B * Math.sin(a)) * strength, (A * Math.sin(a) + B * Math.cos(a)) * strength]
}
// by hue, the short way round, so a red on its way to blue passes violet and not grey
function blend(a, b, t) {
  if (t <= 0 || a === b) return a
  if (t >= 1) return b
  const c = mix(Math.hypot(a[1], a[2]), Math.hypot(b[1], b[2]), t)
  const h = Math.atan2(a[2], a[1])
  let d = Math.atan2(b[2], b[1]) - h
  if (d > Math.PI) d -= TAU
  if (d < -Math.PI) d += TAU
  return [mix(a[0], b[0], t), c * Math.cos(h + d * t), c * Math.sin(h + d * t)]
}

// ---- what each section does to the pattern: how many mirrors, how much glass, and what becomes of the three colours
const RUBY = 0
const SAPPHIRE = 1
const AMBER = 2
export const LOOKS = {
  about: {
    mirrors: 6, share: 1, chips: 1, size: 1.05, open: 0,
    cast: [[RUBY, 0, 0.02, 1.1], [RUBY, 24, 0.1, 1.1], [AMBER]],
    chip: [[AMBER, 0, 0.1], [SAPPHIRE, 0, 0.04, 1.1], [RUBY, -20, -0.06]],
    pane: [[RUBY, 8, 0, 1.1], [AMBER, -18, -0.06], [RUBY, -8, -0.14]],
    ground: [[RUBY, 10, -0.08, 0.95], [RUBY, -12, -0.36, 0.6]],
  },
  experience: {
    mirrors: 8, share: 1, chips: 1, size: 0.84, open: 0,
    cast: [[SAPPHIRE, -38, 0.18], [SAPPHIRE, 0, 0.03], [AMBER]],
    chip: [[RUBY, 0, 0.05], [AMBER, 0, 0.08], [SAPPHIRE, -30, 0.3, 0.6]],
    pane: [[SAPPHIRE, 0, 0.02], [SAPPHIRE, -34, 0.06], [SAPPHIRE, 20, -0.12]],
    ground: [[SAPPHIRE, -10, -0.1, 0.8], [SAPPHIRE, 10, -0.3, 0.55]],
  },
  projects: {
    mirrors: 12, share: 1, chips: 2, size: 0.64, open: 0,
    cast: [[RUBY, 0, 0.04, 1.1], [SAPPHIRE, 0, 0.06], [AMBER]],
    chip: [[AMBER, 0, 0.08], [RUBY, 0, 0.12], [SAPPHIRE, -25, 0.28, 0.7]],
    pane: [[SAPPHIRE, 0, 0], [RUBY, 0, -0.04], [SAPPHIRE, 26, -0.1]],
    ground: [[SAPPHIRE, 25, -0.12, 0.8], [RUBY, -40, -0.34, 0.6]],
  },
  skills: {
    mirrors: 10, share: 1, chips: 1, size: 0.72, open: 0,
    cast: [[RUBY, -48, 0.06], [SAPPHIRE, -72, 0.2, 0.75], [AMBER, 18, 0.02, 0.9]],
    chip: [[SAPPHIRE, -80, 0.32, 0.5], [AMBER, 0, 0.08], [RUBY, -30, 0.14]],
    pane: [[SAPPHIRE, -78, 0.06, 0.6], [RUBY, -62, -0.08], [SAPPHIRE, -66, -0.06, 0.6]],
    ground: [[SAPPHIRE, -78, -0.06, 0.5], [RUBY, -70, -0.34, 0.6]],
  },
  education: {
    mirrors: 4, share: 0.55, chips: 0, size: 1.3, open: 0.35,
    cast: [[SAPPHIRE, -10, 0.22, 0.7], [SAPPHIRE, 0, 0.04], [AMBER, 0, 0.04, 0.9]],
    chip: [[SAPPHIRE], [SAPPHIRE], [AMBER]],
    pane: [[SAPPHIRE, 0, 0.1, 0.8], [SAPPHIRE, 0, 0], [SAPPHIRE, -20, 0.05, 0.8]],
    ground: [[SAPPHIRE, -10, 0.05, 0.75], [SAPPHIRE, 0, -0.27, 0.6]],
  },
  contact: {
    mirrors: 3, share: 0.42, chips: 0, size: 1.5, open: 1,
    cast: [[RUBY, 6, 0.06, 1.1], [AMBER, 14, 0.13, 0.5], [AMBER, -20, -0.03, 1.1]],
    chip: [[AMBER], [AMBER], [RUBY]],
    pane: [[AMBER, 0, 0.1, 0.6], [RUBY, 14, 0.16, 0.8], [AMBER, -20, 0]],
    ground: [[AMBER, 8, 0.12, 0.5], [AMBER, -24, -0.1, 0.95]],
  },
}
export const GLASS = ['#c2324b', '#2757c9', '#f0a830']

// ---- a name becomes pieces
// Letters and digits each give one piece; marks that belong to a letter stay with it. A short name is gone through again
// until there are nine pieces, and a name longer than forty letters stops there.
export function lettersOf(name) {
  const out = []
  let gap = false // a new word begins
  for (const ch of String(name).normalize('NFC')) {
    if (/\p{M}/u.test(ch) && out.length) out[out.length - 1].text += ch
    else if (/[\p{L}\p{N}]/u.test(ch)) {
      out.push({ text: ch, code: ch.codePointAt(0), gap })
      gap = false
    } else gap = true
  }
  if (!out.length) for (const ch of String(name)) if (ch.trim()) out.push({ text: ch, code: ch.codePointAt(0) })
  return out.slice(0, 40)
}
// what a character always gives, whoever's name it is in
export const cut = (code) => ({ shape: code % 7, size: SIZES[code % 5], hue: (((code * 7) % 11) - 5) * 3.1, colour: code % 3 })

const DRIFT = [2, -3, 3, -1, 2, -3, 1, -2] // whole wedges crossed in one full turn of the collar, so a full turn ends where it began
const SPIN = [1, -2, 2, -1, 2, -1, 1, -2]
export function piecesOf(name) {
  const letters = lettersOf(name)
  const count = Math.max(9, letters.length)
  const fill = clamp(Math.sqrt(13 / count), 0.62, 1.15)
  const pieces = []
  for (let i = 0; i < count; i++) {
    const { text, code } = letters[i % letters.length]
    const c = cut(code)
    pieces.push({
      text,
      ...c,
      size: c.size * fill,
      r: 0.55 + 0.41 * frac(0.31 + i * 0.618034),
      at: frac(i * 0.754878 + (code % 17) / 34),
      drift: DRIFT[(i * 3 + code) % 8],
      spin: SPIN[(i * 5 + code) % 8],
      rest: frac(i * 0.38197 + code / 23),
      sway: 1 + ((i + code) % 2),
      rank: frac(0.5 + i * 0.618034), // which go first when a section wants less glass
    })
  }
  return pieces
}

// ---- the collar
// dial: { sections: [{ id, from, to }], stops: [{ turn, piece }] }, everything in turns. Twenty degrees round every
// boundary belong to the change from one section's mirrors to the next.
const CHANGE = 10 / 360
function between(dial, turn) {
  const t = frac(turn)
  const { sections } = dial
  const i = Math.max(0, sections.findIndex((x) => t >= x.from && t < x.to))
  const n = sections.length
  if (n < 2) return [sections[0].id, sections[0].id, 0]
  const here = sections[i]
  if (t - here.from < CHANGE) return [sections[(i + n - 1) % n].id, here.id, smooth(0.5 + (t - here.from) / CHANGE / 2)]
  if (here.to - t < CHANGE) return [here.id, sections[(i + 1) % n].id, smooth(0.5 - (here.to - t) / CHANGE / 2)]
  return [here.id, here.id, 0]
}

// the three colours of every section, worked out once
export function palettes(glass) {
  const base = glass.map(lab)
  const cast = (list) => list.map(([c, deg, light, strength]) => tint(base[c], deg, light, strength))
  return Object.fromEntries(Object.entries(LOOKS).map(([id, l]) => [id, { cast: cast(l.cast), chip: cast(l.chip), pane: cast(l.pane), ground: cast(l.ground) }]))
}

const apart = (a, b) => {
  const d = frac(a - b)
  return d > 0.5 ? d - 1 : d
}
// for each piece, the stops at which it is the one being shown, and the place it goes to then: the middle of the wedge
export function callsOf(pieces, dial) {
  return pieces.map((p, i) =>
    dial.stops.flatMap((s, k) => {
      if (s.piece !== i) return []
      const near = dial.stops.length > 1 ? Math.min(...dial.stops.filter((_, j) => j !== k).map((o) => Math.abs(apart(o.turn, s.turn)))) : 1
      const there = p.at + s.turn * p.drift
      return [{ turn: s.turn, room: Math.min(near / 2, 0.05), to: Math.round((there - 0.25) * 2) / 2 + 0.25 }]
    }),
  )
}

// Everything lying between the mirrors at this turn. Angles are measured from a mirror; the wedge is `half` wide.
// `calm` is 1 when the collar is slow enough for one piece to be singled out, and 0 when it is not.
export function arrange({ pieces, calls, colours, dial }, turn, calm = 1) {
  const [a, b, t] = between(dial, turn)
  const A = LOOKS[a]
  const B = LOOKS[b]
  const pa = colours[a]
  const pb = colours[b]
  const val = (k) => mix(A[k], B[k], t)
  const half = Math.PI / val('mirrors')
  const share = val('share') * pieces.length
  const chips = val('chips')
  const few = Math.min(1, 14 / pieces.length) // a long name has glass enough without a chip from every letter
  const size = val('size')
  const open = val('open')
  const T = frac(turn)
  const list = []
  let lit = 0

  // three wide panes from the first letters lie at the back
  for (let i = 0; i < 3; i++) {
    const p = pieces[i]
    list.push({
      shape: [3, 6, 5][(p.shape + i) % 3],
      size: (0.3 + 0.07 * i) * (0.55 + 0.45 * size),
      r: 0.6 + 0.17 * i,
      angle: half * 2 * (i * 0.5 + 0.06 * Math.sin(TAU * (T * (i + 1) + p.at))),
      turn: (i % 2) * Math.PI + 0.5 * Math.sin(TAU * (T * (2 - i) + p.rest)),
      colour: blend(pa.pane[i], pb.pane[i], t),
      alpha: mix(0.62, 0.4, open) * (0.7 + 0.3 * calm),
      on: 0,
    })
  }

  // each letter also leaves a chip or two: small, and never the one that is outlined
  for (let k = 0; k < 2; k++) {
    const seen = clamp(chips - k, 0, 1)
    if (seen < 0.01) continue
    pieces.forEach((p, i) => {
      if (p.rank > few) return
      const own = frac(p.at * 3.7 + 0.41 * k)
      list.push({
        shape: [0, 4, 2, 0, 3][(p.shape + k + i) % 5],
        size: (0.026 + 0.022 * frac(p.rest * 5 + k * 0.3)) * (0.6 + 0.4 * size) * seen,
        r: 0.52 + 0.46 * frac(p.r * 7.3 + 0.37 * k),
        angle: half * 2 * (own - T * p.drift),
        turn: TAU * (p.rest + T * p.spin),
        colour: tint(blend(pa.chip[(p.colour + k) % 3], pb.chip[(p.colour + k) % 3], t), p.hue),
        alpha: 0.9 * seen * (0.12 + 0.88 * calm), // small bright things soften when they travel
        on: 0,
      })
    })
  }

  const chipsOnTop = list.splice(3)
  const fronts = []
  pieces.forEach((p, i) => {
    let on = 0
    let to = 0
    let here = p.at + T * p.drift
    for (const c of calls[i]) {
      const d = apart(T, c.turn)
      const w = calm * smooth(1 - Math.abs(d) / c.room)
      if (w > on) {
        on = w
        to = c.to
        here = p.at + (c.turn + d) * p.drift
      }
    }
    lit = Math.max(lit, on)
    const seen = Math.max(on, smooth(share - p.rank * pieces.length + 0.5))
    if (seen < 0.01) return
    const r0 = p.r + 0.045 * Math.sin(TAU * (T * p.sway + p.rest))
    const r = mix(r0, 0.765, on)
    const s0 = p.size * size
    const fit = clamp(s0 * 1.15, 0.062, 0.5) // the chosen piece must lie whole between the two mirrors
    const s1 = Math.min(fit, (0.44 * half * 0.765) / Math.min(SHAPES[p.shape].reach, 1.2))
    ;(on > 0.01 ? fronts : list).push({
      shape: p.shape,
      size: mix(s0, s1, on) * seen,
      r,
      angle: half * 2 * mix(here, to, on),
      turn: TAU * (p.rest + T * p.spin),
      colour: tint(blend(pa.cast[p.colour], pb.cast[p.colour], t), p.hue),
      alpha: mix(0.42 + 0.38 * calm, 0.95, on) * seen,
      on,
    })
  })
  // the rest step back a little when one piece is meant
  for (const x of [...list, ...chipsOnTop]) x.alpha *= 1 - 0.22 * lit
  return { half, ground: [blend(pa.ground[0], pb.ground[0], t), blend(pa.ground[1], pb.ground[1], t)], list: [...list, ...chipsOnTop, ...fronts] }
}

// Where a piece shows inside one wedge: itself, its reflections in the two mirrors, and the ones a wedge further on.
export function views(item, half) {
  const reach = item.size * SHAPES[item.shape].reach
  const wide = reach >= item.r ? Math.PI : Math.asin(reach / item.r)
  const period = half * 2
  const base = item.angle - period * Math.floor(item.angle / period)
  const out = []
  for (let k = -2; k <= 2; k++) {
    for (const flip of [1, -1]) {
      const at = flip * base + period * k
      if (at + wide > -0.02 && at - wide < half + 0.02) out.push({ flip, by: period * k, base })
    }
  }
  return out
}
