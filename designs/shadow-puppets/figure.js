// How the figure stands. Angles are in degrees from hanging straight down, positive toward the way it faces.

const pose = (torso, head, armF, armB, legF, legB, stool = 0) => [torso, head, ...armF, ...armB, ...legF, ...legB, stool]

export const POSES = {
  rest: pose(0, 0, [5, 12], [-9, 14], [5, -3], [-6, 0]),
  bow: pose(58, 22, [-20, 24], [-34, 8], [4, -2], [-5, 0]),
  open: pose(-2, -3, [58, 34], [-34, -14], [9, -3], [-9, -2]),
  raise: pose(-2, -8, [138, 20], [-14, 16], [8, -3], [-10, -2]),
  work: pose(9, 6, [78, 46], [48, 52], [20, -8], [-18, -8]),
  sit: pose(4, 8, [50, 44], [34, 56], [88, -86], [80, -80], 1),
  offer: pose(3, 2, [70, 18], [-10, 18], [10, -3], [-10, -3]),
  hold: pose(-3, -16, [146, 8], [132, 18], [13, -5], [-13, -3]),
  look: pose(-2, -14, [4, 10], [-10, 12], [4, -2], [-5, 0]),
  reach: pose(-2, -14, [124, 10], [-24, -8], [12, -4], [-14, -6]),
}

export const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t)

// One moment of a walk; the legs carry on from `phase` for as long as the puppet travels.
export function stride(from, phase, amount) {
  const leg = (p) => [27 * Math.sin(p), -6 - 30 * Math.max(0, Math.sin(p + 2))]
  const walk = [5, 0, -20 * Math.sin(phase), 16, 20 * Math.sin(phase), 16, ...leg(phase), ...leg(phase + Math.PI), 0]
  return mix(from, walk, amount)
}

const rad = Math.PI / 180

// Where every piece of the figure goes for a pose: the transform of each pinned piece, and the raised hand for its rod.
export function joints(p, chair, roll = 0) {
  const [torso, head, aF, bF, aB, bB, tF, sF, tB, sB, stool] = chair ? [p[0], p[1], p[2], p[3], p[4], p[5], 78, -70, 74, -70, 0] : p
  const foot = (t, s) => 56 * Math.cos(t * rad) + 56 * Math.cos((t + s) * rad)
  const hip = chair ? -56 : -Math.max(foot(tF, sF), foot(tB, sB))
  const turn = (x, y, a) => `translate(${x} ${y.toFixed(1)}) rotate(${a.toFixed(1)})`
  // the hand, followed out from the hip through the shoulder and the elbow
  const reach = (a) => [Math.sin(a * rad), Math.cos(a * rad)]
  const shoulder = [-75 * -Math.sin(torso * rad), hip - 75 * Math.cos(torso * rad)]
  const [ux, uy] = reach(aF - torso)
  const [lx, ly] = reach(aF + bF - torso)
  return {
    hand: [shoulder[0] + ux * 42 + lx * 42, shoulder[1] + uy * 42 + ly * 42],
    parts: {
      legB: turn(-3, hip, -tB),
      shinB: turn(0, 56, -sB),
      legF: turn(3, hip, -tF),
      shinF: turn(0, 56, -sF),
      back: turn(0, hip, torso), // the far arm, drawn behind everything
      torso: turn(0, hip, torso),
      head: turn(1, -84, head),
      armB: turn(-3, -75, -aB),
      foreB: turn(0, 42, -bB),
      armF: turn(2, -75, -aF),
      foreF: turn(0, 42, -bF),
      stool: `scale(${Math.max(0, stool).toFixed(2)})`,
      wheel: `translate(-6 -38) rotate(${roll.toFixed(1)})`,
    },
  }
}
