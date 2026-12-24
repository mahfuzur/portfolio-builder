// Where everything lies, for a desk of any size. All positions are the centre of a sheet, in
// pixels from the top left of the desk. A right-to-left desk is the mirror image.
export const SHEET = { w: 480, h: 640 }

export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v))

// The same number for the same sheet every time, so a desk is untidy in a repeatable way.
export const chance = (n, salt = 0) => {
  const x = Math.sin((n + 1) * 127.1 + salt * 311.7) * 43758.5453
  return x - Math.floor(x)
}

export function plan(W, H, rtl) {
  const flip = (x) => (rtl ? W - x : x)
  if (W < 640) {
    // phone: out-tray above, pile below, and one sheet as wide as the screen between them
    const top = 84
    const peek = 112
    const w = Math.min(W - 28, 440)
    const h = Math.min(660, H - top - peek - 22)
    return {
      mode: 'phone',
      sheet: { w, h },
      desk: 1,
      read: 1,
      pile: { x: W / 2, y: H - peek + 6 + h / 2 },
      middle: { x: W / 2, y: top + (H - top - peek) / 2 - 4 },
      tray: { x: flip(76), y: top - 12, s: 0.3 },
      area: { x: 10, y: top + 6, w: W - 20, h: H - top - 20 },
      type: { cpl: Math.floor((w - 48) / 8.9), room: Math.max(4, Math.floor((h - (h < 540 ? 215 : 285)) / 23)) },
    }
  }
  const type = { cpl: 45, room: 16.4 }
  if (W < 1000 || W < H * 0.95) {
    // tablet: the pile lies half off the near edge of the desk, and the blotter is all for reading
    const read = Math.min(1.2, (W - 60) / SHEET.w, ((H - 60) * 0.7) / SHEET.h)
    const desk = Math.min(0.92, read * 0.8)
    const peek = Math.min(390, H * 0.33)
    return {
      mode: 'tablet',
      sheet: SHEET,
      desk,
      read,
      pile: { x: flip(34 + (SHEET.w * desk) / 2), y: H - peek + (SHEET.h * desk) / 2 },
      middle: { x: W / 2, y: 38 + (SHEET.h * read) / 2 },
      area: { x: 24, y: 24, w: W - 48, h: H - 130 },
      type,
    }
  }
  const read = Math.min(1.4, (W / 1280) * 1.18, (H - 56) / SHEET.h)
  const desk = clamp((W - 262) / SHEET.w - read, 0.7, Math.min(1.15, read * 0.8, (H - 170) / SHEET.h))
  const pile = 40 + (SHEET.w * desk) / 2
  const right = Math.max(150, W * 0.13)
  const left = pile * 2 - 10
  return {
    mode: 'desktop',
    sheet: SHEET,
    desk,
    read,
    pile: { x: flip(pile), y: Math.max(28 + (SHEET.h * desk) / 2, H / 2 - 46) },
    middle: { x: flip(Math.max((left + W - right) / 2, left + (SHEET.w * read) / 2 - 30)), y: H / 2 },
    area: { x: 24, y: 24, w: W - 48, h: H - 110 },
    type,
  }
}

// Where a clicked (not thrown) sheet comes to rest: round the middle of the blotter, never quite the same place.
export function restingPlace(i, g, W, H, rtl) {
  const dir = rtl ? -1 : 1
  const w = SHEET.w * g.desk
  const h = SHEET.h * g.desk
  // steps of the golden section never bunch up, so no sheet lands squarely on the one before
  const across = (i * 0.618 + 0.2) % 1
  const down = (i * 0.755 + 0.4) % 1
  const box =
    g.mode === 'desktop'
      ? { l: w * 1.5 + 8, r: W - 70 - w / 2, t: h / 2 + 18, b: H - h / 2 - 18 }
      : { l: w / 2 + 28, r: W - 28 - w / 2, t: h / 2 + 34, b: h / 2 + 210 }
  const x = box.l + (Math.max(box.r, box.l) - box.l) * across
  return {
    x: dir > 0 ? x : W - x,
    y: box.t + (Math.max(box.b, box.t) - box.t) * down,
    a: (chance(i, 3) * 2 - 1) * 7.5,
  }
}

// "Deal all": overlapping rows, at the largest size that still shows a good part of every sheet.
export function rows(n, g, rtl) {
  const { x, y, w, h } = g.area
  let best = null
  for (let s = g.mode === 'phone' ? 0.62 : 0.8; s >= 0.24; s -= 0.02) {
    const sw = g.sheet.w * s
    const sh = g.sheet.h * s
    if (sw > w || sh > h) continue
    for (let r = 1; r <= 8 && r <= n; r++) {
      const c = Math.ceil(n / r)
      const dx = c > 1 ? Math.min(sw * 1.04, (w - sw) / (c - 1)) : sw
      const dy = r > 1 ? Math.min(sh * 1.04, (h - sh) / (r - 1)) : sh
      if (Math.min(dx, dy) < (g.mode === 'phone' ? 46 : 34)) continue
      const score = s * Math.min(1, dx / sw) ** 0.75 * Math.min(1, dy / sh) ** 0.6
      if (!best || score > best.score) best = { score, s, c, r, dx, dy, sw, sh }
    }
  }
  best = best || { s: 0.24, c: Math.ceil(n / 6), r: 6, dx: 40, dy: 60, sw: g.sheet.w * 0.24, sh: g.sheet.h * 0.24 }
  const { s, c, r, dx, dy, sw, sh } = best
  const top = y + (h - (dy * (r - 1) + sh)) / 2 + sh / 2
  return Array.from({ length: n }, (_, i) => {
    const row = Math.floor(i / c)
    const inRow = Math.min(c, n - row * c)
    const left = x + (w - (dx * (inRow - 1) + sw)) / 2 + sw / 2
    const col = i % c
    const px = left + col * dx + (chance(i, 5) - 0.5) * 8
    return { x: rtl ? x * 2 + w - px : px, y: top + row * dy + (chance(i, 6) - 0.5) * 10, a: (chance(i, 7) * 2 - 1) * 2.6, s }
  })
}
