// The clouds. Each one is painted once onto a sheet of its own and then only moved about, which keeps the drift cheap.
// A painter gets the box the cloud has to fill, a source of chance and its tones, and leaves a margin round the box
// for the soft edges. The light always comes from `light`: -1 is the left, 0 overhead, 1 the right.
import { css, mix } from './colour'
import { chance, clamp } from './chance'

export const MARGIN = 0.22 // of the box, on every side

function sheet(w, h, scale) {
  const el = document.createElement('canvas')
  const mx = w * MARGIN
  const my = h * MARGIN
  el.width = Math.max(2, Math.round((w + mx * 2) * scale))
  el.height = Math.max(2, Math.round((h + my * 2) * scale))
  const c = el.getContext('2d')
  c.scale(el.width / (w + mx * 2), el.height / (h + my * 2))
  c.translate(mx, my)
  return [el, c]
}

// one soft ball, lit from one side
function puff(c, x, y, r, light, tone, strength) {
  const g = c.createRadialGradient(x + light * r * 0.38, y - r * 0.42, r * 0.04, x, y, r)
  g.addColorStop(0, css(tone.lit, strength))
  g.addColorStop(0.42, css(tone.body, strength * 0.96))
  g.addColorStop(0.74, css(tone.turn, strength * 0.72))
  g.addColorStop(0.9, css(tone.turn, strength * 0.24))
  g.addColorStop(1, css(tone.turn, 0))
  c.fillStyle = g
  c.beginPath()
  c.arc(x, y, r, 0, Math.PI * 2)
  c.fill()
}

// a plainer one, whose three tones have been worked out already
function ball(c, x, y, r, light, lit, body, turn) {
  const g = c.createRadialGradient(x + light * r * 0.3, y - r * 0.36, r * 0.05, x, y, r)
  g.addColorStop(0, css(lit, 0.85))
  g.addColorStop(0.5, css(body, 0.8))
  g.addColorStop(0.78, css(turn, 0.55))
  g.addColorStop(1, css(turn, 0))
  c.fillStyle = g
  c.fillRect(x - r, y - r, r * 2, r * 2)
}

