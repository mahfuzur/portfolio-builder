// The live island: renderer, sky, sea, light, camera and pointer. The page drives it
// with set(p), where p counts places along the walk (2.5 is halfway from 2 to 3).
import {
  AdditiveBlending, BackSide, BufferAttribute, BufferGeometry, Color, CylinderGeometry, DataTexture,
  DirectionalLight, DoubleSide, Fog, Group, HemisphereLight, InstancedMesh, LinearFilter, Matrix4, Mesh,
  MeshStandardMaterial, NeutralToneMapping, PCFShadowMap, PerspectiveCamera, PlaneGeometry, PointLight, Points,
  Quaternion, Ray, RedFormat, Scene, ShaderMaterial, SphereGeometry, Vector2, Vector3, Box3, WebGLRenderer,
} from 'three'
import { Kit, random } from './kit.js'
import { FOV, framing } from './places.js'
import { TIMES } from './env.js'
import { height, smooth } from './terrain.js'
import { buildWorld, dispose, ground, path, poseYard, stops } from './world.js'

const RAD = Math.PI / 180
const mix = (a, b, t) => a + (b - a) * t
const damp = (a, b, k, dt) => mix(a, b, 1 - Math.exp(-k * dt))
const direction = (az, el, out) => out.set(Math.cos(el * RAD) * Math.sin(az * RAD), Math.sin(el * RAD), Math.cos(el * RAD) * Math.cos(az * RAD))

/* ---------- sky, water, grass, small lights ---------- */

