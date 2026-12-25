// Every animal of the dive, drawn as a flat silhouette in code.
//
// Each one is drawn round 0,0, about one unit long, swimming to the right.
// `t` is its own clock in seconds, so nothing here needs to remember anything.
// `k` holds its three flat tones: body, deep (a fold or a far fin) and pale (a line of light).

const TAU = Math.PI * 2
const { sin, cos, min, max, pow } = Math

/* ---------- drawing with a backbone ---------- */

// a smooth value through a few [place, value] pairs
export function profile(keys) {
  return (s) => {
    let i = 0
    while (i < keys.length - 2 && s > keys[i + 1][0]) i++
    const [a, va] = keys[i]
    const [b, vb] = keys[i + 1]
    const u = max(0, min(1, (s - a) / (b - a)))
    return va + (vb - va) * u * u * (3 - 2 * u)
  }
}

// points from head to tail, each with the way forward (fx, fy) and the way up (ux, uy)
function backbone(n, at) {
  const p = []
  for (let i = 0; i <= n; i++) {
    const [x, y] = at(i / n)
    p.push({ s: i / n, x, y })
  }
  for (let i = 0; i <= n; i++) {
    const a = p[max(0, i - 1)]
    const b = p[min(n, i + 1)]
    const d = Math.hypot(b.x - a.x, b.y - a.y) || 1
    p[i].fx = (a.x - b.x) / d
    p[i].fy = (a.y - b.y) / d
    p[i].ux = p[i].fy
    p[i].uy = -p[i].fx
  }
  return p
}

const swim = (len, bend, waves, t, power = 1.6) => (s) => [len * (0.5 - s), bend * pow(s, power) * sin(TAU * waves * s - t)]

const spot = (p, s) => p[Math.round(max(0, min(1, s)) * (p.length - 1))]

// a closed curve that passes between its points
function soft(c, pts) {
  const n = pts.length
  c.moveTo((pts[n - 1][0] + pts[0][0]) / 2, (pts[n - 1][1] + pts[0][1]) / 2)
  for (let i = 0; i < n; i++) {
    const a = pts[i]
    const b = pts[(i + 1) % n]
    c.quadraticCurveTo(a[0], a[1], (a[0] + b[0]) / 2, (a[1] + b[1]) / 2)
  }
}

function skin(c, p, up, down = up) {
  const pts = p.map((q) => [q.x + q.ux * up(q.s), q.y + q.uy * up(q.s)])
  for (let i = p.length - 1; i >= 0; i--) pts.push([p[i].x - p[i].ux * down(p[i].s), p[i].y - p[i].uy * down(p[i].s)])
  c.beginPath()
  soft(c, pts)
  c.fill()
}

// a fin fixed to a place on the backbone; its points are [forward, up], curves are [cf, cu, f, u]
function fin(c, q, pts, flip = 1) {
  const X = (f, u) => q.x + q.fx * f + q.ux * u * flip
  const Y = (f, u) => q.y + q.fy * f + q.uy * u * flip
  c.beginPath()
  pts.forEach((v, i) => {
    if (!i) c.moveTo(X(v[0], v[1]), Y(v[0], v[1]))
    else if (v.length === 2) c.lineTo(X(v[0], v[1]), Y(v[0], v[1]))
    else c.quadraticCurveTo(X(v[0], v[1]), Y(v[0], v[1]), X(v[2], v[3]), Y(v[2], v[3]))
  })
  c.closePath()
  c.fill()
}

// an arm or tentacle: thick at the root, a point at the end
function limb(c, x, y, angle, len, thick, t, { curl = 0, wave = 0.12, turns = 0.9, n = 9 } = {}) {
  let px = x
  let py = y
  const left = []
  const right = []
  for (let i = 0; i <= n; i++) {
    const s = i / n
    const a = angle + curl * s * s + wave * (0.3 + s) * sin(TAU * turns * s - t) * 3
    const w = thick * pow(1 - s, 0.8) * 0.5 + thick * 0.03
    left.push([px + sin(a) * w, py - cos(a) * w])
    right.unshift([px - sin(a) * w, py + cos(a) * w])
    px += (cos(a) * len) / n
    py += (sin(a) * len) / n
  }
  c.beginPath()
  soft(c, left.concat(right))
  c.fill()
}

function strand(c, x, y, angle, len, t, wave = 0.1, turns = 1, n = 10) {
  let px = x
  let py = y
  c.moveTo(px, py)
  for (let i = 1; i <= n; i++) {
    const s = i / n
    const a = angle + wave * (0.2 + s) * 3 * sin(TAU * turns * s - t)
    px += (cos(a) * len) / n
    py += (sin(a) * len) / n
    c.lineTo(px, py)
  }
}

const dot = (c, x, y, r) => {
  c.beginPath()
  c.arc(x, y, r, 0, TAU)
  c.fill()
}

/* ---------- shoaling fish: one path each, because there are many ---------- */

// w is the swing of the tail, fat the depth of the body
export function lens(c, w = 0, fat = 0.3) {
  const h = fat / 2
  const y = w * 0.16
  c.moveTo(0.5, 0)
  c.bezierCurveTo(0.34, -h * 1.05, 0.02, -h * 1.3, -0.3, y * 0.45 - 0.022)
  c.quadraticCurveTo(-0.38, y * 0.8 - h * 0.7, -0.5, y - h * 0.98)
  c.quadraticCurveTo(-0.42, y, -0.5, y + h * 0.98)
  c.quadraticCurveTo(-0.38, y * 0.8 + h * 0.7, -0.3, y * 0.45 + 0.022)
  c.bezierCurveTo(0.02, h * 1.3, 0.34, h * 1.05, 0.5, 0)
}

/* ---------- sunlight ---------- */

