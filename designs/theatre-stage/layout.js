// Where everything stands. All sizes are in CSS pixels; positions on stage are measured from the opening's corner.

const HELD = 376 // how far the programme reaches into the window while it is held up

const clamp = (v, a, b) => Math.max(a, Math.min(b, v))

export const FLOOR = 0.76 // where the backcloth meets the boards, as a share of the opening's height
export const HANG = 0.9 // where the curtain meets them; the apron lies in front

// The three arrangements. The same limits are used by the media queries in the stylesheet.
export const modeOf = (w, h) => (w <= 600 && h > w ? 'phone' : w / h <= 0.87 ? 'tablet' : 'desktop')

export function measure(w, h, rtl) {
  const mode = modeOf(w, h)
  const phone = mode === 'phone'
  const board = { h: phone ? 112 : clamp(h * 0.135, 74, 124), y: phone ? 8 : clamp(h * 0.014, 4, 14), w: Math.min(w - (phone ? 16 : 48), 760) }
  board.x = (w - board.w) / 2
  const top = board.y + board.h + (phone ? 4 : 8)
  const lipH = phone ? 56 : clamp(h * 0.07, 48, 58)
  const foot = phone ? Math.max(h * 0.6, top + 230) + 40 : mode === 'tablet' ? Math.min(h * 0.68, top + w * 0.86) : h - clamp(h * 0.115, 26, 112)
  const lip = { y: foot - lipH, h: lipH }
  const outer = { y: top, w: phone ? w : mode === 'tablet' ? w : Math.min(w * 0.96, (foot - top) * 1.92) }
  outer.x = (w - outer.w) / 2
  const col = phone ? 24 : clamp(outer.w * 0.075, 34, 92)
  const band = phone ? 20 : clamp((lip.y - top) * 0.09, 18, 50)
  const opening = { x: outer.x + col, y: top + band, w: outer.w - 2 * col, h: lip.y - top - band }
  return { mode, rtl, w, h, board, outer, opening, lip, col, band, short: h < 520 }
}

// The size at which a text fits a card: the largest that needs no more height than there is.
export function fit(text, w, h, max, min = 13, ratio = 0.55, leading = 1.08) {
  const wide = (t) => [...t].reduce((n, c) => n + (/[\u1100-\u11ff\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af\uff00-\uff60]/.test(c) ? 1.85 : /[\p{Lu}mw]/u.test(c) ? 1.3 : 1), 0)
  // a line may also end after a hyphen; such a part joins the next one without a space
  const words = String(text)
    .split(/\s+/)
    .flatMap((t) => t.split(/(?<=\p{L}-)/u).map((part, i) => [wide(part), i ? 0 : 1]))
  for (let s = Math.floor(max); s > min; s--) {
    const room = w / (s * ratio)
    let lines = 1
    let now = 0
    let ok = true
    for (const [n, space] of words) {
      if (n > room) ok = false
      if (now && now + space + n > room) {
        lines++
        now = n
      } else now += (now ? space : 0) + n
    }
    if (ok && lines * s * leading <= h) return s
  }
  return min
}

