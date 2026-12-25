// Lays the finished picture out, decides where the cuts go, and strews the pieces over the table.
// Everything here is arithmetic on measured text, so the same code serves every script and width.
import { cut, dice, line, outline, outlineOf, PAD } from './cut'
import { hash } from './model'
import { PICTURES } from './Scenes'

export const SIZES = {
  desktop: { left: 560, mid: 620, big: 780, right: 620, role: 196, rail: 96, name: 92 },
  tablet: { left: 520, mid: 580, big: 716, right: 580, role: 184, rail: 96, name: 84 },
  phone: { left: 342, mid: 342, big: 342, right: 342, role: 132, rail: 128, name: 58 },
}

// The largest lettering at which the name still sits in few lines. Returns whether the starter
// block has to grow from twelve pieces to twenty to keep it large.
export function fitName(wide, size, phone) {
  const gap = 24 // a space at 100px
  const lines = (px, room) => {
    let n = 1
    let x = 0
    for (const w of wide) {
      const next = x ? x + ((gap + w) * px) / 100 : (w * px) / 100
      if (x && next > room) {
        n++
        x = (w * px) / 100
      } else x = next
    }
    return n
  }
  const best = (room, most) => {
    const widest = Math.max(...wide, 1)
    for (let px = size.name; px > 28; px -= 1) if ((widest * px) / 100 <= room && lines(px, room) <= most(px)) return px
    return 28
  }
  const whole = (px, room) => (Math.max(...wide) * px) / 100 <= room
  if (phone) {
    const px = best(size.mid - 48, (p) => (p > 40 ? 3 : 4))
    return { px, big: false, whole: whole(px, size.mid - 44) }
  }
  const px = best(size.mid - 84, (p) => (p > 60 ? 2 : 3))
  if (px >= 56) return { px, big: false, whole: true }
  const bigger = best(size.big - 84, (p) => (p > 60 ? 2 : 3))
  return { px: bigger, big: true, whole: whole(bigger, size.big - 80) }
}

const TAP = 114 // the least height of a phone piece
const block = (id, type, data, x, w, bg) => ({ id, type, data, x, w, bg })

// The parts of a name that must not be broken: words, and on a phone the halves of a double name.
export const chunks = (name, phone) => name.split(/\s+/).flatMap((w) => (phone ? w.split(/(?<=-)/) : [w]))

