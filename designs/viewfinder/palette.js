const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i
const DEFAULTS = { body: '#0d0d0e', lines: '#f4e7a1', sky: '#c7d5de', land: '#5b6a59', meter: '#e03a2d', paper: '#f5f2ea' }

const rgb = (hex) => {
  const h = hex.length === 4 ? [...hex.slice(1)].map((c) => c + c).join('') : hex.slice(1)
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16))
}
export const mix = (a, b, t) => {
  const [p, q] = [rgb(a), rgb(b)]
  return '#' + p.map((v, i) => Math.round(v + (q[i] - v) * t).toString(16).padStart(2, '0')).join('')
}
const light = (hex) => {
  const [r, g, b] = rgb(hex).map((v) => (v / 255 <= 0.03928 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

export function colors(settings) {
  const given = settings?.colors || {}
  const c = { ...DEFAULTS }
  for (const k of Object.keys(DEFAULTS)) if (typeof given[k] === 'string' && HEX.test(given[k])) c[k] = given[k]
  // words are pale on the camera body and dark on the paper, so those three must stay on their side
  if (light(c.body) > 0.03) c.body = DEFAULTS.body
  if (light(c.paper) < 0.6) c.paper = DEFAULTS.paper
  if (light(c.lines) < 0.45) c.lines = DEFAULTS.lines
  return c
}

// Every tone in the landscape is mixed from the six colours. `air(n)` is the land n layers away, paler with distance.
export function tones({ body, lines, sky, land, meter, paper }) {
  const night = '#26364a'
  const wood = mix(meter, land, 0.62)
  return {
    lines,
    meter,
    paper,
    skyTop: mix(sky, night, 0.5),
    skyMid: mix(sky, night, 0.12),
    skyLow: mix(sky, lines, 0.72),
    cloud: mix(sky, night, 0.3),
    cloudLit: mix(paper, lines, 0.5),
    sea: mix(mix(sky, night, 0.28), land, 0.16),
    seaLit: mix(sky, lines, 0.55),
    air: [0.62, 0.3, 0, 0.24, 0.42, 0.6].map((t, i) => (i < 2 ? mix(land, body, t) : mix(land, sky, t))),
    lit: [0.4, 0.16, 0, 0.12, 0.3, 0.48].map((t, i) => (i < 2 ? mix(mix(land, body, t), lines, 0.1) : mix(mix(land, lines, 0.16), sky, t))),
    verge: mix(mix(land, lines, 0.12), body, 0.3),
    dark: mix(land, body, 0.78),
    iron: mix(body, land, 0.22),
    wood,
    woodLit: mix(wood, lines, 0.42),
    woodDark: mix(wood, body, 0.5),
    path: [mix(mix(land, paper, 0.22), body, 0.22), mix(land, paper, 0.34), mix(land, paper, 0.42), mix(land, paper, 0.5)],
    wall: mix(paper, land, 0.22),
    wallDark: mix(paper, land, 0.46),
    roof: mix(meter, body, 0.58),
    roofLit: mix(mix(meter, body, 0.5), lines, 0.2),
    glass: mix(night, land, 0.3),
    river: mix(sky, night, 0.2),
    riverLit: mix(sky, lines, 0.6),
    body,
  }
}
