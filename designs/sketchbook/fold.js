// Geometry of a sheet being folded over by its bottom-right corner.
// If the corner C has been pulled to P, the crease is the perpendicular bisector
// of CP: everything on C's side of it is mirrored across and shows its back.

function halfPlane(poly, mx, my, nx, ny, sign) {
  const out = []
  const side = ([x, y]) => sign * ((x - mx) * nx + (y - my) * ny)
  poly.forEach((a, i) => {
    const b = poly[(i + 1) % poly.length]
    const da = side(a)
    const db = side(b)
    if (da >= 0) out.push(a)
    if (da >= 0 !== db >= 0) {
      const t = da / (da - db)
      out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t])
    }
  })
  return out
}

const toClip = (poly) =>
  poly.length < 3 ? 'polygon(0 0)' : `polygon(${poly.map(([x, y]) => `${x.toFixed(1)}px ${y.toFixed(1)}px`).join(',')})`

export function fold(w, h, px, py) {
  const dx = w - px
  const dy = h - py
  const d = Math.hypot(dx, dy) || 0.001
  const nx = dx / d
  const ny = dy / d
  const mx = (w + px) / 2
  const my = (h + py) / 2
  const sheet = [[0, 0], [w, 0], [w, h], [0, h]]
  const a11 = 1 - 2 * nx * nx
  const a12 = -2 * nx * ny
  const a22 = 1 - 2 * ny * ny
  const k = 2 * (mx * nx + my * ny)
  return {
    d,
    mx,
    my,
    angle: Math.atan2(ny, nx),
    keep: toClip(halfPlane(sheet, mx, my, nx, ny, -1)),
    // the back of the sheet is laid out left to right, so mirror it first
    flap: toClip(halfPlane(sheet, mx, my, nx, ny, 1).map(([x, y]) => [w - x, y])),
    matrix: `matrix(${-a11},${-a12},${a12},${a22},${w * a11 + k * nx},${w * a12 + k * ny})`,
    // crease in the back's own coordinates, for shading
    shade: `translate(${w - mx}px,${my}px) rotate(${Math.atan2(ny, -nx)}rad)`,
  }
}

// paper does not stretch: the corner can only reach as far as the binding allows
export function reach(w, h, x, y) {
  let dx = x
  let dy = y - h
  let l = Math.hypot(dx, dy)
  if (l > w) {
    dx *= w / l
    dy *= w / l
  }
  let px = dx
  let py = h + dy
  const diag = Math.hypot(w, h)
  l = Math.hypot(px, py)
  if (l > diag) {
    px *= diag / l
    py *= diag / l
  }
  return [px, py]
}
