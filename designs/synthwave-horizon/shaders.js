// Every surface in the scene. All colours are plain sRGB numbers, mixed and written as they are.

const GROUND = /* glsl */ `
  #define CRESTS 7
  uniform vec3 uCrest[CRESTS];
  float groundAt(float d) {
    float y = 0.0;
    for (int i = 0; i < CRESTS; i++) {
      float t = clamp((d - uCrest[i].x) / uCrest[i].y, -1.0, 1.0);
      y += uCrest[i].z * (0.5 + 0.5 * cos(3.14159265 * t));
    }
    return y;
  }`
const NOISE = /* glsl */ `
  float hash(vec2 p) {
    vec3 q = fract(vec3(p.xyx) * 0.1031);
    q += dot(q, q.yzx + 33.33);
    return fract((q.x + q.y) * q.z);
  }`

// ---------- the sky, and the sun with its slats cut out ----------
export const SKY = {
  vertex: /* glsl */ `
    varying vec3 vDir;
    void main() {
      vDir = position;
      gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0);
      gl_Position.z = gl_Position.w * 0.99999;
    }`,
  fragment: /* glsl */ `
    precision highp float;
    float sq(float x) { return x * x; }
    varying vec3 vDir;
    uniform vec3 uHaze, uMid, uNight, uMagenta, uYellow, uDuskC, uChrome;
    uniform float uSunY, uSunR, uCut, uDusk, uTime, uPx;
    ${NOISE}
    float cloud(vec2 p) {
      vec2 i = floor(p), f = fract(p);
      f = f * f * (3.0 - 2.0 * f);
      return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
    }
    float star(vec2 g, float size, float seed) {
      vec2 id = floor(g);
      float h = hash(id + seed);
      if (h < 0.86) return 0.0;
      vec2 at = vec2(hash(id + seed + 3.1), hash(id + seed + 7.7)) * 0.7 + 0.15;
      float d = length(fract(g) - at);
      float tw = 0.72 + 0.28 * sin(uTime * (0.6 + h * 2.0) + h * 90.0);
      return smoothstep(size, 0.0, d) * tw * (0.35 + 0.65 * hash(id + seed + 1.7));
    }
    void main() {
      vec3 v = normalize(vDir);
      float el = asin(clamp(v.y, -1.0, 1.0));
      float az = atan(v.x, -v.z);
      vec3 col = mix(uHaze, uMid, smoothstep(0.0, 0.2, el));
      col = mix(col, uNight, smoothstep(0.1, 0.62, el));

      // stars come out as the evening goes on, and stay out of the haze
      vec2 g = vec2(az * cos(el), el) * 57.3;
      float clear = smoothstep(0.02 + 0.2 * (1.0 - uDusk), 0.55, el) * (0.35 + 0.65 * uDusk) + 0.55 * uDusk * smoothstep(0.01, 0.12, el);
      float river = exp(-sq((el - 0.34 - az * 0.42) / 0.13)) * uDusk;
      float s = star(g * 0.9, 0.09, 0.0) + star(g * 1.9, 0.12, 19.0) * 0.7 + star(g * 3.6, 0.2, 47.0) * 0.8 * river;
      col += uChrome * s * clear;
      col += mix(uDuskC, uMagenta, 0.35) * river * 0.26 * (0.45 + 0.55 * cloud(g * 0.16) * cloud(g * 0.45 + 9.0) * 2.0);

      // the sun: a flat disc, yellow above and magenta below, with the sky showing through its slats
      vec2 p = vec2(az * cos(uSunY), el - uSunY) / uSunR;
      float r = length(p);
      float aa = uPx / uSunR;
      float disc = smoothstep(aa, -aa, r - 1.0);
      float top = mix(0.56, 0.97, uCut);
      float n = mix(8.5, 10.0, uCut);
      float q = (top - p.y) * n - uTime * 0.05;
      float deep = clamp((top - p.y) / (top + 1.0), 0.0, 1.0);
      float gap = mix(0.1, 0.74, pow(deep, mix(0.85, 0.6, uCut)));
      float fw = aa * n;
      float t = abs(fract(q) - 0.5);
      float slat = p.y < top ? smoothstep(gap * 0.5 - fw, gap * 0.5 + fw, t) : 1.0;
      vec3 face = mix(uMagenta, uYellow, smoothstep(-0.55 + uCut * 0.35, 0.85 + uCut * 0.3, p.y));
      face = mix(face, uMagenta * vec3(0.92, 0.7, 1.05), smoothstep(-0.2, -1.0, p.y) * 0.45);
      float here = smoothstep(-1.75, -1.0, uSunY / uSunR);
      float glow = exp(-max(r - 1.0, 0.0) * 2.3) * 0.42 + exp(-max(r - 1.0, 0.0) * 9.0) * 0.28;
      col = mix(col, mix(uMagenta, uYellow, 0.12 * exp(-max(r - 1.0, 0.0) * 6.0)), glow * 1.15 * (0.3 + 0.7 * here) * (1.0 - 0.45 * uDusk));
      col = mix(col, face, disc * slat);

      col += (hash(gl_FragCoord.xy) - 0.5) / 160.0;
      gl_FragColor = vec4(col, 1.0);
    }`,
}

