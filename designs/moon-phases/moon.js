// The moon: an invented height map of craters and dark plains, and the light that crosses it.
// It is made up from a fixed seed and is not a copy of any real surface.
//
// `survey` works out, once, everything about each point that does not depend on the light: which way
// it faces, how bright its ground is, and how high the land stands between it and the horizon on
// either side. `light` then needs only the direction of the sun, so it can run on every frame.

export const N = 360 // the disc is worked out at this many pixels across
const R = N / 2 - 1.5

function random(seed) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v)
const smooth = (a, b, v) => {
  const t = clamp((v - a) / (b - a))
  return t * t * (3 - 2 * t)
}

// smooth noise in space, so it wraps the ball without a seam
const hash = (x, y, z) => {
  let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 2147483647)
  h = Math.imul(h ^ (h >>> 13), 1274126177)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295
}
function noise(x, y, z) {
  const ix = Math.floor(x)
  const iy = Math.floor(y)
  const iz = Math.floor(z)
  const f = (t) => t * t * (3 - 2 * t)
  const u = f(x - ix)
  const v = f(y - iy)
  const w = f(z - iz)
  const mix = (a, b, t) => a + (b - a) * t
  const layer = (k) =>
    mix(
      mix(hash(ix, iy, iz + k), hash(ix + 1, iy, iz + k), u),
      mix(hash(ix, iy + 1, iz + k), hash(ix + 1, iy + 1, iz + k), u),
      v
    )
  return mix(layer(0), layer(1), w)
}
const cloud = (x, y, z) => noise(x, y, z) * 0.55 + noise(x * 2.1, y * 2.1, z * 2.1) * 0.29 + noise(x * 4.3, y * 4.3, z * 4.3) * 0.16

// dark plains: where on the disc, and how wide
const PLAINS = [
  [-0.2, 0.42, 0.36],
  [0.2, 0.52, 0.24],
  [0.38, -0.34, 0.24],
  [0.6, -0.12, 0.14],
  [-0.6, 0.06, 0.17],
  [-0.08, -0.7, 0.12],
]
// two young craters with pale streaks thrown out around them
const YOUNG = [
  [-0.34, -0.3, 0.06, 0.62],
  [0.56, 0.4, 0.042, 0.4],
]

const onBall = (x, y) => [x, y, Math.sqrt(Math.max(0, 1 - x * x - y * y))]

