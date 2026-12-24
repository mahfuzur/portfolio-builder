// Imposes the measured pieces on one sheet. Everything is computed and repeatable: the same
// résumé in the same window always gives the same sheet. No DOM here.

const OVERLAP = 0.15 // how much of a job's width a project covers

const hit = (a, b, gap) => a.x < b.x + b.w + gap && b.x < a.x + a.w + gap && a.y < b.y + b.h + gap && b.y < a.y + a.h + gap

// A job and the projects printed across it, as one shape made of several rectangles.
function cluster(job, notes, gap) {
  const rects = [{ id: job.id, x: 0, y: 0, w: job.w, h: job.h }]
  if (notes.length) {
    const x = job.w * (1 - OVERLAP)
    const all = notes.reduce((n, p) => n + p.h, 0) + gap * 0.5 * (notes.length - 1)
    // set low enough to cross the thread of the report, and never hanging off its foot by much
    let y = Math.max(job.h * 0.07, Math.min(job.h * 0.36, (job.h - all) * 0.62))
    for (const p of notes) {
      rects.push({ id: p.id, x, y, w: p.w, h: p.h })
      y += p.h + gap * 0.5
    }
  }
  return rects
}

const right = (rects) => Math.max(...rects.map((r) => r.x + r.w))
const foot = (rects) => Math.max(...rects.map((r) => r.y + r.h))

// Lays the shapes on a sheet of width W, each as high up as it will go.
function lay(shapes, first, corner, W, margin, gap, lift) {
  const put = first.map((r) => ({ ...r }))
  shapes.forEach((shape, i) => {
    const w = right(shape)
    const drop = i % 3 === 1 ? gap * 0.55 : 0 // so that neighbours never line up at the top
    const xs = [margin, W - margin - w, ...put.flatMap((r) => [r.x + r.w + gap, r.x])].filter((x) => x >= margin - 1 && x + w <= W - margin + 1)
    let best = null
    for (const x of xs) {
      let y = margin
      for (let guard = 0; guard < 400; guard++) {
        let push = 0
        for (const r of shape)
          for (const p of put) {
            const at = { x: x + r.x, y: y + r.y, w: r.w, h: r.h }
            if (hit(at, p, gap)) push = Math.max(push, p.y + p.h + gap - at.y)
          }
        if (push < 0.5) break
        y += push
      }
      const cost = y + x * 0.1 + foot(shape) * 0.001
      if (!best || cost < best.cost) best = { x, y, cost }
    }
    if (!best) best = { x: margin, y: foot(put) + gap }
    put.push(...shape.map((r) => ({ ...r, x: best.x + r.x, y: best.y + r.y + drop })))
  })
  let width = Math.max(right(put) + margin, corner ? corner.w + margin * 2 : 0)
  if (corner) {
    // the imprint takes the last corner, lifted clear of the locator that sits there
    const x = width - margin - corner.w
    const above = put.filter((r) => r.x + r.w + gap > x)
    const y = above.length ? foot(above) + gap : margin
    const H = Math.max(foot(put), y + corner.h + lift) + margin
    put.push({ ...corner, x, y: H - margin - lift - corner.h })
    return { rects: put, W: width, H }
  }
  return { rects: put, W: width, H: foot(put) + margin }
}

// The largest empty rectangle on a coarse grid of the sheet.
function largestGap(grid, cols, rows) {
  let best = { area: 0 }
  const height = new Array(cols).fill(0)
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) height[c] = grid[r * cols + c] ? 0 : height[c] + 1
    for (let c = 0; c < cols; c++) {
      let low = height[c]
      for (let e = c; e < cols && low; e++) {
        low = Math.min(low, height[e])
        const w = e - c + 1
        // long slivers are left as white space
        const area = Math.min(w, low * 3) * Math.min(low, w * 3)
        if (area > best.area) best = { area, c, r: r - low + 1, w, h: low }
      }
    }
  }
  return best
}

