// Pens for the canvas: flat discs, rocks and text that follows an orbit.
import { alpha, mix } from './model'

export const TAU = Math.PI * 2
export const lerp = (a, b, t) => a + (b - a) * t
export const clamp01 = (t) => Math.min(1, Math.max(0, t))
export const between = (v, lo, hi) => Math.min(hi, Math.max(lo, v))
export const smooth = (t) => {
  const x = clamp01(t)
  return x * x * (3 - 2 * x)
}

const segmenter = typeof Intl !== 'undefined' && Intl.Segmenter ? new Intl.Segmenter(undefined, { granularity: 'grapheme' }) : null
const glyphs = (text) => (segmenter ? [...segmenter.segment(text)].map((x) => x.segment) : [...text])

export function makeType(ctx) {
  let cache = new Map()
  const run = (text, font, track) => {
    const key = `${font}|${track}|${text}`
    let hit = cache.get(key)
    if (!hit) {
      ctx.font = font
      const g = glyphs(text)
      // the step to the next letter keeps the pair's own kerning
      const adv = g.map((c, i) => (i < g.length - 1 ? ctx.measureText(c + g[i + 1]).width - ctx.measureText(g[i + 1]).width : ctx.measureText(c).width) + track)
      const width = adv.reduce((a, b) => a + b, 0) - track
      hit = { g, adv, width }
      if (cache.size > 600) cache = new Map()
      cache.set(key, hit)
    }
    return hit
  }
  return {
    forget: () => (cache = new Map()),
    width: (text, font, track = 0) => run(text, font, track).width,
    // Sets text along a path. `path(t)` gives a point; the text starts `gap` pixels from t0 and runs in direction dir.
    along(text, font, track, path, t0, dir, gap, lift) {
      const { g, adv } = run(text, font, track)
      ctx.font = font
      ctx.textAlign = 'center'
      ctx.textBaseline = 'alphabetic'
      const e = 0.0005 * dir
      let t = t0
      const step = (len) => {
        // two small steps follow a squashed ellipse closely enough
        for (let i = 0; i < 2; i++) {
          const a = path(t)
          const b = path(t + e)
          t += (e * len) / 2 / (Math.hypot(b.x - a.x, b.y - a.y) || 1)
        }
      }
      step(gap)
      for (let i = 0; i < g.length; i++) {
        step((adv[i] - track) / 2)
        const a = path(t)
        const b = path(t + e)
        ctx.save()
        ctx.translate(a.x, a.y)
        ctx.rotate(Math.atan2(b.y - a.y, b.x - a.x))
        ctx.fillText(g[i], 0, -lift)
        ctx.restore()
        step((adv[i] + track) / 2)
      }
    },
    // Text on a circle, centred on its top or its foot, reading left to right both ways.
    arc(text, font, track, x, y, r, foot = false) {
      const half = run(text, font, track).width / 2 / r
      const path = (t) => ({ x: x + Math.cos(t) * r, y: y + Math.sin(t) * r })
      this.along(text, font, track, path, foot ? Math.PI / 2 + half : -Math.PI / 2 - half, foot ? -1 : 1, 0, 0)
    },
    // Cuts a text to a width, with an ellipsis.
    fit(text, font, track, max) {
      if (run(text, font, track).width <= max) return text
      const g = glyphs(text)
      let n = g.length
      while (n > 1 && run(`${g.slice(0, n).join('').trimEnd()}…`, font, track).width > max) n--
      return `${g.slice(0, n).join('').trimEnd()}…`
    },
    // Breaks a text into lines no wider than max(i).
    wrap(text, font, track, max, most) {
      const out = []
      let line = ''
      for (const w of text.split(/\s+/)) {
        const next = line ? `${line} ${w}` : w
        if (line && run(next, font, track).width > max(out.length)) {
          out.push(line)
          line = w
        } else line = next
      }
      out.push(line)
      if (out.length <= most) return out
      return [...out.slice(0, most - 1), this.fit(out.slice(most - 1).join(' '), font, track, max(most - 1))]
    },
  }
}

// The side turned from the light: everything of the shape outside a disc that is shifted toward the light.
export function shade(ctx, x, y, r, dir, ink) {
  ctx.beginPath()
  ctx.rect(x - r * 1.3, y - r * 1.3, r * 2.6, r * 2.6)
  ctx.arc(x + Math.cos(dir) * r * 0.42, y + Math.sin(dir) * r * 0.42, r * 1.04, 0, TAU)
  ctx.fillStyle = ink
  ctx.fill('evenodd')
}

