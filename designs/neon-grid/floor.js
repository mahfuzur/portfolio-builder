// The floor: a grid in the same camera as the slabs, drawn on a canvas.
// Resting lines are dim and thin out towards the horizon. Light runs only along the lines.
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v))
const smooth = (a, b, v) => {
  const t = clamp((v - a) / (b - a))
  return t * t * (3 - 2 * t)
}
export const rgb = (hex) => {
  const h = hex.length === 4 ? hex.replace(/^#(.)(.)(.)$/, '#$1$1$2$2$3$3') : hex
  return [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16))
}

const FAR = 0.13 // where the lines have faded out, as a share of the size things have up front
const NEAR = 2.1
const COLS = 34 // lines either side of the middle
const POWER = 1.35 // seconds the floor takes to switch on

export function makeFloor(canvas, colors) {
  const g = canvas.getContext('2d')
  const [lr, lg, lb] = rgb(colors.light)
  const light = `rgb(${lr},${lg},${lb})`
  let cam = null
  let ratio = 1

  const size = (w, h, c) => {
    cam = c
    ratio = Math.min(window.devicePixelRatio || 1, 2)
    canvas.width = Math.round(w * ratio)
    canvas.height = Math.round(h * ratio)
  }

  // world to screen, turned by the same two angles as the slabs
  const project = (x, y, z, a, b) => {
    const dy = y - cam.pivotY
    const dz = z - cam.pivotZ
    const x1 = x * Math.cos(b) + dz * Math.sin(b)
    const z1 = -x * Math.sin(b) + dz * Math.cos(b)
    const y1 = dy * Math.cos(a) - z1 * Math.sin(a) + cam.pivotY
    const z2 = dy * Math.sin(a) + z1 * Math.cos(a) + cam.pivotZ
    const k = cam.P / Math.max(40, cam.P - z2)
    return [cam.cx + x1 * k, cam.hy + y1 * k, k]
  }

  // view: { t, phase, yaw, pitch, routes: [{ l, legs: [[x1, z1, x2, z2]], run }], slabs: [{ x, z, w, h, l }] }
  const draw = (view) => {
    if (!cam) return
    const { P, K, W, H, cell } = cam
    const { t, phase, yaw, pitch, routes, slabs } = view
    const at = (x, z) => project(x, K, z, pitch, yaw)
    const zOf = (s) => P * (1 - 1 / s)
    const sOf = (z) => P / (P - z)
    g.setTransform(ratio, 0, 0, ratio, 0, 0)
    g.globalAlpha = 1
    g.globalCompositeOperation = 'source-over'
    g.clearRect(0, 0, W, H)
    g.lineCap = 'butt'

    const zNear = zOf(NEAR)
    const zFar = zOf(FAR)
    const first = Math.floor(zNear / cell)
    const last = Math.ceil(zFar / cell)
    const rowZ = (k) => (k + phase) * cell
    const fade = (s) => smooth(FAR, 0.5, s) * (1 - 0.35 * smooth(1, NEAR, s))
    // switching on: each line has its moment, the horizon first
    const moment = (s) => 0.1 + POWER * Math.pow(clamp((s - FAR) / (NEAR - FAR)), 0.62)
    const up = (s) => (t > 3 ? 1 : clamp((t - moment(s)) / 0.12))
    const flash = (s) => (t > 3 ? 0 : t < moment(s) ? 0 : clamp(1 - (t - moment(s)) / 0.45))

    // resting lines across
    for (let k = last; k <= first; k++) {
      const z = rowZ(k)
      const s = sOf(z)
      const a = fade(s) * up(s)
      if (a < 0.01) continue
      const [x1, y1] = at(-COLS * cell, z)
      const [x2, y2] = at(COLS * cell, z)
      g.beginPath()
      g.moveTo(x1, y1)
      g.lineTo(x2, y2)
      g.lineWidth = clamp(1.35 * s, 0.35, 2)
      g.strokeStyle = colors.line
      g.globalAlpha = a * 0.85
      g.stroke()
      const f = flash(s)
      if (f > 0) {
        g.strokeStyle = light
        g.globalAlpha = f * 0.75 * (0.25 + a)
        g.stroke()
      }
    }
    // resting lines away, in lengths so they can thin out
    for (let k = last; k < first; k++) {
      const za = k * cell
      const zb = za + cell
      const s = sOf((za + zb) / 2)
      const a = fade(s) * up(s)
      if (a < 0.01) continue
      g.beginPath()
      for (let j = -COLS; j <= COLS; j++) {
        const [x1, y1] = at(j * cell, za)
        const [x2, y2] = at(j * cell, zb)
        if ((x1 < -40 && x2 < -40) || (x1 > W + 40 && x2 > W + 40)) continue
        g.moveTo(x1, y1)
        g.lineTo(x2, y2)
      }
      g.lineWidth = clamp(1.35 * s, 0.35, 2)
      g.strokeStyle = colors.line
      g.globalAlpha = a * 0.85
      g.stroke()
    }

    // what the slabs leave on the glassy floor
    for (const b of slabs) {
      if (b.o < 0.02) continue
      const depth = Math.min(b.h * 0.3, cell * 1.6)
      const p = [at(b.x - b.w / 2, b.z), at(b.x + b.w / 2, b.z), project(b.x + b.w / 2, K + depth, b.z, pitch, yaw), project(b.x - b.w / 2, K + depth, b.z, pitch, yaw)]
      const grad = g.createLinearGradient(0, p[0][1], 0, p[3][1])
      grad.addColorStop(0, `rgba(${lr},${lg},${lb},${(0.03 + 0.13 * b.l) * b.o})`)
      grad.addColorStop(1, `rgba(${lr},${lg},${lb},0)`)
      g.globalAlpha = 1
      g.fillStyle = grad
      g.beginPath()
      p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)))
      g.fill()
    }

    // light on the lines. A route is a chain of legs that follow the grid; a length of line is as bright as it is near one.
    const live = routes.filter((r) => r.l > 0.02)
    if (!live.length) return
    const reach = cell * 0.62
    const shine = (x, z) => {
      let v = 0
      for (const r of live) {
        let run = 0
        for (const [x1, z1, x2, z2] of r.legs) {
          const nx = clamp(x, Math.min(x1, x2), Math.max(x1, x2))
          const nz = clamp(z, Math.min(z1, z2), Math.max(z1, z2))
          const d = Math.hypot(x - nx, z - nz)
          const len = Math.abs(x2 - x1) + Math.abs(z2 - z1)
          if (d < reach * 2.4) {
            let b = r.l * Math.exp(-((d / reach) ** 2))
            if (r.run !== undefined) {
              const here = run + Math.abs(nx - x1) + Math.abs(nz - z1)
              b *= 0.25 + 0.75 * Math.pow(0.5 + 0.5 * Math.cos((here / cell) * 1.1 - r.run), 3)
            }
            if (b > v) v = b
          }
          run += len
        }
      }
      return v
    }
    const lit = []
    const bitsX = 2
    for (let k = last; k <= first; k++) {
      const z = rowZ(k)
      const s = sOf(z)
      const a = clamp(fade(s) * 1.5) * up(s)
      if (a > 0.03) {
        for (let j = -COLS * bitsX; j < COLS * bitsX; j++) {
          const x = (j * cell) / bitsX
          const v = shine(x + cell / bitsX / 2, z) * a
          if (v > 0.03) lit.push([at(x, z), at(x + cell / bitsX, z), v, s])
        }
      }
      if (k === first) break
      for (let q = 0; q < 2; q++) {
        const za = (k + q / 2) * cell
        const sa = sOf(za)
        const aa = clamp(fade(sa) * 1.5) * up(sa)
        if (aa < 0.03) continue
        for (let j = -COLS; j <= COLS; j++) {
          const v = shine(j * cell, za + cell / 4) * aa
          if (v > 0.03) lit.push([at(j * cell, za), at(j * cell, za + cell / 2), v, sa])
        }
      }
    }
    g.globalCompositeOperation = 'lighter'
    g.strokeStyle = light
    for (const pass of [
      [7, 0.1],
      [3.2, 0.2],
      [1.3, 0.95],
    ]) {
      for (const [p, q, v, s] of lit) {
        g.globalAlpha = clamp(v * pass[1])
        g.lineWidth = Math.max(0.5, pass[0] * clamp(s, 0.35, 1.4))
        g.beginPath()
        g.moveTo(p[0], p[1])
        g.lineTo(q[0], q[1])
        g.stroke()
      }
    }
    g.globalCompositeOperation = 'source-over'
    g.globalAlpha = 1
  }

  return { size, draw }
}