// Flat print for the bare places: slabs, arrows and bundles of rules.
function ornaments(rects, W, H, margin, k, tier) {
  const cell = 40 * k
  const cols = Math.floor(W / cell)
  const rows = Math.floor(H / cell)
  const grid = new Uint8Array(cols * rows)
  const mark = (x, y, w, h) => {
    for (let r = Math.max(0, Math.floor(y / cell)); r < Math.min(rows, Math.ceil((y + h) / cell)); r++)
      for (let c = Math.max(0, Math.floor(x / cell)); c < Math.min(cols, Math.ceil((x + w) / cell)); c++) grid[r * cols + c] = 1
  }
  const pad = tier === 'phone' ? 16 * k : 36 * k
  for (const r of rects) mark(r.x - pad, r.y - pad, r.w + pad * 2, r.h + pad * 2)
  mark(0, 0, W, margin)
  mark(0, H - margin, W, margin + cell)
  mark(0, 0, margin, H)
  mark(W - margin, 0, margin + cell, H)
  const least = (tier === 'phone' ? 100 : 200) * k
  const most = (tier === 'phone' ? 190 : 460) * k
  const out = []
  const counts = {}
  for (let i = 0; i < 14; i++) {
    const g = largestGap(grid, cols, rows)
    if (!g.area) break
    const box = { x: g.c * cell, y: g.r * cell, w: g.w * cell, h: g.h * cell }
    if (Math.min(box.w, box.h) < least) {
      if (box.w * box.h < least * least) break
      mark(box.x, box.y, box.w, box.h)
      continue
    }
    const w = Math.min(box.w, most * (box.w > box.h * 1.4 ? 1.5 : 1))
    const h = Math.min(box.h, most * (box.h > box.w * 1.4 ? 1.5 : 1))
    const shape = w > h * 1.4 ? 'wide' : h > w * 1.4 ? 'tall' : 'square'
    const nth = (counts[shape] = (counts[shape] || 0) + 1)
    const x = box.x + (box.w - w) * (i % 2 ? 0.75 : 0.25)
    const y = box.y + (box.h - h) * (i % 2 ? 0.3 : 0.6)
    out.push({ id: `o${i}`, shape, nth, x, y, w, h })
    mark(x - cell, y - cell, w + cell * 2, h + cell * 2)
  }
  return out
}

// Sets the index words round the edge, clockwise from the first corner. A short index runs round
// more than once, as a printed border does.
function border(words, W, H, margin, k, tier) {
  if (!words.length) return []
  const sides = [
    ['top', W],
    ['right', H],
    ['bottom', W],
    ['left', H],
  ].map(([side, len]) => ({ side, len: len - margin * 2 }))
  const total = sides.reduce((n, s) => n + s.len, 0)
  const breath = (tier === 'phone' ? 34 : 90) * k
  const need = words.reduce((n, w) => n + w.w + breath, 0)
  const times = Math.max(1, Math.min(6, Math.floor(total / need)))
  const shrink = Math.min(1, (total * 0.94) / need)
  const run = Array.from({ length: times }, () => words).flat()
  const spare = Math.max(0, total - need * shrink * times) / run.length
  const out = []
  let s = 0
  let at = 0
  run.forEach((w, i) => {
    const len = w.w * shrink
    while (s < 3 && at + len > sides[s].len) {
      s++
      at = 0
    }
    if (at + len > sides[s].len) return
    const deep = [0.1, 0.3, 0.04, 0.2][i % 4] * margin
    out.push({ ...w, key: i, side: sides[s].side, at: margin + at, deep, size: w.size * shrink })
    at += len + breath * shrink + (w.group ? -breath * 0.7 * shrink : 0) + spare
  })
  return out
}

