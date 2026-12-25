// Paints the two layers of city behind the tower, and the four skins of its wall, onto ordinary canvases.
// The scene (scene.js) moves and lights them. Everything here is generated: no building, sign or shape is a copy of one.

export const random = (seed) => () => {
  seed = (seed + 0x6d2b79f5) | 0
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}

export const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
const rgba = (hex, a) => `rgba(${rgb(hex).join(',')},${a})`
export const toward = (hex, other, t) => {
  const b = rgb(other)
  return '#' + rgb(hex).map((v, i) => Math.round(v + (b[i] - v) * t).toString(16).padStart(2, '0')).join('')
}

function board(w, h, dpr) {
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(w * dpr)
  canvas.height = Math.round(h * dpr)
  const c = canvas.getContext('2d')
  c.scale(canvas.width / w, canvas.height / h)
  return [canvas, c]
}

// ---------- the far skyline: tiny lit windows, haze already in its colours ----------
export function paintFar({ w, h, view, dpr, first, second }) {
  const [canvas, c] = board(w, h, dpr)
  const r = random(9104)
  const lamps = ['#e6f7ff', '#e6f7ff', '#cbb6ff', second, '#ffe9b0', first]
  const rows = [
    { top: 0.4, spread: 0.3, min: 34, max: 84, body: ['#3a2f74', '#2a2358'], lit: 0.15, dim: 0.45 },
    { top: 0.56, spread: 0.32, min: 48, max: 120, body: ['#241c4c', '#171235'], lit: 0.22, dim: 0.8 },
  ]
  for (const row of rows) {
    let x = -30
    while (x < w + 10) {
      const bw = row.min + r() * (row.max - row.min)
      // a few towers stand far above the rest
      const tall = r() > 0.8 ? 0.2 : 0
      const y = view * (row.top - tall + (r() - 0.5) * row.spread)
      const fill = c.createLinearGradient(0, y, 0, y + view * 0.8)
      fill.addColorStop(0, row.body[0])
      fill.addColorStop(1, row.body[1])
      c.fillStyle = fill
      c.beginPath()
      const top = r()
      if (top < 0.24) {
        // stepped
        c.rect(x + bw * 0.32, y - 34, bw * 0.36, 40)
        c.rect(x + bw * 0.16, y - 16, bw * 0.68, 20)
        c.rect(x, y, bw, h - y)
      } else if (top < 0.42) {
        // cut on the slant
        c.moveTo(x, h)
        c.lineTo(x, y + bw * 0.45)
        c.lineTo(x + bw, y - bw * 0.1)
        c.lineTo(x + bw, h)
      } else if (top < 0.56) {
        // rounded shoulders
        c.roundRect(x, y - 8, bw, h - y + 40, [bw * 0.45, bw * 0.45, 0, 0])
      } else c.rect(x, y, bw, h - y)
      c.fill()
      if (top > 0.72) c.fillRect(x + bw * (0.3 + r() * 0.4), y - 30 - r() * 60, 2, 100)
      const start = top < 0.56 && top >= 0.24 ? y + bw * 0.5 : y + 8
      for (let wy = start; wy < h; wy += 8) {
        const row_ = r()
        for (let wx = x + 5; wx < x + bw - 6; wx += 6) {
          if (r() > row.lit * (row_ > 0.86 ? 2.6 : 1)) continue
          c.fillStyle = rgba(lamps[Math.floor(r() * lamps.length)], row.dim * (0.35 + r() * 0.65))
          c.fillRect(x + 0 + wx - x, wy, 2.6, 3.4)
        }
      }
      x += bw + (r() > 0.7 ? 6 + r() * 16 : -4)
    }
  }
  return canvas
}

// ---------- signs hung on the middle towers ----------
const JOINED = /[\u0590-\u08ff\u0900-\u109f\ufb1d-\ufdff\ufe70-\ufefc]/

function glowBox(c, x, y, w, h, color) {
  // light the sign throws on its own building
  c.save()
  c.globalCompositeOperation = 'lighter'
  const reach = 110
  const g = c.createRadialGradient(x + w / 2, y + h / 2, 4, x + w / 2, y + h / 2, Math.max(w, h) / 2 + reach)
  g.addColorStop(0, rgba(color, 0.42))
  g.addColorStop(1, rgba(color, 0))
  c.fillStyle = g
  c.fillRect(x - reach, y - reach, w + reach * 2, h + reach * 2)
  c.restore()
}

