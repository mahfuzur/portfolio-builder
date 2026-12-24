// A tiny rough-line renderer. Every shape becomes a couple of slightly different
// passes over the same line, the way a pencil goes over an edge twice.
// All output is seeded and rounded so the server and the browser draw the same thing.

export function random(seed) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

// a number from any text, for seeding a drawing with a name
export function hash(text) {
  let h = 2166136261
  for (const ch of String(text)) h = Math.imul(h ^ ch.codePointAt(0), 16777619)
  return (h >>> 0) % 100000
}

const n1 = (v) => Math.round(v * 10) / 10
const pt = (x, y) => `${n1(x)} ${n1(y)}`

export function arc(cx, cy, rx, ry, from, to, steps = 6) {
  const out = []
  for (let i = 0; i <= steps; i++) {
    const a = ((from + ((to - from) * i) / steps) * Math.PI) / 180
    out.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry])
  }
  return out
}

export function sketch(seed, draw) {
  const r = random(seed)
  const j = (a) => (r() * 2 - 1) * a
  const items = []

  const add = (d, len, o, pass) =>
    items.push({
      t: 'stroke',
      d,
      len,
      c: o.c || 'ink',
      w: n1((o.w || 2.2) * (pass ? 0.7 : 1)),
      o: pass ? 0.55 : o.o || 1,
      joined: pass > 0,
    })

  // The pencils, holding a sheet that starts at ox, oy and is k times the size.
  // Lines get thinner more slowly than the drawing shrinks, and when it is very
  // small the tiny details are left out, as they would be by hand.
  const tools = (ox, oy, k) => {
    const small = k < 0.5
    const soft = k === 1 ? 1 : Math.sqrt(k)
    const T = ([x, y]) => [ox + x * k, oy + y * k]
    const size = (o) => (k === 1 ? o : { ...o, w: Math.max(1.3, (o.w || 2.2) * soft) })
    const reach = (pts) => pts.reduce((l, p, i) => (i ? l + Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]) : 0), 0)

    // straight edges, one continuous pencil stroke
    const trace = (pts0, o0 = {}) => {
      const pts = pts0.map(T)
      if (small && reach(pts) < 9) return
      const o = size(o0)
      const passes = o.passes || 2
      for (let p = 0; p < passes; p++) {
        const amp = (o.a ?? 1) * soft * (p ? 1.5 : 1)
        let len = 0
        const js = pts.map(([x, y]) => [x + j(amp), y + j(amp)])
        if (o.closed) js.push([js[0][0] + j(amp * 1.6), js[0][1] + j(amp * 1.6)])
        let d = `M${pt(...js[0])}`
        for (let i = 1; i < js.length; i++) {
          const [x0, y0] = js[i - 1]
          const [x1, y1] = js[i]
          const l = Math.hypot(x1 - x0, y1 - y0) || 1
          const b = Math.min(0.3 + l * 0.012, 3) * amp
          const nx = -(y1 - y0) / l
          const ny = (x1 - x0) / l
          const k1 = j(b)
          const k2 = j(b)
          d += `C${pt(x0 + (x1 - x0) * 0.33 + nx * k1, y0 + (y1 - y0) * 0.33 + ny * k1)} ${pt(
            x0 + (x1 - x0) * 0.67 + nx * k2,
            y0 + (y1 - y0) * 0.67 + ny * k2
          )} ${pt(x1, y1)}`
          len += l
        }
        add(d, len, o, p)
      }
    }

    // smooth line through points
    const curve = (pts0, o0 = {}) => {
      const pts = pts0.map(T)
      if (small && reach(pts) < 9) return
      const o = size(o0)
      const passes = o.passes || 2
      for (let p = 0; p < passes; p++) {
        const amp = (o.a ?? 1.2) * soft * (p ? 1.4 : 1)
        const js = pts.map(([x, y]) => [x + j(amp), y + j(amp)])
        let len = 0
        let d = `M${pt(...js[0])}`
        for (let i = 0; i < js.length - 1; i++) {
          const p0 = js[i - 1] || js[i]
          const p1 = js[i]
          const p2 = js[i + 1]
          const p3 = js[i + 2] || p2
          d += `C${pt(p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6)} ${pt(
            p2[0] - (p3[0] - p1[0]) / 6,
            p2[1] - (p3[1] - p1[1]) / 6
          )} ${pt(...p2)}`
          len += Math.hypot(p2[0] - p1[0], p2[1] - p1[1])
        }
        add(d, len, o, p)
      }
    }

    return {
      j,
      r,
      trace,
      curve,
      place: (x, y, m) => tools(ox + x * k, oy + y * k, k * m),
      line: (x1, y1, x2, y2, o) => trace([[x1, y1], [x2, y2]], o),
      poly: (pts, o) => trace(pts, { ...o, closed: true }),
      rect: (x, y, w, h, o) => trace([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], { ...o, closed: true }),
      ellipse(cx, cy, rx, ry = rx, o = {}) {
        const start = r() * 360
        const pts = arc(cx, cy, rx, ry, start, start + 385, 12).map(([x, y], i) => {
          const g = 1 + j(0.02) + (i === 12 ? 0.03 : 0)
          return [cx + (x - cx) * g, cy + (y - cy) * g]
        })
        curve(pts, { a: 0.6, ...o })
      },
      arrow(pts, o = {}) {
        curve(pts, o)
        const [x, y] = pts[pts.length - 1]
        const [px, py] = o.from || pts[pts.length - 2]
        const a = Math.atan2(y - py, x - px)
        const s = o.head || 15
        trace([[x - Math.cos(a - 0.5) * s, y - Math.sin(a - 0.5) * s], [x, y], [x - Math.cos(a + 0.5) * s, y - Math.sin(a + 0.5) * s]], { ...o, passes: 1 })
      },
      // blank paper, to hide what is behind a shape
      mask(pts, c = 'paper') {
        items.push({ t: 'mask', d: `M${pts.map((p) => pt(...T(p))).join('L')}Z`, c, len: 0 })
      },
      // hachure: scan the shape along one angle and zigzag across it
      hatch(contours, o = {}) {
        const list = (typeof contours[0][0] === 'number' ? [contours] : contours).map((c) => c.map(T))
        const gap = k === 1 ? o.gap || 7 : Math.max(4, (o.gap || 7) * soft)
        const ang = ((o.angle ?? -42) * Math.PI) / 180
        const c = Math.cos(-ang)
        const s = Math.sin(-ang)
        const rot = list.map((q) => q.map(([x, y]) => [x * c - y * s, x * s + y * c]))
        const ys = rot.flat().map((p) => p[1])
        const back = (x, y) => pt(x * c + y * s, -x * s + y * c)
        const max = Math.max(...ys)
        let d = ''
        let flip = false
        let prev = 0
        for (let y = Math.min(...ys) + gap / 2; y < max; y += gap * (1 + j(0.18))) {
          const xs = []
          for (const q of rot)
            for (let i = 0; i < q.length; i++) {
              const [x0, y0] = q[i]
              const [x1, y1] = q[(i + 1) % q.length]
              if (y0 <= y !== y1 <= y) xs.push(x0 + ((y - y0) * (x1 - x0)) / (y1 - y0))
            }
          xs.sort((m, n) => m - n)
          const solo = xs.length === 2
          for (let i = 0; i + 1 < xs.length; i += 2) {
            const a = xs[i] + 1.5 * soft + j(1.2 * soft)
            const b = xs[i + 1] - 1.5 * soft + j(1.2 * soft)
            if (b - a < 1) continue
            const [m, n] = flip ? [b, a] : [a, b]
            const joined = d && solo && prev === 1 && !o.loose
            d += `${joined ? 'L' : 'M'}${back(m, y + j(0.8))}L${back(n, y + j(0.8))}`
          }
          prev = solo ? 1 : 0
          flip = !flip
        }
        if (d) items.push({ t: 'hatch', d, c: o.c || 'ink', w: k === 1 ? o.w || 1.3 : n1(Math.max(1, (o.w || 1.3) * soft)), o: o.o || 0.75, len: o.len || 260 })
      },
      text(x, y, s, o = {}) {
        const [tx, ty] = T([x, y])
        items.push({ t: 'text', x: n1(tx), y: n1(ty), s, c: o.c || 'ink', size: (o.size || 26) * k, anchor: o.anchor, rot: o.rot, len: 90, tilt: o.tilt })
      },
    }
  }
  draw(tools(0, 0, 1))

  // Timing, as a share of the whole: outline first, then hatching, then the blue.
  const phases = [[], [], []]
  for (const it of items) if (it.t !== 'mask') phases[it.c === 'blue' ? 2 : it.t === 'stroke' ? 0 : 1].push(it)
  const share = [0.55, 0.28, 0.17]
  const total = phases.reduce((n, p, i) => n + (p.length ? share[i] : 0), 0) || 1
  let start = 0
  phases.forEach((list, i) => {
    if (!list.length) return
    const span = share[i] / total
    const sum = list.reduce((n, it) => n + it.len, 0) || 1
    let run = 0
    for (const it of list) {
      it.dur = Math.min(span * 0.6, Math.max(0.06, (it.len / sum) * span * 3))
      it.at = start + (run / sum) * (span - Math.min(span * 0.5, it.dur) * 0.6)
      run += it.len
    }
    start += span
  })
  return items
}
