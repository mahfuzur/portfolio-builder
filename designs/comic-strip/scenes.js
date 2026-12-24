// The kit: sixteen settings, and the other kinds of picture a strip needs (a front door, a road,
// a burst, a close-up, a silhouette). The floor is at y = 0 and the middle of the panel at x = 0.
// A setting says where the figure stands, what it does there and what that sounds like.
import { Pen } from './pen.js'
import { drawFigure } from './figure.js'

export const FLOOR = 26 // how much floor shows below the figure's feet
export const TALL = 660 // panels are cut from a sheet this high

// ---------- walls, floors and skies ----------

const all = (o) => o.reach + 20
function wall(p, o, kind) {
  const w = all(o)
  const area = (top, bottom) => [-w, top, w * 2, bottom - top]
  const tint = { blue: ['paper', 'dBlue', 'dBlueS'], red: ['paper', 'dRed', 'dRedS'], yellow: ['paper', 'dYellow', 'dYellowS'] }
  if (kind === 'sun') p.fill(box(...area(-TALL, 0)), 'yellow', { off: false })
  else if (kind === 'sea') {
    p.fill(box(...area(-TALL, 0)), 'blue', { off: false })
  } else {
    const [base, big, small] = tint[kind] || tint.blue
    p.fill(box(...area(-TALL, 0)), base)
    p.dotRect(...area(-TALL, -150), big)
    p.dotRect(...area(-150, -70), small)
  }
}
const box = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]]
function floor(p, o, color = 'paper', y = -15, dots) {
  const w = all(o)
  p.fill(box(-w, y, w * 2, 70), color, { off: false })
  if (dots) p.dotRect(-w, y, w * 2, 70, dots)
  p.seg(-w, y, w, y + 1, 3.2, { ends: 1 })
}
// the dark under a thing, as a patch of dots
const under = (p, x, w, y = 6) => p.dots([[x - w, y], [x - w * 0.6, y - 7], [x + w * 0.6, y - 7], [x + w, y], [x + w * 0.6, y + 7], [x - w * 0.6, y + 7]], 'dInk', true)

// ---------- furniture and other parts ----------

function table(p, x, w, h, color = 'red') {
  p.rect(x - w / 2 + 7, -h + 8, 8, h - 6, color, { w: 2.8 })
  p.rect(x + w / 2 - 15, -h + 8, 8, h - 6, color, { w: 2.8 })
  p.rect(x - w / 2, -h, w, 10, color)
  p.dotRect(x - w / 2, -h + 5, w, 6, 'dInk')
}
function windowPane(p, x, y, w, h) {
  p.rect(x, y, w, h, 'white')
  p.dotRect(x + 3, y + 3, w - 6, h * 0.55, 'dBlueS')
  p.seg(x + w / 2, y, x + w / 2, y + h, 3).seg(x, y + h * 0.48, x + w, y + h * 0.48, 2.6)
  p.rect(x - 6, y + h, w + 12, 7, 'paper', { w: 2.6 })
}
function lamp(p, x, y, color = 'yellow') {
  p.seg(x, -TALL, x, y - 16, 2.4, { ends: 1 })
  p.poly([[x - 7, y - 17], [x + 7, y - 17], [x + 25, y], [x - 25, y]], color)
}
function cloud(p, x, y, s = 1) {
  p.at(x, y, s, 1, () => p.blob([[-38, 4], [-34, -10], [-20, -13], [-10, -25], [9, -24], [18, -13], [34, -11], [39, 4], [20, 8], [-20, 8]], 'white', { w: 2.6 }))
}
function tree(p, x, y = -12, s = 1, dots = 'dBlue') {
  p.at(x, y, s, 1, () => {
    p.poly([[-6, 0], [-4, -46], [5, -46], [7, 0]], 'red', { w: 2.8 })
    p.blob([[-34, -46], [-36, -72], [-20, -92], [2, -102], [24, -90], [36, -70], [32, -46], [10, -38], [-14, -38]], 'white', { w: 3, dots })
    p.line([[-14, -66], [-6, -60], [2, -66]], 2.2).line([[8, -78], [15, -73], [21, -79]], 2.2)
  })
}
function hills(p, o, color, y, bump, dots, phase = 0) {
  const w = all(o)
  const pts = [[-w - 90, 40]]
  for (let x = -w - 90, i = phase; x <= w + 90; x += 90, i++) pts.push([x, y - (i % 2 ? bump : 0) - (i % 3 ? 0 : bump * 0.4)])
  pts.push([w + 90, 40])
  p.fill(pts, color, { smooth: true })
  if (dots) p.dots(pts, dots, true)
  p.line(pts.slice(1, -1), 3, { ends: 1 })
}
function boxes(p, x, y, list) {
  for (const [dx, dy, w, h, c] of list) {
    p.rect(x + dx, y + dy - h, w, h, c, { w: 2.8 })
    p.seg(x + dx + w / 2, y + dy - h, x + dx + w / 2, y + dy - h + Math.min(10, h / 2), 2.4)
  }
}
function shelf(p, x, y, w, things) {
  things.forEach((kind, i) => {
    const cx = x + (w * (i + 0.5)) / things.length
    if (kind === 'jar') p.rect(cx - 9, y - 25, 18, 25, 'white', { w: 2.4 }).dotRect(cx - 8, y - 15, 16, 14, 'dRed') || p
    if (kind === 'jar') p.rect(cx - 7, y - 31, 14, 7, 'yellow', { w: 2.2 })
    if (kind === 'box') p.rect(cx - 13, y - 20, 26, 20, 'yellow', { w: 2.4 })
    if (kind === 'pot') p.oval(cx, y - 11, 12, 11, 'red', { w: 2.4 })
    if (kind === 'books')
      [0, 1, 2, 3].forEach((k) => p.rect(cx - 17 + k * 8.5, y - 28 + (k % 3) * 3, 8, 28 - (k % 3) * 3, ['red', 'white', 'blue', 'yellow'][(k + i) % 4], { w: 2 }))
    if (kind === 'bottle') p.poly([[cx - 7, y], [cx - 7, y - 20], [cx - 3, y - 26], [cx - 3, y - 34], [cx + 3, y - 34], [cx + 3, y - 26], [cx + 7, y - 20], [cx + 7, y]], 'blue', { w: 2.2 })
  })
  p.rect(x, y, w, 7, 'paper', { w: 2.8 })
}
const mug = (p, x, y) => {
  p.line([[x + 6, y - 14], [x + 15, y - 11], [x + 7, y - 4]], 2.6)
  p.rect(x - 7, y - 17, 14, 17, 'white', { w: 2.4 })
}
const steam = (p, x, y) => {
  for (const k of [-9, 1, 11]) p.line([[x + k, y], [x + k + 5, y - 9], [x + k - 2, y - 18], [x + k + 4, y - 28]], 2.4)
}
const papers = (p, x, y) => {
  p.rect(x - 16, y - 5, 32, 5, 'white', { w: 2 }).rect(x - 14, y - 10, 32, 5, 'white', { w: 2 }).rect(x - 17, y - 15, 32, 5, 'yellow', { w: 2 })
}
// what fills the sides of a wide panel
function sides(p, o, fn) {
  for (let x = 215, i = 0; x < o.reach + 60; x += 150, i++) {
    fn(x, i)
    fn(-x, i + 1)
  }
}
const indoors = (p, o) =>
  sides(p, o, (x, i) => {
    if (i % 3 === 0) windowPane(p, x - 36, -150, 72, 78)
    else if (i % 3 === 1) shelf(p, x - 48, -92, 96, ['books', 'jar', 'pot'])
    else {
      p.rect(x - 28, -138, 56, 44, 'white').dotRect(x - 24, -116, 48, 18, 'dRed')
      p.line([[x - 24, -104], [x - 8, -122], [x + 4, -110], [x + 14, -120], [x + 25, -104]], 2.4)
    }
  })
