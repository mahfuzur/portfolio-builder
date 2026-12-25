// The bench in three dimensions: the models, the shelf, the card, the kit's lid and its tray.
// The page draws the words. This file says where on the screen they belong after every frame.
// Nothing is drawn unless something moved.
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'

const RAD = Math.PI / 180
const IDLE = 6 * RAD // a turn a minute
const COAST = 2 // seconds a model keeps the spin it was given
const PULL = 1.7 // how far a ball comes out, in ball units
const ROD = 0.085
export const PER_SHELF = 5

// Sizes in bench units. `px` is how many page pixels a unit of the card or lid is laid out with.
export const CARD = { w: 4.5, d: 3.3, pw: 450, ph: 268 }
export const LID = { w: 2.9, h: 3.3, pw: 226, ph: 262 }

const easeOut = (t) => 1 - (1 - t) ** 3
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2)
const clamp = (x, a, b) => Math.min(b, Math.max(a, x))

// The CSS transform that lays a w by h box over four points of the screen (clockwise from its top left).
function lay(w, h, [a, b, c, d]) {
  const [dx1, dx2, dy1, dy2] = [b.x - c.x, d.x - c.x, b.y - c.y, d.y - c.y]
  const [sx, sy] = [a.x - b.x + c.x - d.x, a.y - b.y + c.y - d.y]
  const det = dx1 * dy2 - dx2 * dy1 || 1e-9
  const g = (sx * dy2 - dx2 * sy) / det
  const k = (dx1 * sy - sx * dy1) / det
  const m = [b.x - a.x + g * b.x, b.y - a.y + g * b.y, g, d.x - a.x + k * d.x, d.y - a.y + k * d.y, k]
  const f = (x) => +x.toFixed(8)
  return `matrix3d(${[m[0] / w, m[1] / w, 0, m[2] / w, m[3] / h, m[4] / h, 0, m[5] / h, 0, 0, 1, 0, a.x, a.y, 0, 1].map(f).join(',')})`
}

// An even studio: a white room with one large soft window above.
function studio(renderer) {
  const room = new THREE.Scene()
  const box = new THREE.BoxGeometry(1, 1, 1)
  const wall = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.62, 0.61, 0.6), side: THREE.BackSide })
  const lamp = new THREE.MeshBasicMaterial({ color: new THREE.Color(5.5, 5.4, 5.2) })
  const floor = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.5, 0.49, 0.47) })
  const put = (m, x, y, z, a, b, c) => {
    const o = new THREE.Mesh(box, m)
    o.position.set(x, y, z)
    o.scale.set(a, b, c)
    room.add(o)
  }
  put(wall, 0, 0, 0, 20, 14, 20)
  put(lamp, -4, 6.6, 2, 7, 0.2, 5)
  put(lamp, 9.6, 2, 3, 0.2, 3, 5)
  put(floor, 0, -6.6, 0, 20, 0.2, 20)
  const gen = new THREE.PMREMGenerator(renderer)
  const map = gen.fromScene(room, 0.05)
  gen.dispose()
  box.dispose()
  for (const m of [wall, lamp, floor]) m.dispose()
  return map
}

