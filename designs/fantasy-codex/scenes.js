// The six painted backdrops. Each is a sky and five layers of silhouettes, far to near, on a 1600 by 900 sheet.
// The frame covers the middle of the sheet on a wide screen, so the things worth seeing stand at the sides,
// around x 290 and x 1310; on a phone the band above the page is centred on `focus`.
import {
  arches, boat, caps, cloud, courier, crown, dabs, dice, flower, frond, gild, grass, H, house, landform, leaf, line, mill, mix, oval, pine, poly, poplar, rise, road, sheet,
  skyline, stars, streaks, strip, sunburst, tower, tree, W, wall,
} from './brush'

const GOLD = '#e2bd55'
const VELLUM = '#f0e3c4'

// a layer: a gradient for its land, from its skyline down into the mist, and the strokes on it
const layer = (top, bottom, y0, y1, paint) => {
  const s = sheet()
  paint(s)
  return { land: [top, bottom, y0, y1], marks: s.marks }
}
const LAND = 'land'

const greens = (dark, mid, light, gold = GOLD, trunk = '#3a2a1c') => ({ dark, mid, light, gold, trunk })

// a scatter of trees standing on a skyline, back to front
function grove(s, r, f, spots, c, kind, lit) {
  for (const [x, h, sink = 0] of [...spots].sort((a, b) => (a[2] || 0) - (b[2] || 0))) kind(s, r, x, f(x) + sink + 3, h, c, kind === tree ? { lit } : lit)
}
const scatter = (r, x0, x1, count, h0, h1, sink = 0) => Array.from({ length: count }, (_, i) => [x0 + ((x1 - x0) * (i + r.of(0.1, 0.9))) / count, r.of(h0, h1), r.of(0, sink)])

// ---- Hero: a walled town on its hill, at first light ---------------------------------------

function firstLight() {
  const r = dice('first light')
  const lit = -1
  const sky = sheet()
  streaks(sky, r, '#fff0c8', { count: 46, y0: 260, y1: 600, o: 0.3, w: 6 })
  streaks(sky, r, '#33568f', { count: 40, y0: 20, y1: 260, o: 0.2, w: 7 })
  sunburst(sky, 316, 330, 58, '#c08a26', '#fdf0b9', { rays: 40, reach: 4.6, o: 0.6 })
  cloud(sky, r, 1090, 196, 330, '#fbe6c3', '#d9a052', 0.85)
  cloud(sky, r, 1420, 292, 250, '#fbdcb4', '#d9a052', 0.8)
  cloud(sky, r, 140, 180, 240, '#f7e3cc', '#d9a052', 0.65)
  cloud(sky, r, 760, 270, 260, '#fbe2bd', '#d9a052', 0.75)

  const f1 = skyline(r, 520, 95, { waves: 6, sharp: 0.75 })
  const f2 = skyline(r, 585, 60, { waves: 4, sharp: 0.3 })
  const f3 = skyline(r, 640, 34, { waves: 3, lift: rise(1330, 190, 150) })
  const f4 = skyline(r, 742, 34, { waves: 3, lift: rise(230, 260, 60) })
  const f5 = skyline(r, 850, 18, { waves: 3, lift: (x) => 80 * Math.abs((x - 800) / 700) ** 2.2 })
  const stone = { wall: '#ecd6a9', shade: '#a98a70', roof: '#b5402d', roofShade: '#7c2a24', dark: '#4a3526', gold: '#f3d57c', flag: '#2c4a8a' }
  const wood = greens('#24493d', '#3d6f4c', '#7f9f58')

  return {
    sky: ['#3f68a6', '#8fb0cc', '#f3d9a4', '#eeb27a'],
    paint: sky.marks,
    glow: [316, 330, 520, '#ffe9ae'],
    focus: 1290,
    layers: [
      layer('#8f9fc4', '#e6c9ad', 430, 700, (s) => {
        s.fill(LAND, landform(f1, 12))
        caps(s, r, f1, '#f6dfc6', { above: 500, o: 0.7 })
        dabs(s, r, f1, '#6f82b0', { count: 130, to: 120, o: 0.45 })
        gild(s, r, f1, '#f2cf86', { sun: 316, runs: 18, o: 0.7 })
      }),
      layer('#5f80a0', '#c3c0a5', 520, 760, (s) => {
        s.fill(LAND, landform(f2))
        dabs(s, r, f2, '#48698f', { count: 150, to: 130, o: 0.5 })
        dabs(s, r, f2, '#a9bba6', { count: 90, to: 70, o: 0.5 })
        gild(s, r, f2, GOLD, { sun: 316, runs: 20 })
        grove(s, r, f2, scatter(r, 90, 760, 26, 18, 34, 14), greens('#3e6478', '#5b8086', '#92a988'), tree, 1)
        tower(s, 640, f2(640), 26, 74, { ...stone, wall: '#cdbfa6', shade: '#8593a1' }, { windows: 1 })
      }),
      layer('#4e8262', '#a8b182', 480, 800, (s) => {
        s.fill(LAND, landform(f3))
        dabs(s, r, f3, '#2f6350', { count: 170, to: 170, o: 0.5 })
        dabs(s, r, f3, '#a4b96f', { count: 130, to: 120, o: 0.55 })
        s.fill('#ead8a8', road(f3, 1268, { reach: 210, swing: 70, wide: 34, turns: 2.1, side: -1 }), 0.9)
        gild(s, r, f3, GOLD, { sun: 316, runs: 16, x1: 1150 })
        // the town: back row, keep, wall, houses, gate
        const y = (x) => f3(x)
        tower(s, 1246, y(1246) + 6, 34, 108, stone, { lit, windows: 2 })
        tower(s, 1408, y(1408) + 10, 38, 126, stone, { lit, windows: 2, flag: true })
        tower(s, 1326, y(1326) + 10, 62, 178, stone, { lit, windows: 3, teeth: true, roof: 1.25, flag: true })
        tower(s, 1372, y(1372) + 14, 30, 146, stone, { lit, windows: 3, roof: 1.5 })
        house(s, 1284, y(1284) + 8, 40, stone, { side: -1, chimney: true })
        house(s, 1206, y(1206) + 14, 38, stone, { side: 1 })
        house(s, 1430, y(1430) + 24, 40, stone, { side: 1, chimney: true })
        wall(s, 1158, 1262, y(1158) + 24, y(1262) + 26, 30, stone)
        wall(s, 1296, 1476, y(1296) + 26, y(1476) + 24, 30, stone)
        tower(s, 1160, y(1160) + 24, 30, 58, stone, { lit, windows: 1, roof: 1.1 })
        tower(s, 1262, y(1262) + 30, 28, 62, stone, { lit, windows: 1, teeth: true, roof: 0 })
        tower(s, 1296, y(1296) + 30, 28, 62, stone, { lit, windows: 1, teeth: true, roof: 0 })
        tower(s, 1478, y(1478) + 24, 30, 56, stone, { lit, windows: 1, roof: 1.1 })
        s.fill(stone.dark, poly([[1270, f3(1279) + 34], [1270, f3(1279) + 6], [1279, f3(1279) - 4], [1288, f3(1279) + 6], [1288, f3(1279) + 34]]))
        grove(s, r, f3, scatter(r, 420, 1120, 22, 30, 54, 40), wood, tree, lit)
        grove(s, r, (x) => f3(x) + 56, scatter(r, 1150, 1240, 5, 30, 46, 26), wood, tree, lit)
        grove(s, r, (x) => f3(x) + 60, scatter(r, 1330, 1540, 9, 30, 50, 30), wood, tree, lit)
      }),
      layer('#2f5d46', '#1f4437', 660, 900, (s) => {
        s.fill(LAND, landform(f4))
        s.fill('#4f7d4d', strip(f4, 110, 330, 26, 66, 30) + strip(f4, 1080, 1290, 40, 80, -30), 0.8)
        s.fill('#c9a13b', strip(f4, 345, 520, 34, 74, 34) + strip(f4, 1310, 1480, 44, 84, -26), 0.55)
        dabs(s, r, f4, '#6f9a57', { count: 190, to: 130, o: 0.5 })
        dabs(s, r, f4, '#1b3b33', { count: 130, from: 20, to: 170, o: 0.6 })
        gild(s, r, f4, GOLD, { sun: 316, runs: 22 })
        grove(s, r, f4, [[196, 120], [150, 96, 8], [252, 88, 14], [330, 70, 22], [118, 74, 20]], wood, tree, 1)
        grove(s, r, f4, [[1150, 78, 10], [1186, 92, 4], [1228, 70, 16]], wood, tree, lit)
        grove(s, r, f4, [[1396, 118, 8], [1420, 140, 12], [1448, 122, 18]], wood, poplar, lit)
        house(s, 300, f4(300) + 40, 54, stone, { side: 1, chimney: true })
      }),
      layer('#173429', '#0f241e', 760, 900, (s) => {
        const c = greens('#12291f', '#2f5d46', '#7d9f58')
        s.fill(LAND, landform(f5))
        const tall = (x) => 60 + 130 * Math.abs((x - 800) / 700) ** 2
        grass(s, r, 60, 640, H, (x) => tall(x) + 60, c, 90)
        grass(s, r, 960, 1540, H, (x) => tall(x) + 60, c, 90)
        for (const [x, l, a, b] of [[150, 300, -1.75, 0.7], [232, 250, -1.4, 0.8], [1432, 310, -1.4, -0.75], [1352, 240, -1.75, -0.8], [1500, 260, -1.6, -0.4]]) frond(s, r, x, H - 6, l, a, b, c, { pairs: 11 })
        for (let i = 0; i < 26; i++) {
          const x = i % 2 ? r.of(90, 420) : r.of(1180, 1510)
          const y = H - r.of(0.35, 1) * (tall(x) + 40)
          s.line(c.mid, 2, `M${Math.round(x)} ${H}Q${Math.round(x + 6)} ${Math.round((H + y) / 2)} ${Math.round(x)} ${Math.round(y)}`)
          flower(s, x, y, r.of(9, 15), i % 3 ? '#c94f35' : VELLUM, GOLD)
        }
      }),
    ],
  }
}

