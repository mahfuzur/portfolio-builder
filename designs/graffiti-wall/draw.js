// Small things every painter on the wall uses.

export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v))
export const mix = (a, b, t) => a + (b - a) * t
export const TAU = Math.PI * 2

// The same text always gives the same row of numbers, so a wall looks the same on every visit.
export function randomFrom(text) {
  let h = 2166136261
  for (const c of String(text)) h = Math.imul(h ^ c.codePointAt(0), 16777619)
  return () => {
    h = (h + 0x6d2b79f5) | 0
    let t = Math.imul(h ^ (h >>> 15), 1 | h)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function rgb(hex) {
  let h = hex.slice(1)
  if (h.length === 3) h = [...h].map((c) => c + c).join('')
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16))
}
export const rgba = (hex, a) => `rgba(${rgb(hex).join(',')},${a})`
export const blend = (a, b, t) => {
  const [p, q] = [rgb(a), rgb(b)]
  return `#${p.map((v, i) => Math.round(mix(v, q[i], t)).toString(16).padStart(2, '0')).join('')}`
}

// A drawing surface `w` by `h` page pixels. Null when the browser will not give one.
export function sheet(w, h, dpr = 1) {
  const c = document.createElement('canvas')
  c.width = Math.max(1, Math.ceil(w * dpr))
  c.height = Math.max(1, Math.ceil(h * dpr))
  const x = c.getContext('2d')
  if (!x) return null
  x.scale(dpr, dpr)
  return { c, x, w, h, dpr }
}

// A star with four thin points, the way a glint is drawn with a marker.
export function twinkle(x, cx, cy, r, waist = 0.2) {
  x.beginPath()
  for (let i = 0; i < 4; i++) {
    const a = (i * TAU) / 4 - TAU / 4
    const b = a + TAU / 8
    x[i ? 'lineTo' : 'moveTo'](cx + Math.cos(a) * r, cy + Math.sin(a) * r)
    x.lineTo(cx + Math.cos(b) * r * waist * 1.4, cy + Math.sin(b) * r * waist * 1.4)
  }
  x.closePath()
}
