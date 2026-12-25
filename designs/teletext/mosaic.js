// Block pictures. A cell of the grid holds two blocks across and three down, and no more
// than two colours, as in the old decoders. Every picture is generated: from a seed (the
// words of the page it heads) and, where it says so, from counts and dates in the résumé.

export const BLACK = 0
export const RED = 1
export const GREEN = 2
export const YELLOW = 3
export const BLUE = 4
export const MAGENTA = 5
export const CYAN = 6
export const WHITE = 7
export const COLOURS = ['#000000', '#ff0000', '#00ff00', '#ffff00', '#0000ff', '#ff00ff', '#00ffff', '#ffffff']

export const W = 80

export function hash(text) {
  let h = 2166136261
  for (const c of String(text)) h = Math.imul(h ^ c.codePointAt(0), 16777619)
  return h >>> 0
}
function random(seed) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

// `clear` is how many blocks from the left the title takes up; the picture keeps under it
function board(h, ground, clear, under, seed) {
  const px = new Uint8Array(W * h).fill(ground)
  const r = random(seed)
  const g = {
    h,
    ground,
    r,
    int: (a, b) => a + Math.floor(r() * (b - a + 1)),
    pick: (list) => list[Math.floor(r() * list.length)],
    // the highest block a drawing may reach at x
    lid: (x) => (x < clear ? under : 1),
    get: (x, y) => px[y * W + x],
    set(x, y, c) {
      x = Math.round(x)
      y = Math.round(y)
      if (x >= 0 && x < W && y >= g.lid(x) && y < h) px[y * W + x] = c
    },
    rect(x, y, w, k, c) {
      for (let j = y; j < y + k; j++) for (let i = x; i < x + w; i++) g.set(i, j, c)
    },
    // blocks are a little wider than high on most screens; `wide` evens that out
    disc(x, y, k, c, wide = 1) {
      for (let j = -k; j <= k; j++) for (let i = -k - 1; i <= k + 1; i++) if ((i * wide) ** 2 + j * j <= k * k + 1) g.set(x + i, y + j, c)
    },
    line(x0, y0, x1, y1, c) {
      const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1)
      for (let i = 0; i <= n; i++) g.set(x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n, c)
    },
    px,
  }
  return g
}

// how tall something of `share` (0 to 1) may be over the stretch x to x + w, on a floor
const tall = (g, x, w, floor, share) => {
  let lid = 0
  for (let i = x; i < x + w; i++) lid = Math.max(lid, g.lid(Math.min(i, W - 1)))
  return Math.max(1, Math.round((floor - lid) * share))
}

const stars = (g, n, floor, c = WHITE, where = () => true) => {
  for (let i = 0; i < n; i++) {
    const x = g.int(1, W - 2)
    const y = g.int(1, Math.max(1, floor))
    if (where(x) && g.get(x, y) === g.ground) g.set(x, y, c)
  }
}

function tower(g, x, w, floor, k, c, lit) {
  const top = floor - k
  g.rect(x, top, w, k, c)
  for (let j = top + 1; j < floor - 1; j += 3)
    for (let i = x + 1; i < x + w - 1; i += 2) if (g.r() < 0.72) g.set(i, j, lit)
}

const water = (g, from, c = CYAN) => {
  for (let y = from; y < g.h; y++) for (let x = (y * 5) % 7; x < W; x += g.int(3, 8)) g.rect(x, y, g.int(2, 4), 1, c)
}

// The line things stand on. Where one already fills a cell, the line takes its colour,
// so that the cell keeps to two.
const ground = (g, y, c) => {
  for (let x = 0; x < W; x += 2) {
    let own = null
    for (let j = y - (y % 3); j < y; j++) for (const i of [x, x + 1]) if (g.get(i, j) !== g.ground && g.get(i, j) !== BLACK) own = g.get(i, j)
    g.rect(x, y, 2, 1, own ?? c)
  }
}

const cloud = (g, x, y) => {
  g.rect(x + 2, y, 4, 1, WHITE)
  g.rect(x, y + 1, 9, 1, WHITE)
}