// Which clusters there are and what is printed in them, before any heights are known.
export function clusters(m, mode, big) {
  const S = SIZES[mode]
  const phone = mode === 'phone'
  const mid = big ? S.big : S.mid
  const list = []
  const add = (c) => list.push({ rows: [], tint: 'ink', rtl: m.rtl, ...c })
  const seed = (id) => hash(`${m.name}/${id}`)
  const half = (w) => Math.round(w / 2)

  add({
    id: 'starter',
    sec: 'starter',
    title: m.name,
    tint: 'ink',
    w: mid,
    rows: [
      {
        blocks: [block('name', 'name', m, 0, mid)],
        pic: phone ? 104 : 118,
        flex: 0.7,
        scene: { kind: 'hillside', big: true, tone: 0 },
        cols: big ? [5, 4] : phone ? [2, 3] : [4, 3],
      },
    ],
  })

  if (m.about) {
    add({
      id: 'about',
      sec: 'about',
      title: 'About',
      tint: 'teal',
      w: mid,
      rows: [{ blocks: [block('about', 'about', m.about, 0, mid)], pic: phone ? 40 : 52, flex: 0.6, scene: { kind: 'meadow' }, cols: [2, 2] }],
    })
  }

  if (m.jobs.length) {
    const w = S.left
    const group = phone && m.jobs.length > 2 ? Math.ceil((m.jobs.length + 1) / 3) : 1
    const rows = [
      {
        blocks: [block('experience', 'heading', { text: 'Experience' }, 0, w)],
        pic: phone ? 110 : 150,
        flex: 1.4,
        scene: { kind: 'desk', tone: 0 },
        join: m.jobs.length === 1 || group > 1,
        cells: 'job',
      },
      ...m.jobs.map((j, i) => {
        const said = j.shown.length > 0
        return {
          blocks: [
            block(`${j.id}a`, 'role', { ...j, said }, 0, S.role, i % 2 ? 'mustard-l' : 'mustard'),
            block(`${j.id}b`, said ? 'done' : 'where', j, S.role, w - S.role),
          ],
          pic: 0,
          flex: 0.12,
          cells: 'job',
          split: !phone && j.pieces === 2 ? 2 : 1,
          join: group > 1 && (i + 1) % group !== group - 1 && i < m.jobs.length - 1,
        }
      }),
    ]
    add({ id: 'experience', sec: 'experience', title: 'Experience', tint: 'coral', w, rows, cord: S.role })
  }

  if (m.older.length) {
    // with nothing else for the middle column, they go under the starter block
    const under = !m.about && !m.notes.length
    const w = under ? mid : S.left
    add({
      id: 'older',
      sec: 'experience',
      title: 'Earlier work',
      tint: 'coral',
      w,
      under,
      ready: true,
      rows: [{ blocks: [block('older', 'older', m.older, 0, w)], pic: 0, flex: 0.2, cols: phone ? [2, 3] : [3, Math.min(4, Math.max(2, Math.ceil(m.older.length / 3)))] }],
    })
  }

  m.projects.forEach((p, i) => {
    const wide = !phone && m.projects.length % 2 === 1 && i === m.projects.length - 1
    const w = phone || wide ? S.right : half(S.right)
    add({
      id: p.id,
      sec: 'projects',
      title: p.name,
      kicker: 'Project',
      tint: 'mustard',
      w,
      pair: !phone && !wide,
      rows: [
        { blocks: [], pic: 124, flex: 1, scene: { kind: PICTURES[(m.seed + i) % 4], tone: [1, 2, 0, 3][(i + (m.seed >>> 4)) % 4] }, cols: [2, 1] },
        { blocks: [block(p.id, 'project', p, 0, w)], pic: 0, flex: 0.1, cols: [2, 1] },
      ],
    })
  })

  // education goes to a corner, under whichever outer column has less in it
  const under = m.jobs.length > 0 && (m.jobs.length * 118 + 210 + m.older.length * 26 <= Math.ceil(m.projects.length / 2) * 330 || !m.projects.length)
  if (m.schools.length) {
    const w = m.projects.length && !under ? S.right : S.left
    const rows = [{ blocks: [block('education', 'heading', { text: 'Education' }, 0, w)], pic: 0, flex: 0, join: true, cells: 'school' }]
    m.schools.forEach((e, i) => {
      const last = i === m.schools.length - 1
      const a = Math.round(w * 0.4)
      const b = Math.round(w * 0.33)
      rows.push({
        blocks: phone
          ? [block(`${e.id}a`, 'subject', e, 0, w), block(`${e.id}b`, 'school', e, 0, w)]
          : [block(`${e.id}a`, 'subject', e, 0, a), block(`${e.id}b`, 'school', e, a, b), block(`${e.id}c`, 'years', e, a + b, w - a - b)],
        stack: phone,
        pic: last ? (phone ? 96 : 104) : 0,
        flex: last ? 1 : 0,
        scene: last ? { kind: 'shelf', plain: true, tone: 3 } : null,
        cells: 'school',
      })
    })
    add({ id: 'education', sec: 'education', title: 'Education', tint: 'olive', w, rows, under })
  }

  if (m.notes.length) {
    const w = mid
    const rows = [
      {
        blocks: [block('notes', 'heading', { text: m.notes.length > 1 ? 'Also in the picture' : m.notes[0].title }, 0, w)],
        pic: phone ? 92 : 104,
        flex: 1.2,
        scene: { kind: 'houses', tone: 0 },
        cols: [2, 1],
      },
    ]
    const step = phone ? 1 : 2
    for (let i = 0; i < m.notes.length; i += step) {
      const pair = m.notes.slice(i, i + step)
      rows.push({
        blocks: pair.map((n, k) => block(`note-${n.id}`, 'note', { ...n, bare: m.notes.length === 1 }, k * half(w), pair.length === 2 ? half(w) : w)),
        pic: 0,
        flex: 0.12,
        cols: phone ? [1, 1] : [2, 1],
      })
    }
    add({ id: 'notes', sec: 'notes', title: m.notes.length > 1 ? 'Also in the picture' : m.notes[0].title, tint: 'plum', w, rows })
  }

  for (const c of list) {
    c.seed = seed(c.id)
    c.rows.forEach((r, i) => {
      r.id = `${c.id}-${i}`
      // a phone looks at a cluster from half its size, and a piece must still be 56px there
      r.min = !phone || c.ready ? 0 : r.cols ? TAP * r.cols[1] : r.cells === 'job' ? TAP : 0
    })
  }
  return list
}

