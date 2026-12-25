// Every brick of every model, as plain shapes. One unit is one stud. The 3D scene and the flat
// drawings in the leaflet are both made from these lists, so they always agree.
//
// A shape sits with its left, bottom, back corner at x, y, z and measures w, h, d. Kinds:
//   box     studs: true puts studs on its top
//   wedge   a slope; dir is the side it falls towards: front, back, left, right
//   arch    a block with a round-headed opening through it, front to back; leg is the wall left each side
//   barrel  a block with a half-round top, running front to back
//   mast    a round post
//   label   print on the front, back, left or right of a brick; ink is the colour of the brick under it
// The brick heights, the broad dished stud and the shapes are this design's own.

export const COURSE = 0.8

const box = (x, y, z, w, h, d, c, studs) => ({ kind: 'box', x, y, z, w, h, d, c, studs: Boolean(studs) })
const wedge = (x, y, z, w, h, d, c, dir) => ({ kind: 'wedge', x, y, z, w, h, d, c, dir })
const arch = (x, y, z, w, h, d, c, leg, crown) => ({ kind: 'arch', x, y, z, w, h, d, c, leg, crown })

const OUT = 0.07 // how far windows and printed tiles stand off a wall

// a thin panel on one face of a w by d block centred on the plot; u is measured from the middle of the face
function panel(face, w, d, u, y, pw, ph, c, out = OUT) {
  if (face === 'front') return box(u - pw / 2, y, d / 2, pw, ph, out, c)
  if (face === 'back') return box(-u - pw / 2, y, -d / 2 - out, pw, ph, out, c)
  if (face === 'right') return box(w / 2, y, -u - pw / 2, out, ph, pw, c)
  return box(-w / 2 - out, y, u - pw / 2, out, ph, pw, c)
}
const print = (face, w, d, u, y, pw, ph, text, c, out = OUT) => ({ ...panel(face, w, d, u, y, pw, ph, c, out), kind: 'label', face, text, onTile: out })
const FACES = ['front', 'right', 'back', 'left']

// n parts out of a longer list of pieces, neighbours joined, the later parts getting the extras
function gather(pieces, n) {
  const out = []
  let at = 0
  for (let k = 0; k < n; k++) {
    const size = Math.floor((pieces.length - at) / (n - k))
    out.push(pieces.slice(at, at + size).flat())
    at += size
  }
  return out
}

function window3(face, w, d, u, y, pw, ph) {
  return [panel(face, w, d, u, y, pw, ph, 'white'), panel(face, w, d, u, y + 0.14, pw - 0.28, ph - 0.28, 'glass', OUT + 0.04)]
}

function house(parts) {
  const [w, d] = [8, 5]
  const lower = [
    box(-4, 0, -2.5, 8, 2.4, 1, 'yellow', true),
    box(-4, 0, -1.5, 1, 2.4, 3, 'yellow', true),
    box(3, 0, -1.5, 1, 2.4, 3, 'yellow', true),
    box(-4, 0, 1.5, 2, 2.4, 1, 'yellow', true),
    box(0, 0, 1.5, 4, 2.4, 1, 'yellow', true),
    box(-1.98, 0, 2.5, 0.2, 2.25, 1.6, 'red'), // the open door
    box(-2, 0, -1.5, 2, 0.22, 4, 'white'),
    ...window3('front', w, d, 2, 0.7, 2, 1.3),
    ...window3('right', w, d, 0, 0.7, 2, 1.3),
    ...window3('left', w, d, 0, 0.7, 2, 1.3),
  ]
  const upper = [
    box(-4, 2.4, -2.5, 8, 1.6, 1, 'white', true),
    box(-4, 2.4, -1.5, 1, 1.6, 3, 'white', true),
    box(3, 2.4, -1.5, 1, 1.6, 3, 'white', true),
    box(-4, 2.4, 1.5, 8, 1.6, 1, 'white', true),
    panel('front', w, d, -2, 2.8, 1.2, 0.9, 'glass'),
    panel('front', w, d, 0, 2.8, 1.2, 0.9, 'glass'),
    panel('front', w, d, 2, 2.8, 1.2, 0.9, 'glass'),
    panel('right', w, d, 0, 2.8, 1.2, 0.9, 'glass'),
    panel('left', w, d, 0, 2.8, 1.2, 0.9, 'glass'),
  ]
  const roof = [
    wedge(-5, 4, 0.5, 10, 2, 2.6, 'red', 'front'),
    wedge(-5, 4, -3.1, 10, 2, 2.6, 'red', 'back'),
    box(-5, 4, -0.5, 10, 2, 1, 'red', true),
  ]
  const chimney = [box(2, 6, -0.5, 1, 1.2, 1, 'blue'), box(1.85, 7.2, -0.65, 1.3, 0.4, 1.3, 'white', false)]
  const colors = [['yellow'], ['yellow', 'red'], ['yellow', 'white', 'red'], ['yellow', 'white', 'red', 'blue']][parts.length - 1]
  return gather([lower, upper, roof, chimney], parts.length).map((shapes, i) => ({ shapes, color: colors[i] }))
}

