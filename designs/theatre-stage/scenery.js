// Everything painted on canvas and wood: backcloths, flats, houses and the furniture of a bare stage.
// Each picture is drawn 100 units wide and `T` units tall; the caller scales the context.
import { arched, blob, box, cut, dark, light, mix, oval, poly } from './brush'

// the paint shop's pots, all mixed towards the scenery colour the owner chose
export function pots(scenery) {
  const tint = (c, t = 0.18) => mix(c, scenery, t)
  return {
    main: scenery,
    deep: dark(scenery, 0.5),
    pale: light(scenery, 0.5),
    sky: tint('#b9cdbd', 0.25),
    haze: tint('#ead9b0', 0.06),
    cream: tint('#ecdcb6', 0.04),
    sand: tint('#cfa86a', 0.08),
    rust: tint('#b0573a', 0.05),
    rose: tint('#c98876', 0.08),
    leaf: tint('#6f8c4e', 0.3),
    moss: tint('#40583a', 0.3),
    wood: tint('#76502f', 0.08),
    umber: '#3a2723',
    ink: '#241826',
    stone: tint('#a59c8c', 0.15),
    brass: '#c9973f',
    glow: '#ffdf8f',
  }
}

const sky = (b, p, T, low = 0.7) => {
  b.fill(box(0, 0, 100, T), p.sky, { to: p.haze, size: 13, angle: -6, a: 0.6 })
  for (const [x, y, w] of [[18, 0.1, 20], [66, 0.17, 26], [40, 0.28, 18]])
    for (let i = 0; i < 4; i++) b.stroke(x - w / 2 + b.jig(5), T * low * y * 1.2 + i * 2.6, x + w / 2 + b.jig(6), T * low * y * 1.2 + i * 2.6, 4, p.cream, { a: 0.6, bend: -3 })
}

const pane = (b, shape, p, lit) => {
  b.part(shape, lit ? p.glow : p.deep, { size: 3, jitter: 0.12, edge: 0.6 })
  const { x, y, r, b: bottom } = shape
  b.line([[(x + r) / 2, y], [(x + r) / 2, bottom]], p.cream, 0.8)
  b.line([[x, y + (bottom - y) * 0.45], [r, y + (bottom - y) * 0.45]], p.cream, 0.8)
}

const cypress = (b, p, x, base, h, w) => {
  b.part(blob([x, base - h], [x + w * 0.5, base - h * 0.5], [x + w * 0.42, base], [x - w * 0.42, base], [x - w * 0.5, base - h * 0.5]), p.moss, { angle: 82, size: 3.5, jitter: 0.25 })
  for (let i = 0; i < 5; i++) b.stroke(x - w * 0.2, base - h * (0.15 + i * 0.14), x - w * 0.05, base - h * (0.3 + i * 0.13), 2, p.leaf, { a: 0.8 })
}

