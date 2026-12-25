// The cloths. Every print is a small SVG tile of a few shapes in two colours, made up for this design.
// Which cloth a patch is cut from says what kind of thing it is; the cut (scale, light or dark, direction)
// comes from a number made of its title, so it only keeps neighbours from looking alike.

const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i
export const CLOTHS = { calico: '#f3ead9', indigo: '#2f4a6d', red: '#b5332e', mustard: '#d9a441', sage: '#8aa588', ink: '#3a2f2a', sashing: '#ddcba7', table: '#8d7f6c' }

export function palette(colors) {
  const out = {}
  for (const [k, v] of Object.entries(CLOTHS)) {
    const own = colors?.[k]
    out[k] = typeof own === 'string' && HEX.test(own) ? own : v
    if (out[k].length === 4) out[k] = '#' + [...out[k].slice(1)].map((c) => c + c).join('')
  }
  return out
}

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
export const mix = (a, b, t) => '#' + rgb(a).map((v, i) => Math.round(v + (rgb(b)[i] - v) * t).toString(16).padStart(2, '0')).join('')
const light = (hex) => {
  const [r, g, b] = rgb(hex).map((v) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
export const contrast = (a, b) => {
  const [x, y] = [light(a), light(b)].sort((m, n) => n - m)
  return (x + 0.05) / (y + 0.05)
}
// whichever of the given colours stands out most on a cloth
export const clearest = (on, ...from) => from.reduce((best, c) => (contrast(on, c) > contrast(on, best) ? c : best))

const tile = (w, h, ground, body) => ({
  backgroundColor: ground,
  backgroundImage: `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='${w}' height='${h}'>${body}</svg>`)}")`,
  backgroundSize: `${w}px ${h}px`,
})
const bar = (x, y, w, h, fill, o = 1) => `<rect x='${x}' y='${y}' width='${w}' height='${h}' fill='${fill}' opacity='${o}'/>`
const dot = (x, y, r, fill) => `<circle cx='${x}' cy='${y}' r='${r}' fill='${fill}'/>`

// woven stripes: a few warp threads of colour on a plain ground
function ticking(c, n, across) {
  const pale = mix(c.calico, '#ffffff', 0.25)
  const [size, ground, lines] = [
    [26, pale, [[3, 8], [14, 1.5], [19, 1.5]]],
    [22, c.indigo, [[4, 1.5], [9, 1.5]]],
    [18, pale, [[2, 3], [8, 3], [14, 1.2]]],
    [34, mix(c.indigo, c.calico, 0.14), [[5, 6], [15, 1.5], [25, 1.5]]],
    [14, pale, [[3, 6]]],
  ][n % 5]
  const ink = contrast(ground, c.indigo) > 2 ? c.indigo : pale
  const body = lines.map(([at, w]) => (across ? bar(0, at, size, w, ink) : bar(at, 0, w, size, ink))).join('')
  return tile(size, size, ground, body)
}

// two crossing bars at half strength, full strength where they meet
function gingham(c, n) {
  const s = [18, 28, 12, 22][n % 4]
  const pale = mix(c.calico, '#ffffff', 0.35)
  const half = mix(pale, c.red, 0.52)
  let twill = ''
  for (let i = -s; i < s * 2; i += 3) twill += `<path d='M${i} ${s * 2}L${i + s * 2} 0' stroke='${pale}' stroke-width='.7' opacity='.35'/>`
  return tile(s * 2, s * 2, pale, bar(0, 0, s, s * 2, half) + bar(0, 0, s * 2, s, half) + bar(0, 0, s, s, c.red) + twill)
}

const twig = (x, y, turn, stem, leaf, bud) =>
  `<g transform='translate(${x} ${y}) rotate(${turn})'><path d='M0 11C1 5-1 0 0-8' stroke='${stem}' stroke-width='1.3' fill='none'/><path d='M0 6C-6 6-8 2-8-1C-3-1 0 2 0 6ZM0 2C5 2 7-2 7-5C3-5 0-2 0 2Z' fill='${leaf}'/><circle cx='0' cy='-9.5' r='2.6' fill='${bud}'/></g>`

