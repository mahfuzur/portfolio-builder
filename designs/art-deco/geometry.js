// Every measurement the drawings and the text share, worked out from the size of the window.

// A box whose top (and bottom, if asked) narrows in steps, like the setbacks of a tower.
// `d` moves the whole outline inwards by that much, for the second hairline.
export function stepped(x0, x1, y0, y1, { n = 0, dx = 0, dy = 0, bn = 0, bdx = dx, bdy = dy } = {}, d = 0) {
  const right = []
  for (let k = 0; k <= n; k++) {
    const x = x1 - d - (n - k) * dx
    right.push([x, y0 + d + k * dy])
    if (k < n) right.push([x, y0 + d + (k + 1) * dy])
  }
  for (let k = bn; k >= 0; k--) {
    const x = x1 - d - (bn - k) * bdx
    if (k < bn) right.push([x, y1 - d - (k + 1) * bdy])
    right.push([x, y1 - d - k * bdy])
  }
  const left = right.map(([x, y]) => [x0 + x1 - x, y]).reverse()
  return `M${[...right, ...left].map(([x, y]) => `${+x.toFixed(2)} ${+y.toFixed(2)}`).join('L')}Z`
}

export function layout(W, H, count) {
  const phone = W < 600
  const flat = phone || H < 600 // the arc needs height; without it the numerals lie in a row
  const tablet = !phone && W < 1024
  const R = tablet ? 152 : H < 760 ? 92 : 112
  const step = count > 1 ? Math.min(tablet ? 36 : 34, 160 / (count - 1)) : 0
  const head = count < 2 ? (flat ? 10 : 56) : flat ? 84 : 12 + R + 40 // one scene has no indicator
  return { W, H, phone, flat, tablet, R, step, head, cx: W / 2 }
}

// The panel behind one scene's text, and the box the text is allowed to use.
const STEPS = [
  { n: 3, dx: 18, dy: 18 },
  { n: 2, dx: 34, dy: 24 },
  { n: 5, dx: 13, dy: 11 },
  { n: 2, dx: 22, dy: 26, bn: 2 },
  { n: 3, dx: 14, dy: 18, bn: 3 },
]
export function panel(scene, L) {
  const { W, H, cx, phone, tablet, flat, head } = L
  const low = H < 600
  if (phone) {
    const band = low ? 18 : Math.round(Math.min(66, H * 0.074))
    const steps = { n: 3, dx: 9, dy: 9, bn: 3 }
    const y0 = head + band
    const y1 = H - band
    const wide = scene.kind === 'interlude'
    return { band, steps, y0, y1, half: cx - 12, top: y0 + 34, bottom: H - y1 + (scene.kind === 'prologue' ? 7 : 32), pad: wide ? 18 : 22 }
  }
  if (scene.kind === 'interlude') {
    const half = Math.min(560, cx - (tablet ? 32 : 48))
    return { y0: head, y1: H, half, top: head + (low ? 6 : 20), bottom: low ? 8 : 28, pad: 0, bare: true }
  }
  let half = tablet ? 296 : Math.max(350, Math.min(440, W * 0.24))
  let steps = STEPS[(scene.act || 0) % STEPS.length]
  let y0 = head + (flat ? 6 : 12)
  let y1 = H - (low ? 12 : tablet ? 64 : 36)
  let pad = tablet ? 46 : 60
  if (scene.kind === 'prologue') {
    half = tablet ? 316 : Math.min(430, W * 0.36)
    steps = { n: 3, dx: tablet ? 40 : 58, dy: low ? 14 : Math.round(H * 0.044) }
    y1 = H + 4
    pad = tablet ? 44 : 64
  }
  if (scene.kind === 'company') {
    half = tablet ? 300 : 380
    steps = { n: 2, dx: 0, dy: 0 }
    y0 += low ? 0 : 34
  }
  if (scene.kind === 'finale') {
    half = tablet ? 236 : 262
    steps = { n: 4, dx: 22, dy: low ? 8 : Math.round(H * 0.026) }
    y1 = H + 4
    pad = 40
  }
  const deep = steps.n * steps.dy
  return {
    steps,
    y0,
    y1,
    half,
    pad,
    top: y0 + deep + (low ? 10 : 20),
    bottom: Math.max(0, H - y1) + (steps.bn ? steps.bn * (steps.bdy ?? steps.dy) : 0) + (y1 > H ? 10 : 24),
  }
}
