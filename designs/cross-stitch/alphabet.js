// Two small stitched alphabets, drawn for this design: capitals seven crosses tall for names,
// and numerals five crosses tall for years. They are bitmaps, not fonts.

const CAPS = {
  A: '.xxx. x...x x...x xxxxx x...x x...x x...x',
  B: 'xxxx. x...x x...x xxxx. x...x x...x xxxx.',
  C: '.xxx. x...x x.... x.... x.... x...x .xxx.',
  D: 'xxxx. x...x x...x x...x x...x x...x xxxx.',
  E: 'xxxxx x.... x.... xxxx. x.... x.... xxxxx',
  F: 'xxxxx x.... x.... xxxx. x.... x.... x....',
  G: '.xxx. x...x x.... x.xxx x...x x...x .xxx.',
  H: 'x...x x...x x...x xxxxx x...x x...x x...x',
  I: 'xxx .x. .x. .x. .x. .x. xxx',
  J: '..xxx ....x ....x ....x x...x x...x .xxx.',
  K: 'x...x x..x. x.x.. xx... x.x.. x..x. x...x',
  L: 'x.... x.... x.... x.... x.... x.... xxxxx',
  M: 'x...x xx.xx x.x.x x.x.x x...x x...x x...x',
  N: 'x...x xx..x xx..x x.x.x x..xx x..xx x...x',
  O: '.xxx. x...x x...x x...x x...x x...x .xxx.',
  P: 'xxxx. x...x x...x xxxx. x.... x.... x....',
  Q: '.xxx. x...x x...x x...x x.x.x x..x. .xx.x',
  R: 'xxxx. x...x x...x xxxx. x.x.. x..x. x...x',
  S: '.xxxx x.... x.... .xxx. ....x ....x xxxx.',
  T: 'xxxxx ..x.. ..x.. ..x.. ..x.. ..x.. ..x..',
  U: 'x...x x...x x...x x...x x...x x...x .xxx.',
  V: 'x...x x...x x...x x...x x...x .x.x. ..x..',
  W: 'x...x x...x x...x x.x.x x.x.x xx.xx x...x',
  X: 'x...x x...x .x.x. ..x.. .x.x. x...x x...x',
  Y: 'x...x x...x .x.x. ..x.. ..x.. ..x.. ..x..',
  Z: 'xxxxx ....x ...x. ..x.. .x... x.... xxxxx',
  Æ: '.xxxxxx x..x... x..x... xxxxxx. x..x... x..x... x..xxxx',
  Œ: '.xxxxxx x..x... x..x... x..xxx. x..x... x..x... .xxxxxx',
  Ø: '.xxxx x...x x..xx x.x.x xx..x x...x xxxx.',
  Ð: '.xxxx. .x...x .x...x xxx..x .x...x .x...x .xxxx.',
  Ł: '.x.... .x.... .x.x.. .xx... xx.... .x.... .xxxxx',
  Þ: 'x.... x.... xxxx. x...x xxxx. x.... x....',
  0: '.xxx. x...x x..xx x.x.x xx..x x...x .xxx.',
  1: '.x. xx. .x. .x. .x. .x. xxx',
  2: '.xxx. x...x ....x ..xx. .x... x.... xxxxx',
  3: 'xxxx. ....x ....x .xxx. ....x ....x xxxx.',
  4: 'x..x. x..x. x..x. xxxxx ...x. ...x. ...x.',
  5: 'xxxxx x.... xxxx. ....x ....x x...x .xxx.',
  6: '.xxx. x.... x.... xxxx. x...x x...x .xxx.',
  7: 'xxxxx ....x ...x. ..x.. ..x.. .x... .x...',
  8: '.xxx. x...x x...x .xxx. x...x x...x .xxx.',
  9: '.xxx. x...x x...x .xxxx ....x ....x .xxx.',
  '-': '... ... ... xxx ... ... ...',
  '.': '. . . . . . x',
  ',': '.. .. .. .. .. .x x.',
  "'": 'x x x . . . .',
  '&': '.xx.. x..x. x..x. .xx.. x.x.x x..x. .xx.x',
  '*': '..... ..x.. x.x.x .xxx. x.x.x ..x.. .....',
}

const SMALL = {
  0: 'xxx x.x x.x x.x xxx',
  1: '.x. xx. .x. .x. xxx',
  2: 'xxx ..x xxx x.. xxx',
  3: 'xxx ..x .xx ..x xxx',
  4: 'x.x x.x xxx ..x ..x',
  5: 'xxx x.. xxx ..x xxx',
  6: 'xxx x.. xxx x.x xxx',
  7: 'xxx ..x .x. .x. .x.',
  8: 'xxx x.x xxx x.x xxx',
  9: 'xxx x.x xxx ..x xxx',
  '–': '... ... xxx ... ...',
}

// marks above a capital (two rows) and below it, by their combining character
const ABOVE = {
  '\u0300': 'x. .x', '\u0301': '.x x.', '\u0302': '.x. x.x', '\u0303': '.x.x x.x.', '\u0304': '... xxx', '\u0306': 'x.x .x.',
  '\u0307': '. x', '\u0308': '... x.x', '\u030a': 'xx xx', '\u030b': '.x.x x.x.', '\u030c': 'x.x .x.', '\u0309': 'xx .x',
}
const BELOW = { '\u0327': '.x xx', '\u0328': 'x. .x', '\u0323': '. x', '\u0326': '.x x.' }
const SPELL = { ß: 'SS', '’': "'", '‘': "'", 'ʼ': "'", '`': "'", '‐': '-', '‑': '-', '–': '-', '—': '-', Đ: 'Ð', 'ı': 'I' }