export function createScene(canvas, data, { calm, onDraw }) {
  const { colors } = data
  const side = data.dir === 'rtl' ? -1 : 1 // right-to-left puts the card and the lid the other way round
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true })
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1))
  renderer.setClearColor(0, 0)
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.VSMShadowMap
  const scene = new THREE.Scene()
  const env = studio(renderer)
  scene.environment = env.texture
  scene.environmentIntensity = 0.62
  const camera = new THREE.PerspectiveCamera(24, 1, 1, 120)
  const key = new THREE.DirectionalLight('#fffdf8', 1.75)
  key.position.set(-6 * side, 14, 6.5)
  key.castShadow = true
  key.shadow.mapSize.set(2048, 2048)
  key.shadow.radius = 9
  key.shadow.blurSamples = 16
  key.shadow.bias = -0.0006
  key.shadow.normalBias = 0.02
  Object.assign(key.shadow.camera, { left: -13, right: 13, top: 14, bottom: -10, near: 1, far: 44 })
  scene.add(key, key.target)

  const junk = [] // everything to throw away at the end
  const keep = (x) => (junk.push(x), x)
  const paint = (color, rough = 0.62) => keep(new THREE.MeshStandardMaterial({ color, roughness: rough }))
  const sphere = keep(new THREE.SphereGeometry(1, 48, 32))
  const rod = keep(new THREE.CylinderGeometry(1, 1, 1, 20, 1, true))
  const cuff = keep(new THREE.CylinderGeometry(1, 1.12, 1, 24))
  const shade = keep(new THREE.ShadowMaterial({ color: '#59606b', opacity: 0.42 }))
  // a window in the picture: the page's own card shows through, and what stands in front still hides it
  const hole = keep(new THREE.MeshBasicMaterial({ color: 0, opacity: 0, blending: THREE.NoBlending }))
  const tint = (name) => new THREE.Color(colors[name])
  const pale = new THREE.Color(colors.bench).lerp(new THREE.Color(colors.stick), 0.3)

  const solid = (geo, mat, parent, cast = true) => {
    const m = new THREE.Mesh(geo, mat)
    m.castShadow = cast
    m.receiveShadow = true
    parent.add(m)
    return m
  }

  /* ---- the bench: only the shadows on it are drawn, the page behind is its colour ---- */
  const bench = new THREE.Mesh(keep(new THREE.PlaneGeometry(80, 60)), shade)
  bench.rotation.x = -Math.PI / 2
  bench.receiveShadow = true
  scene.add(bench)

  /* ---- models ---- */
  const kits = new Map()
  const makeKit = (m) => {
    const group = new THREE.Group()
    const balls = m.balls.map((b, i) => {
      const mat = keep(new THREE.MeshStandardMaterial({ color: tint(b.tint), roughness: 0.5 }))
      const mesh = solid(sphere, mat, group)
      return { b, mesh, mat, color: tint(b.tint), base: new THREE.Vector3(...m.spots[i]), off: new THREE.Vector3(), vel: new THREE.Vector3(), goal: new THREE.Vector3(), grow: 1, dim: 0 }
    })
    const sticks = m.sticks.map((s) => {
      const mat = keep(new THREE.MeshStandardMaterial({ color: tint('stick'), roughness: 0.45 }))
      const n = clamp(s.projects.length, 1, 3)
      const bars = Array.from({ length: n }, (_, k) => ({ shift: (k - (n - 1) / 2) * 0.26, bar: solid(rod, mat, group), ends: [solid(cuff, mat, group), solid(cuff, mat, group)] }))
      return { s, mat, bars, dim: 0, dark: 0 }
    })
    const kit = { m, group, balls, sticks, q: new THREE.Quaternion(), x: 0, y: 0, z: 0, scale: 0.4, on: 0, tween: null, yaw: 0 }
    scene.add(group)
    group.visible = false
    kits.set(m.id, kit)
    return kit
  }
  const kitOf = (id) => kits.get(id) || makeKit(data.models.find((m) => m.id === id))

  const v = new THREE.Vector3()
  const u = new THREE.Vector3()
  const w = new THREE.Vector3()
  const up = new THREE.Vector3(0, 1, 0)
  const turnQ = new THREE.Quaternion()
  const fullQ = new THREE.Quaternion()

  // Puts every ball and stick of a model where it belongs, standing on whatever is under it.
  function pose(kit) {
    const { group, balls, sticks } = kit
    fullQ.copy(turnQ.setFromAxisAngle(up, kit.yaw)).multiply(kit.q)
    group.quaternion.copy(fullQ)
    group.scale.setScalar(kit.scale)
    let low = 0
    for (const o of balls) low = Math.min(low, v.copy(o.base).applyQuaternion(fullQ).y - o.b.r)
    group.position.set(kit.x, kit.y - low * kit.scale, kit.z)
    for (const o of balls) {
      o.mesh.position.copy(o.base).add(o.off)
      if (o.off.lengthSq() > 1e-6) {
        // a ball cannot be pulled through the bench
        const y = v.copy(o.mesh.position).applyQuaternion(fullQ).y - o.b.r - low
        if (y < 0) o.mesh.position.add(v.set(0, -y, 0).applyQuaternion(turnQ.copy(fullQ).invert()))
      }
      o.mesh.scale.setScalar(o.b.r * o.grow)
    }
    for (const t of sticks) {
      const a = balls[t.s.a]
      const b = balls[t.s.b]
      const dir = u.copy(b.mesh.position).sub(a.mesh.position)
      const len = dir.length()
      dir.divideScalar(len || 1)
      const rest = v.copy(b.base).sub(a.base).length()
      t.stretch = len / rest
      const thin = ROD * clamp(1.25 - t.stretch * 0.25, 0.5, 1)
      const across = w.set(dir.y, -dir.x, 0)
      if (across.lengthSq() < 0.05) across.set(0, 1, 0)
      across.normalize()
      turnQ.setFromUnitVectors(up, dir)
      for (const { shift, bar, ends } of t.bars) {
        bar.quaternion.copy(turnQ)
        bar.scale.set(thin, len, thin)
        bar.position.copy(a.mesh.position).addScaledVector(dir, len / 2).addScaledVector(across, shift)
        ends.forEach((e, k) => {
          const ball = k ? b : a
          const deep = Math.sqrt(Math.max(0.01, (ball.b.r * ball.grow) ** 2 - shift * shift))
          e.quaternion.copy(turnQ)
          e.scale.set(ROD * 1.75, (k ? -1 : 1) * 0.16, ROD * 1.75)
          e.position.copy(ball.mesh.position).addScaledVector(dir, (k ? -1 : 1) * (deep + 0.04)).addScaledVector(across, shift)
        })
      }
    }
  }

  /* ---- shelf, card, lid and tray ---- */
  const furniture = new THREE.Group()
  scene.add(furniture)
  const shelfPaint = paint(new THREE.Color(colors.bench).lerp(new THREE.Color('#ffffff'), 0.35), 0.8)
  const shelf = new THREE.Group()
  const board = solid(keep(new RoundedBoxGeometry(1, 0.2, 2.1, 3, 0.05)), shelfPaint, shelf)
