// The pictures on the prints: small out-of-focus snapshots drawn from a few faded colours.
// They show kinds of place, never a real one, and no people. A scene is chosen by the words in the résumé when they
// say what kind of place it is, and otherwise from the plain ones. Each returns SVG markup on a 100 by 100 field.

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

// Four kinds of light, all washed out: no true black and no true white, as in an old print.
export const LIGHTS = {
  noon: { sky: '#90b4ca', haze: '#e2e9e1', far: '#a9c4bf', mid: '#6ea69f', deep: '#4f7a75', warm: '#e2985f', light: '#f7eed9', dark: '#4d514d', ground: '#cfc1a2', wall: '#e8dcc3' },
  gold: { sky: '#edc695', haze: '#fae9c8', far: '#d8b48f', mid: '#a0a37f', deep: '#6f7c69', warm: '#e2985f', light: '#fcefcf', dark: '#5f4d43', ground: '#cba57b', wall: '#ecd3ab' },
  grey: { sky: '#afc2c6', haze: '#e6e8dd', far: '#b4c2ba', mid: '#84a49c', deep: '#5d7f7a', warm: '#dc9a69', light: '#f3eddf', dark: '#525652', ground: '#beb7a3', wall: '#ddd6c4' },
  dusk: { sky: '#7f9ab0', haze: '#ecb88f', far: '#94949c', mid: '#617a86', deep: '#4a6070', warm: '#e8a263', light: '#fce3b4', dark: '#424750', ground: '#7a7a7d', wall: '#ad9588' },
}

// ---- marks
const n = (v) => Math.round(v * 100) / 100
const box = (x, y, w, h, f, o) => `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" fill="${f}"${o ? ` opacity="${n(o)}"` : ''}/>`
const disc = (x, y, r, f, o) => `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill="${f}"${o ? ` opacity="${n(o)}"` : ''}/>`
const oval = (x, y, a, b, f, o) => `<ellipse cx="${n(x)}" cy="${n(y)}" rx="${n(a)}" ry="${n(b)}" fill="${f}"${o ? ` opacity="${n(o)}"` : ''}/>`
const area = (d, f, o) => `<path d="${d}" fill="${f}"${o ? ` opacity="${n(o)}"` : ''}/>`
const line = (d, c, w = 1, o) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"${o ? ` opacity="${n(o)}"` : ''}/>`
const many = (k, f) => Array.from({ length: k }, (_, i) => f(i)).join('')
const at = (x, y, s, inner) => `<g transform="translate(${n(x)} ${n(y)}) scale(${s})">${inner}</g>`
// depth of field: 1 is nearly sharp, 3 is right in front of the lens
const soft = (k, ...inner) => `<g filter="url(#ip-soft${k})">${inner.join('')}</g>`
const sky = (c, light) => box(-10, -10, 120, 120, `url(#ip-sky-${light})`)
const glow = (x, y, r, o = 0.9) => `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill="url(#ip-glow)" opacity="${o}"/>`
const bokeh = (r, k, x0, y0, w, h, cols, big = 3.4) => many(k, () => disc(x0 + r() * w, y0 + r() * h, 1.2 + r() * big, cols[Math.floor(r() * cols.length)], 0.22 + r() * 0.42))
const cloud = (x, y, s, f) => at(x, y, s, oval(0, 0, 13, 3.6, f, 0.8) + oval(-4, -2.6, 6, 4, f, 0.8) + oval(4, -3.4, 7, 5, f, 0.8))
const tree = (r, x, y, s, a, b, trunk) =>
  at(x, y, s, area('M-1.6 0C-1 -8 -1.2 -14 -.6 -22H1C1 -14 1.2 -8 2.2 0z', trunk) + many(11, () => disc(-9 + r() * 18, -18 - r() * 19, 4 + r() * 4, r() > 0.45 ? a : b, 0.9)))
const reeds = (r, k, x0, w, y, h, c, warm) =>
  many(k, (i) => {
    const x = x0 + r() * w
    const t = h * (0.6 + r() * 0.5)
    const lean = -5 + r() * 10
    return line(`M${n(x)} ${y}Q${n(x + lean * 0.2)} ${n(y - t * 0.6)} ${n(x + lean)} ${n(y - t)}`, c, 0.7 + r() * 0.7, 0.9) + (i % 4 ? '' : line(`M${n(x + lean)} ${n(y - t)}l${n(lean * 0.08)} -5`, warm, 1.9, 0.9))
  })
const hill = (y, a, b, f) => area(`M-10 ${y}C15 ${y - a} 32 ${y - a * 0.7} 52 ${y - b * 0.4}C72 ${y - b * 1.2} 92 ${y - b} 112 ${y - b * 0.3}V112H-10z`, f)
const pane = (x, y, w, h, c, glass, bars = 1) => box(x - 1, y - 1, w + 2, h + 2, c.light) + box(x, y, w, h, glass) + many(bars, (i) => box(x + ((i + 1) * w) / (bars + 1) - 0.4, y, 0.8, h, c.light)) + box(x, y + h * 0.45, w, 0.8, c.light)

