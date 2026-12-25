// Every sprite and tile of the game, as arrays of letters, one letter a pixel.
// k black, w white, r red, c cyan, y yellow, g green, and a dot lets the ground show.
// No sprite uses more than three of the six colours.

const both = (rows) => rows.map((r) => r + [...r].reverse().join(''))

// Bigger furniture is put together from blocks, which fill the same kind of array.
function piece(w, h, make) {
  const g = Array.from({ length: h }, () => Array(w).fill('.'))
  const box = (x, y, bw, bh, c) => {
    for (let j = Math.max(0, y); j < Math.min(h, y + bh); j++) for (let i = Math.max(0, x); i < Math.min(w, x + bw); i++) g[j][i] = c
  }
  const frame = (x, y, bw, bh, c, inside) => {
    box(x, y, bw, bh, c)
    box(x + 1, y + 1, bw - 2, bh - 2, inside || 'k')
  }
  const stamp = (rows, x, y) => rows.forEach((r, j) => [...r].forEach((c, i) => c !== '.' && box(x + i, y + j, 1, 1, c)))
  make({ box, frame, stamp })
  return g.map((r) => r.join(''))
}

// ---- the walker: a lamp on two feet ----
const SHADE = ['.....yyyyyy.....', '....yyyyyyyy....', '....yyyyyyyy....', '...yyyyyyyyyy...']
const LOW = ['.yyyyyyyyyyyyyy.', '.yyyyyyyyyyyyyy.', '......yyyy......', '.......rr.......', '.......rr.......', '....rrrrrrrr....']
const EYES = {
  down: ['...yykyyyykyy...', '..yyykyyyykyyy..', '..yyyyyyyyyyyy..'],
  up: ['...yyyyyyyyyy...', '..yyyyyyyyyyyy..', '..yyyyyyyyyyyy..'],
  right: ['...yyyyykyyky...', '..yyyyyykyykyy..', '..yyyyyyyyyyyy..'],
  left: ['...ykyykyyyyy...', '..yykyykyyyyyy..', '..yyyyyyyyyyyy..'],
}
const FEET = [
  ['...rrr....rrr...', '...rrr....rrr...'],
  ['...rrr....rrr...', '..........rrr...'],
  ['...rrr....rrr...', '...rrr..........'],
]
export const LAMP = Object.fromEntries(Object.entries(EYES).map(([dir, eyes]) => [dir, FEET.map((feet) => [...SHADE, ...eyes, ...LOW, '...rrrrrrrrrr...', ...feet])]))
export const BLINK = [...SHADE, '...yyyyyyyyyy...', '..yykkyyyykkyy..', '..yyyyyyyyyyyy..', ...LOW, '...rrrrrrrrrr...', ...FEET[0]]

// ---- the token, turning ----
const T1 = ['....yyyy....', '..yyyyyyyy..', '.yywwwyyyyy.', '.ywyyyyyyyy.', 'yywyykkyyyyy', 'yywyykkyyyyy', 'yyyyykkyyyyy', 'yyyyykkyyyyy', '.yyyyyyyyyy.', '.yyyyyyyyyy.', '..yyyyyyyy..', '....yyyy....']
const T2 = ['.....yy.....', '...yyyyyy...', '...ywwyyy...', '..yywyyyyy..', '..ywykkyyy..', '..ywykkyyy..', '..yyykkyyy..', '..yyykkyyy..', '..yyyyyyyy..', '...yyyyyy...', '...yyyyyy...', '.....yy.....']
const T3 = ['.....yy.....', '.....yy.....', '....ywyy....', '....ywyy....', '....ywyy....', '....ywyy....', '....yyyy....', '....yyyy....', '....yyyy....', '....yyyy....', '.....yy.....', '.....yy.....']
export const TOKEN = [T1, T2, T3, T2]
export const PIP = { on: ['.yyyy.', 'yywyyy', 'ywyyyy', 'yyyyyy', 'yyyyyy', '.yyyy.'], off: ['.cccc.', 'c....c', 'c....c', 'c....c', 'c....c', '.cccc.'] }
export const BURST = [
  both(['.......w', '........', '..w.....', '........', '........', '.......y', '......yy', 'w....yyy', '.....yyy', '......yy', '.......y', '........', '..w.....', '........', '.......w', '........']),
  both(['w......y', '........', '..y.....', '........', '.......y', '........', '........', 'y...y...', '........', '........', '.......y', '........', '..y.....', '........', 'w......y', '........']),
]

