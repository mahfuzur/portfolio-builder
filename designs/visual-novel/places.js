// The six places, painted with the kit in gouache.js. Nobody is ever in them, and nothing in them says
// what the person does: they are rooms and a street that anybody could have.
//
// Every place is composed three times over, for `shape` = wide, tablet or phone. x = 0 is the middle of the
// picture's subject, y = 0 the top edge and y = 630 the top of the text box. On a phone the questions cover
// everything under y = 280 or so, which is why the subjects stand higher there.
import { Gouache, mix, under } from './gouache'

export const PLACES = ['doorway', 'workplace', 'study', 'table', 'street', 'window']
export const TIMES = ['dawn', 'day', 'gold', 'dusk', 'night']
export const COLORS = { dusk: '#2b2d5b', light: '#f2b866', box: '#1a1a2e', text: '#f5f1e8', coral: '#ef7d6b', sage: '#7fa58d' }

const AMBIENT = { dawn: ['#f0cfd6', 0.06], day: ['#fffaf0', 0], gold: ['#ffd9a6', 0.02], dusk: ['#a795cc', 0.08], night: ['#6d6fb4', 0.12] }
const PI = Math.PI

// all the paint there is, mixed from the six colours and put under the light of the hour
function mixPaint(c, time) {
  const [light, k] = AMBIENT[time]
  const brown = mix(mix(c.coral, c.light, 0.45), c.box, 0.38)
  const local = {
    plaster: mix(c.text, c.light, 0.2),
    cool: mix(c.text, c.sage, 0.42),
    shade: mix(c.text, c.dusk, 0.3),
    rose: mix(c.coral, c.text, 0.42),
    ochre: mix(c.light, c.text, 0.25),
    brick: mix(c.coral, c.box, 0.24),
    wood: brown,
    pale: mix(brown, c.light, 0.5),
    bark: mix(brown, c.box, 0.45),
    sage: c.sage,
    fern: mix(c.sage, c.box, 0.35),
    moss: mix(c.sage, c.box, 0.62),
    bright: mix(c.sage, c.light, 0.42),
    slate: mix(c.dusk, c.text, 0.28),
    ink: mix(c.dusk, c.box, 0.45),
    paper: c.text,
    coral: c.coral,
    stone: mix(mix(c.text, c.dusk, 0.32), c.light, 0.15),
    iron: mix(c.box, c.dusk, 0.35),
  }
  const paint = Object.fromEntries(Object.entries(local).map(([n, v]) => [n, mix(under(v, light), c.dusk, k)]))
  const skies = {
    dawn: [mix(c.dusk, c.coral, 0.42), mix(c.coral, c.text, 0.42), mix(c.light, c.text, 0.42)],
    day: [mix(mix(c.dusk, c.text, 0.55), c.sage, 0.4), mix(c.text, c.sage, 0.4), mix(c.text, c.light, 0.16)],
    gold: [mix(c.sage, c.text, 0.3), mix(c.light, c.text, 0.5), mix(c.light, c.coral, 0.3)],
    dusk: [mix(c.dusk, c.box, 0.2), mix(c.dusk, c.coral, 0.36), mix(c.coral, c.light, 0.45)],
    night: [mix(c.dusk, c.box, 0.8), mix(c.dusk, c.box, 0.35), mix(c.dusk, c.coral, 0.16)],
  }
  const far = { dawn: mix(c.dusk, c.coral, 0.5), day: mix(c.sage, c.dusk, 0.25), gold: mix(c.sage, c.coral, 0.4), dusk: mix(c.dusk, c.coral, 0.18), night: mix(c.dusk, c.box, 0.45) }
  return { ...paint, skies: skies[time], far: far[time], lamp: c.light, glow: mix(c.light, c.text, 0.45), lit: time === 'dusk' || time === 'night', time, base: c }
}

// the same paints where a lamp reaches them
const nearLamp = (c) => (c.lit ? { ...c, ...Object.fromEntries(Object.entries(mixPaint(c.base, 'gold')).filter(([n]) => n in c && !['skies', 'far', 'lit', 'time', 'base', 'ink', 'iron'].includes(n)).map(([n, v]) => [n, mix(v, c[n], 0.22)])) } : c)

const at = (g, wide, tablet, phone) => ({ wide, tablet, phone })[g.shape]
const star = (p, y1, n, color) => {
  for (let i = 0; i < n; i++) p.dab(p.rand(p.left, p.right), p.rand(8, y1), p.rand(2, 4.5), p.rand(2, 4), p.rand(3), color)
}

/* ---------- things that stand in more than one place ---------- */

function pot(p, c, x, y, w, leaf = 'round') {
  p.flat([[x - w * 0.5, y - w * 0.8], [x + w * 0.5, y - w * 0.8], [x + w * 0.36, y], [x - w * 0.36, y]], c.brick, { width: 9 })
  p.rect(x - w * 0.56, y - w * 0.92, w * 1.12, w * 0.2, mix(c.brick, c.paper, 0.14), { dry: 0.4 })
  if (leaf === 'round') return p.leaves(x, y - w * 1.5, w * 0.72, w * 0.72, [c.moss, c.fern, c.sage], { size: w * 0.3 })
  for (let i = 0; i < 13; i++) {
    const a = -PI / 2 + (i / 12 - 0.5) * 2.1
    const long = w * p.rand(1.2, 1.9)
    p.dab(x + (Math.cos(a) * long) / 2, y - w * 0.85 + (Math.sin(a) * long) / 2, long, w * 0.17, a, p.pick([c.fern, c.sage, c.moss, c.bright]))
  }
  return p
}

function books(p, c, x, y, n, tones, { h = 46, max = 1e9 } = {}) {
  let at = x
  for (let i = 0; i < n; i++) {
    const w = p.rand(8, 17)
    if (at + w > max) break
    const tall = h * p.rand(0.72, 1)
    p.rect(at, y - tall, w - 1.5, tall, p.pick(tones), { dry: 0, width: 6, rough: 0.7 })
    if (p.r() < 0.4) p.rect(at + 1.5, y - tall * 0.8, w - 4.5, 3, c.paper, { dry: 0, work: 0, rough: 0.4, alpha: 0.7 })
    at += w
  }
  return at
}

function stack(p, c, x, y, w, n, tones) {
  for (let i = 0; i < n; i++) {
    const h = p.rand(9, 14)
    const s = p.rand(-6, 6)
    y -= h
    p.rect(x - w / 2 + s, y, w * p.rand(0.86, 1), h - 1, tones[i % tones.length], { dry: 0.3, width: 6, rough: 0.7 })
    p.rect(x - w / 2 + s + 3, y + h * 0.35, w * 0.8, 1.6, c.paper, { dry: 0, work: 0, rough: 0.3, alpha: 0.55 })
  }
  return y
}

function pendant(p, c, x, y, w, on) {
  p.pull([[x, -10], [x, y - w * 0.4]], 2.2, c.iron, { dry: 0 })
  if (on) p.oval(x, y + 3, w * 0.36, w * 0.17, c.glow, { work: 0, dry: 0 })
  p.flat([[x - w * 0.12, y - w * 0.44], [x + w * 0.12, y - w * 0.44], [x + w * 0.52, y], [x - w * 0.52, y]], c.coral, { width: 8, dry: 0.3 })
  p.flat([[x - w * 0.12, y - w * 0.44], [x - w * 0.02, y - w * 0.44], [x - w * 0.2, y], [x - w * 0.52, y]], mix(c.coral, c.paper, 0.25), { width: 8, dry: 0, alpha: 0.7 })
}

const cup = (p, c, x, y, w, color) => {
  p.pull([[x + w * 0.45, y - w * 0.62], [x + w * 0.78, y - w * 0.55], [x + w * 0.72, y - w * 0.25], [x + w * 0.4, y - w * 0.22]], w * 0.12, color, { dry: 0 })
  p.flat([[x - w * 0.5, y - w * 0.8], [x + w * 0.5, y - w * 0.8], [x + w * 0.38, y], [x - w * 0.38, y]], color, { width: 7, dry: 0 })
  p.oval(x, y - w * 0.8, w * 0.5, w * 0.1, mix(color, c.ink, 0.45), { work: 0, dry: 0, rough: 0.5 })
}

const steam = (p, x, y, color) => {
  for (const s of [-1, 1])
    p.pull(Array.from({ length: 9 }, (_, i) => [x + s * 5 + Math.sin(i * 0.8 + s) * (3 + i * 0.6), y - i * 7]), 5, color, { dry: 1.6, alpha: 0.3, taper: 0.5 })
}

function chair(p, c, x, y, h, color, turn = 1) {
  const w = h * 0.4
  const dark = mix(color, c.ink, 0.35)
  p.pull([[x + (w / 2) * turn, y - h], [x + (w / 2 + 5) * turn, y]], 8, dark, { dry: 0 })
  p.pull([[x - (w / 2) * turn, y - h * 0.5], [x - (w / 2 + 5) * turn, y]], 8, color, { dry: 0 })
  p.pull([[x + (w / 2 - 14) * turn, y - h], [x + (w / 2 - 12) * turn, y - h * 0.1]], 7, color, { dry: 0 })
  for (const k of [0.96, 0.82, 0.68]) p.pull([[x + (w / 2 - 18) * turn, y - h * k], [x + (w / 2 + 5) * turn, y - h * (k + 0.015)]], 8, color, { dry: 0.2 })
  p.flat([[x - (w / 2 + 6) * turn, y - h * 0.52], [x + (w / 2 + 6) * turn, y - h * 0.52], [x + (w / 2 + 2) * turn, y - h * 0.45], [x - (w / 2 + 6) * turn, y - h * 0.45]], mix(color, c.paper, 0.16), { width: 7, dry: 0.3 })
}

function boards(p, c, y, tone) {
  p.rect(p.left - 10, y, p.right - p.left + 20, p.foot - y + 20, tone, { width: 22 })
  const line = mix(tone, c.ink, 0.3)
  for (let i = -16; i <= 16; i++) {
    const x = i * 74
    p.pull([[x, y + 2], [x * 2.5, p.foot + 20]], 1.8, line, { dry: 0.6, alpha: 0.55 })
  }
}