// ---- Chronicle: the long road, at noon in spring -------------------------------------------

function longRoad() {
  const r = dice('the long road, spring')
  const lit = 1
  const sky = sheet()
  streaks(sky, r, '#eaf3ee', { count: 50, y0: 150, y1: 620, o: 0.28, w: 6 })
  sunburst(sky, 1250, 176, 44, '#d1a02f', '#fff6cf', { rays: 32, reach: 4, o: 0.65 })
  for (const [x, y, w] of [[300, 210, 380], [90, 320, 250], [640, 160, 300], [980, 300, 300], [1470, 330, 320], [500, 370, 240]]) cloud(sky, r, x, y, w, '#f7f3e2', '#9fb6c4', 0.92)

  const f1 = skyline(r, 540, 60, { waves: 5, sharp: 0.45 })
  const f2 = skyline(r, 588, 46, { waves: 4 })
  const f3 = skyline(r, 668, 40, { waves: 3, lift: rise(300, 170, 46) })
  const f4 = skyline(r, 762, 28, { waves: 3, lift: rise(1400, 200, 46) })
  const f5 = skyline(r, 858, 14, { waves: 3, lift: (x) => 60 * Math.abs((x - 800) / 700) ** 2.4 })
  const stone = { wall: '#e9dcb8', shade: '#9aa08c', roof: '#b5402d', roofShade: '#7f2f28', dark: '#3a2a1c', gold: '#f0cd6a', flag: '#c9a13b' }
  const wood = greens('#2f6a48', '#5c9150', '#b6c964')
  const path = '#efdfb2'
  return {
    sky: ['#2c5da6', '#74a5d2', '#cfe0d4', '#eee3b4'],
    paint: sky.marks,
    glow: [1250, 176, 480, '#fff4c4'],
    focus: 330,
    layers: [
      layer('#7ea3c4', '#cfdcc4', 460, 720, (s) => {
        s.fill(LAND, landform(f1, 12))
        dabs(s, r, f1, '#5f8ab4', { count: 130, to: 110, o: 0.45 })
        gild(s, r, f1, '#f4e3a0', { sun: 1250, runs: 14, o: 0.7 })
      }),
      layer('#7fae8c', '#cbd39b', 530, 780, (s) => {
        s.fill(LAND, landform(f2))
        s.fill(path, road(f2, 470, { reach: 120, swing: 60, wide: 16, turns: 2 }) + road(f2, 1160, { reach: 120, swing: 60, wide: 16, turns: 2, side: -1 }), 0.95)
        dabs(s, r, f2, '#588f78', { count: 140, to: 120, o: 0.45 })
        gild(s, r, f2, GOLD, { sun: 1250, runs: 18 })
        grove(s, r, f2, scatter(r, 80, 1500, 40, 16, 32, 18), greens('#4c8671', '#78a77c', '#c2d08a'), tree, lit)
        house(s, 1090, f2(1090) + 6, 26, stone, { side: 1 })
        house(s, 1136, f2(1136) + 8, 22, stone, { side: -1 })
      }),
      layer('#6fa155', '#b9c46f', 590, 830, (s) => {
        s.fill(LAND, landform(f3))
        s.fill('#d7c266', strip(f3, 1210, 1390, 16, 50, 26) + strip(f3, 560, 760, 22, 58, -30), 0.8)
        s.fill('#4d8a50', strip(f3, 1400, 1520, 18, 54, 26) + strip(f3, 420, 545, 18, 54, -26), 0.8)
        s.fill(path, road(f3, 372, { reach: 190, swing: 96, wide: 40, turns: 2.2, side: -1 }), 0.96)
        dabs(s, r, f3, '#4b8449', { count: 190, to: 150, o: 0.45 })
        dabs(s, r, f3, '#cbd77f', { count: 110, to: 90, o: 0.6 })
        gild(s, r, f3, GOLD, { sun: 1250, runs: 18 })
        grove(s, r, f3, [[212, 104, 4], [238, 128, 2], [264, 112, 8], [180, 84, 12]], wood, poplar, lit)
        tower(s, 436, f3(436) + 6, 30, 84, stone, { lit, windows: 2, flag: true })
        house(s, 478, f3(478) + 10, 38, stone, { side: 1, chimney: true })
        arches(s, 1190, 1420, 640, (x) => f3(x) + 66, 3, stone, { thick: 13, lit })
        grove(s, r, f3, [[1168, 70, 24], [1148, 54, 30], [1458, 82, 18], [1490, 64, 24]], wood, tree, lit)
      }),
      layer('#3c7a49', '#2b5c40', 700, 900, (s) => {
        s.fill(LAND, landform(f4))
        s.fill(path, road(f4, 246, { reach: 170, swing: 80, wide: 92, turns: 1.3, side: 1 }) + road(f4, 1322, { reach: 170, swing: 70, wide: 84, turns: 1.3, side: -1 }), 0.96)
        dabs(s, r, f4, '#7fae58', { count: 200, to: 130, o: 0.5 })
        dabs(s, r, f4, '#23523c', { count: 130, from: 16, to: 150, o: 0.55 })
        gild(s, r, f4, GOLD, { sun: 1250, runs: 22 })
        grove(s, r, f4, [[1446, 150, 6], [1490, 116, 18], [1396, 96, 20]], wood, tree, lit)
        grove(s, r, f4, [[130, 112, 8], [168, 88, 18]], wood, tree, lit)
        // milestones beside the road
        for (const [x, y, k] of [[330, 60, 1], [212, 22, 0.7], [1254, 54, 1], [1352, 18, 0.7]]) {
          const b = f4(x) + y
          const m = Math.round
          s.fill('#e9dcb8', `M${m(x - 13 * k)} ${m(b)}L${m(x - 12 * k)} ${m(b - 32 * k)}Q${m(x)} ${m(b - 50 * k)} ${m(x + 12 * k)} ${m(b - 32 * k)}L${m(x + 13 * k)} ${m(b)}Z`)
          s.fill('#a3a488', `M${m(x - 13 * k)} ${m(b)}L${m(x - 12 * k)} ${m(b - 32 * k)}Q${m(x - 8 * k)} ${m(b - 42 * k)} ${m(x - 3 * k)} ${m(b - 41 * k)}L${m(x - 5 * k)} ${m(b)}Z`)
          s.line('#6b5136', 1.8, `M${m(x - 1 * k)} ${m(b - 28 * k)}l${m(8 * k)} 0M${m(x - 1 * k)} ${m(b - 21 * k)}l${m(8 * k)} 0`)
        }
      }),
      layer('#1f4a36', '#14332a', 770, 900, (s) => {
        const c = greens('#173c2d', '#3f7a4a', '#9cbf5e')
        s.fill(LAND, landform(f5))
        const tall = (x) => 60 + 150 * Math.abs((x - 800) / 700) ** 2.4
        grass(s, r, 60, 620, H, tall, c, 80)
        grass(s, r, 980, 1540, H, tall, c, 80)
        for (const [x, l, a, b] of [[128, 250, -1.8, 0.9], [206, 190, -1.4, 0.7], [1470, 260, -1.35, -0.9], [1400, 190, -1.7, -0.6]]) frond(s, r, x, H, l, a, b, c, { pairs: 10, fat: 0.3 })
        for (let i = 0; i < 34; i++) {
          const x = i % 2 ? r.of(90, 480) : r.of(1120, 1510)
          const y = H - r.of(0.4, 1.05) * tall(x)
          s.line(c.mid, 2, `M${Math.round(x)} ${H}L${Math.round(x)} ${Math.round(y)}`)
          flower(s, x, y, r.of(7, 12), ['#f3ead0', '#4c74bd', '#e2bd55'][i % 3], i % 3 === 2 ? '#b5402d' : GOLD)
        }
      }),
    ],
  }
}

