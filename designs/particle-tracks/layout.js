// Where everything lies on the print, for one size of window. All x run along the beam, from its source;
// a right-to-left print is mirrored later, when it is drawn.
import { brief, dice } from './model'
import { line, track } from './tracks'

// phone: one event fills the screen and cards are a sheet. tablet: the card hangs under its event.
// desktop: the card stands before its event.
export const modeOf = (w, h) => (w < 640 ? 'phone' : w < 1024 && h >= 860 ? 'tablet' : 'desktop')

const MODES = {
  phone: { source: 0, before: 124, label: 104, card: 0, end: 210 },
  tablet: { source: 306, before: 130, label: 120, card: 470, end: 260 },
  desktop: { source: 336, before: 326, label: 128, card: 292, end: 280 },
}

export function layout(m, W, H, mode, scannerH) {
  const g = MODES[mode]
  const rand = dice(m.seed)
  const reach = mode === 'phone' ? Math.min(152, H * 0.23) : mode === 'tablet' ? 262 : Math.min(300, Math.max(190, H * 0.4))
  let beam = H * (mode === 'phone' ? 0.5 : mode === 'tablet' ? 0.355 : 0.47)
  // on a phone the scanner's card is above the first event, so a taller card pushes the beam down
  if (mode === 'phone') beam = Math.min(H * 0.68, Math.max(beam, 44 + scannerH + reach * 0.8))
  beam = Math.round(beam)

  // widths first
  const cells = m.events.map((e) => {
    const labels = e.outcomes.length > 0
    return g.before + (labels ? reach + g.label : reach * (mode === 'phone' ? 1.05 : 0.95) + (mode === 'phone' ? 30 : 20))
  })
  const end = m.next ? g.end : 60
  const natural = g.source + cells.reduce((a, b) => a + b, 0) + end
  const one = m.events.length < 2
  const width = one ? W : Math.max(W, Math.ceil(natural))
  const slack = Math.max(0, width - natural)

  let x = g.source + (one ? Math.min(slack * 0.3, 160) : 0)
  let up = true
  const items = [] // what the film draws
  const events = m.events.map((e, i) => {
    const cell = cells[i] + (one ? 0 : slack / m.events.length)
    const vx = Math.round(x + g.before)
    let vy = beam
    if (e.type !== 'job') {
      const off = 0.8 + rand() * 0.3
      if (mode === 'tablet') vy -= Math.round(118 * off)
      else if (mode === 'phone') vy += Math.round((up || i === 0 ? -84 : 84) * off)
      else vy += Math.round(H * 0.235 * off * (up ? -1 : 1))
      up = !up
    }
    // how steep tracks may leave without running off the film
    const steep = (room) => Math.asin(Math.min(0.88, Math.max(0.25, room / reach)))
    const top = mode === 'phone' && i === 0 ? 44 + scannerH : 40
    const high = steep(vy - top - 30)
    const lowest = steep(H - vy - 44)

    const own = e.outcomes.filter((t) => !t.hidden)
    const v = e.type !== 'job'
    const fill = Math.max(own.length < 3 ? 2 : 0, 7 - own.length - (v ? 2 : 0))
    const all = [...own.map((t) => ({ ...t })), ...Array.from({ length: fill }, () => ({ kind: 'faint' }))]
    // spirals leave steepest, then arcs, straight ones nearest the beam
    const rank = (t) => (t.kind.startsWith('skill') ? 0 : t.kind === 'arc' ? 1 : t.kind === 'topic' ? 3 : 2)
    all.sort((a, b) => rank(a) - rank(b))
    const quiet = v ? 0.34 : 0.13
    const slots = all
      .map((_, k) => {
        const side = k % 2 ? 1 : -1
        const count = Math.ceil((all.length - (k % 2)) / 2)
        const step = Math.floor(k / 2)
        const max = side < 0 ? high : lowest
        return side * (quiet + (Math.max(max, quiet + 0.2) - quiet) * (1 - step / Math.max(1, count - 0.35)) * (0.94 + rand() * 0.06))
      })
    const ends = []
    all.forEach((t, k) => {
      const angle = slots[k]
      const skill = t.kind.startsWith('skill')
      const toBeam = -Math.sign(angle)
      const far = t.kind === 'topic' ? reach * (0.86 + rand() * 0.12) : t.kind === 'arc' ? reach * (0.98 + rand() * 0.12) : reach * (0.6 + rand() * 0.6)
      const bend = t.kind === 'arc' ? toBeam * Math.min(0.95, Math.abs(angle) * (0.7 + rand() * 0.5) + 0.12) : t.kind === 'faint' ? -toBeam * (0.1 + rand() * 0.5) : 0
      const dots = track(skill ? 'spiral' : t.kind, { angle, reach: skill ? reach : far, bend, rand, group: skill ? +t.kind.slice(5) : 0, run: [0.52, 0.86, 0.66][Math.floor(k / 2) % 3] })
      items.push({ ev: i, kind: t.kind, x: vx, y: vy, dots, dur: skill ? 1250 : t.kind === 'topic' ? 230 : t.kind === 'arc' ? 850 + rand() * 350 : 420 + rand() * 500 })
      if (t.n) {
        const n = dots.length
        let ex = dots[n - 3] + 9
        let ey = dots[n - 2]
        let off = 0
        if (skill) {
          // the loops: the outermost spiral has its label above or below them, any other beside them
          const loop = [Infinity, -Infinity, Infinity, -Infinity]
          for (let j = Math.floor((n * 0.5) / 3) * 3; j < n; j += 3) {
            loop[0] = Math.min(loop[0], dots[j])
            loop[1] = Math.max(loop[1], dots[j])
            loop[2] = Math.min(loop[2], dots[j + 1])
            loop[3] = Math.max(loop[3], dots[j + 1])
          }
          if (k > 1) ex = loop[1] + 8
          else {
            ex = (loop[0] + loop[1]) / 2 - Math.min(16, brief(t.text).length + 2) * 5.6
            ey = angle < 0 ? loop[2] - 5 : loop[3] + 5
            off = Math.sign(angle)
          }
        }
        ends.push({ n: t.n, kind: t.kind, text: brief(t.text), x: ex, y: ey, off })
      }
    })
    if (v)
      for (const side of [-1, 1])
        items.push({ ev: i, kind: 'v', also: e.parent?.id, x: vx, y: vy, dots: track('v', { angle: side * (0.17 + rand() * 0.05), reach: reach * (0.72 + rand() * 0.1), bend: side * (0.16 + rand() * 0.2), rand }), dur: 620 })

    // labels at the ends of tracks: beside the end, then pushed apart until none touch
    const wide = Math.min(18, Math.floor((g.label - 8) / 6.7))
    for (const l of ends) {
      let lines = 1
      let run = 0
      for (const w of `${l.n} ${l.text}`.split(' ')) {
        const c = [...w].reduce((s, ch) => s + (ch > '\u2e80' ? 1.7 : 1), 0)
        if (run && run + 1 + c > wide) {
          lines++
          run = c
        } else run += (run ? 1 : 0) + c
        while (run > wide) {
          lines++
          run -= wide
        }
      }
      l.h = lines * 14 + 5
      l.y += (l.off * l.h) / 2
      l.x = Math.min(l.x, reach + 6)
      if (mode === 'desktop') l.x = Math.max(l.x, -18) // clear of the card
    }
    ends.sort((a, b) => a.y - b.y)
    for (let turn = 0; turn < 40; turn++)
      for (let a = 0; a < ends.length; a++)
        for (let b = a + 1; b < ends.length; b++) {
          const need = (ends[a].h + ends[b].h) / 2
          const gap = ends[b].y - ends[a].y
          if (Math.abs(ends[a].x - ends[b].x) < g.label && gap < need) {
            const push = (need - gap) / 2 + 0.5
            ends[a].y = Math.max(top + 8 + ends[a].h / 2 - vy, ends[a].y - push)
            ends[b].y = Math.min(H - 12 - ends[b].h / 2 - vy, ends[b].y + push)
          }
        }

    // the knot: what an unopened event looks like on the film
    const knot = []
    for (let k = 0; k < 40; k++) {
      const a = rand() * Math.PI * 2
      const r = rand() ** 2 * 9
      knot.push(Math.cos(a) * r, Math.sin(a) * r, 1 + rand() * 0.9)
    }
    for (let k = 0; k < 8; k++) {
      const a = (rand() - 0.5) * 2.4
      for (let r = 7; r < 14 + rand() * 11; r += 2.8) knot.push(Math.cos(a) * r, Math.sin(a) * r, 0.9)
    }
    items.push({ kind: 'knot', x: vx, y: vy, dots: knot, on: true })

    const place = { id: i, x: vx, y: vy, start: x, cell, ends, cardX: mode === 'tablet' ? x + 22 : x + 10, cardW: mode === 'tablet' ? Math.min(g.card, cell - 26) : g.card }
    x += cell
    return place
  })

  // the beam, and the parallel tracks at its source
  items.push({ kind: 'beam', x: 0, y: beam, dots: line('beam', 0, width, 0, rand) })
  const step = mode === 'phone' ? 54 : 60
  const first = Math.max(beam + (mode === 'phone' ? reach * 0.86 + 44 : 78), mode === 'phone' ? 0 : 34 + scannerH + 62)
  const room = Math.floor((H - 10 - first) / step) + 1
  // when they do not all fit, the last place says how many more the list has
  const fit = Math.max(1, room < m.study.length ? room - 1 : room)
  const study = m.study.slice(-fit).map((e, i) => ({ ...e, y: Math.round(first + i * step) }))
  const long = mode === 'phone' ? Math.min(W - 40, 330) : g.source - 30
  study.forEach((e) => items.push({ kind: 'study', x: 0, y: e.y, dots: line('study', 0, long + rand() * 24, 0, rand), on: true }))

  // what any such film has on it and nobody has named: stray tracks, small curls off the beam, dust, crosses
  const stray = []
  for (let k = 0; k < width / 80; k++) {
    const sx = rand() * width
    const sy = rand() * H
    const flat = rand() < 0.6
    stray.push({ kind: 'stray', tone: 0.35 + rand() ** 2 * 0.6, x: sx, y: sy, on: true, dots: track('faint', { angle: flat ? (rand() - 0.5) * 0.22 : (rand() - 0.5) * 2.4, reach: 120 + rand() ** 2 * 900, bend: (rand() - 0.5) * (rand() < 0.2 ? 5 : 1), rand }) })
  }
  for (let k = 0; k < width / 120; k++) {
    const r0 = 5 + rand() * 9
    const hand = -1
    const dots = []
    let a = -0.9 * rand()
    let px = 0
    let py = 0
    for (let p = 0; p < 11; p += 0.3) {
      const r = r0 * Math.pow(0.12, p / 11)
      px += Math.cos(a) * r * 0.3
      py += Math.sin(a) * r * 0.3
      a += hand * 0.3
      dots.push(px, py, 0.65)
    }
    stray.push({ kind: 'stray', x: rand() * width, y: beam, dots, on: true })
  }
  const dust = []
  for (let k = 0; k < width / 16; k++) dust.push(rand() * width, rand() * H, 0.35 + rand() ** 5 * 1.5)
  stray.push({ kind: 'dust', x: 0, y: 0, dots: dust, on: true })

  const crosses = []
  const every = mode === 'phone' ? 260 : 420
  for (let cx = every * 0.72; cx < width; cx += every) for (const cy of [26, H - 22]) crosses.push([Math.round(cx), Math.round(cy)])

  return { mode, width, height: H, beam, reach, events, study, more: m.study.length - study.length, items: [...stray, ...items], crosses, endX: x, end }
}
