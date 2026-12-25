// The fixed parts of the theatre: walls, arch, pelmet, stage edge and seats, and the curtain itself.
import { Brush, alpha, dark, light, mix } from './brush'

// The edge of the opening: up one side, round the shoulders, over the crown and down.
function edgeOf({ x, y, w, h }, grow) {
  const [l, r, t, b] = [x - grow, x + w + grow, y - grow, y + h]
  const rise = Math.min(h * 0.2, w * 0.12)
  const run = w * 0.16
  return `M${l} ${b}V${t + rise}C${l + run * 0.1} ${t + rise * 0.42} ${l + run * 0.7} ${t + rise * 0.1} ${l + w * 0.3} ${t + rise * 0.04}Q${(l + r) / 2} ${t - rise * 0.06} ${r - w * 0.3} ${t + rise * 0.04}C${r - run * 0.7} ${t + rise * 0.1} ${r - run * 0.1} ${t + rise * 0.42} ${r} ${t + rise}V${b}`
}
export const openingPath = (opening, grow = 0) => new Path2D(edgeOf(opening, grow))

// points at even steps along the same edge, with the direction each one faces
function along(opening, grow, step) {
  const el = document.createElementNS('http://www.w3.org/2000/svg', 'path')
  el.setAttribute('d', edgeOf(opening, grow))
  const total = el.getTotalLength()
  const n = Math.round(total / step)
  return Array.from({ length: n + 1 }, (_, i) => {
    const d = (i / n) * total
    const p = el.getPointAtLength(d)
    const q = el.getPointAtLength(Math.min(total, d + 1))
    const o = el.getPointAtLength(Math.max(0, d - 1))
    return [p.x, p.y, Math.atan2(q.y - o.y, q.x - o.x)]
  })
}