// ---------- the plain: grid, road, and the sun lying on it ----------
export const PLAIN = {
  vertex: /* glsl */ `
    ${GROUND}
    varying vec3 vWorld;
    void main() {
      vec3 w = (modelMatrix * vec4(position, 1.0)).xyz;
      w.y = groundAt(-w.z);
      vWorld = w;
      gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0);
    }`,
  fragment: /* glsl */ `
    precision highp float;
    float sq(float x) { return x * x; }
    varying vec3 vWorld;
    uniform vec3 uHaze, uNight, uMagenta, uYellow, uGrid, uDuskC, uChrome;
    uniform float uSunY, uSunR, uDusk, uRoad, uTime;
    float line(float x, float width, out float soft) {
      float w = fwidth(x);
      float d = abs(fract(x - 0.5) - 0.5);
      float far = clamp(w * 2.2 - 0.35, 0.0, 1.0);
      soft = exp(-d * 13.0) * (1.0 - far);
      float l = smoothstep(width + w, width - w * 0.2, d);
      return mix(l, width * 2.0 + 0.1, far);
    }
    void main() {
      vec3 toEye = cameraPosition - vWorld;
      float dist = length(toEye);
      vec3 v = toEye / dist;
      float x = vWorld.x;
      float road = smoothstep(uRoad + 0.05, uRoad - 0.05, abs(x));

      vec3 col = mix(uNight * 0.62, uDuskC * 0.2, 0.35);
      // the sun's light on the plain: a long streak, broken like the slats
      float el = asin(clamp(v.y, 0.0, 1.0));
      float az = atan(-v.x, v.z);
      float up = max(uSunY + uSunR * 0.4, 0.0);
      float streak = exp(-sq(az / (uSunR * 0.95))) * exp(-max(el - up, 0.0) / 0.17);
      streak *= smoothstep(-1.5, 0.2, uSunY / uSunR) * (0.72 + 0.28 * sin(vWorld.z * 2.1));
      col += mix(uMagenta, uYellow, exp(-el * 22.0) * 0.4) * streak * 0.5;

      float sx, sz;
      float lx = line(x / 3.0 + 0.5, 0.012, sx);
      float lz = line(vWorld.z / 3.0, 0.012, sz);
      float open = 1.0 - road;
      vec3 grid = mix(uGrid, uDuskC * 1.25, smoothstep(20.0, 150.0, dist) * 0.75);
      col += grid * max(lx * open, lz * mix(1.0, 0.22, road)) * 0.95;
      col += grid * (sx * open + sz * mix(1.0, 0.25, road)) * 0.17;

      // the road: darker, its edges in magenta, a broken line down the middle
      col = mix(col, col * 0.62, road * 0.7);
      float px = fwidth(x);
      float edge = abs(abs(x) - uRoad);
      col += uMagenta * exp(-edge * 3.2) * 0.4;
      col = mix(col, mix(uMagenta, uChrome, 0.18), smoothstep(0.055 + px, 0.055 - px * 0.2, edge));
      float dash = smoothstep(0.06 + px, 0.06 - px * 0.2, abs(x)) * step(0.5, fract(vWorld.z / 6.0));
      col += uYellow * (dash * 0.95 + exp(-abs(x) * 6.0) * 0.12 * step(0.5, fract(vWorld.z / 6.0)));

      float fog = 1.0 - exp(-pow(dist / 175.0, 1.5));
      vec3 air = mix(uHaze * 0.82, uHaze + uMagenta * 0.25, exp(-sq(az / (uSunR * 1.5))) * (1.0 - uDusk));
      gl_FragColor = vec4(mix(col, air, fog), 1.0);
    }`,
}