const lip = solid(keep(new RoundedBoxGeometry(1, 1.02, 0.14, 3, 0.05)), shelfPaint, shelf) // the names are written on it
  const legs = [-1, 1].map(() => solid(keep(new RoundedBoxGeometry(0.22, 1, 1.8, 3, 0.05)), shelfPaint, shelf))
  furniture.add(shelf)

  const card = new THREE.Group()
  const cardTurn = new THREE.Group()
  card.add(cardTurn)
  solid(keep(new THREE.BoxGeometry(CARD.w, 0.035, CARD.d)), paint('#ffffff', 0.9), cardTurn)
  const cardHole = new THREE.Mesh(keep(new THREE.PlaneGeometry(CARD.w, CARD.d)), hole)
  const cardShade = new THREE.Mesh(cardHole.geometry, shade)
  cardShade.receiveShadow = true
  for (const [m, y] of [[cardHole, 0.024], [cardShade, 0.03]]) {
    m.rotation.x = -Math.PI / 2
    m.position.y = y
    cardTurn.add(m)
  }
  furniture.add(card)

  const kitPaint = paint(colors.ink, 0.7)
  const lid = new THREE.Group()
  const lidBox = solid(keep(new RoundedBoxGeometry(LID.w + 0.36, LID.h + 0.36, 0.5, 4, 0.1)), kitPaint, lid)
  lidBox.position.set(0, LID.h / 2 + 0.18, -0.25)
  const lidHole = new THREE.Mesh(keep(new THREE.PlaneGeometry(LID.w, LID.h)), hole)
  lidHole.position.set(0, LID.h / 2 + 0.18, 0.012)
  const lidShade = new THREE.Mesh(lidHole.geometry, shade)
  lidShade.receiveShadow = true
  lidShade.position.set(0, LID.h / 2 + 0.18, 0.02)
  lid.add(lidHole, lidShade)
  furniture.add(lid)

  // the tray holds what no model uses: skills no job names, projects that join nothing
  const tray = new THREE.Group()
  const TRAY = { w: 3.5, d: 2.3, h: 0.5 }
  const lining = paint(new THREE.Color(colors.bench).lerp(new THREE.Color(colors.stick), 0.18), 0.95)
  solid(keep(new THREE.BoxGeometry(TRAY.w - 0.1, 0.1, TRAY.d - 0.1)), lining, tray).position.y = 0.05
  for (const [x, z, a, b] of [[0, -TRAY.d / 2, TRAY.w, 0.12], [0, TRAY.d / 2, TRAY.w, 0.12], [-TRAY.w / 2, 0, 0.12, TRAY.d], [TRAY.w / 2, 0, 0.12, TRAY.d]])
    solid(keep(new RoundedBoxGeometry(a + (a > b ? 0.12 : 0), TRAY.h, b, 2, 0.04)), kitPaint, tray).position.set(x, TRAY.h / 2, z)
  const looseSkills = data.loose.skills.slice(0, 12)
  const looseSticks = data.loose.projects.slice(0, 8)
  const hasTray = looseSkills.length + looseSticks.length > 0
  const pieces = []
  {
    const both = looseSkills.length && looseSticks.length
    const split = both ? 0.35 : looseSkills.length ? TRAY.w / 2 : -TRAY.w / 2
    if (both) solid(keep(new THREE.BoxGeometry(0.07, 0.34, TRAY.d - 0.1)), kitPaint, tray).position.set(split * side, 0.22, 0)
    const r = looseSkills.length > 6 ? 0.25 : 0.33
    const cols = Math.max(1, Math.floor((split + TRAY.w / 2 - 0.2) / (r * 2.15)))
    looseSkills.forEach((id, i) => {
      const k = data.skills[id]
      const mat = keep(new THREE.MeshStandardMaterial({ color: tint(k.tint), roughness: 0.5 }))
      const m = solid(sphere, mat, tray)
      m.scale.setScalar(r)
      const row = Math.floor(i / cols)
      const x = -TRAY.w / 2 + 0.2 + r + (i % cols) * r * 2.12 + (row % 2) * r * 0.5
      const jolt = ((i * 7) % 5) / 5 - 0.4
      m.position.set(x * side, 0.1 + r, TRAY.d / 2 - 0.2 - r - row * r * 2.1 - jolt * 0.16 - (looseSkills.length <= cols ? 0.45 : 0))
      pieces.push({ type: 'skill', id, m, r, mat, color: tint(k.tint), dim: 0 })
    })
    const wide = both ? TRAY.w / 2 - 0.35 : TRAY.w
    looseSticks.forEach((id, i) => {
      const mat = keep(new THREE.MeshStandardMaterial({ color: tint('stick'), roughness: 0.45 }))
      const m = solid(rod, mat, tray)
      const long = Math.min(1.75, TRAY.d - 0.5)
      m.scale.set(0.085, long, 0.085)
      const gap = Math.min(0.36, (wide - 0.5) / looseSticks.length)
      const x = (both ? 0.35 + wide / 2 : 0) + (i - (looseSticks.length - 1) / 2) * gap
      m.position.set(x * side, 0.19, ((i * 5) % 3) * 0.08 - 0.08)
      m.rotation.set(Math.PI / 2, 0, (((i * 3) % 4) - 1.5) * 0.035)
      const caps = [-0.5, 0.5].map((e) => {
        const c = solid(cuff, mat, m)
        c.scale.set(1.6, 0.1, 1.6)
        c.position.y = e * 0.98
        return c
      })
      pieces.push({ type: 'project', id, m, r: 0.3, long, mat, caps, color: tint('stick'), dim: 0 })
    })
  }
  furniture.add(tray)

  /* ---- where things stand ---- */
  let size = [1, 1]
  let mode = 'wide'
  let shown = [] // models on this page of the shelf
  let front = null
  let place = { x: 0, z: 0, reach: 3 }
  const TOP = 1.5 // height of the shelf
  const BACK = -9.2 // and how far behind the model it stands

  const apart = () => (shown.length > 4 ? 2.02 : 2.35)

  function furnish() {
    const small = mode === 'small'
    shelf.visible = !small && shown.length > 0
    lid.visible = !small && data.families.length + data.links.length > 0
    tray.visible = !small && hasTray
    const long = Math.max(3, shown.length * apart() + 0.5)
    shelf.position.set((shown.length > 4 ? -1.75 : -1.2) * side, 0, BACK)
    board.scale.x = long
    board.position.y = TOP - 0.1
    lip.scale.x = long
    lip.position.set(0, TOP - 0.51, 1.02)
    legs.forEach((l, i) => {
      l.scale.y = TOP - 0.2
      l.position.set((i ? 1 : -1) * (long / 2 - 0.5), (TOP - 0.2) / 2, 0)
    })
    place = { x: small ? 0 : -0.2 * side, z: small ? 0 : 0.4, reach: small ? 3 : 3.55 }
    if (small) card.position.set(0, 0.02, 4.7)
    else card.position.set((front ? -3.7 : -2.1) * side, 0.02, front ? 5 : 1.2)
    card.rotation.y = small ? 0 : 3.5 * RAD * side
    card.scale.setScalar(small ? 1.12 : 1)
    lid.position.set((front ? 5.05 : 2.6) * side, 0, front ? -3.4 : 0.4)
    lid.rotation.set(0, 0, 0)
    lid.rotateY(-20 * RAD * side)
    lid.rotateX(-17 * RAD)
    tray.position.set(3.95 * side, 0, front ? 4.7 : 4)
    tray.rotation.y = -7 * RAD * side
    aim()
  }

  // Moves the camera back until everything on the bench fits the space the page gives it.
  function aim() {
    const small = mode === 'small'
    const TOOLS = 40 // pixels the buttons take along the top of a small bench
    const pitch = (small ? 33 : 34) * RAD
    furniture.updateMatrixWorld(true)
    const pts = []
    const spot = (o, x, y, z) => pts.push(o.localToWorld(new THREE.Vector3(x, y, z)))
    for (const x of [-CARD.w / 2, CARD.w / 2]) for (const z of [-CARD.d / 2, CARD.d / 2]) spot(card, x, 0, z)
    if (front) for (const [x, y] of [[-0.92, 1], [0.92, 1], [0, small ? 1.5 : 1.9]]) pts.push(new THREE.Vector3(x * place.reach, y * place.reach, 0))
    if (shelf.visible) for (const x of [-1, 1]) pts.push(new THREE.Vector3((x * board.scale.x) / 2 + shelf.position.x, TOP + 1.75, BACK))
    if (lid.visible) for (const x of [-LID.w / 2 - 0.2, LID.w / 2 + 0.2]) for (const y of [0, LID.h + 0.36]) spot(lid, x, y, 0)
    if (tray.visible) for (const x of [-TRAY.w / 2, TRAY.w / 2]) for (const z of [-TRAY.d / 2, TRAY.d / 2 + 0.7]) spot(tray, x, 0, z)
    camera.aspect = size[0] / size[1]
    camera.clearViewOffset()
    const at = new THREE.Vector3(0, 1, 0)
    const back = new THREE.Vector3(0, Math.sin(pitch), Math.cos(pitch))
    const room = [1 - (small ? 20 : 44) / size[0], 1 - (small ? 18 + TOOLS : 52) / size[1]]
    const box = () => {
      const b = [9, -9, 9, -9]
      for (const p of pts) {
        v.copy(p).project(camera)
        b[0] = Math.min(b[0], v.x)
        b[1] = Math.max(b[1], v.x)
        b[2] = Math.min(b[2], v.y)
        b[3] = Math.max(b[3], v.y)
      }
      return b
    }
    const stand = (d) => {
      camera.position.copy(at).addScaledVector(back, d)
      camera.lookAt(at)
      camera.updateProjectionMatrix()
      camera.updateMatrixWorld(true)
    }
    let near = 12
    let far = 90
    for (let i = 0; i < 26; i++) {
      const d = (near + far) / 2
      stand(d)
      const b = box()
      if ((b[1] - b[0]) / 2 > room[0] || (b[3] - b[2]) / 2 > room[1]) near = d
      else far = d
    }
    stand(Math.max(far, 15))
    const b = box()
    camera.setViewOffset(size[0], size[1], (((b[0] + b[1]) / 2) * size[0]) / 2, (-((b[2] + b[3]) / 2) * size[1]) / 2 - (small ? TOOLS / 2 : 0), size[0], size[1])
    camera.updateMatrixWorld(true)
  }

  const frontScale = (m) => {
    // as large as leaves room to turn, and never so tall that it stands before the shelf's names
    const tall = Math.max(...m.spots.map((p, i) => p[1] + m.balls[i].r)) - Math.min(...m.spots.map((p, i) => p[1] - m.balls[i].r))
    return Math.min(1.22, place.reach / m.reach, (mode === 'small' ? 3.9 : 4) / tall)
  }
  const shelfScale = (m) => Math.min(0.62, 0.98 / m.reach)
  const slot = (id) => {
    const i = shown.indexOf(id)
    return { x: (i - (shown.length - 1) / 2) * apart() * side + shelf.position.x, y: TOP, z: BACK + 0.05, scale: shelfScale(kitOf(id).m) }
  }
  const spotFor = (id) => (id === front ? { x: place.x, y: 0, z: place.z, scale: frontScale(kitOf(id).m) } : slot(id))

  /* ---- time ---- */
  let raf = 0
  let last = 0
  let awake = true
  let touched = false
  let idling = data.spin && !calm
  let idleAt = 0
  let idle = 0
  let opening = null
  const spin = new THREE.Vector3() // radians a second, about the axes of the room
  let coast = 0
  let held = null // { kind: 'model' } or { kind: 'ball', i }
  let mark = null
  let flipGoal = 0
  let flip = 0

  const wake = () => {
    if (!raf && awake) {
      last = performance.now()
      raf = requestAnimationFrame(tick)
    }
  }
  const rotate = (x, y, z) => {
    const kit = front && kitOf(front)
    const l = Math.hypot(x, y, z)
    if (!kit || !l) return
    kit.q.premultiply(turnQ.setFromAxisAngle(v.set(x / l, y / l, z / l), l)).normalize()
  }

  // Which balls and sticks the last touched thing concerns. Returns null when nothing is singled out.
  const wants = {
    ball: (kit, b) => {
      if (!mark) return null
      if (mark.type === 'skill') return b.skill === mark.id
      if (mark.type === 'family') return Boolean(b.skill) && data.skills[b.skill].family === mark.id
      if (mark.type === 'project') return Boolean(b.skill) && data.projects[mark.id].needs.includes(b.skill)
      return null
    },
  }

  function settle(dt) {
    let busy = false
    const near = (o, k, goal, rate) => {
      if (Math.abs(goal - o[k]) < 0.004) o[k] = goal
      else {
        o[k] = calm ? goal : o[k] + (goal - o[k]) * (1 - Math.exp(-rate * dt))
        busy = true
      }
    }
    for (const kit of kits.values()) {
      if (!kit.group.visible) continue
      const main = kit.m.id === front
      for (const o of kit.balls) {
        const hit = wants.ball(kit, o.b)
        near(o, 'dim', hit === false && (!main || mark.type === 'family') ? 0.86 : 0, 9)
        near(o, 'grow', hit && !main ? 1.32 : 1, 9)
        o.mat.color.copy(o.color).lerp(pale, o.dim)
        // springs home
        if (o.off.lengthSq() + o.goal.lengthSq() + o.vel.lengthSq() > 1e-7) {
          const pulling = held?.kind === 'ball' && main
          if (calm && !pulling) {
            o.off.set(0, 0, 0)
            o.vel.set(0, 0, 0)
          } else if (pulling) {
            o.off.lerp(o.goal, 1 - Math.exp(-22 * dt))
            o.vel.set(0, 0, 0)
          } else
            for (let left = dt; left > 0; left -= 0.008) {
              const h = Math.min(0.008, left)
              o.vel.addScaledVector(o.off, -260 * h).multiplyScalar(Math.exp(-9 * h))
              o.off.addScaledVector(o.vel, h)
            }
          if (!pulling) o.goal.set(0, 0, 0)
          if (o.off.lengthSq() + o.vel.lengthSq() * 0.004 < 2e-6 && !pulling) {
            o.off.set(0, 0, 0)
            o.vel.set(0, 0, 0)
          }
          busy = true
        }
      }
      for (const t of kit.sticks) {
        const both = mark && [t.s.a, t.s.b].every((i) => kit.balls[i].dim > 0.4)
        near(t, 'dim', both || (mark?.type === 'skill' && !main) ? 0.6 : 0, 9)
        const dark = main && mark && ((mark.type === 'project' && t.s.projects.includes(mark.id)) || (mark.type === 'stick' && t.s.id === mark.id) || (mark.type === 'skill' && [t.s.a, t.s.b].some((i) => kit.balls[i].b.skill === mark.id)))
        near(t, 'dark', dark ? 1 : 0, 9)
        t.mat.color.copy(tint('stick')).lerp(pale, t.dim).lerp(tint('ink'), t.dark * 0.8)
      }
    }
    for (const p of pieces) {
      const hit = mark && ['skill', 'project'].includes(mark.type) ? p.type === mark.type && p.id === mark.id : mark?.type === 'family' ? p.type === 'skill' && data.skills[p.id].family === mark.id : null
      near(p, 'dim', hit === false && mark.type === 'family' ? 0.8 : 0, 9)
      near(p, 'lift', hit && mark.type !== 'family' ? 0.22 : 0, 9)
      p.mat.color.copy(p.color).lerp(pale, p.dim)
      p.m.position.y = (p.type === 'skill' ? 0.1 + p.r : 0.19) + p.lift
    }
    return busy
  }
  for (const p of pieces) p.lift = 0

  function tick(now) {
    raf = 0
    const dt = Math.min(0.05, (now - last) / 1000)
    last = now
    let busy = false
    const kit = front && kitOf(front)
    for (const k of kits.values()) {
      const t = k.tween
      if (!t) continue
      t.t = Math.min(1, t.t + dt / t.time)
      const e = ease(t.t)
      const goal = t.to
      if (goal) {
        for (const a of ['x', 'z', 'scale']) k[a] = t.from[a] + (goal[a] - t.from[a]) * e
        k.y = t.from.y + (goal.y - t.from.y) * e + Math.sin(Math.PI * e) * t.arc
        k.q.slerpQuaternions(t.from.q, t.q, e)
        k.yaw = t.turn * (1 - e) * -1
      }
      if (t.t >= 1) {
        k.tween = null
        k.yaw = 0
        if (t.leave) k.group.visible = false
      }
      busy = true
    }
    if (opening && kit) {
      opening.t = Math.min(1, opening.t + dt / 2.5)
      kit.yaw = -2 * Math.PI * (1 - easeOut(opening.t))
      if (opening.t >= 1) opening = null
      idleAt = now + 1600
      busy = true
    }
    if (coast > 0 && kit && !held) {
      coast = Math.max(0, coast - dt)
      const k = (coast / COAST) ** 2 * dt
      rotate(spin.x * k, spin.y * k, spin.z * k)
      busy = true
    }
    if (idling && !touched && kit && !kit.tween && !opening && !held) {
      busy = true
      if (now > idleAt) {
        idle = Math.min(1, idle + dt / 2)
        rotate(0, IDLE * idle * dt, 0)
      }
    }
    if (flip !== flipGoal) {
      flip = calm ? flipGoal : flip + clamp(flipGoal - flip, -dt / 0.75, dt / 0.75)
      busy = true
    }
    if (settle(dt)) busy = true
    draw()
    if (busy || held) wake()
  }

  /* ---- the picture, and what the page needs to know about it ---- */
  let view = { balls: [], sticks: [], shelf: [], pieces: [] }
  const toScreen = (p, out = {}) => {
    v.copy(p).project(camera)
    out.x = ((v.x + 1) / 2) * size[0]
    out.y = ((1 - v.y) / 2) * size[1]
    out.d = v.z
    return out
  }
  const perUnit = (p) => {
    // pixels a unit covers at this point
    const d = u.copy(p).sub(camera.position).dot(camera.getWorldDirection(w))
    return size[1] / (2 * Math.tan((camera.fov * RAD) / 2) * d)
  }

  function draw() {
    const e = ease(flip)
    cardTurn.rotation.x = -Math.PI * e
    cardTurn.position.y = Math.sin(Math.PI * e) * (CARD.d / 2 + 0.35)
    const back = e > 0.5
    for (const [m, y] of [[cardHole, 0.024], [cardShade, 0.03]]) {
      m.position.y = back ? -y : y
      m.rotation.x = back ? Math.PI / 2 : -Math.PI / 2
    }
    for (const k of kits.values()) if (k.group.visible) pose(k)
    scene.updateMatrixWorld(true)
    renderer.render(scene, camera)

    const p = new THREE.Vector3()
    const next = { balls: [], sticks: [], shelf: [], pieces: [], back }
    const kit = front && kitOf(front)
    if (kit) {
      next.balls = kit.balls.map((o) => {
        o.mesh.getWorldPosition(p)
        const s = toScreen(p)
        s.r = perUnit(p) * o.b.r * kit.scale
        return s
      })
      next.sticks = kit.sticks.map((t) => {
        const [a, b] = [next.balls[t.s.a], next.balls[t.s.b]]
        return { a, b, x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, d: (a.d + b.d) / 2, stretch: t.stretch }
      })
      next.caption = toScreen(p.set(place.x + 0.45 * side, 0, place.z + (mode === 'small' ? 2 : 3.1)))
      next.moving = Boolean(kit.tween)
    }
    next.shelf = shelf.visible
      ? shown.map((id) => {
          const k = kitOf(id)
          const s = slot(id)
          const top = toScreen(p.set(s.x, TOP + 1.7, s.z))
          const foot = toScreen(p.set(s.x, TOP - 0.5, BACK + 1.1))
          return { id, x: foot.x, top: top.y, y: foot.y, w: perUnit(p) * (apart() - 0.1), away: Boolean(k.tween) }
        })
      : []
    if (shelf.visible) {
      next.pager = toScreen(p.set(shelf.position.x - (side * board.scale.x) / 2, TOP - 1.02, BACK + 1.1))
    }
    if (tray.visible) {
      next.pieces = pieces.map((o) => {
        o.m.getWorldPosition(p)
        const s = toScreen(p)
        s.r = perUnit(p) * o.r
        return { ...s, type: o.type, id: o.id }
      })
      next.tray = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, z]) => toScreen(tray.localToWorld(p.set((x * TRAY.w) / 2, TRAY.h, (z * TRAY.d) / 2))))
      next.trayCaption = toScreen(tray.localToWorld(p.set(0, 0, TRAY.d / 2 + 0.42)))
    }
    const [cw, cd] = [CARD.w / 2, CARD.d / 2]
    const flat = (x, z) => toScreen(cardTurn.localToWorld(p.set(x, back ? -0.03 : 0.03, z)))
    next.card = lay(CARD.pw, CARD.ph, back ? [flat(-cw, cd), flat(cw, cd), flat(cw, -cd), flat(-cw, -cd)] : [flat(-cw, -cd), flat(cw, -cd), flat(cw, cd), flat(-cw, cd)])
    if (lid.visible) {
      const at = (x, y) => toScreen(lidHole.localToWorld(p.set((x * LID.w) / 2, (y * LID.h) / 2, 0)))
      next.lid = lay(LID.pw, LID.ph, [at(-1, 1), at(1, 1), at(1, -1), at(-1, -1)])
    }
    view = next
    onDraw(next)
  }

  /* ---- hands ---- */
  const ray = new THREE.Raycaster()
  const plane = new THREE.Plane()
  const spotOn = (x, y) => {
    ray.setFromCamera({ x: (x / size[0]) * 2 - 1, y: 1 - (y / size[1]) * 2 }, camera)
    return ray.ray.intersectPlane(plane, new THREE.Vector3())
  }
  const inside = (q, x, y) => q.every((a, i) => {
    const b = q[(i + 1) % q.length]
    return (b.x - a.x) * (y - a.y) - (b.y - a.y) * (x - a.x) >= 0
  })

  const api = {
    resize(width, height, next) {
      size = [Math.max(1, width), Math.max(1, height)]
      mode = next
      renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1))
      renderer.setSize(size[0], size[1], false)
      furnish()
      for (const [id, k] of kits) if (k.group.visible && !k.tween) Object.assign(k, id === front || shown.includes(id) ? spotFor(id) : {})
      wake()
    },
    // `id` goes to the front, `row` is what stands on the shelf
    show(id, row, first) {
      const was = front
      const before = new Map([...kits].map(([k, o]) => [k, o.group.visible ? { x: o.x, y: o.y, z: o.z, scale: o.scale, q: o.q.clone() } : null]))
      front = id
      shown = row
      furnish()
      const small = mode === 'small'
      const all = new Set([id, ...(small ? [] : row)].filter(Boolean))
      for (const k of all) {
        const kit = kitOf(k)
        const to = spotFor(k)
        const from = before.get(k)
        kit.group.visible = true
        if (first || calm || (!from && k !== id)) {
          Object.assign(kit, to, { yaw: 0, tween: null })
          kit.q.identity()
          continue
        }
        const start = from || { ...to, x: to.x + 5 * side, q: new THREE.Quaternion() }
        if (k === was && k === id) continue
        kit.tween = { t: 0, time: k === id || k === was ? 1.05 : 0.6, from: start, to, q: new THREE.Quaternion(), turn: k === id ? 2 * Math.PI : 0, arc: k === id || k === was ? 0.9 : 0 }
      }
      for (const [k, kit] of kits) {
        if (all.has(k) || !kit.group.visible) continue
        if (small && k === was && !calm) kit.tween = { t: 0, time: 0.8, from: before.get(k), to: { x: -7 * side, y: 0, z: 0, scale: kit.scale }, q: new THREE.Quaternion(), turn: 0, arc: 0, leave: true }
        else kit.group.visible = false
      }
      coast = 0
      if (first && !calm && id) opening = { t: 0 }
      wake()
    },
    mark(next) {
      mark = next
      wake()
    },
    flip(on) {
      flipGoal = on ? 1 : 0
      wake()
    },
    idle(on) {
      idling = on
      if (on) {
        touched = false
        idleAt = 0
        idle = 0
      }
      wake()
    },
    get idling() {
      return idling && !touched
    },
    turn(x, y) {
      touched = true
      coast = 0
      opening = null
      if (front) kitOf(front).yaw = 0
      rotate(x * RAD, y * RAD, 0)
      wake()
    },
    face() {
      const kit = front && kitOf(front)
      if (!kit) return
      touched = true
      coast = 0
      if (calm) kit.q.identity()
      else kit.tween = { t: 0, time: 0.6, from: { ...spotFor(front), q: kit.q.clone() }, to: spotFor(front), q: new THREE.Quaternion(), turn: 0, arc: 0 }
      wake()
    },
    // a small pull, for hands on a keyboard
    tug(i) {
      const kit = front && kitOf(front)
      if (!kit || calm) return
      touched = true
      const o = kit.balls[i]
      if (kit.balls.length > 1) o.vel.copy(o.base).setLength(9)
      wake()
    },
    pick(x, y, touch) {
      let best = null
      const reach = touch ? 26 : 4
      view.balls.forEach((b, i) => {
        const l = Math.hypot(b.x - x, b.y - y)
        const score = l <= b.r ? b.d : l <= Math.max(b.r + 4, touch ? reach : 0) ? 2 + l : Infinity
        if (score < Infinity && (!best || score < best.score)) best = { kind: 'ball', i, score }
      })
      if (best && best.score < 2) return best
      let stick = null
      view.sticks.forEach((s, i) => {
        const [ux, uy] = [s.b.x - s.a.x, s.b.y - s.a.y]
        const t = clamp(((x - s.a.x) * ux + (y - s.a.y) * uy) / (ux * ux + uy * uy || 1), 0, 1)
        const l = Math.hypot(s.a.x + t * ux - x, s.a.y + t * uy - y)
        if (l < (touch ? 18 : 10) && (!stick || l < stick.l)) stick = { kind: 'stick', i, l }
      })
      if (best || stick) return stick && (!best || stick.l < best.score - 2) ? stick : best
      const m = view.shelf.find((s) => Math.abs(s.x - x) < s.w / 2 && y > s.top && y < s.y)
      if (m) return { kind: 'shelf', id: m.id }
      const piece = view.pieces.map((p) => ({ ...p, l: Math.hypot(p.x - x, p.y - y) })).filter((p) => p.l < Math.max(p.r, touch ? 22 : 0)).sort((a, b) => a.l - b.l)[0]
      if (piece) return { kind: 'piece', type: piece.type, id: piece.id }
      if (view.tray && inside(view.tray, x, y)) return { kind: 'tray' }
      return null
    },
    grab(hit, x, y) {
      const kit = front && kitOf(front)
      if (!kit) return
      touched = true
      coast = 0
      opening = null
      if (kit.yaw) {
        kit.q.premultiply(turnQ.setFromAxisAngle(up, kit.yaw))
        kit.yaw = 0
      }
      held = { kind: hit === null ? 'model' : 'ball', i: hit, x, y, t: performance.now(), track: [] }
      if (hit !== null) {
        const at = kit.balls[hit].mesh.getWorldPosition(new THREE.Vector3())
        plane.setFromNormalAndCoplanarPoint(camera.getWorldDirection(new THREE.Vector3()), at)
        held.from = spotOn(x, y)
      }
      wake()
    },
    drag(x, y) {
      if (!held) return
      const kit = kitOf(front)
      if (held.kind === 'model') {
        const k = 2.4 / Math.min(size[0], size[1])
        const [ax, ay] = [(y - held.y) * k, (x - held.x) * k]
        rotate(ax, ay, 0)
        const now = performance.now()
        held.track.push([now, ax, ay])
        held.track = held.track.filter((s) => now - s[0] < 90)
        held.x = x
        held.y = y
      } else {
        const to = spotOn(x, y)
        if (!to || !held.from) return
        to.sub(held.from).applyQuaternion(kit.q.clone().invert()).divideScalar(kit.scale)
        const l = to.length()
        if (l > 0) to.setLength(PULL * (1 - Math.exp(-l / PULL)))
        const next = new Set(kit.m.sticks.flatMap((s) => (s.a === held.i ? [s.b] : s.b === held.i ? [s.a] : [])))
        kit.balls.forEach((o, i) => o.goal.copy(to).multiplyScalar(i === held.i ? 1 : next.has(i) ? 0.1 : 0))
      }
      wake()
    },
    drop() {
      if (!held) return
      if (held.kind === 'model' && !calm && held.track.length > 1) {
        const now = performance.now()
        const t = Math.max(0.016, (now - held.track[0][0]) / 1000)
        const sum = held.track.reduce((s, [, a, b]) => [s[0] + a, s[1] + b], [0, 0])
        spin.set(clamp(sum[0] / t, -9, 9), clamp(sum[1] / t, -9, 9), 0)
        coast = spin.length() > 0.15 ? COAST : 0
      }
      held = null
      wake()
    },
    pause(off) {
      awake = !off
      if (off) {
        cancelAnimationFrame(raf)
        raf = 0
      } else wake()
    },
    // for a check from outside: is the drawing loop asleep?
    get resting() {
      return !raf
    },
    wake,
    dispose() {
      awake = false
      cancelAnimationFrame(raf)
      junk.forEach((x) => x.dispose())
      env.dispose()
      key.dispose()
      renderer.dispose()
      renderer.forceContextLoss()
    },
  }
  return api
}