// what is outside a window: sky, a line of hills, some roofs
function outlook(p, c, x, y, w, h, { roofs = true, lights = 0 } = {}) {
  const { ctx } = p
  ctx.save()
  ctx.beginPath()
  ctx.rect(x, y, w, h)
  ctx.clip()
  const bands = 7
  for (let i = 0; i < bands; i++) {
    const t = (i / (bands - 1)) * 2
    const k = Math.min(1, Math.floor(t))
    p.rect(x - 8, y + (i / bands) * h - 3, w + 16, h / bands + 12, mix(c.skies[k], c.skies[k + 1], t - k), { width: 14, work: 0.6, rough: 2 })
  }
  const base = y + h
  p.flat([[x - 10, base - h * 0.34], [x + w * 0.22, base - h * 0.43], [x + w * 0.5, base - h * 0.32], [x + w * 0.78, base - h * 0.46], [x + w + 10, base - h * 0.36], [x + w + 10, base + 9], [x - 10, base + 9]], c.far, { rough: 2, width: 12 })
  if (roofs) {
    let rx = x - 14
    while (rx < x + w) {
      const rw = p.rand(44, 84)
      const rh = h * p.rand(0.2, 0.36)
      const tone = mix(p.pick([c.brick, c.slate, c.wood, c.fern]), c.far, 0.35)
      p.rect(rx, base - rh, rw, rh + 9, mix(c.plaster, c.far, 0.45), { width: 9, dry: 0 })
      p.flat([[rx - 5, base - rh], [rx + rw * 0.28, base - rh - 20], [rx + rw * 0.72, base - rh - 20], [rx + rw + 5, base - rh]], tone, { width: 7, dry: 0.3 })
      if (lights && p.r() < lights) p.rect(rx + rw * p.rand(0.2, 0.6), base - rh + p.rand(8, 16), 8, 11, c.lamp, { dry: 0, work: 0 })
      rx += rw - 3
    }
  } else p.leaves(x + w * 0.2, base - 6, w * 0.3, h * 0.22, [c.moss, c.fern, c.sage]).leaves(x + w * 0.82, base, w * 0.3, h * 0.28, [c.moss, c.fern, c.bright])
  ctx.restore()
}

function sash(p, c, x, y, w, h, across, down, color) {
  const edge = mix(color, c.ink, 0.25)
  for (const [a, b, long, tall] of [[x - 9, y - 9, w + 18, 10], [x - 9, y + h - 1, w + 18, 10], [x - 9, y - 9, 10, h + 18], [x + w - 1, y - 9, 10, h + 18]]) p.rect(a, b, long, tall, color, { width: 6, dry: 0.2, rough: 0.8 })
  for (let i = 1; i < across; i++) p.rect(x + (w * i) / across - 2.5, y, 5, h, color, { dry: 0, work: 0, rough: 0.6 })
  for (let i = 1; i < down; i++) p.rect(x, y + (h * i) / down - 2.5, w, 5, color, { dry: 0, work: 0, rough: 0.6 })
  p.rect(x - 20, y + h + 8, w + 40, 11, mix(color, c.paper, 0.2), { width: 6, dry: 0.4 })
  p.rect(x - 14, y + h + 19, w + 28, 4, edge, { dry: 0, work: 0 })
}

// daylight, or lamplight from outside, lying across a floor
const cast = (p, x, y, w, long, lean, color, alpha, panes = 3) => {
  for (let i = 0; i < panes; i++) {
    const [a, b] = [x + (w * (i + 0.07)) / panes, x + (w * (i + 0.93)) / panes]
    p.flat([[a, y], [b, y], [b + lean + (b - x - w / 2) * 0.35, y + long], [a + lean + (a - x - w / 2) * 0.35, y + long]], color, { alpha, work: 0.3, rough: 2, dry: 0.5, dir: PI / 2 })
  }
}

/* ---------- the doorway ---------- */

function doorway(p, c, g, { open, only }) {
  const y = at(g, 556, 520, 418)
  const [x0, x1] = [at(g, -196, -196, -178), at(g, 366, 300, 330)]
  const eave = y - 306
  const win = { x: 48, y: y - 268, w: 134, h: 140 }

  const window = () => {
    p.rect(win.x, win.y, win.w, win.h, c.lamp, { work: 0.5, dry: 0 })
    p.oval(win.x + 88, win.y + 58, 40, 46, mix(c.lamp, c.glow, 0.55), { work: 0, dry: 0, rough: 3 })
    p.oval(win.x + 88, win.y + 54, 22, 26, c.glow, { work: 0, dry: 0, rough: 2 })
    const shade = mix(c.lamp, c.base.coral, 0.55)
    const deep = mix(shade, c.base.box, 0.45)
    // a lamp, a plant and some books, dark against the light
    p.flat([[win.x + 76, win.y + 44], [win.x + 100, win.y + 44], [win.x + 110, win.y + 70], [win.x + 66, win.y + 70]], c.base.coral, { dry: 0, width: 6 })
    p.rect(win.x + 86, win.y + 70, 4, win.h - 70, deep, { dry: 0, work: 0 })
    p.rect(win.x + 26, win.y + 112, 18, 28, deep, { dry: 0, work: 0 })
    for (let i = 0; i < 9; i++) {
      const a = -PI / 2 + (i / 8 - 0.5) * 2.2
      p.dab(win.x + 35 + Math.cos(a) * 15, win.y + 110 + Math.sin(a) * 15, 30, 6, a, deep)
    }
    for (const [dx, w, h] of [[56, 7, 22], [63, 8, 27], [71, 6, 20]]) p.rect(win.x + dx, win.y + win.h - h, w - 1, h, dx === 63 ? c.base.coral : deep, { dry: 0, work: 0 })
    // curtains
    for (const s of [0, 1]) {
      const a = s ? win.x + win.w : win.x
      const k = s ? -1 : 1
      p.flat([[a, win.y], [a + 34 * k, win.y], [a + 24 * k, win.y + 60], [a + 13 * k, win.y + 96], [a + 17 * k, win.y + win.h], [a, win.y + win.h]], shade, { dir: PI / 2, width: 6, dry: 0 })
    }
  }
  if (only === 'light') {
    // the first thing to be seen: the window alone, with its bars still black
    window()
    p.rect(win.x + win.w / 2 - 2.5, win.y - 2, 5, win.h + 4, '#000000', { dry: 0, work: 0 })
    return p.rect(win.x - 2, win.y + win.h / 2 - 2.5, win.w + 4, 5, '#000000', { dry: 0, work: 0 })
  }

  const night = c.time === 'night'
  p.sky(c.skies, y - 60)
  if (night) {
    star(p, y - 330, 46, c.glow)
    const m = at(g, [-560, 118], [-262, 150], [-212, 128])
    p.oval(m[0], m[1], 26, 26, c.glow, { work: 0.3, dry: 0 })
  } else {
    for (const [cx, cy, w] of [[-520, 150, 210], [-330, 206, 150], [-760, 236, 240], [-250, 110, 90]]) p.pull([[cx - w / 2, cy], [cx, cy - 7], [cx + w / 2, cy + 3]], 15, mix(c.skies[2], c.skies[1], 0.35), { dry: 2.6, alpha: 0.75 })
  }
  // far hills, and a neighbour or two with their lights off
  p.flat([[p.left - 10, y - 152], [-760, y - 196], [-540, y - 150], [-330, y - 186], [-150, y - 140], [120, y - 170], [420, y - 200], [p.right + 10, y - 150], [p.right + 10, y], [p.left - 10, y]], c.far, { rough: 3, width: 22 })
  const near = mix(c.far, c.ink, 0.45)
  for (const [a, w, h] of [[-880, 150, 96], [-706, 110, 82], [-388, 122, 92], [430, 150, 104]]) {
    p.rect(a, y - h, w, h, near, { width: 14 })
    p.flat([[a - 12, y - h + 3], [a + 26, y - h - 46], [a + w - 26, y - h - 46], [a + w + 12, y - h + 3]], mix(near, c.ink, 0.4), { width: 9 })
    p.rect(a + w * 0.3, y - h + 28, 17, 22, mix(near, c.ink, 0.55), { dry: 0, work: 0 })
  }
  p.leaves(-280, y - 92, 92, 62, [near, mix(near, c.fern, 0.4), mix(near, c.sage, 0.35)], { size: 20 })

  // the ground
  p.rect(p.left - 10, y - 34, p.right - p.left + 20, p.foot - y + 60, c.moss, { width: 24 })
  for (let i = 0; i < 150; i++) p.dab(p.rand(p.left, p.right), p.rand(y - 26, Math.min(p.foot, y + 130)), p.rand(12, 26), p.rand(3, 6), -PI / 2 + p.rand(-0.5, 0.5), p.pick([c.fern, c.moss, mix(c.fern, c.sage, 0.4)]))
  // the tree at the end of the garden
  const tx = at(g, -560, -300, -262)
  const trunk = mix(c.bark, c.ink, 0.4)
  p.flat([[tx - 20, y + 8], [tx - 10, y - 90], [tx - 14, y - 230], [tx + 16, y - 230], [tx + 13, y - 90], [tx + 24, y + 8]], trunk, { dir: PI / 2, width: 7, dry: 0 })
  p.pull([[tx, y - 100], [tx + 34, y - 160], [tx + 66, y - 220]], 12, trunk, { dry: 0, taper: 0.5 })
  p.pull([[tx, y - 120], [tx - 34, y - 170], [tx - 60, y - 220]], 10, trunk, { dry: 0, taper: 0.5 })
  p.leaves(tx - 60, y - 240, 104, 84, [c.moss, c.fern, mix(c.fern, c.sage, 0.6)], { size: 24, rough: 2 })
  p.leaves(tx + 62, y - 268, 100, 82, [c.moss, c.fern, c.sage], { size: 24 })
  p.leaves(tx, y - 326, 88, 66, [c.fern, c.sage, mix(c.sage, c.skies[2], 0.4)], { size: 22 })
  // a low fence
  for (let x = p.left - 6; x < x0 - 30; x += 25) p.flat([[x, y + 6], [x, y - 52], [x + 7, y - 62], [x + 14, y - 52], [x + 14, y + 6]], mix(c.shade, c.ink, 0.12), { dir: PI / 2, width: 6, dry: 0.3 })
  for (const h of [44, 16]) p.rect(p.left - 6, y - h, x0 - 24 - p.left, 7, mix(c.shade, c.ink, 0.28), { width: 5, dry: 0.4 })

  // the house
  p.rect(x0, eave, x1 - x0, y - eave + 6, c.shade, { width: 20, dir: 0.06 })
  p.pool(win.x + win.w / 2, win.y + win.h / 2, 196, 176, c.lamp, { alpha: 0.075, steps: 4 })
  p.rect(x0, y - 26, x1 - x0, 32, mix(c.stone, c.ink, 0.3), { width: 10 })
  for (let i = 0; i < 16; i++) p.dab(p.rand(x0 + 14, x1 - 14), p.rand(eave + 30, y - 40), p.rand(16, 40), p.rand(4, 9), 0.05, mix(c.shade, p.r() < 0.5 ? c.paper : c.ink, 0.12))
  const rise = at(g, 132, 118, 74)
  p.rect(222, eave - rise - 38, 44, 90, c.brick, { width: 9 })
  p.rect(216, eave - rise - 44, 56, 11, mix(c.brick, c.ink, 0.35), { dry: 0.4 })
  for (let i = 0; i < 6; i++) p.dab(246 + i * 15, eave - rise - 62 - i * 15, 26 + i * 9, 13 + i * 3, 0.3, mix(c.skies[1], c.paper, 0.16))
  const roof = mix(c.slate, c.ink, 0.45)
  p.flat([[x0 - 30, eave + 14], [x0 + 46, eave - rise], [x1 - 46, eave - rise], [x1 + 30, eave + 14]], roof, { width: 13 })
  for (let k = 0; k < 6; k++) {
    const ry = eave + 4 - (k * (rise + 2)) / 6
    const inset = ((eave + 14 - ry) / (rise + 14)) * 76
    for (let x = x0 - 26 + inset + (k % 2) * 9; x < x1 + 16 - inset; x += p.rand(17, 25)) if (p.r() < 0.72) p.pull([[x, ry], [x + 15, ry]], 5, p.r() < 0.5 ? mix(roof, c.paper, 0.13) : mix(roof, c.ink, 0.5), { dry: 1 })
  }
  p.rect(x0 - 32, eave + 11, x1 - x0 + 64, 8, mix(roof, c.ink, 0.5), { dry: 0.3, width: 5 })
  p.rect(x0, eave + 19, x1 - x0, 15, c.ink, { alpha: 0.32, work: 0, dry: 0 })

  // the door
  const door = { x: -112, y: y - 250, w: 104, h: 236 }
  p.rect(door.x - 13, door.y - 15, door.w + 26, door.h + 17, mix(c.paper, c.shade, 0.35), { dir: PI / 2, width: 7, dry: 0.2 })
  if (open) {
    p.rect(door.x, door.y, door.w, door.h, c.lamp, { dry: 0, dir: PI / 2 })
    p.rect(door.x + 34, door.y + 24, door.w - 34, door.h - 60, mix(c.lamp, c.glow, 0.6), { dry: 0, work: 0.3, rough: 3 })
    p.flat([[door.x, door.y + door.h], [door.x + 34, door.y + door.h - 38], [door.x + door.w, door.y + door.h - 38], [door.x + door.w, door.y + door.h]], mix(c.lamp, c.base.coral, 0.5), { dry: 0 })
    const inner = mix(c.lamp, c.base.box, 0.55)
    p.rect(door.x + 58, door.y + 56, 34, 6, inner, { dry: 0, work: 0 })
    p.flat([[door.x + 66, door.y + 62], [door.x + 84, door.y + 62], [door.x + 90, door.y + 138], [door.x + 60, door.y + 138]], mix(c.base.coral, c.base.box, 0.15), { dry: 0, dir: PI / 2, width: 7 })
    p.flat([[door.x - 2, door.y], [door.x + 32, door.y + 15], [door.x + 32, door.y + door.h - 32], [door.x - 2, door.y + door.h]], mix(c.sage, c.ink, 0.3), { dir: PI / 2, width: 8, dry: 0 })
  } else {
    p.rect(door.x, door.y, door.w, door.h, c.sage, { dir: PI / 2, width: 9, dry: 0 })
    const sunk = mix(c.sage, c.ink, 0.3)
    for (const [dx, dy, w, h] of [[14, 98, 33, 58], [57, 98, 33, 58], [14, 170, 33, 50], [57, 170, 33, 50]]) {
      p.rect(door.x + dx, door.y + dy, w, h, sunk, { dir: PI / 2, width: 7, dry: 0, rough: 0.8 })
      p.rect(door.x + dx + 4, door.y + dy + 5, w - 6, h - 8, mix(c.sage, c.paper, 0.1), { dir: PI / 2, width: 7, dry: 0, rough: 0.8 })
    }
    p.rect(door.x + 16, door.y + 16, 72, 62, sunk, { dry: 0, rough: 0.8 })
    p.rect(door.x + 21, door.y + 21, 62, 52, mix(c.ink, c.lamp, 0.3), { dry: 0, work: 0.6 })
    p.rect(door.x + 50, door.y + 18, 4, 58, sunk, { dry: 0, work: 0 })
    p.oval(door.x + 92, door.y + 150, 5, 5, c.lamp, { work: 0, dry: 0, rough: 0.4 })
    p.rect(door.x + 36, door.y + 158, 32, 5, c.iron, { dry: 0, work: 0, rough: 0.4 })
  }
  // steps, and what the light does to them
  p.rect(door.x - 22, y - 15, door.w + 44, 16, c.stone, { width: 6, dry: 0.3 })
  p.rect(door.x - 36, y + 1, door.w + 72, 18, mix(c.stone, c.paper, 0.14), { width: 6, dry: 0.3 })
  p.rect(door.x - 36, y + 17, door.w + 72, 5, c.ink, { alpha: 0.4, dry: 0, work: 0 })
  for (let i = 0; i < 7; i++) {
    const py = y + 34 + i * i * 5 + i * 13
    p.oval(-60 - i * 12 + p.rand(-14, 14), py, 46 + i * 9, 8 + i * 2.6, mix(c.stone, c.ink, 0.12), { width: 8, dry: 0.4 })
  }
  if (open) p.flat([[door.x, y - 14], [door.x + door.w, y - 14], [door.x + door.w + 60, p.foot], [door.x - 110, p.foot]], c.lamp, { alpha: 0.34, dir: PI / 2, rough: 3 })

  // the window, lit
  for (const s of [win.x - 42, win.x + win.w + 12]) {
    p.rect(s, win.y - 4, 30, win.h + 8, c.fern, { dir: PI / 2, width: 6, dry: 0 })
    for (let k = 0; k < 9; k++) p.rect(s + 5, win.y + 7 + k * 15, 20, 3.4, c.moss, { dry: 0, work: 0, rough: 0.5 })
  }
  window()
  sash(p, c, win.x, win.y, win.w, win.h, 2, 2, mix(c.paper, c.shade, 0.25))
  for (let i = 0; i < 60; i++) p.dab(win.x + p.rand(-8, win.w + 8), win.y + win.h + p.rand(-3, 22), p.rand(9, 17), 6, p.rand(-2.4, -0.6), p.pick([c.fern, c.sage, c.moss]))
  for (let i = 0; i < 17; i++) p.oval(win.x + p.rand(-4, win.w + 4), win.y + win.h + p.rand(-7, 13), 4.6, 4.2, p.pick([c.coral, c.rose]), { work: 0, dry: 0 })
  cast(p, win.x + 4, y + 12, win.w - 8, 84, 26, mix(c.sage, c.lamp, 0.5), 0.42, 2)
  // a bench under it
  const seat = mix(c.wood, c.ink, 0.1)
  for (const x of [58, 164]) p.rect(x, y - 42, 9, 48, c.bark, { dir: PI / 2, dry: 0, width: 5 })
  for (const k of [0, 1]) p.rect(46, y - 52 + k * 7, 140, 6, mix(seat, c.paper, 0.1 * (1 - k)), { width: 5, dry: 0.5 })
  for (const h of [92, 78]) p.rect(50, y - h, 132, 8, seat, { width: 5, dry: 0.5 })

  // the climber over the door, pots at the step
  const vine = [[x0 + 8, y - 6], [x0 + 16, y - 120], [x0 + 26, y - 210], [x0 + 56, y - 272], [-60, y - 284], [14, y - 274], [36, y - 246]]
  p.pull(vine.slice(0, 5), 7, c.bark, { dry: 0.1, taper: 0.3 })
  vine.forEach(([x, vy], i) => i && p.leaves(x, vy, i > 2 ? 36 : 23, i > 2 ? 21 : 34, [c.moss, c.fern, c.sage], { size: 14, body: false, n: 44 }))
  for (let i = 0; i < 24; i++) {
    const [x, vy] = vine[3 + Math.floor(p.rand(4))]
    p.oval(x + p.rand(-34, 34), vy + p.rand(-12, 20), 3.6, 3.4, p.pick([c.rose, c.paper, c.coral]), { work: 0, dry: 0 })
  }
  pot(p, c, -138, y + 5, 32, 'blade')
  pot(p, c, 20, y + 8, 30)
  // grass at the very front
  for (let i = 0; i < 90; i++) p.dab(p.rand(p.left, p.right), p.rand(y + 70, p.foot), p.rand(20, 44), p.rand(4, 7), -PI / 2 + p.rand(-0.4, 0.4), p.pick([c.moss, mix(c.moss, c.ink, 0.5)]))
}