const jellyBell = (c, k, t, { rim = 8, arms = 4, threads = 10, long = 0.95, flat = 1 } = {}) => {
  const beat = 0.5 + 0.5 * sin(t * 1.25)
  const w = 0.31 + 0.05 * beat
  const h = (0.34 - 0.05 * beat) * flat
  const y = -0.3
  c.strokeStyle = k.body
  c.lineWidth = 0.0075
  c.beginPath()
  for (let i = 0; i < threads; i++) {
    const u = (i / (threads - 1)) * 2 - 1
    strand(c, u * w * 0.92, y + 0.02, Math.PI / 2 - u * 0.12, long * (0.72 + 0.28 * sin(i * 2.4)), t * 1.25 + i * 0.35, 0.07, 1.1)
  }
  c.stroke()
  c.fillStyle = k.deep
  for (let i = 0; i < arms; i++) {
    const u = ((i + 0.5) / arms) * 2 - 1
    limb(c, u * w * 0.36, y - 0.05, Math.PI / 2 - u * 0.15, long * 0.7, 0.085, t * 1.25 + i, { wave: 0.09, turns: 1.3, n: 12 })
  }
  c.fillStyle = k.body
  c.beginPath()
  c.moveTo(-w, y)
  c.bezierCurveTo(-w * 1.08, y - h * 0.95, -w * 0.5, y - h * 1.28, 0, y - h * 1.28)
  c.bezierCurveTo(w * 0.5, y - h * 1.28, w * 1.08, y - h * 0.95, w, y)
  for (let i = 0; i < rim; i++) {
    const a = w - (2 * w * i) / rim
    const b = w - (2 * w * (i + 1)) / rim
    c.quadraticCurveTo((a + b) / 2, y + 0.055, b, y)
  }
  c.fill()
  c.strokeStyle = k.pale
  c.lineWidth = 0.008
  c.beginPath()
  for (const u of [-0.62, -0.24, 0.24, 0.62]) {
    c.moveTo(u * w * 0.35, y - h * 1.1)
    c.quadraticCurveTo(u * w * 1.05, y - h * 0.86, u * w * 1.12, y - h * 0.16)
  }
  c.stroke()
}

// moved and shrunk so that bell and threads together sit in the middle
const hung = (c, y, z, draw) => {
  c.save()
  c.translate(0, y)
  c.scale(z, z)
  draw()
  c.restore()
}

export const jelly = (c, k, t) => hung(c, 0.02, 0.8, () => jellyBell(c, k, t))

export function turtle(c, k, t) {
  const beat = sin(t * 0.9)
  const flipper = (x, y, a, len, wide, tone) => {
    c.save()
    c.translate(x, y)
    c.rotate(a)
    c.fillStyle = tone
    c.beginPath()
    c.moveTo(-wide * 0.55, 0)
    c.bezierCurveTo(-wide * 0.9, len * 0.45, -wide * 0.75, len * 0.86, -wide * 0.95, len)
    c.bezierCurveTo(-wide * 0.1, len * 0.96, wide * 0.55, len * 0.5, wide * 0.55, 0)
    c.fill()
    c.restore()
  }
  flipper(0.15, -0.01, 0.1 + beat * 0.55, 0.36, 0.12, k.deep)
  flipper(-0.3, 0.03, 0.95 - beat * 0.2, 0.2, 0.1, k.deep)
  c.fillStyle = k.body
  c.beginPath()
  c.moveTo(0.2, -0.06)
  c.bezierCurveTo(0.3, -0.13, 0.4, -0.15, 0.46, -0.1)
  c.quadraticCurveTo(0.525, -0.065, 0.49, -0.035)
  c.bezierCurveTo(0.42, 0.01, 0.32, 0.03, 0.2, 0.05)
  c.fill()
  c.beginPath()
  c.moveTo(0.29, 0.0)
  c.bezierCurveTo(0.24, -0.17, 0.02, -0.225, -0.14, -0.17)
  c.bezierCurveTo(-0.28, -0.12, -0.36, -0.03, -0.43, 0.045)
  c.bezierCurveTo(-0.24, 0.1, 0.16, 0.115, 0.29, 0.0)
  c.fill()
  c.strokeStyle = k.pale
  c.lineWidth = 0.007
  c.beginPath()
  c.moveTo(0.27, 0.012)
  c.bezierCurveTo(0.12, 0.066, -0.2, 0.06, -0.4, 0.038)
  c.moveTo(0.19, -0.095)
  c.quadraticCurveTo(0.13, -0.03, 0.155, 0.036)
  c.moveTo(0.05, -0.16)
  c.quadraticCurveTo(0, -0.06, 0.02, 0.05)
  c.moveTo(-0.1, -0.165)
  c.quadraticCurveTo(-0.14, -0.06, -0.12, 0.05)
  c.moveTo(-0.23, -0.12)
  c.quadraticCurveTo(-0.265, -0.04, -0.25, 0.045)
  c.moveTo(0.235, -0.045)
  c.bezierCurveTo(0.06, -0.09, -0.16, -0.09, -0.34, -0.025)
  c.stroke()
  flipper(0.2, 0.03, 0.42 + beat * 0.7, 0.44, 0.145, k.body)
  flipper(-0.32, 0.045, 1.1 + beat * 0.22, 0.2, 0.1, k.body)
}

const SLIM = profile([[0, 0.002], [0.05, 0.022], [0.2, 0.052], [0.45, 0.062], [0.75, 0.03], [0.92, 0.012], [1, 0.01]])

// a long hunting fish of open water
export function barracuda(c, k, t) {
  const p = backbone(20, swim(0.94, 0.05, 0.75, t * 2.2))
  c.fillStyle = k.body
  fin(c, spot(p, 0.98), [[0.03, 0.006], [-0.04, 0.05, -0.11, 0.105], [-0.05, 0.02, -0.06, 0], [-0.05, -0.02, -0.11, -0.105], [-0.04, -0.05, 0.03, -0.006]])
  fin(c, spot(p, 0.45), [[0.05, 0.05], [0, 0.12, -0.05, 0.115], [-0.03, 0.08, -0.05, 0.05]])
  fin(c, spot(p, 0.75), [[0.05, 0.02], [0, 0.085, -0.05, 0.08], [-0.03, 0.05, -0.05, 0.02]])
  fin(c, spot(p, 0.75), [[0.05, 0.02], [0, 0.085, -0.05, 0.08], [-0.03, 0.05, -0.05, 0.02]], -1)
  skin(c, p, SLIM)
  c.fillStyle = k.deep
  fin(c, spot(p, 0.27), [[0.03, -0.015], [-0.03, -0.055, -0.1, -0.05], [-0.05, -0.02, -0.01, 0]])
}