const outdoors = (p, o) => sides(p, o, (x, i) => i % 2 === 0 && cloud(p, x, -170, 0.9))
const trees = (p, o, y = -20) => sides(p, o, (x, i) => i % 2 && tree(p, x, y, 0.8 + (i % 3) * 0.12))

// ---------- the sixteen ----------

export const SETTINGS = {
  desk: {
    sound: 'Tap tap',
    pose: 'sit',
    x: -34,
    draw(p, o) {
      wall(p, o, o.wall)
      floor(p, o, 'paper')
      indoors(p, o)
      windowPane(p, 34, -168, 78, 74)
      // chair
      p.rect(-70, -92, 9, 52, 'blue').rect(-72, -42, 46, 8, 'blue').seg(-66, -34, -70, 4, 3.4).seg(-32, -34, -28, 4, 3.4)
    },
    front(p) {
      table(p, 52, 130, 58, 'red')
      p.poly([[22, -58], [60, -58], [70, -86], [36, -86]], 'white', { w: 2.8 }).dotRect(38, -82, 26, 18, 'dBlueS')
      mug(p, 86, -58)
      papers(p, 104, -58)
    },
  },
  workbench: {
    sound: 'Knock knock',
    pose: 'work',
    x: -52,
    draw(p, o) {
      wall(p, o, o.wall)
      floor(p, o, 'paper', -15, 'dYellowS')
      indoors(p, o)
      p.rect(-14, -166, 142, 78, 'white', { dots: 'dYellow' })
      // hammer, saw, spanner on the board
      p.rect(2, -152, 26, 11, 'blue', { w: 2.4 }).rect(12, -141, 6, 38, 'red', { w: 2.4 })
      p.poly([[42, -150], [86, -150], [86, -139], [42, -131]], 'white', { w: 2.4 }).rect(86, -153, 14, 18, 'red', { w: 2.4 })
      p.seg(112, -154, 112, -108, 6).oval(112, -156, 8, 7, 'white', { w: 2.6 })
    },
    front(p) {
      table(p, 58, 136, 54, 'yellow')
      p.rect(-4, -66, 44, 12, 'white', { w: 2.8 })
      p.rect(78, -76, 20, 22, 'blue', { w: 2.8 }).seg(70, -66, 106, -66, 4)
    },
    hold: 'hammer',
  },
  ward: {
    sound: 'Beep beep',
    pose: 'point',
    x: -72,
    draw(p, o) {
      wall(p, o, o.wall)
      floor(p, o, 'paper')
      indoors(p, o)
      p.rect(24, -156, 62, 44, 'white').line([[29, -132], [40, -132], [46, -148], [54, -118], [60, -132], [80, -132]], 2.8, { smooth: false, color: 'red' })
      p.seg(-8, -150, -8, 0, 3.4).seg(-20, 0, 6, 0, 3.4).seg(-20, -150, 6, -150, 3)
      p.rect(-27, -146, 14, 26, 'white', { w: 2.4 }).dotRect(-26, -134, 12, 13, 'dRed')
    },
    front(p) {
      under(p, 74, 74)
      p.rect(16, -52, 128, 20, 'white').rect(14, -70, 9, 76, 'blue', { w: 2.8 }).rect(138, -58, 9, 64, 'blue', { w: 2.8 })
      p.blob([[26, -52], [28, -66], [48, -68], [56, -58], [54, -51]], 'white', { w: 2.6 })
      p.poly([[62, -56], [138, -56], [140, -28], [62, -28]], 'red', { w: 2.8 })
    },
  },
  classroom: {
    sound: 'Aha!',
    pose: 'point',
    x: -70,
    draw(p, o) {
      wall(p, o, o.wall)
      floor(p, o, 'paper', -15, 'dYellowS')
      indoors(p, o)
      p.rect(-8, -172, 150, 90, 'yellow').rect(-1, -165, 136, 76, 'ink')
      p.oval(30, -132, 15, 15, null, { w: 2.6 })
      const white = { color: 'white' }
      p.line([[12, -112], [32, -146], [52, -112], [12, -112]], 2.8, { smooth: false, ...white })
      p.line([[70, -146], [92, -149], [120, -145]], 2.8, white).line([[70, -131], [96, -133], [112, -130]], 2.8, white).line([[70, -116], [84, -118], [104, -114]], 2.8, white)
    },
    front(p) {
      // two heads in the front row
      for (const [x, c] of [[34, 'red'], [104, 'blue']]) {
        p.blob([[x - 27, 40], [x - 24, -4], [x, -14], [x + 24, -4], [x + 27, 40]], c, { w: 3 })
        p.oval(x, -30, 19, 19, 'white', { w: 3.2 }).dots([[x + 2, -14], [x + 15, -20], [x + 17, -38], [x + 8, -28]], 'dInk', true)
      }
    },
  },
  counter: {
    sound: 'Ding!',
    pose: 'wave',
    x: -20,
    draw(p, o) {
      wall(p, o, o.wall)
      floor(p, o)
      indoors(p, o)
      shelf(p, -140, -122, 86, ['jar', 'jar', 'pot'])
      shelf(p, 40, -122, 100, ['bottle', 'box', 'jar'])
    },
    front(p) {
      p.rect(-140, -54, 280, 80, 'red')
      p.rect(-148, -62, 296, 11, 'white')
      for (const x of [-104, -52, 0, 52, 104]) p.seg(x, -50, x, 26, 2.4)
      p.dotRect(-140, -50, 280, 14, 'dInk')
      p.rect(64, -84, 46, 22, 'yellow').poly([[68, -84], [74, -104], [100, -104], [106, -84]], 'white', { w: 2.8 })
      p.oval(-84, -66, 13, 8, 'yellow', { w: 2.6 }).oval(-84, -76, 3, 3, 'ink', { w: 0 })
    },
  },
  vehicle: {
    sound: 'Vroom!',
    pose: 'sit',
    x: 4,
    y: -18,
    draw(p, o) {
      wall(p, o, o.wall)
      outdoors(p, o)
      hills(p, o, 'yellow', -46, 26, null)
      trees(p, o)
      floor(p, o, 'paper', -10)
      cloud(p, 110, -178, 0.8)
      under(p, -10, 130, 8)
      p.rect(-122, -168, 104, 144, 'red').dotRect(-120, -54, 100, 28, 'dInk')
      p.poly([[-18, -168], [42, -168], [76, -80], [76, -24], [-18, -24]], 'white')
    },
    front(p) {
      p.fill([[-16, -76], [112, -70], [118, -24], [-16, -24]], 'red')
      p.line([[-17, -77], [70, -77], [112, -68], [118, -46], [118, -24]], 3.2, { smooth: false }).seg(-120, -24, 118, -24, 3.4).seg(-18, -168, -18, -24, 3)
      p.line([[-18, -168], [42, -168], [76, -78]], 3.4, { smooth: false })
      p.seg(-6, -62, 8, -62, 3).rect(-104, -144, 66, 46, 'yellow', { w: 2.8 })
      p.oval(110, -52, 6, 9, 'yellow', { w: 2.4 })
      for (const x of [-82, 72]) p.oval(x, -16, 23, 23, 'ink', { w: 2 }).oval(x, -16, 9, 9, 'white', { w: 2 })
      p.seg(-150, -60, -132, -60, 3).seg(-162, -44, -134, -44, 3).seg(-152, -28, -134, -28, 3)
    },
  },
  field: {
    sound: 'Squelch',
    pose: 'work',
    x: -46,
    draw(p, o) {
      wall(p, o, o.wall)
      p.oval(108, -176, 27, 27, o.wall === 'sun' ? 'red' : 'yellow')
      outdoors(p, o)
      hills(p, o, 'blue', -62, 26, null)
      hills(p, o, 'yellow', -34, 16, 'dRedS', 1)
      cloud(p, -96, -184, 0.8)
      trees(p, o)
      tree(p, 74, -28, 0.95, 'dBlue')
      floor(p, o, 'paper', -14)
    },
    front(p, o) {
      const w = Math.min(o.reach, 320)
      for (let x = 14; x < w; x += 34) {
        if (x > 6) p.line([[x, 4], [x - 3, -9], [x - 11, -16]], 3).line([[x, 4], [x + 3, -11], [x + 11, -17]], 3).line([[x, 4], [x, -20]], 3)
      }
      p.line([[-w, 15], [-w / 2, 12], [0, 16], [w / 2, 13], [w, 16]], 2.6)
    },
    hold: 'spade',
  },
  stage: {
    sound: 'Clap clap',
    pose: 'wave',
    x: 0,
    draw(p, o) {
      const w = all(o)
      p.fill(box(-w, -TALL, w * 2, TALL), 'ink')
      p.fill([[-26, -TALL], [26, -TALL], [96, 8], [-96, 8]], 'yellow', { off: false }).dots([[-26, -TALL], [26, -TALL], [96, 8], [-96, 8]], 'dRedS')
      floor(p, o, 'paper', -12, 'dRedS')
      p.oval(0, 2, 98, 13, 'yellow', { w: 2.6 })
      for (const s of [-1, 1])
        for (let k = 0; k * 34 < o.reach - 116; k++) {
          const x = s * (132 + k * 34)
          p.poly([[x - 18, -TALL], [x + 18, -TALL], [x + 18, -12], [x - 18, -12]], 'red', { w: 2.8, dots: k % 2 ? undefined : 'dInk' })
        }
      p.seg(46, -88, 46, 2, 3.4).seg(32, 3, 60, 3, 3.4).oval(45, -93, 7, 8, 'white', { w: 2.8 })
    },
    front(p, o) {
      for (let x = -Math.ceil(o.reach / 52) * 52 + 26, i = 0; x < o.reach; x += 52, i++) p.oval(x, 27 - (i % 3) * 3, 19, 19, 'ink', { w: 0 })
    },
  },
  kitchen: {
    sound: 'Sizzle',
    pose: 'work',
    x: -58,
    draw(p, o) {
      wall(p, o, o.wall)
      floor(p, o, 'paper', -15, 'dRedS')
      indoors(p, o)
      p.seg(-40, -152, 136, -152, 4)
      for (const [x, c] of [[8, 'blue'], [52, 'red'], [96, 'yellow']]) p.seg(x, -152, x, -132, 3).oval(x, -119, 16, 15, c, { w: 3 })
    },
    front(p) {
      p.rect(4, -56, 124, 66, 'white').rect(18, -42, 60, 36, 'yellow', { dots: 'dRed' }).seg(26, -47, 70, -47, 3.4)
      p.oval(94, -40, 5, 5, 'ink', { w: 0 }).oval(112, -40, 5, 5, 'ink', { w: 0 })
      p.rect(0, -62, 132, 8, 'blue')
      p.rect(28, -88, 48, 26, 'red').seg(24, -89, 80, -89, 4.4).seg(18, -78, 28, -78, 4).seg(76, -78, 86, -78, 4)
      steam(p, 50, -96)
    },
    hold: 'spoon',
  },
  lab: {
    sound: 'Bloop',
    pose: 'think',
    x: -66,
    draw(p, o) {
      wall(p, o, o.wall)
      floor(p, o)
      indoors(p, o)
      shelf(p, 8, -128, 124, ['bottle', 'jar', 'bottle', 'jar'])
    },
    front(p) {
      table(p, 66, 152, 56, 'blue')
      p.poly([[8, -56], [22, -86], [22, -102], [32, -102], [32, -86], [46, -56]], 'white', { w: 2.8 }).dots([[14, -66], [40, -66], [46, -56], [8, -56]], 'dRed')
      for (const [x, y, r] of [[25, -112, 4], [32, -122, 5]]) p.oval(x, y, r, r, 'white', { w: 2.2, k: 6 })
      // microscope
      p.rect(82, -62, 40, 6, 'ink', { w: 0 }).line([[112, -62], [120, -82], [104, -98]], 6).poly([[84, -76], [96, -106], [106, -101], [94, -72]], 'yellow', { w: 2.8 })
    },
  },
  site: {
    sound: 'Clang!',
    pose: 'point',
    x: -62,
    draw(p, o) {
      wall(p, o, o.wall)
      outdoors(p, o)
      trees(p, o, -16)
      // a crane far off, a wall going up close by
      p.seg(-112, -8, -112, -176, 5).seg(-150, -168, -20, -168, 5).line([[-112, -190], [-20, -168]], 2.4).line([[-112, -190], [-150, -168]], 2.4).seg(-112, -168, -112, -190, 4).seg(-34, -168, -34, -140, 2.4)
      p.rect(-46, -140, 24, 10, 'red', { w: 2.4 })
      floor(p, o, 'yellow', -14, 'dRedS')
      for (let row = 0; row < 7; row++) for (let k = 0; k < 4 - (row > 4 ? row - 4 : 0); k++) p.rect(26 + k * 30 + (row % 2 ? 9 : 0), -20 - row * 14, 30, 14, (row * 3 + k) % 4 ? 'red' : 'white', { w: 2 })
    },
    front(p) {
      p.poly([[-126, 10], [-108, -34], [-100, -34], [-82, 10]], 'red', { w: 3 }).poly([[-117, -12], [-112, -24], [-96, -24], [-91, -12]], 'white', { w: 2.4 }).seg(-134, 11, -74, 11, 5)
    },
  },
  library: {
    sound: 'Shhh',
    pose: 'walk',
    x: -40,
    draw(p, o) {
      wall(p, o, 'red')
      const w = Math.min(all(o), 620)
      const colors = ['red', 'white', 'blue', 'yellow', 'white', 'red', 'yellow']
      for (const y of [-196, -136, -76]) {
        for (let x = -w, i = 0; x < w; i++) {
          const b = 9 + ((i * 7 + y) % 5 + 5) % 5
          const h = 34 + (((i * 5 - y) % 4) + 4) % 4 * 4
          p.fill(box(x, y - h, b, h), colors[(i + Math.abs(y)) % 7]).seg(x, y, x, y - h, 2.2).seg(x, y - h, x + b, y - h, 2.2)
          x += b
        }
        p.rect(-w, y, w * 2, 8, 'paper', { w: 2.8 })
      }
      floor(p, o)
      p.seg(64, 2, 84, -210, 4.4).seg(92, 2, 112, -210, 4.4)
      for (let k = 0; k < 7; k++) p.seg(67 + k * 2.6, -26 - k * 28, 95 + k * 2.6, -26 - k * 28, 3.6)
    },
    front(p) {
      ;[['red', 48], ['white', 42], ['blue', 46]].forEach(([c, w], i) => p.rect(-126 + i * 3, -3 - i * 11, w, 11, c, { w: 2.6 }))
    },
  },
  studio: {
    sound: 'Scritch',
    pose: 'work',
    x: -58,
    draw(p, o) {
      wall(p, o, o.wall)
      floor(p, o, 'paper', -15, 'dBlueS')
      indoors(p, o)
      lamp(p, 116, -162)
    },
    front(p) {
      p.seg(46, -140, 16, 6, 4).seg(56, -140, 92, 6, 4).seg(52, -140, 58, -2, 3)
      p.rect(4, -136, 88, 76, 'white', { w: 3.6 })
      p.line([[12, -76], [28, -98], [42, -84], [60, -108], [84, -74]], 3).oval(70, -120, 7, 7, 'red', { w: 2.4 }).dots([[12, -72], [28, -96], [42, -82], [60, -106], [86, -70], [86, -64], [12, -64]], 'dBlue')
      p.rect(0, -60, 98, 7, 'yellow', { w: 2.8 })
      p.rect(106, -24, 22, 28, 'blue').seg(112, -24, 108, -46, 3).seg(117, -24, 118, -50, 3).seg(122, -24, 128, -44, 3)
    },
    hold: 'pencil',
  },
  meeting: {
    sound: 'Hmm…',
    pose: 'point',
    x: -72,
    draw(p, o) {
      wall(p, o, o.wall)
      floor(p, o, 'paper')
      indoors(p, o)
      p.rect(-10, -168, 128, 88, 'white', { w: 3.6 })
      p.rect(6, -112, 16, 24, 'red', { w: 2.2 }).rect(30, -128, 16, 40, 'yellow', { w: 2.2 }).rect(54, -146, 16, 58, 'blue', { w: 2.2 })
      p.line([[82, -148], [94, -151], [108, -147]], 2.6).line([[82, -134], [96, -136], [104, -133]], 2.6).line([[82, -120], [92, -122], [106, -118]], 2.6)
    },
    front(p) {
      for (const [x, c] of [[34, 'yellow'], [102, 'red']]) {
        p.blob([[x - 20, 0], [x - 17, -50], [x, -58], [x + 17, -50], [x + 20, 0]], c, { w: 3 })
        p.oval(x, -72, 17, 17, 'white', { w: 3.2 }).put('eye', `M${x - 13} -74a2.2 2.6 0 1 0 4.4 0a2.2 2.6 0 1 0 -4.4 0ZM${x - 5} -74a2.2 2.6 0 1 0 4.4 0a2.2 2.6 0 1 0 -4.4 0Z`)
      }
      p.rect(-10, -30, 160, 60, 'blue').dotRect(-8, -18, 156, 44, 'dInk')
      papers(p, 34, -30)
      mug(p, 96, -30)
    },
  },
  machine: {
    sound: 'Whirr',
    pose: 'work',
    x: -56,
    draw(p, o) {
      wall(p, o, o.wall)
      floor(p, o, 'paper', -15, 'dBlueS')
      sides(p, o, (x, i) => rack(p, x - 40, i))
      p.line([[-130, -TALL], [-128, -190], [-96, -168], [-92, -120], [-120, -80], [-116, -14]], 4)
    },
    front(p) {
      rack(p, 6, 0)
      rack(p, 90, 1)
      p.line([[8, 4], [-10, 10], [-24, 4], [-46, 12]], 3.6)
    },
    hold: 'spanner',
  },
  warehouse: {
    sound: 'Heave!',
    pose: 'walk',
    x: -70,
    draw(p, o) {
      wall(p, o, o.wall)
      floor(p, o, 'paper', -15, 'dYellowS')
      const w = Math.min(all(o), 620)
      for (let x = -w; x < w; x += 124) {
        boxes(p, x, -80, [[8, 0, 44, 34, 'yellow'], [56, 0, 34, 26, 'red'], [94, 0, 22, 40, 'white']])
        boxes(p, x, -146, [[6, 0, 30, 28, 'blue'], [40, 0, 48, 36, 'yellow'], [92, 0, 26, 24, 'red']])
      }
      for (const y of [-80, -146]) p.rect(-w, y, w * 2, 8, 'white', { w: 2.8 })
      for (let x = -w; x <= w; x += 124) p.rect(x - 4, -200, 8, 200, 'blue', { w: 2.6 })
    },
    front(p) {
      p.line([[-36, -62], [-22, -58], [-14, -4]], 5).seg(-16, -3, 106, -3, 6)
      boxes(p, 0, -6, [[0, 0, 56, 44, 'yellow'], [58, 0, 40, 34, 'red'], [10, -44, 40, 32, 'white']])
      for (const x of [6, 90]) p.oval(x, 5, 9, 9, 'ink', { w: 0 })
    },
  },
}
function rack(p, x, i) {
  p.rect(x, -166, 74, 170, i % 2 ? 'white' : 'blue')
  for (let k = 0; k < 6; k++) {
    const y = -156 + k * 26
    p.rect(x + 8, y, 58, 17, 'white', { w: 2.4 })
    ;[0, 1, 2].forEach((d) => p.oval(x + 17 + d * 10, y + 8.5, 3, 3, ['red', 'yellow', 'ink'][(d + k + i) % 3], { w: 0, k: 6 }))
    p.seg(x + 46, y + 6, x + 60, y + 6, 2).seg(x + 46, y + 11, x + 60, y + 11, 2)
  }
}
export const KIT = Object.keys(SETTINGS)
const OUTSIDE = ['field', 'vehicle', 'site']