function plate(c, x, y, w, h, color) {
  glowBox(c, x, y, w, h, color)
  c.save()
  c.fillStyle = '#0a0616'
  c.fillRect(x, y, w, h)
  c.shadowColor = color
  c.shadowBlur = 14
  c.strokeStyle = toward(color, '#ffffff', 0.16)
  c.lineWidth = 2.5
  c.strokeRect(x + 4, y + 4, w - 8, h - 8)
  c.strokeRect(x + 4, y + 4, w - 8, h - 8)
  c.restore()
}

function word(c, text, tower, left, y, size, color, font) {
  // a sign with one letter above the next; joined scripts keep their line
  const flat = JOINED.test(text)
  const letters = flat ? [text] : [...text.toUpperCase()]
  c.save()
  c.font = `700 ${size}px ${font}`
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  const step = size * 1.06
  const w = flat ? c.measureText(text).width + size * 1.4 : size * 1.75
  const h = letters.reduce((n, l) => n + (l === ' ' ? step * 0.5 : step), 0) + size * 0.9
  const x = flat ? tower.x + (tower.w - w) / 2 : tower.x + (left ? tower.w * 0.08 : tower.w * 0.92 - w)
  plate(c, x, y, w, h, color)
  c.shadowColor = color
  c.shadowBlur = size * 0.8
  c.fillStyle = toward(color, '#ffffff', 0.2)
  let ly = y + size * 0.45 + step / 2
  for (const l of letters) {
    if (l === ' ') {
      ly += step * 0.5
      continue
    }
    c.fillText(l, x + w / 2, ly + size * 0.05)
    c.fillText(l, x + w / 2, ly + size * 0.05)
    ly += step
  }
  c.restore()
  return [w, h]
}

const SHAPES = [
  // rings
  (c, w, h) => {
    for (let i = 0; i < 4; i++) {
      c.beginPath()
      c.arc(w / 2, h / 2, Math.min(w, h) * (0.4 - i * 0.09), 0, 7)
      c.stroke()
    }
  },
  // a stack of chevrons
  (c, w, h) => {
    for (let y = h * 0.12; y < h * 0.86; y += 20) {
      c.beginPath()
      c.moveTo(w * 0.22, y)
      c.lineTo(w / 2, y + 13)
      c.lineTo(w * 0.78, y)
      c.stroke()
    }
  },
  // bars of different length
  (c, w, h) => {
    let i = 0
    for (let y = h * 0.12; y < h * 0.9; y += 11) {
      const l = 0.25 + 0.5 * Math.abs(Math.sin(i++ * 1.7))
      c.beginPath()
      c.moveTo(w * 0.16, y)
      c.lineTo(w * (0.16 + l * 0.68), y)
      c.stroke()
    }
  },
  // a lattice of diamonds
  (c, w, h) => {
    for (let y = 22; y < h - 14; y += 26) {
      c.beginPath()
      c.moveTo(w / 2, y - 13)
      c.lineTo(w * 0.76, y)
      c.lineTo(w / 2, y + 13)
      c.lineTo(w * 0.24, y)
      c.closePath()
      c.stroke()
    }
  },
  // a rising wave
  (c, w, h) => {
    for (let k = 0; k < 3; k++) {
      c.beginPath()
      for (let y = h * 0.1; y < h * 0.9; y += 3) c.lineTo(w * (0.3 + k * 0.2) + Math.sin(y / 14 + k) * w * 0.1, y)
      c.stroke()
    }
  },
]

function shapeSign(c, i, x, y, w, h, color) {
  plate(c, x, y, w, h, color)
  c.save()
  c.translate(x, y)
  c.shadowColor = color
  c.shadowBlur = 16
  c.strokeStyle = toward(color, '#ffffff', 0.16)
  c.lineWidth = 3
  c.lineCap = 'round'
  SHAPES[i % SHAPES.length](c, w, h)
  SHAPES[i % SHAPES.length](c, w, h)
  c.restore()
}

