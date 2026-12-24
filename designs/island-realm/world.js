// Puts the island together for one plan: the land, what grows on it, and what the
// résumé has put there. No renderer here: the live scene and the generator of the
// still pictures both call buildWorld().
import { CatmullRomCurve3, Color, DoubleSide, Group, Mesh, MeshBasicMaterial, Vector3 } from 'three'
import { DRAW } from './buildings.js'
import { PROP } from './hobbies.js'
import { AMBER, DARK_WOOD, INK, Kit, mesh, paint, random, trunk } from './kit.js'
import * as L from './landmarks.js'
import { PATH, PLOTS, framing, stallSpots } from './places.js'
import { CLEAR, height, noise, smooth } from './terrain.js'

export const path = new CatmullRomCurve3(PATH.map(([x, z]) => new Vector3(x, 0, z)), false, 'centripetal')
export const ground = (x, z) => Math.max(height(x, z), 0.1)
export const stops = (places) => places.map((p) => p.at / (PATH.length - 1))

/* ---------- land ---------- */

function terrain(samples) {
  const N = 96
  const SIZE = 60
  const rand = random(7)
  const P = []
  for (let j = 0; j <= N; j++)
    for (let i = 0; i <= N; i++) {
      const x = ((i + (rand() - 0.5) * 0.7) / N - 0.5) * SIZE
      const z = ((j + (rand() - 0.5) * 0.7) / N - 0.5) * SIZE
      P.push([x, height(x, z), z])
    }
  const kit = new Kit(3, 0.045)
  const col = new Color()
  const tmp = new Color()
  const face = (a, b, c) => {
    const top = Math.max(a[1], b[1], c[1])
    if (top < -1.4) return
    const x = (a[0] + b[0] + c[0]) / 3
    const y = (a[1] + b[1] + c[1]) / 3
    const z = (a[2] + b[2] + c[2]) / 3
    const slope = Math.max(a[1], b[1], c[1]) - Math.min(a[1], b[1], c[1])
    const north = smooth(6, -10, z)
    // warm meadow in the south, cooler moss towards the hills
    col.set('#a9b04f').lerp(tmp.set('#6d8f63'), north)
    col.lerp(tmp.set('#c9bd62'), smooth(0.45, 0.85, noise(x * 0.35 + 20, z * 0.35)) * 0.55 * (1 - north))
    if (y > 4) col.lerp(tmp.set('#7e8a72'), smooth(4, 6, y) * 0.6)
    if (slope > 0.62) col.lerp(tmp.set('#8d8781'), smooth(0.62, 0.9, slope))
    if (y > 6.4) col.lerp(tmp.set('#cbc5b8'), smooth(6.4, 7.8, y + noise(x, z)) * 0.8)
    if (y < 0.85) col.lerp(tmp.set('#ecd6a4'), smooth(0.95, 0.6, y))
    let d = 9
    for (const s of samples) d = Math.min(d, (s.x - x) ** 2 + (s.z - z) ** 2)
    if (d < 0.75 && y > 0.3) col.lerp(tmp.set('#dcc08c'), 0.85)
    kit.face([a, b, c], col)
  }
  for (let j = 0; j < N; j++)
    for (let i = 0; i < N; i++) {
      const a = P[j * (N + 1) + i]
      const b = P[j * (N + 1) + i + 1]
      const c = P[(j + 1) * (N + 1) + i + 1]
      const d = P[(j + 1) * (N + 1) + i]
      if ((i + j) % 2) {
        face(a, d, b)
        face(b, d, c)
      } else {
        face(a, d, c)
        face(a, c, b)
      }
    }
  return kit
}

function pine(kit, x, z, h, rand) {
  const y = height(x, z) - 0.12
  kit.bend = [0.4, 0.012]
  kit.group(x, y, z, rand() * 3, () => {
    kit.cyl(0.07, 0.1, h * 0.3, DARK_WOOD, 0, 0, 0, 5)
    const tone = ['#33604c', '#3d6e53', '#2c5546'][Math.floor(rand() * 3)]
    for (let i = 0; i < 4; i++) {
      const t = i / 4
      kit.cone(h * 0.27 * (1 - t * 0.72), h * 0.38, tone, 0, h * (0.16 + t * 0.64), 0, 7, i)
    }
  })
  kit.bend = null
}

function bush(kit, x, z, s, rand, color = '#7f9a45') {
  kit.ball(s, color, x, height(x, z) + s * 0.4, z, 0, 1, 0.8, 1)
  kit.ball(s * 0.7, color, x + s * 0.8, height(x, z) + s * 0.25, z + (rand() - 0.5) * s, 0, 1, 0.8, 1)
}

function rock(kit, x, z, s, color = '#8d8781', y) {
  kit.ball(s, color, x, (y ?? height(x, z)) + s * 0.15, z, 0, 1, 0.75, 1.1)
}