function makeSky() {
  const uniforms = {
    top: { value: new Color() }, hor: { value: new Color() }, sun: { value: new Color() },
    sunDir: { value: new Vector3(0, 1, 0) }, disc: { value: 1 }, glow: { value: 0 }, night: { value: 0 }, time: { value: 0 },
  }
  const material = new ShaderMaterial({
    side: BackSide, depthWrite: false, depthTest: false, fog: false, uniforms,
    vertexShader: 'varying vec3 d; void main(){ d = position; vec4 p = projectionMatrix * vec4(mat3(modelViewMatrix) * position, 1.0); gl_Position = p.xyww; }',
    fragmentShader: `
      uniform vec3 top, hor, sun, sunDir; uniform float disc, glow, night, time; varying vec3 d;
      float h(vec3 p){ return fract(sin(dot(p, vec3(127.1,311.7,74.7))) * 43758.5453); }
      void main(){
        vec3 v = normalize(d);
        vec3 c = mix(hor, top, pow(clamp(v.y * 1.55, 0.0, 1.0), 0.62));
        float s = max(dot(v, sunDir), 0.0);
        c += sun * (pow(s, 7.0) * 0.22 + pow(s, 48.0) * 0.4) * glow;
        c = mix(c, sun * 1.5 + 0.25, smoothstep(0.9989, 0.9993, s) * disc);
        // the west keeps a little afterglow when the sun is gone
        float west = max(dot(normalize(vec3(v.x, 0.0, v.z)), vec3(-0.96, 0.0, 0.28)), 0.0);
        c += vec3(0.95, 0.40, 0.13) * pow(west, 4.0) * exp(-max(v.y, 0.0) * 8.0) * night * 0.11;
        vec3 g = floor(v * 150.0);
        float star = step(0.9965, h(g)) * smoothstep(0.08, 0.4, v.y);
        c += star * night * (0.5 + 0.35 * sin(time * 1.6 + h(g + 3.0) * 40.0));
        gl_FragColor = vec4(c, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  })
  const mesh = new Mesh(new SphereGeometry(1, 32, 20), material)
  mesh.frustumCulled = false
  mesh.renderOrder = -10
  return { mesh, uniforms }
}

function makeWater() {
  // the sea bed, baked once, tells the shader where the shallows are
  const n = 160
  const data = new Uint8Array(n * n)
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) data[j * n + i] = Math.max(0, Math.min(255, ((height((i / (n - 1) - 0.5) * 80, (j / (n - 1) - 0.5) * 80) + 4) / 8) * 255))
  const bed = new DataTexture(data, n, n, RedFormat)
  bed.minFilter = bed.magFilter = LinearFilter
  bed.unpackAlignment = 1
  bed.needsUpdate = true

  const geometry = new PlaneGeometry(2, 2, 100, 100).rotateX(-Math.PI / 2)
  const p = geometry.attributes.position
  const stretch = (u) => u * 46 + Math.sign(u) * Math.abs(u) ** 7 * 420
  for (let i = 0; i < p.count; i++) p.setXYZ(i, stretch(p.getX(i)), 0, stretch(p.getZ(i)))
  geometry.deleteAttribute('uv')

  const uniforms = { uTime: { value: 0 }, uBed: { value: bed }, uDeep: { value: new Color() }, uShallow: { value: new Color() }, uSky: { value: new Color() }, uFoam: { value: new Color() }, uNight: { value: 0 } }
  const material = new MeshStandardMaterial({ roughness: 0.34, metalness: 0, flatShading: true })
  material.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uniforms)
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uTime; varying vec2 vSea;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vSea = position.xz;
        float calm = 1.0 - smoothstep(34.0, 60.0, length(position.xz));
        transformed.y += (sin(position.x * 0.62 + uTime * 0.8) + sin(position.z * 0.77 - uTime * 0.66 + position.x * 0.35)) * 0.075 * calm;`)
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>
        uniform float uTime; uniform sampler2D uBed; uniform vec3 uDeep, uShallow, uSky, uFoam; uniform float uNight; varying vec2 vSea;
        float hs(vec2 p){ return fract(sin(dot(p, vec2(12.99, 78.23))) * 43758.55); }
        float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
          return mix(mix(hs(i), hs(i+vec2(1,0)), f.x), mix(hs(i+vec2(0,1)), hs(i+vec2(1,1)), f.x), f.y); }`)
      .replace('#include <color_fragment>', `
        vec2 bedUv = vSea / 80.0 + 0.5;
        float inside = step(max(abs(vSea.x), abs(vSea.y)), 39.0);
        float depth = mix(3.0, clamp(4.0 - texture2D(uBed, bedUv).r * 8.0, 0.0, 3.0), inside);
        float wob = vn(vSea * 1.1 + uTime * 0.12);
        vec3 sea = mix(uShallow, uDeep, smoothstep(0.05, 2.5, depth + wob * 0.35));
        float lap = sin(depth * 6.5 + uTime * 0.9 + wob * 4.0);
        float foam = smoothstep(0.86, 0.97, lap) * smoothstep(1.5, 0.3, depth) * 0.55 + smoothstep(0.3, 0.16, depth + wob * 0.16);
        diffuseColor.rgb = mix(sea, uFoam, clamp(foam, 0.0, 1.0) * 0.85);`)
      .replace('#include <opaque_fragment>', `
        float graze = pow(1.0 - clamp(dot(normalize(vViewPosition), normal), 0.0, 1.0), 4.0);
        outgoingLight = mix(outgoingLight, uSky, graze * 0.55);
        #include <opaque_fragment>`)
      .replace('#include <fog_fragment>', `
        // the far sea takes on the afterglow of the western sky
        vec2 away = normalize(vSea - cameraPosition.xz);
        float west = pow(max(dot(away, vec2(-0.96, 0.28)), 0.0), 4.0) * uNight;
        vec3 far = pow(fogColor, vec3(2.2)) + vec3(0.95, 0.40, 0.13) * west * 0.11;
        #ifdef TONE_MAPPING
          far = toneMapping(far);
        #endif
        float haze = smoothstep(fogNear, fogFar, vFogDepth);
        haze = max(haze, west * smoothstep(12.0, 130.0, vFogDepth) * 0.4);
        gl_FragColor.rgb = mix(gl_FragColor.rgb, pow(far, vec3(1.0 / 2.2)), haze);`)
  }
  const mesh = new Mesh(geometry, material)
  mesh.receiveShadow = true
  return { mesh, uniforms, bed }
}

