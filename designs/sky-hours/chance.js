// Chance that is the same on every visit: a text goes in, a row of numbers from 0 to 1 comes out.
export function chance(text) {
  let h = 1779033703
  for (const c of String(text)) {
    h = Math.imul(h ^ c.codePointAt(0), 3432918353)
    h = (h << 13) | (h >>> 19)
  }
  return () => {
    h = (h + 0x6d2b79f5) | 0
    let t = Math.imul(h ^ (h >>> 15), 1 | h)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v))
export const smooth = (v) => {
  const t = clamp(v)
  return t * t * (3 - 2 * t)
}
