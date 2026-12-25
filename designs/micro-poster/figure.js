// The figure: the person's initials, or one of twelve simple shapes drawn here. It is painted once on a small
// off-screen canvas, its edge is traced into a vector path, and only that path is used: it is the window through
// which the heavy copy of the text shows. No picture of it ever reaches the page.
//
// Every shape is drawn in a square of 100 by 100. `cut` takes ink away again.

const poly = (c, ...p) => {
  c.beginPath()
  for (let i = 0; i < p.length; i += 2) c.lineTo(p[i], p[i + 1])
  c.closePath()
  c.fill()
}
const path = (c, d) => c.fill(new Path2D(d))
const line = (c, d, w) => {
  c.lineWidth = w
  c.stroke(new Path2D(d))
}
const disc = (c, x, y, r) => {
  c.beginPath()
  c.arc(x, y, r, 0, 7)
  c.fill()
}
const cut = (c, draw) => {
  c.save()
  c.globalCompositeOperation = 'destination-out'
  draw()
  c.restore()
}

const SHAPES = {
  lighthouse(c) {
    path(c, 'M2 98C10 88 22 86 32 87L68 87C80 86 92 90 98 98Z')
    poly(c, 38, 90, 62, 90, 57, 33, 43, 33)
    c.fillRect(39, 28, 22, 4)
    c.fillRect(44, 14, 12, 15)
    path(c, 'M42 14C43 7 48 5 50 1C52 5 57 7 58 14Z')
    poly(c, 41, 17, 41, 26, 2, 36, 2, 6)
    poly(c, 59, 17, 59, 26, 98, 36, 98, 6)
    cut(c, () => {
      poly(c, 36, 48, 64, 40, 64, 49, 36, 57)
      poly(c, 34, 69, 66, 61, 66, 71, 34, 79)
      c.fillRect(47.5, 17, 5, 9)
    })
  },
  bird(c) {
    path(c, 'M3 34C10 24 22 20 31 26C40 32 47 41 60 43C74 45 86 42 98 33C94 47 85 56 73 62C62 74 44 79 29 68C18 60 17 48 17 38C12 36 7 35 3 34Z')
    path(c, 'M38 40C46 20 62 7 84 3C84 24 76 41 60 52Z')
    line(c, 'M44 70L41 90M52 71L52 90M33 91L48 91M45 91L60 91', 2.6)
    cut(c, () => {
      disc(c, 24, 32, 2.1)
      line(c, 'M34 41C44 56 58 58 72 49', 2)
    })
  },
  bicycle(c) {
    c.lineWidth = 5
    for (const x of [22, 78]) {
      c.beginPath()
      c.arc(x, 66, 19, 0, 7)
      c.stroke()
      disc(c, x, 66, 3.4)
    }
    line(c, 'M22 66L37 38L66 38L48 67Z M48 67L35 32 M78 66L64 28', 4.6)
    line(c, 'M64 28L76 25C81 24 82 31 77 32', 4)
    line(c, 'M27 31L42 31', 6)
    disc(c, 48, 67, 6)
    line(c, 'M48 67L54 80M50 81L59 81', 3.4)
  },
  boat(c) {
    poly(c, 47, 2, 51, 2, 51, 72, 47, 72)
    path(c, 'M54 6C74 24 84 44 88 64L54 64Z')
    path(c, 'M44 16C32 30 20 46 12 64L44 64Z')
    path(c, 'M4 71L96 71C92 84 84 91 74 92L26 92C15 91 8 83 4 71Z')
    cut(c, () => c.fillRect(0, 77, 100, 2.4))
    line(c, 'M2 97Q14 93 26 97T50 97T74 97T98 97', 2.4)
  },
  tree(c) {
    for (const [x, y, r] of [[50, 24, 22], [28, 38, 20], [72, 38, 20], [18, 54, 15], [82, 54, 15], [40, 54, 18], [60, 54, 18]]) disc(c, x, y, r)
    path(c, 'M44 60L56 60C55 78 58 90 68 97L32 97C42 90 45 78 44 60Z')
    cut(c, () => {
      line(c, 'M50 74L50 44M50 62L37 48M50 56L64 42', 3)
    })
  },
  kettle(c) {
    path(c, 'M22 46C26 36 36 32 50 32C64 32 74 36 78 46C84 62 84 78 76 92L24 92C16 78 16 62 22 46Z')
    path(c, 'M78 56C86 52 87 42 96 38L99 43C95 58 92 72 80 78Z')
    c.fillRect(38, 27, 24, 5)
    disc(c, 50, 23, 4)
    line(c, 'M25 42C16 10 40 4 50 4C60 4 84 10 75 42', 5)
    cut(c, () => {
      c.fillRect(10, 82, 72, 2.4)
      line(c, 'M29 72C25 60 28 50 33 45', 3)
    })
  },
  key(c) {
    disc(c, 50, 25, 24)
    c.fillRect(45, 44, 10, 54)
    c.fillRect(54, 74, 20, 8)
    c.fillRect(54, 88, 15, 8)
    c.fillRect(40, 50, 20, 5)
    cut(c, () => {
      disc(c, 50, 21, 11)
      c.fillRect(65, 80, 4, 3)
    })
  },
  fish(c) {
    path(c, 'M2 52C16 30 40 24 58 34C66 39 72 44 78 48C84 40 90 32 98 28C93 44 93 60 98 76C90 72 84 64 78 57C72 61 66 66 58 71C40 81 16 74 2 52Z')
    path(c, 'M36 30C44 16 56 14 66 18C62 26 60 32 60 38Z')
    path(c, 'M38 72C42 82 50 87 58 86C56 80 56 74 56 70Z')
    cut(c, () => {
      disc(c, 17, 48, 3)
      line(c, 'M29 34C36 46 36 60 29 71', 2.6)
      line(c, 'M44 43C49 50 49 56 44 63M55 43C60 50 60 56 55 63', 2.2)
    })
  },
  house(c) {
    poly(c, 50, 6, 98, 46, 91, 54, 50, 20, 9, 54, 2, 46)
    poly(c, 50, 24, 86, 54, 86, 96, 14, 96, 14, 54)
    c.fillRect(70, 8, 11, 22)
    cut(c, () => {
      c.fillRect(42, 66, 16, 30)
      c.fillRect(22, 60, 13, 14)
      c.fillRect(65, 60, 13, 14)
      disc(c, 50, 44, 6)
    })
    c.fillRect(27.5, 58, 2, 18)
    c.fillRect(70.5, 58, 2, 18)
    disc(c, 54, 82, 1.4)
  },
  lamp(c) {
    poly(c, 34, 4, 66, 4, 86, 46, 14, 46)
    c.fillRect(47.5, 44, 5, 44)
    path(c, 'M26 96C27 88 38 86 50 86C62 86 73 88 74 96Z')
    line(c, 'M66 46L66 60', 1.8)
    disc(c, 66, 62, 2.6)
    cut(c, () => c.fillRect(8, 39, 84, 2))
  },
  bell(c) {
    path(c, 'M50 10C68 10 74 24 75 44C76 62 80 72 90 80L10 80C20 72 24 62 25 44C26 24 32 10 50 10Z')
    disc(c, 50, 9, 6)
    disc(c, 50, 87, 9)
    cut(c, () => {
      c.fillRect(6, 71, 88, 2.4)
      disc(c, 50, 9, 2.4)
      line(c, 'M35 60C34 42 36 28 43 21', 3)
    })
  },
  leaf(c) {
    path(c, 'M50 2C78 18 88 42 80 62C74 76 62 82 50 84C38 82 26 76 20 62C12 42 22 18 50 2Z')
    c.fillRect(48.4, 80, 3.2, 18)
    cut(c, () => {
      line(c, 'M50 14L50 84', 2.4)
      line(c, 'M50 34L66 24M50 34L34 24M50 50L74 37M50 50L26 37M50 66L74 54M50 66L26 54', 2)
    })
  },
}