// ---- the scenes: c is the light's colours, r a seeded chance, light the light's name
const DRAW = {
  // The open window: kept for the print with the person's name.
  window: (c, r) =>
    box(-10, -10, 120, 120, '#d9cbb1') + soft(2, box(-10, -10, 34, 130, '#cdbd9f'), box(84, -10, 30, 130, '#c6b594')) +
    `<svg x="19" y="7" width="62" height="73" viewBox="0 0 62 73">` + box(0, 0, 62, 73, 'url(#ip-sky-noon)') +
    soft(1, cloud(17, 20, 1.1, '#f7f1e2'), cloud(48, 12, 0.9, '#f7f1e2'), cloud(40, 30, 0.6, '#f7f1e2')) +
    soft(1, area('M-5 58C8 47 20 50 31 53C42 45 54 46 68 52V80H-5z', '#a3c0bd'), area('M-5 64C14 56 30 60 40 61C50 57 58 58 68 60V80H-5z', '#6ea69f'), many(7, (i) => disc(4 + i * 9.4, 66 + (i % 3), 4.6, i % 2 ? '#5b918a' : '#80b0a4'))) + glow(46, 16, 34, 0.75) + `</svg>` +
    // the frame, and one casement swung into the room
    soft(1, area('M16 4H84V83H16zM19.500 7.500V79.500H80.500V7.500z', '#f4ebd8').replace('/>', ' fill-rule="evenodd"/>'), box(48.4, 7, 3, 73, '#f4ebd8'), box(19, 34, 30, 1.8, '#f4ebd8'),
      area('M80 6L97 -3V94L80 81z', '#efe4cd'), area('M82.500 11L94 5V44L82.500 42z', '#b9d0d4'), area('M82.500 46L94 49V86L82.500 76z', '#a9c6c3'), line('M80.500 6V81', '#b9a88a', 0.8)) +
    // the curtain breathing in
    soft(1, area('M9 -4C15 20 12 40 17 58C20 72 30 78 37 88C28 93 16 92 8 90C3 60 6 30 3 -4z', '#fbf5e6', 0.93), area('M20 -4C23 20 24 36 30 52C27 62 30 72 40 84C32 84 24 76 20 64C14 44 17 20 13 -4z', '#f3e8d0', 0.85), line('M12 0C17 24 14 46 21 66C24 76 30 82 34 87M6 0C9 30 8 60 14 88', '#d9c8a8', 0.7, 0.8)) +
    soft(1, box(8, 82, 86, 5, '#f7efdd'), box(8, 87, 86, 2.4, '#b8a687')) +
    // on the sill
    soft(2, area('M61 71H75L73 83H63z', '#e2985f'), box(60, 69, 16, 3.4, '#eda66d'), many(9, (i) => line(`M68 70C${n(66 + (i - 4) * 1.4)} 60 ${n(68 + (i - 4) * 3)} 56 ${n(68 + (i - 4) * 4)} ${n(50 + Math.abs(i - 4) * 2.4)}`, i % 2 ? '#5b918a' : '#77a997', 2.6))) +
    box(-10, 90, 120, 20, '#bfae8f'),

  shore: (c, r, light) => {
    const x = 46 + r() * 12
    return sky(c, light) + soft(1, glow(72, 30, 24), cloud(26, 20, 1, c.light)) +
      soft(2, area('M-10 44C10 38 30 42 50 41C70 38 90 41 110 39V52H-10z', c.far)) + box(-10, 47, 120, 70, c.sky) + box(-10, 47, 120, 9, c.haze, 0.6) +
      soft(1, many(13, (i) => line(`M${n(r() * 90)} ${n(52 + i * 3)}h${n(5 + r() * 12)}`, c.light, 0.7, 0.6)), area(`M-10 62C10 58 24 62 ${x - 14} 66L-10 100z`, c.mid), area(`M110 58C90 58 78 60 ${x + 8} 62L110 92z`, c.mid)) +
      soft(1, area(`M${x - 1.6} 48H${x + 1.6}L${x + 34} 112H${x - 40}z`, c.ground), many(15, (i) => { const k = (i / 15) ** 2; return line(`M${n(x - 1.6 - 38 * k)} ${n(48 + 64 * k)}H${n(x + 1.6 + 32 * k)}`, c.dark, 0.35 + k, 0.5) }),
        many(6, (i) => { const k = ((i + 1) / 6) ** 1.8; return line(`M${n(x + 1.6 + 33 * k)} ${n(48 + 64 * k)}v${n(-3 - 24 * k)}`, c.dark, 0.5 + k * 1.6, 0.85) + line(`M${n(x - 1.6 - 39 * k)} ${n(48 + 64 * k)}v${n(-3 - 24 * k)}`, c.dark, 0.5 + k * 1.6, 0.85) }), line(`M${x + 1.6} 45L${x + 35} 85M${x - 1.6} 45L${x - 41} 85`, c.dark, 0.9, 0.8)) +
      soft(3, reeds(r, 22, -4, 30, 106, 58, c.deep, c.warm))
  },

  park: (c, r, light) =>
    sky(c, light) + soft(2, many(26, () => disc(r() * 104 - 2, 14 + r() * 32, 6 + r() * 6, r() > 0.5 ? c.far : c.mid, 0.8)), bokeh(r, 16, 0, 0, 100, 42, [c.light, c.haze])) +
    box(-10, 55, 120, 60, c.mid) + soft(2, area('M-10 55H110V64C70 58 30 60 -10 66z', c.deep, 0.5), area('M52 56C56 66 34 78 22 112H88C76 84 66 70 58 56z', c.ground), area('M20 68C40 64 60 70 90 66L104 76C70 78 40 76 10 80z', c.light, 0.35)) +
    soft(1, tree(r, 23, 67, 1.5, c.deep, c.mid, c.dark), tree(r, 80, 63, 1.15, c.mid, c.far, c.dark)) +
    soft(1, at(70, 78, 1, box(-14, -9, 28, 2.2, c.warm) + box(-14, -5.6, 28, 2.2, c.warm) + box(-15, -1, 30, 2.4, '#c98554') + line('M-12 -10V7M12 -10V7', c.dark, 1.5) + oval(0, 8, 18, 1.6, c.dark, 0.25))) +
    soft(3, disc(2, 100, 14, c.deep, 0.85), disc(16, 108, 12, c.mid, 0.85), disc(98, 6, 13, c.deep, 0.7), disc(88, -2, 10, c.mid, 0.8)),

  garden: (c, r, light) => {
    const leaf = (x, y, s, f) => at(x, y, s, many(7, (i) => line(`M0 0Q${(i - 3) * 2} -7 ${(i - 3) * 4} ${-11 + Math.abs(i - 3) * 2}`, i % 2 ? f : c.deep, 2.4)))
    return sky(c, light) + soft(2, hill(52, 10, 8, c.far)) +
      soft(1, area('M22 58V34L50 19L78 34V58z', c.haze, 0.95), line('M22 58V34L50 19L78 34V58M36 58V26.500M50 58V19M64 58V26.500M22 34H78M22 46H78', c.light, 1.3), area('M44 58V40H56V58z', c.far), many(6, (i) => disc(27 + i * 9.4, 54, 3.6, c.mid, 0.75))) +
      box(-10, 57, 120, 60, c.ground) +
      soft(1, many(3, (i) => area(`M${-8 + i * 3} ${64 + i * 12}H${110}v7H${-10}z`, '#a5835f', 0.75) + many(9, (j) => leaf(2 + j * 12 + r() * 4, 66 + i * 12, 0.55 + i * 0.2, j % 3 === 2 ? c.far : c.mid))), many(5, () => disc(8 + r() * 86, 76 + r() * 12, 1.7, c.warm))) +
      soft(3, area('M66 88H92L88 112H70z', c.warm), box(64, 85, 30, 6, '#eca970'), leaf(79, 88, 2.1, c.mid))
  },

  hills: (c, r, light) =>
    sky(c, light) + soft(1, glow(24 + r() * 40, 32, 26)) + soft(2, hill(52, 20, 10, c.far)) + soft(1, hill(62, 8, 17, c.mid)) + soft(1, hill(75, 14, 4, c.deep, 0.9)) +
    soft(1, tree(r, 66, 68, 0.95, c.deep, c.mid, c.dark)) + box(-10, 82, 120, 30, c.ground) + soft(1, area('M-10 82C20 76 60 80 110 74V90H-10z', c.ground), many(8, (i) => line(`M${2 + i * 14} ${n(92 - i * 1.6)}V${n(78 - i * 1.1)}`, c.dark, 1.9 - i * 0.12)), line('M-6 83.500C30 80 70 76 110 71.500M-6 89C30 85 70 81 110 76', c.dark, 0.6, 0.75)) +
    soft(3, reeds(r, 16, 0, 100, 108, 20, c.warm, c.light)),

  street: (c, r, light) => {
    const walls = [c.wall, c.warm, c.far, c.light, c.mid, c.ground]
    const s = Math.floor(r() * 6)
    // houses running away to the left, getting smaller
    let out = ''
    for (let i = 0; i < 6; i++) {
      const a = 1 - i / 6.4, b = 1 - (i + 1) / 6.4
      const xa = 14 + 96 * a * a, xb = 14 + 96 * b * b
      const ta = 58 - 62 * a, tb = 58 - 62 * b, ba = 60 + 28 * a, bb = 60 + 28 * b
      out += area(`M${n(xa)} ${n(ta)}L${n(xb)} ${n(tb)}V${n(bb)}L${n(xa)} ${n(ba)}z`, walls[(i + s) % 6])
      for (const [u, v] of [[0.2, 0.18], [0.6, 0.18], [0.2, 0.46], [0.6, 0.46]]) {
        const p = (uu, vv) => { const x = xa + (xb - xa) * uu, t = ta + (tb - ta) * uu, d = ba + (bb - ba) * uu; return `${n(x)} ${n(t + (d - t) * vv)}` }
        out += area(`M${p(u, v)}L${p(u + 0.22, v)}L${p(u + 0.22, v + 0.17)}L${p(u, v + 0.17)}z`, r() > 0.7 ? c.light : c.dark, 0.62)
      }
      const awn = (uu) => { const x = xa + (xb - xa) * uu, d = ba + (bb - ba) * uu, t = ta + (tb - ta) * uu; return [x, t + (d - t) * 0.74, (d - t) * 0.09] }
      const [x1, y1, h1] = awn(0.06), [x2, y2, h2] = awn(0.94)
      if (i % 2 === s % 2) out += area(`M${n(x1)} ${n(y1)}L${n(x2)} ${n(y2)}L${n(x2 - 3 * a)} ${n(y2 + h2)}L${n(x1 - 7 * a)} ${n(y1 + h1)}z`, i % 4 ? c.warm : c.mid)
    }
    return sky(c, light) + soft(1, glow(16, 44, 26), box(-10, 60, 120, 50, c.ground)) + soft(1, out) +
      soft(1, area('M14 60L110 88V112H-10V72z', c.dark, 0.22), line('M13 61L58 112', c.light, 1.1, 0.7), line('M27 88V34M27 34C27 29 34 29 35 33', c.dark, 1.5), disc(35, 34.500, 2.2, c.light)) +
      soft(3, box(-6, 88, 26, 30, c.deep, 0.85), disc(8, 84, 11, c.mid, 0.9))
  },

  shop: (c, r) => {
    const a = r() > 0.5 ? c.warm : c.mid
    return box(-10, -10, 120, 120, c.wall) + soft(1, many(9, (i) => line(`M-5 ${8 + i * 11}H105`, c.ground, 0.7, 0.6)), pane(24, -12, 16, 24, c, c.deep), pane(62, -12, 16, 24, c, c.deep)) +
      soft(1, box(10, 36, 80, 52, c.deep), box(14, 40, 44, 34, c.light), box(14, 40, 44, 34, 'url(#ip-warmth)'), box(64, 40, 20, 48, c.dark, 0.75), box(67, 43, 14, 26, c.light, 0.85), disc(66, 66, 1, c.light),
        box(14, 60, 44, 1.4, c.dark, 0.6), many(5, (i) => box(17 + i * 8, 60 - 5 - r() * 7, 5, 12, [c.warm, c.mid, c.dark, c.far][Math.floor(r() * 4)], 0.8)), many(4, (i) => disc(20 + i * 10, 71, 3.4, i % 2 ? c.warm : c.far))) +
      soft(1, area('M6 26H94L100 42H0z', c.light), many(5, (i) => area(`M${6 + i * 19.6} 26h8.800L${n(8.8 + i * 21)} 42h-9z`, a)), many(9, (i) => disc(5.5 + i * 11.100, 42, 5.5, i % 2 ? c.light : a))) +
      box(-10, 88, 120, 30, c.ground) + soft(1, box(-10, 88, 120, 2, c.dark, 0.3)) +
      soft(2, area('M4 86H24L22 102H6z', '#b98d62'), many(7, () => disc(7 + r() * 14, 82 + r() * 4, 4, r() > 0.4 ? c.mid : c.warm)))
  },

  bakery: (c, r) => {
    const loaf = (x, y, w) => at(x, y, 1, area(`M0 0C-1 -7 3 -9 ${w / 2} -9C${w - 3} -9 ${w + 1} -7 ${w} 0z`, r() > 0.5 ? '#d08d55' : '#dda268') + many(3, (i) => line(`M${n(w * (0.24 + i * 0.22))} -7.500l2.400 4`, '#f3d7a7', 1.2)))
    return box(-10, -10, 120, 120, c.wall) + soft(2, box(-10, -10, 120, 20, c.dark, 0.18), glow(50, 12, 46, 0.9)) +
      soft(1, many(3, (i) => box(6, 38 + i * 19, 88, 2.6, '#a3764f') + box(6, 40.6 + i * 19, 88, 2.4, c.dark, 0.18) + many(5, (j) => loaf(9 + j * 17 + r() * 2, 38 + i * 19, 12 + r() * 3))), line('M8 28V96M92 28V96', c.dark, 1.8, 0.8)) +
      soft(1, line('M50 -10V8', c.dark, 0.8), area('M38 19C39 10 44 7 50 7C56 7 61 10 62 19z', c.mid), oval(50, 19, 12, 1.8, c.light)) +
      soft(3, box(-10, 90, 120, 24, '#e6c896'), oval(24, 90, 18, 9, '#d59a62'), oval(24, 86, 12, 3, '#f3dcb2', 0.7), oval(76, 95, 20, 7, c.light))
  },

  desk: (c, r, light) =>
    box(-10, -10, 120, 120, c.wall) + soft(2, `<svg x="42" y="2" width="52" height="54" viewBox="0 0 52 54">${sky(c, light)}${hill(48, 12, 10, c.mid)}</svg>`) + soft(1, line('M42 2H94V56H42zM68 2V56M42 28H94', c.light, 2.6)) +
    box(-10, 66, 120, 50, '#b98f67') + soft(1, area('M-10 66H110V70H-10z', '#d2ab80'), area('M50 66H104L110 100H44z', c.light, 0.28)) +
    soft(1, at(20, 68, 1, oval(0, 0, 9, 2.2, c.dark) + line('M0 -1L-5 -24L12 -38', c.dark, 1.7) + area('M9 -44L23 -35L17 -28C11 -28 6 -35 9 -44z', c.warm)), glow(40, 48, 20, 0.7)) +
    soft(1, area('M34 78L66 73L74 88L40 94z', c.light), area('M39 75L70 74L72 88L41 90z', '#fffaf0', 0.9), many(5, (i) => line(`M44 ${78 + i * 2.300}l${n(14 + r() * 9)} -.4`, c.dark, 0.6, 0.55)), line('M70 92L86 80', c.warm, 1.6)) +
    soft(2, area('M80 74H95L93 90H82z', c.mid), oval(87.5, 74, 7.5, 2, c.deep), line('M94 77C101 77 101 86 93 86', c.mid, 2)) +
    soft(3, box(-8, 88, 34, 9, c.deep, 0.95), box(-10, 96, 40, 9, c.warm, 0.95), box(-6, 81, 28, 8, c.light, 0.95)),

  screen: (c, r) =>
    box(-10, -10, 120, 120, '#55666d') + soft(3, box(-10, -10, 40, 80, '#42525a'), bokeh(r, 9, 62, 4, 36, 30, [c.warm, c.light, c.far], 4)) + soft(2, glow(48, 42, 44, 0.45)) +
    soft(1, box(19, 20, 58, 39, '#38424a'), box(21.5, 22.5, 53, 34, '#a9cbd0'), box(21.5, 22.5, 14, 34, '#86b2b4'), many(8, (i) => line(`M39 ${27 + i * 3.500}h${n(8 + r() * 22)}`, i % 3 ? '#eef4ec' : c.warm, 1.3, 0.85)), many(5, (i) => line(`M24 ${27 + i * 4}h7`, '#eef4ec', 1, 0.7)), area('M43 59H53L56 69H40z', '#38424a')) +
    box(-10, 68, 120, 50, '#7e6a5a') + soft(1, box(-10, 68, 120, 2.4, '#a58a70'), oval(48, 74, 32, 4, '#cfe0dc', 0.32), area('M26 78H70L74 88H22z', '#cfd4cb'), many(4, (i) => line(`M27 ${80 + i * 2.100}H${70 + i * 0.6}`, '#7d8885', 1, 0.6))) +
    soft(2, area('M80 70H93L91 86H82z', c.warm), line('M92 73C99 73 98 82 91 82', c.warm, 2)) + soft(3, disc(4, 74, 11, c.deep), disc(-2, 58, 10, c.mid), disc(12, 62, 8, c.deep), box(-4, 82, 17, 20, '#dcc9a6')),

  workshop: (c, r) => {
    const tool = [
      () => line('M0 0V15', '#b27a49', 2.6) + box(-5, -4, 10, 5, c.dark),
      () => line('M0 2V16', c.warm, 3) + line('M0 -6V2', c.dark, 1.3),
      () => area('M-5 -4H7L9 -1H-5z', c.dark) + area('M-5 -4H-1V9H-6z', '#b27a49'),
      () => line('M0 0V13', c.dark, 2.2) + `<circle cx="0" cy="-3" r="3.200" fill="none" stroke="${c.dark}" stroke-width="2.200"/>`,
      () => area('M-3 -5H15L-3 5z', c.far) + line('M-3 -5H15L-3 5z', c.dark, 1),
      () => disc(0, 2, 5.5, c.mid) + disc(0, 2, 2, c.wall),
    ]
    const s = Math.floor(r() * 6)
    return box(-10, -10, 120, 120, c.wall) + soft(1, many(48, (i) => disc(6 + (i % 12) * 8, 10 + Math.floor(i / 12) * 12, 0.7, c.dark, 0.35))) + soft(2, glow(76, 24, 38, 0.85)) +
      soft(1, many(7, (i) => at(10 + i * 13, 20 + (i % 2) * 5, 1, tool[(i + s) % 6]()))) + box(-10, 62, 120, 60, '#8f6a4b') + soft(1, box(-10, 61, 120, 6, '#c79a6b'), box(-10, 67, 120, 2, c.dark, 0.35), at(64, 61, 1, box(-10, -8, 20, 8, c.deep) + box(-15, -14, 5, 11, c.deep) + box(10, -14, 5, 11, c.deep) + line('M15 -8H25', c.dark, 1.5))) +
      soft(1, area('M8 61L36 54L39 58L14 61z', '#e3bd89'), many(5, () => `<circle cx="${n(30 + r() * 26)}" cy="${n(75 + r() * 3)}" r="1.700" fill="none" stroke="#ecca98" stroke-width="1"/>`)) +
      soft(3, box(-8, 84, 62, 9, '#d8ac78'), box(-8, 93, 62, 14, '#a97f57'), area('M70 84H104V112H66z', c.warm, 0.9))
  },

  drafting: (c, r, light) =>
    box(-10, -10, 120, 120, c.wall) + soft(2, `<svg x="4" y="-4" width="92" height="50" viewBox="0 0 92 50">${sky(c, light)}${hill(48, 9, 7, c.far)}</svg>`) + soft(1, many(5, (i) => box(3 + i * 23, -4, 2, 50, c.light)), box(0, 20, 100, 1.6, c.light), box(0, 45, 100, 3, c.light)) +
    soft(1, area('M10 60L92 54L104 98L-4 104z', '#c9a279'), area('M18 63L84 58L93 91L10 97z', '#fbf6e8'), line('M26 84C34 70 44 86 54 76S70 66 80 72M28 90C38 78 46 92 58 83S74 74 84 79M25 76C32 66 42 74 50 69', c.mid, 1, 0.9), line('M58 64L62 93M22 80L88 74', c.dark, 0.4, 0.5), area('M62 64L80 62L64 80z', c.warm, 0.6), `<circle cx="42" cy="78" r="6.500" fill="none" stroke="${c.warm}" stroke-width="1.100"/>`) +
    soft(1, line('M70 88L90 72', c.dark, 1.5), line('M69 89L72 86.500', c.warm, 1.6)) +
    soft(3, line('M-6 96L36 108', c.light, 9), line('M-6 86L30 104', '#efe2c6', 8), disc(97, 100, 12, c.deep, 0.9)),

  school: (c, r, light) =>
    sky(c, light) + soft(1, cloud(22, 16, 0.9, c.light)) + soft(2, many(12, (i) => disc(-4 + i * 10, 58 + r() * 6, 8, i % 2 ? c.far : c.mid))) +
    soft(1, box(12, 40, 76, 34, c.wall), area('M9 41L18 31H82L91 41z', c.warm), area('M38 32L50 18L62 32V74H38z', c.light), area('M35 33L50 15L65 33H61L50 20L39 33z', '#c77f4e'), disc(50, 31, 4, c.wall), line('M50 31V28.500M50 31H52', c.dark, 0.7), box(49.2, 7, 1, 9, c.dark), area('M50.200 7.500h8l-2 2 2 2h-8z', c.mid),
      many(3, (i) => box(16 + i * 7.4, 47, 5, 8, c.deep, 0.8) + box(63 + i * 7.4, 47, 5, 8, c.deep, 0.8) + box(16 + i * 7.4, 60, 5, 8, c.deep, 0.8) + box(63 + i * 7.4, 60, 5, 8, c.deep, 0.8)), area('M44 74V58C44 50 56 50 56 58V74z', c.dark, 0.85), box(40, 74, 20, 2, c.haze), box(37, 76, 26, 2, c.haze)) +
    box(-10, 77, 120, 40, c.mid) + soft(1, area('M42 78H58L74 112H28z', c.ground), tree(r, 8, 82, 1.35, c.deep, c.mid, c.dark)) + soft(3, disc(94, 100, 16, c.deep, 0.9), disc(80, 108, 12, c.mid, 0.9)),

  classroom: (c, r) =>
    box(-10, -10, 120, 120, c.wall) + soft(2, glow(96, 20, 40)) + soft(1, box(10, 14, 66, 38, '#a87d55'), box(12.5, 16.5, 61, 33, c.deep), line('M18 24h18M18 30h12M18 36h22', c.light, 1.1, 0.75), `<circle cx="58" cy="32" r="8" fill="none" stroke="${c.light}" stroke-width="1" opacity=".75"/>`, line('M50 40L66 24M58 24V40', c.light, 0.8, 0.7), box(14, 50, 58, 2.4, '#c79a6b')) +
    box(-10, 66, 120, 50, c.ground) + soft(1, many(3, (i) => at(18 + i * 31, 78, 1, box(-12, -10, 24, 3, '#c99567') + line('M-10 -7V9M10 -7V9', c.dark, 1.4) + box(-6, -13, 8, 3, i % 2 ? c.warm : c.mid)))) +
    soft(1, at(87, 60, 1, disc(0, -13, 9, c.sky) + area('M-5 -19C0 -22 4 -18 1 -14C-2 -11 -5 -13 -5 -19zM2 -10C6 -12 8 -8 5 -6z', c.mid) + line('M-9 -20A12 12 0 0 0 7 -3', c.dark, 1.2) + box(-6, -2, 12, 2.4, c.dark))) + soft(3, box(12, 90, 46, 6, '#d5a472'), line('M18 95V114M52 95V114', c.dark, 3), box(66, 96, 40, 6, '#d5a472')),

  shelf: (c, r) => {
    const cols = [c.warm, c.mid, c.light, c.deep, c.sky, c.dark, c.ground, '#c77f4e']
    return box(-10, -10, 120, 120, '#8f6f52') + soft(1, many(4, (row) => {
      let x = -4
      let out = box(-10, 1 + row * 26, 120, 23, '#6d5543')
      while (x < 104) {
        const w = 3 + r() * 5, h = 14 + r() * 7
        if (r() > 0.1) out += (r() > 0.92 ? `<g transform="rotate(9 ${n(x)} ${24 + row * 26})">` : '<g>') + box(x, 24 + row * 26 - h, w, h, cols[Math.floor(r() * 8)]) + box(x, 24 + row * 26 - h + 3, w, 1.2, c.light, 0.45) + '</g>'
        x += w + 0.5
      }
      return out + box(-10, 24 + row * 26, 120, 3, '#c0946a')
    })) + soft(2, glow(20, 24, 44, 0.65)) + soft(1, line('M66 110L80 -6M80 110L90 -6', '#e0bb87', 2.2), many(8, (i) => line(`M${n(67.5 + i * 1.7)} ${98 - i * 13.500}L${n(80.8 + i * 1.3)} ${98 - i * 13.500}`, '#e0bb87', 1.6))) + soft(3, box(-8, 88, 30, 24, c.light, 0.92), box(-8, 80, 24, 9, c.warm, 0.92))
  },

  city: (c, r, light) =>
    sky(c, light) + soft(1, glow(30, 52, 34, 0.8)) + soft(2, many(12, (i) => box(-6 + i * 10, 34 + r() * 18, 9 + r() * 4, 80, c.far, 0.8))) +
    soft(1, many(9, (i) => { const x = -6 + i * 13, h = 24 + r() * 32, w = 10 + r() * 4; return box(x, 82 - h, w, h + 30, i % 2 ? c.mid : c.deep) + many(10, (j) => (r() > 0.5 ? box(x + 1.8 + (j % 2) * 4.4, 86 - h + Math.floor(j / 2) * 5, 2.4, 2.6, c.light, 0.85) : '')) }), line('M62 40V22M58 26H66', c.dark, 0.8)) +
    soft(2, box(-10, 82, 120, 30, c.dark, 0.8)) + soft(2, bokeh(r, 20, -2, 76, 104, 26, [c.warm, c.light, c.sky, c.warm], 4.4)),

  platform: (c, r, light) =>
    sky(c, light) + soft(2, hill(52, 9, 12, c.far), glow(52, 46, 24)) + soft(1, area('M110 -6L56 44H110z', c.deep), area('M110 4L58 44.500L110 30z', c.dark, 0.55), many(4, (i) => { const k = 0.25 + i * 0.25; return line(`M${n(56 + 46 * k)} ${n(45 - 34 * k)}V${n(52 + 38 * k)}`, c.light, 0.8 + k * 1.8) })) +
    soft(1, area('M52 51H56L110 98V112H64z', c.ground), area('M52 51L64 112H52L50.500 51z', c.light, 0.7), area('M-10 112L48 51H51L52 112z', c.dark, 0.45), many(9, (i) => { const k = ((i + 1) / 9) ** 1.8; return line(`M${n(49.5 - 46 * k)} ${n(51 + 60 * k)}H${n(50 - 6 * k)}`, '#8d7259', 0.4 + k * 2.4, 0.8) }), line('M49.600 51L14 112M50 51L40 112', c.haze, 1.1)) +
    soft(1, at(78, 74, 1, box(-1, -20, 1.6, 26, c.dark) + box(-9, -28, 18, 9, c.mid) + box(-7, -24.5, 14, 2, c.light))) + soft(2, area('M-10 24L42 48V53L-10 74z', c.warm, 0.92), many(4, (i) => area(`M${-6 + i * 12} ${n(33 + i * 4.4)}l8 ${3 - i * 0.2}v${n(12 - i * 2.4)}l-8 ${n(1.500 - i * 0.2)}z`, c.light, 0.85)), line('M-10 58L42 51', c.light, 1.5)),

  lab: (c, r) => {
    const flask = (x, s, f) => at(x, 62, s, area('M-3 -22H3V-13L10 -1C11 1 10 2 8 2H-8C-10 2 -11 1 -10 -1L-3 -13z', c.light, 0.75) + area('M-6 -8H6L10 -1C11 1 10 2 8 2H-8C-10 2 -11 1 -10 -1z', f, 0.9) + line('M-4 -22H4', c.dark, 1.2) + line('M-4 -8L-7 -2', '#ffffff', 0.9, 0.7))
    const tube = (x, f) => area(`M${x - 2} 40H${x + 2}V60C${x + 2} 64 ${x - 2} 64 ${x - 2} 60z`, c.light, 0.8) + area(`M${x - 2} ${n(48 + r() * 6)}H${x + 2}V60C${x + 2} 64 ${x - 2} 64 ${x - 2} 60z`, f, 0.95)
    return box(-10, -10, 120, 120, c.haze) + soft(2, many(4, (i) => box(4 + i * 26, -6, 22, 46, c.sky, 0.65)), glow(50, 24, 50, 0.8)) + soft(1, flask(18, 1.1, c.warm), flask(43, 0.85, c.mid), many(4, (i) => tube(62 + i * 8, [c.warm, c.sky, c.mid, c.warm][i])), box(57, 50, 34, 2, '#b38a63'), box(57, 60, 34, 5, '#b38a63')) +
      box(-10, 65, 120, 50, c.wall) + soft(1, box(-10, 65, 120, 3, c.light), box(24, 74, 34, 16, '#fffaf0'), many(5, (i) => line(`M28 ${77.5 + i * 2.500}h${n(12 + r() * 12)}`, c.dark, 0.6, 0.5))) + soft(3, area('M72 76H98L104 112H66z', c.mid, 0.85), oval(85, 76, 13, 3.4, c.light, 0.9))
  },

  corridor: (c, r) =>
    box(-10, -10, 120, 120, c.wall) + soft(1, area('M-10 -10H110L62 34H38z', c.light), area('M-10 112H110L62 62H38z', c.ground), box(38, 34, 24, 28, c.haze), glow(50, 46, 24, 1), area('M44 62V42H56V62z', c.light), line('M50 42V62', c.dark, 0.5, 0.6), area('M-10 -10L38 34V62L-10 112z', c.far), area('M-10 72L38 52V54L-10 78z', c.warm)) +
    soft(1, many(3, (i) => { const k = [0.12, 0.36, 0.7][i], x = 62 + 44 * k, w = 5 + 12 * k, t = 34 - 34 * k + 8 * k, b = 62 + 46 * k; return area(`M${n(x)} ${n(t + 5)}L${n(x + w)} ${n(t - 6 * k)}V${n(b + w * 0.8)}L${n(x)} ${n(b)}z`, c.deep, 0.75) + disc(x + 1.6 + k, (t + b) / 2 + 2, 0.7 + k * 0.6, c.light) }), many(4, (i) => { const k = ((i + 1) / 4) ** 1.6; return area(`M${n(50 - 3 - 12 * k)} ${n(32 - 34 * k)}h${n(6 + 24 * k)}l${n(2 * k)} ${n(-3 * k - 0.8)}h${n(-6 - 28 * k)}z`, '#fffdf4', 0.9) }), area('M44 64H56L70 112H30z', c.light, 0.4)) +
    soft(3, box(-10, 60, 20, 56, c.mid, 0.9), box(-10, 54, 22, 8, c.light, 0.9)),

  stage: (c, r) =>
    box(-10, -10, 120, 120, '#4b4a53') + soft(2, area('M20 -10L2 84H48z', c.warm, 0.42), area('M52 -10L32 84H78z', c.light, 0.46), area('M84 -10L58 84H104z', c.sky, 0.42)) + soft(1, many(6, (i) => area(`M${-6 + i * 20} -6h13c-2 30 1 60 -1 80h-11c2 -30 -2 -50 -1 -80z`, '#a2604a', 0.35))) +
    box(-10, 76, 120, 40, '#7b5d4c') + soft(1, oval(53, 83, 27, 5, c.light, 0.75), line('M53 82V44L45 38', c.dark, 1.5), oval(44, 37, 3.4, 2.6, '#2f3238'), oval(53, 83, 7, 1.6, c.dark), at(75, 82, 1, box(-8, -20, 16, 20, '#33363c') + disc(0, -7, 5.6, '#57606a') + disc(0, -16, 2, '#57606a'))) +
    soft(3, bokeh(r, 14, 0, 88, 100, 14, [c.warm, c.light, c.mid], 5)),

  works: (c, r, light) =>
    sky(c, light) + soft(2, hill(66, 6, 9, c.far)) + soft(2, many(6, (i) => disc(26 + i * 6, 15 - i * 3 + r() * 3, 4 + i * 1.6, c.light, 0.55))) +
    soft(1, area('M20 70L22 20H29L31 70z', '#c77f4e'), box(21, 25, 9, 2.4, c.light, 0.8), many(3, (i) => area(`M${36 + i * 19} 46V34L${55 + i * 19} 46z`, c.mid) + area(`M${36 + i * 19} 46V34l5 3v9z`, c.light, 0.85)), box(10, 46, 83, 28, '#bd8460'), many(6, (i) => line(`M10 ${50 + i * 4}H93`, '#9d6a4d', 0.5, 0.5)), many(5, (i) => area(`M${17 + i * 15} 66V57C${17 + i * 15} 52 ${26 + i * 15} 52 ${26 + i * 15} 57V66z`, i === 2 ? c.light : c.dark, 0.72))) +
    box(-10, 73, 120, 40, c.ground) + soft(1, many(18, (i) => line(`M${n(-6 + (i % 6) * 20 + r() * 5)} ${79 + Math.floor(i / 6) * 7}h${n(8 + r() * 5)}`, c.dark, 0.6, 0.3))) + soft(3, many(3, (i) => box(60 + i * 3, 94 - i * 9, 44, 8, i % 2 ? '#c98a60' : '#b3734d')), reeds(r, 9, -2, 20, 106, 30, c.mid, c.light)),

  bridge: (c, r, light) =>
    sky(c, light) + soft(1, glow(70, 34, 26)) + soft(2, hill(54, 12, 7, c.far)) + box(-10, 58, 120, 60, c.sky) + soft(1, box(-10, 57, 120, 6, c.haze, 0.6)) +
    soft(1, many(3, (i) => area(`M${-12 + i * 42} 62V48H${30 + i * 42}V62H${26 + i * 42}C${24 + i * 42} 50 ${-6 + i * 42} 50 ${-8 + i * 42} 62z`, c.ground)), box(-10, 43, 120, 5.6, c.wall), box(-10, 48, 120, 1.4, c.dark, 0.35), many(14, (i) => line(`M${-4 + i * 8} 43V37`, c.dark, 0.7, 0.75)), line('M-6 37H106', c.dark, 0.9, 0.75), many(4, (i) => line(`M${10 + i * 28} 40V26`, c.dark, 0.9) + disc(10 + i * 28, 25, 1.8, c.light))) +
    soft(1, many(3, (i) => area(`M${-6 + i * 42} 64C${2 + i * 42} 74 ${18 + i * 42} 74 ${26 + i * 42} 64z`, c.deep, 0.35)), many(14, () => line(`M${n(r() * 92)} ${n(68 + r() * 26)}h${n(5 + r() * 13)}`, c.light, 0.8, 0.6))) + soft(3, reeds(r, 16, 62, 44, 108, 40, c.deep, c.warm)),

  sea: (c, r, light) =>
    sky(c, light) + soft(1, glow(64, 26, 30), disc(64, 26, 6, c.light), cloud(24, 18, 1, c.light)) + box(-10, 46, 120, 70, c.mid) + soft(1, box(-10, 46, 120, 8, c.far), many(12, (i) => line(`M${n(60 - i * 0.9 + r() * 3)} ${49 + i * 3}h${n(5 + r() * 6)}`, c.light, 1.1, 0.8)), many(14, () => line(`M${n(r() * 90)} ${n(54 + r() * 24)}q4 -2 ${n(7 + r() * 9)} 0`, c.light, 0.7, 0.5))) +
    soft(1, area('M-10 82C14 76 34 84 58 79C76 76 92 82 110 77V84C88 88 70 82 54 86C30 90 12 82 -10 89z', c.light), area('M-10 88C12 82 30 90 54 86C70 82 88 88 110 83V114H-10z', c.ground)) + soft(1, at(28, 62, 1, area('M-4 0L-2.500 -9H2.500L4 0z', c.warm) + line('M0 -9V-14', c.dark, 0.8) + oval(0, 0.6, 6, 1.4, c.deep, 0.6))) +
    soft(3, area('M66 92L104 86L112 112H72z', c.warm), area('M74 91L82 89.500L90 112H80z', c.light), area('M92 88L98 87L108 112H100z', c.light)),

  road: (c, r, light) =>
    sky(c, light) + soft(1, glow(50, 44, 36, 1)) + soft(2, hill(50, 12, 13, c.far)) + box(-10, 51, 120, 70, c.mid) + soft(1, area('M-10 51H110V60C70 56 30 56 -10 62z', c.haze, 0.45), area('M48.500 51H51.500L92 112H8z', '#8a877e'), many(6, (i) => { const k = ((i + 0.5) / 6) ** 2; return area(`M${n(50 - 0.3 - k)} ${n(51 + 60 * k)}h${n(0.6 + 2 * k)}l${n(0.4 * k)} ${n(1.2 + 8 * k)}h${n(-0.6 - 2.8 * k)}z`, c.light) }), line('M48.500 51L9 112M51.500 51L91 112', c.light, 0.9, 0.7)) +
    soft(1, many(6, (i) => { const k = ((i + 1) / 6) ** 1.7; return line(`M${n(53 + 50 * k)} ${n(52 + 26 * k)}V${n(49 - 40 * k)}M${n(50.5 + 42 * k)} ${n(50 - 34 * k)}H${n(55 + 58 * k)}`, c.dark, 0.4 + k * 1.3, 0.85) }), line('M53 48C62 44 78 30 103 10', c.dark, 0.4, 0.6)) + soft(3, reeds(r, 16, -4, 26, 108, 30, c.warm, c.light), reeds(r, 10, 86, 20, 108, 22, c.deep, c.light)),

  lamp: (c, r) =>
    box(-10, -10, 120, 120, '#5b6570') + soft(3, box(-10, -10, 26, 130, '#49525c'), bokeh(r, 11, 58, 6, 40, 40, [c.warm, c.light, c.sky], 4)) + soft(1, line('M54 -6V58M100 26H54', '#8b939a', 2.2)) + soft(2, glow(36, 38, 54, 1)) +
    soft(1, area('M22 44L29 22H45L52 44z', '#f6d59c'), area('M22 44L29 22H45L52 44z', c.warm, 0.35), line('M37 44V68', '#6d5543', 2.4), oval(37, 69, 10, 2.4, '#6d5543')) + box(-10, 70, 120, 50, '#93704f') + soft(1, oval(38, 74, 34, 5, c.light, 0.55), area('M52 80L70 76L88 80L87 92L70 88L53 92z', c.light), line('M70 76V88', c.dark, 0.8, 0.6), many(4, (i) => line(`M56 ${82 + i * 2}l11 -2.400M73 ${n(79.6 + i * 2)}l11 2.400`, c.dark, 0.5, 0.5))) + soft(3, disc(6, 96, 14, c.mid, 0.95), oval(6, 86, 10, 2.6, '#40474d')),

  kite: (c, r, light) => {
    const x = 58 + r() * 12
    return sky(c, light) + soft(1, cloud(22, 26, 1.3, c.light), cloud(78, 62, 1, c.light), cloud(40, 74, 0.7, c.light), glow(88, 12, 30, 0.7)) +
      soft(1, `<g transform="rotate(24 ${n(x)} 34)">` + area(`M${n(x)} 14L${n(x + 13)} 30L${n(x)} 56L${n(x - 13)} 30z`, c.warm) + area(`M${n(x)} 14L${n(x + 13)} 30H${n(x)}z`, c.light) + area(`M${n(x)} 30H${n(x - 13)}L${n(x)} 56z`, c.mid) + line(`M${n(x)} 14V56M${n(x - 13)} 30H${n(x + 13)}`, c.dark, 0.7) + '</g>') +
      soft(1, line(`M${n(x - 9)} 55C${n(x - 22)} 62 ${n(x - 8)} 70 ${n(x - 22)} 78S${n(x - 26)} 88 ${n(x - 34)} 92`, c.dark, 0.6), ...[[-15, 61], [-13, 69], [-22, 78]].map(([a, b], i) => at(x + a, b, 1, area('M0 0L-4 -2.500V2.500zM0 0L4 -2.500V2.500z', i % 2 ? c.mid : c.warm)))) + soft(2, hill(98, 7, 5, c.mid)) + soft(3, reeds(r, 14, -2, 104, 110, 18, c.deep, c.light))
  },

  table: (c, r) =>
    box(-10, -10, 120, 120, '#c39a70') + soft(1, many(9, (i) => line(`M-6 ${6 + i * 12}C30 ${3 + i * 12} 60 ${9 + i * 12} 106 ${5 + i * 12}`, '#a67f59', 0.7, 0.45))) + soft(2, area('M30 -10H84L110 40V112H76z', c.light, 0.3)) +
    soft(1, `<g transform="rotate(-9 40 46)">${box(15, 21, 50, 58, c.dark, 0.2)}${box(13, 18, 50, 58, '#fdf8ea')}${many(3, (i) => `<rect x="${18 + (i % 2) * 21}" y="${23 + Math.floor(i / 2) * 25}" width="18" height="20" fill="none" stroke="${c.dark}" stroke-width=".8" opacity=".6"/>`)}${line('M20 40l5 -8l4 5l3 -3l3 6M42 40c3 -10 8 -10 12 0M21 56h12M21 60h9', c.mid, 1.2)}${line('M40 52l16 12M40 60h14', c.warm, 1.4)}</g>`) +
    soft(1, `<g transform="rotate(24 76 50)">${box(74, 22, 3.6, 46, c.warm)}${area('M74 68H77.600L75.800 74z', '#f3dcb2')}${box(74, 18, 3.6, 5, c.mid)}</g>`, line('M58 90L82 78M60 77L80 92', c.far, 2.2), `<circle cx="86" cy="76" r="4" fill="none" stroke="${c.mid}" stroke-width="2.400"/><circle cx="84" cy="95" r="4" fill="none" stroke="${c.mid}" stroke-width="2.400"/>`) +
    soft(3, disc(92, 10, 17, c.light), disc(92, 10, 13, '#8d6a50'), disc(6, 98, 13, c.deep, 0.9)),
}