function windy(material, time) {
  material.onBeforeCompile = (s) => {
    s.uniforms.uTime = time
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float sway; uniform float uTime;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        float gust = sin(uTime * 1.1 + position.x * 0.35 + position.z * 0.2) + 0.5 * sin(uTime * 2.3 + position.z * 0.9);
        transformed.x += gust * sway; transformed.z += gust * sway * 0.5;`)
  }
}

function makeGrass(time, clear) {
  const g = new BufferGeometry()
  const p = []
  for (const [a, l, h] of [[0, 0.05, 0.3], [2.1, 0.09, 0.24], [4.2, 0.07, 0.34]]) {
    const cx = Math.cos(a)
    const cz = Math.sin(a)
    p.push(cx * 0.07 - cz * 0.035, 0, cz * 0.07 + cx * 0.035, cx * 0.07 + cz * 0.035, 0, cz * 0.07 - cx * 0.035, cx * (0.07 + l), h, cz * (0.07 + l))
  }
  g.setAttribute('position', new BufferAttribute(new Float32Array(p), 3))
  g.setAttribute('normal', new BufferAttribute(new Float32Array(p.map((_, i) => (i % 3 === 1 ? 1 : 0))), 3))
  const material = new MeshStandardMaterial({ side: DoubleSide, roughness: 1 })
  material.onBeforeCompile = (s) => {
    s.uniforms.uTime = time
    // both faces of a blade take the light of the ground they grow from
    s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize(vNormal);')
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uTime;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vec2 root = vec2(instanceMatrix[3][0], instanceMatrix[3][2]);
        transformed.x += (sin(uTime * 1.5 + root.x * 0.5 + root.y * 0.35) * 0.35 + 0.15) * position.y;`)
  }
  const rand = random(17)
  const spots = []
  const near = path.getSpacedPoints(200)
  for (let i = 0; i < 14000 && spots.length < 3200; i++) {
    const x = (rand() - 0.5) * 44
    const z = (rand() - 0.5) * 44
    const y = height(x, z)
    if (y < 1.02 || y > 4.6) continue
    if (Math.abs(height(x + 0.4, z) - y) > 0.25 || Math.abs(height(x, z + 0.4) - y) > 0.25) continue
    if (near.some((s) => (s.x - x) ** 2 + (s.z - z) ** 2 < 0.55)) continue
    if (clear.some(([a, b, r]) => (x - a) ** 2 + (z - b) ** 2 < (r * 0.8) ** 2)) continue
    if (x > 16.6 && Math.abs(z + 4) < 6) continue
    spots.push([x, y, z])
  }
  const mesh = new InstancedMesh(g, material, spots.length)
  const m = new Matrix4()
  const q = new Quaternion()
  const up = new Vector3(0, 1, 0)
  const color = new Color()
  const north = new Color('#7d9f6b')
  spots.forEach(([x, y, z], i) => {
    const s = 0.8 + rand() * 0.9
    m.compose(new Vector3(x, y - 0.04, z), q.setFromAxisAngle(up, rand() * 6.3), new Vector3(s, s, s))
    mesh.setMatrixAt(i, m)
    color.set(rand() > 0.6 ? '#c3bd5b' : '#97a849').lerp(north, smooth(6, -10, z))
    mesh.setColorAt(i, color)
  })
  mesh.receiveShadow = true
  return mesh
}

function makeHalos(list) {
  const g = new BufferGeometry()
  g.setAttribute('position', new BufferAttribute(new Float32Array(list.flatMap((h) => h.slice(0, 3))), 3))
  g.setAttribute('size', new BufferAttribute(new Float32Array(list.map((h) => h[3])), 1))
  const uniforms = { power: { value: 0 }, scale: { value: 1 } }
  const material = new ShaderMaterial({
    transparent: true, depthWrite: false, blending: AdditiveBlending, uniforms,
    vertexShader: 'attribute float size; uniform float scale; void main(){ vec4 p = modelViewMatrix * vec4(position, 1.0); p.z += 0.5; gl_PointSize = min(size * scale / -p.z, 220.0); gl_Position = projectionMatrix * p; }',
    fragmentShader: 'uniform float power; void main(){ float r = length(gl_PointCoord - 0.5) * 2.0; float a = pow(max(1.0 - r, 0.0), 2.4) * power; gl_FragColor = vec4(vec3(1.0, 0.62, 0.26) * a, a); }',
  })
  const points = new Points(g, material)
  points.frustumCulled = false
  return { points, uniforms }
}

function makeBeam() {
  const L = 30
  const g = new CylinderGeometry(2.6, 0.28, L, 28, 1, true).rotateZ(-Math.PI / 2).translate(L / 2, 0, 0)
  const uniforms = { power: { value: 0 } }
  const material = new ShaderMaterial({
    transparent: true, depthWrite: false, side: DoubleSide, blending: AdditiveBlending, uniforms,
    vertexShader: 'varying float l; varying vec3 n, e; void main(){ l = position.x / 30.0; vec4 p = modelViewMatrix * vec4(position, 1.0); n = normalize(normalMatrix * normal); e = normalize(-p.xyz); gl_Position = projectionMatrix * p; }',
    fragmentShader: 'uniform float power; varying float l; varying vec3 n, e; void main(){ float a = pow(abs(dot(normalize(n), normalize(e))), 1.8) * pow(1.0 - l, 1.5) * power; gl_FragColor = vec4(vec3(1.0, 0.86, 0.58) * a, a); }',
  })
  const group = new Group()
  const one = new Mesh(g, material)
  const two = new Mesh(g, material)
  two.rotation.y = Math.PI
  two.scale.setScalar(0.55)
  group.add(one, two)
  return { group, uniforms }
}

