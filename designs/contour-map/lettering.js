// Finds a place for every word on the sheet. All sizes here are screen pixels: the land is
// scaled by k, the lettering is not, so a small screen gets fewer words and never smaller ones.
import { CELL } from './land'
import { clamp, trace } from './geom'

// scripts whose letters join, or stack, are set straight on a tangent instead of being bent
const JOINED = /[\u0600-\u08ff\u0900-\u0dff\u0e00-\u109f\u1780-\u17ff\u1800-\u18af\ufb50-\ufdff\ufe70-\ufeff]/

export const SIZES = { mountain: 25, slope: 16, year: 13, note: 13, water: 19 }

export function wrap(text, room, width, most) {
  const out = []
  let line = ''
  const push = (w) => {
    const next = line ? `${line} ${w}` : w
    if (width(next) <= room || !line) line = next
    else {
      out.push(line)
      line = w
    }
  }
  for (const w of text.split(/\s+/)) {
    if (width(w) <= room) push(w)
    else {
      // one long word, or a script without spaces: broken where the room ends
      let bit = ''
      for (const c of w) {
        if (width(bit + c) > room && bit) {
          push(bit)
          bit = c
        } else bit += c
      }
      push(bit)
    }
  }
  if (line) out.push(line)
  if (out.length > most) {
    out.length = most
    out[most - 1] = `${out[most - 1].replace(/[…\s]+$/, '')}…`
  }
  return out
}

