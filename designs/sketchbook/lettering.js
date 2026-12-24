import { arc } from './rough'

// Block capitals for the title page, on a 140-unit cap height: [width, outline, holes...]
const ribbon = (pts, half) => {
  const side = (sign) =>
    pts.map(([x, y], i) => {
      const [ax, ay] = pts[i - 1] || pts[i]
      const [bx, by] = pts[i + 1] || pts[i]
      const l = Math.hypot(bx - ax, by - ay) || 1
      return [x - (sign * half * (by - ay)) / l, y + (sign * half * (bx - ax)) / l]
    })
  return [...side(1), ...side(-1).reverse()]
}
const GLYPHS = {
  A: [112, [[0, 140], [39, 0], [73, 0], [112, 140], [82, 140], [74, 110], [38, 110], [30, 140]], [[45, 84], [67, 84], [56, 40]]],
  B: [102, [[0, 0], [56, 0], ...arc(56, 36, 38, 36, -80, 62, 5), ...arc(58, 102, 44, 38, -58, 84, 5), [56, 140], [0, 140]], [[29, 25], [53, 25], ...arc(53, 40, 13, 15, -80, 80, 4), [29, 55]], [[29, 81], [55, 81], ...arc(55, 98, 17, 17, -80, 80, 4), [29, 115]]],
  C: [98, [...arc(56, 70, 56, 71, -46, -314, 13), ...arc(56, 70, 27, 44, -314, -46, 10)]],
  D: [106, [[0, 0], [48, 0], ...arc(48, 70, 58, 70, -80, 80, 8), [48, 140], [0, 140]], [[29, 27], [46, 27], ...arc(46, 70, 30, 43, -80, 80, 6), [46, 113], [29, 113]]],
  E: [88, [[0, 0], [86, 0], [86, 27], [29, 27], [29, 57], [76, 57], [76, 83], [29, 83], [29, 113], [88, 113], [88, 140], [0, 140]]],
  F: [88, [[0, 0], [88, 0], [88, 27], [29, 27], [29, 58], [77, 58], [77, 85], [29, 85], [29, 140], [0, 140]]],
  G: [108, [...arc(56, 70, 56, 71, -46, -318, 13), [107, 112], [107, 64], [60, 64], [60, 88], [78, 88], ...arc(56, 70, 27, 44, -322, -46, 10)]],
  H: [104, [[0, 0], [29, 0], [29, 54], [75, 54], [75, 0], [104, 0], [104, 140], [75, 140], [75, 82], [29, 82], [29, 140], [0, 140]]],
  I: [29, [[0, 0], [29, 0], [29, 140], [0, 140]]],
  J: [76, [[47, 0], [76, 0], ...arc(38, 98, 38, 42, 0, 168, 8), ...arc(38, 98, 10, 16, 168, 0, 5)]],
  K: [106, [[0, 0], [29, 0], [29, 54], [68, 0], [102, 0], [58, 62], [106, 140], [72, 140], [40, 87], [29, 102], [29, 140], [0, 140]]],
  L: [84, [[0, 0], [29, 0], [29, 113], [84, 113], [84, 140], [0, 140]]],
  M: [120, [[0, 140], [0, 0], [31, 0], [60, 58], [89, 0], [120, 0], [120, 140], [91, 140], [91, 58], [67, 106], [53, 106], [29, 58], [29, 140]]],
  N: [108, [[0, 0], [30, 0], [79, 84], [79, 0], [108, 0], [108, 140], [78, 140], [29, 56], [29, 140], [0, 140]]],
  O: [114, arc(57, 70, 57, 71, 0, 345, 18), arc(57, 70, 28, 44, 0, 340, 14)],
  P: [102, [[0, 0], [58, 0], ...arc(58, 45, 44, 45, -80, 80, 7), [56, 90], [29, 90], [29, 140], [0, 140]], [[29, 26], [54, 26], ...arc(55, 45, 18, 19, -80, 80, 4), [54, 64], [29, 64]]],
  Q: [118, [...arc(57, 70, 57, 71, 20, -300, 17), [96, 152], [120, 134]], arc(57, 68, 28, 42, 0, 340, 14)],
  R: [106, [[0, 0], [58, 0], ...arc(58, 44, 44, 44, -80, 62, 6), [106, 140], [73, 140], [44, 89], [29, 89], [29, 140], [0, 140]], [[29, 26], [54, 26], ...arc(55, 44.5, 19, 18.5, -80, 80, 4), [54, 63], [29, 63]]],
  S: [98, ribbon([...arc(49, 40, 34, 26, -28, -262, 9), ...arc(49, 98, 35, 28, -84, 152, 9)], 14)],
  T: [100, [[0, 0], [100, 0], [100, 27], [64.5, 27], [64.5, 140], [35.5, 140], [35.5, 27], [0, 27]]],
  U: [104, [[0, 0], [29, 0], ...arc(52, 88, 23, 27, 180, 0, 5), [75, 0], [104, 0], ...arc(52, 90, 52, 52, 0, 180, 8)]],
  V: [112, [[0, 0], [31, 0], [56, 92], [81, 0], [112, 0], [72, 140], [40, 140]]],
  W: [152, [[0, 0], [29, 0], [44, 88], [64, 20], [88, 20], [108, 88], [123, 0], [152, 0], [123, 140], [93, 140], [76, 78], [59, 140], [29, 140]]],
  X: [110, [[0, 0], [34, 0], [55, 42], [76, 0], [110, 0], [73, 69], [110, 140], [76, 140], [55, 95], [34, 140], [0, 140], [37, 69]]],
  Y: [108, [[0, 0], [32, 0], [54, 50], [76, 0], [108, 0], [69, 84], [69, 140], [39, 140], [39, 84]]],
  Z: [98, [[2, 0], [98, 0], [98, 26], [38, 113], [98, 113], [98, 140], [0, 140], [0, 114], [60, 27], [2, 27]]],
  '-': [44, [[0, 60], [44, 60], [44, 86], [0, 86]]],
  '.': [28, [[0, 112], [28, 112], [28, 140], [0, 140]]],
  ',': [28, [[2, 112], [28, 112], [18, 158], [4, 158]]],
  "'": [26, [[2, 0], [26, 0], [19, 44], [8, 44]]],
  ' ': [46],
}

