// The ground. Sand is a sheet of heights lying over a finished painting of damp earth and bones: the brush
// lowers the heights, and only the patch it touched is lit and painted again. Nothing runs while nothing moves.
import { drawFind, mix, rgb } from './drawings'
import { dice } from './model'

const CLEAR = 0.7 // a find this clear gets its tag
const BARE = 0.3 // sand lower than this no longer hides what is under it
const MOST = 1.8e6 // pixels in the painting, whatever the screen
const clamp = (v, a, b) => Math.max(a, Math.min(b, v))
const ease = (t) => t * t * (3 - 2 * t)

// soft random hills, `cell` pixels apart
function hills(w, h, cell, rnd) {
  const cols = Math.ceil(w / cell) + 2
  const v = Float32Array.from({ length: cols * (Math.ceil(h / cell) + 2) }, rnd)
  return (x, y) => {
    const [i, j] = [Math.floor(x / cell), Math.floor(y / cell)]
    const [u, t] = [ease(x / cell - i), ease(y / cell - j)]
    const k = i + j * cols
    return (v[k] * (1 - u) + v[k + 1] * u) * (1 - t) + (v[k + cols] * (1 - u) + v[k + cols + 1] * u) * t
  }
}

function sheet(w, h) {
  const c = document.createElement('canvas')
  c.width = Math.max(1, Math.round(w))
  c.height = Math.max(1, Math.round(h))
  return c
}