const least = (row, tall) => {
  const text = row.blocks.map((b) => tall[b.id] || 0)
  if (row.stack) return Math.max(text[0], TAP) + Math.max(text[1] + row.pic, TAP)
  return Math.max(Math.max(0, ...text) + row.pic, row.min, row.blocks.length && row.cells !== 'school' ? 76 : 0)
}

// give a cluster its final height: what is over goes to its pictures
function stretch(c, h, tall) {
  const base = c.rows.map((r) => least(r, tall))
  const over = h - base.reduce((a, b) => a + b, 0)
  const all = c.rows.reduce((a, r) => a + r.flex, 0) || 1
  let y = 0
  c.rows.forEach((r, i) => {
    r.y = y
    r.words = base[i] - r.pic
    for (const b of r.blocks) b.tall = Math.max(tall[b.id] || 0, r.stack ? TAP : 0)
    r.h = Math.round(base[i] + (over * r.flex) / all)
    if (i === c.rows.length - 1) r.h = h - y
    // in a very tall starter block the name moves down into the sky
    r.drop = r.scene?.big ? Math.round(Math.max(0, r.h - r.words - r.pic - 110) * 0.45) : 0
    y += r.h
  })
  c.h = h
}

// the cuts of one cluster: rectangles that tile it
function cells(c, S, phone) {
  const out = []
  let start = 0
  c.rows.forEach((row, i) => {
    if (row.join && i < c.rows.length - 1) return
    const first = c.rows[start]
    const y = first.y
    const h = row.y + row.h - y
    const put = (x, yy, w, hh, about) => out.push({ x, y: yy, w, h: hh, about })
    const about = c.rows.slice(start, i + 1).flatMap((r) => r.blocks)
    if (row.cells === 'job') {
      put(0, y, S.role, h, about.filter((b) => b.type !== 'done' && b.type !== 'where'))
      const n = row.split || (i === 0 && h > 330 ? 2 : 1)
      for (let k = 0; k < n; k++) put(S.role, y + (h * k) / n, c.w - S.role, h / n, about.filter((b) => b.type !== 'role'))
    } else if (row.cells === 'school') {
      const [a, b, d] = row.blocks
      if (row.stack) {
        const cutAt = Math.round(row.y - y + a.tall)
        put(0, y, c.w, cutAt, about.filter((x) => x.type !== 'school'))
        put(0, y + cutAt, Math.round(c.w * 0.56), h - cutAt, [b])
        put(Math.round(c.w * 0.56), y + cutAt, c.w - Math.round(c.w * 0.56), h - cutAt, [b])
      } else {
        put(0, y, a.w, h, about.filter((x) => x.type === 'heading' || x === a))
        put(b.x, y, b.w, h, [b])
        put(d.x, y, d.w, h, [d])
      }
    } else {
      const [nx, ny] = row.cols
      for (let r = 0; r < ny; r++)
        for (let k = 0; k < nx; k++) {
          const x = (c.w * k) / nx
          const w = c.w / nx
          put(x, y + (h * r) / ny, w, h / ny, about.length ? about.filter((b) => b.x < x + w - 1 && b.x + b.w > x + 1) : [])
        }
    }
    start = i + 1
  })
  return out
}

