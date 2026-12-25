// Where everything stands in a window of a given size. All of it is worked out for a page that reads from left to right;
// the mirrored page turns the numbers round at the very end.
import { chance, clamp } from './chance'

export function measure(W, H, m) {
  const land = Math.round(clamp(H * 0.1, 74, 112))
  const horizon = H - land
  // side: text on one half and clouds on the other. Otherwise the clouds have a band of their own under the text.
  const side = (W >= 960 && W > H * 1.05) || (W >= 640 && H < 560)
  // these two are also in the style sheet, so that the page does not jump when the scripts arrive
  const pad = side ? clamp(W * 0.055, 32, 104) : clamp(W * 0.06, 22, 56)
  const top = side ? clamp(H * 0.07, 20, 88) : clamp(H * 0.045, 18, 56)
  const small = W < 600 || H < 560
  const r = small ? 24 : 33
  const x0 = side ? pad : clamp(W * 0.07, 34, 60)
  const x1 = W - x0
  const arc = side ? (small ? H * 0.15 : clamp(H * 0.255, 60, 280)) : small ? 84 : H * 0.15

  const g = m.set
  const down = g + (1 - g) * 0.42 // where the sun has gone and the moon has not yet come
  const X = (u) => x0 + (x1 - x0) * u
  // height over the horizon, in parts of the arc's height
  const alt = (u) => {
    if (u <= g) return Math.sin((Math.PI * u) / g)
    const sunk = -(r * 1.25) / arc
    if (u <= down) return sunk * ((u - g) / (down - g))
    const t = (u - down) / (1 - down)
    // where the arc is very flat the moon goes higher, clear of the trees
    return sunk + ((arc < 70 ? 1.25 : 0.8) - sunk) * Math.sin((t * Math.PI) / 2)
  }
  const Y = (u) => horizon - alt(u) * arc

  const measureOf = Math.min(544, side ? W * 0.46 - pad * 0.4 : W - pad * 2)
  const peak = horizon - arc
  const text = side ? peak - r - 8 : Math.round(H * (small ? 0.545 : 0.43))
  // where nothing gathers in the band the text may use it
  const open = side ? text : Math.round(Math.min(H * 0.63, peak - r - 10))

  let sky
  if (side) {
    const x = pad + measureOf + clamp(W * 0.035, 20, 60)
    const u = (x - x0) / (x1 - x0)
    sky = { x, y: top * 0.75, w: W - clamp(W * 0.022, 16, 40) - x, h: Y(clamp(u, 0, g)) - r * 0.9 - top * 0.75 }
  } else sky = { x: pad * 0.85, y: text + 10, w: W - pad * 1.7, h: peak - r - 8 - text - 10 }

  // The links stand low along the horizon, under the arc. When they do not fit in there they go over it.
  const all = m.stops.find((x) => x.links)?.links || []
  const each = small ? (W - pad * 2) / 2 : 270
  const long = all.reduce((n, l) => n + Math.min(each, Math.max(l.text.length * 9, l.kind.length * 8) + 26), 0)
  const LINK = 62
  let links = { x: X(g * 0.165), w: X(g * 0.86) - X(g * 0.165), bottom: land + 50, h: LINK }
  let contact = open
  if (!side || arc < 170 || long > links.w) {
    links = side ? { x: sky.x, w: sky.w, bottom: H - sky.y - sky.h } : { x: pad, w: W - pad * 2, bottom: H - peak + r + (small ? 2 : 10) }
    const rows = small && !side ? Math.ceil(all.length / 2) : Math.ceil((long * 1.15) / links.w)
    // when there are too many, half a row shows that the list goes on
    links.h = Math.min(rows * LINK, side ? sky.h : LINK * 3.55)
    if (!side && rows) contact = Math.min(open, H - links.bottom - links.h - 12)
  }

  return { W, H, land, horizon, side, small, pad, top, r, x0, x1, arc, peak, X, Y, alt, down, set: g, measure: measureOf, text, open, contact, sky, links, dpr: 1 }
}

