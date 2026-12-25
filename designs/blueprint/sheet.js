// Lays the drawings out on one sheet. Three sheets are known: a landscape one for a desktop, an upright one for a
// tablet, and a long narrow one for a phone, where the building's corridor runs down the page.
// Every piece of lettering is measured by the browser first, then the sheet is tried at several widths and
// the arrangement that wastes least and suits the screen's proportions is kept.
import { ABOVE, BELOW, CORRIDOR, furnish, planLines, planShape, sectionLines, treePlan } from './building'
import { motif } from './motifs'
import { pen } from './pen'

export const FORMATS = {
  wide: { M: 158, widths: [2300, 2600, 2900, 3200, 3500, 3800, 4100, 4400, 4800, 5200, 5700, 6200], note: 25, room: 28, detail: 24, gap: 96, sentence: 0.0172, title: 60, read: 15 },
  upright: { M: 132, widths: [2000, 2200, 2400, 2600, 2800, 3000, 3300, 3600, 4000], note: 27, room: 28, detail: 26, gap: 84, sentence: 0.0222, title: 60, read: 15 },
  strip: { M: 92, widths: [1420], note: 27, room: 28, detail: 27, gap: 60, sentence: 0.042, title: 60, read: 16 },
}
const MARK = 84 // a detail marker's circle

export function layoutSheet(m, format, measure, aspect) {
  const F = FORMATS[format]
  let best = null
  for (const W of F.widths)
    for (const v of format === 'wide' ? [0.17, 0.2, 0.235, 0.27] : [0]) {
      const plan = compose(m, format, W, v, measure, aspect)
      if (!best || plan.cost < best.cost) best = plan
    }
  // a short sheet gets a larger building rather than an empty table under it
  const short = best.W * aspect * 0.985 - best.H
  if (short > 40 && m.rooms.length) best = compose(m, format, best.W, best.v, measure, aspect, Math.min(short, m.rooms.length > 2 ? 900 : 640))
  return best.finish()
}

