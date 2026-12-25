// The dust: several thousand points that take their heading from the field, and the light among them.
//
// A particle inside the light warms up at once and cools slowly, so it goes on shining for a second
// after it has left the pool. That is what shows which way everything flows.
// The processor moves the points, WebGL draws each as two short strokes with a fading tail.
import { alongAt, CELLS, clamp, idAt, rest, smooth } from './currents'
import { rgb } from './model'

const POOL = 96 // the light, from its middle to its edge
const BLEND = 1.5 // seconds a field takes to become the next one
const STRIDE = 8

const VERTEX = `#version 300 es
layout(location=0) in vec2 corner;
layout(location=1) in vec4 stroke;
layout(location=2) in vec4 look;
uniform vec2 size;
out float vSide; out float vHalf; out float vShow; out float vHeat; out float vTint;
void main() {
  vec2 way = stroke.zw - stroke.xy;
  float len = length(way);
  way = len > 0.01 ? way / len : vec2(1.0, 0.0);
  float wide = 0.55 + 0.3 * look.z;
  vec2 p = mix(stroke.xy, stroke.zw, corner.x) + way * (corner.x * 2.0 - 1.0) * 0.5;
  p += vec2(-way.y, way.x) * corner.y * (wide + 0.8);
  vSide = corner.y * (wide + 0.8); vHalf = wide;
  vShow = mix(look.x, look.y, corner.x); vHeat = look.z; vTint = look.w;
  gl_Position = vec4(p / size * vec2(2.0, -2.0) + vec2(-1.0, 1.0), 0.0, 1.0);
}`

const FRAGMENT = `#version 300 es
precision mediump float;
in float vSide; in float vHalf; in float vShow; in float vHeat; in float vTint;
uniform vec3 unlit; uniform vec3 warm; uniform vec3 cool;
out vec4 colour;
void main() {
  float a = vShow * clamp(vHalf + 0.5 - abs(vSide), 0.0, 1.0);
  vec3 c = mix(unlit, mix(cool, warm, vTint), min(1.0, vHeat * 1.25));
  colour = vec4(c * a, a * (1.0 - 0.45 * vHeat));
}`

function painter(canvas, colors, most) {
  const gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: 'low-power' })
  if (!gl) return null
  const program = gl.createProgram()
  for (const [kind, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]]) {
    const shader = gl.createShader(kind)
    gl.shaderSource(shader, source)
    gl.compileShader(shader)
    gl.attachShader(program, shader)
  }
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null
  gl.useProgram(program)
  const corners = gl.createBuffer()
  gl.bindBuffer(gl.ARRAY_BUFFER, corners)
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, -1, 1, -1, 0, 1, 1, 1]), gl.STATIC_DRAW)
  gl.enableVertexAttribArray(0)
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)
  const strokes = gl.createBuffer()
  gl.bindBuffer(gl.ARRAY_BUFFER, strokes)
  gl.bufferData(gl.ARRAY_BUFFER, most * 2 * STRIDE * 4, gl.DYNAMIC_DRAW)
  for (const [at, offset] of [[1, 0], [2, 16]]) {
    gl.enableVertexAttribArray(at)
    gl.vertexAttribPointer(at, 4, gl.FLOAT, false, STRIDE * 4, offset)
    gl.vertexAttribDivisor(at, 1)
  }
  gl.enable(gl.BLEND)
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
  for (const k of ['unlit', 'warm', 'cool']) gl.uniform3fv(gl.getUniformLocation(program, k), rgb(colors[k]))
  const size = gl.getUniformLocation(program, 'size')
  return {
    resize(w, h) {
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      canvas.width = Math.round(w * dpr)
      canvas.height = Math.round(h * dpr)
      gl.viewport(0, 0, canvas.width, canvas.height)
      gl.uniform2f(size, w, h)
    },
    draw(data, n) {
      gl.clearColor(0, 0, 0, 0)
      gl.clear(gl.COLOR_BUFFER_BIT)
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, data, 0, n * STRIDE)
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n)
    },
    end: () => gl.getExtension('WEBGL_lose_context')?.loseContext(),
  }
}

