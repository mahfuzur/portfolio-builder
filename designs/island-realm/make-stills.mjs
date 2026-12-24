// Draws the still pictures used when there is no 3D, no script, or when motion is
// reduced, and the coastline for the small map, from the same shapes as the live scene.
// Only needed after changing a shape:
//   node designs/island-realm/make-stills.mjs            all of them
//   node designs/island-realm/make-stills.mjs gate cafe  only names with these words
import { mkdirSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp' // comes with next
import { Color, PerspectiveCamera, Vector3 } from 'three'
import { TIMES } from './env.js'
import { BUILDINGS, HOBBIES } from './match.js'
import { FOV, framing } from './places.js'
import { COLORS, makePlan } from './plan.js'
import { height, noise, smooth } from './terrain.js'
import { buildWorld, ground, path, poseYard, stops } from './world.js'

const out = fileURLToPath(new URL('./stills/', import.meta.url))
mkdirSync(out, { recursive: true })
const only = process.argv.slice(2)
const RAD = Math.PI / 180
const FINE = 2 // samples per pixel, each way
const mix = (a, b, t) => a + (b - a) * t
const lin = (h) => { const c = new Color(h); return [c.r, c.g, c.b] }
const dir = (az, el) => new Vector3(Math.cos(el * RAD) * Math.sin(az * RAD), Math.sin(el * RAD), Math.cos(el * RAD) * Math.cos(az * RAD))
const toSrgb = (c) => 255 * (c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055)

// the tone curve the live scene uses
function tone(c) {
  const x = Math.min(c[0], c[1], c[2])
  const off = x < 0.08 ? x - 6.25 * x * x : 0.04
  let r = c.map((v) => v * 1.02 - off)
  const peak = Math.max(...r)
  if (peak < 0.76) return r
  const d = 0.24
  const next = 1 - (d * d) / (peak + d - 0.76)
  r = r.map((v) => (v * next) / peak)
  const g = 1 - 1 / (0.15 * (peak - next) + 1)
  return r.map((v) => mix(v, next, g))
}

function triangles(world, az, u) {
  const p = path.getPoint(u)
  world.walker.group.position.set(p.x, ground(p.x, p.z) + 0.05, p.z)
  world.walker.group.rotation.y = az * RAD
  world.root.updateMatrixWorld(true)
  const list = []
  world.root.traverseVisible((o) => {
    if (!o.isMesh) return
    const { position: pos, color: col } = o.geometry.attributes
    const end = Math.min(pos.count, o.geometry.drawRange.count)
    for (let i = 0; i < end; i += 3) {
      const v = [0, 1, 2].map((k) => new Vector3().fromBufferAttribute(pos, i + k).applyMatrix4(o.matrixWorld))
      if (v.every((q) => q.y < -0.3)) continue
      const n = v[1].clone().sub(v[0]).cross(v[2].clone().sub(v[0]))
      if (n.lengthSq() < 1e-10) continue
      list.push({ v, n: n.normalize(), c: [col.getX(i), col.getY(i), col.getZ(i)], lamp: o.material.isMeshBasicMaterial, two: o.material.side === 2 })
    }
  })
  return list
}

// calls back for every sample inside a triangle of [x, y, value] corners
function raster([a, b, c], w, h, cb) {
  const area = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])
  if (Math.abs(area) < 1e-9) return
  const x0 = Math.max(0, Math.floor(Math.min(a[0], b[0], c[0])))
  const x1 = Math.min(w - 1, Math.ceil(Math.max(a[0], b[0], c[0])))
  const y0 = Math.max(0, Math.floor(Math.min(a[1], b[1], c[1])))
  const y1 = Math.min(h - 1, Math.ceil(Math.max(a[1], b[1], c[1])))
  for (let y = y0; y <= y1; y++)
    for (let x = x0; x <= x1; x++) {
      const px = x + 0.5
      const py = y + 0.5
      const u = ((px - a[0]) * (c[1] - a[1]) - (py - a[1]) * (c[0] - a[0])) / area
      const t = ((b[0] - a[0]) * (py - a[1]) - (b[1] - a[1]) * (px - a[0])) / area
      if (u >= 0 && t >= 0 && u + t <= 1) cb(y * w + x, a[2] + u * (b[2] - a[2]) + t * (c[2] - a[2]))
    }
}

