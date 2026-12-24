// The shapes an opening can have. Each knows how far it must grow to cover the
// screen, where its middle is, how to clip the next scene to itself, and when
// its frame has left the screen.

// Somebody, nobody in particular: a head, a long coat and two legs, in a box 100 wide and 200 tall.
const FIGURE = [
  ['M', 22, 142],
  ['C', 21, 131, 23, 122, 23, 113],
  ['C', 21, 118, 12, 118, 11, 111],
  ['C', 10, 92, 11, 72, 17, 58],
  ['C', 20, 50, 30, 47, 39, 44],
  ['C', 43, 42, 44, 39, 43, 35],
  ['C', 38, 31, 35.5, 25, 36, 18],
  ['C', 36.5, 8, 42, 2, 50, 2],
  ['C', 58, 2, 63.5, 8, 64, 18],
  ['C', 64.5, 25, 62, 31, 57, 35],
  ['C', 56, 39, 57, 42, 61, 44],
  ['C', 70, 47, 80, 50, 83, 58],
  ['C', 89, 72, 90, 92, 89, 111],
  ['C', 88, 118, 79, 118, 77, 113],
  ['C', 77, 122, 79, 131, 78, 142],
  ['L', 69, 144],
  ['C', 70, 162, 68, 182, 69, 200],
  ['L', 53, 200],
  ['C', 53, 182, 52, 164, 50, 148],
  ['C', 48, 164, 47, 182, 47, 200],
  ['L', 31, 200],
  ['C', 32, 182, 30, 162, 31, 144],
]
// a keyhole, in a box 60 wide and 100 tall
const KEYHOLE = [
  ['M', 21, 52],
  ['C', 9, 48, 3, 38, 3, 28],
  ['C', 3, 13, 15, 1, 30, 1],
  ['C', 45, 1, 57, 13, 57, 28],
  ['C', 57, 38, 51, 48, 39, 52],
  ['L', 50, 99],
  ['L', 10, 99],
]
const draw = (path) => (x, y, k) => path.map(([c, ...n]) => c + n.map((v, i) => (v * k + (i % 2 ? y : x)).toFixed(1)).join(' ')).join('') + 'Z'
export const figure = draw(FIGURE)
export const keyhole = draw(KEYHOLE)

const inset = (round) => (r, W, H) => `inset(${r.y}px ${W - r.x - r.w}px ${H - r.y - r.h}px ${r.x}px round ${round(r)})`
const boxed = (r, W, H) => r.x < -r.w * 0.06 && r.y < -r.h * 0.06 && r.x + r.w > W + r.w * 0.06 && r.y + r.h > H + r.h * 0.06

export const SHAPES = {
  figure: {
    middle: 0.47,
    cover: (a, W, H) => Math.max(W / a.w / 0.5, H / a.h / 0.42) * 1.06,
    clip: (r) => `path("${figure(r.x, r.y, r.w / 100)}")`,
    gone: (r, W, H) => r.w * 0.25 > W * 0.54 && r.h * 0.21 > H * 0.54,
  },
  keyhole: {
    middle: 0.28,
    cover: (a, W, H) => (Math.hypot(W, H) / (a.w * 0.9)) * 1.06,
    clip: (r) => `path("${keyhole(r.x, r.y, r.w / 60)}")`,
    gone: (r, W, H) => r.w * 0.43 > Math.hypot(W, H) / 2,
  },
  arch: {
    middle: 0.5,
    cover: (a, W, H) => Math.max(W / a.w, (H + W) / a.h) * 1.25,
    clip: inset((r) => `${r.w / 2}px ${r.w / 2}px 0 0`),
    gone: () => false,
  },
  rect: {
    middle: 0.5,
    cover: (a, W, H) => Math.max(W / a.w, H / a.h) * 1.04,
    clip: inset(() => '0px'),
    gone: boxed,
  },
  circle: {
    middle: 0.5,
    cover: (a, W, H) => (Math.hypot(W, H) / Math.min(a.w, a.h)) * 1.03,
    clip: inset((r) => `${r.w / 2}px`),
    gone: (r, W, H) => r.w * 0.46 > Math.hypot(W, H) / 2,
  },
}