// one great whale, for far off
export function whale(c, k, t) {
  const p = backbone(30, (s) => [0.5 - s * 0.94, 0.028 * pow(s, 1.7) * sin(TAU * 0.55 * s - t * 0.5) + 0.02 * s])
  const up = profile([[0, 0.006], [0.06, 0.034], [0.2, 0.056], [0.4, 0.066], [0.62, 0.048], [0.85, 0.018], [1, 0.009]])
  const down = profile([[0, 0.012], [0.07, 0.05], [0.24, 0.086], [0.42, 0.078], [0.64, 0.044], [0.85, 0.016], [1, 0.008]])
  c.fillStyle = k.deep
  fin(c, spot(p, 0.3), [[0.03, -0.03], [0.03, -0.14, -0.1, -0.2], [-0.075, -0.1, -0.04, -0.04]])
  c.fillStyle = k.body
  const tail = spot(p, 1)
  const lift = 0.35 + 0.25 * sin(t * 0.5 + 1)
  fin(c, tail, [[0.03, 0.008], [-0.02, 0.026, -0.078, 0.05 * lift + 0.022], [-0.062, 0.012, -0.05, 0.002], [-0.085, -0.012, -0.135, -0.06 * lift - 0.012], [-0.06, -0.034, 0.03, -0.008]])
  fin(c, spot(p, 0.67), [[0.045, 0.036], [0.0, 0.055, -0.032, 0.074], [-0.03, 0.05, -0.05, 0.036]])
  skin(c, p, up, down)
  c.strokeStyle = k.deep
  c.lineWidth = 0.0024
  c.beginPath()
  for (let j = 0; j < 6; j++) {
    for (let i = 2; i < 14 - j; i++) {
      const q = p[i]
      const d = down(q.s) * (0.36 + j * 0.105)
      if (i === 2) c.moveTo(q.x - q.ux * d, q.y - q.uy * d)
      else c.lineTo(q.x - q.ux * d, q.y - q.uy * d)
    }
  }
  c.stroke()
  c.fillStyle = k.body
  fin(c, spot(p, 0.27), [[0.035, -0.05], [0.0, -0.15, -0.155, -0.2 - 0.02 * sin(t * 0.5)], [-0.12, -0.11, -0.045, -0.05]])
}

/* ---------- twilight: one for each project ---------- */

export function squid(c, k, t) {
  const beat = 0.5 + 0.5 * sin(t * 1.3)
  c.fillStyle = k.deep
  for (const j of [-1, 1]) limb(c, -0.17, j * 0.018, Math.PI + j * 0.1, 0.44, 0.022, t * 1.3 + j, { wave: 0.05, turns: 0.9, n: 12 })
  c.fillStyle = k.body
  for (let j = 0; j < 7; j++) {
    const u = j / 6 - 0.5
    limb(c, -0.15, u * 0.075, Math.PI - u * 0.42, 0.26 + 0.05 * cos(u * 5), 0.036, t * 1.3 + j * 0.7, { curl: -u * 0.5, wave: 0.05, turns: 0.8 })
  }
  c.beginPath()
  c.moveTo(-0.04, 0.05)
  c.bezierCurveTo(-0.09, 0.075, -0.17, 0.07, -0.2, 0.03)
  c.quadraticCurveTo(-0.215, 0, -0.2, -0.03)
  c.bezierCurveTo(-0.17, -0.07, -0.09, -0.075, -0.04, -0.05)
  c.fill()
  const fat = 0.082 + 0.012 * beat
  const flap = 0.03 * sin(t * 2.6)
  c.fillStyle = k.deep
  for (const j of [-1, 1]) {
    c.beginPath()
    c.moveTo(0.5, 0)
    c.bezierCurveTo(0.42, j * (0.08 + flap * j), 0.33, j * (0.2 + flap * j), 0.26, j * (0.185 + flap * j))
    c.bezierCurveTo(0.2, j * 0.13, 0.19, j * 0.08, 0.16, j * 0.04)
    c.fill()
  }
  c.fillStyle = k.body
  c.beginPath()
  c.moveTo(0.51, 0)
  c.bezierCurveTo(0.36, -0.045, 0.2, -fat, 0, -fat)
  c.quadraticCurveTo(-0.05, -fat, -0.075, -0.07)
  c.quadraticCurveTo(-0.05, 0, -0.075, 0.07)
  c.quadraticCurveTo(-0.05, fat, 0, fat)
  c.bezierCurveTo(0.2, fat, 0.36, 0.045, 0.51, 0)
  c.fill()
  c.fillStyle = k.pale
  dot(c, -0.135, 0.022, 0.017)
  c.strokeStyle = k.pale
  c.lineWidth = 0.006
  c.beginPath()
  c.moveTo(-0.02, -fat * 0.35)
  c.quadraticCurveTo(0.2, -fat * 0.5, 0.42, -0.012)
  c.stroke()
}