async function draw({ name, plan, kind, W = 1200, H = 900, r }) {
  if (only.length && !only.some((w) => name.includes(w))) return
  const world = buildWorld(plan)
  if (world.yard) poseYard(world.yard, 1)
  const stop = plan.places.findIndex((p) => p.kind === kind)
  const place = plan.places[stop]
  const hour = Math.min(Math.floor(place.time), TIMES.length - 2)
  const T = TIMES[Math.round(place.time)]
  const night = smooth(0.12, 0.7, mix(TIMES[hour].night, TIMES[hour + 1].night, place.time - hour))
  const v = Math.tan((FOV * RAD) / 2)
  const view = framing(place, W / H)
  const dist = r ? Math.max(r / v, r / (v * (W / H))) : view.dist
  const shift = r ? [0, 0] : view.shift
  const target = new Vector3(...place.target)
  const cam = new PerspectiveCamera(FOV, W / H, 0.5, 900)
  cam.position.copy(target).addScaledVector(dir(view.az, view.el), dist)
  cam.lookAt(target)
  cam.setViewOffset(W, H, -shift[0] * W, -shift[1] * H, W, H)
  cam.updateMatrixWorld(true)
  const w = W * FINE
  const h = H * FINE
  const eye = cam.position

  const tris = triangles(world, view.az, stops(plan.places)[stop])
  const L = dir(T.sunAz, T.sunEl)

  // what the sun can see
  const S = 3000
  const sx = new Vector3(0, 1, 0).cross(L).normalize()
  const sy = L.clone().cross(sx)
  const inSun = (p) => [(p.dot(sx) / 62 + 0.5) * S, (p.dot(sy) / 62 + 0.5) * S, -p.dot(L)]
  const sun = new Float32Array(S * S).fill(1e9)
  for (const f of tris) if (!f.lamp) raster(f.v.map(inSun), S, S, (i, z) => z < sun[i] && (sun[i] = z))
  const lit = (p) => {
    const [x, y, z] = inSun(p)
    if (x < 2 || y < 2 || x > S - 3 || y > S - 3) return 1
    let hits = 0
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) if (!(sun[Math.round(y + j * 1.5) * S + Math.round(x + i * 1.5)] < z - 0.05)) hits++
    return hits / 9
  }

  // the nearest face for every sample; 1/z runs straight across a face
  const near = new Float32Array(w * h)
  const id = new Int32Array(w * h).fill(-1)
  tris.forEach((f, k) => {
    f.facing = f.n.dot(eye.clone().sub(f.v[0])) > 0
    if (!f.facing && !f.two) return
    const s = f.v.map((p) => {
      const q = p.clone().applyMatrix4(cam.matrixWorldInverse)
      const z = -q.z
      q.applyMatrix4(cam.projectionMatrix)
      return [(q.x * 0.5 + 0.5) * w, (0.5 - q.y * 0.5) * h, 1 / z, z]
    })
    if (s.some((p) => p[3] < 0.5)) return
    raster(s, w, h, (i, z) => {
      if (z > near[i]) {
        near[i] = z
        id[i] = k
      }
    })
  })

  const [sunC, hs, hg, top, hor, deep, shallow] = [T.sun, T.hemiS, T.hemiG, T.top, T.hor, T.deep, T.shallow].map(lin)
  const lamp = new Vector3(...place.lamp)
  const fogFrom = dist * 0.85
  const forward = cam.getWorldDirection(new Vector3())
  const ray = new Vector3()
  const at = new Vector3()
  const buffer = Buffer.alloc(W * H * 3)
  const sum = new Float32Array(W * H * 3)
  const isSea = (q) => q.y < 0
  const light = (n, p, shade) => {
    const direct = Math.max(0, n.dot(L)) * T.sunI
    const seen = direct ? direct * lit(at.copy(p).addScaledVector(n, 0.05)) : 0
    const up = n.y * 0.5 + 0.5
    const d = lamp.distanceTo(p)
    const glow = (night * 26 * Math.max(0, 1 - (d / 15) ** 4) * Math.max(0.12, n.dot(at.copy(lamp).sub(p).normalize()))) / (1 + d ** 1.6)
    return shade.map((c, i) => (c * (sunC[i] * seen + mix(hg[i], hs[i], up) * T.hemiI + [1, 0.44, 0.12][i] * glow)) / Math.PI)
  }
  const UP = new Vector3(0, 1, 0)
  const spot = new Vector3()
  const corner = (x, y) => ray.set((x / w) * 2 - 1, 1 - (y / h) * 2, 0.5).applyMatrix4(cam.projectionMatrixInverse).applyMatrix4(cam.matrixWorld).sub(eye).normalize().clone()
  const [c00, c10, c01, c11] = [corner(0, 0), corner(w, 0), corner(0, h), corner(w, h)].map((c) => c.multiplyScalar(1 / c.dot(forward)))
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = y * w + x
      const fx = (x + 0.5) / w
      const fy = (y + 0.5) / h
      ray.set(0, 0, 0).addScaledVector(c00, (1 - fx) * (1 - fy)).addScaledVector(c10, fx * (1 - fy)).addScaledVector(c01, (1 - fx) * fy).addScaledVector(c11, fx * fy)
      const f = tris[id[i]]
      let z = f ? 1 / near[i] : 1e9
      if (f) spot.copy(eye).addScaledVector(ray, z)
      let c
      if ((!f || isSea(spot)) && ray.y < -0.0005) {
        z = -eye.y / ray.y
        spot.copy(eye).addScaledVector(ray, z)
        const depth = Math.abs(spot.x) < 39 && Math.abs(spot.z) < 39 ? Math.min(3, Math.max(0, -height(spot.x, spot.z))) : 3
        const wob = noise(spot.x * 1.1, spot.z * 1.1)
        const foam = smooth(0.86, 0.97, Math.sin(depth * 6.5 + wob * 4)) * smooth(1.5, 0.3, depth) * 0.55 + smooth(0.3, 0.16, depth + wob * 0.16)
        const s = smooth(0.05, 2.5, depth + wob * 0.35)
        const white = mix(1, 0.3, night)
        c = light(UP, spot, deep.map((a, k) => mix(mix(shallow[k], a, s), white, Math.min(1, foam) * 0.85)))
        const graze = (1 - Math.min(1, -ray.y / ray.length())) ** 4
        c = c.map((a, k) => mix(a, hor[k], graze * 0.55))
      } else if (f) {
        c = f.lamp ? f.c.map((a, k) => a * mix([0.42, 0.52, 0.66][k], [1.25, 1.12, 0.95][k], night)) : light(f.facing ? f.n : f.n.clone().negate(), spot, f.c)
      } else {
        const up = Math.min(1, Math.max(0, (ray.y / ray.length()) * 1.55)) ** 0.62
        c = hor.map((a, k) => mix(a, top[k], up))
        const s = Math.max(0, ray.dot(L) / ray.length())
        c = c.map((a, k) => a + sunC[k] * s ** 7 * 0.2 * T.glow)
      }
      // haze, then the soft light around every lamp
      const far = Math.min(1, Math.max(0, (z - fogFrom) / 210))
      if (z < 1e8) c = c.map((a, k) => mix(a, hor[k], far))
      const o = (Math.floor(y / FINE) * W + Math.floor(x / FINE)) * 3
      const t = tone(c)
      for (let k = 0; k < 3; k++) sum[o + k] += t[k] / FINE ** 2
    }

  if (night > 0.15) {
    const halo = (p, size, power) => {
      const q = new Vector3(...p).applyMatrix4(cam.matrixWorldInverse)
      const z = -q.z
      if (z < 1) return
      q.applyMatrix4(cam.projectionMatrix)
      const [cx, cy] = [(q.x * 0.5 + 0.5) * W, (0.5 - q.y * 0.5) * H]
      const i = Math.round(cy * FINE) * w + Math.round(cx * FINE)
      if (cx > 0 && cx < W && cy > 0 && cy < H && near[i] && 1 / near[i] < z - 0.8) return
      const R = Math.min(110, ((size * H) / (2 * v) / z) / 2)
      for (let y = Math.max(0, Math.floor(cy - R)); y < Math.min(H, cy + R); y++)
        for (let x = Math.max(0, Math.floor(cx - R)); x < Math.min(W, cx + R); x++) {
          const a = Math.max(0, 1 - Math.hypot(x - cx, y - cy) / R) ** 2.4 * power
          ;[1, 0.62, 0.26].forEach((k, j) => (sum[(y * W + x) * 3 + j] += k * a))
        }
    }
    for (const [x, y, z, size] of world.halos) halo([x, y, z], size, night * 0.85)
    if (T.night > 0.8) {
      let seed = 5
      const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
      for (let i = 0; i < 160; i++) {
        const [x, y, a] = [Math.floor(rnd() * W), Math.floor(rnd() * H * 0.7), 0.15 + rnd() * 0.4]
        if (id[y * FINE * w + x * FINE] < 0 && c00.y + (c01.y - c00.y) * (y / H) > 0.03) for (let k = 0; k < 3; k++) sum[(y * W + x) * 3 + k] += a
      }
    }
  }
  for (let i = 0; i < sum.length; i++) buffer[i] = Math.max(0, Math.min(255, Math.round(toSrgb(Math.min(1, sum[i])))))
  const file = await sharp(buffer, { raw: { width: W, height: H, channels: 3 } }).webp({ quality: 82, effort: 6 }).toBuffer()
  writeFileSync(`${out}${name}.webp`, file)
  console.log(name, (file.length / 1024).toFixed(0) + ' KB')
}

