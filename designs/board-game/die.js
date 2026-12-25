// The arithmetic of the die: which way its faces point, and how it falls.
// Rotations are 3x3 matrices in rows, in the page's own axes (x right, y down, z towards the eye).

const mul = (a, b) => a.map((r) => [0, 1, 2].map((c) => r[0] * b[0][c] + r[1] * b[1][c] + r[2] * b[2][c]))
const rx = (t) => [[1, 0, 0], [0, Math.cos(t), -Math.sin(t)], [0, Math.sin(t), Math.cos(t)]]
const ry = (t) => [[Math.cos(t), 0, Math.sin(t)], [0, 1, 0], [-Math.sin(t), 0, Math.cos(t)]]
const rz = (t) => [[Math.cos(t), -Math.sin(t), 0], [Math.sin(t), Math.cos(t), 0], [0, 0, 1]]
const Q = Math.PI / 2

// how each face is turned out from the middle of the cube; opposite faces add up to seven
export const FACES = { 1: rx(0), 6: ry(2 * Q), 2: rx(Q), 5: rx(-Q), 3: ry(Q), 4: ry(-Q) }
const inverse = (m) => [0, 1, 2].map((r) => [0, 1, 2].map((c) => m[c][r]))
const LEAN = mul(rx(0.7), rz(0.62)) // at rest it is seen from well above, a corner towards the eye

// The die lying with face n on top, `spin` radians before it comes to rest.
export function attitude(n, spin = 0) {
  return mul(mul(mul(rz(spin * 0.37), rx(spin)), ry(spin * 0.61)), mul(LEAN, inverse(FACES[n])))
}
export const css3d = (m) => `matrix3d(${[0, 1, 2].map((c) => `${[0, 1, 2].map((r) => m[r][c].toFixed(4)).join()},0`).join()},0,0,0,1)`

// light from above, a little to the left and in front
const SUN = [-0.42, -0.62, 0.66]
export const lightOn = (m, face) => {
  const f = mul(m, FACES[face])
  const d = f[0][2] * SUN[0] + f[1][2] * SUN[1] + f[2][2] * SUN[2]
  return 0.72 + 0.34 * Math.max(-0.6, d)
}

// Height of a dropped die, 1 at the top and 0 on the board: a fall and two bounces.
export function fall(t) {
  if (t < 0.4) return 1 - (t / 0.4) ** 2
  if (t < 0.72) return 0.2 * (1 - ((t - 0.56) / 0.16) ** 2)
  if (t < 0.9) return 0.055 * (1 - ((t - 0.81) / 0.09) ** 2)
  return 0
}

export const PIPS = {
  1: [[0, 0]],
  2: [[-1, -1], [1, 1]],
  3: [[-1, -1], [0, 0], [1, 1]],
  4: [[-1, -1], [1, -1], [-1, 1], [1, 1]],
  5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]],
  6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]],
}
