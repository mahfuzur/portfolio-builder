// Any text, in any face, as a distance field: how far each point is from the edge of a letter.
// The chrome shader needs nothing else, so every script gets the same metal.
import * as THREE from 'three'

const FAR = 1e20
function edt1d(grid, offset, stride, length, f, v, z) {
  v[0] = 0
  z[0] = -FAR
  z[1] = FAR
  f[0] = grid[offset]
  for (let q = 1, k = 0, s = 0; q < length; q++) {
    f[q] = grid[offset + q * stride]
    const q2 = q * q
    do {
      const r = v[k]
      s = (f[q] - f[r] + q2 - r * r) / (q - r) / 2
    } while (s <= z[k] && --k > -1)
    k++
    v[k] = q
    z[k] = s
    z[k + 1] = FAR
  }
  for (let q = 0, k = 0; q < length; q++) {
    while (z[k + 1] < q) k++
    const r = v[k]
    grid[offset + q * stride] = f[r] + (q - r) * (q - r)
  }
}
function edt(grid, w, h) {
  const n = Math.max(w, h)
  const f = new Float64Array(n)
  const v = new Uint16Array(n)
  const z = new Float64Array(n + 1)
  for (let x = 0; x < w; x++) edt1d(grid, x, w, h, f, v, z)
  for (let y = 0; y < h; y++) edt1d(grid, y * w, 1, w, f, v, z)
}

let pen
const penOf = () => (pen ||= document.createElement('canvas').getContext('2d', { willReadFrequently: true }))
export const wide = (text, font) => {
  const ctx = penOf()
  ctx.font = `100px ${font}`
  return ctx.measureText(text).width / 100
}

// Breaks a name into rows. One row if it can be read at that size, then two, and on a narrow screen as many as help.
export function rowsFor(text, font, { width, height, least, most }) {
  const one = { rows: [text], em: Math.min(width / wide(text, font), height), cost: 0.18 }
  if (one.em >= least) return one
  // a long double name may also break after its hyphen
  const parts = text.split(/\s+|(?<=\S-)(?=\S)/).filter(Boolean)
  const join = (list) => list.reduce((a, w) => (!a ? w : a.endsWith('-') ? a + w : `${a} ${w}`), '')
  let best = one
  const walk = (from, left, rows) => {
    if (from === parts.length) {
      const em = Math.min(width / Math.max(...rows.map((r) => wide(r, font))), height / (rows.length * 0.92))
      // another row, or a word broken at its hyphen, has to be worth it
      const cost = rows.length * 0.18 + rows.slice(0, -1).filter((r) => r.endsWith('-')).length * 0.2
      if (em / (1 + cost) > best.em / (1 + best.cost)) best = { rows, em, cost }
      return
    }
    if (!left) return
    for (let to = from + 1; to <= parts.length; to++) walk(to, left - 1, [...rows, join(parts.slice(from, to))])
  }
  for (let n = 2; n <= Math.min(most, parts.length); n++) if (parts.length < 10) walk(0, n, [])
  return best
}

const EDGE = 0.34 // the field reaches this far out of a letter, in ems
const cache = new Map()

export function lettering(rows, font, most = 2048) {
  const id = `${most}|${font}|${rows.join('\n')}`
  if (cache.has(id)) return cache.get(id)
  const ctx = penOf()
  const across = Math.max(...rows.map((r) => wide(r, font))) + EDGE * 2
  const px = Math.max(18, Math.min(190, Math.floor(most / across), Math.floor(900 / (rows.length + 0.7))))
  ctx.font = `${px}px ${font}`
  const boxes = rows.map((r) => ctx.measureText(r))
  const up = Math.max(...boxes.map((b) => b.actualBoundingBoxAscent))
  const down = Math.max(...boxes.map((b) => b.actualBoundingBoxDescent), 0)
  const pad = Math.ceil(EDGE * px)
  const face = up + down
  const pitch = face + px * 0.27
  const w = Math.ceil(Math.max(...boxes.map((b) => b.width))) + pad * 2
  const h = Math.ceil(face + pitch * (rows.length - 1)) + pad * 2
  const c = ctx.canvas
  c.width = w
  c.height = h
  ctx.font = `${px}px ${font}`
  ctx.textAlign = 'center'
  ctx.fillStyle = '#fff'
  rows.forEach((r, i) => ctx.fillText(r, w / 2, pad + up + pitch * i))
  const { data } = ctx.getImageData(0, 0, w, h)
  const outer = new Float64Array(w * h).fill(FAR)
  const inner = new Float64Array(w * h)
  let first = null
  let last = null
  for (let i = 0; i < w * h; i++) {
    const a = data[i * 4 + 3] / 255
    if (!a) continue
    if (a === 1) {
      outer[i] = 0
      inner[i] = FAR
      const x = i % w
      const y = (i / w) | 0
      // the corners where a star may catch
      if (y < pad + face && (!first || x + y < first[0] + first[1])) first = [x, y]
      if (y > h - pad - face && (!last || x - y * 0.6 > last[0] - last[1] * 0.6)) last = [x, y]
    } else {
      const e = 0.5 - a
      outer[i] = e > 0 ? e * e : 0
      inner[i] = e < 0 ? e * e : 0
    }
  }
  // the way through: the widest space between letters near the middle, or between two rows
  let gap = [0, 0]
  if (rows.length > 1) {
    const k = Math.floor(rows.length / 2)
    gap = [0, h / 2 - (pad + face + pitch * (k - 1) + (pitch - face) / 2)]
  } else {
    let score = -Infinity
    for (let x = pad, from = pad; x < w - pad; x++) {
      let solid = false
      for (let y = pad; y < h - pad && !solid; y += 2) solid = data[(y * w + x) * 4 + 3] > 0
      if (!solid) continue
      const run = x - from
      const mid = (x + from) / 2 - w / 2
      const s = Math.min(run, px * 0.4) - Math.abs(mid) * 0.12
      if (run > 1 && s > score) [score, gap] = [s, [mid, 0]]
      from = x
    }
  }
  edt(outer, w, h)
  edt(inner, w, h)
  const field = new Uint16Array(w * h)
  const half = THREE.DataUtils.toHalfFloat
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = y * w + x
      field[(h - 1 - y) * w + x] = half((Math.sqrt(inner[i]) - Math.sqrt(outer[i])) / px)
    }
  const map = new THREE.DataTexture(field, w, h, THREE.RedFormat, THREE.HalfFloatType)
  map.minFilter = map.magFilter = THREE.LinearFilter
  map.needsUpdate = true
  c.width = c.height = 1
  const out = {
    map,
    em: px,
    w: w / px, // everything from here on in ems
    h: h / px,
    pad: pad / px,
    face: face / px,
    pitch: pitch / px,
    rows: rows.length,
    gap: gap.map((n) => n / px),
    stars: [first, last].filter(Boolean).map(([x, y]) => [(x - w / 2) / px, (h / 2 - y) / px]),
  }
  cache.set(id, out)
  return out
}
export function dropLettering() {
  cache.forEach((l) => l.map.dispose())
  cache.clear()
}