const bits = (s) => s.split(' ').map((r) => [...r].map((c) => c === 'x'))

// one capital with its marks, as rows of true and false; the letter's own top row is row 3
function glyph(cluster) {
  const [base, ...marks] = [...cluster.normalize('NFD')]
  const g = CAPS[base] && bits(CAPS[base])
  if (!g) return null
  const w = g[0].length
  const rows = [...Array(3)].map(() => Array(w).fill(false)).concat(g, [...Array(2)].map(() => Array(w).fill(false)))
  for (const m of marks) {
    const up = ABOVE[m]
    const mark = bits(up || BELOW[m] || '')
    if (!up && !BELOW[m]) return null
    const at = Math.max(0, Math.round((w - mark[0].length) / 2))
    mark.forEach((r, y) => r.forEach((on, x) => on && at + x < w && (rows[(up ? 0 : 10) + y][at + x] = true)))
  }
  return rows
}

// Worked at double size: each cross becomes four, and where two crosses meet only at a corner the step
// between them is filled in. Square corners stay square, or a D would read as an O.
function double(rows) {
  const at = (x, y) => Boolean(rows[y]?.[x])
  const out = rows.flatMap((r) => [Array(r.length * 2), Array(r.length * 2)])
  rows.forEach((r, y) =>
    r.forEach((on, x) => {
      for (const dy of [0, 1])
        for (const dx of [0, 1]) {
          const [sx, sy] = [x + dx * 2 - 1, y + dy * 2 - 1]
          out[y * 2 + dy][x * 2 + dx] = on || (at(sx, y) && at(x, sy) && !at(sx, sy))
        }
    })
  )
  return out
}

const clusters = (text) =>
  [...text.normalize('NFC')].map((c) => SPELL[c] || c).join('').toUpperCase().normalize('NFC').match(/\P{M}\p{M}*/gu) || []

const PER_LINE = 18
const LINES = 3
// how large the letters may be: [crosses to a dot of the alphabet, size of the cross], largest first
const SIZES = [[2, 1], [2, 0.9], [2, 0.8], [1, 1.5], [2, 0.7], [1, 1.25], [1, 1], [1, 0.9], [1, 0.8], [1, 0.7], [1, 0.6]]

// Sets a name in capitals inside a band `room` crosses wide: the largest size that needs three lines
// or fewer. Null when the alphabet cannot spell it or it is too long; it is then printed on a label.
export function setName(name, room) {
  const words = name.trim().split(/\s+/).flatMap((w) => clusters(w).join('').split(/(?<=-)(?=.)/).map((part, i) => ({ part: clusters(part), glue: i > 0 })))
  if (!words.length || words.some((w) => !w.part.length || w.part.some((c) => !glyph(c)))) return null
  for (const [k, m] of SIZES) {
    const wide = (cs) => cs.reduce((n, c) => n + (c === ' ' ? 2 : glyph(c)[0].length) + 1, -1) * k
    const lines = []
    let ok = true
    for (const { part, glue } of words) {
      const last = lines[lines.length - 1]
      const joined = last && [...last, ...(glue ? [] : [' ']), ...part]
      if (joined && joined.length <= PER_LINE && wide(joined) * m <= room) lines[lines.length - 1] = joined
      else if (part.length <= PER_LINE && wide(part) * m <= room) lines.push(part)
      else ok = false
    }
    if (!ok || lines.length > LINES) continue
    const w = Math.max(...lines.map(wide))
    const marked = lines.map((l) => l.some((c) => c !== ' ' && glyph(c).slice(0, 3).flat().some(Boolean)))
    const letters = []
    let y = 0
    lines.forEach((line, i) => {
      if (i) y += 3 * k
      if (marked[i]) y += 3 * k
      let x = Math.round((w - wide(line)) / 2)
      for (const c of line) {
        if (c === ' ') {
          x += 3 * k
          continue
        }
        const g = glyph(c)
        const px = []
        ;(k === 2 ? double(g) : g).forEach((r, gy) => r.forEach((on, gx) => on && px.push([gx, gy - 3 * k, 'R'])))
        letters.push({ c, x, y, px, w: g[0].length * k })
        x += (g[0].length + 1) * k
      }
      y += 7 * k
    })
    if (letters.some((l) => l.y === y - 7 * k && l.px.some((p) => p[1] >= 7 * k))) y += 2 * k
    return { letters, w, h: y, k, m }
  }
  return null
}

// one letter of the alphabet band
export const capital = (c) => bits(CAPS[c]).flatMap((r, y) => r.flatMap((on, x) => (on ? [[x, y]] : [])))
export const capitalWidth = (c) => bits(CAPS[c])[0].length

// small figures, as crosses starting at 0,0
export function figures(text, colour) {
  const px = []
  let x = 0
  for (const c of text) {
    const g = SMALL[c]
    if (!g) return { px: [], w: 0 }
    bits(g).forEach((r, y) => r.forEach((on, gx) => on && px.push([x + gx, y, colour])))
    x += 4
  }
  return { px, w: x - 1 }
}
