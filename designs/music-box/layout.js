// Where everything on the band is. `u` is a distance along the band, in pixels, counted from the place that
// lies on the comb when the box has not been turned yet; the band runs on towards larger `u`.
import { punch } from './tune'

export const LEAD = 18 // blank paper before a cluster
export const REST = 18 // between the comb and the edge of a text that has come to rest

// the build assumes a desktop window; the page measures itself as soon as it can
export const DESK = { phone: false, W: 1028, tip: 617, H: 339, d: 15, m: 27, col: 20, step: 104, gap: 66 }

// the height of a pitch: high notes at the top. On a phone the band is split and the words run between the halves.
export const lineY = (g, pitch) => (pitch >= 10 ? g.m + (19 - pitch) * g.d : g.H - g.m - pitch * g.d)
export const radius = (g) => (g.phone ? 3.6 : Math.min(6.4, g.d * 0.36))
export const room = (g) => (g.phone ? g.H - 2 * (g.m + 9.8 * g.d) : g.H - g.m * 1.5)
export const widest = (g) => (g.phone ? g.W - 34 : Math.min(g.W > 1200 ? 540 : 460, g.tip - REST - 40))
export const flight = (g) => (g.phone ? 6 : Math.max(2, Math.floor((g.tip - REST - 34) / g.step)))

// how many links go on one label
export const links = (g) => Math.max(2, Math.floor((g.phone ? room(g) - 48 : g.H - 140) / (g.W < 800 ? 45 : 34)))

// a first guess at the width of a text, before it has been measured
export function guess(bar, g) {
  if (g.phone) return widest(g)
  const signs = bar.blocks.reduce((n, b) => n + b.text.length + 20, bar.title.length * 1.6)
  return Math.min(widest(g), Math.max(200, Math.round(Math.sqrt(signs * 170) / 20) * 20))
}

export function lay(bars, g, widths) {
  const places = []
  const events = []
  const right = g.W - g.tip // from the comb to the wall the band leaves by
  let u = g.phone ? -right : -(right - 30)
  const head = u
  bars.forEach((bar, k) => {
    const tune = punch(bar, g.phone)
    let at // where each column is, from the start of the bar
    let width
    let rest
    let text = (!g.phone && widths[bar.key]) || guess(bar, g)
    if (g.phone) {
      width = g.W
      if (bar.kind === 'title') text = g.W - 108 // beside the arch
      rest = u + right
      const pad = 26
      const each = (g.W - pad * 2) / Math.max(tune.cols, 6)
      const from = pad + ((g.W - pad * 2) - each * tune.cols) / 2
      at = bar.kind === 'title' ? (c) => 7 - u + c * 27 : (c) => from + (c + 0.5) * each
    } else if (bar.kind === 'title') {
      width = -u + REST + 8 + text + 34
      rest = 0
      at = () => 7 - u
    } else if (bar.kind === 'stair') {
      text = Math.max(tune.cols * g.step, 220)
      width = LEAD + text + 30
      rest = u + LEAD - REST
      at = (c) => LEAD + (c + 0.5) * g.step
    } else {
      const span = Math.max(tune.cols * g.col, bar.years ? 90 : 40)
      width = LEAD + span + g.gap + text + 32
      rest = u + LEAD + span + g.gap - REST
      const from = LEAD + (span - tune.cols * g.col) / 2
      at = (c) => from + (c + 0.5) * g.col
    }
    const holes = tune.holes.map((h) => ({ x: at(h.col), pitch: h.pitch }))
    for (const h of holes) events.push({ u: u + h.x, pitch: h.pitch })
    places.push({ u, width, text, rest, holes, k })
    u += width
  })
  events.sort((a, b) => a.u - b.u)
  return { places, events, head, tail: u }
}

// ---- turns to paper and back. The first fifth of a turn only takes up the slack.
export const SLACK = 0.2
export function paperAt(places, p) {
  const last = places.length - 1
  const k = Math.min(last, Math.max(0, Math.floor(p)))
  if (k === last) return places[last].rest
  let f = p - k
  if (k === 0) f = Math.max(0, f - SLACK) / (1 - SLACK)
  return places[k].rest + (places[k + 1].rest - places[k].rest) * f
}

const n1 = (v) => Math.round(v * 10) / 10
export const dots = (list, r, dx = 0, dy = 0) => list.map(([x, y]) => `M${n1(x - r + dx)} ${n1(y + dy)}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`).join('')

export function gear(teeth, r, depth) {
  const step = (Math.PI * 2) / teeth
  const at = (a, q) => `${(Math.cos(a) * q).toFixed(2)} ${(Math.sin(a) * q).toFixed(2)}`
  let d = ''
  for (let i = 0; i < teeth; i++) {
    const a = i * step
    d += `${i ? 'L' : 'M'}${at(a - step * 0.3, r - depth)}L${at(a - step * 0.14, r + depth)}L${at(a + step * 0.14, r + depth)}L${at(a + step * 0.3, r - depth)}`
  }
  return d + 'Z'
}