// ---------- the mountains: triangulated noise, drawn as outlines ----------
export const HILLS = {
  vertex: /* glsl */ `
    ${GROUND}
    ${NOISE}
    attribute vec2 cell;
    attribute vec3 bary;
    uniform float uCell, uSide, uRow;
    varying vec3 vBary;
    varying float vTall, vDist, vShade;
    float tall(vec2 c) {
      float ramp = clamp((c.x - 0.5) / 7.0, 0.0, 1.0);
      float n = hash(c + uSide * 37.0);
      float big = 0.5 + 0.5 * sin(c.y * 0.37 + uSide * 2.0) * cos(c.y * 0.13 + c.x * 0.4);
      return c.x < 0.5 ? 0.0 : ramp * (5.0 + 26.0 * n * n + 12.0 * big * n) * (0.55 + 0.45 * ramp);
    }
    void main() {
      vec2 c = vec2(cell.x, cell.y + uRow);
      float j = hash(c + 5.0 + uSide) - 0.5;
      float d = (c.y + j * 0.5) * uCell;
      float x = uSide * (26.0 + (c.x + (c.x > 0.5 ? j * 0.5 : 0.0)) * uCell);
      vTall = tall(c);
      vec3 w = vec3(x, groundAt(d) + vTall - 0.05, -d);
      vBary = bary;
      vShade = hash(floor(c) + 11.0);
      vDist = length(w - cameraPosition);
      gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0);
    }`,
  fragment: /* glsl */ `
    precision highp float;
    float sq(float x) { return x * x; }
    uniform vec3 uHaze, uNight, uMagenta, uGrid, uDuskC;
    uniform float uDusk;
    varying vec3 vBary;
    varying float vTall, vDist, vShade;
    void main() {
      vec3 w = fwidth(vBary);
      vec3 l = smoothstep(w * 1.25, w * 0.25, vBary);
      float line = max(max(l.x, l.y), l.z);
      vec3 s = exp(-vBary * 16.0);
      float soft = max(max(s.x, s.y), s.z) * (1.0 - clamp(max(w.x, max(w.y, w.z)) * 3.0, 0.0, 1.0));
      vec3 ink = mix(uGrid, mix(uDuskC * 1.3, uMagenta, 0.55), smoothstep(2.0, 24.0, vTall));
      vec3 col = mix(uNight * 0.55, uDuskC * 0.3, vShade * 0.35 + clamp(vTall / 60.0, 0.0, 0.3));
      col += ink * (line * 0.8 + soft * 0.2);
      float fog = 1.0 - exp(-pow(vDist / 230.0, 1.5));
      gl_FragColor = vec4(mix(col, uHaze * 0.82, fog), 1.0);
    }`,
}

