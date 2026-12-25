// Twelve kinds of place, drawn from flat shapes in one of five lights. Each returns SVG markup for a 284 by 184 picture.
// Nothing here is a real place, and nothing comes from the visitor or the résumé: only a number that varies the details.

export function seedOf(text) {
  let h = 2166136261
  for (const ch of String(text)) h = Math.imul(h ^ ch.codePointAt(0), 16777619)
  return h >>> 0
}
export function random(seed) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const LIGHT = {
  day: { sky: '#8fcbd3', glow: '#d2e9dd', sea: '#2f7fa3', deep: '#23627f', far: '#93bfa5', mid: '#5a9a78', near: '#2f6c58', sun: '#f2b632', red: '#d1483b', cream: '#fbf7ec', ink: '#2d3436', wood: '#b97f4c', wall: '#ecd6ac', lit: '#d2e9dd' },
  morning: { sky: '#f7d9a4', glow: '#fdefd0', sea: '#4f9aae', deep: '#2f7fa3', far: '#b9c79b', mid: '#7fae86', near: '#3d7565', sun: '#ee8747', red: '#d1483b', cream: '#fbf7ec', ink: '#2d3436', wood: '#c08a55', wall: '#bfd8cf', lit: '#fdefd0' },
  dusk: { sky: '#ee9a64', glow: '#f8cf8d', sea: '#3c6d8c', deep: '#2b5170', far: '#c06d62', mid: '#8a4d63', near: '#4b3a55', sun: '#fbe6a8', red: '#c8402f', cream: '#fbf0d8', ink: '#2b2a3a', wood: '#9a6048', wall: '#e2b184', lit: '#fbe6a8' },
  night: { sky: '#1e3d58', glow: '#33647e', sea: '#285f7d', deep: '#17435e', far: '#2d5a6e', mid: '#20485a', near: '#142e3f', sun: '#f7dc8c', red: '#c9483c', cream: '#f4ead0', ink: '#101e29', wood: '#80573f', wall: '#3f6476', lit: '#f7dc8c' },
  rain: { sky: '#a7bab9', glow: '#d3dcd2', sea: '#4b7f90', deep: '#356474', far: '#8caa9f', mid: '#5b8877', near: '#345c50', sun: '#f2b632', red: '#c94a3d', cream: '#f8f3e6', ink: '#2d3436', wood: '#a0785a', wall: '#dccfb4', lit: '#f5d98a' },
}
export const TIMES = Object.keys(LIGHT)
export const lightOf = (time) => LIGHT[time] || LIGHT.day

// ---- shapes

const n = (v) => Math.round(v * 10) / 10
const box = (x, y, w, h, f, r = 0, more = '') => `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" fill="${f}"${r ? ` rx="${r}"` : ''}${more}/>`
const disc = (x, y, r, f, more = '') => `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill="${f}"${more}/>`
const oval = (x, y, rx, ry, f, more = '') => `<ellipse cx="${n(x)}" cy="${n(y)}" rx="${n(rx)}" ry="${n(ry)}" fill="${f}"${more}/>`
const area = (d, f, more = '') => `<path d="${d}" fill="${f}"${more}/>`
const line = (d, c, w = 2, more = '') => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"${more}/>`
const at = (x, y, inner, s = 1) => `<g transform="translate(${n(x)} ${n(y)})${s !== 1 ? ` scale(${s})` : ''}">${inner}</g>`
const range = (k, f) => Array.from({ length: k }, (_, i) => f(i)).join('')

// The printer's dots, growing towards the horizon. The ten sizes are shared by every card (see Dots in Front.jsx).
function sky(c, horizon, top = 14) {
  const rows = Math.max(1, Math.round((horizon - top) / 6))
  return (
    box(0, 0, 284, horizon + 1, c.sky) +
    range(rows, (i) => box(0, top + i * 6, 284, 6, `url(#pr-dot-${Math.min(9, Math.floor((i / rows) * 10))}${i % 2 ? 'b' : 'a'})`)) +
    ''
  )
}
const gull = (x, y, s, c) => line(`M${x - 6 * s} ${y - 2 * s}q${3 * s} ${-3 * s} ${6 * s} ${1 * s}q${3 * s} ${-4 * s} ${6 * s} ${-1 * s}`, c, 1.4)
const tree = (x, y, s, c, trunk) => box(x - 1.3 * s, y - 14 * s, 2.6 * s, 14 * s, trunk) + oval(x, y - 24 * s, 9 * s, 13 * s, c)
const pine = (x, y, s, c) => area(`M${x} ${y - 34 * s}l${10 * s} ${34 * s}h${-20 * s}z`, c)
const sun = (x, y, r, c) => disc(x, y, r, c.sun)
const waves = (rnd, y0, y1, k, c) => range(k, () => {
  const y = y0 + rnd() * (y1 - y0)
  const w = 6 + rnd() * 16
  return line(`M${n(rnd() * 270)} ${n(y)}h${n(w)}`, c, 1.4, ' opacity=".55"')
})
const glitter = (x, y, k, c) => range(k, (i) => box(x - (13 - i * 1.6), y + i * 5, 26 - i * 3.2, 2, c, 1, ' opacity=".85"'))
const sail = (x, y, s, a, b, hull, mast) =>
  at(x, y, box(-0.8, -50, 1.8, 50, mast) + area('M3 -48C18 -34 24 -18 25 -6H3z', a) + area('M-3 -42C-12 -28 -17 -16 -18 -6H-3z', b) + area('M-24 0H28C25 9 19 12 14 12H-13C-19 11 -22 6 -24 0z', hull) + box(-22, 14, 44, 1.8, hull, 1, ' opacity=".45"') + box(-13, 18, 26, 1.6, hull, 1, ' opacity=".35"'), s)

