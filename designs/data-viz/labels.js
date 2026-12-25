// The words on the chart: what is written, how big, and where, for one state of it.
import { GAP, TURN, angle, arcLength, at, spoke, textPath, toDegrees, under } from './geometry'
import { ties } from './ties'

let canvas
const widths = new Map()
export function measure(text, size, weight, family) {
  const key = `${weight}|${size}|${family}|${text}`
  if (!widths.has(key)) {
    canvas ||= document.createElement('canvas').getContext('2d')
    canvas.font = `${weight} ${size}px ${family}`
    widths.set(key, canvas.measureText(text).width)
  }
  return widths.get(key)
}
export const forget = () => widths.clear()

// Cut to fit, by whole characters
export function cut(text, room, width) {
  if (width(text) <= room) return text
  const chars = Array.from(text)
  let n = chars.length
  while (n > 1 && width(`${chars.slice(0, n).join('').trimEnd()}…`) > room) n--
  return n > 2 ? `${chars.slice(0, n).join('').trimEnd()}…` : ''
}

// The most even way to break a text over two lines
function halve(text, width) {
  const words = text.split(' ')
  let best = null
  for (let i = 1; i < words.length; i++) {
    const pair = [words.slice(0, i).join(' '), words.slice(i).join(' ')]
    const w = Math.max(...pair.map(width))
    if (!best || w < best.w) best = { pair, w }
  }
  return best?.pair
}

// Several lines following the curve, the first on top whichever way up the text is
const stack = (r, a, lines, gap) => lines.map((line, i) => ({ ...line, r: r + ((lines.length - 1) / 2 - i) * gap * (under(a) ? -1 : 1), a }))

