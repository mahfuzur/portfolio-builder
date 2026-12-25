// The light. One WebGL canvas shows the window and the wall, a second one the flagstones in front of it. Both read the
// same small picture of the glass, so what lies on the floor is the glass itself, thrown there from where the lamp stands.
// Nothing is drawn unless the light changes.
import { cutGlass, paint } from './glass'

const MAX = 8 // panes, the head of the window included
const VERT = `#version 300 es
in vec2 a; out vec2 v;
void main(){ v = a * .5 + .5; gl_Position = vec4(a, 0., 1.); }`

const COMMON = `#version 300 es
precision highp float;
in vec2 v; out vec4 o;
uniform sampler2D uLow, uNoise;
uniform vec4 uWin;                 // x, y, width, height of the window
uniform int uN;
uniform vec4 uPane[${MAX}];         // x0, y0, x1, y1
uniform float uLev[${MAX}];         // how much light stands behind each pane
uniform vec3 uLamp[${MAX}];         // where: x, y, and how low (0 high, 1 low)
uniform vec4 uBeam;                // the first light: x, half width, strength, slant
uniform vec3 uStone;
vec3 lin(vec3 c){ return pow(c, vec3(2.2)); }
vec3 show(vec3 c){ return pow(clamp(c, 0., 1.), vec3(1. / 2.2)); }
float beam(vec2 p){
  float d = (p.x + (p.y - uWin.y) * uBeam.w - uBeam.x) / uBeam.y;
  return uBeam.z * exp(-d * d);
}
vec3 low(vec2 p, float lod){ return lin(textureLod(uLow, (p - uWin.xy) / uWin.zw, lod).rgb); }
// What reaches a point on the floor: x across the page, z from 0 at the wall to 1 near the visitor. Light from high in the
// window lands far from the wall and light from low in it lands close by, so the patches lie in the order of the panes,
// top pane outermost. A low lamp stretches them, a high one draws them in. 'only' keeps to one pane (-1: all of them).
vec3 thrown(float x, float z, int only){
  vec3 sum = vec3(0.);
  for (int i = 0; i < uN; i++) {
    vec4 r = uPane[i];
    float lev = uLev[i];
    if ((lev < .004 && uBeam.z < .004) || (only >= 0 && only != i)) continue;
    vec3 l = uLamp[i];
    float k = .8 * z;
    float wx = (x + l.x * k) / (1. + k);
    float hb = (uWin.y + uWin.w - r.w) / uWin.w, ht = (uWin.y + uWin.w - r.y) / uWin.w;
    float start = mix(.0, .62, hb) * mix(.75, 1.15, l.z), end = mix(.3, 1., ht) * mix(.75, 1.2, l.z);
    if (only >= 0) { start = 0.; end = mix(.7, 1.1, l.z); }
    float q = (z - start) / (end - start);
    float soft = .05 + .12 * z, sx = 4. + 34. * z;
    float m = smoothstep(-soft * .5, soft, q) * smoothstep(1. + soft * .5, 1. - soft, q)
            * smoothstep(r.x - sx, r.x + sx, wx) * smoothstep(r.z + sx, r.z - sx, wx);
    if (m < .002) continue;
    vec2 w = vec2(clamp(wx, r.x + 3., r.z - 3.), mix(r.w, r.y, clamp(q, .02, .98)));
    float e = lev + beam(w) * .9;
    vec3 c = low(w, .6 + 2. * z);
    float g = dot(c, vec3(.3, .5, .2));
    c = max(vec3(0.), mix(vec3(g), c, 1.7));
    sum += c * e * m * (1.15 - .5 * z);
  }
  return sum;
}
// Flagstones: a few rows, wide joints, each stone with its own shade.
float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
vec3 flags(float x, float z, float rows, float wide, float px){
  float r = z * rows, row = floor(r);
  float u = x / wide + .37 * mod(row, 3.) + .11 * hash(vec2(row, 4.));
  float col = floor(u);
  float jx = min(fract(u), 1. - fract(u)) * wide, jz = min(fract(r), 1. - fract(r));
  float joint = smoothstep(0., px, jx - 1.2) * smoothstep(0., .055, jz - .012);
  vec4 n = texture(uNoise, vec2(x / 420., z * 1.3));
  float shade = .82 + .34 * hash(vec2(col, row) + 7.) + (n.a - .5) * .5 + (texture(uNoise, vec2(x / 130., z * 4.)).a - .5) * .28;
  return vec3(shade) * mix(.22, 1., joint);
}
`

