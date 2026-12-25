// Every landscape in this design is grown from a piece of text: one point on the ridge for each letter.
const codes = (text) => {
  const list = Array.from(String(text).toLowerCase()).filter((c) => /[\p{L}\p{N}]/u.test(c)).map((c) => c.codePointAt(0))
  return list.length ? list : [7]
}
const seedOf = (text) => codes(text).reduce((h, c) => Math.imul(h ^ c, 16777619) >>> 0, 2166136261)

// a small repeatable random source, so the build and the browser draw the same picture
function dice(seed) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
const f = (n) => Math.round(n * 10) / 10

// heights 0..1 along the ridge -> a closed shape down to the bottom edge
function ridge(heights, { w, h, base, rise, kind }) {
  const step = w / (heights.length - 1)
  const p = heights.map((v, i) => [i * step, base - v * rise])
  let d = `M${f(p[0][0])} ${f(p[0][1])}`
  for (let i = 1; i < p.length; i++) {
    const [x0, y0] = p[i - 1]
    const [x, y] = p[i]
    if (kind === 'peaks') d += `L${f(x)} ${f(y)}`
    else if (kind === 'steps') d += `H${f((x0 + x) / 2)}V${f(y)}H${f(x)}`
    else d += `C${f(x0 + step / 2)} ${f(y0)} ${f(x - step / 2)} ${f(y)} ${f(x)} ${f(y)}`
  }
  return `${d}V${h}H0Z`
}

// the letters of the text as heights; short texts repeat, long ones are thinned
function profile(text, max) {
  let c = codes(text)
  while (c.length < 4) c = [...c, ...c.map((x) => x + 5)]
  if (c.length > max) c = Array.from({ length: max }, (_, i) => c[Math.floor((i * c.length) / max)])
  return c.map((x) => (x % 26) / 25)
}

export function wallpaper(initials) {
  const r = dice(seedOf(initials))
  const w = 400
  const h = 800
  const own = profile(initials, 5)
  return {
    moon: { x: f(70 + r() * 260), y: f(468 + r() * 40), r: 74 },
    layers: [
      ridge(own.map((v) => 0.2 + v * 0.8), { w, h, base: 610, rise: 120 }),
      ridge(Array.from({ length: 4 }, r), { w, h, base: 690, rise: 110 }),
      ridge(Array.from({ length: 4 }, r), { w, h, base: 768, rise: 90 }),
    ],
  }
}

export const SCHEMES = [
  { sky: '#ef7b5a', sun: '#f6efe4', far: '#c65a4b', mid: '#74384c', near: '#1f2a44' },
  { sky: '#f6efe4', sun: '#e9b949', far: '#a9dccb', mid: '#3f9a86', near: '#1d4a4b' },
  { sky: '#1f2a44', sun: '#f6efe4', far: '#41568c', mid: '#2f4070', near: '#14161c' },
  { sky: '#e9b949', sun: '#ef7b5a', far: '#d08a3c', mid: '#8a4a3a', near: '#3a2536' },
  { sky: '#f3c9b2', sun: '#ef7b5a', far: '#7fd1b9', mid: '#41568c', near: '#1f2a44' },
]
const KINDS = ['soft', 'peaks', 'water', 'steps', 'soft', 'water', 'peaks']

// One "photograph": the ridge in the middle is the title, letter by letter.
export function landscape(text, n) {
  const r = dice(seedOf(text) + n)
  const w = 400
  const h = 400
  const kind = KINDS[n % KINDS.length]
  const colors = SCHEMES[n % SCHEMES.length]
  const own = profile(text, 14)
  const sun = { x: f(90 + r() * 220), y: f(kind === 'water' ? 196 : 96 + r() * 60), r: f(38 + r() * 26) }
  const near = Array.from({ length: 4 }, r)
  const trees = []
  if (kind !== 'water') {
    const many = 2 + Math.floor(r() * 4)
    const from = 40 + r() * 200
    for (let i = 0; i < many; i++) trees.push({ x: f(from + i * 26 + r() * 10), s: f(0.75 + r() * 0.5) })
  }
  const glints = []
  if (kind === 'water') for (let i = 0; i < 6; i++) glints.push({ x: f(sun.x + (r() - 0.5) * 26), y: 262 + i * 21, half: f(sun.r * (1.15 - i * 0.13) + r() * 12) })
  return {
    colors,
    sun,
    trees,
    glints,
    pointed: kind === 'peaks',
    far: ridge(Array.from({ length: 5 }, r), { w, h, base: 250, rise: 70, kind: kind === 'peaks' ? 'peaks' : 'soft' }),
    own: ridge(own, { w, h, base: kind === 'water' ? 244 : 320, rise: kind === 'water' ? 46 : 110, kind }),
    water: kind === 'water',
    near: ridge(near, { w, h, base: kind === 'water' ? 392 : 366, rise: kind === 'water' ? 30 : 44 }),
  }
}