// ---------- choosing one ----------

// Checked in this order against a job title, or a project's keywords and name.
const WORDS = [
  ['field', 'landscape|garden|park|farm|forest|ecolog|agri|horticult|botan|nature|outdoor|river|waterfront|geolog|survey|ranger|planting|drainage|environment'],
  ['kitchen', 'bak(e|er|ery|ing)\\b|chef|cook|kitchen|pastry|cater|food|barista|brew'],
  ['ward', 'nurs|doctor|medic|clinic|health|care|surge|therap|dent|pharma|midwi|vet(erinar)?\\b|hospital|patient'],
  ['classroom', 'teach|lectur|tutor|professor|school|educat|train(er|ing)|instructor|coach|classroom'],
  ['vehicle', 'driv(er|ing)|courier|deliver|transport|pilot|truck|taxi|rail|bus\\b|vehicle|travel'],
  ['stage', 'music|sing|actor|actress|theat|danc|perform|stage|comed|speaker|dj\\b|conductor|festival'],
  ['site', 'construct|builder|building|civil|mason|roof|architect|urban|structur|foreman|reuse|restor'],
  ['machine', 'software|develop|programm|engineer|data|devops|system|network|web|cloud|security|machine|mechanic|electric|technician|it\\b|app\\b'],
  ['lab', 'scien|research|chem|bio|physic|lab|analy|pharmac|quality'],
  ['library', 'librar|archiv|histor|curat|museum|book|publish'],
  ['studio', 'design|art(ist)?\\b|illustrat|paint|photo|film|video|animat|creative|draw|sculpt|fashion'],
  ['workbench', 'carpent|craft|joiner|maker|repair|weld|potter|jewel|tailor|furniture|wood|plumb|workshop'],
  ['warehouse', 'warehouse|logistic|supply|stock|storage|inventory|purchas'],
  ['counter', 'shop|store|retail|sales|cashier|waiter|waitress|host|recept|customer|service|bar\\b'],
  ['meeting', 'manag|direct|lead|head|chief|consult|strateg|market|product|founder|ceo|cto|partner|hr\\b|recruit|community|public'],
  ['desk', 'writ|edit|journal|author|account|admin|assist|clerk|secretar|translat|law|legal|financ|bank|policy|office|planner'],
].map(([k, w]) => [k, new RegExp(`(^|[^\\p{L}])(${w})`, 'iu')])

