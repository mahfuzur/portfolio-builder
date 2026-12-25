// The whole picture behind the signs, in one pass: sky, two layers of city, the wet wall, the pavement and the rain.
// Lengths are CSS pixels, measured from the top left of the screen.
export const LIGHTS = 8
export const SLICES = 14

export const cover = /* glsl */ `#version 300 es
in vec2 position;
out vec2 vUv;
void main() {
  vUv = position * 0.5 + 0.5;
  gl_Position = vec4(position, 0.0, 1.0);
}`

export const picture = /* glsl */ `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 outColor;

uniform vec2 uRes;
uniform float uScroll, uTime, uRain, uRtl, uWarp;
uniform float uEdge, uRoof, uGround;
uniform vec2 uFar, uMid;            // how far each layer has moved, and how tall its picture is
uniform vec3 uSkins;                // page heights at which the wall changes its skin
uniform vec4 uBox[${LIGHTS}];       // each lit sign: centre and half size
uniform vec3 uGlow[${LIGHTS}];      // its colour, already dimmed by how far it has come on
uniform float uSlip[${SLICES}];     // the glitch: a sideways slip for every slice of the screen
uniform vec3 uFirst, uSecond;
uniform sampler2D tFar, tMid, tNoise, tSkin0, tSkin1, tSkin2, tSkin3;

float hash(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * 0.1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}

vec4 layer(sampler2D t, vec2 p, vec2 move) {
  return texture(t, vec2(p.x / uRes.x, 1.0 - (p.y + move.x) / move.y));
}

vec3 city(vec2 p) {
  float depth = clamp(uScroll / max(uGround - uRes.y * 0.5, 1.0), 0.0, 1.0);
  float h = p.y / uRes.y;
  vec2 q = vec2(p.x, p.y + uFar.x * 0.5) / 900.0;
  float cloud = texture(tNoise, q * vec2(0.5, 0.9) + vec2(uTime * 0.0016, 0.0)).r;
  float cloud2 = texture(tNoise, q * vec2(1.1, 2.1) - vec2(uTime * 0.0026, 0.0)).g;
  float bank = smoothstep(0.34, 0.8, cloud * 0.65 + cloud2 * 0.35);
  // the sky is dark overhead and the city lights the cloud from below
  vec3 c = mix(vec3(0.026, 0.020, 0.064), vec3(0.20, 0.13, 0.38), smoothstep(-0.05, 0.8, h));
  c += bank * mix(vec3(0.07, 0.06, 0.17), uFirst * vec3(0.38, 0.28, 0.40), smoothstep(0.05, 0.7, h)) * (0.3 + h);
  vec4 far = layer(tFar, p, uFar);
  c = mix(c, far.rgb, far.a);
  // haze gathers low between the towers
  vec3 haze = mix(vec3(0.27, 0.17, 0.46), uFirst * 0.40 + vec3(0.04, 0.02, 0.12), 0.25 + 0.25 * depth);
  c = mix(c, haze, (0.12 + 0.42 * bank) * smoothstep(0.25, 1.05, h + depth * 0.25) * 0.75);
  vec4 mid = layer(tMid, p, uMid);
  c = mix(c, mid.rgb, mid.a);
  c += haze * 0.13 * bank * smoothstep(0.35, 1.0, h);
  return c;
}

// light from the signs reaching a point in the air
vec3 lit(vec2 p, float reach) {
  vec3 sum = vec3(0.0);
  for (int i = 0; i < ${LIGHTS}; i++) {
    vec2 q = max(abs(p - uBox[i].xy) - uBox[i].zw, 0.0);
    sum += uGlow[i] / (1.0 + dot(q, q) / (reach * reach));
  }
  return sum;
}

vec3 wall(vec2 p, float pageY, float inside) {
  vec2 uv = vec2(p.x, pageY) / 512.0;
  vec4 s = pageY < uSkins.x ? texture(tSkin0, uv) : pageY < uSkins.y ? texture(tSkin1, uv) : pageY < uSkins.z ? texture(tSkin2, uv) : texture(tSkin3, uv);
  // rain runs down in narrow tracks, slowly
  float run = texture(tNoise, vec2(p.x / 190.0, pageY / 2300.0 - uTime * 0.012 * step(0.001, uRain))).r;
  float bead = texture(tNoise, vec2(p.x / 70.0, pageY / 640.0 - uTime * 0.03 * step(0.001, uRain))).g;
  float water = smoothstep(0.46, 0.72, run * 0.6 + bead * 0.4);
  vec2 n = (s.rg - 0.502) * 2.0 + (vec2(bead, run) - 0.47) * 0.35;
  float body = s.b;
  // the sky's own light comes round the open edge
  float sky = exp(-inside / 90.0) * 0.55 + 0.17;
  vec3 c = vec3(0.075, 0.058, 0.135) * body * (0.8 + n.y * 0.5) + vec3(0.17, 0.10, 0.29) * sky * body * (0.55 + 0.6 * max(n.x, 0.0) - 0.4 * n.y);
  c += vec3(0.16, 0.13, 0.27) * water * sky * 0.4;
  vec3 add = vec3(0.0);
  for (int i = 0; i < ${LIGHTS}; i++) {
    vec2 d = p - uBox[i].xy;
    vec2 q = max(abs(d) - uBox[i].zw, 0.0);
    float r = length(q);
    vec2 way = -q * sign(d) / max(r, 1.0);
    float rake = clamp(0.55 + dot(n, way) * 1.5, 0.0, 2.2);
    float near = exp(-r / 34.0) * 0.8 + exp(-r / 120.0) * 0.26;
    // under a sign the wet wall carries its light down as a long smear
    float under = step(0.0, d.y) * smoothstep(34.0, -24.0, abs(d.x) - uBox[i].z) * exp(-q.y / 130.0);
    add += uGlow[i] * (near * rake * (0.26 + body * 0.5) + under * (0.03 + water * 0.42) + near * water * 0.4);
  }
  return c + add;
}

vec3 pavement(vec2 p, float ground) {
  float v = p.y - ground;
  float z = 90.0 / (v + 26.0);                       // how far off this strip of street is
  vec2 street = vec2((p.x - uRes.x * 0.5) * z / 150.0, z * 3.4);
  float rough = texture(tNoise, street * vec2(0.7, 0.55)).r;
  float grain = texture(tNoise, street * vec2(3.1, 2.3)).g;
  float pool = smoothstep(0.36, 0.66, rough);
  vec2 ripple = vec2(texture(tNoise, vec2(p.x / 900.0, v / 95.0 - uTime * 0.03 * step(0.001, uRain))).r, texture(tNoise, vec2(p.x / 1300.0, v / 150.0 + uTime * 0.02 * step(0.001, uRain))).g) - 0.47;
  vec2 sway = ripple * mix(110.0, 46.0, pool) * (0.35 + v / 300.0);
  vec2 m = vec2(p.x + sway.x, ground - v * 1.25 + sway.y);
  vec3 c = vec3(0.04, 0.05, 0.10) * (0.6 + grain * 0.8);
  c += city(vec2(m.x, clamp(m.y, 0.0, uRes.y))) * mix(0.12, 0.6, pool) * step(0.0, m.y);
  for (int i = 0; i < ${LIGHTS}; i++) {
    vec2 q = max(abs(m - uBox[i].xy) - uBox[i].zw, 0.0);
    float near = exp(-q.x / mix(90.0, 26.0, pool)) * exp(-q.y / 110.0);
    c += uGlow[i] * near * mix(0.07, 0.42, pool) * (0.4 + 1.3 * smoothstep(-0.12, 0.2, ripple.x)) * exp(-v / 330.0);
  }
  // kerb and joints
  c *= 0.75 + 0.25 * smoothstep(0.0, 0.05, abs(fract(street.y * 0.6) - 0.5));
  // drops landing
  if (uRain > 0.0) {
    vec2 g = vec2(street.x * 3.0, street.y * 7.0);
    vec2 id = floor(g);
    float life = fract(uTime * 1.3 + hash(id) * 9.0);
    float gate = step(0.72, hash(id + floor(uTime * 1.3 + hash(id) * 9.0)));
    float ring = abs(length((fract(g) - 0.5) * vec2(1.0, 1.0)) - life * 0.45);
    c += vec3(0.5, 0.6, 0.8) * smoothstep(0.07, 0.0, ring) * (1.0 - life) * gate * uRain * 0.4;
  }
  return c;
}

float rain(vec2 p) {
  float sum = 0.0;
  for (int i = 0; i < 3; i++) {
    float k = float(i);
    float wide = 7.0 + k * 9.0;
    float len = 90.0 + k * 110.0;
    vec2 q = vec2(p.x + p.y * (0.05 + 0.012 * k), p.y);
    float col = floor(q.x / wide);
    float a = hash(vec2(col, k * 17.0));
    float y = q.y / len - uTime * (4.2 + a * 1.6 + k * 0.5) + a * 40.0;
    float f = fract(y);
    float on = step(1.0 - 0.32 * uRain, hash(vec2(col, floor(y) + k * 91.0)));
    float line = smoothstep(1.05, 0.25, abs(fract(q.x / wide) - 0.5) * wide);
    sum += line * on * smoothstep(0.45, 0.98, f) * smoothstep(1.0, 0.985, f) * (0.35 + k * 0.33);
  }
  return sum;
}

vec3 scene(vec2 p) {
  float pageY = p.y + uScroll;
  float inside = uRtl > 0.5 ? p.x - (uRes.x - uEdge) : uEdge - p.x;
  float ground = uGround - uScroll;
  vec3 c;
  vec3 air = lit(p, 150.0);
  if (p.y > ground) c = pavement(p, ground);
  else if (inside > 0.0 && pageY > uRoof) {
    c = wall(p, pageY, inside);
    // the corner of the tower: a bright arris, then a pipe
    c += vec3(0.30, 0.20, 0.50) * smoothstep(2.5, 0.0, inside) * 0.9;
    c *= 1.0 - 0.55 * smoothstep(5.0, 0.0, abs(inside - 20.0));
    // the roof throws a little shade, the pavement a little light
    c *= 0.65 + 0.35 * smoothstep(0.0, 60.0, pageY - uRoof);
  } else {
    c = city(p);
    c += air * 0.085;
  }
  if (uRain > 0.0) c += rain(p) * (vec3(0.26, 0.31, 0.46) + air * 0.5);
  // the picture darkens a little toward its corners
  vec2 e = p / uRes - 0.5;
  c *= 1.0 - 0.42 * dot(e, e);
  return c;
}

void main() {
  vec2 p = vec2(vUv.x, 1.0 - vUv.y) * uRes;
  vec3 c;
  if (uWarp > 0.0) {
    float slip = uSlip[int(clamp(p.y / uRes.y, 0.0, 0.999) * float(${SLICES}))];
    p.x += slip;
    float part = 5.0 + abs(slip) * 0.22;
    c = vec3(scene(p + vec2(part, 0.0)).r, scene(p).g, scene(p - vec2(part, 0.0)).b);
  } else c = scene(p);
  // hold the brightest light back from flat white, and break up banding
  c = c / (1.0 + max(c - 0.55, 0.0) * 0.55);
  c += (texture(tNoise, p / 256.0).b - 0.5) * 0.016;
  outColor = vec4(c, 1.0);
}`

