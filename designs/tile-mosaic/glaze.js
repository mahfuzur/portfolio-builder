import { ARCS } from './patterns'

const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i

const DEFAULTS = {
  grout: '#d9d2c3',
  plain: '#f4efe4',
  cobalt: '#1f4e8c',
  turquoise: '#2a9d8f',
  saffron: '#e0a82e',
  ink: '#1c2530',
}

const rgb = (hex) => {
  const h = hex.length === 4 ? [...hex.slice(1)].map((c) => c + c).join('') : hex.slice(1)
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16))
}
const mix = (a, b, k) => {
  const A = rgb(a)
  const B = rgb(b)
  return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * k).toString(16).padStart(2, '0')).join('')
}
const light = (hex) => {
  const [r, g, b] = rgb(hex).map((v) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
const contrast = (a, b) => {
  const [x, y] = [light(a), light(b)].sort((p, q) => q - p)
  return (x + 0.05) / (y + 0.05)
}

// The six glazes from the settings, and the few made from them.
export function glazes(settings) {
  const c = { ...DEFAULTS }
  for (const k of Object.keys(DEFAULTS)) if (HEX.test(settings?.colors?.[k] || '')) c[k] = settings.colors[k]
  return {
    ...c,
    washGreen: mix(c.plain, c.turquoise, 0.42),
    washBlue: mix(c.plain, c.cobalt, 0.3),
    relief: mix(c.plain, c.grout, 0.55),
  }
}

// lettering on a glaze: ink or plain cream, whichever reads better
const on = (c, glaze) => (contrast(c[glaze], c.ink) >= contrast(c[glaze], c.plain) ? c.ink : c.plain)

const arcPath = (cx, cy, [a, b]) => {
  const h = cx ? -1 : 1
  const v = cy ? -1 : 1
  const sweep = h * v > 0 ? 1 : 0
  return `M${cx + h * b} ${cy}A${b} ${b} 0 0 ${sweep} ${cx} ${cy + v * b}L${cx} ${cy + v * a}A${a} ${a} 0 0 ${1 - sweep} ${cx + h * a} ${cy}Z`
}
const url = (svg) => `url("data:image/svg+xml,${encodeURIComponent(svg)}")`

// Pictures of tiles for the style sheet: the wall as it stands before any script has run,
// and the narrow border tiles that divide one job from the next.
export function pictures(c) {
  const wall = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1 1"><path fill="${c.grout}" d="M0 0h1v1H0z"/><path fill="${c.plain}" d="M.02 .02h.96v.96H.02z"/><g fill="${c.relief}">${ARCS.map((a) => `<path d="${arcPath(0.02, 0.02, a.map((r) => r * 0.96))}"/>`).join('')}</g></svg>`
  const border = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 2 1"><path fill="${c.grout}" d="M0 0h2v1H0z"/>${[0, 1]
    .map(
      (i) =>
        `<g transform="translate(${i + 0.04} .04) scale(.92)"><path fill="${c.turquoise}" d="M0 0h1v1H0z"/><g fill="${c.plain}">${ARCS.map((a) => `<path d="${arcPath(i ? 0 : 1, 1, a)}"/>`).join('')}</g></g>`
    )
    .join('')}</svg>`
  return { '--unset': url(wall), '--border': url(border) }
}

export function cssVars(settings) {
  const c = glazes(settings)
  const out = { ...pictures(c) }
  for (const k of Object.keys(DEFAULTS)) out[`--${k}`] = c[k]
  for (const k of ['cobalt', 'turquoise', 'saffron']) out[`--on-${k}`] = on(c, k)
  return out
}
