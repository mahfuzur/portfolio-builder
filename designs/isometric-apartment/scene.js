// The live room: an orthographic camera at true isometric, three fixed light values, one window of
// sun, and everything that hops. It draws only while something is moving.
import {
  BackSide, CanvasTexture, Color, Group, LinearFilter, Matrix4, Mesh, MeshBasicMaterial, OrthographicCamera,
  PlaneGeometry, Raycaster, Scene, ShaderMaterial, Vector2, Vector3, Vector4, WebGLRenderer,
} from 'three'
import { geometry } from './kit'
import { SLAB } from './room'

const CAST = 6
const TURN = (20 * Math.PI) / 180
const clamp = (v, a, b) => Math.max(a, Math.min(b, v))
const plain = (hex) => new Color().setStyle(hex, '')

const VERT = `
  attribute vec3 color; uniform mat4 uRoom; varying vec3 vC, vN, vP;
  void main(){
    vC = color;
    mat4 m = uRoom * modelMatrix;
    vN = mat3(m) * normal;
    vec4 p = m * vec4(position, 1.0); vP = p.xyz;
    gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.0);
  }`
const FRAG = `
  varying vec3 vC, vN, vP;
  uniform vec3 uSun, uTable, uLow[${CAST}], uHigh[${CAST}];
  uniform vec4 uHole[2];
  uniform float uDim, uGlow, uFixed;
  float slab(vec3 p, vec3 d, vec3 lo, vec3 hi){
    vec3 a = (lo - p) / d, b = (hi - p) / d;
    vec3 n = min(a, b), f = max(a, b);
    float s = max(max(n.x, n.y), max(n.z, 0.03)), e = min(f.x, min(f.y, f.z));
    return smoothstep(0.0, 0.12, e - s);
  }
  float pane(vec3 p, vec4 h){
    if (h.y <= h.x) return 0.0;
    vec3 at = p - uSun * (p.x / uSun.x);
    float e = 0.02 + p.x * 0.012;
    float m = (h.x + h.y) * 0.5, k = (h.z + h.w) * 0.5;
    float a = smoothstep(h.x + 0.1 - e, h.x + 0.1 + e, at.z) * smoothstep(h.y - 0.1 + e, h.y - 0.1 - e, at.z);
    a *= smoothstep(h.z - e, h.z + e, at.y) * smoothstep(h.w - 0.1 + e, h.w - 0.1 - e, at.y);
    a *= smoothstep(0.045 - e, 0.045 + e, abs(at.z - m)) * smoothstep(0.04 - e, 0.04 + e, abs(at.y - k));
    return a;
  }
  void main(){
    vec3 n = normalize(vN), q = n * n;
    // the three values: tops, faces towards x, faces towards z
    float v = q.y * (n.y > 0.0 ? 1.0 : 0.6) + q.x * (n.x > 0.0 ? 0.79 : 0.74) + q.z * (n.z > 0.0 ? 0.9 : 0.72);
    // plaster and boards are paler in the shade than furniture is
    vec3 low = uFixed > 0.5 ? vec3(0.82, 0.77, 0.71) : vec3(0.52, 0.47, 0.58);
    vec3 c = vC * mix(low, vec3(1.0), (v - 0.5) * 2.0);
    if (uFixed > 0.5 && vP.x > -0.01 && vP.z > -0.01) {
      float corner = max(q.x > 0.5 ? 0.0 : exp(-vP.x * 2.4), q.z > 0.5 ? 0.0 : exp(-vP.z * 2.4));
      if (q.y < 0.5) corner = max(corner, exp(-max(vP.y, 0.0) * 2.4) * 0.6);
      c *= 1.0 - corner * vec3(0.13, 0.13, 0.09);
    }
    float face = dot(n, -normalize(uSun));
    if (face > 0.02 && vP.x > 0.02) {
      float lit = max(pane(vP, uHole[0]), pane(vP, uHole[1])) * smoothstep(0.02, 0.2, face);
      for (int i = 0; i < ${CAST}; i++) if (uHigh[i].y > 0.0) lit *= 1.0 - slab(vP, -uSun, uLow[i], uHigh[i]);
      c = mix(c, min(c * vec3(1.1, 1.1, 1.06) + vec3(0.1, 0.1, 0.09), vec3(1.0)), lit);
    }
    c = mix(c, vec3(1.0), uGlow);
    c = mix(c, uTable * mix(0.86, 1.0, v), uDim);
    gl_FragColor = vec4(c, 1.0);
  }`
