// Which control is next in a direction, judged by where things stand on the screen.
// Because it looks at the screen, a mirrored layout mirrors the arrows and the stick by itself.
const box = (el) => {
  const r = el.getBoundingClientRect()
  return { el, l: r.left, r: r.right, t: r.top, b: r.bottom, x: (r.left + r.right) / 2, y: (r.top + r.bottom) / 2, seen: r.width > 0 && r.height > 0 }
}
const gap = (a1, a2, b1, b2) => Math.max(0, b1 - a2, a1 - b2)

export function nearest(from, list, dir) {
  const a = box(from)
  const flat = dir === 'left' || dir === 'right'
  let best = null
  let least = Infinity
  for (const b of list.map(box)) {
    if (b.el === from || !b.seen) continue
    const ahead = { left: a.l - b.r, right: b.l - a.r, up: a.t - b.b, down: b.t - a.b }[dir]
    if (ahead < -8) continue
    const aside = flat ? gap(a.t, a.b, b.t, b.b) : gap(a.l, a.r, b.l, b.r)
    if (flat && aside > 0) continue // sideways stays in the row
    const off = flat ? Math.abs(a.y - b.y) : Math.abs(a.x - b.x)
    const cost = ahead + aside * 3 + off * 0.3
    if (cost < least) {
      least = cost
      best = b.el
    }
  }
  return best
}

// On a freshly turned page: the control on the side the page came in from, at about the same height.
export function entering(list, dir, y) {
  const all = list.map(box)
  const edge = dir === 'right' ? Math.min(...all.map((b) => b.x)) : Math.max(...all.map((b) => b.x))
  const column = all.filter((b) => Math.abs(b.x - edge) < 8)
  column.sort((p, q) => Math.abs(p.y - y) - Math.abs(q.y - y))
  return column[0]?.el
}