export function paintHouse(ctx, geo, colors, scale) {
  const { w, h, outer, opening, lip, col, band } = geo
  const { house, gilt, curtain } = colors
  const b = new Brush(ctx, 7, scale)
  const edge = openingPath(opening)
  const plaster = mix('#b08a5c', house, 0.12)
  const wall = mix(house, curtain, 0.22)

  // walls of the auditorium, with everything inside the opening left clear
  const outside = new Path2D()
  outside.rect(0, 0, w, h)
  outside.addPath(edge)
  ctx.save()
  ctx.clip(outside, 'evenodd')
  let g = ctx.createLinearGradient(0, 0, 0, h)
  g.addColorStop(0, dark(wall, 0.5))
  g.addColorStop(0.7, light(wall, 0.04))
  g.addColorStop(1, dark(wall, 0.4))
  ctx.fillStyle = g
  ctx.fillRect(0, 0, w, h)
  // damask on the walls
  ctx.fillStyle = alpha(gilt, 0.07)
  for (let y = 0, r = 0; y < lip.y; y += 26, r++)
    for (let x = (r % 2) * 15; x < w; x += 30) {
      ctx.beginPath()
      ctx.moveTo(x, y - 10)
      ctx.quadraticCurveTo(x + 9, y, x, y + 10)
      ctx.quadraticCurveTo(x - 9, y, x, y - 10)
      ctx.fill()
    }

  // the arch: plaster, a cornice and two fluted piers
  g = ctx.createLinearGradient(0, outer.y, 0, lip.y)
  g.addColorStop(0, dark(plaster, 0.28))
  g.addColorStop(0.5, plaster)
  g.addColorStop(1, light(plaster, 0.16))
  ctx.fillStyle = g
  ctx.fillRect(outer.x, outer.y, outer.w, lip.y - outer.y)
  for (let i = 0; i < 90; i++) {
    const x = outer.x + b.rand() * outer.w
    const y = outer.y + b.rand() * (lip.y - outer.y)
    b.stroke(x, y, x + 40, y + b.jig(4), 7, plaster, { a: 0.14, jitter: 0.3 })
  }
  const bar = (x, y, bw, bh, c = gilt) => {
    const q = ctx.createLinearGradient(0, y, 0, y + bh)
    q.addColorStop(0, light(c, 0.45))
    q.addColorStop(0.35, c)
    q.addColorStop(1, dark(c, 0.55))
    ctx.fillStyle = q
    ctx.fillRect(x, y, bw, bh)
  }
  bar(outer.x - 6, outer.y, outer.w + 12, 7)
  bar(outer.x - 2, outer.y + 9, outer.w + 4, 3)
  const teeth = Math.max(5, col / 9)
  for (let x = outer.x + 2; x < outer.x + outer.w - teeth * 0.6; x += teeth) bar(x, outer.y + 14, teeth * 0.6, teeth * 0.7, mix(gilt, plaster, 0.4))

  const pierTop = opening.y + band * 0.2 + Math.min(opening.h * 0.2, opening.w * 0.12)
  const pw = col * 0.52
  for (const px of [outer.x + col * 0.16, outer.x + outer.w - col * 0.16 - pw]) {
    const y0 = pierTop + col * 0.35
    const y1 = lip.y - col * 0.3
    const q = ctx.createLinearGradient(px, 0, px + pw, 0)
    q.addColorStop(0, dark(plaster, 0.45))
    q.addColorStop(0.3, light(plaster, 0.22))
    q.addColorStop(1, dark(plaster, 0.4))
    ctx.fillStyle = q
    ctx.fillRect(px, y0, pw, y1 - y0)
    const n = pw > 30 ? 5 : 3
    for (let i = 0; i < n; i++) {
      const fx = px + ((i + 0.5) * pw) / n
      ctx.strokeStyle = alpha(dark(plaster, 0.75), 0.7)
      ctx.lineWidth = pw / n / 2.4
      ctx.lineCap = 'round'
      ctx.beginPath()
      ctx.moveTo(fx, y0 + 12)
      ctx.lineTo(fx, y1 - 10)
      ctx.stroke()
      ctx.strokeStyle = alpha(light(plaster, 0.5), 0.35)
      ctx.lineWidth = 1
      ctx.beginPath()
      ctx.moveTo(fx + pw / n / 3.6, y0 + 12)
      ctx.lineTo(fx + pw / n / 3.6, y1 - 10)
      ctx.stroke()
    }
    // capital: two scrolls under a slab; and a stepped base
    bar(px - pw * 0.16, y0 - pw * 0.34, pw * 1.32, pw * 0.13)
    bar(px - pw * 0.06, y0 - pw * 0.05, pw * 1.12, pw * 0.08)
    ctx.strokeStyle = gilt
    ctx.lineWidth = Math.max(1.6, pw * 0.075)
    for (const s of [0, 1]) {
      ctx.beginPath()
      const cx = px + (s ? pw * 0.92 : pw * 0.08)
      for (let t = 0; t < 9.5; t += 0.3) {
        const rr = pw * 0.17 * (1 - t / 11)
        const m = s ? -1 : 1
        ctx.lineTo(cx + m * -Math.cos(t) * rr, y0 - pw * 0.06 - Math.sin(t) * rr)
      }
      ctx.stroke()
    }
    bar(px - pw * 0.08, y1, pw * 1.16, pw * 0.12)
    bar(px - pw * 0.16, y1 + pw * 0.15, pw * 1.32, lip.y - y1 - pw * 0.15, mix(gilt, plaster, 0.55))
  }

  // the gilt moulding round the opening, built up band by band
  const m = col * 0.21
  const run = (grow, width, c) => {
    ctx.strokeStyle = c
    ctx.lineWidth = width
    ctx.lineCap = 'butt'
    ctx.stroke(openingPath(opening, grow))
  }
  run(m * 0.62, m * 1.36, dark(gilt, 0.78))
  run(m * 1.16, m * 0.2, light(gilt, 0.3))
  run(m * 1.06, m * 0.14, dark(gilt, 0.4))
  run(m * 0.62, m * 0.7, dark(gilt, 0.4))
  run(m * 0.08, m * 0.22, light(gilt, 0.2))
  const s = m * 0.62
  for (const [x, y, t] of along(opening, m * 0.62, s * 1.12)) {
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(t)
    // a leaf, its rib and its lit edge
    ctx.beginPath()
    ctx.moveTo(-s * 0.55, s * 0.42)
    ctx.quadraticCurveTo(-s * 0.5, -s * 0.5, s * 0.5, -s * 0.42)
    ctx.quadraticCurveTo(s * 0.5, s * 0.4, -s * 0.55, s * 0.42)
    ctx.fillStyle = gilt
    ctx.fill()
    ctx.lineWidth = s * 0.1
    ctx.strokeStyle = light(gilt, 0.55)
    ctx.beginPath()
    ctx.moveTo(-s * 0.45, s * 0.2)
    ctx.quadraticCurveTo(-s * 0.35, -s * 0.38, s * 0.42, -s * 0.38)
    ctx.stroke()
    ctx.strokeStyle = dark(gilt, 0.6)
    ctx.beginPath()
    ctx.moveTo(-s * 0.45, s * 0.36)
    ctx.lineTo(s * 0.36, -s * 0.28)
    ctx.stroke()
    ctx.restore()
  }

  // stage edge and the panelled front beneath it
  g = ctx.createLinearGradient(0, lip.y, 0, lip.y + lip.h)
  g.addColorStop(0, dark(curtain, 0.5))
  g.addColorStop(1, dark(curtain, 0.82))
  ctx.fillStyle = g
  ctx.fillRect(0, lip.y, w, lip.h)
  bar(0, lip.y, w, 6, '#a9793f')
  bar(0, lip.y + lip.h - 5, w, 5, mix(gilt, house, 0.35))
  const panels = Math.max(5, Math.round(outer.w / 130)) | 1
  for (let i = 0; i < panels; i++) {
    const cw = opening.w / panels
    ctx.strokeStyle = alpha(gilt, 0.55)
    ctx.lineWidth = 1.5
    ctx.strokeRect(opening.x + i * cw + 8, lip.y + 14, cw - 16, lip.h - 27)
  }
  ctx.restore()

  seats(ctx, geo, colors)
  pelmet(ctx, opening, curtain, gilt)
}

