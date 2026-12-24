// Picking a readable text colour for a colour chip.
const channel = (v) => {
  v /= 255
  return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
}
const luminance = (hex) => {
  const n = parseInt(hex.slice(1), 16)
  return 0.2126 * channel((n >> 16) & 255) + 0.7152 * channel((n >> 8) & 255) + 0.0722 * channel(n & 255)
}
export const contrast = (a, b) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (hi + 0.05) / (lo + 0.05)
}
// The design's own colour that reads best on its ground; plain black or white when none reads well enough.
export const inkOn = (ground, others) => {
  const best = [...others].sort((a, b) => contrast(ground, b) - contrast(ground, a))[0]
  if (best && contrast(ground, best) >= 4.5) return best
  return contrast(ground, '#111111') >= contrast(ground, '#ffffff') ? '#111111' : '#ffffff'
}