/* ---------- the street ---------- */

function street(p, c, g) {
  const hz = at(g, 330, 330, 214)
  const wall = 0.5
  const kerb = 0.82
  p.sky(c.skies, hz + 40)
  const low = c.time === 'dawn' || c.time === 'gold'
  if (low) p.pool(6, hz - 62, 82, 82, c.glow, { alpha: 0.2 }).oval(6, hz - 62, 30, 30, mix(c.glow, c.paper, 0.4), { work: 0.2, dry: 0 })
  if (c.time === 'night') star(p, hz - 60, 30, c.glow)
  for (const [x, y, w] of [[-120, 0.36, 150], [90, 0.2, 120], [-30, 0.55, 90]]) p.pull([[x - w / 2, y * hz], [x, y * hz - 6], [x + w / 2, y * hz + 3]], 15, mix(c.skies[2], c.paper, 0.35), { dry: 2.6, alpha: 0.7 })
  // where the street goes: a hill, and trees on it
  p.flat([[-190, hz + 30], [-120, hz - 32], [-40, hz - 56], [40, hz - 46], [120, hz - 22], [190, hz + 30]], c.far, { rough: 2 })
  p.leaves(-52, hz - 14, 44, 32, [c.moss, c.fern, c.sage], { size: 13 })
  p.leaves(48, hz - 8, 48, 28, [c.moss, c.fern, c.bright], { size: 13 })
  p.leaves(0, hz + 2, 30, 14, [c.fern, c.sage, c.bright], { size: 10 })

  // the road, and the pavements beside it
  const far = p.foot - hz
  p.rect(p.left - 10, hz + 12, p.right - p.left + 20, far + 20, c.stone, { width: 18 })
  const road = mix(c.slate, c.stone, 0.45)
  p.flat([[-14, hz + 12], [14, hz + 12], [far / kerb, p.foot + 10], [-far / kerb, p.foot + 10]], road, { dir: PI / 2, width: 16 })
  for (const s of [-1, 1]) {
    p.pull([[s * 16, hz + 13], [(s * far) / kerb, p.foot]], 5, mix(c.stone, c.paper, 0.35), { dry: 0.3 })
    for (let i = 1; i < 11; i++) {
      const y = hz + 12 + i * i * 5
      p.pull([[(s * (y - hz)) / wall, y], [(s * (y - hz)) / kerb, y]], 1.6 + i * 0.12, mix(c.stone, c.ink, 0.25), { dry: 0.6, alpha: 0.6 })
    }
  }
  for (let i = 0; i < 70; i++) {
    const y = hz + 20 + p.r() ** 1.5 * far
    const x = p.rand(-1, 1) * ((y - hz) / kerb) * 0.94
    const k = (y - hz) / 300
    p.dab(x, y, 12 + 46 * k, 2 + 5 * k, 0, p.r() < 0.5 ? mix(road, c.paper, 0.13) : mix(road, c.ink, 0.14))
  }
  const wet = mix(road, mix(c.skies[1], c.skies[2], 0.5), 0.62)
  for (const [x, y, w] of [[-26, 70, 30], [44, 142, 62], [-110, 236, 92]]) p.oval(x, hz + y, w, w * 0.11, wet, { width: 5, dry: 2, rough: 2.4 }).oval(x + w * 0.5, hz + y + w * 0.07, w * 0.6, w * 0.07, wet, { width: 5, dry: 2, rough: 2 })

  // the two rows of houses. (x, v) is a place on a front: v = 0 at the pavement, 1 at the eaves
  const edges = [56, 82, 118, 170, 246, 358, 524, 770, 1130]
  const fronts = ['plaster', 'rose', 'cool', 'ochre', 'shade', 'rose', 'plaster', 'cool', 'ochre', 'rose', 'plaster', 'cool', 'shade', 'ochre', 'plaster', 'rose']
  const heights = [0.95, 1.18, 0.86, 1.12, 0.92, 1.2, 0.98, 1.1, 1.06, 0.88, 1.2, 0.94, 1.16, 0.9, 1.14, 1]
  for (const s of [-1, 1]) {
    for (let i = 0; i < edges.length - 1; i++) {
      const [a, b] = [edges[i], edges[i + 1]]
      if (s * a < p.left - 40 || s * a > p.right + 40) continue
      const n = i + (s > 0 ? 8 : 0)
      const tall = heights[n]
      const q = (x, v) => [s * x, hz + x * (wall - v * (wall + tall))]
      const quad = (u0, u1, v0, v1, color, opt) => {
        const [xa, xb] = [a + (b - a) * u0, a + (b - a) * u1]
        return p.flat([q(xa, v0), q(xb, v0), q(xb, v1), q(xa, v1)], color, opt)
      }
      const front = mix(c[fronts[n]], c.ink, s > 0 ? 0.24 : 0.03)
      const deep = mix(front, c.ink, 0.5)
      quad(0, 1, 0, 1, front, { dir: PI / 2, width: 8 + i * 2, dry: 0.3 })
      quad(0, 1, 0, 0.05, deep, { dry: 0, work: 0.4 })
      // roof, gutter and the shadow under it
      quad(-0.02, 1.03, 1, 1.16, mix(i % 2 ? c.slate : c.brick, c.ink, s > 0 ? 0.35 : 0.16), { width: 6 + i, dry: 0.4 })
      quad(0, 1, 0.965, 1, deep, { alpha: 0.6, dry: 0, work: 0 })
      const cols = i < 2 ? 2 : 3
      for (const [v0, v1] of [[0.44, 0.62], [0.72, 0.89]])
        for (let k = 0; k < cols; k++) {
          const u = (k + 0.24) / cols
          const w = 0.52 / cols
          const on = c.lit && p.r() < 0.45
          quad(u - 0.025, u + w + 0.025, v0 - 0.015, v1 + 0.02, mix(front, c.paper, 0.4), { dry: 0, work: 0, rough: 0.7 })
          quad(u, u + w, v0, v1, on ? c.lamp : mix(c.ink, c.skies[1], 0.22), { dry: 0, work: 0.4, rough: 0.7 })
          if (i > 1) quad(u + w / 2 - 0.008, u + w / 2 + 0.008, v0, v1, mix(front, c.paper, 0.4), { dry: 0, work: 0, rough: 0.3 })
          if (i > 2 && (n + k) % 3 === 0) {
            const [bx, by] = q(a + (b - a) * (u + w / 2), v0)
            p.leaves(bx, by, ((b - a) * w) / 1.7, 4 + i * 1.6, [c.fern, c.sage, c.coral], { size: 5 + i * 1.6, body: false, n: 22 })
          }
        }
      // a shop below, or a front door
      if (n % 2 === 0) {
        quad(0.1, 0.62, 0.07, 0.3, c.lit ? c.lamp : mix(c.ink, c.skies[2], 0.3), { dry: 0, rough: 0.8 })
        quad(0.72, 0.9, 0.01, 0.31, mix(c.sage, c.ink, 0.3), { dir: PI / 2, dry: 0, rough: 0.8 })
        const [x0, x1] = [a + (b - a) * 0.05, a + (b - a) * 0.68]
        const out = (x, v) => [q(x, v)[0] - s * x * 0.13, q(x, v)[1] + x * 0.055]
        const parts = 6
        for (let k = 0; k < parts; k++) {
          const [xa, xb] = [x0 + ((x1 - x0) * k) / parts, x0 + ((x1 - x0) * (k + 1)) / parts]
          p.flat([q(xa, 0.38), q(xb, 0.38), out(xb, 0.3), out(xa, 0.3)], k % 2 ? c.paper : n % 4 ? c.sage : c.coral, { dry: 0, work: 0.5, rough: 0.7, width: 7 })
        }
      } else {
        quad(0.36, 0.64, 0, 0.34, mix(front, c.paper, 0.4), { dry: 0, work: 0 })
        quad(0.4, 0.6, 0, 0.32, i % 4 === 1 ? c.fern : c.brick, { dir: PI / 2, dry: 0, rough: 0.8 })
      }
      p.pull([q(b, 0), q(b, 1)], 1.5 + i * 0.4, deep, { dry: 0.2, alpha: 0.7 })
    }
  }
  // washing lines of small flags between the houses
  for (const [x, v] of [[150, 1.02], [300, 0.72]]) {
    const y = hz - x * v
    const line = Array.from({ length: 15 }, (_, i) => [-x + (i / 14) * 2 * x, y + Math.sin((i / 14) * PI) * x * 0.16])
    p.pull(line, 1.5, c.iron, { dry: 0 })
    line.slice(1, -1).forEach(([fx, fy], i) => {
      const w = x * 0.036
      p.flat([[fx - w, fy], [fx + w, fy + 1], [fx + p.rand(-2, 2), fy + w * 2.5]], [c.coral, c.paper, c.sage, c.lamp][i % 4], { dry: 0, work: 0.4, rough: 0.6 })
    })
  }
  // lamps along the kerb
  for (const [s, x] of [[-1, 92], [1, 176], [-1, 330], [1, 460]]) {
    const y = hz + x * 0.68
    const h = x * 1.24
    p.pull([[s * x, y], [s * x, y - h]], Math.max(3, x * 0.026), c.iron, { dry: 0 })
    if (c.lit) p.pool(s * x, y - h, x * 0.3, x * 0.3, c.lamp, { alpha: 0.18 })
    p.flat([[s * x - x * 0.045, y - h], [s * x + x * 0.045, y - h], [s * x + x * 0.06, y - h - x * 0.13], [s * x - x * 0.06, y - h - x * 0.13]], c.lit ? c.glow : c.paper, { dry: 0, work: 0 })
    p.flat([[s * x - x * 0.075, y - h - x * 0.12], [s * x + x * 0.075, y - h - x * 0.12], [s * x, y - h - x * 0.19]], c.iron, { dry: 0, work: 0 })
  }
  // a bicycle left against a wall
  const [bx, by, r] = [-206, hz + 134, 26]
  const ring = (x) => p.pull(Array.from({ length: 21 }, (_, i) => [x + Math.cos((i / 20) * 2 * PI) * r * 0.86, by - r + Math.sin((i / 20) * 2 * PI) * r]), 3, c.iron, { dry: 0 })
  ring(bx - 34)
  ring(bx + 34)
  for (const [x0, y0, x1, y1] of [[-34, -26, -12, -58], [-12, -58, 22, -56], [22, -56, 34, -26], [-34, -26, 2, -24], [2, -24, 22, -56], [2, -24, -14, -64]]) p.pull([[bx + x0, by + y0], [bx + x1, by + y1]], 4, c.coral, { dry: 0 })
  p.pull([[bx + 22, by - 56], [bx + 18, by - 72], [bx + 30, by - 74]], 3, c.iron, { dry: 0 })
  p.pull([[bx - 22, by - 65], [bx - 6, by - 66]], 6, c.iron, { dry: 0 })
}