export function setLetters(land, story, k, measure, small) {
  const { spots, soft, nx, ny } = land
  const W = land.W * k
  const H = land.H * k
  const busy = [] // circles nothing may be lettered over: x, y, r
  const soften = [] // where the contours give way: lines of points and a width
  const hits = (x, y, r) => busy.some((b) => (b[0] - x) ** 2 + (b[1] - y) ** 2 < (b[2] + r) ** 2)
  const at = spots.map((s) => [s.at[0] * k, s.at[1] * k])

  const R = { summit: 22, pass: 22, hut: 21, tarn: 24, common: 17, view: 22 }
  story.stops.forEach((s, i) => busy.push([...at[i], R[s.kind]]))
  const path = land.ridge.map((p) => [p[0] * k, p[1] * k])
  const tracks = spots.filter((s) => s.track).flatMap((s) => Array.from({ length: 8 }, (_, i) => [(s.at[0] + ((s.track[0] - s.at[0]) * i) / 8) * k, (s.at[1] + ((s.track[1] - s.at[1]) * i) / 8) * k]))
  const lines = [...path, ...tracks]
  const streams = land.streams.flatMap((l) => l.filter((_, i) => i % 2 === 0).map((p) => [p[0] * k, p[1] * k]))
  const crossed = (x0, y0, x1, y1, list) => list.reduce((n, p) => n + (p[0] > x0 && p[0] < x1 && p[1] > y0 && p[1] < y1 ? 1 : 0), 0)

  /* ---------- words set straight, beside the thing they name ---------- */

  // spots around a point: [dx, dy, which side of the words is held, cost]
  const around = (r) => [
    [r + 4, 0, 'start', 0],
    [-r - 4, 0, 'end', 4],
    [0, r, 'top', 6],
    [0, -r, 'foot', 8],
    [r * 0.95, r * 0.9, 'start', 9],
    [r * 0.95, -r * 0.9, 'start', 9],
    [-r * 0.95, r * 0.9, 'end', 12],
    [-r * 0.95, -r * 0.9, 'end', 12],
  ]
  const setBlock = (words, { from, options, lead, width, limit = Infinity, reach = Infinity }) => {
    const w = Math.max(...words.map(width))
    const h = words.length * lead
    let best = null
    for (const [dx, dy, hold, cost] of options) {
      const x = from[0] + dx + (hold === 'start' ? 0 : hold === 'end' ? -w : -w / 2)
      const y = from[1] + dy + (hold === 'top' ? 0 : hold === 'foot' ? -h : -h / 2)
      if (x < 14 || y < 14 || x + w > W - 14 || y + h > H - 14) continue
      let blocked = false
      const mine = []
      words.forEach((t, i) => {
        const tw = width(t)
        const tx = hold === 'start' ? x : hold === 'end' ? x + w - tw : x + (w - tw) / 2
        for (let q = 0; q <= tw + 5; q += 11) mine.push([Math.min(tx + q, tx + tw), y + (i + 0.5) * lead, lead * 0.5])
      })
      for (const c of mine) if (hits(...c)) blocked = true
      if (blocked) continue
      const total = cost + crossed(x - 3, y - 2, x + w + 3, y + h + 2, lines) * 14 + crossed(x - 3, y - 2, x + w + 3, y + h + 2, streams) * 9 + Math.max(0, x + w - from[0] - reach, from[0] - x - reach) * 0.9
      if (total < limit && (!best || total < best.total)) best = { total, x, y, w, h, hold, words, mine }
    }
    if (!best) return null
    busy.push(...best.mine)
    words.forEach((t, i) => {
      const tw = width(t)
      const tx = best.hold === 'start' ? best.x : best.hold === 'end' ? best.x + best.w - tw : best.x + (best.w - tw) / 2
      const ty = best.y + (i + 0.5) * lead
      soften.push([[[tx, ty], [tx + tw, ty]], lead * 1.12])
    })
    return { x: best.x, y: best.y, w: best.w, h: best.h, hold: best.hold, words }
  }

  const labels = story.stops.map(() => null)
  const names = []
  const plain = (t) => measure('note', t)

  // a summit's own few words first: they must stand right beside their triangle
  story.stops.forEach((s, i) => {
    if (s.kind !== 'summit' || !s.label) return
    const words = wrap(s.label, small ? 118 : 150, plain, 3)
    labels[i] = setBlock(words, { from: at[i], options: around(26).map(([a, b, c, d]) => [a, b, c, d + (c === 'foot' && s.j % 2 === 0 ? -9 : 0) + (c === 'top' && s.j % 2 ? -7 : 0)]), lead: 16, width: plain, limit: 60 })
  })
  // then the mountain, over its shoulder
  story.mountains.forEach((m) => {
    const size = SIZES.mountain * (small ? 0.88 : 1)
    const width = (t) => measure('mountain', t) * (size / SIZES.mountain)
    const words = wrap(m.job.name, small ? 190 : 250, width, 5)
    const c = [land.middles[m.i][0] * k, land.middles[m.i][1] * k]
    const reach = Math.max(...land.peaks[m.i].map((p) => Math.hypot(p[0] * k - c[0], p[1] * k - c[1])))
    const options = []
    for (const d of [52, 78, 104, 134, 168])
      for (let b = 0; b < 16; b++) {
        const a = (b / 16) * Math.PI * 2
        const [cx, cy] = [Math.cos(a), Math.sin(a)]
        options.push([cx * (d + reach), cy * (d * 0.85 + reach * 0.75), Math.abs(cx) < 0.5 ? (cy > 0 ? 'top' : 'foot') : cx > 0 ? 'start' : 'end', d * 0.35 + (cy > 0.3 ? 0 : 10) + Math.abs(cx) * (small ? 34 : 8)])
      }
    // the years stand under the name, as one block with it
    const full = m.when ? [...words, m.when] : words
    const last = full.length - 1
    const wide = (t) => (m.when && t === full[last] ? plain(t) : width(t))
    const b = setBlock(full, { from: c, options, lead: size * 1.06, width: wide, reach: small ? 178 : Infinity })
    if (b) names.push({ ...b, key: `m${m.i}`, kind: 'mountain', size, lead: size * 1.06, tail: m.when ? 1 : 0 })
  })
  story.stops.forEach((s, i) => {
    if (s.kind === 'tarn' || s.kind === 'common') {
      const wide = (t) => measure('water', t)
      const words = s.kind === 'tarn' ? wrap(s.name, 170, wide, 4) : [s.name]
      const r = s.kind === 'tarn' ? spots[i].r * k : 20
      const options = s.kind === 'tarn' ? [[0, r * 1.32, 'top', 0], [-r * 1.5, 0, 'end', 12], [0, -r * 1.2, 'foot', 14], [r * 1.5, 0, 'start', 16], [r * 1.2, r, 'start', 14]] : [[0, 15, 'top', 0]]
      const b = setBlock(words, { from: at[i], options, lead: 21, width: wide })
      if (b) names.push({ ...b, key: `w${i}`, kind: s.kind, size: SIZES.water, lead: 21, tail: 0 })
    }
    if (s.kind === 'hut') labels[i] = setBlock(wrap(s.name, 130, plain, 3), { from: at[i], options: around(28), lead: 16, width: plain, limit: 90 })
    if (s.kind === 'pass' && s.height) labels[i] = setBlock([`Pass, ${s.height}`], { from: at[i], options: around(25), lead: 16, width: plain, limit: 90 })
    if (s.kind === 'view') labels[i] = setBlock(['Viewpoint'], { from: at[i], options: around(26), lead: 16, width: plain, limit: 90 })
  })

  /* ---------- words that follow a contour ---------- */

  const curves = []
  // one contour near a place, evenly stepped and with its small wrinkles combed out
  const combed = new Map()
  const rings = (level, box) => {
    const key = `${level}|${box.join()}`
    if (combed.has(key)) return combed.get(key)
    const out = []
    for (const line of trace(soft, nx, ny, CELL, level, box)) {
      const pts = []
      let left = 0
      for (let i = 1; i < line.length; i++) {
        const [ax, ay] = [line[i - 1][0] * k, line[i - 1][1] * k]
        const [bx, by] = [line[i][0] * k, line[i][1] * k]
        const len = Math.hypot(bx - ax, by - ay)
        while (left <= len) {
          pts.push([ax + ((bx - ax) * left) / (len || 1), ay + ((by - ay) * left) / (len || 1)])
          left += 6
        }
        left -= len
      }
      if (pts.length < 8) continue
      const closed = Math.hypot(line[0][0] - line[line.length - 1][0], line[0][1] - line[line.length - 1][1]) < 1
      let now = pts
      for (let pass = 0; pass < 3; pass++)
        now = now.map((_, i) => {
          let x = 0
          let y = 0
          let n = 0
          for (let q = -4; q <= 4; q++) {
            const p = now[closed ? (i + q + now.length) % now.length : clamp(i + q, 0, now.length - 1)]
            x += p[0]
            y += p[1]
            n++
          }
          return [x / n, y / n]
        })
      out.push(closed ? [...now, ...now.slice(0, Math.min(now.length, 90))] : now)
    }
    combed.set(key, out)
    return out
  }
  const alongContour = ({ text, kind, levels, box, mine, bearing, from }) => {
    const size = SIZES[kind]
    const w = measure(kind, text)
    const straight = JOINED.test(text)
    const steps = Math.ceil((w + 8) / 6)
    let best = null
    for (const [level, cost] of levels)
      for (const line of rings(level, box)) {
        for (let i = 0; i + steps < line.length; i += 3) {
          let part = line.slice(i, i + steps + 1)
          const mid = part[steps >> 1]
          if (!mine(mid[0] / k, mid[1] / k)) continue
          let [dx, dy] = [part[steps][0] - part[0][0], part[steps][1] - part[0][1]]
          if (dx < 0) {
            part = [...part].reverse()
            dx = -dx
            dy = -dy
          }
          // combing draws a small ring tighter: the line must still be as long as the words
          let run = 0
          for (let q = 1; q < part.length; q++) run += Math.hypot(part[q][0] - part[q - 1][0], part[q][1] - part[q - 1][1])
          if (run < w + 4) continue
          const slant = Math.abs(Math.atan2(dy, dx))
          if (slant > 0.95) continue
          // how much the line bends under the words
          let bend = 0
          let most = 0
          for (let q = 4; q + 4 < part.length; q += 2) {
            const a = Math.atan2(part[q][1] - part[q - 4][1], part[q][0] - part[q - 4][0])
            const b = Math.atan2(part[q + 4][1] - part[q][1], part[q + 4][0] - part[q][0])
            const t = Math.abs(Math.atan2(Math.sin(b - a), Math.cos(b - a)))
            bend += t
            most = Math.max(most, t)
          }
          if (most > (straight ? 0.2 : 0.42) || bend > (straight ? 0.7 : 4)) continue
          let score = cost + slant * 16 + bend * 7
          if (bearing !== undefined && from) {
            const a = Math.atan2(mid[1] - from[1], mid[0] - from[0])
            score += Math.abs(Math.atan2(Math.sin(a - bearing), Math.cos(a - bearing))) * 14
          }
          if (best && score >= best.score) continue
          if (part.some((p, q) => q % 2 === 0 && (hits(p[0], p[1], size * 0.62) || p[0] < 16 || p[1] < 16 || p[0] > W - 16 || p[1] > H - 16))) continue
          score += part.reduce((n, p, q) => n + (q % 2 ? 0 : [...lines, ...streams].some((l) => Math.abs(l[0] - p[0]) < 9 && Math.abs(l[1] - p[1]) < 9) ? 9 : 0), 0)
          if (!best || score < best.score) best = { score, part, mid, level, angle: Math.atan2(dy, dx) }
        }
      }
    if (!best || (kind === 'year' && best.score > 30)) return null
    const { part } = best
    if (straight) {
      const [cx, cy] = best.mid
      const [ux, uy] = [Math.cos(best.angle), Math.sin(best.angle)]
      best.part = Array.from({ length: steps + 1 }, (_, i) => [cx + ux * (i - steps / 2) * 6, cy + uy * (i - steps / 2) * 6])
    }
    best.part.forEach((p, q) => q % 2 === 0 && busy.push([p[0], p[1], size * 0.62]))
    soften.push([best.part, size * 1.02])
    curves.push({ text, kind, size, straight, pts: straight ? best.part : part, mid: best.mid, angle: best.angle })
    return best
  }

  // skills, from the height where a job began up to where it ended
  story.mountains.forEach((m) => {
    const peaks = land.peaks[m.i]
    const box = [Math.min(...peaks.map((p) => p[0])) - 330, Math.min(...peaks.map((p) => p[1])) - 330, Math.max(...peaks.map((p) => p[0])) + 330, Math.max(...peaks.map((p) => p[1])) + 330]
    const mine = (x, y) => {
      let near = Infinity
      let who = -1
      land.peaks.forEach((c, i) => c.forEach((p) => {
        const d = Math.hypot(p[0] - x, p[1] - y)
        if (d < near) [near, who] = [d, i]
      }))
      return who === m.i && near < 240
    }
    const top = land.tops[m.i]
    const list = m.letters.slice(0, small ? 3 : 6)
    const foot = Math.max(top - land.relief + 5, land.every && m.from !== null ? land.level(m.from) : -Infinity)
    list.forEach((text, i) => {
      const want = foot + ((top - 5 - foot) * (i + 0.5)) / list.length
      const levels = []
      for (let l = Math.ceil(top - land.relief + 3); l <= top - 4; l++) levels.push([l, Math.abs(l - want) * 4])
      alongContour({ text, kind: 'slope', levels, box, mine })
    })
    // dates on the dark lines, one above another where there is room
    if (land.every) {
      const from = [land.middles[m.i][0] * k, land.middles[m.i][1] * k]
      let bearing = m.i % 2 ? 2.2 : 0.9
      for (let l = Math.floor((top - 2) / 5) * 5; l > top - land.relief + 1; l -= 5) {
        const date = Math.round(((l + land.base) * land.every) / 5)
        // nothing is said about the years before a job began
        if (m.from === null || date < Math.floor(m.from)) break
        const got = alongContour({ text: String(date), kind: 'year', levels: [[l, 0]], box, mine, bearing, from })
        if (got) bearing = Math.atan2(got.mid[1] - from[1], got.mid[0] - from[0])
      }
    }
  })
  const knoll = land.knoll
  if (knoll) {
    const [x, y] = knoll.at
    const box = [x - 330, y - 230, x + 330, y + 230]
    const crest = land.heightAt(x, y)
    const mine = (a, b) => Math.hypot((a - x) / 1.35, b - y) < 215
    for (const text of story.common.slice(0, small ? 8 : 12)) {
      const levels = []
      for (let q = 1; q < 9; q++) levels.push([Math.floor(crest) - q, q * 2.5])
      alongContour({ text, kind: 'slope', levels, box, mine })
    }
  }

  return { labels, names, curves, soften }
}
