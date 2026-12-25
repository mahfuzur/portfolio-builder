// Cuts the glass. Given where the panes and their inscriptions stand, this makes the list of every coloured piece,
// every lead line and every stone around the window, and paints them on a 2D canvas. The light is not its business:
// it paints glass as it would look with full daylight behind it, and light.js does the rest.

// the same person always gets the same window
export function seeded(text) {
  let h = 2166136261
  for (const c of String(text)) h = Math.imul(h ^ c.codePointAt(0), 16777619)
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507)
    h = Math.imul(h ^ (h >>> 13), 3266489909)
    h ^= h >>> 16
    return (h >>> 0) / 4294967296
  }
}

const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t)
const WHITE = [1, 1, 0.96]
const BLACK = [0, 0, 0]
const TAU = Math.PI * 2
const LEAD = 'rgb(9,8,11)'
const LEAD_EDGE = 'rgb(30,29,35)'

// every pane has a family of glasses: a few of its own colour and one or two strangers among them
export function families(c) {
  const f = (a, warm, strangers) => ({
    body: [a, a, mix(a, WHITE, 0.12), mix(a, BLACK, 0.2), mix(a, warm, 0.22)],
    light: mix(a, WHITE, 0.28),
    deep: mix(a, BLACK, 0.26),
    strangers,
  })
  return {
    about: f(c.amber, c.ruby, [c.ruby, mix(c.amber, WHITE, 0.45)]),
    experience: f(c.cobalt, c.green, [c.amber, mix(c.cobalt, WHITE, 0.5)]),
    projects: f(c.ruby, c.amber, [c.amber, mix(c.ruby, c.cobalt, 0.5)]),
    skills: f(c.green, c.cobalt, [c.amber, mix(c.green, WHITE, 0.45)]),
    education: f(c.cobalt, c.ruby, [c.ruby, mix(c.cobalt, WHITE, 0.5)]),
  }
}

// The arch: half an ellipse over a wide window, two arcs meeting in a point over a narrow one.
export function archOf(win) {
  const cx = win.x + win.w / 2
  const w = win.w / 2
  const h = win.rise
  const base = win.y + h
  if (!win.pointed) {
    return {
      cx,
      base,
      w,
      h,
      at: (t, out = 0) => {
        const a = Math.PI * (1 + t)
        const p = [cx + Math.cos(a) * w, base + Math.sin(a) * h]
        const n = [Math.cos(a) / w, Math.sin(a) / h]
        const l = Math.hypot(n[0], n[1])
        return [p[0] + (n[0] / l) * out, p[1] + (n[1] / l) * out]
      },
    }
  }
  const r = (w * w + h * h) / (2 * w)
  const top = Math.atan2(h, r - w) // the angle at which an arc reaches the point
  return {
    cx,
    base,
    w,
    h,
    r,
    at: (t, out = 0) => {
      const left = t <= 0.5
      const a = (left ? t : 1 - t) * 2 * top
      let x = cx - w + r - Math.cos(a) * (r + out)
      let y = base - Math.sin(a) * (r + out)
      // inside the glass the two arcs meet a little below the point
      if (x > cx) [x, y] = [cx, base - Math.sqrt((r + out) ** 2 - (r - w) ** 2)]
      return [left ? x : 2 * cx - x, y]
    },
  }
}

// n + 1 values of t that cut the arch into equal lengths, always with a cut at the very top
function cuts(arch, n) {
  const N = 240
  const len = [0]
  let last = arch.at(0)
  for (let i = 1; i <= N; i++) {
    const p = arch.at(i / N)
    len.push(len[i - 1] + Math.hypot(p[0] - last[0], p[1] - last[1]))
    last = p
  }
  const out = []
  let j = 0
  for (let k = 0; k <= n; k++) {
    const want = (len[N] * k) / n
    while (j < N && len[j + 1] < want) j++
    out.push(Math.min(1, (j + (want - len[j]) / (len[Math.min(N, j + 1)] - len[j] || 1)) / N))
  }
  return out
}
const archLength = (arch) => {
  let l = 0
  for (let i = 0; i < 60; i++) {
    const [a, b] = [arch.at(i / 60), arch.at((i + 1) / 60)]
    l += Math.hypot(a[0] - b[0], a[1] - b[1])
  }
  return l
}

