// The shapes of everything alive in the tank, as plain numbers. No drawing and no browser here:
// tank.js paints them on the canvas, Mark.jsx turns the same shapes into the silhouettes of the key.

export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v))
export const mix = (a, b, t) => a + (b - a) * t

// a number made from a text: the only thing a creature's looks depend on
export function hash(text) {
  let h = 2166136261
  for (const c of String(text)) h = Math.imul(h ^ c.codePointAt(0), 16777619)
  h ^= h >>> 15
  h = Math.imul(h, 2246822507)
  return (h ^ (h >>> 13)) >>> 0
}
export function dice(seed) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

// ---------------------------------------------------------------- small fish
// Seven heights along the back and along the belly, from the head to the root of the tail, as parts of the length.
// dorsal and anal: where the fin starts and ends, how high it is, how far it leans back.
export const TAILS = {
  fork: 'M.03-.05Q-.1-.07-.31-.25Q-.23-.09-.17 0Q-.23 .09-.31 .25Q-.1 .07 .03 .05Z',
  fan: 'M.03-.05Q-.12-.08-.27-.2Q-.33 0-.27 .2Q-.12 .08 .03 .05Z',
  round: 'M.03-.05C-.06-.15-.27-.17-.29 0C-.27 .17-.06 .15 .03 .05Z',
  lyre: 'M.03-.05Q-.1-.09-.2-.24Q-.3-.33-.46-.33Q-.27-.22-.18 0Q-.27 .22-.46 .33Q-.3 .33-.2 .24Q-.1 .09 .03 .05Z',
  blade: 'M.03-.045Q-.12-.07-.2-.17L-.27-.17Q-.23 0-.27 .17L-.2 .17Q-.12 .07 .03 .045Z',
  drop: 'M.03-.05Q-.14-.13-.36-.02Q-.16 .13 .03 .05Z',
}
export const FISH = [
  { top: [0.13, 0.19, 0.22, 0.21, 0.17, 0.11, 0.05], bot: [0.09, 0.15, 0.18, 0.18, 0.14, 0.09, 0.045], tail: 'fork', dorsal: [0.28, 0.74, 0.12, 0.5], anal: [0.55, 0.84, 0.09, 0.6], eye: [0.15, -0.045], size: 1 },
  { top: [0.17, 0.31, 0.38, 0.39, 0.34, 0.2, 0.06], bot: [0.12, 0.27, 0.36, 0.38, 0.34, 0.2, 0.06], tail: 'blade', dorsal: [0.3, 0.92, 0.1, 0.7], anal: [0.42, 0.92, 0.1, 0.7], eye: [0.15, -0.07], size: 0.86 },
  { top: [0.08, 0.11, 0.125, 0.12, 0.1, 0.07, 0.035], bot: [0.06, 0.09, 0.11, 0.11, 0.09, 0.06, 0.03], tail: 'fork', dorsal: [0.42, 0.6, 0.11, 0.9], anal: [0.62, 0.76, 0.08, 0.9], eye: [0.11, -0.025], size: 1.14 },
  { top: [0.12, 0.26, 0.38, 0.42, 0.34, 0.18, 0.06], bot: [0.1, 0.24, 0.36, 0.4, 0.33, 0.17, 0.06], tail: 'fan', dorsal: [0.38, 0.74, 0.4, 1.25], anal: [0.4, 0.74, 0.38, 1.25], eye: [0.16, -0.05], size: 0.76 },
  { top: [0.2, 0.24, 0.25, 0.25, 0.24, 0.17, 0.06], bot: [0.17, 0.22, 0.23, 0.23, 0.22, 0.15, 0.055], tail: 'round', dorsal: [0.62, 0.86, 0.12, 0.5], anal: [0.64, 0.86, 0.1, 0.5], eye: [0.17, -0.1], size: 0.88 },
  { top: [0.18, 0.29, 0.34, 0.33, 0.25, 0.13, 0.055], bot: [0.16, 0.31, 0.38, 0.37, 0.27, 0.13, 0.05], tail: 'round', dorsal: [0.6, 0.82, 0.13, 0.7], anal: [0.64, 0.84, 0.1, 0.7], eye: [0.18, -0.12], size: 0.82 },
  { top: [0.07, 0.1, 0.105, 0.1, 0.09, 0.075, 0.05], bot: [0.06, 0.08, 0.09, 0.09, 0.08, 0.07, 0.045], tail: 'drop', dorsal: [0.2, 0.98, 0.085, 0.3], anal: [0.48, 0.98, 0.07, 0.3], eye: [0.09, -0.022], size: 1.3 },
  { top: [0.13, 0.22, 0.27, 0.27, 0.22, 0.14, 0.05], bot: [0.07, 0.09, 0.1, 0.1, 0.09, 0.07, 0.04], tail: 'fan', dorsal: [0.26, 0.86, 0.13, 0.4], anal: [0.62, 0.84, 0.08, 0.6], eye: [0.17, -0.09], size: 0.98 },
  { top: [0.13, 0.27, 0.34, 0.31, 0.22, 0.12, 0.05], bot: [0.09, 0.13, 0.15, 0.15, 0.13, 0.09, 0.045], tail: 'lyre', dorsal: [0.34, 0.82, 0.1, 0.8], anal: [0.55, 0.82, 0.1, 0.8], eye: [0.17, -0.07], size: 0.92 },
  { top: [0.1, 0.12, 0.13, 0.12, 0.1, 0.075, 0.04], bot: [0.12, 0.29, 0.36, 0.3, 0.18, 0.09, 0.04], tail: 'fork', dorsal: [0.48, 0.68, 0.12, 0.8], anal: [0.62, 0.9, 0.09, 0.5], eye: [0.14, -0.01], size: 0.92 },
  { top: [0.035, 0.05, 0.16, 0.24, 0.22, 0.14, 0.05], bot: [0.03, 0.045, 0.13, 0.21, 0.2, 0.13, 0.05], tail: 'blade', dorsal: [0.46, 0.88, 0.16, 0.4], anal: [0.54, 0.88, 0.14, 0.4], eye: [0.31, -0.045], size: 1.06 },
  { top: [0.14, 0.24, 0.29, 0.29, 0.24, 0.14, 0.05], bot: [0.1, 0.2, 0.26, 0.27, 0.23, 0.13, 0.05], tail: 'lyre', dorsal: [0.24, 0.9, 0.08, 1.6], anal: [0.5, 0.9, 0.08, 1.6], eye: [0.16, -0.08], size: 0.94 },
]
export const MARKINGS = ['bars', 'rear', 'belt', 'back', 'dots', 'mask', 'chevrons', 'belly']

