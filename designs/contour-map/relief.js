// Draws the ground. The heights are baked once into a texture; the shader reads them for every
// pixel, lets them sway a little, and rules a line wherever the height is a whole number.
import { CELL, areas, contours } from './land'
import { thin } from './geom'

const VERT = `#version 300 es
void main() { gl_Position = vec4(vec2((gl_VertexID << 1) & 2, gl_VertexID & 2) * 2. - 1., 0., 1.); }`

const FRAG = (blends) => `#version 300 es
${blends ? '#define BLENDS' : ''}
precision highp float;
precision highp sampler2D;
uniform sampler2D uLand, uWords;
uniform vec2 uGrid, uCam, uSheet, uPull;
uniform float uStep, uTall, uTime, uSway, uFine;
uniform vec4 uRing; // where, how strong, how far through
uniform vec3 uLit;
uniform vec3 cPaper, cLine, cIndex, cWater, cWood;
out vec4 o;

// a soft reading of the grid (cubic B-spline). Four linear reads do the work of sixteen,
// but only where the browser can blend full floats; half floats are too coarse and fray the lines.
vec4 land(vec2 p) {
  vec2 q = clamp(p / ${CELL}. , vec2(0.), uGrid - 1.);
  vec2 i = floor(q), f = q - i, f2 = f * f, f3 = f2 * f;
  vec2 w0 = (1. - 3. * f + 3. * f2 - f3) / 6., w1 = (4. - 6. * f2 + 3. * f3) / 6.;
  vec2 w2 = (1. + 3. * f + 3. * f2 - 3. * f3) / 6., w3 = f3 / 6.;
#ifdef BLENDS
  vec2 g0 = w0 + w1, g1 = w2 + w3;
  vec2 a = (i - .5 + w1 / g0) / uGrid, b = (i + 1.5 + w3 / g1) / uGrid;
  return (texture(uLand, a) * g0.x + texture(uLand, vec2(b.x, a.y)) * g1.x) * g0.y
       + (texture(uLand, vec2(a.x, b.y)) * g0.x + texture(uLand, b) * g1.x) * g1.y;
#else
  ivec2 n = ivec2(i), m = ivec2(uGrid) - 1;
  vec4 wx = vec4(w0.x, w1.x, w2.x, w3.x), wy = vec4(w0.y, w1.y, w2.y, w3.y), sum = vec4(0.);
  for (int y = 0; y < 4; y++) for (int x = 0; x < 4; x++)
    sum += texelFetch(uLand, clamp(n + ivec2(x, y) - 1, ivec2(0), m), 0) * wx[x] * wy[y];
  return sum;
#endif
}

void main() {
  vec2 px = vec2(gl_FragCoord.x, uTall - gl_FragCoord.y);
  vec2 at = uCam + px * uStep;

  // slow water: every point is read from a little to one side of itself
  vec2 p = at;
  float t = uTime;
  p += uSway * vec2(
    sin(at.y / 71. + t * .37) + .7 * sin(at.x / 117. - t * .23 + 1.7) + .5 * sin((at.x + at.y) / 43. + t * .51),
    sin(at.x / 79. - t * .33 + .6) + .7 * sin(at.y / 103. + t * .27 + 4.) + .5 * sin((at.x - at.y) / 47. - t * .45));
  // and drags a little behind the hand
  p += uPull * (.6 + .4 * sin(at.x / 60. + at.y / 85.));

  // arrival: rings run inward and close on the summit
  vec2 r = at - uRing.xy;
  float d = length(r);
  float fall = exp(-d / 150.) * uRing.z;
  p -= r * fall * .55;

  vec4 g = land(p);
  float h = g.r;
  h += uRing.z * 1.5 * sin(d * .085 + uRing.w) * exp(-d / 190.) * smoothstep(0., 30., d);

  float slope = length(vec2(dFdx(h), dFdy(h)));
  float n = floor(h + .5);
  float off = abs(h - n) / max(slope, 1e-5);
  float index = 1. - step(.5, abs(mod(n + .5, 5.) - .5));
  float lit = exp(-dot(at - uLit.xy, at - uLit.xy) / 26000.) * uLit.z;

  float wide = mix(.46, .92, index) * uFine;
  float line = 1. - smoothstep(wide - .5, wide + .5, off);
  line *= smoothstep(.0012, .006, slope / uFine);                 // level ground carries no line
  line *= mix(1. - smoothstep(.26, .5, slope), 1., index);       // where lines crowd, the dark ones are left

  float wood = clamp(g.b / max(length(vec2(dFdx(g.b), dFdy(g.b))), 1e-5) / uFine + .5, 0., 1.);
  float shore = g.a;
  float wet = smoothstep(-.006, .006, shore);
  vec3 c = mix(cPaper, cWood, wood * .82);
  vec2 s = at / uSheet;
  float calm = texture(uWords, s).r;
  vec3 ink = mix(mix(cLine, cIndex, index), cIndex, lit * .75);
  c = mix(c, ink, line * (1. - calm) * (1. - wet) * mix(.86, 1., max(index, lit)));

  float bank = length(vec2(dFdx(shore), dFdy(shore)));
  c = mix(c, mix(cWater, cPaper, .55), wet);
  float edge = 1. - smoothstep(.4 * uFine, .4 * uFine + 1., abs(shore) / max(bank, 1e-5));
  float deep = (1. - smoothstep(0., 1., abs(shore - .3) / max(bank, 1e-5))) + (1. - smoothstep(0., 1., abs(shore - .58) / max(bank, 1e-5)));
  c = mix(c, cWater, clamp(edge + deep * .6 * (1. - calm), 0., 1.));
  o = vec4(c, 1.);
}`