export function labels({ m, base, g, size, focus, family }) {
  const { compact } = size
  const out = []
  const f = focus ? m.byId[focus] : null
  const to = (x) => angle(base.v, g.a, x)
  const alone = !m.dots.length && !m.lanes.length && m.inner.length === 1
  const fs = (compact ? 11.5 : 13) + (alone ? (compact ? 3 : 5) : 0)
  const small = compact ? 10.5 : 12
  const wide = (weight, s) => (t) => measure(t, s, weight, family)
  const curved = (key, line, tone) => out.push({ key, tone, text: line.text, size: line.size, weight: line.weight, d: textPath(line.r, line.a, line.size, line.w) })

  // ---- jobs and study: on the arc when it is long enough, on a leader line when it is not
  const outside = []
  for (const x of m.inner) {
    const { r0, r1, hot, dim } = g.inner[x.id]
    const [a0, a1] = [to(x.v0), to(x.v1)]
    const mid = (a0 + a1) / 2
    const r = (r0 + r1) / 2
    const room = arcLength(r - (r1 - r0) / 4, a1 - a0) - 14
    const tall = r1 - r0
    const line = (text, weight, s) => ({ text, weight, size: s, w: wide(weight, s)(text) })
    const big = hot && !compact ? Math.max(15, fs) : fs
    const role = line(x.title, 600, big)
    const second = line(hot && x.org ? [x.org, x.years].filter(Boolean).join(' · ') : x.years, 400, hot ? fs : small)
    const under2 = second.text ? [second] : []
    const pair = halve(x.title, wide(600, big))?.map((t) => line(t, 600, big))
    const fits = (set) => set.length && set.every((l) => l.w <= room) && tall >= set.length * big * 1.2 + 4
    const options = [[role, ...under2], pair && [...pair, ...under2], [role], pair, hot && [line(cut(x.title, room, wide(600, big)), 600, big)], dim || compact ? under2 : null].filter(Boolean)
    const lines = options.find(fits)
    const tone = hot && x.kind === 'job' ? 'paper' : dim ? 'dim' : x.kind === 'job' ? 'plain' : 'ink'
    if (lines) stack(r, mid, lines, big * 1.22).forEach((l, i) => curved(`${x.id}-${i}`, l, tone))
    else if (!f && !compact) outside.push({ x, a: mid, r1 })
  }
  const start = g.R + 26
  for (const side of [1, -1]) {
    const row = outside.filter((o) => Math.sin((o.a * Math.PI) / 180) * side >= 0).map((o) => ({ ...o, p: at(start, o.a) })).sort((p, q) => p.p[1] - q.p[1])
    for (const o of row) {
      const room = size.W / 2 - Math.abs(o.p[0]) - 10
      const w = wide(600, 12.5)
      const pair = w(o.x.title) > room && halve(o.x.title, w)
      o.lines = pair && pair.every((t) => w(t) <= room) ? pair : [cut(o.x.title, room, w)]
      o.tall = o.lines.length * 15 + (o.x.years ? 15 : 0)
    }
    for (let k = 0; k < 40; k++)
      for (let i = 1; i < row.length; i++) {
        const over = (row[i].tall + row[i - 1].tall) / 2 + 2 - (row[i].p[1] - row[i - 1].p[1])
        if (over > 0) [row[i].p[1], row[i - 1].p[1]] = [row[i].p[1] + over / 2, row[i - 1].p[1] - over / 2]
      }
    // none past the edge of the sheet
    const edge = (o) => size.H / 2 - o.tall / 2 - 3
    row.forEach((o, i) => (o.p[1] = Math.max(o.p[1], -edge(o), i ? row[i - 1].p[1] + (row[i - 1].tall + o.tall) / 2 : -Infinity)))
    row.reverse().forEach((o, i) => (o.p[1] = Math.min(o.p[1], edge(o), i ? row[i - 1].p[1] - (row[i - 1].tall + o.tall) / 2 : Infinity)))
    for (const { x, a, r1, p, lines, tall } of row) {
      const [px, py] = [p[0] + side * 6, p[1]]
      if (!lines[0]) continue
      const top = py - tall / 2 + 11
      const anchor = side > 0 ? 'start' : 'end'
      out.push({ key: `${x.id}-lead`, tone: 'line', a, d: `${spoke(a, r1 + 2, g.R + 18)}L${p.join(' ')}`, line: true })
      lines.forEach((text, i) => out.push({ key: `${x.id}-out${i}`, out: true, tone: 'ink', text, size: 12.5, weight: 600, x: px, y: top + i * 15, anchor }))
      if (x.years) out.push({ key: `${x.id}-when`, out: true, tone: 'soft', text: x.years, size: 12, weight: 400, x: px, y: top + lines.length * 15, anchor })
    }
  }

  // ---- project names over their dots. A name may slide along to let its neighbour in, but not off its own dot
  // nor over another; one that cannot be placed waits for its dot to be opened.
  if (g.p1 - g.p0 >= 28) {
    const dots = m.dots.map((x) => ({ x, ...g.dots[x.id] }))
    let row = dots
      .filter((d) => !d.dim)
      .map((d) => {
        const r = d.r + d.size + 11
        const weight = d.hot ? 600 : 500
        const text = d.hot ? cut(d.x.title, 330, wide(600, 12)) : d.x.title
        const w = wide(weight, 12)(text)
        return { ...d, r, weight, text, w, half: toDegrees(r, w / 2 + 5), p: d.a }
      })
      .sort((a, b) => a.a - b.a)
    for (;;) {
      row.forEach((d) => (d.p = d.a))
      for (let k = 0; k < 80; k++)
        for (let i = 1; i < row.length; i++) {
          const [a, b] = [row[i - 1], row[i]]
          const over = a.half + b.half - (b.p - a.p)
          if (over > 0) [a.p, b.p] = [a.p - over / 2, b.p + over / 2]
        }
      const slip = (d) => Math.abs(d.p - d.a) - d.half * 0.92
      const covers = (d) => (d.hot ? 0 : dots.filter((o) => o.x !== d.x && !o.dim && Math.abs(o.a - d.p) < d.half).length)
      const worst = row.filter((d) => slip(d) > 0 || covers(d) || d.p - d.half < -4 || d.p + d.half > TURN + 4).sort((a, b) => a.hot - b.hot || covers(b) - covers(a) || slip(b) - slip(a))[0]
      if (!worst || worst.hot) break
      row = row.filter((d) => d !== worst)
    }
    for (const d of row) curved(`${d.x.id}-name`, { text: d.text, size: 12, weight: d.weight, r: d.r, a: d.p, w: d.w }, 'ink')
  }

  // ---- the names of the rings, read across the gap at twelve o'clock
  const named = (key, text, r, s, weight, tone, whole) => {
    const w = wide(weight, s)
    const fit = cut(text, r * Math.sin((GAP * Math.PI) / 180) - 13, w)
    if (fit && (!whole || fit === text)) out.push({ key, tone, text: fit, size: s, weight, x: -7, y: -r + s * 0.35, anchor: 'end' })
  }
  if (m.inner.length) named('ring-j', m.hasJobs ? 'Jobs' : 'Study', (g.j0 + g.j1) / 2, small, 400, 'soft', true)
  if (m.dots.length) named('ring-p', 'Projects', (g.p0 + g.p1) / 2, small, 400, 'soft', true)
  for (const x of m.lanes) {
    const l = g.lanes[x.id]
    if (l.pitch >= 10) named(`${x.id}-name`, x.title, l.r, Math.min(small, l.pitch), l.hot ? 700 : 500, l.dim ? 'dim' : 'ink')
  }

  // ---- and again on the lanes a focus reaches, beside the chord
  if (f)
    for (const t of ties(m, base.v, g, focus)) {
      const l = g.lanes[t.lane]
      if (!l || t.kind === 'uses' || l.pitch < 18) continue
      const r = l.r + l.width / 2 + 8
      const w = wide(600, small)
      const text = cut(m.byId[t.lane].title, arcLength(r, t.room) - 12, w)
      if (text) curved(`${t.lane}-on`, { text, size: small, weight: 600, r, a: t.b, w: w(text) }, 'ink')
    }

  // ---- a stretch for what has no dates
  if (m.loose && m.dated) {
    const a0 = to(m.u0)
    const s = small
    const text = 'no dates given'
    if (arcLength(g.R, TURN - a0) > wide(400, s)(text) + 8) curved('loose', { text, size: s, weight: 400, r: g.R + 10, a: (a0 + TURN) / 2, w: wide(400, s)(text) }, 'soft')
  }
  return out
}

