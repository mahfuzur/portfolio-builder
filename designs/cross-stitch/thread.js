// How one cross looks, and the order in which crosses are worked. Everything is measured in crosses.
// The same strokes are drawn twice over: as SVG for what is finished before the visitor arrives
// (the border, the dividers, the name), and as small stamps on a canvas for what is stitched while they watch.

const clamp = (n) => Math.max(0, Math.min(255, Math.round(n)))
export function mix(hex, to, t) {
  const h = hex.length === 4 ? hex.replace(/[0-9a-f]/gi, '$&$&') : hex
  const a = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16))
  return `rgb(${a.map((v) => clamp(v + (to - v) * t)).join(',')})`
}

// ends of the two diagonals inside a cell of one by one: first leg "/", top leg "\"
const A = 0.13
const LEG = 0.74
const SHADOW = 'rgba(58,44,34,.3)'
export const layers = (hex) => ({
  first: [[mix(hex, 0, 0.36), 0.42], [mix(hex, 0, 0.08), 0.31]],
  top: [[mix(hex, 0, 0.3), 0.43], [hex, 0.33]],
  sheen: mix(hex, 255, 0.45),
})

const n = (v) => +v.toFixed(2)
export const legs = (px) => ({
  first: px.map(([x, y]) => `M${n(x + A)} ${n(y + 1 - A)}l${LEG}-${LEG}`).join(''),
  top: px.map(([x, y]) => `M${n(x + A)} ${n(y + A)}l${LEG} ${LEG}`).join(''),
})

// Finished crosses as SVG markup. `px` is a list of [x, y, thread].
export function svgStitches(px, colours, name = '') {
  const by = {}
  for (const p of px) (by[p[2]] ||= []).push(p)
  return Object.entries(by)
    .map(([c, list], i) => {
      const { first, top } = legs(list)
      const l = layers(colours[c])
      const line = (id, [stroke, w], extra = '') => `<use href="#${id}" stroke="${stroke}" stroke-width="${w}"${extra}/>`
      const f = `${name}f${i}`
      const t = `${name}t${i}`
      return (
        `<defs><path id="${f}" d="${first}"/><path id="${t}" d="${top}"/></defs>` +
        line(f, [SHADOW, 0.44], ' transform="translate(.05 .11)"') + line(t, [SHADOW, 0.44], ' transform="translate(.05 .11)"') +
        l.first.map((x) => line(f, x)).join('') + l.top.map((x) => line(t, x)).join('') +
        line(t, [l.sheen, 0.1], ' transform="translate(.05 -.05)" stroke-opacity=".75"')
      )
    })
    .join('')
}
export const svgTile = (w, h, px, colours, per = 8) =>
  `url("data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w * per}" height="${h * per}" fill="none" stroke-linecap="round">${svgStitches(px, colours)}</svg>`
  ).replace(/%20/g, ' ').replace(/%3D/g, '=').replace(/%3A/g, ':').replace(/%2F/g, '/').replace(/%2C/g, ',').replace(/%22/g, "'")}")`

// Working order: one colour at a time, one row at a time. Out along the row with the first leg of every
// cross, back again with the second. Returns [x, y, thread, leg] for every leg.
export function workingOrder(px) {
  const colours = [...new Set(px.map((p) => p[2]))]
  return colours.flatMap((c) => {
    const rows = new Map()
    for (const p of px) if (p[2] === c) rows.set(p[1], [...(rows.get(p[1]) || []), p])
    return [...rows.keys()].sort((a, b) => a - b).flatMap((y) => {
      const row = rows.get(y).sort((a, b) => a[0] - b[0])
      return [...row.map((p) => [...p.slice(0, 3), 0]), ...[...row].reverse().map((p) => [...p.slice(0, 3), 1])]
    })
  })
}

// ---- canvas ----

const PAD = 0.5 // room round a stamp for the ends of the thread and its shadow
const VARIANTS = 3 // no two crosses sewn by hand are quite alike
const cache = new Map()
function stamp(hex, leg, variant, cell) {
  const key = `${hex}${leg}${variant}@${cell.toFixed(3)}`
  if (cache.has(key)) return cache.get(key)
  if (cache.size > 200) cache.clear() // sizes pile up while a window is being dragged
  const c = document.createElement('canvas')
  c.width = c.height = Math.ceil(cell * (1 + PAD * 2))
  const g = c.getContext('2d')
  g.setTransform(cell, 0, 0, cell, PAD * cell, PAD * cell)
  g.lineCap = 'round'
  const j = [0, 0.035, -0.035][variant]
  const [x0, y0, x1, y1] = leg ? [A + j, A, 1 - A, 1 - A + j] : [A, 1 - A + j, 1 - A - j, A]
  const line = (stroke, width, dx = 0, dy = 0) => {
    g.strokeStyle = stroke
    g.lineWidth = width
    g.beginPath()
    g.moveTo(x0 + dx, y0 + dy)
    g.lineTo(x1 + dx, y1 + dy)
    g.stroke()
  }
  const l = layers(hex)
  line(SHADOW, 0.44, 0.05, 0.11)
  for (const [stroke, width] of leg ? l.top : l.first) line(stroke, width)
  if (leg) {
    g.globalAlpha = 0.75
    line(l.sheen, 0.1, 0.05, -0.05)
  }
  cache.set(key, c)
  return c
}
export function drawLeg(g, [x, y, c, leg], colours, cell) {
  g.drawImage(stamp(colours[c], leg, (x * 7 + y * 13 + leg * 5) % VARIANTS, cell), Math.round((x - PAD) * cell), Math.round((y - PAD) * cell))
}

// The chart: thin grey crosses, a little darker where a darker thread will go.
const INK = { R: 0.48, I: 0.6, M: 0.46, G: 0.38 }
export function drawChart(g, px, cell, strength = 1) {
  g.save()
  g.scale(cell, cell)
  g.lineWidth = Math.max(0.13, 1 / cell)
  g.lineCap = 'round'
  for (const c of ['R', 'I', 'M', 'G']) {
    g.strokeStyle = `rgba(70,62,58,${INK[c] * strength})`
    g.beginPath()
    for (const [x, y, t] of px)
      if (t === c) {
        g.moveTo(x + 0.22, y + 0.22)
        g.lineTo(x + 0.78, y + 0.78)
        g.moveTo(x + 0.78, y + 0.22)
        g.lineTo(x + 0.22, y + 0.78)
      }
    g.stroke()
  }
  g.restore()
}
