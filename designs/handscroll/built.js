// What people have put up in the landscape: rest houses, workshops, a study hut, boats, a road.
import { curve, dabs, drift, line, patch, stroke, veil, wash } from './ink'

const thatch = (r, [ax, ay], [bx, by], [cx, cy], [dx, dy], n, tone) =>
  Array.from({ length: n }, (_, i) => {
    const q = (i + 0.5) / n
    const a = [ax + (bx - ax) * q, ay + (by - ay) * q]
    const b = [dx + (cx - dx) * q, dy + (cy - dy) * q]
    const l = r.in(0.55, 0.95)
    return stroke(line([a, [a[0] + (b[0] - a[0]) * l, a[1] + (b[1] - a[1]) * l]], 0.5), r.in(0.5, 0.9), tone * r.in(0.35, 0.6), { shape: 'flick', dry: 0.55, fine: i % 2 === 1 })
  })

// A roof with slightly hanging eaves. x is its middle, y the level of the eaves.
function roof(r, x, y, w, h, tone, { hip = 0.26, shade = 0.42 } = {}) {
  const l = x - w / 2
  const e = x + w / 2
  const a = [l + w * hip, y - h]
  const b = [e - w * hip, y - h]
  const sag = h * 0.12
  const side = (p, q, d) => curve([p, [(p[0] + q[0]) / 2 + d * w * 0.03, (p[1] + q[1]) / 2 + sag], q], 0.5)
  const left = side(a, [l, y], -1)
  const right = side(b, [e, y], 1)
  const eave = curve([[l - 0.3, y - 0.3], [x, y + sag * 0.7], [e + 0.3, y - 0.3]], 0.6)
  const shape = [...left.slice().reverse(), ...right, ...eave.slice().reverse()]
  return {
    under: [veil(shape, 1, 'flat'), wash(shape, shade * tone, { fade: 'flat', rim: 0.3 })],
    lines: [
      stroke(line([[a[0] - 0.8, a[1] - 0.2], [x, a[1] + 0.25], [b[0] + 0.8, b[1] - 0.2]], 0.5), 1.15, 0.96 * tone, { shape: 'press' }),
      stroke(left, 0.7, 0.92 * tone, { shape: 'lift' }),
      stroke(right, 0.7, 0.92 * tone, { shape: 'lift' }),
      ...thatch(r, a, b, [e, y], [l, y], Math.round(w / 1.5), tone),
      stroke(eave, 0.85, 0.95 * tone, { shape: 'press' }),
    ],
  }
}
const post = (x, y0, y1, tone, w = 0.55) => stroke(line([[x, y0], [x + 0.1, y1]], 0.6), w, 0.88 * tone, { shape: 'lift' })
const box = (x0, y0, x1, y1) => line([[x0, y0], [x1, y0], [x1, y1], [x0, y1], [x0, y0]], 1.5)

// A rest house by the road: a roof on posts with a bench, open to the weather. Smoke when somebody is still there.
export function restHouse(r, { x, y, s = 1, tone = 1, smoke = false, form = 0 }) {
  const w = [17, 14, 19][form % 3] * s
  const eaves = y - 7.6 * s
  const top = roof(r, x, eaves, w, [5.6, 6.6, 5][form % 3] * s, tone, { hip: [0.26, 0.36, 0.2][form % 3] })
  const half = w * 0.38
  const marks = [veil(box(x - half, eaves, x + half, y), 0.96, 'flat')]
  if (form % 3 !== 1) marks.push(wash(box(x - half, eaves + 0.5, x - half * 0.2, y - 0.6 * s), 0.16 * tone, { fade: 'flat', rim: 0 }))
  marks.push(...top.under)
  const posts = form % 3 === 1 ? [-1, 1] : [-1, -0.34, 0.34, 1]
  marks.push(...posts.map((p) => post(x + p * half, eaves + 0.6, y, tone, 0.62 * s)))
  marks.push(stroke(line([[x - half - 1.4 * s, y + 0.1], [x + half + 1.6 * s, y]], 0.6), 0.8 * s, 0.85 * tone, { shape: 'press' }))
  marks.push(stroke(line([[x - half * 0.95, y - 2.5 * s], [x + half * 0.3, y - 2.5 * s]], 0.6), 0.5 * s, 0.8 * tone, { shape: 'lift' }))
  marks.push(...top.lines)
  if (smoke) {
    const up = curve([[x + w * 0.16, eaves - 6.4 * s], [x + w * 0.24, eaves - 11 * s], [x + w * 0.1, eaves - 15 * s], [x + w * 0.3, eaves - 20 * s], [x + w * 0.24, eaves - 25 * s]], 0.7)
    marks.push(stroke(up, 1.1 * s, 0.32, { shape: 'flick', dry: 0.5 }), stroke(up.map(([a, b]) => [a + 1.1, b + 0.6]), 0.6 * s, 0.26, { shape: 'flick', dry: 0.6, fine: true }))
  }
  return patch(marks, { time: 1.8 })
}

