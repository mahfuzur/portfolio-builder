// Where everything hangs. Each sort turns the notes into blocks (a tape strip and the notes under it),
// and the blocks are packed loosely around the cream note. Nothing here touches the page.
import { linesOf } from './writing'

export const PAD_AFTER = 12

export const SIZE = {
  desktop: { S: 190, K: 108, cream: [440, 344], tabs: 256, cols: 4, gap: 58, tape: 40, edge: [250, 190, 260] },
  tablet: { S: 168, K: 100, cream: [352, 290], tabs: 246, cols: 3, gap: 50, tape: 38, edge: [120, 150, 240] },
  phone: { S: 150, K: 100, cream: [322, 268], tabs: 236, cols: 2, gap: 44, tape: 36, edge: [0, 34, 190] },
}
export const modeOf = (w) => (w < 600 ? 'phone' : w < 1000 ? 'tablet' : 'desktop')

export function sizeOf(note, z) {
  if (note.size === 's') return [z.K, z.K]
  if (note.size === 'cream') return z.cream
  if (note.size === 'tabs') return [Math.max(z.tabs, Math.min(322, note.front.tabs.length * 53 + 4)), 288]
  return [z.S, z.S]
}

// the same small untidiness every time: a number from -1 to 1 for each name
export function tilt(id, salt = 7) {
  let h = salt
  for (const c of id) h = (Math.imul(h, 31) + c.codePointAt(0)) | 0
  h ^= h >>> 13
  h = Math.imul(h, 0x5bd1e995)
  return (((h ^ (h >>> 15)) >>> 0) % 2001) / 1000 - 1
}

