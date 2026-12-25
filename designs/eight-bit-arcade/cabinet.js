// The cabinet around the screen: how big everything is, and the art on the marquee, bezel and deck.
// It is drawn in the same pixels as the game, on one canvas behind it.
import { LAMP, TILE, draw } from './art'

const clamp = (v, a, b) => Math.max(a, Math.min(b, v))

// Sizes in CSS pixels. `px` is one game pixel, always a whole number of the screen's own pixels.
export function measure(vw, vh, density) {
  const whole = (v) => Math.max(1, Math.floor(v * density) / density)
  const low = vh < 480 // a phone on its side: no room for a marquee
  const wide = whole(Math.min((vw - 336) / 256, (vh - (low ? 8 : 64)) / 224))
  const tall = whole(Math.min(vw / 256, (vh - 376) / 176))
  const snap = (v) => Math.round(v * density) / density

  if (wide > tall || (wide === tall && vw > vh)) {
    const px = wide
    const spare = vh - 224 * px
    const marquee = low ? 0 : px * Math.floor(Math.min(spare * 0.5, 52 * px) / px)
    const gap = low ? spare / 2 : Math.min(5 * px, spare * 0.14)
    const top = marquee + px * Math.round(gap / px)
    return { mode: 'wide', px, rows: 224, x: snap((vw - 256 * px) / 2), y: top, w: 256 * px, h: 224 * px, marquee, under: vh - top - 224 * px, vw, vh, density }
  }
  const px = tall
  const spare = Math.max(0, vh - 176 * px - 376)
  const words = Math.max(48 * px, Math.min(168, 100 + spare * 0.3))
  const rows = 176 + Math.round(words / px)
  const rest = vh - rows * px
  const extra = Math.max(0, rest - 236 - 36)
  const marquee = px * Math.round(Math.min(36 + extra * 0.42, 56 * px) / px)
  return { mode: 'tall', px, rows, x: snap((vw - 256 * px) / 2), y: marquee, w: 256 * px, h: rows * px, marquee, under: vh - marquee - rows * px, vw, vh, density }
}

const BANDS = ['y', 'r', 'c', 'g']

function big(ctx, rows, x, y, k, palette) {
  rows.forEach((row, j) => [...row].forEach((c, i) => {
    if (c === '.') return
    ctx.fillStyle = palette[c]
    ctx.fillRect(x + i * k, y + j * k, k, k)
  }))
}

// The marquee: four bands run in from both sides and stop, in steps, short of the lamp.
function paintMarquee(ctx, w, h, mid, palette) {
  ctx.fillStyle = palette.k
  ctx.fillRect(0, 0, w, h)
  if (h < 14) return
  const k = Math.max(1, Math.floor((h - 9) / 16))
  const top = 5
  const room = h - 10
  const each = Math.floor(room / 4)
  const from = top + Math.floor((room - each * 4) / 2)
  const thick = Math.max(2, each - Math.max(1, Math.round(each / 5)))
  for (const side of [-1, 1]) BANDS.forEach((c, i) => {
    const y = from + i * each
    ctx.fillStyle = palette[c]
    // the bands end on the slope of the lamp's own light
    for (let j = 0; j < thick; j++) {
      const near = Math.round(k * 10 + 6 + (i * each + j) * 0.9)
      const a = side < 0 ? 0 : mid + near
      const b = side < 0 ? mid - near : w
      if (b > a) ctx.fillRect(a, y + j, b - a, 1)
    }
    // and break into dashes on the way out
    ctx.fillStyle = palette.k
    for (let n = 0; n < 5; n++) {
      const at = Math.round(k * 10 + 26 + i * each + n * (9 - n) * 2.4)
      ctx.fillRect(side < 0 ? mid - at - (3 - (n >> 1)) : mid + at, y, Math.max(1, 3 - (n >> 1)), thick)
    }
  })
  big(ctx, LAMP.down[0], mid - 8 * k, Math.round((h - 16 * k) / 2), k, palette)
}