function tower(parts) {
  const n = parts.length
  const cycle = ['red', 'white', 'blue', 'yellow']
  const high = n <= 3 ? 2.4 : n <= 6 ? 2 : n <= 9 ? 1.6 : 1.2
  const narrowFrom = n >= 3 ? n - Math.max(1, Math.round(n / 3)) : n
  let y = 0
  return parts.map((p, i) => {
    const h = p.tall ? high * 2 : high
    const s = i >= narrowFrom ? 4 : 6
    const c = cycle[i % 4]
    const shapes = [box(-s / 2, y, -s / 2, s, h, s, c, true)]
    const trim = c === 'white' ? 'yellow' : 'white'
    const door = i === 0 && h >= 2
    const strip = Math.min(s - 0.8, 3.4)
    for (const face of FACES) {
      const low = h < 2
      if (p.mark) {
        const ly = door && face === 'front' ? y + h - 0.8 : low ? y + (h - 0.72) / 2 : y + 0.24
        shapes.push(panel(face, s, s, 0, ly, strip, 0.72, trim), print(face, s, s, 0, ly, strip, 0.72, p.mark, trim))
      }
      if (door && face === 'front') {
        shapes.push(panel(face, s, s, 0, y, 1.5, h - 1, 'dark'))
        for (const u of [-2, 2]) shapes.push(...window3(face, s, s, u, y + 0.3, 1.2, h - 1.35))
      } else if (low && p.mark) {
        if (s > 4) for (const u of [-2.35, 2.35]) shapes.push(panel(face, s, s, u, y + (h - 0.72) / 2, 0.72, 0.72, 'glass'))
      } else {
        const wy = p.mark ? y + 1.16 : y + h * 0.28
        const wh = p.mark ? h - 1.4 : h * 0.46
        for (const u of s > 4 ? [-2, 0, 2] : [-1, 1]) shapes.push(...window3(face, s, s, u, wy, 1.3, Math.max(0.6, wh)))
      }
    }
    y += h
    if (i === n - 1) {
      const e = s / 2
      if (n === 1) {
        shapes.push(wedge(-e - 1, y, 0.5, s + 2, 2, e + 0.1, 'blue', 'front'), wedge(-e - 1, y, -e - 0.6, s + 2, 2, e + 0.1, 'blue', 'back'), box(-e - 1, y, -0.5, s + 2, 2, 1, 'blue', true))
      } else {
        shapes.push(box(-e - 0.25, y, -e - 0.25, s + 0.5, 0.4, s + 0.5, trim, true), box(-1, y + 0.4, -1, 2, 0.8, 2, c === 'red' ? 'blue' : 'red', true))
        shapes.push({ kind: 'mast', x: -0.12, y: y + 1.2, z: -0.12, w: 0.24, h: 2.2, d: 0.24, c: 'white' }, box(0.12, y + 2.3, -0.06, 1.5, 0.95, 0.12, 'yellow'))
      }
    }
    return { shapes, color: c }
  })
}