const WINDOW = `${COMMON}
uniform sampler2D uGlass;
uniform vec4 uView;                // the part of the page this canvas covers: x, y, width, height
uniform vec4 uArch;                // centre x, spring line y, half width, rise
uniform float uRadius;             // radius of the two arcs, 0 for an ellipse
uniform float uMull, uBand, uSpot, uEven;
// how far a point is outside the opening (negative inside), and the nearest point well inside it
float outside(vec2 p, out vec2 q){
  if (p.y > uArch.y) {
    float e = max(abs(p.x - uArch.x) - uArch.z, p.y - (uWin.y + uWin.w));
    q = vec2(clamp(p.x, uWin.x + 24., uWin.x + uWin.z - 24.), min(p.y, uWin.y + uWin.w - 24.));
    return e;
  }
  if (uRadius > 0.) {
    float s = p.x < uArch.x ? 1. : -1.;
    vec2 c = vec2(uArch.x + s * (uRadius - uArch.z), uArch.y);
    float d = length(p - c);
    q = c + (p - c) / d * (uRadius - 26.);
    return d - uRadius;
  }
  vec2 c = uArch.xy, h = uArch.zw, n = (p - c) / h;
  float f = max(length(n), .0001);
  q = c + (p - c) / f * .9;
  return (f - 1.) * f / max(length(n / h), .00001);
}
void main(){
  vec2 p = uView.xy + vec2(v.x, 1. - v.y) * uView.zw;
  vec3 g = texture(uGlass, vec2(v.x, 1. - v.y)).rgb;
  vec2 q;
  float d = outside(p, q);
  vec4 n = texture(uNoise, p / 260.);
  vec4 fine = texture(uNoise, p.yx / 97.);
  vec3 c;
  if (d < uMull * .5) {
    int pane = -1; int above = -1; float gap = 1e5;
    for (int i = 0; i < uN; i++) {
      vec4 r = uPane[i];
      if (p.x > r.x - uMull * .5 && p.x < r.z + uMull * .5) {
        if (p.y > r.y - uMull * .5 && p.y < r.w + uMull * .5) pane = i;
        else if (p.y > r.w && p.y - r.w < gap) { gap = p.y - r.w; above = i; }
      }
    }
    if (pane < 0 && uBand > 0. && above >= 0 && gap < uBand) {
      // on a narrow window a ledge of stone lies under each pane and takes its colour
      float z = pow(gap / uBand, .8);
      float s = 1. / (1. + z * .16);
      float x = uArch.x + (p.x - uArch.x) * s;
      vec3 st = flags(x, z, 2., 150., 1.5) * lin(uStone) * 5.;
      vec3 lit = thrown(x, z, above);
      c = st * .5 + st * lit * 7.;
      c *= smoothstep(0., .1, z + .02) * mix(1., .55, smoothstep(.86, 1., z));
      o = vec4(show(1. - exp(-c * 1.25)), 1.); return;
    }
    float lev = 0.; vec3 lamp = vec3(0.);
    if (pane >= 0) { lev = uLev[pane]; lamp = uLamp[pane]; }
    float b = beam(p);
    float mx = max(g.r, max(g.g, g.b)), mn = min(g.r, min(g.g, g.b));
    float isGlass = smoothstep(.1, .36, mx);
    float sat = isGlass * (mx - mn) / max(mx, .01);
    float colour = smoothstep(.2, .5, sat);
    // old glass is not flat: long streaks, small swellings, a few seeds
    float streak = texture(uNoise, vec2(p.x / 900. + n.r * .03, p.y / 150.)).b - .5;
    vec2 bump = (n.rg - .5) * 1.4 + (fine.rg - .5) * .6;
    vec2 to = lamp.xy - p;
    float dist = length(to);
    float spot = exp(-dist * dist / (uSpot * uSpot)) * (1. - uEven);
    float core = exp(-dist * dist / (uSpot * uSpot * .06)) * (1. - uEven);
    float I = lev * (mix(1., .8 + .5 * spot, 1. - uEven)) + b * 1.05;
    vec3 base = lin(g);
    float wobble = 1. + (streak * .55 + (n.a - .5) * .35) * mix(.16, 1., colour);
    vec3 glass = base * I * wobble * (1. + colour * .7);
    // the lamp itself, broken up by the uneven surface
    float glint = pow(clamp(dot(bump, normalize(to + .001)) * 1.5 + .12, 0., 1.), 2.);
    glass += base * colour * glint * (lev * spot * 2.4 + b * 1.4);
    glass += mix(base, vec3(1., .93, .75), .4) * core * lev * mix(.05, .5, colour);
    // a little of the night comes through whatever the lamp does
    glass += base * mix(.012, .05, colour) * (1. + n.a) + vec3(.004, .005, .01) * (1. + 2. * fine.b);
    glass = mix(1. - exp(-glass * 1.5), min(glass, 1.), 1. - colour);
    vec3 halo = low(p, 2.) * (lev + b);
    vec3 lead = lin(g) * (1.1 + 5. * halo) + halo * .05 + vec3(.0015);
    c = mix(lead, glass, isGlass);
    c += halo * .05 * isGlass * (1. - colour * .5);
  } else {
    // the wall keeps to itself, except where coloured light runs along the stone beside a lit pane
    float lev = 0.;
    for (int i = 0; i < uN; i++) {
      vec4 r = uPane[i];
      vec2 e = max(max(r.xy - q, q - r.zw), 0.);
      lev += uLev[i] * exp(-dot(e, e) / 1800.);
    }
    lev = min(lev, 1.1) + beam(q);
    float tone = g.r * (1. + (n.a - .5) * .5 + (fine.a - .5) * .4);
    vec3 st = lin(uStone) * tone * tone * 9.;
    vec3 spill = low(q, 4.2) + low(q, 2.5) * .5 * exp(-d / 12.);
    float gm = dot(spill, vec3(.33));
    spill = max(vec3(0.), mix(vec3(gm), spill, 1.5));
    c = st * (.62 + .2 * exp(-d / 300.));
    c += tone * tone * spill * lev * (.9 * exp(-d / 20.) + .2 * exp(-d / 110.));
  }
  o = vec4(show(c), 1.);
}`

