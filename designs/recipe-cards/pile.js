// Works out how far each card stands clear of the one in front, so that the whole tin fits the space there is.
// Layers run from the front of the tin to the back. A height is measured up from the front rim.

const PEEK = 66 // the card that hops up by itself

function lay(layers, f, full, o) {
  let y = 4
  let clear = 0 // the highest tab so far: a title has to stand above it to be read
  const at = layers.map((l) => {
    if (l.id === o.open) return { y, show: 0, full: false }
    if (l.tab) {
      y += Math.min(8, o.sliver * 2)
      clear = Math.max(clear, y + o.tab)
      return { y, show: 8, full: true }
    }
    if (!full(l)) {
      y += o.sliver
      return { y, show: o.sliver, full: false }
    }
    const show = f + (o.hop.has(l.id) ? o.finger : 0) + (l.id === o.peek ? PEEK : 0)
    y = Math.max(y, clear) + show
    if (l.id === o.peek) clear = Math.max(clear, y + 14) // it leans, so its high corner needs room
    return { y, show, full: true }
  })
  return { at, total: Math.max(y, clear) }
}

// o: { min, max, dense, tab, sliver, finger, alone, current, hop, peek, open }
export function arrange(layers, room, o) {
  const biggest = (full, low) => {
    for (let f = o.max; f >= low; f--) {
      const r = lay(layers, f, full, o)
      if (r.total <= room) return { ...r, f }
    }
    return null
  }
  let got = biggest(() => true, o.min)
  if (!got) {
    // the section being read first (or, with an ingredient in hand, the cards that list it), then its neighbours while they fit
    const ids = [...new Set(layers.map((l) => l.section))]
    const c = Math.max(0, ids.indexOf(o.current))
    const near = ids.map((id, i) => [id, Math.abs(i - c)]).sort((a, b) => a[1] - b[1])
    const open = new Set(o.hop.size ? [] : [ids[c]])
    const full = (l) => open.has(l.section) || o.hop.has(l.id)
    got = biggest(full, o.dense) || { ...lay(layers, o.min, full, o), f: o.min }
    if (!o.alone && got.f >= o.min && got.total <= room)
      for (const [id] of near) {
        if (open.has(id)) continue
        open.add(id)
        const r = biggest(full, o.min)
        if (r) got = r
        else open.delete(id)
      }
  }
  // blank cards at the back take up whatever is left, so the tin is always packed
  const blanks = []
  for (let y = got.total + 7; y <= room && blanks.length < 60; y += 7) blanks.push(y)
  return { ...got, blanks, height: Math.max(room, got.total) }
}