export function sunfish(c, k, t) {
  const a = sin(t * 1.1)
  c.fillStyle = k.body
  const blade = (j) => {
    c.beginPath()
    c.moveTo(-0.08, j * 0.2)
    c.bezierCurveTo(-0.12 - a * 0.02, j * 0.36, -0.2 - a * 0.05, j * 0.47, -0.27 - a * 0.07 * j, j * 0.56)
    c.bezierCurveTo(-0.31 - a * 0.04, j * 0.42, -0.3, j * 0.27, -0.27, j * 0.13)
    c.fill()
  }
  blade(-1)
  blade(1)
  c.beginPath()
  c.moveTo(0.4, 0.015)
  c.bezierCurveTo(0.36, -0.13, 0.17, -0.25, -0.06, -0.24)
  c.bezierCurveTo(-0.2, -0.235, -0.27, -0.17, -0.29, -0.13)
  for (let i = 0; i < 5; i++) {
    const y = -0.13 + 0.052 * i
    const out = -0.36 - 0.012 * sin(t * 1.1 - i * 0.6)
    c.quadraticCurveTo(out - 0.02, y + 0.004, out + 0.022, y + 0.05)
  }
  c.bezierCurveTo(-0.25, 0.21, -0.14, 0.25, -0.02, 0.24)
  c.bezierCurveTo(0.17, 0.23, 0.35, 0.14, 0.4, 0.015)
  c.fill()
  c.fillStyle = k.deep
  c.beginPath()
  c.ellipse(0.06 - 0.02 * a, 0.0, 0.07, 0.042, 0.35 + a * 0.3, 0, TAU)
  c.fill()
  c.strokeStyle = k.deep
  c.lineWidth = 0.008
  c.beginPath()
  c.moveTo(-0.25, -0.15)
  c.quadraticCurveTo(-0.29, 0, -0.25, 0.16)
  c.stroke()
  c.fillStyle = k.pale
  dot(c, 0.265, -0.048, 0.017)
}

export function manta(c, k, t) {
  const beat = sin(t * 0.8)
  const wing = (j) => {
    const tip = [-0.12 - 0.03 * beat, j * 0.44 + beat * 0.09]
    c.beginPath()
    c.moveTo(0.27, j * 0.055)
    c.bezierCurveTo(0.2, j * 0.16, 0.06, j * 0.27 + beat * 0.02, tip[0], tip[1])
    c.bezierCurveTo(-0.1, j * 0.27 + beat * 0.02, -0.16, j * 0.13, -0.25, j * 0.03)
    c.lineTo(-0.2, 0)
    c.fill()
  }
  c.strokeStyle = k.body
  c.lineWidth = 0.009
  c.beginPath()
  strand(c, -0.24, 0, Math.PI, 0.32, t * 0.8, 0.05, 0.7)
  c.stroke()
  c.fillStyle = k.body
  wing(-1)
  c.beginPath()
  c.moveTo(0.275, -0.06)
  c.quadraticCurveTo(0.29, 0, 0.275, 0.06)
  c.bezierCurveTo(0.1, 0.12, -0.12, 0.085, -0.27, 0)
  c.bezierCurveTo(-0.12, -0.085, 0.1, -0.12, 0.275, -0.06)
  c.fill()
  wing(1)
  for (const j of [-1, 1]) {
    c.beginPath()
    c.moveTo(0.255, j * 0.075)
    c.bezierCurveTo(0.32, j * 0.095, 0.375, j * 0.075, 0.385, j * (0.035 + 0.01 * beat))
    c.bezierCurveTo(0.355, j * 0.05, 0.31, j * 0.045, 0.27, j * 0.03)
    c.fill()
  }
  c.fillStyle = k.deep
  c.beginPath()
  c.moveTo(0.2, 0)
  c.bezierCurveTo(0.06, 0.05, -0.1, 0.035, -0.25, 0)
  c.bezierCurveTo(-0.1, -0.035, 0.06, -0.05, 0.2, 0)
  c.fill()
  c.strokeStyle = k.pale
  c.lineWidth = 0.007
  c.beginPath()
  for (const j of [-1, 1]) {
    c.moveTo(0.19, j * 0.085)
    c.quadraticCurveTo(0.12, j * 0.14, 0.03, j * 0.17 + beat * 0.012)
  }
  c.stroke()
}

export function nautilus(c, k, t) {
  const bob = sin(t * 0.9)
  c.save()
  c.rotate(0.06 * bob)
  c.fillStyle = k.deep
  for (let j = 0; j < 10; j++) {
    const u = j / 9
    limb(c, 0.17 + 0.03 * sin(u * 3), 0.02 + u * 0.16, -0.25 + u * 1.15, 0.2 + 0.09 * sin(u * 3 + 0.4), 0.022, t * 0.9 + j, { wave: 0.09, turns: 0.8 })
  }
  c.fillStyle = k.body
  c.beginPath()
  c.moveTo(0.1, -0.12)
  c.bezierCurveTo(0.24, -0.1, 0.27, 0.0, 0.25, 0.06)
  c.bezierCurveTo(0.24, 0.13, 0.19, 0.19, 0.08, 0.2)
  c.fill()
  c.beginPath()
  c.moveTo(0.13, -0.12)
  c.bezierCurveTo(0.09, -0.32, -0.12, -0.4, -0.27, -0.27)
  c.bezierCurveTo(-0.42, -0.13, -0.38, 0.13, -0.2, 0.22)
  c.bezierCurveTo(-0.06, 0.285, 0.1, 0.25, 0.17, 0.19)
  c.bezierCurveTo(0.1, 0.1, 0.09, -0.02, 0.13, -0.12)
  c.fill()
  c.strokeStyle = k.deep
  c.lineWidth = 0.02
  c.lineCap = 'round'
  c.beginPath()
  for (let j = 0; j < 7; j++) {
    const a = -0.55 - j * 0.42
    const x = -0.11 + cos(a) * 0.255
    const y = -0.05 + sin(a) * 0.265
    c.moveTo(x, y)
    c.quadraticCurveTo(-0.11 + cos(a - 0.3) * 0.19, -0.05 + sin(a - 0.3) * 0.19, -0.1 + cos(a - 0.25) * 0.1, -0.02 + sin(a - 0.25) * 0.1)
  }
  c.stroke()
  c.lineCap = 'butt'
  c.strokeStyle = k.pale
  c.lineWidth = 0.007
  c.beginPath()
  for (let j = 0; j <= 26; j++) {
    const a = 1.5 - j * 0.24
    const r = 0.012 + 0.108 * pow(1 - j / 26, 1.1)
    const x = -0.09 + cos(a) * r
    const y = 0.02 + sin(a) * r
    if (!j) c.moveTo(x, y)
    else c.lineTo(x, y)
  }
  c.stroke()
  c.fillStyle = k.pale
  dot(c, 0.17, 0.075, 0.019)
  c.restore()
}

