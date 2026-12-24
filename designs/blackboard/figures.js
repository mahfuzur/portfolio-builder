// Diagrams for the board. Every figure is a function of its box in CSS pixels, so a narrow
// board composes it again. It returns a list of marks in the order a hand would make them.
//   { d, c, w }                    a stroke (SVG path, M L C only)
//   { t, x, y, s, c, a }           a written label (a: 0 left, .5 centre, 1 right)

const line = (x1, y1, x2, y2, c, w) => ({ d: `M${x1} ${y1}L${x2} ${y2}`, c, w })
const path = (d, c, w) => ({ d, c, w })
const label = (t, x, y, s = 20, c, a = 0) => ({ t, x, y, s, c, a })

export const circle = (x, y, r, c, w) => {
  const k = r * 0.56
  const o = r * 0.08 // the hand closes a circle a little past where it began
  return path(
    `M${x + o} ${y - r}C${x - k} ${y - r - o / 3} ${x - r} ${y - k} ${x - r} ${y}C${x - r} ${y + k} ${x - k} ${y + r} ${x} ${y + r}C${x + k} ${y + r} ${x + r} ${y + k} ${x + r} ${y}C${x + r} ${y - k} ${x + k} ${y - r} ${x - o * 1.5} ${y - r + o / 2}`,
    c,
    w
  )
}

const arrow = (x1, y1, x2, y2, bend = 0, c, w) => {
  const dx = x2 - x1
  const dy = y2 - y1
  const len = Math.hypot(dx, dy) || 1
  const nx = -dy / len
  const ny = dx / len
  const c1 = [x1 + dx * 0.33 + nx * bend, y1 + dy * 0.33 + ny * bend]
  const c2 = [x1 + dx * 0.67 + nx * bend, y1 + dy * 0.67 + ny * bend]
  const a = Math.atan2(y2 - c2[1], x2 - c2[0])
  const h = 13
  const p = (o) => `${x2 - Math.cos(a + o) * h} ${y2 - Math.sin(a + o) * h}`
  return [path(`M${x1} ${y1}C${c1.join(' ')} ${c2.join(' ')} ${x2} ${y2}`, c, w), path(`M${p(0.5)}L${x2} ${y2}L${p(-0.5)}`, c, w)]
}

const dashes = (x1, y1, x2, y2, c, w, n = 8) =>
  Array.from({ length: n }, (_, i) => {
    const a = i / n
    const b = (i + 0.55) / n
    return line(x1 + (x2 - x1) * a, y1 + (y2 - y1) * a, x1 + (x2 - x1) * b, y1 + (y2 - y1) * b, c, w)
  })

// ---------- the library: small generic drawings, each on a 100 x 100 square ----------
// words: what calls for this figure. Five letters or more match the start of a word, and failing that
// any part of one; shorter ones match a whole word, give or take an ending ("cook": cooks, cooking).

const tick = (x, y, s, w = 4) => path(`M${x} ${y}L${x + s * 0.35} ${y + s * 0.4}L${x + s} ${y - s * 0.55}`, 'yellow', w)
const bricks = [[8, 72], [38, 72], [68, 72], [23, 54], [53, 54], [8, 36]]
const cog = (cx, cy, r, teeth, turn = 0) =>
  'M' +
  Array.from({ length: teeth * 4 + 1 }, (_, i) => {
    const a = turn + ((i + 0.5) / (teeth * 4)) * Math.PI * 2
    const k = i % 4 < 2 ? r : r * 0.76
    return `${(cx + Math.cos(a) * k).toFixed(1)} ${(cy + Math.sin(a) * k).toFixed(1)}`
  }).join('L')