const box = (pts) => {
  let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity]
  for (const [x, y] of pts) {
    x0 = Math.min(x0, x)
    y0 = Math.min(y0, y)
    x1 = Math.max(x1, x)
    y1 = Math.max(y1, y)
  }
  return [x0, y0, x1, y1]
}
const arc = (cx, cy, r, a0, a1, n = 10) => Array.from({ length: n + 1 }, (_, i) => {
  const a = a0 + ((a1 - a0) * i) / n
  return [cx + Math.cos(a) * r, cy + Math.sin(a) * r]
})

export function cutGlass(g) {
  const rnd = seeded(g.seed)
  const fam = families(g.colors)
  const pale = g.colors.inscription
  const any = (list) => list[Math.floor(rnd() * list.length)]
  const glass = (f, odd = 0.06) => {
    const c = rnd() < odd ? any(f.strangers) : any(f.body)
    const k = (rnd() - 0.5) * 0.16
    return k > 0 ? mix(c, WHITE, k) : mix(c, BLACK, -k)
  }
  const groups = []
  const group = (lead, clip) => {
    const o = { lead, clip, pieces: [], dots: [] }
    groups.push(o)
    return o
  }
  const add = (o, pts, c, extra) => o.pieces.push({ pts, c, b: box(pts), ...extra })
  const dot = (o, p, r = 0) => o.dots.push([p[0], p[1], r || o.lead * 0.62 + 0.6])

  // Diamond quarries over a rectangle, whole ones across and down, half ones at the edges.
  const quarries = (o, r, f, size, palette) => {
    const nx = Math.max(1, Math.round(r.w / size))
    const ny = Math.max(1, Math.round(r.h / (size * 1.45)))
    const dw = r.w / nx
    const dh = r.h / ny
    for (let j = 0; j <= ny * 2; j++)
      for (let i = 0; i <= nx; i++) {
        const x = r.x + i * dw + (j % 2 ? dw / 2 : 0)
        const y = r.y + (j * dh) / 2
        if (x > r.x + r.w + 1) continue
        add(o, [[x - dw / 2, y], [x, y - dh / 2], [x + dw / 2, y], [x, y + dh / 2]], palette ? palette(i, j) : glass(f, 0.1))
        if (x > r.x + 2 && x < r.x + r.w - 2 && y > r.y + 2 && y < r.y + r.h - 2) dot(o, [x, y - dh / 2]), dot(o, [x + dw / 2, y])
      }
  }

  // One side of a border, drawn along u (0 to L) and v (0 at the outside, b at the inscription).
  const side = (o, at, L, b, kind, f) => {
    const poly = (c, pts) => add(o, pts.map(([u, v]) => at(u, v)), c)
    const long = { about: 2.1, experience: 1.25, projects: 1, skills: 1.75, education: 2.6 }[kind]
    let n = Math.max(1, Math.round(L / (b * long)))
    if (kind === 'projects' && n % 2) n += 1
    const l = L / n
    for (let i = 0; i < n; i++) {
      const u = i * l
      if (i) dot(o, at(u, 0)), dot(o, at(u, b))
      if (kind === 'experience') {
        // diamonds, with the triangles between them shared by neighbours
        poly(glass(f, 0.16), [[u, b / 2], [u + l / 2, 0], [u + l, b / 2], [u + l / 2, b]])
        for (const v of [0, b]) {
          if (i) poly(f.deep, [[u - l / 2, v], [u + l / 2, v], [u, b / 2]])
          else poly(f.deep, [[u, v], [u + l / 2, v], [u, b / 2]])
          if (i === n - 1) poly(f.deep, [[u + l / 2, v], [u + l, v], [u + l, b / 2]])
        }
      } else if (kind === 'projects') {
        // quarter circles, back to back in pairs
        const flip = i % 2
        const m = (p) => p.map(([x, y]) => [flip ? u + l - x : u + x, y])
        const rx = l * 0.94
        const q = (k) => Array.from({ length: 9 }, (_, j) => [Math.cos((j / 8) * Math.PI * 0.5) * rx * k, b - Math.sin((j / 8) * Math.PI * 0.5) * b * 0.94 * k])
        poly(f.deep, m([[0, 0], [l, 0], [l, b], [0, b]]))
        poly(glass(f, 0), m([[0, b], ...q(1)]))
        if (b > 27) poly(rnd() < 0.5 ? f.strangers[0] : f.light, m([[0, b], ...q(0.46)]))
      } else if (kind === 'skills') {
        // leaves, leaning one way and then the other
        const flip = i % 2
        const m = (p) => p.map(([x, y]) => [flip ? u + l - x : u + x, y])
        const leaf = (s) => Array.from({ length: 9 }, (_, j) => {
          const t = j / 8
          const w = Math.sin(t * Math.PI) * b * 0.4 * s
          const d = Math.hypot(l, b)
          return [t * l + (b / d) * w, b - t * b + (l / d) * w]
        })
        poly(f.deep, m([[0, 0], [l, 0], [l, b], [0, b]]))
        poly(rnd() < 0.14 ? f.strangers[0] : i % 3 ? glass(f, 0) : f.light, m([...leaf(1), ...leaf(-1).reverse()]))
      } else if (kind === 'education') {
        // one long wave with a light side and a dark side
        const wave = Array.from({ length: 13 }, (_, j) => [u + (l * j) / 12, b / 2 - Math.sin((j / 12) * TAU) * b * 0.3])
        poly(i % 2 ? f.light : glass(f, 0.1), [[u, 0], ...wave, [u + l, 0]])
        poly(i % 2 ? glass(f, 0) : f.deep, [[u, b], ...wave, [u + l, b]])
      } else {
        // half suns standing on the inscription
        const c = [u + l / 2, b]
        const ry = b * 0.84
        const rx = Math.min(l * 0.46, b * 0.98)
        const ray = (a) => [c[0] - Math.cos(a) * rx, c[1] - Math.sin(a) * ry]
        poly(mix(any(f.body), g.colors.ruby, 0.35), [[u, 0], [u + l, 0], [u + l, b], [u, b]])
        for (let k = 0; k < 3; k++) {
          const a = Array.from({ length: 5 }, (_, j) => ray(((k + j / 4) / 3) * Math.PI))
          poly(k === 1 ? f.light : glass(f, 0.05), [c, ...a])
        }
      }
    }
  }

  const border = (r, b, kind, f) => {
    const o = group(g.fine)
    const { x, y, w, h } = r
    side(o, (u, v) => [x + b + u, y + v], w - 2 * b, b, kind, f)
    side(o, (u, v) => [x + w - v, y + b + u], h - 2 * b, b, kind, f)
    side(o, (u, v) => [x + w - b - u, y + h - v], w - 2 * b, b, kind, f)
    side(o, (u, v) => [x + v, y + h - b - u], h - 2 * b, b, kind, f)
    for (const [cx, cy] of [[x, y], [x + w - b, y], [x + w - b, y + h - b], [x, y + h - b]]) {
      add(o, [[cx, cy], [cx + b, cy], [cx + b, cy + b], [cx, cy + b]], f.deep)
      add(o, arc(cx + b / 2, cy + b / 2, b * 0.33, 0, TAU, 16), f.strangers[0])
      for (const p of [[cx, cy], [cx + b, cy], [cx + b, cy + b], [cx, cy + b]]) dot(o, p)
    }
  }

  // plain glazing is mostly greenish white glass, with a little of the colour the pane would have had
  const plainGlass = (f) => () => {
    const t = rnd()
    if (t < 0.16) return glass(f, 0)
    return mix(mix(pale, g.colors.green, 0.2 + rnd() * 0.22), g.colors.cobalt, rnd() * 0.28)
  }

  for (const p of g.panes) {
    const f = fam[p.kind]
    const b = g.ring
    border(p, b, p.kind, f)
    const inner = { x: p.x + b, y: p.y + b, w: p.w - 2 * b, h: p.h - 2 * b }
    const o = group(g.lead, [inner.x, inner.y, inner.w, inner.h])
    quarries(o, inner, f, p.plain ? g.quarry * 1.15 : g.quarry, p.plain ? plainGlass(f) : null)
    const edge = group(g.lead)
    for (const q of p.panels) {
      add(edge, [[q.x, q.y], [q.x + q.w, q.y], [q.x + q.w, q.y + q.h], [q.x, q.y + q.h]], pale, { panel: true, tint: mix(f.body[0], pale, 0.14) })
      for (const c of [[q.x, q.y], [q.x + q.w, q.y], [q.x + q.w, q.y + q.h], [q.x, q.y + q.h]]) dot(edge, c)
    }
    add(edge, [[inner.x, inner.y], [inner.x + inner.w, inner.y], [inner.x + inner.w, inner.y + inner.h], [inner.x, inner.y + inner.h]], null)
  }

  // The head of the window: rings of glass around the round pane, from amber through ruby to cobalt, like a sky at first light.
  const arch = archOf(g.win)
  const head = group(g.lead, 'arch')
  const { x: rx, y: ry, r } = g.round
  const k = g.ring / 40
  const c = g.colors
  const sky = [
    { to: r + 26 * k, n: 24, c: [mix(c.amber, WHITE, 0.4), c.amber] },
    { to: r + 78 * k, n: 24, c: [c.amber, mix(c.amber, c.ruby, 0.3)], leaf: true },
    { to: r + 138 * k, n: 24, c: [mix(c.amber, c.ruby, 0.62), mix(c.ruby, WHITE, 0.12)] },
    { to: r + 215 * k, n: 48, c: [c.ruby, mix(c.ruby, BLACK, 0.18)] },
    { to: r + 305 * k, n: 48, c: [mix(c.ruby, c.cobalt, 0.5), mix(c.ruby, c.cobalt, 0.75)], leaf: true },
    { to: r + 420 * k, n: 72, c: [c.cobalt, mix(c.cobalt, WHITE, 0.14)] },
    { to: r + 1200 * k, n: 72, c: [mix(c.cobalt, BLACK, 0.2), mix(c.cobalt, c.green, 0.4)] },
  ]
  let from = r
  const [hx0, hy0, hx1, hy1] = [g.win.x, g.win.y, g.win.x + g.win.w, arch.base]
  sky.forEach((ring, i) => {
    const step = TAU / ring.n
    const turn = -Math.PI / 2 + (i % 2 ? step / 2 : 0)
    for (let j = 0; j < ring.n; j++) {
      const [a, z] = [turn + j * step, turn + (j + 1) * step]
      const pts = [...arc(rx, ry, from, a, z, 6), ...arc(rx, ry, ring.to, z, a, 6)]
      const bb = box(pts)
      if (bb[0] > hx1 || bb[2] < hx0 || bb[1] > hy1 || bb[3] < hy0) continue
      let col = ring.c[j % ring.c.length]
      if (i > 1 && rnd() < 0.07) col = i > 3 ? c.green : c.amber
      col = mix(col, rnd() < 0.5 ? WHITE : BLACK, rnd() * 0.1)
      add(head, pts, ring.leaf ? mix(col, BLACK, 0.24) : col)
      if (ring.leaf) {
        const m = (a + z) / 2
        const half = (s) => Array.from({ length: 9 }, (_, q) => {
          const t = q / 8
          return [from + (ring.to - from) * t, m + (s * Math.sin(Math.PI * t ** 0.8) * step) / 2.5]
        })
        add(head, [...half(1), ...half(-1).reverse()].map(([d, q]) => [rx + Math.cos(q) * d, ry + Math.sin(q) * d]), mix(col, i > 3 ? c.green : WHITE, i > 3 ? 0.55 : 0.3))
      }
      dot(head, [rx + Math.cos(a) * ring.to, ry + Math.sin(a) * ring.to])
    }
    from = ring.to
  })
  // a band of small pieces under the stone
  const rim = group(g.fine)
  const rb = g.ring * 0.62
  const n = Math.round(archLength(arch) / (g.ring * 1.15) / 2) * 2
  const t = cuts(arch, n)
  for (let i = 0; i < n; i++) {
    const line = (o) => Array.from({ length: 5 }, (_, j) => arch.at(t[i] + ((t[i + 1] - t[i]) * j) / 4, o))
    add(rim, [...line(0), ...line(-rb).reverse()], i % 4 === 1 ? glass(fam.about, 0) : i % 2 ? glass(fam.skills, 0) : glass(fam.experience, 0))
    if (i) dot(rim, arch.at(t[i], -rb))
  }
  // the round pane, or a rosette of seven when there is nobody to write to
  const disc = group(g.lead)
  if (g.round.plain) {
    const odd = 7
    for (let i = 0; i < odd; i++) {
      const [a, z] = [(i / odd) * TAU - Math.PI / 2, ((i + 1) / odd) * TAU - Math.PI / 2]
      add(disc, [...arc(rx, ry, r * 0.3, a, z, 6), ...arc(rx, ry, r, z, a, 8)], plainGlass(fam.about)())
      const m = (a + z) / 2
      add(disc, arc(rx + Math.cos(m) * r * 0.66, ry + Math.sin(m) * r * 0.66, r * 0.2, 0, TAU, 18), i % 2 ? c.amber : mix(c.amber, c.ruby, 0.4))
      dot(disc, [rx + Math.cos(a) * r, ry + Math.sin(a) * r])
    }
    add(disc, arc(rx, ry, r * 0.3, 0, TAU, 24), mix(c.amber, WHITE, 0.5))
  } else {
    add(disc, arc(rx, ry, r, 0, TAU, 60), pale, { panel: true, tint: mix(c.amber, pale, 0.2) })
    for (let i = 0; i < 12; i++) dot(disc, [rx + Math.cos((i / 12) * TAU) * r, ry + Math.sin((i / 12) * TAU) * r])
  }

  return { groups, arch, stones: cutStone(g, arch, rnd) }
}

