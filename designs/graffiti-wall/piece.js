// The big painted pieces: the name, and one title for each section.
// The letters come from a typeface; everything that makes them a piece is done to them here: the way they lean and
// crowd each other, the cloud behind, the fat outline, the hard shadow, the two-colour fill and the line of light.
import { TAU, blend, randomFrom, rgba, sheet, twinkle } from './draw'

const PAD = 0.7 // room round the letters for cloud, shadow and stars, in letter heights
const FACE = 0.116 // Bungee Shade sets its letters this much further along than Bungee does

// letters that join up, or stack marks, are only ever set as whole words
const JOINED = /[\u0590-\u08ff\u0900-\u0dff\u0e00-\u0eff\ufb1d-\ufdff\ufe70-\ufeff]/
const BACKWARD = /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufeff]/ // read from the right
export const isLatin = (t) => !/[^\u0000-\u024f\u1e00-\u1eff\u2000-\u206f]/.test(t)

function graphemes(t) {
  if (typeof Intl !== 'undefined' && Intl.Segmenter) return [...new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(t)].map((g) => g.segment)
  return Array.from(t)
}

// every sensible way to break a text into rows, up to `most` of them
function breaks(text, most) {
  const words = text.split(/\s+/).filter(Boolean)
  let parts = []
  words.forEach((w) => {
    const bits = w.split(/(?<=[-‐–/])/).filter(Boolean)
    bits.forEach((b, i) => {
      const g = graphemes(b)
      // one very long word is cut in two rather than set small
      if (g.length > 13 && !JOINED.test(b)) {
        const half = Math.ceil(g.length / 2)
        parts.push({ t: g.slice(0, half).join(''), glue: false }, { t: g.slice(half).join(''), glue: i === bits.length - 1 })
      } else parts.push({ t: b, glue: i === bits.length - 1 })
    })
  })
  if (parts.length > 9) parts = words.map((t) => ({ t, glue: true }))
  const join = (list) => list.map((p) => p.t + (p.glue ? ' ' : '')).join('').trim()
  const out = [[join(parts)]]
  for (let n = 2; n <= Math.min(most, parts.length); n++) {
    // the split with the shortest longest row
    let best = null
    const walk = (from, left, rows) => {
      if (left === 1) {
        const all = [...rows, join(parts.slice(from))]
        const long = Math.max(...all.map((r) => r.length))
        if (!best || long < best.long) best = { long, all }
        return
      }
      for (let to = from + 1; to <= parts.length - left + 1; to++) walk(to, left - 1, [...rows, join(parts.slice(from, to))])
    }
    walk(0, n, [])
    if (best) out.push(best.all)
  }
  return out
}

