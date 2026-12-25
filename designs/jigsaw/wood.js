// An oak table top, drawn once on a canvas and used as a repeating tile.
import { dice } from './cut'

const rgb = (hex) => {
  const h = hex.length === 4 ? [...hex.slice(1)].map((c) => c + c).join('') : hex.slice(1)
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16))
}

export function wood(oak) {
  const W = 1500
  const H = 900
  const c = document.createElement('canvas')
  c.width = W
  c.height = H
  const g = c.getContext('2d')
  if (!g) return ''
  const rnd = dice(90210)
  const base = rgb(oak)
  const tone = (k, a = 1) => `rgba(${base.map((v) => Math.round(Math.min(255, v * k))).join(',')},${a})`
  const planks = 5
  const ph = H / planks
  for (let p = 0; p < planks; p++) {
    const y0 = p * ph
    g.save()
    g.beginPath()
    g.rect(0, y0, W, ph)
    g.clip()
    g.fillStyle = tone(rnd.between(0.95, 1.05))
    g.fillRect(0, y0, W, ph)
    // grain: long lines that swell round a knot, and meet themselves at the tile's edge
    const kx = rnd.between(0.2, 0.8) * W
    const ky = y0 + rnd.between(0.3, 0.7) * ph
    const wave = rnd.between(3, 9)
    const phase = rnd() * 7
    for (let i = 0; i < 46; i++) {
      const y = y0 + (i / 45) * ph + rnd.between(-2, 2)
      const side = y < ky ? -1 : 1
      const pull = 24 * Math.exp(-Math.abs(y - ky) / 26)
      g.beginPath()
      for (let x = 0; x <= W; x += 20) {
        const t = (x / W) * Math.PI * 2
        const yy = y + Math.sin(t + phase) * wave + Math.sin(t * 3 + phase * 2) * wave * 0.25 + side * pull * Math.exp(-(((x - kx) / 90) ** 2))
        if (x) g.lineTo(x, yy)
        else g.moveTo(x, yy)
      }
      g.strokeStyle = tone(rnd() < 0.24 ? 1.12 : 0.72, rnd.between(0.06, 0.2))
      g.lineWidth = rnd.between(0.7, 3.4)
      g.stroke()
    }
    // pores
    for (let i = 0; i < 420; i++) {
      const x = rnd() * W
      const y = y0 + rnd() * ph
      g.fillStyle = tone(0.6, rnd.between(0.08, 0.26))
      g.fillRect(x, y, rnd.between(6, 26), 1)
    }
    g.fillStyle = tone(0.5, 0.75)
    g.fillRect(0, y0, W, 2)
    g.fillStyle = tone(1.2, 0.45)
    g.fillRect(0, y0 + 2, W, 1.5)
    const jx = Math.floor(rnd() * W)
    g.fillStyle = tone(0.5, 0.65)
    g.fillRect(jx, y0, 2, ph)
    g.fillStyle = tone(1.2, 0.35)
    g.fillRect(jx + 2, y0, 1.5, ph)
    g.restore()
  }
  return c.toDataURL('image/jpeg', 0.82)
}