const FLATS = {
  street(b, p, T) {
    const v = T * 0.44
    sky(b, p, T)
    b.part(poly([41, v - 24], [47, v - 38], [53, v - 24], [53, v + 6], [41, v + 6]), p.stone, { angle: 90, size: 4 })
    b.part(oval(47, v - 19, 2.6), p.cream, { size: 2 })
    b.fill(poly([44, v], [56, v], [100, T], [0, T]), p.sand, { angle: 4, size: 6, jitter: 0.2 })
    const row = (side, c, x0, x1, top0, top1, windows) => {
      const X = (x) => (side ? 100 - x : x)
      const at = (t, u) => {
        const top = top0 + (top1 - top0) * t
        const low = T * 0.93 + (v + 5 - T * 0.93) * ((x0 + (x1 - x0) * t) / 44)
        return [X(x0 + (x1 - x0) * t), top + (low - top) * u]
      }
      b.part(poly(at(0, 0), at(1, 0), at(1, 1), at(0, 1)), side ? dark(c, 0.22) : c, { angle: 90, size: 6 })
      b.part(poly(at(-0.04, -0.07), at(1.06, -0.09), at(1.04, 0.03), at(-0.04, 0.03)), p.umber, { size: 3 })
      for (let i = 0; i < windows; i++)
        for (const u of [0.12, 0.34, 0.58]) {
          const t = (i + 0.24) / windows
          const e = t + 0.5 / windows
          b.part(poly(at(t, u), at(e, u), at(e, u + 0.13), at(t, u + 0.13)), (i + u * 10) % 3 < 1 ? p.glow : p.deep, { size: 2.4, angle: 90 })
        }
    }
    row(0, p.main, 27, 42, T * 0.16, T * 0.3, 1)
    row(1, p.sand, 26, 42, T * 0.2, T * 0.32, 1)
    row(0, p.rust, 0, 28, T * 0.03, T * 0.12, 2)
    row(1, p.rose, 0, 27, T * 0.07, T * 0.16, 2)
  },
  interior(b, p, T) {
    b.fill(box(0, 0, 100, T * 0.72), p.rose, { angle: 90, size: 8 })
    for (let x = 5; x < 100; x += 10) b.stroke(x, 0, x, T * 0.72, 3.4, p.cream, { a: 0.42 })
    b.part(box(-2, -2, 104, 9), p.cream, { size: 4 })
    b.part(box(0, T * 0.62, 100, T * 0.12), p.main, { angle: 90, size: 6 })
    b.part(box(0, T * 0.605, 100, 3.6), p.cream, { size: 2 })
    b.fill(box(0, T * 0.74, 100, T * 0.26), p.wood, { angle: 2, size: 7, jitter: 0.26 })
    const w = box(30, T * 0.13, 40, T * 0.4)
    b.part(box(26, T * 0.105, 48, T * 0.45), p.cream, { size: 5 })
    b.part(w, p.sky, { to: p.haze, size: 6 })
    b.fill(blob([30, T * 0.44], [42, T * 0.36], [55, T * 0.42], [70, T * 0.37], [72, T * 0.54], [28, T * 0.54]), p.leaf, { size: 4 })
    b.line([[50, T * 0.13], [50, T * 0.53]], p.cream, 2.2)
    b.line([[30, T * 0.3], [70, T * 0.3]], p.cream, 1.8)
    for (const s of [0, 1]) {
      const X = (x) => (s ? 100 - x : x)
      b.part(blob([X(14), T * 0.07], [X(44), T * 0.05], [X(34), T * 0.24], [X(24), T * 0.42], [X(30), T * 0.6], [X(13), T * 0.6]), p.rust, { angle: s ? 80 : 100, size: 4.5, jitter: 0.26 })
      b.part(box(X(s ? 24 : 18) - (s ? 0 : 0), T * 0.4, 7, 3), p.brass, { size: 2 })
    }
    b.part(box(12, T * 0.055, 76, 4), p.brass, { size: 2 })
    b.part(oval(8, T * 0.3, 5.4, 7.5), p.brass, { size: 2 })
    b.fill(oval(8, T * 0.3, 3.5, 5.4), p.deep, { size: 2 })
  },
  garden(b, p, T) {
    sky(b, p, T)
    b.fill(blob([-10, T * 0.42], [25, T * 0.33], [60, T * 0.4], [110, T * 0.31], [110, T], [-10, T]), p.pale, { size: 7 })
    cypress(b, p, 14, T * 0.62, T * 0.5, 15)
    cypress(b, p, 87, T * 0.62, T * 0.56, 17)
    cypress(b, p, 30, T * 0.58, T * 0.32, 10)
    b.fill(poly([38, T * 0.55], [62, T * 0.55], [96, T], [4, T]), p.sand, { angle: 3, size: 6 })
    b.part(cut(`M0 ${T * 0.52}H24V${T * 0.34}A26 26 0 0 1 76 ${T * 0.34}V${T * 0.52}H100V${T * 0.74}H68V${T * 0.36}A18 18 0 0 0 32 ${T * 0.36}V${T * 0.74}H0Z`, 0, T * 0.34 - 26, 100, T * 0.4 + 26), p.leaf, { size: 4, angle: 30, jitter: 0.3 })
    b.dabs(50, T * 0.26, 28, 10, 16, 1.6, [p.rose, p.cream, p.rust])
    b.dabs(12, T * 0.62, 12, 8, 14, 1.5, [p.rose, p.cream])
    b.dabs(88, T * 0.62, 12, 8, 14, 1.5, [p.rust, p.cream])
    b.part(cut(`M42 ${T * 0.5}h16l-2 7q-6 5 -12 0Z`, 42, T * 0.5, 16, 11), p.stone, { size: 2.4 })
    b.part(poly([47, T * 0.5 + 9], [53, T * 0.5 + 9], [57, T * 0.62], [43, T * 0.62]), p.stone, { size: 2.4, angle: 90 })
    b.dabs(50, T * 0.47, 7, 4, 16, 1.5, [p.rose, p.rust, p.leaf])
  },
  harbour(b, p, T) {
    sky(b, p, T)
    b.part(oval(70, T * 0.2, 7), p.cream, { size: 3, edge: 0.2 })
    b.fill(blob([-10, T * 0.38], [20, T * 0.3], [48, T * 0.375], [80, T * 0.36], [112, T * 0.3], [110, T * 0.46], [-10, T * 0.46]), p.pale, { size: 5 })
    b.fill(box(0, T * 0.41, 100, T * 0.6), p.main, { size: 6, jitter: 0.28 })
    for (let i = 0; i < 26; i++) {
      const x = b.rand() * 100
      const y = T * (0.43 + b.rand() * 0.35)
      b.stroke(x, y, x + 9 + b.rand() * 9, y, 1.5, p.cream, { a: 0.5, bend: 1 })
    }
    const boat = (x, y, k, sail, hull) => {
      b.line([[x, y], [x, y - 50 * k]], p.umber, 1.8 * k)
      b.part(blob([x + 1, y - 48 * k], [x + 24 * k, y - 12 * k], [x + 20 * k, y - 6 * k], [x + 1, y - 6 * k]), sail, { angle: 78, size: 4 * k + 1 })
      b.part(poly([x - 2, y - 42 * k], [x - 2, y - 7 * k], [x - 17 * k, y - 7 * k]), light(sail, 0.3), { angle: 78, size: 3 })
      b.part(cut(`M${x - 22 * k} ${y - 4 * k}H${x + 25 * k}L${x + 17 * k} ${y + 7 * k}H${x - 14 * k}Z`, x - 22 * k, y - 4 * k, 47 * k, 11 * k), hull, { size: 3 })
    }
    boat(25, T * 0.45, 0.55, p.cream, p.umber)
    boat(58, T * 0.56, 1.15, p.rust, p.deep)
    b.part(poly([0, T * 0.7], [100, T * 0.75], [100, T], [0, T]), p.stone, { size: 7, angle: 3, jitter: 0.25 })
    b.part(box(9, T * 0.62, 8, T * 0.13), p.umber, { angle: 90, size: 3 })
    b.curve(`M13 ${T * 0.66}Q30 ${T * 0.78} 52 ${T * 0.62}`, p.sand, 1.4)
  },
  hills(b, p, T) {
    sky(b, p, T)
    b.part(oval(28, T * 0.16, 8), p.glow, { size: 3, edge: 0.2 })
    b.fill(blob([-10, T * 0.36], [22, T * 0.24], [50, T * 0.34], [84, T * 0.22], [114, T * 0.34], [110, T], [-10, T]), p.pale, { size: 6, angle: -12 })
    b.fill(blob([-14, T * 0.44], [30, T * 0.46], [70, T * 0.34], [114, T * 0.4], [110, T], [-10, T]), p.leaf, { size: 6, angle: -14 })
    // a windmill
    const [mx, my] = [70, T * 0.27]
    b.part(poly([mx - 7, my], [mx + 7, my], [mx + 10, my + 34], [mx - 10, my + 34]), p.cream, { angle: 88, size: 4 })
    b.part(blob([mx - 9, my + 1], [mx - 4, my - 11], [mx + 4, my - 11], [mx + 9, my + 1]), p.rust, { size: 3 })
    for (let i = 0; i < 4; i++) {
      const t = 0.5 + (i * Math.PI) / 2
      const [c, s] = [Math.cos(t), Math.sin(t)]
      const q = (l, o) => [mx + c * l - s * o, my + s * l + c * o]
      b.line([[mx, my], q(27, 0)], p.umber, 1.4)
      b.part(poly(q(7, 0), q(27, 0), q(27, 6), q(7, 5)), p.cream, { size: 2.4, edge: 0.5 })
    }
    b.fill(blob([-14, T * 0.6], [34, T * 0.5], [76, T * 0.6], [114, T * 0.54], [110, T], [-10, T]), p.moss, { size: 7, angle: 10, jitter: 0.26 })
    b.fill(cut(`M60 ${T}Q18 ${T * 0.76} 46 ${T * 0.66}T44 ${T * 0.47}L48 ${T * 0.47}Q66 ${T * 0.58} 56 ${T * 0.67}T92 ${T}Z`, 18, T * 0.47, 74, T * 0.53), p.sand, { size: 4, angle: 90 })
    cypress(b, p, 14, T * 0.6, T * 0.2, 9)
    cypress(b, p, 25, T * 0.62, T * 0.15, 8)
  },
}
const KINDS = Object.keys(FLATS)

