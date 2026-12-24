// Cuts the measured blocks into pages. Everything here is in pixels.
// A paragraph is never rewritten to split it: a page shows a run of its lines, so the
// line breaks, the hyphens and any script come out exactly as the browser set them.

const SPLITS = new Set(['p', 'ip', 'note', 'type'])
const CONTENTS_LINES = 14

// heights: Map of block key -> height. page: { height, line }.
export function paginate(sections, heights, page) {
  const pages = []
  const starts = {}
  const H = page.height + 1
  for (const section of sections) {
    let y = 0
    let entries = 0
    let now
    const open = () => {
      now = { section: section.id, items: [] }
      pages.push(now)
      y = 0
      entries = 0
    }
    open()
    starts[section.id] = pages.length
    section.blocks.forEach((b, i) => {
      const h = heights.get(b.key) || 0
      if (SPLITS.has(b.t)) {
        const lines = Math.max(1, Math.round(h / page.line))
        let from = 0
        while (from < lines) {
          const left = lines - from
          let take = Math.min(left, Math.floor((H - y) / page.line))
          // no single line alone at the foot or the head of a page
          if (take < left && left - take < 2) take = left - 2
          if (take < left && take < 2 && y > 0) {
            open()
            continue
          }
          take = Math.max(1, take)
          now.items.push({ b, from, to: from + take, of: lines })
          y += take * page.line
          from += take
          if (from < lines) open()
        }
        return
      }
      // the closing ornament is dropped when there is no room for it
      if (b.t === 'tail' && y + h > H) return
      // a family's name stays with its first title
      const next = section.blocks[i + 1]
      const need = b.t === 'family' && next?.t === 'work' ? h + (heights.get(next.key) || 0) : h
      const full = b.t === 'toc' && entries >= CONTENTS_LINES
      if (y > 0 && (y + need > H || full)) open()
      now.items.push({ b, from: 0, to: 1, of: 1 })
      if (b.t === 'toc') entries++
      y += h
    })
  }
  return { pages, starts }
}

// A place in the book that survives a new page size: a block, and how far into it.
export const anchorOf = (page) => {
  const it = page?.items[0]
  return it ? { b: it.b.key, f: Math.round((it.from / it.of) * 1000) / 1000 } : null
}
export function pageOf(pages, anchor) {
  const i = pages.findIndex((p) => p.items.some((it) => it.b.key === anchor.b && anchor.f < it.to / it.of - 0.0005 && anchor.f >= it.from / it.of - 0.0005))
  if (i >= 0) return i + 1
  return pages.findIndex((p) => p.items.some((it) => it.b.key === anchor.b)) + 1
}
