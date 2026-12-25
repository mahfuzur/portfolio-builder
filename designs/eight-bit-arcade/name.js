// The name in tall block letters. The letters are read off the pixel face at its own size of eight
// pixels, so accents, Greek and Cyrillic come out right, and are then built up from whole blocks.
// Scripts the pixel face lacks are read off a system face in the same way.

const KNOWN = /^[\s\u0020-\u024f\u0370-\u03ff\u0400-\u052f\u2010-\u2027]*$/
const ROOM_W = 240

function read(text, font, w, h, base, cut) {
  const c = document.createElement('canvas')
  c.width = Math.max(1, w)
  c.height = h
  const ctx = c.getContext('2d', { willReadFrequently: true })
  ctx.font = font
  ctx.textBaseline = 'alphabetic'
  if (/[\u0590-\u08ff]/.test(text)) {
    ctx.direction = 'rtl'
    ctx.textAlign = 'right'
  }
  ctx.fillText(text, ctx.textAlign === 'right' ? w : 0, base)
  const d = ctx.getImageData(0, 0, c.width, h).data
  const rows = []
  for (let y = 0; y < h; y++) {
    const row = []
    for (let x = 0; x < c.width; x++) row.push(d[(y * c.width + x) * 4 + 3] > cut)
    rows.push(row)
  }
  while (rows.length && !rows[0].some(Boolean)) rows.shift()
  while (rows.length && !rows[rows.length - 1].some(Boolean)) rows.pop()
  return rows
}

// Every way to set the words on up to n lines, words kept whole.
function settings(words, n) {
  if (n === 1 || words.length === 1) return [[words.join('')]]
  const out = [[words.join('')]]
  for (let i = 1; i < words.length; i++) for (const rest of settings(words.slice(i), n - 1)) out.push([words.slice(0, i).join(''), ...rest])
  return out
}

// Sizes of one block, wide by tall, biggest first.
const SIZES = [[5, 6], [4, 6], [3, 5], [2, 4], [2, 3], [1, 2], [1, 1]]

export async function setName(name, family, tall) {
  const known = KNOWN.test(name)
  const font = known ? `8px ${family}` : 'bold 17px system-ui, sans-serif'
  try {
    await document.fonts.load(font, name)
  } catch {
    // the letters are then read off whatever face is there
  }
  const text = known ? name.toLocaleUpperCase() : name
  const probe = document.createElement('canvas').getContext('2d')
  probe.font = font
  const wide = (t) => Math.ceil(probe.measureText(t.trim()).width) || 1
  // a break may come at a space or after a hyphen; a word too long for the screen is cut
  const longest = ROOM_W
  const words = (text.match(/[^\s-]+(?:-+|\s*)|\s+|-+/g) || [text]).flatMap((w) => {
    if (wide(w) <= longest) return [w]
    const parts = ['']
    for (const ch of w) wide(parts[parts.length - 1] + ch) > longest ? parts.push(ch) : (parts[parts.length - 1] += ch)
    return parts
  })
  const cell = known ? 8 : 18
  const ways = settings(words.slice(0, 9), 4).map((lines) => (words.length > 9 ? [...lines, words.slice(9).join('')] : lines))
  let best = null
  for (const [sx, tallness] of SIZES) {
    const sy = known ? tallness : sx
    for (const lines of ways) {
      const w = Math.max(...lines.map(wide)) * sx
      const h = lines.length * (cell - 1) * sy + (lines.length - 1) * Math.max(4, sy + 1)
      if (w > ROOM_W + sx || h > tall) continue
      const uneven = lines.length * 40 + w
      if (!best || uneven < best.uneven) best = { sx, sy, lines, uneven }
    }
    if (best) break
  }
  if (!best) best = { sx: 1, sy: 1, lines: words.slice(0, Math.floor(tall / (cell + 3))) }
  const { sx, sy } = best
  let y = 0
  const lines = best.lines.map((t) => {
    const s = t.trim()
    const rows = known ? read(s, font, wide(s), 14, 10, 110) : read(s, font, wide(s) + 2, 28, 20, 105)
    const w = Math.max(0, ...rows.map((r) => r.lastIndexOf(true) + 1))
    const at = { rows, w: w * sx, h: rows.length * sy, x: Math.round((256 - w * sx) / 2), y }
    y += at.h + Math.max(4, sy + 1)
    return at
  })
  return { sx, sy, lines, h: Math.max(1, y - Math.max(4, sy + 1)) }
}

const SETTLED = 'wyyyyrrrr'
const CYCLE = 'rygw'

// One frame of the name. Rows land one after another from the lowest up, while the colours run through them.
export function drawName(ctx, art, top, t, palette, still) {
  const total = art.lines.reduce((n, l) => n + l.rows.length, 0)
  const pace = Math.max(1, Math.ceil(total / 16))
  const down = Math.ceil(total / pace) + 5
  const rest = (t - down) % 84
  const turning = !still && (t < down + 10 || rest > 66)
  let r = 0
  for (const l of art.lines) {
    const drops = l.rows.map((_, i) => {
      if (still) return 0
      const lands = Math.floor((total - 1 - r - i) / pace) + 5
      return Math.max(0, lands - t) * 32
    })
    for (const pass of [0, 1]) l.rows.forEach((row, i) => {
      const y = top + l.y + i * art.sy - drops[i]
      if (y < -8) return
      const share = l.rows.length > 9 ? Math.floor((i * 9) / l.rows.length) : i + (9 - l.rows.length > 1 ? 1 : 0)
      ctx.fillStyle = pass ? palette[turning ? CYCLE[(r + i + t) % CYCLE.length] : SETTLED[Math.min(8, share)]] : palette.c
      const off = pass ? 0 : Math.min(3, art.sx)
      for (let x = 0; x < row.length; ) {
        if (!row[x]) {
          x++
          continue
        }
        let n = x + 1
        while (row[n]) n++
        ctx.fillRect(l.x + x * art.sx + off, y + off, (n - x) * art.sx, art.sy)
        x = n
      }
    })
    r += l.rows.length
  }
}