const SCENES = {
  // A town at night and the mast that carries the pages. The opening picture.
  mast(g, { towers = 6 }) {
    const h = g.h
    const floor = h - 3
    const at = 26
    stars(g, 16, floor - 4, WHITE, (x) => Math.abs(x - at) > 19)
    if (h > 11) {
      g.disc(69, 5, 3, YELLOW, 0.9)
      g.disc(71, 4, 2, g.ground, 0.9)
    }
    const n = Math.max(5, Math.min(11, towers))
    const step = Math.floor(W / n)
    for (let i = 0; i < n; i++) {
      const w = Math.max(5, step - g.int(0, 2)) | 1
      const x = i * step + g.int(0, 1)
      const near = Math.abs(x + w / 2 - at) < 13 // low beside the mast, and under the moon
      tower(g, x, w, floor, Math.round(floor * (near ? 0.18 + g.r() * 0.1 : Math.min(x + w > 63 && x < 75 ? 0.44 : 1, 0.28 + g.r() * 0.36))), g.pick([CYAN, WHITE, GREEN, CYAN]), g.pick([BLACK, YELLOW, BLACK]))
    }
    // the mast
    const top = Math.max(2, Math.round(h * 0.16))
    for (let y = top; y < floor; y++) {
      const wide = Math.round(((y - top) / (floor - top)) * 4)
      const c = Math.floor((y - top) / 3) % 2 ? WHITE : RED
      g.rect(at - wide - 1, y, wide * 2 + 3, 1, g.ground)
      g.set(at - wide, y, c)
      g.set(at + wide, y, c)
      if ((y - top) % 3 === 2) g.rect(at - wide, y, wide * 2 + 1, 1, c)
    }
    g.rect(at, top - 1, 1, 2, WHITE)
    // what it sends
    for (const k of [6, 11, 16]) {
      for (let a = -0.62; a <= 0.62; a += 0.04) {
        for (const s of [-1, 1]) {
          const x = Math.round(at + s * k * Math.cos(a))
          const y = Math.round(top + k * 0.62 * Math.sin(a))
          if (y < h && g.get(x, y) === g.ground) g.set(x, y, k === 11 ? WHITE : CYAN)
        }
      }
    }
    g.rect(0, floor, W, 1, CYAN)
    water(g, floor + 1)
  },

  // One building for each job (or course), as tall as it lasted long.
  town(g, { shares = [0.5, 0.8, 0.6] }) {
    const floor = g.h - 1
    stars(g, 9, floor - 3)
    const list = shares.slice(0, 13)
    const step = Math.floor(W / list.length)
    const w = Math.min(15, Math.max(5, step - 2)) | 1
    list.forEach((share, i) => {
      const x = i * step + Math.floor((step - w) / 2)
      const c = [CYAN, WHITE, GREEN, YELLOW][i % 4]
      const k = tall(g, x, w, floor, 0.35 + 0.65 * share)
      tower(g, x, w, floor, k, c, BLACK)
      if (k > 6 && i % 2) g.rect(x + (w >> 1), floor - k - 2, 1, 2, WHITE)
    })
    ground(g, floor, GREEN)
  },

  city(g) {
    const floor = g.h - 1
    stars(g, 8, floor - 3)
    let x = 0
    while (x < W) {
      const w = g.int(3, 6) * 2 - 1
      tower(g, x, w, floor, tall(g, x, w, floor, 0.4 + g.r() * 0.6), g.pick([CYAN, WHITE, GREEN]), g.pick([BLACK, YELLOW]))
      x += w + 1
    }
    ground(g, floor, YELLOW)
  },

  works(g) {
    const floor = g.h - 1
    const from = g.int(34, 40)
    for (let x = 0; x < W; x += 10) {
      const k = tall(g, x, 10, floor, x < from ? 0.55 : 0.42)
      const roof = Math.min(4, Math.floor(k / 2))
      for (let i = 0; i < 10; i++) g.rect(x + i, floor - k + Math.floor((i * roof) / 10), 1, 1, WHITE)
      for (let i = 0; i < 10; i++) g.rect(x + i, floor - k + Math.floor((i * roof) / 10) + 1, 1, floor, RED)
      if (k > 5) for (const i of [2, 6]) g.rect(x + i, floor - k + roof + 2, 2, Math.max(1, k - roof - 4), YELLOW)
    }
    for (const x of [from + 12, from + 22, from + 32]) {
      const top = floor - tall(g, x, 3, floor, 0.72 + g.r() * 0.12)
      g.rect(x, top, 3, floor - top, CYAN)
      g.rect(x, top + 1, 3, 1, WHITE)
      for (let i = 0; i < 4; i++) g.rect(x + 1 + i * 2, top - 1 - i, 3, 1, WHITE)
    }
    ground(g, floor, GREEN)
  },

  terrace(g) {
    const floor = g.h - 1
    if (g.h > 11) cloud(g, 62, 3)
    for (let x = 0, i = 0; x < W; x += 12, i++) {
      const k = tall(g, x, 12, floor, 0.62 + (i % 2) * 0.14)
      const roof = Math.min(5, k >> 1)
      const wall = [WHITE, YELLOW, CYAN][(i + g.int(0, 1)) % 3]
      for (let j = 0; j < roof; j++) g.rect(x + roof - j - 1, floor - k + j, 12 - (roof - j - 1) * 2, 1, RED)
      g.rect(x + 1, floor - k + roof, 10, k - roof, wall)
      for (let y = floor - k + roof + 1; y < floor - 3; y += 4) for (const wx of [3, 7]) g.rect(x + wx, y, 2, 2, BLACK)
      if (k > 5) g.rect(x + (i % 2 ? 3 : 7), floor - 3, 2, 3, BLACK)
    }
    ground(g, floor, GREEN)
  },

  bridge(g) {
    const h = g.h
    const deck = Math.floor((h - Math.max(3, Math.round(h * 0.22))) / 3) * 3 - 1 // the last blocks of a cell
    const [a, b] = [40, 68]
    const tops = [a, b].map((x) => deck - tall(g, x, 2, deck, 0.92))
    const sag = deck - 2
    const cable = (x0, y0, x1, y1, dip) => {
      for (let x = x0; x <= x1; x++) {
        const t = (x - x0) / (x1 - x0)
        const y = Math.round(y0 + (y1 - y0) * t + dip * 4 * t * (1 - t))
        g.set(x, y, YELLOW)
        if (x % 4 === 0) for (let j = y + 1; j < deck; j++) g.set(x, j, YELLOW)
      }
    }
    cable(a - 30, deck - 1, a, tops[0], Math.max(0, (sag - tops[0]) * 0.22))
    cable(a, tops[0], b, tops[1], Math.max(0, sag - Math.max(...tops)))
    cable(b, tops[1], b + 30, deck - 1, Math.max(0, (sag - tops[1]) * 0.22))
    ;[a, b].forEach((x, i) => g.rect(x, tops[i] - 1, 2, h - tops[i], WHITE))
    g.rect(0, deck, W, 1, RED)
    water(g, deck + 1)
    if (h > 14) for (let i = 0; i < 4; i++) g.rect(48 + i * 7, 3 + (i % 2), 2, 1, WHITE)
  },

  crane(g) {
    const floor = g.h - 1
    const x = 52
    const top = floor - tall(g, x, 3, floor, 0.9)
    for (let i = 0; i < 4; i++) {
      const bx = 2 + i * 11
      const k = tall(g, bx, 9, floor, 0.35 + g.r() * 0.5)
      for (let y = floor - k; y < floor; y += 3) g.rect(bx, y, 9, 1, WHITE)
      for (const p of [0, 4, 8]) g.rect(bx + p, floor - k, 1, k, WHITE)
      if (k > 4) g.rect(bx + 1, floor - 2, 3, 2, CYAN)
    }
    for (let y = top; y < floor; y++) {
      g.set(x, y, YELLOW)
      g.set(x + 2, y, YELLOW)
      if (y % 2) g.set(x + 1, y, YELLOW)
    }
    g.rect(38, top, 40, 1, YELLOW)
    if (g.h > 11) for (let i = 40; i < 78; i += 2) g.set(i, top + 1, YELLOW)
    g.rect(38, top, 5, 3, RED)
    const hook = g.int(66, 74)
    const drop = Math.round((floor - top) * 0.45)
    g.rect(hook, top + 1, 1, drop, WHITE)
    g.rect(hook - 3, top + 1 + drop, 7, 3, CYAN)
    tower(g, 62, 15, floor, Math.max(1, Math.round((floor - top) * 0.28)), GREEN, BLACK)
    ground(g, floor, RED)
  },

  hills(g) {
    const h = g.h
    const k = Math.min(6, Math.max(2, Math.round(h * 0.24)))
    const sun = g.int(58, 66)
    g.disc(sun, k + 2, k, YELLOW, 0.9)
    const roll = (base, high, wave, shift, c) => {
      for (let x = 0; x < W; x++) {
        const y = Math.round(base - high * (0.5 + 0.5 * Math.sin((x + shift) / wave)))
        g.rect(x, Math.max(y, g.lid(x)), 1, h, c)
      }
    }
    roll(h * 0.86, h * 0.4, 11, g.int(0, 40), CYAN)
    roll(h * 0.95, h * 0.28, 8, g.int(0, 40), GREEN)
    roll(h + 0.5, h * 0.16, 14, g.int(0, 40), YELLOW)
    if (h > 11) for (const [x, y] of [[42, 4], [47, 6], [38, 7]]) for (const [i, j] of [[0, 0], [1, 1], [2, 1], [3, 0]]) g.set(x + i, y + j, WHITE)
  },

  sea(g) {
    const h = g.h
    const x = g.int(28, 32) * 2
    const line = Math.floor((h * 0.6) / 3) * 3
    // a boat
    const k = Math.max(3, line - 2)
    for (let j = 0; j < k; j++) {
      g.rect(x + 1, line - k + j, Math.ceil(((j + 1) / k) * k * 0.75) + 1, 1, WHITE)
      if (j > 1) g.rect(x - 1 - Math.floor(j * 0.45), line - k + j, Math.floor(j * 0.45) + 1, 1, YELLOW)
    }
    g.rect(x - 8, line, 22, 1, BLACK)
    g.rect(x - 6, line + 1, 18, 1, BLACK)
    g.rect(x - 4, line + 2, 14, 1, BLACK)
    const colours = [CYAN, WHITE, BLUE, CYAN]
    for (let i = 0, y = line + 3; y < h + 3; i++, y += 3) {
      const shift = g.int(0, 20)
      for (let c = 0; c < W; c++) g.rect(c, Math.max(line + 3, Math.round(y + Math.sin((c + shift) / 3.2) * 1.1)), 1, h, colours[i % 4])
    }
  },

  trees(g) {
    const floor = g.h - 1
    let x = g.int(1, 3)
    let i = 0
    while (x < W - 5) {
      const w = g.pick([7, 9, 11])
      const k = tall(g, x, w, floor, 0.55 + g.r() * 0.45)
      const mid = x + (w >> 1)
      const c = g.pick([GREEN, GREEN, YELLOW, CYAN])
      g.rect(mid, floor - k + 1, 1, k, WHITE)
      const crown = Math.max(1, k - Math.max(1, Math.round(k * 0.25)))
      if (i % 3 === 1) for (let j = 0; j < crown; j++) g.rect(mid - Math.floor((j / crown) * (w / 2)), floor - k + j, 2 * Math.floor((j / crown) * (w / 2)) + 1, 1, c)
      else
        for (let j = 0; j < crown; j++) {
          const t = (j + 0.5) / crown
          const half = Math.round((w >> 1) * Math.sqrt(Math.max(0, 1 - (2 * t - 1) ** 2)))
          g.rect(mid - half, floor - k + j, half * 2 + 1, 1, c)
        }
      x += w + g.int(1, 3)
      i++
    }
    ground(g, floor, GREEN)
  },

  // cloth: one patch, turned over and laid again
  quilt(g) {
    const [w, k] = [8, 6]
    const patches = [0, 1].map(() => Array.from({ length: 12 }, () => g.r() < 0.55))
    const pairs = [YELLOW, CYAN, WHITE, BLACK]
    for (let y = 0; y < g.h; y++)
      for (let x = 0; x < W; x++) {
        if (y < g.lid(x)) continue
        const [tx, ty] = [Math.floor(x / w), Math.floor(y / k)]
        const [ix, iy] = [x % w, y % k]
        const mx = ix < w / 2 ? ix : w - 1 - ix
        const my = iy < k / 2 ? iy : k - 1 - iy
        const on = patches[(tx + ty) % 2][my * 4 + mx]
        if (on) g.set(x, y, pairs[(tx + ty * 2) % 4])
      }
  },

  peaks(g) {
    const h = g.h
    g.disc(g.int(48, 52), Math.min(5, h >> 2) + 1, Math.min(3, Math.max(1, h >> 3)), YELLOW, 0.9)
    const list = [[66, 1, 1.05], [38, 0.72, 1.3], [16, 0.8, 1.4], [54, 0.55, 1], [80, 0.7, 1.2], [2, 0.6, 1.2]]
    list.forEach(([x, share, slope], i) => {
      const k = tall(g, Math.max(0, x - 2), 4, h, share)
      const c = [CYAN, GREEN, CYAN, GREEN, GREEN, GREEN][i]
      for (let j = 0; j < k; j++) {
        const half = Math.round(j * slope)
        const y = h - k + j
        for (let i = -half; i <= half; i++) {
          // snow with a ragged edge, and one side in shadow
          const snow = j < k * 0.2 + [0, 1, 3, 2][(Math.abs(i) >> 1) % 4]
          g.set(x + i, y, snow ? WHITE : i > 0 ? BLACK : c)
        }
      }
    })
  },

  arches(g) {
    const h = g.h
    const top = Math.max(8, Math.round(h * 0.42))
    const deck = Math.min(top, h - 2)
    g.rect(0, deck, W, 2, WHITE)
    g.rect(0, deck + 2, W, h, YELLOW)
    for (let x = -4; x < W; x += 12)
      for (let y = deck + 3; y < h; y++) {
        const j = y - deck - 3
        const half = j === 0 ? 2 : j === 1 ? 3 : 4
        g.rect(x + 5 - half, y, half * 2, 1, BLACK)
      }
    // whatever is crossing it
    const x = g.int(34, 40)
    if (deck > 4) {
      for (let i = 0; i < 3; i++) {
        g.rect(x + i * 12, deck - 4, 11, 3, i ? CYAN : RED)
        g.rect(x + i * 12 + 1, deck - 3, 9, 1, BLACK)
        g.rect(x + i * 12 + 1, deck - 1, 2, 1, WHITE)
        g.rect(x + i * 12 + 8, deck - 1, 2, 1, WHITE)
      }
    }
    if (h > 14) cloud(g, 56, 2)
  },

  books(g) {
    const floor = g.h - 1
    let x = 1
    while (x < W - 3) {
      const w = g.pick([3, 3, 4, 5, 5])
      const k = tall(g, x, w, floor, 0.62 + g.r() * 0.38)
      const c = g.pick([CYAN, YELLOW, WHITE, GREEN, RED])
      if (g.r() < 0.1 && x > 6 && x < W - 12) {
        // one that leans on the last
        for (let j = 0; j < k; j++) g.rect(x + Math.round((k - j) * 0.3), floor - k + j, 3, 1, c)
        x += 4 + Math.round(k * 0.3)
        continue
      }
      g.rect(x, floor - k, w, k, c)
      const band = c === WHITE || c === YELLOW ? RED : BLACK
      if (k > 4) g.rect(x, floor - k + 2, w, 1, band)
      if (k > 9) g.rect(x, floor - 3, w, 1, band)
      if (k > 13) g.rect(x + (w >> 1), floor - k + 5, 1, Math.round(k * 0.35), band)
      x += w + (g.r() < 0.2 ? 1 : 0)
    }
    ground(g, floor, YELLOW)
  },

  // One column of lamps for each skill, in the colour of its group.
  meters(g, { groups = [4, 3, 3] }) {
    const list = groups.flatMap((n, i) => Array.from({ length: Math.max(1, n) }, () => i)).slice(0, 26)
    const floor = g.h - 1
    const step = Math.max(3, Math.floor(W / list.length))
    const w = Math.max(2, Math.min(6, step - 1))
    const left = Math.floor((W - step * list.length + (step - w)) / 2)
    list.forEach((group, i) => {
      const x = left + i * step
      const k = tall(g, x, w, floor, 0.45 + g.r() * 0.55)
      for (let j = 0; j < k; j += 2) g.rect(x, floor - 1 - j, w, 1, j > k * 0.8 ? WHITE : [CYAN, YELLOW, GREEN, RED][group % 4])
    })
    ground(g, floor, WHITE)
  },

  // Letters on their way.
  letters(g) {
    const h = g.h
    const k = Math.min(12, Math.max(6, Math.round((h * 0.42) / 3) * 3))
    const w = k * 2
    // whole cells, so the paper and the flap are the only two colours in them
    const one = (x0, y0) => {
      const x = x0 - (x0 % 2)
      const y = y0 - (y0 % 3)
      g.rect(x, y, w, k, WHITE)
      for (let i = 0; i < w >> 1; i++) {
        const j = Math.floor((i / (w >> 1)) * k * 0.6)
        g.set(x + i, y + j, RED)
        g.set(x + w - 1 - i, y + j, RED)
      }
      for (let j = 1; j < k; j += 2) {
        const long = g.int(4, 9)
        g.rect(x - long - 2, y + j, long, 1, CYAN)
      }
    }
    one(W - w - 4, h > 12 ? 3 : 0)
    if (h > 12) {
      one(W - w * 2 - 18, h - k - 3)
      if (W - w * 3 - 18 > 26) one(14, h - k - 3) // where a third has room
    }
  },

  // Nothing came in.
  noise(g) {
    for (let y = 0; y < g.h; y += 3)
      for (let x = 0; x < W; x += 2) {
        if (y < g.lid(x)) continue
        const c = g.pick([WHITE, WHITE, CYAN, YELLOW, GREEN, RED, BLACK])
        for (let j = 0; j < 3; j++) for (let i = 0; i < 2; i++) if (g.r() < 0.5) g.set(x + i, y + j, c)
      }
  },
}