// ---- wall and floor tiles, eight by eight; x is the tile's own colour ----
export const TILE = {
  brick: ['xxxxxxx.', 'xxxxxxx.', 'xxxxxxx.', '........', 'xxx.xxxx', 'xxx.xxxx', 'xxx.xxxx', '........'],
  stripe: ['xx..xx..', 'xx..xx..', 'xx..xx..', 'xx..xx..', 'xx..xx..', 'xx..xx..', 'xx..xx..', 'xx..xx..'],
  panel: ['xxxxxxx.', 'x.....x.', 'x.....x.', 'x.....x.', 'x.....x.', 'x.....x.', 'xxxxxxx.', '........'],
  peg: ['xxxxxxxx', 'xx.xxx.x', 'xxxxxxxx', 'xxxxxxxx', 'xxxxxxxx', 'xx.xxx.x', 'xxxxxxxx', 'xxxxxxxx'],
  scale: ['xxxxxxxx', 'x......x', 'xx....xx', '.xxxxxx.', '...xx...', 'x..xx..x', 'xxxxxxxx', '........'],
  block: ['xxxxxxxx', 'xxxxxxx.', 'xxxxxxx.', 'xxxxxxx.', 'xxxxxxx.', 'xxxxxxx.', 'xxxxxxx.', 'x.......'],
  fence: ['.xx..xx.', 'xxxxxxxx', '.xx..xx.', '.xx..xx.', '.xx..xx.', 'xxxxxxxx', '.xx..xx.', '.xx..xx.'],
  // floors stay mostly black, so the walker and the tokens stand out
  dots: ['........', '........', '........', '...x....', '........', '........', '........', '.......x'],
  planks: ['........', '........', '........', 'xxx.xxxx', '........', '........', '........', '........'],
  check: ['x.x.....', '.x......', 'x.x.....', '........', '........', '........', '........', '........'],
  cross: ['........', '...x....', '..xxx...', '...x....', '........', '........', '........', '........'],
  grass: ['........', '.x......', '.x.x....', '..x.....', '........', '......x.', '....x.x.', '.....x..'],
  slab: ['x.......', '........', '........', '........', '........', '........', '........', '........'],
}

const LEAVES = ['.......gg.......', '..gg..gggg..gg..', '.gggg.gggg.gggg.', '..gggg.gg.gggg..', '...ggggggggggg..', '.gg..gggggg..gg.', 'gggggggggggggggg', '.gggg.gggg.gggg.', '...gggggggggg...', '.gggg.gggg.ggg..', 'ggg....gg....gg.', '.......gg.......', '.......gg.......']

