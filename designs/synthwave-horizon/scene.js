// The drawing: sky, plain, mountains, monuments, posts and chrome. It knows nothing about scrolling;
// drive.js gives it a camera and an hour of the evening, and asks for a picture.
import * as THREE from 'three'
import { CHROME, FACES, HILLS, LINES, PLAIN, POOL, SKY, STAR } from './shaders'
import { groundAt, mix } from './road'
import { SHAPES, builder } from './monuments'

const rgb = (hex) => new THREE.Vector3(...[1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255))
const lerp = (a, b, t) => a.clone().lerp(b, t)
const CELL = 9

export function createScene(canvas, colors) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' })
  renderer.setClearColor(colors.night, 1)
  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(50, 1, 0.3, 3000)
  const C = Object.fromEntries(Object.entries(colors).map(([k, v]) => [k, rgb(v)]))
  const v = (value) => ({ value })

  // shared by every material, so one change is seen everywhere
  const U = {
    uNight: v(C.night), uMagenta: v(C.magenta), uYellow: v(C.yellow), uGrid: v(C.grid), uDuskC: v(C.dusk), uChrome: v(C.chrome),
    uHaze: v(new THREE.Vector3()), uMid: v(new THREE.Vector3()),
    uSunY: v(0), uSunR: v(0.25), uCut: v(0), uDusk: v(0), uTime: v(0), uPx: v(0.001),
    uCrest: v(Array.from({ length: 7 }, () => new THREE.Vector3(-1e6, 1, 0))),
    uRoad: v(2.2), uRes: v(new THREE.Vector2()), uF: v(800), uEyeD: v(0), uTilt: v(0), uGlint: v(-50),
  }
  const material = (src, own, more) => new THREE.ShaderMaterial({ vertexShader: src.vertex, fragmentShader: src.fragment, uniforms: { ...U, ...own }, ...more })
  const glow = { blending: THREE.AdditiveBlending, transparent: true, depthWrite: false }
  const metal = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor }

  const sky = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), material(SKY, {}, { side: THREE.BackSide, depthWrite: false, depthTest: false }))
  sky.renderOrder = -10

  // the plain: fine near the camera, coarse far away, and carried along with it
  const deep = [-40]
  while (deep[deep.length - 1] < 1500) deep.push(deep[deep.length - 1] + Math.max(2.5, deep[deep.length - 1] * 0.022))
  const plainGeo = new THREE.BufferGeometry()
  const pos = []
  const index = []
  const across = [-900, -120, -20, 20, 120, 900]
  deep.forEach((d, i) => {
    across.forEach((x) => pos.push(x, 0, -d))
    if (i) for (let k = 0; k < across.length - 1; k++) {
      const a = (i - 1) * across.length + k
      const b = a + across.length
      index.push(a, a + 1, b, a + 1, b + 1, b)
    }
  })
  plainGeo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  plainGeo.setIndex(index)
  const plain = new THREE.Mesh(plainGeo, material(PLAIN))
  plain.renderOrder = -5

  const hills = [-1, 1].map((side) => {
    const COLS = 16
    const ROWS = 70
    const n = COLS * ROWS * 6
    const cell = new Float32Array(n * 2)
    const bary = new Float32Array(n * 3)
    let k = 0
    for (let z = 0; z < ROWS; z++)
      for (let x = 0; x < COLS; x++)
        for (const [i, [dx, dz]] of [[0, 0], [1, 0], [0, 1], [1, 0], [1, 1], [0, 1]].entries()) {
          cell.set([x + dx, z + dz - 4], k * 2)
          bary[k * 3 + (i % 3)] = 1
          k++
        }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3))
    g.setAttribute('cell', new THREE.BufferAttribute(cell, 2))
    g.setAttribute('bary', new THREE.BufferAttribute(bary, 3))
    const m = new THREE.Mesh(g, material(HILLS, { uCell: v(CELL), uSide: v(side), uRow: v(0) }, { side: THREE.DoubleSide }))
    m.renderOrder = -4
    return m
  })
  for (const m of [sky, plain, ...hills]) {
    m.frustumCulled = false
    scene.add(m)
  }

  /* ---- what stands on the road; built again whenever the window changes shape ---- */
  let world = null
  let signs = []
  let stars = []
  const clearWorld = () => {
    if (!world) return
    world.traverse((o) => {
      o.geometry?.dispose()
      o.material?.dispose()
    })
    scene.remove(world)
    world = null
  }

  const INK = { cyan: C.grid, pink: C.magenta, gold: C.yellow, violet: lerp(C.dusk, C.chrome, 0.35) }

  // plan: { crests, letters: [{ text, x, y, z, turn, em, depth, posts, halo }], frames, monuments, pools }
  function build(plan) {
    clearWorld()
    world = new THREE.Group()
    signs = []
    stars = []
    U.uCrest.value.forEach((c, i) => {
      const at = plan.crests[i]
      if (at) c.set(at.at, at.reach, at.rise)
      else c.set(-1e6, 1, 0)
    })
    U.uRoad.value = plan.road

    const L = { a: [], b: [], ink: [], more: [], rise: [] }
    const F = { position: [], more: [] }
    const line = (a, b, w, ink, d = 0, tall = -999, base = 0, light = 1) => {
      L.a.push(...a)
      L.b.push(...b)
      L.ink.push(ink.x, ink.y, ink.z)
      L.more.push(w, d, tall, light)
      L.rise.push(a[1] - base, b[1] - base)
    }
    const face = (a, b, c, shade, d = 0, tall = -999, base = 0) => {
      for (const p of [a, b, c]) {
        F.position.push(...p)
        F.more.push(shade, d, tall, p[1] - base)
      }
    }

    plan.monuments.forEach((m) => {
      const b = builder()
      SHAPES[m.shape % SHAPES.length](b, m.vary)
      const base = groundAt(plan.crests, m.d)
      const cos = Math.cos(m.turn)
      const sin = Math.sin(m.turn)
      const put = ([x, y, z]) => [m.x + (x * cos + z * sin) * m.size, base + y * m.size, -m.d + (-x * sin + z * cos) * m.size]
      const tall = 13.2 * m.size
      const tones = m.flip ? [INK.pink, INK.cyan] : [INK.cyan, INK.pink]
      b.lines.forEach((l) => line(put(l.a), put(l.b), l.w * m.size, tones[l.tone], m.d, tall, base, l.light))
      b.faces.forEach((f) => face(put(f.a), put(f.b), put(f.c), f.shade * 0.45, m.d, tall, base))
    })
    plan.lines.forEach((l) => line(l.a, l.b, l.w, INK[l.ink], 0, -999, 0, l.light ?? 1))
    plan.faces.forEach((f) => face(f.a, f.b, f.c, f.shade))

    if (L.a.length) {
      const g = new THREE.InstancedBufferGeometry()
      g.setAttribute('position', new THREE.Float32BufferAttribute([0, -1, 0, 1, -1, 0, 1, 1, 0, 0, 1, 0], 3))
      g.setIndex([0, 1, 2, 0, 2, 3])
      for (const [k, size] of [['a', 3], ['b', 3], ['ink', 3], ['more', 4], ['rise', 2]]) g.setAttribute(k, new THREE.InstancedBufferAttribute(new Float32Array(L[k]), size))
      const m = new THREE.Mesh(g, material(LINES, {}, { ...glow, side: THREE.DoubleSide }))
      m.renderOrder = 3
      m.frustumCulled = false
      world.add(m)
    }
    if (F.position.length) {
      const g = new THREE.BufferGeometry()
      g.setAttribute('position', new THREE.Float32BufferAttribute(F.position, 3))
      g.setAttribute('more', new THREE.Float32BufferAttribute(F.more, 4))
      const m = new THREE.Mesh(g, material(FACES, {}, { side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: 1.5, polygonOffsetUnits: 3 }))
      m.frustumCulled = false
      world.add(m)
    }

    const disc = new THREE.PlaneGeometry(1, 1)
    plan.pools.forEach((p) => {
      const m = new THREE.Mesh(disc, material(POOL, { uInk: v(INK[p.ink]), uPower: v(p.power) }, { ...glow, depthTest: false }))
      m.rotation.x = -Math.PI / 2
      m.position.set(p.x, groundAt(plan.crests, p.d) + 0.03, -p.d)
      m.scale.set(p.w, p.h, 1)
      m.renderOrder = -3
      world.add(m)
    })

    plan.letters.forEach((s) => {
      const t = s.text
      const own = {
        uMap: v(t.map), uSize: v(new THREE.Vector2(t.w, t.h)), uTexel: v(new THREE.Vector2(2.5 / (t.w * t.em), 2.5 / (t.h * t.em))),
        uRow: v(new THREE.Vector4(t.pad, t.face, t.pitch, t.rows)), uShow: v(1), uDeep: v(s.depth), uHaloSize: v(s.halo ?? 1), uSmall: v(Math.max(0, Math.min(1, (58 - s.px) / 24))),
        uTilt: v(0), uGlint: v(-50),
      }
      const plate = new THREE.PlaneGeometry(t.w * s.em, t.h * s.em)
      const front = new THREE.Mesh(plate, material(CHROME, own, { ...metal }))
      front.renderOrder = 5
      const N = 18
      const stack = new THREE.InstancedBufferGeometry()
      stack.setAttribute('position', plate.getAttribute('position'))
      stack.setAttribute('uv', plate.getAttribute('uv'))
      stack.setIndex(plate.getIndex())
      stack.setAttribute('layer', new THREE.InstancedBufferAttribute(new Float32Array(Array.from({ length: N }, (_, i) => (i + 1) / N)), 1))
      const back = new THREE.Mesh(stack, material(CHROME, own, { defines: { STACK: 1 }, side: THREE.DoubleSide, alphaToCoverage: true }))
      back.renderOrder = 2
      const g = new THREE.Group()
      for (const m of [front, back]) {
        m.frustumCulled = false
        g.add(m)
      }
      g.position.set(s.x, s.y, s.z)
      g.rotation.y = s.turn || 0
      world.add(g)
      const sign = { ...s, group: g, own, em: s.em }
      signs.push(sign)
      if (s.stars)
        t.stars.forEach(([x, y], i) => {
          const m = new THREE.Mesh(disc, material(STAR, { uPower: v(0) }, { ...glow, depthTest: false }))
          m.position.set(x * s.em, y * s.em, 0.05)
          m.renderOrder = 6
          g.add(m)
          stars.push({ m, size: s.em * (i ? 1.5 : 2.1), at: i * 0.5 })
        })
    })
    scene.add(world)
  }

  const haze = [lerp(C.dusk, C.magenta, 0.62), lerp(C.night, C.dusk, 0.42)]
  const mid = [lerp(C.night, C.dusk, 0.72), lerp(C.night, C.dusk, 0.1)]

  return {
    camera,
    build,
    size(W, H, f, ratio) {
      renderer.setPixelRatio(ratio)
      renderer.setSize(W, H, false)
      U.uRes.value.set(W * ratio, H * ratio)
      U.uF.value = f * ratio
      U.uPx.value = 1 / (f * ratio)
    },
    // hour: 0 at the first horizon, 1 at the last. level: how far down the picture eye level is.
    draw({ x, y, d, yaw, roll, level, sunY, sunR, hour, cut, time, ground, view }) {
      camera.fov = (Math.atan(view.H / 2 / view.f) * 360) / Math.PI
      camera.aspect = view.W / view.H
      camera.updateProjectionMatrix()
      camera.projectionMatrix.elements[9] = -(1 - 2 * level) // the picture is shifted, not tilted, so upright things stay upright
      camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
      camera.position.set(x, ground + y, -d)
      camera.rotation.set(0, -yaw, roll, 'YXZ')
      camera.updateMatrixWorld()
      U.uSunY.value = sunY
      U.uSunR.value = sunR
      U.uCut.value = cut
      U.uDusk.value = hour
      U.uTime.value = time
      U.uEyeD.value = d
      U.uHaze.value.copy(haze[0]).lerp(haze[1], hour)
      U.uMid.value.copy(mid[0]).lerp(mid[1], hour)
      plain.position.z = -d
      hills.forEach((h) => (h.material.uniforms.uRow.value = Math.floor(d / CELL)))
      signs.forEach((s) => {
        const away = d - -s.group.position.z
        s.group.visible = away < 2 && away > -188
        // the reflected horizon slides over the metal as the camera moves
        s.own.uTilt.value = (yaw + s.group.position.x * 0.004) * 0.5 + Math.max(-0.12, Math.min(0.12, (away + (s.rest ?? 20)) * 0.004))
        const beat = (time * 0.22 + (s.phase || 0)) % 1
        s.own.uGlint.value = time ? mix(-s.text.h, s.text.w + 1, Math.min(1, beat * 2.6)) : -50
      })
      stars.forEach((s) => {
        const beat = (time * 0.16 + s.at) % 1
        const p = time ? Math.max(0, Math.sin(Math.min(1, beat * 3.4) * Math.PI)) : 0.55
        s.m.material.uniforms.uPower.value = p
        s.m.scale.setScalar(s.size * (0.4 + 0.6 * p))
        s.m.visible = p > 0.01
      })
      renderer.render(scene, camera)
    },
    dispose() {
      clearWorld()
      scene.traverse((o) => {
        o.geometry?.dispose()
        o.material?.dispose()
      })
      renderer.dispose()
      renderer.forceContextLoss()
    },
  }
}