// Rows of empty seats between the visitor and the stage, larger as they come nearer.
function seats(ctx, { w, h, lip }, { house, curtain, gilt }) {
  const top = lip.y + lip.h
  ctx.fillStyle = dark(house, 0.35)
  ctx.fillRect(0, top, w, h - top)
  let y = top + Math.min(16, (h - top) * 0.2)
  let size = 30
  for (let r = 0; y < h + size; r++) {
    const sw = size * 1.18
    const n = Math.ceil(w / sw) + 2
    for (let i = 0; i < n; i++) {
      const x = w / 2 + (i - n / 2 + (r % 2) / 2) * sw
      const g = ctx.createLinearGradient(0, y, 0, y + size * 1.2)
      g.addColorStop(0, mix(dark(curtain, 0.42), gilt, 0.1))
      g.addColorStop(0.2, dark(curtain, 0.62))
      g.addColorStop(1, dark(house, 0.45))
      ctx.fillStyle = g
      ctx.beginPath()
      ctx.moveTo(x + 2, y + size * 2)
      ctx.lineTo(x + 2, y + size * 0.36)
      ctx.quadraticCurveTo(x + 3, y + size * 0.05, x + sw * 0.5, y)
      ctx.quadraticCurveTo(x + sw - 3, y + size * 0.05, x + sw - 2, y + size * 0.36)
      ctx.lineTo(x + sw - 2, y + size * 2)
      ctx.fill()
      ctx.strokeStyle = alpha(gilt, 0.4)
      ctx.lineWidth = 1.4
      ctx.beginPath()
      ctx.moveTo(x + 3, y + size * 0.36)
      ctx.quadraticCurveTo(x + 4, y + size * 0.06, x + sw * 0.5, y + 1)
      ctx.quadraticCurveTo(x + sw - 4, y + size * 0.06, x + sw - 3, y + size * 0.36)
      ctx.stroke()
    }
    y += size * 0.92
    size *= 1.32
  }
}

