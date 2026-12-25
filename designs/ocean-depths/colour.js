// The colour of the water, shared by the page (as gradients) and the canvas (to tint the animals).

export const COLORS = { surface: '#5ec4c9', sunlight: '#1f7fa8', twilight: '#123c63', midnight: '#07101f', light: '#7df2d0', pale: '#eef6f5' }

export const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
export const mix = (a, b, u) => a.map((v, i) => v + (b[i] - v) * u)
export const css = (c, a = 1) => (a === 1 ? `rgb(${c.map(Math.round).join(',')})` : `rgba(${c.map(Math.round).join(',')},${a})`)

// For every stretch of the dive: [how far down it, colour]. Each begins where the one above it ended.
export function waterOf(colors) {
  const c = Object.fromEntries(Object.entries(colors).map(([k, v]) => [k, rgb(v)]))
  const black = [2, 4, 9]
  const a = mix(c.surface, c.sunlight, 0.3)
  const b = mix(c.sunlight, c.twilight, 0.44)
  const d = mix(c.twilight, c.midnight, 0.3)
  const e = mix(c.midnight, black, 0.35)
  const f = mix(c.midnight, black, 0.6)
  return {
    shallows: [[0, c.surface], [1, a]],
    sunlight: [[0, a], [0.72, c.sunlight], [1, b]],
    twilight: [[0, b], [0.75, c.twilight], [1, d]],
    crossing: [[0, d], [1, c.midnight]],
    midnight: [[0, c.midnight], [1, e]],
    abyss: [[0, e], [1, f]],
    floor: [[0, f], [1, mix(f, black, 0.5)]],
  }
}

export const gradient = (stops) => `linear-gradient(${stops.map(([at, c]) => `${css(c)} ${at * 100}%`).join(',')})`
