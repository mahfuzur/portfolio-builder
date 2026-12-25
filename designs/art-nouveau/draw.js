// The pen: curves whose line swells and thins, sampled so that any part of one can be drawn. Lengths are in the units
// of a panel, 620 across on a wide page and 390 on a phone.
const r = (n) => Math.round(n * 10) / 10

// A smooth path through points, by quadratics from midpoint to midpoint.
export function smooth(p, closed = true) {
  if (p.length < 3) return ''
  let d = `M${r(p[0][0])} ${r(p[0][1])}`
  for (let i = 1; i < p.length - 1; i++) d += `Q${r(p[i][0])} ${r(p[i][1])} ${r((p[i][0] + p[i + 1][0]) / 2)} ${r((p[i][1] + p[i + 1][1]) / 2)}`
  const e = p[p.length - 1]
  return `${d}L${r(e[0])} ${r(e[1])}${closed ? 'Z' : ''}`
}

export function bezier([ax, ay], [bx, by], [cx, cy], [dx, dy], n = 24) {
  return Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n
    const u = 1 - t
    const f = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t]
    return [f[0] * ax + f[1] * bx + f[2] * cx + f[3] * dx, f[0] * ay + f[1] * by + f[2] * cy + f[3] * dy]
  })
}

// The whiplash: a line that starts almost straight and bends harder and harder until it curls in on itself.
// k0 and k1 are how sharply it turns at its start and at its end.
export function whip(x, y, heading, length, k0, k1, power = 2) {
  const out = [[x, y]]
  const step = 4
  const n = Math.max(6, Math.round(length / step))
  for (let i = 1; i <= n; i++) {
    const u = i / n
    heading += (k0 + (k1 - k0) * u ** power) * (length / n)
    x += Math.cos(heading) * (length / n)
    y += Math.sin(heading) * (length / n)
    out.push([x, y])
  }
  return out
}

// A stem: its points an even step apart, how far along each lies, and the direction of the line there.
export function stem(raw, half, step = 10) {
  const p = [raw[0]]
  let left = step
  for (let i = 1; i < raw.length; i++) {
    let [ax, ay] = raw[i - 1]
    const [bx, by] = raw[i]
    let d = Math.hypot(bx - ax, by - ay)
    while (d >= left && d > 0) {
      ax += ((bx - ax) * left) / d
      ay += ((by - ay) * left) / d
      d = Math.hypot(bx - ax, by - ay)
      p.push([ax, ay])
      left = step
    }
    left -= d
  }
  const last = raw[raw.length - 1]
  if (Math.hypot(last[0] - p[p.length - 1][0], last[1] - p[p.length - 1][1]) > step * 0.3) p.push(last)
  const s = [0]
  for (let i = 1; i < p.length; i++) s.push(s[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]))
  const h = p.map((_, i) => {
    const a = p[Math.max(0, i - 1)]
    const b = p[Math.min(p.length - 1, i + 1)]
    return Math.atan2(b[1] - a[1], b[0] - a[0])
  })
  const total = s[s.length - 1]
  return { p, h, s, total, w: s.map((v) => half(v / total, v)) }
}

// The point of a stem nearest to a length along it.
export function along(st, length) {
  let i = 0
  while (i < st.s.length - 1 && st.s[i + 1] <= length) i++
  return { x: st.p[i][0], y: st.p[i][1], h: st.h[i], s: st.s[i], w: st.w[i], i }
}

// The outline of a stem grown to a length, its tip drawn out to a point over the last `taper` units.
export function pen(st, upto = st.total, taper = 0) {
  if (upto < 3) return ''
  const a = []
  const b = []
  const put = (x, y, h, w) => {
    a.push([x - Math.sin(h) * w, y + Math.cos(h) * w])
    b.push([x + Math.sin(h) * w, y - Math.cos(h) * w])
  }
  const tip = (s) => (taper > 0.5 ? Math.min(1, Math.sqrt((upto - s) / taper)) : 1)
  let i = 0
  for (; i < st.p.length && st.s[i] <= upto; i++) put(st.p[i][0], st.p[i][1], st.h[i], Math.max(0.15, st.w[i] * tip(st.s[i])))
  if (i < st.p.length && i > 0) {
    const t = (upto - st.s[i - 1]) / (st.s[i] - st.s[i - 1])
    put(st.p[i - 1][0] + (st.p[i][0] - st.p[i - 1][0]) * t, st.p[i - 1][1] + (st.p[i][1] - st.p[i - 1][1]) * t, st.h[i], Math.max(0.15, st.w[i] * tip(upto)))
  }
  return smooth([...a, ...b.reverse()])
}

// A leaf blade along +x: the whole outline, one half of it, and its midrib.
export function blade(length, width, bend = 0, belly = 0.45) {
  const n = 14
  const mid = Array.from({ length: n + 1 }, (_, i) => {
    const u = i / n
    return [u * length, bend * Math.sin(u * Math.PI * 0.9) * length]
  })
  const half = (u) => width * Math.sin(Math.PI * u ** (Math.log(0.5) / Math.log(belly))) ** 0.8
  const up = mid.map(([x, y], i) => [x, y - half(i / n)])
  const down = mid.map(([x, y], i) => [x, y + half(i / n)])
  return { whole: smooth([...up, ...down.reverse()]), half: smooth([...up, ...[...mid].reverse()]), rib: smooth(mid.slice(0, n), false) }
}

// An oval with full shoulders, -100 to 100 each way, to be stretched to any size. Its sides are never straight.
export function oval(power) {
  const n = 72
  const p = Array.from({ length: n }, (_, i) => {
    const t = (i / n) * Math.PI * 2
    const c = Math.cos(t)
    const s = Math.sin(t)
    return [100 * Math.sign(c) * Math.abs(c) ** (2 / power), 100 * Math.sign(s) * Math.abs(s) ** (2 / power)]
  })
  return `M${p.map(([x, y]) => `${r(x)} ${r(y)}`).join('L')}Z`
}