export function oarfish(c, k, t) {
  const p = backbone(46, (s) => [0.55 * (1 - 2 * s) * 0.93, 0.075 * (0.35 + s * 0.8) * sin(TAU * 1.25 * s - t * 1.1) + 0.03 * sin(TAU * 0.4 * s)])
  const up = profile([[0, 0.008], [0.03, 0.026], [0.1, 0.032], [0.5, 0.029], [0.85, 0.013], [1, 0.002]])
  c.fillStyle = k.deep
  const crest = p.map((q) => [q.x + q.ux * (up(q.s) + 0.021 * min(1, (1 - q.s) * 4)), q.y + q.uy * (up(q.s) + 0.021 * min(1, (1 - q.s) * 4))])
  for (let i = p.length - 1; i >= 0; i--) crest.push([p[i].x, p[i].y])
  c.beginPath()
  soft(c, crest)
  c.fill()
  c.strokeStyle = k.deep
  c.lineWidth = 0.007
  c.beginPath()
  for (let i = 0; i < 5; i++) {
    const q = p[1 + i]
    c.moveTo(q.x + q.ux * 0.02, q.y + q.uy * 0.02)
    c.quadraticCurveTo(q.x + q.fx * 0.005 + q.ux * 0.09, q.y + q.uy * 0.09, q.x - 0.06 + i * 0.004, q.y - 0.125 + i * 0.012 + 0.008 * sin(t * 1.1 + i))
  }
  const v = p[5]
  c.moveTo(v.x, v.y + 0.02)
  c.quadraticCurveTo(v.x - 0.02, v.y + 0.13, v.x - 0.15, v.y + 0.18 + 0.01 * sin(t * 1.1))
  c.stroke()
  c.fillStyle = k.deep
  dot(c, v.x - 0.153, v.y + 0.182 + 0.01 * sin(t * 1.1), 0.013)
  c.fillStyle = k.body
  skin(c, p, up)
  c.strokeStyle = k.pale
  c.lineWidth = 0.005
  c.beginPath()
  for (let i = 5; i < p.length - 4; i++) {
    const q = p[i]
    if (i === 5) c.moveTo(q.x, q.y)
    else c.lineTo(q.x, q.y)
  }
  c.stroke()
  c.fillStyle = k.pale
  dot(c, p[1].x - 0.004, p[1].y - 0.004, 0.009)
}

export function hammerhead(c, k, t) {
  const p = backbone(24, swim(0.92, 0.07, 0.8, t * 1.5, 1.4))
  const w = profile([[0, 0.035], [0.08, 0.045], [0.26, 0.078], [0.45, 0.062], [0.75, 0.025], [0.94, 0.012], [1, 0.012]])
  c.fillStyle = k.body
  for (const j of [1, -1]) {
    fin(c, spot(p, 0.29), [[0.07, 0.055], [0.01, 0.17, -0.12, 0.245], [-0.09, 0.13, -0.075, 0.05]], j)
    fin(c, spot(p, 0.62), [[0.03, 0.03], [0, 0.07, -0.05, 0.09], [-0.04, 0.05, -0.04, 0.025]], j)
  }
  fin(c, spot(p, 1), [[0.05, 0.01], [-0.02, 0.012, -0.13, 0.05 * sin(1.2 - t * 1.5)], [-0.05, -0.012, 0.05, -0.01]])
  skin(c, p, w)
  const h = p[0]
  fin(c, h, [[-0.02, 0.03], [0.005, 0.1, -0.012, 0.165], [0.012, 0.178, 0.03, 0.16], [0.052, 0.08, 0.05, 0], [0.052, -0.08, 0.03, -0.16], [0.012, -0.178, -0.012, -0.165], [0.005, -0.1, -0.02, -0.03]])
  c.fillStyle = k.deep
  fin(c, spot(p, 0.42), [[0.07, 0.006], [0, 0.018, -0.075, 0.002], [0, -0.018, 0.07, -0.006]])
  fin(c, spot(p, 0.78), [[0.025, 0.003], [0, 0.009, -0.03, 0.001], [0, -0.009, 0.025, -0.003]])
  c.fillStyle = k.pale
  for (const j of [1, -1]) dot(c, h.x + h.fx * 0.012 + h.ux * 0.163 * j, h.y + h.fy * 0.012 + h.uy * 0.163 * j, 0.01)
}

export function octopus(c, k, t) {
  const beat = 0.5 + 0.5 * sin(t * 1.1)
  c.save()
  c.rotate(0.22)
  c.translate(0, -0.1)
  for (let j = 0; j < 8; j++) {
    const u = (j - 3.5) / 3.5
    c.fillStyle = j % 2 ? k.body : k.deep
    limb(c, u * 0.1, 0.06, Math.PI / 2 - u * (0.75 + 0.35 * beat), 0.46 + 0.06 * cos(u * 4), 0.075, t * 1.1 + j * 0.8, { curl: u * (1.5 - 0.5 * beat), wave: 0.07, turns: 0.9, n: 14 })
  }
  c.fillStyle = k.body
  c.beginPath()
  c.moveTo(-0.13, 0.07)
  c.bezierCurveTo(-0.17, 0.0, -0.13, -0.04, -0.15, -0.1)
  c.bezierCurveTo(-0.2, -0.24, -0.1, -0.35, 0.02, -0.34)
  c.bezierCurveTo(0.15, -0.33, 0.2, -0.21, 0.15, -0.09)
  c.bezierCurveTo(0.125, -0.03, 0.17, 0.0, 0.13, 0.07)
  c.quadraticCurveTo(0, 0.13, -0.13, 0.07)
  c.fill()
  c.fillStyle = k.pale
  c.beginPath()
  c.ellipse(0.1, -0.03, 0.017, 0.012, -0.3, 0, TAU)
  c.fill()
  c.restore()
}