// ---- Deeds: a high pass and its bridge, at evening -----------------------------------------

function highPass() {
  const r = dice('high pass, evening 2')
  const lit = 1
  const sky = sheet()
  streaks(sky, r, '#f6c98a', { count: 50, y0: 300, y1: 640, o: 0.35, w: 6 })
  streaks(sky, r, '#16295c', { count: 40, y0: 10, y1: 220, o: 0.28, w: 8 })
  sunburst(sky, 1296, 352, 50, '#e0a63c', '#ffeab0', { rays: 40, reach: 4.4, o: 0.6 })
  cloud(sky, r, 1390, 214, 300, '#e9b48f', '#f3cf7e', 0.7)
  cloud(sky, r, 230, 260, 280, '#a897b4', '#f0c97c', 0.6)
  cloud(sky, r, 700, 200, 330, '#c7a4ab', '#f0c97c', 0.6)
  stars(sky, r, '#f7e2a0', 34, 170)

  const f1 = skyline(r, 420, 210, { waves: 6, sharp: 0.85 })
  const f2 = skyline(r, 545, 130, { waves: 5, sharp: 0.7 })
  const f3 = skyline(r, 690, 40, { waves: 4, sharp: 0.3, lift: (x) => rise(180, 150, 190)(x) + rise(1450, 130, 170)(x) })
  const f4 = skyline(r, 770, 30, { waves: 4, lift: (x) => rise(120, 170, 70)(x) + rise(1500, 170, 80)(x) })
  const f5 = skyline(r, 868, 12, { waves: 3, lift: (x) => 70 * Math.abs((x - 800) / 700) ** 2 })
  const stone = { wall: '#dcc39a', shade: '#75688a', roof: '#a23b30', roofShade: '#5c2636', dark: '#2a2140', glow: '#ffd36b', gold: '#f6d073', flag: '#c9a13b' }
  const fir = greens('#1d3d47', '#2f6157', '#7d9a62')
  return {
    sky: ['#1b2f6b', '#5a72a8', '#d6a487', '#f2c57c'],
    paint: sky.marks,
    glow: [1296, 352, 520, '#ffd58a'],
    focus: 1290,
    layers: [
      layer('#7079ac', '#dfae92', 260, 660, (s) => {
        s.fill(LAND, landform(f1, 10))
        caps(s, r, f1, '#f3d9cf', { above: 440, o: 0.85 })
        dabs(s, r, f1, '#4d5a96', { count: 170, from: 10, to: 220, o: 0.4, len: [12, 36] })
        gild(s, r, f1, '#f9d58d', { sun: 1296, runs: 26, drop: [14, 46], o: 0.8 })
      }),
      layer('#44588f', '#a98c9c', 420, 760, (s) => {
        s.fill(LAND, landform(f2, 10))
        caps(s, r, f2, '#c9bed2', { above: 520, o: 0.75 })
        dabs(s, r, f2, '#2c4078', { count: 190, from: 8, to: 190, o: 0.5, len: [12, 38] })
        gild(s, r, f2, '#eec475', { sun: 1296, runs: 26, drop: [12, 40] })
        grove(s, r, (x) => f2(x) + 90, scatter(r, 80, 1520, 46, 26, 50, 60), greens('#2d4a72', '#3f6480', '#8b9a8c'), pine, lit)
      }),
      layer('#3b4a6e', '#4a5474', 480, 860, (s) => {
        // the bridge comes first: its ends run into the two crags
        arches(s, 300, 1330, 622, () => 820, 8, stone, { thick: 18, lit })
        s.fill(LAND, landform(f3))
        dabs(s, r, f3, '#27345a', { count: 210, from: 6, to: 230, o: 0.55 })
        dabs(s, r, f3, '#8a88a4', { count: 100, to: 120, o: 0.5 })
        gild(s, r, f3, GOLD, { sun: 1296, runs: 26, drop: [12, 38] })
        tower(s, 208, f3(208) + 14, 50, 122, stone, { lit, windows: 3, teeth: true, roof: 1.3, flag: true })
        tower(s, 260, f3(260) + 20, 28, 76, stone, { lit, windows: 1, roof: 1.3 })
        tower(s, 1418, f3(1418) + 14, 44, 108, stone, { lit: -1, windows: 2, roof: 1.4, flag: true })
        tower(s, 1378, f3(1378) + 24, 26, 64, stone, { lit: -1, windows: 1, teeth: true, roof: 0 })
        grove(s, r, f3, [[120, 86, 10], [148, 104, 20], [306, 66, 36], [330, 56, 60], [1300, 60, 40], [1326, 74, 48], [1470, 96, 16], [1500, 80, 30], [1352, 58, 60]], fir, pine, lit)
      }),
      layer('#1f3a4a', '#152a38', 700, 900, (s) => {
        s.fill(LAND, landform(f4))
        dabs(s, r, f4, '#3d6a66', { count: 170, to: 130, o: 0.5 })
        gild(s, r, f4, GOLD, { sun: 1296, runs: 18 })
        grove(s, r, f4, [...scatter(r, 80, 470, 13, 80, 150, 40), ...scatter(r, 1130, 1530, 13, 80, 150, 40), ...scatter(r, 480, 1120, 12, 50, 86, 30)], fir, pine, lit)
      }),
      layer('#0e1c29', '#0a141e', 760, 900, (s) => {
        s.fill(LAND, landform(f5))
        const c = greens('#0c1b26', '#1c3f45', '#5d8060')
        grove(s, r, (x) => f5(x) + 60, [[96, 390], [186, 310, 8], [262, 220, 12], [1516, 400], [1420, 320, 8], [1346, 210, 12]], c, pine, lit)
        gild(s, r, f5, '#c9a13b', { sun: 1296, runs: 12, o: 0.6 })
      }),
    ],
  }
}

