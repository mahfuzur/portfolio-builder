// The table: plate, name wall, six models and their heaps, one camera.
// Nothing is drawn unless something moves, and nothing moves while the page is hidden.
import * as THREE from 'three'
import { PLATE, PLOTS, bounds } from './shapes'
import { heap } from './heap'
import { inkOn } from './colors'
import { isRtl } from './model'
import { labelMesh, partGeometry, plateTexture, studGeometry, textTexture } from './mesh'

const THICK = 0.7 // of the plate; the table lies this far below it
const EDGE = PLATE / 2
const HOME = (24 * Math.PI) / 180
const TILT = (41 * Math.PI) / 180
const FOV = 24
// where the loose bricks of each model lie: beside the plate, or in front of it, but never before the name
const HEAP = { w: 5.2, d: 4.2 }
const [SIDE, FRONT] = [EDGE + 6, EDGE + 6]
const HEAPS = { about: [-SIDE, -10.5], experience: [SIDE, -9.5], education: [-SIDE, 0.4], skills: [SIDE, 1.2], projects: [-SIDE, 11], contact: [8.5, FRONT] }
const NEAR = 1.6 // studs: how close a dragged brick has to be let go

const ease = (t) => 1 - (1 - t) ** 3
const smooth = (t) => t * t * (3 - 2 * t)
const mixn = (a, b, t) => a + (b - a) * t
// a push that dies away: 0 at the start, down, up, down less, still at the end
const ring = (t) => Math.exp(-5.2 * t) * Math.cos(t * 17) * (1 - t)