const LIBRARY = {
  checklist: {
    words: 'list plan planni check test quality audit manag organi schedul admin assess review coordinat',
    marks: [
      path('M16 6L17 94L84 93L84 24L66 6L12 7', 'white', 4),
      path('M66 7L67 24L84 24', 'white', 3),
      ...[30, 52, 74].flatMap((y, i) => [path(`M26 ${y - 5}L26 ${y + 6}L37 ${y + 6}L37 ${y - 4}L25 ${y - 5}`, 'white', 2.5), line(46, y + 1, [70, 75, 62][i], y, 'white', 3)]),
      ...[30, 52, 74].map((y) => tick(27, y, 13)),
    ],
  },
  blocks: {
    words: 'build built block brick stack construct model system modul framework structure masonry assembl platform',
    marks: [
      line(0, 92, 100, 91, 'white', 4),
      ...bricks.map(([x, y]) => path(`M${x} ${y - 1}L${x + 0.5} ${y + 15}L${x + 26} ${y + 15}L${x + 26} ${y}L${x - 2} ${y}`, 'white', 3)),
      path('M52 14L55 31L82 26L79 9L50 14', 'yellow', 4),
      path('M66 34C67 38 67 42 66 47M61 42L66 48L71 42', 'yellow', 3),
    ],
  },
  magnifier: {
    words: 'research search inspect investigat analy audit find discover detect forensic explor stud survey seo',
    marks: [
      ...[14, 31, 48, 65, 82].map((y, i) => line(4 + (i % 3) * 7, y, i % 2 ? 84 : 66, y, 'white', 2.5)),
      circle(55, 44, 27, 'yellow', 5),
      path('M75 64L97 88', 'yellow', 8),
      path('M43 45L52 55L68 32', 'yellow', 5),
    ],
  },
  scales: {
    words: 'law legal justice fair balance balancin compar policy polic ethic rights court negotiat complian equal weigh',
    marks: [
      path('M50 10L50 90', 'white', 4),
      line(28, 92, 72, 91, 'white', 4),
      line(14, 27, 87, 19, 'white', 4),
      path('M14 27L3 58M14 27L27 57', 'white', 2.5),
      path('M0 58C6 74 24 74 30 57L-1 58', 'yellow', 4),
      path('M87 19L75 49M87 19L99 48', 'white', 2.5),
      path('M72 49C78 65 96 65 102 48L71 49', 'yellow', 4),
    ],
  },
  pin: {
    words: 'map mappi place locat city town route travel atlas trip tour geograph where visit district street region tram transport transit',
    marks: [
      path('M36 60L8 68L3 95L34 87L66 95L97 87L91 62L66 66', 'white', 3),
      path('M34 87L36 72M66 95L65 78', 'white', 2.5),
      path('M50 80C42 60 26 50 26 31C26 1 74 1 74 31C74 50 58 60 50 80', 'yellow', 5),
      circle(50, 31, 9, 'yellow', 4),
    ],
  },
  book: {
    words: 'book read writ story stories novel poem poet librar publish educat school teach learn course lesson lectur edit magazin journal literatur histor languag translat tutor',
    marks: [
      path('M50 26C40 15 20 15 5 21L5 80C20 74 40 74 50 85', 'white', 4),
      path('M50 26C60 15 80 15 95 21L95 80C80 74 60 74 50 85L50 26', 'white', 4),
      ...[34, 46, 58].flatMap((y) => [path(`M14 ${y}C22 ${y - 3} 32 ${y - 3} 41 ${y + 3}`, 'blue', 2.5), path(`M59 ${y + 3}C68 ${y - 3} 78 ${y - 3} 86 ${y}`, 'blue', 2.5)]),
    ],
  },
  bulb: {
    words: 'idea concept inventi inventor innovat strateg creativ inspir think light lamp electric energy power solution lantern glow',
    marks: [
      path('M38 70C38 57 21 50 21 32C21 -1 79 -1 79 32C79 50 62 57 62 70L37 70', 'white', 4),
      path('M39 78L61 77M42 86L58 85', 'white', 4),
      path('M45 69L41 42L47 48L50 40L54 48L59 42L55 69', 'yellow', 3),
      path('M6 12L14 17M2 38L11 37M94 12L86 17M98 38L89 37', 'yellow', 4),
    ],
  },
  chart: {
    words: 'data growth sale financ report statistic market account budget econom revenue invest bank trad analytic metric kpi forecast dashboard',
    marks: [
      path('M8 6L9 91L96 90', 'white', 4),
      path('M20 90L20 68L33 68L33 90M43 90L43 54L56 54L56 90M66 90L66 40L79 40L79 90', 'white', 3),
      path('M16 56C30 50 44 40 56 30C68 22 80 14 92 6', 'yellow', 4),
      path('M79 5L93 5L90 19', 'yellow', 4),
    ],
  },
  gear: {
    words: 'machine engine mechanic tool automat repair restor maint industr manufactur factory robot operat devops infrastruct workshop hardware',
    marks: [path(cog(38, 42, 36, 9), 'white', 4), circle(38, 42, 12, 'white', 4), path(cog(78, 78, 21, 7, 0.2), 'yellow', 4), circle(78, 78, 6, 'yellow', 3)],
  },
  plant: {
    words: 'garden plant tree park grow grown farm nature ecolog flower leaf leaves orchard forest wood meadow green sustain vegetable tomato landscap botan lawn seed crop agricult veget',
    marks: [
      line(12, 92, 88, 91, 'white', 4),
      path('M50 91C53 74 47 52 50 30', 'white', 4),
      path('M50 70C32 71 18 59 14 42C34 42 48 52 50 69', 'white', 3.5),
      path('M50 56C68 56 82 44 86 27C66 27 52 38 50 55', 'white', 3.5),
      path('M50 30C40 24 40 10 50 4C60 10 60 24 50 31', 'yellow', 4),
      path('M22 48C32 53 42 60 49 68M78 33C68 39 58 46 51 54', 'white', 2),
    ],
  },
  wave: {
    words: 'water sea ocean river swim swimm tide marsh wet pond lake beach coast shore harbour harbor ferry boat ship sail fish pool surf dive diving wave rowing kayak canal waterfront',
    marks: [
      path('M30 46C30 18 72 18 72 46', 'yellow', 4),
      path('M51 14L51 4M27 22L20 14M76 22L83 14M18 38L8 35M84 38L94 35', 'yellow', 3.5),
      ...[52, 68, 84].map((y, i) => path(`M${2 + i * 3} ${y}C12 ${y - 11} 22 ${y - 11} 30 ${y}C38 ${y + 9} 46 ${y + 9} 54 ${y}C62 ${y - 11} 70 ${y - 11} 78 ${y}C84 ${y + 7} 90 ${y + 7} ${98 - i * 4} ${y - 1}`, i === 1 ? 'blue' : 'white', 4)),
    ],
  },
  house: {
    words: 'house home hous architect hotel shelter yard hut cabin barn interior propert estate roof depot mill glasshouse village neighbour neighbor',
    marks: [
      path('M4 50L50 10L96 50', 'white', 4.5),
      path('M17 41L18 91L83 90L82 41', 'white', 4),
      path('M42 90L42 60L59 60L59 90', 'white', 3.5),
      path('M26 52L26 66L36 66L36 52L25 52M66 52L66 66L76 66L76 52L65 52', 'yellow', 3),
      path('M70 26L70 10L80 10L80 34', 'white', 3.5),
    ],
  },
  speech: {
    words: 'talk speak speech chat communi discuss convers interview support podcast debat messag voice consult counsel hearing meeting listen forum public press media social',
    marks: [
      path('M8 8L62 7L63 44L34 45L20 58L21 45L8 45L8 5', 'white', 4),
      path('M18 20L52 19M18 32L42 31', 'white', 3),
      path('M74 34L94 34L94 72L84 73L85 87L70 73L38 73L38 58', 'yellow', 4),
      path('M50 60L82 59', 'yellow', 3),
    ],
  },
  people: {
    words: 'people team group leader lead family friend volunteer hiring recruit human staff crew club together mentor coach pupil child kids parent customer client user member',
    marks: [
      circle(50, 27, 14, 'white', 4),
      path('M24 90C24 56 36 47 50 47C64 47 76 56 76 90', 'white', 4),
      circle(16, 40, 10, 'yellow', 3.5),
      path('M0 88C0 66 6 56 18 56', 'yellow', 3.5),
      circle(84, 40, 10, 'yellow', 3.5),
      path('M100 88C100 66 94 56 82 56', 'yellow', 3.5),
      line(-2, 92, 102, 91, 'white', 3.5),
    ],
  },
  cup: {
    words: 'coffee tea cafe cook bak baker bread food kitchen restaurant recipe chef meal wine beer cater eat dinner barista',
    marks: [
      path('M16 38L21 80C23 90 63 90 65 80L70 38L14 39', 'white', 4.5),
      path('M69 46C94 42 92 74 66 71', 'white', 4),
      line(6, 95, 82, 94, 'white', 4),
      path('M30 30C24 22 36 16 30 6M45 30C39 22 51 16 45 6M60 30C54 22 66 16 60 6', 'yellow', 3.5),
    ],
  },
  note: {
    words: 'music song guitar piano audio sound sing choir band concert orchestra violin drum jazz record vinyl danc',
    marks: [
      ...[24, 40, 56, 72].map((y) => path(`M0 ${y}C30 ${y - 3} 68 ${y + 3} 100 ${y - 1}`, 'blue', 2)),
      path('M36 78C34 68 14 70 15 81C16 91 37 89 36 78L37 20', 'white', 4.5),
      path('M80 70C78 60 58 62 59 73C60 83 81 81 80 70L81 12', 'white', 4.5),
      path('M37 20L81 12M37 30L81 22', 'yellow', 6),
    ],
  },
  camera: {
    words: 'photo camera film video pictur cinema portrait movie image exhibit galler theatre theater stage',
    marks: [
      path('M4 28L5 84L95 83L95 28L70 28L63 14L37 14L31 28L1 28', 'white', 4.5),
      circle(50, 54, 20, 'white', 4.5),
      circle(50, 54, 10, 'yellow', 4),
      path('M78 40L87 40M12 28L12 21L22 21L22 28', 'yellow', 4),
    ],
  },
  pencil: {
    words: 'draw design sketch illustrat art paint graphic brand logo poster craft typograph letter ceramic pottery sculpt print calligraph',
    marks: [
      path('M30 62L78 6L94 20L46 76L24 84L30 60', 'white', 4),
      path('M68 18L84 32M30 62L46 76', 'white', 3),
      path('M38 69L86 13', 'white', 2),
      path('M24 84C6 86 2 98 18 96C38 94 54 86 68 92C78 96 88 94 98 88', 'yellow', 4),
    ],
  },
  screen: {
    words: 'software app web websi site code coding program comput online internet digital develop frontend backend server cloud api game gaming cyber saas tech interface ux ui',
    marks: [
      path('M3 8L4 70L97 69L96 7L0 8', 'white', 4.5),
      path('M42 70L38 88M58 70L62 88M26 90L75 89', 'white', 4),
      path('M30 26L16 39L31 52M70 26L84 39L69 52', 'yellow', 4.5),
      path('M56 22L44 56', 'blue', 4),
    ],
  },
  trail: {
    words: 'walk hik mountain trail climb run runni runner marathon path trek camp outdoor hill boardwalk quarry ski landmark adventure',
    marks: [
      path('M0 88L34 28L50 54L68 14L100 88', 'white', 4.5),
      path('M24 46L34 52L42 44M59 34L68 40L77 34', 'white', 3),
      path('M30 96C44 90 66 90 58 80C50 72 40 74 48 62', 'yellow', 3.5),
      path('M68 14L68 -4L86 2L68 8', 'pink', 4),
    ],
  },
  heart: {
    words: 'health care hospital nurs medic doctor clinic patient wellbeing therap charit yoga fitness wellness love',
    marks: [
      path('M50 90C20 68 4 50 6 30C8 6 42 4 50 30C58 4 92 6 94 30C96 50 80 68 49 91', 'white', 4.5),
      path('M0 52L30 52L39 34L52 70L61 52L100 51', 'yellow', 4),
    ],
  },
  envelope: {
    words: 'mail email newsletter post correspond invit campaign card',
    marks: [path('M4 20L5 84L96 83L95 19L1 20', 'white', 4.5), path('M5 21L50 56L95 20', 'white', 4), path('M6 83L38 48M95 82L62 48', 'white', 2.5), path('M80 28L88 28L88 38', 'yellow', 3)],
  },
  parcel: {
    words: 'shop product store deliver logistic retail packag warehouse suppl commerce box order stock import export freight purchas',
    marks: [
      path('M50 38L6 22L6 72L50 92L94 72L94 22L50 38L50 92', 'white', 4.5),
      path('M6 22L50 6L94 22', 'white', 4.5),
      path('M28 30L72 14L72 32', 'yellow', 4),
    ],
  },
  bicycle: {
    words: 'bike bicycl cycl wheel motorc',
    marks: [
      circle(22, 68, 20, 'white', 4),
      circle(78, 68, 20, 'white', 4),
      path('M22 68L38 34L66 34L48 68L22 68M38 34L48 68M66 34L78 68', 'yellow', 4),
      path('M30 28L46 28M66 34L62 20L76 18', 'white', 4),
      line(-4, 91, 104, 90, 'white', 3),
    ],
  },
  flask: {
    words: 'scien chemi lab laborator experiment biolog physic pharma medicine trial formula',
    marks: [
      path('M38 6L39 38L10 84C8 92 12 94 18 94L82 93C90 93 92 90 88 83L61 38L61 6', 'white', 4.5),
      path('M32 6L68 5', 'white', 4.5),
      path('M25 62C36 56 48 68 58 62C64 58 70 60 75 62', 'yellow', 4),
      circle(42, 78, 5, 'yellow', 3),
      circle(60, 74, 3.5, 'yellow', 3),
    ],
  },
  cloud: {
    words: 'rain weather storm climate puddle drain flood wind snow sky winter',
    marks: [
      path('M22 56C0 56 0 30 20 30C22 6 58 2 64 24C90 16 104 56 78 56L20 56', 'white', 4.5),
      path('M26 66L20 78M46 66L40 78M66 66L60 78M36 82L31 92M56 82L51 92M76 80L71 90', 'blue', 4),
    ],
  },
  ball: {
    words: 'sport football soccer ball tennis basketball volley hockey match athlet cricket golf rugby',
    marks: [circle(50, 48, 40, 'white', 4.5), path('M50 32L65 43L59 61L41 61L35 43L51 31', 'yellow', 4), path('M50 32L50 9M65 43L88 36M59 61L73 80M41 61L27 80M35 43L12 36', 'white', 3.5)],
  },
}
export const FIGURE_NAMES = Object.keys(LIBRARY)

