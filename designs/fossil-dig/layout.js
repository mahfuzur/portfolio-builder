// Plans the square: how many cells, where the spine runs, and what lies beside it.
// The same résumé on the same screen always gives the same plan.
import { dice } from './model'

const GRIDS = [[3, 2], [4, 2], [3, 3], [4, 3], [5, 3], [4, 4], [5, 4]]
const clamp = (v, a, b) => Math.max(a, Math.min(b, v))

// Every walk of n neighbouring cells, and the one that winds most like a spine: from the top to the oldest
// edge at the bottom, turning both ways, with free cells left on either side for what lies beside it.
function walk(cols, rows, free, n) {
  const open = new Set(free)
  const steps = [[0, 1], [1, 0], [-1, 0], [0, -1]]
  let best = null
  let tried = 0
  const score = (path) => {
    const row = (c) => Math.floor(c / cols)
    let turns = 0
    let swings = 0
    let hair = 0
    let last = 0
    let since = 9
    for (let i = 2; i < path.length; i++) {
      const [a, b, c] = [path[i - 2], path[i - 1], path[i]].map((k) => [k % cols, row(k)])
      const cross = (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0])
      since++
      if (!cross) continue
      turns++
      if (last && cross !== last) swings++
      if (last && cross === last && since === 1) hair++
      last = cross
      since = 0
    }
    // a long line has room to double back on itself
    let back = 0
    let way = 0
    for (let i = 1; i < path.length; i++) {
      const x = (path[i] % cols) - (path[i - 1] % cols)
      if (x && way && x !== way) back++
      if (x) way = x
    }
    const on = new Set(path)
    const near = free.filter((c) => !on.has(c) && steps.some(([x, y]) => c % cols + x >= 0 && c % cols + x < cols && on.has(c + x + y * cols))).length
    const spread = new Set(path.map((c) => c % cols)).size
    return 2.6 * (row(path[path.length - 1]) - row(path[0])) + turns * 0.5 + swings * (n > 6 ? 0.3 : 1.3) + (n > 6 ? Math.min(back, 2) * 4 : 0) - hair * 0.7 + near * 0.9 + spread * 0.5 - row(path[0]) * 1.5
  }
  const go = (path, on) => {
    if (tried > 40000) return
    if (path.length === n) {
      tried++
      const v = score(path)
      if (!best || v > best.v + 1e-9) best = { v, path: [...path] }
      return
    }
    const c = path[path.length - 1]
    for (const [x, y] of steps) {
      const col = (c % cols) + x
      const next = c + x + y * cols
      if (col < 0 || col >= cols || !open.has(next) || on.has(next)) continue
      path.push(next)
      on.add(next)
      go(path, on)
      path.pop()
      on.delete(next)
    }
  }
  // heads near the top first, so that the limit never cuts off the good ones
  for (const c of free) go([c], new Set([c]))
  return best?.path || (n > 1 ? walk(cols, rows, free, n - 1) : free.slice(0, 1))
}

// A smooth line through points, as many short steps with the distance run so far.
function smooth(points) {
  let p = points
  for (let k = 0; k < 4; k++) {
    const q = [p[0]]
    for (let i = 0; i < p.length - 1; i++) {
      const [a, b] = [p[i], p[i + 1]]
      q.push([a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25], [a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75])
    }
    q.push(p[p.length - 1])
    p = q
  }
  // even steps, then every point drawn towards its neighbours until no corner is left
  const evenly = (line, n) => {
    const d = [0]
    for (let i = 1; i < line.length; i++) d.push(d[i - 1] + Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]))
    return Array.from({ length: n + 1 }, (_, k) => {
      const at = (d[d.length - 1] * k) / n
      let i = 1
      while (i < d.length - 1 && d[i] < at) i++
      const t = (at - d[i - 1]) / (d[i] - d[i - 1] || 1)
      return [line[i - 1][0] + (line[i][0] - line[i - 1][0]) * t, line[i - 1][1] + (line[i][1] - line[i - 1][1]) * t]
    })
  }
  p = evenly(p, 24 * points.length)
  for (let k = 0; k < (points.length > 8 ? 60 : 90); k++) p = p.map((q, i) => (i && i < p.length - 1 ? [(p[i - 1][0] + p[i + 1][0]) / 2, (p[i - 1][1] + p[i + 1][1]) / 2] : q))
  const run = [0]
  for (let i = 1; i < p.length; i++) run.push(run[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]))
  const total = run[run.length - 1]
  const at = (s) => {
    const d = clamp(s, 0, total)
    let i = 1
    while (i < run.length - 1 && run[i] < d) i++
    const t = (d - run[i - 1]) / (run[i] - run[i - 1] || 1)
    return [p[i - 1][0] + (p[i][0] - p[i - 1][0]) * t, p[i - 1][1] + (p[i][1] - p[i - 1][1]) * t]
  }
  const angle = (s) => {
    const [a, b] = [at(s - 14), at(s + 14)]
    return Math.atan2(b[1] - a[1], b[0] - a[0])
  }
  return { total, at, angle }
}

