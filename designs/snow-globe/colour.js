const parts = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
const cache = new Map()

// b mixed into a: 0 is all a, 1 is all b
export function mix(a, b, t) {
  const k = `${a}${b}${Math.round(t * 200)}`
  let v = cache.get(k)
  if (!v) {
    const p = parts(a), q = parts(b)
    v = '#' + p.map((x, i) => Math.round(x + (q[i] - x) * t).toString(16).padStart(2, '0')).join('')
    if (cache.size > 4000) cache.clear()
    cache.set(k, v)
  }
  return v
}

export const fade = (hex, a) => `rgba(${parts(hex).join(',')},${a})`

const light = (hex) => {
  const [r, g, b] = parts(hex).map((v) => {
    const c = v / 255
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
export const contrast = (a, b) => {
  const [x, y] = [light(a), light(b)].sort((p, q) => q - p)
  return (x + 0.05) / (y + 0.05)
}
