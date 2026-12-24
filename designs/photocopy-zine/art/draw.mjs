// Draws the halftone pictures of this design. Not part of the site: run it by hand to redraw them.
//   node designs/photocopy-zine/art/draw.mjs
// Each shape is painted in greys on a canvas, put through a coarse dot screen, worn a little,
// and saved with a see-through ground. outlines.json holds the line the scissors follow around it.
// Set CHROME to the browser's path if it is not in the usual place.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import puppeteer from 'puppeteer-core'

const dir = path.dirname(fileURLToPath(import.meta.url))
const browser = await puppeteer.launch({
  executablePath: process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  headless: 'new',
})
const page = await browser.newPage()
const made = await page.evaluate(() => {
  const TAU = Math.PI * 2
  const g = (t) => `rgb(${[0, 0, 0].map(() => Math.round(255 * (1 - t))).join()})` // tone 0 paper, 1 toner
  const lin = (c, x0, y0, x1, y1, ...stops) => {
    const l = c.createLinearGradient(x0, y0, x1, y1)
    stops.forEach((t, i) => l.addColorStop(i / (stops.length - 1), g(t)))
    return l
  }
  const rad = (c, x, y, r0, r1, ...stops) => {
    const l = c.createRadialGradient(x, y, r0, x, y, r1)
    stops.forEach((t, i) => l.addColorStop(i / (stops.length - 1), g(t)))
    return l
  }
  const poly = (c, pts, fill, line = 0) => {
    c.beginPath()
    pts.forEach((p, i) => (i ? c.lineTo(...p) : c.moveTo(...p)))
    c.closePath()
    if (fill !== undefined) {
      c.fillStyle = typeof fill === 'number' ? g(fill) : fill
      c.fill()
    }
    if (line) {
      c.lineWidth = line
      c.strokeStyle = g(1)
      c.lineJoin = 'round'
      c.stroke()
    }
  }
  const pathOf = (c, d, fill, line = 0) => {
    const p = new Path2D(d)
    if (fill !== undefined) {
      c.fillStyle = typeof fill === 'number' ? g(fill) : fill
      c.fill(p)
    }
    if (line) {
      c.lineWidth = line
      c.strokeStyle = g(1)
      c.lineJoin = c.lineCap = 'round'
      c.stroke(p)
    }
  }
  const spikes = (cx, cy, n, r0, r1, turn = -Math.PI / 2) =>
    Array.from({ length: n * 2 }, (_, i) => {
      const r = i % 2 ? r1 : r0
      const a = turn + (i / (n * 2)) * TAU
      return [cx + Math.cos(a) * r, cy + Math.sin(a) * r]
    })

  const shapes = {
    disc: [700, 700, (c) => {
      c.fillStyle = rad(c, 250, 230, 20, 500, 0.02, 0.2, 0.55, 0.92, 1)
      c.beginPath()
      c.arc(350, 350, 300, 0, TAU)
      c.fill()
    }],
    star: [700, 700, (c) => {
      const p = spikes(350, 370, 5, 330, 138)
      p.forEach((a, i) => {
        const b = p[(i + 1) % p.length]
        poly(c, [a, b, [350, 370]], i % 2 ? lin(c, ...a, 350, 370, 0.95, 0.6) : lin(c, ...a, 350, 370, 0.3, 0.05))
      })
      poly(c, p, undefined, 12)
    }],
    burst: [700, 700, (c) => {
      poly(c, spikes(350, 350, 18, 335, 215), rad(c, 350, 350, 60, 335, 0, 0.12, 0.45, 0.8, 1))
    }],
    cube: [700, 700, (c) => {
      const t = [350, 50], l = [80, 200], r = [620, 200], m = [350, 350], lb = [80, 500], rb = [620, 500], b = [350, 655]
      poly(c, [t, r, m, l], lin(c, 80, 200, 620, 200, 0.03, 0.28), 10)
      poly(c, [l, m, b, lb], lin(c, 80, 250, 350, 650, 0.35, 0.62), 10)
      poly(c, [r, m, b, rb], lin(c, 350, 350, 620, 500, 0.98, 0.78), 10)
    }],
    ring: [700, 700, (c) => {
      for (let i = 0; i < 720; i++) {
        const a = (i / 720) * TAU
        const t = 0.5 - 0.5 * Math.cos(a - Math.PI * 1.25)
        for (let k = 0; k < 22; k++) {
          const r = 170 + k * 7
          const round = Math.abs(k - 9) / 13
          c.fillStyle = g(Math.min(1, t * 0.85 + round * 0.35))
          c.beginPath()
          c.arc(350 + Math.cos(a) * r, 350 + Math.sin(a) * r, 5.5, 0, TAU)
          c.fill()
        }
      }
    }],
    bolt: [520, 760, (c) => {
      poly(c, [[300, 30], [70, 420], [235, 420], [170, 730], [455, 300], [285, 300], [420, 30]], lin(c, 100, 60, 420, 700, 0.05, 0.4, 0.95), 14)
    }],
    moon: [640, 700, (c) => {
      const ball = (x, y, r) => {
        const p = new Path2D()
        p.arc(x, y, r, 0, TAU)
        return p
      }
      c.fillStyle = g(1)
      c.fill(ball(330, 350, 300))
      c.save()
      c.clip(ball(330, 350, 290))
      c.fillStyle = lin(c, 40, 200, 460, 560, 0.05, 0.3, 0.7, 1)
      c.fillRect(0, 0, 640, 700)
      c.fillStyle = g(1)
      c.fill(ball(470, 325, 250))
      c.restore()
      c.globalCompositeOperation = 'destination-out'
      c.fill(ball(470, 325, 240))
      c.globalCompositeOperation = 'source-over'
    }],
    flower: [700, 700, (c) => {
      for (let i = 0; i < 11; i++) {
        c.save()
        c.translate(350, 350)
        c.rotate((i / 11) * TAU)
        c.beginPath()
        c.ellipse(0, -212, 66, 122, 0, 0, TAU)
        c.fillStyle = lin(c, 0, -90, 0, -335, 0.8, 0.25, 0.03)
        c.fill()
        c.lineWidth = 8
        c.strokeStyle = g(1)
        c.stroke()
        c.restore()
      }
      c.beginPath()
      c.arc(350, 350, 104, 0, TAU)
      c.fillStyle = rad(c, 320, 320, 5, 120, 0.45, 0.8, 1)
      c.fill()
    }],
    key: [820, 420, (c) => {
      c.beginPath()
      c.arc(200, 210, 165, 0, TAU)
      c.moveTo(252, 210)
      c.arc(180, 210, 72, 0, TAU, true)
      c.fillStyle = lin(c, 60, 60, 330, 360, 0.05, 0.45, 0.9)
      c.fill()
      c.lineWidth = 10
      c.strokeStyle = g(1)
      c.stroke()
      pathOf(c, 'M355 172H770V252H738V336H690V268H652V318H604V252H355Z', lin(c, 0, 160, 0, 340, 0.08, 0.55, 0.95), 10)
    }],
    scissors: [840, 520, (c) => {
      const blade = (s) => {
        c.save()
        c.translate(400, 260)
        c.scale(1, s)
        c.rotate(0.3)
        pathOf(c, 'M-40 -26 L400 -14 Q418 -4 396 8 L-40 30 Z', lin(c, 0, -26, 0, 30, 0.04, 0.35, 0.85), 9)
        c.beginPath()
        c.ellipse(-205, -14, 150, 84, -0.05, 0, TAU)
        c.ellipse(-212, -14, 100, 44, -0.05, 0, TAU, true)
        c.fillStyle = g(0.95)
        c.fill('evenodd')
        pathOf(c, 'M-70 -24 L-30 -26 L-30 30 L-72 24 Z', 0.95)
        c.restore()
      }
      blade(1)
      blade(-1)
      c.beginPath()
      c.arc(425, 260, 17, 0, TAU)
      c.fillStyle = g(0)
      c.fill()
      c.lineWidth = 9
      c.strokeStyle = g(1)
      c.stroke()
    }],
    envelope: [820, 560, (c) => {
      poly(c, [[40, 50], [780, 50], [780, 510], [40, 510]], lin(c, 40, 50, 780, 510, 0.04, 0.3), 12)
      poly(c, [[40, 510], [330, 270], [490, 270], [780, 510]], lin(c, 0, 270, 0, 510, 0.2, 0.6), 9)
      poly(c, [[40, 50], [410, 345], [780, 50]], lin(c, 0, 50, 0, 345, 0.92, 0.35), 12)
    }],
    hand: [860, 500, (c) => {
      poly(c, [[20, 128], [150, 118], [150, 436], [20, 426]], lin(c, 0, 118, 0, 436, 0.85, 1), 8)
      poly(c, [[150, 106], [222, 112], [222, 440], [150, 446]], lin(c, 0, 106, 0, 440, 0.02, 0.35), 10)
      c.beginPath()
      c.arc(186, 390, 11, 0, TAU)
      c.fillStyle = g(1)
      c.fill()
      // back of the hand and the pointing finger
      pathOf(c, 'M222 158 C300 128 380 126 460 140 L790 150 C846 154 846 226 790 228 L560 232 L545 420 C450 440 330 428 222 400 Z', lin(c, 0, 120, 0, 430, 0.02, 0.18, 0.5), 10)
      // the three folded fingers
      pathOf(c, 'M446 226 H574 C622 228 622 298 574 299 H440 C410 296 410 230 446 226 Z', lin(c, 0, 226, 0, 299, 0.05, 0.6), 10)
      pathOf(c, 'M440 299 H560 C604 301 604 364 558 365 H436 C408 362 408 302 440 299 Z', lin(c, 0, 299, 0, 365, 0.08, 0.68), 10)
      pathOf(c, 'M436 365 H536 C574 367 574 424 534 425 H434 C408 422 408 368 436 365 Z', lin(c, 0, 365, 0, 425, 0.12, 0.75), 10)
      // the thumb, laid along the top
      pathOf(c, 'M250 166 C290 96 350 58 430 52 L520 58 C566 64 562 118 518 120 L452 124 C420 132 396 158 372 184', lin(c, 250, 52, 420, 190, 0.02, 0.12, 0.4), 10)
      // the nail and a few creases
      pathOf(c, 'M806 166 C826 170 828 204 808 210', undefined, 7)
      pathOf(c, 'M612 150 q8 14 2 26 M300 330 q40 26 90 22 M290 362 q44 26 96 22', undefined, 6)
    }],
  }

  const noise = (seed) => () => {
    seed = (seed * 1664525 + 1013904223) >>> 0
    return seed / 4294967296
  }

  const out = {}
  for (const [name, [w, h, draw]] of Object.entries(shapes)) {
    const cv = Object.assign(document.createElement('canvas'), { width: w, height: h })
    const c = cv.getContext('2d', { willReadFrequently: true })
    draw(c)
    const im = c.getImageData(0, 0, w, h)
    const d = im.data
    const solid = new Uint8Array(w * h)
    const rnd = noise(name.length * 977 + w)
    // slow blotches where the toner did not take
    const bw = Math.ceil(w / 40) + 2
    const blot = Array.from({ length: bw * (Math.ceil(h / 40) + 2) }, rnd)
    const blotch = (x, y) => {
      const fx = x / 40, fy = y / 40, i = Math.floor(fx), j = Math.floor(fy), u = fx - i, v = fy - j
      const at = (a, b) => blot[b * bw + a]
      return (at(i, j) * (1 - u) + at(i + 1, j) * u) * (1 - v) + (at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u) * v
    }
    const PITCH = 17
    const k = TAU / (PITCH * Math.SQRT2)
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const i = (y * w + x) * 4
        const a = d[i + 3] / 255
        solid[y * w + x] = a > 0.5 ? 1 : 0
        const tone = 1 - d[i] / 255
        const screen = 0.5 + (Math.cos((x + y) * k) + Math.cos((x - y) * k)) / 4
        let ink = Math.max(0, Math.min(1, (tone - screen * 0.97) * 9 + 0.5))
        if (tone > 0.97) ink = 1
        ink *= a
        const b = blotch(x, y)
        if (rnd() < 0.012 + Math.max(0, b - 0.7) * 0.9) ink *= 0.15
        d[i] = d[i + 1] = d[i + 2] = 21
        d[i + 3] = Math.round(ink * 255)
      }
    c.putImageData(im, 0, 0)

    // the scissor line: from the middle outwards, a little past the last inked point
    const N = 34
    // the scissors go straight across the moon's hollow side
    const wide = name === 'moon' ? 40 : 4
    const cx = w / 2, cy = h / 2
    const far = Array.from({ length: N * 6 }, (_, n) => {
      const a = (n / (N * 6)) * TAU
      let last = 0
      for (let r = 0; r < Math.max(w, h); r += 2) {
        const x = Math.round(cx + Math.cos(a) * r), y = Math.round(cy + Math.sin(a) * r)
        if (x >= 0 && y >= 0 && x < w && y < h && solid[y * w + x]) last = r
      }
      return last
    })
    const line = Array.from({ length: N }, (_, n) => {
      let r = 0
      for (let j = -wide; j <= wide; j++) r = Math.max(r, far[(n * 6 + j + far.length) % far.length])
      r += 24 + rnd() * 12
      const a = (n / N) * TAU
      return [((cx + Math.cos(a) * r) / w) * 100, ((cy + Math.sin(a) * r) / h) * 100].map((v) => +v.toFixed(1))
    })
    out[name] = { url: cv.toDataURL('image/webp', 0.6), line, w, h }
  }

  // the dirty edge a copier leaves where the lid did not reach: solid at the top, breaking up downwards
  {
    const w = 1200, h = 90
    const cv = Object.assign(document.createElement('canvas'), { width: w, height: h })
    const c = cv.getContext('2d')
    const im = c.createImageData(w, h)
    const rnd = noise(4242)
    const wave = (x) => 20 + 7 * Math.sin((x / w) * TAU * 2) + 5 * Math.sin((x / w) * TAU * 5 + 1) + 4 * Math.sin((x / w) * TAU * 11 + 2)
    for (let x = 0; x < w; x++)
      for (let y = 0; y < h; y++) {
        const i = (y * w + x) * 4
        const past = (y - wave(x)) / 44
        im.data[i] = im.data[i + 1] = im.data[i + 2] = 21
        im.data[i + 3] = past < 0 || rnd() > 0.35 + past * 1.1 ? 255 : 0
      }
    c.putImageData(im, 0, 0)
    out.edge = { url: cv.toDataURL('image/webp', 0.6), w, h }
  }
  // a strip of dots that swell towards the foot, repeating sideways every 24 pixels
  {
    const w = 480, h = 480
    const cv = Object.assign(document.createElement('canvas'), { width: w, height: h })
    const c = cv.getContext('2d')
    const im = c.createImageData(w, h)
    const rnd = noise(77)
    const k = TAU / 24
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const i = (y * w + x) * 4
        const screen = 0.5 + (Math.cos((x + y) * k) + Math.cos((x - y) * k)) / 4
        const ink = Math.max(0, Math.min(1, ((y / h) * 0.82 - screen * 0.97) * 9 + 0.5))
        im.data[i] = im.data[i + 1] = im.data[i + 2] = 21
        im.data[i + 3] = rnd() < 0.012 ? 0 : Math.round(ink * 255)
      }
    c.putImageData(im, 0, 0)
    out.dots = { url: cv.toDataURL('image/webp', 0.6), w, h }
  }
  return out
})
await browser.close()

const outlines = {}
for (const [name, { url, line, w, h }] of Object.entries(made)) {
  fs.writeFileSync(path.join(dir, `${name}.webp`), Buffer.from(url.split(',')[1], 'base64'))
  if (line) outlines[name] = { ratio: +(w / h).toFixed(3), line }
}
fs.writeFileSync(path.join(dir, 'outlines.json'), JSON.stringify(outlines) + '\n')
console.log(Object.keys(made).join(' '))