// Yields now and then, so the page can answer a touch while the ground is being made.
export async function survey(pause, stopped) {
  const rnd = random(1880)
  const size = N * N
  const height = new Float32Array(size)
  const ground = new Float32Array(size)
  const edge = new Float32Array(size) // how much of a crater rim a point is
  const plain = new Float32Array(size)
  const at = (px) => (px + 0.5 - N / 2) / R
  const list = []

  for (let j = 0; j < N; j++) {
    for (let i = 0; i < N; i++) {
      let x = at(i)
      let y = at(j)
      const r = Math.hypot(x, y)
      if (r > 1 + 1 / R) continue
      const k = j * N + i
      list.push(k)
      if (r > 0.9985) {
        x *= 0.9985 / r
        y *= 0.9985 / r
      }
      const z = Math.sqrt(1 - x * x - y * y)
      const rough = cloud(x * 3.2 + 7, y * 3.2 + 3, z * 3.2 + 5)
      const fine = cloud(x * 13 + 1, y * 13 + 9, z * 13 + 4) - 0.5
      let m = 0
      for (const [a, b, w] of PLAINS) {
        const [cx, cy, cz] = onBall(a, b)
        const d = Math.hypot(x - cx, y - cy, z - cz)
        m = Math.max(m, smooth(-0.025, 0.035, w - d + (rough - 0.5) * 0.5 + fine * 0.13))
      }
      plain[k] = m
      height[k] = (1 - m) * (fine * 0.02 + (rough - 0.5) * 0.02) + m * (fine * 0.004 - 0.006)
      ground[k] = 0.93 + (rough - 0.5) * 0.18 + fine * 0.16 - m * (0.36 - (rough - 0.5) * 0.5 - fine * 0.14)
      for (const [a, b, w, reach] of YOUNG) {
        const [cx, cy, cz] = onBall(a, b)
        const d = Math.hypot(x - cx, y - cy, z - cz)
        if (d > reach * 1.6) continue
        const turn = Math.atan2(y - cy, x - cx)
        const ray = Math.pow(noise(Math.cos(turn) * 4.5 + 20, Math.sin(turn) * 4.5 + 20, w * 90), 3) * 2.2
        ground[k] += Math.exp(-d / (reach * 0.42)) * ray * 0.4 + Math.exp(-((d / (w * 1.9)) ** 2)) * 0.12
      }
    }
    if (j % 60 === 59) {
      await pause()
      if (stopped()) return null
    }
  }

  // craters, largest first, many more small than large
  const craters = YOUNG.map(([x, y, w]) => ({ c: onBall(x, y), w }))
  while (craters.length < 430) {
    const z = rnd()
    const turn = rnd() * Math.PI * 2
    const q = Math.sqrt(1 - z * z)
    const w = Math.min(0.15, 0.0155 * Math.pow(1 - rnd(), -0.56))
    const c = [q * Math.cos(turn), q * Math.sin(turn), z]
    const k = Math.round(c[1] * R + N / 2) * N + Math.round(c[0] * R + N / 2)
    if (rnd() < (plain[k] || 0) * (w > 0.05 ? 0.96 : 0.7)) continue
    craters.push({ c, w })
  }
  craters.sort((a, b) => b.w - a.w)
  for (const { c, w } of craters) {
    const reach = w * 1.9
    const deep = Math.min(0.32 * w, 0.013 + 0.1 * w)
    const i0 = Math.max(0, Math.floor((c[0] - reach) * R + N / 2))
    const i1 = Math.min(N - 1, Math.ceil((c[0] + reach) * R + N / 2))
    const j0 = Math.max(0, Math.floor((c[1] - reach) * R + N / 2))
    const j1 = Math.min(N - 1, Math.ceil((c[1] + reach) * R + N / 2))
    for (let j = j0; j <= j1; j++) {
      for (let i = i0; i <= i1; i++) {
        const x = at(i)
        const y = at(j)
        const rr = x * x + y * y
        if (rr >= 0.997) continue
        const z = Math.sqrt(1 - rr)
        const t = Math.hypot(x - c[0], y - c[1], z - c[2]) / w
        if (t > 1.9) continue
        const k = j * N + i
        const wall = Math.exp(-(((t - 1) / (t < 1 ? 0.15 : 0.32)) ** 2))
        let h = wall * 0.42 * deep
        if (t < 1) {
          h -= deep * Math.min(1, (1 - t * t) * 1.7)
          if (w > 0.075) h += deep * 0.55 * Math.exp(-((t / 0.15) ** 2))
          // a new crater wipes out what was there
          height[k] *= 0.45 + 0.55 * t
        }
        height[k] += h
        edge[k] = Math.max(edge[k] * (t < 1 ? t : 1), Math.exp(-(((t - 0.97) / 0.13) ** 2)) * smooth(0.012, 0.05, w))
      }
    }
  }
  await pause()
  if (stopped()) return null

  const n = list.length
  const out = {
    n,
    where: Uint32Array.from(list),
    nx: new Float32Array(n),
    nz: new Float32Array(n),
    mx: new Float32Array(n),
    mz: new Float32Array(n),
    ground: new Float32Array(n),
    edge: new Float32Array(n),
    east: new Float32Array(n),
    west: new Float32Array(n),
    night: new Float32Array(n),
    limb: new Float32Array(n),
    cover: new Uint8ClampedArray(n),
  }
  const steps = []
  for (let a = 0.0075; a < 0.26; a = a * 1.17 + 0.0012) steps.push([Math.cos(a), Math.sin(a)])

  const point = (i, j, fx, fy) => {
    // a point of the real ground, or of the smooth ball where the disc ends
    let x = at(i)
    let y = at(j)
    const rr = x * x + y * y
    if (rr >= 0.997) return null
    const s = 1 + height[j * N + i]
    return [x * s, y * s, Math.sqrt(1 - rr) * s, fx, fy]
  }

  for (let q = 0; q < n; q++) {
    const k = list[q]
    const i = k % N
    const j = (k - i) / N
    let x = at(i)
    let y = at(j)
    const r = Math.hypot(x, y)
    out.cover[q] = clamp((1 - r) * R + 0.5) * 255
    if (r > 0.9985) {
      x *= 0.9985 / r
      y *= 0.9985 / r
    }
    const z = Math.sqrt(1 - x * x - y * y)
    out.nx[q] = x
    out.nz[q] = z
    out.ground[q] = clamp(ground[k], 0.3, 1.12)
    out.edge[q] = edge[k]
    out.limb[q] = Math.pow(1 - z, 5)

    // which way the ground faces
    let fx = x
    let fy = y
    let fz = z
    const a = point(i - 1, j)
    const b = point(i + 1, j)
    const c = point(i, j - 1)
    const d = point(i, j + 1)
    if (a && b && c && d) {
      const ux = b[0] - a[0]
      const uy = b[1] - a[1]
      const uz = b[2] - a[2]
      const vx = d[0] - c[0]
      const vy = d[1] - c[1]
      const vz = d[2] - c[2]
      const gx = uy * vz - uz * vy
      const gy = uz * vx - ux * vz
      const gz = ux * vy - uy * vx
      const l = Math.hypot(gx, gy, gz) || 1
      const trust = smooth(0.05, 0.3, z)
      fx = x + (gx / l - x) * trust
      fy = y + (gy / l - y) * trust
      fz = z + (gz / l - z) * trust
    }
    out.mx[q] = fx
    out.mz[q] = fz
    // the unlit side still shows its ground, faintly
    out.night[q] = 0.62 + 0.3 * out.ground[q] + (fx * -0.35 + fy * -0.45 + fz * 0.82 - (x * -0.35 + y * -0.45 + z * 0.82)) * 0.5

    // how high the land stands towards the sun, on either side
    const h0 = 1 + height[k]
    const len = Math.hypot(x, z) || 1
    for (const side of [1, -1]) {
      const dx = (side * z) / len
      const dz = (-side * x) / len
      let top = -0.05
      for (const [cos, sin] of steps) {
        const px = x * cos + dx * sin
        const py = y * cos
        const pz = z * cos + dz * sin
        if (pz <= 0.02) break
        const h = 1 + height[((py * R + N / 2) | 0) * N + ((px * R + N / 2) | 0)]
        const ex = px * h - x * h0
        const ey = py * h - y * h0
        const ez = pz * h - z * h0
        const up = (ex * x + ey * y + ez * z) / Math.sqrt(ex * ex + ey * ey + ez * ez)
        if (up > top) top = up
      }
      if (side > 0) out.east[q] = top
      else out.west[q] = top
    }
    if (q % 9000 === 8999) {
      await pause()
      if (stopped()) return null
    }
  }
  return out
}

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
export const inks = (c) => ({ lit: rgb(c.lit), shadow: rgb(c.shadow), quiet: rgb(c.quiet) })

