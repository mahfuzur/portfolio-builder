// The live model: camera, light, cubes that come and go, and what the pointer touches.
// Everything moves in jumps, ten a second. Nothing is drawn unless something changed.
import * as THREE from 'three'
import { mix } from './palette'
import { DAY } from './sky'
import { N, buildWorld, key, slotPaint } from './world'
import { cubeGeometry, fillGeometry, frameGeometry } from './mesh'

const JUMP = 100 // milliseconds
const TILT = (32 * Math.PI) / 180
const CEILING = 14 // no cube is set higher than this

const wrapLines = (ctx, text, width) => {
  const lines = []
  let line = ''
  // a line may also end after a hyphen
  for (const word of text.replace(/-(?=\S)/g, '-\u200b').split(/[\s\u200b]+/)) {
    const next = !line ? word : line.endsWith('-') ? line + word : `${line} ${word}`
    if (!line || ctx.measureText(next).width <= width) line = next
    else {
      lines.push(line)
      line = word
    }
  }
  if (line) lines.push(line)
  return lines
}

// The board carries the name, as large as it will go, and one sentence.
function paintSign(board, model, fonts) {
  const px = 128
  const c = document.createElement('canvas')
  c.width = (board.w - 1) * px
  c.height = (board.h - 1) * px
  const ctx = c.getContext('2d')
  ctx.fillStyle = '#fbf6e9'
  ctx.fillRect(0, 0, c.width, c.height)
  ctx.fillStyle = '#2b3a45'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.direction = model.rtl ? 'rtl' : 'ltr'
  const wide = c.width - px * 0.8
  const lead = model.rtl ? 1.3 : 0.96 // scripts with marks above and below need more room
  const line = model.line
  const nameRoom = c.height * (line ? 0.6 : 0.84)
  let size = 230
  let lines
  for (; size > 30; size -= 6) {
    ctx.font = `400 ${size}px ${fonts.sign}`
    lines = wrapLines(ctx, model.name, wide)
    if (lines.length * size * lead <= nameRoom && lines.every((l) => ctx.measureText(l).width <= wide)) break
  }
  const top = line ? c.height * 0.07 : (c.height - lines.length * size * lead) / 2
  lines.forEach((l, i) => ctx.fillText(l, c.width / 2, top + (line ? (nameRoom - lines.length * size * lead) / 2 : 0) + size * lead * (i + 0.5)))
  if (line) {
    const room = c.height * 0.27
    let small = 62
    let rows
    for (; small > 22; small -= 2) {
      ctx.font = `500 ${small}px ${fonts.text}`
      rows = wrapLines(ctx, line, wide)
      if (rows.length * small * 1.25 <= room && rows.every((l) => ctx.measureText(l).width <= wide)) break
    }
    rows.forEach((l, i) => ctx.fillText(l, c.width / 2, c.height * 0.8 + (i - (rows.length - 1) / 2) * small * 1.25))
  }
  return c
}

