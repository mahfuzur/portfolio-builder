// The clay. Points come from two pictures of numbers, the form being left and the form being reached, and are
// blended here, so the graphics card does the moulding and a phone can keep up.

const HEAD = `
precision highp float;
precision highp int;
precision highp sampler2D;
`

// where a point of the net is, and which way the surface looks there
const NET = `
uniform sampler2D formA, formB;
uniform mat3 sideA, sideB;
uniform float blend;
uniform ivec2 net;
vec3 point(int i, int j) {
  ivec2 c = ivec2((i + net.x) % net.x, clamp(j, 0, net.y - 1));
  vec3 a = sideA * texelFetch(formA, c, 0).xyz;
  return blend > 0.0 ? mix(a, sideB * texelFetch(formB, c, 0).xyz, blend) : a;
}
vec3 facing(int i, int j) {
  j = clamp(j, 1, net.y - 2);
  vec3 across = point(i + 1, j) - point(i - 1, j);
  vec3 down = point(i, j + 1) - point(i, j - 1);
  vec3 n = cross(down, across);
  float l = length(n);
  return l > 1e-12 ? n / l : vec3(0.0, 1.0, 0.0);
}
`

export const depthVert = `${HEAD}
in vec2 position;
uniform mat4 see;
uniform mat3 spin;
${NET}
void main() {
  gl_Position = see * vec4(spin * point(int(position.x), int(position.y)), 1.0);
}`
export const depthFrag = `${HEAD}
out vec4 ink;
void main() { ink = vec4(1.0); }`

// the outline on the ground: what is low is nearer to it and so darker
export const groundVert = `${HEAD}
in vec2 position;
uniform mat4 see;
uniform mat3 spin;
out float up;
${NET}
void main() {
  vec3 p = spin * point(int(position.x), int(position.y));
  up = p.y;
  gl_Position = see * vec4(p, 1.0);
}`
export const groundFrag = `${HEAD}
in float up;
out vec4 ink;
void main() { ink = vec4(mix(1.0, 0.45, smoothstep(-0.9, 0.7, up)), 0.0, 0.0, 1.0); }`

export const quadVert = `${HEAD}
in vec3 position;
out vec2 at;
void main() {
  at = position.xy * 0.5 + 0.5;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}`
export const blurFrag = `${HEAD}
uniform sampler2D from;
uniform vec2 by;
in vec2 at;
out vec4 ink;
void main() {
  float sum = 0.0;
  float all = 0.0;
  for (int k = -9; k <= 9; k++) {
    float w = exp(-float(k * k) / 30.0);
    sum += texture(from, at + by * float(k)).r * w;
    all += w;
  }
  ink = vec4(sum / all, 0.0, 0.0, 1.0);
}`

// How much sky every point sees, found once for each form by looking at it from many directions.
export const skyFrag = `${HEAD}
uniform sampler2D depth;
uniform mat4 see;
uniform vec3 from;
uniform float share;
${NET}
out vec4 ink;
void main() {
  ivec2 c = ivec2(gl_FragCoord.xy);
  vec3 p = point(c.x, c.y);
  vec3 n = facing(c.x, c.y);
  float lit = max(dot(n, from), 0.0);
  vec4 q = see * vec4(p + n * 0.02, 1.0);
  vec3 s = q.xyz / q.w * 0.5 + 0.5;
  float free = step(s.z - 0.004, texture(depth, s.xy).r);
  // pale sky above, a little light back from the pale ground below
  float sky = 0.72 + 0.28 * from.y;
  ink = vec4(vec3(lit * free * sky * share), 1.0);
}`

export const floorVert = `${HEAD}
in vec3 position;
uniform mat4 view;
uniform float low;
out vec2 at;
void main() {
  at = position.xy;
  gl_Position = view * vec4(position.x * 1.9 + 0.1, low, -position.y * 1.9 - 0.06, 1.0);
}`
export const floorFrag = `${HEAD}
uniform sampler2D outline;
uniform vec3 tone;
in vec2 at;
out vec4 ink;
void main() {
  // the soft part of the shadow leans away from the light, the core stays under the object
  float a = texture(outline, at * 0.5 + 0.5).r;
  float edge = smoothstep(1.0, 0.7, max(abs(at.x), abs(at.y)));
  a = pow(a, 1.25) * 0.5 * edge;
  ink = vec4(tone * a, a);
}`