// Null when this browser cannot draw it. The page then shows still streamlines instead.
export function createDust(holder, glow, { colors, most, onLit, onFail }) {
  const canvas = document.createElement('canvas')
  const paint = painter(canvas, colors, most)
  if (!paint) return null
  holder.append(canvas)

  const X = new Float32Array(most)
  const Y = new Float32Array(most)
  // two followers a little behind, which make the tail
  const AX = new Float32Array(most)
  const AY = new Float32Array(most)
  const BX = new Float32Array(most)
  const BY = new Float32Array(most)
  const heat = new Float32Array(most)
  const age = new Float32Array(most)
  const life = new Float32Array(most)
  const own = new Float32Array(most)
  const data = new Float32Array(most * 2 * STRIDE)

  let [w, h, n] = [0, 0, 0]
  let now = null // the plan in force
  let from = null // the field it grew out of
  let mix = 1
  let span = BLEND
  let clock = 0
  let frame = 0
  let last = 0
  let paused = false
  let slow = 0

  const light = { x: 0, y: 0, power: 0, lit: -1, since: 0 }
  let hand = null // where the visitor holds the light
  let moved = -99 // when it last moved
  let aim = null // a stream the words have sent it to
  let tour = { i: 0, t: 0.3, left: 0 }

  function born(i, first) {
    const g = now.grid
    for (let tries = 0; tries < 6; tries++) {
      X[i] = Math.random() * w
      Y[i] = Math.random() * h
      const c = Math.round(Y[i] / CELLS) * g.cols + Math.round(X[i] / CELLS)
      if (Math.random() < 0.12 + g.show[c]) break
    }
    AX[i] = BX[i] = X[i]
    AY[i] = BY[i] = Y[i]
    life[i] = 3 + Math.random() * 6
    age[i] = first ? Math.random() * life[i] * 0.7 : 0
    heat[i] = 0
    own[i] = 0.62 + Math.random() * 0.38
  }

  function drift(dt) {
    const many = now.streams.length
    if (aim !== null && now.streams[aim]) {
      tour.t = (tour.t + dt * 0.1) % 1
      const back = now.streams[aim].kind === 'path' ? 0.3 + 0.4 * Math.abs(tour.t * 2 - 1) : tour.t
      return rest(now, aim, back)
    }
    if (!many) {
      tour.t = (tour.t + dt / 15) % 1
      return rest(now, -1, tour.t)
    }
    tour.left -= dt
    const path = now.streams[tour.i % many].kind === 'path'
    if (tour.left <= 0) {
      tour.i = (tour.i + 1) % many
      tour.left = 3.6
      tour.t = path ? 0.2 + Math.random() * 0.35 : Math.random()
    }
    tour.t += dt * (path ? 0.06 : 0.12)
    return rest(now, tour.i % many, path ? Math.min(tour.t, 0.9) : tour.t % 1)
  }

  function step(dt) {
    clock += dt
    if (mix < 1) {
      mix = Math.min(1, mix + dt / span)
      if (mix === 1) from = null
    }
    const held = hand && clock - moved < 6 && aim === null
    const to = held ? hand : drift(dt)
    const k = 1 - Math.exp(-dt * (held ? 13 : 2.6))
    light.x += (to[0] - light.x) * k
    light.y += (to[1] - light.y) * k
    light.power = Math.min(1, light.power + dt / 1.4)
    glow.style.transform = `translate3d(${light.x.toFixed(1)}px,${light.y.toFixed(1)}px,0)`
    glow.style.opacity = light.power.toFixed(2)

    const over = mix > 0.45 ? idAt(now, light.x, light.y) : -1
    if (over >= 0) {
      light.since = clock
      if (over !== light.lit) {
        light.lit = over
        onLit(over, alongAt(now.streams[over], light.x, light.y))
      }
    } else if (light.lit >= 0 && clock - light.since > 0.9) {
      light.lit = -1
      onLit(-1, 0)
    }

    const g = now.grid
    const f = from
    const m = smooth(0, 1, mix)
    const cols = g.cols
    const share = 0.46 * m
    // a current with no streams to light keeps the glow longer, so the light draws its way round
    const cooling = now.streams.length ? 0.85 : 0.3
    for (let i = 0; i < n; i++) {
      const gx = clamp(X[i] / CELLS, 0, cols - 1.001)
      const gy = clamp(Y[i] / CELLS, 0, g.rows - 1.001)
      const ix = gx | 0
      const iy = gy | 0
      const fx = gx - ix
      const fy = gy - iy
      const c = iy * cols + ix
      const p = (1 - fx) * (1 - fy)
      const q = fx * (1 - fy)
      const r = (1 - fx) * fy
      const s = fx * fy
      let vx = g.vx[c] * p + g.vx[c + 1] * q + g.vx[c + cols] * r + g.vx[c + cols + 1] * s
      let vy = g.vy[c] * p + g.vy[c + 1] * q + g.vy[c + cols] * r + g.vy[c + cols + 1] * s
      let show = g.show[c] * p + g.show[c + 1] * q + g.show[c + cols] * r + g.show[c + cols + 1] * s
      if (f) {
        vx = vx * m + (f.vx[c] * p + f.vx[c + 1] * q + f.vx[c + cols] * r + f.vx[c + cols + 1] * s) * (1 - m)
        vy = vy * m + (f.vy[c] * p + f.vy[c + 1] * q + f.vy[c + cols] * r + f.vy[c + cols + 1] * s) * (1 - m)
        show = show * m + (f.show[c] * p + f.show[c + 1] * q + f.show[c + cols] * r + f.show[c + cols + 1] * s) * (1 - m)
      }
      const dx = light.x - X[i]
      const dy = light.y - Y[i]
      const d = Math.sqrt(dx * dx + dy * dy)
      let warm = 0
      if (d < POOL) {
        warm = smooth(POOL, POOL * 0.35, d) * light.power
        const lean = (warm * 9) / (d + 8)
        vx += dx * lean
        vy += dy * lean
      }
      const near = c + (fx > 0.5 ? 1 : 0) + (fy > 0.5 ? cols : 0)
      if (light.lit >= 0 && g.id[near] === light.lit) warm = Math.max(warm, share)
      heat[i] += (warm - heat[i]) * (1 - Math.exp(-dt * (warm > heat[i] ? 6 : cooling)))
      const hot = heat[i]
      const rate = dt * (1 + 0.5 * hot)
      X[i] += vx * rate
      Y[i] += vy * rate
      const lag = 1 - Math.exp(-dt * (8.5 - 5 * hot))
      AX[i] += (X[i] - AX[i]) * lag
      AY[i] += (Y[i] - AY[i]) * lag
      BX[i] += (AX[i] - BX[i]) * lag
      BY[i] += (AY[i] - BY[i]) * lag
      age[i] += dt
      if (age[i] > life[i] || show < 0.02 || X[i] < -30 || Y[i] < -30 || X[i] > w + 30 || Y[i] > h + 30) born(i)

      const fade = Math.min(1, age[i] * 1.1, (life[i] - age[i]) * 0.9)
      const a = Math.min(1, show * own[i] * (0.95 + hot)) * Math.max(0, fade)
      const o = i * 2 * STRIDE
      data[o] = BX[i]
      data[o + 1] = BY[i]
      data[o + 2] = data[o + 8] = AX[i]
      data[o + 3] = data[o + 9] = AY[i]
      data[o + 4] = 0
      data[o + 5] = data[o + 12] = a * 0.55
      data[o + 6] = data[o + 14] = hot
      data[o + 7] = data[o + 15] = g.tint[near]
      data[o + 10] = X[i]
      data[o + 11] = Y[i]
      data[o + 13] = a
    }
  }

  function tick(t) {
    frame = requestAnimationFrame(tick)
    const dt = Math.min(0.034, (t - last) / 1000 || 0.016)
    last = t
    if (!now) return
    const start = performance.now()
    step(dt)
    paint.draw(data, n * 2)
    // a computer that cannot keep up gets fewer points
    slow = slow * 0.97 + (performance.now() - start) * 0.03
    if (slow > 10 && n > 900) {
      n = Math.round(n * 0.8)
      slow = 5
    }
  }
  const go = () => {
    cancelAnimationFrame(frame)
    frame = 0
    last = performance.now()
    if (!paused) frame = requestAnimationFrame(tick)
  }

  const lost = (e) => {
    e.preventDefault()
    onFail()
  }
  canvas.addEventListener('webglcontextlost', lost)

  return {
    wake(next, count, opening) {
      const g = next.grid
      const same = now && now.w === next.w && now.h === next.h
      if (same) {
        // the field as it is this moment, also halfway through a change, is where the new one starts
        const m = smooth(0, 1, mix)
        const blend = (k) => (from ? now.grid[k].map((v, i) => v * m + from[k][i] * (1 - m)) : now.grid[k])
        from = { vx: blend('vx'), vy: blend('vy'), show: blend('show') }
        mix = 0
        span = BLEND
      } else if (opening) {
        // scattered points that hang in the air until the current takes them
        from = { vx: g.vx.map((v) => v * 0.04), vy: g.vy.map((v) => v * 0.04), show: g.show.map((v) => v * 0.7) }
        mix = 0
        span = 2.6
      } else {
        from = null
        mix = 1
      }
      const fresh = !now
      now = next
      if (!same) {
        w = next.w
        h = next.h
        paint.resize(w, h)
        n = Math.min(most, count)
        for (let i = 0; i < n; i++) born(i, true)
      }
      light.lit = -1
      aim = null
      // the first stream comes first; without streams the light starts its round at the upper left
      const start = w < 1100 ? 0.52 : 0.62
      tour = next.streams.length ? { i: next.streams.length - 1, t: 0.3, left: 0.4 } : { i: -1, t: start, left: 0 }
      if (fresh) [light.x, light.y] = rest(next, -1, start)
      go()
    },
    hold(x, y) {
      hand = [x, y]
      moved = clock
    },
    release() {
      hand = null
    },
    aim(i) {
      if (i !== null && i !== aim) tour.t = 0.35
      aim = i
    },
    pause(v) {
      if (paused === v) return
      paused = v
      go()
    },
    stop() {
      cancelAnimationFrame(frame)
      canvas.removeEventListener('webglcontextlost', lost)
      paint.end()
      canvas.remove()
    },
  }
}