/* ---------- a workplace: four rooms, so that one job does not look like the next ---------- */

const WALLS = ['cool', 'plaster', 'rose', 'ochre']

function workplace(p, c, g, { variant = 0 }) {
  const v = ((variant % 4) + 4) % 4
  const fy = at(g, 470, 440, 372)
  const top = at(g, 92, 104, 96)
  const wall = mix(c[WALLS[v]], c.ink, 0.1)
  p.rect(p.left - 10, -10, p.right - p.left + 20, fy + 20, wall, { width: 24, dir: 0.05 })
  p.rect(p.left - 10, fy - 74, p.right - p.left + 20, 78, mix(wall, c.ink, 0.2), { width: 14 })
  p.rect(p.left - 10, fy - 80, p.right - p.left + 20, 7, mix(wall, c.paper, 0.35), { width: 5, dry: 0.3 })
  boards(p, c, fy, mix(c.pale, c.ink, 0.1))
  const day = !c.lit
  const beam = day ? c.glow : mix(c.skies[1], c.paper, 0.1)
  const h = at(g, 262, 236, 176)

  if (v === 0) {
    outlook(p, c, -178, top, 356, h, { lights: c.lit ? 0.6 : 0 })
    sash(p, c, -178, top, 356, h, 5, 3, mix(c.paper, wall, 0.2))
    cast(p, -178, fy + 26, 356, 190, -70, beam, day ? 0.34 : 0.14, 5)
  } else if (v === 1) {
    for (const x of [-196, -54, 88]) {
      const { ctx } = p
      const arch = (o) => {
        ctx.beginPath()
        ctx.moveTo(x - o, top + h + o)
        ctx.lineTo(x - o, top + 54)
        ctx.arc(x + 54, top + 54, 54 + o, PI, 0)
        ctx.lineTo(x + 108 + o, top + h + o)
        ctx.closePath()
      }
      ctx.fillStyle = mix(c.brick, c.ink, 0.12)
      arch(12)
      ctx.fill()
      for (let i = 0; i < 13; i++) {
        const a = PI + (i / 12) * PI
        p.pull([[x + 54 + Math.cos(a) * 55, top + 54 + Math.sin(a) * 55], [x + 54 + Math.cos(a) * 66, top + 54 + Math.sin(a) * 66]], 9, i % 2 ? c.brick : mix(c.brick, c.paper, 0.2), { dry: 0 })
      }
      ctx.save()
      arch(0)
      ctx.clip()
      outlook(p, c, x, top, 108, h, { lights: c.lit ? 0.6 : 0 })
      ctx.restore()
      p.rect(x + 51, top, 5, h, c.iron, { dry: 0, work: 0 })
      for (const k of [0.3, 0.55, 0.78]) p.rect(x, top + h * k, 108, 4.5, c.iron, { dry: 0, work: 0 })
      p.rect(x - 14, top + h + 2, 136, 11, mix(c.stone, c.paper, 0.3), { dry: 0.4, width: 6 })
      cast(p, x + 4, fy + 22, 100, 170, -60, beam, day ? 0.34 : 0.14, 2)
    }
  } else if (v === 2) {
    // a wide door standing open to a yard
    const [x, w] = [-132, 264]
    p.rect(x - 14, top - 14, w + 28, fy - top + 18, mix(c.wood, c.ink, 0.35), { dry: 0.2, dir: PI / 2 })
    outlook(p, c, x, top, w, fy - top, { roofs: false })
    p.flat([[x, fy], [x + w, fy], [x + w, fy - 34], [x, fy - 34]], mix(c.stone, c.sage, 0.3), { width: 9 })
    p.flat([[x + w * 0.3, fy], [x + w * 0.66, fy], [x + w * 0.54, fy - 34], [x + w * 0.44, fy - 34]], mix(c.stone, c.paper, 0.4), { dry: 0 })
    for (const s of [-1, 1]) {
      const [a, b] = s < 0 ? [x - 118, x - 8] : [x + w + 8, x + w + 118]
      p.rect(a, top - 6, b - a, fy - top + 4, c.sage, { dir: PI / 2, width: 12, dry: 0.2 })
      for (let k = 1; k < 5; k++) p.rect(a + ((b - a) * k) / 5, top - 4, 2.5, fy - top, c.fern, { dry: 0, work: 0 })
      for (const ry of [top + 18, fy - 46]) p.rect(a, ry, b - a, 15, mix(c.sage, c.ink, 0.22), { dry: 0.2, width: 6 })
      p.pull([[s < 0 ? a : b, top + 30], [s < 0 ? b : a, fy - 46]], 13, mix(c.sage, c.ink, 0.22), { dry: 0.1 })
    }
    p.rect(x - 150, top - 22, w + 300, 9, c.iron, { dry: 0.2, work: 0.4 })
    p.flat([[x + 10, fy], [x + w - 10, fy], [x + w + 90, p.foot], [x - 150, p.foot]], beam, { alpha: day ? 0.34 : 0.14, dir: PI / 2, rough: 3 })
  } else {
    // under the roof: two slopes and a round window
    const r = at(g, 118, 108, 84)
    const cy = top + r + 6
    const slope = mix(wall, c.paper, 0.25)
    for (const s of [-1, 1]) {
      const reach = s < 0 ? p.left - 20 : p.right + 20
      p.flat([[s * 96, -12], [reach, -12], [reach, fy - 60], [s * at(g, 420, 330, 262), at(g, 250, 250, 190)]], mix(slope, c.ink, s > 0 ? 0.16 : 0.02), { dir: s * 0.7, width: 18 })
      p.pull([[s * 92, -10], [s * at(g, 426, 334, 268), at(g, 256, 256, 196)], [s * at(g, 650, 480, 400), at(g, 440, 420, 340)]], 17, c.wood, { dry: 0 })
    }
    p.rect(p.left, at(g, 30, 34, 78) - 14, p.right - p.left, 14, c.wood, { width: 6 })
    const { ctx } = p
    p.oval(0, cy, r + 13, r + 13, mix(c.paper, wall, 0.2), { width: 7, dry: 0 })
    ctx.save()
    ctx.beginPath()
    ctx.arc(0, cy, r, 0, 2 * PI)
    ctx.clip()
    outlook(p, c, -r, cy - r, r * 2, r * 2, { lights: c.lit ? 0.6 : 0 })
    ctx.restore()
    p.rect(-2.5, cy - r, 5, r * 2, mix(c.paper, wall, 0.2), { dry: 0, work: 0 })
    p.rect(-r, cy - 2.5, r * 2, 5, mix(c.paper, wall, 0.2), { dry: 0, work: 0 })
    p.oval(-10, fy + 70, 150, 42, beam, { alpha: day ? 0.34 : 0.14, rough: 4 })
  }

  // the wall to the left: shelves, or a ladder and crates
  const sx = at(g, -640, -330, -262)
  if (v === 0) {
    const wide = at(g, 300, 116, 60)
    for (const [k, y] of [fy - 260, fy - 180, fy - 100].entries()) {
      p.rect(sx, y, wide, 9, c.wood, { width: 5, dry: 0.4 })
      p.rect(sx, y + 9, wide, 5, c.ink, { alpha: 0.25, dry: 0, work: 0 })
      let x = sx + 8
      while (x < sx + wide - 46) {
        const kind = p.r()
        if (kind < 0.4) x = books(p, c, x, y, 5, [c.coral, c.fern, c.paper, c.slate, c.ochre], { h: 50, max: sx + wide - 6 }) + 6
        else if (kind < 0.72) {
          p.rect(x, y - 38, 54, 38, p.pick([c.pale, c.stone, c.sage]), { width: 8, dry: 0 })
          p.rect(x + 17, y - 26, 20, 9, c.paper, { dry: 0, work: 0 })
          x += 62
        } else {
          pot(p, c, x + 18, y, 24, k % 2 ? 'blade' : 'round')
          x += 48
        }
      }
    }
  } else {
    const lx = sx + at(g, 150, 8, 20)
    if (v === 1 || (v === 2 && g.shape === 'wide')) for (const s of [0, 46]) p.pull([[lx + s, fy + 30], [lx + s * 0.8 + 38, 60]], 8, c.pale, { dry: 0.1 })
    if (v === 1 || (v === 2 && g.shape === 'wide')) for (let i = 1; i < 9; i++) p.pull([[lx + i * 4.2, fy + 30 - i * 45], [lx + 45 + i * 3.4, fy + 30 - i * 45]], 6, c.wood, { dry: 0 })
    if (g.shape === 'wide')
      for (const [x, y, w] of [[-790, fy + 40, 104], [-676, fy + 46, 92], [-748, fy - 28, 96]]) {
        p.rect(x, y - 68, w, 68, c.pale, { width: 9 })
        for (const k of [0, 23, 46]) p.rect(x + 2, y - 66 + k, w - 4, 3, c.wood, { dry: 0, work: 0 })
        p.rect(x + 5, y - 68, 7, 68, c.wood, { dry: 0, dir: PI / 2, width: 4 })
        p.rect(x + w - 12, y - 68, 7, 68, c.wood, { dry: 0, dir: PI / 2, width: 4 })
      }
  }
  // the wall to the right: a board with notes, hooks with an apron and a coat
  if (g.shape !== 'phone') {
    const bx = at(g, 262, 236)
    if (v < 2) {
      const y = at(g, 116, 130)
      p.rect(bx, y, 176, 128, c.wood, { width: 6, dry: 0.2 })
      p.rect(bx + 8, y + 8, 160, 112, mix(c.pale, c.paper, 0.3), { width: 10, dry: 0 })
      for (const [dx, dy, w, h, tone] of [[18, 18, 38, 48, c.paper], [64, 24, 46, 32, c.ochre], [118, 16, 38, 44, c.paper], [28, 76, 50, 34, c.rose], [90, 66, 36, 46, c.paper], [134, 74, 26, 30, c.sage]]) {
        p.rect(bx + dx, y + dy, w, h, tone, { dry: 0, rough: 0.8, width: 8 })
        p.oval(bx + dx + w / 2, y + dy + 4, 2.6, 2.6, c.coral, { work: 0, dry: 0 })
        for (let k = 0; k < 3; k++) p.pull([[bx + dx + 6, y + dy + 13 + k * 8], [bx + dx + w - p.rand(6, 18), y + dy + 13 + k * 8]], 1.8, c.slate, { dry: 0.4, alpha: 0.6 })
      }
    }
    const hy = at(g, 300, 300)
    p.rect(bx + 10, hy - (v === 2 ? 130 : 0), 150, 9, c.wood, { width: 5 })
    for (const [k, tone] of [[34, c.coral], [92, c.slate]]) {
      const y0 = hy + 8 - (v === 2 ? 130 : 0)
      p.flat([[bx + k, y0], [bx + k + 14, y0], [bx + k + 38, y0 + 96], [bx + k + 24, y0 + 112], [bx + k - 16, y0 + 106]], tone, { dir: PI / 2, width: 9 })
      p.pull([[bx + k + 9, y0 + 14], [bx + k + 12, y0 + 100]], 3, mix(tone, c.ink, 0.35), { dry: 0.6 })
    }
  }

  // lamps
  for (const x of at(g, [-262, 0, 226], [-150, 150], [-108, 108])) if (v !== 3 || x) {
    const y = at(g, 78, 88, 104) + (v === 3 ? 30 : 0)
    if (c.lit) p.pool(x, fy - 60, 190, 90, c.lamp, { alpha: 0.07 }).flat([[x - 18, y], [x + 18, y], [x + 120, fy - 20], [x - 120, fy - 20]], c.lamp, { alpha: 0.1, dir: PI / 2, work: 0.4, rough: 3 })
    pendant(p, c, x, y, 58, c.lit)
  }

  // the long table, and what somebody was in the middle of
  const near = nearLamp(c)
  const ty = at(g, 452, 420, 336)
  const [t0, t1] = at(g, [-330, 352], [-262, 268], [-206, 212])
  chair(p, near, t1 - 92, fy + at(g, 104, 104, 90), 122, near.bark, 1)
  p.rect(t0 + 18, ty + 20, 13, p.foot - ty, near.bark, { dir: PI / 2, dry: 0, width: 6 })
  p.rect(t1 - 31, ty + 20, 13, p.foot - ty, near.bark, { dir: PI / 2, dry: 0, width: 6 })
  p.flat([[t0 + 26, ty - 12], [t1 - 26, ty - 12], [t1, ty + 12], [t0, ty + 12]], mix(near.pale, near.paper, 0.2), { width: 9, dry: 0.3 })
  p.rect(t0, ty + 12, t1 - t0, 15, near.wood, { width: 6, dry: 0.3 })
  p.rect(t0 + 30, ty + 27, t1 - t0 - 60, 9, near.ink, { alpha: 0.25, dry: 0, work: 0 })
  const tones = [near.coral, near.fern, near.slate, near.ochre]
  const spots = at(g, [-270, -176, -70, 46, 158, 262], [-206, -124, -40, 52, 132, 206], [-166, -100, -26, 44, 104, 166])
  const props = [
    (x) => stack(p, near, x, ty - 2, 66, 4 + (v % 2), tones),
    (x) => {
      p.rect(x - 13, ty - 34, 26, 32, near.sage, { width: 6, dry: 0 })
      for (let i = 0; i < 6; i++) p.pull([[x - 8 + i * 3.4, ty - 30], [x - 18 + i * 7, ty - 62 - (i % 3) * 7]], 3, p.pick([near.wood, near.coral, near.paper, near.ochre]), { dry: 0 })
    },
    (x) => {
      p.flat([[x - 46, ty + 5], [x - 34, ty - 9], [x + 44, ty - 9], [x + 40, ty + 5]], near.paper, { dry: 0, rough: 0.8 })
      p.flat([[x - 22, ty + 1], [x - 14, ty - 12], [x + 58, ty - 10], [x + 56, ty + 3]], mix(near.paper, near.ochre, 0.35), { dry: 0, rough: 0.8 })
      p.pull([[x + 2, ty - 3], [x + 36, ty - 8]], 3, near.coral, { dry: 0 })
    },
    (x) => cup(p, near, x, ty, 26, near.coral),
    (x) => pot(p, near, x, ty, 34, v % 2 ? 'round' : 'blade'),
    (x) => {
      p.rect(x - 28, ty - 38, 56, 38, near.pale, { width: 8, dry: 0 })
      p.rect(x - 32, ty - 46, 64, 12, near.wood, { width: 6, dry: 0.2 })
      p.rect(x - 12, ty - 25, 24, 10, near.paper, { dry: 0, work: 0 })
    },
  ]
  spots.forEach((x, i) => props[(i + v * 2) % 6](x))
}

