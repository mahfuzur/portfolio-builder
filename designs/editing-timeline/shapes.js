// Everything drawn on this page comes from words: a clip's waveform, a frame's emblem, the size of a title.

const letters = (text) => String(text || '').split(/\s+/).map((w) => [...w.replace(/[^\p{L}\p{N}]/gu, '')]).filter((w) => w.length)

// One burst per word, as loud and as long as the word, with a breath between words.
// Returns the path, how many bars it has and how many pixels it covers.
export function wave(text, width) {
  let bars = []
  for (const w of letters(text)) {
    const n = Math.min(w.length, 14)
    const loud = Math.min(1, 0.22 + n / 11)
    for (let i = 0; i < n; i++) {
      const swell = Math.sin((Math.PI * (i + 0.6)) / (n + 0.2))
      bars.push(Math.max(0.08, loud * swell * (0.72 + ((w[i].codePointAt(0) * 7) % 10) / 34)))
    }
    bars.push(0.03)
  }
  const room = Math.max(8, Math.floor(width / 3))
  if (bars.length > room) {
    const step = bars.length / room
    bars = Array.from({ length: room }, (_, i) => Math.max(...bars.slice(Math.floor(i * step), Math.max(Math.floor(i * step) + 1, Math.floor((i + 1) * step)))))
  }
  if (!bars.length) return null
  const d = bars.map((a, i) => `M${i + 0.5} ${(50 - a * 48).toFixed(1)}V${(50 + a * 48).toFixed(1)}`).join('')
  return { d, n: bars.length, w: bars.length * Math.min(4.5, width / bars.length) }
}

const at = (a, r) => `${(100 + Math.cos(a) * r).toFixed(1)} ${(100 + Math.sin(a) * r).toFixed(1)}`

// One unbroken line around a circle, one tooth per word: longer words reach further out.
// Jobs get square teeth, projects points, learning petals.
export function emblem(kind, text) {
  let sizes = letters(text).map((w) => Math.min(w.length, 13))
  if (!sizes.length) sizes = [3, 5, 4]
  const start = -Math.PI / 2
  while (sizes.length < 9) sizes = [...sizes, ...sizes]
  if (sizes.length > 22) sizes = sizes.slice(0, 22)
  const max = Math.max(...sizes)
  const min = Math.min(...sizes)
  const out = (n) => 62 + ((n - min) / Math.max(1, max - min)) * 34
  const step = (2 * Math.PI) / sizes.length
  const inner = 46
  let d = `M${at(start, inner)}`
  sizes.forEach((n, i) => {
    const a = start + i * step
    const r = out(n)
    if (kind === 'square') d += `L${at(a, r)}A${r} ${r} 0 0 1 ${at(a + step * 0.56, r)}L${at(a + step * 0.56, inner)}A${inner} ${inner} 0 0 1 ${at(a + step, inner)}`
    else if (kind === 'point') d += `L${at(a + step / 2, r + 2)}L${at(a + step, inner)}`
    else d += `C${at(a - step * 0.25, r + 8)} ${at(a + step * 1.25, r + 8)} ${at(a + step, inner)}`
  })
  // the same line runs on inwards and closes the hub
  const hub = kind === 'point' ? 20 : 24
  return `${d}L${at(start, hub)}A${hub} ${hub} 0 1 1 ${at(start - 0.02, hub)}`
}

// The person's own frames carry one unbroken line from edge to edge instead: every letter swings it once,
// every word is one swell, and between words it runs flat. Drawn in a box 1000 wide and 200 high.
export function spoken(text) {
  const words = []
  let n = 0
  for (const w of letters(text)) {
    if (n + w.length > 84 && words.length) break
    words.push(w.slice(0, 24))
    n += w.length
  }
  const units = words.reduce((k, w) => k + w.length + 1.6, 0) + 5
  const step = 1000 / units
  let x = step * 3.3
  let y = 100
  let d = `M-5 100H${x.toFixed(1)}`
  let side = -1
  for (const w of words) {
    const loud = Math.min(1, 0.3 + w.length / 12)
    w.forEach((c, i) => {
      const swell = Math.sin((Math.PI * (i + 0.7)) / (w.length + 0.4)) ** 0.8
      const to = 100 + side * Math.max(6, 92 * loud * swell * (0.7 + ((c.codePointAt(0) * 7) % 10) / 32))
      d += `C${(x + step / 2).toFixed(1)} ${y.toFixed(1)} ${(x + step / 2).toFixed(1)} ${to.toFixed(1)} ${(x + step).toFixed(1)} ${to.toFixed(1)}`
      x += step
      y = to
      side = -side
    })
    d += `C${(x + step / 2).toFixed(1)} ${y.toFixed(1)} ${(x + step / 2).toFixed(1)} 100 ${(x + step).toFixed(1)} 100h${(step * 0.6).toFixed(1)}`
    x += step * 1.6
    y = 100
  }
  return `${d}H1005`
}

// A rough width of a text in ems, set in the narrow bold cut. Wide scripts count one em a character.
function ems(text) {
  let w = 0
  for (const c of text) {
    if (/[\u1100-\u11ff\u2e80-\u9fff\uac00-\ud7af\uf900-\ufaff\uff00-\uff60]|[\u{1f000}-\u{3ffff}]/u.test(c)) w += 1.02
    else if (/[iljI.,:;'’|!()\-\s]/.test(c)) w += 0.25
    else if (/[mwMW@%&]/.test(c)) w += 0.72
    else if (/[A-Z0-9]/.test(c)) w += 0.53
    else if (c.charCodeAt(0) < 0x250) w += 0.46
    else w += 0.62
  }
  return w * 0.88
}

// Breaks a title into at most `max` lines, as even as they can be, and says how wide the widest is in ems.
export function fit(text, max = 2) {
  const words = String(text).split(/\s+/).filter(Boolean)
  const best = (from, left) => {
    if (left === 1 || from === words.length - 1) {
      const line = words.slice(from).join(' ')
      return { lines: [line], em: ems(line) }
    }
    let pick = null
    for (let cut = from + 1; cut <= words.length; cut++) {
      const line = words.slice(from, cut).join(' ')
      const rest = cut < words.length ? best(cut, left - 1) : { lines: [], em: 0 }
      const em = Math.max(ems(line), rest.em)
      if (!pick || em < pick.em) pick = { lines: [line, ...rest.lines], em }
    }
    return pick
  }
  if (!words.length) return { lines: [], em: 1 }
  // a very long title would take too many tries to balance; let the page wrap it instead
  if (words.length > 14) return { lines: [words.join(' ')], em: ems(words.join(' ')) / max + 2 }
  return best(0, max)
}

const channel = (v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)
// how light a six-digit hex colour is, 0 to 1
export const light = (hex) => {
  const [r, g, b] = [1, 3, 5].map((i) => channel(parseInt(hex.slice(i, i + 2), 16) / 255))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