const along = (list, t) => {
  const p = clamp(t) * (list.length - 1)
  const i = Math.min(list.length - 2, Math.floor(p))
  const f = p - i
  const a = list[Math.max(0, i - 1)], b = list[i], c = list[i + 1], d = list[Math.min(list.length - 1, i + 2)]
  return b + 0.5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - d + f * (3 * (b - c) + d - a)))
}
const blunt = (t) => Math.sqrt(clamp(t / 0.09))
export const NOSE = 0.46 // the nose is this far ahead of the middle, in lengths

// Every outline of one fish, in lengths, nose to the right. bend: how far the wave throws the tail.
export function fishAt(shape, phase = 0, bend = 0) {
  const wave = (t) => Math.sin(phase - t * 3.4) * bend * t * t
  const up = (t) => [NOSE - t, wave(t) - along(shape.top, t) * blunt(t)]
  const down = (t) => [NOSE - t, wave(t) + along(shape.bot, t) * blunt(t)]
  const N = 18
  const ts = Array.from({ length: N + 1 }, (_, i) => (i / N) ** 1.5)
  const body = [...ts.map(up), ...ts.slice().reverse().map(down)]
  const fin = ([a, b, h, lean], edge, sign) => {
    const out = []
    for (let i = 0; i <= 10; i++) out.push(edge(mix(a, b, i / 10)).map((v, k) => (k ? v - sign * 0.02 : v)))
    for (let i = 12; i >= 0; i--) {
      const u = i / 12
      const rise = h * Math.sin(Math.PI * u ** 0.75) ** 0.8
      const [x, y] = edge(mix(a, b, u))
      out.push([x - rise * lean, y + sign * rise])
    }
    return out
  }
  return { body, dorsal: fin(shape.dorsal, up, -1), anal: fin(shape.anal, down, 1), tail: { x: NOSE - 1, y: wave(1), turn: Math.cos(phase - 3.4) * bend * 2.4 }, eye: [NOSE - shape.eye[0], shape.eye[1] + wave(shape.eye[0])] }
}

// ---------------------------------------------------------------- rays
// One wing seen from above, nose to tail: how far forward, how far out. Parts of the wing's length.
export const RAYS = [
  { wing: [[0.64, 0], [0.54, 0.16], [0.36, 0.42], [0.14, 0.74], [-0.04, 1], [-0.16, 0.86], [-0.26, 0.56], [-0.4, 0.26], [-0.52, 0.08], [-0.54, 0]], horns: false },
  { wing: [[0.6, 0], [0.57, 0.2], [0.44, 0.5], [0.2, 0.78], [-0.08, 0.88], [-0.32, 0.72], [-0.46, 0.44], [-0.54, 0.18], [-0.56, 0.06], [-0.56, 0]], horns: false },
  { wing: [[0.42, 0], [0.43, 0.17], [0.34, 0.32], [0.24, 0.66], [-0.02, 1.08], [-0.12, 1.02], [-0.14, 0.62], [-0.3, 0.28], [-0.46, 0.08], [-0.48, 0]], horns: true },
]
export const RAY_MARKS = ['spots', 'rings', 'edge', 'saddle']

