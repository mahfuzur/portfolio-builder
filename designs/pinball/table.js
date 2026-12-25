// The table, fitted out from the résumé. Everything is in table units: 500 wide, 1000 long,
// seen from straight above, with the top of the slope at y = 0.
// Nothing here draws or moves: this is only where things are.

export const W = 500
export const H = 1000
export const BALL = 11
export const MID = 240 // the line the two flippers mirror about
export const LANE = { x: 463, wall: 446, rest: 888 } // the plunger lane
export const ARCH = { x: 250, y: 384, r: 230 }
export const FLIP = { len: 78, rest: (28 * Math.PI) / 180, up: (-28 * Math.PI) / 180, y: 866, x: { left: 142, right: 338 } }

const BANK = 7 // drop targets
const FIELD = 5 // bumpers
const STAND = 5 // standing targets
const clamp = (v, a, b) => Math.max(a, Math.min(b, v))
const mirror = (x) => MID * 2 - x

// where n bumpers stand around the middle of the field, and how big they are
const CLUSTER = {
  1: { r: 60, at: [[0, 0]] },
  2: { r: 48, at: [[-54, -42], [54, 42]] },
  3: { r: 43, at: [[0, -62], [-64, 38], [64, 38]] },
  4: { r: 37, at: [[0, -84], [84, 0], [-84, 0], [0, 84]] },
  5: { r: 33, at: [[0, -85], [81, -26], [-81, -26], [50, 69], [-50, 69]] },
}

// n places hold any number of items: the last one holds all that are left over
const share = (items, places) => {
  const n = Math.min(items.length, places)
  return Array.from({ length: n }, (_, i) => (i < n - 1 ? [items[i]] : items.slice(n - 1)))
}