// Heaped cloud: a stack of billows, each a crowd of balls round one big one. A ball takes its tone from where it sits on
// its billow, so that every billow has a lit crown and a shaded foot, and the next one down stands out against it.
// `heads` is how many tops it has. `tall` cloud stands up, the other kind lies wide and low.
function heap(c, w, h, rand, { heads = 1, tall = true, light, tone }) {
  const billows = []
  const billow = (x, y, r) => billows.push({ x: clamp(x, r * 0.75, w - r * 0.75), y, r })
  const main = Math.floor(rand() * heads)
  for (let k = 0; k < heads; k++) {
    const x = heads === 1 ? w * (0.46 + rand() * 0.08) : w * (0.25 + (0.5 * k) / (heads - 1)) + (rand() - 0.5) * w * 0.07
    const top = k === main ? 1 : 0.46 + rand() * 0.36
    const base = tall ? w * (heads === 1 ? 0.3 : 0.24) : Math.min(h * 0.34, w * 0.17)
    const crown = base * (tall ? 0.74 : 0.92)
    const high = h * top
    let y = h - base * 0.5
    let sway = 0
    while (y > h - high + crown * 1.9) {
      const up = clamp((h - y) / high)
      const r = (base + (crown - base) * up) * (0.66 + rand() * 0.5)
      sway = sway * 0.7 + (rand() - 0.5) * r * 0.9
      billow(x + sway, y, r)
      // shoulders on both sides, or the tower would look like beads on a string
      for (const side of [-1, 1]) if (rand() < 0.75) billow(x + sway + side * r * (0.55 + rand() * 0.55), y + (rand() - 0.3) * r * 0.9, r * (0.42 + rand() * 0.34))
      y -= r * (0.6 + rand() * 0.3)
    }
    billow(x + sway * 0.6, h - high + crown * 1.32, crown)
  }
  // the skirt: a row of low billows that joins the tops into one cloud
  const n = tall ? 6 : 9
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1)
    const r = (tall ? w * 0.15 : Math.min(h * 0.28, w * 0.1)) * (0.55 + 0.5 * Math.sin(t * Math.PI)) * (0.85 + rand() * 0.3)
    billow(w * (0.14 + t * 0.72), h - r * 0.42, r)
  }
  // the far, high ones first and the near, low ones over them
  billows.sort((a, b) => a.y - b.y + (b.r - a.r) * 0.4)
  const lx = light * 0.75
  const ly = -Math.sqrt(1 - lx * lx)
  const ramp = (v) => (v > 0.66 ? mix(tone.body, tone.lit, (v - 0.66) / 0.34) : v > 0.36 ? mix(tone.turn, tone.body, (v - 0.36) / 0.3) : mix(tone.shade, tone.turn, v / 0.36))
  // twelve steps of tone are enough, and mixing them once is quicker than mixing them for every ball
  const steps = Array.from({ length: 13 }, (_, i) => ramp(i / 12))
  for (const b of billows) {
    const balls = [{ x: b.x, y: b.y, r: b.r * 0.92, z: 0 }]
    const n1 = 13
    for (let i = 0; i < n1; i++) {
      const a = (i / n1) * Math.PI * 2 + rand() * 0.4
      const d = b.r * (0.5 + rand() * 0.18)
      const r = b.r * (0.36 + rand() * 0.16)
      const x = b.x + Math.cos(a) * d
      const y = b.y + Math.sin(a) * d
      balls.push({ x, y, r, z: 1 })
      if (r < 5) continue
      for (let j = 0; j < 4; j++) {
        const e = a + (rand() - 0.5) * 2.4
        balls.push({ x: x + Math.cos(e) * r * 0.72, y: y + Math.sin(e) * r * 0.72, r: r * (0.34 + rand() * 0.24), z: 2 })
      }
    }
    // and a few over the face of it, or it would be a ring
    for (let i = 0; i < 9; i++) {
      const a = rand() * Math.PI * 2
      const d = b.r * 0.55 * Math.sqrt(rand())
      balls.push({ x: b.x + Math.cos(a) * d, y: b.y + Math.sin(a) * d, r: b.r * (0.22 + rand() * 0.2), z: 1.5 })
    }
    balls.sort((p, q) => p.y - q.y + (p.z - q.z) * b.r * 0.12)
    for (const p of balls) {
      const v = clamp(0.56 + 0.46 * (((p.x - b.x) * lx + (p.y - b.y) * ly) / b.r) + (rand() - 0.5) * 0.08)
      const k = Math.round(v * 12)
      ball(c, p.x, p.y, p.r, light, steps[Math.min(12, k + 2)], steps[k], steps[Math.max(0, k - 2)])
    }
  }

  // shade gathers at the foot and on the side away from the sun
  c.globalCompositeOperation = 'source-atop'
  let g = c.createLinearGradient(0, h * (tall ? 0.3 : 0.25), 0, h)
  g.addColorStop(0, css(tone.shade, 0))
  g.addColorStop(1, css(tone.shade, 0.5))
  c.fillStyle = g
  c.fillRect(-w, -h, w * 3, h * 3)
  if (light) {
    g = c.createLinearGradient(light > 0 ? w * 0.75 : w * 0.25, 0, light > 0 ? 0 : w, h * 0.3)
    g.addColorStop(0, css(tone.shade, 0))
    g.addColorStop(1, css(tone.shade, 0.26))
    c.fillStyle = g
    c.fillRect(-w, -h, w * 3, h * 3)
  }
  // and the foot itself is nearly flat
  c.globalCompositeOperation = 'destination-out'
  const soft = Math.min(16, h * 0.09)
  g = c.createLinearGradient(0, h - soft, 0, h + 1)
  g.addColorStop(0, 'rgba(0,0,0,0)')
  g.addColorStop(1, 'rgba(0,0,0,1)')
  c.fillStyle = g
  c.fillRect(-w, h - soft, w * 3, h * 3)
  c.globalCompositeOperation = 'source-over'
}

// A rippled row: one small lozenge for every letter, and a gap for every space.
function ripple(c, w, h, rand, { letters, light, tone, size }) {
  const step = Math.min(size, w / Math.max(1, letters.length))
  const run = step * letters.length
  const bow = Math.min(h * 0.34, run * 0.05)
  letters.forEach((on, i) => {
    if (!on) return
    const t = letters.length > 1 ? i / (letters.length - 1) : 0.5
    const x = w - run + step * (i + 0.5) + (rand() - 0.5) * step * 0.12
    const y = h * 0.5 - Math.sin(t * Math.PI) * bow + bow * 0.5 + (rand() - 0.5) * h * 0.14
    const rx = step * (0.5 + rand() * 0.1)
    const ry = Math.min(h * 0.34, step * 0.62) * (0.72 + rand() * 0.38)
    c.save()
    c.translate(x, y)
    c.transform(1, -0.1, -0.28, 1, 0, 0)
    c.scale(1, ry / rx)
    puff(c, 0, rx * 0.16, rx * 1.12, light, { lit: tone.shade, body: tone.shade, turn: tone.shade }, 0.5)
    for (let k = 0; k < 7; k++) {
      const a = rand() * Math.PI * 2
      const d = rx * 0.42 * Math.sqrt(rand())
      puff(c, Math.cos(a) * d, Math.sin(a) * d - rx * 0.1, rx * (0.44 + rand() * 0.24), light, tone, 0.62)
    }
    c.restore()
  })
}

