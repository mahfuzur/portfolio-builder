// The object: one net of points, a light, a soft shadow on the ground, and the weight of it in the hand.
// Nothing is drawn unless something moves.
import * as THREE from 'three'
import { carve } from './carve'
import { ALL_PLANES, STONE_SHAPE, makeForm } from './forms'
import * as glsl from './shaders'

const TAU = Math.PI * 2
const RAD = Math.PI / 180
const clamp = (v, a, b) => Math.min(b, Math.max(a, v))
const smooth = (a, b, v) => {
  const t = clamp((v - a) / (b - a), 0, 1)
  return t * t * (3 - 2 * t)
}
const GROUND = -1.52
const LIGHT = new THREE.Vector3(-0.62, 0.74, 0.72).normalize()
const FAR = 9 // how far away the camera is
const LOOKS = 51 // directions the sky is sampled from
const MOST_TILT = 20 * RAD
const OPENING = 1.5 // seconds

// sides: [{ kind, spec }], in turning order. way: 1, or -1 when the next side comes from the left.
export function createScene(holder, { sides, way, colors, fonts, calm, opening, start, reserve, onTurn, onRest, onPart, onLost }) {
  const count = sides.length
  const step = TAU / count
  const small = Math.min(window.innerWidth, window.innerHeight) < 600
  const [NU, NV] = small ? [360, 280] : [480, 380]

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' })
  renderer.autoClear = false
  renderer.setClearColor(0x000000, 0)
  const canvas = renderer.domElement
  holder.append(canvas)
  const lost = (e) => {
    e.preventDefault()
    onLost?.()
  }
  canvas.addEventListener('webglcontextlost', lost)
  const junk = []
  const keep = (x) => {
    junk.push(x)
    return x
  }

  /* ---- the net ---- */
  const geometry = keep(new THREE.BufferGeometry())
  {
    const at = new Uint16Array(NU * NV * 2)
    for (let j = 0; j < NV; j++)
      for (let i = 0; i < NU; i++) at.set([i, j], (j * NU + i) * 2)
    const index = new Uint32Array(NU * (NV - 1) * 6)
    let o = 0
    for (let j = 0; j + 1 < NV; j++)
      for (let i = 0; i < NU; i++) {
        const a = j * NU + i
        const c = j * NU + ((i + 1) % NU)
        // the last corner of both triangles is the same point: it says which part they belong to
        index.set([a + NU, c + NU, a, c + NU, c, a], o)
        o += 6
      }
    geometry.setAttribute('position', new THREE.BufferAttribute(at, 2))
    geometry.setIndex(new THREE.BufferAttribute(index, 1))
    geometry.boundingSphere = new THREE.Sphere()
  }
  const quad = keep(new THREE.BufferGeometry())
  quad.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, -1, 0, 1, 1, 0, -1, 1, 0]), 3))

  const numbers = (data, w, h, format, type) => {
    const t = keep(new THREE.DataTexture(data, w, h, format, type))
    t.needsUpdate = true
    return t
  }
  const target = (w, h, depth, soft) => {
    const t = keep(new THREE.WebGLRenderTarget(w, h, { depthBuffer: Boolean(depth), minFilter: soft ? THREE.LinearFilter : THREE.NearestFilter, magFilter: soft ? THREE.LinearFilter : THREE.NearestFilter, generateMipmaps: false }))
    if (depth === 'read') {
      t.depthTexture = keep(new THREE.DepthTexture(w, h, THREE.UnsignedIntType))
      t.depthTexture.minFilter = t.depthTexture.magFilter = THREE.NearestFilter
    }
    return t
  }

  /* ---- the forms, made when they are first needed ---- */
  const forms = new Map()
  const turnOf = (i) => way * i * step
  const formOf = (i) => {
    let f = forms.get(i)
    if (f) return f
    const kind = i < 0 ? 'ball' : sides[i].kind
    f = makeForm(kind, NU, NV, i < 0 ? 0 : turnOf(i), i < 0 ? {} : sides[i].spec)
    f.at = numbers(f.points, NU, NV, THREE.RGBAFormat, THREE.FloatType)
    const cut = carve(f.marks, fonts)
    f.cut = numbers(cut.data, cut.size, cut.size, THREE.RGFormat, THREE.UnsignedByteType)
    f.cut.minFilter = THREE.LinearMipmapLinearFilter
    f.cut.magFilter = THREE.LinearFilter
    f.cut.generateMipmaps = true
    f.cut.anisotropy = 4
    f.side = new THREE.Matrix3().setFromMatrix4(new THREE.Matrix4().makeRotationY(i < 0 ? 0 : turnOf(i)))
    f.counts = f.planes ? f.planes.filter((p) => p.part >= 0).length : 0
    forms.set(i, f)
    f.sky = bake(f)
    return f
  }

  /* ---- materials ---- */
  const net = {
    formA: { value: null },
    formB: { value: null },
    sideA: { value: new THREE.Matrix3() },
    sideB: { value: new THREE.Matrix3() },
    blend: { value: 0 },
    net: { value: new THREE.Vector2(NU, NV) },
    spin: { value: new THREE.Matrix3() },
  }
  const raw = (vertexShader, fragmentShader, uniforms, more) =>
    keep(new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader, fragmentShader, uniforms, blending: THREE.NoBlending, side: THREE.DoubleSide, ...more }))
  const lightCamera = new THREE.OrthographicCamera(-1.55, 1.55, 1.55, -1.55, 0.1, 8)
  lightCamera.position.copy(LIGHT).multiplyScalar(4)
  lightCamera.lookAt(0, 0, 0)
  lightCamera.updateMatrixWorld()
  const seen = (cam) => new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)
  const lightSee = seen(lightCamera)
  const shade = target(1024, 1024, 'read')
  const look = target(512, 512, 'read')
  const grounds = [target(256, 256, true, true), target(256, 256, false, true)]
  const fromBelow = new THREE.Matrix4().set(1 / 1.9, 0, 0, 0, 0, 0, -1 / 1.9, 0, 0, 1 / 3, 0, 0, 0, 0, 0, 1)

  const see = { value: new THREE.Matrix4() }
  const still = { value: new THREE.Matrix3() }
  const depthMaterial = raw(glsl.depthVert, glsl.depthFrag, { ...net, see })
  const lookMaterial = raw(glsl.depthVert, glsl.depthFrag, { ...net, see, spin: still, formA: { value: null }, sideA: still, blend: { value: 0 } })
  const skyMaterial = raw(
    glsl.quadVert,
    glsl.skyFrag,
    { ...net, see, formA: lookMaterial.uniforms.formA, sideA: still, blend: { value: 0 }, depth: { value: look.depthTexture }, from: { value: new THREE.Vector3() }, share: { value: 0 } },
    { depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendEquation: THREE.AddEquation },
  )
  const groundMaterial = raw(glsl.groundVert, glsl.groundFrag, { ...net, see: { value: fromBelow } })
  const blurMaterial = raw(glsl.quadVert, glsl.blurFrag, { from: { value: null }, by: { value: new THREE.Vector2() } }, { depthTest: false, depthWrite: false })
  const view = { value: new THREE.Matrix4() }
  const tone = (hex) => {
    const n = parseInt(hex.slice(1), 16)
    return new THREE.Vector3((n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255)
  }
  const dark = tone(colors.shade)
  const floorMaterial = raw(glsl.floorVert, glsl.floorFrag, { view, low: { value: GROUND }, outline: { value: grounds[0].texture }, tone: { value: dark.clone().multiplyScalar(0.5).add(tone(colors.ink).multiplyScalar(0.4)) } }, { depthWrite: false })
  const clay = raw(glsl.clayVert, glsl.clayFrag, {
    ...net,
    view,
    skyA: { value: null },
    skyB: { value: null },
    frontA: { value: new THREE.Matrix3() },
    frontB: { value: new THREE.Matrix3() },
    cutA: { value: null },
    cutB: { value: null },
    cutBy: { value: new THREE.Vector2() },
    planes: { value: Array.from({ length: ALL_PLANES }, () => new THREE.Vector4()) },
    stone: { value: new THREE.Vector3(STONE_SHAPE.x, STONE_SHAPE.y, STONE_SHAPE.z) },
    planed: { value: new THREE.Vector4() },
    shade: { value: shade.depthTexture },
    lightSee: { value: lightSee },
    light: { value: LIGHT },
    eye: { value: new THREE.Vector3() },
    clay: { value: tone(colors.clay) },
    dark: { value: dark },
    bright: { value: tone(colors.highlight) },
    hot: { value: new THREE.Vector4(-1, -1, 0, 0) },
  })
  clay.uniforms.skyA.value = clay.uniforms.skyB.value = grounds[1].texture

  const scene = new THREE.Scene()
  const anyone = new THREE.Camera()
  const mesh = new THREE.Mesh(geometry, clay)
  const flat = new THREE.Mesh(quad, blurMaterial)
  mesh.frustumCulled = flat.frustumCulled = false
  mesh.matrixAutoUpdate = flat.matrixAutoUpdate = false
  scene.add(mesh, flat)
  const draw = (object, material, to, clear) => {
    mesh.visible = object === mesh
    flat.visible = object === flat
    object.material = material
    renderer.setRenderTarget(to)
    if (clear) renderer.clear()
    renderer.render(scene, anyone)
  }

  // how much sky each point sees, added up over many directions
  function bake(f) {
    const out = target(NU, NV)
    lookMaterial.uniforms.formA.value = f.at
    skyMaterial.uniforms.share.value = 5.2 / LOOKS
    const cam = new THREE.OrthographicCamera(-1.55, 1.55, 1.55, -1.55, 0.1, 8)
    renderer.setRenderTarget(out)
    renderer.setClearColor(0x000000, 1)
    renderer.clear()
    for (let k = 0; k < LOOKS; k++) {
      const y = 1 - ((k + 0.5) / LOOKS) * 2
      const r = Math.sqrt(1 - y * y)
      const a = k * 2.399963
      cam.position.set(Math.cos(a) * r, y, Math.sin(a) * r)
      skyMaterial.uniforms.from.value.copy(cam.position)
      cam.position.multiplyScalar(4)
      cam.lookAt(0, 0, 0)
      cam.updateMatrixWorld()
      see.value = seen(cam)
      draw(mesh, lookMaterial, look, true)
      draw(flat, skyMaterial, out, false)
    }
    renderer.setClearColor(0x000000, 0)
    renderer.setRenderTarget(null)
    return out
  }

  /* ---- where things are ---- */
  let width = 0
  let height = 0
  let middle = { x: 0, y: 0, unit: 100 }
  const camera = new THREE.PerspectiveCamera(30, 1, 1, 30)
  const pitch = 8.5 * RAD
  function place() {
    const w = holder.clientWidth
    const h = holder.clientHeight
    if (!w || !h) return
    ;[width, height] = [w, h]
    renderer.setPixelRatio(Math.min(small ? 2.5 : 2, window.devicePixelRatio || 1))
    renderer.setSize(w, h, false)
    // left: the width the column takes beside the object, negative when it stands on the right; below: room for the sentence
    const { left: kept, below } = reserve()
    const free = w - Math.abs(kept)
    const tall = h - below
    const unit = Math.min(tall * 0.293, (free / 2 - 10) / 1.18, 320)
    const x = clamp(w / 2, Math.max(0, kept) + unit * 1.2, w - Math.max(0, -kept) - unit * 1.2)
    const y = tall * 0.5 - unit * 0.24
    middle = { x, y, unit }
    camera.fov = (2 * Math.atan(h / (2 * unit * FAR))) / RAD
    camera.aspect = w / h
    camera.position.set(0, FAR * Math.sin(pitch), FAR * Math.cos(pitch))
    camera.lookAt(0, 0, 0)
    camera.setViewOffset(w, h, w / 2 - x, h / 2 - y, w, h)
    camera.updateMatrixWorld()
    view.value = seen(camera)
    clay.uniforms.eye.value.copy(camera.position)
    chart = null
    wake()
    return middle
  }

  /* ---- turning ---- */
  let turn = start || 0 // in sides, never wrapped
  let speed = 0
  let goal = turn
  let tilt = 0
  let tiltSpeed = 0
  let tiltGoal = 0
  let held = null
  let born = opening && !calm && !start ? 0 : 1 // the opening, 0 to 1
  let hot = { side: -1, part: -1, now: 0 }
  let cooling = null
  let awake = true
  let raf = 0
  let last = 0
  let shown = false
  const waiting = sides.map((s, i) => i)

  const wrap = (i) => ((i % count) + count) % count
  const spinTo = (rot, lean) => new THREE.Matrix3().setFromMatrix4(new THREE.Matrix4().makeRotationX(lean).multiply(new THREE.Matrix4().makeRotationY(rot)))

  function paint() {
    let a
    let b
    let t
    let rot
    if (born < 1) {
      // a plain ball makes a quarter turn and flattens into the pebble
      a = formOf(-1)
      b = formOf(0)
      const e = born < 0.5 ? 4 * born ** 3 : 1 - (-2 * born + 2) ** 3 / 2
      t = smooth(0.3, 0.98, born)
      rot = way * (Math.PI / 2) * (1 - e)
    } else {
      const i = Math.floor(turn)
      const f = turn - i
      a = formOf(wrap(i))
      b = formOf(wrap(i + 1))
      t = count > 1 ? smooth(0.06, 0.94, f) : 0
      rot = -way * turn * step
      if (t >= 1) [a, t] = [b, 0]
    }
    const u = clay.uniforms
    net.formA.value = a.at
    net.formB.value = b.at
    net.sideA.value.copy(a.side)
    net.sideB.value.copy(b.side)
    net.blend.value = t
    net.spin.value.copy(spinTo(rot, tilt))
    u.skyA.value = a.sky.texture
    u.skyB.value = b.sky.texture
    u.frontA.value.multiplyMatrices(net.spin.value, a.side)
    u.frontB.value.multiplyMatrices(net.spin.value, b.side)
    u.cutA.value = a.cut
    u.cutB.value = b.cut
    u.cutBy.value.set(1 - smooth(0.05, 0.62, t), smooth(0.38, 0.95, t))
    const struck = a.planes || b.planes
    u.planed.value.set(a.planes ? 1 : 0, b.planes ? 1 : 0, struck ? struck.length : 0, (a.planes ? a : b).counts)
    struck?.forEach((p, k) => u.planes.value[k].set(...p.n, p.d))
    const warm = (f) => (hot.side >= 0 && forms.get(hot.side) === f ? hot : cooling && forms.get(cooling.side) === f ? cooling : null)
    const [ha, hb] = [warm(a), warm(b)]
    u.hot.value.set(ha ? ha.part : -1, hb ? hb.part : -1, ha ? ha.now : 0, hb ? hb.now : 0)

    see.value = lightSee
    draw(mesh, depthMaterial, shade, true)
    draw(mesh, groundMaterial, grounds[0], true)
    for (const [by, to] of [[2.8 / 256, 1], [2.8 / 256, 0], [2.2 / 256, 1], [2.2 / 256, 0]]) {
      blurMaterial.uniforms.from.value = grounds[1 - to].texture
      blurMaterial.uniforms.by.value.set(to ? by : 0, to ? 0 : by)
      draw(flat, blurMaterial, grounds[to], false)
    }
    draw(flat, floorMaterial, null, true)
    draw(mesh, clay, null, false)
    if (!shown) {
      shown = true
      holder.dataset.shown = 'true'
    }
  }

  function tick(now) {
    raf = 0
    const dt = clamp((now - (last || now - 16)) / 1000, 0.001, 0.05)
    last = now
    let moving = false
    if (born < 1) {
      born = Math.min(1, born + dt / OPENING)
      moving = true
    }
    // in the hand it follows with some weight; let go, it swings to rest a little past the side and back
    const [w, z] = held ? [19, 1] : [11.5, 0.7]
    const n = Math.max(1, Math.ceil(dt / 0.004))
    for (let k = 0; k < n; k++) {
      const d = dt / n
      speed += (w * w * (goal - turn) - 2 * z * w * speed) * d
      turn += speed * d
      tiltSpeed += (w * w * (tiltGoal - tilt) - 2 * z * w * tiltSpeed) * d
      tilt += tiltSpeed * d
    }
    if (calm) [turn, speed] = [goal, 0]
    if (Math.abs(goal - turn) < 4e-4 && Math.abs(speed) < 4e-3) [turn, speed] = [goal, 0]
    else moving = true
    if (Math.abs(tiltGoal - tilt) < 3e-4 && Math.abs(tiltSpeed) < 3e-3) [tilt, tiltSpeed] = [tiltGoal, 0]
    else moving = true
    for (const h of [hot, cooling]) {
      if (!h) continue
      const to = h === hot && h.part >= 0 ? 1 : 0
      h.now = calm ? to : h.now + (to - h.now) * (1 - Math.exp(-dt * 14))
      if (Math.abs(to - h.now) < 0.01) h.now = to
      else moving = true
    }
    paint()
    onTurn(turn, born)
    // the other sides are made one by one, between pictures
    if (!moving && waiting.length) {
      formOf(waiting.shift())
      moving = true
    }
    if (moving) wake()
    else {
      last = 0
      if (!held && Number.isInteger(turn)) onRest?.(wrap(turn))
    }
  }
  function wake() {
    if (!awake || raf) return
    raf = requestAnimationFrame(tick)
  }

  /* ---- what is under the pointer ---- */
  // A coarse chart of the object at rest: which part is nearest in every few pixels.
  const CELL = 6
  let chart = null
  function chartOf() {
    const side = wrap(Math.round(turn))
    if (chart && chart.side === side) return chart
    const f = formOf(side)
    const w = Math.ceil(width / CELL)
    const h = Math.ceil(height / CELL)
    const part = new Int16Array(w * h).fill(-2)
    const near = new Float32Array(w * h).fill(Infinity)
    const m = view.value.elements
    for (let o = 0; o < f.points.length; o += 4) {
      const [x, y, z] = [f.points[o], f.points[o + 1], f.points[o + 2]]
      const q = m[3] * x + m[7] * y + m[11] * z + m[15]
      const px = Math.floor((((m[0] * x + m[4] * y + m[8] * z + m[12]) / q + 1) * width) / 2 / CELL)
      const py = Math.floor(((1 - (m[1] * x + m[5] * y + m[9] * z + m[13]) / q) * height) / 2 / CELL)
      if (px < 0 || py < 0 || px >= w || py >= h) continue
      const c = py * w + px
      if (q < near[c] - 0.012) {
        near[c] = q
        part[c] = f.points[o + 3]
      }
    }
    chart = { side, part, w, h }
    return chart
  }

  const api = {
    place,
    // -2 beside the object, -1 on it, 0 and up a part of the side that faces the visitor
    hit(x, y) {
      if (!width || Math.abs(turn - Math.round(turn)) > 0.02 || born < 1) return null
      const c = chartOf()
      return { side: c.side, part: c.part[clamp(Math.floor(y / CELL), 0, c.h - 1) * c.w + clamp(Math.floor(x / CELL), 0, c.w - 1)] ?? -2 }
    },
    warm(side, part) {
      if (hot.side === side && hot.part === part) return
      if (hot.part >= 0) cooling = hot
      hot = { side, part, now: 0 }
      wake()
    },
    grab(x, y) {
      born = 1
      held = { x, y, turn: goal === turn ? turn : turn, track: [[performance.now(), x]] }
      goal = turn
      tiltGoal = tilt
    },
    drag(x, y) {
      if (!held) return
      const reach = Math.min(step, 1.25) * middle.unit // how far the hand goes for one side
      const g = held.turn - (way * (x - held.x)) / reach
      goal = count === 1 ? held.turn : calm ? Math.round(g) : g
      if (count === 1 && !calm) goal = held.turn - (way * (x - held.x)) / (middle.unit * TAU)
      tiltGoal = calm ? 0 : MOST_TILT * Math.tanh((y - held.y) / (middle.unit * 1.3))
      const now = performance.now()
      held.track.push([now, x])
      held.track = held.track.filter((s) => now - s[0] < 110)
      wake()
    },
    drop() {
      if (!held) return
      const reach = Math.min(step, 1.25) * middle.unit
      const [first, now] = [held.track[0], performance.now()]
      const end = held.track[held.track.length - 1]
      const v = now - end[0] > 90 ? 0 : (-way * (end[1] - first[1])) / reach / Math.max(0.03, (end[0] - first[0]) / 1000 || 0.03)
      // the nearest side; a quick flick that would fall short still turns one, and never skips one
      const near = Math.round(goal)
      const flick = count > 1 && Math.abs(v) > 0.9 && Math.abs(goal - held.turn) > 0.06 && near === Math.round(held.turn)
      goal = near + (flick ? Math.sign(v) : 0)
      tiltGoal = 0
      held = null
      wake()
    },
    // to a side by the shorter way round
    go(i, cut) {
      const near = Math.round(goal)
      let d = wrap(i - near)
      if (d > count / 2) d -= count
      goal = near + d
      if (cut) [turn, speed, born] = [goal, 0, 1]
      held = null
      wake()
    },
    by(d) {
      born = 1
      goal = d > 0 ? Math.floor(goal + 1e-3) + d : Math.ceil(goal - 1e-3) + d
      wake()
    },
    // a small turn that stays where it is put, for hands on a keyboard
    nudge(d) {
      if (calm || count === 1) return
      born = 1
      goal = Math.round((goal + d) * 1000) / 1000
      if (Math.abs(goal - Math.round(goal)) < 0.02) goal = Math.round(goal)
      wake()
    },
    lean(d) {
      if (calm) return
      tiltGoal = clamp(tiltGoal + d, -MOST_TILT, MOST_TILT)
      wake()
    },
    get leaning() {
      return tiltGoal !== 0
    },
    level() {
      tiltGoal = 0
      wake()
    },
    // straight to any angle, in sides
    raw(t) {
      ;[turn, goal, speed, born] = [t, t, 0, 1]
      wake()
    },
    get facing() {
      return wrap(Math.round(goal))
    },
    recut(next) {
      fonts = next
      for (const [, f] of forms) {
        const cut = carve(f.marks, fonts)
        f.cut.image.data.set(cut.data)
        f.cut.needsUpdate = true
      }
      wake()
    },
    pause(off) {
      awake = !off
      if (off) {
        cancelAnimationFrame(raf)
        raf = 0
        last = 0
      } else wake()
    },
    // for a check from outside: is the drawing loop asleep?
    get resting() {
      return !raf
    },
    dispose() {
      awake = false
      cancelAnimationFrame(raf)
      canvas.removeEventListener('webglcontextlost', lost)
      for (const x of junk) x.dispose()
      renderer.dispose()
      renderer.forceContextLoss()
      canvas.remove()
    },
  }
  return api
}
