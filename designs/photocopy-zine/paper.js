// Scissors, torn edges and marker lines. Everything here is arithmetic on a seed,
// so the build and the browser cut the same paper.
import outlines from './art/outlines.json'

// a small seeded random source: the same words always give the same numbers
export function dice(text) {
  let h = 2166136261
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619)
  return () => {
    h = (h + 0x6d2b79f5) | 0
    let t = Math.imul(h ^ (h >>> 15), 1 | h)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
export const between = (rnd, a, b) => a + (b - a) * rnd()
export const pickOne = (rnd, list) => list[Math.floor(rnd() * list.length)]

const n1 = (v) => Math.round(v * 10) / 10
const n2 = (v) => Math.round(v * 100) / 100

// How each side of a scrap is cut: how many points along it, and how far they wander, in pixels.
// A ripped side has many points, a scissored one has few.
const SNIP = [3, 5]
const RIP = [30, 7]
const RIP_SHORT = [11, 9]
const KINDS = {
  snip: [SNIP, SNIP, SNIP, SNIP], // top, right, bottom, left
  letter: [[2, 5], [2, 5], [2, 5], [2, 5]],
  strip: [[4, 3], RIP_SHORT, [4, 3], RIP_SHORT],
  torn: [RIP, [15, 5], RIP, [15, 5]],
  foot: [SNIP, SNIP, RIP, SNIP],
  head: [RIP, SNIP, SNIP, SNIP],
  tape: [[2, 1.5], [7, 5], [2, 1.5], [7, 5]],
  sheet: [[44, 9], [24, 8], [44, 9], [24, 8]],
}

// A clip-path for one scrap. `frame` moves every point a little, which is what makes a held edge boil.
// `out` pushes the line outwards by up to that many pixels: the grey ghost of the edge behind the paper.
export function cutLine(kind, seed, frame = 0, out = 0) {
  const [name, shape] = kind.split(':')
  const base = dice(seed)
  const shake = dice(`${seed}/${frame}`)
  const ghost = dice(`${seed}/ghost`)
  const wob = () => (frame ? (shake() - 0.5) * 5 : 0)
  if (name === 'shape') return shapeLine(shape, wob, out, ghost)
  const pts = []
  KINDS[name].forEach(([n, amp], side) => {
    const slow = base() * 6.28
    const pace = between(base, 1.5, 3.5)
    for (let i = 0; i < n; i++) {
      const along = i === 0 ? 0 : (i + (base() - 0.5) * 0.7) / n
      const wave = n > 8 ? 0.5 + 0.5 * Math.sin(slow + along * 6.28 * pace) : base()
      const deep = amp * (n > 8 ? wave * 0.55 + base() * 0.45 : wave) + 1 + wob() - (out ? ghost() * out : 0)
      const p = n1(along * 100)
      const edge = i === 0 ? n1(deep * 0.6) : 0
      if (side === 0) pts.push(`calc(${p}% + ${edge}px) ${n1(deep)}px`)
      if (side === 1) pts.push(`calc(100% - ${n1(deep)}px) calc(${p}% + ${edge}px)`)
      if (side === 2) pts.push(`calc(${n1(100 - along * 100)}% - ${edge}px) calc(100% - ${n1(deep)}px)`)
      if (side === 3) pts.push(`${n1(deep)}px calc(${n1(100 - along * 100)}% - ${edge}px)`)
    }
  })
  return `polygon(${pts.join(',')})`
}

// A picture's paper is this much wider than the picture on every side, as a share of its width.
export const MARGIN = 0.1
function shapeLine(shape, wob, out, ghost) {
  const { ratio, line } = outlines[shape]
  const pts = line.map(([x, y]) => {
    const fx = (x / 100 + MARGIN) / (1 + 2 * MARGIN)
    const fy = (y / 100 + MARGIN * ratio) / (1 + 2 * MARGIN * ratio)
    const g = out ? ghost() * out : 0
    const dx = Math.sign(fx - 0.5) * g + wob()
    const dy = Math.sign(fy - 0.5) * g + wob()
    return `calc(${n1(fx * 100)}% + ${n1(dx)}px) calc(${n1(fy * 100)}% + ${n1(dy)}px)`
  })
  return `polygon(${pts.join(',')})`
}

// Marker arrows. Each is a line of numbers for one stroke; the head is added from its last bend.
const ARROWS = {
  swoop: { box: [200, 120], d: [12, 26, 62, -4, 150, 14, 172, 96] },
  dive: { box: [120, 170], d: [22, 12, 92, 30, 96, 92, 52, 148] },
  loop: { box: [220, 120], d: [8, 74, 50, 112, 128, 108, 122, 52, 116, 8, 60, 14, 72, 58, 84, 104, 156, 100, 206, 52] },
  flat: { box: [200, 90], d: [10, 50, 50, 10, 110, 92, 186, 40] },
  turn: { box: [150, 120], d: [16, 26, 96, -6, 164, 44, 118, 78, 96, 94, 66, 98, 34, 92] },
}
export const arrowBox = (kind) => ARROWS[kind].box
export function arrowLine(kind, seed, frame = 0) {
  const rnd = dice(`${seed}/${kind}/${frame}`)
  const p = ARROWS[kind].d.map((v) => n1(v + (rnd() - 0.5) * 7))
  let d = `M${p[0]} ${p[1]}`
  for (let i = 2; i < p.length; i += 6) d += `C${p.slice(i, i + 6).join(' ')}`
  const [cx, cy, x, y] = p.slice(-4)
  const a = Math.atan2(y - cy, x - cx)
  for (const turn of [2.55, -2.45]) {
    const r = 30 + rnd() * 6
    d += `M${x} ${y}L${n1(x + Math.cos(a + turn) * r)} ${n1(y + Math.sin(a + turn) * r)}`
  }
  return d
}

// ── ransom letters ──────────────────────────────────────────────────────────

// the pieces a reader sees as one letter, accents and joined marks included
export function glyphs(word) {
  if (typeof Intl !== 'undefined' && Intl.Segmenter) return [...new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(word)].map((g) => g.segment)
  return word.normalize('NFC').match(/\P{M}\p{M}*/gu) || []
}

export const isLatin = (text) => !/[^\u0000-\u024F\u1E00-\u1EFF\u2000-\u206F]/.test(text)
export const isRtl = (text) => /[\u0590-\u08FF\uFB1D-\uFDFF\uFE70-\uFEFC]/.test(text)

const FACES = [
  { face: 'block', look: 'white' },
  { face: 'fat', look: 'black' },
  { face: 'typed', look: 'white' },
  { face: 'block', look: 'black' },
  { face: 'fat', look: 'news' },
  { face: 'typed', look: 'black' },
]

// roughly how wide a letter is, in its own type size, so a line can be sized before it is drawn
function advance(g, face, latin) {
  if (!latin) return /[\u1100-\u11FF\u2E80-\u9FFF\uAC00-\uD7AF]/.test(g) ? 1 : 0.72
  if (face === 'typed') return 0.6
  if (/[Il1.,'’!|ijt-]/.test(g)) return 0.44
  if (/[MWmw]/.test(g)) return 1
  return face === 'block' ? 0.76 : 0.7
}

// Each letter takes one of six styles from its place in the name. No two neighbours share one.
export function ransom(name, seed) {
  const latin = isLatin(name)
  let last = -1
  let count = 0
  const clip = (g, i) => {
    const rnd = dice(`${seed}/${i}/${g}`)
    let n = Math.floor(rnd() * 6)
    if (n === last) n = (n + 1) % 6
    last = n
    const { face, look } = FACES[n]
    const plain = g.length === 1 && g.toUpperCase().length === 1
    // small letters only in the two faces that have them, and never where they would be hard to tell apart
    const small = latin && plain && face === 'fat' && rnd() < 0.45 && !/[ilIL]/.test(g)
    const text = latin && plain ? (small ? g.toLowerCase() : g.toUpperCase()) : g
    const size = between(rnd, 0.9, 1.12) * (face === 'typed' ? 1.14 : 1)
    return {
      text,
      face: latin ? face : 'noto',
      look,
      size: n2(size),
      tilt: n1(between(rnd, -4, 4)),
      drop: n1(between(rnd, -0.07, 0.07) * 100) / 100,
      wide: advance(text, face, latin) * size + 0.28,
      seed: `${seed}/${i}`,
    }
  }
  // words, broken after a hyphen too; one unbroken word of fourteen letters or more is cut in two
  let parts = name.split(/\s+/).flatMap((w) => w.match(/[^-]+-?|-/g) || []).map(glyphs)
  const total = glyphs(name).length
  if (parts.length === 1 && total >= 14) {
    const half = Math.ceil(total / 2)
    parts = [parts[0].slice(0, half), parts[0].slice(half)]
  }
  parts = parts.flatMap((w) => (w.length > 18 ? [w.slice(0, Math.ceil(w.length / 2)), w.slice(Math.ceil(w.length / 2))] : [w]))
  const words = parts.map((w) => w.map((g) => clip(g, count++)))
  const widths = words.map((w) => w.reduce((a, l) => a + l.wide, 0))
  return { words, total, rtl: isRtl(name), fit: (lines) => n2(widest(widths, lines)) }
}

// the narrowest a line can be if the words are to fill no more than `lines` lines
const GAP = 0.4
function widest(widths, lines) {
  let lo = Math.max(...widths)
  let hi = widths.reduce((a, b) => a + b + GAP, 0)
  for (let i = 0; i < 24; i++) {
    const mid = (lo + hi) / 2
    let used = 1
    let at = 0
    for (const w of widths) {
      if (at && at + GAP + w > mid) {
        used++
        at = w
      } else at += (at ? GAP : 0) + w
    }
    if (used <= lines) hi = mid
    else lo = mid
  }
  return hi
}