export function createScene(canvas, model, opts) {
  const world = buildWorld(model)
  const { paints } = world
  const calm = opts.calm
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true })
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1))
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFShadowMap
  renderer.shadowMap.autoUpdate = false
  const scene = new THREE.Scene()
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 400)

  const [sx, sz] = world.size
  const middle = new THREE.Vector3(sx / 2 - 0.5, 0, sz / 2 - 0.5)
  const fill = new THREE.HemisphereLight('#ffffff', '#b9c6d2', 1.5)
  const sun = new THREE.DirectionalLight('#ffffff', 2)
  sun.castShadow = true
  sun.shadow.mapSize.set(2048, 2048)
  sun.shadow.normalBias = 0.06
  sun.shadow.bias = -0.0004
  sun.shadow.radius = 3
  const half = Math.hypot(sx, sz) / 2 + 6
  Object.assign(sun.shadow.camera, { left: -half, right: half, top: half, bottom: -half, near: 1, far: 200 })
  sun.target.position.copy(middle)
  const lampLight = new THREE.PointLight(mix(model.colors.signal, '#ffd49a', 0.6), 0, 18, 1.3)
  scene.add(fill, sun, sun.target, lampLight)

  let here = -1 // the region in view, or -1 for the whole slab

  /* ---- cubes ---- */
  const cells = new Map()
  let highest = 0
  const put = (c) => {
    cells.set(key(c.x, c.y, c.z), c)
    highest = Math.max(highest, c.y)
  }
  world.regions.forEach((r, region) => r.cells.forEach((c) => put({ ...c, region })))
  const original = new Map(cells)
  const filled = world.regions.map((r) => r.slots.map(() => false))
  const slotCells = new Map()
  world.regions.forEach((r, region) =>
    r.slots.forEach((s, slot) =>
      s.cells.forEach(([x, y, z, c]) => {
        const k = key(x, y, z)
        // nothing may be set where a missing cube belongs
        slotCells.set(k, { x, y, z, c: slotPaint(c, paints), region, slot, placed: true, glow: c === 'lamp' })
      })
    )
  )
  const complete = (region) => filled[region].every(Boolean)
  let layer = calm ? Infinity : -1 // during the opening, only cubes up to here are standing
  const rank = (c) => (c.sign ? 1000 : (c.y + 2) * 2 + ((c.x * 7 + c.z * 13) % 3 ? 0 : 1))
  const standing = (c) => c && !(c.bonus && !complete(c.region)) && (layer === Infinity || rank(c) <= layer)
  const bare = (c) => c.find !== undefined && c.open // an uncovered find is small, and hides nothing
  const cellAt = (x, y, z) => {
    const c = cells.get(key(x, y, z))
    if (standing(c)) return c
    const s = slotCells.get(key(x, y, z))
    return s && filled[s.region][s.slot] && layer === Infinity ? s : null
  }
  const solid = (x, y, z) => {
    const c = cellAt(x, y, z)
    return c && !bare(c) ? 1 : 0
  }

  const wood = new THREE.MeshLambertMaterial({ vertexColors: true })
  const mesh = new THREE.Mesh(new THREE.BufferGeometry(), wood)
  mesh.castShadow = mesh.receiveShadow = true
  mesh.frustumCulled = false
  scene.add(mesh)

  // what shines is not shaded: the lamp, the middle stone, an uncovered find
  const lights = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ vertexColors: true }))
  lights.frustumCulled = false
  scene.add(lights)

  let wave = 0
  const rebuild = () => {
    const list = []
    const shining = []
    const add = (c) => {
      let paint = c.c
      if (c.vein >= 0 && !filled[c.region][c.vein]) paint = mix(paint, model.colors.stone, 0.42)
      if (c.wave && (c.x * 5 + c.z * 3 + wave) % 11 === 0) paint = paints.waterHi
      if (bare(c)) shining.push([c.x, c.y - 0.2, c.z, paints.glint, 0.58])
      else (c.glow ? shining : list).push([c.x, c.y, c.z, paint])
    }
    for (const c of cells.values()) if (standing(c)) add(c)
    if (layer === Infinity) for (const s of slotCells.values()) if (filled[s.region][s.slot]) add(s)
    mesh.geometry.dispose()
    mesh.geometry = cubeGeometry(list, solid)
    lights.geometry.dispose()
    lights.geometry = cubeGeometry(shining, solid, true)
    renderer.shadowMap.needsUpdate = true
    respeck()
  }

  // a speck that glints on the ground above each thing still buried in this region
  const specks = new THREE.Mesh(new THREE.BufferGeometry(), lights.material)
  specks.frustumCulled = false
  scene.add(specks)
  const respeck = () => {
    const list = []
    if (here >= 0)
      world.regions[here].finds.forEach(([x, y, z]) => {
        const top = topOf(x, z)
        if (!cells.get(key(x, y, z))?.open && top) list.push([x + 0.18, top.y + 0.67, z + 0.12, '#ffffff', 0.34], [x - 0.2, top.y + 0.61, z - 0.18, paints.glint, 0.22])
      })
    specks.geometry.dispose()
    specks.geometry = cubeGeometry(list, () => 0, true)
  }

  /* ---- outlines of the missing cubes ---- */
  const lineMat = new THREE.MeshBasicMaterial({ color: '#2b3a45', transparent: true, opacity: 0.85 })
  const farMat = new THREE.MeshBasicMaterial({ color: '#2b3a45', transparent: true, opacity: 0.2, depthTest: false })
  const paneMat = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.5, depthWrite: false })
  const lines = new THREE.Mesh(new THREE.BufferGeometry(), lineMat)
  const linesFar = new THREE.Mesh(new THREE.BufferGeometry(), farMat) // seen through whatever hides them, in this region only
  const panes = new THREE.Mesh(new THREE.BufferGeometry(), paneMat)
  // the cube in hand, shown where it would go; and the marker for digging
  const handMat = new THREE.MeshLambertMaterial({ vertexColors: true })
  const hand = new THREE.Mesh(new THREE.BufferGeometry(), handMat)
  const markMat = new THREE.MeshBasicMaterial({ color: '#ffffff' })
  const mark = new THREE.Mesh(frameGeometry([[0, 0, 0, 0, 0, 0]], 0.12), markMat)
  const all = [lines, linesFar, panes, hand, mark]
  all.forEach((m, i) => {
    m.frustumCulled = false
    m.renderOrder = i
  })
  hand.visible = mark.visible = false
  scene.add(...all)
  const reoutline = () => {
    const boxes = []
    const near = []
    if (layer === Infinity) world.regions.forEach((r, i) => r.slots.forEach((s, k) => !filled[i][k] && (boxes.push(...s.boxes), i === here && near.push(...s.boxes))))
    lines.geometry.dispose()
    panes.geometry.dispose()
    linesFar.geometry.dispose()
    lines.geometry = frameGeometry(boxes)
    linesFar.geometry = frameGeometry(near)
    panes.geometry = fillGeometry(boxes)
  }

  /* ---- the signboard ---- */
  const board = world.regions[0].board
  let signTex = null
  const signMat = new THREE.MeshBasicMaterial({ color: '#ffffff' })
  const signs = [1, -1].map((way) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(board.w - 1, board.h - 1), signMat)
    m.position.set(board.x + (board.w - 1) / 2, board.y + (board.h - 1) / 2, board.z + 0.53 * way)
    if (way < 0) m.rotation.y = Math.PI
    m.visible = calm
    scene.add(m)
    return m
  })
  const letter = () => {
    if (dead) return
    signTex?.dispose()
    signTex = new THREE.CanvasTexture(paintSign(board, model, opts.fonts))
    signTex.colorSpace = THREE.SRGBColorSpace
    signTex.anisotropy = renderer.capabilities.getMaxAnisotropy()
    signMat.map = signTex
    signMat.needsUpdate = true
    draw()
  }

  /* ---- clouds: they move one cube at a time ---- */
  const cloudMat = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: '#ffffff', emissiveIntensity: 0.42 })
  const clouds = [
    // each row: x, y, z, how wide, how deep
    { at: [-19, 0, 19], shape: [[0, 0, 0, 7, 3], [1, 1, 0, 5, 2], [2, 2, 0, 2, 1]] },
    { at: [sx - 14, 2, -25], shape: [[0, 0, 0, 8, 3], [1, 1, 0, 3, 2], [5, 1, 0, 2, 2]] },
    { at: [sx - 28, -2, sz + 18], shape: [[0, 0, 0, 5, 2], [1, 1, 0, 3, 1]] },
    { at: [sx + 6, 0, -8], shape: [[0, 0, 0, 6, 3], [2, 1, 0, 3, 2]] },
  ].map(({ at, shape }) => {
    const set = []
    const has = new Set()
    shape.forEach(([x, y, z, w, d]) => {
      for (let i = 0; i < w; i++)
        for (let j = 0; j < d; j++) {
          set.push([x + i, y, z + j, '#ffffff'])
          has.add(`${x + i},${y},${z + j}`)
        }
    })
    const m = new THREE.Mesh(cubeGeometry(set, (x, y, z) => (has.has(`${x},${y},${z}`) ? 1 : 0)), cloudMat)
    m.position.set(...at)
    m.userData.x = at[0]
    m.frustumCulled = false
    scene.add(m)
    return m
  })

  /* ---- light ---- */
  let step = 0
  let turn = 0 // quarter turns, whole when at rest
  const relight = () => {
    const d = DAY[step]
    fill.intensity = d.fill
    sun.color.set(d.sun)
    sun.intensity = d.power
    fill.color.set(mix('#ffffff', d.tint, step === 3 ? 0.45 : 0.15))
    // the sun stands over the viewer's left shoulder, whichever way the model is turned
    const a = (turn * Math.PI) / 2
    const [x, z] = [-0.42, 0.95]
    sun.position.set(middle.x + (x * Math.cos(a) + z * Math.sin(a)) * 50, d.low * 50, middle.z + (-x * Math.sin(a) + z * Math.cos(a)) * 50)
    signMat.color.set(step === 3 ? '#c9cee6' : step === 2 ? '#fff0dc' : '#ffffff')
    const at = world.regions.findIndex((r) => r.id === 'contact')
    const lit = at >= 0 && filled[at][0]
    if (lit) {
      const [lx, ly, lz] = world.regions[at].slots[0].cells[0]
      lampLight.position.set(lx, ly + 0.8, lz)
    }
    lampLight.intensity = lit ? (step === 3 ? 42 : 10) : 0
    renderer.shadowMap.needsUpdate = true
  }

  /* ---- the view ---- */
  let width = 1
  let height = 1
  let pad = { top: 0, bottom: 0, side: 0, crop: 1 }
  let view = { x: middle.x, z: middle.z, scale: 10 }
  let goal = view
  const right = new THREE.Vector3()
  const up = new THREE.Vector3()
  const toward = new THREE.Vector3() // from the model to the eye, level
  const axes = () => {
    const a = Math.PI / 4 + (turn * Math.PI) / 2
    toward.set(Math.sin(a), 0, Math.cos(a))
    right.set(Math.cos(a), 0, -Math.sin(a))
    up.set(-toward.x * Math.sin(TILT), Math.cos(TILT), -toward.z * Math.sin(TILT))
  }
  // the ground point and scale that show a region, or the whole slab, in the free part of the window
  const frame = (i) => {
    axes()
    const r = world.regions[i]
    const [x0, z0, x1, z1] = r ? [r.ox, r.oz, r.ox + N - 1, r.oz + N - 1] : [0, 0, sx - 1, sz - 1]
    let [l, rr, b, t] = [Infinity, -Infinity, Infinity, -Infinity]
    const reach = (x, y, z) => {
      const u = right.x * x + right.z * z
      const v = up.x * x + up.y * y + up.z * z
      l = Math.min(l, u)
      rr = Math.max(rr, u)
      b = Math.min(b, v)
      t = Math.max(t, v + 0.9)
    }
    for (const x of [x0 - 0.5, x1 + 0.5]) for (const z of [z0 - 0.5, z1 + 0.5]) reach(x, -2.5, z)
    for (const q of r ? [r] : world.regions) {
      q.cells.forEach((c) => c.y > 0 && reach(c.x, c.y, c.z))
      q.slots.forEach((k) => k.cells.forEach((c) => reach(c[0], c[1], c[2])))
    }
    const free = { w: width - pad.side * 2, h: height - pad.top - pad.bottom }
    const crop = r ? pad.crop : 1
    const scale = Math.max(4, Math.min((free.w * crop) / (rr - l), free.h / (t - b)))
    const cx = (l + rr) / 2
    const cy = (b + t) / 2 + (pad.top - pad.bottom) / 2 / scale
    const back = -cy / Math.sin(TILT)
    return { x: cx * right.x + back * toward.x, z: cx * right.z + back * toward.z, scale }
  }
  const aim = () => {
    axes()
    camera.left = -width / 2 / view.scale
    camera.right = width / 2 / view.scale
    camera.top = height / 2 / view.scale
    camera.bottom = -height / 2 / view.scale
    camera.position.set(view.x, 0, view.z).addScaledVector(toward, 120 * Math.cos(TILT))
    camera.position.y = 120 * Math.sin(TILT)
    camera.up.set(0, 1, 0)
    camera.lookAt(view.x, 0, view.z)
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
  }
  const v3 = new THREE.Vector3()
  const project = (x, y, z) => {
    v3.set(x, y, z).project(camera)
    return [((v3.x + 1) / 2) * width, ((1 - v3.y) / 2) * height]
  }
  const places = () => {
    opts.onLayout({
      moving: view !== goal || layer !== Infinity,
      scale: view.scale,
      posts: world.regions.map((r) => project(...r.post)),
      slots: world.regions.map((r) =>
        r.slots.map((s) => {
          const [x0, y0, z0, x1, y1, z1] = s.boxes[0]
          return project((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2)
        })
      ),
    })
  }

  let dead = false
  let queued = 0
  const paint = () => {
    queued = 0
    if (dead) return
    aim()
    renderer.render(scene, camera)
    places()
  }
  const draw = () => {
    if (!queued && !dead) queued = requestAnimationFrame(paint)
  }

  const travel = () => {
    goal = frame(here)
    if (calm) view = goal
    draw()
  }

  /* ---- time ---- */
  let started = 0
  let last = 0
  let ticks = 0
  let turning = 0
  let clock = 0
  let shown = true
  const finishOpening = () => {
    if (layer === Infinity) return
    layer = Infinity
    signs.forEach((m) => (m.visible = true))
    rebuild()
    reoutline()
    opts.onReady()
    draw()
  }
  const jump = () => {
    ticks++
    let dirty = false
    if (turning) {
      const way = Math.sign(turning)
      const next = turn + way / 3
      turning -= way / 3
      if (Math.abs(turning) < 0.01) {
        turn = Math.round(next)
        turning = 0
      } else turn = next
      goal = view = frame(here)
      relight()
      dirty = true
    }
    if (view !== goal) {
      const dx = goal.x - view.x
      const dz = goal.z - view.z
      const left = Math.max(Math.abs(dx), Math.abs(dz), Math.abs(Math.log(goal.scale / view.scale)) * 6)
      if (left <= 1) view = goal
      else view = { x: view.x + dx / left, z: view.z + dz / left, scale: view.scale * (goal.scale / view.scale) ** (1 / left) }
      dirty = true
    }
    if (layer === Infinity) {
      // on for half a second, off for a second and a half
      const glint = here >= 0 && ticks % 20 < 5
      if (glint !== specks.visible) {
        specks.visible = glint
        dirty = true
      }
      if (ticks % 12 === 0) {
        clouds.forEach((m, i) => {
          m.position.x += 1
          if (m.position.x > m.userData.x + 9 + i) m.position.x = m.userData.x - 6
        })
        dirty = true
      }
      if (ticks % 8 === 0 && world.regions.some((r, i) => r.id === 'contact' && (here < 0 || here === i))) {
        wave++
        rebuild()
        dirty = true
      }
    }
    if (dirty) draw()
  }
  const beat = () => {
    const now = performance.now()
    if (layer !== Infinity) {
      // the opening follows the clock, so a slow computer skips layers instead of falling behind
      const at = Math.floor((now - started) / JUMP) - 2
      const end = (Math.min(highest, 9) + 2) * 2 + 1
      if (at > end + 3) finishOpening()
      else if (at !== layer) {
        layer = Math.min(at, end)
        rebuild()
        draw()
      }
      last = now
      return
    }
    // catch up a little after a slow frame, but never race
    let n = Math.min(3, Math.floor((now - last) / JUMP + 0.2))
    if (n < 1) return
    last = now
    while (n--) jump()
  }
  const run = () => {
    const want = shown && !document.hidden && !dead && !calm
    if (want && !clock) {
      last = performance.now()
      clock = setInterval(beat, JUMP)
    } else if (!want && clock) {
      clearInterval(clock)
      clock = 0
    }
  }
  const seen = new IntersectionObserver(([e]) => {
    shown = e.isIntersecting
    run()
  })
  seen.observe(canvas)
  document.addEventListener('visibilitychange', run)

  /* ---- what is under the pointer ---- */
  const hit = (px, py) => {
    aim()
    const o = new THREE.Vector3((px / width) * 2 - 1, 1 - (py / height) * 2, -1).unproject(camera)
    const d = new THREE.Vector3()
    camera.getWorldDirection(d)
    // go straight to just above the tallest cube, then walk from cube to cube
    o.addScaledVector(d, (o.y - (CEILING + 2)) / -d.y)
    const at = [Math.round(o.x), Math.round(o.y), Math.round(o.z)]
    const from = [o.x, o.y, o.z]
    const dir = [d.x, d.y, d.z]
    const way = dir.map(Math.sign)
    const next = dir.map((v, i) => (at[i] + way[i] * 0.5 - from[i]) / v)
    const gap = dir.map((v) => Math.abs(1 / v))
    let face = null
    for (let n = 0; n < 200 && at[1] > -4; n++) {
      // an empty outline counts too: every cube of it can be pressed, not only the one with the button
      const missing = slotCells.get(key(...at))
      const c = missing && missing.region === here ? missing : cellAt(...at)
      if (c) return { cell: c, face }
      const i = next[0] < next[1] ? (next[0] < next[2] ? 0 : 2) : next[1] < next[2] ? 1 : 2
      at[i] += way[i]
      next[i] += gap[i]
      face = [0, 0, 0]
      face[i] = -way[i]
    }
    return null
  }
  function topOf(x, z) {
    for (let y = CEILING; y >= -2; y--) {
      const c = cellAt(x, y, z)
      if (c) return c
    }
    return null
  }
  const diggable = (c) => Boolean(c && c.region === here && c.soil && c.y > -2 && !bare(c) && !cellAt(c.x, c.y + 1, c.z))

  // lifts a cube; returns its paint and anything that was lying under it
  const lift = (c) => {
    if (!diggable(c)) return null
    cells.delete(key(c.x, c.y, c.z))
    const under = cells.get(key(c.x, c.y - 1, c.z))
    let find = null
    if (under && under.find !== undefined && !under.open) {
      under.open = true
      find = under.find
    }
    rebuild()
    draw()
    return { paint: c.c, find }
  }
  const settable = (x, y, z) => {
    const r = world.regions[here]
    if (!r || x < r.ox || z < r.oz || x >= r.ox + N || z >= r.oz + N || y < -2 || y > 11) return false
    return !cellAt(x, y, z) && !slotCells.has(key(x, y, z)) && !(cells.get(key(x, y, z))?.bonus)
  }
  const setDown = ([x, y, z], paintName) => {
    if (!settable(x, y, z)) return false
    put({ x, y, z, c: paintName, soil: true, loose: true, region: here })
    rebuild()
    draw()
    return true
  }
  const target = (h, mode) => {
    if (!h || h.cell.region !== here || h.cell.placed) return null
    const { x, y, z } = h.cell
    if (mode === 'lift') return diggable(h.cell) ? [x, y, z] : null
    if (bare(h.cell)) return null
    const f = h.face || [0, 1, 0]
    const at = [x + f[0], y + f[1], z + f[2]]
    return settable(...at) ? at : null
  }
  const point = (at, paintName) => {
    const was = mark.visible
    mark.visible = Boolean(at)
    if (at) {
      const same = was && mark.position.x === at[0] && mark.position.y === at[1] && mark.position.z === at[2]
      mark.position.set(...at)
      if (same) return
    } else if (!was) return
    markMat.color.set(paintName || '#ffffff')
    draw()
  }

  relight()
  return {
    world,
    // region i, or -1 for the whole slab
    go(i) {
      finishOpening()
      here = i
      mark.visible = hand.visible = false
      respeck()
      reoutline()
      travel()
    },
    turn(way) {
      finishOpening()
      if (calm) {
        turn += way
        view = goal = frame(here)
        relight()
        draw()
      } else if (!turning) turning = way
    },
    resize(w, h, p) {
      width = Math.max(1, w)
      height = Math.max(1, h)
      pad = p
      renderer.setSize(width, height, false)
      view = goal = frame(here)
      // a resized canvas is blank until it is drawn again
      paint()
    },
    fill(state) {
      state.forEach((list, i) => list.forEach((on, k) => (filled[i][k] = on)))
      rebuild()
      reoutline()
      relight()
      draw()
    },
    day(s) {
      step = s
      relight()
      draw()
    },
    // the red cube, held over a slot
    hold(region, k) {
      const s = region === null ? null : world.regions[region]?.slots[k]
      hand.visible = Boolean(s && !filled[region][k])
      if (hand.visible) {
        hand.geometry.dispose()
        hand.geometry = cubeGeometry(s.cells.map(([x, y, z]) => [x, y, z, model.colors.signal]), () => 0)
      }
      draw()
    },
    hover(px, py, mode, paintName) {
      const h = hit(px, py)
      const at = target(h, mode)
      point(at, mode === 'set' ? paintName : null)
      return { hot: Boolean(at) || Boolean(h && h.cell.region !== here), over: h && layer === Infinity ? h.cell.region : -1, slot: h?.cell.placed && h.cell.region === here ? h.cell.slot : -1 }
    },
    leave: () => point(null),
    // a press on the model: goes to another region, lifts a cube or sets one down
    press(px, py, mode, paintName) {
      if (layer !== Infinity) {
        finishOpening()
        return null
      }
      const h = hit(px, py)
      if (!h) return null
      if (h.cell.region !== here) return { go: h.cell.region }
      if (h.cell.placed) return { slot: h.cell.slot }
      const at = target(h, mode)
      if (!at) return null
      point(null)
      if (mode === 'lift') return { lifted: lift(h.cell) }
      return { set: setDown(at, paintName) }
    },
    // where the marker starts: open ground, as near the middle as there is
    openGround() {
      const r = world.regions[here]
      let best = [6, 6]
      let far = Infinity
      for (let x = 0; x < N; x++)
        for (let z = 0; z < N; z++) {
          const d = Math.hypot(x - 7, z - 7)
          if (d < far && diggable(topOf(r.ox + x, r.oz + z))) {
            best = [x, z]
            far = d
          }
        }
      return best
    },
    // the same by keyboard: a marker that moves from column to column
    marker(x, z, mode, paintName) {
      const r = world.regions[here]
      const c = topOf(r.ox + x, r.oz + z)
      if (c) point([c.x, c.y + (mode === 'set' ? 1 : 0), c.z], mode === 'set' ? paintName : diggable(c) ? null : model.colors.signal)
      return c
    },
    actAt(x, z, mode, paintName) {
      const r = world.regions[here]
      const c = topOf(r.ox + x, r.oz + z)
      if (!c) return null
      const out = mode === 'lift' ? { lifted: lift(c) } : { set: !bare(c) && setDown([c.x, c.y + 1, c.z], paintName) }
      point(null)
      return out
    },
    // arrow keys as steps on the ground: right is down the right-hand edge, up is away along the other
    way(dx, dy) {
      axes()
      const along = (k) => Math.round((dx * (right[k] + toward[k]) + dy * (toward[k] - right[k])) / Math.SQRT2)
      return { x: along('x'), z: along('z') }
    },
    // put every lifted cube back where it was; what has been found stays found
    mend() {
      for (const [k, c] of cells) if (c.loose) cells.delete(k)
      for (const [k, c] of original) if (!cells.has(k)) cells.set(k, c)
      rebuild()
      draw()
    },
    start() {
      document.fonts
        .load(`40px ${opts.fonts.sign}`)
        .then(() => document.fonts.load(`500 40px ${opts.fonts.text}`))
        .catch(() => {})
        .then(letter)
      reoutline()
      rebuild()
      if (calm) opts.onReady()
      else started = performance.now()
      run()
      draw()
    },
    dispose() {
      dead = true
      clearInterval(clock)
      cancelAnimationFrame(queued)
      seen.disconnect()
      document.removeEventListener('visibilitychange', run)
      scene.traverse((o) => {
        o.geometry?.dispose()
        o.material?.dispose?.()
      })
      signTex?.dispose()
      renderer.dispose()
      renderer.forceContextLoss()
    },
  }
}
