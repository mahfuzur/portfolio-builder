// The paper, as arithmetic. The card is a strip of panels folded in a zigzag, seen from the side as a line
// that bends at each fold. A panel has a heading (0 lies flat with its inside up) and starts where the one
// before it ends. Everything the card does is a change of those headings, a turn of the whole block, or a
// turn of one panel about its own middle line.
//
//   closed      0 lies on 1 on 2 on 3: the outside of 0 is the front, the outside of the last is the back
//   spread 0    0 and 1 flat, side by side, the rest folded behind 1
//   spread 1    2 and 3 flat, 0 and 1 folded behind 2
const { PI, sin, cos, abs, min, max } = Math

export const THICK = 4
const GAP = 1
const STAND = (64 * PI) / 180 // how steeply the concertina stands on its way from one spread to the other

// n panels at rest. open: 'front', 'back', 0 or 1.
export function rest(n, open) {
  const closed = open === 'front' || open === 'back'
  const a = closed ? 0 : open * 2
  const phi = []
  const z = []
  for (let i = 0; i < n; i++) {
    const odd = i % 2 === 1
    if (closed) {
      phi.push(odd ? 0 : -PI)
      z.push(-i * GAP)
    } else if (i < a) {
      phi.push(odd ? PI : 0)
      z.push(-(a - i) * GAP)
    } else {
      phi.push(odd || i === a ? 0 : -PI)
      z.push(-max(0, i - a - 1) * GAP)
    }
  }
  return { phi, z, sig: phi.map(() => 0), fold: closed ? -0.5 : 0, psi: open === 'back' ? PI : 0, lift: 0, tilt: 0, away: 0 }
}

const inOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2)
const part = (t, a, b) => min(1, max(0, (t - a) / (b - a)))
// lands, rocks up a little, and lies still
const settle = (t) => (t < 0.8 ? inOut(t / 0.8) : 1 - 0.016 * sin(PI * part(t, 0.8, 1)))
const mix = (a, b, t) => a + (b - a) * t

const FULL = [0, 1]
const EARLY = [0, 0.64]
const LATE = [0.36, 1]

// The movement from any pose to a resting one, as a function of 0..1, and how long it takes.
export function movement(from, to, how) {
  const { was, open } = how
  let folding = FULL
  let turning = FULL
  let ms = 760
  if (open === 'back' && typeof was === 'number') [folding, turning, ms] = [EARLY, LATE, 1050]
  if (was === 'back' && typeof open === 'number') [turning, folding, ms] = [EARLY, LATE, 1050]
  if (typeof was !== 'number' && typeof open !== 'number') ms = 700
  const concertina = typeof was === 'number' && typeof open === 'number' && was !== open
  if (concertina) ms = 1150
  const turns = abs(from.psi - to.psi) > 0.01
  const high = turns ? 150 : concertina ? 0 : 26
  // half way between the spreads all four faces stand in a zigzag, and all four can be seen
  const stand = to.phi.map((v, i) => (i % 2 ? STAND : -STAND) - (from.phi[i] + v) / 2)
  const at = (t) => {
    const f = settle(part(t, ...folding))
    const p = settle(part(t, ...turning))
    const m = inOut(part(t, 0, 0.8))
    const bump = concertina ? sin(PI * m) ** 2 : 0
    return {
      phi: to.phi.map((v, i) => mix(from.phi[i], v, f) + bump * stand[i]),
      z: to.z.map((v, i) => mix(from.z[i], v, f)),
      sig: to.sig.map((v, i) => mix(from.sig[i], v, m)),
      fold: mix(from.fold, to.fold, inOut(part(t, folding[0], folding[1]))) - bump * STAND_FOLD,
      psi: mix(from.psi, to.psi, p),
      lift: from.lift * (1 - m) + high * sin(PI * inOut(part(t, turning[0], turning[1]))),
      tilt: from.tilt * (1 - m),
      away: from.away * (1 - m),
    }
  }
  return { ms, at }
}
const STAND_FOLD = cos(STAND) // the first fold moves out by one standing panel

// One panel turned about its middle line. Half way, edge on, its face is changed.
export function spin(from, panel) {
  const at = (t) => {
    const e = settle(t)
    const angle = e < 0.5 ? e * PI : (e - 1) * PI
    return { ...from, sig: from.sig.map((v, i) => (i === panel ? angle : 0)), lift: from.lift * (1 - t) }
  }
  return { ms: 660, at, half: (t) => settle(t) >= 0.5 }
}

// The arrival: tossed on to the desk from this side of it, half a turn in the air, face up.
export function toss(to) {
  const at = (t) => {
    const a = part(t, 0, 0.74)
    const out = 1 - a
    const after = part(t, 0.74, 1)
    const rock = sin(after * PI * 2) * (1 - after)
    return {
      ...to,
      psi: -PI * out ** 1.15 - rock * 0.05,
      lift: 1100 * a * out + 260 * out + abs(rock) * 12,
      tilt: -0.75 * out ** 1.3 + rock * 0.012,
      away: 0.95 * out,
    }
  }
  return { ms: 1300, at }
}

const near = (n) => (abs(n) < 1e-6 ? 0 : +n.toFixed(6))

// A pose as CSS. axis 'x': folds stand upright and the strip runs along the line of reading (dir -1 for
// right to left). axis 'y': folds lie level and the strip runs down the screen.
export function draw(pose, { axis, dir, long, cross }) {
  const n = pose.phi.length
  const mid = -(THICK + (n - 1) * GAP) / 2
  const starts = []
  const heads = pose.phi
  const u0 = pose.fold * long
  starts[0] = [u0 - long * cos(heads[0]), -long * sin(heads[0])]
  if (n > 1) starts[1] = [u0, 0]
  for (let i = 2; i < n; i++) starts[i] = [starts[i - 1][0] + long * cos(heads[i - 1]), starts[i - 1][1] + long * sin(heads[i - 1])]
  let lo = Infinity
  let hi = -Infinity
  const c = cos(pose.psi)
  const s = sin(pose.psi)
  const panels = heads.map((h, i) => {
    const u = starts[i][0] + (long / 2) * cos(h)
    const z = starts[i][1] + (long / 2) * sin(h) + pose.z[i] - THICK / 2 - mid
    const U = u * c - z * s
    const Z = u * s + z * c + mid + pose.lift + abs(sin(pose.sig[i])) * (cross / 2)
    const H = h + pose.psi
    const reach = (long / 2) * abs(cos(H))
    lo = min(lo, U - reach)
    hi = max(hi, U + reach)
    const move = axis === 'x' ? `${near(dir * U)}px, 0px` : `0px, ${near(U)}px`
    const turn = axis === 'x' ? `rotateY(${near(-dir * H)}rad) rotateX(${near(pose.sig[i])}rad)` : `rotateX(${near(H)}rad) rotateY(${near(pose.sig[i])}rad)`
    return { flat: `translate(${move})`, transform: `translate3d(${move}, ${near(Z)}px) ${turn}`, shade: near(0.32 * (1 - abs(cos(H) * cos(pose.sig[i])))) }
  })
  return { panels, centre: ((lo + hi) / 2) * (axis === 'x' ? dir : 1), width: hi - lo }
}
