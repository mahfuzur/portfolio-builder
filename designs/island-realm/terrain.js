// The shape of the island as a plain function, so the live scene and the
// generator of the still pictures agree on where the ground is.
const lerp = (a, b, t) => a + (b - a) * t
export const smooth = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

const hash = (x, y) => {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453
  return s - Math.floor(s)
}
export function noise(x, y) {
  const ix = Math.floor(x)
  const iy = Math.floor(y)
  const fx = smooth(0, 1, x - ix)
  const fy = smooth(0, 1, y - iy)
  return lerp(
    lerp(hash(ix, iy), hash(ix + 1, iy), fx),
    lerp(hash(ix, iy + 1), hash(ix + 1, iy + 1), fx),
    fy
  )
}

// [x, z, height, spread]
const HILLS = [
  [-3.5, -16.5, 9, 4.2],
  [-8.5, -14.8, 5.2, 3.2],
  [2.4, -17.3, 5.6, 3],
  [-1, 6.6, 0.8, 3],
]
// level ground under each site: [x, z, flat radius, blend radius, height]
const PADS = [
  [-4, 15, 4, 6.4, 1.5], // cottage
  [3.2, 11, 2.4, 4, 1.5], // desk
  [9.6, 10, 3.2, 4.8, 1.5], // the five plots
  [14.4, 6.6, 2.8, 4.4, 1.5],
  [11.8, 1.2, 3, 4.6, 1.7],
  [17.9, -5, 3.8, 5.6, 1.1],
  [11.6, -10.8, 3, 5, 1.9],
  [2.7, -7.7, 2.8, 4.8, 1.9], // clearing
  [3.7, 0.6, 5, 6.9, 1.8], // market
  [-5.7, 3.3, 1.8, 3.4, 2.2], // lookout
  [-7.4, -4.2, 4.5, 6.8, 1.8], // workshop
  [-20.6, -13, 3, 5.6, 2.8], // lighthouse
  [-16.6, 9, 2.8, 4.6, 1.3], // gate
]
// Where nothing tall may grow: [what stands there, x, z, radius]
export const CLEAR = [
  ['cottage', -4, 14.6, 3.6], ['desk', 3.2, 11, 2.8], ['plot', 9.7, 9.9, 3.4], ['plot', 14.5, 6.5, 3.2], ['plot', 11.8, 1.2, 3.4],
  ['plot', 18, -5, 5.2], ['plot', 11.6, -11, 3.3], ['clearing', 2.7, -7.6, 2.9], ['market', 3.9, 0.7, 5.3], ['lookout', -5.7, 3.3, 1.9],
  ['workshop', -7.4, -4, 4.6], ['lighthouse', -20, -12.6, 3.4], ['gate', -18.4, 9, 4.6], ['pond', 3, 17.2, 2],
]

export function height(x, z) {
  const a = Math.atan2(z, x)
  const r = Math.hypot(x, z)
  const edge = 21.6 + 1.7 * Math.sin(2 * a + 0.6) + 1.3 * Math.sin(3 * a + 2) + 0.8 * Math.sin(7 * a + 0.5)
  let land = smooth(1.13, 0.82, r / edge)
  land = Math.max(land, smooth(6.6, 2.6, Math.hypot(x + 20.6, z + 13)))
  let h = -3 + 4.4 * land + noise(x * 0.32 + 7, z * 0.32 + 3) * 0.7 * land
  for (const [hx, hz, amp, s] of HILLS) {
    const d2 = ((x - hx) ** 2 + (z - hz) ** 2) / (s * s)
    if (d2 < 9) h += amp * Math.exp(-d2) * (0.72 + 0.5 * noise(x * 0.75, z * 0.75)) * land
  }
  for (const [px, pz, r0, r1, ph] of PADS) {
    const w = 1 - smooth(r0, r1, Math.hypot(x - px, z - pz))
    if (w > 0) h = lerp(h, ph, w)
  }
  // the pond beside the path
  h = lerp(h, -0.7, 1 - smooth(0.9, 2.3, Math.hypot((x - 3) * 0.85, z - 17.2)))
  return h
}