// Lights the disc. `turn` runs from 0 (new) through half a circle (full) and round to new again.
// `side` is 1 when the growing moon is lit from the right, -1 from the left.
// `glint` is how strongly crater rims flash up as the edge of the light passes them.
export function light(map, image, ink, turn, side, glint) {
  const px = image.data
  const lx = Math.sin(turn) * side
  const lz = -Math.cos(turn)
  // close to full the sun stands behind the visitor, and every shadow hides behind what casts it
  const bare = smooth(0.8, 0.99, lz)
  const { n, where, nx, nz, mx, mz, ground, edge, east, west, night, limb, cover } = map
  const [lr, lg, lb] = ink.lit
  const [sr, sg, sb] = ink.shadow
  const [qr, qg, qb] = ink.quiet
  for (let q = 0; q < n; q++) {
    const k = where[q] * 4
    const dark = night[q]
    const rim = limb[q] * 0.42
    let r = sr * dark + (qr - sr) * rim
    let g = sg * dark + (qg - sg) * rim
    let b = sb * dark + (qb - sb) * rim
    const up = nx[q] * lx + nz[q] * lz // height of the sun over this point's horizon
    if (up > -0.13) {
      // the sun stands to one side or the other of this point, not of the whole disc
      const right = smooth(-0.08, 0.08, lx * nz[q] - lz * nx[q])
      const land = (west[q] + (east[q] - west[q]) * right) * (1 - bare) - 0.05 * bare
      let v = (up - land + 0.012) / 0.034
      if (v > 0) {
        if (v > 1) v = 1
        const mu = mx[q] * lx + mz[q] * lz
        if (mu > 0) {
          // the moon has no soft edge at full: mostly flat, with a little roundness kept
          const flat = (2 * mu) / (mu + nz[q] + 0.03)
          let i = v * ground[q] * (0.62 * (flat > 1.25 ? 1.25 : flat) + 0.38 * Math.sqrt(mu))
          i = i > 1 ? 1 : i
          i = i * (1.5 - 0.5 * i)
          r += (lr - r) * i
          g += (lg - g) * i
          b += (lb - b) * i
          const spark = edge[q] * v * glint * Math.exp(-up * up * 46) * (mu * 5 > 1 ? 1 : mu * 5)
          if (spark > 0.004) {
            r += (255 - r) * spark
            g += (246 - g) * spark
            b += (218 - b) * spark
          }
        }
      }
    }
    px[k] = r
    px[k + 1] = g
    px[k + 2] = b
    px[k + 3] = cover[q]
  }
}