// The dotted line, in two pieces: the sun's, and the start of the moon's
export function dots(geo) {
  const line = (a, b) => {
    const n = 48
    return Array.from({ length: n + 1 }, (_, i) => {
      const u = a + ((b - a) * i) / n
      return `${i ? 'L' : 'M'}${geo.X(u).toFixed(1)} ${geo.Y(u).toFixed(1)}`
    }).join('')
  }
  return [line(0, geo.set), line(geo.down, 1)]
}

// One box for each cloud of an hour, with the place of the name under it
export function boxes(stop, geo) {
  const { sky } = geo
  const items = stop.items || []
  const n = items.length
  if (!n || sky.w < 60 || sky.h < 40) return []
  const rand = chance(stop.id + n)

  if (stop.cloud === 'tower') {
    const tag = geo.small ? 26 : 52
    const slot = sky.w / n
    const high = sky.h - tag
    const w = Math.min(slot * (n > 3 ? 1.04 : 0.94), 214, high * 0.86)
    const pitch = Math.min(slot, w * 1.24)
    const left = sky.x + (sky.w - pitch * n) / 2
    return items.map((_, i) => {
      // heights differ by chance only
      const h = Math.min(high, w * 2.6) * (0.8 + rand() * 0.2)
      return { x: left + pitch * i + (pitch - w) / 2, y: sky.y + high - h, w, h, hit: { x: left + pitch * i, y: sky.y + high - h, w: pitch, h: h + tag }, tag: true, press: pitch >= 44 || (geo.side && !geo.small), sway: Math.min(24, w * 0.13) }
    })
  }

  if (stop.cloud === 'small') {
    const cols = n === 1 ? 1 : Math.min(geo.side ? 2 : 3, n)
    const rows = Math.ceil(n / cols)
    const rowH = Math.min(sky.h / rows, 210)
    const y0 = sky.y + (sky.h - rowH * rows) * 0.45
    const w = Math.min((sky.w / cols) * 0.82, 280, (rowH - 34) * 2.6)
    const h = Math.min(w * 0.42, rowH - 34)
    const tag = rowH >= 62
    return items.map((_, i) => {
      const row = Math.floor(i / cols)
      const col = i % cols
      const free = sky.w / cols - w
      const x = sky.x + (sky.w / cols) * col + free * (n === 1 ? 0.5 : 0.2 + rand() * 0.6)
      const y = y0 + rowH * row + (rowH - 34 - h) * (n === 1 ? 0.5 : (col % 2 ? 0.75 : 0.15))
      return { x, y, w, h, hit: { x, y, w, h: h + 34 }, tag, press: false, sway: 26 }
    })
  }

  if (stop.cloud === 'row') {
    const rowH = Math.min(sky.h / n, 104)
    const tag = rowH >= 46
    const h = tag ? Math.min(rowH - 26, 54) : rowH * 0.8
    const y0 = sky.y + (sky.h - rowH * n) * 0.4
    const longest = Math.max(...items.map((x) => x.letters.length), 12)
    const size = Math.min(sky.w / (longest + 1), 31, h * 0.86)
    return items.map((item, i) => {
      const w = size * item.letters.length
      const x = sky.x + (sky.w - w) * (geo.side ? 0.92 - 0.3 * rand() : 0.2 + rand() * 0.6)
      return { x, y: y0 + rowH * i, w, h, size, hit: { x: sky.x, y: y0 + rowH * i, w: sky.w, h: rowH }, tagX: x - sky.x, tag, press: rowH >= 44 || (geo.side && !geo.small), sway: 14 }
    })
  }

  // streaks
  // Low in the evening sky it is too bright for light words. Beside the text the rows keep above that;
  // under the text there is no room to, and the names are only in the text.
  const rowH = Math.min(sky.h / n, 122, geo.side ? (geo.horizon * 0.62 - sky.y) / n : 122)
  const tag = rowH >= 44 && geo.side
  const h = tag ? rowH - 24 : rowH * 0.86
  const y0 = sky.y + (geo.side ? 0 : (sky.h - rowH * n) * 0.3)
  return items.map((_, i) => {
    const w = sky.w * (0.8 + rand() * 0.14)
    const x = sky.x + (sky.w - w) * (i % 2 ? 0.1 : 0.95)
    return { x, y: y0 + rowH * i, w, h, hit: { x, y: y0 + rowH * i, w, h: rowH }, tag, press: false, sway: 30 }
  })
}