export const THINGS = {
  sofa: piece(40, 24, ({ box }) => {
    box(3, 0, 34, 12, 'r')
    box(4, 1, 32, 1, 'w')
    box(20, 2, 1, 10, 'k')
    box(0, 6, 6, 15, 'r')
    box(34, 6, 6, 15, 'r')
    box(0, 6, 6, 1, 'w')
    box(34, 6, 6, 1, 'w')
    box(6, 11, 28, 1, 'k')
    box(6, 12, 28, 8, 'r')
    box(20, 12, 1, 5, 'k')
    box(6, 17, 28, 1, 'k')
    box(3, 21, 3, 3, 'w')
    box(34, 21, 3, 3, 'w')
  }),
  armchair: piece(24, 24, ({ box }) => {
    box(4, 0, 16, 13, 'g')
    box(5, 1, 14, 1, 'w')
    box(0, 7, 5, 14, 'g')
    box(19, 7, 5, 14, 'g')
    box(0, 7, 5, 1, 'w')
    box(19, 7, 5, 1, 'w')
    box(5, 11, 14, 1, 'k')
    box(5, 12, 14, 8, 'g')
    box(5, 16, 14, 1, 'k')
    box(3, 21, 3, 3, 'w')
    box(18, 21, 3, 3, 'w')
  }),
  bookcase: piece(32, 34, ({ box }) => {
    box(0, 0, 32, 34, 'y')
    for (let s = 0; s < 3; s++) {
      box(2, 2 + s * 10, 28, 8, 'k')
      for (let i = 0, x = 3; x < 28; i++) {
        const tall = 5 + ((i * 3 + s * 5) % 3)
        const wide = 1 + ((i + s) % 3 ? 1 : 0)
        if ((i + s * 2) % 7 !== 5) box(x, 10 + s * 10 - tall, wide, tall, (i + s) % 2 ? 'r' : 'y')
        x += wide + 1
      }
    }
    box(2, 32, 28, 2, 'k')
  }),
  plant: [...LEAVES, '...rrrrrrrrrr...', '...rrrrrrrrrr...', '....kkkkkkkk....', '....rrrrrrrr....', '....rrrrrrrr....', '.....rrrrrr.....', '.....rrrrrr.....'],
  rug: piece(72, 32, ({ box, frame }) => {
    frame(0, 0, 72, 32, 'g')
    frame(3, 3, 66, 26, 'y')
    for (let y = 7; y < 25; y += 6) for (let x = 7 + (((y - 7) / 6) % 2) * 5; x < 64; x += 10) { box(x, y + 1, 5, 3, 'g'); box(x + 1, y, 3, 5, 'g'); box(x + 2, y + 2, 1, 1, 'y') }
  }),
  sideTable: piece(24, 20, ({ box }) => {
    box(0, 6, 24, 3, 'y')
    box(0, 9, 24, 1, 'k')
    box(1, 10, 22, 2, 'y')
    box(2, 12, 3, 8, 'y')
    box(19, 12, 3, 8, 'y')
    box(7, 0, 9, 6, 'w') // a cup
    box(9, 1, 5, 1, 'k')
    box(16, 2, 3, 1, 'w')
    box(18, 2, 1, 3, 'w')
    box(16, 4, 3, 1, 'w')
  }),
  window: piece(40, 24, ({ box, frame, stamp }) => {
    frame(0, 0, 40, 24, 'w')
    stamp(['..yyy.', '.yyy..', 'yyy...', 'yyy...', '.yyy..', '..yyy.'], 6, 4)
    for (const [x, y] of [[16, 5], [25, 9], [33, 4], [29, 15], [12, 16], [36, 12], [22, 18]]) box(x, y, 1, 1, 'y')
    box(19, 0, 2, 24, 'w')
    box(0, 11, 40, 2, 'w')
  }),
  picture: piece(18, 16, ({ box, frame }) => {
    frame(0, 0, 18, 16, 'y')
    box(3, 10, 12, 3, 'g')
    box(5, 8, 4, 2, 'g')
    box(6, 7, 2, 1, 'g')
    box(11, 4, 3, 3, 'y')
  }),
  clock: ['...wwwwww...', '..wkkkkkkw..', '.wkkkkckkkw.', 'wkkkkkckkkkw', 'wkkkkkckkkkw', 'wkkkkkccckkw', 'wkkkkkkkkkkw', 'wkkkkkkkkkkw', 'wkkkkkkkkkkw', '.wkkkkkkkkw.', '..wkkkkkkw..', '...wwwwww...'],
  board: piece(96, 28, ({ box, frame }) => {
    frame(0, 0, 96, 26, 'y')
    box(2, 2, 92, 22, 'g')
    for (const [x, y, w] of [[8, 6, 22], [8, 10, 30], [8, 14, 16], [52, 17, 34]]) for (let i = 0; i < w; i += 4) box(x + i, y, 3, 1, 'w')
    // a triangle and a circle, in chalk
    for (let i = 0; i < 9; i++) { box(56 + i, 14 - i, 1, 1, 'w'); box(64 + i, 6 + i, 1, 1, 'w') }
    box(56, 14, 17, 1, 'w')
    box(80, 5, 5, 1, 'w'); box(80, 13, 5, 1, 'w'); box(78, 7, 1, 5, 'w'); box(86, 7, 1, 5, 'w'); box(79, 6, 1, 1, 'w'); box(85, 6, 1, 1, 'w'); box(79, 12, 1, 1, 'w'); box(85, 12, 1, 1, 'w')
    box(0, 26, 96, 2, 'y')
  }),
  pupil: piece(24, 20, ({ box }) => {
    box(0, 2, 24, 4, 'y')
    box(0, 6, 24, 1, 'k')
    box(1, 7, 22, 3, 'y')
    box(2, 10, 2, 9, 'c')
    box(20, 10, 2, 9, 'c')
    box(7, 12, 10, 2, 'c')
    box(8, 14, 2, 6, 'c')
    box(14, 14, 2, 6, 'c')
    box(5, 3, 7, 2, 'k')
  }),
  globe: ['....cccccc..w...', '..cccggggccc.w..', '.ccgggggggccc.w.', '.cgggggcccccc.w.', 'ccggggccccgggc.w', 'cccggccccggggc.w', 'ccccgcccccgggc.w', 'cccccggccccggc.w', '.cccgggccccgc.w.', '.ccccggcccccc.w.', '..ccccgcccccww..', '....ccccccww....', '......www.......', '.......w........', '.....wwwww......', '...wwwwwwwww....'],
  terminal: piece(48, 32, ({ box, frame }) => {
    frame(13, 0, 22, 14, 'w')
    for (let i = 0; i < 4; i++) box(16, 3 + i * 2, [12, 8, 14, 5][i], 1, 'c')
    box(21, 14, 6, 2, 'w')
    box(15, 16, 18, 2, 'w')
    box(0, 18, 48, 3, 'y')
    box(0, 21, 48, 1, 'k')
    box(1, 22, 46, 2, 'y')
    box(2, 24, 14, 8, 'y')
    box(32, 24, 14, 8, 'y')
    box(6, 27, 6, 1, 'k')
    box(36, 27, 6, 1, 'k')
    box(39, 13, 6, 5, 'w')
  }),
  chair: ['..rrrrrrrrrr..', '..rrrrrrrrrr..', '..rrrrrrrrrr..', '..rrrrrrrrrr..', '......ww......', '.rrrrrrrrrrrr.', '.rrrrrrrrrrrr.', '......ww......', '......ww......', '...wwwwwwww...', '..ww..ww..ww..'],
  cabinet: piece(20, 32, ({ box }) => {
    box(0, 0, 20, 32, 'c')
    for (let i = 0; i < 3; i++) {
      box(1, 1 + i * 10, 18, 9, 'k')
      box(2, 2 + i * 10, 16, 7, 'c')
      box(6, 4 + i * 10, 8, 3, 'w')
    }
    box(1, 31, 18, 1, 'k')
  }),
  cooler: piece(16, 30, ({ box }) => {
    box(3, 0, 10, 2, 'c')
    box(1, 2, 14, 9, 'c')
    box(3, 3, 2, 6, 'w')
    box(4, 11, 8, 2, 'c')
    box(0, 13, 16, 17, 'w')
    box(3, 16, 10, 5, 'k')
    box(5, 17, 2, 2, 'c')
    box(9, 17, 2, 2, 'c')
    box(2, 24, 12, 1, 'k')
  }),
  door: piece(28, 32, ({ box, frame }) => {
    box(0, 0, 28, 32, 'w')
    box(2, 2, 24, 30, 'k')
    box(3, 3, 22, 29, 'y')
    frame(8, 6, 12, 5, 'w', 'k')
    frame(6, 15, 16, 13, 'k', 'y')
    box(21, 18, 2, 3, 'k')
  }),
  bench: piece(48, 16, ({ box }) => {
    box(0, 0, 48, 3, 'g')
    box(0, 4, 48, 3, 'g')
    box(0, 9, 48, 3, 'g')
    for (const x of [4, 41]) box(x, 0, 3, 16, 'w')
  }),
  runner: piece(208, 24, ({ box }) => {
    box(0, 0, 208, 24, 'r')
    box(0, 2, 208, 1, 'y')
    box(0, 21, 208, 1, 'y')
    box(4, 4, 200, 16, 'k')
    for (let x = 8; x < 200; x += 12) { box(x + 2, 8, 3, 8, 'r'); box(x, 10, 7, 4, 'r'); box(x + 2, 10, 3, 4, 'y') }
  }),
  tools: piece(80, 26, ({ box }) => {
    // hammer, saw, spanner, square, brush
    box(4, 4, 12, 5, 'w'); box(9, 9, 3, 14, 'r')
    box(22, 5, 5, 8, 'r'); box(23, 7, 2, 3, 'k'); box(27, 6, 18, 5, 'w')
    for (let x = 28; x < 45; x += 2) box(x, 11, 1, 1, 'w')
    box(50, 3, 3, 4, 'w'); box(56, 3, 3, 4, 'w'); box(51, 7, 7, 3, 'w'); box(53, 10, 3, 13, 'w')
    box(64, 4, 3, 17, 'w'); box(64, 18, 12, 3, 'w')
    box(26, 17, 14, 4, 'r'); box(40, 16, 5, 6, 'w')
  }),
  workbench: piece(56, 26, ({ box }) => {
    box(0, 6, 56, 5, 'y')
    box(0, 11, 56, 1, 'k')
    box(3, 12, 50, 2, 'y')
    box(3, 14, 5, 12, 'y')
    box(48, 14, 5, 12, 'y')
    box(8, 20, 40, 2, 'y')
    box(6, 1, 9, 5, 'c'); box(8, 0, 2, 6, 'k'); box(3, 3, 3, 2, 'c') // a vice
    box(24, 4, 18, 2, 'w'); box(30, 2, 8, 2, 'w')
    box(14, 16, 10, 4, 'c'); box(28, 15, 7, 5, 'w')
  }),
  crate: piece(20, 20, ({ box, frame }) => {
    frame(0, 0, 20, 20, 'y', 'y')
    box(3, 3, 14, 14, 'k')
    for (let i = 0; i < 14; i++) { box(3 + i, 3 + i, 2, 1, 'y'); box(15 - i, 3 + i, 2, 1, 'y') }
    box(1, 1, 1, 1, 'r'); box(18, 1, 1, 1, 'r'); box(1, 18, 1, 1, 'r'); box(18, 18, 1, 1, 'r')
  }),
  drafting: piece(48, 32, ({ box, frame }) => {
    for (let i = 0; i < 18; i++) box(4 + Math.floor(i / 5), 1 + i, 40, 1, 'w')
    frame(12, 3, 26, 12, 'c', 'w')
    box(15, 6, 9, 6, 'c'); box(17, 8, 5, 2, 'w'); box(27, 6, 8, 1, 'c'); box(27, 8, 6, 1, 'c'); box(27, 10, 7, 1, 'c')
    box(4, 19, 44, 2, 'r')
    box(8, 21, 3, 11, 'r'); box(40, 21, 3, 11, 'r'); box(11, 26, 29, 2, 'r')
  }),
  rolls: piece(40, 30, ({ box }) => {
    box(0, 0, 40, 30, 'c')
    for (let y = 0; y < 2; y++) for (let x = 0; x < 4; x++) {
      box(2 + x * 9, 2 + y * 13, 9, 12, 'k')
      for (let n = 0; n < 3; n++) if ((x + y + n) % 4) { const a = 3 + x * 9 + (n % 2) * 4; const b = 10 + y * 13 - Math.floor(n / 2) * 4; box(a, b, 3, 3, 'w'); box(a + 1, b + 1, 1, 1, 'k') }
    }
    box(0, 28, 40, 2, 'c')
  }),
  stool: ['.wwwwwwwwww.', 'wwwwwwwwwwww', '.wwwwwwwwww.', '..rr....rr..', '..rr....rr..', '..rrrrrrrr..', '..rr....rr..', '.rr......rr.', '.rr......rr.'],
  counter: piece(96, 28, ({ box }) => {
    box(0, 6, 96, 4, 'w')
    box(0, 10, 96, 1, 'k')
    box(2, 11, 92, 15, 'r')
    for (let x = 6; x < 90; x += 15) { box(x, 13, 11, 11, 'k'); box(x + 1, 14, 9, 9, 'r') }
    box(4, 26, 88, 2, 'w')
    box(70, 0, 14, 6, 'y'); box(72, 2, 10, 1, 'k'); box(10, 2, 8, 4, 'y'); box(13, 0, 2, 2, 'y') // till and bell
  }),
  jars: piece(88, 26, ({ box }) => {
    for (const y of [11, 24]) box(0, y, 88, 2, 'y')
    for (let r = 0; r < 2; r++) for (let i = 0; i < 9; i++) {
      const tall = 6 + ((i * 5 + r * 3) % 3)
      const x = 2 + i * 9.6
      const c = (i + r) % 3 ? 'c' : 'w'
      box(Math.round(x), 11 + r * 13 - tall, 7, tall, c)
      box(Math.round(x) + 1, 10 + r * 13 - tall, 5, 1, 'y')
      box(Math.round(x) + 1, 13 + r * 13 - tall, 1, 2, 'k')
    }
  }),
  awning: piece(48, 32, ({ box }) => {
    for (let i = 0; i < 6; i++) { box(i * 8, 0, 8, 9, i % 2 ? 'w' : 'r'); box(i * 8 + 1, 9, 6, 2, i % 2 ? 'w' : 'r') }
    box(8, 11, 32, 21, 'w')
    box(10, 13, 28, 19, 'k')
    box(12, 15, 11, 17, 'w'); box(25, 15, 11, 17, 'w')
    box(13, 16, 9, 9, 'k'); box(26, 16, 9, 9, 'k')
  }),
  engine: piece(56, 40, ({ box, stamp }) => {
    box(4, 8, 48, 28, 'c')
    box(6, 10, 44, 1, 'w')
    box(0, 34, 56, 6, 'c')
    box(0, 34, 56, 1, 'k')
    box(10, 0, 6, 8, 'c'); box(9, 0, 8, 2, 'w')
    box(40, 3, 6, 5, 'c'); box(39, 2, 8, 2, 'w')
    const wheel = both(['.....ww', '..w.www', '.wwwwww', '..wwwww', '.wwwwkk', '.wwwkkk', 'wwwwkkk'])
    stamp([...wheel, ...[...wheel].reverse()], 9, 14)
    box(30, 15, 17, 7, 'k')
    for (let i = 0; i < 4; i++) box(32 + i * 4, 17, 2, 3, 'w')
    for (let i = 0; i < 3; i++) box(31 + i * 6, 26, 4, 4, 'w')
  }),
  pipes: piece(120, 24, ({ box }) => {
    for (const [y, c] of [[2, 'c'], [12, 'w']]) {
      box(0, y, 120, 5, c)
      box(0, y + 3, 120, 1, 'k')
      for (let x = 14; x < 120; x += 32) box(x + (y > 5 ? 12 : 0), y - 1, 4, 7, c)
    }
    box(50, 4, 5, 20, 'c')
    box(53, 7, 1, 16, 'k')
    const dial = ['..rrrrrr..', '.rkkkkkkr.', 'rkkkkkwkkr', 'rkkkkwkkkr', 'rkkkwkkkkr', 'rkkkkkkkkr', '.rkkkkkkr.', '..rrrrrr..']
    dial.forEach((r, j) => [...r].forEach((p, i) => p !== '.' && box(84 + i, 13 + j, 1, 1, p === 'r' ? 'w' : p === 'w' ? 'c' : p)))
  }),
  levers: piece(32, 28, ({ box }) => {
    box(0, 8, 32, 6, 'w')
    box(2, 14, 28, 14, 'w')
    box(3, 15, 26, 12, 'k')
    for (let i = 0; i < 4; i++) { box(4 + i * 7, [1, 4, 2, 0][i], 2, 9 - [1, 4, 2, 0][i], 'w'); box(3 + i * 7, [0, 3, 1, 0][i], 4, 3, 'r') }
    for (let i = 0; i < 6; i++) box(5 + i * 4, 18, 2, 2, i % 2 ? 'r' : 'w')
    box(6, 23, 20, 1, 'w')
  }),
  longTable: piece(112, 28, ({ box }) => {
    box(2, 0, 108, 14, 'y')
    box(0, 2, 112, 10, 'y')
    box(0, 13, 112, 1, 'k')
    box(1, 14, 110, 3, 'y')
    box(10, 17, 6, 11, 'y')
    box(96, 17, 6, 11, 'y')
    for (const x of [14, 40, 66, 90]) { box(x, 3, 10, 6, 'w'); box(x + 2, 5, 6, 1, 'k'); box(x + 2, 7, 4, 1, 'k') }
  }),
  screen: piece(64, 26, ({ box, frame }) => {
    box(0, 0, 64, 2, 'w')
    frame(3, 2, 58, 22, 'w')
    box(9, 7, 10, 10, 'c'); box(14, 7, 5, 5, 'k')
    for (let i = 0; i < 4; i++) box(26, 7 + i * 3, [26, 18, 24, 12][i], 1, 'c')
    box(31, 24, 2, 2, 'w')
  }),
  boxes: piece(56, 40, ({ box }) => {
    for (const y of [11, 25, 38]) box(0, y, 56, 2, 'c')
    box(0, 0, 2, 40, 'c'); box(54, 0, 2, 40, 'c')
    const load = [[4, 14], [20, 10], [34, 16]]
    for (let s = 0; s < 3; s++) load.forEach(([x, w], i) => {
      const h = 6 + ((i + s * 2) % 4)
      const y = [11, 25, 38][s] - h
      if ((i + s) % 4 === 3) return
      box(x + s, y, w, h, 'y'); box(x + s + Math.floor(w / 2) - 1, y, 2, h, 'k'); box(x + s + 2, y + h - 3, 3, 1, 'k')
    })
  }),
  ladder: piece(16, 40, ({ box }) => {
    box(1, 0, 2, 40, 'w'); box(13, 0, 2, 40, 'w')
    for (let y = 3; y < 38; y += 6) box(3, y, 10, 2, 'w')
  }),
  notices: piece(48, 24, ({ box, frame }) => {
    frame(0, 0, 48, 24, 'y')
    for (const [x, y, w, h, c] of [[4, 4, 10, 8, 'w'], [17, 3, 8, 11, 'c'], [28, 5, 14, 7, 'w'], [6, 14, 8, 6, 'c'], [18, 16, 12, 5, 'w'], [34, 14, 8, 7, 'c']]) { box(x, y, w, h, c); box(x + 2, y + 2, w - 4, 1, 'k') }
  }),
  skyline: piece(240, 32, ({ box }) => {
    for (const [x, y] of [[8, 4], [31, 10], [52, 3], [77, 7], [96, 2], [121, 9], [139, 4], [160, 6], [186, 3], [230, 8], [214, 2]]) box(x, y, 1, 1, 'w')
    const tall = [12, 20, 15, 24, 10, 18, 26, 14, 21, 11, 17, 23, 13]
    for (let i = 0, x = 0; x < 240; i++) {
      const w = 14 + ((i * 7) % 9)
      const h = tall[i % tall.length]
      box(x, 32 - h, w, h, 'c')
      box(x + 1, 33 - h, w - 2, h - 1, 'k')
      for (let yy = 35 - h; yy < 30; yy += 4) for (let xx = x + 3; xx < x + w - 3; xx += 4) if ((xx * 3 + yy * 5 + i) % 7 < 3) box(xx, yy, 2, 2, 'w')
      x += w
    }
  }),
  moon: ['....yyyyyy..', '..yyyyyyyy..', '.yyyyyy.....', '.yyyyy......', 'yyyyy.......', 'yyyyy.......', 'yyyyy.......', 'yyyyy.......', '.yyyyy......', '.yyyyyy.....', '..yyyyyyyy..', '....yyyyyy..'],
  tank: piece(32, 44, ({ box }) => {
    box(14, 0, 4, 2, 'r'); box(9, 2, 14, 3, 'r'); box(3, 5, 26, 3, 'r')
    box(2, 9, 28, 19, 'r')
    for (let x = 6; x < 28; x += 5) box(x, 9, 1, 19, 'k')
    box(2, 13, 28, 1, 'w'); box(2, 23, 28, 1, 'w')
    box(1, 29, 30, 2, 'w')
    box(3, 31, 2, 13, 'w'); box(27, 31, 2, 13, 'w'); box(15, 31, 2, 13, 'w'); box(5, 37, 22, 1, 'w')
  }),
  chimney: piece(20, 30, ({ box }) => {
    box(0, 0, 20, 5, 'r')
    box(4, 1, 5, 2, 'k'); box(11, 1, 5, 2, 'k')
    box(2, 6, 16, 24, 'r')
    for (let y = 9; y < 30; y += 4) box(2, y, 16, 1, 'k')
    for (let y = 6, i = 0; y < 30; y += 4, i++) { box(i % 2 ? 6 : 10, y, 1, 3, 'k') }
  }),
  telescope: ['..........cc....', '........cccccc..', '......cccccc.cc.', '....cccccc...cc.', '..cccccc........', '.cccccww........', '..cccww.........', '.....www........', '.....www........', '....ww.ww.......', '....ww.ww.......', '...ww...ww......', '...ww...ww......', '..ww.....ww.....', '..ww.....ww.....', '.ww.......ww....'],
  deckchair: piece(28, 22, ({ box }) => {
    for (let i = 0; i < 16; i++) { box(2 + i, 2 + i, 7, 1, i % 4 < 2 ? 'y' : 'w'); }
    box(17, 17, 11, 3, 'y')
    box(4, 20, 2, 2, 'r'); box(6, 16, 2, 5, 'r'); box(8, 13, 2, 4, 'r'); box(25, 20, 2, 2, 'r'); box(1, 1, 8, 1, 'r')
  }),
  bricks: piece(28, 16, ({ box }) => {
    for (let r = 0; r < 4; r++) for (let i = 0; i < 4 - Math.floor(r / 2); i++) box(i * 7 + (r % 2 ? 3 : 0) + (r > 1 ? 1 : 0), 12 - r * 4, 6, 3, 'r')
  }),
  barrow: piece(32, 18, ({ box }) => {
    for (let i = 0; i < 7; i++) box(7 + i, 2 + i, 20 - i * 2, 1, 'g')
    box(9, 0, 14, 2, 'y')
    box(0, 4, 9, 2, 'w'); box(20, 9, 8, 2, 'w'); box(9, 9, 2, 8, 'w')
    box(23, 10, 7, 7, 'w'); box(25, 12, 3, 3, 'k')
  }),
}

