// Where everything stands. All numbers are in the cabinet's own units; the camera scales them to the screen.
export const OBJ = 440 // an object's box
const HEAD = 26 // air above the tallest object
export const RISER = 136 // the step the objects stand on; the labels lean against its front
const BOARD = 58 // a shelf, seen from the front, with its engraved plates
export const ROW = HEAD + OBJ + RISER + BOARD

const FRAMES = {
  6: { cell: 680, stile: 128, gutter: 52, top: 150, base: 176 },
  4: { cell: 672, stile: 120, gutter: 44, top: 150, base: 176 },
  2: { cell: 640, stile: 56, gutter: 12, top: 130, base: 150 },
}
const wide = (item, cols) => (item.kind === 'card' ? Math.min(2, cols) : 1)

// Fills shelves from left to right. A section starts a new shelf, except that the side project may
// stand at the end of a second shelf of projects, and education may share the side project's shelf.
function pack(sections, cols) {
  const rows = []
  sections.forEach((sec, k) => {
    const need = sec.items.reduce((n, x) => n + wide(x, cols), 0)
    const last = rows[rows.length - 1]
    const before = sections[k - 1]?.id
    const guest = (sec.id === 'side' && before === 'projects' && sections[k - 1].items.length > cols) || (sec.id === 'education' && before === 'side')
    if (last && guest && last.used + need <= cols) {
      last.parts.push({ sec, items: sec.items, n: need })
      last.used += need
      return
    }
    let row = null
    for (const item of sec.items) {
      const w = wide(item, cols)
      if (!row || row.used + w > cols) {
        row = { parts: [{ sec, items: [], n: 0 }], used: 0 }
        rows.push(row)
      }
      row.parts[0].items.push(item)
      row.parts[0].n += w
      row.used += w
    }
  })
  return rows
}

// How the luggage tags hang from the key: the angle of each and the length of its string
export function fan(count) {
  const n = Math.min(count, 6)
  const spread = Math.min(24, 84 / Math.max(n, 1))
  return Array.from({ length: n }, (_, i) => ({ a: (i - (n - 1) / 2) * spread, drop: 62 + ((i * 47) % 64) }))
}
// how far they swing out to one side of it
const reach = (count) => Math.max(...fan(count).map(({ a, drop }) => {
  const r = (Math.abs(a) * Math.PI) / 180
  return Math.sin(r) * (drop + 268) + Math.cos(r) * 54
}))

export function arrange(m, most) {
  // a small collection gets a narrower cabinet, so that it stands nearer
  const widest = Math.max(...m.sections.map((sec) => sec.items.reduce((n, x) => n + wide(x, most), 0)))
  const cols = most === 2 ? 2 : Math.max(Math.min(most, widest), 3)
  const f = FRAMES[most]
  const inner = cols * f.cell
  const W = inner + 2 * (f.stile + f.gutter)
  const left = f.stile + f.gutter
  const flip = (x) => (m.rtl ? W - x : x)
  const spots = {}
  const plates = []
  const dividers = []

  const rows = pack(m.sections, cols)
  rows.forEach((row, r) => {
    const y = f.top + r * ROW
    const step = y + HEAD + OBJ // the ground the objects stand on
    let x0 = left
    row.parts.forEach((part, k) => {
      const span = row.parts.length === 1 ? inner : (inner * part.n) / row.used
      if (k) dividers.push({ x: flip(x0), y, h: ROW - BOARD })
      const pitch = Math.min(span / part.n, f.cell * 1.5)
      let x = x0 + (span - pitch * part.n) / 2
      for (const item of part.items) {
        const w = pitch * wide(item, cols)
        spots[item.id] = { x: flip(x + w / 2), y: step, w: item.kind === 'card' ? 2 * f.cell : f.cell, row: r }
        x += w
      }
      plates.push({ key: `${part.sec.id}-${r}`, sec: part.sec.id, title: part.sec.title, x: flip(x0 + span / 2), y: y + ROW - BOARD / 2 })
      x0 += span
    })
  })

  let H = f.top + rows.length * ROW
  const drawers = m.sections.filter((sec) => sec.rest.length)
  const across = most === 2 ? 1 : Math.min(2, Math.max(1, drawers.length))
  const deep = 250
  drawers.forEach((sec, i) => {
    const w = (W - 2 * f.stile) / across
    spots[`drawer-${sec.id}`] = { x: flip(f.stile + w * ((i % across) + 0.5)), y: H + Math.floor(i / across) * deep + deep, w: Math.min(w - 40, 1700), h: deep - 40, row: rows.length }
  })
  H += Math.ceil(drawers.length / across) * deep
  let lock = null
  if (m.contact) {
    if (most === 2) {
      lock = { x: W / 2, y: H + 150 }
      H += 700
    } else lock = { x: flip(W - f.stile / 2), y: f.top + Math.min(rows.length - 1, 2) * ROW + 150 }
    spots.contact = { x: lock.x, y: lock.y + 420, w: 420, row: most === 2 ? rows.length : Math.min(rows.length - 1, 2) }
  }
  // what the tags need beside the cabinet
  const beside = lock && most !== 2 ? Math.max(100, reach(m.contact.links.length) - f.stile / 2 + 30) : 0
  const floor = H // where the plinth begins
  H += f.base
  return { most, cols, W, H, frame: f, rows: rows.length, spots, plates, dividers, lock, beside, floor, bottom: f.top + rows.length * ROW }
}
