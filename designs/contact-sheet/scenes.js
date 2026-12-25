// The pictures on the film. Every one is made here from a number: no photographs, nobody's likeness.
//
// A scene is a list of plain drawing steps in a space 360 wide and 240 high. The same list is painted
// on a canvas with blur and grain (bake.js) and written out as SVG for the first paint and for a page
// without scripts (Still.jsx), so both show the same picture.
//
//   d  the shape, as an SVG path        f  its fill: a grey, or a gradient    k, w  line colour and width
//   a  opacity                          b  blur, canvas only

export const W = 360
export const H = 240
const M = 44 // drawn past the edge, so the camera can move a little between two exposures

// a repeatable run of numbers between 0 and 1, from any text
export function random(text) {
  let h = 2166136261
  for (const c of String(text)) h = Math.imul(h ^ c.codePointAt(0), 16777619)
  let a = h >>> 0
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function shuffle(list, r) {
  const a = [...list]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

const n = (v) => Math.round(v * 10) / 10
// a print never reaches pure black or pure white
const g = (v, a) => {
  const t = Math.max(0, Math.min(1, v))
  const c = [11 + t * 231, 11 + t * 231, 12 + t * 226].map(Math.round).join(',')
  return a === undefined ? `rgb(${c})` : `rgba(${c},${a})`
}
const lin = (x1, y1, x2, y2, ...stops) => ({ l: [x1, y1, x2, y2].map(n), s: stops })
const rad = (x, y, r, ...stops) => ({ r: [n(x), n(y), n(r)], s: stops })
const box = (x, y, w, h) => `M${n(x)} ${n(y)}h${n(w)}v${n(h)}h${n(-w)}z`
const poly = (...p) => 'M' + p.map(([x, y]) => `${n(x)} ${n(y)}`).join('L') + 'z'
const disc = (x, y, rx, ry = rx) => `M${n(x - rx)} ${n(y)}a${n(rx)} ${n(ry)} 0 1 0 ${n(rx * 2)} 0a${n(rx)} ${n(ry)} 0 1 0 ${n(-rx * 2)} 0z`
const all = (y0 = -M, y1 = H + M) => box(-M, y0, W + 2 * M, y1 - y0)

// t is how far this exposure has drifted from the first one, from -1 to 1
const SCENES = {
  sea(r, t) {
    const hz = 112 + r() * 46
    const x = 90 + r() * 180
    const sy = hz - 18 - r() * 42 + t * 5
    const out = [
      { d: all(-M, hz + 1), f: lin(0, -M, 0, hz, [0, g(0.2)], [0.6, g(0.52)], [1, g(0.86)]) },
      { d: disc(x, sy, 120, 90), f: rad(x, sy, 120, [0, g(1, 0.75)], [1, g(1, 0)]) },
      { d: disc(x, sy, 13), f: g(1), b: 0.8 },
    ]
    for (let i = 0; i < 4; i++) {
      const y = 8 + i * 17 + r() * 14
      const cx = r() * W
      out.push({ d: disc(cx + t * 6, y, 90 + r() * 80, 3 + r() * 4), f: g(0.12 + r() * 0.3, 0.5), b: 4 })
    }
    const side = r() > 0.5
    out.push({ d: side ? `M${W + M} ${n(hz + 2)}V${n(hz - 26)}Q330 ${n(hz - 30)} 290 ${n(hz - 13)}T200 ${n(hz + 2)}z` : `M${-M} ${n(hz + 2)}V${n(hz - 24)}Q20 ${n(hz - 32)} 74 ${n(hz - 12)}T150 ${n(hz + 2)}z`, f: g(0.24), b: 0.7 })
    out.push({ d: all(hz), f: lin(0, hz, 0, H + 20, [0, g(0.56)], [0.25, g(0.27)], [1, g(0.05)]) })
    let wide = ''
    let fine = ''
    for (let i = 0; i < 84; i++) {
      const k = Math.pow(r(), 1.5)
      const y = hz + 2 + k * (H - hz + 20)
      const w = 3 + k * 34 * r()
      const sx = x + (r() - 0.5) * (22 + k * 150)
      const dash = `M${n(sx - w)} ${n(y)}h${n(w * 2)}`
      if (i % 2) wide += dash
      else fine += dash
    }
    out.push({ d: wide, k: g(0.95), w: 1.7, a: 0.7 }, { d: fine, k: g(1), w: 0.9, a: 0.85 })
    const bx = (side ? 60 : 250) + r() * 40 + t * 16
    out.push({ d: `M${n(bx - 11)} ${n(hz + 3)}h22l-4 5h-14zM${n(bx)} ${n(hz + 2)}v-24l9 19h-8z`, f: g(0.05) })
    return out
  },

  window(r, t) {
    const floor = 168 + r() * 20
    const x = 60 + r() * 90 + t * 9
    const y = 26 + r() * 16
    const lean = 26 + r() * 26
    const out = [
      { d: all(-M, floor), f: lin(0, 0, W, 60, [0, g(0.13)], [0.5, g(0.3)], [1, g(0.1)]) },
      { d: all(floor), f: lin(0, floor, 0, H + M, [0, g(0.2)], [1, g(0.05)]) },
      { d: box(-M, floor - 8, W + 2 * M, 8), f: g(0.36), a: 0.6 },
    ]
    const pane = (c, q) => {
      const w = 40
      const h = 38
      const px = x + c * (w + 6)
      const py = y + q * (h + 6)
      const s = (yy) => ((yy - y) / 140) * lean
      return poly([px + s(py), py + c * 5], [px + w + s(py), py + c * 5 + 4], [px + w + s(py + h), py + h + c * 5 + 4], [px + s(py + h), py + h + c * 5])
    }
    let panes = ''
    for (let c = 0; c < 3; c++) for (let q = 0; q < 3; q++) panes += pane(c, q)
    out.push({ d: panes, f: lin(x, y, x + 150, y + 140, [0, g(1)], [1, g(0.72)]), b: 1.6 })
    out.push({ d: poly([x + lean, floor], [x + 146 + lean, floor], [x + 210 + lean, H + M], [x + 34 + lean, H + M]), f: lin(0, floor, 0, H + 30, [0, g(0.8)], [1, g(0.24)]), a: 0.55, b: 3 })
    const cx = r() > 0.5 ? 266 : 262
    out.push({ d: `M${cx} ${n(floor + 34)}v-104M${cx + 40} ${n(floor + 30)}v-100M${cx} ${n(floor - 20)}h42l-16 12h-44zM${cx - 17} ${n(floor + 44)}v-52M${cx + 25} ${n(floor + 42)}v-50M${cx} ${n(floor - 62)}h40M${cx} ${n(floor - 46)}h40`, k: g(0.03), w: 5 })
    out.push({ d: `M${cx} ${n(floor + 34)}l70 22M${cx - 17} ${n(floor + 44)}l80 24`, k: g(0.01), w: 6, a: 0.6, b: 2.5 })
    return out
  },

  stairs(r, t) {
    const steps = 9
    const flip = r() > 0.5
    const X = (v) => (flip ? W - v : v)
    const out = [{ d: all(), f: lin(X(0), 0, X(W), H, [0, g(0.86)], [0.5, g(0.62)], [1, g(0.4)]) }]
    const w = 47
    const h = 28 + r() * 4
    let tread = ''
    let riser = ''
    for (let i = 0; i < steps; i++) {
      const x = -50 + i * w
      const y = 262 - i * h
      riser += poly([X(x), y], [X(x), y - h], [X(x + 500), y - h], [X(x + 500), y])
      tread += poly([X(x - 4), y - h], [X(x + w + 2), y - h], [X(x + w + 2), y - h + 6], [X(x - 4), y - h + 6])
    }
    out.push({ d: riser, f: lin(X(0), H, X(W), 60, [0, g(0.1)], [1, g(0.2)]) })
    for (let i = 0; i < steps; i++) {
      const x = -50 + i * w
      const y = 262 - i * h
      out.push({ d: poly([X(x), y], [X(x), y - h], [X(x + 14 + t * 4), y - h], [X(x + 30 + t * 4), y]), f: g(0.5, 0.7), b: 1 })
    }
    out.push({ d: tread, f: g(0.96) })
    out.push({ d: `M${n(X(-60))} ${n(262 - 78)}L${n(X(-50 + steps * w))} ${n(262 - steps * h - 78)}`, k: g(0.05), w: 5 })
    let rail = ''
    for (let i = 0; i < steps; i++) rail += `M${n(X(-26 + i * w))} ${n(262 - (i + 1) * h)}V${n(262 - (i + 0.5) * h - 78)}`
    out.push({ d: rail, k: g(0.08), w: 2 })
    return out
  },

  columns(r, t) {
    const vx = 150 + r() * 70 + t * 5
    const vy = 118 + r() * 16
    const out = [
      { d: all(), f: rad(vx, vy, 230, [0, g(0.98)], [0.3, g(0.7)], [1, g(0.16)]) },
      { d: poly([-M, H + M], [vx - 14, vy + 11], [vx + 14, vy + 11], [W + M, H + M]), f: lin(0, vy, 0, H + 20, [0, g(0.9)], [1, g(0.3)]) },
      { d: poly([-M, -M], [vx - 14, vy - 20], [vx + 14, vy - 20], [W + M, -M]), f: lin(0, vy, 0, -20, [0, g(0.5)], [1, g(0.04)]) },
    ]
    for (let i = 7; i >= 0; i--) {
      const k = 1 / (0.62 + i * 0.62)
      const top = vy - 150 * k
      const bot = vy + 84 * k
      const pw = 34 * k
      const L = vx - 150 * k
      const R = vx + 150 * k
      const dark = 0.04 + i * 0.06
      out.push({ d: poly([L - pw * 0.4, bot], [R, bot], [R + 80 * k, bot + 22 * k], [L + 60 * k, bot + 22 * k]), f: g(0.05), a: 0.42, b: 1.5 })
      out.push({ d: box(L - pw, top, pw, bot - top), f: lin(L - pw, 0, L, 0, [0, g(dark)], [0.7, g(dark + 0.12)], [1, g(dark + 0.5)]) })
      out.push({ d: box(R, top, pw, bot - top), f: lin(R, 0, R + pw, 0, [0, g(dark + 0.5)], [0.3, g(dark + 0.12)], [1, g(dark)]) })
    }
    return out
  },

  hills(r, t) {
    const out = [{ d: all(), f: lin(0, -M, 0, 190, [0, g(0.58)], [1, g(0.97)]) }]
    const sx = 60 + r() * 240
    out.push({ d: disc(sx, 46 + t * 4, 15), f: g(1), a: 0.9, b: 1.2 })
    for (let i = 0; i < 5; i++) {
      const base = 92 + i * 31
      const p1 = r() * 6
      const p2 = r() * 6
      const top = (x) => base + Math.sin(x / (66 - i * 4) + p1) * (15 - i) + Math.sin(x / 27 + p2) * 4
      let d = `M${-M} ${H + M}`
      for (let x = -M; x <= W + M; x += 12) d += `L${x} ${n(top(x))}`
      const v = 0.76 - i * 0.165
      out.push({ d: d + `L${W + M} ${H + M}z`, f: lin(0, base - 16, 0, base + 62, [0, g(v)], [1, g(Math.min(0.96, v + 0.2 - i * 0.03))]), b: 1.6 - i * 0.3 })
      if (i === 3) {
        let trees = ''
        const from = 40 + r() * 190
        for (let j = 0; j < 11; j++) {
          const x = from + j * 9 + r() * 5
          const h = 11 + r() * 13
          trees += poly([x - 3.6, top(x) + 3], [x, top(x) - h], [x + 3.6, top(x) + 3])
        }
        out.push({ d: trees, f: g(0.09) })
      }
    }
    return out
  },

  doorway(r, t) {
    const x = 128 + r() * 70
    const w = 62
    const top = 44
    const fl = 178
    const s = 40 + r() * 50 + t * 14
    return [
      { d: all(), f: rad(x + 30, 110, 260, [0, g(0.2)], [1, g(0.03)]) },
      { d: all(fl), f: lin(0, fl, 0, H + M, [0, g(0.13)], [1, g(0.03)]) },
      { d: poly([x, fl], [x + w, fl], [x + w + s + 34, H + M], [x - 30 + s, H + M]), f: lin(0, fl, 0, H + 30, [0, g(0.98)], [1, g(0.3)]), b: 2 },
      { d: box(x - 7, top - 7, w + 14, fl - top + 7), f: g(0.36) },
      { d: box(x, top, w, fl - top), f: lin(0, top, 0, fl, [0, g(0.9)], [1, g(1)]) },
      { d: poly([x, top], [x - 36, top - 16], [x - 36, fl + 22], [x, fl]), f: lin(x - 36, 0, x, 0, [0, g(0.1)], [1, g(0.46)]) },
      { d: poly([x - 30, top], [x - 8, top + 9], [x - 8, 100], [x - 30, 102]) + poly([x - 30, 114], [x - 8, 111], [x - 8, fl - 6], [x - 30, fl + 7]), k: g(0.06), w: 1.6 },
      { d: disc(x - 6, 112, 2.4), f: g(0.95) },
      { d: box(x + w + 34, 62, 44, 56), k: g(0.42), w: 3 },
      { d: box(x + w + 40, 68, 32, 44), f: g(0.2) },
      { d: poly([x + w + 40, 112], [x + w + 52, 88], [x + w + 60, 100], [x + w + 66, 94], [x + w + 72, 112]), f: g(0.38) },
    ]
  },

  roofs(r, t) {
    const out = [{ d: all(), f: lin(0, -M, 0, 200, [0, g(0.3)], [1, g(0.82)]) }]
    for (let l = 0; l < 3; l++) {
      let d = ''
      let lit = ''
      let x = -M - r() * 20 + t * (3 + l * 3)
      const v = 0.52 - l * 0.22
      while (x < W + M) {
        const w = 34 + r() * 30 + l * 8
        const y = 92 + l * 42 + r() * 26
        if (r() > 0.4) d += poly([x, H + M], [x, y], [x + w / 2, y - 14 - r() * 14], [x + w, y], [x + w, H + M])
        else d += box(x, y - 6, w, H + M - y)
        if (r() > 0.35) d += box(x + w * 0.66, y - 22, 6, 24)
        if (l)
          for (let a = 0; a < 2; a++)
            for (let b = 0; b < 3; b++) if (r() > 0.62) lit += box(x + 9 + a * (w / 2 - 3), y + 10 + b * 20, 7, 10)
        x += w + (r() > 0.75 ? 6 : 0)
      }
      out.push({ d, f: lin(0, 70 + l * 40, 0, H, [0, g(v)], [1, g(v * 0.55)]), b: 1.4 - l * 0.6 })
      if (lit) out.push({ d: lit, f: g(0.97), a: l === 2 ? 1 : 0.6 })
    }
    const y = 30 + r() * 20
    out.push({ d: `M${-M} ${n(y)}Q170 ${n(y + 34)} ${W + M} ${n(y - 6)}M${-M} ${n(y + 9)}Q170 ${n(y + 42)} ${W + M} ${n(y + 5)}`, k: g(0.06), w: 1.3 })
    let birds = ''
    for (let i = 0; i < 5; i++) {
      const bx = 90 + i * 15 + r() * 4 + t * 10
      birds += disc(bx, y + 14 - Math.abs(i - 3) * 0.6, 3.6, 2.6) + box(bx - 0.8, y + 14, 1.6, 6)
    }
    out.push({ d: birds, f: g(0.04) })
    return out
  },

  road(r, t) {
    const vx = 150 + r() * 60
    const hz = 132 + r() * 22
    const out = [{ d: all(-M, hz + 1), f: lin(0, -M, 0, hz, [0, g(0.32)], [1, g(0.93)]) }]
    for (let i = 0; i < 5; i++) out.push({ d: disc(r() * W + t * 5, 12 + i * 20 + r() * 8, 70 + r() * 80, 5 + r() * 6), f: g(0.7 + r() * 0.3, 0.5), b: 6 })
    out.push({ d: all(hz), f: lin(0, hz, 0, H + 20, [0, g(0.5)], [1, g(0.16)]) })
    out.push({ d: poly([vx - 2, hz], [vx + 2, hz], [vx + 190, H + M], [vx - 150, H + M]), f: lin(0, hz, 0, H + 20, [0, g(0.62)], [1, g(0.28)]) })
    let dash = ''
    for (let i = 0; i < 8; i++) {
      const a = Math.pow(0.6, i) * (1 + t * 0.12)
      const b = a * 0.76
      const X = (k) => vx + 16 * k
      const Y = (k) => hz + 110 * k
      dash += poly([X(a) - 4 * a, Y(a)], [X(a) + 4 * a, Y(a)], [X(b) + 4 * b, Y(b)], [X(b) - 4 * b, Y(b)])
    }
    out.push({ d: dash, f: g(0.97) })
    let poles = ''
    let wires = ''
    let prev = null
    for (let i = 0; i < 7; i++) {
      const k = Math.pow(0.62, i) * 1.25
      const x = vx + 128 * k
      const y = hz + 22 * k
      const h = 128 * k
      poles += box(x - 2.6 * k, y - h, 5.2 * k, h) + box(x - 19 * k, y - h + 9 * k, 38 * k, 3.4 * k)
      if (prev) for (const o of [-17, 17]) wires += `M${n(prev[0] + o * prev[2])} ${n(prev[1])}Q${n((prev[0] + x) / 2)} ${n((prev[1] + y - h + 9 * k) / 2 + 12 * k)} ${n(x + o * k)} ${n(y - h + 9 * k)}`
      prev = [x, y - h + 9 * k, k]
    }
    out.push({ d: wires, k: g(0.08), w: 0.8 }, { d: poles, f: g(0.05) })
    return out
  },

  table(r, t) {
    const y = 158 + r() * 12
    const dir = r() > 0.5 ? 1 : -1
    const out = [
      { d: all(-M, y), f: lin(dir > 0 ? 0 : W, 0, dir > 0 ? W : 0, 90, [0, g(0.68)], [1, g(0.18)]) },
      { d: all(y), f: lin(0, y, 0, H + M, [0, g(0.86)], [1, g(0.4)]) },
    ]
    const shape = {
      bottle: (x, k) => `M${n(x - 11 * k)} ${n(y + 16)}V${n(y - 50 * k)}q0 ${n(-14 * k)} ${n(7 * k)} ${n(-18 * k)}v${n(-24 * k)}h${n(8 * k)}v${n(24 * k)}q${n(7 * k)} ${n(4 * k)} ${n(7 * k)} ${n(18 * k)}V${n(y + 16)}z`,
      bowl: (x, k) => `M${n(x - 34 * k)} ${n(y - 16 * k)}h${n(68 * k)}q${n(-4 * k)} ${n(34 * k)} ${n(-34 * k)} ${n(34 * k)}t${n(-34 * k)} ${n(-34 * k)}z`,
      ball: (x, k) => disc(x, y + 16 - 15 * k, 15 * k),
      jar: (x, k) => box(x - 17 * k, y + 16 - 44 * k, 34 * k, 44 * k) + box(x - 13 * k, y + 16 - 51 * k, 26 * k, 7 * k),
    }
    const kinds = shuffle(Object.keys(shape), r)
    const spots = [96, 158, 214, 268].map((x) => x + (r() - 0.5) * 18)
    spots.forEach((x) => out.push({ d: poly([x - 13, y + 13], [x + 13, y + 17], [x + dir * (118 + t * 16) + 12, y + 44], [x + dir * (118 + t * 16) - 16, y + 38]), f: g(0.08), a: 0.62, b: 3 }))
    kinds.forEach((k, i) => {
      const x = spots[i]
      const v = 0.1 + r() * 0.4
      out.push({ d: shape[k](x, 1 + r() * 0.28), f: lin(x - dir * 20, 0, x + dir * 20, 0, [0, g(v + 0.46)], [0.4, g(v + 0.08)], [1, g(v * 0.3)]) })
      out.push({ d: disc(x - dir * 7, y - 10, 1.6, 9), f: g(1), a: 0.7, b: 0.8 })
    })
    return out
  },

  blinds(r, t) {
    const out = [{ d: all(), f: lin(0, 0, W, H, [0, g(0.09)], [1, g(0.2)]) }]
    const lean = 0.16 + r() * 0.2
    const gap = 17 + r() * 6
    let d = ''
    for (let y = -90 + t * 5; y < H + 60; y += gap) d += poly([-M, y], [W + M, y + W * lean], [W + M, y + W * lean + gap * 0.5], [-M, y + gap * 0.5])
    out.push({ d, f: lin(0, 0, W, 60, [0, g(0.4)], [0.5, g(0.98)], [1, g(0.45)]), b: 1.6 })
    // the shadow of a plant falls across them
    const px = 190 + r() * 60
    let leaves = ''
    for (let i = 0; i < 11; i++) {
      const a = -Math.PI / 2 + (i - 5) * 0.27 + r() * 0.1 + t * 0.02
      const L = 92 + r() * 46
      const x2 = px + Math.cos(a) * L
      const y2 = 208 + Math.sin(a) * L
      const nx = -Math.sin(a) * 13
      const ny = Math.cos(a) * 13
      leaves += `M${n(px)} 208Q${n((px + x2) / 2 + nx)} ${n((208 + y2) / 2 + ny)} ${n(x2)} ${n(y2)}Q${n((px + x2) / 2 - nx)} ${n((208 + y2) / 2 - ny)} ${n(px)} 208z`
    }
    out.push({ d: leaves, f: g(0.03), a: 0.86, b: 1.4 })
    out.push({ d: poly([px - 24, 204], [px + 24, 204], [px + 17, H + M], [px - 17, H + M]), f: g(0.02), b: 1.4 })
    return out
  },

  tree(r, t) {
    const gy = 194
    const x0 = 120 + r() * 120
    const out = [
      { d: all(), f: lin(0, -M, 0, gy, [0, g(0.66)], [1, g(0.95)]) },
      { d: `M${-M} ${gy + 6}Q120 ${gy - 12} ${W + M} ${gy + 8}V${H + M}H${-M}z`, f: lin(0, gy, 0, H + 20, [0, g(0.44)], [1, g(0.86)]) },
    ]
    const level = ['', '', '', '', '', '']
    const grow = (x, y, a, len, k) => {
      const x2 = x + Math.cos(a) * len
      const y2 = y + Math.sin(a) * len
      level[k] += `M${n(x)} ${n(y)}Q${n((x + x2) / 2 + (r() - 0.5) * 6)} ${n((y + y2) / 2)} ${n(x2)} ${n(y2)}`
      if (k === 5) return
      const m = r() > 0.45 || k < 2 ? 2 : 3
      for (let i = 0; i < m; i++) grow(x2, y2, a + (i - (m - 1) / 2) * (0.62 + r() * 0.3) + (r() - 0.5) * 0.25 + t * 0.015, len * (0.7 + r() * 0.14), k + 1)
    }
    grow(x0, gy + 4, -Math.PI / 2 + (r() - 0.5) * 0.16, 50, 0)
    level.forEach((d, i) => out.push({ d, k: g(0.05 + i * 0.03), w: [9, 5.6, 3.6, 2.2, 1.3, 0.8][i] }))
    out.push({ d: poly([x0 - 5, gy + 3], [x0 + 5, gy + 3], [x0 + 130, H + 22], [x0 + 104, H + 22]), f: g(0.1), a: 0.4, b: 2.5 })
    let posts = ''
    for (let i = 0; i < 12; i++) posts += box(-30 + i * 38, gy - 8 + Math.abs(i - 5), 3, 15)
    out.push({ d: posts + `M${-M} ${gy - 1}L170 ${gy - 5}L${W + M} ${gy + 1}l0 1L170 ${gy - 4}L${-M} ${gy}z`, f: g(0.22) })
    return out
  },

  rain(r, t) {
    const out = [{ d: all(), f: lin(0, -M, 0, H + M, [0, g(0.44)], [0.45, g(0.16)], [1, g(0.04)]) }]
    for (let i = 0; i < 4; i++) {
      const x = 30 + i * 90 + r() * 40
      out.push({ d: box(x, -M, 16 + r() * 18, 150 + r() * 80), f: lin(0, -M, 0, 200, [0, g(0.95)], [1, g(0.6, 0)]), a: 0.55, b: 5 })
    }
    for (let i = 0; i < 9; i++) {
      const k = r()
      const y = 60 + k * 170
      const x = r() * W
      const s = (0.35 + k) * (0.7 + r() * 0.7 + t * 0.1)
      let d = ''
      for (let q = 1; q < 5; q++) d += disc(x, y, 12 * q * s, 4.2 * q * s)
      out.push({ d, k: g(0.92), w: 0.8 + k, a: 0.34 + k * 0.4 })
      out.push({ d: `M${n(x)} ${n(y)}v${n(-9 * s)}`, k: g(1), w: 1.4 })
    }
    let fall = ''
    for (let i = 0; i < 46; i++) fall += `M${n(r() * 420 - 30)} ${n(r() * 260 - 20)}l-3 ${n(10 + r() * 16)}`
    out.push({ d: fall, k: g(1), w: 0.7, a: 0.4 })
    return out
  },

  arches(r, t) {
    const wl = 150 + r() * 10
    const out = [
      { d: all(-M, wl), f: lin(0, -M, 0, wl, [0, g(0.5)], [1, g(0.92)]) },
      { d: all(wl), f: lin(0, wl, 0, H + M, [0, g(0.7)], [1, g(0.12)]) },
    ]
    const w = 84 + r() * 14
    const off = -60 + r() * 40 + t * 6
    let d = `M${-M} ${n(wl - 74)}Q180 ${n(wl - 90)} ${W + M} ${n(wl - 74)}V${n(wl)}H${W + M}`
    let m = ''
    for (let i = 5; i >= 0; i--) {
      const x = off + i * w
      d += `H${n(x + w - 9)}A${n(w / 2 - 9)} ${n(w / 2 + 6)} 0 0 0 ${n(x + 9)} ${n(wl)}`
      m += `M${n(x + 9)} ${n(wl)}A${n(w / 2 - 9)} ${n(w / 2 + 2)} 0 0 0 ${n(x + w - 9)} ${n(wl)}h18V${n(wl + 78)}H${n(x - 9)}V${n(wl)}z`
    }
    out.push({ d: d + `H${-M}z`, f: lin(0, wl - 90, 0, wl, [0, g(0.32)], [1, g(0.08)]) })
    out.push({ d: `M${-M} ${n(wl - 74)}Q180 ${n(wl - 90)} ${W + M} ${n(wl - 74)}`, k: g(0.8), w: 2.4 })
    out.push({ d: m, f: lin(0, wl, 0, wl + 80, [0, g(0.07)], [1, g(0.2, 0)]), a: 0.75, b: 2 })
    let rip = ''
    for (let i = 0; i < 34; i++) rip += `M${n(r() * 420 - 30)} ${n(wl + 4 + r() * 90)}h${n(10 + r() * 40)}`
    out.push({ d: rip, k: g(0.95), w: 1, a: 0.45 })
    let lamps = ''
    for (let i = 0; i < 4; i++) lamps += box(40 + i * 92, wl - 112, 2, 32) + disc(41 + i * 92, wl - 114, 4)
    out.push({ d: lamps, f: g(0.14) })
    return out
  },

  roofglass(r, t) {
    const cx = 130 + r() * 100 + t * 6
    const cy = 268
    const out = [{ d: all(), f: rad(cx, cy, 330, [0, g(0.55)], [0.5, g(0.98)], [1, g(0.62)]) }]
    let ribs = ''
    let hoops = ''
    let shade = ''
    for (let i = 0; i <= 14; i++) {
      const a = Math.PI + (i / 14) * Math.PI
      const b = Math.PI + ((i + 1) / 14) * Math.PI
      ribs += `M${n(cx + Math.cos(a) * 60)} ${n(cy + Math.sin(a) * 60)}L${n(cx + Math.cos(a) * 420)} ${n(cy + Math.sin(a) * 420)}`
      if (r() > 0.6) {
        const q = 60 + Math.floor(r() * 5) * 48
        const p = (ang, k) => [cx + Math.cos(ang) * k, cy + Math.sin(ang) * k]
        shade += poly(p(a, q), p(b, q), p(b, q + 48), p(a, q + 48))
      }
    }
    for (let k = 60; k < 420; k += 48) hoops += `M${n(cx - k)} ${cy}A${k} ${k} 0 0 1 ${n(cx + k)} ${cy}`
    out.push({ d: shade, f: g(0.3), a: 0.6 }, { d: hoops, k: g(0.1), w: 3 }, { d: ribs, k: g(0.05), w: 4.4 })
    out.push({ d: `M${n(cx - 60)} ${cy}A60 60 0 0 1 ${n(cx + 60)} ${cy}z`, f: g(0.05) })
    return out
  },
}

export const KINDS = Object.keys(SCENES)

// How the camera moved between two exposures of one subject.
export function camera({ seed, step }) {
  const r = random(`${seed}/${step}/camera`)
  const far = step ? 1 : 0.35
  return {
    z: 1.05 + r() * 0.11 * far,
    x: (r() - 0.5) * 22 * far,
    y: (r() - 0.5) * 14 * far,
    a: (r() - 0.5) * 3 * far,
    ev: step ? (r() - 0.5) * 0.5 : 0,
  }
}

export function draw({ kind, seed, step }) {
  const drift = step ? random(`${seed}/${step}/drift`)() * 2 - 1 : 0
  return (SCENES[kind] || SCENES.sea)(random(seed), drift)
}