// ---------- the middle towers: few, near, and hung with signs ----------
export function paintMid({ w, h, view, edge, dpr, rtl, first, second, words, font }) {
  const [canvas, c] = board(w, h, dpr)
  const r = random(4177)
  const tones = [first, second, '#8fd8ff', '#b58cff']
  let tone = 0
  let shape = 0
  let wordAt = 0
  const gap = w - edge
  // which towers there are, measured from the side the great tower stands on
  const list = [
    { x: edge + gap * 0.52, w: Math.max(120, gap * 0.6), top: 0.62 },
    { x: edge - gap * 0.34, w: Math.max(100, gap * 0.56), top: 1.02 },
    { x: edge + gap * 0.16, w: Math.max(64, gap * 0.3), top: 1.6 },
  ]
  for (let x = edge * 0.02; x < edge * 0.72; x += 150 + r() * 130) list.push({ x, w: 90 + r() * 90, top: 0.66 + r() * 0.3, short: true })
  list.sort((a, b) => b.top - a.top < 0 ? 1 : -1)
  // far ones first, so the nearest cover them
  for (const t of [...list].reverse()) {
    const x = rtl ? w - t.x - t.w : t.x
    const y = t.top * view
    if (y > h) continue
    const end = t.short ? Math.min(h, view * 1.5) : h
    const fill = c.createLinearGradient(0, y, 0, y + view)
    fill.addColorStop(0, '#15102f')
    fill.addColorStop(1, '#0a0718')
    c.fillStyle = fill
    c.fillRect(x, y, t.w, end - y)
    c.fillRect(x - 5, y - 6, t.w + 10, 12)
    // the roof: a box, a mast, a lamp
    c.fillRect(x + t.w * 0.2, y - 26, t.w * 0.28, 24)
    c.fillRect(x + t.w * 0.72, y - 78, 3, 80)
    c.save()
    c.fillStyle = toward(first, '#ffffff', 0.4)
    c.shadowColor = first
    c.shadowBlur = 16
    c.beginPath()
    c.arc(x + t.w * 0.72 + 1.5, y - 80, 3, 0, 7)
    c.fill()
    c.restore()

    // storeys: each band of windows has its own habit
    let wy = y + 22
    while (wy < end) {
      const kind = r()
      const rows = 3 + Math.floor(r() * 6)
      const cw = kind < 0.35 ? 17 : 6
      const ch = kind < 0.35 ? 6 : 10
      for (let k = 0; k < rows && wy < end; k++, wy += ch + 5) {
        const busy = r()
        for (let wx = x + 9; wx + cw < x + t.w - 6; wx += cw + 4) {
          const lit = r() < (busy > 0.84 ? 0.7 : busy < 0.3 ? 0.03 : 0.16)
          c.fillStyle = lit ? rgba(['#ffdf8a', '#dff4ff', '#ffdf8a', '#ffc861', '#bfa6ff', '#dff4ff', first][Math.floor(r() * 7)], 0.3 + r() * 0.65) : 'rgba(120,96,190,0.10)'
          c.fillRect(wx, wy, cw, ch)
        }
      }
      c.fillStyle = 'rgba(8,4,18,0.75)'
      c.fillRect(x - 3, wy + 4, t.w + 6, 7)
      c.fillStyle = 'rgba(150,120,230,0.18)'
      c.fillRect(x - 3, wy + 3, t.w + 6, 1.5)
      wy += 22
    }
    // the edge that catches the sky
    c.fillStyle = 'rgba(150,120,230,0.3)'
    c.fillRect(rtl ? x : x + t.w - 1.5, y, 1.5, end - y)

    if (t.short) {
      if (t.w > 120) shapeSign(c, shape++, x + t.w * 0.28, y + 34, t.w * 0.44, 96, tones[tone++ % 4])
      continue
    }
    // signs down its face, word and shape by turns
    let sy = y + 60 + r() * 60
    let turn = 0
    while (sy < h - 120) {
      const color = tones[tone++ % tones.length]
      const side = r() > 0.5
      // a person with one trade does not see it on every wall
      if (turn++ % 2 === 0 && wordAt < words.length * 3) {
        const size = Math.min(30, Math.max(17, t.w * 0.13))
        const text = words[wordAt++ % words.length]
        const [, bh] = word(c, text, { x, w: t.w }, side, sy, size, color, font)
        // a second, smaller one across the way
        if (t.w > 170 && !JOINED.test(text)) shapeSign(c, shape++, side ? x + t.w * 0.56 : x + t.w * 0.08, sy + 40, t.w * 0.34, 84 + r() * 60, tones[tone++ % 4])
        sy += bh + 90 + r() * 120
      } else {
        const sh = 90 + r() * 90
        shapeSign(c, shape++, x + t.w * 0.14, sy, t.w * 0.5, sh, color)
        sy += sh + 100 + r() * 130
      }
    }
  }
  return canvas
}

// ---------- the wall: height fields turned into slopes, so light can rake across them ----------
const SIZE = 512
const step = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}
const cell = (r, n) => Float32Array.from({ length: n }, r)