export function chooseSetting(tag, texts, turn) {
  if (SETTINGS[tag]) return tag
  for (const text of texts) {
    if (!text) continue
    const hit = WORDS.find(([, re]) => re.test(text))
    if (hit) return hit[0]
  }
  return KIT[(turn * 5) % KIT.length]
}

// ---------- tools in the hand ----------

function held(p, what, [x, y], frame) {
  const tilt = frame ? 1 : 0
  if (what === 'hammer') p.seg(x - 4, y + 4, x + (tilt ? 20 : 10), y - (tilt ? 4 : 18), 4.4).poly(tilt ? [[x + 15, y - 14], [x + 27, y - 12], [x + 25, y + 8], [x + 14, y + 6]] : [[x - 2, y - 24], [x + 20, y - 26], [x + 21, y - 15], [x - 1, y - 13]], 'blue', { w: 2.6 })
  if (what === 'spade') p.seg(x - 6, y - 18, x + 14, y + 52, 4.4).poly([[x + 8, y + 50], [x + 22, y + 46], [x + 27, y + 66], [x + 19, y + 74], [x + 11, y + 68]], 'white', { w: 2.8 })
  if (what === 'spoon') p.seg(x - 4, y - 8, x + 16, y + 22, 4).oval(x + 18, y + 26, 6, 7, 'yellow', { w: 2.4 })
  if (what === 'pencil') p.poly([[x - 6, y - 8], [x, y - 12], [x + 15, y + 6], [x + 17, y + 13], [x + 10, y + 11]], 'yellow', { w: 2.4 })
  if (what === 'spanner') p.seg(x - 5, y + 6, x + 12, y - 8, 5.6).oval(x + 15, y - 11, 6.5, 6.5, 'white', { w: 3 })
}

