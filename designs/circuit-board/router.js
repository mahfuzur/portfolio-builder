// A small two-layer trace router. Every wire is found on a grid, in straight runs and
// forty-five degree bends. Wires that want the same copper are pulled up and laid again,
// dearer each time, until no two of them touch. The same input always gives the same board.

const DX = [1, 1, 0, -1, -1, -1, 0, 1]
const DY = [0, 1, 1, 1, 0, -1, -1, -1]
const BEND = [0, 0.7, 4, 14, 30]
const VIA = 7
const UNDER = 0.22 // the lower layer costs a little more, so most copper is on top
const D = Math.SQRT2
const ROUNDS = 16

export function routeAll({ cols, rows, block, soft, nets }) {
  const N = cols * rows
  const S = N * 2
  const use = new Uint8Array(S)
  const owner = new Int32Array(S).fill(-1)
  const past = new Float32Array(S)
  const g = new Float64Array(S)
  const via = new Int32Array(S)
  const dirIn = new Int8Array(S)
  const seen = new Int32Array(S)
  const done = new Int32Array(S)
  const goal = new Int32Array(S)
  let tick = 0
  let price = 3
  // A board with few wires is searched patiently for its tidiest routes; a crowded one more greedily, or it would take seconds.
  const crowd = Math.min(1, Math.max(0, (nets.reduce((n, x) => n + x.to.length, 0) - 40) / 60))
  const EAGER = 1 + crowd * 0.5
  const DEARER = 1.5 + crowd * 0.7

  // binary heap
  let heapK = new Float64Array(4096)
  let heapV = new Int32Array(4096)
  let size = 0
  const push = (k, v) => {
    if (size === heapK.length) {
      const a = new Float64Array(size * 2)
      const b = new Int32Array(size * 2)
      a.set(heapK)
      b.set(heapV)
      heapK = a
      heapV = b
    }
    let i = size++
    while (i) {
      const p = (i - 1) >> 1
      if (heapK[p] <= k) break
      heapK[i] = heapK[p]
      heapV[i] = heapV[p]
      i = p
    }
    heapK[i] = k
    heapV[i] = v
  }
  const pop = () => {
    const top = heapV[0]
    const k = heapK[--size]
    const v = heapV[size]
    let i = 0
    for (;;) {
      let c = i * 2 + 1
      if (c >= size) break
      if (c + 1 < size && heapK[c + 1] < heapK[c]) c++
      if (heapK[c] >= k) break
      heapK[i] = heapK[c]
      heapV[i] = heapV[c]
      i = c
    }
    heapK[i] = k
    heapV[i] = v
    return top
  }

  // the cheapest way from any of `starts` to any of `ends`, or null
  function search(starts, ends) {
    tick++
    size = 0
    let x0 = cols
    let x1 = 0
    let y0 = rows
    let y1 = 0
    for (const e of ends) {
      goal[e] = tick
      const x = (e % N) % cols
      const y = ((e % N) / cols) | 0
      x0 = Math.min(x0, x)
      x1 = Math.max(x1, x)
      y0 = Math.min(y0, y)
      y1 = Math.max(y1, y)
    }
    const guess = (x, y) => {
      const dx = x < x0 ? x0 - x : x > x1 ? x - x1 : 0
      const dy = y < y0 ? y0 - y : y > y1 ? y - y1 : 0
      return EAGER * (dx > dy ? dx + (D - 1) * dy : dy + (D - 1) * dx)
    }
    for (const s of starts) {
      g[s] = 0
      via[s] = -1
      dirIn[s] = -1
      seen[s] = tick
      push(guess((s % N) % cols, ((s % N) / cols) | 0), s)
    }
    while (size) {
      const c = pop()
      if (done[c] === tick) continue
      done[c] = tick
      if (goal[c] === tick) {
        const path = []
        for (let k = c; k !== -1; k = via[k]) path.push(k)
        return path.reverse()
      }
      const layer = c >= N ? 1 : 0
      const cell = c - layer * N
      const x = cell % cols
      const y = (cell / cols) | 0
      const base = g[c]
      for (let d = 0; d < 8; d++) {
        const nx = x + DX[d]
        const ny = y + DY[d]
        if (nx < 1 || ny < 1 || nx >= cols - 1 || ny >= rows - 1) continue
        const n = ny * cols + nx + layer * N
        if (done[n] === tick || (block[n] && goal[n] !== tick)) continue
        let cost = (d & 1 ? D : 1) * (1 + soft[n] + (layer ? UNDER : 0))
        if (dirIn[c] >= 0) {
          let t = Math.abs(d - dirIn[c])
          if (t > 4) t = 8 - t
          cost += BEND[t]
        }
        if (use[n]) cost += price * use[n] + past[n]
        if (d & 1) {
          // slipping diagonally between two cells of one other wire would cross it
          const a = y * cols + nx + layer * N
          const b = ny * cols + x + layer * N
          if (use[a] && owner[a] === owner[b]) cost += price * 2
          if (block[a] && block[b]) continue
        }
        const t = base + cost
        if (seen[n] !== tick || t < g[n] - 1e-9) {
          seen[n] = tick
          g[n] = t
          via[n] = c
          dirIn[n] = d
          push(t + guess(nx, ny), n)
        }
      }
      const o = layer ? cell : cell + N
      if (done[o] !== tick && (!block[o] || goal[o] === tick)) {
        const t = base + VIA + (use[o] ? price * use[o] + past[o] : 0)
        if (seen[o] !== tick || t < g[o] - 1e-9) {
          seen[o] = tick
          g[o] = t
          via[o] = c
          dirIn[o] = -1
          push(t + guess(x, y), o)
        }
      }
    }
    return null
  }

  const laid = nets.map(() => null)

  function lay(i) {
    const net = nets[i]
    const back = new Map() // cell -> the cell before it, towards the start
    const ends = {}
    let starts = net.from
    for (const t of net.to) {
      const path = search(starts, t.cells)
      if (!path) continue
      if (!back.has(path[0])) back.set(path[0], -1)
      for (let k = 1; k < path.length; k++) if (!back.has(path[k])) back.set(path[k], path[k - 1])
      ends[t.id] = path[path.length - 1]
      starts = [...back.keys()]
    }
    for (const c of back.keys()) {
      use[c]++
      owner[c] = i
    }
    laid[i] = { back, ends }
  }
  function lift(i) {
    for (const c of laid[i].back.keys()) {
      use[c]--
      if (!use[c]) owner[c] = -1
    }
  }
  function clashes(i) {
    let bad = false
    for (const [c, p] of laid[i].back) {
      if (use[c] > 1) {
        past[c] += 2
        bad = true
      }
      if (p < 0 || (p >= N) !== (c >= N)) continue
      const dx = (c % N % cols) - (p % N % cols)
      const dy = ((c % N / cols) | 0) - ((p % N / cols) | 0)
      if (dx && dy) {
        const a = p + dx
        const b = p + dy * cols
        if (use[a] && owner[a] === owner[b] && owner[a] !== i && (laid[owner[a]].back.get(a) === b || laid[owner[a]].back.get(b) === a)) {
          past[a] += 2
          past[b] += 2
          bad = true
        }
      }
    }
    return bad
  }

  nets.forEach((_, i) => lay(i))
  let bad = []
  for (let r = 0; r < ROUNDS; r++) {
    bad = nets.map((_, i) => i).filter(clashes)
    if (!bad.length) break
    price *= DEARER
    for (const i of bad) {
      lift(i)
      lay(i)
    }
  }
  const at = (c) => [(c % N) % cols, ((c % N) / cols) | 0, c >= N ? 1 : 0]
  return {
    clashes: bad.length,
    nets: laid.map(({ back, ends }) => ({
      steps: [...back].filter(([, p]) => p >= 0).map(([c, p]) => [at(p), at(c)]),
      ends: Object.fromEntries(
        Object.entries(ends).map(([id, c]) => {
          const chain = []
          for (let k = c; k !== -1 && k !== undefined; k = back.get(k)) chain.push(at(k))
          return [id, chain.reverse()]
        })
      ),
    })),
  }
}