export const clayVert = `${HEAD}
in vec2 position;
uniform mat4 view;
uniform mat3 spin;
uniform sampler2D skyA, skyB;
${NET}
out vec3 vN;
out vec3 vP;
out vec3 vA;
out vec3 vB;
out float vSky;
flat out vec2 vPart;
void main() {
  int i = int(position.x);
  int j = int(position.y);
  ivec2 c = ivec2(i, j);
  vec4 a = texelFetch(formA, c, 0);
  vec4 b = texelFetch(formB, c, 0);
  vA = a.xyz;
  vB = b.xyz;
  vPart = vec2(a.w, b.w);
  vSky = mix(texelFetch(skyA, c, 0).r, texelFetch(skyB, c, 0).r, blend);
  vN = spin * facing(i, j);
  vP = spin * point(i, j);
  gl_Position = view * vec4(vP, 1.0);
}`

export const clayFrag = `${HEAD}
in vec3 vN;
in vec3 vP;
in vec3 vA;
in vec3 vB;
in float vSky;
flat in vec2 vPart;
uniform float blend;
uniform mat3 frontA, frontB;      // from a side's own space to the room
uniform sampler2D cutA, cutB;
uniform vec2 cutBy;               // how deep the letters of each are at this moment
uniform vec4 planes[25];
uniform vec3 stone;
uniform vec4 planed;              // is A struck in planes, is B, how many planes, how many of them count
uniform sampler2D shade;
uniform mat4 lightSee;
uniform vec3 light, eye;
uniform vec3 clay, dark, bright;
uniform vec4 hot;                 // the part picked out on A and on B, and how strongly
out vec4 ink;

float hash(ivec3 p) {
  uvec3 q = uvec3(p) * uvec3(1597334673u, 3812015801u, 2798796415u);
  uint h = (q.x ^ q.y ^ q.z) * 1597334673u;
  h ^= h >> 15;
  return float(h & 0xffffffu) / 16777215.0;
}
float grain(vec3 p) {
  vec3 f = floor(p);
  vec3 t = p - f;
  t = t * t * (3.0 - 2.0 * t);
  ivec3 c = ivec3(f);
  return mix(
    mix(mix(hash(c), hash(c + ivec3(1, 0, 0)), t.x), mix(hash(c + ivec3(0, 1, 0)), hash(c + ivec3(1, 1, 0)), t.x), t.y),
    mix(mix(hash(c + ivec3(0, 0, 1)), hash(c + ivec3(1, 0, 1)), t.x), mix(hash(c + ivec3(0, 1, 1)), hash(c + ivec3(1, 1, 1)), t.x), t.y),
    t.z);
}
// flecks of grit: a round grain of its own size here and there
float grit(vec3 p, float often) {
  vec3 f = floor(p);
  float most = 0.0;
  for (int k = 0; k < 8; k++) {
    vec3 o = f + vec3(k & 1, (k >> 1) & 1, k >> 2);
    ivec3 c = ivec3(o);
    float h = hash(c);
    if (h > often) continue;
    vec3 at = o + (vec3(hash(c + 311), hash(c + 733), hash(c + 977)) - 0.5) * 0.5;
    float r = mix(0.16, 0.44, fract(h * 97.0));
    most = max(most, smoothstep(r, r * 0.45, distance(p, at)));
  }
  return most;
}
// x: dark flecks, y: pale flecks, z: slow uneven firing, w: tooth
vec4 fired(vec3 p) {
  float a = grit(p * 25.0 + 40.0, 0.3);
  float b = grit(p * 31.0 + 90.0, 0.16);
  return vec4(a, b, grain(p * 2.3 + 20.0) * 0.6 + grain(p * 7.0 + 60.0) * 0.4, grain(p * 130.0 + 200.0));
}

// the flat plane a point lies on, exactly, with a hair of softness at the crease
vec3 struck(vec3 p, out float part) {
  vec3 s = p / stone;
  float best = length(s);
  vec3 n = normalize(s / stone);
  float second = -1.0;
  vec3 m = n;
  part = -1.0;
  for (int k = 0; k < 25; k++) {
    if (float(k) >= planed.z) break;
    float g = dot(p, planes[k].xyz) / planes[k].w;
    if (g > best) {
      second = best; m = n;
      best = g; n = planes[k].xyz;
      part = float(k) < planed.w ? float(k) : -1.0;
    } else if (g > second) { second = g; m = planes[k].xyz; }
  }
  return normalize(mix(n + m, n, smoothstep(0.0, 0.016, best - second)));
}

// letters: bends the normal at the walls, returns (how far in the cut, how much of the key light is lost, gloom)
vec3 letters(sampler2D cut, vec3 p, mat3 front, float deep, inout vec3 n) {
  vec3 own = n * front;
  if (deep <= 0.0 || p.z < 0.0 || own.z < 0.12) return vec3(0.0);
  vec2 at = vec2(0.5 + p.x / 2.4, 0.5 - p.y / 2.4);
  float e = 1.3 / 1024.0;
  vec2 here = texture(cut, at).rg;
  float gx = texture(cut, at + vec2(e, 0.0)).r - texture(cut, at - vec2(e, 0.0)).r;
  float gy = texture(cut, at - vec2(0.0, e)).r - texture(cut, at + vec2(0.0, e)).r;
  n = normalize(n + front * vec3(gx, gy, 0.0) * 2.1 * deep);
  vec3 l = light * front;
  vec2 to = l.xy / max(l.z, 0.3) * 0.034 * deep;
  to = vec2(to.x, -to.y) / 2.4;
  float lost = 0.0;
  for (int k = 1; k <= 5; k++) lost = max(lost, (1.0 - texture(cut, at + to * float(k) / 5.0).r) * (1.15 - 0.15 * float(k)));
  return vec3(here.r, here.r * lost, here.g) * deep;
}

void main() {
  vec3 n = normalize(vN);
  vec2 part = vPart;
  if (planed.x > 0.5) {
    float own;
    vec3 f = frontA * struck(vA, own);
    part.x = own;
    n = normalize(mix(n, f, 1.0 - smoothstep(0.0, 0.7, blend)));
  }
  if (planed.y > 0.5 && blend > 0.0) {
    float own;
    vec3 f = frontB * struck(vB, own);
    part.y = own;
    n = normalize(mix(n, f, smoothstep(0.3, 1.0, blend)));
  }
  vec3 smoothN = n;
  vec4 f = fired(vA);
  if (blend > 0.0) f = mix(f, fired(vB), blend);

  vec3 cut = letters(cutA, vA, frontA, cutBy.x, n);
  if (cutBy.y > 0.0) cut = max(cut, letters(cutB, vB, frontB, cutBy.y, n));
  n = normalize(n + (f.w - 0.5) * 0.09 * vec3(0.7, 1.0, 0.5) - f.x * 0.06 * light);

  // shadow of the object on itself
  vec4 q = lightSee * vec4(vP + smoothN * 0.018, 1.0);
  vec3 s = q.xyz / q.w * 0.5 + 0.5;
  float a = hash(ivec3(gl_FragCoord.xy, 7)) * 6.2832;
  float open = 0.0;
  for (int k = 0; k < 12; k++) {
    float r = sqrt((float(k) + 0.5) / 12.0) * 3.4 / 1024.0;
    float w = a + float(k) * 2.39996;
    open += step(s.z - 0.0022, texture(shade, s.xy + r * vec2(cos(w), sin(w))).r);
  }
  open /= 12.0;

  float face = dot(n, light);
  float key = clamp((face + 0.1) / 1.1, 0.0, 1.0) * open * (1.0 - 0.92 * clamp(cut.y, 0.0, 1.0));
  float sky = vSky * (1.0 - 0.38 * cut.x - 0.24 * cut.z);
  // the pale room gives a little back along the edges
  float rim = pow(1.0 - clamp(dot(smoothN, normalize(eye - vP)), 0.0, 1.0), 3.0);
  float l = key * 0.86 + sky * 0.4 * (0.84 + 0.16 * n.y);

  vec3 body = clay * (1.0 + (f.z - 0.5) * 0.12);
  vec3 col = mix(dark * 0.42, dark, smoothstep(0.0, 0.34, l));
  col = mix(col, body, smoothstep(0.2, 0.9, l));
  col = mix(col, bright, 0.26 * smoothstep(0.88, 1.24, l) + 0.09 * rim * vSky);
  col = mix(col, dark * 0.7, f.x * 0.42);
  col = mix(col, bright, f.y * 0.24 * smoothstep(0.1, 0.7, l));

  float picked = 0.0;
  if (hot.x >= 0.0 && abs(part.x - hot.x) < 0.5) picked = max(picked, hot.z);
  if (hot.y >= 0.0 && abs(part.y - hot.y) < 0.5) picked = max(picked, hot.w);
  col = mix(col, bright, picked * (0.2 + 0.34 * l) * (1.0 - 0.6 * cut.x));
  ink = vec4(col, 1.0);
}`