function contour(level) {
  const pts = []
  for (let i = 0; i < 150; i++) {
    const a = (i / 150) * Math.PI * 2
    let r = 36
    while (r > 6 && height(Math.cos(a) * r, Math.sin(a) * r) < level) r -= 0.08
    pts.push([Math.cos(a) * r, Math.sin(a) * r])
  }
  return pts
}

// invented fillers: only which parts exist matters here, never what they say
const text = (n) => ({ name: `Example ${n}`, position: '', startDate: '', endDate: '', url: '', summary: '', description: '', highlights: [], keywords: [] })
const many = (n) => Array.from({ length: n }, (_, i) => text(i + 1))
function plan({ jobs = 0, projects = 0, full = true, buildings = {}, hobby = 'bench' }) {
  return makePlan({
    basics: { name: 'Example', label: '', summary: '', email: '', url: '', profiles: [] },
    work: many(jobs),
    projects: many(projects),
    skills: full ? [5, 4, 3].map((n) => ({ name: 'Kind', keywords: Array(n).fill('tool') })) : [],
    education: full ? [{ institution: 'Example', studyType: '', area: '', url: '', startDate: '', endDate: '' }] : [],
    interests: full ? [{ name: 'Example', keywords: [] }] : [],
    extras: { why: full ? 'Example' : '', how: '', outside: '', next: '', sideProject: { name: full ? 'Example' : '', description: '', url: '' } },
  }, { colors: COLORS, buildings, hobby })
}