// accents, drawn as quick marks above (or below) a letter w units wide
const ACCENTS = {
  '\u0300': (m) => [[[m - 20, -44], [m + 10, -18]]],
  '\u0301': (m) => [[[m + 20, -44], [m - 10, -18]]],
  '\u0302': (m) => [[[m - 24, -18], [m, -44], [m + 24, -18]]],
  '\u0303': (m) => [[[m - 28, -22], [m - 12, -38], [m + 10, -24], [m + 28, -40]]],
  '\u0304': (m) => [[[m - 24, -28], [m + 24, -28]]],
  '\u0306': (m) => [[[m - 24, -42], [m, -20], [m + 24, -42]]],
  '\u0307': (m) => [[[m - 3, -30], [m + 4, -30]]],
  '\u0308': (m) => [[[m - 20, -30], [m - 13, -30]], [[m + 13, -30], [m + 20, -30]]],
  '\u030a': (m) => [arc(m, -30, 14, 14, 0, 360, 8)],
  '\u030b': (m) => [[[m - 2, -44], [m - 20, -18]], [[m + 24, -44], [m + 6, -18]]],
  '\u030c': (m) => [[[m - 24, -44], [m, -18], [m + 24, -44]]],
  '\u0323': (m) => [[[m - 3, 158], [m + 4, 158]]],
  '\u0326': (m) => [[[m + 6, 150], [m - 6, 176]]],
  '\u0327': (m) => [[[m, 142], [m + 12, 158], [m - 10, 172]]],
  '\u0328': (m) => [[[m + 22, 142], [m + 12, 160], [m + 30, 170]]],
  slash: (m) => [[[m + 40, -12], [m - 40, 152]]],
  bar: (m) => [[[m - 62, 70], [m - 10, 70]]],
}
const SPELL = { Æ: 'AE', Œ: 'OE', ẞ: 'SS', Ø: 'O/', Ł: 'L|', Đ: 'D|', Ð: 'D|', '’': "'", '‘': "'", '‐': '-', '–': '-' }

// "José" -> [['J', []], ['O', []], ['S', []], ['E', ['\u0301']]], or null when a letter is not drawn above
function spell(text) {
  const out = []
  const plain = [...text.toUpperCase()].map((ch) => SPELL[ch] || ch).join('').normalize('NFD')
  for (const ch of plain) {
    if (GLYPHS[ch]) out.push([ch, []])
    else if (out.length && ch === '/') out[out.length - 1][1].push('slash')
    else if (out.length && ch === '|') out[out.length - 1][1].push('bar')
    else if (out.length && ACCENTS[ch]) out[out.length - 1][1].push(ch)
    else return null
  }
  return out
}

