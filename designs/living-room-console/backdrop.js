// Three soft bands of slate and teal that drift behind the tiles like a screensaver.
// Drawn small, a few times a second, and stretched by the browser, which does the blurring for nothing.
const W = 192
const H = 120
const EVERY = 70 // milliseconds between drawings

const rgb = (hex) => {
  const h = hex.trim().slice(1)
  const full = h.length === 3 ? [...h].map((c) => c + c).join('') : h
  return [0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16))
}
const mix = (a, b, t) => a.map((v, i) => (b[i] - v) * t)

// height, lean across the screen, sway, speed, thickness
const BANDS = [
  { y: 0.12, lean: 0.34, sway: 0.09, speed: 0.11, wide: 0.17, phase: 0 },
  { y: 0.92, lean: -0.42, sway: 0.12, speed: -0.08, wide: 0.22, phase: 2.1 },
  { y: 0.58, lean: 0.3, sway: 0.1, speed: 0.06, wide: 0.13, phase: 4.4 },
]

export function startBackdrop(canvas, moving) {
  const ctx = canvas.getContext('2d')
  if (!ctx) return () => {}
  canvas.width = W
  canvas.height = H
  const css = getComputedStyle(canvas)
  const ground = rgb(css.getPropertyValue('--ground'))
  const accent = rgb(css.getPropertyValue('--accent'))
  const quiet = rgb(css.getPropertyValue('--quiet'))
  const teal = accent.map((v, i) => v * 0.6 + quiet[i] * 0.4)
  const tints = [mix(ground, teal, 0.33), mix(ground, quiet, 0.25), mix(ground, teal, 0.18)]
  const image = ctx.createImageData(W, H)
  const px = image.data

  const draw = (t) => {
    const mid = BANDS.map(() => new Float32Array(W))
    BANDS.forEach((b, k) => {
      for (let x = 0; x < W; x++) {
        const u = x / W
        mid[k][x] = b.y + b.lean * (u - 0.5) + b.sway * Math.sin(u * 3.4 + t * b.speed * 2 + b.phase) + 0.05 * Math.sin(t * b.speed + b.phase)
      }
    })
    for (let y = 0, i = 0; y < H; y++) {
      const v = y / H
      for (let x = 0; x < W; x++, i += 4) {
        let r = ground[0]
        let g = ground[1]
        let b = ground[2]
        for (let k = 0; k < 3; k++) {
          const d = (v - mid[k][x]) / BANDS[k].wide
          const a = Math.exp(-d * d)
          r += tints[k][0] * a
          g += tints[k][1] * a
          b += tints[k][2] * a
        }
        px[i] = r
        px[i + 1] = g
        px[i + 2] = b
        px[i + 3] = 255
      }
    }
    ctx.putImageData(image, 0, 0)
  }

  draw(0)
  if (!moving) return () => {}

  let raf = 0
  let last = 0
  let clock = 0
  let before = 0
  const tick = (now) => {
    raf = requestAnimationFrame(tick)
    if (now - last < EVERY) return
    last = now
    clock += Math.min(now - before, 200) / 1000 // a tab left alone does not jump when it comes back
    before = now
    draw(clock)
  }
  // no drawing while the page is scrolled out of sight, as in a gallery frame
  const seen = new IntersectionObserver(([e]) => {
    cancelAnimationFrame(raf)
    if (e.isIntersecting) raf = requestAnimationFrame(tick)
  })
  seen.observe(canvas)
  return () => {
    seen.disconnect()
    cancelAnimationFrame(raf)
  }
}