// ---- the twelve views

const DRAW = {
  harbour(c, r) {
    const x = 60 + r() * 24
    return (
      sky(c, 98) + sun(222, 74, 17, c) + gull(120, 74, 1, c.cream) + gull(141, 66, 0.8, c.cream) +
      area('M0 98C20 80 48 76 78 86C100 92 118 94 140 98z', c.far) + area('M0 98C14 90 30 88 52 98z', c.mid) +
      box(0, 98, 284, 86, c.sea) + box(0, 98, 284, 5, c.deep) + glitter(222, 107, 7, c.sun) + waves(r, 108, 160, 15, c.cream) +
      // the far pier and its light
      box(176, 95, 108, 6, c.ink) + range(9, (i) => box(180 + i * 12, 101, 2, 7, c.ink)) + box(252, 74, 9, 21, c.cream) + box(252, 81, 9, 6, c.red) + area('M250 74h13l-6.500 -8z', c.ink) +
      sail(x, 132, 1.05, c.cream, c.red, c.ink, c.ink) +
      // a fishing boat
      at(172, 148, box(12, -24, 22, 16, c.cream) + box(16, -20, 6, 6, c.deep) + box(25, -20, 6, 6, c.deep) + box(9, -27, 28, 4, c.ink) + line('M0 -8V-42M0 -40L-20 -9M0 -40L36 -10', c.ink, 1.5) + area('M-30 -10H50C47 4 41 8 36 8H-18C-25 6 -28 -1 -30 -10z', c.red) + area('M-30 -10H50l-1 4H-29z', c.sun) + box(-14, 11, 46, 2, c.red, 1, ' opacity=".5"')) +
      // the quay in front
      box(0, 168, 284, 16, c.wood) + box(0, 168, 284, 3, c.cream, 0, ' opacity=".45"') + range(7, (i) => box(22 + i * 42, 171, 1.5, 13, c.ink, 0, ' opacity=".35"')) +
      [44, 232].map((b) => box(b, 157, 12, 12, c.ink, 2) + box(b - 2, 155, 16, 5, c.ink, 2)).join('') + line('M52 162C90 178 110 160 142 150', c.cream, 1.6)
    )
  },

  houses(c, r) {
    const walls = [c.red, c.cream, c.sea, c.sun, c.wood, c.cream, c.mid]
    let x = -10
    const start = Math.floor(r() * 7)
    let row = ''
    for (let i = 0; x < 290; i++) {
      const w = 40 + Math.floor(r() * 3) * 5
      const top = 92 - Math.floor(r() * 4) * 7
      const wall = walls[(i + start) % walls.length]
      const pale = wall === c.cream || wall === c.sun
      const roof = [c.ink, c.near, c.deep][i % 3]
      const shape = i % 3
      row += box(x, top, w, 156 - top, wall)
      row += shape === 0 ? area(`M${x - 2} ${top}L${x + w / 2} ${top - 24}L${x + w + 2} ${top}z`, roof) : shape === 1 ? area(`M${x} ${top}v-8h8v-7h${w / 2 - 14}v-7h12v7h${w / 2 - 14}v7h8v8z`, wall) + box(x, top - 1, w, 2, c.ink) : area(`M${x - 2} ${top}l6 -17h${w - 8}l6 17z`, roof)
      row += box(x + w * 0.7, top - 27, 6, 14, c.ink)
      const glass = pale ? c.deep : c.lit
      for (const [a, b] of [[0.16, 12], [0.6, 12], [0.6, 40]]) {
        const wx = x + w * a
        row += box(wx - 1.5, top + b - 1.5, 13, 17, c.cream) + box(wx, top + b, 10, 14, glass) + box(wx + 4.4, top + b, 1.2, 14, c.cream) + box(wx, top + b + 6.4, 10, 1.2, c.cream)
        if (b === 12) row += box(wx - 2.500, top + b + 15, 15, 2.500, c.ink)
      }
      row += box(x + w * 0.16 - 1, 128, 13, 28, c.ink) + box(x + w * 0.16 + 0.5, 130, 10, 26, pale ? c.red : c.cream) + disc(x + w * 0.16 + 8, 144, 1, c.ink)
      x += w
    }
    return (
      sky(c, 120, 8) + sun(48, 50, 13, c) + area('M0 110C60 74 120 92 160 84C210 72 250 80 284 92V140H0z', c.far) + row +
      box(0, 156, 284, 7, c.cream) + box(0, 163, 284, 21, c.ink) + range(8, (i) => box(8 + i * 38, 173, 18, 2, c.cream, 0, ' opacity=".8"')) +
      box(140, 106, 2.500, 52, c.ink) + area('M135 98h12l-2.500 10h-7z', c.sun) + box(134, 95, 14, 3, c.ink) +
      at(222, 157, area('M-9 0h18l-3 -11h-12z', c.red) + disc(0, -19, 11, c.near) + disc(-4, -22, 3, c.mid)) + at(28, 157, area('M-7 0h14l-2 -9h-10z', c.sea) + disc(0, -15, 8, c.near), 0.9)
    )
  },

  hillside(c, r) {
    const sheep = (x, y) => at(x, y, box(-4, 2, 1.400, 5, c.ink) + box(3, 2, 1.400, 5, c.ink) + oval(0, 0, 7, 4.500, c.cream) + oval(7, -1.500, 2.800, 2.300, c.ink))
    const x = r() * 20
    return (
      sky(c, 104) + sun(66 + x, 78, 19, c) + area('M0 104C40 76 80 84 120 92C170 66 220 70 284 90V184H0z', c.far) +
      area('M0 124C60 92 130 116 170 108C220 98 250 100 284 114V184H0z', c.mid) +
      range(7, (i) => line(`M${170 + i * 17} ${n(109 - i * 0.7)}C${168 + i * 22} 122 ${172 + i * 26} 132 ${182 + i * 30} 144`, c.far, 1.6, ' opacity=".75"')) +
      pine(24, 122, 0.7, c.near) + pine(36, 120, 0.9, c.near) + pine(49, 121, 0.6, c.near) +
      area('M0 150C70 118 150 146 284 130V184H0z', c.near) + area('M118 184C126 164 172 160 158 148C148 140 176 136 186 137C178 141 172 143 184 150C198 160 166 168 162 184z', c.sun) +
      at(206, 128, box(0, -18, 34, 22, c.cream) + area('M-4 -17L7 -34H28L38 -17z', c.red) + box(24, -38, 5, 12, c.ink) + box(5, -11, 7, 8, c.lit) + box(21, -12, 7, 16, c.ink)) +
      tree(252, 134, 1, c.mid, c.ink) + tree(268, 136, 0.8, c.far, c.ink) + tree(194, 134, 0.7, c.mid, c.ink) +
      sheep(48, 158) + sheep(72, 150) + sheep(84 + x / 2, 166) + sheep(242, 162) +
      line('M0 178H112M172 178H284', c.cream, 1.500, ' opacity=".6"') + range(18, (i) => (i * 16 > 108 && i * 16 < 172 ? '' : box(4 + i * 16, 170, 2, 14, c.cream, 0, ' opacity=".6"')))
    )
  },

  classroom(c, r) {
    const desk = (x) => at(x, 160, box(-34, -4, 68, 6, c.wood) + box(-34, 2, 68, 7, c.ink) + box(-30, 8, 4, 20, c.ink) + box(26, 8, 4, 20, c.ink))
    return (
      box(0, 0, 284, 184, c.wall) + box(0, 146, 284, 38, c.mid) + box(0, 142, 284, 4, c.cream) +
      // the window and what is outside it
      box(54, 46, 176, 86, c.cream) + `<svg x="60" y="52" width="164" height="74" viewBox="0 24 164 74">` +
      sky(c, 80, 20) + sun(118, 58, 12, c) + area('M0 80C30 60 60 66 90 74C120 58 150 62 164 70V110H0z', c.far) + area('M0 90C40 74 90 88 164 78V110H0z', c.mid) + tree(28, 96, 0.8, c.near, c.ink) + tree(48, 98, 0.6, c.near, c.ink) + `</svg>` +
      range(3, (i) => box(99 + i * 41, 48, 4, 82, c.cream)) + box(56, 76, 172, 3.500, c.cream) + box(46, 130, 192, 6, c.wood) +
      // on the sill: a globe, a plant, books
      at(76, 130, disc(0, -15, 11, c.sea) + area('M-7 -22C-2 -26 4 -23 1 -18C-2 -14 -6 -12 -9 -15zM3 -12C8 -15 11 -12 7 -7C4 -5 2 -8 3 -12z', c.near) + line('M-13 -15A13 13 0 0 0 9 -5', c.ink, 1.800) + box(-6, -3, 12, 3, c.ink)) +
      at(204, 130, area('M-8 0h16l2 -11h-20z', c.red) + area('M0 -11C-14 -16 -14 -28 -11 -32C-4 -28 -1 -20 0 -11zM0 -11C14 -14 16 -24 14 -30C6 -27 1 -20 0 -11zM0 -11C-3 -24 0 -34 3 -38C8 -32 5 -20 0 -11z', c.near)) +
      // the edge of the blackboard
      box(248, 40, 50, 74, c.wood) + box(252, 44, 46, 66, c.ink) + line('M260 56h20M260 66h16M260 76h20M260 96l8 -8l8 8', c.cream, 1.800, ' opacity=".85"') +
      box(8, 52, 30, 38, c.cream) + area('M12 84l8 -14l6 8l4 -5l4 11z', c.sea) + disc(28, 62, 4, c.sun) +
      desk(64) + desk(150) + desk(236) +
      at(48, 156, box(-12, -5, 24, 5, c.red) + box(-10, -10, 22, 5, c.cream) + box(-13, -15, 22, 5, c.sea)) + at(80, 156, disc(0, -6, 6, c.red) + line('M0 -12q1 -4 4 -4', c.ink, 1.500)) +
      at(150, 156, area('M-22 0l4 -4h36l4 4z', c.cream) + line('M0 0v-4', c.ink, 1)) + at(236, 156, box(-6, -14, 12, 14, c.sun, 1) + line(`M-3 -14l-3 -12M1 -14l0 -14M4 -14l4 -${n(9 + r() * 3)}`, c.ink, 1.800))
    )
  },

  workbench(c, r) {
    return (
      box(0, 0, 284, 184, c.wall) + box(18, 44, 248, 74, c.far) + range(6, (j) => range(20, (i) => disc(26 + i * 12.300, 51 + j * 12, 0.900, c.ink, ' opacity=".35"'))) + box(18, 44, 248, 3, c.cream) + box(18, 116, 248, 3, c.near) +
      // tools on their pegs: saw, hammer, square, spanners, brush
      at(34, 60, area('M20 2L82 12V20L20 22z', c.cream) + area('M20 0C8 -2 0 4 0 12C0 20 8 26 20 24z', c.wood) + oval(10, 12, 4.500, 5.500, c.far) + line('M20 22L82 20', c.ink, 1.200, ' stroke-dasharray="2 3"')) +
      at(140, 58, box(-3, 8, 6, 44, c.wood, 2) + area('M-16 0H10C15 0 17 3 18 8H10V11H-16z', c.ink)) +
      at(170, 56, box(0, 0, 6, 46, c.wood) + box(0, 40, 36, 6, c.ink) + range(5, (i) => box(11 + i * 5, 40, 1, 3, c.cream))) +
      at(222, 58, area('M-5 0V8H5V0C10 2 11 12 4 16V40C10 44 9 54 4 56V49H-4V56C-9 54 -10 44 -4 40V16C-11 12 -10 2 -5 0z', c.red)) +
      at(246, 60, box(-2.500, 0, 5, 24, c.wood, 2) + box(-6, 24, 12, 7, c.ink) + area('M-6 31h12l-2 14h-8z', c.cream)) +
      // the lamp
      line('M108 0V22', c.ink, 2) + area('M90 38C90 26 99 21 108 21S126 26 126 38z', c.red) + area('M92 38H124L160 142H56z', c.sun, ' opacity=".24"') + oval(108, 39, 8, 3, c.lit) +
      // the bench
      box(0, 142, 284, 12, c.wood) + box(0, 142, 284, 3, c.cream, 0, ' opacity=".4"') + box(0, 154, 284, 30, c.ink) + box(24, 158, 96, 26, c.near) + box(134, 158, 96, 26, c.near) + disc(72, 170, 3, c.sun) + disc(182, 170, 3, c.sun) +
      at(30, 142, box(-8, -5, 40, 5, c.ink) + box(-4, -22, 10, 17, c.red) + box(16, -22, 10, 17, c.red) + box(6, -15, 10, 6, c.ink) + line('M26 -13h12M38 -20v14', c.ink, 2.500)) +
      at(92, 142, box(0, -7, 92, 7, c.wood) + box(0, -7, 92, 2, c.cream, 0, ' opacity=".5"') + box(92, -7, 2, 7, c.ink) + at(30 + r() * 24, -7, area('M-20 0V-7C-14 -10 6 -10 12 -14L20 -7V0z', c.sea) + box(-4, -13, 5, 6, c.ink)) + line('M66 -8c0 -8 9 -8 9 -2c0 4 -5 4 -5 1M80 -8c0 -6 7 -6 7 -1', c.sun, 2)) +
      at(222, 142, box(-9, -20, 18, 20, c.cream, 2) + box(-9, -13, 18, 6, c.sea) + line('M-5 -20l-3 -16M0 -20v-20M5 -20l4 -14', c.ink, 2) + disc(-8, -37, 2.500, c.red) + box(-2, -46, 4, 8, c.sun, 1)) +
      at(254, 142, box(-10, -14, 22, 14, c.sun) + line('M-10 -9h22M-5 -14v14', c.ink, 1))
    )
  },

  city(c, r) {
    const tower = (x, w, h, f, lit, roof) => {
      const top = 156 - h
      let s = box(x, top, w, h, f)
      if (roof === 1) s += box(x + w / 2 - 1, top - 16, 2, 16, f)
      if (roof === 2) s += area(`M${x} ${top}L${x + w / 2} ${top - 16}L${x + w} ${top}z`, f)
      if (roof === 3) s += box(x + 5, top - 7, w - 10, 7, f)
      const cols = Math.floor((w - 6) / 8)
      const pad = (w - cols * 8 + 3) / 2
      for (let j = 0; j < Math.floor((h - 12) / 11); j++) for (let i = 0; i < cols; i++) if (r() > 0.22) s += box(x + pad + i * 8, top + 7 + j * 11, 5, 6.500, lit)
      return s
    }
    return (
      sky(c, 130, 8) + sun(226, 60, 15, c) +
      range(9, (i) => box(i * 33 - 6, 84 + ((i * 37) % 28), 30, 80, c.far)) +
      tower(4, 34, 78, c.sea, c.glow, 0) + tower(74, 30, 88, c.deep, c.lit, 1) + tower(136, 38, 72, c.sea, c.lit, 3) + tower(206, 30, 82, c.mid, c.lit, 2) + tower(250, 40, 66, c.deep, c.glow, 1) +
      tower(34, 42, 58, c.red, c.cream, 3) + tower(102, 36, 52, c.cream, c.deep, 0) + tower(172, 36, 56, c.sun, c.deep, 0) + tower(230, 30, 42, c.red, c.cream, 2) +
      box(0, 154, 284, 5, c.cream) + box(0, 159, 284, 25, c.ink) + line('M0 128H284', c.ink, 1) +
      // a tram, passing
      at(96 + r() * 40, 170, line('M42 -34l8 -9l-8 -0', c.ink, 1.500) + box(0, -34, 88, 30, c.red, 4) + box(0, -18, 88, 4, c.sun) + range(5, (i) => box(6 + i * 16, -30, 12, 11, c.lit, 1)) + box(-2, -36, 92, 4, c.ink, 2) + range(4, (i) => disc(14 + i * 20, -3, 4, c.cream))) +
      box(0, 173, 284, 1.500, c.cream, 0, ' opacity=".6"') + tree(22, 156, 0.85, c.near, c.ink) + tree(254, 156, 0.95, c.near, c.ink) + tree(272, 156, 0.7, c.mid, c.ink)
    )
  },

  garden(c, r) {
    const bed = (y, x0, x1, f, g) => box(x0, y, x1 - x0, 8, c.wood, 3) + range(Math.floor((x1 - x0) / 11), (i) => line(`M${x0 + 7 + i * 11} ${y + 2}v-8`, c.near, 1.800) + disc(x0 + 7 + i * 11, y - 8 - (i % 2) * 3, 4, (i + Math.floor(r() * 2)) % 3 ? f : g))
    return (
      sky(c, 112) + sun(40, 72, 15, c) + area('M0 112C50 88 90 96 140 100C200 84 250 92 284 100V130H0z', c.far) + box(0, 122, 284, 62, c.mid) + area('M0 122C20 116 40 116 60 122zM210 122C230 112 262 112 284 118V124H210z', c.near) +
      tree(20, 126, 1.150, c.near, c.ink) + tree(40, 128, 0.8, c.mid, c.ink) + tree(262, 126, 1.250, c.near, c.ink) + tree(240, 128, 0.8, c.mid, c.ink) +
      // the glasshouse
      at(142, 132, box(-72, -44, 144, 44, c.glow) + area('M-76 -44C-60 -64 -34 -72 0 -74C34 -72 60 -64 76 -44z', c.glow) +
        area('M-60 -8c-6 -16 6 -22 4 -30c12 8 10 22 6 30zM-34 -8c-4 -24 4 -28 8 -40c6 12 10 28 4 40zM30 -8c-6 -18 2 -30 8 -34c6 10 10 20 4 34zM54 -8c-4 -12 0 -20 6 -26c6 8 6 18 2 26z', c.near) + disc(-50, -26, 3, c.red) + disc(38, -28, 3, c.red) + disc(-24, -30, 3, c.sun) + disc(60, -22, 2.500, c.sun) +
        range(9, (i) => box(-73 + i * 18, -44, 2, 40, c.cream)) + line('M-76 -44H76M-54 -58C-54 -50 -54 -48 -54 -44M-36 -67V-44M-18 -72V-44M0 -74V-44M18 -72V-44M36 -67V-44M54 -58V-44M-62 -56C-40 -62 40 -62 62 -56', c.cream, 2) + line('M-76 -44C-60 -64 -34 -72 0 -74C34 -72 60 -64 76 -44', c.ink, 2.500) +
        box(-74, -8, 148, 8, c.red) + box(-12, -36, 24, 36, c.ink) + box(-10, -34, 9, 24, c.lit) + box(1, -34, 9, 24, c.lit) + box(-3, -82, 6, 9, c.ink) + disc(0, -84, 3.500, c.ink)) +
      area('M130 132H154L186 184H98z', c.sun) + area('M130 132h2L104 184h-6zM152 132h2l32 52h-6z', c.cream, ' opacity=".7"') +
      bed(150, 14, 112, c.red, c.cream) + bed(150, 172, 270, c.sun, c.red) + bed(172, -6, 92, c.cream, c.sun) + bed(172, 192, 290, c.red, c.cream) +
      at(118, 176, area('M-7 0h14l-1 -13h-12z', c.sea) + line('M7 -9l9 -6M-7 -10c-8 0 -7 9 0 8', c.sea, 2.500))
    )
  },

  shopfront(c, r) {
    const loaf = (x, y, w) => area(`M${x} ${y}v-5c0 -7 ${w} -7 ${w} 0v5z`, c.wood) + line(`M${x + w * 0.3} ${y - 8}l2 5M${x + w * 0.6} ${y - 8}l2 5`, c.cream, 1.200)
    const jar = (x, y, f) => box(x, y - 13, 10, 13, f, 2) + box(x + 1, y - 16, 8, 3, c.ink)
    return (
      sky(c, 60, 4) + box(6, 40, 272, 122, c.sea) + box(0, 34, 284, 8, c.ink) + box(14, 48, 256, 20, c.cream) + range(5, (i) => box(96 + i * 20, 55, 12, 6, i % 2 ? c.red : c.ink, 1)) +
      // window and door
      box(18, 82, 154, 60, c.ink) + box(22, 86, 146, 52, c.lit) + box(22, 110, 146, 2.500, c.wood) + box(22, 135, 146, 3, c.wood) + box(94, 82, 3, 60, c.ink) +
      loaf(28, 110, 22) + loaf(54, 110, 26) + jar(104, 110, c.red) + jar(119, 110, c.sun) + jar(134, 110, c.near) + jar(149, 110, c.cream) + loaf(28, 135, 30) + at(76, 135, area('M-9 0h18l2 -8h-22z', c.red) + disc(-4, -10, 4, c.sun) + disc(4, -10, 4, c.sun) + disc(0, -14, 4, c.sun)) +
      at(120, 135, area('M-12 0h24c2 -6 1 -14 -4 -16h-16c-5 2 -6 10 -4 16z', c.sea) + line('M12 -11c8 -1 5 8 1 8M-12 -8l-8 -5', c.sea, 2.500) + box(-5, -19, 10, 3, c.ink)) + loaf(142, 135, 22) +
      box(190, 82, 62, 80, c.ink) + box(195, 87, 52, 75, c.sun) + box(202, 94, 38, 34, c.lit) + box(219.500, 94, 2, 34, c.sun) + disc(241, 136, 2.500, c.ink) + box(202, 134, 30, 20, c.wood, 0, ' opacity=".5"') +
      // the awning
      range(16, (i) => { const x = 10 + i * 16.500; return area(`M${n(14 + i * 16)} 66h16L${n(x + 16.500)} 86v5a8.250 7 0 0 1 -16.500 0v-5z`, i % 2 ? c.cream : c.red) }) +
      box(0, 162, 284, 22, c.wall) + box(0, 162, 284, 3, c.cream) + line('M60 165l-8 19M130 165l-2 19M200 165l6 19M262 165l12 19', c.ink, 1, ' opacity=".3"') +
      // crates on the pavement
      at(24, 172, range(5, (i) => disc(8 + i * 11, -21, 6, i % 2 ? c.sun : c.red)) + box(0, -20, 60, 20, c.wood) + box(0, -13, 60, 2, c.ink) + box(0, -6, 60, 2, c.ink)) + at(92, 172, range(4, (i) => oval(9 + i * 12, -20, 7, 6, c.near)) + box(0, -18, 54, 18, c.wood) + box(0, -10, 54, 2, c.ink)) +
      at(268, 170, area('M-9 0h18l2 -14h-22z', c.red) + disc(0, -26, 13, c.near) + disc(-4 + r() * 6, -30, 3, c.mid))
    )
  },

  desk(c, r) {
    return (
      box(0, 0, 284, 184, c.wall) +
      // the window
      box(150, 44, 112, 84, c.cream) + `<svg x="155" y="49" width="102" height="74" viewBox="0 20 102 74">` + sky(c, 78, 20) + sun(72, 46, 10, c) + area('M0 78C24 60 50 70 102 62V100H0z', c.far) + area('M0 88C30 78 60 82 102 78V100H0z', c.mid) + range(4, (i) => box(8 + i * 13, 70 - (i % 2) * 5, 11, 24, i % 2 ? c.cream : c.red) + area(`M${7 + i * 13} ${70 - (i % 2) * 5}l6.500 -8l6.500 8z`, c.ink)) + `</svg>` + box(204, 46, 4, 80, c.cream) + box(152, 84, 108, 3.500, c.cream) + box(144, 126, 124, 5, c.wood) +
      // pinned sheets
      at(22, 50, box(0, 0, 40, 30, c.cream) + line('M6 22C14 8 20 24 34 10', c.sea, 2) + disc(20, 1, 2, c.red)) + at(70, 56, box(0, 0, 30, 38, c.sun) + box(6, 8, 18, 12, c.cream) + line('M6 27h18M6 32h12', c.ink, 1.500) + disc(15, 1, 2, c.ink)) + at(112, 48, box(0, 0, 26, 26, c.sea) + disc(13, 13, 7, c.cream) + disc(13, 1, 2, c.red)) +
      // the desk
      box(0, 146, 284, 10, c.wood) + box(0, 146, 284, 2.500, c.cream, 0, ' opacity=".4"') + box(0, 156, 284, 28, c.near) + box(16, 161, 70, 23, c.ink, 0, ' opacity=".35"') + disc(51, 172, 3, c.sun) +
      at(46, 146, box(-14, -4, 28, 4, c.ink, 2) + line('M0 -4L-14 -34L16 -52', c.red, 3.500) + disc(-14, -34, 3.500, c.ink) + area('M10 -62L32 -52L26 -36L6 -48z', c.red) + area('M7 -47L25 -37L64 0H-4z', c.sun, ' opacity=".28"')) +
      at(134, 146, area('M-52 0L-40 -13H46L56 0z', c.cream) + area('M-42 -2L-33 -11H8L10 -2z', c.sea) + line('M18 -10h22M20 -6h26M-26 -5l8 -4l8 4l8 -4', c.ink, 1.300) + area('M30 -14l24 -9l2 4l-24 9z', c.sun) + area('M30 -14l2 4l-6 0z', c.ink)) +
      at(214, 146, box(-10, -18, 18, 18, c.red, 2) + line('M8 -14c8 -1 8 9 0 9', c.red, 2.500) + line(`M-6 -18l-4 -15M-1 -18l0 -${n(16 + r() * 5)}M4 -18l4 -13`, c.ink, 2)) + at(250, 146, box(-16, -6, 34, 6, c.sea) + box(-13, -12, 30, 6, c.cream) + box(-15, -18, 28, 6, c.sun))
    )
  },

  bridge(c, r) {
    const x = 26 + r() * 40
    return (
      sky(c, 108) + sun(56, 66, 16, c) + area('M0 108C30 74 66 66 100 92C140 58 200 62 284 88V130H0z', c.far) + area('M0 122C40 98 80 108 120 112C180 96 240 100 284 104V140H0z', c.mid) +
      box(0, 134, 284, 50, c.sea) + waves(r, 140, 180, 12, c.cream) + area('M0 184V136C24 140 40 156 34 184zM284 184V132C254 136 236 154 246 184z', c.near) +
      // the viaduct
      area(`M0 90H284V100H284V148H276${[0, 1, 2, 3, 4].map((i) => { const a = 276 - i * 56; return `H${a}V124A22 22 0 0 0 ${a - 44} 124V148` }).join('')}H0z`, c.wood) + box(0, 88, 284, 5, c.cream) + range(24, (i) => box(3 + i * 12, 81, 1.500, 8, c.ink)) + box(0, 80, 284, 1.500, c.ink) +
      range(5, (i) => box(220 - i * 56 + 1, 146, 11, 5, c.ink, 0, ' opacity=".4"')) +
      // the train
      at(x, 88, area('M170 0V-14C170 -20 164 -22 158 -22H120V0z', c.red) + box(120, -9, 50, 3, c.sun) + box(152, -18, 12, 8, c.lit, 1) + range(2, (i) => box(127 + i * 11, -18, 8, 8, c.lit, 1)) + [0, 60].map((d) => box(d, -21, 57, 21, c.sea, 2) + box(d, -9, 57, 3, c.cream) + range(4, (i) => box(d + 5 + i * 13, -18, 9, 7, c.lit, 1)) + box(d + 56, -5, 5, 2, c.ink)).join('') + range(9, (i) => disc(8 + i * 19, 0, 3, c.ink))) +
      at(176, 168, area('M-22 0H22C20 7 16 9 12 9H-13C-18 8 -20 5 -22 0z', c.cream) + box(-6, -10, 16, 10, c.red) + box(-3, -7, 4, 4, c.cream)) + tree(14, 146, 0.8, c.mid, c.ink) + tree(268, 144, 0.9, c.mid, c.ink) + tree(254, 150, 0.6, c.far, c.ink)
    )
  },

  lighthouse(c, r) {
    const hut = (x, f) => at(x, 170, box(0, -22, 24, 22, c.cream) + range(3, (i) => box(i * 8, -22, 4, 22, f)) + area('M-3 -21L12 -35L27 -21z', f) + box(8, -14, 8, 14, c.ink))
    return (
      sky(c, 106) + area('M206 62L0 30V74z', c.sun, ' opacity=".35"') + area('M214 62L284 44V78z', c.sun, ' opacity=".35"') + gull(60, 84, 1, c.cream) + gull(84, 92, 0.8, c.cream) +
      box(0, 106, 284, 60, c.sea) + box(0, 106, 284, 4, c.deep) + waves(r, 114, 146, 11, c.cream) + sail(52, 124, 0.45, c.cream, c.sun, c.ink, c.ink) +
      area('M134 146C146 128 170 126 180 118C200 112 250 108 284 112V170H120z', c.near) + area('M134 146C150 138 160 142 176 134C200 128 250 132 284 128V170H120z', c.mid) +
      // the tower
      at(210, 122, area('M-13 0L-8.500 -48H8.500L13 0z', c.cream) + area('M-11.900 -12L-10.700 -24H10.700L11.900 -12zM-9.700 -35L-8.500 -48H8.500L9.700 -35z', c.red) + box(-12, -52, 24, 4, c.ink) + box(-6, -64, 12, 12, c.lit) + box(-0.700, -64, 1.400, 12, c.ink) + area('M-9 -64L0 -73L9 -64z', c.red) + box(-2.500, -8, 5, 8, c.ink) + box(-1.500, -31, 3, 5, c.ink)) +
      at(236, 122, box(0, -14, 32, 16, c.cream) + area('M-3 -13L5 -24H28L35 -13z', c.red) + box(5, -9, 6, 6, c.sea) + box(19, -9, 6, 11, c.ink)) +
      area('M0 160C60 146 120 152 170 158C220 164 260 156 284 158V184H0z', c.sun) + area('M0 160C60 146 120 152 170 158L168 161C120 156 60 150 0 164z', c.cream) + hut(18, c.red) + hut(52, c.sea) + hut(86, c.near) +
      at(170, 178, line('M0 0L6 -30', c.ink, 2) + area('M-16 -24C-12 -38 24 -36 28 -18z', c.red) + area('M-3 -21C-2 -34 4 -34 6 -31C10 -32 14 -26 14 -20z', c.cream)) + at(232, 178, area('M-16 0L-10 -8H18L12 0z', c.sea) + box(-2, -8, 6, 8, c.cream, 0, ' opacity=".7"'))
    )
  },

  library(c, r) {
    const hues = [c.red, c.sea, c.cream, c.sun, c.near, c.wall, c.deep]
    const shelf = (x, y, w, h) => {
      let s = box(x, y, w, h, c.ink)
      let bx = x + 2
      while (bx < x + w - 6) {
        const bw = 4 + Math.floor(r() * 4)
        const bh = h - 4 - Math.floor(r() * 7)
        if (r() > 0.08 && bx + bw < x + w - 1) s += box(bx, y + h - bh, bw, bh, hues[Math.floor(r() * hues.length)]) + (bw > 5 ? box(bx + 1, y + h - bh + 4, bw - 2, 1.500, c.sun, 0, ' opacity=".7"') : '')
        bx += bw + 0.800
      }
      return s + box(x - 2, y + h, w + 4, 4, c.wood)
    }
    return (
      box(0, 0, 284, 184, c.wall) + box(0, 34, 100, 126, c.wood) + box(184, 34, 100, 126, c.wood) + range(4, (j) => shelf(4, 40 + j * 30, 90, 25) + shelf(190, 40 + j * 30, 90, 25)) +
      // the arched window
      area('M110 128V66A32 32 0 0 1 174 66V128z', c.cream) + area('M115 123V67A27 27 0 0 1 169 67V123z', c.sky) + area('M115 104C130 92 150 102 169 90V123H115z', c.far) + area('M115 114C134 106 150 112 169 106V123H115z', c.mid) + disc(154, 72, 7, c.sun) + box(140.500, 40, 3, 86, c.cream) + box(112, 80, 60, 3, c.cream) + box(106, 126, 72, 5, c.wood) +
      box(0, 160, 284, 24, c.near) + area('M70 184L92 164H196L218 184z', c.red) + area('M82 181L98 167H190L206 181z', c.sun, ' opacity=".45"') +
      // the ladder, the table and its lamp
      line('M24 160L40 40M44 160L60 40M27 138h20M30 116h20M33 94h20M36 72h20', c.cream, 3) +
      at(142, 168, box(-46, -20, 92, 5, c.wood) + box(-42, -15, 5, 21, c.ink) + box(37, -15, 5, 21, c.ink) + area('M-22 -20C-14 -25 -6 -25 0 -21C6 -25 14 -25 22 -20z', c.cream) + line('M0 -21v1', c.ink, 1) + at(32, -20, box(-6, -2, 12, 2, c.ink) + box(-1, -14, 2, 12, c.sun) + area('M-11 -13C-10 -21 10 -21 11 -13z', c.near)) + box(-40, -26, 14, 3, c.red) + box(-39, -23, 14, 3, c.sea))
    )
  },
}

