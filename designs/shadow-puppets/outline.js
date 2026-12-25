// The cutter's bench. A silhouette is one closed outline and a list of holes, each a list of points.
// To flow one silhouette into another, both are cut again with the same number of points, keeping every
// corner of each, and the points then travel in straight lines.

const f = (n) => Math.round(n * 10) / 10

// Flattens an absolute path (M L H V C Q Z) into points.
export function trace(d) {
  const pts = []
  let x = 0
  let y = 0
  for (const [, cmd, rest] of d.matchAll(/([MLHVCQZ])([^MLHVCQZ]*)/g)) {
    const n = (rest.match(/-?\d*\.?\d+/g) || []).map(Number)
    const size = { M: 2, L: 2, H: 1, V: 1, C: 6, Q: 4 }[cmd]
    for (let i = 0; size && i + size <= n.length; i += size) {
      const a = n.slice(i, i + size)
      if (cmd === 'H') pts.push([(x = a[0]), y])
      else if (cmd === 'V') pts.push([x, (y = a[0])])
      else if (cmd === 'M' || cmd === 'L') pts.push([(x = a[0]), (y = a[1])])
      else {
        const c = cmd === 'C' ? a : [x + (2 * (a[0] - x)) / 3, y + (2 * (a[1] - y)) / 3, a[2] + (2 * (a[0] - a[2])) / 3, a[3] + (2 * (a[1] - a[3])) / 3, a[2], a[3]]
        const steps = 9
        for (let k = 1; k <= steps; k++) {
          const t = k / steps
          const m = 1 - t
          pts.push([
            m * m * m * x + 3 * m * m * t * c[0] + 3 * m * t * t * c[2] + t * t * t * c[4],
            m * m * m * y + 3 * m * m * t * c[1] + 3 * m * t * t * c[3] + t * t * t * c[5],
          ])
        }
        x = c[4]
        y = c[5]
      }
    }
  }
  return pts
}

export const draw = (points) => points.map(([x, y], i) => `${i ? 'L' : 'M'}${f(x)} ${f(y)}`).join('') + 'Z'
export const drawShape = (shape) => draw(shape.outline) + shape.holes.map(draw).join('')

// Where each point lies along its closed line, from 0 to 1.
function places(points) {
  const at = [0]
  for (let i = 1; i <= points.length; i++) {
    const [a, b] = [points[i - 1], points[i % points.length]]
    at.push(at[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1]))
  }
  const all = at[at.length - 1] || 1
  return at.map((v) => v / all)
}

function cut(points, at, wanted) {
  let i = 0
  return wanted.map((t) => {
    while (i < at.length - 2 && at[i + 1] < t) i++
    const span = at[i + 1] - at[i]
    const k = span > 0 ? Math.min(1, Math.max(0, (t - at[i]) / span)) : 0
    const a = points[i]
    const b = points[(i + 1) % points.length]
    return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]
  })
}

function match(a, b) {
  const pa = places(a)
  const pb = places(b)
  const wanted = [...pa.slice(0, -1), ...pb.slice(0, -1)].sort((x, y) => x - y).filter((v, i, all) => !i || v - all[i - 1] > 1e-6)
  return [cut(a, pa, wanted), cut(b, pb, wanted)]
}

const middle = (points) => {
  let x = 0
  let y = 0
  for (const p of points) {
    x += p[0]
    y += p[1]
  }
  return [x / points.length, y / points.length]
}

// Prepares the way from one silhouette to another. The function it returns gives the shape at 0..1.
export function flow(from, to) {
  const line = match(from.outline, to.outline)
  const cuts = []
  for (let i = 0; i < Math.max(from.holes.length, to.holes.length); i++) {
    const a = from.holes[i]
    const b = to.holes[i]
    // a hole with no partner opens from, or closes to, a point
    if (a && b) cuts.push(match(a, b))
    else if (a) cuts.push([a, a.map(() => middle(a))])
    else cuts.push([b.map(() => middle(b)), b])
  }
  const between = ([a, b], t) => a.map((p, i) => [p[0] + (b[i][0] - p[0]) * t, p[1] + (b[i][1] - p[1]) * t])
  return (t) => ({
    outline: between(line, t),
    // on the way every hole closes and opens again, so that no light falls outside the card
    holes: cuts.map((pair) => {
      const hole = between(pair, t)
      const open = (1 - 2 * t) ** 2
      const [x, y] = middle(hole)
      return hole.map((p) => [x + (p[0] - x) * open, y + (p[1] - y) * open])
    }),
  })
}
