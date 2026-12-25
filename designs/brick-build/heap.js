// Where the loose bricks lie. Nothing is random between visits: the same résumé gives the same heap.
import { bounds } from './shapes'

function dice(seed) {
  let a = seed * 7919 + 17
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const CELL = 0.5
// Each brick is dropped, last one first, on the lowest free place, so the next one to be used is never buried.
// Returns [x, y, z, yaw] for each part, measured from the middle of the heap on the table.
export function heap(parts, seed, halfW, halfD) {
  const rnd = dice(seed)
  const n = 64
  const top = new Float32Array(n * n)
  const pointed = new Uint8Array(n * n) // under a roof or a mast: nothing rests there if it can help it
  const at = (x, z) => [Math.floor(x / CELL + n / 2), Math.floor(z / CELL + n / 2)]
  const out = []
  for (let i = parts.length - 1; i >= 0; i--) {
    const { lo, hi } = bounds(parts[i].shapes)
    const near = parts[i].apart ? 1.7 : 0 // the two halves of a course lie side by side
    const w = hi[0] - lo[0] - near * 2 + 0.3
    const d = hi[2] - lo[2] + 0.3
    const h = hi[1] - lo[1]
    const big = Math.max(w, d) > 5
    const peak = parts[i].shapes.some((s) => s.kind === 'wedge' || s.kind === 'mast' || s.kind === 'barrel')
    let best = null
    for (let k = 0; k < 90; k++) {
      const turn = rnd() < 0.5 && w > 6 ? Math.PI / 2 : 0
      const yaw = turn + (rnd() - 0.5) * (big ? 0.5 : 2.6)
      const [c, s] = [Math.abs(Math.cos(yaw)), Math.abs(Math.sin(yaw))]
      const [ex, ez] = [(w * c + d * s) / 2, (w * s + d * c) / 2]
      const x = (rnd() * 2 - 1) * Math.max(0.3, halfW - ex * 0.75)
      const z = (rnd() * 2 - 1) * Math.max(0.3, halfD - ez * 0.75)
      const cells = []
      const [ix, iz] = at(x - ex, z - ez)
      const [jx, jz] = at(x + ex, z + ez)
      let y = 0
      let poked = false
      for (let a = Math.max(0, ix); a <= Math.min(n - 1, jx); a++)
        for (let b = Math.max(0, iz); b <= Math.min(n - 1, jz); b++) {
          const px = (a - n / 2 + 0.5) * CELL - x
          const pz = (b - n / 2 + 0.5) * CELL - z
          const u = px * Math.cos(yaw) - pz * Math.sin(yaw)
          const v = px * Math.sin(yaw) + pz * Math.cos(yaw)
          if (Math.abs(u) > w / 2 + 0.2 || Math.abs(v) > d / 2 + 0.2) continue
          cells.push(a * n + b)
          y = Math.max(y, top[a * n + b])
          poked ||= pointed[a * n + b] === 1
        }
      const cost = y + (poked ? 8 : 0) + rnd() * 0.4
      if (!best || cost < best.cost) best = { cost, x, y, z, yaw, cells }
    }
    for (const c of best.cells) {
      top[c] = best.y + h + 0.02
      if (peak) pointed[c] = 1
    }
    out[i] = [best.x, best.y, best.z, best.yaw]
  }
  return out
}
