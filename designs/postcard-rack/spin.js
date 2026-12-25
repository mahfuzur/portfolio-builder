// The rack as a weight on a post. `x` is where it has turned to, in quarter turns.
// A push does not move it at once: the goal is led round over a moment and the rack follows on a loose spring,
// so it starts slowly, swings a few degrees past, and comes back.
export function createSpin(x0, onFrame, onRest) {
  const STIFF = 74
  const DAMP = 9.6
  let x = x0
  let v = 0
  let goal = x0
  let from = x0
  let t = 0
  let lead = 0
  let raf = 0
  let last = 0
  const ease = (p) => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2)

  const step = (dt) => {
    t += dt
    const led = from + (goal - from) * ease(Math.min(1, t / lead))
    v += (STIFF * (led - x) - DAMP * v) * dt
    x += v * dt
  }
  const frame = (now) => {
    let left = Math.min(0.05, (now - last) / 1000)
    last = now
    for (; left > 0; left -= 0.004) step(Math.min(0.004, left))
    if (t > lead && Math.abs(goal - x) < 0.0006 && Math.abs(v) < 0.004) {
      x = goal
      v = 0
      raf = 0
      onFrame(x)
      onRest(x)
      return
    }
    onFrame(x)
    raf = requestAnimationFrame(frame)
  }
  const run = () => {
    if (raf) return
    last = performance.now()
    raf = requestAnimationFrame(frame)
  }
  const stop = () => {
    cancelAnimationFrame(raf)
    raf = 0
  }
  return {
    get x() {
      return x
    },
    get turning() {
      return Boolean(raf)
    },
    to(next, seconds) {
      from = x
      goal = next
      t = 0
      lead = seconds || 0.5 + 0.32 * Math.min(4, Math.abs(next - x))
      run()
    },
    // held by a hand: no weight, it goes where the hand goes
    hold(next) {
      stop()
      v = 0
      x = from = goal = next
      onFrame(x)
    },
    jump(next) {
      this.hold(next)
      onRest(next, true)
    },
    stop,
  }
}