// ---------- the other pictures ----------

// Each returns where the head is, so the balloon's tail can find it.
const SHOTS = {
  // at work, in one of the sixteen
  setting(p, o, both) {
    const k = SETTINGS[o.setting]
    k.draw(p, o)
    const pose = o.pose || k.pose
    both((f) =>
      p.at(k.x, k.y || 0, 1, 1, () => {
        const j = drawFigure(p, { pose, frame: f, age: o.age, kid: o.kid })
        if (k.hold && pose === 'work') held(p, k.hold, j.armF[1], f)
      })
    )
    k.front?.(p, o)
    return k.x
  },
  // the setting alone, for wide panels where figures stand in front of it
  empty(p, o) {
    const k = SETTINGS[o.setting]
    k.draw(p, o)
    k.front?.(p, o)
    return 0
  },
  // a room with nothing in it yet
  blank(p, o) {
    wall(p, o, o.wall)
    if (o.wall === 'sun') p.dotRect(-all(o), -96, all(o) * 2, 90, 'dRedS')
    floor(p, o, 'paper', -15)
    return 0
  },
  // the first day: a front door
  door(p, o, both) {
    const outdoor = OUTSIDE.includes(o.setting)
    wall(p, o, o.wall)
    if (outdoor) {
      outdoors(p, o)
      hills(p, o, 'yellow', -52, 24, null, 1)
      trees(p, o)
      tree(p, 128, -14, 1.05)
      floor(p, o, 'paper', -14)
      // a gate
      for (const x of [26, 108]) p.rect(x - 7, -96, 14, 100, 'red').poly([[x - 11, -96], [x, -110], [x + 11, -96]], 'white', { w: 2.8 })
      for (const y of [-74, -48, -22]) p.rect(34, y, 67, 9, 'white', { w: 2.6 })
      p.seg(38, -20, 98, -66, 3.4)
      for (let x = 150; x < o.reach + 40; x += 34) p.rect(x, -60, 9, 62, 'white', { w: 2.4 })
      for (let x = -130; x > -o.reach - 40; x -= 34) p.rect(x, -60, 9, 62, 'white', { w: 2.4 })
    } else {
      const w = all(o)
      const face = o.wall === 'red' ? 'blue' : 'red'
      const right = Math.min(w, 330)
      p.rect(-14, -430, right + 14, 432, face).dotRect(-12, -430, 26, 430, 'dInk')
      if (w > 330) {
        p.rect(330, -270, w - 330, 272, 'yellow')
        for (let x = 360; x < w - 20; x += 96) for (const y of [-226, -128]) windowPane(p, x, y, 54, 62)
        sides(p, { reach: o.reach }, (x, i) => x < 0 && (i % 2 ? tree(p, x, -14, 0.95) : cloud(p, x, -178)))
      }
      for (const y of [-398, -298, -210]) for (const x of [14, 96, 178, 256]) if (x + 50 < right) windowPane(p, x, y, 50, 58)
      p.rect(28, -112, 62, 114, 'yellow').rect(36, -103, 46, 104, 'white').dotRect(39, -100, 40, 44, 'dBlueS').oval(75, -50, 3.6, 3.6, 'ink', { w: 0, k: 6 })
      // awning
      const a = [18, 98]
      p.poly([[a[0], -134], [a[1], -134], [a[1] + 14, -112], [a[0] - 14, -112]], 'white')
      for (let k = 0; k < 3; k++) p.poly([[a[0] + 13 + k * 27, -134], [a[0] + 27 + k * 27, -134], [a[0] + 26 + k * 37, -112], [a[0] + 7 + k * 37, -112]], face === 'red' ? 'blue' : 'red', { w: 2 })
      windowPane(p, 118, -104, 58, 62)
      if (right > 260) windowPane(p, 208, -104, 58, 62)
      floor(p, o, 'paper', -4)
      p.rect(22, -7, 76, 9, 'white', { w: 2.8 })
      p.line([[-w, 16], [-40, 14], [60, 17], [w, 15]], 2.4)
    }
    under(p, -58, 34, 3)
    both((f) => p.at(-58, 0, 1, 1, () => drawFigure(p, { pose: o.pose || 'walk', frame: f, age: o.age, kid: o.kid })))
    return -52
  },
  // hooray: wedges of colour from behind the figure
  burst(p, o, both) {
    const [a, b] = { sun: ['yellow', 'paper'], sea: ['blue', 'paper'], red: ['red', 'yellow'], blue: ['blue', 'yellow'], yellow: ['yellow', 'white'] }[o.wall] || ['yellow', 'paper']
    const w = all(o)
    p.fill(box(-w, -TALL, w * 2, TALL + 60), b)
    const c = [0, -84]
    const N = 15
    for (let i = 0; i < N; i++) {
      const at = (k) => [c[0] + Math.cos(k) * 1000, c[1] + Math.sin(k) * 1000]
      const from = (i / N) * Math.PI * 2 + 0.12 + (p.r() - 0.5) * 0.08
      const to = from + (Math.PI / N) * (0.85 + p.r() * 0.3)
      p.fill([c, at(from), at(to)], a, { off: false })
    }
    for (let i = 0; i < 26; i++) {
      const k = (i / 26) * Math.PI * 2 + p.r() * 0.15
      const near = 118 + p.r() * 34
      p.line([[c[0] + Math.cos(k) * near * 1.15, c[1] + Math.sin(k) * near], [c[0] + Math.cos(k) * (near + 420), c[1] + Math.sin(k) * (near + 420)]], 5, { ends: 0.12 })
    }
    under(p, 0, 40, 10)
    both((f) => p.at(0, 6, 1.04, 1, () => drawFigure(p, { pose: 'cheer', frame: f, age: o.age, kid: o.kid })))
    return 0
  },
  // head and shoulders
  close(p, o, both) {
    wall(p, o, o.wall)
    indoors(p, o)
    p.dotRect(-all(o), -70, all(o) * 2, 110, o.wall === 'sun' ? 'dRed' : 'dInk')
    both((f) => p.at(-8, o.age >= 3 ? 146 : 136, 1.95, 1, () => drawFigure(p, { pose: o.pose || 'think', frame: f, age: o.age, kid: o.kid })))
    return -4
  },
  // black against the sun
  shadow(p, o, both) {
    const w = all(o)
    wall(p, o, o.wall === 'sun' ? 'red' : 'sun')
    p.oval(12, -78, 88, 88, o.wall === 'sun' ? 'yellow' : 'red', { w: 0, k: 14 })
    hills(p, o, 'ink', -14, 12, null)
    sides(p, o, (x, i) => i % 2 && p.at(x, -12, 1, 1, () => p.poly([[-24, 6], [-24, -44], [0, -66], [24, -44], [24, 6]], 'ink', { w: 0 }).rect(-7, -34, 12, 14, 'yellow', { w: 0 })))
    p.fill(box(-w, -6, w * 2, 60), 'ink')
    both((f) => p.at(0, 0, 1, 1, () => drawFigure(p, { pose: 'walk', frame: f, age: o.age, shadow: true })))
    return 8
  },
  // the way to the next panel
  road(p, o, both) {
    wall(p, o, o.wall)
    p.oval(92, -168, 26, 26, o.wall === 'sun' ? 'red' : 'yellow')
    cloud(p, -78, -186, 0.9)
    cloud(p, 40, -214, 0.7)
    outdoors(p, o)
    hills(p, o, 'blue', -58, 22, null)
    hills(p, o, 'yellow', -34, 14, 'dRedS', 1)
    trees(p, o, -16)
    floor(p, o, 'paper', -12)
    for (let x = -Math.ceil(o.reach / 80) * 80; x < o.reach; x += 80) p.poly([[x, 12], [x + 40, 12], [x + 36, 18], [x - 4, 18]], 'ink', { w: 0 })
    under(p, -6, 34, 2)
    both((f) => p.at(-8, 0, 1, 1, () => drawFigure(p, { pose: 'walk', frame: f, age: o.age, kid: o.kid })))
    return 0
  },
  // a place: small roofs along the horizon, and a signpost
  town(p, o, both) {
    wall(p, o, o.wall)
    p.oval(-88, -178, 24, 24, 'yellow')
    cloud(p, 60, -204, 0.85)
    const w = all(o)
    for (let x = -Math.ceil(w / 46) * 46, i = 0; x < w; x += 46, i++) {
      const h = 34 + ((i * 7) % 5) * 11
      const c = ['red', 'white', 'yellow', 'white', 'blue'][i % 5]
      p.rect(x, -28 - h, 42, h + 20, c, { w: 2.6 })
      if (i % 3) p.poly([[x - 3, -28 - h], [x + 21, -48 - h], [x + 45, -28 - h]], c === 'red' ? 'blue' : 'red', { w: 2.6 })
      for (const [wx, wy] of [[9, 10], [25, 10], [9, 28], [25, 28]]) if (wy + 10 < h) p.fill(box(x + wx, -28 - h + wy, 8, 10), 'ink')
    }
    hills(p, o, 'yellow', -26, 8, 'dRedS')
    floor(p, o, 'paper', -10)
    both((f) => p.at(-6, 0, 1, 1, () => drawFigure(p, { pose: o.pose || 'point', frame: f, age: o.age, kid: o.kid })))
    return -2
  },
}