const GAP = 13
const wide = (line) => line.reduce((w, [ch]) => w + GLYPHS[ch][0] + GAP, -GAP)
const isHigh = (line) => line.some(([, marks]) => marks.some((m) => m < '\u0320'))
const isLow = (line) => line.some(([, marks]) => marks.some((m) => m >= '\u0320' && m.length === 1))

// The two lines that leave the longer one as short as it can be. Breaking inside
// a hyphenated name is allowed, but only when it helps a lot.
function breakUp(name) {
  const bits = name.trim().split(/\s+/).flatMap((w) => w.split(/(?<=[-‐–])/).map((part, i) => [part, i > 0]))
  const join = (list) => list.map(([part, glued], i) => (i && !glued ? ' ' : '') + part).join('')
  if (bits.length < 2) return [name.trim()]
  let best = null
  for (let i = 1; i < bits.length; i++) {
    const lines = [join(bits.slice(0, i)), join(bits.slice(i)).trim()]
    const cost = Math.max(...lines.map((l) => l.length)) * (bits[i][1] ? 1.4 : 1)
    if (!best || cost < best.cost) best = { cost, lines }
  }
  return best.lines
}

// One line per word or so, each set to the full width. Long lines are drawn condensed
// rather than tiny. Returns null when a letter has not been drawn above, so the page
// can fall back to plain writing.
export function lettering(name, width = 440) {
  const lines = breakUp(name).map(spell)
  if (lines.some((l) => !l || !l.length)) return null
  let y = 12
  const set = lines.map((line) => {
    const kx = Math.min(width / wide(line), 1.05)
    const ky = Math.max(kx, Math.min(kx * 1.9, 0.52))
    y += isHigh(line) ? 46 * ky : 0
    const at = { line, kx, ky, y }
    y += 140 * ky + (isLow(line) ? 38 * ky : 0) + 22
    return at
  })
  return { height: Math.round(y - 4), draw: (p) => set.forEach((l) => word(p, l)) }
}

function word(p, { line, kx, ky, y }) {
  const x0 = 12
  const w0 = wide(line) * kx
  const fine = Math.min(1, Math.max(0.55, kx * 1.35))
  const at = (c, x, w, tilt, dx, dy) =>
    c.map(([gx, gy]) => {
      const cx = (gx - w / 2) * kx
      const cy = (gy - 70) * ky
      return [x + (w / 2) * kx + cx * Math.cos(tilt) - cy * Math.sin(tilt) + dx, y + 70 * ky + cx * Math.sin(tilt) + cy * Math.cos(tilt) + dy]
    })
  // construction lines first, the way you would rule them before lettering
  p.line(x0 - 12, y - 1, x0 + w0 + 12, y, { c: 'blue', w: 1, passes: 1, o: 0.6 })
  p.line(x0 - 8, y + 140 * ky + 1, x0 + w0 + 16, y + 140 * ky, { c: 'blue', w: 1, passes: 1, o: 0.6 })
  let x = x0
  for (const [ch, marks] of line) {
    const [w, ...contours] = GLYPHS[ch]
    if (contours.length) {
      const tilt = p.j(0.02)
      const dy = p.j(2 * fine)
      const face = contours.map((c) => at(c, x, w, tilt, 0, dy))
      const off = 6 * fine
      p.hatch(contours.map((c) => at(c, x, w, tilt, off, dy + off)), { gap: 3 * fine, angle: 45, w: 1.7 * fine, o: 0.95 })
      p.mask(face[0])
      p.hatch(face, { gap: 6.2 * fine, angle: -48, c: 'blue', w: 2 * fine, o: 0.62, len: 200 })
      face.forEach((c) => p.poly(c, { w: 2.6 * Math.max(0.7, fine), a: 0.8 * fine }))
      for (const m of marks) ACCENTS[m](w / 2).forEach((l) => p.trace(at(l, x, w, tilt, 0, dy), { w: Math.max(3, 12 * kx), a: 0.5 }))
    }
    x += (w + GAP) * kx
  }
}