// Decides the rows and sets every letter. `box` is the most room the piece may take, cloud and all.
export function setPiece(ctx, text, box, faces, { rows: most = 1, seed = text, wild = 1 } = {}) {
  const latin = isLatin(text)
  const words = latin ? text.toUpperCase() : text
  const face = latin ? faces.solid : faces.heavy
  const unit = 100
  ctx.font = `${latin ? 400 : 900} ${unit}px ${face}`
  const wide = (t) => ctx.measureText(t).width / unit
  const ink = (t) => {
    const m = ctx.measureText(t)
    return [m.actualBoundingBoxAscent / unit, m.actualBoundingBoxDescent / unit]
  }
  const rnd = randomFrom(`${seed}/letters`)

  let best = null
  for (const rows of breaks(words, most)) {
    // tight setting: letters stand over each other, more so when the row is long
    const set = rows.map((r) => {
      const joined = JOINED.test(r)
      const units = joined ? r.split(/(\s+)/) : graphemes(r)
      if (BACKWARD.test(r)) units.reverse()
      const tight = r.length > 14 ? 0.92 : 1.02
      const steps = units.map((u) => (/^\s+$/.test(u) ? 0.3 : wide(u) * (joined ? 1 : tight)))
      return { units, steps, joined, w: steps.reduce((a, b) => a + b, 0), ends: ink(r) }
    })
    const high = Math.max(0.72, ...set.map((r) => r.ends[0]))
    const low = Math.max(0, ...set.map((r) => r.ends[1]))
    const lead = (high + low) * 1.17 + 0.06
    const size = Math.min(box.w / (Math.max(...set.map((r) => r.w)) + PAD * 1.5), box.h / (high + low + lead * (rows.length - 1) + PAD * 1.45))
    if (!best || size > best.size * 1.08) best = { size, set, high, low, lead }
  }
  const { size, set, high, low, lead } = best
  const w = (Math.max(...set.map((r) => r.w)) + PAD * 1.5) * size
  const h = (high + low + lead * (set.length - 1) + PAD * 1.45) * size
  const letters = []
  const lines = []
  set.forEach((r, n) => {
    // a second row starts a little further in, so the two lock together
    const slack = w - PAD * 1.5 * size - r.w * size
    let x = PAD * 0.8 * size + slack * (set.length === 1 ? 0.5 : n % 2 ? 0.85 : 0.15)
    const y = (PAD * 0.62 + high + lead * n) * size
    lines.push({ x, y, w: r.w * size })
    const order = r.units.map((u, i) => [u, i]).filter(([u]) => u.trim())
    r.units.forEach((u, i) => {
      const step = r.steps[i] * size
      if (u.trim()) {
        const k = order.findIndex(([, j]) => j === i)
        const edge = !r.joined && order.length > 2 && (k === 0 || k === order.length - 1)
        const sway = k % 2 ? 1 : -1
        letters.push({
          t: u,
          x: x + step / 2,
          y: y + (r.joined ? 0 : (sway * 0.03 + (rnd() - 0.5) * 0.05) * size * wild),
          half: (wide(u) * size) / 2,
          turn: r.joined ? 0 : (sway * 0.035 + (rnd() - 0.5) * 0.07) * wild,
          sx: r.joined ? 1 : 1.02 + (rnd() - 0.5) * 0.06,
          sy: r.joined ? 1 : (edge ? 1.1 : 1) + (rnd() - 0.5) * 0.09 * wild,
          row: n,
        })
      }
      x += step
    })
  })
  return { size, w, h, letters, lines, latin, face, weight: latin ? 400 : 900, shade: latin ? faces.shade : null, high, low, seed }
}

// The scallops, bubbles and cracks painted inside the letters. The same for every letter, so the fill runs on through the row.
function fill(x, plan, line, c) {
  const { size: z } = plan
  const rnd = randomFrom(`${plan.seed}/fill/${line.y}`)
  const top = line.y - plan.high * z
  x.fillStyle = c.top
  x.fillRect(line.x - z, top - z * 0.1, line.w + z * 2, z * 0.24)
  x.fillStyle = c.low
  x.beginPath()
  x.moveTo(line.x - z, line.y + z * 0.5)
  const base = line.y - z * 0.17
  let px = line.x - z
  x.lineTo(px, base)
  while (px < line.x + line.w + z) {
    const r = z * (0.07 + rnd() * 0.09)
    x.arc(px + r, base + (rnd() - 0.5) * z * 0.05, r, Math.PI, 0)
    px += r * 2
  }
  x.lineTo(px, line.y + z * 0.5)
  x.closePath()
  x.fill()
  x.lineWidth = z * 0.022
  x.strokeStyle = c.ink
  x.stroke()
  for (let i = 0; i < line.w / (z * 0.17); i++) {
    const bx = line.x + rnd() * line.w
    const by = base - z * (0.14 + rnd() * 0.24)
    x.beginPath()
    x.arc(bx, by, z * (0.012 + rnd() * rnd() * 0.05), 0, TAU)
    x.fillStyle = c.low
    x.fill()
  }
  // short cracks from the lower edge
  x.lineWidth = z * 0.018
  for (let i = 0; i < line.w / (z * 0.5); i++) {
    const bx = line.x + rnd() * line.w
    const by = line.y + z * 0.02
    x.beginPath()
    x.moveTo(bx, by)
    x.lineTo(bx + z * 0.03, by - z * 0.07)
    x.lineTo(bx - z * 0.015, by - z * 0.11)
    x.lineTo(bx + z * 0.02, by - z * 0.17)
    x.stroke()
  }
}