// ---------- holograms: abstract solids drawn in lines of light ----------
export const ghostVertex = /* glsl */ `#version 300 es
in vec3 position;
in float along;
uniform vec2 uRes, uAt;
uniform float uSize, uTime, uTurn, uNudge;
uniform float uSlip[${SLICES}];
out float vAlong;
out float vY;
void main() {
  vec3 p = position;
  float a = uTime * uTurn;
  p.xz = mat2(cos(a), -sin(a), sin(a), cos(a)) * p.xz;
  float t = 0.38;
  p.yz = mat2(cos(t), -sin(t), sin(t), cos(t)) * p.yz;
  float k = 3.2 / (3.2 + p.z);
  vec2 s = uAt + vec2(p.x, -p.y) * uSize * k + uNudge;
  s.x += uSlip[int(clamp(s.y / uRes.y, 0.0, 0.999) * float(${SLICES}))];
  vAlong = along;
  vY = s.y;
  gl_Position = vec4(s.x / uRes.x * 2.0 - 1.0, 1.0 - s.y / uRes.y * 2.0, 0.0, 1.0);
}`

export const ghostFragment = /* glsl */ `#version 300 es
precision highp float;
uniform vec3 uInk;
uniform float uTime, uPower;
in float vAlong;
in float vY;
out vec4 outColor;
void main() {
  float scan = 0.55 + 0.45 * step(0.5, fract(vY / 4.0));
  float sweep = 0.5 + 0.5 * smoothstep(0.75, 1.0, fract(vAlong - uTime * 0.12));
  outColor = vec4(uInk, uPower * scan * sweep);
}`

export const beamVertex = /* glsl */ `#version 300 es
in vec2 position;
uniform vec2 uRes, uAt;
uniform float uSize;
out vec2 vP;
void main() {
  vP = position;
  float half_ = mix(0.16, 1.1, position.y);
  vec2 s = uAt + vec2(position.x * half_ * uSize, (1.45 - position.y * 2.6) * uSize);
  gl_Position = vec4(s.x / uRes.x * 2.0 - 1.0, 1.0 - s.y / uRes.y * 2.0, 0.0, 1.0);
}`

export const beamFragment = /* glsl */ `#version 300 es
precision highp float;
uniform vec3 uInk;
uniform float uPower;
in vec2 vP;
out vec4 outColor;
void main() {
  float a = (1.0 - vP.y) * (1.0 - abs(vP.x)) * 0.34;
  outColor = vec4(uInk, a * uPower);
}`