const smooth = (pts, per = 4) => {
  const out = []
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[i], c = pts[i + 1], d = pts[Math.min(pts.length - 1, i + 2)]
    for (let k = 0; k < per; k++) {
      const f = k / per
      out.push([0, 1].map((n) => b[n] + 0.5 * f * (c[n] - a[n] + f * (2 * a[n] - 5 * b[n] + 4 * c[n] - d[n] + f * (3 * (b[n] - c[n]) + d[n] - a[n])))))
    }
  }
  out.push(pts[pts.length - 1])
  return out
}
const RAY_EDGE = RAYS.map((r) => smooth(r.wing))
const TILT = 0.47 // rays are seen from the side and a little above

// a point of the ray's back, once the wings have beaten. side: -1 the far wing, 1 the near one
export const onRay = (phase, beat) => (x, out, side) => {
  const lift = Math.sin(phase - out * 1.25) * beat * out ** 1.5 + 0.06 * out
  return [x - 0.05 * out * Math.cos(phase - out), side * out * TILT - lift]
}
export function rayAt(kind, phase = 0, beat = 0) {
  const at = onRay(phase, beat)
  const wing = (side) => RAY_EDGE[kind].map(([x, o]) => at(x, Math.max(0, o), side))
  const tail = []
  for (let i = 0; i <= 14; i++) {
    const t = i / 14
    tail.push([-0.42 - t * 1.13, Math.sin(phase * 0.8 - t * 3.6) * 0.09 * t + 0.03 * t, 0.034 * (1 - t) + 0.006])
  }
  return { far: wing(-1), near: wing(1), tail: [...tail.map(([x, y, w]) => [x, y - w]), ...tail.reverse().map(([x, y, w]) => [x, y + w])] }
}

// ---------------------------------------------------------------- starfish
export function starAt(turn = 0, wiggle = 0, phase = 0) {
  const out = []
  for (let i = 0; i < 90; i++) {
    const a = (i / 90) * Math.PI * 2
    const r = 0.36 + 0.64 * ((1 + Math.cos(5 * a)) / 2) ** 1.5
    const arm = Math.round((a / (Math.PI * 2)) * 5) % 5
    const b = a + turn - Math.PI / 2 + wiggle * r * r * Math.sin(phase + arm * 1.9)
    out.push([Math.cos(b) * r, Math.sin(b) * r])
  }
  return out
}

// ---------------------------------------------------------------- hermit crab, walking to the right. 0,0 is the sand under its middle
export const CRAB = {
  shell: 'M-34-7C-52-20-52-52-26-66C-2-78 30-66 36-38C38-24 34-12 24-6C6 0-20 0-34-7Z',
  spire: 'M-30-58C-46-68-64-60-70-46C-72-38-66-28-54-24C-46-22-40-24-38-28Z',
  stripes: ['M-20-68C-34-48-34-22-22-3L-12-1C-22-22-20-48-6-71Z', 'M10-70C0-50 0-22 10-3L20-5C12-22 12-46 22-65Z', 'M-52-64C-58-50-54-34-46-23L-40-26C-46-36-48-50-44-64Z'],
  head: 'M22-32C38-40 56-32 56-18C54-8 40-5 24-8Z',
  claw: 'M0 0C6-14 22-20 34-12C28-11 24-9 21-6C27-7 33-5 36-1C28 7 8 8 0 0Z',
  legs: [[26, -10, 36, -22, 44, 0], [36, -9, 48, -20, 57, 0], [18, -8, 24, -16, 30, 0]],
}

// ---------------------------------------------------------------- sea plants
export const LEAVES = ['strap', 'paddle', 'feather', 'bead', 'branch', 'lance']

// The stem of one frond: points from the sand up. sway: the lean of the current just now, in lengths.
export function stem(lean, sway, n = 12) {
  const pts = []
  for (let i = 0; i <= n; i++) {
    const u = i / n
    const side = lean * u ** 1.5 + sway * u * u
    pts.push([side, -u * (1 - 0.22 * side * side)])
  }
  return pts
}

export const pathOf = (pts, k = 1, dx = 0, dy = 0) => 'M' + pts.map(([x, y]) => `${(x * k + dx).toFixed(1)} ${(y * k + dy).toFixed(1)}`).join('L') + 'Z'