// ---------- lines of light, and the dark faces behind them ----------
// `group.x` is how far along the road the thing stands, `group.y` how tall it is, `rise` the height of this point.
const DRAWN = /* glsl */ `
  float drawn(vec2 group, float eyeD) { 
    float away = group.x - eyeD;
    // drawn from the ground up as it comes near, and let down again before anyone drives through it
    return group.y < 0.0 ? 1.0 : smoothstep(118.0, 46.0, away) * smoothstep(5.0, 24.0, away);
  }`
export const LINES = {
  vertex: /* glsl */ `
    attribute vec3 a, b, ink;
    attribute vec4 more; // width, distance along the road, height, brightness
    attribute vec2 rise;
    uniform vec2 uRes;
    uniform float uF, uEyeD;
    varying vec3 vInk;
    varying float vAcross, vCore, vHalo, vFade, vRise, vLimit;
    ${DRAWN}
    void main() {
      vec4 pa = viewMatrix * vec4(a, 1.0);
      vec4 pb = viewMatrix * vec4(b, 1.0);
      float n = -0.4;
      vec2 rr = rise;
      if (pa.z > n && pb.z > n) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
      if (pa.z > n) { float t = (pa.z - n) / (pa.z - pb.z); pa = mix(pa, pb, t); rr.x = mix(rr.x, rr.y, t); }
      if (pb.z > n) { float t = (pb.z - n) / (pb.z - pa.z); pb = mix(pb, pa, t); rr.y = mix(rr.y, rr.x, t); }
      vec4 ca = projectionMatrix * pa;
      vec4 cb = projectionMatrix * pb;
      vec2 sa = ca.xy / ca.w * uRes * 0.5;
      vec2 sb = cb.xy / cb.w * uRes * 0.5;
      vec2 dir = sb - sa;
      float len = length(dir);
      dir = len > 0.001 ? dir / len : vec2(1.0, 0.0);
      vec4 c = position.x < 0.5 ? ca : cb;
      float z = position.x < 0.5 ? -pa.z : -pb.z;
      float wide = more.x * uF / z;
      vCore = clamp(wide, 0.55, 30.0);
      vHalo = clamp(wide * 7.0, 2.5, 120.0);
      vAcross = position.y * vHalo;
      vec2 at = (position.x < 0.5 ? sa : sb) + vec2(-dir.y, dir.x) * vAcross + dir * (position.x * 2.0 - 1.0) * vCore * 0.5;
      gl_Position = vec4(at / (uRes * 0.5), c.z / c.w, 1.0);
      vInk = ink;
      vRise = position.x < 0.5 ? rr.x : rr.y;
      vLimit = drawn(more.yz, uEyeD) * abs(more.z) * 1.04;
      vFade = smoothstep(0.6, 4.0, z) * exp(-pow(z / 120.0, 1.6)) * more.w * min(1.0, wide / 0.55 + 0.35);
    }`,
  fragment: /* glsl */ `
    precision highp float;
    float sq(float x) { return x * x; }
    varying vec3 vInk;
    varying float vAcross, vCore, vHalo, vFade, vRise, vLimit;
    void main() {
      if (vRise > vLimit) discard;
      float d = abs(vAcross);
      float core = smoothstep(vCore + 0.6, max(vCore - 0.6, 0.0), d);
      float halo = pow(max(1.0 - d / vHalo, 0.0), 2.6) * 0.32;
      float tip = exp(-(vLimit - vRise) * 2.5) * step(vRise + 0.02, vLimit) * step(vLimit, 900.0);
      vec3 col = vInk * (core * 0.95 + halo) + vec3(1.0) * core * (0.08 + tip * 0.7);
      gl_FragColor = vec4(col * vFade, 1.0);
    }`,
}
export const FACES = {
  vertex: /* glsl */ `
    attribute vec4 more; // shade, distance along the road, height, rise
    uniform float uEyeD;
    varying float vShade, vRise, vLimit, vDist;
    ${DRAWN}
    void main() {
      vShade = more.x;
      vRise = more.w;
      vLimit = drawn(more.yz, uEyeD) * abs(more.z) * 1.04;
      vec4 p = viewMatrix * vec4(position, 1.0);
      vDist = -p.z;
      gl_Position = projectionMatrix * p;
    }`,
  fragment: /* glsl */ `
    precision highp float;
    float sq(float x) { return x * x; }
    uniform vec3 uHaze, uNight, uDuskC;
    varying float vShade, vRise, vLimit, vDist;
    void main() {
      if (vRise > vLimit) discard;
      vec3 col = mix(uNight * 0.5, uDuskC * 0.55, vShade);
      gl_FragColor = vec4(mix(col, uHaze * 0.82, 1.0 - exp(-pow(vDist / 190.0, 1.5))), 1.0);
    }`,
}

