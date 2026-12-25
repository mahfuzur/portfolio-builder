// Where the bulbs go. Each letter is drawn large, off screen, in the single-stroke typeface, thinned until only
// its middle line is left, and that line is followed from end to end and corner to corner, a bulb at equal steps.
// It works for any letter the browser can draw, so a name needs nothing prepared by hand.

const EM = 180 // size the letters are studied at
const PAD = 14

// Zhang and Suen's thinning: peels the outline away, two half-steps at a time.
function thin(px, w, h) {
  const at = [-w, -w + 1, 1, w + 1, w, w - 1, -1, -w - 1] // N NE E SE S SW W NW
  const cells = []
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) if (px[y * w + x]) cells.push(y * w + x)
  let live = cells
  for (let changed = true, guard = 0; changed && guard < 120; guard++) {
    changed = false
    for (let half = 0; half < 2; half++) {
      const drop = []
      for (const i of live) {
        const n = at.map((d) => px[i + d])
        const count = n[0] + n[1] + n[2] + n[3] + n[4] + n[5] + n[6] + n[7]
        if (count < 2 || count > 6) continue
        let turns = 0
        for (let k = 0; k < 8; k++) if (!n[k] && n[(k + 1) % 8]) turns++
        if (turns !== 1) continue
        if (half ? n[0] && n[2] && n[6] : n[0] && n[2] && n[4]) continue
        if (half ? n[0] && n[4] && n[6] : n[2] && n[4] && n[6]) continue
        drop.push(i)
      }
      if (drop.length) {
        changed = true
        for (const i of drop) px[i] = 0
        live = live.filter((i) => px[i])
      }
    }
  }
  // take the inside pixel out of every stair step, so a line is one pixel wide all along
  for (const i of live) {
    const n = at.map((d) => px[i + d])
    for (let r = 0; r < 8; r += 2) {
      const g = (k) => n[(k + r) % 8]
      if (g(0) && g(2) && !g(4) && !g(6) && !g(5)) {
        px[i] = 0
        break
      }
    }
  }
  return live.filter((i) => px[i])
}

// Follows the thinned lines. Returns open and closed runs of points.
function follow(px, cells, w, stroke) {
  const at = [-w, 1, w, -1, -w + 1, w + 1, w - 1, -w - 1]
  const near = (i) => at.map((d) => i + d).filter((j) => px[j])
  const xy = (i) => [i % w, Math.floor(i / w)]
  // junction pixels that touch are one junction
  const node = new Map()
  const nodes = []
  for (const i of cells) {
    const n = near(i).length
    if (n === 2 || node.has(i)) continue
    if (n < 2) {
      node.set(i, nodes.length)
      nodes.push({ p: xy(i), end: true, cells: [i] })
      continue
    }
    const group = [i]
    node.set(i, nodes.length)
    for (let k = 0; k < group.length; k++)
      for (const j of near(group[k]))
        if (!node.has(j) && near(j).length > 2) {
          node.set(j, nodes.length)
          group.push(j)
        }
    const pts = group.map(xy)
    nodes.push({ p: [0, 1].map((c) => pts.reduce((s, p) => s + p[c], 0) / pts.length), end: false, cells: group })
  }
  const seen = new Set()
  const runs = []
  nodes.forEach((from, f) => {
    if (from.end && !near(from.cells[0]).length) runs.push({ pts: [from.p], closed: false })
    for (const start of from.cells)
      for (const first of near(start)) {
        if (node.has(first)) {
          // two nodes side by side with nothing between
          const to = node.get(first)
          if (to > f) runs.push({ pts: [from.p, nodes[to].p], closed: false, spur: from.end || nodes[to].end })
          continue
        }
        if (seen.has(first)) continue
        const pts = [from.p]
        let prev = start
        let here = first
        let to = null
        while (here !== undefined && to === null) {
          seen.add(here)
          pts.push(xy(here))
          const next = near(here).filter((j) => j !== prev && !seen.has(j))
          const stop = next.find((j) => node.has(j) && (node.get(j) !== f || pts.length > 4))
          prev = here
          if (stop !== undefined) to = nodes[node.get(stop)]
          else here = next.find((j) => !node.has(j))
        }
        if (to) pts.push(to.p)
        runs.push({ pts, closed: false, spur: Boolean(to) && from.end !== to.end })
      }
  })
  for (const i of cells) {
    if (seen.has(i) || node.has(i)) continue
    const pts = []
    let here = i
    while (here !== undefined) {
      seen.add(here)
      pts.push(xy(here))
      here = near(here).find((j) => !seen.has(j) && !node.has(j))
    }
    runs.push({ pts, closed: pts.length > 8 })
  }
  // thinning leaves little burrs beside a thick stroke
  return runs.filter((r) => !(r.spur && lengthOf(r.pts) < stroke * 1.1))
}