function makeClouds() {
  const rand = random(33)
  const material = new MeshStandardMaterial({ vertexColors: true, roughness: 1, transparent: true, opacity: 0.93 })
  const group = new Group()
  for (const [x, y, z, s] of [[-26, 21, -40, 1.3], [24, 30, -58, 1.7], [52, 19, -26, 1.3], [-52, 22, -10, 1.6], [-4, 32, -80, 2.2], [-44, 18, 26, 1.0]]) {
    const k = new Kit(Math.round(x + 60), 0.015)
    for (let i = 0; i < 6; i++) k.ball((1.1 + rand()) * s, '#fffaf0', (i - 2.5) * 1.5 * s, rand() * 0.8 * s, (rand() - 0.5) * 1.6 * s, 1, 1, 0.62, 0.9)
    const m = new Mesh(k.build(), material)
    m.position.set(x, y, z)
    group.add(m)
  }
  return group
}

function makeBirds(time) {
  const p = []
  const wing = []
  const seed = []
  for (let i = 0; i < 9; i++)
    for (const s of [1, -1]) {
      p.push(0, 0, 0.16, 0, 0, -0.16, s * 0.75, 0, -0.1)
      wing.push(0, 0, 1)
      seed.push(i, i, i)
    }
  const g = new BufferGeometry()
  g.setAttribute('position', new BufferAttribute(new Float32Array(p), 3))
  g.setAttribute('wing', new BufferAttribute(new Float32Array(wing), 1))
  g.setAttribute('seed', new BufferAttribute(new Float32Array(seed), 1))
  const uniforms = { uTime: time, tint: { value: new Color() } }
  const m = new Mesh(g, new ShaderMaterial({
    side: DoubleSide, uniforms,
    vertexShader: `attribute float wing, seed; uniform float uTime;
      void main(){
        float t = uTime * (0.16 + seed * 0.008) + seed * 2.4;
        float r = 7.0 + mod(seed * 3.7, 9.0);
        vec3 q = position; q.y += wing * sin(uTime * 6.0 + seed * 1.7) * 0.32;
        float a = -t; float c = cos(a), s = sin(a);
        q = vec3(c * q.x + s * q.z, q.y, -s * q.x + c * q.z);
        q += vec3(9.0 + cos(t) * r, 12.0 + mod(seed * 1.9, 4.0) + sin(t * 1.7), -15.0 + sin(t) * r);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(q, 1.0);
      }`,
    fragmentShader: 'uniform vec3 tint; void main(){ gl_FragColor = vec4(tint, 1.0);\n#include <colorspace_fragment>\n}',
  }))
  m.frustumCulled = false
  return { mesh: m, uniforms }
}

/* ---------- the scene ---------- */