// The swagged border that hides where the curtain goes.
function pelmet(ctx, o, curtain, gilt) {
  const n = o.w > 560 ? 5 : 3
  const sw = o.w / n
  const deep = Math.min(o.h * 0.2, sw * 0.42)
  ctx.save()
  ctx.clip(openingPath(o))
  ctx.fillStyle = 'rgba(0,0,0,.35)'
  ctx.fillRect(o.x, o.y, o.w, deep * 0.6)
  const swag = (x0, x1, sag) => {
    const y = o.y - 8
    const cx = (x0 + x1) / 2
    const p = new Path2D()
    p.moveTo(x0, y)
    p.quadraticCurveTo(cx, y + sag * 2, x1, y)
    p.closePath()
    const base = y + (sag * 2) * 0.5
    ctx.save()
    ctx.shadowColor = 'rgba(0,0,0,.6)'
    ctx.shadowBlur = 12
    ctx.shadowOffsetY = 6
    ctx.fillStyle = curtain
    ctx.fill(p)
    ctx.restore()
    ctx.save()
    ctx.clip(p)
    for (let i = 0; i < 9; i++) {
      const t = i / 9
      ctx.lineWidth = sag * 0.09
      ctx.strokeStyle = i % 2 ? alpha(light(curtain, 0.32), 0.75) : alpha(dark(curtain, 0.62), 0.8)
      ctx.beginPath()
      ctx.moveTo(x0 + (cx - x0) * t * 0.35, y - 4)
      ctx.quadraticCurveTo(cx, y + sag * 2 * (1.02 - t * 0.95), x1 - (cx - x0) * t * 0.35, y - 4)
      ctx.stroke()
    }
    const g = ctx.createLinearGradient(0, y, 0, base)
    g.addColorStop(0, 'rgba(10,4,10,.55)')
    g.addColorStop(1, 'rgba(10,4,10,0)')
    ctx.fillStyle = g
    ctx.fillRect(x0, y, x1 - x0, base - y)
    ctx.restore()
    // bullion fringe
    ctx.lineCap = 'round'
    for (let i = 1; i < 60; i++) {
      const t = i / 60
      const px = (1 - t) ** 2 * x0 + 2 * t * (1 - t) * cx + t * t * x1
      const py = (1 - t) ** 2 * y + 2 * t * (1 - t) * (y + sag * 2) + t * t * y
      ctx.strokeStyle = i % 2 ? gilt : dark(gilt, 0.3)
      ctx.lineWidth = Math.max(1.6, (x1 - x0) / 90)
      ctx.beginPath()
      ctx.moveTo(px, py - 2)
      ctx.lineTo(px, py + sag * 0.16)
      ctx.stroke()
    }
    ctx.strokeStyle = light(gilt, 0.35)
    ctx.lineWidth = 3
    ctx.stroke(p)
  }
  for (let i = 0; i < n; i++) if (i % 2) swag(o.x + i * sw - sw * 0.12, o.x + (i + 1) * sw + sw * 0.12, deep * 0.86)
  for (let i = 0; i < n; i++) if (!(i % 2)) swag(o.x + i * sw - sw * 0.12, o.x + (i + 1) * sw + sw * 0.12, deep)
  for (let i = 1; i < n; i++) {
    const x = o.x + i * sw
    ctx.fillStyle = gilt
    ctx.beginPath()
    ctx.arc(x, o.y + deep * 0.42, 5, 0, 7)
    ctx.fill()
    for (let k = -3; k <= 3; k++) {
      ctx.strokeStyle = k % 2 ? light(gilt, 0.2) : dark(gilt, 0.3)
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.moveTo(x + k * 0.8, o.y + deep * 0.46)
      ctx.lineTo(x + k * 1.9, o.y + deep * 0.86)
      ctx.stroke()
    }
  }
  ctx.restore()
}

// ---- the curtain: woven once, then hung strip by strip so that it can gather as it rises

const HEM = 34 // height of the braid, fringe and scallops, which never gather

