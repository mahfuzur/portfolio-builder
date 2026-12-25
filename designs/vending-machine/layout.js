// Where everything behind the glass stands, in pixels, for a glass of a given size.
const clamp = (v, a, b) => Math.max(a, Math.min(b, v))

// Things further back are drawn smaller and pulled towards one point, a little above the middle.
export const TURN = 0.055 // how much further back one turn of a spiral is
export const TURNS = 3
export const back = (geo, x, y, z) => [geo.vx + (x - geo.vx) * (1 - z), geo.vy + (y - geo.vy) * (1 - z)]

const nudge = (id) => [...id].reduce((n, c) => (n * 31 + c.charCodeAt(0)) % 997, 7)

export function layout(plan, W, G) {
  const top = clamp(G * 0.024, 10, 20) // the tube
  const rowH = (G - top) / plan.shelves
  const rail = Math.round(clamp(rowH * 0.18, 18, 30))
  const geo = { W, G, top, rowH, rail, vx: W / 2, vy: G * 0.36, shelves: [], slots: [], byCode: {} }

  for (let r = 0; r < plan.shelves; r++) {
    const row = plan.rows[r]
    const cols = row?.cols || 3
    const lip = Math.round(top + (r + 1) * rowH - rail)
    const slotW = W / cols
    const shelf = { y: top + r * rowH, lip, row, coils: [] }
    geo.shelves.push(shelf)
    const packH = lip - shelf.y - clamp(rowH * 0.07, 4, 16)
    geo.packH = packH
    for (let c = 0; c < cols; c++) {
      const slot = row?.slots[c]
      const x = (c + 0.5) * slotW
      const height = Math.round(packH * (slot ? { packet: 0.94, can: 0.98, multi: 0.92 }[slot.item.pack] || 1 : 1))
      const width = Math.round(slot ? Math.min(slotW * 0.82, height * slot.item.ratio) : Math.min(slotW * 0.7, packH))
      // the spiral is as wide as its pack, and squashed when the pack is wider than it is tall
      const coil = { x, lip, rx: Math.min(slotW * 0.48, width / 2 + Math.max(5, packH * 0.07)), ry: packH * 0.49, slot, width, height, code: slot?.code }
      shelf.coils.push(coil)
      if (!slot) continue
      const item = slot.item
      const middle = Math.abs(x - W / 2) < slotW * 0.3
      const spot = {
        ...slot,
        x,
        left: c * slotW,
        slotW,
        y: lip - height / 2,
        lip,
        width,
        height,
        // items fall towards the middle, so they never go into a side wall
        dir: middle ? (nudge(item.id) % 2 ? 1 : -1) : x < W / 2 ? 1 : -1,
      }
      geo.slots.push(spot)
      geo.byCode[slot.code] = spot
    }
  }
  return geo
}
