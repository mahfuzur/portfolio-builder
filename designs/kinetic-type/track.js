// The scroll track. Each word owns a screen and a half of it; each further page of facts adds most of a screen.
const WORD = 1.5
const PAGE = 0.8

export function makeTrack(sections, pages, H) {
  const stops = []
  let y = 0
  sections.forEach((x, word) => {
    const n = pages[x.id]?.length || 1
    const len = (WORD + PAGE * (n - 1)) * H
    for (let page = 0; page < n; page++) {
      stops.push({ word, page, start: y + (len * page) / n, len: len / n, from: y, whole: len })
    }
    y += len
  })
  return { stops, length: y, H }
}

export function stopAt(track, y) {
  let i = 0
  while (i < track.stops.length - 1 && y >= track.stops[i + 1].start) i++
  return i
}

// Shares facts out over pages: as many as fit the height, and never more than `each`.
export function share(heights, joined, room, gap, foot, each = Infinity, footAlways) {
  const pack = (space) => {
    const out = []
    let page = []
    let used = 0
    heights.forEach((h, i) => {
      const g = page.length ? (joined[i] ? 0 : gap) : 0
      if (page.length && (used + g + h > space || page.length >= each)) {
        out.push(page)
        page = [i]
        used = h
      } else {
        page.push(i)
        used += g + h
      }
    })
    if (page.length) out.push(page)
    return out
  }
  const all = pack(footAlways ? room - foot : room)
  return all.length > 1 && !footAlways ? pack(room - foot) : all
}