export function disc(ctx, x, y, r, color) {
  ctx.beginPath()
  ctx.arc(x, y, Math.max(0, r), 0, TAU)
  ctx.fillStyle = color
  ctx.fill()
}

// A planet: a flat disc, wavy bands that drift, and a shadowed side. `land` 0..1 flattens it into ground.
export function planet(ctx, x, y, r, { color, light, spin, land, colors, bands }) {
  ctx.save()
  ctx.beginPath()
  ctx.arc(x, y, r, 0, TAU)
  ctx.clip()
  ctx.fillStyle = color
  ctx.fillRect(x - r, y - r, r * 2, r * 2)
  if (bands && land < 1) {
    ctx.save()
    ctx.globalAlpha = 1 - land
    ctx.translate(x, y)
    ctx.rotate(-0.34)
    const tones = [mix(color, colors.text, 0.3), mix(color, colors.space, 0.26), mix(color, colors.star, 0.38)]
    const rows = [
      [-0.62, 0.17, 0.035, 5, 1],
      [-0.12, 0.27, 0.05, 4, 0.7],
      [0.5, 0.15, 0.04, 6, 1.3],
    ]
    rows.forEach(([top, thick, wave, n, pace], i) => {
      ctx.beginPath()
      const steps = 40
      const edge = (k, v, ph) => [((k / steps) * 2 - 1) * r * 1.05, (v + wave * Math.sin((k / steps) * n * Math.PI + spin * pace + ph)) * r]
      for (let k = 0; k <= steps; k++) ctx.lineTo(...edge(k, top, i))
      for (let k = steps; k >= 0; k--) ctx.lineTo(...edge(k, top + thick, i + 1.9))
      ctx.fillStyle = tones[i]
      ctx.fill()
    })
    ctx.restore()
  }
  ctx.globalAlpha = 1
  if (land < 1) shade(ctx, x, y, r, light, alpha(colors.space, 0.46 * (1 - land)))
  ctx.restore()
}

// Two thin layers just under a horizon, so that it reads as the edge of a round thing.
export function crust(ctx, x, y, r, color, colors, land, u) {
  if (land <= 0) return
  ctx.globalAlpha = land
  ;[
    [0, 9 * u, mix(color, colors.text, 0.55)],
    [17 * u, 3 * u, mix(color, colors.text, 0.3)],
    [28 * u, 1.5 * u, mix(color, colors.text, 0.3)],
  ].forEach(([depth, thick, ink]) => {
    ctx.beginPath()
    ctx.arc(x, y, r - depth - thick / 2, -Math.PI / 2 - 0.6, -Math.PI / 2 + 0.6)
    ctx.lineWidth = thick
    ctx.strokeStyle = ink
    ctx.stroke()
  })
  ctx.globalAlpha = 1
}

const edgeAt = (shape, a) => {
  const n = shape.length
  const q = ((a % TAU) + TAU) % TAU
  let i = shape.findIndex((p) => p.a > q)
  if (i < 0) i = 0
  const p2 = shape[i]
  const p1 = shape[(i + n - 1) % n]
  const span = (p2.a - p1.a + TAU) % TAU
  const into = (q - p1.a + TAU) % TAU
  return (p1.r * p2.r * Math.sin(span)) / (p1.r * Math.sin(into) + p2.r * Math.sin(span - into))
}
// A rock with flat sides. As it becomes ground its few corners give way to many small ones.
export function rock(ctx, x, y, r, { color, light, turn, shape, land = 0, colors }) {
  ctx.save()
  ctx.beginPath()
  if (land > 0) {
    const n = 260
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU
      const rough = 1 + 0.0022 * (2 + Math.sin(i * 2.4) + Math.sin(i * 5.1))
      const q = r * lerp(edgeAt(shape, a - turn), rough, land)
      ctx.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q)
    }
  } else for (const p of shape) ctx.lineTo(x + Math.cos(p.a + turn) * p.r * r, y + Math.sin(p.a + turn) * p.r * r)
  ctx.closePath()
  ctx.fillStyle = color
  ctx.fill()
  if (land < 1 && r > 2) {
    ctx.clip()
    shade(ctx, x, y, r, light, alpha(colors.space, 0.42 * (1 - land)))
  }
  ctx.restore()
}