export function impose(copy, f, size) {
  const { tier, k, vw, vh, margin, gap } = f
  const box = (id) => (size[id] ? { id, x: 0, y: 0, w: size[id].w, h: size[id].h } : null)
  const name = { ...box('name'), x: margin, y: margin }
  const lead = box('editorial')
  const corner = box('imprint')

  const jobs = copy.jobs.map((j) => cluster(box(j.id), j.across.map(box), gap))
  const loose = [
    ...copy.projects.filter((p) => !p.over).map((p) => p.id),
    ...copy.briefs.map((b) => b.id),
    ...(copy.back ? [copy.back.id] : []),
    ...(copy.education ? [copy.education.id] : []),
  ].map((id) => [box(id)])
  // the smaller pieces are dealt out among the reports
  const shapes = []
  const every = loose.length / Math.max(1, jobs.length)
  let dealt = 0
  jobs.forEach((j, i) => {
    shapes.push(j)
    while (dealt < Math.round((i + 1) * every) && dealt < loose.length) shapes.push(loose[dealt++])
  })
  shapes.push(...loose.slice(dealt))

  const first = [name]
  const beside = lead && tier !== 'phone'
  if (beside) first.push({ ...lead, x: name.x + name.w + gap * 1.3, y: margin + (tier === 'desktop' ? 90 : 60) * k })
  else if (lead) shapes.unshift([lead])

  const lift = tier === 'phone' ? 22 : 120
  const least = Math.max(right(first) + margin, ...shapes.map((s) => right(s) + margin * 2))
  let best = null
  const tries = tier === 'phone' ? [2] : tier === 'tablet' ? [1.6, 1.8, 2, 2.2, 2.4, 2.6, 2.8, 3] : [1.4, 1.7, 2, 2.3, 2.6, 2.8, 3, 3.2, 3.4, 3.7, 4, 4.4, 4.8]
  const wanted = tier === 'tablet' ? (2.3 * vw) / (2.2 * vh) : (3 * vw) / (2.5 * Math.max(vh, vw * 0.62))
  for (const t of tries) {
    const sheet = lay(shapes, first, corner, Math.max(least, t * vw), margin, gap, lift)
    const ink = sheet.rects.reduce((n, r) => n + r.w * r.h, 0)
    const cost = (tier === 'phone' ? 0 : Math.abs(Math.log(sheet.W / sheet.H / wanted))) + (1 - ink / (sheet.W * sheet.H)) * 1.6
    if (!best || cost < best.cost) best = { ...sheet, cost }
  }
  // the sheet is always larger than the window it is seen through
  const W = tier === 'phone' ? vw * 2 : Math.max(best.W, vw * 1.15)
  const H = Math.max(best.H, vh * 1.15)
  const rects = best.rects.map((r) => (corner && r.id === 'imprint' ? { ...r, x: W - margin - r.w, y: H - margin - lift - r.h } : r))

  // Creases: equal folds, as many panels as the paper has, shaped as near to a page as they come.
  let fold = null
  for (let c = 1; c <= 6; c++)
    for (let r = 1; r <= 12; r++) {
      const cost = (Math.abs(c * r - copy.panels) / copy.panels) * 1.5 + Math.abs(Math.log(W / c / (H / r)))
      if (c * r <= 12 && (!fold || cost < fold.cost)) fold = { c, r, cost }
    }

  const ornament = ornaments(rects, W, H, margin, k, tier)

  // the slab under the name, run on beneath the first words of the editorial
  const cut = f.name.size
  const last = f.name.lines[f.name.lines.length - 1]
  const from = name.x + last.x + (tier === 'phone' ? 0.9 : 0.62) * cut
  const to = beside ? rects.find((r) => r.id === 'editorial').x + 250 * k : Math.min(W, name.x + name.w + margin)
  const under = { x: from, y: name.y + cut * (f.name.lines.length - 0.46), w: Math.max(to - from, 120 * k), h: cut * 0.46 + (tier === 'phone' ? 30 : 56) * k }

  const flip = (r) => (copy.rtl ? { ...r, x: W - r.x - r.w } : r)
  const place = {}
  for (const r of rects) place[r.id] = flip(r)
  const label = { w: 150 * k, h: 24 * k }
  const panels = []
  for (let r = 0; r < fold.r; r++)
    for (let c = 0; c < fold.c; c++) {
      const at = { x: (W * c) / fold.c + (c ? 14 : 0) * k + (c ? 0 : margin), y: (H * r) / fold.r + (r ? 12 : 0) * k + (r ? 0 : margin * 0.94), ...label }
      const n = r * fold.c + c + 1
      if (!Object.values(place).some((p) => hit(at, p, 2)) && !ornament.some((o) => hit(at, flip(o), 2))) panels.push({ ...at, n })
    }
  // a registration cross where creases meet, unless type is printed there
  const crosses = []
  for (let r = 1; r < fold.r; r++)
    for (let c = 1; c < fold.c; c++) {
      const at = { x: (W * c) / fold.c, y: (H * r) / fold.r }
      if (!Object.values(place).some((p) => hit({ x: at.x - 23, y: at.y - 23, w: 46, h: 46 }, p, 0))) crosses.push(at)
    }
  return {
    W,
    H,
    crosses,
    place,
    fold,
    panels,
    under: flip(under),
    ornament: ornament.map(flip),
    border: border(f.ring, W, H, margin, k, tier),
  }
}