export const FIGURES = Object.keys(SHAPES)

// Letters set side by side, or one above the other on a tall sheet, stretched a little to fill the space.
function drawLetters(c, letters, W, H, family) {
  const size = 400
  c.font = `900 ${size}px ${family}`
  c.textBaseline = 'alphabetic'
  const box = letters.map((t) => {
    const m = c.measureText(t)
    return { t, l: m.actualBoundingBoxLeft, a: m.actualBoundingBoxAscent, w: m.actualBoundingBoxLeft + m.actualBoundingBoxRight, h: m.actualBoundingBoxAscent + m.actualBoundingBoxDescent }
  })
  const gap = size * 0.045
  const plan = (across) => {
    const sum = (k) => box.reduce((n, b) => n + b[k], 0) + gap * (box.length - 1)
    const w = across ? sum('w') : Math.max(...box.map((b) => b.w))
    const h = across ? Math.max(...box.map((b) => b.h)) : sum('h')
    let sx = W / w
    let sy = H / h
    sx = Math.min(sx, sy * 1.3)
    sy = Math.min(sy, sx * 1.7) // condensed letters may be drawn taller, hardly wider
    return { across, w, h, sx, sy, area: w * h * sx * sy }
  }
  const p = [plan(true), plan(false)].sort((a, b) => b.area - a.area)[0]
  c.translate((W - p.w * p.sx) / 2, (H - p.h * p.sy) / 4)
  c.scale(p.sx, p.sy)
  let at = 0
  for (const b of box) {
    if (p.across) {
      c.fillText(b.t, at + b.l, b.a + (p.h - b.h) / 2)
      at += b.w + gap
    } else {
      c.fillText(b.t, (p.w - b.w) / 2 + b.l, at + b.a)
      at += b.h + gap
    }
  }
}