const rgb = (hex) => {
  const h = hex.length === 4 ? hex.replace(/[0-9a-f]/gi, '$&$&') : hex
  return [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255)
}

// returns null when the browser cannot do it
export function shaderRelief(canvas, land, colors) {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'low-power' })
  if (!gl) return null
  if (gl.getParameter(gl.MAX_TEXTURE_SIZE) < Math.max(land.nx, land.ny)) return null
  const blends = Boolean(gl.getExtension('OES_texture_float_linear'))
  const program = gl.createProgram()
  for (const [type, source] of [
    [gl.VERTEX_SHADER, VERT],
    [gl.FRAGMENT_SHADER, FRAG(blends)],
  ]) {
    const shader = gl.createShader(type)
    gl.shaderSource(shader, source)
    gl.compileShader(shader)
    gl.attachShader(program, shader)
    gl.deleteShader(shader)
  }
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null
  gl.useProgram(program)
  const u = new Proxy({}, { get: (o, k) => (k in o ? o[k] : (o[k] = gl.getUniformLocation(program, k))) })

  const texture = (unit, filter) => {
    const t = gl.createTexture()
    gl.activeTexture(gl.TEXTURE0 + unit)
    gl.bindTexture(gl.TEXTURE_2D, t)
    for (const [k, v] of [
      [gl.TEXTURE_MIN_FILTER, filter],
      [gl.TEXTURE_MAG_FILTER, filter],
      [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
      [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
    ])
      gl.texParameteri(gl.TEXTURE_2D, k, v)
    return t
  }
  const data = new Float32Array(land.ground.length * 4)
  land.ground.forEach((h, i) => data.set([h, 0, land.wood[i], land.water[i]], i * 4))
  const ground = texture(0, blends ? gl.LINEAR : gl.NEAREST)
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, land.nx, land.ny, 0, gl.RGBA, gl.FLOAT, data)
  const words = texture(1, gl.LINEAR)
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, 1, 1, 0, gl.RED, gl.UNSIGNED_BYTE, new Uint8Array([0]))
  gl.uniform1i(u.uLand, 0)
  gl.uniform1i(u.uWords, 1)
  gl.uniform2f(u.uGrid, land.nx, land.ny)
  gl.uniform2f(u.uSheet, land.W, land.H)
  for (const [k, c] of [['cPaper', 'paper'], ['cLine', 'contour'], ['cIndex', 'index'], ['cWater', 'water'], ['cWood', 'wood']]) gl.uniform3fv(u[k], rgb(colors[c]))
  if (gl.getError()) return null

  return {
    moves: true,
    soften(strokes, k) {
      const most = Math.min(4096, gl.getParameter(gl.MAX_TEXTURE_SIZE))
      const s = Math.min(0.6, most / (land.W * k), most / (land.H * k))
      const c = document.createElement('canvas')
      c.width = Math.ceil(land.W * k * s)
      c.height = Math.ceil(land.H * k * s)
      const x = c.getContext('2d')
      x.fillRect(0, 0, c.width, c.height)
      x.scale(s, s)
      x.lineCap = x.lineJoin = 'round'
      for (const [more, tone] of [[9, '#555'], [4, '#aaa'], [0, '#fff']]) {
        x.strokeStyle = tone
        for (const [pts, width] of strokes) {
          x.lineWidth = width + more
          x.beginPath()
          pts.forEach((p, i) => (i ? x.lineTo(...p) : x.moveTo(...p)))
          x.stroke()
        }
      }
      gl.activeTexture(gl.TEXTURE1)
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, c)
      c.width = c.height = 0
    },
    draw(v) {
      gl.viewport(0, 0, canvas.width, canvas.height)
      gl.uniform2f(u.uCam, v.x / v.k, v.y / v.k)
      gl.uniform1f(u.uStep, 1 / (v.k * v.dpr))
      gl.uniform1f(u.uTall, canvas.height)
      gl.uniform1f(u.uTime, v.time)
      gl.uniform1f(u.uSway, (v.sway * 0.95) / v.k)
      gl.uniform2f(u.uPull, v.pull[0] / v.k, v.pull[1] / v.k)
      gl.uniform1f(u.uFine, Math.max(1, v.dpr))
      gl.uniform4f(u.uRing, ...v.ring)
      gl.uniform3f(u.uLit, ...v.lit)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
    },
    free() {
      gl.deleteTexture(ground)
      gl.deleteTexture(words)
      gl.deleteProgram(program)
      // the same canvas may be asked to draw again at once; only one that has left the page is let go
      setTimeout(() => canvas.isConnected || gl.getExtension('WEBGL_lose_context')?.loseContext())
    },
  }
}