// a round tree for the southern half
function tree(kit, x, z, h, rand) {
  const y = height(x, z) - 0.15
  const r = h * 0.3
  kit.bend = [0.8, 0.009]
  kit.group(x, y, z, rand() * 6, () => {
    kit.geo(trunk(0.09, 0.17, h * 0.55), '#7d5a40', 0, h * 0.27, 0)
    const tones = ['#5f8f3f', '#6f9c45', '#7dab4c', '#568539']
    const t = Math.floor(rand() * 4)
    kit.ball(r, tones[t], 0, h * 0.66, 0, 1, 1, 0.86, 1)
    kit.ball(r * 0.72, tones[(t + 1) % 4], r * 0.62, h * 0.54, r * 0.2, 1, 1, 0.8, 1)
    kit.ball(r * 0.66, tones[(t + 2) % 4], -r * 0.55, h * 0.56, r * 0.3, 1, 1, 0.8, 1)
    kit.ball(r * 0.6, tones[(t + 3) % 4], r * 0.1, h * 0.88, -r * 0.1, 1, 1, 0.8, 1)
  })
  kit.bend = null
}

// `world` is the plan's list of what stands where; `places` says where the camera goes.
export function buildWorld({ world, places }) {
  const { accent, lamp } = world
  const root = new Group()
  const rand = random(11)
  const samples = path.getSpacedPoints(420)
  const land = mesh(terrain(samples), paint(), 'land')
  root.add(land)

  // the sites in use; the others stay meadow
  const plotAt = PLOTS.map((p) => p.stand)
  const used = { cottage: world.cottage, desk: world.books > 0, clearing: Boolean(world.hobby), market: world.stalls > 0, lookout: world.stalls > 0, workshop: world.workshop, plot: true, lighthouse: true, gate: true, pond: true }
  const clear = CLEAR.filter(([id]) => used[id]).map((c) => c.slice(1))

  // nothing tall between a camera and what it looks at, on wide and narrow screens
  const views = places.slice(1).flatMap((p) => [1.6, 0.5].map((aspect) => {
    const { dist, az, el } = framing(p, aspect)
    const a = (az * Math.PI) / 180
    const flat = dist * Math.cos((el * Math.PI) / 180)
    const [x, , z] = p.target
    return { x, z, dx: Math.sin(a), dz: Math.cos(a), flat, r: p.r, el, wide: 0.29 * aspect, top: p.target[1] + dist * Math.sin((el * Math.PI) / 180) }
  }))
  const inView = (x, z, tall) => views.some((v) => {
    const px = x - v.x
    const pz = z - v.z
    const along = px * v.dx + pz * v.dz
    // and nothing big right beside or in front of the lens
    const d = v.flat - along
    if (tall > 1 && d > -2 && d < 8 && Math.abs(px * v.dz - pz * v.dx) < 1.8 + Math.max(0, d) * v.wide && height(x, z) + tall > v.top - 1 - Math.max(0, d) * 0.6) return true
    if (along < 0.4 || along > v.flat + 1) return false
    const beside = Math.abs(px * v.dz - pz * v.dx)
    const left = 1 - along / v.flat
    return beside < v.r * left * (tall > 2 ? 1.7 : 0.9) + 0.7 && height(x, z) + tall > 2.4 + along * Math.tan((v.el * Math.PI) / 180) - v.r * left * 0.75
  })

  // stepping stones and path lamps
  const stones = new Kit(5, 0.07)
  const glow = new Kit(6, 0)
  const lit = glow.geo
  glow.geo = (g, color, ...rest) => lit.call(glow, g, color === AMBER ? lamp : color, ...rest)
  const halos = []
  for (let i = 0; i < samples.length; i += 5) {
    const p = samples[i]
    const y = height(p.x, p.z)
    if (y < 0.4) continue
    stones.cyl(0.24 + rand() * 0.1, 0.3, 0.16, ['#d8cbb0', '#c7b899', '#e2d7bf'][i % 3], p.x + (rand() - 0.5) * 0.5, y - 0.06, p.z + (rand() - 0.5) * 0.5, 6, 0, rand() * 3)
  }
  for (let i = 14; i < samples.length - 6; i += 24) {
    const p = samples[i]
    const n = samples[i + 1]
    const s = i % 48 === 14 ? 1 : -1
    const l = Math.hypot(n.x - p.x, n.z - p.z)
    const x = p.x + ((n.z - p.z) / l) * s * 0.95
    const z = p.z - ((n.x - p.x) / l) * s * 0.95
    const y = height(x, z)
    if (y < 0.5 || inView(x, z, 1.3) || clear.some(([a, b, r]) => Math.hypot(x - a, z - b) < r * 0.8)) continue
    stones.box(0.09, 1.15, 0.09, DARK_WOOD, x, y - 0.1, z)
    stones.box(0.28, 0.05, 0.28, INK, x, y + 1.32, z)
    glow.box(0.17, 0.24, 0.17, AMBER, x, y + 1.07, z)
    halos.push([x, y + 1.18, z, 1])
  }
  root.add(mesh(stones, paint(), 'stones'))

  // plants
  const free = (x, z, r) => {
    for (const s of samples) if ((s.x - x) ** 2 + (s.z - z) ** 2 < r * r) return false
    for (const [px, pz, pr] of clear) if ((x - px) ** 2 + (z - pz) ** 2 < pr * pr) return false
    return true
  }
  const plants = new Kit(8, 0.07)
  const trunks = []
  const apart = (x, z, r) => trunks.every(([a, b]) => (a - x) ** 2 + (b - z) ** 2 > r * r)
  for (let i = 0; i < 900 && trunks.length < 26; i++) {
    const x = (rand() - 0.5) * 42
    const z = -1 + rand() * 22
    const h = 2.6 + rand() * 1.7
    if (height(x, z) < 1.1 || !free(x, z, 1.7) || !apart(x, z, 2.3) || inView(x, z, h)) continue
    tree(plants, x, z, h, rand)
    trunks.push([x, z])
  }
  for (let i = 0, n = 0; i < 900 && n < 60; i++) {
    const x = (rand() - 0.5) * 44
    const z = -21 + rand() * 21
    const y = height(x, z)
    const h = 1.7 + rand() * 1.6
    if (y < 1.05 || y > 6.6 || !free(x, z, 1.5) || !apart(x, z, 1.1) || inView(x, z, h) || (z > -3 && rand() > 0.35)) continue
    pine(plants, x, z, h, rand)
    trunks.push([x, z])
    n++
  }
  for (let i = 0, m = 0; i < 400 && m < 34; i++) {
    const x = (rand() - 0.5) * 42
    const z = rand() * 22 - 3
    if (height(x, z) < 1 || !free(x, z, 1.3) || inView(x, z, 0.7)) continue
    bush(plants, x, z, 0.25 + rand() * 0.28, rand, ['#7f9a45', '#93a548', '#6d8f45'][m % 3])
    m++
  }
  // wild flowers where a plot, or the clearing, has nothing on it
  const empty = [...plotAt.filter((_, i) => !world.plots[i] && i !== 3).map(([x, , z]) => [x, z, 2.6]), ...(world.hobby ? [] : [[2.7, -7.7, 2.2]]), ...(world.stalls ? [] : [[3.4, 0.8, 4.2]])]
  for (const [cx, cz, r] of empty)
    for (let i = 0; i < r * 16; i++) {
      const a = rand() * 6.3
      const d = Math.sqrt(rand()) * r
      const x = cx + Math.cos(a) * d
      const z = cz + Math.sin(a) * d
      const y = height(x, z)
      if (y < 1) continue
      plants.beam([x, y - 0.03, z], [x, y + 0.24, z], 0.03, '#6c9147')
      plants.ball(0.075 + rand() * 0.04, ['#fffaf0', '#f0b43c', '#e0785f', '#fffaf0', '#a58cc4'][i % 5], x, y + 0.28, z, 0)
    }
  // lily pads and reeds for the pond
  for (let i = 0; i < 7; i++) plants.cyl(0.26, 0.26, 0.04, i % 3 ? '#6e9c55' : '#83ad5c', 3 + Math.cos(i * 2.4) * 0.95, 0.02, 17.2 + Math.sin(i * 2.4) * 0.8, 7)
  for (let i = 0; i < 9; i++) {
    const [x, z] = [4.3 + Math.cos(i * 1.9) * 0.35, 17.6 + Math.sin(i * 1.9) * 0.5]
    plants.beam([x, -0.1, z], [x + 0.05, 0.8 + (i % 3) * 0.16, z], 0.035, '#7f9a45')
    plants.beam([x + 0.05, 0.75 + (i % 3) * 0.16, z], [x + 0.05, 1 + (i % 3) * 0.16, z], 0.08, DARK_WOOD)
  }
  // rocks along the shore
  for (let i = 0; i < 60; i++) {
    const a = rand() * Math.PI * 2
    const e = 19 + rand() * 4.6
    const x = Math.cos(a) * e
    const z = Math.sin(a) * e
    const y = height(x, z)
    if (y > 0.9 || y < -1.6 || (Math.abs(z + 4) < 5.5 && x > 10) || (Math.abs(z - 9) < 3 && x < -10)) continue
    rock(plants, x, z, 0.25 + rand() * 0.6)
  }
  for (let i = 0; i < 16; i++) {
    const a = 2.0 + i * 0.27
    rock(plants, -20.6 + Math.cos(a) * 4.6, -13 + Math.sin(a) * 4.6, 0.5 + rand() * 0.6)
  }
  const plantMesh = mesh(plants, paint({ side: DoubleSide }), 'plants')
  root.add(plantMesh)

  // landmarks, one mesh each so that pointing at one can light it
  const marks = {}
  let seed = 100
  glow.middles = []
  const add = (id, fn, side) => {
    const k = new Kit(++seed)
    glow.at = k.at // lit parts follow the same nested positions
    fn(k)
    marks[id] = [mesh(k, paint(side && { side }), id)]
    root.add(marks[id][0])
  }
  const info = { ...world, rand }
  if (world.cottage) add('cottage', (k) => L.cottage(k, glow, info))
  if (world.books) add('desk', (k) => L.desk(k, glow, info))
  if (world.workshop) add('workshop', (k) => L.workshop(k, glow, info))
  add('harbour', (k) => L.harbour(k, glow, info))
  add('lighthouse', (k) => L.lighthouse(k, glow, info))
  add('gate', (k) => L.gate(k, glow, info))
  world.plots.forEach((kind, i) => {
    if (!kind) return
    const [x, y, z, turn] = plotAt[i]
    add(`plot${i}`, (k) => k.group(x, y, z, turn, () => DRAW[kind](k, glow)), kind === 'ship' ? DoubleSide : undefined)
  })
  if (world.hobby) add('clearing', (k) => k.group(2.7, 1.9, -7.8, -0.25, () => PROP[world.hobby](k, glow)))
  if (world.stalls) {
    add('lookout', (k) => L.lookout(k, glow, info))
    add('square', (k) => L.square(k, glow, info))
    stallSpots(world.stalls).forEach((spot, i) => add(`stall${i}`, (k) => L.stall(k, glow, i, spot)))
  }

  let yard = null
  if (world.workshop) {
    yard = L.boatyard()
    root.add(yard.group)
    marks.workshop.push(yard.skin)
  }
  const crane = L.crane()
  root.add(crane.group)
  crane.group.traverse((o) => o.isMesh && marks.harbour.push(o))
  const cutter = L.cutter()
  cutter.position.set(23.6, -0.42, -1.1)
  cutter.rotation.y = 0.06
  root.add(cutter)
  marks.harbour.push(cutter)

  const boat = L.rowboat()
  boat.position.set(-10.5, -0.12, 21)
  boat.rotation.y = 0.5
  root.add(boat)
  const sails = [[accent, 34, 12, 0.4], ['#dd9f3d', -34, 20, 2.4], ['#2f7f83', 20, -36, 1.2]].map(([c, x, z, r]) => {
    const s = L.sailboat(c)
    s.position.set(x, -0.15, z)
    s.rotation.y = r
    s.scale.setScalar(1.25)
    root.add(s)
    return s
  })

  // every lit piece gets a soft halo after dark, but neighbours share one
  const lantern = [-20.8, 11.1, -13]
  for (const [x, y, z] of glow.middles) if (halos.every((h) => (h[0] - x) ** 2 + (h[1] - y) ** 2 + (h[2] - z) ** 2 > 0.6)) halos.push([x, y, z, 1.35])
  halos.push([...lantern, 6])

  const glowMaterial = new MeshBasicMaterial({ vertexColors: true })
  const lights = new Mesh(glow.build(), glowMaterial)
  lights.name = 'glow'
  root.add(lights)
  const boatLights = new Mesh(cutter.userData.glow.build(), glowMaterial)
  boatLights.name = 'glow'
  cutter.add(boatLights)

  const walker = L.walker(accent, lamp)
  root.add(walker.group)

  return { root, land, plantMesh, marks, yard, crane, cutter, boat, sails, lights, glowMaterial, walker, halos, clear, lighthouse: lantern }
}

// Pose the boatyard for a build progress between 0 (a drawing) and 1 (checked).
export function poseYard(yard, t) {
  yard.ribs.forEach((r, i) => {
    const up = smooth(0.26 + i * 0.022, 0.36 + i * 0.022, t)
    r.scale.y = Math.max(0.001, up)
    r.visible = up > 0.001
  })
  const n = yard.skin.geometry.attributes.position.count
  const cover = smooth(0.48, 0.72, t)
  yard.skin.geometry.setDrawRange(0, Math.floor((n * cover) / 3) * 3)
  yard.skin.visible = cover > 0
  const look = smooth(0.72, 1, t)
  yard.inspect.visible = t > 0.7
  yard.inspect.position.x = -yard.L * 0.42 + look * yard.L * 0.84
}

export const dispose = (root) =>
  root.traverse((o) => {
    o.geometry?.dispose()
    if (o.material) [].concat(o.material).forEach((m) => m.dispose())
  })