// The moonlight on the sky. A plain gradient this faint shows as rings, so this one is painted with grain.
export function moonlight(canvas) {
  const size = 900
  canvas.width = canvas.height = size
  const ctx = canvas.getContext('2d')
  const image = ctx.createImageData(size, size)
  const rnd = random(5)
  const mid = size / 2
  for (let j = 0; j < size; j++) {
    for (let i = 0; i < size; i++) {
      const d = Math.hypot(i + 0.5 - mid, j + 0.5 - mid) / mid
      if (d >= 1) continue
      const out = 1 - d
      const a = 0.27 * Math.exp(-((d / 0.11) ** 2)) + 0.06 * Math.exp(-d / 0.46) * out * out * (3 - 2 * out)
      const k = (j * size + i) * 4
      image.data[k] = 164
      image.data[k + 1] = 180
      image.data[k + 2] = 222
      image.data[k + 3] = a * 255 + (rnd() + rnd() - 1) * 2.6 * Math.min(1, out * 6)
    }
  }
  ctx.putImageData(image, 0, 0)
}

// The same moon as one flat shape, for the page before the canvas is ready or where there is none.
// A disc of radius 50 around 0,0.
export function litShape(phase) {
  const turn = (phase / 8) * Math.PI * 2
  const rx = Math.abs(Math.cos(turn)) * 50
  const bulge = Math.cos(turn) > 0 ? 0 : 1
  return `M0 -50A50 50 0 0 1 0 50A${rx.toFixed(2)} 50 0 0 ${bulge} 0 -50Z`
}

// A sparse field of single pixels, the same on every visit.
export function stars() {
  const rnd = random(77)
  return Array.from({ length: 100 }, () => {
    const x = (rnd() * 100).toFixed(2)
    const y = (rnd() * 100).toFixed(2)
    const a = (0.25 + 0.65 * rnd() ** 2).toFixed(2)
    return `${x}vw ${y}vh rgba(217,220,230,${a})`
  }).join(',')
}