// What each view is called on a plain card, and the words in a résumé that call for it.
const about = {
  harbour: ['The harbour', ['harbour', 'harbor', 'boat', 'ferry', 'marine', 'waterfront', 'tidewater', 'fish', 'port ', 'shipping', 'dock', 'sail', 'landing', 'ocean']],
  houses: ['A row of houses', ['home', 'house', 'housing', 'estate', 'community', 'council', 'residential', 'neighbour', 'hotel', 'care', 'clinic', 'village']],
  hillside: ['The hills', ['hill', 'farm', 'landscape', 'country', 'environment', 'field', 'forest', 'mountain', 'energy', 'climate', 'animal', 'nature', 'path', 'trail']],
  classroom: ['A classroom window', ['school', 'teach', 'universit', 'college', 'educat', 'academy', 'pupil', 'student', 'tutor', 'training', 'learning', 'course']],
  workbench: ['The workshop bench', ['workshop', 'craft', 'carpent', 'engineer', 'mechanic', 'manufactur', 'hardware', 'industrial', 'factory', 'repair', 'tool', 'machine', 'electr', 'maker', 'survey']],
  city: ['The city, going home', ['city', 'urban', 'bank', 'financ', 'agency', 'consult', 'office', 'corporate', 'compan', 'group', 'sales', 'market', 'startup', 'tram', 'traffic', 'depot']],
  garden: ['The glasshouse', ['garden', 'park', 'plant', 'glasshouse', 'greenhouse', 'botan', 'flower', 'orchard', 'meadow', 'fern', 'yard']],
  shopfront: ['The corner shop', ['shop', 'store', 'retail', 'baker', 'café', 'cafe', 'coffee', 'restaurant', 'food', 'kitchen', 'grocer', 'commerce', 'cook', 'chef']],
  desk: ['A desk by the window', ['studio', 'design', 'software', 'write', 'editor', 'draw', 'illustrat', 'architect', 'developer', 'data', 'web', 'digital', 'code', 'press', 'film']],
  bridge: ['The viaduct', ['bridge', 'rail', 'train', 'river', 'transport', 'logistic', 'infrastructure', 'travel', 'delivery', 'route', 'canal']],
  lighthouse: ['The lighthouse', ['coast', 'beach', 'light', 'marsh', 'boardwalk', 'island', 'safety', 'rescue', 'guide', 'sea', 'shore', 'dune', 'wave']],
  library: ['The reading room', ['library', 'librar', 'archive', 'museum', 'research', 'law', 'legal', 'publish', 'book', 'history', 'institute', 'science', 'atlas', 'journal']],
}
export const SCENES = Object.fromEntries(Object.entries(about).map(([k, [title, words]]) => [k, { title, words }]))

const cache = new Map()
export function drawScene(scene, time, seed) {
  const key = `${scene}|${time}|${seed % 9973}`
  if (!cache.has(key)) cache.set(key, (DRAW[scene] || DRAW.harbour)(lightOf(time), random(seed)))
  return cache.get(key)
}
