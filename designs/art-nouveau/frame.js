// The shape of a panel: an arched head, sides that wave, a half-round foot. Head and foot keep their proportions; the
// sides are drawn to whatever height the text needs.
export const MODES = {
  wide: { W: 620, cx: 310, head: 400, foot: 210, out: 6, bow: 8, lead: 86, trail: 534, arc: { y: 338, r: 236, half: 24, size: 41 } },
  phone: { W: 390, cx: 195, head: 270, foot: 150, out: 4, bow: 4, lead: 40, trail: 377, arc: { y: 214, r: 133, half: 17, size: 27 } },
}

// How far the halo's drawing is from one side to the other, and where it hangs.
export const HALO = { rim: 94, wide: { width: 584, top: 12 }, phone: { width: 376, top: 10 } }
export const haloBox = (lettering) => ({ w: 2 * (lettering.a + HALO.rim), h: 2 * (lettering.b + HALO.rim) })

export function sizes(mode, panel) {
  // three niches abreast need all the room between the stems
  const m = panel.kind === 'projects' && mode === 'wide' ? { ...MODES.wide, lead: 72, trail: 548 } : MODES[mode]
  if (panel.kind !== 'about') return m
  const box = haloBox(panel.lettering)
  const k = HALO[mode].width / box.w
  const cy = HALO[mode].top + (box.h * k) / 2
  const neck = cy + panel.lettering.b * k
  return { ...m, cy, neck, head: Math.round(neck + (mode === 'wide' ? 104 : 74)) }
}

export function headShape(mode, z) {
  if (z.cy) {
    const { W, cx, head: H, neck, out, lead, trail } = z
    const n = mode === 'wide' ? 96 : 62
    return {
      edge: `M${out} ${H}C${out} ${z.cy - 130} ${cx * 0.36} 4 ${cx} 4S${W - out} ${z.cy - 130} ${W - out} ${H}`,
      window: `M${lead} ${H}C${lead} ${H - 60} ${cx - n} ${H - 34} ${cx - n} ${neck - 34}Q${cx} ${neck - 60} ${cx + n} ${neck - 34}C${cx + n} ${H - 34} ${trail} ${H - 60} ${trail} ${H}`,
    }
  }
  const { lead: l, trail: r } = z
  return mode === 'wide'
    ? {
        edge: 'M6 400C6 170 128 12 310 12S614 170 614 400',
        window: `M${l} 400C${l} 366 111 372 111 334A199 199 0 0 1 509 334C509 372 ${r} 366 ${r} 400`,
      }
    : {
        edge: 'M4 270C4 110 84 8 195 8S386 110 386 270',
        window: 'M40 270C40 240 84 244 84 214A111 111 0 0 1 306 214C306 246 377 236 377 270',
      }
}

export const footShape = (mode, { lead: l, trail: r }) =>
  mode === 'wide'
    ? { edge: 'M6 0C6 120 140 200 310 200S614 120 614 0', window: `M${l} 0C${l} 62 ${l + 74} 74 214 60C262 48 268 24 310 24C352 24 358 48 406 60C${r - 74} 74 ${r} 62 ${r} 0` }
    : { edge: 'M4 0C4 86 90 142 195 142S386 86 386 0', window: 'M40 0C40 44 84 52 122 42C156 34 162 16 195 16C228 16 236 34 270 42C320 54 377 40 377 0' }

// One waving side, from the head down.
function side(x, bow, h) {
  const n = Math.max(1, Math.round(h / 480))
  const u = h / n / 2
  let d = `M${x} 0`
  for (let i = 0; i < n * 2; i++) {
    const [a, b] = i % 2 ? [x + bow, x] : [x, x + bow]
    d += `C${a} ${Math.round((i + 0.42) * u)} ${b} ${Math.round((i + 0.58) * u)} ${b} ${Math.round((i + 1) * u)}`
  }
  return d
}
const upward = (x, bow, h) => {
  const n = Math.max(1, Math.round(h / 480))
  const u = h / n / 2
  let d = `L${x} ${h}`
  for (let i = n * 2; i > 0; i--) {
    const [a, b] = i % 2 ? [x + bow, x] : [x, x + bow]
    d += `C${a} ${Math.round((i - 0.42) * u)} ${b} ${Math.round((i - 0.58) * u)} ${b} ${Math.round((i - 1) * u)}`
  }
  return d
}
export function bodyShape(z, h) {
  const { W, out, lead, trail } = z
  const tall = Math.max(8, Math.round(h))
  const bow = Math.round(z.bow * Math.min(1, tall / 260) * 10) / 10 // a short side bends less
  return {
    h: tall,
    edges: [side(out, bow, tall), side(W - out, -bow, tall)],
    sides: [side(lead, -bow, tall), side(trail, bow * 0.8, tall)],
    fill: `${side(out, bow, tall)}${upward(W - out, -bow, tall)}Z`,
    window: `${side(lead, -bow, tall)}${upward(trail, bow * 0.8, tall)}Z`,
  }
}