// One flat: the painting on its cloth, a bare margin of canvas and the timber at its edge.
export function flat(b, T, p, i) {
  const { ctx } = b
  const face = box(1.5, 1.5, 97, T - 3)
  ctx.fillStyle = p.umber
  ctx.fillRect(0, 0, 100, T)
  b.fill(face, p.cream, { angle: 90, size: 5, jitter: 0.1 })
  ctx.save()
  ctx.translate(4, 4)
  ctx.scale(0.92, 0.92)
  const inner = (T - 8) / 0.92
  ctx.beginPath()
  ctx.rect(0, 0, 100, inner)
  ctx.clip()
  FLATS[KINDS[i % KINDS.length]](b, p, inner)
  ctx.restore()
  // paint that ran past the edge
  for (let k = 0; k < 7; k++) {
    const y = b.rand() * T
    b.stroke(b.rand() < 0.5 ? 2 : 93, y, b.rand() < 0.5 ? 6 : 98, y + 2, 3, p.main, { a: 0.35 })
  }
  b.weave(face)
  for (const y of [T * 0.02, T * 0.5, T * 0.98]) for (const x of [2.6, 97.4]) b.part(oval(x, y, 0.8), p.brass, { size: 1 })
}

// One house of the painted street. Its shape and colours follow from its number.
export function house(b, T, p, i) {
  const wall = [p.rust, p.cream, p.main, p.sand, p.rose, p.pale, p.stone][i % 7]
  const trim = luminanceGuess(i) ? p.cream : p.umber
  const roofs = ['gable', 'flat', 'step', 'hip', 'round']
  const kind = roofs[(i * 2 + (i > 6 ? 1 : 0)) % 5]
  const e = 26 // eaves
  if (kind === 'gable') b.part(poly([-2, e], [50, 2], [102, e]), p.umber, { angle: 24, size: 5 })
  if (kind === 'hip') b.part(poly([-2, e], [18, 6], [82, 6], [102, e]), p.deep, { angle: 4, size: 5 })
  if (kind === 'step') b.part(poly([2, e], [2, 19], [22, 19], [22, 11], [38, 11], [38, 3], [62, 3], [62, 11], [78, 11], [78, 19], [98, 19], [98, e]), wall, { angle: 90, size: 5 })
  if (kind === 'round') b.part(cut(`M4 ${e}Q10 ${e - 8} 26 ${e - 9}A25 20 0 0 1 74 ${e - 9}Q90 ${e - 8} 96 ${e}Z`, 4, 0, 92, e), wall, { angle: 90, size: 5 })
  if (kind === 'flat') b.part(box(-1, e - 9, 102, 10), trim, { size: 4 })
  if (kind !== 'flat' && i % 2) b.part(box(70, 0, 11, 17), p.rust, { angle: 90, size: 3 })
  b.part(box(2, e, 96, T - e), wall, { angle: 90, size: 7 })
  b.part(box(0, e - 1, 100, 4), trim, { size: 2.5 })
  const rows = 2
  const n = 2 + (i % 2)
  const top = e + 10
  const each = (T * 0.52 - top) / rows
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < n; c++) {
      const w = n === 3 ? 17 : 22
      const x = 8 + ((c + 0.5) * 84) / n - w / 2
      const y = top + r * each
      const h = each * 0.72
      pane(b, i % 3 === 1 ? arched(x, y, w, h) : box(x, y, w, h), p, (i + r * 2 + c) % 3 === 0)
      if (n === 2) for (const s of [x - 7, x + w + 1]) b.part(box(s, y, 6, h), trim === p.cream ? p.deep : p.main, { size: 2 })
      b.part(box(x - 2, y + h, w + 4, 2.6), trim, { size: 2 })
    }
  b.part(arched(30, T * 0.6, 40, T * 0.4), p.deep, { angle: 90, size: 5 })
  b.weave(box(0, 0, 100, T))
}
const luminanceGuess = (i) => [0, 2, 4, 6].includes(i % 7)