// The road is bare paper between two broken lines, with a few stepping dots. It is painted a stretch at a time.
const STRETCH = 46
export function road(r, pts, { width = 3.4, tone = 0.6 } = {}) {
  const way = curve(pts, 1.2)
  const marks = []
  for (let i = 0; i < way.length - 1; i += STRETCH) {
    const part = way.slice(i, i + STRETCH + 1)
    if (part.length > 1) marks.push({ ...veil([...part.map(([x, y]) => [x, y - 1.9]), ...part.map(([x, y]) => [x, y + 3.4]).reverse()], 0.9, 'flat'), order: i })
  }
  for (const d of [-1, 1]) {
    const edge = way.map(([x, y], i) => [x + 0.5 * drift(i * 0.2 + d), y + (d * width) / 2 * (0.82 + 0.3 * drift(i * 0.11 + d * 9))])
    const n = edge.length
    let i = 0
    while (i < n - 4) {
      const l = Math.floor(r.in(9, 26))
      const part = edge.slice(i, Math.min(n, i + l))
      if (part.length > 3) marks.push({ ...stroke(part, d > 0 ? 0.72 : 0.5, tone * (d > 0 ? 1 : 0.75), { shape: 'lift', dry: 0.4 }), order: i })
      i += l + Math.floor(r.in(1, 7))
    }
  }
  for (let i = 3; i < way.length; i += Math.floor(r.in(4, 10))) marks.push({ ...dabs([[way[i][0], way[i][1] + r.in(-0.6, 0.8), r.in(0.22, 0.42), 0, 0.6]], tone * 0.7, { fine: true }), order: i })
  marks.sort((a, b) => a.order - b.order)
  const out = []
  for (let i = 0; i < way.length; i += STRETCH) {
    const some = marks.filter((m) => m.order >= i && m.order < i + STRETCH)
    if (some.length) out.push(patch(some, { time: 1.5 }))
  }
  return out
}

// A workshop at the water's edge, on posts, with a landing. Five plain shapes take turns; none says what is made there.
export function workshop(r, { x, y, form = 0, tone = 1 }) {
  const w = [27, 23, 30, 22, 26][form % 5]
  const tall = [9.5, 13, 8.5, 10.5, 9][form % 5]
  const eaves = y - tall
  const half = w * 0.4
  const under = [veil(box(x - half, eaves, x + half, y), 1, 'flat'), wash(box(x - half, eaves + 0.6, x + half, y), 0.12 * tone, { fade: 'flat', rim: 0 })]
  const lines = []
  const add = (part) => { under.push(...part.under); lines.push(...part.lines) }
  if (form % 5 === 1) add(roof(r, x, eaves + 6.2, w * 1.1, 3, tone, { hip: 0.12, shade: 0.3 })) // a lower roof under the upper one
  if (form % 5 === 2) {
    under.push(veil(box(x + half, eaves + 3, x + half + 10, y), 1, 'flat'))
    add(roof(r, x + half + 5, eaves + 3.4, 14, 3.6, tone, { hip: 0.18 }))
    lines.push(post(x + half + 10, eaves + 4, y, tone))
  }
  add(roof(r, x, eaves, w, [7, 5.4, 6, 8, 6.6][form % 5], tone, { hip: [0.2, 0.24, 0.17, 0.32, 0.14][form % 5] }))
  // walls: posts, a dark doorway, a window of slats
  lines.push(post(x - half, eaves + 0.6, y, tone, 0.75), post(x + half, eaves + 0.6, y, tone, 0.75), post(x - half * 0.25, eaves + 0.8, y, tone))
  const door = form % 2 ? x + half * 0.42 : x - half * 0.64
  under.push(wash(box(door - 2, y - Math.min(7, tall - 1.6), door + 2, y), 0.62 * tone, { fade: 'flat', rim: 0.2 }))
  const win = form % 2 ? x - half * 0.62 : x + half * 0.36
  for (let i = 0; i < 5; i++) lines.push(stroke(line([[win - 2.6 + i * 1.3, y - tall * 0.66], [win - 2.6 + i * 1.3, y - tall * 0.3]], 0.5), 0.35, 0.8 * tone, { shape: 'even' }))
  for (const q of [0.68, 0.28]) lines.push(stroke(line([[win - 3.2, y - tall * q], [win + 3.2, y - tall * q]], 0.6), 0.4, 0.85 * tone, { shape: 'even' }))
  // the landing and its legs in the water
  lines.push(stroke(line([[x - w * 0.56, y + 0.2], [x + w * 0.66, y]], 0.7), 1.05, 0.92 * tone, { shape: 'press' }))
  lines.push(stroke(line([[x - w * 0.52, y + 1.5], [x + w * 0.62, y + 1.3]], 0.7), 0.45, 0.7 * tone, { shape: 'lift', dry: 0.3 }))
  for (const q of [-0.5, -0.2, 0.1, 0.38, 0.6]) lines.push(post(x + w * q, y + 1, y + r.in(6, 8.4), tone * 0.9, 0.6))
  if (form % 5 === 3) for (let i = 0; i < 4; i++) lines.push(stroke(curve([[x + w * 0.5, y - 9], [x + w * 0.5 + 3 + i, y - 8.2], [x + w * 0.5 + 9, y - 9.4]], 0.5).map(([a, b]) => [a, b + i * 1.7]), 0.35, 0.6 * tone, { fine: i > 1 })) // lines hung between two poles
  if (form % 5 === 3) lines.push(post(x + w * 0.5 + 9, y - 11, y, tone))
  return patch([...under, ...lines], { time: 2.4 })
}

