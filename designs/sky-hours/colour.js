// Colours as [r, g, b] from 0 to 255, mixed in OKLab so that the way from blue to pink never goes through grey mud.

const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i
export const isHex = (v) => typeof v === 'string' && HEX.test(v)

export function rgb(hex) {
  const h = hex.slice(1)
  const full = h.length === 3 ? [...h].map((c) => c + c).join('') : h
  return [0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16))
}

const linear = (v) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)
const gamma = (v) => 255 * (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055)

function toLab(c) {
  const [r, g, b] = c.map(linear)
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b)
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b)
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b)
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s]
}

function fromLab([L, a, b]) {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3
  const out = [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s]
  return out.map((v) => Math.min(255, Math.max(0, gamma(Math.max(0, v)))))
}

// t = 0 gives a, t = 1 gives b
export function mix(a, b, t) {
  if (t <= 0) return a
  if (t >= 1) return b
  const x = toLab(a)
  const y = toLab(b)
  return fromLab(x.map((v, i) => v + (y[i] - v) * t))
}

export const css = (c, alpha = 1) => `rgba(${c.map((v) => Math.round(v)).join(',')},${alpha})`

export const luminance = (c) => c.map(linear).reduce((n, v, i) => n + v * [0.2126, 0.7152, 0.0722][i], 0)
export function contrast(a, b) {
  const x = luminance(a)
  const y = luminance(b)
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05)
}