export function createScene(canvas, { model, font, calm, on }) {
  const { colors, rtl } = model
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true })
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1))
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFShadowMap
  renderer.shadowMap.autoUpdate = false
  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(FOV, 1, 10, 400)

  /* ---- light ---- */
  // a plain white room with two bright panels, seen only as a shine on the bricks
  const room = new THREE.Scene()
  const lit = (w, h, x, y, z, v) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(v, v, v), side: THREE.DoubleSide }))
    m.position.set(x, y, z)
    m.lookAt(0, 0, 0)
    room.add(m)
  }
  room.background = new THREE.Color(0.5, 0.52, 0.55)
  lit(9, 5, -7, 9, 5, 5)
  lit(5, 7, 10, 5, -3, 2.6)
  lit(30, 30, 0, -8, 0, 0.75)
  const pmrem = new THREE.PMREMGenerator(renderer)
  const env = pmrem.fromScene(room, 0.03)
  pmrem.dispose()
  room.traverse((o) => {
    o.geometry?.dispose()
    o.material?.dispose()
  })
  scene.environment = env.texture
  scene.environmentIntensity = 0.5
  const flip = rtl ? -1 : 1
  const sun = new THREE.DirectionalLight('#fffaf0', 2.15)
  sun.position.set(-17 * flip, 34, 17)
  sun.castShadow = true
  sun.shadow.mapSize.set(2048, 2048)
  sun.shadow.normalBias = 0.05
  sun.shadow.bias = -0.0004
  sun.shadow.radius = 4
  Object.assign(sun.shadow.camera, { left: -31, right: 31, top: 26, bottom: -26, near: 5, far: 90 })
  scene.add(sun, new THREE.HemisphereLight('#ffffff', '#dfe6df', 0.5))

  /* ---- table and plate ---- */
  const plastic = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.27 })
  const table = new THREE.Mesh(new THREE.PlaneGeometry(300, 300), new THREE.ShadowMaterial({ opacity: 0.17 }))
  table.rotation.x = -Math.PI / 2
  table.position.y = -THICK
  table.receiveShadow = true
  scene.add(table)

  const slab = new THREE.Mesh(partGeometry([{ kind: 'box', x: -EDGE, y: -THICK, z: -EDGE, w: PLATE, h: THICK, d: PLATE, c: 'plate' }], colors, [0, 0, 0]), plastic)
  slab.castShadow = slab.receiveShadow = true
  const skin = plateTexture(colors.plate)
  skin.repeat.set(PLATE, PLATE)
  const face = new THREE.Mesh(new THREE.PlaneGeometry(PLATE - 0.2, PLATE - 0.2), new THREE.MeshStandardMaterial({ map: skin, roughness: 0.4 }))
  const uv = face.geometry.attributes.uv
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * (1 - 0.2 / PLATE) + 0.1 / PLATE, uv.getY(i) * (1 - 0.2 / PLATE) + 0.1 / PLATE)
  face.rotation.x = -Math.PI / 2
  face.position.y = -0.015
  face.receiveShadow = true
  const pips = new THREE.InstancedMesh(studGeometry(12), new THREE.MeshStandardMaterial({ roughness: 0.3 }), PLATE * PLATE)
  pips.receiveShadow = true
  const spot = new THREE.Matrix4()
  for (let i = 0; i < PLATE * PLATE; i++) pips.setMatrixAt(i, spot.makeTranslation((i % PLATE) - EDGE + 0.5, -0.02, Math.floor(i / PLATE) - EDGE + 0.5))
  scene.add(slab, face, pips)

  const plots = model.sections.map((s) => ({ ...PLOTS[s.key], x: PLOTS[s.key].x * flip }))
  const tint = { plate: new THREE.Color(colors.plate), white: new THREE.Color('#ffffff'), on: new THREE.Color(colors.yellow) }
  // a plot is marked by the ring of studs round it
  function paintPips(active) {
    for (let i = 0; i < PLATE * PLATE; i++) {
      const [x, z] = [(i % PLATE) - EDGE, Math.floor(i / PLATE) - EDGE]
      let c = tint.plate
      plots.forEach((p, k) => {
        const [a, b] = [x - (p.x - p.w / 2), z - (p.z - p.d / 2)]
        if (a < 0 || b < 0 || a >= p.w || b >= p.d) return
        if (a === 0 || b === 0 || a === p.w - 1 || b === p.d - 1) c = k === active ? tint.on : tint.white
      })
      pips.setColorAt(i, c)
    }
    pips.instanceColor.needsUpdate = true
  }

  /* ---- the name ---- */
  const letters = []
  let doubled = false // a long name stands on two rows of tiles
  {
    const probe = document.createElement('canvas').getContext('2d')
    probe.font = `600 100px ${font}`
    const wide = (t) => probe.measureText(t).width / 100
    const words = model.name.split(/\s+/)
    let rows = [model.name]
    let em = Math.min(2.75, 26 / wide(model.name))
    // a name that would come out small on one row of tiles is set on two
    if (em < 1.7) {
      const splits = words.slice(1).map((_, i) => [words.slice(0, i + 1).join(' '), words.slice(i + 1).join(' ')])
      const across = (two) => Math.max(...two.map(wide))
      const even = splits.sort((a, b) => across(a) - across(b))[0]
      const size = even ? Math.min(1.7, 26 / across(even)) : 0
      if (size > em * 1.15) [rows, em] = [even, size]
    }
    doubled = rows.length > 1
    const long = Math.min(28, Math.max(12, Math.ceil((Math.max(...rows.map(wide)) * em + 1.4) / 4) * 4))
    const slope = Math.max(1.6, rows.length * em * 1.18 + 0.2)
    const courses = Math.max(1, Math.round((slope * (rows.length > 1 ? 0.4 : 0.5)) / 0.8))
    const high = Math.min(courses * 0.8, slope * 0.9)
    const deep = Math.sqrt(slope * slope - high * high)
    const front = EDGE - 0.4
    const back = front - deep - 1
    const shapes = []
    for (let c = 0; c < courses; c++) {
      const y = (high / courses) * c
      const cuts = c % 2 ? [0, 2] : [0]
      for (let x = c % 2 ? 2 : 4; x < long; x += 4) if (!cuts.includes(x)) cuts.push(x)
      cuts.push(long)
      for (let i = 0; i + 1 < cuts.length; i++) shapes.push({ kind: 'box', x: cuts[i] - long / 2, y, z: back, w: cuts[i + 1] - cuts[i], h: high / courses, d: 1, c: 'white', studs: c === courses - 1 })
    }
    for (let x = 0; x < long; x += 4) shapes.push({ kind: 'wedge', x: x - long / 2, y: 0, z: back + 1, w: 4, h: high - 0.12, d: deep - 0.1, c: 'white', dir: 'front' })
    const base = new THREE.Mesh(partGeometry(shapes, colors, [0, 0, 0]), plastic)
    base.castShadow = base.receiveShadow = true
    scene.add(base)
    // the print runs across all the tiles; each tile shows its slice of it
    const print = textTexture(rows, long, slope, colors.ink, { font, rtl, px: Math.min(96, 4000 / long) })
    const lie = -(Math.PI / 2 - Math.atan2(high, deep))
    const n = long / 2
    for (let i = 0; i < n; i++) {
      const g = new THREE.Group()
      const row = slope / rows.length
      const tiles = rows.map((_, r) => ({ kind: 'box', x: -1, y: r * row - slope / 2, z: -0.31, w: 2, h: row - 0.02, d: 0.31, c: 'white' }))
      const m = new THREE.Mesh(partGeometry(tiles, colors, [0, 0, 0]), plastic)
      m.castShadow = m.receiveShadow = true
      const pg = new THREE.PlaneGeometry(2, slope)
      const u = pg.attributes.uv
      for (let k = 0; k < u.count; k++) u.setX(k, (i + u.getX(k)) / n)
      const p = new THREE.Mesh(pg, new THREE.MeshLambertMaterial({ map: print, transparent: true, polygonOffset: true, polygonOffsetFactor: -2 }))
      p.position.z = 0.006
      p.receiveShadow = true
      g.add(m, p)
      g.rotation.x = lie
      const at = [i * 2 + 1 - long / 2, high / 2 + 0.16, back + 1 + deep / 2 + 0.1]
      g.position.set(...at)
      scene.add(g)
      letters.push({ g, y: at[1] })
    }
  }

  /* ---- signs in front of the plots ---- */
  const signs = model.sections.map((s, k) => {
    const p = plots[k]
    const em = 1.02
    const probe = document.createElement('canvas').getContext('2d')
    probe.font = `600 100px ${font}`
    const words = `${s.number}  ${s.title}`
    const w = Math.ceil((probe.measureText(words).width / 100) * em + 0.9)
    const d = 1.5
    const edge = p.w / 2
    const mid = Math.max(-EDGE + 0.6 + w / 2, Math.min(EDGE - 0.6 - w / 2, p.x - flip * (edge - w / 2)))
    const z = p.z + p.d / 2 + 0.25
    // behind the higher wall of a long name the front signs stand on a brick, to be seen over it
    const h = doubled && z > 6 ? 1.3 : 0.42
    const g = new THREE.Group()
    const tile = new THREE.Mesh(partGeometry([{ kind: 'box', x: -w / 2, y: 0, z: 0, w, h, d, c: 'white' }], colors, [0, 0, 0]), plastic)
    tile.castShadow = tile.receiveShadow = true
    const print = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.3, d - 0.3), new THREE.MeshLambertMaterial({ map: textTexture(words, w - 0.3, d - 0.3, colors.ink, { font, px: 80 }), transparent: true, polygonOffset: true, polygonOffsetFactor: -2 }))
    print.rotation.x = -Math.PI / 2
    print.position.set(0, h + 0.01, d / 2)
    g.add(tile, print)
    g.position.set(mid, 0, z)
    tile.userData = { key: s.key, sign: true }
    scene.add(g)
    return tile
  })

  /* ---- models and heaps ---- */
  const sections = model.sections.map((s, k) => {
    const plot = plots[k]
    const [heapX, heapZ] = [HEAPS[s.key][0] * flip, HEAPS[s.key][1]]
    const built = new THREE.Group() // bricks in place, which may jump together
    const loose = new THREE.Group()
    built.position.set(plot.x, 0, plot.z)
    loose.position.copy(built.position)
    scene.add(built, loose)
    const spots = heap(s.parts, s.number * 13 + s.parts.length, HEAP.w, HEAP.d)
    const hx = heapX - plot.x
    const hz = heapZ - plot.z
    const parts = s.parts.map((p, i) => {
      const { lo, hi } = bounds(p.shapes)
      const pivot = [(lo[0] + hi[0]) / 2, lo[1], (lo[2] + hi[2]) / 2]
      const node = new THREE.Group()
      const halves = p.apart ? [-1, 1] : [0]
      const pieces = halves.map((h) => {
        const piece = new THREE.Group()
        const mine = p.shapes.filter((x) => !h || x.side === h)
        const mesh = new THREE.Mesh(partGeometry(mine.filter((x) => !x.role), colors, pivot), plastic)
        mesh.castShadow = mesh.receiveShadow = true
        mesh.userData = { key: s.key, i }
        piece.add(mesh)
        for (const l of mine) {
          if (l.kind !== 'label') continue
          const t = textTexture(l.text, l.w > l.d ? l.w : l.d, l.h, inkOn(colors[l.c]), { font, rtl: isRtl(l.text) })
          if (t) piece.add(labelMesh(l, t, pivot))
        }
        node.add(piece)
        return { piece, h }
      })
      const part = { node, pieces, key: s.key, i, shapes: p.shapes, seat: { x: pivot[0], y: pivot[1], z: pivot[2], yaw: 0, flat: 0, near: 0 }, size: [hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]] }
      for (const role of ['letter', 'flap']) {
        const x = p.shapes.find((q) => q.role === role)
        if (!x) continue
        // hinged along its lower edge
        const hinge = [x.x + x.w / 2, x.y, x.z]
        const m = new THREE.Mesh(partGeometry([x], colors, hinge), plastic)
        m.castShadow = m.receiveShadow = true
        m.position.set(hinge[0] - pivot[0], hinge[1] - pivot[1], hinge[2] - pivot[2])
        m.userData = { key: s.key, i, flap: role === 'flap', home: m.position.clone() }
        pieces[0].piece.add(m)
        part[role] = m
      }
      const [x, y, z, yaw] = spots[i]
      part.rest = { x: hx + x, y: y - THICK, z: hz + z, yaw, flat: 0, near: 1 }
      part.pose = { ...part.rest }
      loose.add(node)
      return part
    })
    const high = Math.max(...parts.map((p) => p.rest.y + p.size[1]))
    // the ground the heap really covers, so the picture is no wider than it has to be
    const reach = parts.map(({ rest: r, size: [w, , d] }) => {
      const [c, n] = [Math.abs(Math.cos(r.yaw)), Math.abs(Math.sin(r.yaw))]
      const [ex, ez] = [(w * c + d * n) / 2, (w * n + d * c) / 2]
      return [plot.x + r.x - ex, plot.x + r.x + ex, plot.z + r.z - ez, plot.z + r.z + ez]
    })
    const ground = [0, 1, 2, 3].map((k) => Math[k % 2 ? 'max' : 'min'](...reach.map((r) => r[k])))
    const tall = Math.max(...parts.map((p) => p.seat.y + p.size[1]))
    return { ...s, plot, heapX, heapZ, built, loose, parts, hx, hz, high, ground, tall, placed: 0, shown: 0, open: 0 }
  })
  const find = (key) => sections.find((s) => s.key === key)

  function set(part) {
    const p = part.pose
    part.node.position.set(p.x, p.y, p.z)
    part.node.rotation.y = p.yaw
    part.node.scale.set(1 + p.flat * 0.45, 1 - p.flat, 1 + p.flat * 0.45)
    for (const { piece, h } of part.pieces) piece.position.x = -h * 1.7 * p.near
  }
  sections.forEach((s) => s.parts.forEach(set))

  // where the next brick is held out: squared up, just above its heap
  const held = (s, part) => ({ x: s.hx - (Math.abs(s.heapX) > EDGE ? Math.sign(s.heapX) * 0.9 : 0), y: Math.max(1.2, Math.max(-THICK, ...s.parts.slice(part.i + 1).map((p) => p.rest.y + p.size[1])) + 0.9), z: s.hz + 1.1, yaw: 0, flat: 0, near: 0.55 })

  /* ---- the place it goes ---- */
  const ghost = new THREE.Group()
  const ghostFill = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.34, depthWrite: false })
  const ghostLine = new THREE.LineBasicMaterial({ color: colors.ink, transparent: true, opacity: 0.6 })
  scene.add(ghost)
  function clearGhost() {
    for (const m of [...ghost.children]) {
      m.geometry.dispose()
      ghost.remove(m)
    }
  }
  function showGhost(s) {
    clearGhost()
    const part = s && s.parts[s.placed]
    if (!part) return
    for (const b of part.shapes.filter((x) => x.kind !== 'label' && !x.role && Math.min(x.w, x.h, x.d) > 0.3)) {
      const g = partGeometry([{ ...b, studs: false }], colors, [0, 0, 0])
      const fill = new THREE.Mesh(g, ghostFill)
      const line = new THREE.LineSegments(b.kind === 'box' ? new THREE.EdgesGeometry(new THREE.BoxGeometry(b.w, b.h, b.d).translate(b.x + b.w / 2, b.y + b.h / 2, b.z + b.d / 2)) : new THREE.EdgesGeometry(g, 50), ghostLine)
      fill.renderOrder = 2
      ghost.add(fill, line)
    }
    ghost.position.set(s.plot.x, 0.02, s.plot.z)
  }

  /* ---- time ---- */
  const tasks = new Map()
  let frame = 0
  let last = 0
  let off = false
  let asleep = false
  let dirty = true
  function wake() {
    dirty = true
    if (!frame && !asleep && !off) {
      last = performance.now()
      frame = requestAnimationFrame(tick)
    }
  }
  // run(t) from 0 to 1 over ms, after a wait; a new task under the same name replaces the old one
  function task(name, ms, run, { wait = 0, done } = {}) {
    if (calm) {
      tasks.delete(name)
      run(1)
      done?.()
      return wake()
    }
    tasks.set(name, { left: wait, at: 0, ms, run, done })
    wake()
  }
  function tick(now) {
    frame = 0
    const step = Math.min(120, now - last)
    last = now
    for (const [name, t] of [...tasks]) {
      if (tasks.get(name) !== t) continue
      let use = step
      if (t.left > 0) {
        t.left -= step
        if (t.left > 0) continue
        use = -t.left
        t.left = 0
      }
      t.at = Math.min(t.ms, t.at + use)
      t.run(t.at / t.ms)
      if (t.at >= t.ms) {
        if (tasks.get(name) === t) tasks.delete(name)
        t.done?.()
      }
    }
    draw()
    if (tasks.size && !asleep && !off) frame = requestAnimationFrame(tick)
  }
  function draw() {
    if (off || !view) return
    aim()
    renderer.shadowMap.needsUpdate = true
    renderer.render(scene, camera)
    dirty = false
  }

  /* ---- camera ---- */
  let view = null // canvas size and the part of it nothing covers
  let look = { az: HOME * flip, from: null, to: { key: null }, t: 1 }
  let turned = 0
  const corners = (x0, x1, y0, y1, z0, z1) => [x0, x1].flatMap((x) => [y0, y1].flatMap((y) => [z0, z1].map((z) => [x, y, z])))
  // what a view has to show: a shot is taken once, so the camera glides when bricks are used up
  const shoot = (key) => ({ key, left: Object.fromEntries(sections.map((s) => [s.key, s.placed < s.parts.length])) })
  function everything(shot) {
    const narrow = view.fw < 560
    const pts = corners(-EDGE, EDGE, -THICK, 0, -EDGE, EDGE)
    // bricks still lying about are in the picture; on a phone, a full set may run off it: the plate matters more
    for (const s of sections) {
      if ((narrow && sections.length > 2) || !shot.left[s.key]) continue
      const [x0, x1, z0, z1] = s.ground
      const [mx, mz] = [(x0 + x1) / 2, (z0 + z1) / 2]
      // a rough box: its corners are empty table, and may be cut off
      pts.push(...corners(x0, x1, -THICK, s.high, mz, mz), ...corners(mx, mx, -THICK, s.high, z0, z1))
    }
    for (const s of sections) pts.push(...corners(s.plot.x - 3, s.plot.x + 3, s.tall, s.tall, s.plot.z - 1, s.plot.z + 1))
    return pts
  }
  function close(s, shot) {
    const { plot: p, tall, high, heapX: x, heapZ: z } = s
    return [
      ...corners(p.x - p.w / 2, p.x + p.w / 2, 0, 0, p.z - p.d / 2, p.z + p.d / 2 + 2),
      ...corners(p.x - p.w / 2 + 1, p.x + p.w / 2 - 1, tall + 1, tall + 1, p.z - 1, p.z + 1),
      ...(shot.left[s.key] ? corners(x - 3.6, x + 3.6, -THICK, Math.max(3.5, high + 1), z - 2.5, z + 2.8) : []),
    ]
  }
  // the nearest place from which every point is inside the free part of the picture
  function fit(pts, az) {
    const f = [-Math.sin(az) * Math.cos(TILT), -Math.sin(TILT), -Math.cos(az) * Math.cos(TILT)]
    const r = [Math.cos(az), 0, -Math.sin(az)]
    const u = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]]
    const ty = Math.tan((FOV * Math.PI) / 360) * 0.94
    const tx = (Math.tan((FOV * Math.PI) / 360) * view.fw) / view.fh * 0.96
    const dot = (a, p) => a[0] * p[0] + a[1] * p[1] + a[2] * p[2]
    let [a0, a1, b0, b1] = [Infinity, -Infinity, Infinity, -Infinity]
    for (const p of pts) {
      const [a, b, c] = [dot(r, p), dot(u, p), dot(f, p)]
      a0 = Math.min(a0, a + c * tx)
      a1 = Math.max(a1, a - c * tx)
      b0 = Math.min(b0, b + c * ty)
      b1 = Math.max(b1, b - c * ty)
    }
    const C = Math.min((a0 - a1) / (2 * tx), (b0 - b1) / (2 * ty))
    const [A, B] = [(a0 + a1) / 2, (b0 + b1) / 2]
    return { at: [0, 1, 2].map((i) => r[i] * A + u[i] * B + f[i] * C), f }
  }
  function stand(shot, az) {
    if (shot.mid) {
      const [a, b] = [stand(shot.from, az), stand(shot.to, az)]
      return { at: a.at.map((v, i) => mixn(v, b.at[i], shot.mid)), f: a.f }
    }
    const all = fit(everything(shot), az)
    const s = shot.key && find(shot.key)
    if (!s) return all
    const one = fit(close(s, shot), az)
    const lean = view.fw < 560 ? 0.94 : view.fw < 860 ? 0.8 : 0.7
    // from the other sides there is more in the way, so the camera keeps its distance
    const round = 1 - 0.5 * Math.min(1, Math.abs(az - HOME * flip) / (Math.PI / 2))
    return { at: all.at.map((v, i) => mixn(v, one.at[i], lean * round)), f: all.f }
  }
  function glide(ms = 720) {
    // caught half way, the new move starts from where the camera is
    const from = look.t < 1 && look.from ? { mid: Math.max(0.001, smooth(look.t)), from: look.from.mid ? look.from.to : look.from, to: look.to } : look.to
    look = { ...look, from, to: shoot(active), t: 0 }
    task('look', ms, (t) => {
      look.t = t
    })
  }
  function aim() {
    const b = stand(look.to, look.az)
    const a = look.t < 1 ? stand(look.from, look.az) : b
    const t = smooth(look.t)
    const at = a.at.map((v, i) => mixn(v, b.at[i], t))
    camera.position.set(...at)
    camera.lookAt(at[0] + b.f[0], at[1] + b.f[1], at[2] + b.f[2])
    camera.aspect = view.fw / view.fh
    camera.setViewOffset(view.fw, view.fh, -view.fx, -view.fy, view.w, view.h)
    camera.updateMatrixWorld()
  }

  /* ---- bricks on the move ---- */
  let active = null
  const nameOf = (p) => `${p.key}:${p.i}`
  function fly(part, to, ms, { lift = 2.2, wait = 0, done, hop = false } = {}) {
    const from = { ...part.pose }
    // turn the short way round
    const spin = Math.atan2(Math.sin(to.yaw - from.yaw), Math.cos(to.yaw - from.yaw))
    task(
      nameOf(part),
      ms,
      (t) => {
        const e = smooth(t)
        const p = part.pose
        p.x = mixn(from.x, to.x, e)
        p.z = mixn(from.z, to.z, e)
        p.y = mixn(from.y, to.y, e) + Math.sin(Math.PI * t) * lift
        p.yaw = t === 1 ? to.yaw : from.yaw + spin * e
        p.near = mixn(from.near, to.near, e)
        p.flat = hop && t > 0.86 ? Math.sin(((t - 0.86) / 0.14) * Math.PI) * 0.1 : mixn(from.flat, 0, Math.min(1, t * 4))
        set(part)
      },
      { wait, done }
    )
  }
  function hold(s) {
    const next = s.parts[s.placed]
    if (next && s.key === active) fly(next, held(s, next), 360, { lift: 0.9 })
  }
  function shake(s) {
    task(`shake:${s.key}`, 420, (t) => {
      s.built.scale.y = 1 - 0.035 * ring(t)
    })
  }
  function flap(s, open, wait = 0) {
    const part = s.parts.find((p) => p.flap)
    if (!part || s.open === open) return
    const from = s.open
    s.open = open
    task(
      `flap:${s.key}`,
      520,
      (t) => {
        const k = mixn(from, open, open ? 1 - Math.cos(t * 9) * Math.exp(-4 * t) * (1 - t) : ease(t))
        part.flap.rotation.x = k * 1.75
        const h = part.letter.userData.home
        part.letter.position.set(h.x, h.y + Math.max(0, k) * 0.12, h.z + Math.max(0, k) * 0.75)
        part.letter.rotation.x = k * 0.55
      },
      { wait }
    )
  }
  function land(s, part) {
    Object.assign(part.pose, part.seat)
    set(part)
    s.built.add(part.node)
    s.shown = part.i + 1
    on.count(s.key, s.shown)
    if (calm) {
      if (s.shown === s.parts.length) {
        flap(s, 1)
        glide()
      }
      return wake()
    }
    task(nameOf(part), 460, (t) => {
      part.pose.flat = t === 1 ? 0 : 0.17 * ring(t)
      set(part)
    })
    if (part.i) shake(s)
    // the last brick: the whole model leaves the plate and lands square
    if (s.shown === s.parts.length)
      task(
        `jump:${s.key}`,
        620,
        (t) => {
          const up = Math.min(1, t / 0.62)
          s.built.position.y = t >= 1 ? 0 : 4 * up * (1 - up) * 0.85
          if (t > 0.62) s.built.scale.y = 1 - 0.05 * ring((t - 0.62) / 0.38)
          if (t === 1) s.built.scale.y = 1
        },
        {
          wait: 240,
          done: () => {
            flap(s, 1)
            if (s.key === active || (!active && sections.every((x) => x.shown === x.parts.length))) glide(900)
          },
        }
      )
  }
  function press(key, fromHand = false) {
    const s = find(key)
    const part = s?.parts[s.placed]
    if (!part) return false
    s.placed++
    if (key === active) showGhost(s)
    const above = { ...part.seat, y: part.seat.y + (fromHand ? 0.7 : 1.5) }
    const drop = () => {
      const top = part.pose.y
      task(
        nameOf(part),
        90,
        (t) => {
          part.pose.y = mixn(top, part.seat.y, t * t)
          set(part)
        },
        { done: () => land(s, part) }
      )
    }
    if (calm) land(s, part)
    else fly(part, above, fromHand ? 110 : 330, { lift: fromHand ? 0 : 2.4, done: drop })
    hold(s)
    return true
  }
  function takeApart(key) {
    const s = find(key)
    if (!s?.placed) return
    const n = s.placed
    s.placed = 0
    flap(s, 0)
    tasks.delete(`jump:${key}`)
    tasks.delete(`shake:${key}`)
    s.built.position.y = 0
    s.built.scale.y = 1
    s.shown = 0
    const gap = Math.min(110, 1100 / n)
    for (let i = n - 1; i >= 0; i--) {
      const part = s.parts[i]
      s.loose.attach(part.node)
      const to = i === 0 && key === active ? held(s, part) : part.rest
      fly(part, to, 430, { lift: 3.4, wait: (n - 1 - i) * gap, hop: true })
    }
    // the brick that was held out goes back
    const out = s.parts[n]
    if (out) fly(out, out.rest, 300, { lift: 0.8 })
    on.count(key, 0)
    if (key === active || !active) glide()
    if (key === active) showGhost(s)
  }
  function select(key) {
    if (key === active) return
    const before = active && find(active)
    active = key && find(key) ? key : null
    if (before) {
      const p = before.parts[before.placed]
      if (p) fly(p, p.rest, 340, { lift: 0.8 })
    }
    const s = active && find(active)
    paintPips(s ? sections.indexOf(s) : -1)
    showGhost(s)
    if (s) {
      const waiting = s.parts.slice(s.placed)
      waiting.slice(1).forEach((p, k) => {
        if (!calm) fly(p, p.rest, 330, { lift: 0.8, wait: 60 + (k % 9) * 38, hop: true })
      })
      hold(s)
    }
    glide()
  }
  function turn(to) {
    turned = Math.max(-1, Math.min(1, to))
    const from = look.az
    const goal = HOME * flip + (turned * Math.PI) / 2
    task('turn', 760, (t) => {
      look.az = mixn(from, goal, smooth(t))
    })
    on.turn(turned)
  }

  /* ---- the hand ---- */
  const ray = new THREE.Raycaster()
  const mouse = new THREE.Vector2()
  function point(e) {
    const r = canvas.getBoundingClientRect()
    mouse.set(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2)
    ray.setFromCamera(mouse, camera)
  }
  const onLevel = (y) => {
    const { origin: o, direction: d } = ray.ray
    const t = (y - o.y) / d.y
    return [o.x + d.x * t, o.z + d.z * t]
  }
  function under(e, all) {
    point(e)
    const meshes = [...signs]
    for (const s of sections) for (const p of s.parts) if (all || (s.key === active && p.i === s.placed)) p.node.traverse((o) => o.isMesh && o.userData.key && meshes.push(o))
    const hit = ray.intersectObjects(meshes, false)[0]
    if (hit) return hit.object.userData
    const [x, z] = onLevel(0)
    const k = plots.findIndex((p) => Math.abs(x - p.x) < p.w / 2 && Math.abs(z - p.z) < p.d / 2 + 0.2)
    if (k >= 0) return { key: sections[k].key }
    const s = sections.find((q) => Math.abs(x - q.heapX) < HEAP.w && Math.abs(z - q.heapZ) < HEAP.d)
    return s ? { key: s.key } : null
  }
  let drag = null
  const small = () => view.fw < 560
  function down(e) {
    if (e.button) return
    const hit = under(e, true)
    const s = hit && find(hit.key)
    const part = s && hit.i !== undefined && s.parts[hit.i]
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, far: 0, hit, az: look.az }
    if (part && s.key === active && part.i === s.placed && !small()) {
      const level = part.seat.y + 1
      const [x, z] = onLevel(part.pose.y + part.size[1] / 2)
      drag.part = part
      drag.s = s
      drag.level = level
      drag.grab = [x - s.plot.x - part.pose.x, z - s.plot.z - part.pose.z]
    }
    canvas.setPointerCapture?.(e.pointerId)
  }
  function move(e) {
    if (!drag || e.pointerId !== drag.id) {
      if (e.pointerType === 'mouse') canvas.style.cursor = under(e, false) ? 'pointer' : 'grab'
      return
    }
    drag.far = Math.max(drag.far, Math.hypot(e.clientX - drag.x, e.clientY - drag.y))
    if (drag.far < 7) return
    canvas.style.cursor = 'grabbing'
    if (drag.part) {
      const { part, s } = drag
      if (part.i < s.placed) return // a button got there first
      point(e)
      tasks.delete(nameOf(part))
      const [x, z] = onLevel(drag.level + part.size[1] / 2)
      const p = part.pose
      Object.assign(p, { x: x - s.plot.x - drag.grab[0], z: z - s.plot.z - drag.grab[1], y: mixn(p.y, drag.level, 0.4), yaw: 0, flat: 0 })
      drag.gap = Math.hypot(p.x - part.seat.x, p.z - part.seat.z)
      p.near = Math.min(1, Math.max(0, (drag.gap - 2) / 8)) * 0.55
      set(part)
      ghostFill.opacity = drag.gap < NEAR ? 0.7 : 0.34
      return wake()
    }
    // the table itself turns with the hand and settles on the nearest quarter
    const home = HOME * flip
    look.az = Math.max(home - 1.75, Math.min(home + 1.75, drag.az - ((e.clientX - drag.x) / view.fw) * 2.4))
    tasks.delete('turn')
    wake()
  }
  function up(e) {
    if (!drag || e.pointerId !== drag.id) return
    const d = drag
    drag = null
    ghostFill.opacity = 0.34
    canvas.style.cursor = ''
    const tap = d.far < 7 && e.type === 'pointerup'
    if (d.part && !tap) {
      if (d.part.i < d.s.placed) return
      if (e.type === 'pointerup' && d.gap < NEAR) return press(d.s.key, true)
      fly(d.part, held(d.s, d.part), 420, { lift: 0.8 })
      return
    }
    if (!tap) {
      const swing = (look.az - HOME * flip) / (Math.PI / 2)
      const was = (d.az - HOME * flip) / (Math.PI / 2)
      return turn(Math.abs(swing - was) > 0.22 ? Math.round(was + Math.sign(swing - was)) : Math.round(was))
    }
    const { hit } = d
    if (!hit) return
    const s = find(hit.key)
    if (hit.key !== active) return on.pick(hit.key, hit.i < s.placed ? hit.i : null)
    if (hit.i === undefined) return
    if (hit.i < s.placed) {
      if (hit.flap && s.shown === s.parts.length) flap(s, s.open ? 0 : 1)
      return on.pick(hit.key, hit.i)
    }
    if (hit.i === s.placed) return press(hit.key)
    // not this one yet: it hops, and so does the one that is wanted
    const wrong = s.parts[hit.i]
    fly(wrong, wrong.rest, 340, { lift: 0.9, hop: true })
    const right = s.parts[s.placed]
    fly(right, held(s, right), 420, { lift: 1.5, hop: true })
    on.wrong(hit.key, s.placed + 1)
  }
  canvas.addEventListener('pointerdown', down)
  canvas.addEventListener('pointermove', move)
  canvas.addEventListener('pointerup', up)
  canvas.addEventListener('pointercancel', up)

  const sleep = () => {
    asleep = document.hidden || offscreen
    if (asleep && frame) {
      cancelAnimationFrame(frame)
      frame = 0
    } else if (!asleep && (tasks.size || dirty)) wake()
  }
  let offscreen = false
  const eye = new IntersectionObserver(([e]) => {
    offscreen = !e.isIntersecting
    sleep()
  })
  eye.observe(canvas)
  document.addEventListener('visibilitychange', sleep)
  const lost = (e) => {
    e.preventDefault()
    if (!off) on.lost()
  }
  canvas.addEventListener('webglcontextlost', lost)

  paintPips(-1)
  if (model.start === 'built')
    for (const s of sections) {
      s.placed = s.shown = s.parts.length
      for (const p of s.parts) {
        Object.assign(p.pose, p.seat)
        set(p)
        s.built.add(p.node)
      }
      const p = s.parts.find((q) => q.flap)
      if (p) {
        s.open = 1
        p.flap.rotation.x = 1.75
        p.letter.position.y += 0.12
        p.letter.position.z += 0.75
        p.letter.rotation.x = 0.55
      }
    }
  look.to = shoot(null)
  // the one model that is finished when the page opens is put up in front of the visitor
  if (!calm)
    letters.forEach(({ g, y }, i) => {
      g.position.y = y + 7
      g.visible = false
      task(
        `name:${i}`,
        520,
        (t) => {
          g.visible = true
          const fall = Math.min(1, t / 0.45)
          g.position.y = y + 7 * (1 - fall * fall) + (fall === 1 ? Math.abs(Math.sin(((t - 0.45) / 0.55) * Math.PI * 2)) * 0.45 * (1 - t) : 0)
        },
        { wait: 250 + i * 55 }
      )
    })

  return {
    // free: the part of the canvas nothing lies over, in pixels
    resize(w, h, free) {
      if (!w || !h) return
      const same = view && view.w === w && view.h === h
      view = { w, h, fx: free.x, fy: free.y, fw: Math.max(80, free.w), fh: Math.max(80, free.h) }
      if (!same) renderer.setSize(w, h, false)
      wake()
      if (!tasks.size && !asleep) {
        cancelAnimationFrame(frame)
        frame = 0
        draw() // at once, so the picture never shows stretched
      }
    },
    press,
    takeApart,
    select,
    turn: (by) => turn(turned + by),
    placed: (key) => find(key)?.placed ?? 0,
    dispose() {
      off = true
      cancelAnimationFrame(frame)
      tasks.clear()
      eye.disconnect()
      document.removeEventListener('visibilitychange', sleep)
      canvas.removeEventListener('pointerdown', down)
      canvas.removeEventListener('pointermove', move)
      canvas.removeEventListener('pointerup', up)
      canvas.removeEventListener('pointercancel', up)
      canvas.removeEventListener('webglcontextlost', lost)
      clearGhost()
      scene.traverse((o) => {
        o.geometry?.dispose()
        if (o.material) {
          o.material.map?.dispose()
          o.material.dispose()
        }
      })
      env.dispose()
      renderer.dispose()
      renderer.forceContextLoss()
    },
  }
}
