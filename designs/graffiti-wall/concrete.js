// The wall itself: board-marked concrete, poured in lifts against rough planks, with everything the weather has done to it since.
// It is painted in strips as they come near the window, and a strip is thrown away again when it is far off.
import { TAU, blend, clamp, mix, randomFrom, rgba, sheet } from './draw'

const N = 256
let cloudy = null // noise that tiles, made once: soft patches in one sheet, fine grain in the other
let grainy = null

function noise() {
  if (cloudy) return
  const rnd = randomFrom('concrete')
  const field = (cells) => {
    const g = Array.from({ length: cells * cells }, rnd)
    return (x, y) => {
      const [u, v] = [(x / N) * cells, (y / N) * cells]
      const [i, j] = [Math.floor(u), Math.floor(v)]
      const [f, h] = [u - i, v - j].map((t) => t * t * (3 - 2 * t))
      const at = (a, b) => g[(b % cells) * cells + (a % cells)]
      return mix(mix(at(i, j), at(i + 1, j), f), mix(at(i, j + 1), at(i + 1, j + 1), f), h)
    }
  }
  const layers = [4, 8, 16, 32, 64].map(field)
  const make = (value) => {
    const s = sheet(N, N)
    const d = s.x.createImageData(N, N)
    for (let y = 0; y < N; y++)
      for (let x = 0; x < N; x++) {
        const v = value(x, y) // -1 dark … 1 light
        const i = (y * N + x) * 4
        d.data[i] = d.data[i + 1] = d.data[i + 2] = v > 0 ? 255 : 0
        d.data[i + 3] = clamp(Math.abs(v)) * 255
      }
    s.x.putImageData(d, 0, 0)
    return s.c
  }
  cloudy = make((x, y) => (layers.reduce((a, f, i) => a + f(x, y) * [0.42, 0.26, 0.16, 0.1, 0.06][i], 0) - 0.5) * 3)
  grainy = make(() => (rnd() + rnd() - 1) * 0.9)
}

const PLANK = 112

// Everything on the bare wall, decided once for its whole length.
export function survey({ w, h, seed, narrow, rtl, words }) {
  const rnd = randomFrom(`${seed}/wall`)
  const lift = narrow ? 760 : 1180 // from one pour to the next
  const joints = []
  for (let x = lift * (0.35 + rnd() * 0.3); x < w; x += lift * (0.9 + rnd() * 0.2)) joints.push(x)
  const planks = []
  for (let y = -Math.round(rnd() * 20) * 2; y < h; y += PLANK) planks.push({ y, tone: (rnd() - 0.5) * 2, slide: Math.round(rnd() * 450) * 2 })
  const holes = []
  const across = narrow ? 380 : 590
  for (let x = across * 0.4; x < w; x += across) for (let y = PLANK * 1.5; y < h - 120; y += PLANK * 3) if (rnd() < 0.86) holes.push({ x: x + (rnd() - 0.5) * 8, y: y + (rnd() - 0.5) * 6, r: 10.5 + rnd() * 2, rust: rnd() < 0.4 })
  const stains = []
  for (let x = rnd() * 80; x < w; x += 40 + rnd() * 190) stains.push({ x, y: -10, w: 6 + rnd() * rnd() * 90, l: 90 + rnd() * rnd() * h * 0.62, a: 0.07 + rnd() * 0.13 })
  holes.forEach((o) => rnd() < 0.7 && stains.push({ x: o.x, y: o.y + 6, w: 7 + rnd() * 12, l: 60 + rnd() * 240, a: 0.09 + rnd() * 0.12, rust: o.rust }))
  // where somebody has rolled grey over older paint, and what still shows of it
  const buffs = []
  const area = (w * h) / 1e6
  for (let i = 0; i < area * 1.3; i++) buffs.push({ x: rnd() * w, y: rnd() * h * 0.86, w: 150 + rnd() * 330, h: 90 + rnd() * 200, tone: rnd(), turn: (rnd() - 0.5) * 0.03 })
  const ghosts = []
  for (let i = 0; i < area * 1.5; i++) ghosts.push({ x: rnd() * w, y: rnd() * h * 0.9, r: 40 + rnd() * 90, c: Math.floor(rnd() * 3), a: 0.07 + rnd() * 0.12 })
  const cracks = []
  for (let i = 0; i < area * 0.55; i++) {
    let [x, y, a] = [rnd() * w, h * (0.35 + rnd() * 0.6), -Math.PI / 2 + (rnd() - 0.5)]
    const p = [[x, y]]
    for (let k = 0; k < 14 + rnd() * 16; k++) {
      a += (rnd() - 0.5) * 0.9
      p.push([(x += Math.cos(a) * 11), (y += Math.sin(a) * 11)])
    }
    cracks.push(p)
  }
  const pits = Array.from({ length: Math.round(area * 260) }, () => [rnd() * w, rnd() * h, 0.6 + rnd() * rnd() * 2.6])
  const weeds = []
  for (let x = rnd() * 200; x < w; x += 90 + rnd() * 420) weeds.push({ x, n: 4 + Math.floor(rnd() * 8), r: 12 + rnd() * 26, s: rnd() })
  // the far end turns a corner, with a downpipe beside it
  const corner = narrow ? 0 : 130
  // nothing dark behind the places where words will be sprayed or written
  const clear = (x0, y0, x1, y1) => !words.some((b) => x1 > b.x && x0 < b.x + b.w && y1 > b.y && y0 < b.y + b.h)
  const seams = joints.map((j) => [0, 60, -60, 120, -120, 190, -190, 260, -260].map((d) => j + d).find((x) => clear(x - 8, 0, x + 8, h))).filter(Boolean)
  const open = {
    joints: seams,
    holes: holes.filter((o) => clear(o.x - 14, o.y - 14, o.x + 14, o.y + 14)),
    cracks: cracks.filter((p) => p.every(([x, y]) => clear(x, y, x, y))),
    stains: stains.filter((r) => !r.rust || clear(r.x - 8, r.y, r.x + 8, r.y + r.l)),
    pits: pits.filter(([x, y, r]) => r < 1.3 || clear(x, y, x, y)),
  }
  return { w, h, rtl, corner, ...open, planks, buffs, ghosts, weeds, seed }
}

