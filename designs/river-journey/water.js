// The moving water. One canvas, half as tall again as the window, lies in the page itself, so it never slides
// against the banks while the page scrolls; it is moved on in steps and drawn again in the same frame.
// Everything it shows is laid out along the current: how far down (in seconds of travel) and how far from the middle.
import { at, clamp, find } from './course'
import { rgb } from './draw'

const EDDIES = 10
const MEETS = 8
const RINGS = 6
const PACE = 0.6 // the whole of the water's movement; at 1 it draws the eye from the words

const VERT = `
attribute vec2 aPos;
attribute vec4 aFlow; // from the middle, half width, along, seconds
attribute vec2 aKind; // 0 river, 1 side stream, 2 sea, 3 pool; and how solid
uniform vec4 uView;   // left, top, width, height of the canvas on the page
varying vec4 vFlow; varying vec2 vKind; varying vec2 vPos;
void main() {
  vFlow = aFlow; vKind = aKind; vPos = aPos;
  vec2 q = (aPos - uView.xy) / uView.zw * 2.0 - 1.0;
  gl_Position = vec4(q.x, -q.y, 0.0, 1.0);
}`

const FRAG = `
precision highp float;
varying vec4 vFlow; varying vec2 vKind; varying vec2 vPos;
uniform float uTime, uPx, uLane, uMix;
uniform vec3 uRiver, uDeep, uLand;
uniform vec4 uEddy[${EDDIES}]; // x, y, size, way
uniform vec4 uMeet[${MEETS}];  // along, bank, half width of the stream, unused
uniform vec3 uRing[${RINGS}];  // x, y, age
uniform vec4 uCalm[2];         // words lying on the sea

float hash(vec2 p) { p = fract(p * vec2(0.1031, 0.1130)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
// strokes in lanes: across is measured in lanes, along in seconds, so they are long in quick water and short in slow
float strokes(float across, float along, float gap, float seed) {
  float lane = floor(across);
  float k = hash(vec2(lane, seed));
  float q = along * (0.34 + 0.2 * k) + k * 31.0;
  float cell = floor(q), f = fract(q);
  float on = step(gap, hash(vec2(cell, lane + seed)));
  float len = 0.45 + 0.5 * hash(vec2(cell + 7.0, lane));
  float taper = smoothstep(0.0, 0.12, f) * smoothstep(len, len - 0.2, f);
  float d = abs(fract(across) - 0.5) * uLane;
  return on * taper * (1.0 - smoothstep(0.35, 0.35 + uPx, d));
}
void main() {
  float d = vFlow.x, h = vFlow.y, s = vFlow.z, t = vFlow.w, kind = vKind.x;
  float wash = noise(vPos * 0.011) * 0.6 + noise(vPos * 0.037 + 9.0) * 0.4;
  vec3 col; float lines = 0.0, dark = 0.0;
  if (kind > 2.5) {                       // the pool: the spring wells up in slow rings
    float r = d / h;
    col = mix(uRiver, uDeep, 0.42 * (1.0 - smoothstep(0.0, 0.9, r)));
    float ring = abs(fract(r * 4.2 - uTime * 0.13 + 0.12 * noise(vPos * 0.05)) - 0.5) * h / 4.2;
    lines = (1.0 - smoothstep(0.3, 0.4 + uPx, ring)) * smoothstep(0.1, 0.4, r) * 0.55 * step(0.35, noise(vPos * 0.045 + uTime * 0.05));
  } else if (kind > 1.5) {                // the sea: lines that follow the shore, then short waves
    col = mix(uRiver, uDeep, smoothstep(0.0, 420.0, d) * 0.92 + 0.08);
    float swell = d + 3.0 * sin(uTime * 0.45 + s * 0.013) + 5.0 * noise(vec2(s * 0.012, d * 0.02));
    float q = sqrt(max(swell, 0.0)) * 0.72;
    float near = 1.0 - smoothstep(60.0, 170.0, d);
    lines = near * (1.0 - smoothstep(0.35, 0.4 + uPx, abs(fract(q) - 0.5) / max(0.36 / sqrt(max(swell, 1.0)), 0.001))) * 0.6;
    // out at sea the waves lie level and forget the shore
    float w = (vPos.y + 7.0 * noise(vPos * vec2(0.009, 0.02))) / 17.0;
    float wave = sin(s * 0.045 + floor(w) * 2.3) * 0.17;
    lines += (1.0 - near) * 0.62 * strokes(w + wave, s * 0.02 + uTime * 0.05, 0.62, 5.0);
    float calm = 1.0;
    for (int i = 0; i < 2; i++) {
      vec2 e = max(uCalm[i].xy - vPos, vPos - uCalm[i].zw);
      calm = min(calm, smoothstep(-4.0, 60.0, max(e.x, e.y)));
    }
    lines *= mix(0.12, 1.0, calm);
  } else {
    float wob = (noise(vec2(t * 0.9 - uTime * 0.25, d * 0.03)) - 0.5) * 1.5;
    float across = d / uLane + wob;
    float along = t - uTime;
    float edge = 1.0 - abs(d) / h;
    float broad = smoothstep(12.0, 60.0, h);
    // a side stream's water is paler, and swirls into the river along the bank it came in by
    float pale = kind;
    for (int i = 0; i < ${MEETS}; i++) {
      if (uMeet[i].z < 0.5 || kind > 0.5) continue;
      float past = s - uMeet[i].x + uMeet[i].z;
      if (past < -6.0 || past > uMix) continue;
      float u = clamp(past / uMix, 0.0, 1.0);
      float from = h - d * uMeet[i].y;
      // folded twice, so that the edge rolls up in curls instead of breaking off
      vec2 q = vec2((t - uTime * 0.55) * 1.3, from * 0.026);
      q += 0.75 * vec2(noise(q * 1.7 + 3.0) - 0.5, noise(q * 1.7 + 17.0) - 0.5);
      q += 0.4 * vec2(noise(q.yx * 3.3 + 5.0) - 0.5, noise(q.yx * 3.3 + 29.0) - 0.5);
      float curl = noise(q * 1.5) - 0.5 + 0.35 * (noise(q * 4.1 + 8.0) - 0.5);
      float front = mix(uMeet[i].z * 0.7, 2.0 * h * 0.8, pow(u, 0.62));
      float body = 1.0 - smoothstep(front * 0.3, front, from + curl * front * 1.1);
      pale = max(pale, body * (1.0 - smoothstep(0.25, 1.0, u)) * smoothstep(-6.0, 3.0, past));
    }
    col = mix(uRiver, uDeep, broad * 0.62 * smoothstep(0.1, 0.85, edge));
    col = mix(col, uDeep, 0.2 * (1.0 - smoothstep(0.0, 0.16 + 3.0 / h, edge)) * (1.0 - pale));
    col = mix(col, mix(uRiver, uLand, 0.42), pale);
    lines = strokes(across, along, 0.46, 1.0) * 0.62 * smoothstep(0.0, 2.5 / h + 0.02, edge);
    dark = strokes(across + 0.5, along + 3.0, 0.62, 4.0) * 0.34;
    for (int i = 0; i < ${EDDIES}; i++) {
      float R = uEddy[i].z;
      vec2 e = vPos - uEddy[i].xy;
      float r = length(e) / max(R, 1.0);
      if (R < 1.0 || r > 1.25) continue;
      float a = atan(e.y, e.x) * uEddy[i].w / 6.28318;
      float arm = abs(fract(a * 1.0 + r * 2.1 + uTime * 0.16) - 0.5) * R / 2.1;
      float in1 = 1.0 - smoothstep(0.75, 1.2, r);
      lines = mix(lines, (1.0 - smoothstep(0.35, 0.45 + uPx, arm)) * 0.7 * smoothstep(0.05, 0.3, r) * (1.0 - smoothstep(0.7, 1.05, r)), in1);
      dark *= 1.0 - in1;
    }
  }
  col *= 0.95 + 0.1 * wash;
  for (int i = 0; i < ${RINGS}; i++) {
    float age = uRing[i].z;
    if (age < 0.0) continue;
    float r = length(vPos - uRing[i].xy);
    float a = 1.0 - age;
    lines = max(lines, a * (1.0 - smoothstep(0.7, 0.8 + uPx, abs(r - 5.0 - age * 62.0))));
    lines = max(lines, a * 0.6 * step(0.12, age) * (1.0 - smoothstep(0.5, 0.6 + uPx, abs(r + 5.0 - age * 62.0))));
  }
  col = mix(col, uDeep * 0.82, dark);
  col = mix(col, mix(uLand, vec3(1.0), 0.35), clamp(lines, 0.0, 1.0));
  gl_FragColor = vec4(col, 1.0) * vKind.y;
}`

