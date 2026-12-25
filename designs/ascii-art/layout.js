// How many cells there are, how large they are, and what stands in the sky. Pure: the build uses the usual screen
// of each kind, the browser the real one.
import { bannerWidth, canSpell, setName } from './banner.js'
import { colsOf, compose, landOf, marginOf, seedOf } from './scene.js'

export const MODES = ['wide', 'mid', 'tall']
// the same three questions the stylesheet asks
export const MEDIA = {
  wide: '(min-width: 600px) and (min-aspect-ratio: 9/10)',
  tall: '(max-width: 599.98px)',
}
const USUAL = {
  wide: { W: 1280, H: 800 },
  mid: { W: 820, H: 1180 },
  tall: { W: 390, H: 844 },
}
const ADVANCE = 0.6001 // width of a Cousine letter, in ems

const clamp = (v, a, b) => Math.min(b, Math.max(a, v))

// buttons side by side in a phone's key line: one row for three sections or fewer, otherwise two
export const across = (count) => (count > 4 ? 3 : count === 4 ? 2 : Math.max(1, count))

export function gridFor(mode, W, H, coarse, count) {
  let cols = colsOf(mode)
  let rows
  if (mode === 'wide') {
    rows = 40
    // very broad screens get more columns, nearly square ones more rows, low ones scroll a little
    if (H / rows < 13) rows = 42
    H = Math.max(H, rows * 13)
    if (H / rows < (W / cols) * 1.78) cols = Math.min(240, Math.ceil((W * rows * 1.78) / H))
    if (H / rows > (W / cols) * 2.35) rows = Math.round(H / ((W / cols) * 2.2))
  } else if (mode === 'mid') {
    rows = clamp(Math.round(H / ((W / cols) * 1.76)), 56, 84)
    H = Math.max(H, rows * 13)
  } else {
    rows = clamp(Math.round(H / ((W / cols) * 1.7)), 54, 70)
    H = Math.max(H, rows * 12)
  }
  const cw = W / cols
  const ch = H / rows
  const font = Math.min(cw / ADVANCE, ch / (mode === 'tall' ? 1.12 : 1.2))
  // Text sits on the cells where the cells are large enough to read, and has a size of its own where they are not.
  const own = mode === 'tall' || font < 15
  const text = own ? 16 : font
  const line = own ? 23 : ch
  const step = own ? text * ADVANCE : cw
  const keys = !count ? ch : mode === 'tall' ? (count > 3 ? 105 : 60) : mode === 'mid' ? 57 : coarse ? 50 : ch
  return { mode, cols, rows, cw, ch, font, text, line, step, own, width: W, height: H, keyRows: Math.max(1, Math.round(keys / ch)) }
}

// how many lines a text takes at `per` letters a line; letters of wide scripts count for more
function linesOf(text, per) {
  let lines = 1
  let at = 0
  for (const word of text.split(/\s+/)) {
    let w = 0
    for (const c of word) w += /[\u1100-\u11ff\u2e80-\ua4cf\uac00-\ud7af\uf900-\ufaff\uff00-\uff60]/.test(c) ? 1.7 : 1
    if (at && at + 1 + w > per) {
      lines++
      at = w
    } else at += (at ? 1 : 0) + w
    while (at > per) {
      lines++
      at -= per
    }
  }
  return lines
}

// `sample` draws a name the block alphabets cannot spell; the build has none and leaves the sky to the plain name
export function stage(grid, m, { rtl, sample } = {}) {
  const { mode, cols, rows, keyRows, cw, ch, line, step } = grid
  const pad = marginOf(mode) + Math.floor(Math.max(0, cols - colsOf(mode)) / 6)
  const sky = rows - keyRows - landOf(mode)
  // on a tablet the words stay clear of the tower
  const textCols = Math.min(cols - 2 * pad, mode === 'wide' ? 88 : mode === 'mid' ? 54 : cols)
  const per = Math.floor((textCols * cw) / step)
  const head = [m.name, m.label].filter(Boolean).join(', ')
  const lines = linesOf(head, per) + (m.line ? linesOf(m.line, per) : 0)
  const textRows = Math.ceil((lines * line) / ch)
  const room = Math.max(3, sky - textRows - 2)
  const spelled = canSpell(m.name)
  const banner = spelled ? setName(m.name, cols - 2 * pad, room, mode !== 'wide') : sample ? sample(m.name, mode === 'wide' ? cols - 28 : cols - 2 * pad, room, cw, ch, rtl) : [] // clear of the tower
  const bw = bannerWidth(banner)
  const bx = rtl ? cols - pad - bw : pad
  const tall = spelled || banner.length ? banner.length : room
  // spare rows go above and below the words, not between them
  const spare = Math.max(0, sky - textRows - tall - 2)
  const by = 1 + Math.min(3, Math.floor(spare / 3))
  const ty = by + tall + (mode === 'tall' ? 0.6 : 1)
  const clear = [
    { x: bx, y: 0, w: Math.max(bw, 1), h: by + tall + 1 },
    { x: rtl ? cols - pad - textCols : pad, y: Math.floor(ty) - 1, w: textCols, h: textRows + 3 },
  ]
  const scene = compose({ mode, cols, rows, keyRows, what: m.what, seed: seedOf(m.name), clear, rtl })
  return { grid, scene, banner: { x: bx, y: by, w: bw, rows: banner }, text: { x: pad, y: ty, w: textCols, end: Math.ceil(ty + textRows) } }
}

export const usual = (mode, m, rtl) => stage(gridFor(mode, USUAL[mode].W, USUAL[mode].H, false, m.sections.length), m, { rtl })