// ---- small signs for the lists, sixteen by sixteen ----
export const SIGN = {
  home: both(['.......r', '......rr', '.....rrr', '....rrrr', '...rrrrr', '..rrrrrr', '.rrrrrrr', '..wwwwww', '..wwwwww', '..wkkwww', '..wkkwww', '..wwwwyy', '..wwwwyy', '..wwwwyy', '..wwwwyy', '........']),
  school: both(['.......y', '......yy', '......yy', '.....yyy', '....yyyy', '....yyyy', '....yyyy', '...yyyyy', '...yyyyy', '...yyyyy', '..yyyyyy', '.yyyyyyy', '.yyyyyyy', '........', '......rr', '......rr']),
  job: both(['........', '.....www', '.....w..', '.....w..', '.ccccccc', '.ccccccc', '.ccccccc', '.ccccccc', '.kkkkkkw', '.cccccww', '.cccccww', '.ccccccc', '.ccccccc', '.ccccccc', '.ccccccc', '........']),
  early: ['................', '.yyyyyyyyyyyyyy.', '.yyyyyyyyyyyyyy.', '................', '..yyyyyyyyyyyy..', '..yyyyyyyyyyyy..', '..yyyyrrrryyyy..', '..yyyyrrrryyyy..', '..yyyyyyyyyyyy..', '..yyyyyyyyyyyy..', '..yyyyyyyyyyyy..', '..yyyyyyyyyyyy..', '..yyyyyyyyyyyy..', '..yyyyyyyyyyyy..', '................', '................'],
  roof: ['................', '.....yyyyy......', '...yyyyy........', '..yyyyy.........', '..yyyy..........', '.yyyyy.......w..', '.yyyyy......www.', '.yyyyy.......w..', '.yyyyy..........', '..yyyy....w.....', '..yyyyy.........', '...yyyyy...y....', '.....yyyyyyy....', '................', '.cccccccccccccc.', '.cccccccccccccc.'],
  bonus: ['................', '....gggggggg....', '....gkgkkgkg....', '....gggggggg....', '................', '..ggggg..ggggg..', '..gkkkg..gkkkg..', '..gkkkg..gkkkg..', '..ggggg..ggggg..', '................', 'gggggggggggggggg', 'gkkkkgkkkkgkkkkg', 'gkkkkgkkkkgkkkkg', 'gkkkkgkkkkgkkkkg', 'gggggggggggggggg', '................'],
  items: both(['........', '....rrrr', '...r....', '...r....', '..rrrrrr', '.rrrrrrr', '.rrrrrrr', '.rrrrrrr', '.rrrwwww', '.rrrwkkk', '.rrrwwww', '.rrrwwww', '.rrrwwww', '.rrrrrrr', '..rrrrrr', '........']),
  table: both(['........', '..yyyyyy', 'yyyyyyyy', 'y.yyyyyy', 'y.yyyyyy', 'yyyyyyyy', '..yyyyyy', '...yyyyy', '....yyyy', '......yy', '......yy', '.....yyy', '....wwww', '....wwww', '...wwwww', '........']),
  contact: ['................', '................', '.wwwwwwwwwwwwww.', '.wkwwwwwwwwwwkw.', '.wwkwwwwwwwwkww.', '.wwwkwwwwwwkwww.', '.wwwwkwwwwkwwww.', '.wwwwwkwwkwwwww.', '.wwwwwwkkwwwwww.', '.wwwwwwwwwwwwww.', '.wwwwwwwwwwwwww.', '.wwwwwwwwwwwwww.', '.wwwwwwwwwwwwww.', '................', '................', '................'],
}

