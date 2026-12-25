// Where everything goes on the wall. The items have been measured first, so text of any length has the room it takes.

import { clamp } from './draw'

// 'wide' and 'tall' walls run sideways; on a phone the wall is two screens wide and runs down.
export const modeOf = (w) => (w >= 1000 ? 'wide' : w >= 600 ? 'tall' : 'phone')

export function widthOf(item, mode, vw) {
  if (mode === 'phone') return Math.min(330, vw - 62)
  const wide = mode === 'wide'
  if (item.kind === 'poster') return item.big ? (wide ? Math.min(340, vw * 0.27) : 356) : wide ? 330 : 340
  if (item.kind === 'sticker') return wide ? 262 : 300
  if (item.id === 'interests') return wide ? 540 : 356
  if (item.kind === 'tags') return wide ? (item.tags.length > 6 ? 560 : 380) : item.tags.length > 8 ? 460 : 356
  if (item.look === 'label') return wide ? 540 : 356
  if (item.look === 'wide') return wide ? 760 : 700
  if (item.look === 'square') return wide ? 400 : 364
  if (item.look === 'plaque') return 330
  return wide ? 420 : 364
}

// `size(id)` gives an item's measured width and height, `piece(id, box, options)` sets a title for a box.
export function arrange(m, { mode, vw, view, size, piece }) {
  const at = {}
  const pieces = {}
  const sections = {}
  const put = (id, x, y) => {
    const s = size(id)
    at[id] = { x, y, w: s.w, h: s.h }
    return at[id]
  }
  const paint = (id, x, y, plan) => (pieces[id] = { x, y, w: plan.w, h: plan.h, plan })
  const [about, ...others] = m.sections
  let w
  let h

  if (mode === 'phone') {
    const cw = Math.min(330, vw - 62)
    const edge = 16
    const cols = [edge, edge + cw + 26]
    w = cols[1] + cw + edge + 6
    let y = 64
    for (const s of m.sections) {
      const first = s === about
      const plan = piece(s.id, { w: vw - 14, h: first ? view * 0.46 : 190 }, { rows: first ? 4 : 1 })
      paint(s.id, Math.max(2, (vw - plan.w) / 2 - (first ? 0 : 6)), y, plan)
      // the second column starts beside the title, a little lower than it
      const ends = [y + plan.h + 10, y + (first ? 36 : 46)]
      if (plan.w > cols[1] - 4) ends[1] = Math.max(ends[1], ends[0] - 0)
      const stickers = s.items.filter((i) => i.kind === 'sticker')
      s.items.forEach((item, i) => {
        const near = item.kind === 'sticker' || (first && i < 2) ? 0 : item.kind === 'poster' && stickers.length ? 1 : ends[0] <= ends[1] + 40 ? 0 : 1
        const b = put(item.id, cols[near] + (item.kind === 'sticker' ? (i * 29) % 24 : 0), ends[near])
        ends[near] += b.h + (item.kind === 'sticker' ? 14 : 34)
      })
      const end = Math.max(...ends)
      sections[s.id] = { x: 0, y, w, h: end - y, goX: 0, goY: y - (first ? 30 : 16) }
      y = end + (stickers.length ? 30 : 64)
    }
    h = y + 90
    return finish()
  }

  const wide = mode === 'wide'
  const top = wide ? 118 : 104 // bare wall above the painted band
  const zone = Math.max(520, view - (wide ? 44 : 50))
  let low = 0
  let x = wide ? 46 : 34

  // ---- the name and what hangs round it
  const poster = about.items.find((i) => i.big)
  const label = about.items.find((i) => i.look === 'label')
  const tags = about.items.find((i) => i.kind === 'tags')
  const near = [poster, label, tags].filter(Boolean)
  const plan = piece('about', { w: wide ? vw - 92 - (poster ? size(poster.id).w + 26 : 0) : vw - 56, h: zone * (wide ? (label || tags ? 0.62 : 0.7) : 0.46) }, { rows: 3 })
  const name = paint('about', wide ? x : (vw - plan.w) / 2, top, plan)
  let right = name.x + name.w
  low = name.y + name.h
  if (wide) {
    if (poster) {
      const p = put(poster.id, right + 22, top + 14)
      right = p.x + p.w
      low = Math.max(low, p.y + p.h)
    }
    if (label) put(label.id, x + 40, name.y + name.h + 20)
    // a tall window has room for the tags under the stencil, and for another sheet or two under the poster
    const floor = top + zone
    const below = label ? at[label.id].y + at[label.id].h + 32 : 0
    const deep = label && tags && below + size(tags.id).h < floor
    if (deep) put(tags.id, x + 44, below)
    if (poster && (deep || !tags))
      for (const i of about.items.filter((q) => q.kind === 'poster' && q !== poster)) {
        const y = at[near.findLast((q) => q.kind === 'poster').id]
        if (y.y + y.h + 34 + size(i.id).h > floor) break
        const p = put(i.id, at[poster.id].x + 8, y.y + y.h + 34)
        near.push(i)
        right = Math.max(right, p.x + p.w)
      }
    if (tags && !deep) {
      const l = label ? at[label.id] : { x: x + 20, w: 0 }
      const under = poster ? at[poster.id].y + at[poster.id].h + 34 : 0
      const tx = l.x + l.w + 56
      // beside the first stencil, and clear of the poster when it reaches down that far
      const clear = poster && tx + size(tags.id).w > at[poster.id].x ? under : 0
      const t = put(tags.id, tx, Math.max(name.y + name.h + 34, clear))
      right = Math.max(right, t.x + t.w)
    }
  } else {
    let [a, b] = [name.y + name.h + 14, name.y + name.h + 26]
    const cols = [44, 44 + 356 + 24]
    for (const i of near) {
      const left = i === poster || (!poster && i === near[0])
      const p = put(i.id, cols[left ? 0 : 1], left ? a : b)
      if (left) a += p.h + 34
      else b += p.h + 36
      right = Math.max(right, p.x + p.w)
    }
  }
  near.forEach((i) => (low = Math.max(low, at[i.id].y + at[i.id].h)))

  // ---- a stretch: its title across the top, the rest in columns that start under it and then use the whole height
  const gap = wide ? 46 : 30
  let turns = 0
  const flow = (list, x0, y0, under = 0, full = y0) => {
    let [cx, cy, cw, any] = [x0, y0, 0, false]
    let far = x0
    const floor = top + zone
    const column = [] // what hangs in the column being filled
    const settle = () => {
      // the column does not need all of its height: let it down a little, each one differently
      if (!column.length) return
      const last = at[column.at(-1)]
      const drop = clamp(floor - last.y - last.h, 0, zone * 0.5) * [0.3, 0.72, 0.12, 0.5][turns++ % 4]
      column.forEach((id) => (at[id].y += drop))
      low = Math.max(low, last.y + last.h)
      column.length = 0
    }
    for (const item of list) {
      const s = size(item.id)
      if (any && cy + s.h > floor) {
        settle()
        cx += cw + gap
        cw = 0
        cy = cx < x0 + under - 30 ? y0 : full
      }
      const b = put(item.id, cx, cy)
      column.push(item.id)
      cy = b.y + b.h + (item.kind === 'tags' ? 40 : 36)
      cw = Math.max(cw, b.w)
      far = Math.max(far, b.x + b.w)
      any = true
    }
    settle()
    return far
  }
  const more = about.items.filter((i) => !near.includes(i))
  if (more.length) right = Math.max(right, flow(more, right + gap + 14, top + 6))
  sections.about = { x: 0, y: top, w: right, h: zone, goX: 0, goY: top - (wide ? 30 : 26) }

  const space = wide ? 150 : 110
  x = right + space
  others.forEach((s, n) => {
    const small = s.id === 'education'
    // with next to nothing on the wall, the first stretch hangs under the name, where it can be seen at once
    if (!n && !about.items.length && s.items.length < 3) {
      const t = piece(s.id, { w: wide ? 520 : 420, h: 200 }, {})
      const y = name.y + name.h + (wide ? 20 : 34)
      paint(s.id, name.x + 6, y, t)
      const end = wide ? flow(s.items, name.x + t.w + 40, y + 16) : flow(s.items, name.x + 40, y + t.h + 14)
      right = Math.max(name.x + name.w, end)
      sections[s.id] = { x: name.x, y, w: end - name.x, h: 300, goX: 0, goY: top - 30 }
      x = right + space
      return
    }
    const box = { w: small ? 430 : wide ? 640 : 600, h: small ? 170 : wide ? 230 : 220 }
    const t = piece(s.id, box, {})
    paint(s.id, x, top, t)
    let end
    if (small) {
      // low down, where a builder leaves the date
      const tall = s.items.reduce((a, i) => a + size(i.id).h + 30, 0)
      const y = Math.max(top + t.h + 24, top + zone - tall - 10)
      const drop = Math.min(y - top - t.h - 24, zone * 0.32)
      pieces[s.id].y += Math.max(0, drop)
      end = flow(s.items, x + 34, y)
    } else if (s.id === 'contact') {
      end = cluster(s.items, x + 14, top + t.h + 16, x + t.w)
    } else end = flow(s.items, x + 16, top + t.h + 14, t.w - 16, top + 8)
    right = Math.max(x + t.w, end)
    sections[s.id] = { x: x - 20, y: top, w: right - x + 40, h: zone, goX: x - (wide ? 70 : 30), goY: top - (wide ? 30 : 26) }
    x = right + space
  })

  // stickers crowd together, two or three across, each a little out of line
  function cluster(list, x0, y0, clear) {
    const stickers = list.filter((i) => i.kind === 'sticker')
    const papers = list.filter((i) => i.kind !== 'sticker')
    const across = stickers.length > 8 ? 3 : 2
    const ends = Array(across).fill(y0)
    let far = x0
    stickers.forEach((item, i) => {
      const col = ends.indexOf(Math.min(...ends))
      const b = put(item.id, x0 + col * (size(item.id).w + 16) + ((i * 37) % 24), ends[col] + ((i * 53) % 18) + (col % 2 ? 16 : 0))
      ends[col] = b.y + b.h + 12
      far = Math.max(far, b.x + b.w)
      low = Math.max(low, b.y + b.h)
    })
    // let them down towards the middle of the wall
    const last = Math.max(...ends)
    const drop = clamp(top + zone - last, 0, zone) * (wide ? 0.3 : 0.16)
    stickers.forEach((i) => (at[i.id].y += drop))
    low = Math.max(low, last + drop)
    if (!papers.length) return far
    if (wide) return flow(papers, Math.max(far, clear) + 40, top + 24)
    return Math.max(far, flow(papers, x0 + 70, last + drop + 50))
  }

  w = Math.max(vw + (others.length > 1 ? 60 : 0), right + (wide ? 250 : 170))
  h = Math.max(low + 150, top + view + 60)
  return finish()

  function finish() {
    if (m.rtl) {
      const turn = (b) => (b.x = w - b.x - b.w)
      Object.values(at).forEach(turn)
      Object.values(pieces).forEach(turn)
      Object.values(sections).forEach((s) => {
        s.goX = w - vw - s.goX
        turn(s)
      })
    }
    return { mode, w, h, at, pieces, sections }
  }
}