// put a 100 x 100 drawing into a box, upright and centred, with lines that thicken as it grows
const place = (marks, w, h, inset = 0.05) => {
  const s = (Math.min(w, h) * (1 - inset * 2)) / 100
  const ox = (w - s * 100) / 2
  const oy = (h - s * 100) / 2
  const thick = Math.max(0.68, Math.min(1.5, 0.45 + s * 0.42))
  return marks.map((m) => {
    let i = 0
    return { ...m, w: (m.w || 3) * thick, d: m.d.replace(/-?\d*\.?\d+/g, (n) => ((i++ % 2 ? oy : ox) + n * s).toFixed(1) + ' ') }
  })
}

const swash = (w, h) => [
  path(`M2 ${h * 0.55}C${w * 0.3} ${h * 0.2} ${w * 0.6} ${h * 0.25} ${w - 6} ${h * 0.4}C${w * 0.8} ${h * 0.55} ${w * 0.6} ${h * 0.65} ${w * 0.46} ${h * 0.9}`, 'yellow', 5),
]

const SCENERY = {
  // for a hobby no figure has a word for
  star: (w, h) =>
    place([path('M50 8L62 38L95 40L69 60L79 92L50 74L22 93L31 60L5 41L38 38L51 6', 'white', 4.5), path('M50 -4L50 -10M100 30L106 27M0 30L-6 27M88 100L93 105M12 101L7 106', 'yellow', 4)], w, h, 0.12),
  swash,
  // margin note on the greeting board, pointing down at the chalk tray
  invite: (w, h) => [label('The chalk is real.', 0, 24, 26, 'blue'), label('Draw something.', 4, 56, 26, 'blue'), ...arrow(w * 0.42, 70, w * 0.3, h - 4, 20, 'blue', 3)],
  inviteTouch: (w, h) => [label('The chalk is real.', 0, 24, 26, 'blue'), label('Tap one and draw.', 4, 56, 26, 'blue'), ...arrow(w * 0.42, 70, w * 0.3, h - 4, 20, 'blue', 3)],
  // from a question to its answer, or from one step to the next
  ask: (w, h) => (w < h * 1.1 ? arrow(w * 0.4, 4, w * 0.4, h - 6, 14, 'blue', 4) : arrow(6, h * 0.4, w - 8, h * 0.6, h * 0.3, 'blue', 5)),
  // a graduation cap, over each school on the career line
  cap: (w, h) => place([path('M2 40L50 20L98 40L50 60L0 40', 'white', 4), path('M24 50L25 72C36 84 64 84 75 72L76 50', 'white', 4), path('M50 40L88 46L88 74M84 76L88 72L93 77', 'yellow', 4)], w, h, -0.1),
  under: (w, h) => [path(`M2 ${h * 0.5}C${w * 0.3} ${h * 0.3} ${w * 0.7} ${h * 0.7} ${w - 2} ${h * 0.4}`, 'yellow', 4)],
  tick: (w, h) => [path(`M${w * 0.1} ${h * 0.5}L${w * 0.4} ${h * 0.85}L${w * 0.95} ${h * 0.12}`, 'yellow', 3)],
  thin: (w, h) => [path(`M1 ${h * 0.5}C${w * 0.3} ${h * 0.35} ${w * 0.7} ${h * 0.65} ${w - 1} ${h * 0.45}`, 'yellow', 2.5)],
  plot: (w, h) => [
    ...dashes(6, 6, w - 6, 8, 'blue', 3, Math.round(w / 34)),
    ...dashes(w - 6, 8, w - 8, h - 6, 'blue', 3, Math.round(h / 34)),
    ...dashes(w - 8, h - 6, 8, h - 8, 'blue', 3, Math.round(w / 34)),
    ...dashes(8, h - 8, 6, 6, 'blue', 3, Math.round(h / 34)),
    label('this bit is yours', w / 2, h - 28, 28, 'blue', 0.5),
  ],
}

