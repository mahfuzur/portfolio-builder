// Draws the landscape. No image is converted here: hills, road, shore and leaves are small formulas that decide,
// cell by cell, which key to press, and the buildings and boats are typed out below. Everything is plain ASCII.
// The same name always gives the same picture. No browser needed, so the build can print it into the page.

export const DIM = 0
export const BASE = 1
export const YELLOW = 2
export const CORAL = 3

export const POSTS = 8 // jobs with a post of their own
export const BOATS = 6 // projects with a boat of their own

/* ---------- chance, but always the same ---------- */

export function seedOf(text) {
  let h = 2166136261
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619)
  return h >>> 0
}
export function rnd(x, y, seed) {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ seed
  h = Math.imul(h ^ (h >>> 13), 1274126177)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296
}
const ease = (t) => t * t * (3 - 2 * t)
const mix = (a, b, t) => a + (b - a) * t
const clamp = (v, a, b) => Math.min(b, Math.max(a, v))
function noise(x, y, seed) {
  const X = Math.floor(x)
  const Y = Math.floor(y)
  const u = ease(x - X)
  return mix(mix(rnd(X, Y, seed), rnd(X + 1, Y, seed), u), mix(rnd(X, Y + 1, seed), rnd(X + 1, Y + 1, seed), u), ease(y - Y))
}
const bump = (x, c, w) => Math.exp(-(((x - c) / w) ** 2))
// a smooth line through points [x, y]
function curve(points) {
  return (x) => {
    if (x <= points[0][0]) return points[0][1]
    for (let i = 1; i < points.length; i++) {
      const [x1, y1] = points[i]
      const [x0, y0] = points[i - 1]
      if (x <= x1) return mix(y0, y1, ease((x - x0) / (x1 - x0)))
    }
    return points[points.length - 1][1]
  }
}

/* ---------- the sheet of cells ---------- */

class Sheet {
  constructor(w, h) {
    this.w = w
    this.h = h
    this.ch = new Array(w * h).fill(' ')
    this.col = new Uint8Array(w * h)
    this.feat = new Int8Array(w * h).fill(-1)
    this.wet = new Uint8Array(w * h) // 1 where the lake is seen, and so may move
  }
  put(x, y, c, col, feat = -1) {
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return
    const i = y * this.w + x
    this.ch[i] = c
    this.col[i] = col
    this.feat[i] = feat
    this.wet[i] = 0
  }
  // ' ' lets what is behind show, '`' is a blank that covers it
  sprite(x, y, rows, col, feat, tint = {}) {
    rows.forEach((row, r) => {
      for (let k = 0; k < row.length; k++) if (row[k] !== ' ') this.put(x + k, y + r, row[k] === '`' ? ' ' : row[k], tint[row[k]] ?? col, feat)
    })
  }
  // A shape given by f(x, y) > 0. Its outline is typed with the key that lies closest to the line.
  region(f, x0, x1, y0, y1, edge, fill) {
    const F = (x, y) => f(x, y + 0.25) > 0
    for (let y = Math.max(0, y0); y < Math.min(this.h, y1); y++)
      for (let x = Math.max(0, x0); x < Math.min(this.w, x1); x++) {
        const a = F(x, y)
        const b = F(x + 1, y)
        const c = F(x, y + 1)
        const d = F(x + 1, y + 1)
        const n = a + b + c + d
        if (!n) continue
        if (n === 4) {
          const got = fill(x, y)
          if (got) this.put(x, y, got[0], got[1], got[2] ?? -1)
          continue
        }
        if (edge === null) continue
        let key
        if (a === c && b === d) key = a ? ')' : '('
        else {
          // where the outline crosses this column, left and right of the cell's middle
          const at = (px) => {
            const top = F(px, y - 1)
            for (let t = -1; t <= 2; t += 0.125) if (F(px, y + t) !== top) return t
            return null
          }
          const l = at(x + 0.02)
          const m = at(x + 0.5)
          const r = at(x + 0.98)
          const drop = l === null || r === null ? 9 : r - l
          if (Math.abs(drop) > 0.42) {
            const up = drop === 9 ? (n === 1 ? d || a : !a || !d) : drop < 0
            key = up ? '/' : '\\'
          } else key = m === null || m < 0 ? "'" : m > 1 ? '.' : m < 0.5 ? '-' : '_'
        }
        this.put(x, y, key, edge)
      }
  }
}