// ---- backcloths, in stage pixels: W wide, H to the foot of the cloth

export function cloth(b, W, H, p, place) {
  const all = box(0, 0, W, H)
  const u = H / 100
  if (place === 'bare') {
    // the back wall of the building, which is all a bare stage has
    b.fill(all, '#6d4a40', { size: 9 * u, jitter: 0.2 })
    const h = 4.6 * u
    for (let y = 0, r = 0; y < H; y += h, r++)
      for (let x = (r % 2) * -6 * u; x < W; x += 12 * u) {
        const c = mix('#7c4f42', '#4c3533', b.rand())
        b.ctx.fillStyle = c
        b.ctx.globalAlpha = 0.75
        b.ctx.fillRect(x + 0.5 * u, y + 0.5 * u, 11 * u, h - u)
        b.ctx.globalAlpha = 1
      }
    for (let i = 0; i < 14; i++) b.stroke(b.rand() * W, 0, b.rand() * W, H, 5 * u, '#4c3533', { a: 0.1 })
    b.part(box(W * 0.56, H * 0.36, 26 * u, H * 0.64), '#33474a', { angle: 90, size: 5 * u })
    b.line([[W * 0.56 + 13 * u, H * 0.36], [W * 0.56 + 13 * u, H]], p.ink, 0.8 * u)
    for (const x of [0.2, 0.225, 0.25, 0.9, 0.925]) b.line([[W * x, 0], [W * x, H * 0.78]], '#b99a6a', 1.1 * u, 0.7)
    b.part(box(W * 0.17, H * 0.76, W * 0.11, 3 * u), p.wood, { size: 2 * u })
    return
  }
  if (place === 'table') {
    // a painted room: panels, a swagged drape and a cornice
    b.fill(all, p.main, { angle: 90, size: 9 * u, to: dark(p.main, 0.25) })
    const n = Math.max(3, Math.round(W / (52 * u)))
    for (let i = 0; i < n; i++) {
      const w = W / n
      const x = i * w
      const panel = i % 2 ? box(x + w * 0.16, H * 0.16, w * 0.68, H * 0.64) : arched(x + w * 0.16, H * 0.14, w * 0.68, H * 0.66)
      b.part(panel, i % 2 ? p.pale : p.haze, { angle: 88, size: 6 * u })
      b.edge(panel, p.brass, 1.4 * u, 0.9)
      if (!(i % 2)) {
        b.ctx.save()
        b.ctx.clip(panel.path)
        b.fill(blob([x, H * 0.55], [x + w * 0.4, H * 0.42], [x + w * 0.8, H * 0.52], [x + w * 1.1, H * 0.46], [x + w, H], [x, H]), p.leaf, { size: 5 * u })
        b.fill(blob([x, H * 0.68], [x + w * 0.6, H * 0.6], [x + w * 1.1, H * 0.7], [x + w, H], [x, H]), p.moss, { size: 5 * u })
        b.ctx.restore()
      }
      b.part(box(x - 2.4 * u, H * 0.05, 4.8 * u, H), p.cream, { angle: 90, size: 3 * u })
    }
    b.part(box(0, 0, W, H * 0.07), p.cream, { size: 4 * u })
    b.part(box(0, H * 0.86, W, H * 0.14), p.cream, { size: 5 * u })
    b.weave(all, 1.1 * u, 0.05)
    return
  }
  // open air, for flats, a street or a full set
  const dusk = place === 'street'
  b.fill(all, dusk ? p.pale : p.sky, { to: dusk ? p.rose : p.haze, size: 13 * u, angle: -3, a: 0.6 })
  for (let i = 0; i < W / (60 * u); i++) {
    const x = b.rand() * W
    const y = H * (0.12 + b.rand() * 0.3)
    for (let k = 0; k < 6; k++) b.stroke(x + b.jig(12 * u), y + k * 3 * u, x + (34 + b.rand() * 20) * u, y + k * 3 * u, 5 * u, p.cream, { a: 0.5, bend: -4 * u })
  }
  const ridge = (y, amp, c, size) => {
    const pts = []
    const k = Math.max(4, Math.round(W / (45 * u)))
    for (let i = -1; i <= k + 1; i++) pts.push([(i * W) / k, H * y + b.jig(amp * u)])
    b.fill(blob(...pts, [W * 1.1, H * 1.1], [-W * 0.1, H * 1.1]), c, { size: size * u, angle: -4 })
  }
  ridge(0.62, 9, mix(p.pale, p.sky, 0.4), 7)
  if (place === 'set') {
    b.fill(box(0, H * 0.7, W, H * 0.3), p.main, { size: 6 * u, jitter: 0.26 })
    for (let i = 0; i < 40; i++) {
      const x = b.rand() * W
      const y = H * (0.72 + b.rand() * 0.26)
      b.stroke(x, y, x + 16 * u, y, 1.6 * u, p.cream, { a: 0.5 })
    }
  } else {
    // the roofs of the rest of the town
    for (let x = -4 * u; x < W; ) {
      const w = (9 + b.rand() * 9) * u
      const h = (16 + b.rand() * 16) * u
      const c = mix([p.main, p.stone, p.rose, p.deep][Math.floor(b.rand() * 4)], p.pale, 0.42)
      b.part(b.rand() < 0.6 ? poly([x, H], [x, H - h], [x + w / 2, H - h - 7 * u], [x + w, H - h], [x + w, H]) : box(x, H - h, w, h), c, { angle: 90, size: 4 * u, edge: 0.5 * u })
      x += w * 0.94
    }
  }
  b.weave(all, 1.1 * u, 0.05)
}

