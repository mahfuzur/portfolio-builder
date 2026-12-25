export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x))
export const mix = (a, b, t) => a + (b - a) * t
export const smooth = (a, b, x) => {
  const t = clamp((x - a) / (b - a))
  return t * t * (3 - 2 * t)
}

// the same name always gives the same land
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

// smooth noise between -1 and 1
export function makeNoise(rnd) {
  const table = new Uint8Array(512)
  const order = Array.from({ length: 256 }, (_, i) => i)
  for (let i = 255; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1))
    ;[order[i], order[j]] = [order[j], order[i]]
  }
  for (let i = 0; i < 512; i++) table[i] = order[i & 255]
  const gx = Float32Array.from({ length: 256 }, (_, i) => Math.cos((i / 256) * Math.PI * 2))
  const gy = Float32Array.from({ length: 256 }, (_, i) => Math.sin((i / 256) * Math.PI * 2))
  return (x, y) => {
    const xi = Math.floor(x)
    const yi = Math.floor(y)
    const u = x - xi
    const v = y - yi
    const X = xi & 255
    const Y = yi & 255
    const a = table[table[X] + Y]
    const b = table[table[X + 1] + Y]
    const c = table[table[X] + Y + 1]
    const d = table[table[X + 1] + Y + 1]
    const fu = u * u * u * (u * (u * 6 - 15) + 10)
    const fv = v * v * v * (v * (v * 6 - 15) + 10)
    const n0 = gx[a] * u + gy[a] * v
    const n1 = gx[b] * (u - 1) + gy[b] * v
    const n2 = gx[c] * u + gy[c] * (v - 1)
    const n3 = gx[d] * (u - 1) + gy[d] * (v - 1)
    return 1.5 * (n0 + (n1 - n0) * fu + (n2 + (n3 - n2) * fu - n0 - (n1 - n0) * fu) * fv)
  }
}

// a line through a grid of numbers wherever they equal `level` (marching squares), joined into long lines
export function trace(grid, cols, rows, cell, level, box) {
  const i0 = box ? clamp(Math.floor(box[0] / cell), 0, cols - 2) : 0
  const j0 = box ? clamp(Math.floor(box[1] / cell), 0, rows - 2) : 0
  const i1 = box ? clamp(Math.ceil(box[2] / cell), 1, cols - 1) : cols - 1
  const j1 = box ? clamp(Math.ceil(box[3] / cell), 1, rows - 1) : rows - 1
  const L = level + 1e-5
  const next = new Map() // edge -> the edges joined to it
  const join = (a, b) => {
    if (next.has(a)) next.get(a).push(b)
    else next.set(a, [b])
    if (next.has(b)) next.get(b).push(a)
    else next.set(b, [a])
  }
  for (let j = j0; j < j1; j++)
    for (let i = i0; i < i1; i++) {
      const n = j * cols + i
      const a = grid[n] > L
      const b = grid[n + 1] > L
      const c = grid[n + cols + 1] > L
      const d = grid[n + cols] > L
      if (a === b && b === c && c === d) continue
      // edges: even numbers run across, odd numbers run down
      const top = n * 2
      const left = n * 2 + 1
      const right = (n + 1) * 2 + 1
      const foot = (n + cols) * 2
      const hit = []
      if (a !== b) hit.push(top)
      if (b !== c) hit.push(right)
      if (c !== d) hit.push(foot)
      if (d !== a) hit.push(left)
      if (hit.length === 2) join(hit[0], hit[1])
      else {
        const mid = (grid[n] + grid[n + 1] + grid[n + cols] + grid[n + cols + 1]) / 4 > L
        if (mid === a) {
          join(top, right)
          join(foot, left)
        } else {
          join(top, left)
          join(right, foot)
        }
      }
    }
  const at = (e) => {
    const n = e >> 1
    const i = n % cols
    const j = (n - i) / cols
    if (e & 1) {
      const t = (L - grid[n]) / (grid[n + cols] - grid[n])
      return [i * cell, (j + t) * cell]
    }
    const t = (L - grid[n]) / (grid[n + 1] - grid[n])
    return [(i + t) * cell, j * cell]
  }
  const used = new Set()
  const lines = []
  const walk = (from) => {
    const line = [at(from)]
    used.add(from)
    let e = from
    for (;;) {
      const to = next.get(e).find((x) => !used.has(x))
      if (to === undefined) break
      used.add(to)
      line.push(at(to))
      e = to
    }
    return [line, next.get(e).includes(from) && line.length > 3]
  }
  // open lines from their ends first, then the closed rings
  for (const [e, to] of next) if (to.length === 1 && !used.has(e)) lines.push(walk(e)[0])
  for (const e of next.keys())
    if (!used.has(e)) {
      const [line, closed] = walk(e)
      if (closed) line.push(line[0])
      lines.push(line)
    }
  return lines
}

// fewer points for the same line (Douglas-Peucker)
export function thin(line, by) {
  if (line.length < 3) return line
  const keep = new Uint8Array(line.length)
  keep[0] = keep[line.length - 1] = 1
  const jobs = [[0, line.length - 1]]
  while (jobs.length) {
    const [a, b] = jobs.pop()
    const [ax, ay] = line[a]
    const dx = line[b][0] - ax
    const dy = line[b][1] - ay
    const len = Math.hypot(dx, dy)
    let far = 0
    let at = -1
    for (let i = a + 1; i < b; i++) {
      const px = line[i][0] - ax
      const py = line[i][1] - ay
      const d = len < 1e-6 ? Math.hypot(px, py) : Math.abs(px * dy - py * dx) / len
      if (d > far) [far, at] = [d, i]
    }
    if (far > by) {
      keep[at] = 1
      jobs.push([a, at], [at, b])
    }
  }
  return line.filter((_, i) => keep[i])
}

// an SVG path in whole numbers, each point given as a step from the last
export function toPath(line, dx = 0, dy = 0, k = 1) {
  let [x, y] = [Math.round((line[0][0] - dx) * k), Math.round((line[0][1] - dy) * k)]
  let d = `M${x} ${y}l`
  let first = true
  for (let i = 1; i < line.length; i++) {
    const nx = Math.round((line[i][0] - dx) * k)
    const ny = Math.round((line[i][1] - dy) * k)
    if (nx === x && ny === y) continue
    d += `${first || nx < x ? '' : ' '}${nx - x}${ny < y ? '' : ' '}${ny - y}`
    first = false
    x = nx
    y = ny
  }
  return first ? '' : d
}

// the same, drawn as soft curves through the points
export function toCurve(pts) {
  const f = (n) => n.toFixed(1)
  if (pts.length < 3) return pts.map((p, i) => `${i ? 'L' : 'M'}${f(p[0])} ${f(p[1])}`).join('')
  let d = `M${f(pts[0][0])} ${f(pts[0][1])}`
  for (let i = 1; i < pts.length - 1; i++) {
    const mx = i === pts.length - 2 ? pts[i + 1][0] : (pts[i][0] + pts[i + 1][0]) / 2
    const my = i === pts.length - 2 ? pts[i + 1][1] : (pts[i][1] + pts[i + 1][1]) / 2
    d += `Q${f(pts[i][0])} ${f(pts[i][1])} ${f(mx)} ${f(my)}`
  }
  return d
}