const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1])
const lengthOf = (pts) => pts.reduce((s, p, i) => (i ? s + dist(p, pts[i - 1]) : 0), 0)

function smooth(pts, closed) {
  const n = pts.length
  if (n < 7) return pts
  return pts.map((p, i) => {
    if (!closed && (i === 0 || i === n - 1)) return p
    const r = closed ? 3 : Math.min(3, i, n - 1 - i)
    let x = 0
    let y = 0
    for (let k = -r; k <= r; k++) {
      const q = pts[(i + k + n) % n]
      x += q[0]
      y += q[1]
    }
    return [x / (2 * r + 1), y / (2 * r + 1)]
  })
}

// cuts a run at its sharp corners, so that a bulb always sits on each of them
function corners({ pts, closed }) {
  const n = pts.length
  const K = 9
  if (n < K * 2 + 2) return [{ pts: smooth(pts, closed), closed }]
  const turn = pts.map((p, i) => {
    if (!closed && (i < K || i >= n - K)) return 0
    const a = pts[(i - K + n) % n]
    const b = pts[(i + K) % n]
    const t = Math.atan2(b[1] - p[1], b[0] - p[0]) - Math.atan2(p[1] - a[1], p[0] - a[0])
    return Math.abs(Math.atan2(Math.sin(t), Math.cos(t)))
  })
  const cuts = []
  for (let i = 0; i < n; i++) {
    if (turn[i] < 0.95) continue
    let top = true
    for (let k = -K; k <= K && top; k++) {
      const j = closed ? (i + k + n) % n : i + k
      if (j >= 0 && j < n && (turn[j] > turn[i] || (turn[j] === turn[i] && k < 0))) top = false
    }
    if (top) cuts.push(i)
  }
  if (!cuts.length) return [{ pts: smooth(pts, closed), closed }]
  if (closed) {
    const spun = [...pts.slice(cuts[0]), ...pts.slice(0, cuts[0]), pts[cuts[0]]]
    const at = [...cuts.map((c) => c - cuts[0]), spun.length - 1]
    return at.slice(1).map((c, i) => ({ pts: smooth(spun.slice(at[i], c + 1)), closed: false }))
  }
  const at = [0, ...cuts, n - 1]
  return at.slice(1).map((c, i) => ({ pts: smooth(pts.slice(at[i], c + 1)), closed: false }))
}

function space({ pts, closed }, step) {
  if (pts.length === 1) return [pts[0]]
  const line = closed ? [...pts, pts[0]] : pts
  const total = lengthOf(line)
  const n = Math.max(closed ? 5 : 1, Math.round(total / step))
  const out = []
  let i = 1
  let gone = 0
  for (let k = 0; k <= (closed ? n - 1 : n); k++) {
    const want = (total * k) / n
    while (i < line.length - 1 && gone + dist(line[i - 1], line[i]) < want) {
      gone += dist(line[i - 1], line[i])
      i++
    }
    const d = dist(line[i - 1], line[i]) || 1
    const t = Math.min(1, (want - gone) / d)
    out.push([line[i - 1][0] + (line[i][0] - line[i - 1][0]) * t, line[i - 1][1] + (line[i][1] - line[i - 1][1]) * t])
  }
  return out
}