const FLOOR = `${COMMON}
uniform vec2 uSize;                // of this canvas, in page pixels
uniform float uCx, uNear;
void main(){
  float y = (1. - v.y) * uSize.y;
  float H = uSize.y * 1.9;
  float s = H / (H + y);
  float z = (1. - s) / (1. - H / (H + uSize.y));
  float x = uCx + (v.x * uSize.x - uCx) * s;
  vec3 st = flags(x, z, 3., 250., 1.6) * lin(uStone) * 6.;
  vec3 lit = thrown(x, z, -1);
  float n = texture(uNoise, vec2(x / 60., z * 7.)).a;
  vec3 c = st * (.32 + .1 * z) + st * lit * 7. * (.9 + .3 * n);
  c *= mix(.35, 1., smoothstep(0., .07, z));
  o = vec4(show(1. - exp(-c * 1.2)), 1.);
}`

// A small tile of uneven glass: slope across, slope down, streak, grain. It repeats without a seam.
function noiseTile(n = 256) {
  let s = 7
  const rnd = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646
  const octave = (cells) => {
    const g = Array.from({ length: cells * cells }, rnd)
    const at = (i, j) => g[((j + cells) % cells) * cells + ((i + cells) % cells)]
    const e = (t) => t * t * (3 - 2 * t)
    return (x, y) => {
      const [u, w] = [(x / n) * cells, (y / n) * cells]
      const [i, j] = [Math.floor(u), Math.floor(w)]
      const [a, b] = [e(u - i), e(w - j)]
      return (at(i, j) * (1 - a) + at(i + 1, j) * a) * (1 - b) + (at(i, j + 1) * (1 - a) + at(i + 1, j + 1) * a) * b
    }
  }
  const [a, b, c, d, k] = [octave(6), octave(14), octave(32), octave(64), octave(9)]
  const h = new Float32Array(n * n)
  const data = new Uint8Array(n * n * 4)
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) h[y * n + x] = a(x, y) * 0.5 + b(x, y) * 0.3 + c(x, y) * 0.2
  const byte = (v) => Math.max(0, Math.min(255, Math.round(v * 255)))
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const i = y * n + x
      data[i * 4] = byte(0.5 + (h[y * n + ((x + 2) % n)] - h[i]) * 5)
      data[i * 4 + 1] = byte(0.5 + (h[((y + 2) % n) * n + x] - h[i]) * 5)
      data[i * 4 + 2] = byte(k(x, y) * 0.6 + b(x, y) * 0.4)
      data[i * 4 + 3] = byte(h[i] * 0.45 + d(x, y) * 0.3 + rnd() * 0.25)
    }
  return { n, data }
}