export function studyHut(r, { x, y, s = 1, tone = 1 }) {
  const w = 20 * s
  const eaves = y - 8 * s
  const half = w * 0.36
  const top = roof(r, x, eaves, w, 7.4 * s, tone, { hip: 0.34 })
  const marks = [veil(box(x - half, eaves, x + half, y), 1, 'flat'), wash(box(x - half, eaves + 0.6, x + half, y), 0.1, { fade: 'flat', rim: 0 }), ...top.under]
  for (const p of [-1, -0.4, 0.4, 1]) marks.push(post(x + p * half, eaves + 0.6, y, tone, 0.65 * s))
  // an open front: a low desk with a book on it
  marks.push(stroke(line([[x - half * 0.3, y - 2.6 * s], [x + half * 0.34, y - 2.6 * s]], 0.4), 0.75 * s, 0.9 * tone, { shape: 'even' }))
  marks.push(post(x - half * 0.24, y - 2.4 * s, y - 0.4, tone, 0.4), post(x + half * 0.28, y - 2.4 * s, y - 0.4, tone, 0.4))
  marks.push(stroke(curve([[x - 1.5 * s, y - 3.5 * s], [x - 0.7 * s, y - 3.8 * s], [x, y - 3.3 * s], [x + 0.7 * s, y - 3.8 * s], [x + 1.5 * s, y - 3.5 * s]], 0.3), 0.42 * s, 0.9 * tone, { shape: 'even' }))
  marks.push(stroke(line([[x - half - 2 * s, y + 0.2], [x + half + 2 * s, y]], 0.6), 0.9 * s, 0.9 * tone, { shape: 'press' }), ...top.lines)
  return patch(marks, { time: 2.2 })
}

export function boat(r, { x, y, s = 1, tone = 1, sail = false }) {
  const hull = curve([[x - 9 * s, y - 1.6 * s], [x - 5 * s, y + 0.9 * s], [x + 3 * s, y + 1.1 * s], [x + 9.5 * s, y - 2 * s]], 0.5)
  const deck = curve([[x - 9 * s, y - 1.6 * s], [x, y - 0.4 * s], [x + 9.5 * s, y - 2 * s]], 0.5)
  const shape = [...hull, ...deck.slice().reverse()]
  const marks = [veil(shape, 1, 'flat'), wash(shape, 0.4 * tone, { fade: 'flat', rim: 0 }), stroke(hull, 0.95 * s, 0.94 * tone, { shape: 'press' }), stroke(deck, 0.45 * s, 0.85 * tone, { shape: 'lift' })]
  if (sail) {
    marks.push(post(x + s, y - 0.6 * s, y - 15 * s, tone, 0.5 * s))
    const cloth = curve([[x + 1.4 * s, y - 14.6 * s], [x + 6.4 * s, y - 10 * s], [x + 6.8 * s, y - 3.4 * s], [x + 1.4 * s, y - 2.8 * s]], 0.7)
    marks.push(wash(cloth, 0.16 * tone, { fade: 'flat', rim: 0.6 }), stroke(cloth, 0.4 * s, 0.75 * tone, { shape: 'lift' }))
  } else {
    const hood = curve([[x - 5 * s, y - 0.8 * s], [x - 4.7 * s, y - 3 * s], [x - 0.6 * s, y - 3.7 * s], [x + 3.4 * s, y - 3.1 * s], [x + 3.7 * s, y - 0.8 * s]], 0.5)
    marks.push(wash(hood, 0.5 * tone, { fade: 'flat', rim: 0.4 }), stroke(hood, 0.6 * s, 0.92 * tone, { shape: 'press' }), stroke(line([[x + 8.6 * s, y - 6.4 * s], [x + 12 * s, y + 2.4 * s]], 0.6), 0.36 * s, 0.85 * tone, { shape: 'even' }))
  }
  marks.push(stroke(line([[x - 12 * s, y + 2.4 * s], [x + 6 * s, y + 2.7 * s]], 0.7), 0.4, 0.4, { shape: 'lift', dry: 0.4 }))
  return patch(marks, { time: 1.4 })
}

export function birds(r, { x, y, count = 5 }) {
  const marks = []
  for (let i = 0; i < count; i++) {
    const s = r.in(0.9, 1.5)
    const bx = x + i * r.in(3.4, 4.6)
    const by = y - i * r.in(0.6, 1.8) + r.in(-0.6, 0.6)
    marks.push(stroke(curve([[bx - 1.6 * s, by - 0.9 * s], [bx - 0.6 * s, by - 0.8 * s], [bx, by], [bx + 0.7 * s, by - 0.95 * s], [bx + 1.8 * s, by - 0.8 * s]], 0.3), 0.36, 0.8, { shape: 'leaf' }))
  }
  return patch(marks, { time: 0.9 })
}