const busy = plan({ jobs: 5, projects: 8, hobby: 'tent', buildings: { 'Example 5': 'shop', 'Example 4': 'studio', 'Example 3': 'office', 'Example 2': 'greenhouse', 'Example 1': 'library' } })
const quiet = plan({ jobs: 1, full: false, buildings: { 'Example 1': 'cafe' } })
for (const [name, p] of [['top', busy], ['top-quiet', quiet]]) {
  await draw({ name, plan: p, kind: 'top', W: 1600, H: 1000 })
  await draw({ name: `${name}-tall`, plan: p, kind: 'top', W: 860, H: 1800 })
}
await draw({ name: 'cottage', plan: busy, kind: 'cottage', r: 4.4 })
await draw({ name: 'desk', plan: busy, kind: 'desk', r: 3.3 })
await draw({ name: 'lighthouse', plan: busy, kind: 'side', r: 7.6 })
await draw({ name: 'workshop', plan: busy, kind: 'skills', r: 4.1 })
await draw({ name: 'gate', plan: busy, kind: 'gate', r: 4.4 })
for (let n = 1; n <= 8; n++) await draw({ name: `market-${n}`, plan: plan({ jobs: 3, projects: n }), kind: 'projects', r: n > 4 ? 6.8 : 5.8 })
const spots = [5, 4, 3, 1] // the example job that stands on plot 1, 2, 3 and 5
for (const [i, kind] of BUILDINGS.entries()) {
  const p = plan({ jobs: 5, buildings: { [`Example ${spots[i % 4]}`]: kind } })
  p.places = p.places.filter((q) => q.kind !== 'work' || q.building === kind)
  await draw({ name: `building-${kind}`, plan: p, kind: 'work', r: 3.1 })
}
for (const hobby of HOBBIES) await draw({ name: `hobby-${hobby}`, plan: plan({ hobby }), kind: 'outside', r: 2.6 })

const f1 = (n) => +n.toFixed(1)
const ring = (l) => 'M' + contour(l).filter((_, i) => i % 2 === 0).map((p) => p.map(f1).join(' ')).join('L') + 'z'
const route = 'M' + path.getSpacedPoints(70).map((p) => `${f1(p.x)} ${f1(p.z)}`).join('L')
writeFileSync(new URL('./map-data.js', import.meta.url), `// Written by make-stills.mjs
export const COAST = '${ring(0.05)}'
export const SHALLOWS = '${ring(-1.5)}'
export const ROUTE = '${route}'
`)