function bridge(parts) {
  const total = parts.length
  const n = Math.min(total, 10)
  const cycle = ['red', 'white', 'yellow', 'blue']
  let ramps = true
  let w = Math.min(7, Math.floor(16 / n))
  if (w < 3) {
    ramps = false
    w = Math.floor(20 / n)
  }
  const left = -Math.floor((w * n) / 2)
  return parts.map((p, i) => {
    const upper = i >= 10
    const k = i % 10
    const c = cycle[(i + (upper ? 1 : 0)) % 4]
    const deck = c === 'white' ? 'red' : 'white'
    const leg = w > 3 ? 1 : w > 2 ? 0.7 : 0.45
    const x = left + k * w
    const y = upper ? 2.4 : 0
    const e = upper ? 1 : 2
    const shapes = [arch(x, y, -e, w, 2, e * 2, c, leg, w > 3 ? 0.45 : 0.6), box(x, y + 2, -e, w, 0.4, e * 2, deck, true)]
    if (!upper) {
      shapes.push(box(x, 2.4, -2, w, 0.4, 0.5, c), box(x, 2.4, 1.5, w, 0.4, 0.5, c))
      shapes.push(box(x + leg, 0, -1.8, w - leg * 2, 0.22, 3.6, 'water'))
    }
    // the number of the span, on both sides
    const size = Math.min(1.1, w - 0.7)
    for (const [z, face] of [[e, 'front'], [-e - OUT, 'back']]) {
      const at = { x: x + w / 2 - size / 2, y: y + 1.62, z, w: size, h: 0.74, d: OUT }
      shapes.push({ kind: 'box', ...at, c: deck, studs: false }, { kind: 'label', ...at, c: deck, face, text: p.mark, onTile: OUT })
    }
    if (ramps && i === 0) shapes.push(wedge(x - 2, 0, -2, 2, 2.4, 4, 'white', 'left'))
    if (ramps && i === n - 1) shapes.push(wedge(x + w, 0, -2, 2, 2.4, 4, 'white', 'right'))
    return { shapes, color: c }
  })
}

function wall(parts) {
  const WIDE = 12
  const PER = 6
  const cycle = ['red', 'white', 'blue', 'yellow']
  const rows = []
  parts.forEach((p, i) => {
    const last = rows[rows.length - 1]
    if (last && last.band === p.band && last.items.length < PER) last.items.push(i)
    else rows.push({ band: p.band, items: [i] })
  })
  // two bricks stranded on a course of their own are shared out more evenly
  for (let r = 1; r < rows.length; r++) {
    const [a, b] = [rows[r - 1], rows[r]]
    if (a.band === b.band) while (a.items.length - b.items.length > 1) b.items.unshift(a.items.pop())
  }
  const h = rows.length <= 5 ? 1.2 : COURSE
  const out = []
  rows.forEach(({ band, items }, r) => {
    const widths = items.map(() => Math.floor(WIDE / items.length))
    // what is left over goes to the longest names
    const byLength = items.map((_, k) => k).sort((a, b) => parts[items[b]].mark.length - parts[items[a]].mark.length)
    for (let k = 0; k < WIDE - widths[0] * items.length; k++) widths[byLength[k % items.length]]++
    let x = -WIDE / 2
    items.forEach((i, k) => {
      const c = cycle[band % 4]
      const w = widths[k]
      const shapes = [box(x, r * h, -1, w, h, 2, c, true)]
      if (parts[i].mark) {
        for (const [z, face] of [[1, 'front'], [-1 - 0.02, 'back']])
          shapes.push({ kind: 'label', x: x + 0.12, y: r * h + h * 0.14, z, w: w - 0.24, h: h * 0.72, d: 0.02, c, face, text: parts[i].mark, onTile: 0 })
      }
      out[i] = { shapes, color: c }
      x += w
    })
  })
  return out
}