/* ---------- things typed by hand ---------- */

const HOUSE = {
  big: [
    '                 .--.   ',
    '      ___________|::|__ ',
    '     /=/=/=/=/=/=/=/=/=\\',
    '    /=/=/=/=/=/=/=/=/=/`\\',
    '   /=/=/=/=/=/=/=/=/=/```\\',
    "  '-|-----------------|---|'",
    '    |``.-.-.```.---.``|```|',
    "    |``|o|o|```|:::|``|`o`|",
    "    |``'-'-'```|::.|``|```|",
    '    |__________|:::|__|___|',
  ],
  small: [
    '         .-.  ',
    '    _____|:|_ ',
    '   /=/=/=/=/=\\',
    '  /=/=/=/=/=/`\\',
    " '|---------|--'",
    '  |`o`.--.`|`o|',
    '  |___|::|_|__|',
  ],
}
const CHIMNEY = { big: [18, -1], small: [10, -1] }

const TOWER = {
  big: ['   |>   ', '  _|_   ', ' /:::\\  ', "|_|_|_| ", ' |`o:|  ', ' |``:|  ', ' |`o:|  ', ' |``:|  ', ' |`o:|  ', ' |__:|  '],
  small: [' |> ', '/::\\', '|o:|', '|`:|', '|o:|', '|_:|'],
}

const LETTERBOX = {
  big: ['  .------. #', ' /`.----.`\\|', ' |`|====|`||', ' |`````````|', " '---.--.--'", '     |::|', '     |::|', '   ..|::|..'],
  small: ['.---.#', '|===||', '|```||', "'-.-'", '  |', ' .|.'],
}

const BOAT = {
  big: ['     |\\', '    /| \\'.replace(' \\', '`\\'), '   /`|``\\', '  /__|___\\', ' ____|______', ' \\_`_`_`_`_/', '  ~~~~~~~~~'],
  mid: ['    |\\', '   /|`\\', '  /_|__\\', ' ___|_____', ' \\_______/'],
  small: ['   |\\', '  /|`\\', ' /_|__\\', ' \\____/'],
}
const ROWER = {
  big: ['', '', '', '     \\', ' _____\\_____', ' \\_`_`_\\_`_/', '  ~~~~~~\\~~'],
  mid: ['', '', '     \\', ' _____\\___', ' \\_____\\_/'],
  small: ['', '', ' ___\\__', ' \\___\\/'],
}
const BUOY = {
  big: ['', '     .-.', '     |+|', '    /:::\\', '   /:::::\\', '  (_______)'],
  mid: ['    .-.', '    |+|', '   /:::\\', '  (_____)'],
  small: ['  .-.', '  |+|', ' (___)'],
}

// a marker post, from the nearest size to the farthest; # is where the number goes
const POST = [
  ['.---.', '|`#`|', "'-.-'", '  |', '  |', '  |'],
  ['.---.', '|`#`|', "'-.-'", '  |', '  |'],
  ['.-.', '|#|', "'|'", ' |'],
  ['.-.', '|#|', "'|'"],
  ['[#]', ' |'],
]
const SIGN = [
  ['.-----.', '|`#``` >', "'--.--'", '   |', '   |'],
  ['.---.', '|#```>', "'-.-'", '  |'],
]

/* ---------- where everything stands ---------- */

