// The fan that wipes one scene away and brings in the next: thirty blades on one
// pivot at the middle of the bottom edge. `open` is how far it is spread, 0 to 1.
const SIDE = 15 // blades on each side of the centre line
const STEP = Math.PI / 2 / SIDE
const HALF = STEP * 0.62 // half the angle of one blade: wide enough to lie over its neighbour

const clamp = (v) => Math.min(1, Math.max(0, v))

export function createFan(canvas, colors) {
  const ctx = canvas.getContext('2d')
  if (!ctx) return null
  let W = 0
  let H = 0
  let len = 0
  let art = []
  let blank = true

  // One blade standing upright, as shapes to fill and lines to stroke.
  function cut() {
    const x = (r) => r * Math.tan(HALF)
    const seg = (r0, r1, side = 0) => {
      // side 0 is the whole width, 1 the right half only
      const p = new Path2D()
      p.moveTo(side ? 0 : -x(r0), -r0)
      p.lineTo(side ? 0 : -x(r1), -r1)
      p.lineTo(x(r1), -r1)
      p.lineTo(x(r0), -r0)
      p.closePath()
      return p
    }
    const spear = (r0, r1, wide, side) => {
      const p = new Path2D()
      const m = r0 + (r1 - r0) * 0.3
      p.moveTo(0, -r0)
      if (!side) p.lineTo(-x(m) * wide, -m)
      p.lineTo(0, -r1)
      p.lineTo(x(m) * wide, -m)
      p.closePath()
      return p
    }
    const vee = (r, wide, rise) => {
      const p = new Path2D()
      p.moveTo(-x(r) * wide, -r)
      p.lineTo(0, -r - rise)
      p.lineTo(x(r) * wide, -r)
      return p
    }
    const c = colors
    const u = len
    art = [
      ['fill', seg(0, u), c.background],
      ['fill', seg(0, u, 1), 'rgba(255,255,255,.035)'],
      ['fill', seg(0, u * 0.09), c.line],
      ['fill', seg(0, u * 0.09, 1), c.shadow],
      ['fill', spear(u * 0.13, u * 0.6, 0.86), c.line],
      ['fill', spear(u * 0.13, u * 0.6, 0.86, 1), c.shadow],
      ['fill', seg(u * 0.66, u * 0.72), c.panel],
      ['line', vee(u * 0.665, 0.8, u * 0.022), c.line, 1.5],
      ['line', vee(u * 0.68, 0.8, u * 0.022), c.line, 1],
    ]
    for (const r of [0.105, 0.115, 0.66, 0.72, 0.735]) {
      const p = new Path2D()
      p.moveTo(-x(u * r), -u * r)
      p.lineTo(x(u * r), -u * r)
      art.push(['line', p, c.line, r === 0.115 || r === 0.735 ? 1 : 1.5])
    }
    for (let i = 0; i < 6; i++) art.push(['line', vee(u * (0.77 + i * 0.035), 0.82, u * 0.03), i % 3 ? c.shadow : c.line, 1.5])
    const edge = new Path2D()
    edge.moveTo(-x(u), -u)
    edge.lineTo(0, 0)
    edge.lineTo(x(u), -u)
    edge.closePath()
    art.push(['line', edge, c.line, 1.5])
  }

  return {
    size(w, h) {
      const dpr = Math.min(2, window.devicePixelRatio || 1)
      if (w === W && h === H && canvas.width === Math.round(w * dpr)) return
      W = w
      H = h
      canvas.width = Math.round(w * dpr)
      canvas.height = Math.round(h * dpr)
      canvas.style.width = `${w}px`
      canvas.style.height = `${h}px`
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      len = Math.hypot(w / 2, h) * 1.03
      blank = false
      cut()
    },
    draw(open) {
      if (open <= 0 && blank) return
      ctx.clearRect(0, 0, W, H)
      blank = open <= 0
      if (blank) return
      // the closed fan rises out of the floor, then spreads; the last moment holds it fully open
      const rise = 1 - (1 - clamp(open / 0.2)) ** 3
      const spread = Math.sin((clamp((open - 0.08) / 0.87) * Math.PI) / 2)
      for (const m of [1, -1]) {
        ctx.save()
        ctx.translate(W / 2, H)
        ctx.scale(m, 1)
        ctx.beginPath()
        ctx.rect(0, -len * 1.1, len * 1.1, len * 1.2)
        ctx.clip()
        for (let k = SIDE - 1; k >= 0; k--) {
          ctx.save()
          ctx.rotate((k + 0.5) * STEP * spread)
          ctx.scale(rise, rise)
          for (const [how, path, colour, width] of art) {
            if (how === 'fill') {
              ctx.fillStyle = colour
              ctx.fill(path)
            } else {
              ctx.strokeStyle = colour
              ctx.lineWidth = width
              ctx.stroke(path)
            }
          }
          ctx.restore()
        }
        ctx.restore()
      }
    },
  }
}
