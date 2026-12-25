// Where the room's lines are, how large every block is and what is lettered on it, and where each block stands
// when the room is tidy. Nothing here touches the page: `measure(text, px, latin)` is handed in.
import { isLatin, yearsOf } from './model'

const clamp = (v, a, b) => Math.max(a, Math.min(b, v))
const MOST_BLOCKS = 12 // what one section spills at most; the rest stay in a crate
const FULL = 0.62 // how much of the floor space blocks may take up before the room counts as full

// ---- lettering
// a list of words, or of characters for scripts that do not put spaces between words
const pieces = (text) => {
  const words = text.split(/\s+/).filter(Boolean)
  if (words.length === 1 && [...text].length > 5 && /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Thai}]/u.test(text)) return { parts: [...text], glue: '' }
  return { parts: words, glue: ' ' }
}

// The name in one to three lines, as large as its box allows.
export function fitName(name, w, h, most, measure) {
  const latin = isLatin(name)
  const { parts, glue } = pieces(name)
  const lead = latin ? 1.06 : 1.16
  let best = null
  const widths = new Map()
  const wide = (a, b) => {
    const key = a * 100 + b
    if (!widths.has(key)) widths.set(key, measure(parts.slice(a, b).join(glue), 100, latin) / 100)
    return widths.get(key)
  }
  const n = Math.min(parts.length, 24)
  const consider = (cuts) => {
    const ends = [0, ...cuts, parts.length]
    const wides = ends.slice(1).map((e, i) => wide(ends[i], e))
    const size = Math.min(w / Math.max(...wides), h / (wides.length * lead), most)
    if (!best || size > best.size + 0.5) best = { size, lines: ends.slice(1).map((e, i) => parts.slice(ends[i], e).join(glue)), width: Math.max(...wides) * size }
  }
  consider([])
  for (let i = 1; i < n; i++) {
    consider([i])
    for (let j = i + 1; j < n; j++) consider([i, j])
  }
  const size = Math.max(16, Math.floor(best.size))
  return { ...best, size, latin, lead, height: Math.round(best.lines.length * size * lead) }
}

const cutTo = (text, px, latin, most, measure) => {
  if (measure(text, px, latin) <= most) return text
  const chars = [...text]
  let lo = 1
  let hi = chars.length
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1
    if (measure(chars.slice(0, mid).join('').trimEnd() + '…', px, latin) <= most) lo = mid
    else hi = mid - 1
  }
  return chars.slice(0, lo).join('').trimEnd() + '…'
}

// how many lines a text runs to, close enough to leave room for it
const countLines = (text, px, w, measure) => {
  let lines = 1
  let x = 0
  for (const word of text.split(/\s+/)) {
    const l = measure(`${word} `, px, null)
    if (x && x + l > w) {
      lines++
      x = 0
    }
    if (l > w) lines += Math.floor(l / w)
    x += l > w ? l % w : l
  }
  return lines
}

// a square with its name in up to four lines
function square(text, side, small, measure) {
  const latin = isLatin(text)
  const { parts, glue } = pieces(text)
  const lead = latin ? 1.12 : 1.2
  const inner = side - 16
  let last = null
  for (let px = Math.round(side * 0.27); px >= small; px--) {
    const lines = []
    let line = ''
    for (const p of parts) {
      const next = line ? line + glue + p : p
      if (line && measure(next, px, latin) > inner) {
        lines.push(line)
        line = p
      } else line = next
    }
    lines.push(line)
    last = { lines, font: px, latin }
    if (lines.length * px * lead <= inner && lines.every((l) => measure(l, px, latin) <= inner)) return last
  }
  const fit = Math.max(1, Math.floor(inner / (last.font * lead)))
  const lines = last.lines.length > fit ? [...last.lines.slice(0, fit - 1), last.lines.slice(fit - 1).join(glue)] : last.lines
  return { ...last, lines: lines.map((l) => cutTo(l, last.font, latin, inner, measure)) }
}