const SHADOW = `
  varying vec2 vUv; uniform vec2 uSize; uniform float uSoft, uAlpha;
  void main(){
    vec2 p = abs((vUv - 0.5) * uSize) - (uSize * 0.5 - uSoft * 2.0) ;
    float d = length(max(p, 0.0)) + min(max(p.x, p.y), 0.0);
    float a = 1.0 - smoothstep(-uSoft, uSoft * 1.7, d);
    gl_FragColor = vec4(0.19, 0.13, 0.17, a * a * uAlpha);
  }`

/* ---------- how things move ---------- */

// Down, up by a third of the height, and two wobbles: { y, s } with s the upright stretch. 500ms.
function hop(t, rise) {
  if (t >= 1) return { y: 0, s: 1 }
  if (t < 0.16) return { y: 0, s: 1 - 0.13 * Math.sin((t / 0.16) * Math.PI * 0.5) }
  if (t < 0.56) {
    const u = (t - 0.16) / 0.4
    return { y: rise * 4 * u * (1 - u), s: 0.87 + 0.2 * Math.min(1, u * 4) - 0.07 * u }
  }
  return { y: 0, s: 1 + settle((t - 0.56) / 0.44) }
}
const settle = (u) => (u >= 1 ? 0 : -0.12 * Math.sin(u * Math.PI * 4) * (1 - u) * (1 - u) - 0.03 * (1 - u) * Math.sin(u * Math.PI))
const HOP = 500
const FALL = 330
const LAND = 300

