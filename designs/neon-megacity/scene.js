// Runs the picture behind the signs. index.jsx tells it where things stand on the page and which signs are on;
// it moves the layers, throws the light, lets the rain fall and breaks the signal up for an instant when asked.
import { Geometry, Mesh, Program, Renderer, Texture, Triangle } from 'ogl'
import { paintFar, paintMid, paintNoise, paintSkin, random, rgb, SKIN_KINDS } from './city'
import { beamFragment, beamVertex, cover, ghostFragment, ghostVertex, LIGHTS, picture, SLICES } from './shaders'

const GLITCH = 120 // milliseconds
const unit = (hex) => rgb(hex).map((v) => v / 255)

// ---------- hologram solids, as loops of points joined by lines ----------
function solids() {
  const loop = (n, f) => Array.from({ length: n + 1 }, (_, i) => f((i / n) * Math.PI * 2, i / n))
  const shapes = [
    // a globe of rings, one of them tilted out
    [
      ...[-0.75, -0.4, 0, 0.4, 0.75].map((y) => loop(48, (a) => [Math.cos(a) * Math.sqrt(1 - y * y), y, Math.sin(a) * Math.sqrt(1 - y * y)])),
      ...[0, 1, 2, 3].map((k) => loop(48, (a) => [Math.cos(a) * Math.cos((k * Math.PI) / 4), Math.sin(a), Math.cos(a) * Math.sin((k * Math.PI) / 4)])),
      loop(64, (a) => [Math.cos(a) * 1.42, Math.sin(a) * 0.42, Math.sin(a) * 1.36]),
    ],
    // a ribbon tied in a knot
    [-0.07, 0, 0.07].map((o) =>
      loop(180, (a) => {
        const k = 0.72 + 0.34 * Math.cos(3 * a) + o
        return [k * Math.cos(2 * a), 0.62 * Math.sin(3 * a) + o, k * Math.sin(2 * a)]
      })
    ),
    // six-sided plates, stacked and turned
    [-0.9, -0.6, -0.3, 0, 0.3, 0.6, 0.9].flatMap((y, k) => {
      const size = 0.95 - Math.abs(y) * 0.45
      return [loop(6, (a) => [Math.cos(a + k * 0.24) * size, y, Math.sin(a + k * 0.24) * size]), loop(6, (a) => [Math.cos(a + k * 0.24) * size * 0.6, y, Math.sin(a + k * 0.24) * size * 0.6])]
    }),
    // a doughnut, wound round and round
    [0, 1, 2].map((k) =>
      loop(240, (a) => {
        const b = a * 14 + (k * Math.PI * 2) / 3
        return [(0.86 + 0.36 * Math.cos(b)) * Math.cos(a), 0.36 * Math.sin(b), (0.86 + 0.36 * Math.cos(b)) * Math.sin(a)]
      })
    ),
    // a box within a box
    [1, 0.56].flatMap((k) => {
      const v = k * 0.8
      const sq = (y) => [[-v, y, -v], [v, y, -v], [v, y, v], [-v, y, v], [-v, y, -v]]
      return [sq(-v), sq(v), ...[[-v, -v], [v, -v], [v, v], [-v, v]].map(([x, z]) => [[x, -v, z], [x, v, z]])]
    }),
  ]
  return shapes.map((loops) => {
    const position = []
    const along = []
    for (const points of loops)
      for (let i = 0; i < points.length - 1; i++) {
        position.push(...points[i], ...points[i + 1])
        along.push(i / points.length, (i + 1) / points.length)
      }
    return { position: new Float32Array(position), along: new Float32Array(along) }
  })
}