// ---- Abilities: the deep wood --------------------------------------------------------------

function deepWood() {
  const r = dice('deep wood')
  const sky = sheet()
  streaks(sky, r, '#fbf4c0', { count: 60, y0: 100, y1: 700, o: 0.25, w: 10 })
  let shafts = ''
  for (const [x, w] of [[180, 70], [380, 40], [560, 90], [900, 60], [1120, 100], [1330, 50]]) shafts += poly([[x + 260, -20], [x + 260 + w, -20], [x + w * 2.4 - 60, 900], [x - 60, 900]])
  sky.fill('#fff6c2', shafts, 0.28)

  // a stand of trunks from top to floor
  const trunks = (s, f, spots, color, shade, gold, o = 1) => {
    let bark = ''
    for (const [x, w, bend = 0] of spots) {
      const b = f(x) + 26
      const R = Math.round
      s.fill(color, `M${R(x - w * 0.9)} ${R(b)}Q${R(x - w * 0.45)} ${R(b - 60)} ${R(x - w * 0.42 + bend * 0.5)} 420L${R(x - w * 0.34 + bend)} -20L${R(x + w * 0.34 + bend)} -20L${R(x + w * 0.42 + bend * 0.5)} 420Q${R(x + w * 0.45)} ${R(b - 60)} ${R(x + w)} ${R(b)}Z`, o)
      s.fill(shade, `M${R(x - w * 0.9)} ${R(b)}Q${R(x - w * 0.45)} ${R(b - 60)} ${R(x - w * 0.42 + bend * 0.5)} 420L${R(x - w * 0.34 + bend)} -20L${R(x - w * 0.12 + bend)} -20L${R(x - w * 0.12 + bend * 0.5)} 420Q${R(x - w * 0.12)} ${R(b - 60)} ${R(x - w * 0.3)} ${R(b)}Z`, o)
      for (let i = 0; i < 16; i++) {
        const y = r.of(0, b - 40)
        const px = x + bend * (1 - y / 840) + r.of(-0.05, 0.32) * w
        bark += `M${R(px)} ${R(y)}q${R(r.of(-4, 4))} ${R(12)} ${R(r.of(-2, 2))} ${R(r.of(20, 46))}`
      }
    }
    s.line(gold, 1.4, bark, 0.7)
  }
  const canopy = (s, c, count, y, size, x0 = 60, x1 = W - 60) => {
    for (let i = 0; i < count; i++) {
      const x = r.of(x0, x1)
      const k = r.of(0.7, 1.2) * size
      s.fill(i % 3 ? c.dark : c.mid, crown(r, x, r.of(-0.3, 1) * y, k * 1.3, k * 0.7, 10))
    }
    let d = ''
    let g = ''
    for (let i = 0; i < count * 12; i++) {
      const m = leaf(r.of(x0, x1), r.of(0, 1.35) * y, r.of(10, 20), r.of(0.6, 2.4), 0.3)
      if (i % 5) d += m
      else g += m
    }
    s.fill(c.light, d, 0.85)
    s.fill(c.gold, g, 0.9)
  }
  const f1 = skyline(r, 640, 20)
  const f2 = skyline(r, 684, 22)
  const f3 = skyline(r, 740, 22, { lift: rise(1280, 160, 30) })
  const f4 = skyline(r, 800, 18)
  const f5 = skyline(r, 868, 14, { lift: (x) => 50 * Math.abs((x - 800) / 700) ** 2 })
  const hut = { wall: '#ead7a6', shade: '#8f8a5e', roof: '#b5402d', roofShade: '#74302a', dark: '#3a2a1c', glow: '#ffd76e', gold: '#f3d57c' }
  return {
    sky: ['#7fa56a', '#c4cf86', '#f2eab0', '#dfd98f'],
    paint: sky.marks,
    glow: [900, 300, 640, '#fffbd2'],
    focus: 1300,
    layers: [
      layer('#a9bf7e', '#d5d693', 620, 780, (s) => {
        trunks(s, f1, Array.from({ length: 26 }, (_, i) => [90 + i * 57 + r.of(-16, 16), r.of(12, 22), r.of(-16, 16)]), '#a6bd80', '#8fae74', '#efe6a0', 0.9)
        s.fill(LAND, landform(f1))
        dabs(s, r, f1, '#8bab6a', { count: 120, to: 100, o: 0.5 })
      }),
      layer('#7fa565', '#a9bd72', 660, 820, (s) => {
        trunks(s, f2, Array.from({ length: 17 }, (_, i) => [100 + i * 88 + r.of(-26, 26), r.of(22, 36), r.of(-22, 22)]), '#6f9a68', '#53805b', '#e7dc8c')
        s.fill(LAND, landform(f2))
        dabs(s, r, f2, '#5c8a56', { count: 150, to: 100, o: 0.5 })
        gild(s, r, f2, '#efe08c', { runs: 16 })
      }),
      layer('#4f8256', '#6f985a', 690, 860, (s) => {
        trunks(s, f3, [[150, 44, 14], [262, 52, -18], [410, 40, 12], [560, 46, -10], [760, 42, 10], [930, 48, -12], [1080, 42, 16], [1180, 40, -14], [1470, 50, 12]], '#4a7450', '#315a44', GOLD)
        s.fill(LAND, landform(f3))
        s.fill('#e9dba6', road(f3, 1262, { reach: 150, swing: 60, wide: 50, turns: 1.6, side: -1 }), 0.9)
        dabs(s, r, f3, '#a9c06a', { count: 150, to: 90, o: 0.55 })
        gild(s, r, f3, GOLD, { runs: 18 })
        house(s, 1262, f3(1262) + 14, 86, hut, { side: 1, chimney: true })
        s.line('#f3ecc8', 5, `M1330 ${Math.round(f3(1262) - 88)}q-18 -30 4 -56t-4 -60`, 0.7)
        // a well
        s.fill('#cfc293', poly([[262, f3(290) + 22], [266, f3(290) - 10], [322, f3(290) - 10], [326, f3(290) + 22]]))
        s.fill('#8f8a5e', poly([[262, f3(290) + 22], [266, f3(290) - 10], [284, f3(290) - 10], [280, f3(290) + 22]]))
        s.line('#3a2a1c', 4, `M270 ${Math.round(f3(290) - 8)}l0 -50M318 ${Math.round(f3(290) - 8)}l0 -50`)
        s.fill('#b5402d', poly([[254, f3(290) - 54], [294, f3(290) - 84], [334, f3(290) - 54]]))
        s.line(GOLD, 2, line([[254, f3(290) - 54], [294, f3(290) - 84], [334, f3(290) - 54]]))
      }),
      layer('#2f5d46', '#234a3a', 760, 900, (s) => {
        const c = greens('#2a5741', '#3f7a4c', '#86a85a')
        trunks(s, f4, [[214, 74, -30], [496, 62, 24], [1100, 64, -26], [1400, 66, 26]], '#2f5a43', '#1d4032', '#d5b14c')
        canopy(s, c, 26, 120, 92)
        s.fill(LAND, landform(f4))
        dabs(s, r, f4, '#7fa85a', { count: 170, to: 90, o: 0.5 })
        gild(s, r, f4, GOLD, { runs: 20 })
        for (let i = 0; i < 18; i++) {
          const x = i % 2 ? r.of(100, 640) : r.of(960, 1500)
          const y = f4(x) + 14
          for (const a of [-2.5, -2, -1.57, -1.1, -0.6]) frond(s, r, x, y, r.of(46, 86), a, a < -1.57 ? -0.7 : 0.7, c, { pairs: 7, w: 2 })
        }
      }),
      layer('#12291f', '#0c1d17', 780, 900, (s) => {
        const c = greens('#10261d', '#23503b', '#5f8a4c')
        trunks(s, f5, [[96, 150, -30], [1512, 156, 30]], '#142e24', '#0c1f18', '#c9a13b')
        canopy(s, c, 13, 70, 96, 40, 460)
        canopy(s, c, 13, 70, 96, 1140, 1560)
        s.fill(LAND, landform(f5))
        for (const x of [170, 262, 372, 1240, 1346, 1440]) for (const a of [-2.7, -2.2, -1.75, -1.35, -0.9, -0.45]) frond(s, r, x, H - 10, r.of(110, 190), a, a < -1.57 ? -0.8 : 0.8, c, { pairs: 10, w: 3 })
        // toadstools
        for (const [x, k] of [[318, 1], [350, 0.7], [1292, 1], [1262, 0.65]]) {
          const y = f5(x) + 14
          const R = Math.round
          s.fill(VELLUM, poly([[x - 5 * k, y], [x - 4 * k, y - 34 * k], [x + 4 * k, y - 34 * k], [x + 6 * k, y]]))
          s.fill('#b5402d', `M${R(x - 24 * k)} ${R(y - 30 * k)}Q${R(x)} ${R(y - 78 * k)} ${R(x + 24 * k)} ${R(y - 30 * k)}Q${R(x)} ${R(y - 22 * k)} ${R(x - 24 * k)} ${R(y - 30 * k)}Z`)
          s.fill(VELLUM, oval(x - 8 * k, y - 42 * k, 3) + oval(x + 6 * k, y - 46 * k, 3) + oval(x + 12 * k, y - 36 * k, 2))
        }
      }),
    ],
  }
}

