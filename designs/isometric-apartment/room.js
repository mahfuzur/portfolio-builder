// The flat, as plain data: every piece of furniture is a list of boxes, cylinders and balls.
// scene.js turns it into meshes and Flat.jsx into a drawing, so the two are always the same room.
//
// Units are about half a metre. x runs along the right-hand wall, z along the left-hand wall and
// y is up; the back corner is the origin and the two front walls are cut away.
import { NOTEBOOKS, PER_CASE, CASES } from './model'

export const WALL = 4.35
export const THICK = 0.26
export const SLAB = 0.34

const C = {
  ink: '#2a2630', wood: '#c98f55', pale: '#edcfa0', cream: '#fff4dd', grey: '#d8d0c4', stone: '#bdb5ab',
  navy: '#46507a', mustard: '#f2bb45', sage: '#86b07d', leaf: '#4c8d5c', blush: '#f5bda8', sky: '#d5e9ec', white: '#fffdf8',
}

// p is the middle of the underside of a part
const box = (c, w, h, d, x, y, z, o) => ({ k: 'box', c, s: [w, h, d], p: [x, y, z], r: 0.045, ...o })
const cyl = (c, top, bottom, h, x, y, z, o) => ({ k: 'cyl', c, a: top, b: bottom, h, p: [x, y, z], n: 12, ...o })
const ball = (c, r, x, y, z, o) => ({ k: 'ball', c, r, p: [x, y, z], ...o })

export function mix(a, b, t) {
  const n = (h, i) => parseInt(h.slice(i, i + 2), 16)
  return '#' + [1, 3, 5].map((i) => Math.round(n(a, i) + (n(b, i) - n(a, i)) * t).toString(16).padStart(2, '0')).join('')
}

// n things over a number of rows, the lower rows never fuller than the upper ones
function rows(n, count) {
  const out = []
  for (let i = 0; i < count; i++) {
    const take = Math.ceil(n / (count - i))
    out.push(take)
    n -= take
  }
  return out
}

/* ---------- small things: one for each project ---------- */

// Each stands within half a unit across and about two thirds high.
const TRINKETS = [
  (a, b) => [box(a, 0.5, 0.36, 0.42, 0, 0, 0), box(b, 0.54, 0.12, 0.46, 0, 0.36, 0), box(C.cream, 0.1, 0.49, 0.47, 0, 0, 0, { r: 0.02 })],
  (a, b) => [cyl(a, 0.2, 0.22, 0.46, 0, 0, 0), cyl(b, 0.15, 0.15, 0.1, 0, 0.46, 0), ball(b, 0.07, 0, 0.6, 0)],
  (a, b) => [box(C.cream, 0.44, 0.32, 0.38, 0, 0, 0), { k: 'roof', c: a, s: [0.54, 0.26, 0.46], p: [0, 0.32, 0] }, box(b, 0.12, 0.2, 0.04, 0.05, 0, 0.19, { r: 0.01 })],
  (a, b) => [box(a, 0.44, 0.2, 0.36, 0, 0, 0), box(b, 0.3, 0.2, 0.3, -0.05, 0.2, 0), box(C.mustard, 0.17, 0.2, 0.2, 0.02, 0.4, 0)],
  (a, b) => [cyl(C.wood, 0.1, 0.18, 0.08, 0, 0, 0), cyl(C.wood, 0.03, 0.03, 0.12, 0, 0.08, 0), ball(a, 0.23, 0, 0.4, 0), cyl(b, 0.235, 0.235, 0.06, 0, 0.37, 0)],
  (a, b) => [cyl(C.wood, 0.05, 0.05, 0.14, 0, 0, 0), cyl(a, 0.13, 0.26, 0.24, 0, 0.12, 0, { n: 8 }), cyl(b, 0.07, 0.2, 0.2, 0, 0.32, 0, { n: 8 }), cyl(a, 0, 0.13, 0.2, 0, 0.5, 0, { n: 8 })],
  (a, b) => [box(C.wood, 0.5, 0.12, 0.2, 0, 0.06, 0), cyl(C.ink, 0.02, 0.02, 0.56, 0, 0.12, 0), box(a, 0.22, 0.38, 0.03, 0.13, 0.24, 0, { r: 0.01 }), box(b, 0.18, 0.26, 0.03, -0.12, 0.24, 0, { r: 0.01 })],
  (a, b) => [cyl(b, 0.2, 0.2, 0.07, 0, 0, 0), cyl(C.mustard, 0.14, 0.14, 0.32, 0, 0.07, 0), cyl(a, 0.08, 0.21, 0.14, 0, 0.39, 0), cyl(b, 0.03, 0.03, 0.08, 0, 0.53, 0)],
  (a, b) => [cyl(a, 0.11, 0.2, 0.2, 0, 0, 0), cyl(a, 0.08, 0.11, 0.16, 0, 0.2, 0), cyl(C.leaf, 0.015, 0.015, 0.22, 0, 0.36, 0), ball(b, 0.09, 0, 0.6, 0), ball(b, 0.07, 0.09, 0.5, 0)],
  (a, b) => [box(a, 0.14, 0.4, 0.26, -0.17, 0, 0), box(a, 0.14, 0.4, 0.26, 0.17, 0, 0), box(b, 0.52, 0.15, 0.28, 0, 0.4, 0)],
  (a, b) => [cyl(b, 0.16, 0.12, 0.2, 0, 0, 0), ball(C.sage, 0.17, 0, 0.34, 0), ball(a, 0.07, 0.03, 0.52, 0.02)],
  (a, b) => [cyl(a, 0.24, 0.24, 0.16, 0, 0, 0), cyl(b, 0.2, 0.2, 0.16, 0, 0.16, 0), cyl(a, 0.15, 0.15, 0.16, 0, 0.32, 0), ball(C.mustard, 0.06, 0, 0.53, 0)],
]