export function createScene(canvas, options) {
  const { first, second, rtl, words, font, still, glitch } = options
  let renderer
  try {
    renderer = new Renderer({ canvas, alpha: false, depth: false, antialias: false, powerPreference: 'low-power' })
  } catch {
    return null
  }
  const { gl } = renderer
  if (!gl || !renderer.isWebgl2) return null

  const inks = [unit(first), unit(second), [0.62, 0.9, 1], [0.66, 0.5, 1]]
  // ice is so near to white that at full strength it would wash the wall out
  const thrown = [inks[0], inks[1], [0.3, 0.52, 0.68], inks[3]]
  const texture = (image, repeat) =>
    new Texture(gl, {
      image,
      wrapS: repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE,
      wrapT: repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE,
      generateMipmaps: false,
      minFilter: gl.LINEAR,
      premultiplyAlpha: false,
      // the skins are read downwards, like the page; the pictures of the city are turned over in the shader
      flipY: !repeat,
    })
  const skins = SKIN_KINDS.map((k) => texture(paintSkin(k), true))
  const slip = new Array(SLICES).fill(0)
  const u = {
    uRes: { value: [1, 1] },
    uScroll: { value: 0 },
    uTime: { value: 0 },
    uRain: { value: 0 },
    uRtl: { value: rtl ? 1 : 0 },
    uWarp: { value: 0 },
    uEdge: { value: 0 },
    uRoof: { value: 0 },
    uGround: { value: 1e6 },
    uFar: { value: [0, 1] },
    uMid: { value: [0, 1] },
    uSkins: { value: [1e6, 1e6, 1e6] },
    uBox: { value: Array.from({ length: LIGHTS }, () => [0, 0, 1, 1]) },
    uGlow: { value: Array.from({ length: LIGHTS }, () => [0, 0, 0]) },
    uSlip: { value: slip },
    uFirst: { value: inks[0] },
    uSecond: { value: inks[1] },
    tFar: { value: new Texture(gl) },
    tMid: { value: new Texture(gl) },
    tNoise: { value: texture(paintNoise(), true) },
    tSkin0: { value: skins[0] },
    tSkin1: { value: skins[1] },
    tSkin2: { value: skins[2] },
    tSkin3: { value: skins[3] },
  }
  const back = new Mesh(gl, { geometry: new Triangle(gl), program: new Program(gl, { vertex: cover, fragment: picture, uniforms: u, depthTest: false, depthWrite: false }) })
  if (!gl.getProgramParameter(back.program.program, gl.LINK_STATUS)) return null

  // holograms add their light to what is behind them
  const adding = (vertex, fragment, uniforms) => {
    const p = new Program(gl, { vertex, fragment, uniforms, transparent: true, depthTest: false, depthWrite: false, cullFace: false })
    p.setBlendFunc(gl.SRC_ALPHA, gl.ONE)
    return p
  }
  const g = { uRes: u.uRes, uSlip: u.uSlip, uTime: u.uTime, uAt: { value: [0, 0] }, uSize: { value: 1 }, uTurn: { value: 0.3 }, uInk: { value: inks[2] }, uPower: { value: 1 }, uNudge: { value: 0 } }
  const lines = adding(ghostVertex, ghostFragment, g)
  const beam = new Mesh(gl, { geometry: new Geometry(gl, { position: { size: 2, data: new Float32Array([-1, 0, 1, 0, -1, 1, -1, 1, 1, 0, 1, 1]) } }), program: adding(beamVertex, beamFragment, g) })
  const ghosts = solids().map((d) => new Mesh(gl, { mode: gl.LINES, geometry: new Geometry(gl, { position: { size: 3, data: d.position }, along: { size: 1, data: d.along } }), program: lines }))

  let page = null // { signs, ghosts, edge, roof, ground, skins }
  let w = 0
  let h = 0
  let quality = 1
  let far = 0
  let mid = 0
  let farTall = 1
  let midTall = 1
  let painted = ''
  let broken = 0 // when the last glitch began
  let raf = 0
  let running = false
  let last = 0
  let slow = 0
  let frames = 0
  const dice = random(777)

  const sharpness = () => Math.min(window.devicePixelRatio || 1, 1.5) * quality

  function resize(width, height) {
    w = width
    h = height
    renderer.dpr = sharpness()
    renderer.setSize(w, h)
    canvas.style.width = canvas.style.height = ''
    u.uRes.value = [w, h]
  }

  // the city is painted once for each size of window
  function paint() {
    const key = `${w}x${h}x${Math.round(page.edge)}`
    if (key === painted) return
    painted = key
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5)
    const limit = Math.min(4096, gl.getParameter(gl.MAX_TEXTURE_SIZE))
    farTall = Math.min(h * 1.45, limit / dpr)
    midTall = Math.min(h * 3.1, limit / dpr)
    const shared = { w, view: h, dpr, edge: page.edge, rtl, first, second, words, font }
    for (const [slot, image] of [['tFar', paintFar({ ...shared, h: farTall })], ['tMid', paintMid({ ...shared, h: midTall })]]) {
      gl.deleteTexture(u[slot].value.texture)
      u[slot].value = texture(image, false)
    }
  }

  function draw(now) {
    if (!page || !w) return
    const time = now / 1000
    const dt = Math.min(0.1, Math.max(0, time - last))
    last = time
    const scroll = window.scrollY
    const depth = Math.min(1, Math.max(0, scroll / Math.max(1, page.tall - h)))
    // the layers follow the scroll with a little weight, so an unfolding sign does not make the city jump
    const ease = still ? 1 : 1 - Math.exp(-dt * 14)
    const goFar = still ? 0 : depth * (farTall - h)
    const goMid = still ? 0 : depth * (midTall - h)
    far += (goFar - far) * ease
    mid += (goMid - mid) * ease

    u.uTime.value = still ? 8 : time % 3600
    u.uScroll.value = scroll
    u.uRain.value = still ? 0 : options.rain
    u.uEdge.value = page.edge
    u.uRoof.value = page.roof
    u.uGround.value = page.ground
    u.uSkins.value = page.skins
    u.uFar.value = [far, farTall]
    u.uMid.value = [mid, midTall]

    // the signs nearest the middle of the screen are the ones that light the wall
    const near = []
    for (const s of page.signs) {
      const goal = s.lit ? 1 : 0
      s.power = still ? goal : s.power + (goal - s.power) * (1 - Math.exp(-dt * 13))
      const y = s.y - scroll
      if (s.power > 0.01 && y > -s.h - 420 && y < h + s.h + 300) near.push([Math.abs(y - h * 0.5) - s.h, s, y])
    }
    near.sort((a, b) => a[0] - b[0])
    for (let i = 0; i < LIGHTS; i++) {
      const [, s, y] = near[i] || []
      u.uBox.value[i] = s ? [s.x, y, s.w, s.h] : [0, 0, 1, 1]
      u.uGlow.value[i] = s ? thrown[s.ink].map((v) => v * s.power * s.strength) : [0, 0, 0]
    }

    // the glitch: two frames of slices, then steady
    const since = now - broken
    if (broken && since < GLITCH) u.uWarp.value = 1
    else {
      u.uWarp.value = 0
      slip.fill(0)
    }

    renderer.autoClear = false
    renderer.render({ scene: back })
    for (const t of page.ghosts) {
      const y = t.y - scroll * t.rate - t.home * (1 - t.rate)
      if (y < -t.size * 2.4 || y > h + t.size * 2) continue
      g.uAt.value = [t.x, y]
      g.uSize.value = t.size
      g.uTurn.value = t.turn
      g.uInk.value = inks[t.ink]
      g.uPower.value = t.power
      renderer.render({ scene: beam })
      // a line is one point thick: three beside each other make one of light
      for (const [nudge, power] of [[0, 1], [0.8, 0.55], [-0.8, 0.55]]) {
        g.uNudge.value = nudge
        g.uPower.value = t.power * power
        renderer.render({ scene: ghosts[t.shape % ghosts.length] })
      }
    }
  }

  function tick(now) {
    raf = requestAnimationFrame(tick)
    const gap = now - tick.before
    tick.before = now
    // a computer without a graphics card draws this slowly: give it fewer points to draw
    if (gap > 0 && gap < 1000 && frames < 90) {
      frames++
      if (gap > 55) slow++
      if (frames === 40 && slow > 24 && quality === 1) {
        quality = 0.7
        frames = slow = 0
        resize(w, h)
      }
    }
    draw(now)
  }

  const scene = {
    // where everything stands, measured by the page
    place(next) {
      const powers = new Map((page?.signs || []).map((s) => [s.key, s.power]))
      page = next
      for (const s of page.signs) s.power = powers.get(s.key) ?? 0
      if (next.w !== w || next.h !== h) resize(next.w, next.h)
      paint()
      if (!running) draw(performance.now())
    },
    once: () => !running && draw(performance.now()),
    start() {
      if (running || still) return
      running = true
      tick.before = performance.now()
      last = tick.before / 1000
      raf = requestAnimationFrame(tick)
    },
    stop() {
      running = false
      cancelAnimationFrame(raf)
    },
    // Returns the slips, so the signs in front can break along the same lines.
    glitch() {
      const now = performance.now()
      if (still || !glitch || !running || now - broken < 700) return null
      broken = now
      for (let i = 0; i < SLICES; i++) slip[i] = dice() > 0.42 ? (dice() - 0.5) * 74 : 0
      return { slices: [...slip], lasts: GLITCH }
    },
    destroy() {
      scene.stop()
      gl.getExtension('WEBGL_lose_context')?.loseContext()
    },
  }
  return scene
}
