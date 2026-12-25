// Draws one wedge of glass and copies it round between the mirrors.
import { SHAPES, arrange, css, tint, views } from './glass.js'

const TOP = -Math.PI / 2

export function createPainter(canvas) {
  const ctx = canvas.getContext('2d')
  if (!ctx) return null
  const wedge = document.createElement('canvas')
  const w = wedge.getContext('2d')
  const small = document.createElement('canvas')
  const sm = small.getContext('2d')
  const paths = SHAPES.map((x) => new Path2D(x.d))
  let R = 0
  let px = 1

  function size(width, dpr) {
    px = dpr
    const side = Math.round(width * dpr)
    if (canvas.width !== side) {
      canvas.width = canvas.height = side
      small.width = small.height = Math.max(8, Math.round(side / 14))
    }
    R = side / 2
  }

  function piece(item, half) {
    const { size: s, r, turn, colour, alpha, on } = item
    // lit from behind: pale at one end, its own colour, then deeper
    const g = w.createLinearGradient(-1, -0.6, 1, 0.6)
    g.addColorStop(0, css(tint(colour, 0, 0.13, 0.9), alpha))
    g.addColorStop(0.45, css(colour, alpha))
    g.addColorStop(1, css(tint(colour, 0, -0.1, 1.05), alpha))
    const scale = s * R
    for (const v of views(item, half)) {
      w.save()
      w.rotate(v.by)
      w.scale(1, v.flip)
      w.rotate(v.base)
      w.translate(r * R, 0)
      w.rotate(turn)
      w.scale(scale, scale)
      // mostly its own colour, and some light added on top: so it stays ruby or sapphire and still brightens an overlap
      w.fillStyle = g
      w.globalAlpha = 0.7 + 0.22 * on
      w.fill(paths[item.shape])
      w.globalCompositeOperation = 'screen'
      w.globalAlpha = 0.3
      w.fill(paths[item.shape])
      w.globalAlpha = 1
      w.lineJoin = 'round'
      w.lineWidth = (1.1 * px) / scale
      w.strokeStyle = css(tint(colour, 0, 0.24, 0.8), alpha * 0.6)
      w.stroke(paths[item.shape])
      if (on > 0.01) {
        w.globalCompositeOperation = 'source-over'
        w.lineWidth = (6.4 * px) / scale
        w.strokeStyle = `rgba(18,16,22,${0.72 * on})`
        w.stroke(paths[item.shape])
        w.lineWidth = (2.6 * px) / scale
        w.strokeStyle = `rgba(255,250,238,${on})`
        w.stroke(paths[item.shape])
      }
      w.restore()
    }
  }

  function fillWedge(scene) {
    const { half, ground, list } = scene
    const pad = Math.ceil(3 * px)
    const wide = Math.ceil(R + pad)
    const high = Math.ceil(R * Math.sin(Math.min(half, Math.PI / 2)) + pad * 2)
    if (wedge.width < wide || wedge.height < high || wedge.width > wide * 1.5) {
      wedge.width = wide
      wedge.height = Math.max(high, Math.ceil(R * 0.88))
    }
    w.setTransform(1, 0, 0, 1, 0, 0)
    w.globalCompositeOperation = 'source-over'
    w.clearRect(0, 0, wide, high)
    w.translate(0, pad)
    w.save()
    w.beginPath()
    w.moveTo(-pad * 4, 0)
    w.arc(0, 0, R + pad, -0.03 - pad / R, half + 0.03 + pad / R)
    w.closePath()
    w.clip()
    const g = w.createRadialGradient(0, 0, R * 0.42, 0, 0, R)
    g.addColorStop(0, css(ground[0]))
    g.addColorStop(1, css(ground[1]))
    w.fillStyle = g
    w.fillRect(0, -pad, wide, high)
    for (const item of list) piece(item, half)
    w.restore()
    return pad
  }

  // one copy of the wedge, from angle a to angle b of its own
  function copy(fill, pad, from, to, odd) {
    const over = 0.7 / R
    ctx.save()
    ctx.translate(0, -pad)
    ctx.beginPath()
    ctx.moveTo(0, pad)
    ctx.arc(0, pad, R, from - over, to + over)
    ctx.closePath()
    ctx.fillStyle = fill
    ctx.fill()
    if (odd) {
      // a mirror gives back a little less than it gets
      ctx.fillStyle = 'rgba(18,16,22,.1)'
      ctx.fill()
    }
    ctx.restore()
  }

  // `open` is the first moment only: one wedge at 0, all of them fanned out at 1
  function draw(glass, turn, open = 1, calm = 1) {
    if (!R) return
    const scene = arrange(glass, turn, calm)
    const { half } = scene
    const pad = fillWedge(scene)
    const fill = ctx.createPattern(wedge, 'no-repeat')
    ctx.setTransform(1, 0, 0, 1, 0, 0)
    ctx.globalCompositeOperation = 'source-over'
    ctx.clearRect(0, 0, R * 2, R * 2)
    ctx.translate(R, R)
    ctx.rotate(TOP)
    if (open >= 1) {
      // Counting from the top down both sides, every second copy is turned over. Between two sections the mirrors do
      // not divide the circle evenly; what is left over meets its own reflection at the foot, so there is never a tear.
      for (const side of [1, -1]) {
        ctx.save()
        ctx.scale(1, side)
        for (let h = 0; h * half < Math.PI - 1e-4; h++) {
          const room = Math.min(half, Math.PI - h * half)
          ctx.save()
          if (h % 2) {
            ctx.rotate((h + 1) * half)
            ctx.scale(1, -1)
            copy(fill, pad, half - room, half, true)
          } else {
            ctx.rotate(h * half)
            copy(fill, pad, 0, room, false)
          }
          ctx.restore()
        }
        ctx.restore()
      }
    } else {
      const n = Math.round(Math.PI / half)
      const order = Array.from({ length: n }, (_, i) => i - Math.floor((n - 1) / 2)).sort((a, b) => Math.abs(b) - Math.abs(a))
      for (const k of order) {
        ctx.save()
        ctx.rotate(k * 2 * half * open)
        copy(fill, pad, 0, half, false)
        ctx.scale(1, -1)
        copy(fill, pad, 0, half, true)
        ctx.restore()
      }
    }
    // the light spills a little
    sm.globalCompositeOperation = 'copy'
    sm.drawImage(canvas, 0, 0, small.width, small.height)
    ctx.setTransform(1, 0, 0, 1, 0, 0)
    ctx.globalCompositeOperation = 'screen'
    ctx.globalAlpha = 0.16
    ctx.imageSmoothingQuality = 'high'
    ctx.drawImage(small, 0, 0, R * 2, R * 2)
    ctx.globalAlpha = 1
  }

  return { size, draw, canvas }
}