// ---- Origin: a village at harvest ----------------------------------------------------------

function harvest() {
  const r = dice('harvest home')
  const lit = 1
  const sky = sheet()
  streaks(sky, r, '#fff0c0', { count: 56, y0: 180, y1: 640, o: 0.35, w: 7 })
  streaks(sky, r, '#b5402d', { count: 30, y0: 10, y1: 240, o: 0.16, w: 8 })
  sunburst(sky, 1310, 410, 62, '#c8842a', '#fff1b8', { rays: 44, reach: 4.2, o: 0.6 })
  for (const [x, y, w] of [[260, 170, 340], [620, 250, 260], [980, 150, 320], [1420, 220, 300]]) cloud(sky, r, x, y, w, '#fbdca6', '#d08a3e', 0.75)
  // geese
  let geese = ''
  for (let i = 0; i < 9; i++) {
    const k = i - 4
    geese += `M${400 + Math.abs(k) * 22 + (k > 0 ? 10 : 0)} ${300 + k * 13}q8 -9 14 0q7 -8 15 -1`
  }
  sky.line('#5a3a2a', 3, geese)

  const f1 = skyline(r, 560, 50, { waves: 4 })
  const f2 = skyline(r, 606, 40, { waves: 4 })
  const f3 = skyline(r, 672, 34, { waves: 3, lift: rise(296, 150, 62) })
  const f4 = skyline(r, 764, 24, { waves: 3, lift: rise(1360, 220, 34) })
  const f5 = skyline(r, 862, 12, { waves: 3, lift: (x) => 40 * Math.abs((x - 800) / 700) ** 2 })
  const stone = { wall: '#f3e2b6', shade: '#b98f68', roof: '#a8392a', roofShade: '#6f2622', dark: '#4a2c1c', gold: '#ffe08a', cloth: '#fbeecb' }
  const thatch = { ...stone, roof: '#c98f35', roofShade: '#8d5a22' }
  const red = greens('#9c3f26', '#c7642e', '#eda84a', '#ffd873')
  const amber = greens('#b0702a', '#d59a37', '#f3cc67', '#fff0a8')
  return {
    sky: ['#c4693f', '#e8a65a', '#f8d68c', '#fbeab8'],
    paint: sky.marks,
    glow: [1310, 410, 560, '#fff3bf'],
    focus: 330,
    layers: [
      layer('#c99a86', '#f3cf97', 490, 740, (s) => {
        s.fill(LAND, landform(f1))
        dabs(s, r, f1, '#a87678', { count: 130, to: 110, o: 0.4 })
        gild(s, r, f1, '#ffe7a2', { sun: 1310, runs: 18, o: 0.8 })
      }),
      layer('#b9814c', '#e6b765', 560, 800, (s) => {
        s.fill(LAND, landform(f2))
        s.fill('#8a8a4c', strip(f2, 120, 300, 16, 40, 20) + strip(f2, 640, 860, 18, 44, -22) + strip(f2, 1120, 1260, 14, 40, 20), 0.7)
        s.fill('#eac268', strip(f2, 320, 520, 16, 42, 20) + strip(f2, 880, 1060, 18, 44, -20) + strip(f2, 1280, 1470, 16, 44, 20), 0.85)
        dabs(s, r, f2, '#955d3a', { count: 130, to: 110, o: 0.45 })
        gild(s, r, f2, '#ffe08a', { sun: 1310, runs: 20 })
        grove(s, r, f2, scatter(r, 80, 1520, 44, 18, 34, 16), greens('#8f5a34', '#b97a3c', '#e8b659', '#ffe08a'), tree, lit)
      }),
      layer('#a9793a', '#d9a94e', 600, 840, (s) => {
        s.fill(LAND, landform(f3))
        for (let i = 0; i < 7; i++) s.fill(i % 2 ? '#8d4a2b' : '#dcae4c', strip(f3, 1040 + i * 66, 1100 + i * 66, 10, 74, -90 + i * 26), 0.85)
        s.fill('#f6e2ae', road(f3, 372, { reach: 170, swing: 66, wide: 32, turns: 2, side: 1 }), 0.95)
        dabs(s, r, f3, '#7d4a2a', { count: 160, to: 140, o: 0.45 })
        dabs(s, r, f3, '#f0cb6c', { count: 110, to: 90, o: 0.6 })
        gild(s, r, f3, '#ffe08a', { sun: 1310, runs: 14 })
        mill(s, 262, f3(262) + 8, 168, stone, 0.4)
        house(s, 372, f3(372) + 16, 46, thatch, { side: 1, chimney: true })
        house(s, 176, f3(176) + 26, 44, stone, { side: 1 })
        house(s, 442, f3(442) + 26, 42, stone, { side: 1 })
        grove(s, r, f3, [[136, 74, 14], [318, 58, 20], [500, 70, 18], [536, 56, 24], [700, 60, 12], [980, 66, 10]], red, tree, lit)
        grove(s, r, f3, [[1010, 80, 12], [1500, 86, 6]], amber, tree, lit)
      }),
      layer('#8f4a28', '#6a3522', 700, 900, (s) => {
        s.fill(LAND, landform(f4))
        s.fill('#d9a43f', strip(f4, 100, 460, 34, 96, 40), 0.85)
        dabs(s, r, f4, '#d58a3b', { count: 200, to: 130, o: 0.5 })
        dabs(s, r, f4, '#5a2a1e', { count: 120, from: 14, to: 150, o: 0.5 })
        gild(s, r, f4, '#f3c765', { sun: 1310, runs: 20 })
        house(s, 1290, f4(1290) + 22, 86, stone, { side: 1, chimney: true })
        house(s, 1424, f4(1424) + 34, 66, thatch, { side: 1 })
        s.line('#fff2d0', 6, `M1348 ${Math.round(f4(1290) - 88)}q-22 -34 4 -66t-2 -78`, 0.65)
        grove(s, r, f4, [[1222, 132, 14], [1500, 158, 10]], red, tree, lit)
        grove(s, r, f4, [[1186, 92, 24], [1466, 96, 26]], amber, tree, lit)
        // stooks of corn
        for (const [x, y, k] of [[160, 70, 1], [246, 54, 0.85], [336, 72, 1], [420, 56, 0.8]]) {
          const b = f4(x) + y
          const R = Math.round
          s.fill('#b67a2b', `M${R(x - 30 * k)} ${R(b)}Q${R(x - 6 * k)} ${R(b - 34 * k)} ${R(x - 22 * k)} ${R(b - 66 * k)}L${R(x + 22 * k)} ${R(b - 66 * k)}Q${R(x + 6 * k)} ${R(b - 34 * k)} ${R(x + 30 * k)} ${R(b)}Z`)
          let g = ''
          for (let i = -4; i <= 4; i++) g += `M${R(x + i * 6 * k)} ${R(b - 2)}Q${R(x + i * 1.6 * k)} ${R(b - 34 * k)} ${R(x + i * 5.4 * k)} ${R(b - 72 * k)}`
          s.line('#ffdf86', 1.8, g)
          s.line('#6a3522', 3, `M${R(x - 11 * k)} ${R(b - 36 * k)}L${R(x + 11 * k)} ${R(b - 36 * k)}`)
        }
      }),
      layer('#4a2319', '#321712', 790, 900, (s) => {
        s.fill(LAND, landform(f5))
        const c = greens('#4a2319', '#a8642a', '#f0c25a', '#ffe08a')
        const tall = (x) => 70 + 120 * Math.abs((x - 800) / 700) ** 2
        for (let i = 0; i < 46; i++) {
          const x = i % 2 ? r.of(70, 520) : r.of(1080, 1530)
          frond(s, r, x, H + 6, tall(x) * r.of(0.8, 1.5), r.of(-1.8, -1.34), r.of(-0.5, 0.5), i % 3 ? { ...c, mid: '#d99a3c' } : c, { pairs: 12, leafLen: 0.12, fat: 0.3, open: 0.5, w: 2 })
        }
        grass(s, r, 60, 1540, H, () => 60, { ...c, mid: '#8d4a2b' }, 120)
        for (let i = 0; i < 12; i++) {
          const x = i % 2 ? r.of(100, 460) : r.of(1140, 1500)
          flower(s, x, H - r.of(0.3, 0.8) * tall(x), r.of(8, 13), '#c94f35', '#2a120d')
        }
      }),
    ],
  }
}