const SKINS = {
  // large metal panels with seams and bolts, some of them slatted
  panels(x, y, tone) {
    const row = Math.floor(y / 128)
    const px = (x + (row % 2) * 128) % SIZE
    const u = px % 256
    const v = y % 128
    const id = Math.floor(px / 256) + row * 2
    const seam = step(0, 5, Math.min(u, 256 - u, v, 128 - v))
    let h = seam * 6
    const bolt = Math.hypot(Math.min(u, 256 - u) - 15, Math.min(v, 128 - v) - 15)
    h += (1 - step(2.5, 5, bolt)) * 3
    if (tone[id] > 0.68 && u > 40 && u < 216 && v > 30 && v < 98) h += Math.abs(((v - 30) % 17) / 17 - 0.5) * 9
    return [h, 0.62 + tone[id] * 0.4 - (1 - seam) * 0.4]
  },
  // rolled shutter: ribs across, a bar every so often
  shutter(x, y, tone) {
    const v = (y % 32) / 32
    const bar = step(0, 8, Math.min(x % 256, 256 - (x % 256)))
    return [Math.sin(v * Math.PI) * 9 + (1 - bar) * 10, 0.7 + tone[Math.floor(y / 32) % 16] * 0.25]
  },
  // small glazed tiles, a few of them gone
  tiles(x, y, tone) {
    const u = x % 32
    const v = y % 32
    const id = Math.floor(x / 32) + Math.floor(y / 32) * 16
    const gone = tone[id] > 0.95
    const e = step(0, 5, Math.min(u, 32 - u, v, 32 - v))
    return [gone ? 0 : e * 6 + tone[id] * 2, gone ? 0.35 : 0.55 + tone[id] * 0.55]
  },
  // old brick, a little uneven
  brick(x, y, tone) {
    const row = Math.floor(y / 32)
    const px = (x + (row % 2) * 42.667) % SIZE
    const u = px % 85.333
    const v = y % 32
    const id = (Math.floor(px / 85.333) + row * 6) % 256
    const e = step(1, 7, Math.min(u, 85.333 - u, v, 32 - v))
    return [e * (6 + tone[id] * 5) + tone[(x * 7 + y * 131) % 256] * 0.5, 0.45 + tone[id] * 0.6 - (1 - e) * 0.2]
  },
}

export function paintSkin(kind) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = SIZE
  const c = canvas.getContext('2d')
  const tone = cell(random(kind.length * 77), 256)
  const height = new Float32Array(SIZE * SIZE)
  const body = new Float32Array(SIZE * SIZE)
  for (let y = 0; y < SIZE; y++)
    for (let x = 0; x < SIZE; x++) {
      const [h, b] = SKINS[kind](x, y, tone)
      height[y * SIZE + x] = h
      body[y * SIZE + x] = b
    }
  const image = c.createImageData(SIZE, SIZE)
  for (let y = 0; y < SIZE; y++)
    for (let x = 0; x < SIZE; x++) {
      const i = y * SIZE + x
      const at = (dx, dy) => height[((y + dy + SIZE) % SIZE) * SIZE + ((x + dx + SIZE) % SIZE)]
      image.data[i * 4] = 128 + (at(-1, 0) - at(1, 0)) * 15
      image.data[i * 4 + 1] = 128 + (at(0, -1) - at(0, 1)) * 15
      image.data[i * 4 + 2] = Math.min(255, body[i] * 210)
      image.data[i * 4 + 3] = 255
    }
  c.putImageData(image, 0, 0)
  return canvas
}
export const SKIN_KINDS = ['panels', 'shutter', 'tiles', 'brick']

// soft noise that repeats: running water, puddles, cloud
export function paintNoise() {
  const n = 256
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = n
  const c = canvas.getContext('2d')
  const r = random(31)
  const image = c.createImageData(n, n)
  const octaves = [8, 16, 32, 64].map((k) => ({ k, v: cell(r, k * k), w: cell(r, k * k) }))
  const sample = (grid, k, x, y) => {
    const fx = (x / n) * k
    const fy = (y / n) * k
    const x0 = Math.floor(fx)
    const y0 = Math.floor(fy)
    const sx = step(0, 1, fx - x0)
    const sy = step(0, 1, fy - y0)
    const g = (a, b) => grid[(b % k) * k + (a % k)]
    return (g(x0, y0) * (1 - sx) + g(x0 + 1, y0) * sx) * (1 - sy) + (g(x0, y0 + 1) * (1 - sx) + g(x0 + 1, y0 + 1) * sx) * sy
  }
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      let a = 0
      let b = 0
      let amp = 0.5
      for (const o of octaves) {
        a += sample(o.v, o.k, x, y) * amp
        b += sample(o.w, o.k, x, y) * amp
        amp /= 2
      }
      const i = (y * n + x) * 4
      image.data[i] = a * 272
      image.data[i + 1] = b * 272
      image.data[i + 2] = r() * 255
      image.data[i + 3] = 255
    }
  c.putImageData(image, 0, 0)
  return canvas
}