function stage(canvas, frag, names) {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'low-power' })
  if (!gl) return null
  const prog = gl.createProgram()
  for (const [type, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, frag]]) {
    const sh = gl.createShader(type)
    gl.shaderSource(sh, src)
    gl.compileShader(sh)
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(sh))
    gl.attachShader(prog, sh)
  }
  gl.bindAttribLocation(prog, 0, 'a')
  gl.linkProgram(prog)
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null
  gl.useProgram(prog)
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
  gl.enableVertexAttribArray(0)
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)
  const u = {}
  for (const k of names) u[k] = gl.getUniformLocation(prog, k)
  const texture = (unit, name, wrap, mip) => {
    const t = gl.createTexture()
    gl.activeTexture(gl.TEXTURE0 + unit)
    gl.bindTexture(gl.TEXTURE_2D, t)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR)
    gl.uniform1i(u[name], unit)
    return (source, w, h) => {
      gl.activeTexture(gl.TEXTURE0 + unit)
      gl.bindTexture(gl.TEXTURE_2D, t)
      if (w) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, source)
      else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source)
      if (mip) gl.generateMipmap(gl.TEXTURE_2D)
    }
  }
  return { gl, u, texture, max: gl.getParameter(gl.MAX_TEXTURE_SIZE) }
}

const SHARED = ['uLow', 'uNoise', 'uWin', 'uN', 'uPane', 'uLev', 'uLamp', 'uBeam', 'uStone']
const smooth = (a, b, x) => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

