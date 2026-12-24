import { COPY, FLOW, SHOW, STAMP, VELOCITY, VERT } from './shaders'
import { DEFAULTS, PAPER, rgb } from './pigments'

const VEL_SCALE = 10

function program(gl, frag) {
  const p = gl.createProgram()
  for (const [type, src] of [
    [gl.VERTEX_SHADER, VERT],
    [gl.FRAGMENT_SHADER, frag],
  ]) {
    const s = gl.createShader(type)
    gl.shaderSource(s, src)
    gl.compileShader(s)
    gl.attachShader(p, s)
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s))
  }
  gl.bindAttribLocation(p, 0, 'pos')
  gl.linkProgram(p)
  const u = {}
  const count = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) || 0
  for (let i = 0; i < count; i++) {
    const { name } = gl.getActiveUniform(p, i)
    u[name] = gl.getUniformLocation(p, name)
  }
  return { p, u }
}

// Returns null when the browser cannot give us WebGL2, so callers can fall back to 2D.
export function createStudio(canvas) {
  const gl = canvas.getContext('webgl2', { alpha: true, antialias: false, depth: false, premultipliedAlpha: true })
  if (!gl) return null
  const float = gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float')
  const format = float ? [gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT] : [gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE]
  let progs
  try {
    progs = {
      stamp: program(gl, STAMP),
      velocity: program(gl, VELOCITY),
      flow: program(gl, FLOW),
      fill: program(gl, COPY),
      show: program(gl, SHOW),
    }
  } catch (e) {
    console.warn('Paint shaders did not compile, using the still version.', e)
    return null
  }

  const quad = gl.createBuffer()
  gl.bindBuffer(gl.ARRAY_BUFFER, quad)
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
  gl.enableVertexAttribArray(0)
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)

  const target = (w, h) => {
    const tex = gl.createTexture()
    gl.bindTexture(gl.TEXTURE_2D, tex)
    gl.texImage2D(gl.TEXTURE_2D, 0, format[0], w, h, 0, format[1], format[2], null)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
    const fbo = gl.createFramebuffer()
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo)
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0)
    return { tex, fbo, w, h }
  }
  const drop = (t) => {
    if (!t) return
    gl.deleteTexture(t.tex)
    gl.deleteFramebuffer(t.fbo)
  }
  const bind = (unit, tex, loc) => {
    gl.activeTexture(gl.TEXTURE0 + unit)
    gl.bindTexture(gl.TEXTURE_2D, tex)
    gl.uniform1i(loc, unit)
  }
  const draw = () => gl.drawArrays(gl.TRIANGLES, 0, 3)

  const blank = gl.createTexture()
  gl.bindTexture(gl.TEXTURE_2D, blank)
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4))

  function surface(w, h, { flow = false } = {}) {
    let a = target(w, h)
    let b = target(w, h)
    const vw = Math.max(8, Math.round(w / VEL_SCALE))
    const vh = Math.max(8, Math.round(h / VEL_SCALE))
    let va = flow && target(vw, vh)
    let vb = flow && target(vw, vh)
    let mask = null
    let halo = 0

    const fill = (t, c) => {
      const { p, u } = progs.fill
      gl.useProgram(p)
      gl.bindFramebuffer(gl.FRAMEBUFFER, t.fbo)
      gl.viewport(0, 0, t.w, t.h)
      gl.uniform4fv(u.uFill, c)
      draw()
    }
    const paper = rgb(PAPER)
    const clear = () => {
      fill(a, [...paper, 0])
      if (b) fill(b, [...paper, 0])
      if (flow) {
        fill(va, [0, 0, 0, 1])
        fill(vb, [0, 0, 0, 1])
      }
    }
    clear()

    return {
      w,
      h,
      clear,
      dirty: null, // what has been painted since it was last shown
      stamp(s) {
        if (!b) b = target(w, h)
        const m = s.r * (1.4 + (s.bend || 0)) + 2
        const x0 = Math.max(0, Math.floor(Math.min(s.ax, s.bx) - m))
        const y0 = Math.max(0, Math.floor(Math.min(s.ay, s.by) - m))
        const x1 = Math.min(w, Math.ceil(Math.max(s.ax, s.bx) + m))
        const y1 = Math.min(h, Math.ceil(Math.max(s.ay, s.by) + m))
        if (x1 <= x0 || y1 <= y0) return
        const g = this.dirty
        this.dirty = g ? [Math.min(g[0], x0), Math.min(g[1], y0), Math.max(g[2], x1), Math.max(g[3], y1)] : [x0, y0, x1, y1]
        const { p, u } = progs.stamp
        gl.useProgram(p)
        gl.bindFramebuffer(gl.FRAMEBUFFER, b.fbo)
        gl.viewport(0, 0, w, h)
        gl.enable(gl.SCISSOR_TEST)
        gl.scissor(x0, y0, x1 - x0, y1 - y0)
        bind(0, a.tex, u.uPaint)
        gl.uniform2f(u.uRes, w, h)
        gl.uniform2f(u.uA, s.ax, s.ay)
        gl.uniform2f(u.uB, s.bx, s.by)
        gl.uniform1f(u.uR, s.r)
        gl.uniform1f(u.uAlong, s.along)
        gl.uniform1f(u.uSeed, s.seed)
        gl.uniform1f(u.uLoad, s.load)
        gl.uniform1f(u.uOpacity, s.opacity)
        gl.uniform1f(u.uDry, s.dry)
        gl.uniform1f(u.uBody, s.body)
        gl.uniform1f(u.uRun, s.run ? 1 : 0)
        gl.uniform1f(u.uBend, s.bend || 0)
        gl.uniform3fv(u.uC1, s.c1)
        gl.uniform3fv(u.uC2, s.c2)
        draw()
        gl.disable(gl.SCISSOR_TEST)
        gl.bindFramebuffer(gl.READ_FRAMEBUFFER, b.fbo)
        gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, a.fbo)
        gl.blitFramebuffer(x0, y0, x1, y1, x0, y0, x1, y1, gl.COLOR_BUFFER_BIT, gl.NEAREST)
      },
      // push: { ax, ay, bx, by, vx, vy, r } in paint pixels, or null to let it settle
      flow(dt, push) {
        const v = progs.velocity
        gl.useProgram(v.p)
        gl.bindFramebuffer(gl.FRAMEBUFFER, vb.fbo)
        gl.viewport(0, 0, vw, vh)
        bind(0, va.tex, v.u.uVel)
        const k = vw / w
        gl.uniform2f(v.u.uRes, vw, vh)
        gl.uniform2f(v.u.uA, push ? push.ax * k : 0, push ? push.ay * k : 0)
        gl.uniform2f(v.u.uB, push ? push.bx * k : 0, push ? push.by * k : 0)
        gl.uniform2f(v.u.uPush, push ? push.vx : 0, push ? push.vy : 0)
        gl.uniform1f(v.u.uR, push ? push.r * k : 1)
        gl.uniform1f(v.u.uDecay, Math.exp(-dt * 3.4))
        draw()
        ;[va, vb] = [vb, va]

        const f = progs.flow
        gl.useProgram(f.p)
        gl.bindFramebuffer(gl.FRAMEBUFFER, b.fbo)
        gl.viewport(0, 0, w, h)
        bind(0, a.tex, f.u.uPaint)
        bind(1, va.tex, f.u.uVel)
        gl.uniform2f(f.u.uRes, w, h)
        gl.uniform1f(f.u.uDt, dt)
        draw()
        ;[a, b] = [b, a]
        // stamps read one buffer and patch the other, so both must match again
        gl.bindFramebuffer(gl.READ_FRAMEBUFFER, a.fbo)
        gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, b.fbo)
        gl.blitFramebuffer(0, 0, w, h, 0, 0, w, h, gl.COLOR_BUFFER_BIT, gl.NEAREST)
      },
      // reach: how far around the lettering light pigments are held back, in mask pixels
      setMask(source, reach) {
        halo = Math.log2(reach)
        if (!mask) mask = gl.createTexture()
        gl.bindTexture(gl.TEXTURE_2D, mask)
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source)
        gl.generateMipmap(gl.TEXTURE_2D)
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
      },
      show(vw2, vh2, { light = [-0.55, -0.7, 0.75], region = null, clear: see = false, ground = PAPER, guard = DEFAULTS.prussian } = {}) {
        const { p, u } = progs.show
        gl.useProgram(p)
        gl.bindFramebuffer(gl.FRAMEBUFFER, null)
        gl.viewport(0, 0, vw2, vh2)
        bind(0, a.tex, u.uPaint)
        bind(1, mask || blank, u.uMask)
        gl.uniform2f(u.uRes, w, h)
        gl.uniform2f(u.uView, vw2, vh2)
        gl.uniform3fv(u.uLight, light)
        gl.uniform3fv(u.uPaper, rgb(ground))
        gl.uniform3fv(u.uGuard, rgb(guard))
        gl.uniform1f(u.uMasked, mask ? 1 : 0)
        gl.uniform1f(u.uHalo, halo)
        gl.uniform1f(u.uClear, see ? 1 : 0)
        if (region) {
          gl.enable(gl.SCISSOR_TEST)
          gl.scissor(region[0], vh2 - region[1] - region[3], region[2], region[3])
        }
        draw()
        gl.disable(gl.SCISSOR_TEST)
      },
      // finished paintings only need the one buffer
      rest() {
        drop(b)
        b = null
      },
      dispose() {
        ;[a, b, va, vb].forEach(drop)
        if (mask) gl.deleteTexture(mask)
      },
    }
  }

  return {
    gl,
    canvas,
    surface,
    destroy() {
      gl.getExtension('WEBGL_lose_context')?.loseContext()
    },
  }
}