// y counts down from the top of the land; `land` is its height. x is given for a sheet of `cols` cells.
const PLANS = {
  wide: {
    cols: 120,
    land: 27,
    margin: 4,
    far: (x, s) => 6 - 3.4 * bump(x, 40, 11) - 2.6 * bump(x, 80, 9) - 2.8 * bump(x, 101, 13) - 1.5 * bump(x, 0, 9) + 0.9 * noise(x / 7, 3, s),
    mid: (x, s) => 10.6 - 4.6 * bump(x, 84, 13) - 3.6 * bump(x, 119, 14) - 3 * bump(x, 44, 12) + 0.7 * noise(x / 9, 8, s),
    near: (x) => 12.4 - 1.6 * bump(x, 19, 17) + 1.6 * bump(x, 43, 8) - 1.8 * bump(x, 63, 14) + 0.9 * bump(x, 90, 12),
    tower: ['big', 99, -5],
    front: curve([[-20, 20.4], [22, 17], [44, 19.8], [56, 18.6], [74, 24], [86, 30], [98, 29], [114, 22.6], [140, 23.6]]),
    house: ['big', 8, 3],
    tree: { x: 62, y: 5.2, rx: 13, ry: 5.6, foot: 15 },
    road: curve([[66, 30], [76, 24.6], [90, 20.6], [104, 17.6], [122, 15.2]]),
    wide: curve([[66, 2.6], [90, 1.5], [122, 0.8]]),
    from: 66,
    posts: [[76, 0], [83, 1], [90, 2], [95, 2], [100, 3], [104, 3], [108, 4], [112, 4]],
    below: true,
    sign: [117, 1],
    box: ['big', 59, 16],
    lake: { x0: -200, x1: 63, top: (x, s) => 16.4 + 0.5 * noise(x / 6, 2, s) + 9 * bump(x, 66, 7) },
    boats: [['big', 3, 19], ['big', 21, 20], ['big', 39, 19], ['small', 13, 16], ['small', 28, 16], ['small', 42, 16]],
  },
  mid: {
    cols: 76,
    land: 41,
    margin: 3,
    far: (x, s) => 7 - 4 * bump(x, 24, 10) - 4.2 * bump(x, 62, 12) + 0.9 * noise(x / 6, 3, s),
    mid: (x, s) => 13 - 5 * bump(x, 41, 13) - 3 * bump(x, 2, 10) - 3 * bump(x, 76, 10) + 0.7 * noise(x / 8, 8, s),
    near: (x) => 15.5 - 2 * bump(x, 15, 17) - 1.6 * bump(x, 56, 16),
    tower: ['big', 60, -5],
    front: (x) => 37 - 3.4 * bump(x, 56, 15) + 0.6 * bump(x, 34, 8) - 1.4 * bump(x, 14, 13),
    house: ['big', 4, 5],
    tree: { x: 54, y: 9.6, rx: 14, ry: 6.4, foot: 21 },
    road: curve([[-2, 32.5], [14, 29.6], [34, 27.6], [54, 25.2], [78, 21.6]]),
    wide: curve([[0, 2.2], [40, 1.5], [78, 0.8]]),
    from: -200,
    posts: [[13, 0], [21, 0], [29, 1], [37, 1], [44, 2], [51, 2], [57, 3], [63, 3]],
    sign: [71, 0],
    box: ['big', 0, 19],
    lake: { x0: -200, x1: 400, top: (x, s) => curve([[0, 34.6], [20, 32.4], [50, 30], [76, 27.6]])(x) + 0.5 * noise(x / 6, 2, s) },
    boats: [['big', 3, 34], ['big', 29, 34], ['big', 55, 34], ['mid', 21, 32], ['mid', 41, 30], ['mid', 63, 28]],
  },
  tall: {
    cols: 44,
    land: 29,
    margin: 1,
    far: (x, s) => 4.8 - 2.6 * bump(x, 16, 7) - 1.8 * bump(x, 38, 7) + 0.7 * noise(x / 5, 3, s),
    mid: (x, s) => 7 - 2.8 * bump(x, 18, 7) - 2 * bump(x, 44, 8) + 0.5 * noise(x / 6, 8, s),
    near: (x) => 7.8 - 1.2 * bump(x, 9, 10) - 0.6 * bump(x, 34, 9),
    tower: ['small', 37, -1],
    front: (x) => 24.6 - 2 * bump(x, 31, 9) - 0.8 * bump(x, 6, 8),
    house: ['small', 1, 1],
    tree: { x: 26, y: 3.9, rx: 8, ry: 3.8, foot: 10 },
    road: curve([[-2, 21.2], [14, 19.7], [30, 18.4], [40, 17.2]]),
    wide: curve([[0, 1.2], [40, 0.9]]),
    from: -200,
    to: 39,
    bend: { x: 38, y0: 13.4, y1: 17.2 },
    back: curve([[4, 12], [20, 12.9], [40, 13.4]]),
    posts: [[8, 3], [15, 3], [22, 3], [29, 3], [34, 3, 1], [27, 3, 1], [20, 3, 1], [13, 3, 1]],
    sign: [4, 1, 1],
    box: ['small', 0, 13],
    lake: { x0: -200, x1: 400, top: (x, s) => 21.6 + 0.6 * noise(x / 5, 2, s) + 0.5 * bump(x, 6, 8) },
    boats: [['small', 3, 22], ['small', 18, 22], ['small', 33, 22], ['small', 9, 25], ['small', 23, 25], ['small', 36, 25]],
  },
}
export const colsOf = (mode) => PLANS[mode].cols
export const landOf = (mode) => PLANS[mode].land
export const marginOf = (mode) => PLANS[mode].margin