export function swordfish(c, k, t) {
  const p = backbone(22, (s) => [0.24 - s * 0.7, 0.035 * pow(s, 1.6) * sin(TAU * 0.7 * s - t * 1.9)])
  const up = profile([[0, 0.012], [0.1, 0.045], [0.28, 0.077], [0.5, 0.06], [0.8, 0.022], [1, 0.011]])
  const down = profile([[0, 0.012], [0.1, 0.042], [0.3, 0.07], [0.55, 0.05], [0.8, 0.02], [1, 0.011]])
  const h = p[0]
  c.fillStyle = k.body
  fin(c, h, [[-0.05, 0.032], [0.05, 0.012, 0.29, 0.004], [0.05, -0.006, -0.03, -0.018]])
  fin(c, spot(p, 0.99), [[0.04, 0.008], [-0.03, 0.05, -0.1, 0.17], [-0.045, 0.05, -0.045, 0], [-0.045, -0.05, -0.1, -0.17], [-0.03, -0.05, 0.04, -0.008]])
  fin(c, spot(p, 0.23), [[0.045, 0.06], [0.01, 0.15, -0.065, 0.215], [-0.055, 0.12, -0.09, 0.055]])
  fin(c, spot(p, 0.62), [[0.03, 0.035], [0, 0.07, -0.05, 0.1], [-0.045, 0.06, -0.055, 0.03]], -1)
  skin(c, p, up, down)
  c.fillStyle = k.deep
  fin(c, spot(p, 0.27), [[0.03, -0.04], [-0.02, -0.1, -0.12, -0.16], [-0.07, -0.08, -0.03, -0.03]])
  c.strokeStyle = k.pale
  c.lineWidth = 0.006
  c.beginPath()
  for (let i = 4; i < 20; i++) {
    const q = p[i]
    if (i === 4) c.moveTo(q.x, q.y + 0.008)
    else c.lineTo(q.x, q.y + 0.008)
  }
  c.stroke()
  c.fillStyle = k.pale
  dot(c, h.x - 0.045, h.y - 0.008, 0.011)
}

export function combJelly(c, k, t) {
  const beat = sin(t * 0.8) * 0.012
  c.strokeStyle = k.body
  c.lineWidth = 0.008
  for (const j of [-1, 1]) {
    c.beginPath()
    strand(c, j * 0.06, 0.12, Math.PI / 2 - j * 0.2, 0.62, t * 0.7 + j, 0.09, 0.8, 16)
    c.stroke()
    c.lineWidth = 0.0045
    c.beginPath()
    for (let i = 2; i < 13; i++) {
      const s = i / 16
      const a = Math.PI / 2 - j * 0.2
      const x = j * 0.06 + cos(a) * 0.62 * s - 0.05 * s * sin(TAU * 0.8 * s - t * 0.7 - j)
      const y = 0.12 + 0.6 * s
      strand(c, x, y, a - j * 0.6, 0.12 * (1 - s * 0.5), t * 0.9 + i, 0.12, 0.7, 5)
    }
    c.stroke()
    c.lineWidth = 0.008
  }
  c.fillStyle = k.body
  c.beginPath()
  c.moveTo(0, -0.34)
  c.bezierCurveTo(0.17 + beat, -0.33, 0.23, -0.1, 0.17, 0.08)
  c.bezierCurveTo(0.13, 0.18, 0.05, 0.19, 0, 0.17)
  c.bezierCurveTo(-0.05, 0.19, -0.13, 0.18, -0.17, 0.08)
  c.bezierCurveTo(-0.23, -0.1, -0.17 - beat, -0.33, 0, -0.34)
  c.fill()
  c.fillStyle = k.deep
  c.beginPath()
  c.moveTo(0, -0.13)
  c.bezierCurveTo(0.07, -0.08, 0.045, 0.08, 0, 0.13)
  c.bezierCurveTo(-0.045, 0.08, -0.07, -0.08, 0, -0.13)
  c.fill()
  c.fillStyle = k.pale
  for (const u of [-0.88, -0.36, 0.36, 0.88]) {
    for (let i = 0; i < 15; i++) {
      const s = i / 14
      const x = u * (0.19 * sin(Math.PI * (0.13 + s * 0.74)))
      const y = -0.3 + s * 0.42
      const glow = 0.35 + 0.65 * pow(0.5 + 0.5 * sin(t * 2 - i * 0.55 + u), 3)
      c.globalAlpha = glow
      c.fillRect(x - 0.012, y - 0.004, 0.024, 0.0085)
    }
  }
  c.globalAlpha = 1
}

function hatchet(c, k, t) {
  const y = 0.02 * sin(t * 2)
  c.fillStyle = k.body
  c.beginPath()
  c.moveTo(0.36, -0.06)
  c.bezierCurveTo(0.2, -0.22, 0.02, -0.235, -0.12, -0.13)
  c.quadraticCurveTo(-0.2, -0.085, -0.3, -0.06 + y)
  c.quadraticCurveTo(-0.42, -0.13 + y, -0.5, -0.2 + y)
  c.quadraticCurveTo(-0.43, -0.04 + y, -0.5, 0.12 + y)
  c.quadraticCurveTo(-0.42, 0.04 + y, -0.3, 0.0 + y)
  c.bezierCurveTo(-0.18, 0.06, -0.12, 0.26, 0.06, 0.29)
  c.bezierCurveTo(0.24, 0.27, 0.33, 0.1, 0.36, -0.06)
  c.fill()
  c.beginPath()
  c.moveTo(0.02, -0.2)
  c.quadraticCurveTo(-0.06, -0.32, -0.15, -0.31)
  c.quadraticCurveTo(-0.1, -0.21, -0.12, -0.12)
  c.fill()
  c.fillStyle = k.deep
  c.beginPath()
  c.moveTo(0.1, 0.03)
  c.quadraticCurveTo(0.0, 0.0, -0.1, -0.05 + y * 2)
  c.quadraticCurveTo(-0.03, 0.05, 0.08, 0.09)
  c.fill()
  c.fillStyle = k.pale
  dot(c, 0.23, -0.075, 0.034)
  for (let i = 0; i < 7; i++) {
    const s = i / 6
    dot(c, 0.24 - s * 0.36, 0.17 + 0.075 * sin(Math.PI * min(1, s * 1.25)) - s * 0.1, 0.013)
  }
}