/* ---------- the shape of the water as triangles ---------- */

function mesh(g) {
  const v = []
  const strip = (r, kind) => {
    const row = (i, side) => {
      const h = r.h[i]
      const s = r.s[i]
      const solid = Math.min(1, r.from ? s / r.from : 1, r.to ? (r.s[r.n - 1] - s) / r.to : 1)
      return [r.x[i] + side * r.nx[i] * h, r.y[i] + side * r.ny[i] * h, side * h, h, s, r.t[i] + (r.t0 || 0), kind, Math.max(0, solid)]
    }
    for (let i = 0; i < r.n - 1; i++) {
      const [a, b, c, d] = [row(i, 1), row(i, -1), row(i + 1, 1), row(i + 1, -1)]
      v.push(...a, ...b, ...c, ...b, ...d, ...c)
    }
  }
  for (let x = -12; x < g.W + 12; x += 6) {
    const p = (q, y) => [q, y, y - g.shore(q), 1, q, 0, 2, 1]
    const [a, b, c, d] = [p(x, g.shore(x)), p(x + 6, g.shore(x + 6)), p(x, g.H), p(x + 6, g.H)]
    v.push(...a, ...b, ...c, ...b, ...d, ...c)
  }
  for (const r of g.streams) strip(r, 1)
  for (const r of g.channels) if (r.kind === 'branch') strip(r, 0)
  const { x, y, r } = g.pool
  const wob = (i) => r * (0.9 + 0.2 * g.poolWave(i < 20 ? i / 5 : (40 - i) / 5))
  for (let i = 0; i < 40; i++) {
    const q = (n) => {
      const a = (n / 40) * Math.PI * 2
      const w = wob(n % 40)
      return [x + Math.cos(a) * w, y + Math.sin(a) * w * 0.86, w, w, 0, 0, 3, 1]
    }
    v.push(x, y, 0, r, 0, 0, 3, 1, ...q(i), ...q(i + 1))
  }
  strip(g.main, 0)
  for (const r of g.channels) if (r.kind === 'channel') strip(r, 0)
  return new Float32Array(v)
}