// A high streak: ice falling out of a small bright head and combed sideways by the wind. One lock of hair for every part.
function streak(c, w, h, rand, { parts, light, tone }) {
  const locks = Math.max(1, parts)
  const flip = light < 0
  c.save()
  if (flip) {
    c.translate(w, 0)
    c.scale(-1, 1)
  }
  c.lineCap = 'round'
  for (let k = 0; k < locks; k++) {
    // the locks follow one another along the streak, each trailing to the left and a little down
    const t = locks === 1 ? 0 : k / (locks - 1)
    const hx = w * (1 - t * 0.42)
    const hy = h * (0.26 + 0.2 * t) + (rand() - 0.5) * h * 0.16
    const len = Math.min(hx, w * (0.58 + rand() * 0.2))
    const drop = h * (0.18 + rand() * 0.2)
    const spread = h * (0.16 + rand() * 0.08)
    const hairs = 120
    for (let i = 0; i < hairs; i++) {
      const o = (rand() + rand() + rand()) / 1.5 - 1
      const wide = i % 6 === 0
      const start = rand() * 0.5
      const l = len * (1 - start) * (0.5 + rand() * 0.5)
      const x0 = hx - start * len
      const x1 = x0 - l
      const y0 = hy + o * spread * (0.5 + start) + drop * start ** 1.5
      const y1 = hy + o * spread * 1.5 + drop * ((hx - x1) / len) ** 1.5
      const g = c.createLinearGradient(x0, 0, x1, 0)
      const a = wide ? 0.035 + rand() * 0.04 : 0.06 + rand() * 0.12
      const warm = mix(tone.lit, tone.turn, clamp(0.45 + o * 0.7))
      g.addColorStop(0, css(tone.lit, 0))
      g.addColorStop(0.22, css(mix(tone.lit, warm, 0.4), a * 1.2))
      g.addColorStop(0.55, css(warm, a))
      g.addColorStop(1, css(tone.turn, 0))
      c.strokeStyle = g
      c.lineWidth = wide ? h * (0.06 + rand() * 0.1) : 0.5 + rand() * 1.5
      c.beginPath()
      c.moveTo(x0, y0 - (start < 0.12 ? h * 0.05 : 0))
      c.bezierCurveTo(x0 - l * 0.12, y0 - h * 0.02, x0 - l * 0.45, y0 + (y1 - y0) * 0.25, x1, y1)
      c.stroke()
    }
  }
  c.restore()
}

// Mist: a bank of thin flat layers, each fading out at its ends, thickest low down
function mist(c, w, h, rand, { tone }) {
  for (let i = 0; i < 26; i++) {
    const low = rand() ** 0.7
    const rx = w * (0.12 + rand() * 0.3)
    const x = w * 0.5 + (rand() - 0.5) * (w - rx * 1.6)
    const y = h * (0.12 + 0.76 * low)
    const ry = h * (0.05 + rand() * 0.13)
    c.save()
    c.translate(x, y)
    c.scale(1, ry / rx)
    const g = c.createRadialGradient(0, 0, 0, 0, 0, rx)
    const col = rand() < 0.6 ? tone.lit : tone.body
    const a = 0.16 + rand() * 0.2
    g.addColorStop(0, css(col, a))
    g.addColorStop(0.45, css(col, a * 0.62))
    g.addColorStop(0.8, css(col, a * 0.12))
    g.addColorStop(1, css(col, 0))
    c.fillStyle = g
    c.beginPath()
    c.arc(0, 0, rx, 0, Math.PI * 2)
    c.fill()
    c.restore()
  }
}

const PAINTERS = { heap, ripple, streak, mist }

// Gives the finished cloud and a much smaller copy, which looks blurred when it is drawn large: a cloud gathers out of that.
export function paint(kind, w, h, seed, options, scale) {
  const [el, c] = sheet(w, h, scale)
  PAINTERS[kind](c, w, h, chance(seed), options)
  const dim = document.createElement('canvas')
  const by = Math.max(2, Math.round((kind === 'ripple' ? 5 : 11) * scale))
  dim.width = Math.max(4, Math.round(el.width / by))
  dim.height = Math.max(4, Math.round(el.height / by))
  const d = dim.getContext('2d')
  d.imageSmoothingQuality = 'high'
  // in two steps, or the small copy would miss most of the picture
  const half = document.createElement('canvas')
  half.width = Math.max(4, Math.round(el.width / 3))
  half.height = Math.max(4, Math.round(el.height / 3))
  half.getContext('2d').drawImage(el, 0, 0, half.width, half.height)
  d.drawImage(half, 0, 0, dim.width, dim.height)
  return { sharp: el, soft: dim }
}
