// The same currents with nothing moving: streamlines, drawn once. A second drawing in the light's
// colours lies exactly on top and shows only inside the pool, so moving the light moves a mask.
// It answers to the same calls as the dust, and it stands in for it when WebGL is missing.
import { alongAt, CELLS, idAt, random, rest } from './currents'

const GAP = 24 // between the starts of two lines
const STEP = 6

function trace({ grid, w, h }, seed) {
  const rand = random(seed)
  const lines = []
  for (let y = GAP / 2; y < h; y += GAP)
    for (let x = GAP / 2; x < w; x += GAP) {
      let px = x + (rand() - 0.5) * GAP
      let py = y + (rand() - 0.5) * GAP
      const pts = [[px, py]]
      const c0 = Math.round(py / CELLS) * grid.cols + Math.round(px / CELLS)
      const show = grid.show[c0]
      if (!(show > 0.16)) continue
      const steps = 5 + Math.round(rand() * 6)
      let [ux, uy] = [0, 0]
      for (let k = 0; k < steps; k++) {
        const [i, j] = [Math.floor(px / CELLS), Math.floor(py / CELLS)]
        const [fx, fy] = [px / CELLS - i, py / CELLS - j]
        const c = j * grid.cols + i
        const mix = (f) => (f[c] * (1 - fx) + f[c + 1] * fx) * (1 - fy) + (f[c + grid.cols] * (1 - fx) + f[c + grid.cols + 1] * fx) * fy
        const [vx, vy] = [mix(grid.vx), mix(grid.vy)]
        const v = Math.hypot(vx, vy)
        // a line ends where the words begin, and where two currents meet head on
        if (!v || !(mix(grid.show) > 0.12) || (vx * ux + vy * uy) / v < (k ? 0.7 : -1)) break
        ;[ux, uy] = [vx / v, vy / v]
        px += ux * STEP
        py += uy * STEP
        if (px < 0 || py < 0 || px > w || py > h) break
        pts.push([px, py])
      }
      if (pts.length > 2) lines.push({ pts, show, tint: grid.tint[c0] > 0.5 ? 'warm' : 'cool', id: grid.id[c0] })
    }
  return lines
}

export function createStill(holder, glow, { colors, seed, onLit }) {
  const base = document.createElement('canvas')
  const over = document.createElement('canvas')
  holder.append(base, over)
  let now = null
  let lines = []
  let lit = -1

  const size = (canvas) => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    canvas.width = Math.round(now.w * dpr)
    canvas.height = Math.round(now.h * dpr)
    const ctx = canvas.getContext('2d')
    if (!ctx) return null
    ctx.scale(dpr, dpr)
    ctx.lineCap = 'round'
    return ctx
  }

  // each line fades in from its tail, which is how it tells its direction
  function draw(canvas, tone, strength, width) {
    const ctx = size(canvas)
    if (!ctx) return
    ctx.lineWidth = width
    const batches = new Map()
    for (const l of lines) {
      const colour = tone(l)
      const parts = 3
      for (let k = 0; k < parts; k++) {
        const key = `${colour}|${(((k + 1) / parts) * (l.show > 0.7 ? 1 : l.show > 0.4 ? 0.7 : 0.45)).toFixed(2)}`
        if (!batches.has(key)) batches.set(key, new Path2D())
        const path = batches.get(key)
        const a = Math.floor((k * (l.pts.length - 1)) / parts)
        const b = Math.floor(((k + 1) * (l.pts.length - 1)) / parts)
        path.moveTo(...l.pts[a])
        for (let i = a + 1; i <= b; i++) path.lineTo(...l.pts[i])
      }
    }
    for (const [key, path] of batches) {
      const [colour, alpha] = key.split('|')
      ctx.strokeStyle = colour
      ctx.globalAlpha = Number(alpha) * strength
      ctx.stroke(path)
    }
  }
  const under = () => draw(base, (l) => (lit >= 0 && l.id === lit ? colors[l.tint] : colors.unlit), 1, 1)

  function move(x, y) {
    over.style.setProperty('--x', `${x.toFixed(1)}px`)
    over.style.setProperty('--y', `${y.toFixed(1)}px`)
    glow.style.transform = `translate3d(${x}px,${y}px,0)`
    glow.style.opacity = 1
    const id = idAt(now, x, y)
    if (id < 0 || id === lit) return
    lit = id
    under()
    onLit(id, alongAt(now.streams[id], x, y))
  }

  return {
    wake(next) {
      now = next
      lit = -1
      lines = trace(next, seed)
      under()
      draw(over, (l) => colors[l.tint], 1, 1.4)
      move(...rest(next, 0, next.streams.length ? 0.5 : 0.86))
    },
    hold: (x, y) => now && move(x, y),
    release() {},
    aim: (i) => now && i !== null && now.streams[i] && move(...rest(now, i, 0.5)),
    pause() {},
    stop() {
      base.remove()
      over.remove()
    },
  }
}