function compose(m, format, W, leftShare, measure, aspect, extra = 0) {
  const F = FORMATS[format]
  const { M, gap } = F
  const strip = format === 'strip'
  const cw = W - 2 * M
  const blocks = {}
  const decor = []
  const drawings = []
  const frames = {} // what the camera can be sent to: { x, y, w, h, f }
  const rules = pen()
  const put = (id, x, y, w, f, extra) => (blocks[id] = { x, y, w, f, h: measure(id, w, f), ...extra })
  const heading = (id, x, y, w) => {
    const h = measure(id, w, F.title)
    put(id, x, y, w, F.title)
    rules.line('line', x, y + h + 10, x + w, y + h + 10).line('thin', x, y + h + 18, x + w, y + h + 18)
    return h + 48
  }
  const headH = (id, w) => measure(id, w, F.title) + 48
  const jobs = [] // everything is placed only when this arrangement has won
  let worst = 99 // the smallest lettering used in a room

  // ---- the name, and the sentence under it
  // with nothing else to draw, the name is the drawing
  const bare = !m.rooms.length && !m.notes.length && !m.details.length && !m.footings.length && !m.schedule.length
  const nameF = W * (strip ? 0.15 : format === 'wide' ? 0.088 : 0.112) * (bare ? 2 : 1)
  let nf = nameF
  let squeeze = Math.min(1, cw / measure.line('name', nf))
  let two = false
  if (squeeze < 0.7) {
    two = true
    squeeze = 0.7
    while (nf > nameF * 0.3 && (measure('name', cw / squeeze, nf) > nf * 2.2 || measure.word('name', nf) > cw / squeeze)) nf *= 0.94
  }
  const nameH = two ? measure('name', cw / squeeze, nf) : nf * 0.98
  let y = M + (strip ? 34 : 20)
  const nameY = y
  jobs.push(() => put('name', M, nameY, cw / squeeze, nf, { squeeze, one: !two }))
  y += nameH + (strip ? 14 : 6)
  if (m.sentence) {
    const f = Math.max(W * F.sentence, 46)
    const w = strip ? cw : Math.min(cw, f * 62)
    const at = y
    jobs.push(() => put('sentence', M, at, w, f))
    y += measure('sentence', w, f)
  }
  const headY = y + (strip ? 34 : 30)
  jobs.push(() => {
    rules.line('line', M, headY, W - M, headY)
    frames.head = { x: M, y: M, w: cw, h: headY - M, f: 60 }
  })
  y = headY + (strip ? 54 : 58)

  // ---- pieces, each with a height and a way to place it
  const notesPiece = (w, cols = 1) => {
    if (!m.notes.length) return null
    const g = 56
    const nw = (w - (cols - 1) * g) / cols
    const hs = m.notes.map((_, i) => measure(`note-${i}`, nw, F.note) + F.note * 0.95)
    const goal = hs.reduce((a, b) => a + b, 0) / cols
    const at = []
    let [c, cy, tall] = [0, 0, 0]
    hs.forEach((h) => {
      if (c < cols - 1 && cy > 0 && cy + h / 2 > goal) [c, cy] = [c + 1, 0]
      at.push([c * (nw + g), cy])
      cy += h
      tall = Math.max(tall, cy)
    })
    const top = headH('t-notes', w)
    return {
      h: top + tall,
      place(x, y) {
        heading('t-notes', x, y, w)
        at.forEach(([a, b], i) => put(`note-${i}`, x + a, y + top + b, nw, F.note))
        frames.notes = { x, y, w, h: top + tall, f: F.note }
        drawings.push({ id: 'notes', blocks: m.notes.map((_, i) => `note-${i}`) })
      },
    }
  }

  const schedulePiece = (w) => {
    if (!m.schedule.length) return null
    const top = headH('t-schedule', w)
    const h = measure('schedule', w, F.note * 0.94)
    return {
      h: top + h,
      place(x, y) {
        heading('t-schedule', x, y, w)
        put('schedule', x, y + top, w, F.note * 0.94)
        frames.schedule = { x, y, w, h: top + h, f: F.note * 0.94 }
        drawings.push({ id: 'schedule', blocks: ['schedule'] })
      },
    }
  }

  // the building's length, and what stands before and after it
  const hasYard = m.details.some((d) => d.room === 'yard') || m.trees.length > 0
  const COURT = hasYard ? (strip ? 360 : 400) : 120
  const EXT = m.next ? (strip ? 400 : 430) : 60

  // Fits a job's lettering into its room: as large as it goes, and never under 9 units. Its markers stand
  // beside the lettering in a room long enough for both, and along the foot of any other.
  const fitRoom = (i, w, h) => {
    const marks = m.details.filter((d) => d.room === i).length
    const pad = Math.min(30, w * 0.08)
    const wide = w - 2 * pad
    const perRow = Math.max(1, Math.floor((w - pad) / (MARK + 10)))
    const rows = Math.ceil(marks / perRow)
    let best = null
    const attempt = (beside) => {
      const room = beside ? wide - marks * (MARK + 10) - 40 : wide
      const free = h - 2 * pad - (beside ? 0 : rows * (MARK + 12))
      let f = F.room
      const at = (ems) => {
        const tw = Math.min(room, f * ems)
        // a word broken in two counts as lettering that does not fit
        const broken = f > 13 && measure.word(`room-${i}`, f) > tw + 1
        return { f, tw, th: broken ? Math.max(free * 1.1, measure(`room-${i}`, tw, f)) : measure(`room-${i}`, tw, f), pad, rows, perRow, beside }
      }
      // short lines first, longer ones when the room is shallow
      const lay = () => {
        let q
        for (const ems of strip ? [21, 30] : [25, 34, 48]) {
          q = at(ems)
          if (q.th <= free || q.tw >= room) break
        }
        return q
      }
      let q = lay()
      while (q.th > free && f > 9) {
        f = Math.floor(Math.max(9, Math.min(f - 1, f * Math.max(0.8, Math.sqrt(Math.max(free, 1) / q.th)))) * 2) / 2
        q = lay()
      }
      if (!best || q.f > best.f) best = q
    }
    attempt(false)
    if (marks && best.f < F.room && wide > marks * (MARK + 10) + 340) attempt(true)
    return best
  }

  const planPiece = (w, wantD) => {
    if (!m.rooms.length) return null
    const lines = m.career ? 178 : 40
    const side = m.rooms.some((r) => r.when) ? 118 : 30
    const top = headH('t-plan', w)
    let L
    let D
    let shape
    let fits
    const rectOf = (r) => (strip ? { x: r.v + (r.wing ? 0 : 18), y: r.u + 6, w: r.d - 20, h: r.w - 12 } : { x: r.u + 6, y: r.v + (r.wing ? 0 : 18), w: r.w - 12, h: r.d - 20 })
    const tryRooms = () => {
      shape = planShape(m, L, D)
      fits = shape.rooms.map((r, i) => {
        const q = rectOf(r)
        return fitRoom(i, q.w, q.h)
      })
      return Math.min(...fits.map((q) => q.f))
    }
    if (strip) {
      D = w - lines - (m.rooms.length === 1 ? 30 : side)
      L = Math.max(820, m.rooms.length * 160)
      for (let k = 0; tryRooms() < 22 && k < 10; k++) L += 180
      if (extra) {
        L += extra
        tryRooms()
      }
    } else {
      L = w - COURT - EXT
      D = wantD
      tryRooms()
    }
    const least = Math.min(...fits.map((q) => q.f))
    const sideB = shape.wings[1].length ? side : 30
    const h = strip ? top + COURT + L + EXT + 20 : top + lines + D + sideB
    return {
      h,
      least,
      fixed: top + lines + sideB,
      L,
      shape,
      place(x, y) {
        heading('t-plan', x, y, w)
        // the building's corner nearest the entrance
        const ox = strip ? x + lines : x + COURT
        const oy = strip ? y + top + COURT : y + top + lines
        const at = (u, v) => (strip ? [ox + v, oy + u] : [ox + u, oy + v])
        const box = (u, v, du, dv) => (strip ? { x: ox + v, y: oy + u, w: dv, h: du } : { x: ox + u, y: oy + v, w: du, h: dv })
        const mine = ['t-plan']

        // the yard: an outbuilding on one side of the path, trees on the other
        const yardDetail = m.details.findIndex((d) => d.room === 'yard')
        const depthA = shape.axis - 60
        const yard = yardDetail >= 0 ? { u: -COURT + 40, v: strip ? 20 : Math.max(20, depthA - 330), w: strip ? 230 : 290, d: strip ? Math.min(depthA - 20, 400) : 230 } : null
        const lineSet = planLines(m, shape, { court: COURT, ext: m.next ? EXT : 0, yard })
        const loose = pen()

        shape.rooms.forEach((r, i) => {
          const q = rectOf(r)
          const t = fits[i]
          const [rx, ry] = [ox + q.x, oy + q.y]
          put(`room-${i}`, rx + t.pad, ry + t.pad, t.tw, t.f, { hit: { x: rx, y: ry, w: q.w, h: q.h } })
          mine.push(`room-${i}`)
          frames[`room-${i}`] = { x: rx - 24, y: ry - 24, w: q.w + 48, h: q.h + 48, f: t.f, text: { x: rx + t.pad, y: ry + t.pad, w: t.tw } }
          // markers along the foot of the room
          const marks = m.details.map((d, n) => (d.room === i ? n : -1)).filter((n) => n >= 0)
          marks.forEach((n, k) => {
            const row = Math.floor(k / t.perRow)
            if (t.beside) put(`mk-${n}`, rx + t.pad + t.tw + 30 + k * (MARK + 10), ry + t.pad, MARK, 26)
            else put(`mk-${n}`, rx + t.pad + (k % t.perRow) * (MARK + 10), ry + q.h - t.pad - (t.rows - row) * (MARK + 12) + 12, MARK, 26)
            mine.push(`mk-${n}`)
          })
          // furniture where there is no lettering
          const used = t.pad + t.tw + (t.beside ? marks.length * (MARK + 10) + 20 : 0)
          const right = { x: rx + used + 30, y: ry + 20, w: q.w - used - 46, h: q.h - 40 }
          const under = { x: rx + 20 + (marks.length && !t.beside ? Math.min(marks.length, t.perRow) * (MARK + 10) + t.pad : 0), y: ry + t.pad + t.th + 24, h: q.h - t.pad - t.th - 40 }
          under.w = rx + q.w - 20 - under.x
          furnish(loose, right.w * right.h > under.w * under.h && right.w > 0 ? right : under, i)
        })
        if (m.older.length) {
          const b = box(18, 18, shape.from - 30, shape.depth[0] - 26)
          let f = F.room
          while (f > 9 && measure('older', b.w - 60, f) > b.h - 50) f -= 1
          put('older', b.x + (strip ? 20 : 34), b.y + (strip ? 36 : 16), b.w - 60, f)
          frames.older = { ...b, f }
          mine.push('older')
        }
        // projects that no job names and no date places wait in the corridor
        const lost = m.details.map((d, n) => (d.room === -1 ? n : -1)).filter((n) => n >= 0)
        lost.forEach((n, k) => {
          const run = L - shape.from - 200
          const [cx, cy] = at(shape.from + 110 + (lost.length > 1 ? (k * run) / (lost.length - 1) : run / 2), shape.axis)
          put(`mk-${n}`, cx - MARK / 2, cy - MARK / 2, MARK, 26, { solid: true })
          mine.push(`mk-${n}`)
        })
        if (yard) {
          const b = box(yard.u, yard.v, yard.w, yard.d)
          put(`mk-${yardDetail}`, b.x + b.w / 2 - MARK / 2, b.y + b.h - MARK - 26, MARK, 26)
          decor.push({ id: 'yard', x: b.x + 14, y: b.y + 24, w: b.w - 28, f: 21, c: 'tag', text: 'Outbuilding', l: 1, d: 'plan' })
          mine.push(`mk-${yardDetail}`)
        }
        if (m.trees.length) {
          // on the far side of the path, or on both when there is no outbuilding
          const from = shape.axis + 70
          const room = strip ? { x: ox + from, y: oy - COURT + 20, w: D - from + 40, h: COURT - 60 } : { x: ox - COURT, y: oy + from, w: COURT - 40, h: Math.max(D - from + 30, 260) }
          const n = m.trees.length
          const cols = strip ? Math.min(n, Math.max(1, Math.floor(room.w / 170))) : n > 3 ? 2 : 1
          const rows = Math.ceil(n / cols)
          const [tw, th] = [room.w / cols, Math.min(room.h / rows, 230)]
          m.trees.forEach((_, i) => {
            const [cx, cy] = [room.x + (i % cols) * tw, room.y + Math.floor(i / cols) * th]
            const beside = !strip && cols === 1
            const f = cols === 2 || strip ? 21 : 25
            const lw = beside ? tw - 136 : tw - 14
            const lh = measure(`tree-${i}`, lw, f)
            const rr = beside ? Math.min(52, th / 2 - 10) : Math.max(20, Math.min(50, (th - lh - 26) / 2, tw / 2 - 12))
            treePlan(loose, cx + (beside ? 60 : rr + 10), cy + (beside ? th / 2 : rr + 8), rr, i)
            put(`tree-${i}`, beside ? cx + 130 : cx + 6, beside ? cy + th / 2 - lh / 2 : cy + rr * 2 + 20, lw, f)
            mine.push(`tree-${i}`)
          })
        }
        if (m.next) {
          const b = box(L + 26, 40, EXT - 90, D - 80)
          const nw = Math.min(b.w - 20, F.room * 21)
          let f = F.room
          while (f > 12 && measure('next', nw, f) > b.h - 40) f -= 1
          put('next', b.x + 14, b.y + (strip ? 24 : 20), nw, f)
          frames.next = { x: b.x - 10, y: b.y - 10, w: b.w + 20, h: b.h + 20, f, text: { x: b.x + 14, y: b.y + 20, w: nw } }
          mine.push('next')
        }

        // years on the dimension lines, letters at the ends of the section line
        lineSet.dims.forEach((d, k) => {
          const f = d.all ? 27 : d.w < 170 ? 20 : 24
          const [cx, cy] = at(d.u + d.w / 2, d.v - (strip && d.dir > 0 ? -1 : 1) * f * 0.78)
          decor.push({ id: `dim-${k}`, x: cx - d.w / 2, y: cy - f * 0.7, w: d.w, f, c: 'dim', text: d.text, l: 1, d: 'plan', turn: strip ? (d.dir > 0 ? 90 : -90) : 0 })
        })
        if (m.footings.length)
          [-COURT + 6, L + (m.next ? EXT : 60) + 24].forEach((u, k) => {
            const [cx, cy] = at(u, shape.axis)
            decor.push({ id: `cut-${k}`, x: cx - 26, y: cy - 26, w: 52, f: 32, c: 'cut', text: 'A', l: 0 })
          })
        // said only when the drawing keeps the promise to the letter
        if (shape.exact && !strip) decor.push({ id: 'key', x: ox, y: oy + D + 112, w: 700, f: 21, c: 'key', text: 'Floor area = time spent', l: 1, d: 'plan' })
        const swap = strip ? `matrix(0 1 1 0 ${ox} ${oy})` : `translate(${ox} ${oy})`
        drawings.push({ id: 'plan', opening: true, parts: [{ t: swap, first: lineSet.first, later: lineSet.later }, { first: loose.layers }], blocks: mine })
        frames.plan = { x: x - 10, y: y - 10, w: w + 20, h: h + 20, f: 0, text: strip ? { x, y: y - 10, w: 700, h: 900 } : { x: ox - 30, y: oy - lines - 20, w: L + 60, h: D + lines + sideB + 20 } }
      },
    }
  }

  const sectionPiece = (w, like) => {
    const n = m.footings.length
    if (!n) return null
    const court = like && !strip ? COURT : strip ? 130 : Math.min(300, w * 0.12)
    const ext = like && !strip ? EXT : m.next ? 150 : 60
    const L = w - court - ext
    const top = headH('t-section', w)
    // the wing beyond the cut, at the plan's own spacing
    const s = like?.shape
    const k = s ? L / s.L : 1
    const bays = s ? s.wings[0].map((i) => [s.rooms[i].u * k, (s.rooms[i].u + s.rooms[i].w) * k]) : [0, 1, 2].map((i) => [(i * L) / 3, ((i + 1) * L) / 3])
    if (s?.from) bays.unshift([0, s.from * k])
    const each = Math.min((w - 40) / n, 760)
    const fw = Math.min(each - 40, F.note * 20)
    const hs = m.footings.map((_, i) => measure(`foot-${i}`, fw, F.note))
    const tall = Math.max(...hs)
    const h = top + ABOVE + BELOW + 16 + tall + 14
    return {
      h,
      place(x, y) {
        heading('t-section', x, y, w)
        const [ox, oy] = [x + court, y + top + ABOVE]
        const centres = m.footings.map((_, i) => L / 2 + (i - (n - 1) / 2) * Math.min(each, (L - 60) / Math.max(1, n)))
        const lines = sectionLines(bays, L, { court, ext, footings: centres, trees: Math.min(Math.floor(court / 105), m.trees.length || (like ? 0 : 1)), single: !s })
        const spread = Math.min(each, (w - 20) / n)
        const mine = []
        const lead = pen()
        centres.forEach((c, i) => {
          const mid = n > 1 && spread * n > L ? x + spread * (i + 0.5) : ox + c
          put(`foot-${i}`, mid - fw / 2, oy + BELOW + 16, fw, F.note)
          mine.push(`foot-${i}`)
          if (Math.abs(mid - ox - c) > 8) lead.line('dim', ox + c, oy + BELOW, mid, oy + BELOW + 12)
        })
        if (s)
          s.wings[0].forEach((i, b) => {
            const [a, z] = bays[b + (s.from ? 1 : 0)]
            decor.push({ id: `bay-${i}`, x: ox + a + 16, y: oy - 226, w: 48, f: 24, c: 'tag', text: String(m.rooms[i].no), l: 1, d: 'section', round: true })
          })
        drawings.push({ id: 'section', parts: [{ t: `translate(${ox} ${oy})`, first: lines.first, later: lines.later }, { later: lead.layers }], blocks: mine })
        frames.section = { x: x - 10, y: y - 10, w: w + 20, h: h + 20, f: F.note, text: { ...blocks['foot-0'], y: oy - 130 } }
      },
    }
  }

  const detailPiece = (i, w) => {
    const d = m.details[i]
    const f = F.detail
    const beside = w >= 640 && !strip
    const B = strip ? 88 : 96
    const S = strip ? Math.min(250, w * 0.43) : Math.min(380, w * 0.44)
    const tx = strip ? S + 26 : B + 24
    const tw = w - tx
    // a long word in a name makes the whole name smaller instead of breaking
    const tf = f * Math.max(0.55, Math.min(1, tw / measure.word(`d-${i}-t`, f)))
    const titleH = measure(`d-${i}-t`, tw, tf)
    const count = blocksOf(d)
    const drops = Math.min(count, 6)
    const nx = beside ? S + 74 : drops * 17 + 16
    const nw = w - nx
    const hs = Array.from({ length: count }, (_, k) => measure(`d-${i}-n-${k}`, nw, f) + f * 0.75)
    const notesH = hs.reduce((a, b) => a + b, 0)
    const head = strip ? Math.max(S, B + 14 + titleH) + 26 : Math.max(B, titleH) + 34
    const h = beside ? head + Math.max(S + 8, notesH) : strip ? head + notesH : head + S + 24 + notesH
    return {
      h,
      place(x, y) {
        const { layers, flip, anchors } = motif(i)
        const cy = strip ? y : y + head
        const z = S / 400
        put(`d-${i}-b`, strip ? x + tx : x, y, B, strip ? 27 : 30)
        put(`d-${i}-t`, x + tx, strip ? y + B + 14 : y + Math.max(0, (B - titleH) / 2), tw, tf)
        const line = pen()
        if (!strip) rules.line('line', x + B, y + head - 22, x + w, y + head - 22)
        const ring = pen()
        ring.circle('wall', x + S / 2, cy + S / 2, S / 2)
        let ny = beside ? cy + Math.max(0, Math.min(24, (S - notesH) / 2)) : strip ? y + head : cy + S + 24
        const tops = hs.map((q) => [ny + f * 0.72, (ny += q)][0])
        // each note's leader starts at a point of the drawing; points and notes are paired so that leaders seldom cross
        const pts = anchors.slice(0, 6).map(([a, b]) => [x + a * z, cy + b * z])
        const used = pts.sort((a, b) => (beside ? a[1] - b[1] : b[0] - a[0])).filter((_, k, all) => (drops === all.length ? true : Math.floor((k * drops) / all.length) !== Math.floor(((k - 1) * drops) / all.length)))
        for (let k = 0; k < drops; k++) {
          const [ax, ay] = used[k]
          line.circle('line', ax, ay, 4.5)
          if (beside) line.poly('dim', [[ax, ay], [x + S + 34, tops[k]], [x + S + 62, tops[k]]])
          else {
            const dx = x + 6 + (drops - 1 - k) * 17
            const bend = cy + S + 6
            line.poly('dim', [[ax, ay], [dx, bend], [dx, tops[k]], [x + nx - 10, tops[k]]])
          }
        }
        let at = beside ? cy + Math.max(0, Math.min(24, (S - notesH) / 2)) : strip ? y + head : cy + S + 24
        const mine = []
        hs.forEach((q, k) => {
          put(`d-${i}-n-${k}`, x + nx, at, nw, f)
          mine.push(`d-${i}-n-${k}`)
          at += q
        })
        drawings.push({
          id: `detail-${i}`,
          parts: [
            { t: `translate(${x + (flip ? S : 0)} ${cy}) scale(${flip ? -z : z} ${z})`, clip: true, first: layers },
            { first: ring.layers, later: line.layers },
          ],
          blocks: mine,
        })
        frames[`detail-${i}`] = { x: x - 14, y: y - 14, w: w + 28, h: h + 28, f }
      },
    }
  }

  const titleBlock = (w) => {
    const f = strip ? 27 : 26
    const h = measure('tb', w, f)
    return {
      w,
      h,
      place(x, y) {
        put('tb', x, y, w, f)
        frames.queries = { x: x - 14, y: y - 14, w: w + 28, h: h + 28, f }
      },
    }
  }

  // the key fills a corner that would else stay empty, beside the title block
  const placeKey = (x, bottomY, w) => {
    if (!m.key.length) return
    const f = strip ? 27 : 25
    const kw = Math.min(w, 760)
    const h = headH('t-key', kw) + measure('key', kw, f)
    jobs.push(() => {
      const top = heading('t-key', x, bottomY - h, kw)
      put('key', x, bottomY - h + top, kw, f)
      frames.key = { x: x - 10, y: bottomY - h - 10, w: kw + 20, h: h + 20, f }
    })
  }

  const stack = (x, y, pieces, g = gap) => {
    let at = y
    pieces.filter(Boolean).forEach((p) => {
      const here = at
      jobs.push(() => p.place(x, here))
      at += p.h + g
    })
    return at - g
  }
  const tall = (pieces, g = gap) => pieces.filter(Boolean).reduce((a, p) => a + p.h + g, -g)

  // ---- the upper part of the sheet
  let bottom = y - gap
  let tb = null
  const n = m.details.length
  if (format === 'wide') {
    const hasLeft = m.notes.length || m.schedule.length
    // with no details there is no bottom row, so the title block stands in the corner beside or below the plan
    const lw = hasLeft ? Math.max(600, Math.min(cw * leftShare, 1080)) : 0
    const left = lw ? [notesPiece(lw), schedulePiece(lw)] : []
    const colGap = gap + 20
    let rw = cw - (lw ? lw + colGap : 0)
    if (!n) {
      const tw = Math.min(900, Math.max(620, cw * 0.28))
      tb = titleBlock(tw)
      if (!lw) rw -= tw + colGap
    }
    const probe = planPiece(rw, 800)
    const sect = sectionPiece(rw, probe)
    const need = tall(left)
    // as deep as the left column asks for, and deeper while the rooms' lettering is cramped
    let D = probe ? Math.min(1120, Math.max(640, need - probe.fixed - (sect ? sect.h + gap : 0) - (!n && lw ? tb.h + gap : 0))) : 0
    let plan = probe && planPiece(rw, D)
    while (plan && plan.least < 20 && D < 1160) plan = planPiece(rw, (D += 80))
    if (plan && extra) plan = planPiece(rw, D + extra)
    worst = plan ? plan.least : worst
    const right = [plan, sectionPiece(rw, plan)]
    let b = stack(M + (lw ? lw + colGap : 0), y, right)
    // the schedule lines up with the section where the notes leave room for it
    const [notesP, schedP] = left
    let a = y
    if (notesP && schedP && right[0] && right[1]) {
      const level = y + right[0].h + gap
      const at = Math.max(y + notesP.h + gap, level + schedP.h <= Math.max(b, y + need) ? level : 0)
      stack(M, y, [notesP])
      a = stack(M, at, [schedP])
    } else if (lw) a = stack(M, y, left)
    if (!n) {
      const x = W - M - tb.w
      if (lw) {
        const top = Math.max(b + (right.some(Boolean) ? gap : 0), a - tb.h)
        jobs.push(() => tb.place(x, top))
        b = top + tb.h
      } else {
        const top = Math.max(y, b - tb.h)
        jobs.push(() => tb.place(x, top))
        b = Math.max(b, top + tb.h)
      }
    }
    bottom = Math.max(a, b, y - gap)
  } else {
    let D = 760
    let plan = planPiece(cw, D)
    while (!strip && plan && plan.least < 20 && D < 1300) plan = planPiece(cw, (D += 80))
    if (!strip && plan && extra) plan = planPiece(cw, D + extra)
    if (plan) worst = plan.least
    const half = (cw - gap) / 2
    bottom = stack(M, y, [plan, sectionPiece(cw, plan)])
    if (!plan && !m.footings.length) bottom = y - gap
    const top = bottom + gap
    if (m.notes.length && m.schedule.length) {
      const [p, q] = [notesPiece(half), schedulePiece(half)]
      bottom = Math.max(stack(M, top, [p]), stack(M + half + gap, top, [q]))
    } else if (m.notes.length || m.schedule.length) bottom = stack(M, top, [m.notes.length ? notesPiece(cw, 2) : schedulePiece(cw)])
  }

  // ---- the details, row by row, with the title block in the last corner
  if (n || format !== 'wide') {
    const g = strip ? 46 : 78
    let pick = null
    for (let cols = strip ? 2 : 1; cols <= (strip ? 2 : 7); cols++) {
      const w = (cw - (cols - 1) * g) / cols
      if (!strip && cols > 1 && w < (format === 'wide' ? 660 : 680)) break
      if (!strip && w > 1150) continue
      const cells = m.details.map((_, i) => detailPiece(i, w))
      const rows = []
      for (let i = 0; i < n; i += cols) rows.push(cells.slice(i, i + cols))
      const last = rows.at(-1)
      const block = titleBlock(Math.min(w, 1000))
      let h = 0
      const share = last && last.length < cols
      rows.forEach((r, k) => (h += Math.max(...r.map((c) => c.h), share && k === rows.length - 1 ? block.h : 0) + gap))
      if (!share) h += block.h + gap
      if (!pick || h < pick.h) pick = { h, w, cols, rows, block, share, g }
    }
    let at = bottom + gap
    pick.rows.forEach((r, k) => {
      const lastRow = k === pick.rows.length - 1
      const h = Math.max(...r.map((c) => c.h), lastRow && pick.share ? pick.block.h : 0)
      const here = at
      r.forEach((c, i) => jobs.push(() => c.place(M + i * (pick.w + pick.g), here)))
      if (lastRow && pick.share) {
        jobs.push(() => pick.block.place(W - M - pick.block.w, here + h - pick.block.h))
        // a free cell between the last detail and the title block
        if (r.length + 1 < pick.cols) placeKey(M + (pick.cols - 2) * (pick.w + pick.g), here + h, pick.w)
      }
      at += h + gap
    })
    if (!pick.share) {
      const here = at
      const { block } = pick
      const free = Math.min(cw - block.w - pick.g, 760)
      const keyH = m.key.length && free > 500 ? headH('t-key', free) + measure('key', free, strip ? 27 : 25) : 0
      const h = Math.max(block.h, keyH)
      jobs.push(() => block.place(W - M - block.w, here + h - block.h))
      if (keyH) placeKey(M, here + keyH, free)
      at += h + gap
    }
    bottom = at - gap
  }

  const H = Math.round(bottom + M + 14)
  const wanted = format === 'wide' ? Math.min(0.85, Math.max(0.58, aspect)) : Math.min(1.5, Math.max(1.05, aspect))
  const off = strip ? 0 : Math.log(H / W / wanted)
  // the sheet is judged by how small it has to be shown, then by the table left bare around it,
  // then by lettering that had to be shrunk to fit its room
  const across = strip ? W : Math.max(W, H / wanted)
  const cost = across * across * (1 + Math.abs(off) * 0.4) * (1 + Math.max(0, 17 - worst) * 0.05)

  return {
    cost,
    W,
    H,
    v: leftShare,
    finish() {
      jobs.forEach((job) => job())
      return finish({ m, format, W, H, F, blocks, decor, drawings, frames, rules })
    },
  }
}