export function createScene({ canvas, model, room, reduced, plateFont, onFrame, onLand, onPick, onHover, onLost }) {
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'low-power' })
  renderer.setClearColor(0, 0)
  const scene = new Scene()
  const camera = new OrthographicCamera(-1, 1, 1, -1, 1, 120)
  const pivot = new Vector3(room.width / 2, 0, room.depth / 2)
  camera.position.copy(pivot).add(new Vector3(40, 40, 40))
  camera.lookAt(pivot)

  // turning goes round the middle of the floor; for right-to-left scripts the room is its own mirror image
  const table = new Group()
  const flat = new Group()
  table.position.copy(pivot)
  flat.matrixAutoUpdate = false
  flat.matrix.makeTranslation(-pivot.x, 0, -pivot.z)
  if (model.rtl) flat.matrix.premultiply(new Matrix4().set(0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1))
  table.add(flat)
  scene.add(table)

  const find = (id) => room.pieces.find((p) => p.id === id)
  const chair = find('armchair')
  const tea = find('tea')
  const coat = find('coat')
  const cast = []
  const castBox = (p, lo, hi) => p && cast.push([new Vector3(...lo).add(new Vector3(...p.at)), new Vector3(...hi).add(new Vector3(...p.at))])
  castBox(chair, [-0.8, 0.2, -0.93], [-0.44, 1.86, 0.93])
  castBox(chair, [-0.7, 0.2, -0.95], [0.75, 1.08, -0.7])
  castBox(chair, [-0.7, 0.2, 0.7], [0.75, 1.08, 0.95])
  castBox(chair, [-0.7, 0.2, -0.8], [0.74, 0.78, 0.8])
  castBox(tea, [-0.62, 0.6, -0.62], [0.62, 0.68, 0.62])
  castBox(coat, [-0.2, 1.3, -0.05], [0.42, 2.6, 0.28])
  while (cast.length < CAST) cast.push([new Vector3(), new Vector3()])

  const holes = room.sun.holes.map((h) => new Vector4(...h))
  while (holes.length < 2) holes.push(new Vector4())
  const shared = {
    uRoom: { value: new Matrix4() },
    uSun: { value: new Vector3(...room.sun.dir) },
    uTable: { value: plain(model.colors.table) },
    uLow: { value: cast.map((c) => c[0]) },
    uHigh: { value: cast.map((c) => c[1]) },
    uHole: { value: holes.slice(0, 2) },
  }
  const made = []
  const keep = (x) => (made.push(x), x)
  const paint = (fixed) =>
    keep(new ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: { ...shared, uDim: { value: 0 }, uGlow: { value: 0 }, uFixed: { value: fixed ? 1 : 0 } } }))
  const shadow = (w, d, soft, alpha) => {
    const size = new Vector2(w + soft * 4, d + soft * 4)
    const m = new Mesh(
      keep(new PlaneGeometry(1, 1).rotateX(-Math.PI / 2)),
      keep(new ShaderMaterial({
        transparent: true, depthWrite: false,
        uniforms: { uSize: { value: size }, uSoft: { value: soft }, uAlpha: { value: alpha } },
        vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: SHADOW,
        side: model.rtl ? BackSide : 0,
      }))
    )
    m.scale.set(size.x, 1, size.y)
    m.renderOrder = 1
    m.userData = { alpha, size }
    return m
  }

  /* what stays put */
  const wallPaint = paint(true)
  flat.add(new Mesh(keep(geometry(room.fixed)), wallPaint))
  const under = shadow(room.width + 0.7, room.depth + 0.7, 0.75, 0.26)
  under.position.set(room.width / 2 + 0.25, -SLAB, room.depth / 2 + 0.25)
  flat.add(under)

  /* the plate by the front door */
  const plate = document.createElement('canvas')
  plate.width = 600
  plate.height = Math.round((600 * room.plate.size[1]) / room.plate.size[0])
  const texture = keep(new CanvasTexture(plate))
  texture.minFilter = LinearFilter
  texture.generateMipmaps = false
  const letters = new Mesh(keep(new PlaneGeometry(...room.plate.size)), keep(new MeshBasicMaterial({ map: texture, transparent: true, toneMapped: false })))
  letters.position.set(room.plate.at[0], room.plate.at[1] + room.plate.size[1] / 2, room.plate.at[2] + 0.004)
  flat.add(letters)
  const letterPlate = () => {
    const g = plate.getContext('2d')
    const { width: w, height: h } = plate
    g.setTransform(1, 0, 0, 1, 0, 0)
    g.clearRect(0, 0, w, h)
    if (model.rtl) g.setTransform(-1, 0, 0, 1, w, 0)
    g.fillStyle = model.colors.wall
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    const lines = model.plate
    let size = lines.length > 1 ? h * 0.42 : h * 0.62
    const font = () => (g.font = `600 ${size}px ${plateFont}`)
    font()
    const widest = Math.max(...lines.map((l) => g.measureText(l).width))
    size *= Math.min(1, (w * 0.86) / widest)
    font()
    lines.forEach((l, i) => g.fillText(l, w / 2, h / 2 + (i - (lines.length - 1) / 2) * size * 1.06 + size * 0.04))
    texture.needsUpdate = true
    wake()
  }

  /* the furniture */
  const ORDER = ['rug', 'mat', 'shelf0', 'shelf1', 'counter', 'desk', 'bench', 'armchair', 'hall', 'lamp', 'frames', 'stool', 'tea', 'box', 'coat', 'plant']
  const things = [] // { id, section, group, ... } for pieces and for the items on them
  const outlineMaterial = keep(new ShaderMaterial({
    // drawn before the furniture, which then covers all of it but the rim
    side: BackSide,
    depthWrite: false,
    uniforms: { uColor: { value: plain(model.colors.accent) } },
    vertexShader: 'void main(){ gl_Position = projectionMatrix * modelViewMatrix * vec4(position + normal * 0.075, 1.0); }',
    fragmentShader: 'uniform vec3 uColor; void main(){ gl_FragColor = vec4(uColor, 1.0); }',
  }))
  const outlined = (mesh) => {
    const o = new Mesh(mesh.geometry, outlineMaterial)
    o.visible = false
    o.renderOrder = 1
    mesh.renderOrder = 2
    o.raycast = () => {}
    mesh.parent.add(o)
    return o
  }
  const make = (p, parent, material, owner) => {
    const group = new Group()
    group.position.set(...p.at)
    parent.add(group)
    const t = { ...p, group, material, owner, height: p.size[1], hopAt: -1, dropAt: -1, out: 0, outTo: 0, turn: 0, base: new Vector3(...p.at), grow: p.grow || 1 }
    if (p.parts.length) {
      t.mesh = new Mesh(keep(geometry(p.parts)), material)
      t.mesh.userData.thing = t
      group.add(t.mesh)
      if (reduced) t.outline = outlined(t.mesh)
    }
    things.push(t)
    return t
  }
  const pieces = room.pieces.map((p) => {
    const material = paint(false)
    const t = make(p, flat, material, null)
    t.rank = ORDER.indexOf(p.id)
    t.dimTo = 0
    if (p.shadow) {
      t.blob = shadow(p.shadow[0], p.shadow[1], 0.17, 0.3)
      t.blob.position.set(p.at[0] + 0.05, 0.012 + p.at[1], p.at[2] + 0.05)
      flat.add(t.blob)
    }
    t.kids = p.items.map((k) => make(k, t.group, material, t))
    return t
  })
  pieces.sort((a, b) => a.rank - b.rank)

  /* ---------- state ---------- */
  let raf = 0
  let last = 0
  let dead = false
  let open = null // section
  let held = null // the project taken off its shelf
  let active = null // the item its card is showing
  let angle = 0
  let speed = 0
  let drag = null
  let hover = null
  let arriving = false
  let wallDim = 0

  const now = () => performance.now()
  const ask = () => {
    if (!raf && !dead && !document.hidden) raf = requestAnimationFrame(tick)
  }
  function wake() {
    if (!raf) last = now()
    ask()
  }

  const matrices = () => {
    table.rotation.y = angle
    table.updateMatrixWorld(true)
    shared.uRoom.value.copy(flat.matrixWorld).invert()
  }

  // one step for one thing; true while it is still moving
  function step(t, time, dt) {
    let busy = false
    let y = 0
    let s = 1
    let shown = true
    if (t.dropAt >= 0) {
      const e = time - t.dropAt
      if (e < 0) {
        shown = false
        busy = true
      } else if (e < FALL) {
        const u = e / FALL
        y = (t.owner ? 1.1 : 5.2) * (1 - u * u)
        s = 1.04
        busy = true
      } else if (e < FALL + LAND) {
        s = 1 + settle((e - FALL) / LAND) * (t.flat ? 0 : 1)
        busy = true
        if (!t.landed) land(t)
      } else {
        if (!t.landed) land(t)
        t.dropAt = -1
      }
    }
    if (t.hopAt >= 0) {
      const u = (time - t.hopAt) / HOP
      const h = hop(u, t.height * (t.owner ? 0.5 : 0.33))
      y += h.y
      s *= h.s
      if (u >= 1) t.hopAt = -1
      else busy = true
    }
    // coming off the shelf, sliding out of the stack, or going back
    if (t.out !== t.outTo) {
      const way = Math.sign(t.outTo - t.out)
      t.out = reduced ? t.outTo : clamp(t.out + (way * dt) / (t.section === 'projects' ? 430 : 200), Math.min(t.out, t.outTo), Math.max(t.out, t.outTo))
      if (t.out === t.outTo && !reduced) t.settleAt = time
      busy = true
    }
    if (t.settleAt) {
      const u = (time - t.settleAt) / LAND
      if (u >= 1) t.settleAt = 0
      else {
        s *= 1 + settle(u) * 1.5
        busy = true
      }
    }
    const o = t.out * t.out * (3 - 2 * t.out)
    let x = 0
    let z = 0
    let big = t.grow
    if (t.owner && o) {
      if (t.section === 'projects') {
        const arc = Math.sin(t.out * Math.PI)
        z = 1.55 * o
        y += (Math.max(0.3, 1.75 - t.base.y) * o) + arc * 0.35
        big *= 1 + 1.15 * o
        t.group.rotation.y = o * Math.PI * 2
      } else if (t.drawer) z = 0.6 * o
      else if (t.section === 'experience') z = 0.42 * o
      else if (t.section === 'education') {
        z = 0.1 * o
        big *= 1 + 0.08 * o
      } else y += 0.22 * o
    }
    t.group.visible = shown
    t.group.position.set(t.base.x + x, t.base.y + y, t.base.z + z)
    const wide = big / Math.sqrt(Math.max(0.5, s))
    if (t.id === 'frames') t.group.scale.setScalar(1)
    else t.group.scale.set(wide, s * big, t.section === 'education' ? big : wide)
    if (t.blob) {
      t.blob.visible = shown
      const lift = clamp(y / 3, 0, 1)
      t.blob.material.uniforms.uAlpha.value = t.blob.userData.alpha * (1 - lift) * (1 - t.material.uniforms.uDim.value * 0.6)
      const k = 1 + lift * 0.35
      t.blob.scale.set(t.blob.userData.size.x * k, 1, t.blob.userData.size.y * k)
    }
    return busy
  }

  function land(t) {
    t.landed = true
    if (!t.owner && t.section) onLand?.(t.section)
  }

  const ease = (u, to, dt) => {
    const d = to - u.value
    if (Math.abs(d) < 0.004 || reduced) {
      u.value = to
      return false
    }
    u.value += d * (1 - Math.exp(-dt / 70))
    return true
  }

  function tick() {
    raf = 0
    const time = now()
    const dt = Math.min(50, time - last)
    last = time
    let busy = false
    for (const t of things) if (step(t, time, dt)) busy = true
    for (const p of pieces) {
      if (ease(p.material.uniforms.uDim, p.dimTo, dt)) busy = true
      if (ease(p.material.uniforms.uGlow, hover && hover === p.section && p.section !== open ? 0.13 : 0, dt)) busy = true
    }
    if (ease(wallPaint.uniforms.uDim, wallDim, dt)) busy = true
    if (!drag && (angle || speed)) {
      // back to square like a card held by a spring
      speed += (-angle * 0.00018 - speed * 0.014) * dt
      angle += speed * dt
      if (Math.abs(angle) < 0.0006 && Math.abs(speed) < 0.00002) angle = speed = 0
      else busy = true
    }
    if (arriving && !busy) arriving = false
    draw()
    if (busy || drag) ask()
  }

  function draw() {
    matrices()
    renderer.render(scene, camera)
    onFrame?.()
  }

  /* ---------- picking and turning ---------- */
  const ray = new Raycaster()
  const spot = new Vector2()
  const meshes = things.filter((t) => t.mesh).map((t) => t.mesh)
  const solid = flat.children[0]
  const at = (e) => {
    const r = canvas.getBoundingClientRect()
    spot.set(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2)
    ray.setFromCamera(spot, camera)
    const hit = ray.intersectObjects([...meshes, solid], false).find((h) => h.object.visible && h.object.parent.visible)
    return hit && hit.object !== solid ? hit.object.userData.thing : null
  }
  const down = (e) => {
    if (e.button || !e.isPrimary) return
    drag = { x: e.clientX, y: e.clientY, from: angle, moved: false }
    canvas.setPointerCapture(e.pointerId)
  }
  const move = (e) => {
    if (drag) {
      const dx = e.clientX - drag.x
      if (Math.hypot(dx, e.clientY - drag.y) > 6) drag.moved = true
      if (drag.moved && !still && !reduced) {
        // stiffer and stiffer up to twenty degrees
        angle = TURN * Math.tanh((drag.from + dx * 0.0035) / TURN)
        speed = 0
        wake()
      }
      return
    }
    if (e.pointerType !== 'mouse') return
    const t = at(e)
    canvas.style.cursor = t?.section ? 'pointer' : still || reduced ? '' : 'grab'
    setHover(t?.section || null)
    onHover?.(t?.section || null)
  }
  const up = (e) => {
    if (!drag) return
    const { moved } = drag
    drag = null
    wake()
    if (moved || e.type === 'pointercancel') return
    skip()
    const t = at(e)
    if (t && !t.section) return bump(t)
    onPick?.(t ? t.section : null, t && t.index >= 0 ? t.index : -1)
  }
  const leave = () => {
    if (drag) return
    setHover(null)
    onHover?.(null)
  }
  const lost = (e) => {
    e.preventDefault()
    onLost?.()
  }
  const seen = () => (document.hidden ? (cancelAnimationFrame(raf), (raf = 0)) : wake())
  canvas.addEventListener('pointerdown', down)
  canvas.addEventListener('pointermove', move)
  canvas.addEventListener('pointerup', up)
  canvas.addEventListener('pointercancel', up)
  canvas.addEventListener('pointerleave', leave)
  canvas.addEventListener('webglcontextlost', lost)
  document.addEventListener('visibilitychange', seen)

  let still = false // on a phone the model keeps one angle
  const bump = (t) => {
    if (reduced) return
    t.hopAt = now()
    wake()
  }
  function setHover(section) {
    if (hover === section) return
    hover = section
    wake()
  }

  // the furniture drops in, one piece after another; what stands on a piece follows it
  function arrive() {
    if (reduced) return finish()
    arriving = true
    const t0 = now() + 120
    pieces.forEach((p, i) => {
      p.dropAt = t0 + i * 105
      p.kids.forEach((k) => {
        const n = Math.max(k.index, 0)
        k.dropAt = p.dropAt + FALL + 60 + n * Math.min(45, 500 / p.kids.length)
      })
    })
    wake()
  }
  function finish() {
    for (const t of things) {
      t.dropAt = -1
      if (!t.landed) land(t)
    }
    arriving = false
    wake()
  }
  function skip() {
    if (arriving) finish()
  }

  const itemOf = (section, index) => things.find((t) => t.owner && t.section === section && t.index === index)

  const api = {
    arrive,
    finish,
    skip,
    setHover,
    letterPlate,
    get busy() {
      return Boolean(raf)
    },
    resize(view) {
      still = view.still
      renderer.setPixelRatio(clamp(window.devicePixelRatio || 1, 1, 2))
      renderer.setSize(view.w, view.h, false)
      camera.left = -view.cx / view.s
      camera.right = (view.w - view.cx) / view.s
      camera.top = view.cy / view.s
      camera.bottom = -(view.h - view.cy) / view.s
      camera.updateProjectionMatrix()
      matrices()
      if (raf) cancelAnimationFrame(raf)
      raf = 0
      tick()
    },
    // which section is open; choosing it makes its furniture hop
    open(section) {
      if (section === open) return
      open = section
      for (const p of pieces) {
        p.dimTo = section && p.section !== section ? 0.66 : 0
        if (section && p.section === section) {
          if (reduced) continue
          p.hopAt = now()
        }
      }
      wallDim = section ? 0.34 : 0
      if (reduced)
        for (const t of things) if (t.outline) t.outline.visible = Boolean(section) && t.section === section && !(t.owner && section === 'projects')
      if (!section) {
        api.hold(-1)
        api.show(null, -1)
      }
      wake()
    },
    // take a project off its shelf, or put it back
    hold(index) {
      const t = index >= 0 ? itemOf('projects', index) : null
      if (held && held !== t) held.outTo = 0
      held = t || null
      if (held) held.outTo = 1
      if (!t && index >= 0) {
        const box = pieces.find((p) => p.id === 'box')
        if (box) bump(box)
      }
      wake()
      return Boolean(t)
    },
    // the item that the card is showing
    show(section, index) {
      const t = section && index >= 0 ? itemOf(section, index) : null
      if (t === active) return
      if (active && !active.drawer) active.outTo = 0
      active = t || null
      if (active) {
        active.outTo = 1
        if (!active.drawer) bump(active)
      }
      wake()
    },
    drawer(isOut) {
      const t = things.find((k) => k.drawer)
      if (t) {
        t.outTo = isOut ? 1 : 0
        wake()
      }
    },
    // a point of the flat on the screen
    project(p) {
      const v = new Vector3(...p).applyMatrix4(flat.matrixWorld).project(camera)
      return [((v.x + 1) / 2) * canvas.clientWidth, ((1 - v.y) / 2) * canvas.clientHeight]
    },
    heldAt: () => held && [held.owner.base.x + held.base.x, held.owner.base.y + held.base.y + Math.max(0.3, 1.75 - held.base.y) + 0.75 * held.grow, held.owner.base.z + held.base.z + 1.55],
    dispose() {
      dead = true
      cancelAnimationFrame(raf)
      canvas.removeEventListener('pointerdown', down)
      canvas.removeEventListener('pointermove', move)
      canvas.removeEventListener('pointerup', up)
      canvas.removeEventListener('pointercancel', up)
      canvas.removeEventListener('pointerleave', leave)
      canvas.removeEventListener('webglcontextlost', lost)
      document.removeEventListener('visibilitychange', seen)
      made.forEach((x) => x.dispose())
      renderer.dispose()
    },
  }
  return api
}