// name: a scenery piece, a library figure, or "box:7", the numbered box everything falls back to
export function figure(name, w, h) {
  if (SCENERY[name]) return SCENERY[name](w, h)
  if (LIBRARY[name]) return place(LIBRARY[name].marks, w, h)
  const n = String(name).split(':')[1] || ''
  const s = Math.min(w, h)
  const size = s * (n.length > 1 ? 0.5 : 0.62)
  const [l, t] = [(w - s) / 2 + s * 0.1, (h - s) / 2 + s * 0.1]
  const b = s * 0.8
  return [
    path(`M${l} ${t - 4}L${l + 2} ${t + b}L${l + b} ${t + b - 2}L${l + b - 1} ${t + 2}L${l - 6} ${t}`, 'white', Math.max(3, s * 0.03)),
    label(n, w / 2, h / 2 + size * 0.36, size, 'yellow', 0.5),
  ]
}

const LOOKUP = Object.entries(LIBRARY).map(([name, f]) => [name, f.words.split(' ')])
const words = (text) => String(text || '').toLowerCase().match(/[\p{L}\p{N}]+/gu) || []

const ENDINGS = ['', 's', 'e', 'es', 'y', 'ing', 'er', 'ers', 'ed']
const starts = (w, k) => (k.length > 4 ? w.startsWith(k) : w.startsWith(k) && ENDINGS.includes(w.slice(k.length)))

// Hands out figures for one board, never the same one twice. Texts are tried in order; in a
// title the last words say most about what the thing is, so they are asked first.
export function figurePicker(named = {}) {
  const used = new Set()
  return (name, texts, fallback) => {
    const wish = named[name]
    let hit = FIGURE_NAMES.includes(wish) ? wish : null
    for (const [i, text] of [name, ...texts].entries()) {
      if (hit) break
      const list = i ? words(text) : words(text).reverse()
      for (const w of list) {
        const free = LOOKUP.filter(([fig]) => !used.has(fig))
        const found = free.find(([, keys]) => keys.some((k) => starts(w, k))) || free.find(([, keys]) => keys.some((k) => k.length > 4 && w.includes(k)))
        if (found) {
          hit = found[0]
          break
        }
      }
    }
    if (!hit) return fallback
    used.add(hit)
    return hit
  }
}