// how many notes a detail has: what was made, what came of it, its key words, its link
export const blocksOf = (d) => d.notes.length + (d.keywords.length ? 1 : 0) + (d.url ? 1 : 0)

// The border with its zone letters, the zones the markers refer to, and, for right-to-left scripts, the mirror.
function finish({ m, format, W, H, F, blocks, decor, drawings, frames, rules }) {
  const outer = format === 'strip' ? 26 : 44
  const inner = outer + 44
  const cols = Math.max(2, Math.round((W - 2 * inner) / 480))
  const rows = Math.min(26, Math.max(2, Math.round((H - 2 * inner) / 480)))
  const [cw, rh] = [(W - 2 * inner) / cols, (H - 2 * inner) / rows]
  const ticks = pen()
  for (let i = 0; i < cols; i++) {
    const x = inner + i * cw
    if (i) for (const [a, b] of [[outer, inner], [H - inner, H - outer]]) ticks.line('line', x, a, x, b)
    for (const y of [outer, H - inner]) decor.push({ id: `zc-${i}-${y}`, x: x + cw / 2 - 30, y: y + 5, w: 60, f: 26, c: 'zone', text: String(m.rtl ? cols - i : i + 1), l: 0 })
  }
  for (let i = 0; i < rows; i++) {
    const y = inner + i * rh
    if (i) for (const [a, b] of [[outer, inner], [W - inner, W - outer]]) ticks.line('line', a, y, b, y)
    for (const x of [outer, W - inner]) decor.push({ id: `zr-${i}-${x}`, x: x - 8, y: y + rh / 2 - 17, w: 60, f: 26, c: 'zone', text: String.fromCharCode(65 + i), l: 0 })
  }
  const zoneAt = (b) => {
    const c = Math.min(cols - 1, Math.max(0, Math.floor((b.x + b.w / 2 - inner) / cw)))
    const r = Math.min(rows - 1, Math.max(0, Math.floor((b.y + b.h / 2 - inner) / rh)))
    return `${String.fromCharCode(65 + r)}${c + 1}`
  }
  const zones = {}
  m.details.forEach((_, i) => {
    zones[`detail-${i}`] = zoneAt(frames[`detail-${i}`])
    if (blocks[`mk-${i}`]) zones[`mk-${i}`] = zoneAt({ ...blocks[`mk-${i}`], h: 80 })
  })
  if (m.rtl) {
    const turn = (b) => (b.x = W - b.x - b.w)
    Object.values(blocks).forEach((b) => {
      turn(b)
      if (b.hit) turn(b.hit)
    })
    decor.forEach(turn)
    Object.values(frames).forEach((f) => {
      turn(f)
      if (f.text) turn(f.text)
    })
  }
  return { format, W, H, F, blocks, decor, drawings, frames, zones, rules: rules.layers, ticks: ticks.layers, outer, inner, rtl: m.rtl }
}