export const SCENES = Object.keys(DRAW)

// What a text is likely to be about. The words are ordinary ones; a text that matches nothing gets a plain scene.
const WORDS = [
  ['shore', /\b(water|waterfront|marsh|\w*marsh|boardwalk|river|coast\w*|estuar\w*|harbou?r|pier|dock|lake|wetland\w*|tide\w*|pond|ferry)\b/gi],
  ['sea', /\b(sea|ocean|beach|swim\w*|sail\w*|surf\w*|marine|island|dune\w*)\b/gi],
  ['garden', /\b(garden\w*|plant\w*|flower\w*|farm\w*|orchard|greenhouse|glasshouse|horticultur\w*|botan\w*|agricultur\w*)\b/gi],
  ['park', /\b(parks?|landscape|forest\w*|tree\w*|wood(?:s|land)|playground\w*)\b/gi],
  ['hills', /\b(walk\w*|hik\w*|mountain\w*|hill\w*|countryside|trail\w*|field\w*|quarry|chalk)\b/gi],
  ['bakery', /\b(bak(?:er|ery|ing|es)|bread|pastr\w*|kitchen|cook\w*|chef|restaurant|food|cater\w*|caf[eé])\b/gi],
  ['shop', /\b(shop\w*|store|retail\w*|sales?|market\w*|boutique|customer\w*|e-?commerce|barista|florist)\b/gi],
  ['workshop', /\b(workshop|carpent\w*|joiner\w*|craft\w*|repair\w*|mechanic\w*|maker|tool\w*|hardware|weld\w*|ceramic\w*|potter\w*|furniture)\b/gi],
  ['works', /\b(industr\w*|factory|manufactur\w*|kiln|brick\w*|mill|foundry|plant manager|depot|warehouse\w*|construction|logistic\w*)\b/gi],
  ['drafting', /\b(architect\w*|draw\w*|draft\w*|survey\w*|design\w*|illustrat\w*|plans?|studio|artist)\b/gi],
  ['screen', /\b(software|developer|programm\w*|engineer|data|web|app|apps|code|coding|computer|digital|systems?|technolog\w*|platform|api|cloud|security|gam(?:e|es|ing))\b/gi],
  ['desk', /\b(writ(?:er|ing)|editor\w*|journalis\w*|account\w*|office|admin\w*|law\w*|legal|consult\w*|manager|finance|bank\w*|policy|assistant)\b/gi],
  ['school', /\b(school\w*|universit\w*|college|campus|academ\w*|institut\w*)\b/gi],
  ['classroom', /\b(teach\w*|tutor\w*|pupil\w*|classroom\w*|lectur\w*|education|training|student\w*)\b/gi],
  ['shelf', /\b(librar\w*|books?|archiv\w*|publish\w*|museum|research\w*|history|maps?|atlas)\b/gi],
  ['lab', /\b(lab|laborator\w*|scien\w*|chemi\w*|biolog\w*|pharma\w*|physic\w*)\b/gi],
  ['corridor', /\b(hospital|clinic\w*|nurs\w*|health\w*|medic\w*|care|patient\w*|doctor)\b/gi],
  ['stage', /\b(music\w*|theat\w*|concert\w*|band|perform\w*|film|festival|event\w*|sound|dance\w*|radio)\b/gi],
  ['platform', /\b(rail\w*|train|trains|transport\w*|tram|travel\w*|transit|station)\b/gi],
  ['bridge', /\b(bridge\w*|civil|infrastructure|structur\w*)\b/gi],
  ['city', /\b(cit(?:y|ies)|urban|property|estate|housing|tower\w*)\b/gi],
]
// these fit so many jobs that one table would otherwise hold little else
const INDOORS = new Set(['drafting', 'desk', 'screen', 'shop'])
const PLAIN = ['street', 'desk', 'city', 'platform', 'shop', 'bridge', 'shelf', 'park', 'corridor', 'hills', 'workshop', 'drafting', 'works', 'road', 'table', 'garden', 'shore']

