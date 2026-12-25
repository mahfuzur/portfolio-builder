// Prints a still. Two ways of doing it from the same list of shapes:
//   svgStill()    a plain two-tone drawing as SVG text, in the page before any script runs
//   printStill()  the archive print: halftone dots, grain, dust and a white deckled edge, on a canvas
import { H, W, drawStill, random } from './stills'

// the picture sits inside the paper, and the paper inside the frame
export const PAPER = 26
export const EDGE = 30

const channels = (hex) => {
  const h = hex.length === 4 ? hex.replace(/[0-9a-f]/gi, '$&$&') : hex
  return [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16))
}
const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * Math.max(0, Math.min(1, t))))

// the uneven edge of hand-torn paper
function deckle(seed, gap = PAPER) {
  const r = random(`${seed} edge`)
  const pts = []
  let j = 0
  const wander = () => (j = j * 0.72 + (r() - 0.5) * 9)
  const step = 17
  for (let x = gap; x < W - gap; x += step) pts.push([x, gap + wander()])
  for (let y = gap; y < H - gap; y += step) pts.push([W - gap + wander(), y])
  for (let x = W - gap; x > gap; x -= step) pts.push([x, H - gap + wander()])
  for (let y = H - gap; y > gap; y -= step) pts.push([gap + wander(), y])
  return `M${pts.map(([x, y]) => `${Math.round(x)} ${Math.round(y)}`).join('L')}Z`
}

// the picture area inside the white border
const inset = PAPER + EDGE
const AREA = { x: inset, y: inset, w: W - inset * 2, h: H - inset * 2 }

export function svgStill(spec, id, colors) {
  const dark = channels(colors.shadow)
  const light = channels(colors.highlight)
  const tone = (t) => `rgb(${mix(dark, light, t).join()})`
  let defs = ''
  let body = ''
  let g = 0
  for (const op of drawStill(spec)) {
    if (op.o < 0.4 && op.d.length > 1500) continue // grass and wood grain: too fine to see in a figure
    let paint
    if (op.ink) paint = colors.accent
    else if (typeof op.f === 'number') paint = tone(op.f)
    else {
      const key = `${id}-${g++}`
      const stops = op.f.s.map(([at, t, o = 1]) => `<stop offset="${at}" stop-color="${tone(t)}"${o < 1 ? ` stop-opacity="${o}"` : ''}/>`).join('')
      defs += op.f.l
        ? `<linearGradient id="${key}" gradientUnits="userSpaceOnUse" x1="${Math.round(op.f.l[0])}" y1="${Math.round(op.f.l[1])}" x2="${Math.round(op.f.l[2])}" y2="${Math.round(op.f.l[3])}">${stops}</linearGradient>`
        : `<radialGradient id="${key}" gradientUnits="userSpaceOnUse" cx="${Math.round(op.f.r[0])}" cy="${Math.round(op.f.r[1])}" r="${Math.round(op.f.r[2])}">${stops}</radialGradient>`
      paint = `url(#${key})`
    }
    const o = op.o < 1 ? ` opacity="${Math.round(op.o * 100) / 100}"` : ''
    body += op.w
      ? `<path d="${op.d}" fill="none" stroke="${paint}" stroke-width="${Math.round(op.w * 10) / 10}"${op.dash ? ` stroke-dasharray="${op.dash.join(' ')}"` : ''}${o}/>`
      : `<path d="${op.d}" fill="${paint}"${o}/>`
  }
  const flip = spec.flip ? ` transform="translate(${W} 0) scale(-1 1)"` : ''
  return (
    `<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false"><defs>${defs}` +
    `<clipPath id="${id}-c"><rect x="${AREA.x}" y="${AREA.y}" width="${AREA.w}" height="${AREA.h}"/></clipPath>` +
    `<pattern id="${id}-h" width="11" height="11" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><circle cx="5.5" cy="5.5" r="3" fill="${tone(0)}" opacity=".2"/></pattern></defs>` +
    `<path d="${deckle(spec.seed)}" fill="${colors.caption}"/><g clip-path="url(#${id}-c)"><g${flip}>${body}</g><path d="M0 0H${W}V${H}H0Z" fill="url(#${id}-h)"/></g></svg>`
  )
}

// the bare sheet, for a picture of the visitor's own
export function paperStill(spec, id, colors) {
  return `<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false"><path id="${id}" d="${deckle(spec.seed)}" fill="${colors.caption}"/></svg>`
}

function paint(ctx, f) {
  if (typeof f === 'number') {
    const v = Math.round(f * 255)
    return `rgb(${v},${v},${v})`
  }
  const g = f.l ? ctx.createLinearGradient(...f.l) : ctx.createRadialGradient(f.r[0], f.r[1], 0, f.r[0], f.r[1], f.r[2])
  for (const [at, t, o = 1] of f.s) {
    const v = Math.round(Math.max(0, Math.min(1, t)) * 255)
    g.addColorStop(at, `rgba(${v},${v},${v},${o})`)
  }
  return g
}
function lay(ctx, op, style) {
  const p = new Path2D(op.d)
  ctx.globalAlpha = op.o
  if (op.w) {
    ctx.lineWidth = op.w
    ctx.setLineDash(op.dash || [])
    ctx.strokeStyle = style
    ctx.stroke(p)
  } else {
    ctx.fillStyle = style
    ctx.fill(p)
  }
}