// How many border pieces go on each side of the finished picture.
function rails(n, W, H, phone) {
  if (!n) return {}
  if (phone) {
    const cap = Math.max(4, Math.floor(H / TAP))
    return n <= Math.min(cap, 12) ? { right: n } : { right: Math.ceil(n / 2), left: Math.floor(n / 2) }
  }
  const cap = Math.max(3, Math.floor(W / 158))
  if (n <= cap) return { top: n }
  if (n <= cap * 2 && n < 20) return { top: Math.ceil(n / 2), bottom: Math.floor(n / 2) }
  const sides = Math.max(6, n - cap * 2)
  const flat = n - sides
  return { top: Math.ceil(flat / 2), bottom: Math.floor(flat / 2), right: Math.ceil(sides / 2), left: Math.floor(sides / 2) }
}

export function makePlan(m, mode, big, list, tall, skillWide) {
  const S = SIZES[mode]
  const phone = mode === 'phone'
  const rnd = dice(m.seed ^ 0x51ab)
  const get = (id) => list.find((c) => c.id === id)
  const need = (c) => c.rows.reduce((a, r) => a + least(r, tall), 0)

  // three columns; the starter block stays in the middle one
  const cols = { left: [], mid: [], right: [] }
  if (get('experience')) cols.left.push([get('experience')])
  const projects = list.filter((c) => c.sec === 'projects')
  for (let i = 0; i < projects.length; i++) {
    if (projects[i].pair && projects[i + 1]) cols.right.push([projects[i], projects[++i]])
    else cols.right.push([projects[i]])
  }
  const sum = (col) => col.reduce((a, item) => a + Math.max(...item.map(need)), 0)
  const edu = get('education')
  const notes = get('notes')
  if (edu) cols[projects.length && !edu.under ? 'right' : 'left'].push([edu])
  if (get('starter')) cols.mid.push([get('starter')])
  if (get('about')) cols.mid.push([get('about')])
  if (get('older')) cols[get('older').under ? 'mid' : 'left'].push([get('older')])
  if (notes) cols.mid.unshift([notes])

  const names = ['left', 'mid', 'right'].filter((k) => cols[k].length)
  const wide = (k) => Math.max(...cols[k].map((item) => item.reduce((a, c) => a + c.w, 0)))
  const inner = Math.max(...names.map((k) => sum(cols[k])), phone ? Math.max(380, TAP * Math.ceil(m.skills.length / 2)) : 400)

  // the finished picture, column by column
  let x = 0
  const homes = []
  for (const k of names) {
    const col = cols[k]
    const w = wide(k)
    const over = inner - sum(col)
    const share = col.map((item) => Math.max(0.15, ...item.map((c) => c.rows.reduce((a, r) => a + r.flex, 0) * (c.id === 'starter' && col.length > 1 ? 0.8 : 1))))
    const all = share.reduce((a, b) => a + b, 0)
    let y = 0
    col.forEach((item, i) => {
      const h = i === col.length - 1 ? inner - y : Math.round(Math.max(...item.map(need)) + (over * share[i]) / all)
      let cx = x
      for (const c of item) {
        c.x = cx
        c.y = y
        c.col = k
        c.row = i
        stretch(c, h, tall)
        cx += c.w
        homes.push(c)
      }
      y += h
    })
    x += w
  }
  let W = x
  let H = inner

  // the straight-edged border
  const count = rails(m.skills.length, W, H, phone)
  const t = S.rail
  const ox = count.left ? t : 0
  const oy = count.top ? t : 0
  for (const c of homes) {
    c.x += ox
    c.y += oy
  }
  const strips = []
  let k = 0
  for (const side of ['top', 'right', 'bottom', 'left']) {
    const n = count[side]
    if (!n) continue
    const own = m.skills.slice(k, k + n).map((s, i) => ({ ...s, wide: skillWide[k + i] || 100 }))
    k += n
    const flat = side === 'top' || side === 'bottom'
    const long = flat ? W + (count.left ? t : 0) + (count.right ? t : 0) : H
    // a border with very few skills on it gets some plain pieces, so none is absurdly long
    const most = flat ? 330 : 260
    const items = [...own]
    while (long / items.length > most) items.splice(Math.min(items.length, Math.round(rnd() * items.length)), 0, null)
    const weight = items.map((s) => (flat ? (s ? Math.max(126, Math.min(230, s.wide + 62)) : 130) : 1))
    const total = weight.reduce((a, b) => a + b, 0)
    let at = flat ? 0 : oy
    const sizes = weight.map((v, i) => {
      const from = at
      at = i === items.length - 1 ? (flat ? long : oy + H) : Math.round(at + (long * v) / total)
      return [from, at - from]
    })
    // strips short enough to read in one look
    const room = phone ? 720 : mode === 'tablet' ? 640 : 900
    const parts = Math.max(1, Math.round(long / room + 0.2))
    const per = Math.ceil(items.length / parts)
    for (let i = 0; i < items.length; i += per) {
      const own2 = sizes.slice(i, i + per)
      const from = own2[0][0]
      const len = own2.at(-1)[0] + own2.at(-1)[1] - from
      const box = {
        top: { x: from, y: 0, w: len, h: t },
        bottom: { x: from, y: oy + H, w: len, h: t },
        right: { x: ox + W, y: from, w: t, h: len },
        left: { x: 0, y: from, w: t, h: len },
      }[side]
      strips.push({
        ...box,
        side,
        items: items.slice(i, i + per).map((s, j) => ({
          skill: s,
          x: flat ? own2[j][0] - from : 0,
          y: flat ? 0 : own2[j][0] - from,
          w: flat ? own2[j][1] : t,
          h: flat ? t : own2[j][1],
        })),
      })
    }
  }
  W += (count.left ? t : 0) + (count.right ? t : 0)
  H += (count.top ? t : 0) + (count.bottom ? t : 0)

  // every cluster is made of parts; only the border has more than one
  const all = homes.map((c) => ({ ...c, parts: [{ x: c.x, y: c.y, w: c.w, h: c.h }] }))
  all.sort((a, b) => ORDER.indexOf(a.sec) - ORDER.indexOf(b.sec))
  if (strips.length) {
    const at = all.findIndex((c) => ORDER.indexOf(c.sec) > ORDER.indexOf('skills'))
    all.splice(at < 0 ? all.length : at, 0, { id: 'skills', sec: 'skills', title: 'Skills', tint: 'ink', parts: strips, rows: [], col: 'rail' })
  }

  // right-to-left: the whole picture is mirrored before it is cut
  if (m.rtl) {
    for (const c of all) {
      for (const p of c.parts) {
        p.x = W - p.x - p.w
        for (const it of p.items || []) it.x = p.w - it.x - it.w
      }
      for (const r of c.rows) r.blocks = r.blocks.map((b) => ({ ...b, x: c.w - b.x - b.w }))
    }
  }

  // cut
  const pieces = []
  all.forEach((c, ci) => {
    c.parts.forEach((p, pi) => {
      const list = p.items ? p.items.map((it) => ({ ...it, about: it.skill ? [{ type: 'skill', data: it.skill }] : [] })) : cells(c, S, phone).map((q) => (m.rtl ? { ...q, x: c.w - q.x - q.w } : q))
      list.forEach((q, i) => pieces.push({ id: `${c.id}-${pi}-${i}`, c: ci, p: pi, x: p.x + q.x, y: p.y + q.y, w: q.w, h: q.h, about: q.about, skill: q.skill }))
    })
  })
  const seams = cut(pieces, m.seed)
  const byId = new Map(pieces.map((q) => [q.id, q]))
  for (const q of pieces) {
    q.d = outline(q)
    q.local = outline(q, q.x - PAD, q.y - PAD)
  }
  all.forEach((c, ci) => {
    c.parts.forEach((p, pi) => {
      const own = pieces.filter((q) => q.c === ci && q.p === pi)
      const ids = new Set(own.map((q) => q.id))
      p.pieces = own.map((q) => q.id)
      p.d = outlineOf(own, p, p.x, p.y)
      p.seams = seams.filter((s) => ids.has(s.a) && ids.has(s.b)).map((s) => line(s, p.x, p.y)).join('')
    })
  })

  const scenes = scenesOf(all, m)
  const lay = phone ? layPhone(all, byId, m) : layTable(all, byId, m, mode, inner, cols)
  return { mode, phone, rtl: m.rtl, slips: slipsOf(all, byId, lay, phone), W, H, all, pieces, byId, scenes, big, ...lay }
}