export function layout(m) {
  const of = (k) => m.items.filter((i) => i.group === k)
  const has = (k) => m.keys.includes(k)
  const targets = []
  const walls = [] // what the ball bounces off
  const seg = (ax, ay, bx, by, more) => walls.push({ ax, ay, bx, by, rad: 2, e: 0.45, ...more })
  const add = (t) => targets.push({ ...t, group: t.items[0].group })

  const jobs = share(of('experience'), BANK)
  const bumps = share(of('projects'), FIELD)
  const stands = share(of('skills'), STAND)
  const lanes = share(of('about'), 3)

  // ---- the top of the table: saucer, lanes, loop
  const topLeft = has('contact') ? 140 : 108
  const topRight = has('education') ? 306 : 392
  const laneW = lanes.length ? clamp((topRight - topLeft) / lanes.length, 57, 78) : 0
  const laneX = (topLeft + topRight) / 2 - (laneW * lanes.length) / 2
  const posts = lanes.length ? Array.from({ length: lanes.length + 1 }, (_, i) => laneX + i * laneW) : []
  posts.forEach((x) => seg(x, 238, x, 288, { rad: 4, e: 0.4 }))
  lanes.forEach((items, i) => {
    const x = laneX + (i + 0.5) * laneW
    add({
      id: `about-${i}`, kind: 'lane', items, x, y: 272, w: laneW,
      magnet: [x, 276], from: [0, -1], drop: [x, 300],
      hot: { x: x - laneW / 2, y: 226, w: laneW, h: 82 }, tag: { x, y: 330, to: 'down' },
    })
  })

  // ---- the bank of drop targets on the left
  const face = has('experience') ? 48 : 20
  const wall = has('experience') ? 38 : 20
  let bank = null
  if (jobs.length) {
    const top = has('contact') ? 372 : 340
    const pitch = clamp((764 - top) / jobs.length, 56, jobs.length === 1 ? 190 : 118)
    const y0 = (top + 764) / 2 - (pitch * jobs.length) / 2
    bank = { y0, y1: y0 + pitch * jobs.length, pitch }
    jobs.forEach((items, i) => {
      const y = y0 + (i + 0.5) * pitch
      const half = pitch / 2 - 4
      const id = `experience-${i}`
      seg(face - 3, y - half + 2, face - 3, y + half - 2, { rad: 3, e: 0.35, id })
      add({
        id, kind: 'drop', items, x: 42, y, half,
        magnet: [face + BALL + 2, y], from: [-1, -0.25], drop: [face + BALL + 6, y],
        hot: { x: 14, y: y - pitch / 2, w: 118, h: pitch }, tag: { x: 72, y: y - 14, to: 'right' },
      })
    })
  }

  // ---- standing targets on the right
  let row = null
  if (stands.length) {
    const top = has('education') ? 452 : 372
    const pitch = clamp((764 - top) / stands.length, 56, stands.length === 1 ? 170 : 104)
    const y0 = (top + 764) / 2 - (pitch * stands.length) / 2
    row = { y0, y1: y0 + pitch * stands.length, pitch }
    stands.forEach((items, i) => {
      const y = y0 + (i + 0.5) * pitch
      const half = Math.min(pitch / 2 - 8, 30)
      const id = `skills-${i}`
      seg(431, y - half, 431, y + half, { rad: 3, e: 0.5, id })
      add({
        id, kind: 'stand', items, x: 431, y, half,
        magnet: [428 - BALL - 2, y], from: [1, -0.25], drop: [428 - BALL - 6, y],
        hot: { x: 364, y: y - pitch / 2, w: 82, h: pitch }, tag: { x: 408, y: y - 14, to: 'left' },
      })
    })
  }

  // ---- bumpers, spread wider when a neighbour is missing
  const left = has('experience') ? 98 : 44
  const right = has('skills') ? 398 : 436
  const cluster = { x: (left + right) / 2, y: 476, spread: clamp((right - left) / 300, 1, 1.3) }
  if (bumps.length) {
    const c = CLUSTER[bumps.length]
    bumps.forEach((items, i) => {
      const r = c.r * (1 + (cluster.spread - 1) * 0.4)
      const x = cluster.x + c.at[i][0] * cluster.spread
      const y = cluster.y + c.at[i][1]
      const id = `projects-${i}`
      walls.push({ x, y, rad: r, e: 0.7, kick: 430, id })
      add({
        id, kind: 'bump', items, x, y, r,
        magnet: null, // worked out from where the ball comes from
        from: null, drop: null,
        hot: { x: x - r, y: y - r, w: r * 2, h: r * 2, round: true }, tag: { x, y: y + r + 6, to: 'down' },
      })
    })
  }

  // ---- the loop for study, and the saucer
  let loop = null
  if (has('education')) {
    const x = lanes.length ? 378 : has('contact') ? 320 : 250
    loop = { x, y: 290, in: x - 26, out: x + 26, mouth: 392, end: 372 }
    seg(x - 40, 392, x - 40, 290)
    seg(x + 40, 290, x + 40, 372)
    for (let i = 0; i < 10; i++) {
      const a = Math.PI + (i / 10) * Math.PI
      const b = Math.PI + ((i + 1) / 10) * Math.PI
      seg(x + 40 * Math.cos(a), 290 + 40 * Math.sin(a), x + 40 * Math.cos(b), 290 + 40 * Math.sin(b))
    }
    seg(x - 40, 392, x - 12, 392, { id: 'education-0', mouth: true, gate: true })
    seg(x - 12, 392, x + 12, 372)
    seg(x + 12, 372, x + 40, 372, { gate: true })
    // a wire that keeps a loose ball out of the narrow place between loop and arch
    if (x > 340) seg(425, 232, 374, 248, { gate: true })
    add({
      id: 'education-0', kind: 'loop', items: of('education'), x, y: 290,
      magnet: [x + 26, 350], from: [0, -1], drop: [x + 28, 390],
      hot: { x: x - 48, y: 236, w: 96, h: 162 }, tag: { x, y: 404, to: 'down' },
    })
  }
  if (has('contact')) {
    const x = lanes.length ? 92 : has('education') ? 170 : 250
    const y = lanes.length ? 306 : 262
    add({
      id: 'contact-0', kind: 'saucer', items: of('contact'), x, y, r: 25,
      magnet: [x, y], from: [-0.2, -1], drop: [x + 22, y + 26],
      hot: { x: x - 38, y: y - 38, w: 76, h: 76, round: true }, tag: { x: Math.max(x, 104), y: y + 38, to: 'down' },
    })
  }

  // ---- what is always there: walls, slings, posts
  if (wall === 38) {
    seg(20, 340, 38, 358, { rad: 1 })
    seg(38, 358, 38, 775)
  } else {
    seg(20, 384, 20, 758)
    seg(20, 758, 38, 775)
  }
  seg(LANE.wall, 334, LANE.wall, 775)
  seg(480, 310, LANE.wall, 334, { gate: true })
  const guide = { ax: 38, ay: 775, bx: 136, by: 858 }
  seg(guide.ax, guide.ay, guide.bx, guide.by, { e: 0.2 })
  seg(mirror(guide.ax) + 4, guide.ay, mirror(guide.bx), guide.by, { e: 0.2 })
  const sling = [[86, 744], [86, 768], [136, 810]]
  const slings = [sling, sling.map(([x, y]) => [mirror(x), y])]
  slings.forEach((s, i) => {
    const id = i ? 'sling-right' : 'sling-left'
    seg(...s[0], ...s[1], { rad: 4 })
    seg(...s[1], ...s[2], { rad: 4 })
    seg(...s[0], ...s[2], { rad: 4, kick: 300, id, e: 0.5 })
  })

  // ---- the person's initials, and one ray around them for each story
  const ink = bumps.length ? { x: MID, y: 678, r: 92, size: 104, gap: bumps.length === 4 ? 64 : bumps.length === 5 ? 40 : 0 } : { x: MID, y: 540, r: jobs.length || stands.length ? 116 : 150, size: jobs.length || stands.length ? 130 : 160, gap: 0 }

  return { targets, walls, posts, bank, row, loop, slings, guide, cluster, ink, face, wall, bumps: bumps.length, rest: restingPlaces(guide) }
}