export const JOB_SCENES = ['terrace', 'bridge', 'city', 'works', 'crane']
export const PROJECT_SCENES = ['sea', 'arches', 'trees', 'quilt', 'peaks']

// A cell shows two colours at most. Any others join the one that is there the most.
function twoColours(g) {
  for (let y = 0; y < g.h; y += 3)
    for (let x = 0; x < W; x += 2) {
      const count = new Map()
      const each = (f) => {
        for (let j = y; j < Math.min(y + 3, g.h); j++) for (let i = x; i < x + 2; i++) f(j * W + i)
      }
      each((k) => count.set(g.px[k], (count.get(g.px[k]) || 0) + 1))
      if (count.size < 3) continue
      const keep = [...count].sort((a, b) => b[1] - a[1]).slice(0, 2).map(([c]) => c)
      each((k) => {
        if (!keep.includes(g.px[k])) g.px[k] = keep.find((c) => c !== g.ground) ?? keep[0]
      })
    }
}

// Returns one path per colour, in block units, ready for an SVG 80 blocks wide.
export function draw(scene, { rows, ground = BLUE, clear = 0, under = 7, flip = false, seed = '', ...facts }) {
  const h = rows * 3
  const g = board(h, ground, clear, under, hash(scene + seed))
  ;(SCENES[scene] || SCENES.city)(g, facts)
  if (flip) for (let y = 0; y < h; y++) g.px.subarray(y * W, (y + 1) * W).reverse()
  twoColours(g)
  const paths = new Map()
  for (let y = 0; y < h; y++)
    for (let x = 0; x < W; ) {
      const c = g.px[y * W + x]
      let n = 1
      while (x + n < W && g.px[y * W + x + n] === c) n++
      if (c !== ground) paths.set(c, (paths.get(c) || '') + `M${x} ${y}h${n}v1h-${n}z`)
      x += n
    }
  return { h, ground: COLOURS[ground], paths: [...paths].map(([c, d]) => [COLOURS[c], d]) }
}