/* ---------- the flat ---------- */

// the colour of the nth thing of a kind: the same in the room and beside its name on the card
export function paintOf(colors, i) {
  const all = [colors.accent, colors.armchair, C.mustard, C.navy, C.sage, C.blush]
  return all[i % all.length]
}

// Pieces are { id, section, at, size, parts, shadow, items }. `at` is the middle of the footprint and
// every part is measured from there. An item is a smaller piece standing on its owner.
export function buildRoom(model) {
  const has = Object.fromEntries(model.sections.map((s) => [s.id, s.items]))
  const { accent, armchair, floor, wall, table } = model.colors
  const paint = (i) => paintOf(model.colors, i)
  const pieces = []
  const add = (id, section, at, size, parts, more) => {
    const piece = { id, section, at, size, parts, items: [], shadow: [size[0], size[2]], ...more }
    pieces.push(piece)
    return piece
  }
  const item = (piece, i, at, size, parts, more) => piece.items.push({ id: `${piece.id}-${i}`, section: piece.section, index: i, at, size, parts, ...more })

  const skills = has.skills || []
  const depth = has.skills ? 8.7 : 6.5
  const holesLeft = []
  const holesRight = []
  const fixed = [] // what does not hop: walls, floor, windows

  /* along the right-hand wall, from the corner to the front door */
  let x = 0.45
  const projects = has.projects || []
  const cases = Math.min(CASES, Math.ceil(projects.length / PER_CASE))
  const shelfWood = C.pale
  for (let n = 0; n < cases; n++) {
    const w = 2.9
    const h = 4
    const d = 0.95
    const mine = projects.slice(n * PER_CASE, (n + 1) * PER_CASE)
    const levels = [2.93, 1.87, 0.81]
    const parts = [
      box(mix(armchair, C.ink, 0.25), w - 0.1, h - 0.1, 0.06, 0, 0.05, -d / 2 + 0.04, { r: 0 }),
      box(shelfWood, 0.1, h, d, -w / 2 + 0.05, 0, 0, { r: 0.03 }),
      box(shelfWood, 0.1, h, d, w / 2 - 0.05, 0, 0, { r: 0.03 }),
      box(shelfWood, w, 0.1, d, 0, h - 0.1, 0, { r: 0.03 }),
      ...levels.map((y) => box(shelfWood, w - 0.16, 0.1, d - 0.04, 0, y - 0.1, 0, { r: 0.02 })),
      box(C.white, w / 2 - 0.14, 0.58, 0.07, -w / 4 + 0.02, 0.08, d / 2 - 0.03, { r: 0.03 }),
      box(C.white, w / 2 - 0.14, 0.58, 0.07, w / 4 - 0.02, 0.08, d / 2 - 0.03, { r: 0.03 }),
      ball(C.wood, 0.05, -0.16, 0.42, d / 2 + 0.03),
      ball(C.wood, 0.05, 0.16, 0.42, d / 2 + 0.03),
    ]
    const piece = add(`shelf${n}`, 'projects', [x + w / 2, 0, d / 2 + 0.03], [w, h, d], parts)
    let k = 0
    rows(mine.length, 3).forEach((count, r) => {
      // each thing has a place of its own; plain books fill what is left of the shelf
      const places = Math.max(count, 3)
      const pitch = (w - 0.3) / places
      const first = Math.min(r % 2, places - count)
      for (let c = 0; c < places; c++) {
        const px = -w / 2 + 0.15 + pitch * (c + 0.5)
        if (c >= first && c < first + count) {
          const i = n * PER_CASE + k
          item(piece, i, [px, levels[r], 0.12], [0.5, 0.68, 0.45], TRINKETS[(i * 5 + 2) % TRINKETS.length](paint(i), paint(i + 2)), { grow: places > 3 ? 1.05 : 1.32 })
          k++
        } else {
          for (let b = 0; b < 3 + ((r + c) % 2); b++) {
            const hh = 0.5 + ((b * 7 + r * 3 + c) % 4) * 0.06
            parts.push(box([C.cream, C.grey, C.stone, C.cream][(b + r) % 4], 0.12, hh, 0.44, px - 0.24 + b * 0.135, levels[r], 0, { r: 0.015 }))
          }
        }
      }
    })
    x += w + 0.12
  }
  const shelfEnd = x
  if (projects.length > PER_CASE * CASES)
    add('box', 'projects', [2.1, 0, 2.0], [1.1, 0.62, 0.8], [box(C.wood, 1.05, 0.46, 0.76, 0, 0, 0), box(C.pale, 1.13, 0.16, 0.84, 0, 0.46, 0), box(C.white, 0.4, 0.18, 0.03, 0, 0.16, 0.39, { r: 0.01 })])

  if (cases) x += 0.35
  const jobs = has.experience || []
  const frames = has.education || []
  if (jobs.length || frames.length) {
    const w = 3.2
    const mid = x + w / 2
    if (jobs.length) {
      const d = 1.35
      const h = 1.45
      const older = jobs.length > NOTEBOOKS
      const desk = add('desk', 'experience', [mid, 0, d / 2 + 0.05], [w, h, d], [
        box(C.wood, w, 0.13, d, 0, h - 0.13, 0),
        box(C.wood, 0.13, h - 0.1, 0.13, w / 2 - 0.12, 0, -d / 2 + 0.12, { r: 0.02 }),
        box(C.wood, 0.13, h - 0.1, 0.13, w / 2 - 0.12, 0, d / 2 - 0.12, { r: 0.02 }),
        box(C.white, 1.05, h - 0.15, d - 0.12, -w / 2 + 0.6, 0, 0, { r: 0.03 }),
        box(C.white, 0.93, 0.48, 0.06, -w / 2 + 0.6, 0.1, d / 2 - 0.05, { r: 0.03 }),
        ball(C.wood, 0.05, -w / 2 + 0.6, 0.35, d / 2),
        // an open laptop, a pot of pencils and the first mug of the day
        box(C.stone, 0.95, 0.05, 0.62, 0.42, h, 0.1, { r: 0.02 }),
        box(C.ink, 0.95, 0.62, 0.05, 0.42, h + 0.05, -0.24, { r: 0.02 }),
        box(C.sky, 0.83, 0.5, 0.02, 0.42, h + 0.11, -0.205, { r: 0 }),
        box(C.grey, 0.78, 0.015, 0.3, 0.42, h + 0.05, 0, { r: 0 }),
        cyl(armchair, 0.12, 0.1, 0.26, 1.24, h, -0.35),
        cyl(C.mustard, 0.018, 0.018, 0.4, 1.21, h + 0.12, -0.36, { n: 6, rot: [0.1, 0, 0.12] }),
        cyl(accent, 0.018, 0.018, 0.42, 1.28, h + 0.12, -0.33, { n: 6, rot: [-0.1, 0, -0.14] }),
        cyl(C.white, 0.12, 0.1, 0.2, 1.2, h, 0.32),
      ])
      // the drawer for older jobs, a thing of its own because it slides out
      desk.items.push({
        id: 'drawer', section: 'experience', index: older ? NOTEBOOKS : -1, drawer: older, at: [-w / 2 + 0.6, 0.66, d / 2 - 0.05], size: [0.93, 0.5, 0.1],
        parts: [
          box(C.white, 0.93, 0.5, 0.06, 0, 0, 0, { r: 0.03 }),
          ...(older ? [box(C.grey, 0.8, 0.36, 0.7, 0, 0.04, -0.38, { r: 0 }), box(accent, 0.46, 0.15, 0.03, 0, 0.27, 0.035, { r: 0.01 })] : []),
          ball(C.wood, 0.05, 0, older ? 0.14 : 0.25, 0.06),
        ],
      })
      const stack = jobs.slice(0, NOTEBOOKS)
      stack.forEach((_, i) => {
        const turn = [0.05, -0.07, 0.02, 0.09, -0.04, 0.06, -0.09, 0.03][i]
        const y = h + (stack.length - 1 - i) * 0.135
        item(desk, i, [-w / 2 + 0.68, y, 0.05], [0.95, 0.13, 0.7], [box(C.cream, 0.9, 0.09, 0.66, 0.02, 0.02, 0.02, { r: 0, rot: [0, turn, 0] }), box(paint(i), 0.96, 0.03, 0.72, 0, 0.105, 0, { r: 0.012, rot: [0, turn, 0] }), box(paint(i), 0.96, 0.03, 0.72, 0, 0, 0, { r: 0.012, rot: [0, turn, 0] })])
      })
      add('stool', 'experience', [mid + 1.05, 0, 1.95], [0.8, 0.85, 0.8], [
        cyl(accent, 0.42, 0.42, 0.14, 0, 0.72, 0, { n: 16 }),
        ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => cyl(C.wood, 0.045, 0.045, 0.74, a * 0.24, 0, b * 0.24, { n: 6 })),
      ])
    } else {
      add('bench', '', [mid, 0, 0.5], [2.4, 0.8, 0.8], [box(C.wood, 2.4, 0.14, 0.8, 0, 0.62, 0), box(C.wood, 0.14, 0.64, 0.7, -1, 0, 0), box(C.wood, 0.14, 0.64, 0.7, 1, 0, 0), box(armchair, 0.6, 0.2, 0.6, -0.6, 0.76, 0, { r: 0.09 })])
    }
    if (frames.length) {
      const shown = frames.slice(0, 10)
      const lines = shown.length > 3 ? rows(shown.length, 2) : [shown.length]
      const across = Math.max(...lines)
      const fw = Math.min(1.3, (w - 0.1) / across - 0.16)
      const fh = lines.length > 1 ? 0.72 : 1.02
      const piece = add('frames', 'education', [mid, 2.3, 0.02], [w, 1.75, 0.12], [], { shadow: null })
      let i = 0
      lines.forEach((count, r) => {
        for (let c = 0; c < count; c++, i++) {
          const px = (c - (count - 1) / 2) * (fw + 0.16)
          const y = lines.length > 1 ? 0.95 - r * 0.88 : 0.42
          // a sheet with a seal and three ruled lines, in a frame
          item(piece, i, [px, y, 0], [fw, fh, 0.1], [
            box([C.ink, C.wood, armchair][i % 3], fw, fh, 0.09, 0, 0, 0.045, { r: 0.02 }),
            box(C.white, fw - 0.16, fh - 0.16, 0.02, 0, 0.08, 0.09, { r: 0 }),
            box(C.stone, (fw - 0.16) * 0.62, 0.035, 0.01, 0, fh - 0.26, 0.105, { r: 0 }),
            box(C.grey, (fw - 0.16) * 0.44, 0.035, 0.01, 0, fh - 0.36, 0.105, { r: 0 }),
            box(paint(i), 0.17, 0.17, 0.02, 0, 0.17, 0.105, { r: 0, rot: [0, 0, Math.PI / 4] }),
          ])
        }
      })
    } else holesRight.push({ a: mid - 1.2, b: mid + 1.2, y0: 2.2, y1: 3.75 })
    x += w + 0.4
  }

  const plateW = 1.5
  const plateAt = x + 0.85
  const contacts = has.contact || []
  if (contacts.length) {
    const h = 1.4
    const piece = add('hall', 'contact', [plateAt, 0, 0.45], [1.7, h, 0.78], [
      box(C.pale, 1.7, 0.12, 0.78, 0, h - 0.12, 0),
      box(C.pale, 1.5, 0.34, 0.62, 0, h - 0.46, 0, { r: 0.02 }),
      ball(accent, 0.05, 0, h - 0.3, 0.33),
      ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => box(C.pale, 0.1, h - 0.4, 0.1, a * 0.72, 0, b * 0.28, { r: 0.02 })),
    ])
    // letters in the tray first, then the telephone
    const letters = Math.min(4, contacts.length)
    item(piece, 0, [-0.4, h, 0], [0.7, 0.45, 0.55], [
      box(C.wood, 0.72, 0.07, 0.56, 0, 0, 0, { r: 0.02 }),
      box(C.wood, 0.72, 0.18, 0.05, 0, 0.05, 0.26, { r: 0.02 }),
      ...Array.from({ length: letters }, (_, i) => box([C.white, C.blush, C.sky, C.cream][i], 0.56, 0.36 - i * 0.03, 0.035, -0.03 + i * 0.03, 0.07, -0.18 + i * 0.1, { r: 0, rot: [-0.14, 0, 0] })),
    ])
    item(piece, 1, [0.42, h, 0.02], [0.58, 0.42, 0.5], [
      { k: 'roof', c: accent, s: [0.56, 0.3, 0.5], p: [0, 0, 0], top: 0.34 },
      cyl(C.white, 0.12, 0.12, 0.03, 0, 0.16, 0.19, { rot: [0.95, 0, 0], n: 14 }),
      box(accent, 0.62, 0.09, 0.13, 0, 0.36, -0.03, { r: 0.04 }),
      box(accent, 0.15, 0.13, 0.17, -0.25, 0.27, -0.03, { r: 0.04 }),
      box(accent, 0.15, 0.13, 0.17, 0.25, 0.27, -0.03, { r: 0.04 }),
    ])
  }
  x += 1.95
  const doorAt = x + 0.85
  const width = Math.max(x + 1.7 + 0.4, 7.2)
  // a room with next to nothing in it has a window past the door
  if (width - x > 4.4) holesRight.push({ a: width - 2.5, b: width - 0.5, y0: 1.6, y1: 3.75 })

  const coat = (at) =>
    add('coat', '', at, [0.9, 3.1, 0.9], [
      cyl(C.ink, 0.34, 0.38, 0.1, 0, 0, 0, { n: 14 }),
      cyl(C.wood, 0.05, 0.05, 3, 0, 0.05, 0, { n: 8 }),
      ball(C.wood, 0.09, 0, 3.08, 0),
      box(C.navy, 0.62, 1.35, 0.34, 0.1, 1.3, 0.12, { r: 0.12 }),
      box(C.navy, 0.2, 1.05, 0.24, -0.25, 1.5, 0.16, { r: 0.09, rot: [0, 0, -0.1] }),
      box(C.navy, 0.2, 1.05, 0.24, 0.45, 1.5, 0.16, { r: 0.09, rot: [0, 0, 0.1] }),
      box(C.mustard, 0.36, 0.16, 0.38, 0.1, 2.56, 0.12, { r: 0.07 }),
      box(C.mustard, 0.15, 0.8, 0.07, 0.2, 1.82, 0.32, { r: 0.03 }),
    ], { shadow: [0.8, 0.8] })

  /* along the left-hand wall: the kitchen, then the window with the armchair */
  const w0 = depth - 3.15
  holesLeft.push({ a: w0, b: w0 + 2.55, y0: 1.45, y1: 3.7 })
  if (skills.length) {
    const w = 3.5
    const d = 1.15
    const h = 1.5
    const zc = 1.55 + w / 2
    const onTop = skills.slice(0, 12)
    const lower = onTop.length > 6 ? Math.ceil(onTop.length / 2) : onTop.length
    // seen from the room: along the counter is z, its front looks towards x
    const piece = add('counter', 'skills', [d / 2 + 0.03, 0, zc], [d, h, w], [
      box(C.white, d - 0.1, h - 0.12, w - 0.06, -0.04, 0, 0, { r: 0.03 }),
      box(C.wood, d, 0.12, w, 0, h - 0.12, 0),
      ...[-1.15, 0, 1.15].map((z) => box(mix(C.sage, C.white, 0.35), 0.05, h - 0.4, 1.02, d / 2 - 0.08, 0.12, z, { r: 0.02 })),
      ...[-1.15, 0, 1.15].map((z) => box(C.wood, 0.05, 0.06, 0.4, d / 2 - 0.04, h - 0.45, z, { r: 0.02 })),
      // a hob with the kettle on it
      box(C.ink, 0.72, 0.04, 0.85, 0, h, 1.2, { r: 0.01 }),
      cyl(accent, 0.15, 0.27, 0.36, 0, h + 0.05, 1.2, { n: 14 }),
      ball(C.ink, 0.06, 0, h + 0.46, 1.2),
      box(accent, 0.09, 0.09, 0.26, 0, h + 0.2, 0.93, { r: 0.03, rot: [0.6, 0, 0] }),
      box(C.ink, 0.06, 0.05, 0.42, 0, h + 0.62, 1.2, { r: 0.02 }),
      box(C.ink, 0.05, 0.24, 0.05, 0, h + 0.4, 1.01, { r: 0.02 }),
      box(C.ink, 0.05, 0.24, 0.05, 0, h + 0.4, 1.39, { r: 0.02 }),
      // the wall shelf
      box(C.wood, 0.55, 0.09, w - 0.2, -d / 2 + 0.28, 2.85, 0, { r: 0.02 }),
      ...(onTop.length > 6
        ? []
        : [cyl(C.white, 0.2, 0.12, 0.16, -d / 2 + 0.3, 2.94, -1.2), cyl(C.blush, 0.2, 0.12, 0.16, -d / 2 + 0.3, 3.04, -1.2), cyl(C.white, 0.13, 0.11, 0.22, -d / 2 + 0.3, 2.94, -0.7), cyl(C.mustard, 0.13, 0.11, 0.22, -d / 2 + 0.3, 2.94, -0.35), cyl(C.white, 0.16, 0.12, 0.2, -d / 2 + 0.3, 2.94, 1.15), ball(C.leaf, 0.2, -d / 2 + 0.3, 3.28, 1.15), ball(C.sage, 0.14, -d / 2 + 0.4, 3.18, 1.34)]),
    ])
    onTop.forEach((_, i) => {
      const down = i < lower
      const count = down ? lower : onTop.length - lower
      const k = down ? i : i - lower
      const room = down ? 2.35 : 3.1
      const step = Math.min(room / count, 0.72)
      const z = (down ? -1.62 : -1.55) + step * (k + 0.5)
      const g = Math.min(1, step / 0.55)
      item(piece, i, [down ? 0.12 : -d / 2 + 0.3, down ? h : 2.94, z], [0.44 * g, 0.62, 0.44 * g], [
        cyl(C.sky, 0.21 * g, 0.21 * g, 0.44, 0, 0, 0, { n: 14 }),
        cyl(paint(i), 0.215 * g, 0.215 * g, 0.3, 0, 0.015, 0, { n: 14 }),
        cyl(C.wood, 0.17 * g, 0.17 * g, 0.1, 0, 0.44, 0, { n: 14 }),
      ])
    })
  }

  if (has.about) {
    const z = w0 + 1.35
    // the chair looks into the room, away from the window
    add('armchair', 'about', [1.75, 0, z], [1.75, 1.95, 2.05], [
      ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => cyl(C.wood, 0.07, 0.05, 0.24, a * 0.62, 0, b * 0.78, { n: 8 })),
      box(armchair, 1.65, 0.42, 1.95, 0, 0.2, 0, { r: 0.1 }),
      box(armchair, 0.45, 1.62, 1.95, -0.62, 0.32, 0, { r: 0.16 }),
      box(armchair, 1.5, 0.85, 0.36, 0.08, 0.3, -0.83, { r: 0.14 }),
      box(armchair, 1.5, 0.85, 0.36, 0.08, 0.3, 0.83, { r: 0.14 }),
      box(mix(armchair, '#ffffff', 0.16), 1.14, 0.26, 1.24, 0.2, 0.58, 0, { r: 0.1 }),
      box(accent, 0.24, 0.66, 0.7, -0.26, 0.84, 0.16, { r: 0.1, rot: [0, 0, 0.22] }),
      // a note left face up on the seat
      box(C.white, 0.42, 0.03, 0.56, 0.42, 0.84, -0.2, { r: 0, rot: [0, 0.3, 0] }),
    ])
    add('lamp', 'about', [0.75, 0, w0 - 0.35], [0.8, 3.1, 0.8], [
      cyl(C.ink, 0.3, 0.34, 0.08, 0, 0, 0, { n: 14 }),
      cyl(C.ink, 0.035, 0.035, 2.6, 0, 0.05, 0, { n: 8 }),
      cyl(C.mustard, 0.26, 0.44, 0.52, 0, 2.5, 0, { n: 14 }),
    ])
  }

  /* the middle of the room */
  const front = has.about ? 3.1 : 1.6
  const rugW = Math.min(4.2, width - front - 1.5)
  const rugD = Math.min(3.3, depth - 3.1)
  const rug = [front + 0.4 + rugW / 2, 0, depth - 0.7 - rugD / 2]
  const stripes = 5
  add('rug', '', rug, [rugW, 0.07, rugD], [
    box(mix(accent, C.cream, 0.45), rugW, 0.06, rugD, 0, 0, 0, { r: 0.03 }),
    ...Array.from({ length: stripes }, (_, i) => box(i % 2 ? mix(armchair, C.cream, 0.35) : C.cream, 0.16, 0.012, rugD - 0.24, (i - (stripes - 1) / 2) * (rugW / (stripes + 0.6)), 0.058, 0, { r: 0 })),
  ], { shadow: null, flat: true })
  add('tea', '', [rug[0] + 0.15, 0.06, rug[2]], [1.6, 0.75, 1.6], [
    cyl(C.pale, 0.82, 0.82, 0.11, 0, 0.6, 0, { n: 22 }),
    ...[0, 1, 2].map((i) => cyl(C.wood, 0.05, 0.05, 0.62, Math.cos(i * 2.09 + 0.5) * 0.5, 0, Math.sin(i * 2.09 + 0.5) * 0.5, { n: 6 })),
    cyl(armchair, 0.15, 0.12, 0.24, 0.2, 0.71, 0.28, { n: 14 }),
    cyl(C.wood, 0.125, 0.125, 0.01, 0.2, 0.945, 0.28, { n: 14 }),
    box(C.navy, 0.55, 0.07, 0.4, -0.2, 0.71, -0.14, { rot: [0, 0.4, 0], r: 0.015 }),
    box(C.mustard, 0.48, 0.07, 0.36, -0.2, 0.78, -0.14, { rot: [0, 0.15, 0], r: 0.015 }),
  ])

  coat(contacts.length ? [0.62, 0, depth - 0.45] : [plateAt, 0, 0.6])
  add('mat', '', [doorAt, 0, 0.75], [1.6, 0.06, 0.9], [box(C.stone, 1.6, 0.05, 0.9, 0, 0, 0, { r: 0.02 }), box(C.grey, 1.4, 0.01, 0.7, 0, 0.048, 0, { r: 0 })], { shadow: null, flat: true })

  const lean = (c, h, a, tilt, s) => ({ k: 'leaf', c, h, p: [0, 0.75, 0], turn: a, tilt, w: s })
  add('plant', '', [width - 0.75, 0, Math.min(4.4, depth - 2)], [1.1, 2.6, 1.1], [
    cyl(C.white, 0.4, 0.29, 0.7, 0, 0, 0, { n: 14 }),
    cyl(C.wood, 0.35, 0.35, 0.02, 0, 0.7, 0, { n: 14 }),
    lean(C.leaf, 1.9, 0.6, 0.2, 0.42), lean(C.sage, 1.6, 2.1, 0.34, 0.4), lean(C.leaf, 1.45, 3.4, 0.5, 0.4), lean(C.sage, 1.25, 4.6, 0.62, 0.36), lean(C.leaf, 1.3, 5.5, 0.55, 0.36), lean(C.sage, 1.75, 0.1, 0.42, 0.4),
  ], { shadow: [0.95, 0.95] })

  /* walls, floor and what is fixed to them */
  const cut = mix(C.ink, wall, 0.12)
  const section = (length, holes, along) => {
    const put = (a, b, y0, y1, c) => along === 'x' ? box(c, b - a, y1 - y0, THICK, (a + b) / 2, y0, -THICK / 2, { r: 0 }) : box(c, THICK, y1 - y0, b - a, -THICK / 2, y0, (a + b) / 2, { r: 0 })
    let at = along === 'x' ? -THICK : 0
    for (const o of holes) {
      fixed.push(put(at, o.a, -0.1, WALL, wall), put(o.a, o.b, -0.1, o.y0, wall), put(o.a, o.b, o.y1, WALL, wall))
      const m = (o.a + o.b) / 2
      const bar = (c, l, h, y, off, t) => along === 'x' ? box(c, l, h, t, off, y, -t / 2 + 0.03, { r: 0 }) : box(c, t, h, l, -t / 2 + 0.03, y, off, { r: 0 })
      fixed.push(
        { ...bar(C.sky, o.b - o.a, o.y1 - o.y0, o.y0, m, 0.02), glass: true, p: along === 'x' ? [m, o.y0, -0.16] : [-0.16, o.y0, m] },
        bar(C.white, 0.1, o.y1 - o.y0, o.y0, o.a + 0.05, 0.16), bar(C.white, 0.1, o.y1 - o.y0, o.y0, o.b - 0.05, 0.16), bar(C.white, 0.08, o.y1 - o.y0, o.y0, m, 0.14),
        bar(C.white, o.b - o.a, 0.1, o.y1 - 0.1, m, 0.16), bar(C.white, o.b - o.a, 0.07, (o.y0 + o.y1) / 2, m, 0.14),
        along === 'x' ? box(C.white, o.b - o.a + 0.2, 0.09, 0.4, m, o.y0 - 0.05, 0.02, { r: 0.02 }) : box(C.white, 0.4, 0.09, o.b - o.a + 0.2, 0.02, o.y0 - 0.05, m, { r: 0.02 })
      )
      at = o.b
    }
    fixed.push(put(at, length + THICK, -0.1, WALL, wall), put(along === 'x' ? -THICK : 0, length + THICK, WALL, WALL + 0.05, cut))
  }
  // floorboards: rows of planks in three close tones
  const deep = 0.62
  const count = Math.round(depth / deep)
  const each = depth / count
  fixed.push(box(mix(floor, C.ink, 0.35), width, 0.05, depth, width / 2, -0.1, depth / 2, { r: 0, under: true }))
  for (let i = 0; i < count; i++) {
    let a = 0
    const joints = [((i * 37) % 10) / 10 * 3 + 1.2]
    while (joints[joints.length - 1] + 3.7 < width) joints.push(joints[joints.length - 1] + 3.7)
    joints.push(width)
    joints.forEach((b, j) => {
      const tone = (i * 3 + j * 5) % 4
      fixed.push(box(mix(floor, tone === 1 ? '#ffffff' : C.wood, [0, 0.1, 0.12, 0.05][tone]), b - a - 0.025, 0.05, each - 0.025, (a + b) / 2, -0.05, each * (i + 0.5), { r: 0, plank: true }))
      a = b
    })
  }
  fixed.push(box(mix(wall, table, 0.5), width + THICK * 2, SLAB - 0.1, depth + THICK * 2, width / 2, -SLAB, depth / 2, { r: 0, under: true }))
  section(width, holesRight, 'x')
  section(depth, holesLeft, 'z')
  // stumps of the two walls that were cut away
  const stump = 0.2
  fixed.push(
    box(wall, THICK, stump + 0.1, depth + THICK, width + THICK / 2, -0.1, (depth + THICK) / 2, { r: 0 }),
    box(cut, THICK, 0.04, depth + THICK, width + THICK / 2, stump, (depth + THICK) / 2, { r: 0 }),
    box(wall, width, stump + 0.1, THICK, width / 2, -0.1, depth + THICK / 2, { r: 0 }),
    box(cut, width, 0.04, THICK, width / 2, stump, depth + THICK / 2, { r: 0 }),
    box(C.white, width, 0.22, 0.05, width / 2, 0, 0.025, { r: 0 }),
    box(C.white, 0.05, 0.22, depth, 0.025, 0, depth / 2, { r: 0 }),
    // the front door
    box(C.white, 1.95, 3.55, 0.08, doorAt, 0, 0.04, { r: 0.02 }),
    box(accent, 1.65, 3.38, 0.1, doorAt, 0.02, 0.09, { r: 0.02 }),
    box(mix(accent, C.ink, 0.16), 1.15, 1.2, 0.02, doorAt, 1.86, 0.145, { r: 0 }),
    box(mix(accent, C.ink, 0.16), 1.15, 1.2, 0.02, doorAt, 0.38, 0.145, { r: 0 }),
    ball(C.mustard, 0.09, doorAt - 0.62, 1.72, 0.22),
    box(C.ink, plateW, 0.72, 0.06, plateAt, contacts.length ? 2.55 : 3.4, 0.03, { r: 0.03, plate: true })
  )

  // where the label of each section is pinned
  const at = (id) => pieces.find((p) => p.id === id)
  const tags = {
    about: has.about && [1.2, 1.95, w0 + 1.35],
    experience: jobs.length && [at('desk').at[0] - 0.85, 0.25, 1.42],
    projects: cases && [0.45 + (shelfEnd - 0.45) / 2, 4, 0.5],
    skills: skills.length && [0.3, 3.45, 1.55 + 1.75],
    education: frames.length && [at('frames').at[0], frames.length > 3 ? 4.3 : 3.78, 0.05],
    contact: contacts.length && [plateAt - 0.2, 0.35, 0.8],
  }

  return {
    width, depth, pieces, fixed, tags,
    // these two hang under their pin, so they do not cover what is on the wall behind
    under: ['experience', 'contact'],
    plate: { at: [plateAt, contacts.length ? 2.55 : 3.4, 0.065], size: [plateW, 0.72] },
    // the light through the left-hand windows: direction, and each opening
    sun: { dir: [1, -0.53, -0.42], holes: holesLeft.map((o) => [o.a, o.b, o.y0, o.y1]) },
  }
}

/* ---------- true isometric projection ---------- */

export const iso = ([x, y, z]) => [(x - z) * Math.SQRT1_2, ((x + z) * 0.5 - y) * Math.sqrt(2 / 3)]

// corners of the model as they fall on the table, for fitting it into a window
export function outline(room, flip = false) {
  const { width: w, depth: d } = room
  const t = THICK
  return [[-t, WALL, -t], [w + t, WALL, -t], [w + t, -SLAB, -t], [w + t, -SLAB, d + t], [-t, -SLAB, d + t], [-t, WALL, d + t]].map((p) => {
    const [a, b] = iso(p)
    return [flip ? -a : a, b]
  })
}
