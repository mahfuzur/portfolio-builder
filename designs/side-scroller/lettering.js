// Fits the name onto the arch's board and the sentence onto its banner.
import { lines } from './paper'

const LINE = 1.02

export function fitName(name, face, width, height) {
  const c = document.createElement('canvas').getContext('2d')
  c.font = `800 100px ${face}`
  const wide = (t) => c.measureText(t).width / 100
  const words = name.split(/\s+/)
  let best = { rows: [name], size: Math.min(height * 0.84, width / wide(name)) }
  for (let i = 1; i < words.length; i++) {
    const rows = [words.slice(0, i).join(' '), words.slice(i).join(' ')]
    const size = Math.min((height * 0.94) / (2 * LINE), width / Math.max(...rows.map(wide)))
    if (size > best.size) best = { rows, size }
  }
  return best
}

export function fitBanner(text, face, width, height, most) {
  const c = document.createElement('canvas').getContext('2d')
  const tall = 1.18
  for (let size = most; ; size -= 0.5) {
    c.font = `600 ${size}px ${face}`
    const room = Math.max(1, Math.floor(height / (size * tall)))
    const whole = lines(c, text, width, 99)
    if (whole.length > room && size > 11) continue
    if (whole.length > room) return { rows: lines(c, text, width, room), size }
    // the same number of lines, as even as they can be
    let [lo, hi] = [width * 0.4, width]
    while (hi - lo > 2) {
      const m = (lo + hi) / 2
      if (lines(c, text, m, 99).length > whole.length) lo = m
      else hi = m
    }
    return { rows: lines(c, text, hi, 99), size }
  }
}