export function weaveCurtain(w, h, scale, { curtain, gilt }) {
  const c = document.createElement('canvas')
  c.width = Math.round(w * scale)
  c.height = Math.round(h * scale)
  const ctx = c.getContext('2d')
  ctx.scale(scale, scale)
  const folds = Math.max(12, Math.round(w / 36))
  const step = 1 / scale
  const b = new Brush(ctx, 23, scale)
  const drift = Array.from({ length: 6 }, () => [1 + b.rand() * 5, b.rand() * 6.3])
  const fold = (x) => {
    const warp = drift.reduce((q, [f, o]) => q + Math.sin((x / w) * f * 6.3 + o) * 0.16, 0)
    return (x / w) * folds + warp
  }
  for (let x = 0; x < w; x += step) {
    const f = fold(x)
    const t = f - Math.floor(f)
    // a rounded pleat: dark in the valley, light on the shoulder
    const lit = Math.sin(Math.PI * Math.min(1, t * 1.12)) ** 1.3 * (0.72 + 0.28 * Math.sin(f * 2.1))
    const tone = lit < 0.5 ? mix(dark(curtain, 0.72), curtain, lit * 2) : mix(curtain, light(curtain, 0.36), (lit - 0.5) * 2)
    const drop = h - 13 + 11 * Math.sin(Math.PI * t)
    ctx.fillStyle = tone
    ctx.fillRect(x, 0, step + 0.5, drop - 9)
    // braid, then fringe
    ctx.fillStyle = mix(dark(gilt, 0.6), light(gilt, 0.2), lit)
    ctx.fillRect(x, drop - HEM * 0.72, step + 0.5, 4)
    ctx.fillRect(x, drop - 10, step + 0.5, Math.floor(x / 2) % 2 ? 10 : 7)
  }
  // the nap of the velvet
  for (let i = 0; i < w / 2.2; i++) {
    const x = b.rand() * w
    ctx.fillStyle = b.rand() < 0.5 ? 'rgba(255,190,160,.05)' : 'rgba(20,0,10,.09)'
    ctx.fillRect(x, 0, 1 + b.rand() * 2, h - HEM)
  }
  let g = ctx.createLinearGradient(0, 0, 0, h)
  g.addColorStop(0, 'rgba(14,4,12,.6)')
  g.addColorStop(0.3, 'rgba(14,4,12,.1)')
  g.addColorStop(1, 'rgba(14,4,12,0)')
  ctx.globalCompositeOperation = 'source-atop'
  ctx.fillStyle = g
  ctx.fillRect(0, 0, w, h)
  // where the two halves meet
  g = ctx.createLinearGradient(w / 2 - 9, 0, w / 2 + 9, 0)
  g.addColorStop(0, 'rgba(14,4,12,0)')
  g.addColorStop(0.48, 'rgba(14,4,12,.75)')
  g.addColorStop(0.55, 'rgba(255,190,160,.18)')
  g.addColorStop(1, 'rgba(14,4,12,0)')
  ctx.fillStyle = g
  ctx.fillRect(w / 2 - 9, 0, 18, h)
  return c
}

const ease = (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2)

// `up` runs from 0, on the boards, to 1, out of sight. The middle leaves the floor first.
export function hangCurtain(ctx, cloth, w, h, scale, up) {
  ctx.setTransform(1, 0, 0, 1, 0, 0)
  ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height)
  if (up >= 1) return
  if (up <= 0) {
    ctx.drawImage(cloth, 0, 0)
    return
  }
  const strip = 3
  const H = cloth.height
  const hem = HEM * scale
  for (let x = 0; x < cloth.width; x += strip) {
    const u = Math.abs((2 * x) / cloth.width - 1)
    const k = ease(Math.max(0, Math.min(1, up * 1.45 - 0.45 * u)))
    const bottom = H * (1 - k) + hem * 0.6 * Math.sin((x / cloth.width) * 40) * Math.sin(Math.PI * k) * 0.4
    if (bottom <= 0) continue
    const y = Math.max(0, bottom - hem)
    if (y > 0) ctx.drawImage(cloth, x, 0, strip, H - hem, x, 0, strip, y)
    ctx.drawImage(cloth, x, H - hem, strip, hem, x, bottom - hem, strip, hem)
  }
}