export function printStill(spec, width, colors) {
  const k = width / W
  const w = Math.round(width)
  const h = Math.round(H * k)
  const shapes = drawStill(spec)
  const seed = random(`${spec.seed} print`)
  const dark = channels(colors.shadow)
  const light = channels(colors.highlight)

  // first the drawing in greys, a little small, so that enlarging it softens every edge as an old lens does
  const lens = Math.min(1, 1000 / w)
  const small = document.createElement('canvas')
  small.width = Math.round(w * lens)
  small.height = Math.round(h * lens)
  const s = small.getContext('2d')
  const scale = small.width / W
  s.setTransform(spec.flip ? -scale : scale, 0, 0, scale, spec.flip ? small.width : 0, 0)
  s.lineCap = 'round'
  s.lineJoin = 'round'
  for (const op of shapes) if (!op.ink) lay(s, op, paint(s, op.f))

  const full = document.createElement('canvas')
  full.width = w
  full.height = h
  const c = full.getContext('2d', { willReadFrequently: true })
  c.imageSmoothingQuality = 'high'
  c.drawImage(small, 0, 0, w, h)

  // then the dots: a screen at 45 degrees, mixed with some of the plain tone and a little grain
  const image = c.getImageData(0, 0, w, h)
  const px = image.data
  const pitch = Math.max(4.6, Math.min(8, w / 215))
  const turn = (Math.PI * 2) / (pitch * Math.SQRT2)
  const cosA = new Float32Array(w + h)
  for (let i = 0; i < w + h; i++) cosA[i] = Math.cos(i * turn)
  const ramp = []
  for (let i = 0; i < 256; i++) ramp.push(mix(dark, light, i / 255))
  let noise = 1 + Math.floor(seed() * 1e9)
  for (let y = 0, i = 0; y < h; y++)
    for (let x = 0; x < w; x++, i += 4) {
      noise = (Math.imul(noise, 1664525) + 1013904223) | 0
      const grain = (noise >>> 24) / 255 - 0.5
      const v = px[i] / 255
      const g = v + (v * v * (3 - 2 * v) - v) * 0.55 // a little more contrast, as a print has
      const screen = (cosA[x + y] + cosA[Math.abs(x - y)]) * 0.25 + 0.5
      const dot = Math.max(0, Math.min(1, (g * 1.04 - screen) * 3.1 + 0.5))
      const t = Math.max(0, Math.min(255, Math.round((dot * 0.46 + g * 0.54 + grain * 0.075) * 255)))
      const q = ramp[t]
      px[i] = q[0]
      px[i + 1] = q[1]
      px[i + 2] = q[2]
    }
  c.putImageData(image, 0, 0)

  // last the paper: a white border torn at the edge, the picture inside it, and dust
  const out = document.createElement('canvas')
  out.width = w
  out.height = h
  const o = out.getContext('2d')
  o.setTransform(k, 0, 0, k, 0, 0)
  const paper = o.createLinearGradient(0, 0, W, H)
  paper.addColorStop(0, colors.caption)
  paper.addColorStop(1, colors.highlight)
  o.fillStyle = paper
  o.fill(new Path2D(deckle(spec.seed)))
  o.save()
  o.beginPath()
  o.rect(AREA.x, AREA.y, AREA.w, AREA.h)
  o.clip()
  o.drawImage(full, 0, 0, W, H)
  o.lineCap = 'round'
  if (spec.flip) o.transform(-1, 0, 0, 1, W, 0)
  for (const op of shapes) if (op.ink) lay(o, op, colors.accent)
  o.restore()
  for (let i = 0; i < 26; i++) {
    const x = inset + seed() * AREA.w
    const y = inset + seed() * AREA.h
    const a = 0.8 + seed() * seed() * 4
    o.globalAlpha = 0.35 + seed() * 0.5
    o.fillStyle = seed() < 0.75 ? colors.caption : colors.shadow
    o.beginPath()
    o.ellipse(x, y, a, a * (0.5 + seed() * 0.5), seed() * 3, 0, 7)
    o.fill()
  }
  o.strokeStyle = colors.caption
  for (let i = 0; i < 2; i++) {
    const x = inset + seed() * AREA.w * 0.9
    const y = inset + seed() * AREA.h * 0.6
    o.globalAlpha = 0.5
    o.lineWidth = 1.3
    o.beginPath()
    o.moveTo(x, y)
    o.bezierCurveTo(x + 20 * seed(), y + 30, x + 50 * seed(), y - 12, x + 34 + 30 * seed(), y + 24 * seed())
    o.stroke()
  }
  return out
}