// ---- Allies: a harbour at night, with letters on the wing ----------------------------------

function harbour() {
  const r = dice('harbour, letters 1')
  const lit = -1
  const sky = sheet()
  streaks(sky, r, '#6f86c0', { count: 46, y0: 200, y1: 620, o: 0.2, w: 7 })
  streaks(sky, r, '#0a1433', { count: 34, y0: 0, y1: 200, o: 0.35, w: 9 })
  stars(sky, r, '#f4dc97', 130, 470)
  // the moon: a disc with fine rings of gold
  sky.fill('#fbf0c9', oval(306, 226, 56))
  sky.fill('#e9d5a0', oval(290, 212, 12) + oval(324, 242, 16) + oval(316, 204, 7), 0.7)
  sky.line('#d9b355', 1.8, oval(306, 226, 66) + oval(306, 226, 80) + oval(306, 226, 100), 0.7)
  cloud(sky, r, 1240, 190, 320, '#5a70ac', '#d9b86a', 0.55)
  cloud(sky, r, 560, 340, 300, '#5a70ac', '#d9b86a', 0.5)

  const f1 = skyline(r, 590, 46, { waves: 5, sharp: 0.3 })
  const f3 = skyline(r, 700, 10, { waves: 3, lift: (x) => rise(1400, 210, 120)(x) - rise(720, 330, 90)(x) })
  const f4 = skyline(r, 800, 8, { waves: 3, lift: (x) => rise(190, 170, 110)(x) - rise(900, 420, 70)(x) })
  const f5 = skyline(r, 880, 8, { waves: 3, lift: (x) => 40 * Math.abs((x - 800) / 700) ** 2 })
  const stone = { wall: '#8693bd', shade: '#3d4c80', roof: '#7d3540', roofShade: '#4a2338', dark: '#141d3c', glow: '#ffd36b', gold: '#e9c469', flag: '#b5402d' }
  const near = { ...stone, wall: '#6b78a4', shade: '#2b3764' }
  const wood = greens('#16294a', '#2a4a62', '#5d7f78', '#cba74d')
  const sea = (s, y0, y1, color, count, o) => {
    let d = ''
    for (let i = 0; i < count; i++) {
      const y = y0 + (y1 - y0) * r()
      const l = r.of(16, 70) * (0.5 + (y - y0) / (y1 - y0))
      d += `M${Math.round(r.of(20, W - 80))} ${Math.round(y)}q${Math.round(l / 2)} ${Math.round(r.of(-5, -2))} ${Math.round(l)} 0`
    }
    s.line(color, 2.4, d, o)
  }
  const shimmer = (s, x, y0, y1, w, color, o) => {
    let d = ''
    for (let y = y0; y < y1; y += 9) {
      const l = w * (0.4 + ((y - y0) / (y1 - y0)) * 1.1) * r.of(0.4, 1)
      d += `M${Math.round(x - l / 2 + r.of(-8, 8))} ${Math.round(y)}l${Math.round(l)} 0`
    }
    s.line(color, 3, d, o)
  }
  const flat = (y) => `M0 960L0 ${y + 200}L70 ${y}L${W - 70} ${y}L${W} ${y + 200}L${W} 960Z`
  const bird = { body: '#f6ecd0', wing: '#c3cbe4', gold: '#d9b355', letter: '#fff6dc', seal: '#b5402d' }
  return {
    sky: ['#0d1a3f', '#2c4a8a', '#6a7db4', '#b7a9b4'],
    paint: sky.marks,
    glow: [306, 226, 420, '#8fa3dc'],
    focus: 1330,
    layers: [
      layer('#4a5f9c', '#8c93b8', 530, 700, (s) => {
        s.fill(LAND, landform(f1))
        dabs(s, r, f1, '#33477f', { count: 120, to: 90, o: 0.45 })
        gild(s, r, f1, '#c9b06a', { sun: 306, runs: 14, o: 0.6 })
        let lamps = ''
        for (let i = 0; i < 34; i++) {
          const x = r.of(90, 1510)
          lamps += oval(x, f1(x) + r.of(10, 50), 2)
        }
        s.fill('#ffd36b', lamps)
      }),
      layer('#33508f', '#1c3263', 640, 900, (s) => {
        s.fill(LAND, flat(642))
        sea(s, 650, 860, '#5f7cba', 190, 0.6)
        sea(s, 650, 860, '#182a56', 120, 0.55)
        shimmer(s, 330, 650, 880, 90, '#f7e2a0', 0.8)
        boat(s, 560, 700, 62, { dark: '#14204a', cloth: '#e9dcb8', clothShade: '#a9a2b4', gold: '#e9c469' }, 1)
        boat(s, 1010, 690, 46, { dark: '#14204a', cloth: '#b5402d', clothShade: '#7c2f3a', gold: '#e9c469' }, -1)
      }),
      layer('#2a3f74', '#1c2d58', 580, 860, (s) => {
        s.fill(LAND, landform(f3))
        dabs(s, r, f3, '#3f588f', { count: 130, to: 130, o: 0.5 })
        gild(s, r, f3, '#d9b86a', { sun: 306, runs: 12, x0: 1080, o: 0.7 })
        // the town climbs the hill
        const at = (x, k) => f3(x) + k
        tower(s, 1412, at(1412, 6), 46, 150, stone, { lit, windows: 4, teeth: true, roof: 1.3, flag: true })
        for (const [x, k, w, side] of [[1330, 10, 44, 1], [1470, 12, 44, 1], [1262, 14, 42, 1], [1376, 40, 48, 1], [1296, 48, 46, 1], [1450, 50, 50, 1], [1216, 36, 42, 1], [1160, 30, 38, 1], [1340, 84, 54, 1], [1240, 78, 50, 1], [1430, 96, 56, 1], [1500, 82, 48, 1]]) house(s, x, at(x, k), w, x % 4 ? stone : { ...stone, roof: '#3c4f86', roofShade: '#273768' }, { side, chimney: x % 3 === 0 })
        shimmer(s, 1290, at(1290, 0) + 130, 880, 160, '#ffd36b', 0.4)
      }),
      layer('#1d2f5c', '#131f42', 690, 900, (s) => {
        s.fill(LAND, landform(f4))
        dabs(s, r, f4, '#34508a', { count: 130, to: 120, o: 0.5 })
        gild(s, r, f4, '#d9b86a', { sun: 306, runs: 16, o: 0.75 })
        // the light at the harbour mouth
        const y = f4(196)
        s.fill('#ffd98a', poly([[196, y - 208], [1560, y - 420], [1560, y - 130]]), 0.13)
        s.fill('#ffd98a', poly([[196, y - 206], [-40, y - 250], [-40, y - 170]]), 0.16)
        tower(s, 196, y + 12, 52, 190, near, { lit: 1, windows: 3, teeth: true, roof: 0 })
        s.fill('#ffe7a6', poly([[180, y - 198], [180, y - 222], [212, y - 222], [212, y - 198]]))
        s.line('#e9c469', 2.4, `M180 ${Math.round(y - 198)}l0 -26M196 ${Math.round(y - 198)}l0 -26M212 ${Math.round(y - 198)}l0 -26`)
        s.fill('#7d3540', poly([[172, y - 222], [196, y - 254], [220, y - 222]]))
        house(s, 268, f4(268) + 14, 56, near, { side: 1, chimney: true })
        grove(s, r, f4, [[120, 80, 14], [94, 64, 26], [356, 60, 22]], wood, tree, 1)
        boat(s, 1150, 838, 130, { dark: '#0e1734', cloth: '#d9cca8', clothShade: '#7f85a4', gold: '#e9c469' }, -1)
      }),
      layer('#0b132c', '#070d20', 800, 900, (s) => {
        s.fill(LAND, landform(f5))
        const c = greens('#0b142c', '#1d3454', '#47687a', '#c9a13b')
        const tall = (x) => 50 + 140 * Math.abs((x - 800) / 700) ** 2
        grass(s, r, 60, 560, H, tall, c, 80)
        grass(s, r, 1040, 1540, H, tall, c, 80)
        for (const [x, l, a, b] of [[126, 270, -1.75, 0.8], [1474, 280, -1.4, -0.8], [1420, 190, -1.7, -0.5]]) frond(s, r, x, H, l, a, b, c, { pairs: 10 })
        courier(s, 1180, 300, 108, bird, -1)
        courier(s, 1356, 206, 66, bird, -1)
        courier(s, 372, 410, 72, bird, 1)
      }),
    ],
  }
}