const known = new Map()
function study(ch, family) {
  const key = family + ch
  if (known.has(key)) return known.get(key)
  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  ctx.font = `${EM}px ${family}`
  const m = ctx.measureText(ch)
  const l = Math.ceil(m.actualBoundingBoxLeft)
  const up = Math.ceil(m.actualBoundingBoxAscent)
  const w = Math.max(1, l + Math.ceil(m.actualBoundingBoxRight)) + PAD * 2
  const h = Math.max(1, up + Math.ceil(m.actualBoundingBoxDescent)) + PAD * 2
  canvas.width = w
  canvas.height = h
  ctx.font = `${EM}px ${family}`
  ctx.fillText(ch, PAD + l, PAD + up)
  const data = ctx.getImageData(0, 0, w, h).data
  const px = new Uint8Array(w * h)
  let ink = 0
  for (let i = 0; i < px.length; i++) if (data[i * 4 + 3] > 110) ink += px[i] = 1
  const cells = thin(px, w, h)
  const stroke = ink / Math.max(1, cells.length)
  const runs = follow(px, cells, w, stroke).flatMap(corners)
  // from pixels of the study to font sizes, measured from the pen position on the baseline
  for (const r of runs) r.pts = r.pts.map(([x, y]) => [(x - PAD - l) / EM, (y - PAD - up) / EM])
  const letter = { advance: m.width / EM, runs, dense: ink / (w * h) }
  known.set(key, letter)
  return letter
}

const split = (t) => (typeof Intl !== 'undefined' && Intl.Segmenter ? Array.from(new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(t), (g) => g.segment) : Array.from(t))
const WIDE = /[\u1100-\u11ff\u2e80-\u9fff\uac00-\ud7af\uf900-\ufaff\u{20000}-\u{3ffff}]/u

// Places every bulb of a name inside a box. Returns null when the letters would be too small to read as bulbs.
export function layBulbs(rows, family, box, { rtl = false, tallest = 200, least = 6 }) {
  const track = 0.05
  const lines = rows.map((row) => split(row).map((ch) => (ch.trim() ? { ch, ...study(ch, family) } : { ch, advance: 0.35, runs: [] })))
  const widths = lines.map((l) => l.reduce((n, g) => n + g.advance + track, -track))
  const lead = 1.02 // from one baseline to the next, in font sizes
  const cap = 0.75
  // how far the first row really stands up and the last one hangs down, for the letters that do
  const ys = (line) => line.flatMap((g) => g.runs.flatMap((r) => r.pts.map((p) => p[1])))
  const up = Math.max(cap, ...ys(lines[0]).map((y) => -y))
  const down = Math.max(0, ...ys(lines[lines.length - 1]))
  const size = Math.min(tallest / cap, box.w / Math.max(...widths, 0.3), box.h / (up + down + lead * (rows.length - 1)))
  const han = WIDE.test(rows.join(''))
  const tall = size * cap
  let step = Math.max(tall / (han ? 13 : 9.4), least)
  if (tall / step < 6.6) step = Math.max(tall / 6.6, least * 0.68)
  if (tall / step < (han ? 9 : 5.4)) return null
  const block = size * (up + down + lead * (rows.length - 1))
  const bulbs = []
  const grid = new Map()
  lines.forEach((line, r) => {
    let x = box.x + (box.w - widths[r] * size) / 2 + (rtl ? widths[r] * size : 0)
    const base = box.y + (box.h - block) / 2 + size * (up + lead * r)
    for (const g of line) {
      if (rtl) x -= g.advance * size
      for (const run of g.runs)
        for (const [px, py] of space(run, step / size)) {
          const p = { x: x + px * size, y: base + py * size }
          const gx = Math.round(p.x / step)
          const gy = Math.round(p.y / step)
          let clash = false
          for (let i = -1; i <= 1; i++)
            for (let j = -1; j <= 1; j++) for (const q of grid.get(`${gx + i},${gy + j}`) || []) clash ||= Math.hypot(p.x - q.x, p.y - q.y) < step * 0.66
          if (clash) continue
          const k = `${gx},${gy}`
          if (!grid.has(k)) grid.set(k, [])
          grid.get(k).push(p)
          bulbs.push(p)
        }
      x += rtl ? -track * size : (g.advance + track) * size
    }
  })
  return { bulbs, step, tall }
}

// Bulbs along the edge of a frame, evenly, one on every corner.
export function rim({ x, y, w, h }, step) {
  const out = []
  const side = (ax, ay, bx, by) => {
    const n = Math.max(1, Math.round(Math.hypot(bx - ax, by - ay) / step))
    for (let i = 0; i < n; i++) out.push({ x: ax + ((bx - ax) * i) / n, y: ay + ((by - ay) * i) / n })
  }
  side(x, y, x + w, y)
  side(x + w, y, x + w, y + h)
  side(x + w, y + h, x, y + h)
  side(x, y + h, x, y)
  return out
}