export function createScene(canvas, plan, { onHover, onPick, onWalk, onLost }) {
  const PLACES = plan.places
  const STOPS = stops(PLACES)
  const renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' })
  renderer.toneMapping = NeutralToneMapping
  renderer.toneMappingExposure = 1.02
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = PCFShadowMap
  renderer.shadowMap.autoUpdate = false

  const scene = new Scene()
  scene.fog = new Fog('#ffffff', 40, 300)
  const camera = new PerspectiveCamera(FOV, 1, 0.5, 900)
  const time = { value: 0 }

  const world = buildWorld(plan)
  scene.add(world.root)
  windy(world.plantMesh.material, time)
  const sky = makeSky()
  const water = makeWater()
  const grass = makeGrass(time, world.clear)
  const halos = makeHalos(world.halos)
  const beam = makeBeam()
  beam.group.position.set(...world.lighthouse)
  const clouds = makeClouds()
  const cloudMaterial = clouds.children[0].material
  const birds = makeBirds(time)
  scene.add(sky.mesh, water.mesh, grass, halos.points, beam.group, clouds, birds.mesh)

  const sun = new DirectionalLight('#ffffff', 3)
  sun.castShadow = true
  sun.shadow.mapSize.set(2048, 2048)
  Object.assign(sun.shadow.camera, { left: -31, right: 31, top: 31, bottom: -31, near: 10, far: 130 })
  sun.shadow.normalBias = 0.05
  sun.shadow.bias = -0.0006
  sun.shadow.radius = 2.6
  const hemi = new HemisphereLight('#ffffff', '#888888', 1)
  const placeLamp = new PointLight('#ffb060', 0, 15, 1.6)
  const lantern = new PointLight('#ffc274', 0, 8, 1.6)
  scene.add(sun, sun.target, hemi, placeLamp, lantern)

  /* state */
  const boxes = Object.entries(plan.landmarks).map(([id, l]) => [id, new Box3(new Vector3(...l.box.slice(0, 3)), new Vector3(...l.box.slice(3)))])
  const YARD = PLACES.findIndex((p) => p.kind === 'skills')
  const LIGHT = PLACES.findIndex((p) => p.kind === 'side')
  const want = { p: 0, build: 0, drift: 0.5, px: 0, py: 0 }
  const now = { p: 0, build: 0, drift: 0.5, px: 0, py: 0, yaw: 0, pitch: 0, walk: 0, beam: 0.6, heading: 0 }
  const lit = Object.fromEntries(Object.keys(world.marks).map((k) => [k, 0]))
  // the quay and the building on it are one place
  const twin = { harbour: 'plot3', plot3: 'harbour' }
  let hovered = null
  let mouse = false
  let drag = null
  let size = [1, 1]
  let ratio = 1
  let raf = 0
  let last = 0
  let frame = 0
  let slow = 0
  let crawl = 0
  let sunAt = -1
  let shadowAge = 0
  let first = true
  let dead = false
  const reachable = { visible: true }

  const A = new Color()
  const color = (out, a, b, t) => out.set(a).lerp(A.set(b), t)
  const v1 = new Vector3()
  const v2 = new Vector3()
  const target = new Vector3()

  function light(p) {
    const k = Math.min(Math.floor(p), PLACES.length - 2)
    const hour = mix(PLACES[k].time, PLACES[k + 1].time, p - k)
    const i = Math.min(Math.floor(hour), TIMES.length - 2)
    const f = hour - i
    const a = TIMES[i]
    const b = TIMES[i + 1]
    const night = mix(a.night, b.night, f)
    if (a.moon !== b.moon) {
      // the sun sinks, then the moon takes over once the light has reached zero
      const setting = f < 0.5
      const k = setting ? 1 - f * 2 : f * 2 - 1
      direction(setting ? a.sunAz - f * 12 : b.sunAz, setting ? mix(a.sunEl, 2, f * 2) : b.sunEl, v1)
      sun.color.set(setting ? a.sun : b.sun)
      sun.intensity = (setting ? a.sunI : b.sunI) * k
      sky.uniforms.disc.value = setting ? 1 : 0
    } else {
      let d = b.sunAz - a.sunAz
      if (d > 180) d -= 360
      direction(a.sunAz + d * f, mix(a.sunEl, b.sunEl, f), v1)
      color(sun.color, a.sun, b.sun, f)
      sun.intensity = mix(a.sunI, b.sunI, f)
      sky.uniforms.disc.value = a.moon ? 0 : 1
    }
    sun.position.copy(v1).multiplyScalar(66)
    sky.uniforms.sunDir.value.copy(v1)
    sky.uniforms.sun.value.copy(sun.color)
    sky.uniforms.glow.value = mix(a.glow, b.glow, f) * Math.min(1, sun.intensity / 2)
    sky.uniforms.night.value = night
    color(sky.uniforms.top.value, a.top, b.top, f)
    color(sky.uniforms.hor.value, a.hor, b.hor, f)
    scene.fog.color.copy(sky.uniforms.hor.value)
    color(hemi.color, a.hemiS, b.hemiS, f)
    color(hemi.groundColor, a.hemiG, b.hemiG, f)
    hemi.intensity = mix(a.hemiI, b.hemiI, f)
    color(water.uniforms.uDeep.value, a.deep, b.deep, f)
    color(water.uniforms.uShallow.value, a.shallow, b.shallow, f)
    cloudMaterial.emissive.copy(sky.uniforms.hor.value).lerp(sun.color, 0.25)
    cloudMaterial.emissiveIntensity = mix(0.5, 0.18, night)
    water.uniforms.uSky.value.copy(sky.uniforms.hor.value)
    water.uniforms.uNight.value = night
    water.uniforms.uFoam.value.set('#ffffff').lerp(A.set('#8ea0c4'), night)
    birds.uniforms.tint.value.set('#ffffff').lerp(A.set('#2b2f55'), night)
    // lamps come on as the light goes
    const on = smooth(0.12, 0.7, night)
    world.glowMaterial.color.setRGB(mix(0.42, 1.25, on), mix(0.52, 1.12, on), mix(0.66, 0.95, on))
    halos.uniforms.power.value = on * 0.85
    beam.uniforms.power.value = smooth(0.4, 0.95, night) * 0.85
    lantern.intensity = on * 3.2
    placeLamp.intensity = on * 12
    return night
  }

  function pose(p) {
    const i = Math.min(Math.floor(p), PLACES.length - 2)
    const f = p - i
    const a = PLACES[i]
    const b = PLACES[i + 1]
    const aspect = size[0] / size[1]
    const fa = framing(a, aspect, now.rooms?.[i])
    const fb = framing(b, aspect, now.rooms?.[i + 1])
    const fly = Math.sin(f * Math.PI)
    let d = fb.az - fa.az
    if (d > 180) d -= 360
    if (d < -180) d += 360
    const drift = (now.drift - 0.5) * 7
    const az = fa.az + d * f + now.px * 5 + now.yaw + drift * (1 - fly)
    const el = Math.max(2, Math.min(70, mix(fa.el, fb.el, f) + fly * 9 - now.py * 3 + now.pitch))
    const dist = mix(fa.dist, fb.dist, f) * (1 + fly * 0.35)
    target.set(mix(a.target[0], b.target[0], f), mix(a.target[1], b.target[1], f) + fly * 1.5, mix(a.target[2], b.target[2], f))
    direction(az, el, v2)
    camera.position.copy(target).addScaledVector(v2, dist)
    camera.position.y = Math.max(camera.position.y, height(camera.position.x, camera.position.z) + 1.4, 0.9)
    camera.lookAt(target)
    const [w, h] = size
    camera.setViewOffset(w, h, -mix(fa.shift[0], fb.shift[0], f) * w, -mix(fa.shift[1], fb.shift[1], f) * h, w, h)
    scene.fog.near = dist * 0.85
    scene.fog.far = dist * 0.85 + 210
    halos.uniforms.scale.value = (size[1] * ratio) / (2 * Math.tan((FOV * RAD) / 2))
    const near = PLACES[Math.round(p)]
    placeLamp.position.set(...near.lamp)
    placeLamp.intensity *= Math.abs(p - Math.round(p)) < 0.45 ? 1 - Math.abs(p - Math.round(p)) * 2.2 : 0
  }

  function walk(p, dt) {
    const i = Math.min(Math.floor(p), PLACES.length - 2)
    const u = mix(STOPS[i], STOPS[i + 1], p - i)
    path.getPoint(u, v1)
    path.getTangent(u, v2)
    const moved = Math.abs(u - now.walk)
    now.walk = u
    const g = world.walker.group
    const pace = Math.min(1, (moved / Math.max(dt, 0.001)) * 60)
    now.stride = (now.stride || 0) + moved * 190
    now.pace = damp(now.pace || 0, pace, 10, dt)
    const swing = Math.sin(now.stride) * 0.75 * now.pace
    world.walker.legs[0].rotation.x = swing
    world.walker.legs[1].rotation.x = -swing
    const bob = Math.abs(Math.cos(now.stride)) * 0.05 * now.pace + Math.sin(time.value * 1.8) * 0.008
    const x = v1.x
    const z = v1.z
    g.position.set(x, ground(x, z) + 0.05 + bob, z)
    // looks along the path while walking, turns to the camera at a stop
    const ahead = Math.atan2(v2.x, v2.z) + (want.p < now.p - 0.002 ? Math.PI : 0)
    const toCamera = Math.atan2(camera.position.x - x, camera.position.z - z)
    let turn = (now.pace > 0.12 ? ahead : toCamera) - now.heading
    turn = Math.atan2(Math.sin(turn), Math.cos(turn))
    now.heading += turn * (1 - Math.exp(-6 * dt))
    g.rotation.y = now.heading
    lantern.position.set(x + Math.sin(now.heading) * 0.95, g.position.y + 0.75, z + Math.cos(now.heading) * 0.95)
    if (onWalk && (moved > 0.00002 || first)) onWalk(x, z, p)
  }

  function animate(dt) {
    const t = time.value
    world.crane.arm.rotation.y = -0.9 + Math.sin(t * 0.22) * 0.75
    world.crane.load.position.y = 2.75 + Math.sin(t * 0.31) * 0.7
    world.cutter.position.y = -0.42 + Math.sin(t * 0.8) * 0.05
    world.cutter.rotation.z = Math.sin(t * 0.7) * 0.025
    world.boat.position.y = -0.12 + Math.sin(t * 0.9 + 1) * 0.04
    world.boat.rotation.z = Math.sin(t * 0.8 + 2) * 0.03
    world.sails.forEach((s, i) => {
      const o = s.userData.o || (s.userData.o = [s.position.x, s.position.z])
      const a = t * 0.012 + i
      s.position.x = o[0] + Math.sin(a) * 7
      s.position.z = o[1] + Math.cos(a) * 4
      s.rotation.z = Math.sin(t * 0.8 + i) * 0.05
      s.rotation.x = 0.06 + Math.sin(t * 0.6 + i * 2) * 0.04
    })
    clouds.children.forEach((c, i) => (c.position.x += dt * (0.12 + i * 0.02)) > 75 && (c.position.x = -75))
    // the lighthouse follows the pointer when you stand under it, and turns on its own otherwise
    const at = LIGHT < 0 ? 0 : Math.max(0, 1 - Math.abs(now.p - LIGHT) * 2.4)
    now.beam += dt * 0.35 * (1 - at)
    if (at > 0) {
      const aim = -0.35 + (mouse ? now.px * -1.25 : Math.sin(t * 0.35) * 0.9)
      let d = aim - now.beam
      d = Math.atan2(Math.sin(d), Math.cos(d))
      now.beam += d * (1 - Math.exp(-3 * dt)) * at
    }
    beam.group.rotation.set(0, now.beam, mix(-0.03, now.py * 0.16 - 0.05, at), 'YXZ')
    for (const id in lit) {
      lit[id] = damp(lit[id], hovered && (hovered === id || twin[hovered] === id) ? 1 : 0, 8, dt)
      for (const m of world.marks[id]) {
        m.material.emissive.setRGB(0.32, 0.2, 0.08)
        m.material.emissiveIntensity = lit[id] * mix(0.55, 0.2, sky.uniforms.night.value)
        m.material.color.setScalar(1 + lit[id] * 0.22)
      }
    }
  }

  function render(dt) {
    now.p = Math.abs(want.p - now.p) < 0.0004 ? want.p : damp(now.p, want.p, 5, dt)
    now.px = damp(now.px, want.px, 3.5, dt)
    now.py = damp(now.py, want.py, 3.5, dt)
    if (!drag) {
      now.yaw = damp(now.yaw, 0, 2.2, dt)
      now.pitch = damp(now.pitch, 0, 2.2, dt)
    }
    now.build = damp(now.build, want.build, 6, dt)
    now.drift = damp(now.drift, want.drift, 3, dt)
    now.rooms = want.rooms && want.rooms.map((r, i) => (now.rooms ? damp(now.rooms[i], r, 4, dt) : r))
    if (world.yard) poseYard(world.yard, now.p > YARD + 0.5 ? 1 : 0.34 + now.build * 0.66)
    light(now.p)
    pose(now.p)
    walk(now.p, dt)
    animate(dt)
    sky.uniforms.time.value = water.uniforms.uTime.value = time.value
    // shadows only need refreshing when the sun moved, or now and then for the crane
    if (Math.abs(sunAt - now.p) > 0.002 || ++shadowAge > 5) {
      sunAt = now.p
      shadowAge = 0
      renderer.shadowMap.needsUpdate = true
    }
    renderer.render(scene, camera)
    first = false
  }

  function applyRatio() {
    renderer.setPixelRatio(ratio)
    renderer.setSize(size[0], size[1], false)
  }

  function tick(ms) {
    raf = requestAnimationFrame(tick)
    const real = (ms - last) / 1000
    last = ms
    const dt = Math.min(real, 0.06)
    time.value += dt
    render(dt)
    // no usable graphics chip: hand over to the drawn version of the page
    crawl = real > 0.18 ? crawl + Math.min(real, 1) : 0
    if (crawl > 1 && ratio > 0.8) {
      ratio = 0.8
      crawl = 0
      applyRatio()
    }
    if (crawl > 6) {
      stop()
      onLost?.()
      return
    }
    // give up pixels before giving up smoothness
    if (++frame > 20 && real < 0.5) {
      slow = damp(slow, real > 0.026 ? 1 : 0, 1.5, dt)
      if (slow > 0.75 && ratio > 0.8) {
        ratio = Math.max(0.8, ratio - 0.35)
        slow = 0
        frame = -40
        applyRatio()
      }
    }
  }
  const start = () => {
    if (raf || dead || !reachable.visible || document.hidden) return
    last = performance.now()
    raf = requestAnimationFrame(tick)
  }
  const stop = () => {
    cancelAnimationFrame(raf)
    raf = 0
  }

  /* input */
  const ray = new Ray()
  const hit = new Vector3()
  const ndc = new Vector2()
  function pick(e) {
    const r = canvas.getBoundingClientRect()
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1)
    ray.origin.setFromMatrixPosition(camera.matrixWorld)
    ray.direction.set(ndc.x, ndc.y, 0.5).unproject(camera).sub(ray.origin).normalize()
    let best = null
    let bestD = Infinity
    boxes.forEach(([id, b]) => {
      if (!ray.intersectBox(b, hit)) return
      const d = hit.distanceToSquared(ray.origin)
      if (d < bestD) {
        bestD = d
        best = id
      }
    })
    return best
  }
  function hover(id) {
    if (id === hovered) return
    hovered = id
    canvas.style.cursor = id ? 'pointer' : ''
    onHover?.(id)
  }
  const onMove = (e) => {
    mouse = e.pointerType === 'mouse'
    if (mouse) {
      want.px = (e.clientX / window.innerWidth) * 2 - 1
      want.py = (e.clientY / window.innerHeight) * 2 - 1
    }
    if (drag) {
      now.yaw = Math.max(-75, Math.min(75, drag.yaw - (e.clientX - drag.x) * 0.22))
      now.pitch = e.pointerType === 'touch' ? 0 : Math.max(-14, Math.min(32, drag.pitch + (e.clientY - drag.y) * 0.12))
      drag.far = Math.max(drag.far, Math.hypot(e.clientX - drag.x, e.clientY - drag.y))
    }
  }
  const onCanvasMove = (e) => !drag && e.pointerType !== 'touch' && hover(pick(e))
  const onLeave = () => hover(null)
  const onDown = (e) => {
    if (e.button) return
    drag = { x: e.clientX, y: e.clientY, yaw: now.yaw, pitch: now.pitch, far: 0 }
  }
  const onUp = (e) => {
    if (drag && drag.far < 6 && e.type === 'pointerup' && e.target === canvas) {
      const id = pick(e)
      if (id) onPick?.(id)
    }
    drag = null
  }
  const onVisibility = () => (document.hidden ? stop() : start())
  const onContextLost = (e) => {
    e.preventDefault()
    if (!dead) onLost?.()
  }
  window.addEventListener('pointermove', onMove, { passive: true })
  window.addEventListener('pointerup', onUp)
  window.addEventListener('pointercancel', onUp)
  canvas.addEventListener('pointermove', onCanvasMove, { passive: true })
  canvas.addEventListener('pointerleave', onLeave)
  canvas.addEventListener('pointerdown', onDown)
  canvas.addEventListener('webglcontextlost', onContextLost)
  document.addEventListener('visibilitychange', onVisibility)
  const seen = new IntersectionObserver(([e]) => {
    reachable.visible = e.isIntersecting
    if (e.isIntersecting) start()
    else stop()
  })
  seen.observe(canvas)

  return {
    resize(w, h) {
      size = [w, h]
      ratio = Math.min(window.devicePixelRatio || 1, 2)
      camera.aspect = w / h
      camera.updateProjectionMatrix()
      applyRatio()
      if (!first) render(0.0001)
    },
    // p: the place along the walk; read: how much of that place's card has gone by
    set(p, read) {
      want.p = p
      want.build = Math.round(p) === YARD ? read : p > YARD ? 1 : 0
      want.drift = read
    },
    // on an upright tablet: the share of the screen left free above each card, else null
    rooms(list) {
      want.rooms = list
    },
    jump() {
      now.p = want.p
      now.rooms = null
      now.build = want.build
      render(0.016)
    },
    start,
    // light a landmark from the page, without the name tag at the pointer
    light(id) {
      hovered = id
    },
    dispose() {
      dead = true
      stop()
      seen.disconnect()
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
      window.removeEventListener('pointercancel', onUp)
      canvas.removeEventListener('pointermove', onCanvasMove)
      canvas.removeEventListener('pointerleave', onLeave)
      canvas.removeEventListener('pointerdown', onDown)
      canvas.removeEventListener('webglcontextlost', onContextLost)
      document.removeEventListener('visibilitychange', onVisibility)
      dispose(scene)
      water.bed.dispose()
      sun.shadow.map?.dispose()
      renderer.dispose()
    },
  }
}