const tapeWidth = (text, small) => Math.round(linesW(text) * (small ? 10.5 : 14.5) + (small ? 30 : 56))
const linesW = (t) => [...t].reduce((n, c) => n + (/[\u2e80-\uffdc]/.test(c) ? 1.6 : /[ilI.,' ]/.test(c) ? 0.6 : 1), 0)

// a block: notes at places, tapes above them, and the size of it all
const block = (key, notes, tapes = [], extra = {}) => {
  const x0 = Math.min(...notes.map((n) => n.x), ...tapes.map((t) => t.x))
  const y0 = Math.min(...notes.map((n) => n.y), ...tapes.map((t) => t.y))
  const x1 = Math.max(...notes.map((n) => n.x + n.w), ...tapes.map((t) => t.x + t.w))
  const y1 = Math.max(...notes.map((n) => n.y + n.h))
  const move = (o) => ({ ...o, x: o.x - x0, y: o.y - y0 })
  return { key, w: x1 - x0, h: y1 - y0, notes: notes.map(move), tapes: tapes.map(move), marks: (extra.marks || []).map(move), dir: extra.dir || [0, 0] }
}

export function arrange(model, sort, mode, { padOpen, width, height }) {
  const z = SIZE[mode]
  const { S, K } = z
  const phone = mode === 'phone'
  const byId = model.byId
  const box = (id, x, y) => {
    const [w, h] = sizeOf(byId[id], z)
    return { id, x, y, w, h }
  }
  const strip = (text, x = 0, y = 0, opts = {}) => ({ text, x, y, w: Math.min(tapeWidth(text, opts.small), opts.max || 9999), h: opts.small ? 28 : z.tape, flag: !opts.small, ...opts })
  const ids = (group, more = () => true) => model.notes.filter((n) => n.group === group && more(n)).map((n) => n.id)

  const step = phone ? S + 14 : S + 16
  const row = phone ? S + 18 : S + 26
  const cols = phone ? Math.max(2, Math.floor((width - 40) / step)) : z.cols
  const under = z.tape + 12

  const grid = (key, list, text, extra = {}) => {
    if (!list.length) return null
    const small = byId[list[0]].size === 's'
    const n = extra.cols || (small ? (phone ? Math.max(3, Math.floor((width - 40) / (K + 8))) : list.length <= 4 ? 2 : list.length <= 9 ? 3 : 5) : cols)
    const dx = small ? K + 9 : step
    const dy = small ? K + 12 : row
    const notes = list.map((id, i) => box(id, (i % n) * dx, under + Math.floor(i / n) * dy))
    const wide = Math.max(...notes.map((o) => o.x + o.w))
    return block(key, notes, text ? [strip(text, small ? 4 : 10, 0, { group: list, max: phone ? cols * step - 26 : Math.max(wide, 420) })] : [], extra)
  }

  // jobs past the twelfth wait in a pad until it is opened
  const allJobs = ids('work')
  const pad = allJobs.length > PAD_AFTER ? allJobs.slice(PAD_AFTER) : []
  const closed = pad.length > 1 && !padOpen ? pad : []
  const shown = closed.length ? allJobs.slice(0, PAD_AFTER) : allJobs

  // ---- blocks shared by the sorts

  const cream = ids('about', (n) => n.paper === 'cream')
  const about = () => {
    const rest = ids('about', (n) => n.paper !== 'cream')
    const [cw, ch] = z.cream
    if (phone) {
      const left = Math.max(0, (cols * step - 14 - cw) / 2)
      return block('about', [box(cream[0], left, 0), ...rest.map((id, i) => box(id, (i % cols) * step, ch + 24 + Math.floor(i / cols) * row))])
    }
    // two at each side, the first at the top left, then clockwise
    const sides = [rest.filter((_, i) => i % 4 === 0 || i % 4 === 3), rest.filter((_, i) => i % 4 === 1 || i % 4 === 2)]
    const put = (list, right) =>
      list.map((id, i) => {
        const tall = list.length * S + (list.length - 1) * 14
        return box(id, right ? cw + 18 + (i % 2) * 10 : -S - 18 - ((i + 1) % 2) * 8, (ch - tall) / 2 + i * (S + 14) + (right ? -8 : 10))
      })
    return block('about', [box(cream[0], 0, 0), ...put(sides[0], false), ...put(sides[1], true)])
  }
  const kinds = () => model.kinds.map((k, i) => grid(`skills-${i}`, k.ids, k.name, { dir: [0.75, i % 2 ? 0.55 : -0.55] }))
  const contacts = ids('contact').map((id) => block(id, [box(id, 0, 0)], [], { dir: [0.7, 0.7] }))
  const blocks = []
  const fixed = []

  if (sort === 'kind') {
    const mine = (job) => ids('projects', (n) => n.job === job)
    const units = shown.map((id) => [id, ...mine(id)])
    const paired = units.some((u) => u.length > 1)
    const out = []
    const marks = []
    const tapes = []
    if (phone) units.flat().forEach((id, i) => out.push(box(id, (i % cols) * step, under + Math.floor(i / cols) * row)))
    else {
      // rows of four at most; a job and what came of it stay together
      const rows = [[]]
      const count = (r) => r.reduce((n, u) => n + u.length, 0)
      for (const u of units) {
        if (count(rows[rows.length - 1]) && count(rows[rows.length - 1]) + u.length > cols) rows.push([])
        rows[rows.length - 1].push(u)
      }
      let y = under
      const full = cols * step + 2 * 22
      rows.filter((r) => r.length).forEach((r) => {
        const wide = Math.min(cols, count(r)) * step + (r.length - 1) * 22
        const from = full - wide // rows end near the cream note
        let x = from
        let n = 0
        const y0 = y
        r.forEach((u) => {
          u.forEach((id, i) => {
            if (n && n % cols === 0) {
              x = from
              y += row
            }
            out.push(box(id, x, y + (i ? 6 : 0)))
            if (i === 1) marks.push({ kind: 'arrow', x: x - 36, y: y + S - 40, w: 52, h: 30, ids: [u[0], id] })
            x += step
            n++
          })
          x += 22
        })
        const first = byId[r[0][0]].year
        if (first) tapes.push(strip(first, from - 76, y0 + 26, { small: true, r: -4, fix: 1 }))
        y += row
      })
    }
    if (out.length) {
      const top = out[0].x
      const bottom = Math.max(...out.map((o) => o.y)) + row
      const names = units.flat()
      if (closed.length) {
        const px = phone ? 24 : Math.max(...out.map((o) => o.x))
        closed.forEach((id, i) => out.push(box(id, px - Math.min(i, 3) * 8, bottom + 26 + Math.min(i, 3) * 5)))
        tapes.push(strip('earlier', px + 30, bottom - 4, { small: true, pad: true }))
      } else if (pad.length > 1) {
        const at = out.find((o) => o.id === pad[0])
        tapes.push(strip('earlier', at.x + (phone ? 74 : 44), at.y - 20, { small: true, pad: true }))
      }
      tapes.unshift(strip(paired ? 'Experience & projects' : 'Experience', top + 8, 0, { group: [...names, ...closed], max: phone ? cols * step - 26 : 420 }))
      blocks.push(block('work', out, tapes, { dir: [-0.95, 0], marks }))
    }
    blocks.push(grid('projects', ids('projects', (n) => !n.job && !n.aside), paired ? 'More projects' : 'Projects', { dir: [0.3, 0.8] }))
    blocks.push(grid('education', ids('education'), 'Education', { dir: [0, -0.95], cols: 2 }))
    blocks.push(grid('aside', ids('projects', (n) => n.aside), 'On the side', { dir: [-0.1, 0.95] }))
    blocks.push(...kinds())
  }

  if (sort === 'time') {
    const dated = [...shown, ...ids('education'), ...ids('projects')].filter((id) => byId[id].year)
    const years = [...new Set(dated.map((id) => byId[id].year))].sort()
    if (phone) {
      for (const y of years.slice().reverse()) blocks.push(grid(`y${y}`, dated.filter((id) => byId[id].year === y), y))
      if (closed.length) blocks.push(padBlock(closed))
    } else {
      // one long strip of tape with the years on it: projects above, jobs and schools below
      const above = dated.some((id) => byId[id].group === 'projects')
      const pitch = above ? step + 14 : Math.round(S * 0.66)
      const line = 46
      const notes = []
      const tapes = []
      let x = 0
      if (closed.length) {
        closed.forEach((id, i) => notes.push(box(id, Math.min(i, 3) * 8, line + 34 + Math.min(i, 3) * 5)))
        tapes.push(strip('earlier', 34, line + 4, { small: true, pad: true }))
        x = S + 30
      }
      const marks = []
      years.forEach((y, c) => {
        const up = dated.filter((id) => byId[id].year === y && (above ? byId[id].group === 'projects' : c % 2 === 0))
        const down = dated.filter((id) => byId[id].year === y && !up.includes(id))
        up.forEach((id, i) => notes.push(box(id, x + (i % 2) * 14, -14 - S - i * (S + 14))))
        down.forEach((id, i) => notes.push(box(id, x + (i % 2) * 14, line + 14 + i * (S + 14))))
        marks.push({ kind: 'year', text: y, x: x + 8, y: 0, w: 90, h: line })
        x += pitch
      })
      const end = Math.max(...notes.map((o) => o.x + o.w))
      tapes.push({ text: '', long: true, x: -60, y: 0, w: end + 120, h: line, fix: 1, label: 'Years', group: [...dated, ...closed], flag: true })
      fixed.push(block('years', notes, tapes, { marks }))
    }
    const undated = [...shown, ...ids('education'), ...ids('projects', (n) => !n.aside)].filter((id) => !byId[id].year)
    blocks.push(grid('undated', undated, dated.length ? 'No date' : '', { dir: [-0.8, 0.3] }))
    blocks.push(grid('aside', ids('projects', (n) => n.aside && !n.year), 'On the side', { dir: [-0.6, 0.6] }))
    blocks.push(...kinds())
  }

  if (sort === 'skill') {
    const taken = new Set()
    const using = [...model.uses.entries()].filter(([id]) => !closed.includes(id))
    const skills = ids('skills').filter((k) => using.some(([, s]) => s === k))
    skills.forEach((k, i) => {
      const around = using.filter(([, s]) => s === k).map(([id]) => id)
      around.forEach((id) => taken.add(id))
      taken.add(k)
      const dir = [[-0.9, -0.2], [0.9, -0.2], [-0.5, 0.8], [0.6, 0.7], [0, -0.95]][i % 5]
      const notes = []
      const marks = []
      if (phone) {
        // the skill sits over the seam between the first two notes
        around.forEach((id, n) => notes.push(box(id, (n % cols) * step, K - 10 + Math.floor(n / cols) * row)))
        notes.push(box(k, around.length > 1 ? S - K / 2 + 7 : S - 40, 0))
        if (around.length === 1) notes[0].y = 34
      } else {
        const side = (S - K) / 2 - 8
        notes.push(box(around[0], 0, 0), box(k, S - 10, side))
        marks.push({ kind: 'arrow', x: S + K / 2 - 46, y: side - 34, w: 52, h: 30, ids: [around[0], k] })
        if (around[1]) notes.push(box(around[1], S + K - 6, 8))
        const w = around[1] ? 2 * S + K - 6 : S + K
        const more = around.slice(2)
        const per = Math.min(cols, Math.max(2, Math.ceil(Math.sqrt(more.length * 1.6))))
        more.forEach((id, n) => {
          const inRow = Math.min(per, more.length - Math.floor(n / per) * per)
          notes.push(box(id, (w - inRow * step + 16) / 2 + (n % per) * step, (Math.floor(n / per) + 1) * row - 8))
        })
      }
      blocks.push(block(`uses-${k}`, notes, [], { dir, marks, group: k }))
    })
    const rest = [...shown, ...ids('projects', (n) => !n.aside)].filter((id) => !taken.has(id))
    blocks.push(grid('rest', rest, 'Everything else', { dir: [-0.5, 0.85], cols: phone ? 0 : Math.min(3, cols) }))
    if (closed.length) blocks.push(padBlock(closed))
    model.kinds.forEach((k, i) => {
      const left = k.ids.filter((id) => !taken.has(id))
      blocks.push(grid(`skills-${i}`, left, k.name, { dir: [0.75, i % 2 ? 0.5 : -0.5] }))
    })
    blocks.push(grid('aside', ids('projects', (n) => n.aside), 'On the side', { dir: [0.1, 0.95] }))
    blocks.push(grid('education', ids('education'), 'Education', { dir: [0, -0.95], cols: 2 }))
  }

  function padBlock(list) {
    return block('pad', list.map((id, i) => box(id, Math.min(i, 3) * 8, 34 + Math.min(i, 3) * 5)), [strip('earlier', 34, 4, { small: true, pad: true })], { dir: [-0.9, 0.5] })
  }

  // ---- hang the blocks

  const middle = about()
  const hung = []
  const hang = (b, x, y) => hung.push({ ...b, x, y })
  const todo = blocks.filter(Boolean)

  if (phone) {
    const full = cols * step - 14
    let y = 0
    // two groups of a single note each share a row instead of leaving half the wall empty
    const single = (b) => b.notes.length === 1 && b.notes[0].w === S && b.tapes.length === 1 && b.tapes[0].text
    const line = [middle, ...todo, ...contacts]
    while (line.length) {
      const b = line.shift()
      const k = single(b) ? line.findIndex(single) : -1
      if (k >= 0) {
        const c = line.splice(k, 1)[0]
        for (const o of [b, c]) o.tapes[0].w = Math.min(o.tapes[0].w, S - 2)
        for (const o of [b, c]) o.tapes[0].x = 0
        hang({ ...b, w: S, notes: b.notes.map((n) => ({ ...n, x: 0 })) }, 0, y)
        hang({ ...c, w: S, notes: c.notes.map((n) => ({ ...n, x: 0 })) }, step, y)
        y += Math.max(b.h, c.h) + z.gap
        continue
      }
      const x = b.key.startsWith('contact') ? Math.max(0, full - b.w) : b.key === 'about' ? Math.min(0, (full - b.w) / 2) : 0
      hang(b, x, y)
      y += b.h + z.gap
    }
  } else {
    const c = middle.notes[0]
    hang(middle, -c.x - c.w / 2, -c.y - c.h / 2)
    for (const b of fixed) hang(b, -b.w / 2, hung[0].y - b.h - z.gap)
    // the big ones first: they need the room next to the middle
    const order = todo.map((b, i) => [b, i]).sort((a, b) => b[0].w * b[0].h - a[0].w * a[0].h || a[1] - b[1])
    const [wx, wy] = mode === 'tablet' ? [1.15, 0.8] : [0.72, 1.12]
    const free = (b, x, y) => hung.every((h) => x + b.w + z.gap <= h.x || h.x + h.w + z.gap <= x || y + b.h + z.gap * 0.8 <= h.y || h.y + h.h + z.gap * 0.8 <= y)
    const place = (b) => {
      const near = hung.reduce((n, h) => Math.max(n, Math.abs(h.x) + h.w, Math.abs(h.y) + h.h), 0) + Math.max(b.w, b.h) + z.gap
      let best = null
      for (let y = -near; y <= near; y += 14)
        for (let x = -near; x <= near; x += 18) {
          const cx = (x + b.w / 2) * wx
          const cy = (y + b.h / 2) * wy
          const cost = Math.hypot(cx, cy) - 0.55 * (cx * b.dir[0] + cy * b.dir[1])
          if ((!best || cost < best.cost) && free(b, x, y)) best = { x, y, cost }
        }
      hang(b, best.x, best.y)
    }
    order.forEach(([b]) => place(b))
    // the tear-off sheet goes to the bottom right corner of everything
    for (const b of contacts) {
      const right = Math.max(...hung.map((h) => h.x + h.w))
      const bottom = Math.max(...hung.map((h) => h.y + h.h))
      let at = null
      for (let y = bottom - b.h; !at; y += 16) for (let x = right - b.w; x > right - 420 && !at; x -= 24) if (free(b, x, y)) at = [x, y]
      hang(b, ...at)
    }
  }

  // ---- to wall coordinates, with a little untidiness; mirrored for right-to-left names

  const x0 = Math.min(...hung.map((h) => h.x))
  const x1 = Math.max(...hung.map((h) => h.x + h.w))
  const y0 = Math.min(...hung.map((h) => h.y))
  const y1 = Math.max(...hung.map((h) => h.y + h.h))
  const [ex, top, bottom] = z.edge
  // never smaller than the window; what there is hangs in the middle of a wall with room to spare
  const w = phone ? width : Math.max(width, x1 - x0 + ex * 2)
  const h = Math.max(height, y1 - y0 + top + bottom)
  const ox = (w - (x1 - x0)) / 2 - x0
  const oy = top + (h - (y1 - y0 + top + bottom)) * (phone ? 0.25 : 0.45) - y0
  const flip = (x, wide) => (model.rtl ? w - x - wide : x)
  const pos = {}
  const tapes = []
  const marks = []
  for (const b of hung) {
    b.notes.forEach((n) => {
      const loose = n.id === cream[0] || byId[n.id].size === 'tabs' ? 0.3 : 1
      pos[n.id] = {
        x: flip(b.x + n.x + ox, n.w) + tilt(n.id, 3) * (phone ? 2 : 5) * loose,
        y: b.y + n.y + oy + tilt(n.id, 11) * (phone ? 2 : 5) * loose,
        w: n.w,
        h: n.h,
        // a closed pad fans a little, so it is seen to be more than one
        r: closed.includes(n.id) ? Math.min(3, closed.indexOf(n.id)) * 2.6 - 1.5 : tilt(n.id) * (phone ? 1.8 : 2.4) * loose,
      }
    })
    b.tapes.forEach((t, i) => {
      const key = `${b.key}-${i}`
      tapes.push({ ...t, key, x: flip(b.x + t.x + ox, t.w), y: b.y + t.y + oy, r: t.r ?? (t.fix ? 0 : tilt(key, 5) * 1.6), block: b.key })
    })
    b.marks.forEach((m, i) => marks.push({ ...m, key: `${b.key}-m${i}`, x: flip(b.x + m.x + ox, m.w), y: b.y + m.y + oy }))
  }
  const c = pos[cream[0]]
  const years = hung.find((b) => b.key === 'years')
  let home = { x: c.x + c.w / 2, y: c.y + c.h / 2 }
  if (years) {
    // stand where the newest years and the cream note are both in view
    const wide = Math.min(years.w, width - 80)
    const right = flip(years.x + years.w + ox - wide, wide)
    home = { x: years.w < width - 40 ? home.x : right + wide / 2, y: years.y + oy + years.h / 2 + 44 }
  }
  const below = middle.h + oy - (hung[1] ? 6 : 9999)
  return { pos, tapes, marks, w, h, home, below, cream: cream[0], closed, sort, mode }
}

// Makes room for a note that was just put down: whatever it would cover shuffles sideways, and so do their neighbours.
export function shuffle(places, id, skip) {
  const out = {}
  const at = (k) => out[k] || places[k]
  const push = (from, dir, depth) => {
    if (depth > 14) return
    const a = at(from)
    for (const k of Object.keys(places)) {
      if (k === from || k === id || skip(k)) continue
      const b = at(k)
      const over = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y)
      if (over < Math.min(a.h, b.h) * 0.34) continue
      const d = dir || (b.x + b.w / 2 >= a.x + a.w / 2 ? 1 : -1)
      const gap = d > 0 ? b.x - (a.x + a.w) : a.x - (b.x + b.w)
      const ahead = d > 0 ? b.x + b.w / 2 > a.x + a.w / 2 : b.x + b.w / 2 < a.x + a.w / 2
      if (!ahead || gap >= -a.w * 0.07) continue
      out[k] = { ...b, x: d > 0 ? a.x + a.w + 10 : a.x - b.w - 10 }
      push(k, d, depth + 1)
    }
  }
  push(id, 0, 0)
  return out
}
