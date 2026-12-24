const HEX = /^#[0-9a-f]{6}$/i
const DEFAULTS = { dusk: '#1d2440', paper: '#f4ecd8', object: '#c8553d', land: '#5f7a4a', lamp: '#f2c14e', ink: '#14161f' }

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))

// a cut of paper somewhere between two colours: mix(a, b, 0) is a, mix(a, b, 1) is b
export function mix(a, b, t) {
  const y = rgb(b)
  return '#' + rgb(a).map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join('')
}

export function palette(colors) {
  const P = {}
  for (const [k, v] of Object.entries(DEFAULTS)) P[k] = HEX.test(colors?.[k] || '') ? colors[k] : v
  return P
}

// The object that holds the next world, in three shades of one colour. `warm` runs from 0 to 1 as a pointer nears it.
export function objectShades(P, warm) {
  const base = mix(P.object, P.lamp, warm)
  return { hot: base, hot2: mix(base, P.ink, 0.2), hot3: mix(base, P.ink, 0.4) }
}

// the same colour, lighter, with its strength kept: mixing dusk with cream goes grey, and water should not
export function lift(hex, light) {
  const [r, g, b] = rgb(hex).map((v) => v / 255)
  const [hi, lo] = [Math.max(r, g, b), Math.min(r, g, b)]
  const l = (hi + lo) / 2
  const c = hi - lo
  if (!c) return mix('#000000', '#ffffff', light)
  const sat = c / (1 - Math.abs(2 * l - 1))
  const c2 = sat * (1 - Math.abs(2 * light - 1))
  // every channel keeps its place between the lowest and the highest
  return '#' + [r, g, b].map((v) => Math.round((((v - lo) / c) * c2 + light - c2 / 2) * 255).toString(16).padStart(2, '0')).join('')
}
