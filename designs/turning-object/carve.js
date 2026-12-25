// Letters for cutting into the clay. They are drawn on a small canvas as seen from the front of a side and
// kept as two grey pictures: the letters with a slightly soft edge (the walls of the cut) and a wide blur
// (the gloom inside it).

export const EXTENT = 1.2 // the picture reaches this far from the middle of the object, in object units
const SIZE = 1024
const PX = SIZE / (2 * EXTENT)

function blur(from, radius, box) {
  const [x0, y0, x1, y1] = box
  const to = new Uint8Array(from.length)
  const n = radius * 2 + 1
  const mid = new Float32Array(from.length)
  for (let y = y0; y < y1; y++) {
    let sum = 0
    for (let x = x0 - radius; x <= x0 + radius; x++) sum += from[y * SIZE + x]
    for (let x = x0; x < x1; x++) {
      mid[y * SIZE + x] = sum / n
      sum += from[y * SIZE + x + radius + 1] - from[y * SIZE + x - radius]
    }
  }
  for (let x = x0; x < x1; x++) {
    let sum = 0
    for (let y = y0 - radius; y <= y0 + radius; y++) sum += mid[y * SIZE + x]
    for (let y = y0; y < y1; y++) {
      to[y * SIZE + x] = sum / n
      sum += mid[(y + radius + 1) * SIZE + x] - mid[(y - radius) * SIZE + x]
    }
  }
  return to
}

// marks: { text, x, y, size, room, mono, arc, together }. `room` is the width the words may take; words that are
// `together` are all set at the size of the one that had to shrink most.
export function carve(marks, fonts) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = SIZE
  const c = canvas.getContext('2d', { willReadFrequently: true })
  c.fillStyle = '#fff'
  c.textAlign = 'center'
  c.textBaseline = 'alphabetic'
  const set = (m, px) => {
    c.font = `${m.mono ? 600 : 700} ${px}px ${m.mono ? fonts.mono : fonts.sans}`
    if ('letterSpacing' in c) c.letterSpacing = `${(m.mono ? 0.02 : 0.005) * px}px`
  }
  const words = marks.filter((m) => m.text)
  const sizes = words.map((m) => {
    const px = m.size * PX
    set(m, px)
    return px * Math.min(1, (m.room * PX) / Math.max(1, c.measureText(m.text).width))
  })
  const least = {}
  words.forEach((m, i) => {
    if (m.together) least[m.together] = Math.min(least[m.together] ?? Infinity, sizes[i])
  })
  let [x0, y0, x1, y1] = [SIZE, SIZE, 0, 0]
  words.forEach((m, i) => {
    const px = m.together ? least[m.together] : sizes[i]
    set(m, px)
    const lift = px * 0.355 // half the height of a capital
    if (m.arc) {
      const r = m.arc * PX
      const letters = Array.from(m.text)
      const total = c.measureText(m.text).width
      let run = -total / 2
      for (const l of letters) {
        const w = c.measureText(l).width
        const a = (run + w / 2) / (r + lift)
        c.save()
        c.translate(SIZE / 2, SIZE / 2)
        c.rotate(-a)
        c.fillText(l, 0, r + lift)
        c.restore()
        run += w * 1.02
      }
      ;[x0, y0, x1, y1] = [0, 0, SIZE, SIZE]
      return
    }
    const x = SIZE / 2 + m.x * PX
    // lines that had to shrink also move closer to each other
    const y = SIZE / 2 - m.y * PX * (m.together ? Math.min(1, 0.2 + (0.8 * px) / (m.size * PX)) : 1)
    c.fillText(m.text, x, y + lift)
    const w = Math.min(m.room * PX, c.measureText(m.text).width) / 2 + px * 0.3
    x0 = Math.min(x0, x - w)
    x1 = Math.max(x1, x + w)
    y0 = Math.min(y0, y - px)
    y1 = Math.max(y1, y + px)
  })
  const out = new Uint8Array(SIZE * SIZE * 2)
  if (!words.length) return { data: out, size: SIZE }
  const pixels = c.getImageData(0, 0, SIZE, SIZE).data
  const ink = new Uint8Array(SIZE * SIZE)
  for (let i = 0; i < ink.length; i++) ink[i] = pixels[i * 4 + 3]
  const pad = 24
  const box = [Math.max(pad, Math.floor(x0 - 20)), Math.max(pad, Math.floor(y0 - 20)), Math.min(SIZE - pad, Math.ceil(x1 + 20)), Math.min(SIZE - pad, Math.ceil(y1 + 20))]
  const wall = blur(blur(ink, 1, box), 1, box)
  const gloom = blur(blur(ink, 5, box), 5, box)
  for (let i = 0; i < ink.length; i++) {
    out[i * 2] = wall[i]
    out[i * 2 + 1] = gloom[i]
  }
  canvas.width = canvas.height = 0
  return { data: out, size: SIZE }
}
