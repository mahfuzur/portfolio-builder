// The music symbols, drawn for this design. Every one is a stroke of a broad nib: a line of points
// [x, y, width] that the pen follows, so each can be written out as well as shown. One unit is the
// gap between two stave lines; y grows downwards.

const round = (n) => Math.round(n * 100) / 100

// A smooth curve through the points (Catmull-Rom), cut into short even steps.
export function smooth(points, steps = 8) {
  const out = []
  for (let i = 0; i < points.length - 1; i++) {
    const p = [points[Math.max(0, i - 1)], points[i], points[i + 1], points[Math.min(points.length - 1, i + 2)]]
    for (let s = 0; s < steps; s++) {
      const t = s / steps
      out.push(
        [0, 1, 2].map((k) => {
          const [a, b, c, d] = p.map((q) => q[k])
          return 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t)
        })
      )
    }
  }
  out.push(points[points.length - 1])
  return out
}

export const place = (points, x, y, k) => points.map((p) => [x + p[0] * k, y + p[1] * k, p[2] * k])

export const lengthOf = (points) => points.reduce((sum, p, i) => (i ? sum + Math.hypot(p[0] - points[i - 1][0], p[1] - points[i - 1][1]) : 0), 0)

// The outline of a stroke, or of its first part (0 to 1), with a round start and a round end.
export function outline(points, part = 1) {
  if (part <= 0) return { d: '', tip: points[0] }
  const last = (points.length - 1) * Math.min(1, part)
  const whole = Math.floor(last)
  const line = points.slice(0, whole + 1)
  if (last > whole) line.push(points[whole].map((v, k) => v + (points[whole + 1][k] - v) * (last - whole)))
  const tip = line[line.length - 1]
  if (line.length < 2) return { d: '', tip }
  const left = []
  const right = []
  line.forEach((p, i) => {
    const a = line[Math.max(0, i - 1)]
    const b = line[Math.min(line.length - 1, i + 1)]
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1
    const nx = (-(b[1] - a[1]) / len) * (Math.max(0, p[2]) / 2)
    const ny = ((b[0] - a[0]) / len) * (Math.max(0, p[2]) / 2)
    left.push(`${round(p[0] + nx)} ${round(p[1] + ny)}`)
    right.push(`${round(p[0] - nx)} ${round(p[1] - ny)}`)
  })
  const r = (w) => round(Math.max(0.05, w / 2))
  const end = right.reverse()
  return { d: `M${left.join('L')}A${r(tip[2])} ${r(tip[2])} 0 0 0 ${end[0]}L${end.slice(1).join('L')}A${r(line[0][2])} ${r(line[0][2])} 0 0 0 ${left[0]}Z`, tip }
}

// Around the G line.
export const TREBLE = smooth([
  [0.12, 0.5, 0.1], [-0.38, 0.32, 0.13], [-0.42, -0.35, 0.16], [0.2, -0.82, 0.3], [0.98, -0.42, 0.38], [1.12, 0.38, 0.32],
  [0.42, 1, 0.2], [-0.55, 0.88, 0.26], [-1.25, 0.12, 0.42], [-1.12, -0.98, 0.46], [-0.4, -1.95, 0.4], [0.42, -2.75, 0.32],
  [0.8, -3.6, 0.26], [0.58, -4.38, 0.13], [0.12, -4.02, 0.14], [-0.02, -3.1, 0.17], [0.16, -1.8, 0.16], [0.42, -0.2, 0.15],
  [0.66, 1.4, 0.15], [0.62, 2.2, 0.14], [0.1, 2.72, 0.16], [-0.48, 2.56, 0.3], [-0.52, 2.12, 0.62], [-0.44, 2.08, 0.66],
], 7)
// Around the F line.
export const BASS = smooth([
  [0.16, 0.06, 0.66], [0.06, 0.02, 0.66], [-0.2, -0.32, 0.22], [0.02, -0.82, 0.16], [0.68, -1.06, 0.2], [1.44, -0.72, 0.42],
  [1.62, 0.1, 0.5], [1.2, 1.1, 0.34], [0.4, 1.88, 0.18], [-0.42, 2.36, 0.07],
])
// Around the middle line: four crotchets in a bar.
export const COMMON = smooth([
  [0.66, -0.42, 0.42], [0.58, -0.5, 0.4], [0.46, -0.86, 0.14], [0, -1, 0.14], [-0.56, -0.68, 0.36], [-0.74, 0, 0.5], [-0.56, 0.68, 0.36], [0.02, 1, 0.14],
  [0.5, 0.86, 0.12], [0.78, 0.4, 0.08],
])
export const FLAT = smooth([[0, -0.1, 0.12], [0.4, -0.46, 0.26], [0.72, -0.2, 0.34], [0.5, 0.26, 0.2], [0, 0.66, 0.1]], 5)
export const REST = smooth([
  [-0.26, -1.42, 0.1], [0.02, -1.08, 0.2], [0.26, -0.72, 0.34], [0, -0.3, 0.42], [-0.12, 0, 0.26], [0.12, 0.36, 0.18], [0.42, 0.72, 0.16],
], 5)
export const REST_HOOK = smooth([[0.42, 0.72, 0.16], [0, 0.52, 0.34], [-0.34, 0.74, 0.36], [-0.2, 1.12, 0.2], [0.12, 1.44, 0.08]], 5)
// From the end of a stem that points up.
export const FLAG = smooth([[0, 0.1, 0.24], [0.16, 0.62, 0.42], [0.66, 1.18, 0.26], [0.92, 1.8, 0.17], [0.7, 2.62, 0.07]], 5)
export const PAUSE = smooth([[-1.2, 0.1, 0.1], [-0.92, -0.62, 0.24], [0, -1.12, 0.36], [0.92, -0.62, 0.24], [1.2, 0.1, 0.1]], 6)
// The brace that joins two staves, one unit high; it is stretched to fit.
export const BRACE = smooth([[0, -0.5, 0.05], [-0.38, -0.4, 0.3], [-0.2, -0.14, 0.32], [-0.62, 0, 0.06], [-0.2, 0.14, 0.32], [-0.38, 0.4, 0.3], [0, 0.5, 0.05]])

// Written notes: an egg leaning on its line. The open one has a slanted hole.
export const HEAD = 'M-0.6 0.2C-0.7 -0.14 -0.2 -0.5 0.22 -0.47C0.52 -0.45 0.68 -0.3 0.6 0C0.5 0.32 0.08 0.5 -0.24 0.48C-0.44 0.46 -0.56 0.36 -0.6 0.2Z'
export const OPEN = `${HEAD}M-0.46 0.24C-0.36 0.42 0.52 -0.06 0.48 -0.24C0.4 -0.42 -0.54 0.04 -0.46 0.24Z`
export const WHOLE = 'M-0.86 0C-0.86 -0.32 -0.44 -0.5 0 -0.5C0.44 -0.5 0.86 -0.32 0.86 0C0.86 0.32 0.44 0.5 0 0.5C-0.44 0.5 -0.86 0.32 -0.86 0ZM-0.38 -0.14C-0.3 0.18 -0.02 0.38 0.2 0.36C0.42 0.34 0.44 0.14 0.38 -0.02C0.26 -0.28 0.06 -0.4 -0.14 -0.38C-0.32 -0.36 -0.4 -0.26 -0.38 -0.14Z'
export const ACCENT = [[-0.62, -0.34, 0.12], [0.62, 0, 0.2], [-0.62, 0.34, 0.12]]