export function hatchets(c, k, t) {
  for (const [x, y, z, a] of [[0.17, -0.17, 0.52, 0], [-0.23, 0.02, 0.4, 2], [0.2, 0.25, 0.34, 4]]) {
    c.save()
    c.translate(x + 0.02 * sin(t * 0.7 + a), y + 0.025 * sin(t * 0.5 + a * 2))
    c.scale(z, z)
    hatchet(c, k, t + a)
    c.restore()
  }
}

export const maneJelly = (c, k, t) => {
  c.save()
  c.scale(0.92, 0.84)
  c.fillStyle = k.deep
  for (let i = 0; i < 9; i++) {
    const u = i / 4 - 1
    limb(c, u * 0.22, -0.26, Math.PI / 2 - u * 0.22, 0.62 + 0.12 * sin(i * 3), 0.05, t * 1.1 + i * 0.6, { wave: 0.09, turns: 1.4, n: 14 })
  }
  jellyBell(c, k, t, { rim: 12, arms: 0, threads: 26, long: 0.92, flat: 0.72 })
  c.restore()
}

/* ---------- midnight: small animals that carry a light ---------- */

export function lanternfish(c, k, t) {
  const p = backbone(12, swim(0.82, 0.03, 0.5, t * 3))
  c.fillStyle = k.body
  const w = profile([[0, 0.02], [0.14, 0.115], [0.36, 0.13], [0.75, 0.05], [1, 0.022]])
  fin(c, spot(p, 1), [[0.05, 0.02], [-0.05, 0.08, -0.15, 0.14], [-0.08, 0, -0.15, -0.14], [-0.05, -0.08, 0.05, -0.02]])
  fin(c, spot(p, 0.45), [[0.08, 0.11], [0, 0.26, -0.1, 0.24], [-0.06, 0.16, -0.1, 0.09]])
  skin(c, p, w)
  c.fillStyle = k.pale
  for (let i = 3; i < 11; i++) dot(c, p[i].x, p[i].y + w(p[i].s) * 0.62, 0.016)
}

export const smallJelly = (c, k, t) => hung(c, 0.1, 0.86, () => jellyBell(c, k, t, { rim: 5, arms: 2, threads: 5, long: 0.7 }))

export function angler(c, k, t) {
  const y = 0.03 * sin(t * 1.5)
  c.strokeStyle = k.body
  c.lineWidth = 0.022
  c.beginPath()
  c.moveTo(0.02, -0.2)
  c.bezierCurveTo(0.06, -0.46, 0.34, -0.5, 0.43, -0.3 + y)
  c.stroke()
  c.fillStyle = k.body
  c.beginPath()
  c.moveTo(0.34, -0.1)
  c.bezierCurveTo(0.2, -0.24, -0.06, -0.3, -0.2, -0.13)
  c.quadraticCurveTo(-0.28, -0.06, -0.33, -0.045)
  c.quadraticCurveTo(-0.42, -0.14, -0.5, -0.14 + y)
  c.quadraticCurveTo(-0.45, 0.01, -0.5, 0.15 + y)
  c.quadraticCurveTo(-0.42, 0.1, -0.33, 0.035)
  c.bezierCurveTo(-0.24, 0.1, -0.12, 0.26, 0.08, 0.25)
  c.bezierCurveTo(0.24, 0.24, 0.35, 0.16, 0.38, 0.05)
  c.quadraticCurveTo(0.28, 0.1, 0.16, 0.06)
  c.quadraticCurveTo(0.26, 0.02, 0.34, -0.1)
  c.fill()
  c.fillStyle = k.pale
  dot(c, 0.17, -0.12, 0.016)
}

export function fireflySquid(c, k, t) {
  c.save()
  c.rotate(-0.25)
  squid(c, k, t * 1.4)
  c.fillStyle = k.pale
  for (let i = 0; i < 6; i++) dot(c, 0.02 + i * 0.07, 0.035 - i * 0.004, 0.012)
  c.restore()
}

export function dragonfish(c, k, t) {
  const p = backbone(18, swim(0.95, 0.07, 1, t * 1.8, 1.2))
  const w = profile([[0, 0.03], [0.08, 0.07], [0.3, 0.062], [0.75, 0.04], [1, 0.014]])
  c.fillStyle = k.body
  fin(c, spot(p, 1), [[0.04, 0.01], [-0.02, 0.06, -0.09, 0.08], [-0.05, 0, -0.09, -0.08], [-0.02, -0.06, 0.04, -0.01]])
  for (const j of [1, -1]) fin(c, spot(p, 0.8), [[0.07, 0.03], [0, 0.13, -0.08, 0.11], [-0.05, 0.05, -0.07, 0.02]], j)
  skin(c, p, w)
  c.strokeStyle = k.body
  c.lineWidth = 0.012
  c.beginPath()
  c.moveTo(p[1].x, p[1].y + 0.05)
  c.quadraticCurveTo(p[1].x + 0.02, 0.19, p[1].x - 0.06, 0.27 + 0.02 * sin(t * 1.8))
  c.stroke()
  c.fillStyle = k.pale
  for (let i = 3; i < 17; i++) dot(c, p[i].x - p[i].ux * w(p[i].s) * 0.6, p[i].y - p[i].uy * w(p[i].s) * 0.6, 0.01)
}

