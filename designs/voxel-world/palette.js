// The six colours of the brief, the settings that may change them, and the tints mixed from them.

export const COLORS = {
  sky: '#cfe8ef',
  grass: '#8cc084',
  earth: '#b08968',
  stone: '#8d99a6',
  water: '#4f9bd9',
  signal: '#f25f4c',
}
const HEX = /^#[0-9a-f]{6}$/i

export const pickColors = (given) =>
  Object.fromEntries(Object.entries(COLORS).map(([k, d]) => [k, HEX.test(given?.[k]) ? given[k] : d]))

export const toRgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
export const toHex = (rgb) => '#' + rgb.map((v) => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, '0')).join('')
export const mix = (a, b, t) => {
  const [x, y] = [toRgb(a), toRgb(b)]
  return toHex(x.map((v, i) => v + (y[i] - v) * t))
}

// paint for ore and roofs: one per skill or project, away from the signal red
export const ORES = ['#eab84d', '#3f9f94', '#8a72bd', '#dd8fae', '#5b7fc7', '#b7c653', '#5cc0c7', '#c9814a', '#6d9a5b', '#a35d86']

// every paint a cube can have, by a short name
export function paints(c) {
  return {
    grass: c.grass,
    grassHi: mix(c.grass, '#f3f1c4', 0.28),
    grassLo: mix(c.grass, '#2f6d5a', 0.22),
    leaf: mix(c.grass, '#22684f', 0.45),
    leafHi: mix(c.grass, '#3a8a5c', 0.42),
    earth: c.earth,
    earthHi: mix(c.earth, '#f6e2bd', 0.42),
    earthLo: mix(c.earth, '#4a2f25', 0.32),
    wood: mix(c.earth, '#7a4a2c', 0.4),
    plank: mix(c.earth, '#f0cf9a', 0.35),
    stone: c.stone,
    stoneHi: mix(c.stone, '#ffffff', 0.42),
    stoneLo: mix(c.stone, '#39455a', 0.32),
    water: c.water,
    waterHi: mix(c.water, '#ffffff', 0.3),
    waterLo: mix(c.water, '#1d4f86', 0.28),
    sand: mix(c.earth, '#fff3cf', 0.68),
    white: '#f7f5ee',
    ink: '#2b3a45',
    straw: '#ecc766',
    glint: '#fff0a8',
    signal: c.signal,
  }
}
