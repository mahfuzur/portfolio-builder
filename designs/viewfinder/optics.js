// Where everything stands, where the camera points and how soft each layer is, for any turn of the focus ring.
// Lengths are in scene units: the finder is always 540 units high.
export const HIGH = 540
export const LAYERS = ['bench', 'bicycle', 'cottage', 'bridge', 'windmill', 'lighthouse']

// aim: which way the camera points when the subject is in the circle. near: how much the layer slides as it turns.
const SPOT = {
  bench: { aim: 0, y: 122, near: 1.15 },
  bicycle: { aim: 262, y: 104, near: 1 },
  cottage: { aim: -330, y: 24, near: 0.86 },
  bridge: { aim: 446, y: 26, near: 0.74 },
  windmill: { aim: -186, y: -44, near: 0.64 },
  lighthouse: { aim: 128, y: -34, near: 0.55 },
}
export const SKY = 0.32
export const at = (key) => SPOT[key].aim * SPOT[key].near // the subject's place in its own layer

export const height = (key) => SPOT[key].y

const ease = (t) => {
  const u = Math.max(0, Math.min(1, (t - 0.1) / 0.8))
  return u * u * (3 - 2 * u)
}

// The place of all six layers on the ring, in ring steps. A subject that is left out keeps its hills but no
// step of its own, so its layer falls between its neighbours and is never sharp.
export function steps(subjects) {
  const present = subjects.map((s) => s.depth)
  return LAYERS.map((_, i) => {
    const own = present.indexOf(i)
    if (own >= 0) return own
    const after = present.findIndex((d) => d > i)
    if (after < 0) return present.length - 1 + (i - present.at(-1))
    const a = present[after - 1]
    return after - 1 + (i - a) / (present[after] - a)
  })
}

export function view(focus, subjects, layerSteps) {
  const last = subjects.length - 1
  const f = Math.max(0, Math.min(last, focus))
  const a = Math.min(last, Math.floor(f))
  const b = Math.min(last, a + 1)
  const t = ease(f - a)
  const from = SPOT[subjects[a].key]
  const to = SPOT[subjects[b].key]
  const aim = from.aim + (to.aim - from.aim) * t
  const y = from.y + (to.y - from.y) * t
  return {
    y,
    sky: aim * SKY,
    layers: LAYERS.map((key, i) => {
      const off = layerSteps[i] - focus
      const d = Math.abs(off)
      // things nearer than the sharp one go soft faster than things beyond it
      const blur = d < 0.03 ? 0 : off < 0 ? Math.min(15, 7 * d ** 0.7) : Math.min(8.5, 4.6 * d ** 0.55)
      // how far the two halves of the picture in the circle stand apart
      const split = d < 0.03 ? 0 : Math.sign(off) * Math.min(60, 32 * d ** 0.85)
      return { x: aim * SPOT[key].near, blur, split }
    }),
  }
}
