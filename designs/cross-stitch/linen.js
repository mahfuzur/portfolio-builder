// Everything on the sampler that is finished before anyone arrives: the cloth, the border and the dividers.
// They are small repeating tiles, written as SVG into one style sheet, so they are there without scripts.
import { mix, svgTile } from './thread'

// A length of the border, drawn with its outer edge at the top. `pad` widens the repeat so that a whole
// number of them fits each width of the linen (15 x 13 on a desktop, 9 x 11 on a tablet, 7 x 9 on a phone).
const GARLAND = ['IIIIIIIIIII', '...........', '.....R.....', 'M...RGR...M', 'MM.RRRRR.MM', '.MM..M..MM.', '...MMMMM...']
const SLIM = ['....R....', 'MM.RGR.MM', '.MMMRMMM.']
const CORNER = ['IIIIIII', 'I......', 'I..G...', 'I.GRG..', 'I..G...', 'I.....M', 'I....MM']
const SLIM_CORNER = ['.G.', 'GRG', '.G.']
const RULE = ['....R....', 'MM.RGR.MM', '....R....']

const crosses = (rows) => rows.flatMap((r, y) => [...r].flatMap((c, x) => (c === '.' ? [] : [[x, y, c]])))
const widen = (rows, pad) => rows.map((r) => r[0].repeat(pad) + r + r[r.length - 1].repeat(pad))

function edges(rows, colours) {
  const w = rows[0].length
  const h = rows.length
  const px = crosses(rows)
  const turn = (f, a, b) => svgTile(a, b, px.map(([x, y, c]) => [...f(x, y), c]), colours)
  return {
    top: turn((x, y) => [x, y], w, h),
    bottom: turn((x, y) => [x, h - 1 - y], w, h),
    left: turn((x, y) => [y, x], h, w),
    right: turn((x, y) => [h - 1 - y, x], h, w),
  }
}
function corners(rows, colours) {
  const n = rows.length
  const px = crosses(rows)
  const turn = (f) => svgTile(n, n, px.map(([x, y, c]) => [...f(x, y), c]), colours)
  return { nw: turn((x, y) => [x, y]), ne: turn((x, y) => [n - 1 - x, y]), sw: turn((x, y) => [x, n - 1 - y]), se: turn((x, y) => [n - 1 - x, n - 1 - y]) }
}

// Plain weave, two threads to a cross, with a few thicker and thinner threads so it does not look printed.
function weave(linen) {
  const size = 50
  const pale = mix(linen, 255, 0.2)
  const deep = mix(linen, 0, 0.045)
  const gap = mix(linen, 0, 0.13)
  let slubs = ''
  let seed = 7
  const next = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  for (let i = 0; i < 26; i++) {
    const at = Math.floor(next() * size) + 0.5
    const shade = next() > 0.5 ? '#fff' : '#7a6440'
    const from = Math.floor(next() * size)
    const len = 12 + Math.floor(next() * 38)
    const d = i % 2 ? `M${at} ${from}v${len}M${at} ${from - size}v${len}` : `M${from} ${at}h${len}M${from - size} ${at}h${len}`
    slubs += `<path d="${d}" stroke="${shade}" stroke-width=".8" stroke-opacity="${(0.02 + next() * 0.05).toFixed(2)}"/>`
  }
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" width="400" height="400" fill="none">` +
    `<defs><pattern id="w" width="2" height="2" patternUnits="userSpaceOnUse"><path d="M0 0h2v2H0z" fill="${gap}"/><path d="M0 .5h2M0 1.5h2" stroke="${deep}" stroke-width=".8"/><path d="M.5 0v1M1.5 1v1" stroke="${pale}" stroke-width=".8"/></pattern></defs>` +
    `<path d="M0 0h${size}v${size}H0z" fill="url(#w)"/>${slubs}</svg>`
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`
}

export function linenStyles(root, colours) {
  const set = (o, prefix) => Object.entries(o).map(([k, v]) => `--${prefix}-${k}:${v};`).join('')
  return (
    `.${root}{--weave:${weave(colours.linen)};--rule:${svgTile(9, 3, crosses(RULE), colours)};` +
    `${set(edges(SLIM, colours), 'edge')}${set(corners(SLIM_CORNER, colours), 'corner')}}` +
    `@media(min-width:600px){.${root}{${set(edges(GARLAND, colours), 'edge')}${set(corners(CORNER, colours), 'corner')}}}` +
    `@media(min-width:1100px){.${root}{${set(edges(widen(GARLAND, 1), colours), 'edge')}}}`
  )
}