// Paints a piece on `s`, and its line of light on `light`, which is a sheet of the same size.
export function paintPiece(s, light, plan, c) {
  const { x } = s
  const { size: z, letters, lines } = plan
  const rnd = randomFrom(`${plan.seed}/cloud`)
  const line = Math.max(2, z * 0.028)
  x.lineJoin = 'round'
  x.lineCap = 'round'

  const at = (g, l, draw) => {
    g.save()
    g.translate(l.x, l.y)
    g.rotate(l.turn)
    g.scale(l.sx, l.sy)
    g.font = `${plan.weight} ${z}px ${plan.face}`
    g.textAlign = 'left'
    g.lineJoin = 'round'
    draw(g, -l.half)
    g.restore()
  }

  // 1. a soft breath of paint, wider than everything
  for (const r of lines)
    for (let i = 0; i < r.w / (z * 0.16); i++) {
      const [px, py, pr] = [r.x + rnd() * r.w, r.y - plan.high * z * 0.5 + (rnd() - 0.5) * z * 0.9, z * (0.4 + rnd() * 0.22)]
      const g = x.createRadialGradient(px, py, 0, px, py, pr)
      g.addColorStop(0, rgba(c.cloud, 0.32))
      g.addColorStop(1, rgba(c.cloud, 0))
      x.fillStyle = g
      x.fillRect(px - pr, py - pr, pr * 2, pr * 2)
    }

  // 2. the cloud
  const puffs = []
  for (const r of lines) {
    const mid = r.y - plan.high * z * 0.5
    const tall = (plan.high + plan.low) * z * 0.5
    const n = Math.max(3, Math.round(r.w / (z * 0.36)))
    for (let i = 0; i <= n; i++) {
      const px = r.x + (r.w * i) / n
      puffs.push([px + (rnd() - 0.5) * z * 0.14, mid - tall * (0.62 + rnd() * 0.2), z * (0.23 + rnd() * 0.12)], [px + (rnd() - 0.5) * z * 0.14, mid + tall * (0.72 + rnd() * 0.24), z * (0.22 + rnd() * 0.12)])
    }
    puffs.push([r.x - z * 0.04, mid, z * 0.36], [r.x + r.w + z * 0.02, mid, z * 0.36])
  }
  const blob = (grow, color, dx = 0, dy = 0) => {
    x.fillStyle = color
    for (const [px, py, pr] of puffs) {
      x.beginPath()
      x.arc(px + dx, py + dy, pr + grow, 0, TAU)
      x.fill()
    }
    for (const r of lines) x.fillRect(r.x - z * 0.1 + dx, r.y - plan.high * z + dy, r.w + z * 0.2, plan.high * z)
  }
  blob(line * 1.7, c.ink)
  blob(0, c.cloud)
  // small arcs inside the puffs
  x.strokeStyle = blend(c.cloud, c.ink, 0.42)
  x.lineWidth = line * 0.8
  for (const [px, py, pr] of puffs) {
    if (rnd() < 0.45) continue
    const a = rnd() * TAU
    x.beginPath()
    x.arc(px, py, pr * 0.74, a, a + 1.1)
    x.stroke()
  }
  // loose drops thrown off the cloud
  for (let i = 0; i < lines.length * 6; i++) {
    const r = lines[i % lines.length]
    const left = rnd() < 0.5
    const px = left ? r.x - z * (0.38 + rnd() * 0.1) : r.x + r.w + z * (0.36 + rnd() * 0.12)
    const py = r.y - rnd() * plan.high * z * 1.1 + z * 0.1
    x.beginPath()
    x.arc(px, py, z * (0.012 + rnd() * 0.03), 0, TAU)
    x.fillStyle = rnd() < 0.5 ? c.cloud : c.ink
    x.fill()
  }

  // 3. the pale line that holds the letters off the cloud, then the shadow, thrown down and to the left as the typeface throws it
  for (const l of letters)
    at(x, l, (g, u) => {
      g.strokeStyle = c.halo
      g.lineWidth = z * 0.27
      g.strokeText(l.t, u - z * 0.05, z * 0.05)
    })
  for (const l of letters)
    at(x, l, (g, u) => {
      g.strokeStyle = g.fillStyle = c.ink
      g.lineWidth = z * 0.1
      for (let i = 0; i <= 5; i++) g.strokeText(l.t, u - (z * 0.12 * i) / 5, (z * 0.12 * i) / 5)
      g.fillText(l.t, u, 0)
    })

  // 4. the letters, each over the one before it
  const tmp = sheet(z * 4, z * 2.4, s.dpr)
  for (const l of letters) {
    const own = l.half * 2 > z * 3 ? sheet(l.half * 2 + z, z * 2.4, s.dpr) : tmp
    const [ox, oy] = [l.x - own.w / 2, l.y - z * 1.6]
    at(x, l, (g, u) => {
      g.strokeStyle = c.ink
      g.lineWidth = z * 0.085
      g.strokeText(l.t, u, 0)
    })
    own.x.clearRect(0, 0, own.w, own.h)
    own.x.save()
    own.x.translate(-ox, -oy)
    at(own.x, l, (g, u) => {
      g.fillStyle = c.fill
      g.fillText(l.t, u, 0)
    })
    own.x.globalCompositeOperation = 'source-atop'
    fill(own.x, plan, lines[l.row], c)
    own.x.restore()
    x.drawImage(own.c, ox, oy, own.w, own.h)
    // the typeface's own outline and shading go over the fill
    if (plan.shade)
      at(x, l, (g, u) => {
        g.font = `400 ${z}px ${plan.shade}`
        g.fillStyle = c.ink
        g.fillText(l.t, u - z * FACE, 0)
      })

    // the line of light: a thin rim along the upper right of each letter, set in from the outline
    if (light) {
      at(light.x, l, (g, u) => {
        g.globalCompositeOperation = 'destination-out'
        g.lineWidth = z * 0.085
        g.strokeText(l.t, u, 0)
        g.fillText(l.t, u, 0)
      })
      own.x.clearRect(0, 0, own.w, own.h)
      own.x.save()
      own.x.translate(-ox, -oy)
      at(own.x, l, (g, u) => {
        g.fillStyle = c.light
        g.fillText(l.t, u, 0)
        g.globalCompositeOperation = 'destination-out'
        g.lineWidth = z * 0.055
        g.strokeText(l.t, u, 0)
        g.fillText(l.t, u - z * 0.036, z * 0.05)
        g.strokeText(l.t, u - z * 0.036, z * 0.05)
      })
      own.x.restore()
      light.x.drawImage(own.c, ox, oy, own.w, own.h)
    }
  }

  // 5. glints
  if (light)
    for (const r of lines) {
      const spots = [[r.x + r.w - z * 0.02, r.y - plan.high * z * 1.02, 0.2], [r.x + r.w * (0.25 + rnd() * 0.3), r.y - plan.high * z * 0.98, 0.13]]
      for (const [px, py, pr] of spots) {
        twinkle(light.x, px, py, z * pr)
        light.x.lineJoin = 'miter'
        light.x.lineWidth = line * 1.6
        light.x.strokeStyle = c.ink
        light.x.stroke()
        light.x.fillStyle = c.light
        light.x.fill()
      }
    }
}
