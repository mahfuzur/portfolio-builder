// Lays the whole chart out for one résumé and one window size: where every island, frame, light and
// name goes, and the course between the ports. Pure geometry; Sheet.jsx draws it.
import { seeded, TAU, f1, clamp, dist, hits, toBox, makeCoast, hatch, hill, course, lengths, along } from './geo'
import { isRtl, isForeign, yearsAt } from './model'

export const STEP = 14 // from one dot of the course to the next

export const SPEC = {
  desktop: { first: 2, border: 46, noteW: 340, name: 23, light: 16, maxLine: 320 },
  tablet: { first: 2, border: 38, noteW: 320, name: 22, light: 16, maxLine: 280 },
  phone: { first: 1, border: 26, noteW: 0, name: 21, light: 15, maxLine: 250 },
}

// how many columns and rows, and in what order the free cells are sailed through
function planGrid(kind, need, minRows, keyRows, blockedRows, shape) {
  const first = SPEC[kind].first
  let best = null
  for (let R = Math.max(4, minRows); R <= 40; R++) {
    if (first === 2 && R % 2) continue
    for (let C = first === 2 ? 4 : 2; C <= 9; C++) {
      const path = []
      if (first === 2) {
        let up = C % 2 === 0
        const band = (cols, r) => {
          for (const c of cols) {
            path.push(...(up ? [[c, r + 1], [c, r]] : [[c, r], [c, r + 1]]))
            up = !up
          }
        }
        band([...Array(C - 2).keys()].map((i) => i + 2), 0)
        for (let r = 2, left = true; r < R; r += 2, left = !left) {
          up = false
          const cols = [...Array(C).keys()]
          band(left ? cols.reverse() : cols, r)
        }
      } else {
        for (let c = 1; c < C; c++) for (let r = 0; r < R; r++) path.push([c, c % 2 ? r : R - 1 - r])
      }
      const free = path.filter(([c, r]) => c > 0 || (r >= blockedRows && r < R - keyRows))
      if (free.length < need) continue
      const cost = C * R + Math.abs(Math.log(C / R / shape)) * 5
      if (!best || cost < best.cost) best = { C, R, free, cost }
    }
    if (best && R > best.R + 4) break
  }
  return best
}

