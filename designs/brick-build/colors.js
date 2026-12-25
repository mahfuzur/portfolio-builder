// The colours of the bricks, and the few shades mixed from them.
const HEX = /^#[0-9a-f]{6}$/i
const DEFAULTS = { red: '#d42b1f', yellow: '#f5c400', blue: '#1e5fbe', plate: '#2f9d56', table: '#f6f6f1' }

const parts = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
export const mix = (a, b, t) => {
  const [p, q] = [parts(a), parts(b)]
  return `#${p.map((v, i) => Math.round(v + (q[i] - v) * t).toString(16).padStart(2, '0')).join('')}`
}

const light = (hex) => {
  const [r, g, b] = parts(hex).map((v) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
const INK = '#1b1b1b'
// black or white, whichever reads better on this colour
export const inkOn = (hex) => {
  const l = light(hex)
  return 1.05 / (l + 0.05) >= (l + 0.05) / (light(INK) + 0.05) ? '#ffffff' : INK
}

export function pickColors(settings) {
  const given = settings?.colors && typeof settings.colors === 'object' ? settings.colors : {}
  const c = Object.fromEntries(Object.entries(DEFAULTS).map(([k, v]) => [k, HEX.test(given[k]) ? given[k].toLowerCase() : v]))
  return {
    ...c,
    white: '#f4f4f0',
    ink: INK,
    glass: mix(c.blue, '#0b1522', 0.62),
    water: mix(c.blue, '#ffffff', 0.4),
    dark: '#2a2b2e',
  }
}