// The stage floor: boards running away from the audience.
export function floor(b, W, H) {
  const all = box(0, 0, W, H)
  b.fill(all, '#8a6238', { size: H / 9, to: '#a97a48', jitter: 0.1 })
  const n = Math.max(12, Math.round(W / 42))
  for (let i = -n; i <= n * 2; i++) {
    const at = (t) => W / 2 + ((i / n) * W - W / 2) * (0.72 + t * 0.5)
    const c = mix('#7d5630', '#b98a55', b.rand())
    const w = (W / n) * 1.1
    b.ctx.globalAlpha = 0.5
    b.ctx.fillStyle = c
    b.ctx.fill(poly([at(0), 0], [at(0) + w * 0.72, 0], [at(1) + w * 1.22, H], [at(1), H]).path)
    b.ctx.globalAlpha = 1
    b.line([[at(0), 0], [at(1), H]], '#3a2418', 1.3, 0.7)
  }
  for (let i = 0; i < 30; i++) {
    const x = b.rand() * W
    const y = b.rand() * H
    b.stroke(x, y, x + 60, y + b.jig(3), 5, '#5b3d22', { a: 0.12 })
  }
}

// ---- a street that fills the stage, for a single job. W by H in stage pixels.
export function fullSet(b, W, H, p) {
  const { ctx } = b
  const u = H / 100
  const put = (x, y, w, h, i, flip) => {
    ctx.save()
    ctx.translate(flip ? x + w : x, y)
    ctx.scale((flip ? -1 : 1) * (w / 100), w / 100)
    const s = b.scale
    b.scale = s * (w / 100)
    house(b, h / (w / 100), p, i)
    b.scale = s
    ctx.restore()
  }
  // boats beyond the quay
  const boat = (x, y, k, sail) => {
    b.line([[x, y], [x, y - 40 * k * u]], p.umber, 1.4 * k * u)
    b.part(blob([x + u, y - 39 * k * u], [x + 20 * k * u, y - 9 * k * u], [x + 16 * k * u, y - 5 * k * u], [x + u, y - 5 * k * u]), sail, { angle: 78, size: 4 * k * u })
    b.part(poly([x - 18 * k * u, y - 3 * k * u], [x + 21 * k * u, y - 3 * k * u], [x + 14 * k * u, y + 6 * k * u], [x - 12 * k * u, y + 6 * k * u]), p.umber, { size: 3 * k * u })
  }
  boat(W * 0.39, H * 0.72, 0.8, p.cream)
  boat(W * 0.62, H * 0.75, 1.1, p.rust)
  b.part(box(0, H * 0.77, W, H * 0.045), p.stone, { size: 3 * u })
  const w = Math.min(W * 0.2, H * 0.42)
  put(W * 0.5 - w * 1.95, H * 0.27, w * 0.8, H * 0.58, 1)
  put(W * 0.5 + w * 1.15, H * 0.31, w * 0.8, H * 0.54, 5, true)
  put(W * 0.5 - w * 2.75, H * 0.14, w * 1.05, H * 0.76, 2)
  put(W * 0.5 + w * 1.72, H * 0.11, w * 1.05, H * 0.79, 0, true)
  if (W > w * 5.6) {
    put(-w * 0.1, H * 0.04, w * 1.12, H * 0.92, 4)
    put(W - w * 1.02, H * 0.06, w * 1.12, H * 0.9, 3, true)
  }
}