export function paintCabinet(ctx, m, size, palette, drawn) {
  const { w, h, gx, gy } = size // in game pixels; gx, gy is the corner of the screen
  const gh = m.rows
  const mh = Math.round(m.marquee / m.px)
  const mid = gx + 128
  ctx.fillStyle = palette.k
  ctx.fillRect(0, 0, w, h)

  const foot = gy + gh
  if (m.mode === 'wide') {
    // the bezel is speckled board; four bands run down its outer edges
    for (let y = mh; y < h; y += 8) for (let x = 0; x < w; x += 8) if ((x + y) % 16 === 0) draw(ctx, TILE.slab, x + 2, y + 2, palette, 'c')
    const room = Math.max(0, gx)
    if (room > 60 && !drawn) BANDS.forEach((c, i) => {
      ctx.fillStyle = palette[c]
      const x = 2 + i * 4
      ctx.fillRect(x, mh + 1, 3, h)
      ctx.fillRect(w - x - 3, mh + 1, 3, h)
    })
    // the screen's surround
    ctx.fillStyle = palette.k
    ctx.fillRect(gx - 5, gy - 4, 266, gh + 8)
    ctx.fillStyle = palette.w
    ctx.fillRect(gx - 4, gy - 3, 264, 1)
    ctx.fillRect(gx - 4, foot + 2, 264, 1)
    ctx.fillRect(gx - 4, gy - 3, 1, gh + 6)
    ctx.fillRect(gx + 259, gy - 3, 1, gh + 6)
  }
  if (mh) paintMarquee(ctx, w, mh, mid, palette)

  const deck = h - foot
  if (m.mode === 'tall') {
    ctx.fillStyle = palette.r
    ctx.fillRect(0, foot, w, 2)
    for (let y = foot + 6; y < h; y += 8) for (let x = 0; x < w; x += 8) if ((x + y - foot - 6) % 16 === 0) draw(ctx, TILE.slab, x + 2, y, palette, 'c')
  } else if (deck >= 30) {
    ctx.fillStyle = palette.k
    ctx.fillRect(0, foot + 6, w, deck)
    ctx.fillStyle = palette.r
    ctx.fillRect(0, foot + 6, w, 2)
    for (let x = 0; x < w; x += 8) draw(ctx, TILE.brick, x, h - 7, palette, 'r')
  }
}

const BALL = [4, 2, 1, 1, 0, 0, 0, 0, 0, 0, 1, 1, 2, 4]
const CAP = [6, 3, 1, 0, 0, 0, 0, 1, 3, 6]
const STICK = { up: [0, -3], down: [0, 3], left: [-6, 1], right: [6, 1] }

// The parts that move: the bulbs along the marquee, and on a big cabinet the stick and the buttons.
export function paintMoving(ctx, m, size, palette, t, dir, pressed, drawn) {
  const { w, h, gx, gy } = size
  const mh = Math.round(m.marquee / m.px)
  if (mh >= 14) {
    const k = Math.max(1, Math.floor((mh - 9) / 16))
    const tight = mh < 16 * k + 7 // the lamp then stands in for the bulbs behind it
    for (let x = 2, i = 0; x < w; x += 6, i++) {
      if (tight && Math.abs(x + 1 - gx - 128) < 8 * k + 3) continue
      ctx.fillStyle = palette[(i + t) % 3 ? 'r' : 'w']
      ctx.fillRect(x, 1, 2, 2)
      ctx.fillStyle = palette[(i - t + 3000) % 3 ? 'r' : 'w']
      ctx.fillRect(x, mh - 3, 2, 2)
    }
  }
  const foot = gy + m.rows
  const deck = h - foot
  if (m.mode !== 'wide' || deck < 30 || drawn) return
  // the stick
  const cy = foot + 8 + Math.floor((deck - 15) / 2)
  const sx = gx + 34
  ctx.fillStyle = palette.k
  ctx.fillRect(sx - 24, foot + 8, 48, deck - 15)
  ctx.fillStyle = palette.w
  ctx.fillRect(sx - 18, cy + 5, 36, 7)
  ctx.fillStyle = palette.k
  ctx.fillRect(sx - 7, cy + 7, 14, 3)
  const [dx, dy] = STICK[dir] || [0, 0]
  ctx.fillStyle = palette.w
  for (let i = 0; i < 14; i++) ctx.fillRect(sx - 2 + Math.round((dx * i) / 14), cy + 8 - i, 4, 1)
  const [bx, by] = [sx - 7 + dx, cy - 13 + dy]
  ctx.fillStyle = palette.r
  BALL.forEach((n, j) => ctx.fillRect(bx + n, by + j, 14 - n * 2, 1))
  ctx.fillStyle = palette.w
  ctx.fillRect(bx + 3, by + 3, 3, 1)
  ctx.fillRect(bx + 2, by + 4, 2, 3)
  // the buttons: the round one goes down with Enter
  ctx.fillStyle = palette.k
  ctx.fillRect(gx + 186, foot + 8, 64, deck - 15)
  for (const [x, c, down] of [[gx + 192, 'c', false], [gx + 222, 'y', pressed]]) {
    ctx.fillStyle = palette.w
    CAP.forEach((n, j) => ctx.fillRect(x + n, cy + 2 + j, 24 - n * 2, 1))
    ctx.fillStyle = palette.k
    CAP.forEach((n, j) => ctx.fillRect(x + n + 2, cy + 1 + j, 20 - n * 2, 1))
    ctx.fillStyle = palette[c]
    const up = down ? 0 : 4
    for (let k = 0; k <= up; k++) CAP.slice(1, -1).forEach((n, j) => ctx.fillRect(x + n + 3, cy + 1 + j - k, 18 - n * 2, 1))
    if (!up) continue
    ctx.fillStyle = palette.k
    CAP.slice(5, -1).forEach((n, j) => ctx.fillRect(x + n + 3, cy + 3 + j, 18 - n * 2, 1))
  }
}