// the same ground without a shader: ruled once, and then only moved
export function stillRelief(canvas, land, colors) {
  const ctx = canvas.getContext('2d')
  if (!ctx) return null
  const path = (lines) => {
    const p = new Path2D()
    for (const line of lines) line.forEach((q, i) => (i ? p.lineTo(q[0], q[1]) : p.moveTo(q[0], q[1])))
    return p
  }
  const all = contours(land).map(([l, line]) => [l, thin(line, 0.4)])
  const plain = path(all.filter(([l]) => l % 5).map((x) => x[1]))
  const dark = path(all.filter(([l]) => l % 5 === 0).map((x) => x[1]))
  const wood = path(areas(land, land.wood))
  const water = path(areas(land, land.water))
  return {
    moves: false,
    soften() {},
    draw(v) {
      const s = v.k * v.dpr
      ctx.setTransform(1, 0, 0, 1, 0, 0)
      ctx.fillStyle = colors.paper
      ctx.fillRect(0, 0, canvas.width, canvas.height)
      ctx.setTransform(s, 0, 0, s, -v.x * v.dpr, -v.y * v.dpr)
      ctx.fillStyle = colors.wood
      ctx.globalAlpha = 0.82
      ctx.fill(wood, 'evenodd')
      ctx.globalAlpha = 1
      ctx.strokeStyle = colors.contour
      ctx.lineWidth = 0.95 / v.k
      ctx.stroke(plain)
      ctx.strokeStyle = colors.index
      ctx.lineWidth = 1.6 / v.k
      ctx.stroke(dark)
      ctx.fillStyle = colors.paper
      ctx.fill(water, 'evenodd')
      ctx.globalAlpha = 0.45
      ctx.fillStyle = colors.water
      ctx.fill(water, 'evenodd')
      ctx.globalAlpha = 1
      ctx.strokeStyle = colors.water
      ctx.stroke(water)
    },
    free() {},
  }
}