const finish = (ops) => ops.map(({ f, d }) => [f, d])

// One picture as three stacks of coloured outlines: what is behind the figure, the figure twice, what is in front.
export function drawShot(shot, options) {
  const o = { reach: 200, age: 0, wall: 'blue', setting: 'desk', ...options }
  const p = new Pen(o.seed)
  const parts = { a: [], b: [] }
  let behind = []
  const both = (draw) => {
    behind = p.ops
    p.ops = []
    draw(0)
    parts.a = p.ops
    p.ops = []
    draw(1)
    parts.b = p.ops
    p.ops = []
  }
  const head = SHOTS[shot](p, o, both)
  if (shot === 'empty' || shot === 'blank') {
    behind = p.ops
    p.ops = []
  }
  return { back: finish(behind), a: finish(parts.a), b: finish(parts.b), front: finish(p.ops), head }
}

// The figure on its own, to stand in a wide panel, a small picture or the last one.
export function drawAlone({ seed, scale = 1, flip = 1, ...rest }) {
  const one = (frame) => {
    const p = new Pen(seed + frame)
    p.at(0, 0, scale, flip, () => {
      under(p, 0, 36, 3)
      drawFigure(p, { ...rest, frame })
    })
    return finish(p.ops)
  }
  return { a: one(0), b: one(1) }
}