// ---- what stands about on a bare stage

const legs = (b, pts, c, w) => pts.forEach(([a, z]) => (b.line([a, z], dark(c, 0.6), w + 1.4, 1), b.line([a, z], c, w, 1)))

export const STANDING = {
  // a bentwood chair, three-quarter view
  chair(b, T, p) {
    const c = '#a8642f'
    const s = T - 50
    legs(b, [[[30, s], [24, T - 6]], [[74, s - 5], [80, T - 14]]], dark(c, 0.25), 4)
    b.curve(`M27 ${s}C18 ${T * 0.5} 16 ${T * 0.06} 44 4C74 ${T * 0.02} 78 ${T * 0.4} 73 ${s - 6}`, dark(c, 0.6), 7, 1)
    b.curve(`M27 ${s}C18 ${T * 0.5} 16 ${T * 0.06} 44 4C74 ${T * 0.02} 78 ${T * 0.4} 73 ${s - 6}`, c, 4.6, 1)
    b.curve(`M35 ${s - 3}C30 ${T * 0.5} 28 ${T * 0.2} 45 ${T * 0.14}C66 ${T * 0.12} 69 ${T * 0.4} 64 ${s - 6}`, dark(c, 0.55), 5, 1)
    b.curve(`M35 ${s - 3}C30 ${T * 0.5} 28 ${T * 0.2} 45 ${T * 0.14}C66 ${T * 0.12} 69 ${T * 0.4} 64 ${s - 6}`, light(c, 0.1), 3, 1)
    b.part(oval(52, s + 1, 30, 10), dark(c, 0.3), { size: 4 })
    b.part(oval(52, s - 2, 30, 10), light(c, 0.15), { size: 4, angle: 4 })
    b.edge(oval(52, s - 2, 22, 6.6), dark(c, 0.5), 1)
    legs(b, [[[36, s + 8], [30, T - 2]], [[70, s + 6], [76, T - 4]]], c, 4.6)
    b.curve(`M31 ${T - 22}Q54 ${T - 14} 76 ${T - 24}`, dark(c, 0.2), 2.6, 1)
  },
  // the light left burning on an empty stage
  lamp(b, T, p) {
    const g = b.ctx.createRadialGradient(50, 24, 2, 50, 24, 46)
    g.addColorStop(0, 'rgba(255,236,170,.9)')
    g.addColorStop(0.3, 'rgba(255,216,130,.3)')
    g.addColorStop(1, 'rgba(255,216,130,0)')
    b.ctx.fillStyle = g
    b.ctx.fillRect(0, 0, 100, 74)
    legs(b, [[[50, 40], [50, T - 10]]], '#8d8579', 3)
    b.part(blob([18, T - 2], [30, T - 13], [70, T - 13], [82, T - 2]), '#5c564f', { size: 3 })
    b.part(oval(50, 24, 9, 11), '#fff0b8', { size: 4, edge: 0.6 })
    b.part(box(45, 33, 10, 9), p.brass, { size: 2 })
    for (const s of [-1, 0, 1]) b.curve(`M${50 + s * 7} 40Q${50 + s * 26} 24 50 6`, '#6b655c', 1.3, 0.9)
    b.curve(`M56 ${T - 5}Q80 ${T - 1} 99 ${T - 7}`, p.ink, 1.8, 0.9)
  },
  ladder(b, T, p) {
    const c = '#c39a5c'
    legs(b, [[[60, 6], [94, T - 9]], [[52, 6], [70, T - 13]]], dark(c, 0.35), 3.4)
    legs(b, [[[40, 4], [8, T - 2]], [[60, 4], [54, T - 2]]], c, 5)
    for (let i = 1; i < 8; i++) {
      const t = i / 8
      const y = 4 + (T - 6) * t
      legs(b, [[[40 - 32 * t, y], [60 - 6 * t, y]]], light(c, 0.12), 3.6)
    }
    b.part(box(36, 0, 30, 6), c, { size: 3 })
    b.part(poly([66, 6], [84, 6], [81, 22], [69, 22]), p.main, { size: 3, angle: 90 })
    b.curve('M67 7Q75 -5 83 7', p.stone, 1.2)
    b.stroke(70, 8, 71, 19, 3, p.cream, { a: 0.9 })
  },
  coats(b, T, p) {
    const c = '#6b4328'
    legs(b, [[[50, 5], [50, T - 10]], [[50, T - 16], [28, T - 2]], [[50, T - 16], [72, T - 2]]], c, 4)
    b.curve('M50 16Q30 18 28 6M50 16Q70 18 72 6M50 24Q36 26 33 17M50 24Q64 26 67 17', c, 3, 1)
    b.part(blob([31, 18], [46, 24], [56, T * 0.4], [54, T * 0.74], [16, T * 0.76], [18, T * 0.42]), p.main, { angle: 86, size: 5, jitter: 0.28 })
    b.line([[34, 26], [37, T * 0.72]], p.deep, 1.4)
    b.curve(`M66 20Q80 ${T * 0.3} 72 ${T * 0.54}L64 ${T * 0.54}Q70 ${T * 0.3} 62 21Z`, dark(p.rust, 0.4), 1.4)
    b.part(blob([66, 18], [80, T * 0.3], [74, T * 0.56], [63, T * 0.55], [69, T * 0.3], [61, 20]), p.rust, { angle: 84, size: 3 })
    b.part(oval(72, 9, 16, 4), p.umber, { size: 2.5 })
    b.part(blob([62, 8], [64, -3], [80, -3], [82, 8]), p.umber, { size: 3 })
  },
  // a flat nobody has painted yet, with the pots beside it
  blank(b, T, p) {
    b.part(poly([14, 4], [90, 0], [92, T - 8], [14, T - 5]), p.wood, { angle: 90, size: 4 })
    const face = poly([18, 8], [86, 4], [88, T - 12], [18, T - 9])
    b.part(face, p.cream, { angle: 88, size: 8, jitter: 0.08 })
    b.weave(face, 1.4, 0.12)
    b.curve(`M26 ${T * 0.56}Q44 ${T * 0.4} 58 ${T * 0.5}T82 ${T * 0.42}`, p.stone, 1, 0.8)
    b.curve(`M30 ${T * 0.3}h20v${T * 0.16}M38 ${T * 0.24}l12 6`, p.stone, 0.9, 0.6)
    b.stroke(24, 20, 56, 17, 9, p.main, { a: 0.85 })
    b.stroke(24, 29, 44, 27, 9, p.main, { a: 0.8 })
    for (const [x, c] of [[2, p.main], [17, p.rust]]) {
      b.part(poly([x, T - 17], [x + 15, T - 17], [x + 13, T - 1], [x + 2, T - 1]), p.stone, { size: 3, angle: 90 })
      b.part(oval(x + 7.5, T - 17, 7.5, 2.4), c, { size: 2 })
    }
    b.line([[24, T - 18], [36, T - 38]], p.sand, 2)
  },
}