// The places in one act: how wide its world is, and for each item where it stands and what the spot must cover.
export function setOut(act, { opening: { x: x0, w: W, h: H }, mode, rtl, short }) {
  const phone = mode === 'phone'
  const n = act.items.length
  const kind = act.place
  let world = W
  let items

  if (act.key === 'title') {
    const cw = Math.min(W * 0.82, H * 1.12, 500)
    const ch = Math.max(H * 0.54, Math.min(150, H * 0.66))
    const h = ch + H * 0.18
    // in a narrow window the placard moves aside for the programme held up in the corner
    const aside = mode === 'desktop' && !short ? Math.min(HELD - x0 + cw / 2, W - cw / 2 - 12) : 0
    items = [{ x: Math.max(W / 2, aside), w: cw, h, base: 0.985, card: { w: cw, h: ch }, spot: { y: 0.985 - (h - ch * 0.53) / H, rx: cw * 0.66, ry: ch * 0.82 } }]
  } else if (act.key === 'contact') {
    const w = Math.min(W * 0.95, H * 1.2, 540)
    items = [{ x: W / 2, w, h: H * 0.86, base: 0.985, spot: { y: 0.56, rx: w * 0.62, ry: H * 0.56 } }]
  } else if (kind === 'front') {
    const slot = Math.min(Math.max(W / n, phone ? W * 0.8 : 236), phone ? W * 0.8 : 330)
    const cw = slot * 0.86
    const ch = Math.min(H * 0.5, cw * 0.95)
    const h = ch + H * 0.2
    world = slot * n
    items = act.items.map((_, i) => ({ x: slot * (i + 0.5), w: cw, h, base: 0.985, card: { w: cw, h: ch }, spot: { y: 0.985 - (h - ch * 0.55) / H, rx: cw * 0.64, ry: ch * 0.74 } }))
  } else if (kind === 'set') {
    const cw = Math.min(W * 0.62, H * 0.72, 320)
    const ch = H * 0.4
    items = [{ x: W / 2, w: cw, h: ch + H * 0.13, base: 0.97, card: { w: cw, h: ch }, full: true, spot: { y: 0.56, rx: Math.min(W * 0.46, H * 0.72), ry: H * 0.5 } }]
  } else if (kind === 'flats' || kind === 'street') {
    const flats = kind === 'flats'
    const slot = flats ? clamp(W / Math.max(n, 3.2), phone ? 184 : 166, H * 0.64) : clamp(W / n, phone ? 160 : 156, 230)
    world = slot * n
    const cw = slot * (flats ? 0.84 : 0.88)
    const ch = Math.max(Math.min(H * (flats ? 0.33 : 0.35), cw * 0.86), Math.min(104, H * 0.5))
    items = act.items.map((_, i) => {
      const w = slot * (flats ? 0.88 : 0.985)
      const h = flats ? Math.min(H * 0.75, w * 1.9) : H * (0.6 + 0.045 * ((i * 5) % 4))
      return { x: slot * (i + 0.5), w: cw, h: ch + H * 0.09, base: 0.965, card: { w: cw, h: ch }, back: { w, h, base: 0.85 }, spot: { y: 0.55, rx: slot * 0.57, ry: H * 0.46 } }
    })
  } else if (kind === 'table') {
    const slot = clamp(W / n, phone ? 166 : 164, 270)
    world = slot * n
    const size = Math.min(slot * 0.74, H * 0.38)
    const tagH = Math.max(H * 0.22, Math.min(92, H * 0.29))
    items = act.items.map((it, i) => ({
      x: slot * (i + 0.5),
      w: size,
      h: size,
      base: 0.6,
      slot,
      apart: it.art === 'side',
      tag: { w: slot * 0.88, h: tagH, y: 0.93 - tagH / H },
      // from just above the prop to just below its label
      spot: { y: (0.93 + 0.6 - size / H) / 2, rx: slot * 0.57, ry: (H * 0.33 + size) * 0.56 },
    }))
  } else {
    // a bare stage: the chair in the middle, the rest where the crew left it
    world = Math.max(W, 660)
    const marks = {
      chair: { at: 0.5, w: 0.3, h: 0.46, base: 0.93 },
      lamp: { at: 0.31, w: 0.27, h: 0.56, base: 0.84 },
      ladder: { at: 0.71, w: 0.3, h: 0.66, base: 0.85 },
      coats: { at: 0.11, w: 0.29, h: 0.56, base: 0.88 },
      blank: { at: 0.9, w: 0.34, h: 0.54, base: 0.9 },
    }
    items = act.items.map(({ art }) => {
      const m = marks[art]
      const r = H * Math.max(m.h * 0.62, 0.3)
      return { x: world * m.at, w: H * m.w, h: H * m.h, base: m.base, spot: { y: m.base - m.h * 0.48, rx: r * 0.92, ry: r } }
    })
  }
  if (rtl) items.forEach((it) => (it.x = world - it.x))
  return { world, items }
}

// How far the scene has moved so that the item under the spot is in view.
export const pan = (world, x, W) => (world <= W ? (W - world) / 2 : clamp(W / 2 - x, W - world, 0))