// ---- the room
export function layout(model, W, Hgt, now, measure) {
  const mode = W < 600 ? 'phone' : W < 1000 && W < Hgt * 1.15 ? 'tablet' : 'wide' // a phone on its side gets the wide room
  const phone = mode === 'phone'
  const side = phone ? 8 : 16
  const line = phone ? 3 : 4
  const strip = phone ? 58 : 64
  const left = side + line
  const right = W - side - line
  const top = side + line
  const floor = Hgt - strip
  const tall = floor - top
  const thick = phone ? 6 : 8
  const mirror = (x, w) => (model.rtl ? W - x - w : x)

  const shelf = phone ? right - left : Math.min(500, (right - left) * (mode === 'wide' ? 0.46 : 0.62))
  const ledgeY = Math.round(top + tall * { phone: 0.5, tablet: 0.51, wide: 0.55 }[mode])
  const lx = phone ? left : mirror(right - shelf, shelf)
  const ledge = { x0: lx, x1: lx + shelf, y: ledgeY, thick, wall: model.rtl ? 'left' : 'right' }

  // the two lines that are bolted up, and the wall text
  const pad = phone ? 12 : 24
  let name
  let words // the sentence
  let text
  const say = (w, px, most) => {
    let size = px
    let lines = countLines(model.sentence, size, w, measure)
    while (lines > most && size > px - 4) lines = countLines(model.sentence, --size, w, measure)
    return { w, size, most: Math.min(lines, most), height: model.sentence ? Math.round(Math.min(lines, most) * size * 1.4) : 0 }
  }
  if (phone) {
    const w = right - left - pad * 2 - 12
    name = { x: left + pad + 6, y: top + pad + 2, ...fitName(model.name, w, tall * 0.135, 74, measure) }
    words = say(w, 15, 3)
    words.y = name.y + name.height + 8
    words.x = name.x
    text = { x: left + pad + 6, y: words.y + words.height + 14, w }
  } else if (mode === 'tablet') {
    const w = right - left - pad * 2 - 24
    name = { x: left + pad + 12, y: top + pad + 8, ...fitName(model.name, w, (ledgeY - top) * 0.36, 170, measure) }
    text = { y: name.y + name.height + 26, w: shelf - 20 }
    text.x = ledge.x0 + (model.rtl ? 12 : 0)
    words = say(right - left - shelf - pad * 2 - 12, 18, 9)
    words.y = text.y + 2
    words.x = left + pad + 12
  } else {
    const w = right - left - shelf - pad * 2 - 64
    name = { x: left + pad + 12, y: top + pad + 12, ...fitName(model.name, w, (ledgeY - top) * 0.7, 230, measure) }
    words = say(Math.min(w, 560), 21, 3)
    words.y = name.y + name.height + 14
    words.x = name.x
    text = { x: ledge.x0 + (model.rtl ? 12 : 0), y: top + pad + 4, w: shelf - 20 }
  }
  if (model.rtl) {
    // the name keeps its box and is set from the right of it
    const edge = right - pad - (phone ? 6 : 12)
    if (mode === 'wide') name.x = left + shelf + 40
    name.w = edge - name.x
    words.x = edge - words.w
  } else name.w = null

  // four bolts, one at each corner of the name
  const out = phone ? 9 : 15
  const x0 = (name.w ? name.x + name.w - name.width : name.x) - out
  const x1 = x0 + name.width + out * 2
  const y0 = name.y + (phone ? 1 : 2)
  const y1 = name.y + name.height - (phone ? 1 : 2)
  const bolts = [[x0, y0], [x1, y0], [x0, y1], [x1, y1]]

  // How high a block may come to rest: never in front of the wall text or the two bolted lines.
  const limit = (b) => {
    if (mode !== 'wide') return ledgeY + thick
    return b.x1 > ledge.x0 && b.x0 < ledge.x1 ? ledgeY + thick : words.y + words.height + 10
  }

  // ---- blocks
  const zone = { top: ledgeY, w: right - left, h: floor - ledgeY }
  // on a wide screen the floor beside the ledge can be piled higher than the floor under it
  const area = zone.w * zone.h + (mode === 'wide' ? Math.max(0, ledgeY - limit({ x0: ledge.x1, x1: ledge.x0 })) * (zone.w - shelf) : 0)
  const few = [1, 1.9, 1.45, 1.2, 1.12][model.sections.length] || 1 // fewer blocks are larger ones
  const k = clamp(Math.sqrt((zone.w * zone.h) / 450000), 0.62, 1.2) * few
  const least = phone ? 48 : 44
  const widest = (right - left) * 0.6
  const specs = {}

  const row = (label, h, font, most = widest) => {
    const latin = isLatin(label)
    const room = Math.round(h * 0.5) + 10
    // a long label is set smaller first, and cut only when that is not enough
    const long = measure(label, font, latin)
    if (long > most - room) font = Math.max(Math.min(font, 15), Math.floor((font * (most - room)) / long))
    const text = cutTo(label, font, latin, most - room, measure)
    return { lines: [text], font, latin, w: Math.ceil(measure(text, font, latin) + room), h }
  }

  for (const s of model.sections) {
    const load = clamp(Math.log2(1 + s.items.length) / 3.4, 0, 1)
    const h = Math.max(least + 2, Math.round((80 + 30 * load) * k))
    const b = row(s.label, h, Math.round(h * 0.56))
    specs[s.id] = { id: s.id, kind: 'heading', ...b, mass: 15000 + 14000 * load }
    const low = Math.max(least, Math.round(h * 0.6))
    if (s.items.length) specs[`${s.id}*`] = { ...specs[s.id], h: low, w: b.w, font: Math.min(b.font, Math.round(low * 0.56)), mass: 7000 }

    for (const item of s.items) {
      let spec
      if (item.kind === 'job') {
        // the block says how long before any date does
        const years = clamp(yearsOf(item, now) ?? 1, 0.2, 14)
        const h = Math.max(least, Math.round((38 + 70 * Math.sqrt(years / 12)) * k))
        const b = row(item.label, h, clamp(Math.round(h * 0.37), 14, 40))
        spec = { ...b, w: Math.min(widest, Math.max(b.w, Math.round(h * (1.35 + years * 0.2)))), mass: 2600 + 4300 * years }
      } else if (item.kind === 'project') {
        const side = Math.max(phone ? 78 : 88, Math.round(106 * k))
        spec = { ...square(item.label, side, phone ? 12 : 13, measure), w: side, h: side, mass: 5200 }
      } else if (item.kind === 'skill') {
        const h = Math.max(least, Math.round(40 * k))
        const font = clamp(Math.round(16 * k), 14, 17)
        const text = cutTo(item.label, font, null, widest - h * 0.7, measure)
        spec = { lines: [text], font, latin: true, plain: true, w: Math.ceil(Math.max(h, measure(text, font, null) + h * 0.7)), h, mass: 1300, cut: h * 0.16 }
      } else {
        const h = Math.max(least, Math.round(54 * k))
        const b = row(item.label, h, clamp(Math.round(h * 0.34), 14, 24))
        const years = item.small ? measure(item.small, 13, null) + 16 : 0
        spec = { ...b, w: Math.min(widest, b.w + years), small: b.w + years <= widest ? item.small : '', mass: 9000 }
      }
      specs[item.id] = { id: item.id, kind: item.kind, ...spec }
    }
  }

  // ---- how many blocks a section spills in a room of this size
  const spaceOf = (id) => specs[id].w * specs[id].h
  const count = phone ? 40 : 80
  const spills = {}
  for (const s of model.sections) {
    if (!s.items.length) continue
    const ids = s.items.map((i) => i.id)
    const others = model.sections.filter((o) => o !== s).reduce((sum, o) => sum + spaceOf(o.id), spaceOf(`${s.id}*`))
    const crate = row('+99 more', Math.max(least, Math.round(56 * k)), clamp(Math.round(22 * k), 15, 26))
    let n = Math.min(MOST_BLOCKS, ids.length)
    const takes = (n) => ids.slice(0, n).reduce((sum, id) => sum + spaceOf(id), n < ids.length ? crate.w * crate.h : 0)
    while (n > 3 && others + takes(n) > area * FULL) n--
    const shown = ids.slice(0, n)
    if (n < ids.length) {
      const id = `${s.id}-crate`
      specs[id] = { id, kind: 'crate', ...row(`+${ids.length - n} more`, crate.h, crate.font), mass: 4200 }
      shown.push(id)
    }
    spills[s.id] = { ids: shown, kept: s.items.slice(n) }
  }

  // Which opened sections have to be closed again so that `id` can be opened. The one opened first goes first.
  const makeRoom = (open, id) => {
    let keep = [...open.filter((o) => o !== id), id]
    const load = (list) => model.sections.reduce((sum, s) => sum + (list.includes(s.id) ? spaceOf(`${s.id}*`) + spills[s.id].ids.reduce((t, i) => t + spaceOf(i), 0) : spaceOf(s.id)), 0)
    const number = (list) => model.sections.length + list.reduce((t, s) => t + spills[s].ids.length, 0)
    while (keep.length > 1 && (load(keep) > area * FULL || number(keep) > count)) keep = keep.slice(1)
    return keep
  }

  return { mode, W, H: Hgt, side, line, left, right, top, floor, ledge, limit, bolts, name, words, text, zone, specs, spills, makeRoom, k }
}