/* ---------- the study room ---------- */

function study(p, c, g) {
  const fy = at(g, 486, 470, 392)
  const wall = mix(c.sage, c.paper, 0.28)
  p.rect(p.left - 10, -10, p.right - p.left + 20, fy + 20, wall, { width: 24, dir: 0.04 })
  p.rect(p.left - 10, fy - 96, p.right - p.left + 20, 100, mix(c.sage, c.ink, 0.22), { width: 14 })
  p.rect(p.left - 10, fy - 102, p.right - p.left + 20, 8, mix(c.sage, c.paper, 0.45), { width: 5, dry: 0.3 })
  boards(p, c, fy, c.wood)
  const day = !c.lit

  // a tall window
  const [wx, wy, ww, wh] = at(g, [-26, 70, 168, 300], [-20, 88, 152, 280], [-28, 88, 116, 190])
  outlook(p, c, wx, wy, ww, wh, { roofs: false })
  sash(p, c, wx, wy, ww, wh, 2, 4, mix(c.paper, wall, 0.15))
  cast(p, wx, fy + 24, ww, 180, -90, day ? c.glow : mix(c.skies[1], c.paper, 0.1), day ? 0.36 : 0.12, 2)
  for (const s of [-1, 1]) {
    const x = s < 0 ? wx - 14 : wx + ww + 14
    p.flat([[x, wy - 22], [x - s * 36, wy - 22], [x - s * 26, wy + wh * 0.5], [x + s * 6, wy + wh + 34], [x + s * 26, wy + wh + 34], [x + s * 12, wy - 22]], c.rose, { dir: PI / 2 - s * 0.08, width: 8, dry: 0.2 })
    for (const k of [6, -8]) p.pull([[x + k, wy - 16], [x + s * 10 + k * 0.6, wy + wh + 28]], 2.4, mix(c.rose, c.ink, 0.25), { dry: 0.6 })
  }
  p.rect(wx - 62, wy - 28, ww + 124, 7, c.wood, { dry: 0.2, width: 4 })

  // the bookcase, from the floor up out of the picture
  const [b0, b1] = at(g, [-600, -128], [-352, -108], [-268, -92])
  p.rect(b0, 20, b1 - b0, fy - 14, c.bark, { dir: PI / 2, width: 14, dry: 0 })
  const cols = at(g, 3, 2, 1)
  const cw = (b1 - b0) / cols
  const tones = [c.coral, c.fern, c.paper, c.slate, c.ochre, c.brick, c.rose, c.ink]
  for (let col = 0; col < cols; col++)
    for (let y = 104; y < fy - 6; y += 76) {
      const x = b0 + col * cw + 9
      p.rect(x, y - 66, cw - 16, 67, mix(c.bark, c.ink, 0.55), { dry: 0, work: 0.6 })
      const odd = p.r()
      const end = books(p, c, x + 3, y, 40, tones, { h: 58, max: x + (cw - 20) * (odd < 0.55 ? 0.62 : 0.97) })
      if (odd < 0.28) stack(p, c, end + 36, y, 50, 3, tones)
      else if (odd < 0.42) pot(p, c, end + 28, y, 22, 'blade')
      else if (odd < 0.55) {
        p.oval(end + 26, y - 26, 17, 17, c.sage, { dry: 0, width: 6 })
        p.rect(end + 22, y - 10, 8, 10, c.wood, { dry: 0, work: 0 })
      }
      p.rect(b0 + col * cw, y, cw + 8, 9, c.wood, { width: 5, dry: 0.2 })
    }
  for (let col = 0; col <= cols; col++) p.rect(b0 + col * cw, 14, 9, fy - 10, c.wood, { dir: PI / 2, width: 5, dry: 0 })
  p.rect(b0 - 8, 16, b1 - b0 + 26, 13, c.wood, { width: 6 })

  // a blackboard, wiped but not washed
  const bx = at(g, 232, 214, 156)
  const by = at(g, 104, 122, 92)
  const [bw, bh] = at(g, [204, 176], [250, 190], [190, 150])
  p.rect(bx, by, bw, bh, c.pale, { width: 7, dry: 0.2 })
  p.rect(bx + 10, by + 10, bw - 20, bh - 20, mix(c.moss, c.ink, 0.3), { width: 16, dry: 0, dir: -0.3 })
  for (let i = 0; i < 9; i++) p.pull([[bx + p.rand(26, bw * 0.5), by + p.rand(34, bh - 30)], [bx + p.rand(bw * 0.5, bw - 26), by + p.rand(30, bh - 34)]], p.rand(9, 20), c.paper, { dry: 3, alpha: 0.09 })
  const chalk = (pts) => p.pull(pts.map(([x, y]) => [bx + 26 + x, by + 28 + y]), 2.2, c.paper, { dry: 0.7, alpha: 0.75 })
  const arc = (x, y, r, a, b) => Array.from({ length: 16 }, (_, i) => [x + Math.cos(a + ((b - a) * i) / 15) * r, y + Math.sin(a + ((b - a) * i) / 15) * r])
  chalk([[0, 96], [96, 96]])
  chalk([[0, 96], [0, 14]])
  chalk([[4, 90], [22, 80], [40, 58], [60, 30], [92, 16]])
  chalk(arc(128, 54, 25, 0, 6.4))
  chalk([[128, 54], [151, 44]])
  p.rect(bx - 4, by + bh, bw + 8, 8, c.wood, { width: 4, dry: 0.3 })
  p.rect(bx + 30, by + bh - 4, 22, 5, c.paper, { dry: 0, work: 0 })

  // the desk, a lamp, an open book, a globe
  const ty = at(g, 468, 440, 348)
  const [t0, t1] = at(g, [-104, 262], [-118, 236], [-116, 196])
  chair(p, c, t0 + 74, fy + at(g, 104, 104, 90), 122, c.brick, -1)
  p.rect(t0 + 12, ty + 14, 14, p.foot, c.bark, { dir: PI / 2, dry: 0, width: 6 })
  p.rect(t1 - 118, ty + 14, 106, p.foot, mix(c.pale, c.ink, 0.12), { width: 9, dry: 0 })
  for (const k of [0, 46, 92]) {
    p.rect(t1 - 110, ty + 34 + k, 90, 40, mix(c.pale, c.paper, 0.1), { width: 8, dry: 0 })
    p.oval(t1 - 65, ty + 54 + k, 5, 4, c.iron, { work: 0, dry: 0 })
  }
  p.flat([[t0 + 20, ty - 12], [t1 - 20, ty - 12], [t1 + 6, ty + 10], [t0 - 6, ty + 10]], mix(c.pale, c.paper, 0.25), { width: 8, dry: 0.2 })
  p.rect(t0 - 6, ty + 10, t1 - t0 + 12, 13, c.wood, { width: 5, dry: 0.2 })
  const lx = t1 - at(g, 62, 58, 46)
  if (c.lit) p.pool(lx - 32, ty - 40, 150, 86, c.lamp, { alpha: 0.16 })
  p.oval(lx, ty - 2, 20, 6, c.iron, { dry: 0, work: 0 })
  p.pull([[lx, ty - 4], [lx + 20, ty - 52]], 5, c.iron, { dry: 0 })
  p.pull([[lx + 20, ty - 52], [lx - 18, ty - 98]], 5, c.iron, { dry: 0 })
  if (c.lit) p.oval(lx - 34, ty - 82, 17, 9, c.glow, { work: 0, dry: 0 })
  p.flat([[lx - 24, ty - 110], [lx - 8, ty - 98], [lx - 22, ty - 70], [lx - 58, ty - 92]], c.coral, { dir: 0.6, width: 7, dry: 0 })
  const ox = t0 + at(g, 158, 146, 134)
  for (const s of [-1, 1]) {
    p.flat([[ox, ty - 5], [ox + s * 26, ty - 15], [ox + s * 58, ty - 9], [ox + s * 64, ty + 6], [ox + s * 28, ty], [ox, ty + 8]], s < 0 ? c.paper : mix(c.paper, c.ochre, 0.3), { dry: 0, rough: 0.7, width: 9 })
    for (let k = 0; k < 3; k++) p.pull([[ox + s * 12, ty - 4 + k * 3.4], [ox + s * 50, ty - 7 + k * 3.8]], 1.3, c.slate, { dry: 0.6, alpha: 0.6 })
  }
  const gx = t0 + at(g, 48, 46, 40)
  p.pull(arc(gx, ty - 46, 34, -1.9, 1.7), 4, c.wood, { dry: 0 })
  p.oval(gx, ty - 46, 28, 28, c.slate, { dry: 0, width: 7 })
  for (const [dx, dy, l, w, a] of [[-9, -10, 24, 14, 0.4], [10, 4, 20, 16, 1.2], [-6, 14, 18, 9, -0.2]]) p.dab(gx + dx, ty - 46 + dy, l, w, a, c.sage)
  p.rect(gx - 3, ty - 14, 6, 12, c.wood, { dry: 0, work: 0 })
  p.oval(gx, ty - 2, 19, 5, c.wood, { dry: 0, work: 0 })
}

