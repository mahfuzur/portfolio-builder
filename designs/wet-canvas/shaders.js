// All passes work in "paint pixels" with the origin at the top left of the canvas.
// Paint texture: rgb = pigment, a = thickness (0 is bare canvas).

export const VERT = `#version 300 es
in vec2 pos;
void main() { gl_Position = vec4(pos, 0.0, 1.0); }`

const HEAD = `#version 300 es
precision highp float;
precision highp sampler2D;
out vec4 o;
`

const NOISE = `
float hash(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * 0.1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
// Mixing the logs is close to how pigments mix: yellow over blue goes green, not grey.
vec3 pigment(vec3 a, vec3 b, float t) {
  return exp(mix(log(a + 0.012), log(b + 0.012), t)) - 0.012;
}
`

// One short piece of a brush stroke: bristles, two colours loaded side by side,
// and the wet paint underneath dragged along with it.
export const STAMP =
  HEAD +
  NOISE +
  `
uniform sampler2D uPaint;
uniform vec2 uRes, uA, uB;
uniform float uR, uAlong, uSeed, uLoad, uOpacity, uDry, uBody, uRun, uBend;
uniform vec3 uC1, uC2;
void main() {
  vec2 p = gl_FragCoord.xy;
  vec4 cur = texelFetch(uPaint, ivec2(p), 0);
  vec2 d = uB - uA;
  float len = max(length(d), 0.001);
  vec2 dir = d / len;
  vec2 q = p - uA;
  float along = dot(q, dir);
  float across = dot(q, vec2(-dir.y, dir.x)) / uR;
  float t = clamp(along, 0.0, len);
  float u = (uAlong + along) / uR;

  // bristles wander and clump, so the streaks never run perfectly parallel
  float v = across + (noise(vec2(across * 2.6 + uSeed, u * 0.22)) - 0.5) * 0.3 + (noise(vec2(across * 8.0, u * 0.5 + uSeed)) - 0.5) * 0.07;
  float mid = noise(vec2(v * 7.0 + uSeed * 3.0, u * 0.14 + uSeed));
  float fine = mix(noise(vec2(v * 22.0 + uSeed * 7.0, u * 0.3)), noise(vec2(v * 47.0 + uSeed * 2.0, u * 0.55)), 0.3 + 0.35 * mid);
  float broad = noise(vec2(v * 2.2 + uSeed * 5.0, u * 0.09));

  float side = 1.0 - smoothstep(0.84, 1.0, abs(across) + (mid - 0.5) * 0.24 + (fine - 0.5) * 0.1);
  float tip = 1.0 - smoothstep(0.1, 0.34, abs(along - t) / uR + (fine - 0.5) * 0.3 + (mid - 0.5) * 0.16 + across * across * 0.1 - abs(across) * uBend * 0.55);
  if (uRun > 0.5) {
    // a run of paint: no bristles, just a bead sliding down
    side = 1.0 - smoothstep(0.7, 1.0, length(vec2(across, (along - t) / uR)));
    tip = 1.0;
    fine = mid = 0.5 + 0.5 * (1.0 - across * across);
  }
  float touch = side * tip;
  if (touch < 0.004) { o = cur; return; }

  float starve = mix(-0.35, 0.8, (1.0 - uLoad) * uDry);
  float lay = smoothstep(starve - 0.14, starve + 0.14, mix(fine, mid, 0.45)) * touch * uOpacity;

  float pull = min(len * 1.6, uR * 0.6);
  vec4 back = texture(uPaint, (p - dir * pull) / uRes);
  float drag = touch * smoothstep(0.02, 0.12, back.a) * (0.35 + 0.5 * fine);
  vec3 col = pigment(cur.rgb, back.rgb, drag);
  float h = mix(cur.a, back.a, drag);

  vec3 load = pigment(uC1, uC2, smoothstep(0.3, 0.7, broad + (mid - 0.5) * 0.7));
  load *= 0.93 + 0.14 * fine;
  col = pigment(col, load, lay);
  float ridge = uRun > 0.5 ? 0.0 : smoothstep(0.66, 0.9, abs(across)) * 0.3 * mid;
  h = mix(h, (0.2 + 0.36 * fine + 0.42 * mid + ridge) * uBody, lay);
  o = vec4(col, h);
}`

// Low resolution velocity: what the brush leaves moving in the paint behind it.
export const VELOCITY =
  HEAD +
  `
uniform sampler2D uVel;
uniform vec2 uRes, uA, uB, uPush;
uniform float uR, uDecay;
void main() {
  vec2 p = gl_FragCoord.xy, px = 1.0 / uRes, uv = p * px;
  vec2 v = texture(uVel, uv).xy * 0.6
    + (texture(uVel, uv + vec2(px.x, 0)).xy + texture(uVel, uv - vec2(px.x, 0)).xy
    + texture(uVel, uv + vec2(0, px.y)).xy + texture(uVel, uv - vec2(0, px.y)).xy) * 0.1;
  v *= uDecay;
  vec2 d = uB - uA;
  float t = clamp(dot(p - uA, d) / max(dot(d, d), 0.0001), 0.0, 1.0);
  float k = exp(-pow(length(p - uA - d * t) / uR, 2.0));
  v = mix(v, uPush, k * step(0.01, length(uPush)));
  o = vec4(v, 0, 1);
}`

