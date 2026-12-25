// The needles. Each one is a weight on a spring: it swings past the mark, comes back and settles in about
// a third of a second. One loop drives them all, and it stops as soon as the last needle has settled.
export const REST = -130 // the stop at the low end of every dial
export const FULL = 130 // and the one at the high end

const DAMP = 0.62

export function makeNeedles() {
  const all = new Map() // id -> { nodes, pos, vel, to, over, spring }
  let frame = 0
  let last = 0
  let calm = false

  const paint = (n) => n.nodes.forEach((el) => el && el.setAttribute('transform', `rotate(${n.pos.toFixed(2)})`))

  function tick(time) {
    const span = Math.min(0.05, (time - last) / 1000 || 0.016)
    last = time
    let busy = false
    for (const n of all.values()) {
      const goal = n.over ?? n.to
      if (n.pos === goal && n.vel === 0) continue
      for (let left = span; left > 0; left -= 0.004) {
        const dt = Math.min(0.004, left)
        n.vel += (n.spring * n.spring * (goal - n.pos) - 2 * DAMP * n.spring * n.vel) * dt
        n.pos += n.vel * dt
      }
      if (Math.abs(goal - n.pos) < 0.05 && Math.abs(n.vel) < 1) {
        n.pos = goal
        n.vel = 0
      } else busy = true
      paint(n)
    }
    frame = busy ? requestAnimationFrame(tick) : 0
  }
  function wake() {
    if (calm) {
      for (const n of all.values()) {
        n.pos = n.over ?? n.to
        n.vel = 0
        paint(n)
      }
    } else if (!frame) {
      last = performance.now()
      frame = requestAnimationFrame(tick)
    }
  }

  return {
    calm(on) {
      calm = on
      if (on) wake()
    },
    join(id, nodes, { spring = 17, from = REST } = {}) {
      all.set(id, { nodes, pos: from, vel: 0, to: from, over: null, spring })
      return () => all.delete(id)
    },
    to(id, angle) {
      const n = all.get(id)
      if (!n) return
      n.to = angle
      wake()
    },
    // hold a needle somewhere else for a while; null lets it go back to its reading
    hold(id, angle) {
      const n = all.get(id)
      if (!n) return
      n.over = angle
      wake()
    },
    release() {
      for (const n of all.values()) n.over = null
      wake()
    },
    ids: () => [...all.keys()],
    stop() {
      cancelAnimationFrame(frame)
      frame = 0
    },
  }
}