function setUp(canvas) {
  const gl = canvas.getContext('webgl', { alpha: true, antialias: true, premultipliedAlpha: true })
  if (!gl) return null
  const program = gl.createProgram()
  for (const [type, text] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]]) {
    const s = gl.createShader(type)
    gl.shaderSource(s, text)
    gl.compileShader(s)
    gl.attachShader(program, s)
    gl.deleteShader(s)
  }
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null
  gl.useProgram(program)
  const names = ['uView', 'uTime', 'uPx', 'uLane', 'uMix', 'uRiver', 'uDeep', 'uLand', 'uEddy', 'uMeet', 'uRing', 'uCalm']
  const u = Object.fromEntries(names.map((n) => [n, gl.getUniformLocation(program, n)]))
  const buffer = gl.createBuffer()
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
  ;[['aPos', 2, 0], ['aFlow', 4, 2], ['aKind', 2, 6]].forEach(([n, size, from]) => {
    const loc = gl.getAttribLocation(program, n)
    gl.enableVertexAttribArray(loc)
    gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 32, from * 4)
  })
  gl.enable(gl.BLEND)
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
  return { gl, u, program, buffer }
}

// Starts the water over a surveyed river. `still` draws it once in every place and moves nothing.
export function startWater({ root, canvas, leaf, g, colors, eddies, still, wantLeaf }) {
  const kit = setUp(canvas)
  const calm = [...root.querySelectorAll('[data-calm]')].slice(0, 2).map((el) => {
    const [a, b] = [el.getBoundingClientRect(), root.getBoundingClientRect()]
    return [a.left - b.left, a.top - b.top, a.right - b.left, a.bottom - b.top]
  })
  let count = 0
  if (kit) {
    const data = mesh(g)
    count = data.length / 8
    kit.gl.bufferData(kit.gl.ARRAY_BUFFER, data, kit.gl.STATIC_DRAW)
    canvas.dataset.on = ''
  }
  const paint = [colors.river, colors.deep, colors.land].map((c) => rgb(c).map((n) => n / 255))
  let sharp = Math.min(window.devicePixelRatio || 1, 2)
  let [left, top, tall, high] = [0, -1, 0, 0]
  let time = 40
  let rush = 0
  let frame = 0
  let before = 0
  let scrolled = window.scrollY
  let seen = true
  let slow = 0
  const rings = []

  const size = () => {
    high = window.innerHeight
    tall = Math.min(g.H, Math.ceil((high * 1.6) / 64) * 64)
    const most = 7e6
    const k = Math.min(sharp, Math.sqrt(most / (g.W * tall)))
    canvas.width = Math.round(g.W * k)
    canvas.height = Math.round(tall * k)
    canvas.style.width = `${g.W}px`
    canvas.style.height = `${tall}px`
    canvas.sharp = k
    if (kit) kit.gl.viewport(0, 0, canvas.width, canvas.height)
    top = -1
  }
  const scroll = () => -root.getBoundingClientRect().top
  // moves the canvas along when the window nears its end; true when it moved
  const follow = (y) => {
    const want = clamp(Math.round((y - (tall - high) / 2) / 128) * 128, 0, Math.max(0, g.H - tall))
    if (want === top) return false
    top = want
    canvas.style.transform = `translateY(${top}px)`
    return true
  }

  const E = new Float32Array(EDDIES * 4)
  const M = new Float32Array(MEETS * 4)
  const R = new Float32Array(RINGS * 3)
  const C = new Float32Array(8).fill(-9999)
  calm.forEach((b, i) => C.set(b, i * 4))
  const mixing = Math.max(420, window.innerHeight)

  const draw = () => {
    if (!kit) return
    const { gl, u } = kit
    const inside = (y, pad) => y > top - pad && y < top + tall + pad
    E.fill(0)
    eddies.filter((e) => inside(e[1], 40)).slice(0, EDDIES).forEach((e, i) => E.set(e, i * 4))
    M.fill(0)
    g.streams.filter((r) => r.meet.y < top + tall + 60 && r.meet.y > top - mixing).slice(-MEETS).forEach((r, i) => M.set([r.s0, r.side * Math.sign(r.meet.nx || 1), g.narrow ? 9 : 15, 0], i * 4))
    for (let i = 0; i < RINGS; i++) R.set(rings[i] ? [rings[i].x, rings[i].y, rings[i].age] : [0, 0, -1], i * 3)
    gl.clearColor(0, 0, 0, 0)
    gl.clear(gl.COLOR_BUFFER_BIT)
    gl.uniform4f(u.uView, left, top, g.W, tall)
    gl.uniform1f(u.uTime, time)
    gl.uniform1f(u.uPx, 1.1 / canvas.sharp)
    gl.uniform1f(u.uLane, g.narrow ? 5.4 : 7.2)
    gl.uniform1f(u.uMix, mixing)
    gl.uniform3fv(u.uRiver, paint[0])
    gl.uniform3fv(u.uDeep, paint[1])
    gl.uniform3fv(u.uLand, paint[2])
    gl.uniform4fv(u.uEddy, E)
    gl.uniform4fv(u.uMeet, M)
    gl.uniform3fv(u.uRing, R)
    gl.uniform4fv(u.uCalm, C)
    gl.drawArrays(gl.TRIANGLES, 0, count)
  }

  /* the leaf, which floats beside the words being read */
  const way = g.way
  const far = way.s[way.n - 1]
  let [ls, lv, spin] = [0, 0, 0]
  const float = (dt, y) => {
    const want = at(way, find(way.y, y + high * 0.46)).s
    const goal = Math.min(far - 12, want)
    // it is carried, not pulled: it starts slowly, and the current has a greatest speed
    lv += ((goal - ls) * 5.5 - lv * 4.6) * dt
    lv = clamp(lv, -1500, 2400)
    ls = clamp(ls + lv * dt, 0, far)
    if (Math.abs(goal - ls) > high * 2.2) ls = goal - Math.sign(goal - ls) * high * 1.2
    const p = at(way, find(way.s, ls))
    const inPool = clamp(1 - ls / g.pool.r, 0, 1)
    const roam = Math.max(0, p.h - 7) * 0.62
    const off = Math.sin(time * 0.37) * roam + Math.sin(time * 0.91 + 2) * roam * 0.3
    const a = time * 0.24
    const x = p.x + p.nx * off * (1 - inPool) + Math.cos(a) * g.pool.r * 0.5 * inPool
    const q = p.y + p.ny * off * (1 - inPool) + Math.sin(a) * g.pool.r * 0.4 * inPool
    spin += (0.22 + Math.min(2.2, Math.abs(lv) / 420)) * dt * Math.sin(time * 0.21 + 0.6)
    const turn = (Math.atan2(-p.nx, p.ny) + Math.sin(time * 0.53) * 0.45 + spin) * 57.3
    leaf.style.transform = `translate(${x.toFixed(1)}px,${q.toFixed(1)}px) rotate(${turn.toFixed(1)}deg)`
  }

  const tick = (now) => {
    frame = requestAnimationFrame(tick)
    const past = now - before
    if (past < 24) {
      if (follow(scroll())) draw()
      return
    }
    const dt = Math.min(0.06, past / 1000)
    before = now
    // a computer that draws slowly gets fewer dots, then still water
    if (kit && past < 1000) {
      slow = clamp(slow + (past > 70 ? 1 : -1.5), 0, 60)
      if (slow >= 60) {
        slow = 0
        if (sharp > 0.75) {
          sharp = sharp > 1 ? 1 : 0.7
          size()
        }
      }
    }
    const y = scroll()
    const v = Math.abs(window.scrollY - scrolled) / Math.max(dt, 0.008)
    scrolled = window.scrollY
    rush += (Math.min(1, v / 1500) - rush) * Math.min(1, dt * 3)
    const flow = dt * PACE * (1 + rush)
    time += flow
    for (let i = rings.length - 1; i >= 0; i--) {
      const r = rings[i]
      r.age += dt / 3.4
      if (r.age >= 1) {
        rings.splice(i, 1)
        continue
      }
      if (!r.ribbon) continue
      r.t += flow
      const p = at(r.ribbon, find(r.ribbon.t, r.t))
      r.x = p.x + p.nx * r.off * p.h
      r.y = p.y + p.ny * r.off * p.h
    }
    if (wantLeaf) float(dt, y)
    follow(y)
    draw()
  }

  const touch = (e) => {
    if (e.button > 0 || e.target.closest?.('a')) return
    const b = root.getBoundingClientRect()
    const [x, y] = [e.clientX - b.left, e.clientY - b.top]
    let hit = null
    for (const r of [g.main, ...g.channels, ...g.streams])
      for (let i = 0; i < r.n; i++) {
        const d = Math.hypot(r.x[i] - x, r.y[i] - y)
        if (d < r.h[i] + 3 && (!hit || d < hit.d)) hit = { d, ribbon: r, t: r.t[i], off: clamp(((x - r.x[i]) * r.nx[i] + (y - r.y[i]) * r.ny[i]) / r.h[i], -1, 1) }
      }
    if (!hit && (y > g.shore(x) || Math.hypot(x - g.pool.x, y - g.pool.y) < g.pool.r)) hit = {}
    if (!hit || e.target.closest?.('[data-calm]')) return
    if (rings.length >= RINGS) rings.shift()
    rings.push({ ...hit, x, y, age: 0 })
  }

  const run = () => {
    cancelAnimationFrame(frame)
    frame = 0
    if (still || document.hidden || !seen) return
    before = performance.now()
    scrolled = window.scrollY
    frame = requestAnimationFrame(tick)
  }
  const later = () => {
    if (still && follow(scroll())) draw()
  }
  const resize = () => {
    if (window.innerHeight === high) return
    size()
    follow(scroll())
    draw()
  }
  const lost = (e) => {
    e.preventDefault()
    delete canvas.dataset.on
  }

  size()
  follow(scroll())
  draw()
  if (wantLeaf && !still) {
    ls = Math.min(far - 12, at(way, find(way.y, Math.max(0, scroll()) + high * 0.46)).s)
    if (scroll() < 40) ls = 0
    float(0.016, scroll())
    leaf.dataset.on = ''
  }
  const watch = new IntersectionObserver(([e]) => {
    seen = e.isIntersecting
    run()
  })
  watch.observe(root)
  window.addEventListener('scroll', later, { passive: true })
  window.addEventListener('resize', resize)
  document.addEventListener('visibilitychange', run)
  canvas.addEventListener('webglcontextlost', lost)
  if (!still) root.addEventListener('pointerdown', touch, { passive: true })
  run()

  return () => {
    cancelAnimationFrame(frame)
    watch.disconnect()
    window.removeEventListener('scroll', later)
    window.removeEventListener('resize', resize)
    document.removeEventListener('visibilitychange', run)
    canvas.removeEventListener('webglcontextlost', lost)
    root.removeEventListener('pointerdown', touch)
    delete canvas.dataset.on
    delete leaf.dataset.on
    if (kit) {
      kit.gl.deleteBuffer(kit.buffer)
      kit.gl.deleteProgram(kit.program)
      // the river is laid again on the same canvas when the words move, so the context goes only with the canvas
      setTimeout(() => canvas.isConnected || kit.gl.getExtension('WEBGL_lose_context')?.loseContext())
    }
  }
}