/* ---------- the work table, and the things on it ---------- */

// Ten things anybody might have on a table. A project is given the one that has its number.
const THINGS = [
  // a parcel tied with string
  (p, c) => {
    p.rect(-46, -62, 92, 62, c.pale, { width: 10, dry: 0 })
    p.flat([[-46, -62], [-36, -76], [54, -76], [46, -62]], mix(c.pale, c.paper, 0.3), { dry: 0, width: 7 })
    p.flat([[46, -62], [54, -76], [54, -12], [46, 0]], c.wood, { dry: 0, dir: PI / 2, width: 7 })
    p.rect(-4, -62, 5, 62, c.coral, { dry: 0, work: 0 })
    p.pull([[-3, -62], [8, -76]], 5, c.coral, { dry: 0 })
    p.rect(-46, -34, 92, 4.5, c.coral, { dry: 0, work: 0 })
    for (const s of [-1, 1]) p.pull([[2, -70], [2 + s * 14, -84], [2 + s * 22, -74], [2, -69]], 3, c.coral, { dry: 0 })
  },
  // rolls of paper in a jar
  (p, c) => {
    for (const [x, top, lean, tone] of [[-18, -116, -12, c.paper], [0, -128, 2, c.ochre], [18, -110, 14, c.paper]]) {
      p.flat([[x - 9, -40], [x + 9, -40], [x + 9 + lean, top], [x - 9 + lean, top]], tone, { dir: PI / 2, width: 6, dry: 0 })
      p.oval(x + lean, top, 9, 4.5, mix(tone, c.ink, 0.3), { dry: 0, work: 0 })
    }
    p.flat([[-32, -58], [32, -58], [28, 0], [-28, 0]], c.sage, { dry: 0, width: 9 })
    p.rect(-32, -46, 64, 6, c.fern, { dry: 0, work: 0 })
  },
  // a stack of books
  (p, c) => {
    const y = stack(p, c, 0, 0, 96, 5, [c.coral, c.fern, c.ochre, c.slate, c.brick])
    p.flat([[-30, y], [34, y - 5], [38, y - 13], [-28, y - 9]], c.paper, { dry: 0, rough: 0.7 })
  },
  // a small wooden model of a tower
  (p, c) => {
    p.rect(-40, -10, 80, 10, c.wood, { dry: 0 })
    for (const x of [-26, 20]) p.rect(x, -56, 7, 48, c.pale, { dry: 0, work: 0.4, dir: PI / 2 })
    p.pull([[-22, -12], [22, -54]], 4, c.pale, { dry: 0 })
    p.pull([[22, -12], [-22, -54]], 4, c.pale, { dry: 0 })
    p.rect(-36, -66, 72, 10, c.wood, { dry: 0 })
    p.rect(-22, -96, 44, 30, c.pale, { dry: 0, width: 7 })
    p.flat([[-32, -94], [0, -122], [32, -94]], c.coral, { dry: 0, width: 7 })
    p.rect(-6, -88, 12, 14, c.ink, { dry: 0, work: 0 })
  },
  // a tin with a lid
  (p, c) => {
    p.rect(-36, -72, 72, 72, c.coral, { width: 10, dry: 0 })
    p.rect(-36, -48, 72, 26, c.paper, { dry: 0, width: 8 })
    p.oval(0, -35, 9, 9, c.sage, { dry: 0, work: 0 })
    p.rect(-40, -84, 80, 14, mix(c.coral, c.ink, 0.3), { dry: 0, width: 6 })
    p.oval(0, -84, 40, 7, mix(c.coral, c.paper, 0.2), { dry: 0, work: 0.3 })
  },
  // a framed picture on its stand
  (p, c) => {
    p.pull([[20, -80], [42, -2]], 6, c.bark, { dry: 0 })
    p.flat([[-50, -2], [44, -2], [38, -92], [-44, -92]], c.wood, { width: 7, dry: 0 })
    p.flat([[-41, -11], [35, -11], [30, -83], [-36, -83]], c.paper, { dry: 0, width: 9 })
    p.flat([[-38, -13], [33, -13], [31, -42], [8, -56], [-12, -38], [-37, -48]], c.sage, { dry: 0, width: 7 })
    p.oval(14, -68, 8, 8, c.coral, { dry: 0, work: 0 })
  },
  // a lantern
  (p, c) => {
    p.pull([[-16, -92], [-10, -118], [10, -118], [16, -92]], 3.5, c.iron, { dry: 0 })
    p.rect(-26, -84, 52, 72, mix(c.glow, c.lamp, 0.35), { dry: 0, work: 0.5 })
    p.dab(0, -44, 34, 14, -PI / 2, c.base.coral)
    p.dab(0, -40, 20, 7, -PI / 2, c.glow)
    for (const x of [-30, -3, 24]) if (x !== -3) p.rect(x, -86, 6, 78, c.iron, { dry: 0, work: 0 })
    p.flat([[-34, -84], [34, -84], [14, -100], [-14, -100]], c.iron, { dry: 0 })
    p.rect(-34, -12, 68, 12, c.iron, { dry: 0 })
  },
  // a teapot
  (p, c) => {
    p.pull([[36, -58], [62, -58], [60, -26], [34, -20]], 8, c.fern, { dry: 0 })
    p.flat([[-32, -28], [-66, -58], [-56, -64], [-26, -48]], c.fern, { dry: 0, width: 6 })
    p.oval(0, -36, 44, 36, c.sage, { width: 9, dry: 0 })
    p.oval(0, -68, 24, 7, c.fern, { dry: 0, work: 0 })
    p.oval(0, -78, 6, 6, c.coral, { dry: 0, work: 0 })
    p.rect(-26, -5, 52, 5, c.fern, { dry: 0, work: 0 })
  },
  // a case with a handle
  (p, c) => {
    p.pull([[-16, -72], [-14, -86], [14, -86], [16, -72]], 6, c.bark, { dry: 0 })
    p.rect(-56, -72, 112, 72, c.brick, { width: 10, dry: 0 })
    for (const x of [-38, 28]) p.rect(x, -72, 11, 72, c.pale, { dry: 0, dir: PI / 2, width: 5 })
    p.rect(-56, -46, 112, 4, mix(c.brick, c.ink, 0.45), { dry: 0, work: 0 })
    for (const x of [-37, 29]) p.rect(x, -50, 9, 11, c.lamp, { dry: 0, work: 0 })
  },
  // three bottles
  (p, c) => {
    for (const [x, w, h, tone] of [[-28, 13, 92, c.fern], [2, 15, 72, c.slate], [32, 12, 104, c.ochre]]) {
      p.flat([[x - w, 0], [x + w, 0], [x + w, -h * 0.6], [x + 5, -h * 0.76], [x + 5, -h], [x - 5, -h], [x - 5, -h * 0.76], [x - w, -h * 0.6]], tone, { dir: PI / 2, width: 7, dry: 0 })
      p.rect(x - w + 4, -h * 0.55, 3, h * 0.42, c.paper, { alpha: 0.5, dry: 0, work: 0 })
    }
  },
]