/*
  createLight({ root, win, canvas, floor, colors, seed, even, dawn, rtl, isFixed, onLost })
    even      every pane is lit the same and nothing moves (reduced motion)
    isFixed   (id) => the spot where the visitor fixed a light behind that pane, or null
    all       () => whether a light stands behind every pane
  Returns { point, focus, rest, change, layout, destroy }, or null when the browser cannot do it.
*/
export function createLight(o) {
  const { root, win, canvas, floor } = o
  let a
  let b
  try {
    a = stage(canvas, WINDOW, [...SHARED, 'uGlass', 'uView', 'uArch', 'uRadius', 'uMull', 'uBand', 'uSpot', 'uEven'])
    b = a && stage(floor, FLOOR, [...SHARED, 'uSize', 'uCx', 'uNear'])
  } catch (e) {
    console.warn('Stained Glass: no moving light.', e.message)
    return null
  }
  if (!a || !b) return null
  const noise = noiseTile()
  const setLow = []
  for (const s of [a, b]) {
    s.texture(1, 'uNoise', s.gl.REPEAT, true)(noise.data, noise.n, noise.n)
    setLow.push(s.texture(0, 'uLow', s.gl.CLAMP_TO_EDGE, true))
  }
  const setGlass = a.texture(2, 'uGlass', a.gl.CLAMP_TO_EDGE, false)
  const sheet = document.createElement('canvas') // the painted glass on its way to the graphics card
  const small = document.createElement('canvas')

  let g = null // the measured window
  let cut = null
  let panes = [] // { id, el, r: [x0, y0, x1, y1], level }
  let view = null // the part of the page the big canvas covers
  let scale = 1
  let raf = 0
  let last = 0
  let dead = false
  let focused = null
  const levels = new Map()
  const lamp = { x: 0, y: 0, tx: 0, ty: 0, vx: 0.5, vy: 0.4, rest: true } // page pixels; v* is the place in the browser window it is held at
  const intro = { t: o.dawn && !o.even ? 0 : -1, speed: 1 }

  const px = (style, name, d) => {
    const v = parseFloat(style.getPropertyValue(name))
    return Number.isFinite(v) ? v : d
  }
  const top = () => root.getBoundingClientRect().top

  function measure() {
    const at = root.getBoundingClientRect()
    const style = getComputedStyle(win)
    const rect = (el) => {
      const r = el.getBoundingClientRect()
      return { x: r.left - at.left, y: r.top - at.top, w: r.width, h: r.height }
    }
    // a pane much taller than its inscription keeps the inscription at its own height; the room left over is glazed
    const inner = [...win.querySelectorAll('[data-fit]')]
    for (const el of inner) el.dataset.fit = 'own'
    const own = inner.map((el) => el.offsetHeight)
    for (const el of inner) el.dataset.fit = 'fill'
    const all = inner.map((el) => el.offsetHeight)
    inner.forEach((el, i) => (el.dataset.fit = all[i] - own[i] > px(style, '--spare', 70) ? 'own' : 'fill'))

    const w = rect(win)
    const band = px(style, '--band', 0)
    const mull = px(style, '--mull', 10)
    const rise = rect(win.querySelector('[data-sky]')).h + (band ? 0 : mull / 2)
    const round = win.querySelector('[data-round]')
    const rr = rect(round)
    const list = [...win.querySelectorAll('[data-pane]')].filter((el) => el.offsetWidth && !el.hasAttribute('data-round'))
    const next = {
      seed: o.seed,
      colors: o.colors,
      width: root.clientWidth,
      height: Math.max(root.clientHeight, w.y + w.h),
      win: { ...w, rise, pointed: px(style, '--pointed', 0) > 0 },
      round: { x: rr.x + rr.w / 2, y: rr.y + rr.h / 2, r: rr.w / 2, plain: round.hasAttribute('data-plain') },
      ring: px(style, '--ring', 38),
      lead: px(style, '--lead', 6),
      fine: px(style, '--fine', 4),
      mull,
      band,
      quarry: px(style, '--quarry', 42),
      frame: px(style, '--frame', 40),
      splay: px(style, '--splay', 20),
      panes: list.map((el) => ({ ...rect(el), kind: el.dataset.pane, plain: el.hasAttribute('data-plain'), panels: [...el.querySelectorAll('[data-panel]')].map(rect) })),
    }
    const head = [w.x, w.y, w.x + w.w, w.y + rise - (next.band ? 0 : next.mull / 2)]
    panes = [
      { id: round.dataset.id, el: round, r: head },
      ...list.map((el, i) => ({ id: el.dataset.id, el, r: [next.panes[i].x, next.panes[i].y, next.panes[i].x + next.panes[i].w, next.panes[i].y + next.panes[i].h] })),
    ].slice(0, MAX)
    return next
  }

  function layout() {
    if (dead) return
    const next = measure()
    const same = g && JSON.stringify(next) === JSON.stringify(g)
    g = next
    if (!same) {
      cut = cutGlass(g)
      // the picture the floor and the halos are made from: small, and soft anyway
      const f = Math.min(0.5, 1400 / g.win.h, 700 / g.win.w)
      small.width = Math.max(2, Math.round(g.win.w * f))
      small.height = Math.max(2, Math.round(g.win.h * f))
      paint(small.getContext('2d'), g, cut, [g.win.x, g.win.y, g.win.x + g.win.w, g.win.y + g.win.h], f, true)
      setLow.forEach((set) => set(small))
      view = null
    }
    const h = floor.clientHeight
    const d = Math.min(window.devicePixelRatio || 1, 1.5)
    const [fw, fh] = [Math.round(floor.clientWidth * d), Math.round(h * d)]
    if (h && (floor.width !== fw || floor.height !== fh)) [floor.width, floor.height] = [fw, fh]
    cover()
    hold()
    wake()
  }

  // The big canvas covers a little more than what is in view and travels with the page, so scrolling stays smooth.
  // It is moved, and its piece of the window painted, only when its edge comes near.
  function cover() {
    if (!g) return
    const vh = window.innerHeight
    const y = -top()
    const spare = 120
    if (view && (y >= view.y + spare || view.y <= 0) && (y + vh <= view.y + view.h - spare || view.y + view.h >= g.height - 1)) return
    const h = Math.min(g.height, Math.max(vh * 1.9, vh + 700))
    const from = Math.round(Math.max(0, Math.min(g.height - h, y - (h - vh) / 2)))
    view = { x: 0, y: from, w: g.width, h }
    const want = Math.min(window.devicePixelRatio || 1, 2)
    scale = Math.min(want, Math.sqrt(7e6 / (view.w * h)), a.max / Math.max(view.w, h))
    const [cw, ch] = [Math.round(view.w * scale), Math.round(h * scale)]
    if (canvas.width !== cw || canvas.height !== ch) [canvas.width, canvas.height] = [cw, ch]
    if (sheet.width !== cw || sheet.height !== ch) [sheet.width, sheet.height] = [cw, ch]
    canvas.style.height = `${h}px`
    canvas.style.width = `${view.w}px`
    canvas.style.top = `${from}px`
    paint(sheet.getContext('2d'), g, cut, [0, from, view.w, from + h], scale)
    setGlass(sheet)
    draw()
  }

  // the lamp is held somewhere in the browser window; this is where that is on the page
  function hold() {
    if (lamp.rest) {
      const p = panes.find((q) => q.id === 'about') || panes[0]
      lamp.tx = (p.r[0] + p.r[2]) / 2 + (o.rtl ? 1 : -1) * (p.r[2] - p.r[0]) * 0.22
      lamp.ty = p.r[1] + Math.min(150, (p.r[3] - p.r[1]) / 2)
      return
    }
    lamp.tx = lamp.vx * window.innerWidth - root.getBoundingClientRect().left
    lamp.ty = Math.min(lamp.vy * window.innerHeight - top(), g.win.y + g.win.h - 10)
  }

  const away = (r) => Math.hypot(Math.max(r[0] - lamp.x, 0, lamp.x - r[2]), Math.max(r[1] - lamp.y, 0, lamp.y - r[3]))
  function targets() {
    if (o.even || o.all()) return panes.map(() => 1)
    // the nearest pane is lit fully, its neighbours partly; carried far off across the wall, the lamp reaches less
    const far = panes.map((p) => away(p.r))
    const near = Math.min(...far)
    const reach = 1 - 0.75 * smooth(30, 420, near)
    return panes.map((p, i) => {
      if (o.isFixed(p.id) || focused === p.id) return 1
      if (intro.t >= 0) return 0
      return reach * (far[i] === near ? 1 : 0.74 * Math.exp(-(((far[i] - near) / 240) ** 2)))
    })
  }

  function draw() {
    if (!g || !view || dead) return
    const pane = new Float32Array(MAX * 4)
    const lev = new Float32Array(MAX)
    const lamps = new Float32Array(MAX * 3)
    const vh = window.innerHeight
    const low = Math.max(0, Math.min(1, (lamp.y + top()) / vh))
    panes.forEach((p, i) => {
      pane.set(p.r, i * 4)
      lev[i] = levels.get(p.id) || 0
      const fixed = o.isFixed(p.id)
      const mid = (p.r[0] + p.r[2]) / 2
      if (o.even) lamps.set([mid, (p.r[1] + p.r[3]) / 2, 0.35 + (i % 3) * 0.3], i * 3)
      else if (fixed) lamps.set([p.r[0] + fixed[0] * (p.r[2] - p.r[0]), p.r[1] + fixed[1] * (p.r[3] - p.r[1]), fixed[2]], i * 3)
      else lamps.set([lamp.x, lamp.y, low], i * 3)
    })
    // the first light comes in from one side and slants; it is strongest in the middle of its way
    const t = intro.t
    const run = g.win.w * 1.7 + 400
    const go = t < 0 ? 0 : smooth(0, 1, t)
    const strength = t < 0 ? 0 : smooth(0, 0.12, t) * (1 - smooth(0.78, 1, t))
    const x = o.rtl ? g.win.x + g.win.w + 200 - go * run : g.win.x - 200 + go * run
    const slant = (o.rtl ? -1 : 1) * 0.45
    for (const s of [a, b]) {
      const { gl, u } = s
      gl.uniform4f(u.uWin, g.win.x, g.win.y, g.win.w, g.win.h)
      gl.uniform1i(u.uN, panes.length)
      gl.uniform4fv(u.uPane, pane)
      gl.uniform1fv(u.uLev, lev)
      gl.uniform3fv(u.uLamp, lamps)
      gl.uniform4f(u.uBeam, x, Math.max(90, g.win.w * 0.15), strength, slant)
      gl.uniform3f(u.uStone, ...o.stone)
    }
    {
      const { gl, u } = a
      gl.viewport(0, 0, canvas.width, canvas.height)
      gl.uniform4f(u.uView, view.x, view.y, view.w, view.h)
      gl.uniform4f(u.uArch, cut.arch.cx, cut.arch.base, cut.arch.w, cut.arch.h)
      gl.uniform1f(u.uRadius, cut.arch.r || 0)
      gl.uniform1f(u.uMull, g.mull)
      gl.uniform1f(u.uBand, g.band)
      gl.uniform1f(u.uSpot, Math.max(150, g.win.w * 0.2))
      gl.uniform1f(u.uEven, o.even ? 1 : 0)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
    }
    if (floor.clientHeight) {
      const { gl, u } = b
      gl.viewport(0, 0, floor.width, floor.height)
      gl.uniform2f(u.uSize, floor.clientWidth, floor.clientHeight)
      gl.uniform1f(u.uCx, cut.arch.cx)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
    }
  }

  function tick(now) {
    raf = 0
    if (dead || !g) return
    const dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016)
    last = now
    let busy = false
    if (intro.t >= 0) {
      intro.t += (dt / 2.5) * intro.speed
      busy = true
      if (intro.t >= 1) intro.t = -1
    }
    const k = o.even ? 1 : 1 - Math.exp(-dt / 0.1)
    lamp.x += (lamp.tx - lamp.x) * k
    lamp.y += (lamp.ty - lamp.y) * k
    if (Math.hypot(lamp.tx - lamp.x, lamp.ty - lamp.y) > 0.4) busy = true
    const want = targets()
    panes.forEach((p, i) => {
      const from = levels.get(p.id) || 0
      const to = intro.t >= 0 && !(intro.t > 0.55) ? 0 : want[i]
      const e = o.even ? 1 : 1 - Math.exp(-dt / (to > from ? 0.17 : 0.34))
      let v = from + (to - from) * e
      if (Math.abs(to - v) < 0.004) v = to
      else busy = true
      levels.set(p.id, v)
    })
    draw()
    if (busy) wake()
    else last = 0
  }
  function wake() {
    if (!raf && !dead && !document.hidden) raf = requestAnimationFrame(tick)
  }

  // the lamp goes behind the part of a pane that is in view
  function shineOn(id) {
    const p = panes.find((q) => q.id === id)
    if (!p) return
    const at = root.getBoundingClientRect()
    const y = Math.max(p.r[1] + 30, Math.min(p.r[3] - 30, window.innerHeight * 0.4 - at.top))
    lamp.rest = false
    lamp.vx = ((p.r[0] + p.r[2]) / 2 + at.left) / window.innerWidth
    lamp.vy = (y + at.top) / window.innerHeight
  }

  const hurry = () => {
    if (intro.t >= 0) intro.speed = 3
  }
  const lost = (e) => {
    e.preventDefault()
    if (!dead) o.onLost()
  }
  canvas.addEventListener('webglcontextlost', lost)
  floor.addEventListener('webglcontextlost', lost)
  document.addEventListener('visibilitychange', wake)

  layout()
  lamp.x = lamp.tx
  lamp.y = lamp.ty

  return {
    layout,
    // the lamp goes to a place in the browser window (0 to 1 each way) and is held there while the page scrolls
    point(x, y) {
      if (o.even) return
      hurry()
      lamp.rest = false
      focused = null
      ;[lamp.vx, lamp.vy] = [x, y]
      hold()
      wake()
    },
    scroll() {
      if (!g) return
      cover()
      if (o.even) return
      if (focused) shineOn(focused)
      hold()
      wake()
    },
    focus(id) {
      focused = id
      if (id && !o.even) {
        hurry()
        shineOn(id)
        hold()
      }
      wake()
    },
    // where the lamp stands now, seen from a pane: across, down, and how low
    spot(id) {
      const p = panes.find((q) => q.id === id)
      if (!p) return [0.5, 0.5, 0.5]
      const c = (v) => Math.max(0, Math.min(1, v))
      return [c((lamp.tx - p.r[0]) / (p.r[2] - p.r[0])), c((lamp.ty - p.r[1]) / (p.r[3] - p.r[1])), c((lamp.ty + top()) / window.innerHeight)]
    },
    change: wake,
    destroy() {
      dead = true
      cancelAnimationFrame(raf)
      document.removeEventListener('visibilitychange', wake)
      canvas.removeEventListener('webglcontextlost', lost)
      floor.removeEventListener('webglcontextlost', lost)
      // the contexts stay with their canvases: a remount in development uses them again
      for (const { gl } of [a, b]) {
        for (let i = 0; i < 3; i++) {
          gl.activeTexture(gl.TEXTURE0 + i)
          const t = gl.getParameter(gl.TEXTURE_BINDING_2D)
          if (t) gl.deleteTexture(t)
        }
        const p = gl.getParameter(gl.CURRENT_PROGRAM)
        gl.useProgram(null)
        if (p) gl.deleteProgram(p)
      }
    },
  }
}