// the easel a placard rests on; the card itself is real text laid over it
export function easel(b, W, H, cardW, cardH) {
  const c = '#8a5a2e'
  const x = W / 2
  legs(b, [[[x, cardH * 0.5], [x, H - 10]]], dark(c, 0.4), 4)
  legs(b, [[[x - 5, 3], [x - cardW * 0.4, H - 2]], [[x + 5, 3], [x + cardW * 0.4, H - 2]]], c, 5)
  b.part(box(x - cardW * 0.42, cardH + 9, cardW * 0.84, 7), light(c, 0.15), { size: 3 })
}

// the stage door in its piece of brick wall. The sign with the links is laid over it.
export function stageDoor(b, W, H, p, doorX, doorW) {
  const h = 9
  b.fill(box(0, 0, W, H), '#8d4f3e', { size: 12 })
  for (let y = 0, r = 0; y < H; y += h, r++)
    for (let x = (r % 2) * -12; x < W; x += 25) {
      b.ctx.fillStyle = mix('#a05c48', '#6e3d35', b.rand())
      b.ctx.globalAlpha = 0.8
      b.ctx.fillRect(x + 1, y + 1, 23, h - 2)
      b.ctx.globalAlpha = 1
    }
  const top = H * 0.2
  b.part(box(doorX - 9, top - 9, doorW + 18, H - top + 9), p.cream, { angle: 90, size: 6 })
  b.part(box(doorX, top, doorW, H - top), p.main, { angle: 90, size: 7 })
  const m = doorW * 0.12
  for (const [y, k] of [[0.05, 0.36], [0.47, 0.44]]) {
    const q = box(doorX + m, top + (H - top) * y, doorW - m * 2, (H - top) * k)
    b.part(q, y < 0.1 ? p.glow : dark(p.main, 0.2), { angle: 90, size: 6 })
    if (y < 0.1) {
      b.line([[doorX + doorW / 2, q.y], [doorX + doorW / 2, q.b]], p.deep, 3)
      b.line([[q.x, (q.y + q.b) / 2], [q.r, (q.y + q.b) / 2]], p.deep, 3)
    }
  }
  b.part(oval(doorX + doorW - m * 0.6, top + (H - top) * 0.46, 3.4), p.brass, { size: 2 })
  // the lamp over the door
  const lx = doorX + doorW / 2
  const g = b.ctx.createRadialGradient(lx, top - 20, 3, lx, top - 20, 60)
  g.addColorStop(0, 'rgba(255,226,140,.75)')
  g.addColorStop(1, 'rgba(255,226,140,0)')
  b.ctx.fillStyle = g
  b.ctx.fillRect(lx - 60, top - 80, 120, 120)
  b.part(blob([lx - 15, top - 18], [lx - 9, top - 33], [lx + 9, top - 33], [lx + 15, top - 18]), p.deep, { size: 4 })
  b.part(oval(lx, top - 17, 7, 6), '#fff0b8', { size: 3 })
  b.weave(box(0, 0, W, H), 1.8, 0.09)
  b.edge(box(1, 1, W - 2, H - 2), p.umber, 3, 0.9)
}