// ---- what a bonus level's building is laid from ----
const COURSE = {
  plain: ['xxxxxxx.', 'xxxxxxx.', 'xxxxxxx.', '........', 'xxx.xxxx', 'xxx.xxxx', 'xxx.xxxx', '........'],
  window: ['xxxxxxxx', 'xxxxxxxx', 'xx....xx', 'xx.ww.xx', 'xx.ww.xx', 'xx....xx', 'xxxxxxxx', '........'],
  arch: ['xxxxxxxx', 'xxx..xxx', 'xx....xx', 'x......x', 'x......x', 'x......x', 'x......x', 'x......x'],
  column: ['xxxxxxxx', '.xxxxxx.', '..x..x..', '..x..x..', '..x..x..', '..x..x..', '.xxxxxx.', 'xxxxxxxx'],
  band: ['xxxxxxxx', '........', 'ww..ww..', '..ww..ww', 'ww..ww..', '........', 'xxxxxxxx', '........'],
  lattice: ['x......x', '.x....x.', '..x..x..', '...xx...', '...xx...', '..x..x..', '.x....x.', 'xxxxxxxx'],
}
const KINDS = Object.keys(COURSE)

const hash = (text) => {
  let h = 2166136261
  for (const c of text) h = Math.imul(h ^ c.codePointAt(0), 16777619)
  return h >>> 0
}