function gate(parts) {
  const n = parts.length
  const cycle = ['blue', 'yellow', 'white']
  const h = n <= 2 ? 1.6 : n <= 4 ? 1.2 : COURSE
  return parts.map((p, i) => {
    const y = i * h
    const c = cycle[i % 3]
    const shapes = [
      { ...box(-4, y, -1, 2, h, 2, c, true), side: -1 },
      { ...box(2, y, -1, 2, h, 2, c, true), side: 1 },
    ]
    if (p.mark)
      for (const [x, side] of [[-4, -1], [2, 1]])
        for (const [z, face] of [[1, 'front'], [-1.02, 'back']])
          shapes.push({ kind: 'label', x: x + 0.1, y: y + h / 2 - 0.36, z, w: 1.8, h: 0.72, d: 0.02, c, face, text: p.mark, onTile: 0, side })
    if (i === n - 1) {
      shapes.push(arch(-4, y + h, -1, 8, 2.8, 2, 'red', 2, 0.8), box(-4.5, y + h + 2.8, -1.5, 9, 0.4, 3, 'white', true), box(-0.5, y + h + 1.95, 1, 1, 0.85, 0.12, 'yellow'), box(-0.5, y + h + 1.95, -1.12, 1, 0.85, 0.12, 'yellow'))
    }
    return { shapes, color: n === 1 ? 'red' : c, apart: n > 1 && i < n - 1 }
  })
}

function letterbox(parts) {
  const foot = [box(-2, 0, -2, 4, 0.4, 4, 'white', true)]
  const post = [box(-1, 0.4, -1, 2, 2, 2, 'blue', true)]
  const body = [
    box(-2, 2.4, -1.5, 4, 1.8, 3, 'red', false),
    box(-1.45, 2.75, 1.5, 2.9, 1.1, 0.05, 'dark'),
    { ...box(-1.1, 2.8, 1.5, 2.2, 0.85, 0.09, 'white'), role: 'letter' },
    { ...box(-1.5, 2.7, 1.62, 3, 1.2, 0.12, 'yellow'), role: 'flap' },
  ]
  const top = [{ kind: 'barrel', x: -2, y: 4.2, z: -1.5, w: 4, h: 1.7, d: 3, c: 'red' }, box(2, 3.2, -0.2, 0.2, 2.2, 0.4, 'white'), box(2, 4.6, -0.2, 0.2, 0.8, 1.3, 'yellow')]
  const colors = [['red'], ['white', 'red'], ['white', 'blue', 'red'], ['white', 'blue', 'red', 'yellow']][parts.length - 1]
  return gather([foot, post, body, top], parts.length).map((shapes, i) => ({ shapes, color: colors[i] }))
}

const MAKERS = { about: house, experience: tower, projects: bridge, skills: wall, education: gate, contact: letterbox }
const SWAP = { left: 'right', right: 'left' }
const mirror = (s) => ({ ...s, x: -s.x - s.w, side: s.side ? -s.side : undefined, ...(s.dir && { dir: SWAP[s.dir] || s.dir }), ...(s.kind === 'label' && { face: SWAP[s.face] || s.face }) })

// one { shapes, color } for each part; color is the one the leaflet uses for that brick
export function shapesFor(key, parts, rtl) {
  const made = MAKERS[key](parts)
  return rtl ? made.map((m) => ({ ...m, shapes: m.shapes.map(mirror) })) : made
}

export function bounds(shapes) {
  const lo = [Infinity, Infinity, Infinity]
  const hi = [-Infinity, -Infinity, -Infinity]
  for (const s of shapes) {
    lo[0] = Math.min(lo[0], s.x)
    lo[1] = Math.min(lo[1], s.y)
    lo[2] = Math.min(lo[2], s.z)
    hi[0] = Math.max(hi[0], s.x + s.w)
    hi[1] = Math.max(hi[1], s.y + s.h)
    hi[2] = Math.max(hi[2], s.z + s.d)
  }
  return { lo, hi }
}

/* ---- the baseplate ---- */
export const PLATE = 32
// where each model stands: the middle of its plot and the plot's size
export const PLOTS = {
  about: { x: -8, z: -11.5, w: 12, d: 7 },
  experience: { x: 9, z: -11, w: 8, d: 8 },
  education: { x: -8, z: -3, w: 12, d: 4 },
  skills: { x: 7, z: -3, w: 14, d: 4 },
  projects: { x: -3, z: 5, w: 22, d: 6 },
  contact: { x: 12, z: 5, w: 6, d: 6 },
}
