// The twenty-four things that hang on the board. Each is drawn on a sheet 140 wide and 210 high and hangs
// from the point (70, 16). They are stand-ins: a skill gets one by its name's hash and nothing else, so a
// shape never says what the skill is, how good anybody is at it, or that anybody uses such a thing.
//
// parts: [tone, path]. Tones are CSS colours of the design: steel, handle, wood and ink, each with a shade.
// body:  the numbers of the parts that make the silhouette (all of them unless given). The painted outline,
//        the shadow and the tool itself are drawn from the same paths, so they always fit.
// shine: the one highlight.
// mass:  how far below the hook the thing balances.
// hull:  the corners that knock on the bench, on the same sheet. A flat end that the thing could balance on
//        is given as one point, so that everything comes to lie down.
import { box, disc, teeth, ticks } from './shapes'

export const SHEET = { w: 140, h: 210, x: 70, y: 16 }

export const TOOLS = {
  hammer: {
    parts: [
      ['wood', 'M61 40h18l2 70l3 82q-14 9 -28 0l3 -82z'],
      ['woodShade', 'M71 40h8l2 70l3 82q-6 4 -13 4z'],
      ['steel', 'M26 54c-6-14 2-34 20-41h44V8h22v38H90v-5H54c-12 0-20 5-28 13z'],
      ['steelShade', 'M90 8h22v38H90z'],
    ],
    shine: 'M36 28c4-6 8-9 14-10h34v5H52c-6 0-10 2-16 5z',
    mass: 52,
    hull: [[26, 52], [112, 26], [84, 194], [56, 194]],
  },
  handsaw: {
    parts: [
      ['steel', `M94 66L84 206H72L40 74${teeth(40, 74, 72, 206, 13, -5)}L72 206L40 66z`],
      ['steelShade', 'M94 66L84 206h-5L82 66z'],
      ['wood', 'M34 56C30 30 40 4 66 4h24c12 0 16 8 14 20l-6 44c-1 7-6 10-12 10H46c-8 0-11-12-12-22zM56 48c0 6 3 10 9 10h12c5 0 7-3 8-8l3-24c1-8-2-12-8-12h-8c-10 0-17 18-16 34z'],
    ],
    shine: 'M42 40c2-14 8-26 20-29l-2 5c-8 4-12 13-13 25z',
    mass: 72,
    hull: [[32, 50], [50, 4], [104, 6], [96, 78], [84, 206], [72, 206], [38, 76]],
  },
  level: {
    parts: [
      ['handle', `${box(51, 3, 38, 204, 5)}${disc(70, 19, 7)}`],
      ['handleShade', box(80, 34, 6, 168, 2)],
      ['ink', `${box(56, 44, 22, 30, 4)}${box(56, 92, 22, 36, 4)}${box(56, 154, 22, 30, 4)}`],
      ['pale', `${box(60, 49, 14, 20, 7)}${box(60, 97, 14, 26, 7)}${box(60, 159, 14, 20, 7)}`],
      ['ink', `${box(60, 56, 14, 1.6)}${box(60, 62, 14, 1.6)}${box(60, 106, 14, 1.6)}${box(60, 113, 14, 1.6)}${box(60, 166, 14, 1.6)}${box(60, 172, 14, 1.6)}`],
    ],
    body: [0],
    shine: box(53.5, 32, 2.6, 168, 1.3),
    mass: 90,
    hull: [[51, 3], [89, 3], [89, 207], [51, 207]],
  },
  screwdriver: {
    parts: [
      ['steel', 'M65 82h10v98l5 22H60l5-22z'],
      ['steelShade', `M71 92h4v88l5 22h-9z${box(60, 80, 20, 12, 2)}`],
      ['handle', `M54 18Q54 3 70 3T86 18L89 64Q89 76 80 82H60Q51 76 51 64z${disc(70, 19, 6)}`],
      ['handleShade', `${box(58, 34, 4, 40, 2)}${box(68, 34, 4, 40, 2)}${box(78, 34, 4, 40, 2)}`],
    ],
    shine: 'M58 18q1-9 9-10v4q-5 1-5 7l-1 12h-4z',
    mass: 58,
    hull: [[54, 4], [86, 4], [89, 74], [80, 202], [60, 202], [51, 74]],
  },
  spanner: {
    parts: [
      ['steel', `M46 27a24 24 0 1 1 33 22l-1 104c14 4 24 16 22 34l-12 18-9-4v-19l-9-6-9 6v19l-9 4-12-18c-2-18 8-30 22-34l-1-104a24 24 0 0 1-15-22zM70 14l-11 6v13l11 6 11-6V20z`],
      ['steelShade', box(66, 58, 8, 86, 4)],
    ],
    shine: 'M50 26a20 20 0 0 1 14-18l1 4a16 16 0 0 0-11 15z',
    mass: 92,
    hull: [[47, 14], [70, 3], [93, 14], [100, 186], [88, 205], [52, 205], [40, 186]],
  },
  pliers: {
    parts: [
      ['handle', 'M60 78C40 96 34 130 38 200q6 8 14 2C50 150 56 122 74 98z'],
      ['handle', 'M80 78c20 18 26 52 22 122q-6 8-14 2C90 150 84 122 66 98z'],
      ['handleShade', 'M80 78c20 18 26 52 22 122l-5 4c3-60-3-96-23-118z'],
      ['steel', 'M69 6c-16 8-22 34-20 56 1 14 8 30 21 30zM71 6c16 8 22 34 20 56-1 14-8 30-21 30z'],
      ['steelShade', `M71 6c16 8 22 34 20 56-1 14-8 30-21 30z${ticks(66, 22, 6, [4, 4, 4]).replace(/h4/g, 'h8v2h-8z')}`],
      ['ink', disc(70, 72, 6)],
    ],
    body: [0, 1, 3],
    shine: 'M64 14c-8 10-11 26-10 44l4 0c-1-18 1-32 6-44z',
    mass: 72,
    hull: [[69, 5], [92, 50], [103, 202], [37, 202], [48, 50]],
  },
  trysquare: {
    parts: [
      ['steel', box(56, 40, 28, 166, 1)],
      ['ink', ticks(56, 60, 9, [10, 6, 6, 10, 6, 6, 10, 6, 6, 10, 6, 6, 10, 6, 6, 10]).replace(/h([\d.]+)/g, 'h$1v1.4h-$1z')],
      ['wood', `${box(24, 5, 96, 37, 4)}${disc(70, 19, 6)}`],
      ['woodShade', box(24, 34, 96, 8, 3)],
      ['pale', `${disc(38, 20, 3.4)}${disc(104, 20, 3.4)}`],
    ],
    body: [0, 2],
    shine: box(30, 8.5, 84, 2.6, 1.3),
    mass: 46,
    hull: [[24, 24], [120, 24], [84, 206], [56, 206]],
  },
  chisel: {
    parts: [
      ['steel', 'M63 94h14l3 20v72l-3 18H63l-3-18v-72z'],
      ['steelShade', 'M60 186h20l-3 18H63z'],
      ['wood', `M58 12q0-8 12-8t12 8l5 34-6 38H59l-6-38z${disc(70, 19, 5)}`],
      ['woodShade', 'M74 28l8-16 5 34-6 38h-9z'],
      ['ink', box(58, 82, 24, 13, 3)],
    ],
    shine: 'M61 14l-4 32 4 26h3l-3-26 4-32z',
    mass: 66,
    hull: [[58, 5], [82, 5], [88, 46], [80, 204], [60, 204], [52, 46]],
  },
  mallet: {
    parts: [
      ['wood', 'M61 62h18l3 134q-12 8-24 0z'],
      ['woodShade', 'M71 62h8l3 134q-5 4-11 4z'],
      ['handle', 'M22 12q48-14 96 0l4 48q-52 12-104 0z'],
      ['handleShade', 'M102 8l16 4 4 48-18 3z'],
    ],
    shine: 'M30 17q34-8 66-3l0 4q-32-4-65 3z',
    mass: 42,
    hull: [[19, 36], [121, 36], [82, 198], [58, 198]],
  },
  trowel: {
    parts: [
      ['steel', 'M66 72h8v22l28 8c8 4 4 18 0 28L74 202q-4 6-8 0L38 130c-4-10-8-24 0-28l28-8z'],
      ['steelShade', 'M70 94h4l28 8c8 4 4 18 0 28L74 202q-2 3-4 3z'],
      ['wood', `M59 14q0-10 11-10t11 10l4 36-4 24H59l-4-24z${disc(70, 18, 5)}`],
      ['ink', box(59, 70, 22, 7, 2)],
    ],
    shine: 'M44 108l20-6v4l-17 6q-2 6 2 16l-3 1q-6-15-2-21z',
    mass: 86,
    hull: [[58, 4], [82, 4], [106, 108], [70, 206], [34, 108]],
  },
  paintbrush: {
    parts: [
      ['handle', `M61 12q0-9 9-9t9 9l4 46c1 14 17 16 17 30v10H40V88c0-14 16-16 17-30z${disc(70, 18, 5)}`],
      ['handleShade', 'M74 30l5-18 4 46c1 14 17 16 17 30v10H82z'],
      ['steel', box(37, 96, 66, 30, 2)],
      ['steelShade', `${box(37, 103, 66, 3)}${box(37, 116, 66, 3)}`],
      ['wood', 'M40 126h60l4 66-10 10-9-7-9 9-9-8-9 8-9-9-13 6-1-9z'],
      ['woodShade', 'M56 126h3l-2 64h-2zM70 126h3l1 66h-3zM86 126h3l4 60h-3z'],
    ],
    shine: 'M64 14l-3 44q-1 10-9 17l-3-3q8-6 9-15z',
    mass: 92,
    hull: [[60, 3], [80, 3], [102, 90], [104, 200], [36, 200], [38, 90]],
  },
  scissors: {
    parts: [
      ['steel', 'M76 88l-12 14-14 98q-2 6 4 6 6-2 8-8l18-86z'],
      ['steel', 'M64 88l12 14 14 98q2 6-4 6-6-2-8-8L60 112z'],
      ['steelShade', 'M64 88l12 14 14 98q2 6-4 6z'],
      ['handle', `M70 92L54 74C34 78 22 62 26 40 29 18 46 4 60 12c10 6 10 24 8 38zM56 24c-9-4-18 6-19 18-2 13 6 21 13 18 7-2 10-14 11-22 0-7-1-12-5-14z`],
      ['handle', `M70 92l16-18c20 4 32-12 28-34C111 18 94 4 80 12c-10 6-10 24-8 38zM84 24c9-4 18 6 19 18 2 13-6 21-13 18-7-2-10-14-11-22 0-7 1-12 5-14z`],
      ['ink', disc(70, 98, 5)],
    ],
    shine: 'M32 40c2-12 8-21 17-24l1 4c-7 3-12 11-14 21z',
    mass: 76,
    hull: [[25, 46], [46, 8], [94, 8], [115, 46], [90, 206], [50, 206]],
  },
  reel: {
    parts: [
      ['steel', 'M58 126h24l2 70H56z'],
      ['ink', ticks(56, 138, 8, [12, 7, 7, 12, 7, 7, 12]).replace(/h([\d.]+)/g, 'h$1v1.6h-$1z')],
      ['handle', disc(70, 78, 56)],
      ['handleShade', 'M70 134a56 56 0 0 0 40-96 62 62 0 0 1-40 96z'],
      ['ink', disc(70, 78, 40)],
      ['steel', disc(70, 78, 34)],
      ['ink', disc(70, 78, 9)],
      ['steelShade', box(66, 48, 8, 60, 4)],
      ['steel', box(50, 194, 40, 10, 2)],
      ['handle', `${box(60, 5, 20, 24, 8)}${disc(70, 17, 5)}`],
    ],
    body: [0, 2, 8, 9],
    shine: 'M20 72a50 50 0 0 1 30-40l2 4a46 46 0 0 0-27 37z',
    mass: 66,
    hull: [[60, 5], [80, 5], [118, 50], [122, 94], [90, 204], [50, 204], [18, 94], [22, 50]],
  },
  handdrill: {
    parts: [
      ['steel', 'M66 62h8v86h-8z'],
      ['wood', `M57 14q0-10 13-10t13 10l3 34-6 16H60l-6-16z${disc(70, 18, 5)}`],
      ['woodShade', 'M75 26l8-12 3 34-6 16h-8z'],
      ['handle', `${disc(70, 100, 33)}M70 74a26 26 0 0 0-23 14l14 7a10 10 0 0 1 18 0l14-7a26 26 0 0 0-23-14zM47 112a26 26 0 0 0 46 0l-14-7a10 10 0 0 1-18 0z`],
      ['steel', disc(70, 100, 10)],
      ['ink', disc(70, 100, 4)],
      ['wood', box(96, 92, 28, 16, 7)],
      ['steelShade', 'M60 146h20l-3 24H63z'],
      ['steel', 'M67 170h6v26l-3 8-3-8z'],
    ],
    body: [0, 1, 3, 4, 6, 7, 8],
    shine: 'M42 96a29 29 0 0 1 16-21l1 3a26 26 0 0 0-14 19z',
    mass: 80,
    hull: [[57, 4], [83, 4], [124, 92], [124, 108], [72, 204], [68, 204], [37, 108], [37, 92]],
  },
  clamp: {
    parts: [
      ['handle', 'M44 6h60q12 0 12 12v124q0 12-12 12H92v-18h6V26H62v22H40V14q0-8 4-8z'],
      ['handleShade', 'M104 6q12 0 12 12v124q0 12-12 12z'],
      ['steel', `${box(46, 66, 10, 118, 2)}${box(38, 58, 26, 11, 3)}`],
      ['handle', box(38, 134, 64, 22, 4)],
      ['steelShade', ticks(46, 76, 7, Array(8).fill(10)).replace(/h10/g, 'h10v2.4h-10z')],
      ['steel', `${box(26, 184, 50, 9, 4)}`],
    ],
    body: [0, 2, 3, 5],
    shine: 'M48 11h50v4H48z',
    mass: 74,
    hull: [[40, 20], [116, 14], [116, 146], [51, 193], [30, 188]],
  },
  rule: {
    parts: [
      ['steel', `${box(50, 3, 40, 204, 2)}${disc(70, 19, 7)}`],
      ['steelShade', box(82, 36, 8, 171)],
      ['ink', ticks(50, 40, 7.2, Array.from({ length: 23 }, (_, i) => (i % 5 === 0 ? 20 : 10))).replace(/h([\d.]+)/g, 'h$1v1.6h-$1z')],
    ],
    body: [0],
    shine: box(76, 38, 3, 162, 1.5),
    mass: 88,
    hull: [[50, 3], [90, 3], [90, 207], [50, 207]],
  },
  dividers: {
    parts: [
      ['steel', 'M62 40l12 6-30 154-4 6-1-8z'],
      ['steel', 'M78 40l-12 6 30 154 4 6 1-8z'],
      ['steelShade', 'M78 40l-6 3 28 160 1-5z'],
      ['steelShade', 'M50 112q20 12 40 0l1 6q-21 13-42 0z'],
      ['handle', disc(70, 34, 18)],
      ['handle', `${box(62, 3, 16, 20, 7)}${disc(70, 16, 4)}`],
      ['ink', disc(70, 34, 6)],
    ],
    shine: 'M56 34a14 14 0 0 1 9-13l1 3a11 11 0 0 0-7 10z',
    mass: 66,
    hull: [[62, 3], [78, 3], [88, 34], [101, 206], [39, 206], [52, 34]],
  },
  file: {
    parts: [
      ['steel', 'M56 78h28l-2 112-6 16H64l-6-16z'],
      ['steelShade', Array.from({ length: 13 }, (_, i) => `M58 ${88 + i * 8}l24-7v3l-24 7z`).join('')],
      ['handle', `M60 12q0-9 10-9t10 9l5 40-3 20H58l-3-20z${disc(70, 18, 5)}`],
      ['handleShade', 'M74 28l6-16 5 40-3 20h-7z'],
      ['ink', box(57, 70, 26, 9, 2)],
    ],
    shine: 'M63 14l-4 38 2 14h3l-2-14 4-38z',
    mass: 70,
    hull: [[60, 3], [80, 3], [86, 52], [76, 206], [64, 206], [54, 52]],
  },
  awl: {
    parts: [
      ['steel', 'M66 74h8l-1 88-3 32-3-32z'],
      ['steelShade', 'M70 74h4l-1 88-3 32z'],
      ['wood', `M52 24C52 8 60 4 70 4s18 4 18 20c0 14-9 18-9 30l3 22H58l3-22c0-12-9-16-9-30z${disc(70, 18, 5)}`],
      ['woodShade', 'M76 8c8 2 12 6 12 16 0 14-9 18-9 30l3 22h-8l-1-22c0-14 8-20 7-30z'],
      ['steel', box(60, 74, 20, 9, 2)],
    ],
    shine: 'M56 24c0-8 3-12 7-14l2 3c-3 2-5 5-5 11z',
    mass: 42,
    hull: [[52, 14], [88, 14], [82, 80], [70, 194], [58, 80]],
  },
  setsquare: {
    parts: [
      ['steel', `M61 9q9-12 18 0l58 134q3 11-8 11H11q-11 0-8-11zM70 62L38 128h64z${disc(70, 20, 6)}`],
      ['steelShade', 'M3 143h134q3 11-8 11H11q-11 0-8-11z'],
      ['ink', Array.from({ length: 15 }, (_, i) => box(14 + i * 7.9, i % 5 === 2 ? 133 : 137, 1.5, i % 5 === 2 ? 15 : 11)).join('')],
    ],
    body: [0],
    shine: 'M60 16l4 2L12 138H8z',
    mass: 78,
    hull: [[62, 6], [78, 6], [137, 150], [130, 154], [10, 154], [3, 150]],
  },
  copingsaw: {
    parts: [
      ['steel', 'M28 14h84q8 0 8 8v126h-9V24H37v124h-9V22q0-8 8-8z'],
      ['steelShade', 'M112 14q8 0 8 8v126h-9V24z'],
      ['steel', `M24 138h92v4${teeth(116, 142, 24, 142, 20, -3)}z`],
      ['handle', box(27, 148, 12, 8, 2)],
      ['ink', box(22, 146, 16, 10, 2)],
      ['handle', 'M18 156h22l4 38q-15 14-30 0z'],
      ['handleShade', 'M31 156h9l4 38q-6 6-12 7z'],
    ],
    body: [0, 2, 4, 5],
    shine: 'M34 17h70v3H34z',
    mass: 72,
    hull: [[28, 14], [120, 14], [120, 150], [44, 196], [14, 196]],
  },
  plumbbob: {
    parts: [
      ['pale', box(68.4, 14, 3.2, 86)],
      ['wood', `${box(56, 4, 28, 40, 5)}${disc(70, 18, 5)}`],
      ['pale', `${box(56, 26, 28, 3)}${box(56, 31, 28, 3)}${box(56, 36, 28, 3)}`],
      ['steel', box(63, 94, 14, 12, 3)],
      ['handle', 'M50 116q0-12 20-12t20 12v26l-20 62-20-62z'],
      ['handleShade', 'M76 105q14 2 14 11v26l-20 62z'],
      ['steelShade', 'M63 182h14l-7 22z'],
    ],
    body: [0, 1, 3, 4],
    shine: 'M54 118q0-6 8-8v32l6 34-14-34z',
    mass: 118,
    hull: [[56, 4], [84, 4], [90, 116], [90, 142], [70, 204], [50, 142], [50, 116]],
  },
  scraper: {
    parts: [
      ['steel', 'M56 92h28l26 100v12H30v-12z'],
      ['steelShade', 'M30 192h80v12H30zM76 92h8l26 100H96z'],
      ['handle', `M58 14q0-10 12-10t12 10l6 48-4 32H56l-4-32z${disc(70, 19, 6)}`],
      ['handleShade', 'M75 30l7-16 6 48-4 32h-8z'],
      ['pale', `${disc(70, 60, 3.4)}${disc(70, 78, 3.4)}`],
    ],
    body: [0, 2],
    shine: 'M61 16l-5 46 3 24h3l-3-24 5-46z',
    mass: 84,
    hull: [[58, 4], [82, 4], [90, 62], [110, 204], [30, 204], [50, 62]],
  },
  brace: {
    parts: [
      ['steel', 'M64 26h12v26l32 14q6 3 6 10v52q0 7-6 10l-32 14v18H64v-26l38-17V83L64 66z'],
      ['steelShade', 'M76 52l32 14q6 3 6 10v52q0 7-6 10l-32 14v-6l28-14V78L76 62z'],
      ['wood', `M42 20Q42 4 70 4t28 16q0 10-16 12H58q-16-2-16-12z${disc(70, 18, 4)}`],
      ['handle', box(97, 78, 22, 48, 8)],
      ['handleShade', box(110, 82, 6, 40, 3)],
      ['ink', 'M60 168h20l-3 18H63z'],
      ['steel', 'M66 186h8l-1 14-3 7-3-7z'],
    ],
    body: [0, 2, 3, 5, 6],
    shine: 'M48 18q4-8 18-9v4q-10 1-14 7z',
    mass: 82,
    hull: [[42, 18], [70, 4], [98, 18], [119, 78], [119, 126], [73, 206], [67, 206]],
  },
}

export const TOOL_NAMES = Object.keys(TOOLS)
// silhouettes: the paths that make the outline and the shadow
for (const t of Object.values(TOOLS)) t.outline = (t.body || t.parts.map((_, i) => i)).map((i) => t.parts[i][1]).join('')