// A building of eight courses, drawn from a project's own name: the same name always gives the same one.
export function building(name) {
  let n = hash(name) || 1
  const pick = (k) => {
    n = Math.imul(n ^ (n >>> 15), 2246822507) >>> 0 || 7
    return n % k
  }
  const colour = 'cryg'[pick(4)]
  let half = 4 + pick(2) // half its width, in tiles
  const courses = []
  const door = pick(2)
  for (let i = 0; i < 7; i++) {
    let kind = KINDS[pick(KINDS.length)]
    if (courses.length && courses[courses.length - 1].kind === kind) kind = 'plain'
    if (i === 0) kind = door ? 'arch' : 'column'
    if (i > 1 && half > 2 && pick(3) === 0) half -= 1
    courses.push({ kind, half })
  }
  const roof = pick(4)
  const rows = piece(96, 72, ({ box }) => {
    courses.forEach(({ kind, half }, i) => {
      const y = 64 - i * 8
      for (let t = -half; t < half; t++) COURSE[kind].forEach((r, j) => [...r].forEach((p, k) => box(48 + t * 8 + k, y + j, 1, 1, p === 'x' ? colour : p === 'w' ? 'w' : 'k')))
    })
    const w = courses[6].half * 8
    if (roof === 0) for (let i = 0; i < 8; i++) box(48 - w + i * Math.ceil(w / 9), 15 - i, (w - i * Math.ceil(w / 9)) * 2, 1, colour)
    if (roof === 1) for (let i = 0; i < 10; i++) { const r = Math.round(Math.sqrt(100 - i * i) * (w / 12)); box(48 - r, 15 - i, r * 2, 1, i === 3 ? 'k' : colour) }
    if (roof === 2) { box(48 - w, 13, w * 2, 3, colour); box(47, 2, 2, 11, 'w'); box(49, 2, 9, 5, colour) }
    if (roof === 3) for (let x = -w; x < w; x += 8) box(48 + x + 1, 10, 5, 6, colour)
  })
  return rows
}

export { hash }

// Draws one sprite. `ink` can swap a letter for another, which is how tiles get their colour.
export function draw(ctx, rows, x, y, palette, ink) {
  for (let j = 0; j < rows.length; j++) {
    const row = rows[j]
    for (let i = 0; i < row.length; ) {
      const c = row[i]
      let n = i + 1
      while (row[n] === c) n++
      if (c !== '.') {
        ctx.fillStyle = palette[c === 'x' ? ink : c]
        ctx.fillRect(x + i, y + j, n - i, 1)
      }
      i = n
    }
  }
}

// The same sprite as a small canvas, kept so that it is only drawn once.
export function painted(rows, palette, edge) {
  const c = document.createElement('canvas')
  const pad = edge ? 1 : 0
  c.width = rows[0].length + pad * 2
  c.height = rows.length + pad * 2
  const ctx = c.getContext('2d')
  if (edge) {
    const flat = Object.fromEntries(Object.keys(palette).map((k) => [k, palette[edge]]))
    for (const [dx, dy] of [[0, 1], [2, 1], [1, 0], [1, 2]]) draw(ctx, rows, dx, dy, flat)
  }
  draw(ctx, rows, pad, pad, palette)
  return c
}