// where a ball comes to rest against a raised flipper: between the flipper and the guide above it
function restingPlaces(g) {
  const l = Math.hypot(g.bx - g.ax, g.by - g.ay)
  const n = [(g.by - g.ay) / l, -(g.bx - g.ax) / l]
  const f = [Math.sin(FLIP.up), -Math.cos(FLIP.up)]
  const p = [FLIP.x.left, FLIP.y]
  const a = (g.bx - p[0]) * n[0] + (g.by - p[1]) * n[1] + BALL + 2
  const b = BALL + 10.5
  const det = n[0] * f[1] - n[1] * f[0]
  const x = p[0] + (a * f[1] - n[1] * b) / det
  const y = p[1] + (n[0] * b - f[0] * a) / det
  return { left: [x, y], right: [mirror(x), y] }
}

// the way out of the plunger lane: up, over the arch, down between the posts
export function plungePath(t) {
  const pts = [[LANE.x, LANE.rest], [LANE.x, 640], [LANE.x, ARCH.y]]
  const r = ARCH.r - BALL - 6
  const lanes = t.targets.filter((x) => x.kind === 'lane')
  const x = lanes.length ? lanes[lanes.length >> 1].x : t.loop && t.loop.x < 340 ? 200 : 236
  const last = Math.acos((x - ARCH.x) / r) // the arch is left just past the lane's own line
  const stop = Math.min(last + 0.22, 2.2)
  for (let i = 1; i <= 26; i++) {
    const a = (i / 26) * stop
    pts.push([ARCH.x + r * Math.cos(a), ARCH.y - r * Math.sin(a)])
  }
  const [sx, sy] = pts[pts.length - 1]
  const dx = -Math.sin(stop) * 40
  const dy = -Math.cos(stop) * 40
  return [...pts, ...cubic([sx, sy], [sx + dx, sy + dy], [x, 206], [x, 306], 16).slice(1)]
}

export function cubic(a, b, c, d, n = 40) {
  return Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n
    const u = 1 - t
    return [0, 1].map((k) => u * u * u * a[k] + 3 * u * u * t * b[k] + 3 * u * t * t * c[k] + t * t * t * d[k])
  })
}