const sprig = (ground, stem, leaf, bud) => tile(56, 60, ground, twig(14, 16, 18, stem, leaf, bud) + twig(42, 46, -24, stem, leaf, bud) + dot(42, 13, 1.3, leaf) + dot(14, 46, 1.3, leaf))

// the note cloths: each kind of note has one of its own
const notes = {
  why: (c) => sprig(mix(c.calico, c.mustard, 0.22), c.ink, c.red, c.indigo),
  how: (c) => {
    const ground = mix(c.calico, c.sage, 0.5)
    const line = mix(c.sage, c.ink, 0.3)
    return tile(40, 40, ground, bar(0, 0, 40, 9, c.calico, 0.45) + bar(0, 0, 9, 40, c.calico, 0.45) + bar(0, 24, 40, 1.6, line, 0.75) + bar(24, 0, 1.6, 40, line, 0.75) + bar(0, 29, 40, 1.6, line, 0.4) + bar(29, 0, 1.6, 40, line, 0.4))
  },
  // new cloth, only tacked on so far
  next: (c) => tile(48, 34, mix(c.calico, '#ffffff', 0.4), `<path d='M4 9H22M28 26H46' stroke='${mix(c.indigo, c.calico, 0.35)}' stroke-width='1.8' stroke-linecap='round'/>`),
}

const mustards = [
  (c) => tile(20, 20, c.mustard, dot(5, 5, 1.5, mix(c.mustard, '#ffffff', 0.55)) + dot(15, 15, 1.5, mix(c.mustard, '#ffffff', 0.55))),
  (c) => tile(9, 9, mix(c.mustard, '#ffffff', 0.12), bar(2, 0, 1.4, 9, mix(c.mustard, c.ink, 0.16))),
  (c) => tile(16, 16, c.mustard, bar(0, 0, 8, 16, mix(c.mustard, '#ffffff', 0.3), 0.6) + bar(0, 0, 16, 8, mix(c.mustard, '#ffffff', 0.3), 0.6)),
  (c) => tile(18, 18, mix(c.mustard, '#ffffff', 0.2), `<path d='M0 0L18 18M18 0L0 18' stroke='${mix(c.mustard, c.ink, 0.14)}' stroke-width='1'/>`),
]

// the cloth of a patch: its background, and a thread that shows on it
export function cloth(patch, c, seed, group = 0) {
  const n = seed >>> 3
  switch (patch.kind) {
    case 'work':
      return { style: ticking(c, n, n % 7 === 3), thread: [1, 3].includes(n % 5) ? c.mustard : c.red }
    case 'project':
      return { style: gingham(c, n), thread: c.indigo }
    case 'school':
      return { style: sprig(c.sage, mix(c.sage, c.ink, 0.55), mix(c.sage, c.ink, 0.35), c.calico), thread: c.red }
    case 'note':
      return { style: notes[patch.id](c), thread: patch.id === 'why' ? c.indigo : c.red }
    case 'side':
      return { style: tile(44, 44, c.mustard, dot(11, 11, 7, mix(c.calico, '#ffffff', 0.3)) + dot(33, 33, 7, mix(c.calico, '#ffffff', 0.3))), thread: c.red }
    case 'contact':
      return { style: tile(8, 8, c.indigo, bar(0, 0, 8, 1, mix(c.indigo, '#ffffff', 0.12)) + bar(0, 4, 8, 1, mix(c.indigo, '#000000', 0.12))), thread: c.mustard }
    case 'skill':
      return { style: mustards[group % mustards.length](c), thread: c.indigo }
    default:
      return { style: {}, thread: c.indigo } // the name: plain calico, as under every patch
  }
}

// the wrong side of a print, seen where the cloth is folded over: its main colour, faded
const MAIN = { work: 'indigo', project: 'red', school: 'sage', side: 'mustard', skill: 'mustard', contact: 'indigo' }
export const wrongSide = (patch, c) => mix(c.calico, c[MAIN[patch.kind]] || c.ink, patch.kind === 'note' ? 0.08 : 0.34)

// seven offcuts of one kind of cloth, for the block of scraps
export const offcuts = (patch, c) => Array.from({ length: 7 }, (_, i) => cloth(patch, c, i * 8 + 8).style)