export const THING_COUNT = THINGS.length

// where the four things stand, as [x, y] of their feet, and how large they are
export function slots(shape, count) {
  const base = { wide: 402, tablet: 372, phone: 262 }[shape]
  const gap = { wide: 168, tablet: 152, phone: 116 }[shape]
  const size = { wide: 1.25, tablet: 1.12, phone: 0.82 }[shape]
  return Array.from({ length: count }, (_, i) => [(i - (count - 1) / 2) * gap + (shape === 'wide' ? 56 : 0), base + (i % 2 ? 0 : 1) * 20 * size, size])
}

function table(p, c, g, { things = [], chosen = -1 }) {
  const back = at(g, 366, 336, 232)
  const near = nearLamp(c)
  const wall = mix(c.slate, c.ink, c.lit ? 0.35 : 0.1)
  p.rect(p.left - 10, -10, p.right - p.left + 20, back + 20, wall, { width: 24, dir: 0.05 })
  // a shelf high up, and tools on nails under it
  const sy = at(g, 132, 150, 112)
  const from = at(g, p.left, p.left, p.left)
  if (g.shape !== 'phone') {
    p.rect(from, sy, p.right - from, 11, c.wood, { width: 6 })
    p.rect(from, sy + 11, p.right - from, 9, c.ink, { alpha: 0.35, dry: 0, work: 0 })
    let x = from + 26
    while (x < p.right - 20) {
      if (Math.abs(x) > 96) {
        const k = p.r()
        if (k < 0.34) {
          const [w, h] = [p.rand(26, 40), p.rand(40, 62)]
          p.rect(x, sy - h, w, h, p.pick([c.sage, c.fern, c.pale, c.brick]), { dry: 0, width: 8 })
          p.rect(x - 2, sy - h - 7, w + 4, 9, c.bark, { dry: 0, work: 0 })
        } else if (k < 0.6) books(p, c, x, sy, 4, [c.coral, c.ochre, c.paper, c.slate], { h: 54 })
        else if (k < 0.8) p.rect(x, sy - 34, 56, 34, c.pale, { dry: 0, width: 8 })
        else pot(p, c, x + 18, sy, 24, 'blade')
      }
      x += p.rand(58, 92)
    }
  }
  const nail = at(g, [-720, -600, -480, -360, 300, 400], [-270, -196, 210, 282], [-196, 196])
  nail.forEach((x, i) => {
    const y = at(g, 176, 188, 92)
    const m = c.pale
    if (i % 3 === 0) {
      p.pull([[x, y], [x, y + 92]], 8, m, { dry: 0.2 })
      p.flat([[x - 24, y + 70], [x + 24, y + 70], [x + 20, y + 98], [x - 20, y + 98]], c.iron, { dry: 0 })
    } else if (i % 3 === 1) {
      p.pull([[x - 14, y], [x + 16, y + 88]], 5, c.stone, { dry: 0 })
      p.pull([[x + 14, y], [x - 16, y + 88]], 5, c.stone, { dry: 0 })
      for (const s of [-1, 1]) p.oval(x + s * 17, y + 96, 11, 13, c.coral, { dry: 0, work: 0 })
    } else {
      p.flat([[x - 5, y], [x + 5, y], [x + 5, y + 78], [x - 5, y + 78]], m, { dir: PI / 2, dry: 0 })
      p.rect(x - 10, y + 76, 20, 32, c.ochre, { dry: 1, dir: PI / 2 })
    }
  })

  // lamplight on the wall, then the table
  const ly = at(g, 92, 108, 88)
  const warm = c.lamp
  const mx = at(g, 56, 0, 0)
  const reach = at(g, 430, 330, 260)
  p.flat([[mx - 34, ly], [mx + 34, ly], [mx + reach, back + 8], [mx - reach, back + 8]], warm, { alpha: 0.13, work: 0.4, dir: PI / 2, rough: 3 })
  p.flat([[mx - 28, ly], [mx + 28, ly], [mx + reach * 0.62, back + 8], [mx - reach * 0.62, back + 8]], warm, { alpha: 0.15, work: 0.4, dir: PI / 2, rough: 3 })
  const top = mix(c.wood, c.ink, 0.12)
  p.rect(p.left - 10, back, p.right - p.left + 20, p.foot - back + 20, top, { width: 26, dir: 0.01 })
  for (let i = 1; i < 6; i++) p.pull([[p.left, back + i * i * 13], [p.right, back + i * i * 13 + 3]], 2.4, mix(top, c.ink, 0.45), { dry: 0.8, alpha: 0.7 })
  p.rect(p.left - 10, back - 3, p.right - p.left + 20, 7, mix(top, c.paper, 0.22), { width: 5 })
  const place = slots(g.shape, things.length)
  p.oval(mx, back + at(g, 74, 78, 70), reach * 1.08, at(g, 92, 92, 84), near.wood, { alpha: 0.6, rough: 4, width: 20 })
  p.oval(mx, back + at(g, 70, 74, 66), reach * 0.76, at(g, 62, 64, 58), near.pale, { alpha: 0.75, rough: 4, width: 20 })
  pendant(p, c, mx, ly, at(g, 104, 96, 84), true)
  p.oval(mx, ly + 4, 22, 9, c.glow, { dry: 0, work: 0 })

  // odds and ends of working: shavings, a rule, a pencil
  const oy = back + at(g, 150, 150, 120)
  p.flat([[mx - 300, oy + 30], [mx - 96, oy + 10], [mx - 92, oy + 22], [mx - 296, oy + 43]], c.ochre, { dry: 0, dir: -0.1, width: 6 })
  for (let i = 0; i < 12; i++) p.pull([[mx - 292 + i * 16, oy + 31 - i * 1.6], [mx - 291 + i * 16, oy + 37 - i * 1.6]], 1.6, c.ink, { dry: 0 })
  p.pull([[mx + 90, oy + 6], [mx + 164, oy + 26]], 6, c.coral, { dry: 0 })
  p.pull([[mx + 164, oy + 26], [mx + 176, oy + 29]], 4, c.pale, { dry: 0 })
  for (let i = 0; i < 9; i++) p.pull(Array.from({ length: 8 }, (_, k) => [mx + 10 + i * 9 + Math.cos(k * 0.8) * 7, oy + 30 + (i % 3) * 9 + Math.sin(k * 0.8) * 5]), 2.4, c.pale, { dry: 0.3 })

  const { ctx } = p
  const draw = (n, lit) => {
    const [x, y, size] = place[n]
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(size, size)
    p.oval(8, 1, 60, 11, c.ink, { alpha: lit ? 0.5 : 0.42, dry: 0, work: 0, rough: 2 })
    THINGS[things[n] % THINGS.length](p, near)
    ctx.restore()
  }
  things.forEach((_, n) => n !== chosen && draw(n))
  if (chosen >= 0 && chosen < things.length) {
    // the one that was asked about keeps the light, and the others step back into the dark
    ctx.save()
    ctx.globalAlpha = 0.5
    ctx.fillStyle = c.ink
    ctx.fillRect(p.left - 20, -20, p.right - p.left + 40, p.foot + 40)
    ctx.restore()
    const [x, y, size] = place[chosen]
    p.flat([[x - 26, -10], [x + 26, -10], [x + 128 * size, y + 6], [x - 128 * size, y + 6]], warm, { alpha: 0.2, work: 0.4, dir: PI / 2, rough: 3 })
    p.oval(x, y + 2, 130 * size, 26 * size, warm, { alpha: 0.6, rough: 3, width: 9 })
    p.oval(x, y + 1, 88 * size, 17 * size, c.glow, { alpha: 0.55, rough: 3, width: 9 })
    draw(chosen, true)
  }
}

