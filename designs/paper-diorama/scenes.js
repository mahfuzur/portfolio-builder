// The six scenes. Each function gets the size of the opening in pixels and the items of its box,
// and answers with a list of sheets: L is the place in depth, 0 the nearest, 6 the one against the lamp.
// Items come first, front to back, because that is also the order they are read in.
import { box, bushy, crown, dice, disc, grass, land, line, pine, poplar, row, sag, snip } from './cut'

export const BACK = 6
export const depth = (L) => 0.1 + (0.9 * L) / BACK // share of the depth of the box
export const seen = (L) => 4 / (4 + depth(L)) // how much smaller a sheet looks for being further in

const clamp = (v, a, b) => Math.min(b, Math.max(a, v))
const wideChar = /[\u1100-\u11ff\u2e80-\ua4cf\uac00-\ud7ff\uf900-\ufaff\uff00-\uff60]/
// a fair guess at the width of a text, good enough to cut paper by
export const run = (text, size) => [...String(text || '')].reduce((n, c) => n + (wideChar.test(c) ? 1 : /[ilj.,:;'| ]/.test(c) ? 0.28 : /[mwMW@]/.test(c) ? 0.82 : /[A-Z]/.test(c) ? 0.66 : 0.52), 0) * size

const smooth = (t) => (t = clamp(t, 0, 1)) * t * (3 - 2 * t)
const sheet = (L, key, art, more) => ({ L, key, art, ...more })
// who and when, with the two years of a period kept on one line
const under = (it) => [it.by, it.years && `\u2066${it.years.replace('–', '\u2060–\u2060')}\u2069`].filter(Boolean).join(', ')

// paler than the sky, and pasted straight on to it
function clouds(W, H, rnd, spots) {
  return sheet(
    5.7,
    'clouds',
    spots.flatMap(([fx, fy, s]) => {
      const [x, y, r] = [fx * W, fy * H, s * Math.min(H * 0.16, W * 0.12)]
      const pts = [[-2.1, 0], [-2, -0.42], [-1.5, -0.62], [-1.1, -0.55], [-0.75, -1.05], [-0.1, -1.2], [0.45, -0.95], [0.75, -0.6], [1.2, -0.75], [1.75, -0.5], [2, -0.12], [1.9, 0]]
      return [{ d: snip(pts.map(([a, b]) => [x + a * r, y + b * r]), rnd, 0.8, 60), cloud: true }]
    })
  )
}

// ---- about: a house on a hillside -------------------------------------------

function hillside({ W, H, small, box: b, rnd }) {
  const u = Math.min(H / 460, W / 430)
  const out = []

  const spots = small
    ? [{ L: 1, x: 0.27, y: 0.71 }, { L: 0, x: 0.76, y: 0.765 }, { L: 0, x: 0.3, y: 0.87 }, { L: 2, x: 0.27, y: 0.57 }, { L: 2, x: 0.76, y: 0.55 }]
    : [{ L: 1, x: 0.2, y: 0.68 }, { L: 0, x: 0.83, y: 0.78 }, { L: 2, x: 0.4, y: 0.6 }, { L: 0, x: 0.42, y: 0.85 }, { L: 2, x: 0.86, y: 0.52 }]
  b.items.forEach((it, i) => {
    const at = spots[i]
    const w = (run(it.title, 17) * 1.04 + 40) / seen(at.L)
    const x = clamp(at.x * W, w / 2 + 4, W - w / 2 - 4)
    const y = at.y * H
    out.push(sheet(at.L, `tag${i}`, [{ d: snip(box(x - 3.5, y - 9, 7, 80 * u + 60), rnd, 0.6) }], { item: { i, kind: 'tag', x: x - w / 2, y, w }, front: true, reach: [x - w / 2, x + w / 2] }))
  })

  // the banner, strung between two poplars across the middle sheet
  const L3 = (x) => H * (0.7 - 0.05 * Math.sin((x / W) * 5 + 0.6))
  const [pl, pr] = small ? [0.05 * W, 0.95 * W] : [0.1 * W, 0.9 * W]
  const tall = (small ? 0.62 : 0.58) * H
  const middle = [
    { d: land(0, W, H, L3, rnd) },
    ...poplar(pl, L3(pl) + 4, tall, 58 * u, rnd).map((d) => ({ d })),
    ...poplar(pr, L3(pr) + 4, tall * 0.94, 54 * u, rnd).map((d) => ({ d })),
    { d: pine(pr - 62 * u, L3(pr - 62 * u) + 4, 92 * u, 44 * u, rnd) },
  ]
  if (b.banner) {
    const size = small ? 18 : clamp(W * 0.023, 20, 27)
    const free = pr - pl - (small ? 10 : 90)
    const w = Math.min(free, (run(b.banner, size) * 1.04 + size * 3.6) / seen(3), small ? 999 : 780)
    const y = H * (small ? 0.075 : 0.13)
    const [x1, x2] = [W / 2 - w / 2, W / 2 + w / 2]
    out.push(
      sheet(3, 'banner', [{ line: sag([pl, y - 6], [x1 + 4, y + 10], 5) }, { line: sag([x2 - 4, y + 10], [pr, y - 2], 5) }], { front: true, words: { x: x1, y, w, size, text: b.banner } })
    )
  }

  out.push(sheet(5, 'ridge', [{ d: land(0, W, H, (x) => H * (0.53 - 0.1 * Math.abs(Math.sin((x / W) * 6.4 + 0.9)) - 0.05 * Math.sin((x / W) * 17)), rnd, 26) }]))
  const L4 = (x) => H * (0.61 + 0.05 * Math.sin((x / W) * 7 + 2.4))
  const wood = Array.from({ length: Math.round(W / (46 * u)) }, (_, i) => (i + 0.2 + rnd() * 0.6) * 46 * u).filter((x) => x < W - 14 && Math.sin((x / W) * 9) > -0.35)
  out.push(sheet(4, 'wood', [{ d: land(0, W, H, L4, rnd) }, ...wood.map((x) => ({ d: pine(x, L4(x) + 4, (34 + rnd() * 34) * u, 24 * u, rnd) }))]))
  out.push(sheet(3, 'middle', middle))

  // the hill with the house
  const hx = W * (small ? 0.62 : 0.63)
  const L2 = (x) => H * (0.86 - 0.15 * smooth(1 - Math.abs(x - hx) / (W * (small ? 0.62 : 0.4))))
  const y = L2(hx) + 3
  const [hw, wall, roof] = [58 * u, 58 * u, 50 * u]
  const house = snip(
    [[hx - hw, y + 12], [hx - hw, y - wall], [hx - hw - 13 * u, y - wall + 3], [hx - hw * 0.42, y - wall - roof], [hx + hw * 0.2, y - wall - roof], [hx + hw * 0.2, y - wall - roof - 20 * u], [hx + hw * 0.46, y - wall - roof - 20 * u], [hx + hw * 0.46, y - wall - roof], [hx + hw * 0.55, y - wall - roof], [hx + hw + 13 * u, y - wall + 3], [hx + hw, y - wall], [hx + hw, y + 12]],
    rnd, 0.7, 40
  )
  const win = (x, w = 20) => snip(box(hx + x * u, y - 42 * u, w * u, 24 * u), rnd, 0.4)
  out.push(
    sheet(2, 'house', [
      { d: land(0, W, H, L2, rnd, 24) },
      { d: house },
      { d: win(-44), dim: true },
      { d: snip(box(hx - 10 * u, y - 36 * u, 18 * u, 37 * u), rnd, 0.4), dim: true },
      { halo: [hx + 33 * u, y - 30 * u, 74 * u] },
      { d: win(22, 22), lit: true },
      { line: line([hx + 33 * u, y - 42 * u], [hx + 33 * u, y - 18 * u]), sash: true },
      { line: line([hx + 22 * u, y - 30 * u], [hx + 44 * u, y - 30 * u]), sash: true },
      ...bushy(hx + 104 * u, L2(hx + 104 * u) + 4, 76 * u, 58 * u, rnd).map((d) => ({ d })),
      ...bushy(hx - 96 * u, L2(hx - 96 * u) + 4, 50 * u, 42 * u, rnd).map((d) => ({ d })),
    ])
  )

  const L1 = (x) => H * (0.87 + 0.035 * Math.sin((x / W) * 5.2 + 3.4))
  const posts = []
  const gap = 17 * u
  const end = W * (small ? 0.6 : 0.45)
  for (let x = 6; x < end; x += gap) posts.push({ d: snip([[x, L1(x) + 8], [x, L1(x) - 24 * u], [x + 4 * u, L1(x) - 30 * u], [x + 8 * u, L1(x) - 24 * u], [x + 8 * u, L1(x) + 8]], rnd, 0.5) })
  const rail = (o) => ({ d: snip([[0, L1(0) - o * u], [end / 2, L1(end / 2) - o * u], [end, L1(end) - o * u], [end, L1(end) - (o - 5) * u], [end / 2, L1(end / 2) - (o - 5) * u], [0, L1(0) - (o - 5) * u]], rnd, 0.6) })
  out.push(sheet(1, 'fence', [{ d: land(0, W, H, L1, rnd) }, ...posts, rail(22), rail(11), ...bushy(W * 0.95, L1(W * 0.95) + 6, 120 * u, 92 * u, rnd).map((d) => ({ d }))]))

  // the nearest sheet: tall grass
  const g = (x) => H * (0.965 - 0.03 * Math.cos((x / W) * Math.PI * 2))
  out.push(sheet(0, 'grass', [{ d: land(0, W, H, g, rnd) }, { d: grass(0, W * 0.3, g(W * 0.12), 38 * u, rnd) }, { d: grass(W * 0.72, W, g(W * 0.88), 40 * u, rnd) }]))
  out.push(clouds(W, H, rnd, small ? [[0.36, 0.46, 0.7]] : [[0.24, 0.34, 0.75], [0.74, 0.3, 0.6]]))
  return out
}

// ---- experience: a street in layers ------------------------------------------

function street({ W, H, small, mid, box: b, rnd }) {
  const n = b.items.length
  const out = []
  const cx = W / 2
  const size = small ? 16.5 : 19
  const ground = (L) => H * (0.95 - 0.045 * L)
  const wideOf = (it, L) => clamp(Math.max(run(it.title, size), run(under(it), size * 0.87)) / seen(L) + (small ? 34 : 60), small ? 150 : 190, W * (small ? 0.7 : mid ? 0.5 : 0.32))
  const high = (it, w, L) => {
    const room = (w - (small ? 26 : 48)) * seen(L)
    return (Math.min(2, Math.ceil(run(it.title, size) / room)) * size * 1.2 + (under(it) ? Math.min(2, Math.ceil(run(under(it), size * 0.87) / room)) * size * 1.08 : 0) + 16) / seen(L)
  }

  if (n === 1) {
    // one job is one row of houses under an open sky
    const r = row(0, W, H * 0.86, H * 0.42, small ? 84 : 118, rnd)
    const w = Math.min(W * 0.84, wideOf(b.items[0], 2) * 1.25)
    const y = H * 0.17
    const [x1, x2] = [cx - w / 2, cx + w / 2]
    const [a, z] = [small ? 8 : W * 0.12, small ? W - 8 : W * 0.88]
    const mast = (x) => ({ d: snip(box(x - 3, y - 22, 6, H * 0.8 - y), rnd, 0.6) })
    out.push(sheet(2, 'job0', [mast(a), mast(z), { line: sag([a, y - 14], [x1 + 4, y + 10], 5) }, { line: sag([x2 - 4, y + 10], [z, y - 14], 5) }], { front: true, item: { i: 0, kind: 'banner', x: x1, y, w, by: under(b.items[0]), size }, reach: [x1, x2] }))
    out.push(sheet(2, 'row', [{ d: r.d }, ...r.panes]))
  } else {
    const places = n >= 6 ? [0, 1, 2, 3, 4, 5] : { 2: [1, 3], 3: [1, 2.5, 4], 4: [0.8, 2.1, 3.4, 4.7], 5: [0.6, 1.7, 2.8, 3.9, 5] }[n]
    const gap = (L) => W * (small ? 0.42 - 0.03 * L : 0.385 - 0.043 * L)
    const highs = b.items.map((it, i) => high(it, wideOf(it, places[i]), places[i]))
    const top = H * (small ? 0.05 : 0.06)
    const room = H * (small ? 0.76 : 0.68) - top - highs.at(-1)
    const want = highs.slice(0, -1).reduce((a, h) => a + h + H * 0.045, 0)
    const squeeze = Math.min(1, room / want)
    let y = top
    b.items.forEach((it, i) => {
      const L = places[i]
      const s = i % 2 ? 1 : -1
      const f = L / 5
      const foot = ground(L)
      const tall = H * (0.88 - 0.4 * f)
      const wide = (small ? 58 : 104) * (1 - 0.42 * f)
      const g = gap(L)
      const flat = (side) => {
        const r = side < 0 ? row(0, cx - g, foot, tall, wide, rnd) : row(cx + g, W, foot, tall, wide, rnd)
        return [{ d: r.d }, ...r.panes]
      }
      const w = wideOf(it, L)
      // the outer end of the banner is tucked behind the houses of the sheet in front of it
      const outer = i ? cx + s * (gap(places[i - 1]) * (seen(places[i - 1]) / seen(L)) + Math.min(w * 0.1, small ? 10 : 34)) : cx + s * (g + 14)
      const x1 = s < 0 ? outer : outer - w
      const inner = s < 0 ? x1 + w : x1
      const strings = [{ line: sag([inner - s * -4, y + 9], [cx - s * (g + 6), y + 2], 7) }]
      const flats = (side) => sheet(L, `job${i}${side}`, flat(side), { side, part: true, reach: side < 0 ? [0, cx - g] : [cx + g, W] })
      out.push(sheet(L, `job${i}`, strings, { front: true, side: s, part: true, item: { i, kind: 'banner', x: x1, y, w, by: under(it), size }, reach: [x1, x1 + w], tall: [y, y + highs[i]] }), flats(-1), flats(1))
      y += (highs[i] + H * 0.045) * squeeze
    })
    if (places.at(-1) < 5) out.push(sheet(5, 'far', [{ d: row(0, W, ground(5), H * 0.33, small ? 40 : 62, rnd).d }]))
  }
  // cobbled ground, one strip to a sheet, which stays put when the houses part
  for (const L of [1, 2, 3, 4]) out.push(sheet(L - 0.2, `road${L}`, [{ d: land(0, W, H, () => ground(L) - 4, rnd, 10) }]))
  const lamp = (x) => [
    { d: snip([[x - 3, H], [x - 2.5, H * 0.56], [x + 2.5, H * 0.56], [x + 3, H]], rnd, 0.4) },
    { d: snip([[x - 9, H * 0.56], [x - 13, H * 0.48], [x, H * 0.45], [x + 13, H * 0.48], [x + 9, H * 0.56]], rnd, 0.4) },
    { d: snip([[x - 6, H * 0.548], [x - 8.5, H * 0.492], [x + 8.5, H * 0.492], [x + 6, H * 0.548]], rnd, 0.3), lit: true },
    { halo: [x, H * 0.52, 52] },
  ]
  out.push(sheet(-0.2, 'kerb', [{ d: land(0, W, H, () => H * 0.955, rnd, 10) }, ...lamp(small ? W * 0.12 : W * 0.2), ...(small ? [] : lamp(W * 0.8))]))
  return out
}

// ---- projects: paper lanterns at night ----------------------------------------

function lanterns({ W, H, small, mid, box: b, rnd }) {
  const out = []
  const moon = b.items.find((x) => x.moon)
  const lit = b.items.filter((x) => !x.moon)
  const n = lit.length
  const size = small ? 16 : 18
  const x0 = moon && !small ? W * 0.24 : 0
  const cols = small ? (n < 3 ? 1 : n < 7 ? 2 : 3) : mid ? (n < 2 ? 1 : n < 7 ? 2 : 3) : n < 5 ? n : n < 9 ? Math.ceil(n / 2) : Math.ceil(n / 3)
  const rows = Math.ceil(n / cols)
  const cw = (W - x0 - 12) / cols
  const y0 = H * 0.07
  const ch = (H * (small ? (moon ? 0.74 : 0.88) : 0.86) - y0) / rows
  const lw = Math.min(cw * (cols === 1 ? 0.72 : small ? 1 : 0.92), small ? 210 : mid ? 280 : 250)
  const lh = clamp(Math.min(lw * 0.68, ch * 0.94), 64, mid ? 184 : 158)
  lit.forEach((it, i) => {
    // the newest hang nearest and highest, so that no string runs across a lantern
    const r = Math.floor(i / cols)
    const inRow = r === rows - 1 ? n - cols * r : cols
    // neighbours in the list do not hang side by side
    const c = [...Array(inRow).keys()].sort((a, z) => (a % 2) - (z % 2) || a - z)[i % cols]
    const L = n === 1 ? 1.5 : 1 + (3 * i) / (n - 1)
    const loose = Math.max(0, ch - lh)
    const x = x0 + 6 + (W - x0 - 12) * ((c + 0.5) / inRow)
    const y = y0 + r * ch + loose * (rows === 1 ? 0.22 + 0.5 * ((i * 0.618 + 0.35) % 1) : 0.25 + 0.5 * rnd())
    out.push(sheet(L, `lantern${i}`, lantern(x, y, lw, lh, rnd, true, Math.min(1, 2.4 / Math.sqrt(n))), { front: true, item: { i, kind: 'lantern', x: x - lw / 2, y, w: lw, h: lh, size }, reach: [x - lw / 2, x + lw / 2], move: true }))
  })
  if (moon) {
    const r = small ? Math.min(W * 0.17, 58) : Math.min(H * 0.21, 92)
    const [mx, my] = small ? [W * 0.5, H * 0.845] : [W * 0.115, H * 0.36]
    out.push(sheet(small ? 0.6 : 4.6, 'moon', [{ halo: [mx, my, r * 1.9] }, { d: disc(mx, my, r, rnd), c: '#f6f0e4' }], { front: true, item: { i: b.items.length - 1, kind: 'moon', x: mx - r, y: my - r, w: r * 2, h: r * 2, size }, reach: [mx - r, mx + r] }))
  }

  // a few with nothing written on them, far off, so a short list still hangs in company
  const blank = Math.max(0, Math.min(6, 8 - n))
  const far = Array.from({ length: blank }, (_, i) => {
    const s = (small ? 26 : 38) * (0.8 + rnd() * 0.5)
    return lantern(W * ((i * 0.618 + 0.12) % 1) * 0.94 + W * 0.03, H * (0.1 + 0.5 * rnd()), s, s * 0.72, rnd, false)
  })
  out.push(sheet(4.6, 'far', far.flat()))
  const stars = Array.from({ length: small ? 34 : 70 }, () => ({ star: [rnd() * W, rnd() * H * 0.66, 0.7 + rnd() * 1.3] }))
  out.push(sheet(5.9, 'stars', stars))
  out.push(sheet(5, 'ridge', [{ d: land(0, W, H, (x) => H * (0.78 - 0.07 * Math.sin((x / W) * 8 + 1) - 0.03 * Math.sin((x / W) * 21)), rnd, 26) }]))
  const L3 = (x) => H * (0.86 - 0.03 * Math.sin((x / W) * 6 + 3))
  out.push(sheet(rows > 1 ? 4.35 : 3.2, 'trees', [{ d: land(0, W, H, L3, rnd) }, ...Array.from({ length: small ? 6 : 15 }, (_, i) => ({ d: pine(W * ((i + 0.5 + (rnd() - 0.5) * 0.6) / (small ? 6 : 15)), H * 0.88, H * (small || mid ? 0.06 + rnd() * 0.04 : 0.1 + rnd() * 0.12), H * (small || mid ? 0.045 : 0.07), rnd) }))]))
  const r = row(0, W, H * 1.02, H * 0.13, small ? 74 : 112, rnd)
  out.push(sheet(0, 'roofs', [{ d: r.d }, ...r.panes.filter((_, i) => i % 3 === 0).map((p) => ({ ...p, lit: true }))]))
  return out
}

function lantern(x, y, w, h, rnd, lettered, glow) {
  const cap = w * 0.24
  const edge = (t) => Math.sqrt(Math.max(0, 1 - ((t - 0.5) * 1.72) ** 2)) // half width of the belly at t
  const pts = (s) => [0.03, 0.12, 0.26, 0.4, 0.5, 0.6, 0.74, 0.88, 0.97].map((t) => [x + s * (w / 2) * edge(t), y + h * t])
  const ribs = [0.2, 0.35, 0.5, 0.65, 0.8].map((t) => ({ line: `M${(x - (w / 2) * edge(t)).toFixed(1)} ${(y + h * t).toFixed(1)}Q${x.toFixed(1)} ${(y + h * (t + (t - 0.5) * 0.16 + 0.03)).toFixed(1)} ${(x + (w / 2) * edge(t)).toFixed(1)} ${(y + h * t).toFixed(1)}`, rib: true }))
  return [
    { line: line([x, -10], [x, y]) },
    ...(lettered ? [{ halo: [x, y + h / 2, w * 0.74], o: glow }] : []),
    { d: snip([...pts(1), ...pts(-1).reverse()], rnd, 0.6, 60), belly: lettered ? 'near' : 'far' },
    ...(lettered ? ribs : []),
    { d: snip(box(x - cap / 2, y - h * 0.035, cap, h * 0.085), rnd, 0.4), dark: true },
    { d: snip(box(x - cap / 2, y + h * 0.95, cap, h * 0.075), rnd, 0.4), dark: true },
    { line: line([x, y + h * 1.02], [x, y + h * 1.02 + Math.min(16, h * 0.16)]), tassel: true },
  ]
}

// ---- skills: a stand of trees ------------------------------------------------

function trees({ W, H, small, mid, box: b, rnd }) {
  const out = []
  const n = b.items.length
  const all = !small && n <= 4 // room for every leaf at once
  const size = small ? 16.5 : 18
  const cell = W / n
  const cw = small ? W * 0.86 : Math.min(all ? cell * (n === 1 ? 0.6 : 0.98) : W * (mid ? 0.5 : 0.32), 440)
  b.items.forEach((it, i) => {
    const L = n === 1 ? 1.5 : 1 + (3 * i) / Math.max(2, n - 1)
    const k = seen(L)
    const order = small ? i : [0, 1, 2, 3, 4, 5, 6][i]
    const cx = small ? W * (n === 1 ? 0.5 : [0.48, 0.66, 0.36, 0.72, 0.3, 0.6, 0.42][order]) : clamp((order + 0.5) * cell, cw / 2 + 8, W - cw / 2 - 8)
    const w = cw * (small ? 1 - 0.05 * i : 1)
    const crownH = H * (small ? (n > 4 ? 0.39 : 0.46) : all ? 0.54 : 0.5)
    const top = H * (small ? 0.05 + 0.012 * i : 0.05 + (i % 2) * 0.05)
    const foot = H * (0.95 - 0.045 * L)
    const tagW = clamp((run(it.title, size) * 1.04 + 40) / k, 70, small ? W * (n > 1 && i ? 0.46 : 0.7) : Math.min(cell * 1.02, 300))
    const tagH = 44 / k
    // on a phone the name tags climb the trunks, so that every one can be reached
    const step = small ? Math.min(tagH + 4, (H * 0.9 - tagH - 8 - (top + crownH * 0.9)) / Math.max(1, n - 1)) : 0
    const ty = small ? Math.max(top + crownH * 0.9, (n > 3 ? H * 0.9 : foot) - tagH - 8 - i * step) : top + crownH + (foot - top - crownH) * 0.3
    const tx = clamp(small ? (i ? W * (i % 2 ? 0.8 : 0.17) : cx) : (order + 0.5) * cell, tagW / 2 + 4, W - tagW / 2 - 4)
    const trunk = Math.max(16, w * 0.075)
    const mid = top + crownH / 2
    const limbs = small ? [] : [-0.3, 0.28].map((s) => ({ d: snip([[cx - trunk * 0.4, foot - H * 0.16], [cx + w * s - 4, mid + crownH * 0.2], [cx + w * s + 5, mid + crownH * 0.2], [cx + trunk * 0.4, foot - H * 0.1]], rnd, 0.8) }))
    const art = [
      { d: snip([[cx - trunk / 2, mid], [cx + trunk / 2, mid], [cx + trunk * 0.62, foot - 14], [cx + trunk * 1.3, foot + 8], [cx - trunk * 1.3, foot + 8], [cx - trunk * 0.62, foot - 14]], rnd, 1.1) },
      ...limbs,
      { d: crown(cx - w * 0.24, mid + crownH * 0.08, w * 0.27, crownH * 0.4, rnd, 11) },
      { d: crown(cx + w * 0.24, mid + crownH * 0.06, w * 0.27, crownH * 0.41, rnd, 11) },
      { d: crown(cx, mid - crownH * 0.04, w * 0.34, crownH * 0.47, rnd, 13) },
      // a few snips right through the crown, where the light comes in
      ...Array.from({ length: all || i === 0 ? 7 : 12 }, () => {
        const a = rnd() * Math.PI * 2
        const r = 0.72 + rnd() * 0.2
        const [x, y, s] = [cx + Math.cos(a) * w * 0.44 * r, mid + Math.sin(a) * crownH * 0.42 * r, 5 + rnd() * 5]
        return { d: snip([[x - s, y], [x, y - s * 0.5], [x + s, y], [x, y + s * 0.5]], rnd, 0.6), lit: true }
      }),
    ]
    const words = (it.words || []).slice(0, small ? 7 : 9)
    out.push(
      sheet(L, `tree${i}`, art, {
        front: true,
        item: { i, kind: 'tag', x: tx - tagW / 2, y: ty, w: tagW },
        leaves: words.length ? { x: cx - w * 0.47, y: top + crownH * 0.07, w: w * 0.94, h: crownH * 0.86, words, more: (it.words || []).length - words.length, always: all, size: small ? 16.5 : 17 } : null,
        reach: [cx - w / 2, cx + w / 2],
        move: true,
        stay: small, // the name tag is left standing when its tree moves aside
      })
    )
  })
  const count = small ? 7 : 16
  out.push(sheet(5, 'wood', [{ d: land(0, W, H, () => H * 0.72, rnd) }, ...Array.from({ length: count }, (_, i) => (i % 3 ? [{ d: pine(W * ((i + 0.5) / count), H * 0.74, H * (0.34 + rnd() * 0.3), H * 0.15, rnd) }] : poplar(W * ((i + 0.5) / count), H * 0.74, H * (0.4 + rnd() * 0.24), H * 0.12, rnd).map((d) => ({ d })))).flat()]))
  for (const L of [1, 2, 3, 4]) out.push(sheet(L - 0.15, `moss${L}`, [{ d: land(0, W, H, (x) => H * (0.945 - 0.045 * L + 0.012 * Math.sin((x / W) * 9 + L * 2)), rnd) }, { d: grass(0, W, H * (0.955 - 0.045 * L), 13, rnd, 15) }]))
  const fern = (x, s, d) => Array.from({ length: 6 }, (_, i) => ({ d: snip([[x, H], [x + d * s * (0.12 + i * 0.16) - 5, H - s * (1 - i * 0.13) * 0.6], [x + d * s * (0.2 + i * 0.2), H - s * (1 - i * 0.15)], [x + d * s * (0.16 + i * 0.17) + 5, H - s * (1 - i * 0.13) * 0.55]], rnd, 0.8) }))
  const s = small ? 74 : 118
  out.push(sheet(0, 'ferns', [{ d: land(0, W, H, (x) => H * (0.975 - 0.012 * Math.sin((x / W) * 12)), rnd) }, ...fern(0, s, 1), ...fern(W, s * 0.9, -1), { d: grass(0, W, H * 0.98, 22, rnd, 12) }]))
  return out
}

// ---- education: a school at the top of the steps --------------------------------

function school({ W, H, small, mid, box: b, rnd }) {
  const out = []
  const n = b.items.length
  const size = small ? 16.5 : 19
  const cx = W / 2
  const flights = Math.max(3, n) // blank steps finish the stair when there are few courses
  const wOf = (i) => W * (small ? 0.92 - 0.05 * i : mid ? 0.8 - 0.06 * i : 0.62 - 0.055 * i)
  let y = H * 0.985
  const steps = []
  for (let i = 0; i < flights; i++) {
    const it = b.items[i]
    const L = 0.4 + (3.3 * i) / (flights - 1)
    const k = seen(L)
    const w = wOf(i) / k
    const sub = it ? under(it) : ''
    const room = w * k - (small ? 24 : 60)
    const lines = it ? Math.min(2, Math.ceil(run(it.title, size) / room)) * size * 1.2 + (sub ? Math.min(2, Math.ceil(run(sub, size * 0.87) / room)) * size * 1.08 : 0) : 0
    const h = it ? Math.max(46, lines + 14) / k : H * (small ? 0.045 : 0.06)
    y -= h
    const tread = Math.max(7, H * 0.02)
    const x = cx - w / 2
    steps.push({ L, i, it, x, y, w, h, tread, sub })
    y -= tread * 0.55
  }
  for (const s of steps) {
    const nib = 7
    const art = [
      { d: snip([[s.x - nib, s.y + 60 + s.h], [s.x - nib, s.y], [s.x + s.w + nib, s.y], [s.x + s.w + nib, s.y + s.h + 60]], rnd, 0.9), c: s.it ? '#e6cfa6' : ['#c7a271', '#b58d5c'][s.i % 2] },
      { d: snip([[s.x - nib, s.y + 1], [s.x + 6, s.y - s.tread], [s.x + s.w - 6, s.y - s.tread], [s.x + s.w + nib, s.y + 1]], rnd, 0.7), c: s.it ? '#fbf3e0' : '#ecd6ab' },
    ]
    out.push(sheet(s.L, `step${s.i}`, art, s.it ? { front: true, item: { i: s.i, kind: 'step', x: s.x, y: s.y, w: s.w, h: s.h, by: s.sub, size }, reach: [s.x, s.x + s.w] } : { front: true }))
  }

  // the school on its rise
  const top = steps.at(-1).y - steps.at(-1).tread
  const u = clamp((top - H * 0.04) / 210, 0.45, 1.25) * Math.min(1, W / 330)
  const rise = (x) => top + 4 + (H * 0.16) * smooth((Math.abs(x - cx) - W * 0.2) / (W * 0.42))
  const base = top + 10
  const wing = 118 * u
  const roof = snip(
    [[cx - wing, base], [cx - wing, base - 62 * u], [cx - wing - 9 * u, base - 60 * u], [cx - wing + 24 * u, base - 96 * u], [cx - 25 * u, base - 96 * u], [cx - 25 * u, base - 142 * u], [cx - 31 * u, base - 142 * u], [cx, base - 184 * u], [cx + 31 * u, base - 142 * u], [cx + 25 * u, base - 142 * u], [cx + 25 * u, base - 96 * u], [cx + wing - 24 * u, base - 96 * u], [cx + wing + 9 * u, base - 60 * u], [cx + wing, base - 62 * u], [cx + wing, base]],
    rnd, 0.7, 44
  )
  const panes = [-98, -72, -46, 28, 54, 80].map((x) => ({ d: snip(box(cx + x * u, base - 50 * u, 17 * u, 29 * u), rnd, 0.4), lit: true }))
  const bell = [
    { d: snip([[cx - 12 * u, base - 106 * u], [cx - 12 * u, base - 126 * u], [cx, base - 137 * u], [cx + 12 * u, base - 126 * u], [cx + 12 * u, base - 106 * u]], rnd, 0.4), lit: true },
    { d: snip([[cx - 7 * u, base - 110 * u], [cx - 4 * u, base - 123 * u], [cx + 4 * u, base - 123 * u], [cx + 7 * u, base - 110 * u]], rnd, 0.3) },
  ]
  const door = { d: snip([[cx - 11 * u, base], [cx - 11 * u, base - 32 * u], [cx, base - 41 * u], [cx + 11 * u, base - 32 * u], [cx + 11 * u, base]], rnd, 0.4), lit: true }
  out.push(sheet(4.2, 'school', [{ d: land(0, W, H, rise, rnd, 24) }, { d: roof }, { halo: [cx, base - 40 * u, 150 * u] }, ...panes, ...bell, door, ...[-1, 1].flatMap((s) => bushy(cx + s * (wing + 52 * u), rise(cx + s * (wing + 52 * u)) + 6, 92 * u, 60 * u, rnd).map((d) => ({ d })))]))
  out.push(sheet(5.2, 'ridge', [{ d: land(0, W, H, (x) => H * (0.5 - 0.1 * Math.sin((x / W) * 7.5 + 0.4)), rnd, 24) }]))
  // slopes on both sides of the stair, a pair to a sheet
  for (const [j, L] of [1.2, 2.4, 3.4].entries()) {
    const s = steps[Math.min(flights - 1, Math.round((j + 0.6) * (flights / 3)))]
    const up = (x) => s.y + 6 + (small ? 6 : H * 0.05) * Math.sin((x / W) * 11 + j * 2) + H * 0.05
    const t = Math.min(H, W * 0.52)
    const kids = small ? [] : [0.06 + j * 0.05, 0.15 + j * 0.035, 0.87 - j * 0.04, 0.95 - j * 0.03].flatMap((f, q) => (q % 2 ? [pine(W * f, up(W * f) + 6, t * (0.34 - j * 0.05), t * 0.16, rnd)] : bushy(W * f, up(W * f) + 6, t * (0.3 - j * 0.04), t * 0.2, rnd)).map((d) => ({ d })))
    // each bank stops at the stair, so that no step behind it is covered
    const next = steps.find((q) => q.L > L) || steps.at(-1)
    const half = ((next.w / 2 + 4) * seen(next.L)) / seen(L)
    out.push(sheet(L, `slope${j}`, [{ d: land(0, cx - half, H, up, rnd, 9) }, { d: land(cx + half, W, H, up, rnd, 9) }, ...kids]))
  }
  out.push(clouds(W, H, rnd, small ? [[0.24, 0.2, 0.9], [0.82, 0.13, 0.7]] : [[0.27, 0.32, 1], [0.76, 0.26, 0.8]]))
  out.push(sheet(0, 'grass', [{ d: grass(0, W * (small ? 0.07 : 0.18), H * 0.99, small ? 30 : 40, rnd, 10) }, { d: grass(W * (small ? 0.93 : 0.82), W, H * 0.99, small ? 34 : 44, rnd, 10) }]))
  return out
}

// ---- contact: boats at their moorings --------------------------------------------

function harbour({ W, H, small: phone, mid, box: b, rnd }) {
  const out = []
  const small = phone || mid // the boats lie two abreast
  const boats = b.items.slice(0, small ? 5 : 6)
  const n = boats.length
  const size = phone ? 16.5 : mid ? 20 : 18
  const waves = (y, amp, len) => {
    const pts = []
    for (let x = 0; x <= W; x += len) pts.push([x, y + amp], [x + len * 0.35, y - amp * 0.5], [x + len * 0.62, y - amp])
    return snip([...pts.filter(([x]) => x <= W), [W, y + amp], [W, H], [0, H]], rnd, 0.5, 400)
  }
  const sea = (L) => H * (0.93 - 0.07 * L)
  boats.forEach((it, i) => {
    const L = n === 1 ? 1.2 : small ? 0.5 + (3 * i) / (n - 1) : [0.6, 2.2, 1.2, 3, 1.8, 2.6][i]
    const k = seen(L)
    const u = (phone ? 0.95 : clamp(H / 380, 0.9, 1.6)) * (1.06 - 0.07 * L)
    const x = small ? (n === 1 ? W * 0.3 : W * (i % 2 ? 0.49 : 0.12)) : (W * (i + (n < 3 ? 0.36 : 0.24))) / n
    const y = sea(L) + 4
    const wide = small ? W * (n === 1 ? 0.68 : (i % 2 ? 0.5 : 0.66) * (mid ? 0.86 : 1)) : Math.min((W / n) * 0.88, 290)
    const w = clamp((Math.max(run(it.title, size * 0.85), run(it.text, size)) * 1.05 + size * (phone ? 2.4 : 2.9)) / k, 120, wide)
    // on a phone the pennants take turns up the masts
    const mast = small ? H * 0.32 : H * (0.42 - 0.02 * L) + (i % 2) * 14
    const flag = small && n > 1 ? H * 0.06 + (n - 1 - i) * ((H * 0.6) / n) : y - mast - 26 * u
    const hull = [[x - 46 * u, y - 27 * u], [x + 64 * u, y - 31 * u], [x + 52 * u, y - 10 * u], [x + 40 * u, y + 9], [x - 34 * u, y + 9], [x - 42 * u, y - 8 * u]]
    const art = [
      { d: snip([[x - 3 * u, y - 18 * u], [x - 1.6 * u, flag - 9], [x + 1.6 * u, flag - 9], [x + 3 * u, y - 18 * u]], rnd, 0.4) },
      { d: snip(hull, rnd, 0.8), hull: true },
      { d: snip([[x - 30 * u, y - 24 * u], [x - 28 * u, y - 42 * u], [x - 8 * u, y - 42 * u], [x - 6 * u, y - 24 * u]], rnd, 0.5) },
      { d: snip(box(x - 24 * u, y - 37 * u, 10 * u, 8 * u), rnd, 0.3), lit: true },
      { d: snip([[x + 4 * u, y - 34 * u], [x + 54 * u, y - 40 * u], [x + 55 * u, y - 35 * u], [x + 4 * u, y - 26 * u]], rnd, 0.5) },
      { line: sag([x, flag], [x + 61 * u, y - 28 * u], 2) },
      { line: sag([x, flag], [x - 45 * u, y - 25 * u], 2) },
      { d: snip([[x - 47 * u, y - 25 * u], [x + 63 * u, y - 28 * u], [x + 62 * u, y - 24 * u], [x - 45 * u, y - 21 * u]], rnd, 0.4), pale: true },
    ]
    out.push(sheet(L, `boat${i}`, art, { front: true, item: { i, kind: 'pennant', x: x + 1, y: flag, w, by: it.text, size }, reach: [x, x + w], link: true, move: true }))
  })
  for (const L of [5, 4, 3, 2, 1]) out.push(sheet(L - 0.1 - 0.35, `sea${L}`, [{ d: waves(sea(L), 5.5 - L * 0.7, (small ? 34 : 46) - L * 4) }]))
  // a headland with a light on it, and the far shore
  const hx = small ? W * 0.84 : W * 0.86
  const head = (x) => H * (0.56 - 0.19 * smooth((x - W * 0.6) / (W * 0.24)) + 0.02 * Math.sin((x / W) * 9))
  const u = H / 460
  const y = head(hx) + 4
  out.push(
    sheet(5, 'headland', [
      { d: land(0, W, H, head, rnd, 26) },
      { halo: [hx, y - 66 * u, 58 * u] },
      { d: snip([[hx - 10 * u, y], [hx - 6.5 * u, y - 56 * u], [hx + 6.5 * u, y - 56 * u], [hx + 10 * u, y]], rnd, 0.4) },
      { d: snip(box(hx - 5.5 * u, y - 70 * u, 11 * u, 13 * u), rnd, 0.3), lit: true },
      { d: snip([[hx - 9 * u, y - 70 * u], [hx, y - 81 * u], [hx + 9 * u, y - 70 * u]], rnd, 0.3) },
      { d: row(W * 0.02, W * 0.4, H * 0.6, H * 0.12, 34, rnd).d },
    ])
  )
  out.push(clouds(W, H, rnd, small ? [[0.3, 0.12, 0.7]] : [[0.3, 0.24, 0.9], [0.6, 0.16, 0.6]]))
  // the quay in front
  const piles = (small ? [0.03, 0.97] : [0.025, 0.095, 0.915, 0.98]).map((f, i) => ({ d: snip([[W * f - 11, H], [W * f - 9, H * (0.76 + (i % 2) * 0.05)], [W * f + 9, H * (0.76 + (i % 2) * 0.05)], [W * f + 11, H]], rnd, 0.8) }))
  out.push(sheet(0, 'quay', [{ d: waves(H * 0.965, 6, small ? 38 : 54) }, ...piles, ...(small ? [] : [{ line: sag([W * 0.025, H * 0.79], [W * 0.095, H * 0.84], 16), thick: true }, { line: sag([W * 0.915, H * 0.79], [W * 0.98, H * 0.84], 16), thick: true }])]))
  return out
}

const SCENES = { about: hillside, experience: street, projects: lanterns, skills: trees, education: school, contact: harbour }

export function makeScene(b, W, H, turn) {
  const rnd = dice(b.id.length * 7919 + b.id.charCodeAt(0) * 31)
  const small = W < 520
  const sheets = SCENES[b.id]({ W, H, small, mid: !small && W < H * 1.3, box: b, rnd })
  if (!turn) return sheets
  // for scripts read from the right the whole scene is turned over; only the lettering is not
  const over = (o) => o && { ...o, x: W - o.x - o.w }
  return sheets.map((p) => ({ ...p, turned: true, item: over(p.item), words: over(p.words), leaves: over(p.leaves), side: p.side && -p.side, reach: p.reach && [W - p.reach[1], W - p.reach[0]] }))
}

// How far each sheet has to move aside, like a stage flat, for the chosen one to be read.
export function partFor(sheets, chosen, W) {
  const goal = sheets.find((p) => p.item?.i === chosen)
  const out = {}
  if (!goal?.reach) return out
  const c = W / 2
  const at = (x, L) => c + (x - c) * seen(L)
  const [a, z] = goal.reach.map((x) => at(x, goal.L))
  for (const p of sheets) {
    if (p === goal || p.L >= goal.L || !(p.part || p.move)) continue
    const k = seen(p.L)
    if (p.part && p.item) {
      // a banner strung clear above or below the chosen one stays nearly where it is; another goes, all but its end
      const off = p.tall[1] < goal.tall[0] + 6 || p.tall[0] > goal.tall[1] - 6
      const [b1, b2] = p.reach.map((x) => at(x, p.L))
      const need = off ? 0 : p.side < 0 ? Math.min(b2 - (a - 10), b2 - 64) : Math.min(z + 10 - b1, W - 64 - b1)
      out[p.key] = (p.side * Math.max(W * 0.03, need)) / k
    } else if (p.part) {
      // a whole side of the street moves as one
      const edge = p.side < 0 ? a : z
      const flat = sheets.filter((q) => q.part && !q.item && q.L === p.L && q.side === p.side)
      const reach = flat.flatMap((q) => q.reach || []).map((x) => at(x, p.L))
      const inner = p.side < 0 ? Math.max(...reach, 0) : Math.min(...reach, W)
      const need = p.side < 0 ? inner - (edge - 14) : edge + 14 - inner
      const least = W * 0.05
      out[p.key] = (p.side * Math.max(least, need)) / k
    } else {
      const [b1, b2] = p.reach.map((x) => at(x, p.L))
      if (b2 < a + 4 || b1 > z - 4) continue
      const left = (b1 + b2) / 2 < (a + z) / 2 || ((b1 + b2) / 2 === (a + z) / 2 && goal.item.i % 2)
      out[p.key] = (left ? a - 8 - b2 : z + 8 - b1) / k
    }
  }
  return out
}