export const FLOW =
  HEAD +
  NOISE +
  `
uniform sampler2D uPaint, uVel;
uniform vec2 uRes;
uniform float uDt;
void main() {
  vec2 p = gl_FragCoord.xy;
  vec4 cur = texelFetch(uPaint, ivec2(p), 0);
  vec2 v = texture(uVel, p / uRes).xy;
  float s = length(v);
  if (s * uDt < 0.25) { o = cur; return; }
  // the paint curls away from the pull instead of sliding as one sheet
  float a = (noise(p * 0.018) - 0.5) * 3.2;
  v = mat2(cos(a), -sin(a), sin(a), cos(a)) * v;
  vec4 from = texture(uPaint, (p - v * uDt) / uRes);
  o = from.a < 0.03 ? cur : from;
}`

export const COPY =
  HEAD +
  `
uniform vec4 uFill;
void main() { o = uFill; }`

// Lights the paint surface and applies what was masked off.
export const SHOW =
  HEAD +
  NOISE +
  `
uniform sampler2D uPaint, uMask;
uniform vec2 uRes, uView;
uniform vec3 uLight, uPaper, uGuard;
uniform float uMasked, uClear, uHalo;
const vec3 LUM = vec3(0.2126, 0.7152, 0.0722);

float lum(vec3 c) { return dot(pow(max(c, 0.0), vec3(2.2)), LUM); }

vec2 masks(vec2 uv) {
  if (uMasked < 0.5) return vec2(0);
  vec2 m = texture(uMask, uv).rg;
  float n = (noise(uv * uRes * 0.35) - 0.5) * 0.34;
  return vec2(smoothstep(0.32, 0.62, m.r), smoothstep(0.3, 0.7, m.g + n * step(0.01, m.g)));
}
float weave(vec2 p) {
  vec2 q = p * 1.35;
  return sin(q.x) * sin(q.y) * 0.22 + (noise(p * 0.55) - 0.5) * 0.9;
}
float relief(vec2 p) {
  vec2 uv = p / uRes;
  vec2 m = masks(uv);
  float h = texture(uPaint, uv).a * (1.0 - max(m.x, m.y));
  float thin = 1.0 - smoothstep(0.0, 0.5, h);
  return h + m.x * 0.05 + weave(p) * (uClear > 0.5 ? 0.0 : 0.028) * (0.35 + 0.65 * thin);
}
void main() {
  vec2 v = vec2(gl_FragCoord.x, uView.y - gl_FragCoord.y);
  vec2 uv = v / uView, p = uv * uRes;
  vec4 c = texture(uPaint, uv);
  vec2 m = masks(uv);
  float on = smoothstep(0.02, 0.16, c.a);
  vec3 col = mix(uPaper, c.rgb, on);

  if (uMasked > 0.5) {
    // around the lettering, cut the light pigments in with dark ones so the name always reads
    float near = textureLod(uMask, uv, uHalo).r + (noise(p * 0.09) - 0.5) * 0.12 + (noise(p * 0.4) - 0.5) * 0.05;
    float halo = smoothstep(0.1, 0.17, near) * on;
    float l = lum(col);
    float t = clamp(log(max(l, 0.0001) / 0.055) / log(max(l, 0.0002) / lum(uGuard)), 0.0, 1.0);
    col = pigment(col, uGuard, t * halo * smoothstep(0.09, 0.15, l));
  }

  float keep = max(m.x, m.y);
  col = mix(col, uPaper, keep);

  float e = 0.9;
  float h0 = relief(p);
  vec3 n = normalize(vec3(h0 - relief(p + vec2(e, 0)), h0 - relief(p + vec2(0, e)), 0.5));
  vec3 l = normalize(uLight);
  float lit = dot(n, l) / l.z;
  col *= clamp(mix(1.0, lit, 0.5), 0.52, 1.32);
  float spec = pow(max(dot(n, normalize(l + vec3(0, 0, 1))), 0.0), 42.0) - pow(max(normalize(l + vec3(0, 0, 1)).z, 0.0), 42.0);
  col += max(spec, 0.0) * 0.16 * on * (1.0 - keep);

  float alpha = uClear > 0.5 ? smoothstep(0.03, 0.14, c.a) : 1.0;
  o = vec4(clamp(col, 0.0, 1.0) * alpha, alpha);
}`