// The wall: rough courses, then a dressed frame of jambs and arch stones, then the slope that leads in to the glass.
function cutStone(g, arch, rnd) {
  const { win, width, height } = g
  const list = []
  const add = (pts, v, joint = 2.5) => list.push({ pts, v, joint, b: box(pts) })
  const course = 78
  for (let y = 0, row = 0; y < height; y += course, row++) {
    let x = -40 - rnd() * 90
    while (x < width) {
      const w = 110 + rnd() * 120
      const hidden = x > win.x + 10 && x + w < win.x + win.w - 10 && y > win.y + win.rise && y + course < win.y + win.h - 10
      if (!hidden) add([[x, y], [x + w, y], [x + w, y + course], [x, y + course]], 0.36 + rnd() * 0.13)
      x += w
    }
  }
  const d = g.frame
  if (d > 0) {
    const n = Math.max(9, Math.round(archLength(arch) / 92) | 1)
    const t = cuts(arch, n)
    for (let i = 0; i < n; i++) {
      const key = i === (n - 1) / 2 ? 8 : 0
      const line = (o) => Array.from({ length: 6 }, (_, j) => arch.at(t[i] + ((t[i + 1] - t[i]) * j) / 5, o))
      add([...line(0), ...line(d + key).reverse()], 0.5 + rnd() * 0.1, 3)
    }
    for (let y = arch.base, i = 0; y < win.y + win.h; i++) {
      const h = Math.min(96 + rnd() * 34, win.y + win.h - y)
      for (const s of [-1, 1]) {
        const e = s < 0 ? win.x : win.x + win.w
        const w = d + (i % 2 ? d * 0.45 : 0)
        add([[e, y], [e + s * w, y], [e + s * w, y + h], [e, y + h]], 0.5 + rnd() * 0.1, 3)
      }
      y += h
    }
  }
  return list
}