// A small tool for the shelf, on a 64 by 60 board whose floor is the plank.
export const TOOLS = [
  (p) => p.rect(-17, -34, 34, 34, 'white').dotRect(-15, -20, 30, 18, 'dRed').rect(-13, -43, 26, 9, 'yellow', { w: 2.6 }),
  (p) => p.poly([[-15, 0], [-19, -26], [19, -26], [15, 0]], 'blue').seg(-8, -26, -14, -52, 4).seg(1, -26, 2, -56, 4).seg(9, -26, 16, -48, 4),
  (p) => p.rect(-25, -28, 50, 28, 'red').rect(-25, -28, 50, 8, 'white', { w: 2.6 }).line([[-9, -28], [-7, -38], [7, -38], [9, -28]], 4),
  (p) => p.rect(-22, -10, 44, 10, 'blue', { w: 2.6 }).rect(-18, -20, 40, 10, 'white', { w: 2.6 }).rect(-23, -30, 42, 10, 'yellow', { w: 2.6 }).rect(-15, -40, 32, 10, 'red', { w: 2.6 }),
  (p) => p.poly([[-24, 0], [22, 0], [-24, -46]], 'yellow').poly([[-15, -9], [0, -9], [-15, -25]], 'white', { w: 2.6 }),
  (p) => p.seg(-12, 0, -4, -26, 4).seg(12, 0, 4, -26, 4).oval(0, -36, 17, 17, 'white', { w: 3.4 }).dots([[-10, -30], [8, -30], [10, -40], [-6, -42]], 'dBlue', true),
  (p) => p.seg(0, -2, 0, -26, 4.4).rect(-16, -5, 32, 6, 'ink', { w: 0 }).poly([[-10, -50], [10, -50], [20, -26], [-20, -26]], 'red'),
  (p) => p.poly([[-14, 0], [-14, -22], [-6, -34], [-6, -48], [6, -48], [6, -34], [14, -22], [14, 0]], 'white').dots([[-13, -16], [13, -16], [13, -1], [-13, -1]], 'dBlue').rect(-8, -54, 16, 7, 'red', { w: 2.4 }),
  (p) => p.rect(-24, -14, 48, 14, 'yellow').seg(-16, -14, -16, -8, 2.2).seg(-6, -14, -6, -5, 2.2).seg(4, -14, 4, -8, 2.2).seg(14, -14, 14, -5, 2.2).oval(0, -28, 13, 13, 'blue', { w: 3 }).oval(0, -28, 4, 4, 'white', { w: 2.2, k: 6 }),
  (p) => p.poly([[-16, 0], [-13, -18], [13, -18], [16, 0]], 'red').line([[0, -18], [-2, -34], [-15, -44]], 3.4).line([[0, -20], [4, -38], [16, -48]], 3.4).blob([[-15, -42], [-26, -48], [-20, -56], [-10, -50]], 'white', { w: 2.6, dots: 'dBlue' }).blob([[14, -46], [18, -58], [28, -56], [24, -46]], 'white', { w: 2.6, dots: 'dBlue' }),
]
export function drawTool(i, seed) {
  const p = new Pen(seed)
  TOOLS[i % TOOLS.length](p)
  return finish(p.ops)
}