export function layChart({ m, kind, view, sizes, now, measure }) {
  const spec = SPEC[kind]
  const rng = seeded(m.name + m.ports.map((p) => p.name).join() + kind)
  const B = spec.border
  const phone = kind === 'phone'
  const n = m.ports.length
  const loose = m.lights.map((l, i) => (l.port < 0 ? i : -1)).filter((i) => i >= 0)
  const rocks = []
  for (let i = 0; i < loose.length; i += 3) rocks.push(loose.slice(i, i + 3))

  // ---- the grid ----
  let cw = phone ? 372 : clamp(view.w / 2, kind === 'tablet' ? 408 : 480, 640)
  let ch = phone ? 420 : clamp(view.h / 2, 430, 560)
  const inset = phone ? 14 : 26
  const { cart, reader, key, imprint } = sizes
  const homeH = 350
  // the column of framed texts down the near side
  const cartY = B + inset
  const readerY = phone ? cartY + cart.h + homeH + 10 : cartY + cart.h + (kind === 'tablet' ? 34 : 40)
  const readerEnd = reader.h ? readerY + reader.h : phone ? cartY + cart.h + homeH : cartY + cart.h
  const keyRows = key.h && !phone ? Math.ceil((key.h + 50) / ch) : 0
  const blocked = Math.ceil((readerEnd - B - 40) / ch)
  const colNeed = phone ? readerEnd + (key.h ? key.h + 60 : 0) - B : readerEnd - B + keyRows * ch
  const minRows = Math.ceil(colNeed / ch)
  const course0 = n + (m.beyond.length ? 1 : 0)
  const extras = rocks.length + (m.islet ? 1 : 0) + 1 // the last one is the whale's
  const { C, R, free } = planGrid(kind, Math.max(3, course0 + extras), minRows, keyRows, Math.max(phone ? 0 : 2, blocked), ((view.w / view.h) * ch) / cw)
  if (!phone) {
    cw = Math.max(cw, (view.w * 1.7) / C)
    ch = Math.max(ch, (view.h * 1.6) / R)
  }
  const foot = Math.max(phone ? 96 : 92, imprint.h + 30)
  const W = Math.round(C * cw + 2 * B)
  const H = Math.round(R * ch + 2 * B + foot)
  const sea = { x: B, y: B, w: W - 2 * B, h: H - 2 * B - foot }
  const loosen = free.length >= course0 * 2 ? 0.14 : 0.32
  const X = (x) => (m.rtl ? W - x : x)
  const cell = ([c, r]) => ({ x: X(B + (c + 0.5) * cw), y: B + (r + 0.5) * ch })
  // off the middle of the cell, further where the islands are small, so no grid shows
  const jog = (p, k = 1) => ({ x: p.x + (rng() - 0.5) * cw * loosen * k, y: p.y + (rng() - 0.5) * ch * loosen * k })
  const boxAt = (x, y, s) => ({ x: m.rtl ? W - x - s.w : x, y, w: s.w, h: s.h })

  // ---- framed texts ----
  const frames = { cart: boxAt(B + inset + (phone ? 0 : 6), cartY, cart) }
  if (reader.h) frames.reader = boxAt(B + inset + (phone ? 0 : 6), readerY, reader)
  if (key.h) frames.key = boxAt(B + inset + (phone ? 0 : 6), H - B - foot - key.h - (phone ? 26 : 30), key)
  const boxes = Object.values(frames)

  // ---- who goes in which cell ----
  const P = free.length
  const seat = []
  for (let i = 0; i < course0; i++) {
    const want = Math.round(((i + 0.5) * P) / course0 - 0.5)
    seat.push(clamp(Math.max(want, i ? seat[i - 1] + 1 : 0), 0, P - (course0 - i)))
  }
  let rest = free.map((c, i) => i).filter((i) => !seat.includes(i))
  const homeAt = phone
    ? { x: X(B + cw * 0.35), y: cartY + cart.h + homeH * 0.67 }
    : { x: X(B + (kind === 'tablet' ? 1.27 : 1.32) * cw), y: B + ch * 1.42 }
  const taken = [homeAt, ...seat.map((i) => cell(free[i]))]
  const takeBest = (score) => {
    if (!rest.length) return null
    const i = rest.reduce((a, b) => (score(cell(free[b])) > score(cell(free[a])) ? b : a))
    rest = rest.filter((x) => x !== i)
    taken.push(cell(free[i]))
    return cell(free[i])
  }
  const roomy = (p) => Math.min(...taken.map((t) => dist(p, t)))
  const whaleAt = takeBest(roomy)
  const isletAt = m.islet && takeBest((p) => -Math.abs(dist(p, homeAt) - cw * 1.2))
  const rockAt = rocks.map(() => takeBest(roomy))
  const sparse = P >= course0 * 2

  // ---- island sizes: broader for a longer stay ----
  const span = m.ports.map((p) => {
    const a = yearsAt(p.start)
    if (a === null) return null
    const b = p.end ? yearsAt(p.end, true) : now
    return Math.max(0.25, b - a)
  })
  const known = span.filter((y) => y !== null)
  const base = Math.min(cw, ch)
  const rMax = base * (sparse ? 0.37 : 0.29)
  const rMin = base * (phone ? 0.17 : 0.15)
  const top = Math.max(9, ...known)
  // a coast's area stands for the years, down to the smallest island that can hold a town
  const radius = (y) => Math.max(rMin, rMax * Math.sqrt(clamp(y / top, 0, 1)))
  const sized = new Set(known.map((y) => Math.round(radius(y)))).size > 1
  const mid = known.length ? [...known].sort((a, b) => a - b)[known.length >> 1] : 5
  const stops = [{ x: homeAt.x, y: homeAt.y, r: phone ? 74 : base * (kind === 'tablet' ? 0.2 : 0.225), home: true, name: m.home.plain ? 'Home Port' : m.home.name }]
  m.ports.forEach((p, i) => stops.push({ ...jog(cell(free[seat[i]])), r: known.length ? radius(span[i] ?? mid) : rMax * 0.92, name: p.name, port: i }))
  // draws a coast, then moves it in from the border far enough for its name and its lights
  const shore = (o, r, rough, room = [phone ? 26 : 60, 66]) => {
    const seed = `${m.name}${o.name || ''}${Math.round(o.x)}`
    const { max } = makeCoast(seeded(seed), o.x, o.y, r, rough)
    const mx = Math.min(max + room[0], sea.w / 2)
    const my = Math.min(max + room[1], sea.h / 2)
    o.x = clamp(o.x, sea.x + mx, sea.x + sea.w - mx)
    o.y = clamp(o.y, sea.y + my, sea.y + sea.h - my)
    o.r = r
    o.coast = makeCoast(seeded(seed), o.x, o.y, r, rough)
    return o
  }
  for (const s of stops) shore(s, s.r)
  const beyondAt = m.beyond.length ? jog(cell(free[seat[course0 - 1]]), 0.4) : null
  const beyond = beyondAt && shore({ ...beyondAt }, rMax * 0.95, 1.25, [10, 10])

  // ---- the compass rose, in the open water of the first view ----
  const rose = phone
    ? { x: X(B + cw * 0.81), y: cartY + cart.h + 76, r: 50 }
    : { x: X(B + 1.52 * cw), y: B + ch * 0.44, r: Math.min(cw * 0.33, ch * 0.36, 168) }

  const islands = stops.map((s) => ({ ...s, kind: s.home ? 'home' : 'port' }))
  const islet = isletAt && shore(jog(isletAt), phone ? 52 : 62)
  const skerries = rockAt.map((at, i) => {
    return { ...shore(jog(at), phone ? 54 : 64, 1.2), lights: rocks[i] }
  })
  const whale = whaleAt && jog(whaleAt)

  // ---- which way each harbour looks, and where the ship lies off it ----
  const unit = (a, b) => {
    const d = dist(a, b) || 1
    return { x: (b.x - a.x) / d, y: (b.y - a.y) / d }
  }
  islands.forEach((s, i) => {
    const from = i ? unit(s, islands[i - 1]) : null
    const to = i < islands.length - 1 ? unit(s, islands[i + 1]) : beyond && i ? unit(s, beyond) : null
    let v = { x: (from?.x || 0) + (to?.x || 0), y: (from?.y || 0) + (to?.y || 0) }
    if (Math.hypot(v.x, v.y) < 0.45) v = from ? { x: -from.y, y: from.x } : { x: m.rtl ? -1 : 1, y: 0.2 }
    if (s.home) v = { x: m.rtl ? -1 : 1, y: 0.25 }
    s.face = Math.atan2(v.y, v.x)
    s.town = s.coast.at(s.face, -s.r * 0.2 - 4)
    // far enough off that the ship does not lie over the town
    const k = phone ? 0.74 : 1
    s.anchor = s.coast.at(s.face, ((phone && s.home ? 12 : 30) + 62 * Math.max(0, Math.sin(s.face)) + (s.home ? 12 : 28) * Math.abs(Math.cos(s.face))) * k)
    s.berth = { x: s.anchor.x - 62 * k, y: s.anchor.y - 90 * k, w: 124 * k, h: 104 * k }
  })

  // ---- the course ----
  const pts = [{ ...islands[0].anchor }]
  const at = [0]
  const walls = boxes.map((q) => ({ x: q.x - 26, y: q.y - 26, w: q.w + 52, h: q.h + 52 }))
  for (let i = 1; i < islands.length; i++) {
    const a = islands[i - 1]
    const b = islands[i]
    const circles = [
      ...islands.map((s) => ({ x: s.x, y: s.y, r: s === a || s === b ? Math.min(s.coast.max + 22, dist(s.anchor, s) - 1) : s.coast.max + 40 })),
      // on a phone the ship leaves between the rose and the home port, so it is sent out round the seaward side
      phone ? { x: rose.x - (m.rtl ? -50 : 50), y: rose.y, r: 104 } : { x: rose.x, y: rose.y, r: rose.r * 1.12 },
      ...(whale ? [{ ...whale, r: phone ? 80 : 105 }] : []),
      ...[islet, beyond, ...skerries].filter(Boolean).map((s) => ({ x: s.x, y: s.y, r: s.coast.max + 34 })),
    ]
    const leg = course(a.anchor, b.anchor, (i % 2 ? -1 : 1) * 0.11, circles, walls)
    pts.push(...leg.slice(1))
    at.push(pts.length - 1)
  }
  const s = lengths(pts)
  const length = s[s.length - 1] || 0
  const legs = []
  for (let i = 1; i < islands.length; i++) {
    const s0 = s[at[i - 1]]
    const s1 = s[at[i]]
    const count = Math.max(3, Math.round((s1 - s0) / STEP))
    // the ink of each leg as one path; cut[k] is how much of it draws k dots
    let d = ''
    const cut = [0]
    const mark = [0]
    for (let k = 1; k < count; k++) {
      const q = s0 + ((s1 - s0) * k) / count
      const p = along(pts, s, q)
      d += `M${f1(p.x)} ${f1(p.y)}h.01`
      cut.push(d.length)
      mark.push(q)
    }
    legs.push({ s0, s1, d, cut, mark })
  }

  // ---- lettering ----
  const cut = (text, size, max, font) => {
    const w = (t) => measure(t, size, font)
    if (w(text) <= max) return [[text], size]
    const parts = text.split(/(?<=[\s-])/)
    let split = null
    for (let i = 1; i < parts.length; i++) {
      const a = parts.slice(0, i).join('').trim()
      const b = parts.slice(i).join('').trim()
      const wide = Math.max(w(a), w(b))
      if (!split || wide < split.wide) split = { lines: [a, b], wide }
    }
    if (!split) split = { lines: [text], wide: w(text) }
    const k = max / split.wide
    if (k >= 1) return [split.lines, size]
    if (k >= 0.7) return [split.lines, size * k]
    // too long even so: cut short here, whole in the note and the list
    const small = size * 0.7
    const fits = (t) => measure(t, small, font) <= max
    let first = ''
    let i = 0
    while (i < parts.length && fits((first + parts[i]).trim())) first += parts[i++]
    const clip = (t) => {
      if (fits(t)) return t
      while (t.length > 2 && !fits(t + '…')) t = t.slice(0, -1)
      return t.trim() + '…'
    }
    if (!first) return [[clip(text)], small]
    return [[first.trim(), clip(parts.slice(i).join('').trim())].filter(Boolean), small]
  }

  // a name that follows the coast, over the island or under it
  const curve = (isle, text, size, over) => {
    const font = 'caps'
    const [lines, px] = cut(text, size, spec.maxLine, font)
    const flat = isRtl(text)
    const gap = px * 1.12
    const w = Math.max(...lines.map((l) => measure(l, px, font)))
    const A0 = Math.max(isle.coast.max + 30, w / 1.75)
    // slide the arc out until the coast under it is clear
    let apex = isle.r * 0.8
    const clear = () =>
      isle.coast.pts.every(([px1, py1]) => {
        const x = px1 - isle.x
        if (Math.abs(x) > w / 2 + 12) return true
        const out = over ? isle.y - py1 : py1 - isle.y
        const arc = flat ? apex : apex - (A0 - Math.sqrt(Math.max(0, A0 * A0 - x * x)))
        return out < arc - 14
      })
    while (!clear() && apex < isle.coast.max * 2) apex += 3
    const rows = lines.map((line, i) => {
      // `up` is how far the baseline is from the island's middle
      const up = over ? apex + (lines.length - 1 - i) * gap : apex + px * 0.72 + i * gap
      if (flat) return { text: line, x: isle.x, y: over ? isle.y - up : isle.y + up }
      const A = over ? A0 + (lines.length - 1 - i) * gap : A0 + i * gap
      const cy = over ? isle.y - up + A : isle.y + up - A
      const a = Math.min(1.45, (w / 2 + 40) / A)
      const x0 = f1(isle.x - A * Math.sin(a))
      const x1 = f1(isle.x + A * Math.sin(a))
      const y = f1(over ? cy - A * Math.cos(a) : cy + A * Math.cos(a))
      return { text: line, d: `M${x0} ${y}A${f1(A)} ${f1(A)} 0 0 ${over ? 1 : 0} ${x1} ${y}` }
    })
    const tall = apex + lines.length * gap
    const box = { x: isle.x - w / 2 - 6, y: over ? isle.y - tall - 4 : isle.y + isle.r * 0.62, w: w + 12, h: tall - isle.r * 0.62 + 8 }
    return { rows, size: px, box, flat, foreign: isForeign(text) }
  }

  const inside = (q) => q.x > B + 6 && q.y > B + 6 && q.x + q.w < W - B - 6 && q.y + q.h < H - B - foot - 6
  const solid = [...boxes, { x: rose.x - rose.r, y: rose.y - rose.r, w: rose.r * 2, h: rose.r * 2 }]
  const name = (isle, text, size, prefer) => {
    const both = [prefer, !prefer].map((over) => curve(isle, text, size, over))
    const bad = (l) => (inside(l.box) ? 0 : 5) + solid.filter((b) => hits(l.box, b)).length * 4 + labels.filter((o) => hits(l.box, o)).length * 3 + islands.filter((o) => hits(l.box, o.berth)).length * 4
    const best = bad(both[0]) <= bad(both[1]) ? both[0] : both[1]
    labels.push(best.box)
    return best
  }
  const labels = []
  for (const isle of islands) isle.label = name(isle, isle.name, spec.name * (isle.home ? 1.06 : 1), Math.sin(isle.face) > -0.35)
  if (islet) islet.label = name(islet, m.islet.name, spec.name * 0.86, true)

  // ---- lights on the coasts ----
  const lamps = []
  const lampBoxes = []
  const tall = phone ? 46 : 54
  const setLamps = (isle, which, avoid) => {
    const chosen = []
    which.forEach((id) => {
      const full = m.lights[id].name
      const [lines, px] = cut(full, spec.light, phone ? 104 : 132, 'fell')
      const tw = Math.max(...lines.map((l) => measure(l, px, 'fell')))
      const th = lines.length * px * 1.05
      let best = null
      for (let k = 0; k < 40; k++) {
        const t = (k / 40) * TAU
        const p = isle.coast.at(t, -3)
        const right = Math.cos(t) >= 0
        const tower = { x: p.x - 11, y: p.y - tall, w: 22, h: tall + 6 }
        const words = { x: right ? p.x + 15 : p.x - 15 - tw, y: p.y - th / 2 - 12, w: tw, h: th }
        const near = chosen.reduce((q, o) => Math.min(q, dist(o, p)), 999)
        const turn = avoid === null ? 9 : Math.abs(Math.atan2(Math.sin(t - avoid), Math.cos(t - avoid)))
        const others = [...islands, islet, beyond, ...skerries].filter((o) => o && o.coast !== isle.coast)
        let cost = rng() * 4
        if (!inside(words) || !inside(tower)) cost += 900
        cost += [...labels, ...lampBoxes].filter((b) => hits(b, words, 4) || hits(b, tower, 2)).length * 200
        cost += solid.filter((b) => hits(b, words, 8) || hits(b, tower, 8)).length * 500
        cost += others.filter((o) => dist(o, { x: words.x + tw / 2, y: words.y }) < o.coast.max + tw / 2).length * 90
        if (isle.berth && (hits(isle.berth, words) || hits(isle.berth, tower))) cost += 220
        cost += turn < 0.75 ? 260 * (1.2 - turn) : 0
        cost += near < 70 ? 180 : -Math.min(near, 160) * 0.08
        cost += Math.abs(Math.sin(t)) * 14 // out to the side reads best
        if (!best || cost < best.cost) best = { cost, x: p.x, y: p.y, right, lines, px, tower, words, full }
      }
      chosen.push(best)
      lampBoxes.push(best.tower, best.words)
      lamps.push({ id, x: best.x, y: best.y, right: best.right, words: best.words, lines: best.lines, px: best.px, port: m.lights[id].port, tall, foreign: isForeign(full) })
    })
  }
  for (const isle of islands) if (!isle.home) setLamps(isle, m.ports[isle.port].lights, isle.face)
  for (const isle of skerries) setLamps(isle, isle.lights, null)

  // ---- the ground: coasts, hills, trees, a river ----
  const dress = (isle, marks = 0, bare = false) => {
    const { coast, r } = isle
    const g = { d: coast.d, hatch: hatch(rng, coast), hills: [], trees: '', river: '', rocks: '', tint: Math.floor(rng() * 3), r }
    const keep = []
    if (isle.town) keep.push({ x: isle.town.x - r * 0.3 - 10, y: isle.town.y - r * 0.32 - 8, w: r * 0.6 + 20, h: r * 0.42 + 16 })
    if (marks) {
      const across = Math.min(marks, 4)
      const dx = isle.town ? -Math.cos(isle.face) * r * 0.22 : 0
      const dy = isle.town ? -Math.sin(isle.face) * r * 0.22 : 0
      isle.marksAt = { x: isle.x + dx, y: isle.y + dy + r * 0.16 }
      keep.push({ x: isle.marksAt.x - across * 14 - 6, y: isle.marksAt.y - 18, w: across * 28 + 12, h: Math.ceil(marks / 4) * 27 + 8 })
    }
    for (const l of lampBoxes) keep.push(l)
    const stands = (x, y, inland) => coast.off(x, y) < -inland && !keep.some((b) => toBox({ x, y }, b) < 6)
    // a river, if one of a few tries reaches the sea without running through the town or the signs
    for (let go = 0; !bare && r > 95 && go < 10 && !g.river; go++) {
      let t = rng() * TAU
      let x = isle.x + Math.cos(t) * r * 0.18
      let y = isle.y + Math.sin(t) * r * 0.18
      let d = `M${f1(x)} ${f1(y)}`
      const bed = []
      for (let i = 0; i < 40 && coast.off(x, y) < 0; i++) {
        t += (rng() - 0.5) * 0.75
        const home = Math.atan2(y - isle.y, x - isle.x)
        t += Math.atan2(Math.sin(home - t), Math.cos(home - t)) * 0.18
        x += Math.cos(t) * 9
        y += Math.sin(t) * 9
        d += `L${f1(x)} ${f1(y)}`
        bed.push({ x: x - 4, y: y - 3, w: 8, h: 6 })
      }
      if (bed.some((b) => keep.some((q) => hits(b, q, 5)))) continue
      g.river = d
      keep.push(...bed)
    }
    const size = clamp(r * 0.13, 9, 19)
    const spots = []
    for (let i = 0; i < 260 && spots.length < (r * r) / 1050; i++) {
      const t = rng() * TAU
      const d = Math.sqrt(rng()) * coast.max * 0.8
      const x = isle.x + Math.cos(t) * d
      const y = isle.y + Math.sin(t) * d * 0.9 - r * 0.06
      if (!stands(x, y, size * 1.15) || !stands(x, y - size, 4) || spots.some((o) => Math.hypot(o.x - x, (o.y - y) * 1.5) < size * 1.75)) continue
      spots.push({ x, y })
    }
    g.hills = spots.sort((a, b) => a.y - b.y).map((o) => hill(rng, o.x, o.y, size * (0.8 + rng() * 0.45)))
    let trees = 0
    for (let i = 0; i < 240 && trees < r / 5.5; i++) {
      const t = rng() * TAU
      const d = Math.sqrt(rng()) * coast.max
      const x = isle.x + Math.cos(t) * d
      const y = isle.y + Math.sin(t) * d
      if (!stands(x, y, 9) || spots.some((o) => Math.abs(o.x - x) < size * 1.25 && o.y - y < size * 1.5 && y - o.y < 9)) continue
      trees++
      g.trees += `M${f1(x)} ${f1(y)}v-4m-3.4 0a3.4 3.9 0 1 1 6.8 0a3.4 1.4 0 0 1 -6.8 0m4.4 -.4l1.6 -2.6m-2.8 2.4l1.2 -3.4`
    }
    // rocks awash off the coast
    for (let i = 0; i < 5; i++) {
      const p = coast.at(rng() * TAU, 24 + rng() * 14)
      const w = 2 + rng() * 5
      if ((isle.anchor && dist(p, isle.anchor) < 44) || labels.some((b) => toBox(p, b) < 10)) continue
      g.rocks += `M${f1(p.x - w)} ${f1(p.y)}q${f1(w * 0.4)} ${f1(-w)} ${f1(w)} ${f1(-w * 0.8)}t${f1(w)} ${f1(w * 0.8)}q${f1(-w)} ${f1(w * 0.5)} ${f1(-w * 2)} 0z`
    }
    return g
  }
  for (const isle of islands) isle.ground = dress(isle, isle.home ? 0 : m.ports[isle.port].skills.length)
  if (islet) islet.ground = dress(islet, 0, true)
  for (const isle of skerries) isle.ground = dress(isle, 0, true)
  if (beyond) beyond.ground = { d: beyond.coast.d }

  // ---- years along each leg ----
  const course1 = pts.filter((_, i) => i % 3 === 0)
  legs.forEach((leg, i) => {
    const when = m.ports[i].when
    if (!when) return
    const size = phone ? 16 : 18
    const w = measure(when, size, 'fell') + 26
    const len = leg.s1 - leg.s0
    if (len < w + 30) return
    // where the leg runs most level, near its middle, and clear of names
    let best = null
    for (let q = leg.s0 + w / 2 + (len > w + 220 ? 150 : 14); q <= leg.s1 - w / 2 - 14; q += 10) {
      const p = along(pts, s, q)
      const b = { x: p.x - w / 2, y: p.y - 26, w, h: 34 }
      const cost = Math.abs(Math.sin(p.angle)) * 30 + (Math.abs(q - leg.s0 - len / 2) / len) * 40 + [...labels, ...lampBoxes, ...solid].filter((o) => hits(o, b)).length * 60
      if (!best || cost < best.cost) best = { cost, q, b }
    }
    const back = Math.cos(along(pts, s, best.q).angle) < 0
    const line = []
    for (let k = 0; k <= 10; k++) {
      const p = along(pts, s, best.q + (k / 10 - 0.5) * w)
      line.push(p)
    }
    if (back) line.reverse()
    leg.years = { text: when, size, at: best.q, d: 'M' + line.map((p) => `${f1(p.x)} ${f1(p.y)}`).join('L') }
    labels.push(best.b)
  })

  // ---- waters named after interests, in what open sea is left ----
  const waters = []
  const round = [...islands, islet, beyond, ...skerries].filter(Boolean)
  for (const text of m.waters) {
    const [lines, size] = cut(text, phone ? 21 : 27, phone ? 210 : 290, 'sea')
    const w = Math.max(...lines.map((l) => measure(l, size, 'sea'))) + 10
    const h = lines.length * size * 1.15
    let best = null
    for (let i = 0; i < 500; i++) {
      const b = { x: sea.x + 20 + rng() * (sea.w - w - 40), y: sea.y + 20 + rng() * (sea.h - h - 40), w, h }
      const c = { x: b.x + w / 2, y: b.y + h / 2 }
      let room = 200
      for (const o of round) room = Math.min(room, toBox(o, b) - o.coast.max - 16)
      for (const o of [...labels, ...lampBoxes, ...solid]) room = Math.min(room, hits(o, b, 14) ? -1 : 200)
      if (whale) room = Math.min(room, toBox(whale, b) - (phone ? 84 : 112))
      for (const p of course1) room = Math.min(room, toBox(p, b) - 12)
      if (room < 0) continue
      const far = waters.reduce((q, o) => Math.min(q, dist(o, c)), 700)
      const score = Math.min(room, 60) + far * 0.12
      if (!best || score > best.score) best = { score, ...c, b }
    }
    if (!best) continue
    waters.push({ x: best.x, y: best.y, lines, size, w, foreign: isForeign(text), rtl: isRtl(text) })
    labels.push(best.b)
  }

  // ---- rows of small waves ----
  const chunks = new Map()
  const quiet = [...boxes, ...labels, ...lampBoxes]
  for (let row = 0, y = sea.y + 20; y < sea.y + sea.h - 8; row++, y += 27) {
    for (let x = sea.x + 14 + (row % 2) * 30; x < sea.x + sea.w - 26; x += 60) {
      const px = x + (rng() - 0.5) * 16
      const py = y + (rng() - 0.5) * 6
      if (rng() < 0.2) continue
      const c = { x: px + 9, y: py }
      if (round.some((o) => o.coast.off(c.x, c.y) < 30) || quiet.some((b) => toBox(c, b) < 14) || dist(c, rose) < rose.r * 1.16) continue
      if (whale && Math.abs(c.x - whale.x) < (phone ? 78 : 104) && Math.abs(c.y - whale.y) < 66) continue
      const k = `${Math.floor(px / 500)}-${Math.floor(py / 500)}`
      const wide = 4 + rng() * 2.4
      const one = `M${f1(px)} ${f1(py)}q${f1(wide / 2)} -3.6 ${f1(wide)} 0t${f1(wide)} 0t${f1(wide)} 0`
      chunks.set(k, (chunks.get(k) || '') + one)
    }
  }

  // ---- rhumb lines: thirty-two from the rose, and sixteen from each of a ring of knots ----
  const rays = { red: '', ink: '' }
  const ray = (o, a, tone) => {
    const vx = Math.cos(a)
    const vy = Math.sin(a)
    const tx = vx > 0 ? (sea.x + sea.w - o.x) / vx : vx < 0 ? (sea.x - o.x) / vx : Infinity
    const ty = vy > 0 ? (sea.y + sea.h - o.y) / vy : vy < 0 ? (sea.y - o.y) / vy : Infinity
    const t = Math.min(tx, ty)
    rays[tone] += `M${f1(o.x)} ${f1(o.y)}L${f1(o.x + vx * t)} ${f1(o.y + vy * t)}`
  }
  for (let i = 0; i < 32; i++) ray(rose, (i / 32) * TAU, i % 4 === 2 ? 'red' : 'ink')
  const knots = []
  const ring = Math.min(sea.w, sea.h) * 0.62
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * TAU
    const k = { x: rose.x + Math.cos(a) * ring, y: rose.y + Math.sin(a) * ring }
    if (k.x < sea.x + 30 || k.x > sea.x + sea.w - 30 || k.y < sea.y + 30 || k.y > sea.y + sea.h - 30) continue
    knots.push(k)
    for (let j = 0; j < 16; j += 2) ray(k, a + (j / 16) * TAU + TAU / 32, j % 8 === 4 ? 'red' : 'ink')
  }

  // ---- the foot: a scale in years, and room for the links ----
  const footY = H - B - foot
  const ticks = sized ? [1, 2, 5, 10, 20, 30, 40].filter((y) => y <= Math.max(3, ...known) + 1 && radius(y) > rMin * 1.02) : []
  while (ticks.length > 4) ticks.splice(1, 1)
  const scaleW = ticks.length ? radius(ticks[ticks.length - 1]) * 2 : 0
  const imprintX = B + inset + 6
  if (imprint.h) frames.imprint = { ...boxAt(imprintX, footY + (foot - imprint.h) / 2, imprint) }
  const scaleX = phone ? B + cw + (cw - scaleW) / 2 : Math.max(imprint.h ? imprintX + imprint.w + 70 : 0, Math.min(W - B - scaleW - 60, W * 0.62))
  const scale = ticks.length ? { x: m.rtl ? W - scaleX - scaleW : scaleX, y: footY + foot / 2 + 6, w: scaleW, ticks: ticks.map((y) => ({ y, w: radius(y) * 2 })) } : null

  // with no years to measure, a plain ornament fills the foot
  const ruleX = phone ? B + cw + 20 : imprint.h ? imprintX + imprint.w + 60 : W * 0.3
  const ruleW = Math.min(W - B - 40 - ruleX, 620)
  const rule = !scale && ruleW > 160 ? { x: m.rtl ? W - ruleX - ruleW / 2 : (ruleX + (imprint.h ? W - B - 40 : W * 0.7)) / 2, y: footY + foot / 2, w: ruleW } : null

  // ---- everything that can be sailed to ----
  const spots = {}
  // `gap` is how far a note stands off: past the coast, and past the ship if it lies on that side
  const spot = (id, x, y, r, berth, port = -1) => {
    const side = [1, -1].map((dir) => {
      const lies = berth && Math.sign(berth.x + berth.w / 2 - x) === dir && Math.abs(berth.x + berth.w / 2 - x) > r * 0.6
      let gap = Math.max(r, lies ? Math.abs(berth.x + berth.w / 2 - x) + berth.w / 2 - 14 : 0)
      for (const l of lamps) if (port >= 0 && l.port === port && (l.right ? 1 : -1) === dir) gap = Math.max(gap, Math.min(r + 100, dir > 0 ? l.words.x + l.words.w - x : x - l.words.x))
      const far = x + dir * (gap + 48 + spec.noteW)
      const box = { x: Math.min(x + dir * gap, far), y: y - 130, w: gap + spec.noteW, h: 300 }
      const cost = (far < 10 || far > W - 10 ? 100 : 0) + boxes.filter((b) => hits(b, box)).length * 10 + (lies ? 4 : 0) + (dir > 0 === m.rtl ? 1 : 0)
      return { dir, gap, cost }
    })
    const best = side[0].cost <= side[1].cost ? side[0] : side[1]
    spots[id] = { x, y, r, side: best.dir, gap: best.gap }
  }
  islands.forEach((o, i) => spot(`stop-${i}`, o.x, o.y, o.coast.max, o.berth, o.port ?? -1))
  lamps.forEach((l) => spot(`light-${l.id}`, l.x, l.y - 14, 20))
  if (whale && (m.weather.length || m.waters.length)) spot('weather', whale.x, whale.y, phone ? 70 : 92)
  if (m.directions.length) spot('directions', rose.x, rose.y, rose.r * 1.05)
  if (islet) spot('islet', islet.x, islet.y, islet.coast.max)
  if (beyond) spot('beyond', beyond.x, beyond.y, beyond.coast.max)
  for (const k of ['reader', 'key', 'imprint', 'cart']) if (frames[k]) spots[k] = { x: frames[k].x + frames[k].w / 2, y: frames[k].y + frames[k].h / 2, r: 0, side: 0, frame: frames[k] }

  return {
    rtl: m.rtl, kind, W, H, B, foot, footY, sea, frames, rose, knots, rays, islands, islet, skerries, beyond, whale, lamps, legs, waters, scale, rule, spots, sized,
    waves: [...chunks.values()],
    route: { pts, s, length, stops: at.map((i) => s[i]) },
  }
}