/* ---------- the picture ---------- */

const LEAF = ' .:-=+*%#'
const FLIP = { '/': '\\', '\\': '/', '(': ')', ')': '(', '<': '>', '>': '<', '[': ']', ']': '[' }

// what: { about, jobs, projects, side, skills, education, contact } counts; 0 leaves the feature out
export function compose({ mode, cols, rows, keyRows, what, seed, clear, rtl }) {
  const plan = PLANS[mode]
  const S = new Sheet(cols, rows)
  const top = rows - keyRows - plan.land
  const ox = Math.floor((cols - plan.cols) / 2)
  const floor = rows - keyRows // the key line has the rows below
  const X = (x) => x - ox // from a column of the sheet to the plan
  const Y = (y) => y - top
  const features = []
  const labels = [] // numbers, typed last so that mirroring the picture never turns them round
  const addFeature = (kind, i, x, y, w, h) => {
    features.push({ kind, i, x: x + ox, y: y + top, w, h })
    return features.length - 1
  }

  // `clear` keeps stars away from the words; it is given as seen, so for a mirrored scene it is turned round first
  if (rtl) clear = clear.map((c) => ({ ...c, x: cols - c.x - c.w }))

  // stars
  const skyEnd = top + Math.floor(plan.land * 0.3)
  let star = -1
  for (let y = 0; y < skyEnd; y++)
    for (let x = 0; x < cols; x++) {
      const r = rnd(x, y, seed)
      if (r > 0.019) continue
      if (clear.some((c) => x >= c.x - 2 && x < c.x + c.w + 2 && y >= c.y && y < c.y + c.h)) continue
      const big = r < 0.0065
      S.put(x, y, big ? '*' : r < 0.012 ? '+' : r < 0.0145 ? "'" : '.', big ? BASE : DIM)
    }

  // Strokes along a slope: each line of slashes runs on from row to row, and the side away from the light has more.
  const hatch = (ridge, light, shade, col, salt) => (x, y) => {
    const px = X(x)
    const s = ridge(px + 1.5) - ridge(px - 1.5)
    const right = s > 0.06 + 0.25 * (noise(x / 5, y / 3, seed + salt) - 0.5)
    const depth = Y(y) - ridge(px)
    const gap = right ? shade : light
    const worn = noise(x / 4, y / 2.2, seed + salt + 9)
    if (worn < 0.2 + depth * 0.03) return [worn < 0.1 ? '.' : ' ', DIM]
    const on = right ? (((x - y) % gap) + gap) % gap === 0 : (x + y) % gap === 0
    return [on ? (right ? '\\' : '/') : ' ', col]
  }

  const far = (x) => plan.far(x, seed)
  S.region((x, y) => Y(y) - far(X(x)), 0, cols, 0, floor, DIM, (x, y) => {
    const px = X(x)
    const depth = Y(y) - far(px)
    if (far(px + 1.5) - far(px - 1.5) > 0.3 && (((x - y) % 4) + 4) % 4 === 0 && depth < 3.5) return ['\\', DIM]
    return [rnd(x, y, seed + 5) < 0.12 - depth * 0.02 ? '.' : ' ', DIM]
  })
  if (what.education) {
    const [size, x, y] = plan.tower
    const art = TOWER[size]
    const id = addFeature('education', 0, x - 1, y, art[0].length + 1, art.length)
    S.sprite(x + ox, y + top, art, BASE, id, { o: YELLOW, ':': DIM, '>': CORAL })
  }
  const mid = (x) => plan.mid(x, seed)
  S.region((x, y) => Y(y) - mid(X(x)), 0, cols, 0, floor, DIM, hatch(mid, 4, 2, DIM, 21))
  const near = plan.near
  S.region((x, y) => Y(y) - near(X(x)), 0, cols, 0, floor, BASE, (x, y) => {
    const depth = Y(y) - near(X(x))
    if (depth < 3.2 + 2 * noise(x / 6, 1, seed + 31)) return hatch(near, 6, 3, DIM, 33)(x, y)
    // grass
    const r = rnd(x, y, seed + 40)
    const thick = noise(x / 9, y / 3, seed + 41)
    const close = clamp((y - top) / plan.land, 0, 1)
    if (r > thick * (0.14 + 0.34 * close)) return [' ', DIM]
    if (r < 0.006 * close) return ['*', BASE]
    return [r < 0.02 ? '"' : r < 0.07 ? ',' : r < 0.11 ? "'" : '.', DIM]
  })
  // with no lake, another hill takes its place
  if (!what.projects) S.region((x, y) => Y(y) - plan.front(X(x)), 0, cols, 0, floor, BASE, hatch(plan.front, 5, 3, DIM, 47))

  // the lake
  if (what.projects) {
    const { x0, x1, top: shore } = plan.lake
    S.region((x, y) => (X(x) > x0 && X(x) < x1 ? Y(y) - shore(X(x), seed) : -1), 0, cols, 0, floor, BASE, () => ['~', DIM])
    for (let y = 0; y < rows; y++)
      for (let x = 0; x < cols; x++) {
        const px = X(x)
        const deep = px >= x1 ? -1 : Y(y) - shore(px, seed)
        if (deep > 0.75 && S.ch[y * cols + x] === '~') S.wet[y * cols + x] = 1
      }
  }

  // the road: an empty strip between two typed edges, with a broken line along the middle
  if (what.jobs) {
    const band = (line, x0, x1) => (x, y) => (X(x) < x0 || X(x) > x1 ? -1 : plan.wide(X(x)) - Math.abs(Y(y) - line(X(x))))
    const strips = [band(plan.road, plan.from, plan.to ?? 400)]
    if (plan.back) strips.push(band(plan.back, 3, plan.to))
    if (plan.bend) {
      const { x: bx, y0, y1 } = plan.bend
      const cy = (y0 + y1) / 2
      const ry = (y1 - y0) / 2
      strips.push((x, y) => {
        const px = X(x) - bx
        if (px < 0) return -1
        const d = Math.hypot(px / 2, Y(y) - cy)
        return 0.95 - Math.abs(d - ry)
      })
    }
    const road = (x, y) => Math.max(...strips.map((f) => f(x, y)))
    S.region(road, 0, cols, 0, floor, BASE, (x, y) => {
      const lines = plan.back ? [plan.road, plan.back] : [plan.road]
      const on = X(x) < (plan.to ?? 400) - 1 && lines.some((l) => Math.floor(l(X(x) + 0.5)) === Y(y) && plan.wide(X(x)) > 0.85)
      return [on && ((x % 6) + 6) % 6 < 3 ? '-' : ' ', DIM]
    })
  }

  // the tree: a cloud of leaves, thin at the rim and thick below, with one fruit for each skill
  if (what.skills) {
    const t = plan.tree
    const id = addFeature('skills', 0, t.x - Math.floor(t.rx * 0.9), Math.round(t.y - t.ry), Math.floor(t.rx * 1.8), Math.round(t.foot - t.y + t.ry))
    const lobes = [[0, -0.36, 0.62], [-0.5, 0.06, 0.52], [0.5, 0, 0.54], [0.06, 0.32, 0.6]]
    const leaf = (px, py) => {
      let best = -1
      for (const [lx, ly, lr] of lobes) best = Math.max(best, 1 - Math.hypot((px - t.x) / t.rx - lx, (py - t.y) / t.ry - ly) / lr)
      return best
    }
    const low = Math.round(t.y + t.ry * 0.62)
    for (let y = low; y < t.foot; y++) {
      const spread = y === t.foot - 1 ? 1 : 0
      const wide = t.rx > 10 ? 2 : 1
      const row = '/'.repeat(spread) + '|' + (wide > 1 ? ':|' : '') + '|' + '\\'.repeat(spread)
      S.sprite(Math.round(t.x - row.length / 2) + ox, y + top, [row], BASE, id, { ':': DIM })
    }
    const spots = []
    for (let y = Math.floor(t.y - t.ry); y <= t.y + t.ry; y++)
      for (let x = Math.floor(t.x - t.rx); x <= t.x + t.rx; x++) {
        const v = leaf(x + 0.5, y + 0.5)
        if (v <= 0) continue
        const shade = clamp((y - (t.y - t.ry)) / (2 * t.ry) + (x - t.x) / (4 * t.rx), 0, 1)
        const n = noise(x / 2.4, y / 1.3, seed + 60)
        const tone = Math.min(v * 3.4, 1) * (0.42 + 0.62 * shade) + (n - 0.5) * 0.62
        const k = clamp(Math.round(tone * (LEAF.length - 1)), v > 0.12 ? 1 : 0, LEAF.length - 1)
        S.put(x + ox, y + top, LEAF[k], k < 3 ? DIM : BASE, id)
        if (v > 0.2) spots.push([rnd(x, y, seed + 70), x, y])
      }
    spots.sort((a, b) => a[0] - b[0])
    const fruit = []
    for (const [, x, y] of spots) {
      if (fruit.length >= Math.min(what.skills, 14)) break
      if (fruit.every(([fx, fy]) => Math.hypot(fx - x, 2 * (fy - y)) > 3.4)) fruit.push([x, y])
    }
    for (const [x, y] of fruit) S.put(x + ox, y + top, 'o', CORAL, id)
  }

  let smoke = null
  if (what.about) {
    const [size, x, y] = plan.house
    const art = HOUSE[size]
    const id = addFeature('about', 0, x + 1, y, art[5].length - 1, art.length)
    S.sprite(x + ox, y + top, art, BASE, id, { o: YELLOW, ':': DIM, '=': DIM })
    smoke = { x: x + ox + CHIMNEY[size][0], y: y + top + CHIMNEY[size][1], h: size === 'big' ? 5 : 3 }
  }

  if (what.contact) {
    const [size, x, y] = plan.box
    const art = LETTERBOX[size]
    const id = addFeature('contact', 0, x, y, Math.max(...art.map((r) => r.length)), art.length)
    S.sprite(x + ox, y + top, art, BASE, id, { '#': CORAL, ':': DIM, '=': YELLOW })
  }

  // boats, the far ones first
  if (what.projects) {
    const n = Math.min(what.projects, BOATS)
    const more = what.projects > BOATS
    // with few projects the boats spread out
    const order = plan.boats.slice(0, n).map((b, i) => [b, i])
    order.sort((a, b) => a[0][2] - b[0][2])
    for (const [[size, x, y], i] of order) {
      const last = more && i === BOATS - 1
      const art = (last ? BUOY : what.side === i ? ROWER : BOAT)[size]
      const w = Math.max(...art.map((r) => r.length))
      const id = addFeature(last ? 'fleet' : 'projects', i, x, y, Math.max(w, 6), art.length)
      S.sprite(x + ox, y + top, art, BASE, id, { '+': YELLOW, '~': DIM, ':': DIM })
    }
  }

  if (what.jobs) {
    const more = what.jobs > POSTS
    const n = Math.min(what.jobs, POSTS)
    const stand = (x, line) => {
      const y = line(x)
      return Math.round(plan.below ? y + plan.wide(x) * 0.6 : y - plan.wide(x) * 0.5)
    }
    const all = plan.posts.slice(0, n).map(([x, size, back], i) => ({ x, art: POST[size], back, i }))
    if (more) all.push({ x: plan.sign[0], art: SIGN[plan.sign[1]], back: plan.sign[2], i: POSTS, sign: true })
    all.reverse()
    for (const p of all) {
      const w = Math.max(...p.art.map((r) => r.length))
      const x = p.x - Math.floor(w / 2)
      const y = stand(p.x, p.back ? plan.back : plan.road) - p.art.length + 1
      const id = addFeature(p.sign ? 'signpost' : 'jobs', p.i, x, y, w, p.art.length)
      const text = p.sign ? `+${Math.min(99, what.jobs - POSTS)}` : String(p.i + 1)
      // a clear cell on either side, so that road and grass never run into the plate
      for (let r = 0; r < p.art.length - 1; r++) for (const c of [x - 1, x + w]) S.put(c + ox, y + top + r, ' ', DIM)
      S.sprite(x + ox, y + top, p.art, p.sign ? BASE : DIM, id)
      p.art.forEach((row, r) => {
        const k = row.indexOf('#')
        if (k >= 0) labels.push({ x: x + ox + k, y: y + top + r, text, col: p.sign ? YELLOW : BASE, id })
      })
    }
  }

  if (rtl) {
    const { ch, col, feat, wet } = S
    for (let y = 0; y < rows; y++) {
      const a = y * cols
      const flip = (list, map) => {
        const row = Array.from(list.slice(a, a + cols)).reverse()
        for (let x = 0; x < cols; x++) list[a + x] = map ? map(row[x]) : row[x]
      }
      flip(ch, (c) => FLIP[c] || c)
      flip(col)
      flip(feat)
      flip(wet)
    }
    for (const f of features) f.x = cols - f.x - f.w
    for (const l of labels) l.x = cols - l.x - 1
    if (smoke) smoke.x = cols - 1 - smoke.x
  }
  for (const l of labels) {
    const from = l.text.length > 1 && rtl ? l.x - l.text.length + 1 : l.x
    for (let k = 0; k < l.text.length; k++) S.put(from + k, l.y, l.text[k], l.col, l.id)
  }

  // the one star that changes: a bright one, well inside the sky
  for (let i = cols * 2; i < cols * skyEnd && star < 0; i++) if (S.ch[i] === '*' && S.feat[i] < 0 && S.col[i] === BASE) star = i

  return { w: cols, h: rows, ch: S.ch, col: S.col, feat: S.feat, wet: S.wet, features, smoke, star, seed, top, rtl: Boolean(rtl) }
}

/* ---------- the parts that move ---------- */

const WAVES = 96
// one key of water; `shift` moves the whole lake sideways by whole cells
export function water(x, y, shift, seed) {
  const u = (((x + shift) % WAVES) + WAVES) % WAVES
  const v = noise(u / 3.1, y * 1.7, seed + 80) * (u > WAVES - 6 ? 0.6 : 1)
  if (v > 0.66) return ['~', BASE]
  if (v > 0.4) return ['~', DIM]
  if (v > 0.33) return ['-', DIM]
  return [' ', DIM]
}

// puffs of smoke above the chimney, climbing a row at a time
export function puffs(smoke, step) {
  const out = []
  for (let k = 0; k < smoke.h; k++) {
    const phase = (((step - k) % 4) + 4) % 4
    if (phase === 3) continue
    const drift = Math.round(k * 0.8 + (phase === 1 ? 0.4 : 0))
    out.push([smoke.x + drift, smoke.y - k, k < 1 ? "'" : k < 3 ? 'o' : k < 4 ? 'O' : '.'])
    if (k > 1) out.push([smoke.x + drift + 1, smoke.y - k, k < 4 ? ')' : '.'])
  }
  return out
}
