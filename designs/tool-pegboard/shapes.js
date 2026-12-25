// Small makers of path data, shared by the drawings in tools.js and pieces.js.
const n = (v) => Math.round(v * 10) / 10

export const box = (x, y, w, h, r = 0) =>
  r
    ? `M${n(x + r)} ${n(y)}h${n(w - 2 * r)}a${r} ${r} 0 0 1 ${r} ${r}v${n(h - 2 * r)}a${r} ${r} 0 0 1 ${-r} ${r}h${n(2 * r - w)}a${r} ${r} 0 0 1 ${-r} ${-r}v${n(2 * r - h)}a${r} ${r} 0 0 1 ${r} ${-r}z`
    : `M${n(x)} ${n(y)}h${n(w)}v${n(h)}h${n(-w)}z`

export const disc = (cx, cy, r, ry = r) => `M${n(cx - r)} ${n(cy)}a${r} ${ry} 0 1 0 ${2 * r} 0a${r} ${ry} 0 1 0 ${-2 * r} 0z`

// a saw edge from one point to another; `deep` is how far the teeth stand out to the left of the way taken
export function teeth(x1, y1, x2, y2, count, deep) {
  const [dx, dy] = [(x2 - x1) / count, (y2 - y1) / count]
  const len = Math.hypot(dx, dy)
  const [ox, oy] = [(dy / len) * deep, (-dx / len) * deep]
  let d = ''
  for (let i = 0; i < count; i++) d += `L${n(x1 + dx * (i + 0.15) + ox)} ${n(y1 + dy * (i + 0.15) + oy)}L${n(x1 + dx * (i + 1))} ${n(y1 + dy * (i + 1))}`
  return d
}

// short parallel strokes, as on a rule or a file
export function ticks(x, y, step, lengths) {
  return lengths.map((l, i) => `M${n(x)} ${n(y + i * step)}h${n(l)}`).join('')
}