export const ORDER = ['starter', 'about', 'experience', 'projects', 'skills', 'education', 'notes']

function scenesOf(all, m) {
  const out = []
  for (const c of all) {
    for (const r of c.rows) {
      if (!r.scene) continue
      r.pictureId = `jg-${r.id}`
      out.push({ id: r.pictureId, ...r.scene, w: c.w, h: r.h, top: r.words + r.drop, words: [r.drop, r.words], seed: c.seed, flip: m.rtl })
    }
    if (c.cord && c.rows.length > 1) {
      const from = c.rows[0].y + c.rows[0].h - 22
      c.cordId = `jg-${c.id}-cord`
      out.push({ id: c.cordId, kind: 'cord', x: c.cord, from, to: c.h - 6, w: c.w, h: c.h, top: 0, seed: c.seed, flip: m.rtl })
    }
  }
  return out
}

// Desktop and tablet: every cluster gets an island of its own, and its pieces lie strewn over it.
function layTable(all, byId, m, mode, inner, cols) {
  const rnd = dice(m.seed ^ 0x77)
  const gx = mode === 'tablet' ? 118 : 138
  const gy = 150
  const starter = all.find((c) => c.id === 'starter')
  const sp = starter.parts[0]
  const spots = new Map() // cluster id -> offsets of its parts from home
  const order = { left: -1, mid: 0, right: 1 }
  for (const c of all) {
    if (c.col === 'rail') continue
    // two small puzzles side by side are drawn apart, so their pieces do not mix
    const apart = c.pair ? (cols[c.col][c.row].findIndex((o) => o.id === c.id) ? 74 : 0) : c.sec === 'projects' ? 37 : 0
    const dx = (order[c.col] * gx + apart) * (m.rtl ? -1 : 1)
    const lift = c.col === 'mid' ? 0 : (cols[c.col].length - 1) / 2
    const dy = c.id === 'about' ? 0 : c.col === 'mid' ? (c.row - starter.row) * gy : (c.row - lift) * gy
    spots.set(c.id, [{ x: dx, y: dy }])
  }
  const rail = all.find((c) => c.col === 'rail')
  if (rail) {
    const top = Math.min(...all.filter((c) => c !== rail).map((c) => c.parts[0].y + spots.get(c.id)[0].y))
    const flat = rail.parts.filter((p) => p.side === 'top' || p.side === 'bottom')
    const up = rail.parts.filter((p) => !flat.includes(p))
    const mid = sp.x + sp.w / 2
    const gap = 58
    let y = top - 170
    const off = new Map()
    for (const p of [...flat].reverse()) {
      y -= p.h
      off.set(p, { x: mid - p.w / 2 - p.x, y: y - p.y })
      y -= gap
    }
    // the two sides of a full frame wait beside the rest of it
    let x = mid + Math.max(...flat.map((p) => p.w), 0) / 2 + 110
    for (const p of up) {
      off.set(p, { x: x - p.x, y: top - 170 - p.h - p.y })
      x += p.w + 60
    }
    spots.set(rail.id, rail.parts.map((p) => off.get(p)))
  }

  const loose = new Map()
  for (const c of all) {
    c.parts.forEach((p, pi) => {
      const s = spots.get(c.id)[pi]
      const own = p.pieces.map((id) => byId.get(id))
      // trade places among pieces of like size, so a piece is not simply lying next to its gap
      const swap = new Map(own.map((q) => [q, q]))
      for (const q of own) {
        const like = own.filter((r) => r !== q && Math.abs(r.w - q.w) < 46 && Math.abs(r.h - q.h) < 46)
        if (like.length && rnd() < 0.55) {
          const r = like[Math.floor(rnd() * like.length)]
          const a = swap.get(q)
          swap.set(q, swap.get(r))
          swap.set(r, a)
        }
      }
      const cx = p.x + p.w / 2
      const cy = p.y + p.h / 2
      const [sx, sy] = c.col === 'rail' ? [1.1, 1] : c.id === 'about' ? [1.14, 1.12] : [1.15, 1.15]
      const push = c.id === 'about' ? 58 : 0
      for (const q of own) {
        const at = swap.get(q)
        const tx = cx + (at.x + at.w / 2 - cx) * sx + rnd.between(-13, 13)
        const ty = cy + (at.y + at.h / 2 - cy) * sy + rnd.between(-12, 12) * (c.col === 'rail' ? 1.6 : 1) + push
        const long = Math.max(q.w, q.h)
        const most = Math.min(24, (Math.asin(Math.min(1, 58 / long)) * 180) / Math.PI)
        const rot = rnd.between(0.35, 1) * most * (rnd() < 0.5 ? -1 : 1)
        loose.set(q.id, { x: s.x + tx - (q.x + q.w / 2), y: s.y + ty - (q.y + q.h / 2), rot })
      }
    })
  }
  return { spots, loose, bounds: boundsOf(all, byId, spots, loose, 250) }
}

