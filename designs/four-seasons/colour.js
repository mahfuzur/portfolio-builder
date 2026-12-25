// The colours of the year. Six come from design.json; every other tone is mixed from them,
// so changing one setting changes the whole season it belongs to.

export const COLORS = {
  sky: '#cfe3ee',
  spring: '#8dbb6a',
  summer: '#3f7d4e',
  autumn: '#c8642d',
  snow: '#e8eef2',
  bark: '#3b2f2a',
}

const HEX = /^#[0-9a-f]{6}$/i
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
const hex = (c) => '#' + c.map((v) => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, '0')).join('')

export const mix = (a, b, t) => {
  const [p, q] = [rgb(a), rgb(b)]
  return hex(p.map((v, i) => v + (q[i] - v) * t))
}

export const light = (c) => {
  const [r, g, b] = rgb(c).map((v) => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
export const contrast = (a, b) => {
  const [hi, lo] = [light(a), light(b)].sort((x, y) => y - x)
  return (hi + 0.05) / (lo + 0.05)
}

// step a colour towards another until a test passes
const until = (from, to, ok) => {
  for (let t = 0; t <= 1; t += 0.05) if (ok(mix(from, to, t))) return mix(from, to, t)
  return to
}

// A colour between four, one for each season. `at` runs from 0 (spring) to 3 (winter).
export const through = (four, at) => {
  const i = Math.min(2, Math.max(0, Math.floor(at)))
  return mix(four[i], four[i + 1], Math.min(1, Math.max(0, at - i)))
}

export function paletteOf(given) {
  const c = Object.fromEntries(Object.entries(COLORS).map(([k, v]) => [k, HEX.test(given?.[k] || '') ? given[k] : v]))
  // Words are set in the bark colour on every sky, so bark stays dark and the sky stays pale whatever is chosen.
  c.bark = until(c.bark, '#000000', (x) => light(x) <= 0.045)
  c.sky = until(c.sky, '#ffffff', (x) => light(x) >= 0.62)
  const deep = until(mix(c.sky, '#8f9fb8', 0.36), '#ffffff', (x) => light(x) >= 0.5)

  // from the top of the sky to the horizon
  const high = [c.sky, mix(c.sky, '#8cc8e6', 0.42), mix(c.sky, '#f0d9b8', 0.62), deep]
  const low = [mix(c.sky, '#fbf8ec', 0.78), mix(c.sky, '#f7fbf0', 0.7), mix(mix(c.sky, '#fbe9cb', 0.86), c.autumn, 0.05), mix(deep, '#f2e9e6', 0.72)]
  const cloud = low.map((x) => mix(x, '#ffffff', 0.55))

  const ground = [c.spring, mix(c.spring, c.summer, 0.5), mix(mix(c.spring, c.autumn, 0.5), '#d9b45c', 0.42), mix(c.snow, deep, 0.18)]
  // what lies far off is pale, so that words passing in front of it stay readable
  const far = (list, t) => list.map((x, i) => until(mix(x, low[i], t), low[i], (y) => light(y) >= 0.4))
  const woods = [mix(c.spring, c.bark, 0.18), c.summer, mix(c.autumn, '#a8763a', 0.35), mix(c.bark, deep, 0.5)]

  // the leaves: four tones, each as it is in spring, summer and autumn
  const gold = mix(c.autumn, '#f0c257', 0.72)
  const tones = [
    [mix(c.spring, '#e9f2b0', 0.35), mix(c.summer, c.spring, 0.55), gold],
    [c.spring, mix(c.summer, c.spring, 0.24), mix(c.autumn, gold, 0.5)],
    [mix(c.spring, c.summer, 0.28), c.summer, c.autumn],
    [mix(c.spring, c.summer, 0.48), mix(c.summer, c.bark, 0.3), mix(c.autumn, c.bark, 0.28)],
  ]
  const STEPS = 24
  // leaves[tone][0..48]: spring to summer in the first half, summer to autumn in the second
  const leaves = tones.map(([a, b, d]) => Array.from({ length: STEPS * 2 + 1 }, (_, i) => (i <= STEPS ? mix(a, b, i / STEPS) : mix(b, d, (i - STEPS) / STEPS))))

  return {
    ...c,
    high,
    low,
    cloud,
    ground,
    fold: [mix(c.spring, c.summer, 0.24), mix(c.spring, c.summer, 0.72), mix(ground[2], c.autumn, 0.3), mix(c.snow, deep, 0.42)],
    blade: [mix(c.spring, c.summer, 0.42), mix(c.summer, c.spring, 0.18), mix(ground[2], c.autumn, 0.42), mix(ground[2], c.snow, 0.6)],
    blade2: [mix(c.spring, '#e9f2b0', 0.3), mix(c.spring, c.summer, 0.24), mix(ground[2], '#f0d48a', 0.5), mix(ground[2], c.snow, 0.75)],
    hill: far(woods, 0.8),
    woods2: far(woods, 0.68),
    woods: far(woods, 0.55),
    leaves,
    STEPS,
    petal: '#fbeeee',
    petal2: mix('#f6d5da', c.sky, 0.1),
    heart: mix(c.autumn, '#e3a33c', 0.6),
    fruit: mix(c.autumn, '#9c1027', 0.8),
    fruitLit: mix(c.autumn, '#f2b14c', 0.42),
    shine: mix(c.autumn, '#e8465a', 0.7),
    unripe: mix(c.spring, '#d9d36a', 0.35),
    wicker: mix(c.bark, '#c99a55', 0.66),
    wickerDark: mix(c.bark, '#c99a55', 0.34),
    snowShade: mix(c.snow, deep, 0.5),
    snowLit: mix(c.snow, '#ffffff', 0.6),
    house: low.map((x) => mix(c.bark, x, 0.42)),
    lamp: '#ffc75f',
    tint: mix,
    bud: mix(c.bark, c.autumn, 0.42),
    // the quieter ink for dates and small labels, checked against everything it can pass in front of
    soft: until(mix(c.bark, '#8a7468', 0.42), c.bark, (x) => [...high, ...far(woods, 0.55)].every((y) => contrast(x, y) >= 4.6)),
  }
}
