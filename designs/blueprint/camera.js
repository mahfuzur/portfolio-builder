// The camera over the sheet: x and y are the point of the sheet at the middle of the view, k is pixels per unit.
const clamp = (v, a, b) => Math.min(b, Math.max(a, v))
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2)

// The path of a view that pulls back, crosses and closes in again (after van Wijk and Nuij, 2003): for two views
// given as [x, y, width of sheet seen], returns how far apart they feel and the view at any point between them.
function flight([x0, y0, w0], [x1, y1, w1]) {
  const rho = 1.35
  const r2 = rho * rho
  const dx = x1 - x0
  const dy = y1 - y0
  const d2 = dx * dx + dy * dy
  if (d2 < 1) {
    const far = Math.log(w1 / w0) / rho
    return { far: Math.abs(far), at: (t) => [x0 + t * dx, y0 + t * dy, w0 * Math.exp(rho * t * far)] }
  }
  const d1 = Math.sqrt(d2)
  const b0 = (w1 * w1 - w0 * w0 + r2 * r2 * d2) / (2 * w0 * r2 * d1)
  const b1 = (w1 * w1 - w0 * w0 - r2 * r2 * d2) / (2 * w1 * r2 * d1)
  const a0 = Math.log(Math.sqrt(b0 * b0 + 1) - b0)
  const a1 = Math.log(Math.sqrt(b1 * b1 + 1) - b1)
  const far = (a1 - a0) / rho
  return {
    far,
    at(t) {
      const s = rho * t * far + a0
      const u = (w0 / (r2 * d1)) * (Math.cosh(a0) * Math.tanh(s) - Math.sinh(a0))
      return [x0 + u * dx, y0 + u * dy, (w0 * Math.cosh(a0)) / Math.cosh(s)]
    },
  }
}

export function makeCamera({ sheet, onView }) {
  const c = { x: 0, y: 0, k: 1, vw: 1, vh: 1, W: 1, H: 1, fit: 1, most: 3, moving: false }
  let raf = 0
  let still = 0

  const draw = () => {
    const tx = c.vw / 2 - c.x * c.k
    const ty = c.vh / 2 - c.y * c.k
    // a 3D transform while moving keeps it on the graphics card; a plain one at rest is redrawn sharp
    sheet.style.transform = c.moving ? `translate3d(${tx}px, ${ty}px, 0) scale(${c.k})` : `translate(${tx.toFixed(2)}px, ${ty.toFixed(2)}px) scale(${c.k})`
    onView(c)
  }
  const settle = () => {
    clearTimeout(still)
    still = setTimeout(() => {
      c.moving = false
      draw()
    }, 140)
  }
  const stop = () => {
    cancelAnimationFrame(raf)
    raf = 0
  }
  // the sheet may be pushed about, but never out of sight
  const hold = () => {
    c.k = clamp(c.k, c.fit * 0.92, c.most)
    const mx = c.vw / 2 / c.k
    const my = c.vh / 2 / c.k
    const edge = 40 / c.k
    c.x = 2 * mx >= c.W + 2 * edge ? c.W / 2 : clamp(c.x, mx - edge, c.W - mx + edge)
    c.y = 2 * my >= c.H + 2 * edge ? (c.top ? Math.min(my - edge / 4, c.H / 2 + my) : c.H / 2) : clamp(c.y, my - edge, c.H - my + edge)
  }

  Object.assign(c, {
    stop,
    set(v) {
      stop()
      Object.assign(c, v)
      hold()
      c.moving = false
      draw()
    },
    // keeps the point under the pointer where it is
    zoomAt(px, py, by) {
      stop()
      const wx = c.x + (px - c.vw / 2) / c.k
      const wy = c.y + (py - c.vh / 2) / c.k
      c.k = clamp(c.k * by, c.fit * 0.92, c.most)
      c.x = wx - (px - c.vw / 2) / c.k
      c.y = wy - (py - c.vh / 2) / c.k
      hold()
      c.moving = true
      draw()
      settle()
    },
    pan(dx, dy) {
      stop()
      c.x -= dx / c.k
      c.y -= dy / c.k
      hold()
      c.moving = true
      draw()
      settle()
    },
    // lets go of a drag: the sheet slides on a little
    glide(vx, vy) {
      let t0 = performance.now()
      const step = (t) => {
        const dt = Math.min(40, t - t0)
        t0 = t
        c.x -= (vx * dt) / c.k
        c.y -= (vy * dt) / c.k
        hold()
        vx *= Math.exp(-dt / 160)
        vy *= Math.exp(-dt / 160)
        draw()
        if (Math.hypot(vx, vy) > 0.02) raf = requestAnimationFrame(step)
        else settle()
      }
      stop()
      c.moving = true
      raf = requestAnimationFrame(step)
    },
    travel(to, cut) {
      stop()
      // aim at where the view will be allowed to rest
      const from = { x: c.x, y: c.y, k: c.k }
      Object.assign(c, to)
      hold()
      const goal = { x: c.x, y: c.y, k: c.k }
      if (cut) {
        c.moving = false
        return draw()
      }
      Object.assign(c, from)
      const f = flight([from.x, from.y, c.vw / from.k], [goal.x, goal.y, c.vw / goal.k])
      if (f.far < 0.001) return draw()
      const ms = clamp(f.far * 640, 420, 2100)
      const t0 = performance.now()
      c.moving = true
      const step = (now) => {
        const t = clamp((now - t0) / ms, 0, 1)
        const [x, y, w] = f.at(ease(t))
        Object.assign(c, { x, y, k: c.vw / w })
        if (t < 1) {
          draw()
          raf = requestAnimationFrame(step)
        } else {
          Object.assign(c, goal, { moving: false })
          draw()
        }
      }
      raf = requestAnimationFrame(step)
    },
    end() {
      stop()
      clearTimeout(still)
    },
  })
  return c
}