// Phone: every cluster is a tray with outlined gaps, and its loose pieces lie in a heap under it.
function layPhone(all, byId, m) {
  const rnd = dice(m.seed ^ 0x99)
  const spots = new Map()
  const loose = new Map()
  const heaps = new Map()
  const pitch = 900
  const from = { left: -pitch, mid: 0, right: pitch, rail: pitch * 2 }
  const below = { left: 0, mid: 0, right: 0, rail: 0 }
  const used = ['left', 'mid', 'right'].filter((k) => all.some((c) => c.col === k))
  if (!used.includes('right')) from.rail = pitch
  for (const c of [...all].sort((a, b) => a.row - b.row)) {
    const w = c.col === 'rail' ? c.parts.reduce((a, p) => a + p.w + 40, -40) : c.parts[0].w
    const h = Math.max(...c.parts.map((p) => p.h))
    const y = below[c.col]
    let x = from[c.col] * (m.rtl ? -1 : 1) + (342 - w) / 2
    spots.set(c.id, c.parts.map((p) => {
      const o = { x: x - p.x, y: y - p.y }
      x += p.w + 40
      return o
    }))
    const own = c.parts.flatMap((p) => p.pieces.map((id) => byId.get(id)))
    if (c.id === 'starter' || c.ready) {
      for (const q of own) loose.set(q.id, { x: spots.get(c.id)[q.p].x, y: spots.get(c.id)[q.p].y, rot: 0 })
      below[c.col] = y + h + (c.id === 'starter' && all.some((o) => o.id === 'about') ? 0 : 190)
      continue
    }
    // the heap: rows of shuffled pieces, a little on top of each other
    const heap = [...own]
    for (let i = heap.length - 1; i > 0; i--) {
      const j = Math.floor(rnd() * (i + 1))
      ;[heap[i], heap[j]] = [heap[j], heap[i]]
    }
    // Under the tray, or beside it when the tray is a tall one. Whatever lies above the starter
    // block keeps its heap underneath, so some loose pieces are in sight from the start.
    const above = c.col === 'mid' && c.row < all[0].row
    const beside = h > 560 && w < 400 && !above
    const room = beside ? 372 : 560
    const centre = from[c.col] * (m.rtl ? -1 : 1) + 171
    const mid = beside ? centre + (m.rtl ? -1 : 1) * (w / 2 + 40 + room / 2) : centre
    let top = beside ? y : y + h + (c.id === 'about' ? 150 : 44)
    let row = []
    const lay = () => {
      const sum = row.reduce((a, q) => a + q.w, 0)
      const gap = row.length > 1 ? Math.min(26, (room - sum) / (row.length - 1)) : 0
      const tallest = Math.max(...row.map((q) => q.h))
      let px = mid - (sum + gap * (row.length - 1)) / 2
      for (const q of row) {
        const most = Math.min(12, (Math.asin(Math.min(1, 26 / Math.max(q.w, q.h))) * 180) / Math.PI)
        loose.set(q.id, {
          x: px - q.x + rnd.between(-6, 6),
          y: top + (tallest - q.h) / 2 - q.y + rnd.between(-7, 7),
          rot: rnd.between(0.4, 1) * most * (rnd() < 0.5 ? -1 : 1),
        })
        px += q.w + gap
      }
      top += tallest + 20
      row = []
    }
    for (const q of heap) {
      if (row.reduce((a, r) => a + r.w, 0) + q.w > room + 30) lay()
      row.push(q)
    }
    if (row.length) lay()
    heaps.set(c.id, top)
    below[c.col] = Math.max(top, y + h) + (above ? 26 : 190)
  }
  return { spots, loose, heaps, bounds: boundsOf(all, byId, spots, loose, 170) }
}

