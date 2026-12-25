// Paints a scene on a canvas, the way a small negative would print it: soft, grainy, darker at the corners.
import { camera, draw, H, W } from './scenes'

let tile // one square of film grain, made once
function grain() {
  if (tile) return tile
  const c = document.createElement('canvas')
  c.width = c.height = 256
  const x = c.getContext('2d')
  const px = x.createImageData(256, 256)
  for (let i = 0; i < px.data.length; i += 4) {
    const v = 128 + (Math.random() + Math.random() + Math.random() - 1.5) * 92
    px.data[i] = px.data[i + 1] = px.data[i + 2] = v
    px.data[i + 3] = 255
  }
  x.putImageData(px, 0, 0)
  return (tile = c)
}

const ink = (x, f) => {
  if (typeof f === 'string') return f
  const g = f.l ? x.createLinearGradient(...f.l) : x.createRadialGradient(f.r[0], f.r[1], 0, f.r[0], f.r[1], f.r[2])
  for (const [at, c] of f.s) g.addColorStop(at, c)
  return g
}

export function paint(canvas, scene, width) {
  const k = width / W
  canvas.width = width
  canvas.height = Math.round(H * k)
  const x = canvas.getContext('2d')
  const cam = camera(scene)
  const film = () => x.setTransform(k, 0, 0, k, 0, 0)
  film()
  x.translate(W / 2 + cam.x, H / 2 + cam.y)
  x.rotate((cam.a * Math.PI) / 180)
  x.scale(cam.z, cam.z)
  x.translate(-W / 2, -H / 2)
  x.lineCap = 'round'
  for (const o of draw(scene)) {
    const p = new Path2D(o.d)
    x.globalAlpha = o.a ?? 1
    x.filter = `blur(${(((o.b || 0) + 0.28) * k).toFixed(2)}px)`
    if (o.f) {
      x.fillStyle = ink(x, o.f)
      x.fill(p)
    }
    if (o.k) {
      x.strokeStyle = o.k
      x.lineWidth = o.w
      x.stroke(p)
    }
  }
  x.filter = 'none'
  x.globalAlpha = 1
  film()
  // a stop over or under
  x.fillStyle = cam.ev > 0 ? `rgba(242,242,238,${cam.ev * 0.7})` : `rgba(8,8,9,${-cam.ev * 1.5})`
  x.fillRect(0, 0, W, H)
  const v = x.createRadialGradient(W / 2, H / 2, 90, W / 2, H / 2, 235)
  v.addColorStop(0, 'rgba(0,0,0,0)')
  v.addColorStop(1, 'rgba(0,0,0,.5)')
  x.fillStyle = v
  x.fillRect(0, 0, W, H)
  x.setTransform(1, 0, 0, 1, 0, 0)
  const pattern = x.createPattern(grain(), 'repeat')
  // the grain belongs to the film, so it grows with the enlargement
  pattern.setTransform?.(new DOMMatrix().scale(Math.max(1, width / 700)))
  x.globalCompositeOperation = 'overlay'
  x.globalAlpha = 0.5
  x.fillStyle = pattern
  x.fillRect(0, 0, canvas.width, canvas.height)
  x.globalCompositeOperation = 'source-over'
  x.globalAlpha = 1
}

export const toUrl = (scene, width) =>
  new Promise((done) => {
    const c = document.createElement('canvas')
    try {
      paint(c, scene, width)
      c.toBlob((b) => done(b ? URL.createObjectURL(b) : ''), 'image/jpeg', 0.86)
    } catch {
      done('')
    }
  })
