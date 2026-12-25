// The drawing behind the glass: walls, shelves, the packs waiting further back, and the wire spirals.
// Two layers, so that the end of each spiral can pass in front of the pack it holds.
import { back, TURN, TURNS } from './layout'
import { PAINT } from './model'

const rgb = (hex) => {
  const h = hex.length === 4 ? hex.replace(/[0-9a-f]/gi, '$&$&') : hex
  return [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16))
}
export const mix = (a, b, t) => {
  const [p, q] = [rgb(a), rgb(b)]
  return `#${p.map((v, i) => Math.round(v + (q[i] - v) * t).toString(16).padStart(2, '0')).join('')}`
}

function shape(ctx, kind, x, y, w, h) {
  const l = x - w / 2
  const t = y - h
  ctx.beginPath()
  if (kind === 'can') ctx.roundRect(l, t, w, h, [w * 0.12, w * 0.12, w * 0.1, w * 0.1])
  else if (kind === 'carton') {
    ctx.moveTo(l, y)
    ctx.lineTo(l, t + h * 0.26)
    ctx.lineTo(l + w * 0.14, t + h * 0.09)
    ctx.lineTo(l + w * 0.14, t)
    ctx.lineTo(l + w * 0.86, t)
    ctx.lineTo(l + w * 0.86, t + h * 0.09)
    ctx.lineTo(l + w, t + h * 0.26)
    ctx.lineTo(l + w, y)
    ctx.closePath()
  } else ctx.roundRect(l, t, w, h, w * 0.04)
}

// a stretch of one spiral, from turn a to turn b
function wire(ctx, geo, c, from, to, phase, tone) {
  const y = c.lip - c.ry
  const n = Math.max(6, Math.round((to - from) * 30))
  const trace = () => {
    ctx.beginPath()
    for (let i = 0; i <= n; i++) {
      const t = from + ((to - from) * i) / n
      const a = phase + t * Math.PI * 2
      const [px, py] = back(geo, c.x + Math.cos(a) * c.rx, y + Math.sin(a) * c.ry, t * TURN)
      if (i) ctx.lineTo(px, py)
      else ctx.moveTo(px, py)
    }
  }
  const w = Math.max(1.5, c.ry * 0.058) * (1 - Math.max(0, from) * 0.1)
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  trace()
  ctx.strokeStyle = tone.dark
  ctx.lineWidth = w + 1.6
  ctx.stroke()
  ctx.strokeStyle = tone.light
  ctx.lineWidth = w
  ctx.stroke()
}

const REST = 0.95 // where the end of the wire stops: at the left, having passed under the pack

export function drawBack(ctx, geo, colors, spins) {
  const { W, G } = geo
  const { interior, light, corridor } = colors
  const deep = TURN * TURNS
  const at = (x, y) => back(geo, x, y, deep)
  ctx.fillStyle = mix(interior, corridor, 0.25)
  ctx.fillRect(0, 0, W, G)
  // the side walls, then the back wall
  const [bl, bt] = at(0, 0)
  const [br, bb] = at(W, G)
  for (const [x0, x1] of [[0, bl], [W, br]]) {
    ctx.fillStyle = mix(interior, light, 0.16)
    ctx.beginPath()
    ctx.moveTo(x0, 0)
    ctx.lineTo(x1, bt)
    ctx.lineTo(x1, bb)
    ctx.lineTo(x0, G)
    ctx.fill()
  }
  const wall = ctx.createLinearGradient(0, bt, 0, bb)
  wall.addColorStop(0, mix(interior, light, 0.34))
  wall.addColorStop(0.3, mix(interior, light, 0.1))
  wall.addColorStop(1, mix(interior, corridor, 0.2))
  ctx.fillStyle = wall
  ctx.fillRect(bl, bt, br - bl, bb - bt)

  geo.shelves.forEach((s) => {
    const { lip, coils } = s
    const under = lip + geo.rail
    // the top of the shelf when it is below the eye, the underside when it is above
    const face = (y, fill) => {
      const [x0, y0] = at(0, y)
      const [x1] = at(W, y)
      ctx.fillStyle = fill
      ctx.beginPath()
      ctx.moveTo(0, y)
      ctx.lineTo(x0, y0)
      ctx.lineTo(x1, y0)
      ctx.lineTo(W, y)
      ctx.fill()
      return y0
    }
    if (lip > geo.vy) face(lip, mix(interior, light, 0.3))
    if (under < geo.vy) face(under, mix(interior, corridor, 0.75))
    // the shelf shades what stands under it
    const [, backLip] = at(0, lip)
    const from = s.y
    const shade = ctx.createLinearGradient(0, from, 0, from + geo.rowH * 0.45)
    shade.addColorStop(0, 'rgba(8,13,18,.5)')
    shade.addColorStop(1, 'rgba(8,13,18,0)')
    if (s !== geo.shelves[0]) {
      ctx.fillStyle = shade
      ctx.fillRect(bl, from, br - bl, geo.rowH * 0.45)
    }
    ctx.fillStyle = 'rgba(8,13,18,.35)'
    ctx.fillRect(bl, backLip - 1.5, br - bl, 1.5)

    for (const c of coils) {
      const phase = Math.PI * REST + (spins[c.code] || 0) * Math.PI * 2
      for (let k = TURNS - 1; k >= 0; k--) {
        const tone = { light: mix('#c9d3d6', interior, 0.2 + k * 0.2), dark: 'rgba(9,14,19,.55)' }
        wire(ctx, geo, c, k + 0.04, k + 1, phase, tone)
        if (c.slot && k > 0) {
          const z = k * TURN
          const [x, y] = back(geo, c.x, lip, z)
          const w = c.width * (1 - z) * 0.95
          const h = c.height * (1 - z) * 0.95
          const [base, stripe] = PAINT[c.slot.item.paint]
          shape(ctx, c.slot.item.pack, x, y, w, h)
          ctx.fillStyle = mix(base, corridor, 0.3 + k * 0.2)
          ctx.fill()
          ctx.save()
          ctx.clip()
          ctx.fillStyle = mix(stripe, corridor, 0.3 + k * 0.2)
          ctx.fillRect(x - w / 2, y - h * 0.9, w, h * 0.1)
          ctx.restore()
        }
      }
    }
  })
}

export function drawFront(ctx, geo, spins) {
  ctx.clearRect(0, 0, geo.W, geo.G)
  const tone = { light: '#dfe7e8', dark: 'rgba(9,14,19,.5)' }
  for (const s of geo.shelves)
    for (const c of s.coils) {
      const phase = Math.PI * REST + (spins[c.code] || 0) * Math.PI * 2
      wire(ctx, geo, c, -0.46, 0.04, phase, tone)
    }
}