function boundsOf(all, byId, spots, loose, room) {
  let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity]
  const see = (x, y, w, h) => {
    x0 = Math.min(x0, x)
    y0 = Math.min(y0, y)
    x1 = Math.max(x1, x + w)
    y1 = Math.max(y1, y + h)
  }
  for (const c of all) {
    c.parts.forEach((p, i) => {
      const s = spots.get(c.id)[i]
      see(p.x + s.x, p.y + s.y, p.w, p.h)
    })
  }
  for (const [id, l] of loose) {
    const q = byId.get(id)
    see(q.x + l.x, q.y + l.y, q.w, q.h)
  }
  return { x: x0 - room, y: y0 - room, w: x1 - x0 + 2 * room, h: y1 - y0 + 2 * room }
}


// Where the paper slip of each cluster lies: over its loose pieces, or under them when the starter
// block is in the way.
function slipsOf(all, byId, { spots, loose }, phone) {
  return new Map(
    all.map((c) => {
      const offs = spots.get(c.id)
      const own = c.parts.flatMap((p) => p.pieces.map((id) => ({ q: byId.get(id), l: loose.get(id) })))
      const below = c.id === 'about'
      const top = phone ? Math.min(...c.parts.map((p, i) => p.y + offs[i].y)) - 12 : Math.min(...own.map(({ q, l }) => q.y + l.y)) - 24
      const foot = phone ? c.parts[0].y + c.parts[0].h + offs[0].y + 128 : Math.max(...own.map(({ q, l }) => q.y + q.h + l.y)) + 84
      const x = Math.min(...c.parts.map((p, i) => p.x + offs[i].x))
      const right = Math.max(...c.parts.map((p, i) => p.x + p.w + offs[i].x))
      // on a phone, centred over the tray, unless the heap lies beside it
      const heap = [Math.min(...own.map(({ q, l }) => q.x + l.x)), Math.max(...own.map(({ q, l }) => q.x + q.w + l.x))]
      const mid = phone && heap[0] < right && heap[1] > x
      return [c.id, { x, right, mid, y: below ? foot : top }]
    }),
  )
}

// The wooden plane: at least two and a half screens by two, and never short of the window.
export function tableFor(plan, vw, vh) {
  const b = plan.bounds
  let w = Math.max(b.w, plan.phone ? 0 : vw * 2.2)
  let h = Math.max(b.h, plan.phone ? 0 : vh * 1.9)
  if (w / h < vw / vh) w = (h * vw) / vh
  else h = (w * vh) / vw
  return { x: b.x + (b.w - w) / 2, y: b.y + (b.h - h) / 2, w, h }
}

// The clusters of one section that lie together: what the lid shows as one region and jumps to.
export function sectionOf(plan, sec) {
  const list = plan.all.filter((c) => c.sec === sec)
  return list.filter((c) => c.col === list[0].col)
}