// Which way round the edge goes through a cell of four pixels: pairs of cell sides, inked side always on the same hand.
const T = 0, R = 1, B = 2, L = 3
const CELL = [[], [L, B], [B, R], [L, R], [R, T], [R, T, L, B], [B, T], [L, T], [T, L], [T, B], [T, L, B, R], [T, R], [R, L], [R, B], [B, L], []]

function trace(alpha, w, h) {
  const v = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? 0 : alpha[y * w + x])
  const next = new Map()
  const W = w + 2
  const id = (x, y, side) => (side === T ? 2 * (y * W + x) : side === B ? 2 * ((y + 1) * W + x) : side === L ? 2 * (y * W + x) + 1 : 2 * (y * W + x + 1) + 1)
  for (let y = -1; y < h; y++)
    for (let x = -1; x < w; x++) {
      const k = (v(x, y) > 127 ? 8 : 0) | (v(x + 1, y) > 127 ? 4 : 0) | (v(x + 1, y + 1) > 127 ? 2 : 0) | (v(x, y + 1) > 127 ? 1 : 0)
      const c = CELL[k]
      for (let i = 0; i < c.length; i += 2) next.set(id(x + 1, y + 1, c[i]), id(x + 1, y + 1, c[i + 1]))
    }
  const point = (e) => {
    const n = e >> 1
    const x = (n % W) - 1
    const y = Math.floor(n / W) - 1
    const a = v(x, y)
    const b = e & 1 ? v(x, y + 1) : v(x + 1, y)
    const t = (127.5 - a) / (b - a)
    return e & 1 ? [x + 0.5, y + t + 0.5] : [x + t + 0.5, y + 0.5]
  }
  const loops = []
  while (next.size) {
    const first = next.keys().next().value
    const loop = []
    let e = first
    while (next.has(e)) {
      loop.push(point(e))
      const to = next.get(e)
      next.delete(e)
      e = to
    }
    if (loop.length > 8) loops.push(thin(loop))
  }
  return loops
}

// drops the points that lie on a straight line between their neighbours (Ramer, Douglas and Peucker)
function thin(p, near = 0.22) {
  const keep = new Uint8Array(p.length)
  const mid = p.length >> 1
  keep[0] = keep[mid] = keep[p.length - 1] = 1
  const todo = [[0, mid], [mid, p.length - 1]]
  while (todo.length) {
    const [a, b] = todo.pop()
    const [ax, ay] = p[a]
    const dx = p[b][0] - ax
    const dy = p[b][1] - ay
    const len = Math.hypot(dx, dy) || 1
    let far = near
    let at = 0
    for (let i = a + 1; i < b; i++) {
      const d = Math.abs((p[i][0] - ax) * dy - (p[i][1] - ay) * dx) / len
      if (d > far) [far, at] = [d, i]
    }
    if (at) {
      keep[at] = 1
      todo.push([a, at], [at, b])
    }
  }
  return p.filter((_, i) => keep[i])
}

// Returns { d, ink(u, v) }: the outline in fractions of the area, and a test for whether a place in it is inked.
// `strip` is the part of the height, from the top, that is left as ground.
export function makeFigure(kind, letters, aspect, strip, family) {
  const big = 1000
  const w = Math.round(aspect >= 1 ? big : big * aspect)
  const h = Math.round(aspect >= 1 ? big / aspect : big)
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const c = canvas.getContext('2d', { willReadFrequently: true })
  c.lineCap = 'round'
  c.lineJoin = 'round'
  const pad = Math.min(w, h) * 0.022
  const top = strip ? strip * h : pad
  const W = w - 2 * pad
  const H = h - top - pad
  c.translate(pad, top)
  if (SHAPES[kind]) {
    const k = Math.min(W, H) / 100
    c.translate((W - 100 * k) / 2, 0)
    c.scale(k, k)
    SHAPES[kind](c)
  } else drawLetters(c, letters, W, H, family)
  const px = c.getImageData(0, 0, w, h).data
  const alpha = new Uint8Array(w * h)
  for (let i = 0; i < alpha.length; i++) alpha[i] = px[i * 4 + 3]
  const d = trace(alpha, w, h)
    .map((loop) => 'M' + loop.map(([x, y]) => `${(x / w).toFixed(5)} ${(y / h).toFixed(5)}`).join('L') + 'Z')
    .join('')
  const ink = (u, v) => alpha[Math.min(h - 1, Math.max(0, Math.floor(v * h))) * w + Math.min(w - 1, Math.max(0, Math.floor(u * w)))] > 127
  return { d, ink }
}