// what lies below each picture, where the page is taller than the painting
export const GROUND = { hero: '#0f241e', work: '#14332a', projects: '#0a141e', skills: '#0c1d17', education: '#321712', contact: '#070d20' }

export const SCENES = { hero: firstLight, work: longRoad, projects: highPass, skills: deepWood, education: harvest, contact: harbour }

// ---- small painted pictures, one per project -----------------------------------------------

const HOURS = [
  { sky: ['#3f68a6', '#f3d9a4'], far: '#8f9fc4', mid: '#4e8262', near: '#24493d', sun: '#fdf0b9' },
  { sky: ['#1b2f6b', '#e3a77f'], far: '#6d78ab', mid: '#3b4f78', near: '#1a3140', sun: '#ffe1a0' },
  { sky: ['#c4693f', '#f8dc98'], far: '#c79a82', mid: '#a9793a', near: '#6a3522', sun: '#fff1b8' },
  { sky: ['#0d1a3f', '#6a7db4'], far: '#4a5f9c', mid: '#2a3f74', near: '#131f42', sun: '#fbf0c9' },
  { sky: ['#2c5da6', '#dbe6cf'], far: '#7ea3c4', mid: '#6fa155', near: '#2b5c40', sun: '#fff6cf' },
]

// A landscape in a small square of 300 by 300, painted from the project's own name and place in the list.
export function miniature(name, i) {
  const r = dice(`${name} ${i}`)
  const c = HOURS[i % HOURS.length]
  const s = sheet()
  const night = i % 5 === 3
  const lit = r() > 0.5 ? 1 : -1
  const sx = 150 + lit * r.of(46, 64)
  const sy = r.of(62, 92)
  if (night) {
    s.fill(c.sun, oval(sx, sy, 19))
    s.line(GOLD, 1.4, oval(sx, sy, 25) + oval(sx, sy, 33), 0.8)
  } else sunburst(s, sx, sy, 17, GOLD, c.sun, { rays: 24, reach: 3.6, o: 0.75 })
  if (night) stars(s, r, '#f4dc97', 26, 130)
  const wave = (base, amp) => {
    const p = r.of(0, 6)
    const q = r.of(0, 6)
    return (x) => base - amp * (Math.sin(x / 46 + p) * 0.6 + Math.sin(x / 21 + q) * 0.3)
  }
  const land = (f) => {
    const pts = []
    for (let x = -10; x <= 310; x += 8) pts.push([x, f(x)])
    return poly([[-10, 320], ...pts, [310, 320]])
  }
  const opt = { x0: 0, x1: 300, len: [8, 24], w: 2 }
  const f1 = wave(150, 24)
  const f2 = wave(196, 14)
  const f3 = wave(248, 8)
  const stone = { wall: mix('#f0dcae', c.mid, night ? 0.45 : 0.1), shade: mix('#a98a70', c.mid, 0.4), roof: '#b5402d', roofShade: '#7c2a24', dark: '#3a2a1c', glow: night || i % 5 === 1 ? '#ffd36b' : '', gold: '#f3d57c', flag: '#c9a13b', cloth: VELLUM }
  const wood = greens(mix(c.near, '#2f5d46', 0.4), mix(c.mid, '#4f8a50', 0.4), mix(c.mid, '#e2bd55', 0.45))
  s.fill(c.far, land(f1))
  dabs(s, r, f1, mix(c.far, '#ffffff', 0.3), { ...opt, count: 26, to: 40 })
  gild(s, r, f1, GOLD, { ...opt, sun: sx, runs: 5, drop: [6, 14], w: 1.2, o: 0.8 })
  s.fill(c.mid, land(f2))
  dabs(s, r, f2, mix(c.mid, '#ffffff', 0.25), { ...opt, count: 30, to: 44 })
  const x = 300 - sx
  const kind = Math.floor(r() * 5)
  if (kind === 0) {
    tower(s, x, f2(x) + 6, 34, 78, stone, { lit, teeth: true, roof: 1.2, flag: true })
    tower(s, x + 32, f2(x + 32) + 8, 22, 46, stone, { lit, windows: 1 })
  } else if (kind === 1) mill(s, x, f2(x) + 6, 96, stone, r.of(0.1, 1))
  else if (kind === 2) arches(s, 20, 280, f2(150) - 26, (u) => f2(u) + 26, 4, stone, { thick: 9, lit })
  else if (kind === 3) {
    house(s, x, f2(x) + 8, 46, stone, { side: 1, chimney: true })
    house(s, x - 54, f2(x - 54) + 10, 34, stone, { side: 1 })
  } else {
    s.fill('#efdfb2', road(f2, x, { reach: 70, swing: 26, wide: 26, turns: 2 }), 0.95)
    tower(s, x + 26, f2(x + 26) + 6, 22, 52, stone, { lit, windows: 1, flag: true })
  }
  s.fill(c.near, land(f3))
  dabs(s, r, f3, wood.mid, { ...opt, count: 30, to: 30 })
  gild(s, r, f3, GOLD, { ...opt, sun: sx, runs: 4, drop: [6, 12], w: 1.2 })
  const paint = r() > 0.5 ? tree : pine
  for (const [tx, th] of [[sx - 26, 84], [sx + 12, 104], [sx + 44, 70]]) paint(s, r, tx, f3(tx) + 10, th, wood, paint === tree ? { lit } : lit)
  return { sky: c.sky, marks: s.marks }
}