/* ---------- a window at night, from inside ---------- */

function nightWindow(p, c, g, { thing = -1 }) {
  const sill = at(g, 452, 452, 304)
  const wall = mix(mix(c.slate, c.rose, 0.18), c.ink, c.lit ? 0.3 : 0.05)
  p.rect(p.left - 10, -10, p.right - p.left + 20, p.foot + 20, wall, { width: 26, dir: 0.05 })
  // a stripe in the paper on the wall
  for (let x = Math.ceil(p.left / 46) * 46; x < p.right; x += 46) p.pull([[x, -10], [x, p.foot]], 13, mix(wall, c.rose, 0.09), { dry: 0.3, alpha: 0.7 })
  const [x0, w, y0] = at(g, [-236, 472, 62], [-216, 432, 92], [-172, 344, 84])
  const h = sill - y0
  outlook(p, c, x0, y0, w, h, { lights: 0.75 })
  const { ctx } = p
  ctx.save()
  ctx.beginPath()
  ctx.rect(x0, y0, w, h)
  ctx.clip()
  if (c.time === 'night' || c.time === 'dusk') {
    for (let i = 0; i < 34; i++) p.dab(p.rand(x0, x0 + w), p.rand(y0, y0 + h * 0.5), p.rand(2, 4.4), p.rand(2, 4), p.rand(3), c.glow)
    const [mx, my, r] = [x0 + w * 0.7, y0 + h * 0.27, at(g, 34, 32, 24)]
    p.pool(mx, my, r * 2.6, r * 2.6, c.glow, { alpha: 0.09 })
    p.oval(mx, my, r, r, c.glow, { work: 0.4, dry: 0, width: 8 })
    for (const [dx, dy, s] of [[-0.3, -0.2, 0.3], [0.25, 0.3, 0.22]]) p.dab(mx + dx * r, my + dy * r, r * s * 2, r * s, 0.5, mix(c.glow, c.far, 0.3))
    for (const [cx, cy, cw] of [[0.24, 0.3, 150], [0.86, 0.42, 120]]) p.pull([[x0 + w * cx - cw / 2, y0 + h * cy], [x0 + w * cx, y0 + h * cy - 6], [x0 + w * cx + cw / 2, y0 + h * cy + 3]], 13, mix(c.skies[2], c.skies[1], 0.4), { dry: 2.6, alpha: 0.7 })
  }
  ctx.restore()
  sash(p, c, x0, y0, w, h, g.shape === 'phone' ? 2 : 3, 2, mix(c.paper, wall, 0.45))
  p.rect(x0 - 44, sill + 6, w + 88, 20, mix(c.paper, wall, 0.38), { width: 7 })
  p.rect(x0 - 34, sill + 26, w + 68, 8, c.ink, { alpha: 0.4, dry: 0, work: 0 })
  // curtains
  const cloth = mix(c.coral, c.ink, 0.22)
  for (const s of [-1, 1]) {
    const x = s < 0 ? x0 - 8 : x0 + w + 8
    const wide = at(g, 92, 74, 56)
    p.flat([[x + s * wide, y0 - 34], [x - s * 44, y0 - 34], [x - s * 34, y0 + h * 0.4], [x + s * 6, y0 + h * 0.72], [x - s * 6, sill + 120], [x + s * wide, sill + 120]], cloth, { dir: PI / 2, width: 11, dry: 0.2 })
    for (const k of [0.1, 0.4, 0.7]) p.pull([[x - s * 30 + s * wide * k * 1.3, y0 - 28], [x + s * (8 + wide * k * 0.8), y0 + h * 0.7], [x + s * (4 + wide * k * 0.9), sill + 112]], 4, mix(cloth, c.ink, 0.4), { dry: 0.6 })
    p.rect(x + (s < 0 ? -wide : 2), y0 + h * 0.7, wide - 2, 9, c.lamp, { dry: 0.2, width: 4 })
  }
  p.rect(x0 - 130, y0 - 42, w + 260, 9, c.pale, { dry: 0.3, width: 5 })

  // the sill
  const s = at(g, 1.15, 1.1, 0.84)
  pot(p, c, x0 + 58 * s, sill + 14, 42 * s, 'blade')
  const cx = x0 + w * at(g, 0.36, 0.36, 0.4)
  cup(p, c, cx, sill + 15, 34 * s, c.paper)
  steam(p, cx, sill - 18 * s, c.paper)
  if (thing >= 0) {
    ctx.save()
    ctx.translate(x0 + w * 0.68, sill + 16)
    ctx.scale(s, s)
    p.pool(0, -40, 120, 100, c.lamp, { alpha: 0.12 })
    p.oval(6, 1, 58, 8, c.ink, { alpha: 0.5, dry: 0, work: 0 })
    THINGS[thing % THINGS.length](p, nearLamp(c))
    ctx.restore()
  } else {
    stack(p, c, x0 + w * 0.78, sill + 16, 84 * s, 3, [c.coral, c.ochre, c.fern])
  }

  // the room on this side: a lamp and the back of an armchair, a picture
  if (g.shape === 'wide') {
    const ax = x0 - 250
    const warm = nearLamp(c)
    p.pool(ax - 70, 262, 330, 262, c.lamp, { alpha: 0.085, steps: 4 })
    p.pull([[ax - 70, 250], [ax - 70, p.foot]], 6, c.iron, { dry: 0 })
    p.oval(ax - 70, 252, 46, 9, c.glow, { dry: 0, work: 0 })
    p.flat([[ax - 104, 176], [ax - 36, 176], [ax - 14, 250], [ax - 126, 250]], c.lamp, { width: 9, dry: 0.2 })
    p.rect(ax - 330, 120, 128, 96, warm.wood, { width: 7, dry: 0.2 })
    p.rect(ax - 320, 130, 108, 76, warm.paper, { width: 9, dry: 0 })
    p.flat([[ax - 318, 204], [ax - 214, 204], [ax - 214, 176], [ax - 250, 160], [ax - 284, 180], [ax - 318, 168]], warm.sage, { dry: 0, width: 7 })
    const seat = mix(warm.fern, c.ink, 0.3)
    p.flat([[ax - 30, 610], [ax - 30, 400], [ax - 8, 356], [ax + 70, 346], [ax + 134, 364], [ax + 150, 410], [ax + 150, 610]], seat, { dir: PI / 2, width: 12, rough: 1.6 })
    p.flat([[ax - 60, 640], [ax - 62, 474], [ax - 30, 456], [ax - 8, 476], [ax - 4, 640]], mix(seat, c.paper, 0.1), { dir: PI / 2, width: 10 })
    p.flat([[ax + 128, 640], [ax + 124, 476], [ax + 152, 456], [ax + 180, 474], [ax + 180, 640]], mix(seat, c.ink, 0.25), { dir: PI / 2, width: 10 })
    const rx = x0 + w + 134
    p.rect(rx, 150, 96, 122, c.wood, { width: 7, dry: 0.2 })
    p.rect(rx + 10, 160, 76, 102, mix(c.paper, c.rose, 0.3), { width: 9, dry: 0 })
    p.oval(rx + 48, 202, 20, 20, c.coral, { dry: 0, work: 0.4 })
    p.rect(rx + 12, 224, 72, 36, c.slate, { dry: 0, width: 7 })
  }
}

/* ---------- ---------- */

const DRAW = { doorway, workplace, study, table, street, window: nightWindow }

// The frame for a canvas of w x h pixels whose text box starts `clear` pixels from the top.
export function frame(w, h, clear) {
  const shape = w / clear < 0.95 ? 'phone' : w / clear < 1.25 ? 'tablet' : 'wide'
  const scale = clear / 630
  const focus = shape === 'wide' ? 0.63 : 0.5
  return { shape, scale, left: (-w * focus) / scale, right: (w * (1 - focus)) / scale, foot: h / scale, focus }
}

export function paint(canvas, { place, time, colors, ratio, clear, mirror, seed = 11, ...options }) {
  const [w, h] = [canvas.width / ratio, canvas.height / ratio]
  const g = frame(w, h, clear)
  const ctx = canvas.getContext('2d')
  const k = g.scale * ratio
  ctx.setTransform(1, 0, 0, 1, 0, 0)
  ctx.clearRect(0, 0, canvas.width, canvas.height)
  if (mirror) ctx.setTransform(-k, 0, 0, k, canvas.width * (1 - g.focus), 0)
  else ctx.setTransform(k, 0, 0, k, canvas.width * g.focus, 0)
  const p = new Gouache(ctx, { ...g, seed })
  const c = mixPaint(colors, TIMES.includes(time) ? time : 'day')
  DRAW[place](p, c, g, options)
  if (!options.only) p.finish()
  return g
}
