// The shape of each channel. Everything here follows from dates, order and counts; nothing is random,
// and no height says that one entry is better than another.
import { spot } from './model'

const clamp = (v, a, b) => Math.min(b, Math.max(a, v))
const ease = (v, a, b) => {
  const t = clamp((v - a) / (b - a), 0, 1)
  return t * t * (3 - 2 * t)
}
const MONTHS = ['JAN', 'APR', 'JUL', 'OCT']

// a rough width for one line of the screen's fixed-width letters
export const measure = (t, px) => [...t].reduce((a, c) => a + (c.codePointAt(0) > 0x2e7f ? 1 : 0.56), 0) * px
export function cut(t, px, room) {
  if (measure(t, px) <= room) return t
  const n = Math.floor(room / (px * 0.56)) - 1
  if (n < 5) return ''
  let s = ''
  for (const c of t) {
    if (measure(s + c, px) > room - px * 0.6) break
    s += c
  }
  return s.trim() ? `${s.trimEnd()}…` : ''
}

// Everything that is drawn for one channel at one window: the height of the trace at every pixel, and what is printed around it.
export function plot(ch, view, W, H, sel) {
  const px = W < 560 ? 12 : 14
  const from = view.c - view.w / 2
  const k = W / view.w
  const X = (u) => (u - from) * k
  const items = ch.items
  const it = items[sel]
  const cursor = X(view.x)
  const foot = 24 // the row of years or groups along the bottom
  let base = H - foot - Math.max(8, H * 0.09)
  const head = clamp(H * 0.09, 20, 60)
  const amp = base - head
  const ys = new Float32Array(Math.ceil(W) + 1)
  const labels = []
  const marks = []
  const taken = []
  const free = (r) => taken.every((t) => r.x > t.x + t.w + 6 || r.x + r.w < t.x - 6 || r.y > t.y + t.h || r.y + r.h < t.y)
  // puts one line of text somewhere on the screen, if there is room for it
  const say = (t, x, y, { on = false, room = W - 16, tone = '', align = 'mid', must = on, item } = {}) => {
    const s = cut(t, px, Math.min(room, W - 16))
    if (!s) return false
    const w = measure(s, px) + 2
    let left = align === 'mid' ? x - w / 2 : align === 'end' ? x - w : x
    left = clamp(left, 8, Math.max(8, W - w - 8))
    const r = { x: left, y, w, h: px * 1.35 }
    if (!must && !free(r)) return false
    taken.push(r)
    labels.push({ t: s, x: left, y, w, on, tone, item })
    return true
  }
  const fill = (f) => {
    for (let x = 0; x < ys.length; x++) ys[x] = f(from + x / k, x)
  }
  const inView = (a, b = a) => b > 0 && a < W

  if (ch.id === 'about') {
    // one wave for each note
    const a = clamp(H * 0.075, 9, 46)
    base = H - foot - a - 6
    fill((u) => base - a * Math.cos(2 * Math.PI * (u - 0.5)))
    const slot = k - 8
    items.forEach((o, i) => i === sel && say(o.tag, X(i + 0.5), H - foot + 3, { on: true, item: i }))
    items.forEach((o, i) => i !== sel && inView(X(i), X(i + 1)) && say(o.tag, X(i + 0.5), H - foot + 3, { room: slot, item: i }))
    return { ys, labels, marks, cursor, top: base - a - 12, base, px, sine: { base, a } }
  }

  if (ch.id === 'experience') {
    // the level is the number of jobs held at that moment
    const at = (u) => items.reduce((n, j) => n + (u >= j.s && u < j.e ? 1 : 0), 0)
    const most = Math.max(...items.map((j) => at(j.s + 1e-6)))
    const v = (n) => (n ? (most === 1 ? 0.74 : 0.46 + (0.4 * (n - 1)) / (most - 1)) : 0)
    const tenth = W / 100
    // where one job follows straight on another, the trace dips for a moment. Not where either would be narrower than a tenth of a division.
    const dips = items
      .filter((j) => (j.e - j.s) * k > tenth && items.some((o) => o !== j && Math.abs(o.e - j.s) < 1e-6 && (o.e - o.s) * k > tenth))
      .map((j) => X(j.s))
    const ripples = items.flatMap((j) => {
      const size = ease(((j.e - j.s) * k) / W, 0.3, 0.75)
      if (!size) return []
      const a = Math.max(X(j.s), 0)
      const b = X(j.e)
      const own = j.ripples.map((r) => ({ x: X(r.u), a: size * clamp(H * 0.045, 6, 20), name: r.name, size, from: X(j.s), to: b }))
      // two that would run into each other are moved apart, so that each can be counted
      const step = Math.min(66, (b - a) / (own.length + 1))
      own.forEach((r, i) => i && (r.x = Math.max(r.x, own[i - 1].x + step)))
      for (let i = own.length - 1, most = b - step / 2; i >= 0; i--, most -= step) own[i].x = Math.min(own[i].x, most)
      return own
    })
    const y = (u, x) => {
      if (dips.some((d) => Math.abs(x - d) < 3.5)) return base
      let up = base - amp * v(at(u))
      for (const r of ripples) {
        const d = x - r.x
        if (Math.abs(d) < 80 && x > r.from && x < r.to) up -= r.a * Math.exp(-((d / 26) ** 2)) * Math.cos(d / 4.4)
      }
      return up
    }
    fill(y)
    const over = (j, i, on) => {
      const a = Math.max(0, X(j.s))
      const b = Math.min(W, X(j.e))
      if (b <= a) return
      const mid = on ? clamp(cursor, a, b) : (a + b) / 2
      const level = base - amp * v(at(clamp(on ? view.x : (j.s + j.e) / 2, j.s, j.e - 1e-6)))
      say(j.label, mid, level - px * 1.35 - clamp(H * 0.05, 9, 26), { on, room: on ? W * 0.7 : b - a - 14, item: i })
    }
    over(it, sel, true)
    items.forEach((j, i) => i !== sel && over(j, i, false))
    // under a plateau that has room, each ripple says which project it is
    ripples.sort((a, b) => a.x - b.x).forEach((r) => {
      if (r.size < 0.6 || !inView(r.x)) return
      const level = base - amp * v(at(from + r.x / k))
      for (let line = 0; line < 3; line++)
        if (say(r.name, r.x, level + 22 + clamp(H * 0.03, 0, 16) + line * px * 1.5, { room: Math.min(W * 0.6, 340) })) {
          marks.push({ kind: 'tick', x: r.x, y: level + 12, h: 8 + line * px * 1.5 })
          break
        }
    })
  }

  if (ch.id === 'projects') {
    const spots = items.map((p, i) => ({ p, i, x: X(spot(ch, p)) })).sort((a, b) => a.x - b.x)
    // pulses that would touch stand as one, taller by a step for each
    const groups = []
    for (const o of spots) {
      const g = groups.at(-1)
      if (g && o.x - g.at(-1).x < 12) g.push(o)
      else groups.push([o])
    }
    const pulses = groups.map((g) => ({ g, x: Math.round(g.reduce((a, o) => a + o.x, 0) / g.length), h: Math.min(0.86, 0.5 + 0.09 * (g.length - 1)) }))
    // behind the pulse the trace runs down slowly, and reaches the bottom when the project ended
    fill((u, x) => {
      let up = 0
      for (const p of pulses) {
        const d = x - p.x
        if (d > -3 && d < 60) up = Math.max(up, d < 0 ? (p.h * (d + 3)) / 3 : p.h * Math.exp(-d / 5))
      }
      for (const p of items) if (p.dated && u >= p.s && u <= p.e) up = Math.max(up, 0.17 * (1 - (u - p.s) / (p.e - p.s)))
      return base - amp * up
    })
    const line = px * 1.45
    const show = ({ g, x, h }) => {
      const on = g.some((o) => o.i === sel)
      if (!inView(x)) return
      const top = base - amp * h
      if (g.length > 1) {
        // a stack lists what is in it, beside its top
        const rows = Math.min(g.length, Math.max(2, Math.floor((base - top - 30) / line)))
        const first = clamp(g.findIndex((o) => o.i === sel) - rows + 1, 0, g.length - rows)
        const left = x < W * 0.6
        say(`${g.length} PROJECTS`, x, top - line, { must: on, on })
        g.slice(first, first + rows).forEach((o, n) =>
          say(o.p.label, x + (left ? 14 : -14), top + n * line, { on: o.i === sel, must: on, align: left ? 'start' : 'end', item: o.i, room: left ? W - x - 22 : x - 22 })
        )
        return
      }
      const o = g[0]
      // one above another where names would run into each other, with a line down to the pulse
      const lines = Math.max(1, Math.floor((top - 6) / line))
      for (let n = 0; n < lines; n++)
        if (say(o.p.label, x, top - line * (n + 1), { on, must: on, room: Math.min(W * 0.7, 300), item: o.i })) {
          if (n) marks.push({ kind: 'tick', x, y: top - line * n - 1, h: line * n - 4 })
          return
        }
    }
    pulses.filter((p) => p.g.some((o) => o.i === sel)).forEach(show)
    pulses.filter((p) => !p.g.some((o) => o.i === sel)).forEach(show)
  }

  if (ch.id === 'skills') {
    const half = Math.min(k * 0.3, 22)
    const h = 0.42
    fill((u, x) => {
      const n = items.findIndex((s) => u >= s.s && u < s.e)
      if (n < 0) return base
      // on a whole pixel, so that every peak is drawn to its full height
      const d = Math.abs(x - Math.round(X(items[n].s + 0.5)))
      return base - amp * h * Math.max(0, 1 - d / half) ** 1.7
    })
    const top = base - amp * h
    const upright = k < 128
    const one = (s, i) => {
      const x = X(s.s + 0.5)
      const on = i === sel
      if (!inView(x)) return
      if (!upright) return say(s.label, x, top - px * 1.35 - 8, { on, room: k - 10, item: i })
      if (k < px * 1.15 && !on && !free({ x: x - px * 0.6, y: 0, w: px * 1.2, h: top })) return
      const t = cut(s.label, px, top - 14)
      if (!t) return
      taken.push({ x: x - px * 0.6, y: 0, w: px * 1.2, h: top })
      labels.push({ t, x: x - px * 0.7, y: top - 8, w: 0, on, up: true, item: i })
    }
    one(it, sel)
    items.forEach((s, i) => i !== sel && one(s, i))
    // each group is bracketed and named underneath
    const groups = Map.groupBy ? Map.groupBy(items, (s) => s.group) : items.reduce((m, s) => m.set(s.group, [...(m.get(s.group) || []), s]), new Map())
    for (const g of groups.values()) {
      const a = Math.max(6, X(g[0].s + 0.12))
      const b = Math.min(W - 6, X(g.at(-1).e - 0.12))
      if (b - a < 4 || !g[0].groupName) continue
      marks.push({ kind: 'bracket', x: a, w: b - a, y: base + 8 })
      say(g[0].groupName, (a + b) / 2, H - foot + 3, { on: g[0].group === it.group, must: false, room: b - a + 6 })
    }
  }

  if (ch.id === 'education') {
    // rises while a course runs and stays level between two
    const up = (u) => (items.reduce((n, e) => n + clamp((u - e.s) / (e.e - e.s), 0, 1), 0) / items.length) * 0.8
    fill((u) => base - amp * up(u))
    const one = (e, i) => {
      const x = X(e.e)
      if (!inView(x)) return
      const y = base - amp * up(e.e)
      marks.push({ kind: e.done ? 'done' : 'open', x, y, on: i === sel })
      // beside the marker, or above it when there is no room to its left
      const tight = x - 16 - measure(e.label || e.title, px) < 10
      say(e.label || e.title, x - (tight ? 0 : 16), y - (tight ? px * 1.35 + 12 : px * 0.9 + 4), { on: i === sel, align: 'end', room: Math.max(x - 26, W * 0.5), item: i })
    }
    one(it, sel)
    items.forEach((e, i) => i !== sel && one(e, i))
  }

  if (ch.id === 'contact') {
    base = H * 0.55
    fill(() => base)
    items.forEach((c, i) => i === sel && say(c.label, X(i + 0.5), base - px * 1.35 - 14, { on: true, item: i }))
    items.forEach((c, i) => i !== sel && inView(X(i), X(i + 1)) && say(c.label, X(i + 0.5), base - px * 1.35 - 14, { room: k - 8, item: i }))
    items.forEach((c, i) => marks.push({ kind: 'tick', x: X(i + 0.5), y: base + 7, h: 7 }))
  }

  // years along the bottom, only where the résumé gives dates
  if (ch.known) {
    const step = [1 / 4, 1, 2, 5, 10, 20].find((s) => s * k > (px < 14 ? 52 : 66)) || 50
    const end = Math.min(from + view.w, ch.known[1])
    for (let u = Math.ceil(Math.max(from, ch.known[0] - 0.01) / step) * step; u <= end; u += step) {
      const x = X(u)
      if (x < 14 || x > W - 14) continue
      const q = Math.round((u - Math.floor(u + 1e-6)) * 4)
      marks.push({ kind: 'tick', x, y: H - foot - 5, h: 6 })
      say(q ? MONTHS[q] : String(Math.round(u)), x, H - foot + 3, { tone: 'axis' })
    }
    const rest = items.filter((i) => !i.dated)
    if (rest.length) {
      const a = Math.max(8, X(rest[0].s))
      const b = Math.min(W - 8, X(rest.at(-1).e))
      if (b > a) {
        marks.push({ kind: 'bracket', x: a, w: b - a, y: H - foot - 5 })
        say('NO DATE', (a + b) / 2, H - foot + 3, { tone: 'axis', room: b - a })
      }
    }
  }
  return { ys, labels, marks, cursor, top: 0, base, px }
}