// ---------- a pool of light on the ground ----------
export const POOL = {
  vertex: /* glsl */ `
    varying vec2 vUv;
    varying float vDist;
    void main() {
      vUv = uv * 2.0 - 1.0;
      vec4 p = modelViewMatrix * vec4(position, 1.0);
      vDist = -p.z;
      gl_Position = projectionMatrix * p;
    }`,
  fragment: /* glsl */ `
    precision highp float;
    float sq(float x) { return x * x; }
    varying vec2 vUv;
    varying float vDist;
    uniform vec3 uInk;
    uniform float uPower;
    void main() {
      float d = max(1.0 - length(vUv), 0.0);
      gl_FragColor = vec4(uInk * d * d * uPower * exp(-pow(vDist / 110.0, 1.6)), 1.0);
    }`,
}

// ---------- chrome ----------
export const CHROME = {
  vertex: /* glsl */ `
    uniform vec2 uSize; // in ems
    uniform float uDeep;
    varying vec2 vEm;
    varying float vLayer, vDist;
    varying vec3 vView;
    #ifdef STACK
      attribute float layer;
    #endif
    void main() {
      vec3 p = position;
      vLayer = 0.0;
      #ifdef STACK
        vLayer = layer;
        p.z -= layer * uDeep;
      #endif
      vEm = uv * uSize;
      vec4 w = modelMatrix * vec4(p, 1.0);
      vView = w.xyz - cameraPosition;
      vec4 q = viewMatrix * w;
      vDist = -q.z;
      gl_Position = projectionMatrix * q;
    }`,
  fragment: /* glsl */ `
    precision highp float;
    float sq(float x) { return x * x; }
    uniform sampler2D uMap;
    uniform vec2 uSize, uTexel;
    uniform vec4 uRow; // pad, face, pitch, rows
    uniform vec3 uHaze, uNight, uMagenta, uYellow, uDuskC, uChrome, uGrid;
    uniform float uShow, uGlint, uTilt, uHaloSize, uSmall;
    varying vec2 vEm;
    varying float vLayer, vDist;
    varying vec3 vView;
    void main() {
      vec2 uv = vEm / uSize;
      float d = texture2D(uMap, uv).r;
      float aa = max(fwidth(d), 0.0008) * 0.75;
      float fog = 1.0 - exp(-pow(vDist / 210.0, 1.6));
      #ifdef STACK
        // the depth of a letter: the same outline, stacked away from the reader
        float a = smoothstep(-aa, aa, d + 0.012);
        if (a < 0.35) discard;
        vec3 side = mix(uMagenta * 0.9, uDuskC * 0.75, smoothstep(0.05, 0.6, vLayer));
        side = mix(side, uNight, smoothstep(0.55, 1.0, vLayer) * 0.8);
        gl_FragColor = vec4(mix(side, uHaze * 0.82, fog) * uShow, a * uShow);
      #else
        float k = floor(clamp((uSize.y - uRow.x - vEm.y) / uRow.z, 0.0, uRow.w - 1.0));
        float y = 1.0 - (uSize.y - uRow.x - k * uRow.z - vEm.y) / uRow.y; // 0 at the foot of a letter, 1 at its head
        vec2 g = vec2(texture2D(uMap, uv + vec2(uTexel.x, 0.0)).r - texture2D(uMap, uv - vec2(uTexel.x, 0.0)).r,
                      texture2D(uMap, uv + vec2(0.0, uTexel.y)).r - texture2D(uMap, uv - vec2(0.0, uTexel.y)).r);
        g = length(g) > 1e-5 ? normalize(g) : vec2(0.0);
        float bevel = 1.0 - smoothstep(0.012, 0.026, d);
        // what the metal reflects: a dark plain, a hard horizon, a bright sky above it
        float bow = y + uTilt + 0.03 * sin(vEm.x * 1.7 + uTilt * 9.0) - g.y * 0.05 * bevel;
        float line = 0.45;
        vec3 sky = mix(vec3(1.0), mix(uChrome * 0.62, uDuskC, 0.42), smoothstep(line, 1.06, bow));
        vec3 land = mix(uNight * 0.75, mix(uMagenta, uChrome, 0.32), smoothstep(line, -0.12, bow));
        land = mix(land, uNight * 0.55, smoothstep(line - 0.13, line, bow));
        // small letters keep only a hint of the dark half, so that they can still be read
        land = mix(land, uChrome * 0.86, uSmall * 0.62);
        sky = mix(sky, vec3(1.0), uSmall * 0.4);
        float w = max(fwidth(bow), 0.001);
        vec3 metal = mix(land, sky, smoothstep(line - w, line + w, bow));
        // bevelled edges: light from above, the road's magenta from below
        float lit = -g.y * 0.8 + g.x * 0.35;
        vec3 rim = mix(mix(uNight, uMagenta, 0.42), vec3(1.0), smoothstep(-0.6, 0.75, lit));
        metal = mix(metal, rim, bevel * 0.92 * (1.0 - uSmall * 0.6));
        float run = vEm.x - vEm.y * 0.45 - uGlint;
        metal += vec3(1.0) * exp(-run * run * 16.0) * 0.6;
        float face = smoothstep(-aa, aa, d);
        float keep = smoothstep(-0.034 - aa, -0.034 + aa, d); // a dark line that holds the letter off the sky
        float neon = exp(-sq((d + 0.05) / (0.011 + aa)));
        float drop = clamp(0.62 - 0.38 * (y - 0.2), 0.3, 1.0); // more light under the letters than over them
        float halo = exp(min(d + 0.05, 0.0) * 15.0) * 0.6 * drop * uHaloSize * smoothstep(-0.33, -0.2, d);
        vec3 col = mix(uNight * 0.6, metal, face);
        col = mix(col, uHaze * 0.82, fog * 0.85) * keep;
        vec3 light = (mix(uMagenta, vec3(1.0), 0.25) * neon + uMagenta * halo) * (1.0 - face) * (1.0 - fog);
        gl_FragColor = vec4(col + light, clamp(keep + neon * 0.7 + halo * 0.35, 0.0, 1.0)) * uShow;
      #endif
    }`,
}

// ---------- a star caught on the metal ----------
export const STAR = {
  vertex: /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv * 2.0 - 1.0;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }`,
  fragment: /* glsl */ `
    precision highp float;
    float sq(float x) { return x * x; }
    varying vec2 vUv;
    uniform float uPower;
    void main() {
      vec2 p = abs(vUv);
      float ray = max(0.0, 1.0 - p.x) * exp(-p.y * 42.0) + max(0.0, 1.0 - p.y) * exp(-p.x * 42.0);
      float core = exp(-dot(vUv, vUv) * 46.0);
      gl_FragColor = vec4(vec3(1.0, 0.93, 0.98) * (ray * 0.75 + core) * uPower, 1.0);
    }`,
}