// ---- tidy
// The lowest place in [x0, x1] where a block stands level with its middle over what holds it.
// `fine` is what a block that would overhang is charged for it, in pixels of height.
function place(sky, x0, x1, w, fine) {
  let best = null
  const starts = [x0, x1 - w]
  for (const s of sky) starts.push(s.x0, s.x1 - w, (s.x0 + s.x1 - w) / 2)
  for (const at of starts) {
    if (at < x0 - 0.01 || at + w > x1 + 0.01) continue
    let y = 0
    let lo = Infinity
    let hi = -Infinity
    const under = sky.filter((s) => s.x0 < at + w - 0.01 && s.x1 > at + 0.01)
    for (const s of under) if (s.y > y) y = s.y
    for (const s of under)
      if (s.y > y - 0.5) {
        lo = Math.min(lo, Math.max(s.x0, at))
        hi = Math.max(hi, Math.min(s.x1, at + w))
      }
    const mid = at + w / 2
    const cost = y + (lo < mid - w * 0.12 && hi > mid + w * 0.12 ? 0 : fine)
    if (!best || cost < best.cost - 0.5 || (Math.abs(cost - best.cost) <= 0.5 && at < best.at)) best = { at, y, cost }
  }
  return best || { at: x0, y: Math.max(0, ...sky.map((s) => s.y)), cost: 0 }
}

