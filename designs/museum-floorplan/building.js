// Builds the building. From the rooms in content.js it works out walls, doors, exhibits, where each
// numbered stop stands, and the way on foot between any two of them. Plain numbers, no React.
//
// The ground plan is a ring: the entrance hall in one corner, the galleries along the front and back
// around the exhibitions wing, the founders' room at the far end, and the study collection closing
// the ring. A short career is a single row instead. Whichever comes nearest a square is built.

export const TILT = -5 // degrees the building stands at on the sheet
const PER_LEVEL = 8
const EAST = 54 // the passage that joins front and back
const FOYER = 54
const CELL = 112 // narrowest exhibition room
const ROW = 108 // depth of a row of them
const DOOR = 30

const wide = /[\u2e80-\u30ff\u3400-\u9fff\uac00-\ud7af\uf900-\uffef]/
// Rough width of a text in ems, good enough to wrap lettering that is drawn before any font has loaded.
export const ems = (text) => [...text].reduce((n, c) => n + (wide.test(c) ? 1 : c === ' ' ? 0.26 : /[ijlI.,:;'’!|()-]/.test(c) ? 0.28 : /[mwMW]/.test(c) ? 0.82 : c !== c.toLowerCase() ? 0.7 : 0.5), 0)

// Breaks at spaces and after hyphens. A word wider than the line is cut, unless `whole` words are asked for.
export function wrap(text, max, whole = false) {
  const lines = []
  let line = ''
  const units = (text.match(/[^\s-]+-*\s*|-+\s*/g) || []).flatMap((u) => (whole || ems(u.trim()) <= max ? [u] : u.match(new RegExp(`.{1,${Math.max(1, Math.floor(max / (ems(u) / [...u].length)))}}`, 'gu'))))
  for (const u of units) {
    if (line && ems((line + u).trim()) > max) {
      lines.push(line.trim())
      line = u
    } else line += u
  }
  if (line.trim()) lines.push(line.trim())
  return lines
}

// Names over 24 letters are shortened on the plan; the label has them whole.
export function shorten(name) {
  const signs = [...name]
  if (signs.length <= 24) return name
  const cut = signs.slice(0, 23).join('')
  const word = cut.replace(/\s+\S*$/, '')
  return `${(word.length > 11 ? word : cut).replace(/[\s,;:·&-]+$/, '')}…`
}

const columns = (n) => (n > 6 ? 4 : Math.min(n, 3))
const sum = (list) => list.reduce((a, b) => a + b, 0)

// One storey, with its top left corner at 0,0.
function storey({ jobs, first, last, more, x, front }) {
  const ring = front < jobs.length
  const loose = first ? x.loose : []
  const study = first && x.study
  const studyW = study ? 168 : 0
  const foyerW = loose.length ? (study ? FOYER : 90) : 0
  const west = first ? studyW + foyerW : ring ? EAST : 0
  const stair = { kind: 'stair', wing: 'passage', name: '', stops: [] }
  const end = last && x.founders
  const east = ring ? EAST : 0
  const f = jobs.slice(0, front)
  const b = jobs.slice(front)
  // left to right; the older half runs back towards the start
  let near, far
  if (first) {
    near = [x.hall, ...f, !ring && (more ? stair : end)]
    far = ring ? [more ? stair : end, ...[...b].reverse()] : []
  } else {
    far = ring ? [stair, ...f] : []
    near = ring ? [end, ...[...b].reverse()] : [stair, ...f, end]
  }
  near = near.filter(Boolean)
  far = far.filter(Boolean)

  const natural = (r) => (r.kind === 'hall' ? Math.max(204, west) : r.kind === 'stair' ? Math.max(96, first ? west : 0) : r.kind === 'founders' ? 150 : Math.max(jobs.length === 1 ? 320 : 128, 44 + Math.ceil(r.stops.length / 2) * 42))
  const size = new Map([...near, ...far].map((r) => [r, natural(r)]))
  if (far.length && first) size.set(far[0], Math.max(size.get(far[0]), west))
  const looseCols = loose.length ? Math.min(loose.length, 4) : 0
  let W = 0
  const place = () => {
    for (const row of [near, far]) {
      if (!row.length) continue
      // spare width goes to the galleries before it goes to the hall, the stair or the founders
      const pull = (r) => size.get(r) * (r.kind === 'job' ? 1 : 0.3)
      const spare = W - sum(row.map((r) => size.get(r)))
      const total = sum(row.map(pull))
      let at = 0
      for (const r of row) {
        r.w = size.get(r) + (pull(r) / total) * spare
        r.x = at
        at += r.w
      }
    }
  }
  // widen a gallery until the exhibitions that open off it have a wall to open from
  for (let i = 0; i < 30; i++) {
    W = Math.max(...[near, far].map((row) => sum(row.map((r) => size.get(r)))), looseCols ? west + looseCols * CELL + east : 0)
    place()
    let short = false
    for (const r of [...near, ...far]) {
      if (!r.attached?.length) continue
      const got = Math.min(r.x + r.w, W - east) - Math.max(r.x, west)
      const want = columns(r.attached.length) * CELL
      if (got < want - 0.5) {
        size.set(r, r.w + want - got + 4)
        short = true
      }
    }
    if (!short) break
  }

  const rowsOf = (row) => Math.max(0, ...row.map((r) => (r.attached?.length ? Math.ceil(r.attached.length / columns(r.attached.length)) : 0)))
  const nearRows = rowsOf(near)
  const farRows = rowsOf(far)
  const inner = W - west - east
  let cols = 0
  let looseRows = 0
  if (loose.length) {
    cols = Math.max(1, Math.min(loose.length, Math.floor(inner / CELL)))
    looseRows = Math.ceil(loose.length / cols)
    cols = Math.ceil(loose.length / looseRows)
  }
  const rows = nearRows + farRows + looseRows
  const least = Math.max(ring ? 112 : 0, loose.length || study ? 118 : 0, study ? 44 + Math.ceil(study.stops.length / 2) * 46 : 0)
  const band = Math.max(least, rows * ROW)
  const rowH = rows ? Math.min(band / rows, 150) : 0
  const deep = band ? 162 : 214
  const farH = far.length ? deep : 0
  const nearY = farH + band
  for (const r of far) Object.assign(r, { y: 0, h: farH })
  for (const r of near) Object.assign(r, { y: nearY, h: deep })

  const rooms = [...far, ...near]
  const doors = []
  const across = (a, c, at) => doors.push({ a, b: c, x: at, y: Math.max(a.y, c.y), flat: true })
  const along = (a, c, at) => doors.push({ a, b: c, x: Math.max(a.x, c.x), y: at ?? a.y + a.h / 2, flat: false })
  for (const row of [near, far]) row.slice(1).forEach((r, i) => along(row[i], r))

  // exhibitions, in rows from the gallery wall inwards
  const open = (row, up) => {
    for (const g of row) {
      if (!g.attached?.length) continue
      const c = columns(g.attached.length)
      const x0 = Math.max(g.x, west)
      const x1 = Math.min(g.x + g.w, W - east)
      const w = Math.min((x1 - x0) / c, 190)
      g.attached.forEach((r, i) => {
        const k = Math.floor(i / c)
        Object.assign(r, { x: x0 + (i % c) * w, w, h: rowH, y: up ? nearY - (k + 1) * rowH : farH + k * rowH })
        rooms.push(r)
        across(k ? g.attached[i - c] : g, r, r.x + w / 2)
      })
    }
  }
  open(near, true)
  open(far, false)
  if (ring) {
    const pass = { kind: 'passage', wing: 'gallery', name: '', stops: [], x: W - EAST, y: farH, w: EAST, h: band }
    rooms.push(pass)
    across(near[near.length - 1], pass, W - EAST / 2)
    across(far[far.length - 1], pass, W - EAST / 2)
  }
  if (study) {
    Object.assign(study, { x: 0, y: farH, w: studyW, h: band })
    rooms.push(study)
    across(study, near[0], studyW / 2)
    if (far.length) across(far[0], study, studyW / 2)
  }
  if (loose.length) {
    const foyer = { kind: 'foyer', wing: 'exhibition', name: '', stops: [], x: studyW, y: farH, w: foyerW, h: band }
    rooms.push(foyer)
    across(foyer, near[0], studyW + foyerW / 2)
    if (far.length) across(far[0], foyer, studyW + foyerW / 2)
    const w = Math.min(inner / cols, 210)
    const top = nearY - (nearRows + looseRows) * rowH
    loose.forEach((r, i) => {
      const k = Math.floor(i / cols)
      const c = i % cols
      Object.assign(r, { x: west + c * w, y: top + k * rowH, w, h: rowH })
      rooms.push(r)
      along(c ? loose[i - 1] : foyer, r, r.y + rowH / 2)
    })
  }
  if (!first && ring) {
    const landing = { kind: 'passage', wing: 'passage', name: '', stops: [], x: 0, y: farH, w: EAST, h: band }
    rooms.push(landing)
    across(far[0], landing, EAST / 2)
    across(landing, near[0], EAST / 2)
  }
  const court = ring && band ? { x: west, y: farH, w: inner, h: band, open: first && west === 0, void: !first } : null
  if (court?.open) Object.assign(court, { x: 0, w: W - EAST })
  return { rooms, doors, court, W, H: nearY + deep, stair: rooms.includes(stair) ? stair : null, near, far }
}

// Tries every way of sharing the galleries between front and back and keeps the best proportioned.
function bestStorey(options) {
  const n = options.jobs.length
  const fit = (front) => {
    const s = storey({ ...options, front })
    const spread = Math.abs(sum(s.near.map((r) => r.stops.length)) - sum(s.far.map((r) => r.stops.length)))
    return Math.abs(Math.log(s.W / s.H / 1.25)) + spread * 0.015
  }
  let best = n
  let score = Infinity
  for (let front = Math.max(1, Math.ceil(n / 2) - 2); front <= n; front++) {
    if (front === n && n > 4) continue
    const at = fit(front)
    if (at < score - 1e-6) {
      score = at
      best = front
    }
  }
  return storey({ ...options, front: best })
}

const pinRoom = 17 // half the room a pin needs on the plan

// Places along the walls where something can hang, clockwise from the door people come in by.
function slots(room, doors, step, clear) {
  const { x, y, w, h } = room
  const out = []
  const run = (len, edge) => {
    const n = Math.max(1, Math.floor((len - edge * 2) / step) + 1)
    return Array.from({ length: n }, (_, i) => (n === 1 ? len / 2 : edge + ((len - edge * 2) * i) / (n - 1)))
  }
  const side = h > 130 ? run(h, 58) : []
  for (const d of run(w, 25)) out.push({ x: x + d, y: y + 24, wall: 'n' })
  for (const d of side) out.push({ x: x + w - 24, y: y + d, wall: 'e' })
  for (const d of run(w, 25).reverse()) out.push({ x: x + d, y: y + h - 24, wall: 's' })
  for (const d of [...side].reverse()) out.push({ x: x + 24, y: y + d, wall: 'w' })
  const free = out.filter((s) => {
    if (doors.some((d) => Math.hypot(d.x - s.x, d.y - s.y) < DOOR / 2 + pinRoom + 4)) return false
    if (!clear) return true
    return Math.abs(s.x - (x + w / 2)) > clear.w / 2 + pinRoom || Math.abs(s.y - (y + h / 2)) > clear.h / 2 + pinRoom - 6
  })
  const from = doors[0]
  if (!from || !free.length) return free
  const angle = (s) => Math.atan2(s.y - (y + h / 2), s.x - (x + w / 2))
  const a0 = angle(from)
  const turn = (s) => (angle(s) - a0 + Math.PI * 4) % (Math.PI * 2)
  return free.sort((a, b) => turn(a) - turn(b))
}

function hang(room, doors) {
  const { x, y, w, h } = room
  // the name goes in the middle of the floor
  room.lines = room.name ? wrap(shorten(room.name), Math.max(4, (w - 20) / 16)) : []
  if (room.lines.length > 3) room.lines = [...room.lines.slice(0, 2), `${room.lines[2]}…`]
  const tw = Math.max(0, ...room.lines.map(ems)) * 16
  const th = room.lines.length * 17
  room.text = { w: tw, h: th }
  room.exhibits = []
  const stops = room.stops

  if (room.kind === 'study') {
    // cases down both long sides
    const per = Math.ceil(stops.length / 2)
    const pitch = (h - 24) / per
    stops.forEach((s, i) => {
      const left = i % 2 === 0
      const len = Math.max(12, Math.min(58, pitch - 38))
      const top = y + 12 + pitch * Math.floor(i / 2) + (pitch - len - 32) / 2
      room.exhibits.push({ case: true, x: left ? x + 9 : x + w - 39, y: top, w: 30, h: len, held: s.held })
      Object.assign(s, { x: left ? x + 25 : x + w - 25, y: top + len + 18 })
    })
    room.lines = wrap(room.name, 5)
    room.text = { w: Math.max(...room.lines.map(ems)) * 16, h: room.lines.length * 17 }
    return
  }
  if (room.kind === 'forecourt') return

  let free = slots(room, doors, 40, room.text)
  if (free.length < stops.length) free = slots(room, doors, 35, room.text)
  if (free.length < stops.length) free = slots(room, doors, 35, { w: tw, h: th * 0.7 })
  if (free.length < stops.length) free = slots(room, doors, 28, null)
  const taken = new Set()
  stops.forEach((s, i) => {
    let k = Math.min(free.length - 1, Math.round(((i + 0.5) * free.length) / stops.length - 0.5))
    while (taken.has(k) && k < free.length - 1) k++
    taken.add(k)
    const at = free[k] || { x: x + w / 2, y: y + h / 2, wall: 'n' }
    Object.assign(s, { x: at.x, y: at.y })
    room.exhibits.push(frame(room, at, i === 0 ? 'plinth' : 'frame'))
  })
  // the highlights of an exhibition hang beside its one numbered stop
  let left = room.frames || 0
  free.forEach((at, k) => {
    if (!left || taken.has(k)) return
    left--
    room.exhibits.push(frame(room, at, 'frame'))
  })
  // in a small room with one stop the name moves over for it
  if (h < 155 && stops.length === 1) room.text.dy = stops[0].y < y + h / 3 ? 8 : stops[0].y > y + (h * 2) / 3 ? -8 : 0

  // somewhere to sit, in rooms with floor to spare
  if (w > 185 && h > 150 && (room.kind === 'job' || room.kind === 'founders')) {
    const bench = { bench: true, x: x + w / 2 - 24, y: y + h / 2 + th / 2 + 8, w: 48, h: 10 }
    if (!stops.some((s) => Math.abs(s.x - (x + w / 2)) < 24 + pinRoom && Math.abs(s.y - bench.y - 5) < pinRoom + 6)) room.exhibits.push(bench)
  }
}

function frame(room, at, kind) {
  const long = kind === 'plinth' ? 38 : 28
  const deep = kind === 'plinth' ? 9 : 5
  const flat = at.wall === 'n' || at.wall === 's'
  const w = flat ? long : deep
  const h = flat ? deep : long
  return {
    [kind]: true,
    w,
    h,
    x: at.wall === 'w' ? room.x + 3 : at.wall === 'e' ? room.x + room.w - 3 - w : at.x - w / 2,
    y: at.wall === 'n' ? room.y + 3 : at.wall === 's' ? room.y + room.h - 3 - h : at.y - h / 2,
  }
}

export const turn = ({ x, y }, deg) => {
  const a = (deg * Math.PI) / 180
  return { x: x * Math.cos(a) - y * Math.sin(a), y: x * Math.sin(a) + y * Math.cos(a) }
}

export function build(x) {
  const count = Math.max(1, Math.ceil(x.jobs.length / PER_LEVEL))
  const share = Math.ceil(x.jobs.length / count)
  const levels = []
  let shift = 0
  for (let i = 0; i < count; i++) {
    const s = bestStorey({ jobs: x.jobs.slice(i * share, (i + 1) * share), first: i === 0, last: i === count - 1, more: i < count - 1, x })
    s.index = i
    s.x = shift
    for (const r of s.rooms) {
      r.x += shift
      r.level = i
    }
    for (const d of s.doors) d.x += shift
    if (s.court) s.court.x += shift
    shift += s.W + 520
    levels.push(s)
  }

  const rooms = levels.flatMap((l) => l.rooms)
  const doors = levels.flatMap((l) => l.doors)
  // outside: the way in, and the forecourt in front of it
  const hall = x.hall
  const yard = x.forecourt || { kind: 'forecourt', wing: 'outdoors', name: '', stops: [] }
  Object.assign(yard, { x: hall.x, y: hall.y + hall.h, w: Math.min(hall.w, 260), h: 86, level: 0 })
  rooms.push(yard)
  const entrance = { a: yard, b: hall, x: hall.x + yard.w * 0.5, y: hall.y + hall.h, flat: true, main: true }
  doors.push(entrance)
  levels.slice(1).forEach((l, i) => doors.push({ a: levels[i].stair, b: l.stair, stair: true }))

  const first = new Map() // the door each room is first entered by
  for (const r of rooms) r.doors = []
  for (const d of doors) {
    d.a.doors.push(d)
    d.b.doors.push(d)
  }
  for (const r of rooms) {
    const own = r.doors.filter((d) => !d.stair)
    first.set(r, own[0])
    hang(r, own)
  }
  for (const s of yard.stops) Object.assign(s, { x: yard.x + 27, y: yard.y + 42 })
  if (x.desk) {
    x.desk.x = Math.min(entrance.x + 62, hall.x + hall.w - 28)
    x.desk.y = hall.y + hall.h - 30
    // the desk keeps its corner: a stop that wanted it moves along
    for (const s of hall.stops)
      if (Math.hypot(s.x - x.desk.x, s.y - x.desk.y) < 38) {
        s.moved = true
      }
  }
  if (hall.stops.some((s) => s.moved)) {
    const free = slots(hall, [...hall.doors, { x: x.desk.x, y: x.desk.y }], 38, hall.text)
    if (free.length >= hall.stops.length) {
      hall.exhibits = []
      hall.stops.forEach((s, i) => {
        const at = free[Math.round(((i + 0.5) * free.length) / hall.stops.length - 0.5)]
        Object.assign(s, { x: at.x, y: at.y })
        hall.exhibits.push(frame(hall, at, i ? 'frame' : 'plinth'))
      })
    }
  }

  // numbered straight through, in the order a visitor would walk it
  const walk = [hall, ...x.jobs.flatMap((j) => [j, ...j.attached]), x.founders, ...x.loose, x.study, x.forecourt].filter(Boolean)
  const stops = walk.flatMap((r) => r.stops.map((s) => Object.assign(s, { room: r })))
  stops.forEach((s, i) => (s.n = i + 1))
  if (x.desk) stops.push(Object.assign(x.desk, { room: hall, n: 0, desk: true }))

  if (x.rtl) mirror(levels, rooms, doors, stops)
  rooms.forEach((r, i) => (r.id = i))

  for (const l of levels) {
    const corners = [
      [l.x, 0],
      [l.x + l.W, 0],
      [l.x, l.H],
      [l.x + l.W, l.H],
      ...(l.index ? [] : [[yard.x, yard.y + yard.h], [yard.x + yard.w, yard.y + yard.h]]),
    ].map(([a, b]) => ({ x: a, y: b }))
    const span = (points) => {
      const xs = points.map((q) => q.x)
      const ys = points.map((q) => q.y)
      return { x: Math.min(...xs), y: Math.min(...ys), w: Math.max(...xs) - Math.min(...xs), h: Math.max(...ys) - Math.min(...ys) }
    }
    l.box = span(corners) // along the walls
    l.lean = span(corners.map((q) => turn(q, x.rtl ? -TILT : TILT))) // along the sheet
  }
  return { rooms, doors, levels, stops, walk, entrance, yard, tilt: x.rtl ? -TILT : TILT }
}

// A building for a script that runs right to left has its entrance at the right.
function mirror(levels, rooms, doors, stops) {
  const flip = (o, w = 0) => (o.x = -(o.x + w))
  for (const r of rooms) {
    flip(r, r.w)
    for (const e of r.exhibits) flip(e, e.w)
  }
  for (const d of doors) if (!d.stair) flip(d)
  for (const s of stops) {
    flip(s)
    s.side = 1
  }
  for (const l of levels) {
    flip(l, l.W)
    if (l.court) flip(l.court, l.court.w)
  }
}

// Everything printed on the sheet around the building: the title above it, the sentence beside the
// entrance, the key, and the part of the sheet each level is seen in when the whole plan is shown.
export function print(b, x) {
  const { rtl } = x
  const first = b.levels[0]
  const box = first.lean
  const wide = Math.max(box.w, 400)
  const left = rtl ? box.x + box.w - wide : box.x
  const right = left + wide
  const edge = rtl ? right : left

  // the largest lettering that fits the width, in one to three lines
  let best = null
  for (let n = 1; n <= 3; n++) {
    const all = ems(x.name)
    let lines = [x.name]
    for (let max = all / n; n > 1 && max < all + 1; max += 0.25) if ((lines = wrap(x.name, max, true)).length <= n) break
    const size = Math.min(88, (wide * 0.98) / Math.max(...lines.map(ems)))
    const worth = size * (1 - 0.18 * n)
    if (!best || worth > best.worth) best = { lines, size, worth }
  }
  // a line of label sits in the wedge the leaning building leaves under the title
  const labels = wrap(x.label, (wide * 0.55) / 17).slice(0, 3)
  const lean = Math.tan((Math.abs(TILT) * Math.PI) / 180)
  const roof = (w) => box.y + Math.max(0, box.w - w) * lean
  const labelY = roof(Math.max(0, ...labels.map(ems)) * 17) - 18 - (labels.length - 1) * 22
  const under = roof(ems(best.lines.at(-1)) * best.size) - 10 - best.size * 0.26 // clear of the tails of the letters
  const titleY = labels.length ? Math.min(under, labelY - 34) : under
  const top = titleY - (best.lines.length - 1) * best.size * 0.94 - best.size * 0.78

  // the sentence beside the entrance
  const yard = b.yard
  const corner = turn({ x: rtl ? yard.x : yard.x + yard.w, y: yard.y }, b.tilt)
  const room = (rtl ? corner.x - left : right - corner.x) - 28
  const beside = room > 190
  const sayX = beside ? corner.x + (rtl ? -28 : 28) : edge
  const sayY = beside ? corner.y + 40 : box.y + box.h + 34
  const say = wrap(x.intro, (beside ? Math.min(room, 440) : wide) / 19)
  const keyY = Math.max(box.y + box.h, say.length ? sayY + (say.length - 1) * 26 : 0) + 38
  const has = (wing) => b.rooms.some((r) => r.wing === wing && r.stops.length)
  const key = [has('gallery') && ['gallery', 'Permanent galleries'], has('exhibition') && ['exhibition', 'Exhibitions wing'], ['stop', 'Guide stop'], x.desk && ['desk', 'Information'], ['here', 'You are here']].filter(Boolean)
  let at = left
  let row = 0
  const marks = key.map(([kind, text]) => {
    const w = 24 + ems(text) * 14 + 20
    if (at + w > right + 20 && at > left) {
      at = left
      row++
    }
    const m = { kind, text, x: at, y: keyY + row * 24 }
    at += w
    return m
  })
  const above = b.levels.length > 1 ? 92 : 30 // room for the level switch
  const frames = b.levels.map((l, i) => {
    const q = l.lean
    if (!i) return { x: left - 34, y: top - above, w: wide + 68, h: keyY + row * 24 + 30 - top + above }
    return { x: q.x - 40, y: q.y - 130, w: q.w + 80, h: q.h + 170 }
  })
  const levels = b.levels.length > 1 ? b.levels.map((l, i) => ({ text: `Level ${i + 1}`, i, x: i ? (rtl ? l.lean.x + l.lean.w : l.lean.x) : rtl ? left : right, y: i ? l.lean.y - 22 : keyY + 6 })) : []
  const all = { x: Math.min(...frames.map((f) => f.x)), y: Math.min(...frames.map((f) => f.y)) }
  all.w = Math.max(...frames.map((f) => f.x + f.w)) - all.x
  all.h = Math.max(...frames.map((f) => f.y + f.h)) - all.y
  const third = frames[0].w / 3
  const folds = {
    down: [frames[0].x + third, frames[0].x + third * 2, ...b.levels.slice(1).map((l, i) => frames[i + 1].x + (rtl ? frames[i + 1].w + 170 : -170))],
    across: [frames[0].y + frames[0].h * 0.52],
  }
  return { ...best, edge, titleY, labels, labelY, say, sayX, sayY, marks, frames, levels, all, folds }
}

// Where someone reading a label stands: a step back from it, towards the middle of the room.
export function facing(stop) {
  if (stop.desk) return { x: stop.x + (stop.side || -1) * 44, y: stop.y }
  const c = middle(stop.room)
  const d = Math.hypot(c.x - stop.x, c.y - stop.y) || 1
  return { x: stop.x + ((c.x - stop.x) / d) * 27, y: stop.y + ((c.y - stop.y) / d) * 27 }
}
export const door = (b) => ({ x: b.entrance.x, y: b.yard.y + 40 })

const middle = (r) => ({ x: r.x + r.w / 2, y: r.y + r.h / 2 })

// The rooms and doorways between two rooms, by the fewest doors.
export function route(from, to) {
  if (from === to) return { rooms: [from], points: [] }
  const back = new Map([[from, null]])
  const queue = [from]
  while (queue.length && !back.has(to)) {
    const r = queue.shift()
    for (const d of r.doors) {
      const next = d.a === r ? d.b : d.a
      if (back.has(next)) continue
      back.set(next, { r, d })
      queue.push(next)
    }
  }
  if (!back.has(to)) return { rooms: [to], points: [] }
  const rooms = [to]
  const points = []
  for (let at = to; back.get(at); at = back.get(at).r) {
    const { r, d } = back.get(at)
    points.unshift(...(d.stair ? [middle(r), { ...middle(at), upstairs: true }] : [{ x: d.x, y: d.y, door: true }]))
    rooms.unshift(r)
  }
  // through a passage people keep to the middle
  const out = []
  points.forEach((q, i) => {
    out.push(q)
    const room = rooms[i + 1]
    if (points.length === rooms.length - 1 && i < points.length - 1 && room.stops.length) {
      const c = middle(room)
      const next = points[i + 1]
      if (Math.abs(next.x - q.x) > 8 && Math.abs(next.y - q.y) > 8) out.push({ x: (q.x + next.x) / 2 * 0.4 + c.x * 0.6, y: (q.y + next.y) / 2 * 0.4 + c.y * 0.6 })
    }
  })
  return { rooms, points: out }
}