// Hands out scenes so that neighbours on one table do not repeat while there is another choice.
export function picker(seed) {
  const used = new Map()
  const lights = Object.keys(LIGHTS)
  const r = random(seed)
  let turn = Math.floor(r() * 4)
  let next = Math.floor(r() * PLAIN.length)
  return ({ strong = '', weak = '', scene, light, avoid }) => {
    let name = scene
    if (!name) {
      const found = WORDS.map(([key, re]) => [key, (strong.match(re)?.length || 0) * 3 + (weak.match(re)?.length || 0) - (used.get(key) || 0) * (INDOORS.has(key) ? 8 : 4)])
        .filter(([key, v]) => v > 0 && key !== avoid)
        .sort((a, b) => b[1] - a[1])
      if (found.length) name = found[0][0]
      else {
        // the least used plain scene, going round
        const least = Math.min(...PLAIN.map((k) => used.get(k) || 0))
        while ((used.get(PLAIN[next % PLAIN.length]) || 0) > least) next++
        name = PLAIN[next % PLAIN.length]
      }
    }
    used.set(name, (used.get(name) || 0) + 1)
    return { name, light: light || lights[turn++ % 4], seed: Math.floor(r() * 1e9) }
  }
}

export function draw({ name, light, seed }) {
  const r = random(seed)
  const own = name === 'window'
  const c = LIGHTS[light] || LIGHTS.noon
  const inner = (DRAW[name] || DRAW.hills)(c, r, light)
  if (own) return inner
  // nobody holds an instant camera quite level
  const tilt = (r() - 0.5) * 5
  const zoom = 1.04 + r() * 0.1
  const flip = r() > 0.5 ? -1 : 1
  return `<g transform="translate(50 50) rotate(${n(tilt)}) scale(${n(zoom * flip)} ${n(zoom)}) translate(-50 -50)">${inner}</g>`
}

// Gradients and blurs every picture shares; written into the page once.
export const SHARED =
  Object.entries(LIGHTS).map(([k, c]) => `<linearGradient id="ip-sky-${k}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c.sky}"/><stop offset=".55" stop-color="${c.haze}"/></linearGradient>`).join('') +
  `<radialGradient id="ip-glow"><stop offset="0" stop-color="#fff6dc" stop-opacity=".95"/><stop offset=".35" stop-color="#ffedc4" stop-opacity=".5"/><stop offset="1" stop-color="#ffe7b8" stop-opacity="0"/></radialGradient>` +
  `<linearGradient id="ip-warmth" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f3bd7c" stop-opacity=".85"/><stop offset="1" stop-color="#f3bd7c" stop-opacity=".15"/></linearGradient>` +
  [0.42, 1, 2.1].map((d, i) => `<filter id="ip-soft${i + 1}" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="${d}"/></filter>`).join('')