// box: the square inside its strings { x, y, w, h }. slate: whether the slate covers the first two cells.
export function plan(m, box, slate) {
  const rnd = dice(`${m.seed} plan`)
  const buried = m.finds.filter((f) => !f.tray && !f.clean)
  const of = (k) => buried.filter((f) => f.section === k)
  const jobs = of('experience')
  const works = of('projects')
  const skills = of('skills')
  const study = of('education')
  const J = jobs.length
  const P = works.length

  const covered = slate ? 2 : 0
  const least = J <= 1 ? J * 2 : J <= 4 ? J : Math.max(4, Math.ceil(J / 2))
  const rest = covered + (skills.length ? 1 : 0) + Math.ceil(study.length / 3)
  const tall = box.h > box.w * 1.15
  const grids = tall ? GRIDS.map(([a, b]) => [Math.min(a, b), Math.max(a, b)]) : GRIDS
  let grid = grids[grids.length - 1]
  let spineCells = least
  let workCells = P
  const fits = grids.find(([c, r]) => c * r >= rest + least + P)
  if (fits) grid = fits
  else
    for (let d = 2; d < 9; d++) {
      workCells = Math.ceil(P / d)
      spineCells = d > 3 ? Math.min(least, Math.ceil(J / 3)) : least
      if (grid[0] * grid[1] >= rest + spineCells + workCells) break
    }
  const [cols, rows] = grid
  let spare = cols * rows - rest - spineCells - workCells
  while (spare > 0 && workCells < P) [workCells, spare] = [workCells + 1, spare - 1]
  while (spare > 0 && J > 1 && spineCells < J + 2) [spineCells, spare] = [spineCells + 1, spare - 1]

  const cw = box.w / cols
  const ch = box.h / rows
  const cell = Math.min(cw, ch)
  const mid = (c) => [box.x + ((c % cols) + 0.5) * cw, box.y + (Math.floor(c / cols) + 0.5) * ch]
  const places = new Map()
  let free = Array.from({ length: cols * rows }, (_, i) => i).filter((i) => i >= covered)
  const taken = new Set()
  const take = (score) => {
    const list = free.filter((c) => !taken.has(c))
    const c = list.reduce((a, b) => (score(b) < score(a) ? b : a), list[0])
    taken.add(c)
    return c
  }
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1])

  // the spine, head first
  let tail = mid(cols * rows - cols)
  if (J === 1) {
    const [a, b] = [[box.x + box.w * 0.13, box.y + box.h * (rows === 2 ? 0.84 : 0.72)], [box.x + box.w * 0.87, box.y + box.h * (rows === 2 ? 0.4 : 0.42)]]
    const length = Math.min(dist(a, b), cell * 3.2)
    places.set(jobs[0].id, { x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2, a: Math.atan2(b[1] - a[1], b[0] - a[0]), w: length, h: length * 0.24 })
    // the cells it crosses are its own
    for (const t of [0.05, 0.35, 0.65, 0.95]) {
      const c = Math.floor((a[0] + (b[0] - a[0]) * t - box.x) / cw) + Math.floor((a[1] + (b[1] - a[1]) * t - box.y) / ch) * cols
      if (rest + workCells < cols * rows - taken.size) taken.add(c)
    }
    tail = a
  } else if (J > 1) {
    const path = walk(cols, rows, free, spineCells)
    path.forEach((c) => taken.add(c))
    const pts = path.map(mid)
    if (pts.length > 1) {
      const reach = (p, q, k) => [p[0] + (p[0] - q[0]) * k, p[1] + (p[1] - q[1]) * k]
      pts.unshift(reach(pts[0], pts[1], 0.3))
      pts.push(reach(pts[pts.length - 1], pts[pts.length - 2], 0.3))
    } else pts.push([pts[0][0], pts[0][1] + ch * 0.3])
    const line = smooth(pts)
    const full = Math.min(cell * 1.14, 250)
    const pitch = Math.min(line.total / J, full * 0.8)
    const from = (line.total - pitch * J) / 2
    jobs.forEach((f, i) => {
      const s = from + (i + 0.5) * pitch
      const [x, y] = line.at(s)
      const taper = 1 - 0.34 * (i / Math.max(1, J - 1))
      places.set(f.id, { x, y, a: line.angle(s), w: pitch, h: Math.min(full, pitch * 1.6) * taper, follow: true })
    })
    tail = line.at(from + pitch * J)
  }

  // the footprints at the oldest edge, past the tail
  for (let i = 0; i < study.length; i += 3) {
    const some = study.slice(i, i + 3)
    const c = take((k) => dist(mid(k), tail) - mid(k)[1] * 0.35)
    const [x, y] = mid(c)
    const size = Math.min(cell * (some.length === 1 ? 0.66 : 0.44), 130)
    some.forEach((f, k) => {
      const off = k - (some.length - 1) / 2
      places.set(f.id, { x: x + off * cw * (some.length === 2 ? 0.42 : 0.31), y: y + off * ch * 0.16 + (k % 2 ? -1 : 1) * (some.length > 1 ? ch * 0.13 : 0), a: 0.35 + (k % 2 ? -0.1 : 0.12), w: size, h: size, flip: k % 2 === 1 })
    })
  }

  // the scatter of small shells: a cell away from the footprints, at an edge
  if (skills.length) {
    const c = take((k) => {
      const [x, y] = mid(k)
      return -dist([x, y], tail) * 0.6 - Math.abs(x - box.x - box.w / 2) * 0.8
    })
    const [x, y] = mid(c)
    const [w, h] = [cw * 0.94, ch * 0.92]
    let best = { size: 0 }
    for (let k = 1; k <= skills.length; k++) {
      const r = Math.ceil(skills.length / k)
      const size = Math.min(w / k, h / r)
      if (size > best.size) best = { size, k, r }
    }
    skills.forEach((f, i) => {
      const r = Math.floor(i / best.k)
      const inRow = r === best.r - 1 ? skills.length - r * best.k : best.k
      const size = Math.min(best.size * 0.84, 60)
      places.set(f.id, {
        x: x + ((i % best.k) - (inRow - 1) / 2) * (w / best.k) + (rnd() - 0.5) * best.size * 0.14,
        y: y + (r - (best.r - 1) / 2) * (h / best.r) + (rnd() - 0.5) * best.size * 0.14,
        a: rnd() * 6.28,
        w: size,
        h: size,
      })
    })
  }

  // shells and leaves, each as near as there is room to the bone of the same years
  if (P) {
    const cells = free.filter((c) => !taken.has(c))
    const holds = new Map(cells.map((c, i) => [c, Math.floor(P / cells.length) + (i < P % cells.length ? 1 : 0)]))
    const inCell = new Map(cells.map((c) => [c, []]))
    const queue = [...works.filter((f) => f.beside && places.has(f.beside.find)), ...works.filter((f) => !(f.beside && places.has(f.beside.find)))]
    for (const f of queue) {
      const bone = f.beside && places.get(f.beside.find)
      const room = cells.filter((c) => inCell.get(c).length < holds.get(c))
      if (!room.length) break
      const c = bone ? room.reduce((a, b) => (dist(mid(b), [bone.x, bone.y]) < dist(mid(a), [bone.x, bone.y]) ? b : a)) : room[0]
      inCell.get(c).push(f)
    }
    for (const [c, list] of inCell) {
      const [x, y] = mid(c)
      const n = list.length
      const size = Math.min(cell * (n === 1 ? 0.74 : n === 2 ? 0.54 : 0.42), 190)
      list.forEach((f, i) => {
        const off = n === 1 ? [0, 0] : n === 2 ? [(i - 0.5) * 0.42, (i - 0.5) * 0.44] : [Math.cos((i / n) * 6.28 - 1.2) * 0.26, Math.sin((i / n) * 6.28 - 1.2) * 0.27]
        places.set(f.id, { x: x + off[0] * cw + (rnd() - 0.5) * cell * 0.05, y: y + off[1] * ch + (rnd() - 0.5) * cell * 0.05, a: (rnd() - 0.5) * 1.1, w: size, h: size })
      })
      taken.add(c)
    }
  }

  // the one shell that lies clean on the surface goes where there is most room, near the slate
  const clean = m.finds.find((f) => f.clean)
  if (clean) {
    let best = null
    for (let i = 0; i <= 40; i++)
      for (let k = 0; k <= 40; k++) {
        const p = [box.x + box.w * (0.04 + (0.92 * i) / 40), box.y + box.h * (0.04 + (0.92 * k) / 40)]
        if (slate && p[0] < slate.r + 26 && p[1] < slate.b + 26) continue
        let room = Math.min(p[0] - box.x, box.x + box.w - p[0], p[1] - box.y, box.y + box.h - p[1]) + 6
        // clear of the strings
        for (let c = 1; c < cols; c++) room = Math.min(room, Math.abs(p[0] - box.x - c * cw) + 8)
        for (let r = 1; r < rows; r++) room = Math.min(room, Math.abs(p[1] - box.y - r * ch) + 8)
        for (const q of places.values()) {
          const [dx, dy] = [p[0] - q.x, p[1] - q.y]
          const u = Math.max(0, Math.abs(dx * Math.cos(q.a) + dy * Math.sin(q.a)) - q.w / 2)
          const v = Math.max(0, Math.abs(-dx * Math.sin(q.a) + dy * Math.cos(q.a)) - q.h / 2)
          room = Math.min(room, Math.hypot(u, v))
        }
        const v = Math.min(room, 30) - dist(p, slate ? [slate.r, slate.b * 0.7] : [box.x, box.y]) * 0.02
        if (!best || v > best.v) best = { v, p, room }
      }
    const size = clamp(best.room * 1.7, 28, 54)
    places.set(clean.id, { x: best.p[0], y: best.p[1], a: 0.5, w: size, h: size })
  }

  // each tag goes on the side of its find where there is most room for it
  const all = [...places.values()]
  const tags = []
  for (const [id, p] of places) {
    const find = m.finds[id]
    const tight = box.w < 420
    const [tw, th] = find.small ? [9, 8] : tight ? [13, 11] : [17, 14]
    let best = null
    for (let i = 0; i < 16; i++) {
      const a = p.a + (i / 16) * 6.283
      const [c, s] = [Math.cos(a - p.a), Math.sin(a - p.a)]
      const reach = 1 / Math.hypot(c / (p.w / 2), s / (p.h / 2)) + (find.small ? 7 : find.clean ? 13 : 9)
      const q = [p.x + Math.cos(a) * reach, p.y + Math.sin(a) * reach]
      if (q[0] < box.x + tw + 2 || q[0] > box.x + box.w - tw - 2 || q[1] < box.y + th + 2 || q[1] > box.y + box.h - th - 2) continue
      if (slate && q[0] < slate.r + tw + 6 && q[1] < slate.b + th + 6) continue
      let room = 40
      for (const o of all) {
        if (o === p) continue
        const [dx, dy] = [q[0] - o.x, q[1] - o.y]
        const u = Math.max(0, Math.abs(dx * Math.cos(o.a) + dy * Math.sin(o.a)) - o.w / 2)
        const v = Math.max(0, Math.abs(-dx * Math.sin(o.a) + dy * Math.cos(o.a)) - o.h / 2)
        room = Math.min(room, Math.hypot(u, v))
      }
      // not over a cell's own label
      const [lx, ly] = [(q[0] - box.x) % cw, (q[1] - box.y) % ch]
      const over = (lx < 34 + tw || lx > cw - tw + 4) && (ly < 25 + th || ly > ch - th + 6) ? (find.small ? 8 : 15) : 0
      for (const t of tags) room = Math.min(room, Math.max(Math.abs(q[0] - t[0]) - tw - t[2], Math.abs(q[1] - t[1]) - th - t[3]) + 14)
      const v = room - over - q[1] * 0.004 - Math.abs(Math.sin(a) + 0.5) * 3
      if (!best || v > best.v) best = { v, q }
    }
    const q = best?.q || [p.x, p.y]
    p.tag = { x: q[0], y: q[1] }
    tags.push([...q, tw, th])
  }

  // right-to-left scripts letter the grid from the right
  const letter = (col) => 'ABCDE'[m.rtl ? cols - 1 - col : col]
  const nameOf = (x, y) => letter(clamp(Math.floor((x - box.x) / cw), 0, cols - 1)) + (clamp(Math.floor((y - box.y) / ch), 0, rows - 1) + 1)
  if (m.rtl)
    for (const p of places.values()) {
      ;[p.x, p.a, p.flip] = [2 * box.x + box.w - p.x, Math.PI - p.a, !p.flip]
      p.tag.x = 2 * box.x + box.w - p.tag.x
    }
  for (const p of places.values()) {
    p.cell = nameOf(p.x, p.y)
    // every cell the find reaches into, for those who go from cell to cell by keyboard
    const [c, s] = [Math.cos(p.a), Math.sin(p.a)]
    const over = [-0.4, -0.2, 0, 0.2, 0.4].flatMap((u) => [-0.36, 0, 0.36].map((v) => nameOf(p.x + u * p.w * c - v * p.h * s, p.y + u * p.w * s + v * p.h * c)))
    p.cells = [...new Set([p.cell, ...over])]
  }

  const cells = Array.from({ length: cols * rows }, (_, i) => {
    const col = m.rtl ? cols - 1 - (i % cols) : i % cols
    const row = Math.floor(i / cols)
    return { i, col, row, name: letter(col) + (row + 1), x: box.x + col * cw, y: box.y + row * ch, w: cw, h: ch, covered: i < covered, bare: !taken.has(i) && i >= covered }
  })
  return { cols, rows, cw, ch, cells, places, box }
}