// the carriers, and where on each the light sits
export const CARRIERS = [
  { draw: lanternfish, x: 0.12, y: 0.05, size: 1 },
  { draw: smallJelly, x: 0, y: -0.27, size: 1 },
  { draw: angler, x: 0.43, y: -0.27, size: 1 },
  { draw: fireflySquid, x: -0.16, y: 0.1, size: 1.2 },
  { draw: (c, k, t) => combJelly(c, k, t), x: 0, y: -0.02, size: 1.15 },
  { draw: dragonfish, x: 0.36, y: 0.27, size: 1.25 },
]

/* ---------- the abyss: slow and pale ---------- */

export function dumbo(c, k, t) {
  const beat = sin(t * 0.9)
  c.save()
  c.rotate(0.18 + 0.03 * beat)
  c.translate(0, -0.06)
  c.fillStyle = k.deep
  for (const j of [-1, 1]) {
    c.beginPath()
    c.moveTo(j * 0.13, -0.17)
    c.bezierCurveTo(j * 0.24, -0.25 - beat * 0.1, j * 0.38, -0.24 - beat * 0.15, j * 0.4, -0.12 - beat * 0.13)
    c.bezierCurveTo(j * 0.33, -0.08 - beat * 0.05, j * 0.22, -0.07, j * 0.14, -0.07)
    c.fill()
  }
  // the web between the arms
  const spread = 0.3 + 0.05 * beat
  c.fillStyle = k.body
  c.beginPath()
  c.moveTo(-0.14, -0.02)
  c.bezierCurveTo(-0.2, 0.08, -spread, 0.16, -spread - 0.05, 0.3)
  const tips = 7
  for (let i = 1; i <= tips; i++) {
    const x = -spread - 0.05 + ((spread + 0.05) * 2 * i) / tips
    const y = 0.3 + 0.06 * sin((Math.PI * i) / tips)
    c.quadraticCurveTo(x - (spread + 0.05) / tips, y - 0.1 + 0.015 * beat, x, y)
  }
  c.bezierCurveTo(spread, 0.16, 0.2, 0.08, 0.14, -0.02)
  c.fill()
  c.strokeStyle = k.deep
  c.lineWidth = 0.012
  c.beginPath()
  for (let i = 0; i <= tips; i++) {
    const u = (i / tips) * 2 - 1
    c.moveTo(u * 0.1, 0.02)
    c.quadraticCurveTo(u * (spread - 0.06), 0.14, u * (spread + 0.04), 0.3 + 0.05 * cos((u * Math.PI) / 2))
  }
  c.stroke()
  c.fillStyle = k.body
  c.beginPath()
  c.moveTo(-0.16, 0.04)
  c.bezierCurveTo(-0.2, -0.14, -0.15, -0.33, 0, -0.33)
  c.bezierCurveTo(0.15, -0.33, 0.2, -0.14, 0.16, 0.04)
  c.quadraticCurveTo(0, 0.12, -0.16, 0.04)
  c.fill()
  c.fillStyle = k.deep
  c.beginPath()
  c.ellipse(0.105, -0.055, 0.019, 0.026, 0.1, 0, TAU)
  c.fill()
  c.restore()
}

// a sea cucumber that swims
export function cucumber(c, k, t) {
  const p = backbone(22, (s) => [0.44 - s * 0.88, 0.05 * sin(TAU * 0.6 * s - t * 0.8) * (0.4 + s * 0.6)])
  const w = profile([[0, 0.03], [0.12, 0.095], [0.5, 0.11], [0.85, 0.075], [1, 0.03]])
  c.fillStyle = k.deep
  const h = spot(p, 0.12)
  const lift = 0.1 * sin(t * 0.8)
  fin(c, h, [[0.07, 0.04], [0.09, 0.2 + lift, -0.02, 0.33 + lift], [-0.06, 0.24 + lift, -0.12, 0.29 + lift], [-0.14, 0.19 + lift, -0.2, 0.21 + lift * 0.7], [-0.2, 0.13, -0.26, 0.09]])
  const veil = []
  for (let i = 9; i < p.length; i++) veil.push([p[i].x, p[i].y + w(p[i].s) + 0.05 + 0.022 * sin(i * 1.5 - t * 1.6)])
  for (let i = p.length - 1; i > 8; i--) veil.push([p[i].x, p[i].y])
  c.beginPath()
  soft(c, veil)
  c.fill()
  c.fillStyle = k.body
  skin(c, p, w)
  c.strokeStyle = k.deep
  c.lineWidth = 0.013
  c.beginPath()
  for (let i = 2; i < p.length - 2; i++) {
    const q = p[i]
    const d = 0.03 * sin(i * 0.7)
    if (i === 2) c.moveTo(q.x, q.y + d)
    else c.lineTo(q.x, q.y + d)
  }
  c.stroke()
}

export function snailfish(c, k, t) {
  const p = backbone(22, swim(0.94, 0.07, 1, t * 1.2, 1.1))
  const up = profile([[0, 0.05], [0.08, 0.1], [0.25, 0.1], [0.6, 0.05], [1, 0.006]])
  const veil = profile([[0, 0.03], [0.1, 0.1], [0.3, 0.145], [0.6, 0.1], [0.9, 0.04], [1, 0.012]])
  c.fillStyle = k.deep
  skin(c, p, veil)
  c.fillStyle = k.body
  skin(c, p, up, profile([[0, 0.05], [0.08, 0.095], [0.22, 0.1], [0.4, 0.05], [1, 0.005]]))
  c.fillStyle = k.deep
  const a = 0.03 * sin(t * 1.2)
  fin(c, spot(p, 0.22), [[0.03, -0.02], [0.02, -0.14 + a, -0.1, -0.2 + a], [-0.13, -0.1, -0.09, -0.02]])
  c.fillStyle = k.dark || k.deep
  dot(c, p[1].x - 0.01, p[1].y - 0.035, 0.014)
}