// Paints the strip of the wall from (x0, y0) on to a sheet.
export function paintConcrete(s, wall, x0, y0, c) {
  noise()
  const { x, w, h } = s
  const near = (a, b, pad = 0) => a < x0 + w + pad && b > x0 - pad
  x.save()
  x.fillStyle = c.concrete
  x.fillRect(0, 0, w, h)
  x.translate(-x0, -y0)
  x.imageSmoothingQuality = 'high'

  // the grain of the planks, pressed into the concrete
  const tile = (img, tw, th, a, ox = 0, oy = 0) => {
    x.globalAlpha = a
    for (let ty = Math.floor((y0 - oy) / th) * th + oy; ty < y0 + h; ty += th) for (let tx = Math.floor((x0 - ox) / tw) * tw + ox; tx < x0 + w; tx += tw) x.drawImage(img, tx, ty, tw, th)
    x.globalAlpha = 1
  }
  for (const p of wall.planks) {
    if (p.y > y0 + h || p.y + PLANK < y0) continue
    x.save()
    x.beginPath()
    x.rect(x0, p.y, w, PLANK)
    x.clip()
    x.fillStyle = p.tone > 0 ? `rgba(255,252,244,${p.tone * 0.09})` : rgba(c.damp, -p.tone * 0.34)
    x.fillRect(x0, p.y, w, PLANK)
    tile(cloudy, 1500, 74, 0.13, p.slide, p.y)
    tile(cloudy, 2300, 24, 0.09, p.slide * 2, p.y)
    x.restore()
  }
  tile(cloudy, 1130, 1130, 0.16, 170, 60)
  tile(cloudy, 410, 410, 0.1, 40, 90)

  // paint from other years, rolled over in greys that never quite match
  for (const g of wall.ghosts) {
    if (!near(g.x - g.r, g.x + g.r)) continue
    const f = x.createRadialGradient(g.x, g.y, 0, g.x, g.y, g.r)
    f.addColorStop(0, rgba([c.pink, c.teal, c.yellow][g.c], g.a))
    f.addColorStop(1, rgba([c.pink, c.teal, c.yellow][g.c], 0))
    x.fillStyle = f
    x.fillRect(g.x - g.r, g.y - g.r, g.r * 2, g.r * 2)
  }
  for (const b of wall.buffs) {
    if (!near(b.x, b.x + b.w, 20)) continue
    const rnd = randomFrom(`${wall.seed}/${b.x}`)
    x.save()
    x.translate(b.x, b.y)
    x.rotate(b.turn)
    x.fillStyle = rgba(blend(c.concrete, b.tone > 0.5 ? '#ffffff' : c.damp, 0.2 + b.tone * 0.12), 0.5)
    for (let i = 0; i * 34 < b.h; i++) x.fillRect((rnd() - 0.5) * 26, i * 34, b.w + (rnd() - 0.5) * 34, 36)
    x.restore()
  }

  // plank edges, and the joints between two pours
  for (const p of wall.planks) {
    if (p.y > y0 + h || p.y < y0 - 4) continue
    x.fillStyle = rgba(c.ink, 0.16)
    x.fillRect(x0, p.y, w, 1.4)
    x.fillStyle = 'rgba(255,255,255,.2)'
    x.fillRect(x0, p.y + 1.6, w, 1.2)
  }
  for (const j of wall.joints) {
    if (!near(j, j, 60)) continue
    const f = x.createLinearGradient(j - 46, 0, j + 46, 0)
    f.addColorStop(0, rgba(c.damp, 0))
    f.addColorStop(0.5, rgba(c.damp, 0.5))
    f.addColorStop(1, rgba(c.damp, 0))
    x.fillStyle = f
    x.fillRect(j - 46, y0, 92, h)
    x.fillStyle = rgba(c.ink, 0.5)
    x.fillRect(j - 1.4, y0, 2.8, h)
    x.fillStyle = 'rgba(255,255,255,.26)'
    x.fillRect(j + 1.6, y0, 1.5, h)
  }

  // rain
  for (const r of wall.stains) {
    if (!near(r.x - r.w, r.x + r.w)) continue
    const f = x.createLinearGradient(0, r.y, 0, r.y + r.l)
    const color = r.rust ? '#7b4a2a' : c.damp
    const a = r.rust ? r.a : r.a * 2.5
    f.addColorStop(0, rgba(color, a))
    f.addColorStop(0.5, rgba(color, a * 0.7))
    f.addColorStop(1, rgba(color, 0))
    x.fillStyle = f
    for (const k of [1, 0.62, 0.3]) {
      x.beginPath()
      x.moveTo(r.x - (r.w * k) / 2, r.y)
      x.lineTo(r.x + (r.w * k) / 2, r.y)
      x.quadraticCurveTo(r.x + r.w * k * 0.36, r.y + r.l * 0.6, r.x + r.w * k * 0.1, r.y + r.l * (0.8 + k * 0.2))
      x.quadraticCurveTo(r.x - r.w * k * 0.4, r.y + r.l * 0.7, r.x - (r.w * k) / 2, r.y)
      x.fill()
    }
  }

  for (const [px, py, pr] of wall.pits) {
    if (px < x0 - 4 || px > x0 + w + 4) continue
    x.fillStyle = rgba(c.ink, 0.34)
    x.beginPath()
    x.arc(px, py, pr, 0, TAU)
    x.fill()
    x.fillStyle = 'rgba(255,255,255,.22)'
    x.fillRect(px - pr * 0.6, py + pr, pr * 1.2, 0.8)
  }
  x.lineJoin = 'round'
  for (const p of wall.cracks) {
    if (!near(Math.min(...p.map((q) => q[0])), Math.max(...p.map((q) => q[0])))) continue
    for (const [d, a, lw] of [[1, 'rgba(255,255,255,.2)', 1], [0, rgba(c.ink, 0.42), 1.1]]) {
      x.beginPath()
      p.forEach(([px, py], i) => x[i ? 'lineTo' : 'moveTo'](px + d, py + d))
      x.strokeStyle = a
      x.lineWidth = lw
      x.stroke()
    }
  }
  // the holes the ties left, plugged a little below the surface
  for (const o of wall.holes) {
    if (!near(o.x - 20, o.x + 20)) continue
    x.beginPath()
    x.arc(o.x, o.y, o.r, 0, TAU)
    x.fillStyle = blend(c.damp, c.ink, 0.42)
    x.fill()
    x.beginPath()
    x.arc(o.x + 0.6, o.y + 2.6, o.r - 2.4, 0, TAU)
    x.fillStyle = blend(c.damp, c.ink, 0.12)
    x.fill()
    x.beginPath()
    x.arc(o.x, o.y, o.r + 0.6, 0.25, Math.PI - 0.25)
    x.strokeStyle = 'rgba(255,255,255,.42)'
    x.lineWidth = 1.4
    x.stroke()
  }

  tile(grainy, 256, 256, 0.13, 11, 7)

  // damp rising from the ground, a shadow under the coping, and the coping itself
  const f = x.createLinearGradient(0, wall.h - 330, 0, wall.h)
  f.addColorStop(0, rgba(c.damp, 0))
  f.addColorStop(0.55, rgba(c.damp, 0.55))
  f.addColorStop(1, rgba(blend(c.damp, '#3d4a35', 0.5), 0.95))
  x.fillStyle = f
  x.fillRect(x0, wall.h - 330, w, 330)
  const top = x.createLinearGradient(0, 26, 0, 74)
  top.addColorStop(0, rgba(c.ink, 0.5))
  top.addColorStop(1, rgba(c.ink, 0))
  x.fillStyle = top
  x.fillRect(x0, 26, w, 48)
  x.fillStyle = blend(c.concrete, '#ffffff', 0.34)
  x.fillRect(x0, 0, w, 26)
  tile(cloudy, 700, 200, 0.16)
  x.fillStyle = blend(c.damp, c.ink, 0.35)
  x.fillRect(x0, 23, w, 3)

  // the corner of the building, and its downpipe
  if (wall.corner) {
    const flip = (a, b) => (wall.rtl ? wall.w - a - b : a) // from the left end of a wall that starts there
    const ex = wall.w - 46
    if (near(flip(ex - 100, 160), flip(ex - 100, 160) + 160)) {
      x.fillStyle = rgba(blend(c.damp, c.ink, 0.45), 0.93)
      x.fillRect(flip(ex, 46), 0, 46, wall.h)
      x.fillStyle = 'rgba(255,255,255,.5)'
      x.fillRect(flip(ex - 3, 3), 26, 3, wall.h)
      const px = flip(ex - 74, 34)
      x.fillStyle = rgba(c.ink, 0.3)
      x.fillRect(px - 9, 26, 34, wall.h)
      const tube = (y, r, tall) => {
        const g = x.createLinearGradient(px - r, 0, px + 34 + r, 0)
        ;[[0, '#4a4d50'], [0.22, '#a9adb0'], [0.38, '#d9dcde'], [0.6, '#84888b'], [1, '#3b3e41']].forEach(([a, k]) => g.addColorStop(a, k))
        x.fillStyle = g
        x.fillRect(px - r, y, 34 + r * 2, tall)
      }
      tube(0, 0, wall.h)
      for (let y = 90; y < wall.h; y += 330) {
        tube(y, 5, 30)
        x.fillStyle = rgba(c.ink, 0.6)
        x.fillRect(px - 5, y + 29, 44, 2)
        x.fillRect(px - 5, y - 1, 44, 1.5)
      }
    }
  }

  // weeds along the foot
  for (const e of wall.weeds) {
    if (!near(e.x - 50, e.x + 50)) continue
    const rnd = randomFrom(`${wall.seed}/w${e.x}`)
    for (let i = 0; i < e.n; i++) {
      const lean = (rnd() - 0.5) * 1.7
      const r = e.r * (0.6 + rnd() * 0.7)
      x.beginPath()
      x.moveTo(e.x + i * 2.6 - 2, wall.h)
      x.quadraticCurveTo(e.x + i * 2.6, wall.h - r * 0.7, e.x + i * 2.6 + lean * r * 0.8, wall.h - r)
      x.quadraticCurveTo(e.x + i * 2.6 + 3, wall.h - r * 0.5, e.x + i * 2.6 + 3, wall.h)
      x.fillStyle = blend('#4d6238', '#93a05a', rnd())
      x.fill()
    }
  }
  x.restore()
}