export function createDig({ canvas, dustCanvas, colors, still, onFound, onBrush }) {
  const ctx = canvas.getContext('2d')
  const air = dustCanvas.getContext('2d')
  if (!ctx || !air) return null
  const pal = Object.fromEntries(Object.entries(colors).map(([k, v]) => [k, rgb(v)]))
  let W, H, sc, w, h, wall, rough, sand, first, relief, ground, image, grain, streak, plan, finds, r
  let dirty = null
  let frame = 0
  let grains = []
  let job = null // the brush working by itself
  const blows = []
  const found = new Set()
  let quiet = false // while true, nothing is tagged

  const touch = (x0, y0, x1, y1) => {
    const d = [Math.max(0, Math.floor(x0)), Math.max(0, Math.floor(y0)), Math.min(W, Math.ceil(x1)), Math.min(H, Math.ceil(y1))]
    dirty = dirty ? [Math.min(d[0], dirty[0]), Math.min(d[1], dirty[1]), Math.max(d[2], dirty[2]), Math.max(d[3], dirty[3])] : d
    wake()
  }

  // Lights and paints one patch: sand where it still lies, and beside it the shadow it throws on the earth.
  function paint([x0, y0, x1, y1]) {
    if (x1 <= x0 || y1 <= y0) return
    const out = image.data
    const [near, far] = [Math.round(3 * sc), Math.round(8 * sc)]
    const [oNear, oFar] = [near * (W + 1), far * (W + 1)]
    const [sr, sg, sb] = pal.sand
    const step = Math.max(1, Math.round(sc))
    for (let y = y0; y < y1; y++) {
      for (let x = x0; x < x1; x++) {
        const i = y * W + x
        const p = i * 4
        const v = sand[i]
        const n = grain[((y & 255) << 8) | (x & 255)]
        let cov = 0
        if (v > 0.02) cov = clamp((v - relief[i] * 0.24 - 0.08 + (n - 0.5) * 0.24) * 5, 0, 1)
        let [gr, gg, gb] = [0, 0, 0]
        if (cov < 1) {
          let shade = 1
          if (x > wall.x0 + far && y > wall.y0 + far && x < wall.x1 && y < wall.y1) shade -= clamp((sand[i - oNear] - v) * 0.3, 0, 0.34) + clamp((sand[i - oFar] - v) * 0.22, 0, 0.24)
          gr = ground[p] * shade
          gg = ground[p + 1] * shade
          gb = ground[p + 2] * shade
        }
        if (cov > 0) {
          let slope = 0
          if (x > wall.x0 && y > wall.y0 && x < wall.x1 && y < wall.y1) {
            const [a, b, c, d] = [i + step, i - step, i + step * W, i - step * W]
            slope = sand[a] - sand[b] + sand[c] - sand[d] + (relief[a] - relief[b] + relief[c] - relief[d]) * 0.34
          }
          let lit = 0.96 + clamp(slope * 1.15, -0.34, 0.15) + (n - 0.5) * 0.13
          if (n > 0.982) lit -= 0.24
          else if (n < 0.014) lit += 0.13
          lit *= Math.min(wall[0][x], wall[1][y])
          gr += (sr * lit - gr) * cov
          gg += (sg * lit - gg) * cov
          gb += (sb * lit * (0.97 + lit * 0.03) - gb) * cov
        }
        out[p] = gr
        out[p + 1] = gg
        out[p + 2] = gb
      }
    }
    ctx.putImageData(image, 0, 0, x0, y0, x1 - x0, y1 - y0)
  }

  function paintEarth(g, rnd) {
    const { box } = plan
    const img = g.createImageData(W, H)
    const d = img.data
    const big = hills(W, H, 90 * sc, rnd)
    const small = hills(W, H, 14 * sc, rnd)
    const around = mix(pal.earth, pal.sand, 0.32)
    const [bx, by, bw, bh] = [box.x * sc, box.y * sc, box.w * sc, box.h * sc]
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        const i = (y * W + x) * 4
        const inside = x >= bx && y >= by && x < bx + bw && y < by + bh
        const n = grain[((y & 255) << 8) | (x & 255)]
        const l = 0.78 + big(x, y) * 0.2 + small(x, y) * 0.16 + (n - 0.5) * (inside ? 0.16 : 0.22)
        const c = inside ? pal.earth : around
        d[i] = c[0] * l
        d[i + 1] = c[1] * l
        d[i + 2] = c[2] * l
        d[i + 3] = 255
      }
    g.putImageData(img, 0, 0)
    g.save()
    g.scale(sc, sc)
    const css = (c, a) => `rgba(${c.map(Math.round).join(',')},${a})`
    // the cuts of a trowel, and a few stones
    g.save()
    g.beginPath()
    g.rect(box.x, box.y, box.w, box.h)
    g.clip()
    for (let i = 0; i < 60; i++) {
      const [x, y, len, a] = [box.x + rnd() * box.w, box.y + rnd() * box.h, 26 + rnd() * 60, -0.5 + rnd() * 0.5]
      g.strokeStyle = css(rnd() < 0.5 ? pal.ink : pal.sand, 0.05 + rnd() * 0.09)
      g.lineWidth = 1 + rnd() * 5
      g.beginPath()
      g.moveTo(x, y)
      g.quadraticCurveTo(x + Math.cos(a) * len * 0.5, y + Math.sin(a) * len * 0.5 - 6, x + Math.cos(a) * len, y + Math.sin(a) * len)
      g.stroke()
    }
    g.restore()
    const stone = (x, y, s) => {
      const a = rnd() * 3
      const c = mix(mix(pal.earth, pal.slate, rnd() * 0.7), pal.sand, rnd() * 0.5)
      g.fillStyle = css(pal.ink, 0.3)
      g.beginPath()
      g.ellipse(x + s * 0.3, y + s * 0.35, s, s * 0.72, a, 0, 6.3)
      g.fill()
      const l = g.createRadialGradient(x - s * 0.4, y - s * 0.4, 0, x, y, s * 1.1)
      l.addColorStop(0, css(mix(c, [255, 255, 255], 0.25), 1))
      l.addColorStop(1, css(mix(c, pal.ink, 0.3), 1))
      g.fillStyle = l
      g.beginPath()
      g.ellipse(x, y, s, s * 0.72, a, 0, 6.3)
      g.fill()
    }
    for (let i = 0; i < (w * h) / 2600; i++) {
      const [x, y, s] = [rnd() * w, rnd() * h, 0.7 + rnd() ** 5 * 5.5]
      stone(x, y, s)
    }
    // the cut edge of the square: the ground round it stands a little higher
    const cut = (x, y, cw, ch, gx, gy, a) => {
      const l = g.createLinearGradient(x, y, x + gx, y + gy)
      l.addColorStop(0, css(pal.ink, a))
      l.addColorStop(1, css(pal.ink, 0))
      g.fillStyle = l
      g.fillRect(x, y, cw, ch)
    }
    cut(box.x, box.y, box.w, 16, 0, 16, 0.55)
    cut(box.x, box.y, 16, box.h, 16, 0, 0.5)
    g.strokeStyle = css(pal.ink, 0.25)
    g.lineWidth = 1
    g.strokeRect(box.x, box.y, box.w, box.h)
    g.strokeStyle = css(pal.bone, 0.34)
    g.beginPath()
    g.moveTo(box.x + 1, box.y + box.h + 1.3)
    g.lineTo(box.x + box.w + 1.3, box.y + box.h + 1.3)
    g.lineTo(box.x + box.w + 1.3, box.y + 1)
    g.stroke()
    g.restore()
  }

  function build(next) {
    plan = next.plan
    ;[w, h, r] = [next.w, next.h, next.brush]
    sc = Math.min(2, Math.max(1, next.dpr), Math.sqrt(MOST / (w * h)))
    W = Math.round(w * sc)
    H = Math.round(h * sc)
    canvas.width = W
    canvas.height = H
    dustCanvas.width = Math.round(w)
    dustCanvas.height = Math.round(h)
    const { box } = plan
    const rnd = dice(`${next.seed} ground`)
    grain = Float32Array.from({ length: 65536 }, () => rnd())
    // neighbouring grains are a little alike, so that the sand is not plain noise
    for (let i = 0; i < 65536; i++) if (i % 3 === 0) grain[i] = (grain[i] + grain[(i + 1) & 65535]) / 2
    streak = Float32Array.from({ length: 256 }, () => rnd())
    for (let i = 1; i < 255; i++) streak[i] = (streak[i - 1] + streak[i] * 2 + streak[i + 1]) / 4

    // the bones, once on their own to know their shape, and once on the earth
    const bones = sheet(W, H)
    const b = bones.getContext('2d')
    b.scale(sc, sc)
    finds = []
    for (const [id, p] of plan.places) {
      const find = next.finds[id]
      if (find.clean) continue
      drawFind(b, find, p, pal)
      const reach = Math.hypot(p.w, p.h) * 0.62 + 4
      const size = 72
      const m = sheet(size, size).getContext('2d', { willReadFrequently: true })
      m.scale(size / (reach * 2), size / (reach * 2))
      m.translate(reach - p.x, reach - p.y)
      drawFind(m, find, p, pal)
      const alpha = m.getImageData(0, 0, size, size).data
      const samples = []
      for (let i = 0; i < size * size; i++)
        if (alpha[i * 4 + 3] > 120) {
          const [x, y] = [p.x - reach + (((i % size) + 0.5) / size) * reach * 2, p.y - reach + ((Math.floor(i / size) + 0.5) / size) * reach * 2]
          if (x > box.x + 2 && y > box.y + 2 && x < box.x + box.w - 2 && y < box.y + box.h - 2) samples.push(Math.round(y * sc) * W + Math.round(x * sc))
        }
      // the shape grown by a few pixels: what the last breath blows clean
      const wide = new Float32Array(size * size)
      const grow = Math.max(2, Math.round((7 / (reach * 2)) * size))
      for (let y = 0; y < size; y++)
        for (let x = 0; x < size; x++) {
          if (alpha[(y * size + x) * 4 + 3] < 120) continue
          for (let j = -grow; j <= grow; j++)
            for (let k = -grow; k <= grow; k++) {
              const [u, v] = [x + k, y + j]
              if (u < 0 || v < 0 || u >= size || v >= size) continue
              const near = clamp(1.25 - Math.hypot(j, k) / grow, 0, 1)
              if (near > wide[v * size + u]) wide[v * size + u] = near
            }
        }
      finds.push({ id, p, reach, samples: samples.filter((_, i) => i % Math.ceil(samples.length / 260 || 1) === 0), wide, size, clear: 0 })
    }
    // blurred by drawing it small and large again: the mound over each bone, and its shadow
    const soft = (k) => {
      const s = sheet(W / k, H / k)
      const c = s.getContext('2d')
      c.imageSmoothingQuality = 'high'
      c.drawImage(bones, 0, 0, s.width, s.height)
      return s
    }
    const blur = sheet(W, H)
    const bl = blur.getContext('2d', { willReadFrequently: true })
    bl.imageSmoothingQuality = 'high'
    bl.drawImage(soft(5 * sc), 0, 0, W, H)
    const wider = sheet(W, H).getContext('2d', { willReadFrequently: true })
    wider.imageSmoothingQuality = 'high'
    for (const k of [11, 15, 19]) {
      wider.globalAlpha = k === 11 ? 1 : 0.5
      wider.drawImage(soft(k * sc), 0, 0, W, H)
    }
    const mound = wider.getImageData(0, 0, W, H).data
    relief = new Float32Array(W * H)
    for (let i = 0; i < relief.length; i++) relief[i] = mound[i * 4 + 3] / 255

    const earth = sheet(W, H)
    const g = earth.getContext('2d', { willReadFrequently: true })
    paintEarth(g, rnd)
    bl.globalCompositeOperation = 'source-in'
    bl.fillStyle = `rgb(${pal.ink.join(',')})`
    bl.fillRect(0, 0, W, H)
    g.globalAlpha = 0.42
    g.drawImage(blur, 4 * sc, 5 * sc)
    g.drawImage(blur, 0, 0)
    g.globalAlpha = 1
    g.drawImage(bones, 0, 0)
    ground = g.getImageData(0, 0, W, H).data

    // the ground round the square stands higher and shades its near edges
    const shade = (n, at) => Float32Array.from({ length: n }, (_, i) => 1 - 0.3 * clamp(1 - (i / sc - at) / 13, 0, 1) ** 1.6)
    wall = Object.assign([shade(W, box.x), shade(H, box.y)], { x0: (box.x + 2.5) * sc, y0: (box.y + 2.5) * sc, x1: (box.x + box.w - 3) * sc, y1: (box.y + box.h - 3) * sc })
    // the sand: long low waves, thin where the wind has been
    first = new Float32Array(W * H)
    const wave = hills(W, H, 60 * sc, rnd)
    rough = hills(W, H, 9 * sc, rnd)
    const wind = hills(W, H, 130 * sc, rnd)
    const [bx, by, ex, ey] = [box.x * sc, box.y * sc, (box.x + box.w) * sc, (box.y + box.h) * sc]
    for (let y = Math.floor(by); y < ey; y++)
      for (let x = Math.floor(bx); x < ex; x++) {
        const edge = Math.min(x - bx, y - by, ex - x, ey - y) / sc
        const v = wave(x, y)
        const ripple = Math.sin((x * 0.35 + y) / (6.2 * sc) + v * 9) * 0.085 * wind(x, y)
        first[y * W + x] = (0.86 + v * 0.3 + rough(x, y) * 0.07 + ripple) * (edge < rough(x, y) * 5 - 1.5 ? 0 : 1)
      }
    for (const f of finds) {
      const { p } = f
      const tiny = next.finds[f.id].small
      if (tiny && rnd() < 0.5) continue
      const s = Math.min(p.w, p.h)
      const [a, k] = [rnd() * 6.28, tiny ? 0.2 : 0.34]
      const [cx, cy, rad] = [(p.x + Math.cos(a) * s * k) * sc, (p.y + Math.sin(a) * s * k) * sc, s * (tiny ? 0.42 : 0.36) * sc]
      hollow(first, cx, cy, rad, 0.17)
    }
    sand = next.cleared ? new Float32Array(W * H) : first.slice()
    for (const cell of plan.cells) if (cell.bare) scrape(cell)
    image = ctx.createImageData(W, H)
    image.data.fill(255)
    if (next.cleared) for (const f of finds) found.add(f.id)
    for (const f of finds) if (found.has(f.id)) uncoverNow(f)
    dirty = null
    paint([0, 0, W, H])
  }

  // lowers a round patch to `low`, with an uneven rim
  function hollow(to, cx, cy, rad, low) {
    for (let y = Math.max(0, Math.floor(cy - rad * 1.4)); y < Math.min(H, cy + rad * 1.4); y++)
      for (let x = Math.max(0, Math.floor(cx - rad * 1.4)); x < Math.min(W, cx + rad * 1.4); x++) {
        const d = Math.hypot(x - cx, y - cy) / rad + (rough(x, y) - 0.5) * 0.3
        const i = y * W + x
        const t = ease(clamp((1.3 - d) / 0.75, 0, 1))
        if (to[i] > low) to[i] += (low - to[i]) * t
      }
  }
  function scrape(c) {
    const pad = 5
    for (let y = Math.round((c.y + pad) * sc); y < (c.y + c.h - pad) * sc; y++)
      for (let x = Math.round((c.x + pad) * sc); x < (c.x + c.w - pad) * sc; x++) {
        const edge = Math.min(x / sc - c.x - pad, y / sc - c.y - pad, c.x + c.w - pad - x / sc, c.y + c.h - pad - y / sc) - rough(x, y) * 8
        sand[y * W + x] *= 1 - ease(clamp(edge / 9, 0, 1))
      }
  }

  // sand that lies on one find sinks away by `k`
  function thin(f, k) {
    const { p, reach, wide, size } = f
    const [x0, y0, x1, y1] = [Math.max(0, Math.floor((p.x - reach) * sc)), Math.max(0, Math.floor((p.y - reach) * sc)), Math.min(W, Math.ceil((p.x + reach) * sc)), Math.min(H, Math.ceil((p.y + reach) * sc))]
    for (let y = y0; y < y1; y++)
      for (let x = x0; x < x1; x++) {
        const u = clamp(((x / sc - p.x + reach) / (reach * 2)) * size - 0.5, 0, size - 1.01)
        const v = clamp(((y / sc - p.y + reach) / (reach * 2)) * size - 0.5, 0, size - 1.01)
        const [i, j] = [Math.floor(u), Math.floor(v)]
        const [s, t, q] = [u - i, v - j, j * size + i]
        const m = (wide[q] * (1 - s) + wide[q + 1] * s) * (1 - t) + (wide[q + size] * (1 - s) + wide[q + size + 1] * s) * t
        if (m) sand[y * W + x] *= 1 - m * k
      }
    return [x0, y0, x1, y1]
  }
  const uncoverNow = (f) => thin(f, 1)

  function dust(x, y, vx, vy, n) {
    if (still()) return
    for (let i = 0; i < n && grains.length < 900; i++) {
      const a = Math.random() * 6.28
      const s = 20 + Math.random() * 90
      grains.push({ x: x + (Math.random() - 0.5) * r, y: y + (Math.random() - 0.5) * r, vx: vx * 0.22 + Math.cos(a) * s, vy: vy * 0.22 + Math.sin(a) * s - 50, s: 1 + Math.random() * 1.6, c: Math.random(), t: 0, life: 380 + Math.random() * 220 })
    }
    wake()
  }

  // one stroke of the bristles. `low` is how far down it may go: a brush only held over the sand ruffles it.
  let travelled = 0
  function sweep(x0, y0, x1, y1, { low = 0, force = 0.34, radius = r, speed = 0 } = {}) {
    const len = Math.hypot(x1 - x0, y1 - y0)
    const n = Math.max(1, Math.ceil(len / (radius * 0.28)))
    const [dx, dy] = len ? [(x1 - x0) / len, (y1 - y0) / len] : [1, 0]
    const R = radius * sc
    const out = R * 1.28
    for (let k = 1; k <= n; k++) {
      const cx = (x0 + ((x1 - x0) * k) / n) * sc
      const cy = (y0 + ((y1 - y0) * k) / n) * sc
      for (let y = Math.max(0, Math.floor(cy - out)); y < Math.min(H, cy + out); y++)
        for (let x = Math.max(0, Math.floor(cx - out)); x < Math.min(W, cx + out); x++) {
          const i = y * W + x
          const v = sand[i]
          if (v <= low) continue
          const [ax, ay] = [x - cx, y - cy]
          const d = Math.sqrt(ax * ax + ay * ay) / R
          if (d < 1) {
            const hair = streak[(((ax * -dy + ay * dx) / sc) * 1.4 + 128) & 255]
            const cut = force * ease(clamp((1 - d) / 0.55, 0, 1)) * (0.35 + hair * 1.3)
            sand[i] = Math.max(low, v - cut)
          } else if (v > 0.5 && v < 1.35 && low === 0) sand[i] = v + 0.03 * (1.28 - d) * Math.max(0, (ax * dx + ay * dy) / R)
        }
    }
    touch(Math.min(x0, x1) * sc - out - 12 * sc, Math.min(y0, y1) * sc - out - 12 * sc, Math.max(x0, x1) * sc + out + 12 * sc, Math.max(y0, y1) * sc + out + 12 * sc)
    if (low === 0) {
      // twenty to forty grains to a stroke's length, more of them when it is quick
      travelled += len
      if (travelled > 26) {
        travelled = 0
        const { box } = plan
        if (x1 > box.x && y1 > box.y && x1 < box.x + box.w && y1 < box.y + box.h && sand[Math.round(y1 * sc) * W + Math.round(x1 * sc)] !== undefined) dust(x1, y1, dx * (120 + speed * 90), dy * (120 + speed * 90), Math.round(clamp(9 + speed * 9, 9, 22)))
      }
    }
  }

  function check(rect) {
    for (const f of finds) {
      if (found.has(f.id) || !f.samples.length) continue
      const { p, reach } = f
      if (rect && ((p.x + reach) * sc < rect[0] || (p.x - reach) * sc > rect[2] || (p.y + reach) * sc < rect[1] || (p.y - reach) * sc > rect[3])) continue
      let n = 0
      for (const i of f.samples) if (sand[i] < BARE) n++
      f.clear = n / f.samples.length
      if (f.clear >= CLEAR && !quiet) tag(f)
    }
  }

  function tag(f) {
    found.add(f.id)
    const { p } = f
    if (still()) {
      const d = uncoverNow(f)
      touch(d[0] - 12 * sc, d[1] - 12 * sc, d[2] + 12 * sc, d[3] + 12 * sc)
    } else {
      blows.push({ f, t: 0 })
      const n = Math.round(clamp(p.w / 4, 14, 44))
      for (let i = 0; i < 3; i++) dust(p.x + (Math.random() - 0.5) * p.w * 0.6, p.y + (Math.random() - 0.5) * p.h * 0.6, 170, -60, Math.round(n / 3))
    }
    // the ground gives way towards the next bone, so that the line can be followed
    const next = finds.find((x) => x.id === f.id + 1)
    if (next && plan.places.has(next.id) && f.p.follow && next.p.follow && !found.has(next.id)) {
      const [x, y] = [next.p.x + (p.x - next.p.x) * 0.3, next.p.y + (p.y - next.p.y) * 0.3]
      const rad = Math.min(next.p.w, next.p.h) * 0.3
      hollow(sand, x * sc, y * sc, rad * sc, 0.12)
      touch((x - rad * 2) * sc, (y - rad * 2) * sc, (x + rad * 2) * sc, (y + rad * 2) * sc)
    }
    onFound(f.id)
  }

  let before = 0
  function tick(now) {
    frame = 0
    const dt = Math.min(48, before ? now - before : 16)
    before = now
    if (job) {
      job.t += dt
      const t = clamp(job.t / job.time, 0, 1)
      const at = job.at(t)
      const n = Math.max(1, Math.ceil((t - job.last) / 0.02))
      for (let i = 1; i <= n; i++) {
        const q = job.at(job.last + ((t - job.last) * i) / n)
        if (!q.up) sweep(job.x, job.y, q.x, q.y, { force: job.force, radius: job.radius, speed: 0.6 })
        ;[job.x, job.y] = [q.x, q.y]
      }
      job.last = t
      onBrush(at.x, at.y, true)
      if (t >= 1 || job.stop?.()) {
        const { done } = job
        job = null
        done?.()
      }
    }
    for (let i = blows.length - 1; i >= 0; i--) {
      const b = blows[i]
      b.t += dt
      const d = thin(b.f, b.t > 300 ? 1 : 0.22)
      touch(d[0] - 12 * sc, d[1] - 12 * sc, d[2] + 12 * sc, d[3] + 12 * sc)
      if (b.t > 300) blows.splice(i, 1)
    }
    if (dirty) {
      const d = dirty
      dirty = null
      paint(d)
      check(d)
    }
    if (grains.length || air.dusty) {
      air.clearRect(0, 0, dustCanvas.width, dustCanvas.height)
      const s = dt / 1000
      grains = grains.filter((g) => (g.t += dt) < g.life)
      for (const g of grains) {
        g.vx += (46 - g.vx) * 2.6 * s // a light breeze from the left
        g.vy += 210 * s - g.vy * 1.6 * s
        g.x += g.vx * s
        g.y += g.vy * s
        const c = mix(pal.sand, g.c > 0.5 ? pal.bone : pal.earth, Math.abs(g.c - 0.5) * 1.3)
        air.fillStyle = `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${0.95 * (1 - (g.t / g.life) ** 2)})`
        air.fillRect(g.x, g.y, g.s, g.s)
      }
      air.dusty = grains.length > 0
    }
    if (job || blows.length || dirty || grains.length || air.dusty) wake()
    else before = 0
  }
  function wake() {
    if (!frame) frame = requestAnimationFrame(tick)
  }

  // to and fro over a rectangle, `rows` times
  const zigzag = (x, y, rw, rh, rows) => (t) => {
    const v = t * rows
    const k = Math.min(rows - 1, Math.floor(v))
    const u = v - k
    const go = ease(clamp(u / 0.94, 0, 1))
    return { x: x + rw * (k % 2 ? 1 - go : go), y: y + (rh * (k + u * 0.9)) / rows }
  }
  function work(area, { time, rows, radius, force = 0.75, done }) {
    const at = zigzag(area.x, area.y, area.w, area.h, rows)
    const s = at(0)
    finish()
    job = { t: 0, last: 0, time, at, radius, force, x: s.x, y: s.y, done }
    wake()
  }
  // the brush is put down where it is: whatever it was doing by itself is over
  function finish() {
    if (!job) return
    const { done } = job
    job = null
    done?.()
  }
  function level(c, low = 0) {
    // no sand is left standing against the edges of the square itself
    const { box } = plan
    const sides = [c.x < box.x + 1, c.y < box.y + 1, c.x + c.w > box.x + box.w - 1, c.y + c.h > box.y + box.h - 1]
    for (let y = Math.max(0, Math.round(c.y * sc)); y < Math.min(H, (c.y + c.h) * sc); y++)
      for (let x = Math.max(0, Math.round(c.x * sc)); x < Math.min(W, (c.x + c.w) * sc); x++) {
        const [l, t, r1, b] = [x / sc - c.x, y / sc - c.y, c.x + c.w - x / sc, c.y + c.h - y / sc]
        const edge = Math.min(sides[0] ? 99 : l, sides[1] ? 99 : t, sides[2] ? 99 : r1, sides[3] ? 99 : b) - rough(x, y) * 4
        const i = y * W + x
        sand[i] += (Math.min(sand[i], low) - sand[i]) * clamp((edge + 3) / 9, 0, 1)
      }
    touch((c.x - 12) * sc, (c.y - 12) * sc, (c.x + c.w + 12) * sc, (c.y + c.h + 12) * sc)
  }

  return {
    build,
    // the visitor's own brush
    stroke(x0, y0, x1, y1, down, speed) {
      if (job && down) finish()
      sweep(x0, y0, x1, y1, down ? { speed } : { low: 0.8, force: 0.1 })
    },
    clearCell(c, done) {
      const end = () => {
        level(c)
        done?.()
      }
      if (still()) return end()
      const rows = Math.max(3, Math.round(c.h / 46))
      work(c, { time: 210 * rows, rows, radius: (c.h / rows) * 0.8, done: end })
    },
    clearFind(id, done) {
      const f = finds.find((x) => x.id === id)
      if (!f || found.has(id)) return done?.()
      const { p } = f
      const [c, s] = [Math.abs(Math.cos(p.a)), Math.abs(Math.sin(p.a))]
      const [rw, rh] = [p.w * c + p.h * s, p.w * s + p.h * c]
      const { box } = plan
      const x = Math.max(box.x, p.x - rw / 2)
      const y = Math.max(box.y, p.y - rh / 2)
      const area = { x, y, w: Math.min(box.x + box.w, p.x + rw / 2) - x, h: Math.min(box.y + box.h, p.y + rh / 2) - y }
      const end = () => {
        if (!found.has(id)) tag(f)
        done?.()
      }
      if (still()) return end()
      const rows = Math.max(2, Math.round(area.h / 44))
      work(area, { time: 230 * rows, rows, radius: Math.max(16, (area.h / rows) * 0.85), force: 0.55, done: end })
    },
    clearAll(done) {
      const { box } = plan
      const end = () => {
        level(box)
        check(null)
        done?.()
      }
      if (still()) return end()
      work(box, { time: 2700, rows: 7, radius: (box.h / 7) * 0.78, force: 0.9, done: end })
    },
    bury() {
      finish()
      found.clear()
      blows.length = 0
      sand = first.slice()
      for (const c of plan.cells) if (c.bare) scrape(c)
      for (const f of finds) f.clear = 0
      touch(0, 0, W, H)
    },
    // the first stroke, to show what the brush is for: it stops while the find is still half hidden
    open(id, done) {
      const f = finds.find((x) => x.id === id)
      if (!f || found.has(id)) return done?.()
      const { p } = f
      const half = () => {
        let n = 0
        for (const i of f.samples) if (sand[i] < BARE) n++
        return n / f.samples.length > 0.56
      }
      const side = p.h * 0.14
      const [c, s] = [Math.cos(p.a), Math.sin(p.a)]
      const [from, to] = p.w > p.h * 2 ? [-0.5, 0.02] : [-0.62, 0.72]
      const at = (t) => {
        const u = p.w * (from + (to - from) * (t < 0.5 ? ease(t * 2) : 1 - ease(t * 2 - 1) * 0.8))
        const v = side * (t < 0.5 ? -1 : 0.7) + Math.sin(t * 9) * p.h * 0.05
        return { x: p.x + u * c - v * s, y: p.y + u * s + v * c }
      }
      const radius = clamp(p.h * 0.32, 14, 60)
      quiet = true
      const end = () => {
        quiet = false
        done?.()
      }
      const b = at(0)
      if (still()) {
        let [x, y] = [b.x, b.y]
        for (let i = 1; i <= 60 && !half(); i++) {
          const q = at(i / 60)
          sweep(x, y, q.x, q.y, { force: 0.5, radius })
          ;[x, y] = [q.x, q.y]
        }
        return end()
      }
      job = { t: 0, last: 0, time: 1500, at, radius, force: 0.5, x: b.x, y: b.y, stop: half, done: end }
      wake()
    },
    force(id) {
      const f = finds.find((x) => x.id === id)
      if (f && !found.has(id)) tag(f)
    },
    stop: finish,
    has: (id) => found.has(id),
    end() {
      cancelAnimationFrame(frame)
      frame = 1 // nothing wakes it again
      job = null
    },
  }
}