const css = (c) => `rgb(${c.map((v) => Math.round(Math.max(0, Math.min(1, v)) * 255)).join(',')})`
const trace = (ctx, pts) => {
  ctx.moveTo(pts[0][0], pts[0][1])
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1])
  ctx.closePath()
}
export function traceWindow(ctx, g, arch, grow = 0) {
  const { win } = g
  const n = 72
  for (let i = 0; i <= n; i++) {
    const [x, y] = arch.r && i * 2 === n ? [arch.cx, arch.base - Math.sqrt((arch.r + grow) ** 2 - (arch.r - arch.w) ** 2)] : arch.at(i / n, grow)
    if (i) ctx.lineTo(x, y)
    else ctx.moveTo(x, y)
  }
  ctx.lineTo(win.x + win.w + grow, win.y + win.h + grow)
  ctx.lineTo(win.x - grow, win.y + win.h + grow)
  ctx.closePath()
}

// Paints the part of the window that lies in `view` ([x0, y0, x1, y1] in page pixels). With `soft`, inscriptions are
// tinted with the colour of their pane and nothing but glass is painted: that is the picture the floor receives.
export function paint(ctx, g, cut, view, scale, soft = false) {
  const seen = (b) => b[0] < view[2] && b[2] > view[0] && b[1] < view[3] && b[3] > view[1]
  ctx.setTransform(1, 0, 0, 1, 0, 0)
  ctx.fillStyle = '#000'
  ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height)
  ctx.setTransform(scale, 0, 0, scale, -view[0] * scale, -view[1] * scale)
  ctx.lineJoin = 'round'

  if (!soft) {
    for (const s of cut.stones) {
      if (!seen(s.b)) continue
      const v = Math.round(s.v * 255)
      ctx.beginPath()
      trace(ctx, s.pts)
      ctx.fillStyle = `rgb(${v},${v},${v})`
      ctx.fill()
      ctx.strokeStyle = 'rgb(38,38,38)'
      ctx.lineWidth = s.joint
      ctx.stroke()
    }
    // the slope of the stone where it turns in towards the glass
    for (const [grow, v] of [[g.splay, 104], [g.splay * 0.72, 122], [g.splay * 0.42, 92]]) {
      ctx.beginPath()
      traceWindow(ctx, g, cut.arch, grow)
      ctx.fillStyle = `rgb(${v},${v},${v})`
      ctx.fill()
    }
    ctx.beginPath()
    traceWindow(ctx, g, cut.arch, 0)
    ctx.fillStyle = LEAD
    ctx.fill()
    ctx.lineWidth = g.mull
    ctx.strokeStyle = LEAD
    ctx.stroke()
  }

  for (const o of cut.groups) {
    ctx.save()
    if (o.clip === 'arch') {
      ctx.beginPath()
      traceWindow(ctx, g, cut.arch, 0)
      ctx.clip()
      ctx.beginPath()
      ctx.rect(g.win.x, g.win.y, g.win.w, g.win.rise - g.mull / 2)
      ctx.clip()
    } else if (o.clip) {
      ctx.beginPath()
      ctx.rect(...o.clip)
      ctx.clip()
    }
    for (const p of o.pieces) {
      if (!seen(p.b)) continue
      ctx.beginPath()
      trace(ctx, p.pts)
      if (p.c) {
        ctx.fillStyle = css(soft && p.tint ? p.tint : p.c)
        ctx.fill()
      }
      if (soft) continue
      if (p.panel) {
        // a hairline of brown paint, a little inside the lead
        ctx.save()
        ctx.clip()
        ctx.strokeStyle = 'rgba(96,56,24,.5)'
        ctx.lineWidth = (o.lead / 2 + 5) * 2 + 1.2
        ctx.stroke()
        ctx.strokeStyle = css(p.c)
        ctx.lineWidth = (o.lead / 2 + 5) * 2 - 1.2
        ctx.stroke()
        ctx.restore()
        ctx.beginPath()
        trace(ctx, p.pts)
      }
      ctx.strokeStyle = LEAD
      ctx.lineWidth = o.lead
      ctx.stroke()
    }
    if (!soft) {
      // the worn ridge along each lead, then the solder
      ctx.strokeStyle = LEAD_EDGE
      ctx.lineWidth = Math.max(0.8, o.lead * 0.24)
      ctx.beginPath()
      for (const p of o.pieces) if (seen(p.b)) trace(ctx, p.pts)
      ctx.stroke()
      for (const [x, y, r] of o.dots) {
        if (!seen([x - r, y - r, x + r, y + r])) continue
        ctx.beginPath()
        ctx.arc(x, y, r, 0, TAU)
        ctx.fillStyle = LEAD
        ctx.fill()
        ctx.beginPath()
        ctx.arc(x - r * 0.18, y - r * 0.22, r * 0.5, 0, TAU)
        ctx.fillStyle = LEAD_EDGE
        ctx.fill()
      }
    }
    ctx.restore()
  }
}