const JOINT = 5 // the gap between two blocks side by side
const raise = (sky, a, b, y) => {
  const out = []
  for (const s of sky) {
    if (s.x1 <= a + 0.01 || s.x0 >= b - 0.01) {
      out.push(s)
      continue
    }
    if (s.x0 < a) out.push({ ...s, x1: a })
    if (s.x1 > b) out.push({ ...s, x0: b })
  }
  out.push({ x0: a, x1: b, y })
  return out.sort((p, q) => p.x0 - q.x0)
}

function pile(blocks, x0, x1, fine = 5000) {
  const at = {}
  let sky = [{ x0, x1, y: 0 }]
  let top = 0
  for (const b of blocks) {
    const w = b.w + JOINT
    const p = place(sky, x0, x1, w, fine)
    at[b.id] = { x: p.at + w / 2, y: p.y + b.h / 2 }
    sky = raise(sky, p.at, p.at + w, p.y + b.h)
    top = Math.max(top, p.y + b.h)
  }
  return { at, top }
}

const widthOf = (l) => Math.max(...l.map((b) => b.w)) + JOINT
const sum = (l) => l.reduce((a, b) => a + b, 0)

// the sets side by side, the widest floor given to whichever stands tallest
function columns(sets, x0, x1, gap) {
  const wide = sets.map(widthOf)
  const spare = () => x1 - x0 - gap * (sets.length - 1) - sum(wide)
  if (spare() < 0) return null
  let piles = sets.map((l, i) => pile(l, 0, wide[i]))
  for (let n = 0; n < 60 && spare() >= 24; n++) {
    const tallest = piles.reduce((m, p, i) => (p.top > piles[m].top ? i : m), 0)
    if (sets[tallest].length < 2) break
    wide[tallest] += 24
    piles[tallest] = pile(sets[tallest], 0, wide[tallest])
  }
  const between = Math.min(gap * 2.4, gap + spare() / Math.max(1, sets.length - 1))
  const at = {}
  let x = x0
  piles.forEach((p, i) => {
    for (const [id, q] of Object.entries(p.at)) at[id] = { x: q.x + x, y: q.y }
    x += wide[i] + between
  })
  return { at, top: Math.max(...piles.map((p) => p.top)) }
}

// Columns by section, the heading on top of what came out of it. Where there is no room for all of them side by
// side, low neighbours share a column; and where that would reach the ledge, the sections are laid one after
// another in courses across the floor.
export function tidy(g, groups) {
  const x0 = g.left + 4
  const x1 = g.right - 4
  const gap = { phone: 6, tablet: 14, wide: 22 }[g.mode]
  const most = g.zone.h - 16
  let sets = groups
    .map(({ head, items }) => [...items.map((id) => g.specs[id]).sort((a, b) => b.h - a.h || b.w - a.w), head].filter(Boolean))
    .filter((l) => l.length)
  if (!sets.length) return {}
  const blocks = sets.flat()
  let best = null
  const consider = (plan) => {
    if (plan && (!best || plan.top < best.top)) best = plan
    return best && best.top <= most
  }
  const height = (l) => sum(l.map((b) => b.w * b.h)) / widthOf(l)
  while (sets.length > 1 || groups.length === 1) {
    if (consider(columns(sets, x0, x1, gap)) || sets.length < 3) break
    let i = 0
    for (let j = 1; j < sets.length - 1; j++) if (height(sets[j]) + height(sets[j + 1]) < height(sets[i]) + height(sets[i + 1])) i = j
    sets = [...sets.slice(0, i), [...sets[i + 1], ...sets[i]], ...sets.slice(i + 2)]
  }
  if (!best || best.top > most) {
    // a long one and a short one by turns fill a narrow floor best
    const long = [...blocks].sort((a, b) => b.w - a.w)
    const turns = long.map((b, i) => (i % 2 ? long[long.length - 1 - (i >> 1)] : long[i >> 1]))
    for (const list of [blocks, turns, long]) consider(pile(list, x0, x1))
    for (const list of [blocks, turns, long]) if (best.top > most) consider(pile(list, x0, x1, 40))
  }
  const at = {}
  for (const [id, p] of Object.entries(best.at)) at[id] = { x: g.ledge.wall === 'left' ? g.left + g.right - p.x : p.x, y: g.floor - p.y }
  return at
}
