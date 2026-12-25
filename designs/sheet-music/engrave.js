// Sets a score for one size of page: where every bar, note, stem, beam and word stands, and the order the
// pen writes them in. Units are those of the page before it is scaled; two stave lines are 10 apart.
import { ACCENT, BASS, COMMON, FLAG, FLAT, lengthOf, PAUSE, place, REST, REST_HOOK, smooth, TREBLE } from './glyphs.js'
import { beams, KEYS } from './music.js'
import { clip, titleWidth, widthOf, wrap } from './text.js'

const SP = 10
const SHARPS = { upper: [8, 5, 9], lower: [6, 3, 7] }
const FLATS = { upper: [4, 7], lower: [2, 5] }
const STEP = { 1: 15, 2: 21, 4: 30, 6: 38, 8: 43, 12: 52, 16: 70 } // room after a note, by its length
const TIGHT = { 1: 13, 2: 16.5, 4: 23, 6: 30, 8: 34, 12: 44, 16: 60 } // on a phone
const step = (n, pocket) => (pocket ? TIGHT : STEP)[n] || 12 + n * 3.4

const line = (x1, y1, x2, y2, w, more) => ({ k: 'line', x1, y1, x2, y2, w, len: Math.hypot(x2 - x1, y2 - y1), ...more })
const stroke = (pts, x, y, s = SP) => {
  const p = place(pts, x, y, s)
  return { k: 'stroke', pts: p, len: lengthOf(p) }
}
const dot = (x, y, r) => ({ k: 'dot', x, y, r, len: r * 2 })
const word = (x, y, text, size, cls) => ({ k: 'word', x, y, text, size, cls, len: 22 })

// The sizes that depend on the window: the scale of the page and what stands before and above the staves.
export function measure(score, { w, h }) {
  const pocket = w < 600
  let k = pocket ? 0.66 : Math.min(1.18, Math.max(0.62, h / 520, Math.min(0.8, h / (score.two ? 464 : 330))))
  if (!score.two && !pocket) k = Math.min(1.3, k * 1.12)
  const H = Math.max(h / k, score.two ? 440 : 330)
  const W = w / k
  const gap = pocket ? 134 : 124 // between the staves
  const below = score.two ? 150 + gap : 130 // from the top line of the upper stave to the foot of the page
  const cue = pocket ? 0.78 : 1
  const lyric = pocket ? 18 : 16.5

  // the title: as large as it can be in one line or two, and never wider than the window
  const margin = pocket ? 22 : 44
  const room = Math.min(W - margin * 2, 820)
  const longest = Math.max(...score.name.split(/(?<=-)|\s+/).map((p) => titleWidth(p, 1)))
  const most = pocket ? 3 : 2
  const small = pocket ? 24 : 20
  const under = wrap(score.dedication, small, Math.min(room, small * 34))
  let size = pocket ? 66 : 58
  let said = Math.min(4, under.lines)
  let named = wrap(score.name, size, room, titleWidth)
  // the page gives the title the height it needs, or the title gives way
  const tallness = () => named.lines * size * 1.1 + 10 + said * small * 1.33 + 84
  while (size > 26 && (longest * size > room || named.lines > most || tallness() > H - below)) named = wrap(score.name, (size -= 2), room, titleWidth)
  while (said > 1 && tallness() > H - below) said--
  const top = Math.round(Math.max(tallness(), pocket ? 230 : 190, Math.min(H - below, 196 + (H - below - 196) * (pocket ? 0.52 : 0.66))))
  const lower = top + 40 + gap

  // the instruments stand where a full score names its players
  const list = score.skills
  const iw = list.length ? (pocket ? 196 : 232) : 0
  const type = pocket ? 17 : 15
  const tall = (g) => type * 1.25 + Math.ceil(widthOf(g.keywords.join(', '), type) / (iw - 12)) * type * 1.2
  const fits = list.reduce((n, g) => n + tall(g) + 9, 0) < (score.two ? (pocket ? 286 : 130 + gap) : 150)
  const left = margin + (iw ? iw + 26 : 14)
  return { pocket, k, H: Math.max(H, top + below), top, lower, cue, lyric, margin, size, said, room, wide: Math.max(named.widest, under.widest), iw, full: fits, left }
}

export function engrave(score, v) {
  const key = KEYS[score.key]
  const staves = score.two ? ['upper', 'lower'] : ['upper']
  const S = { upper: { y: v.top + 40, k: 1, words: v.top + 40 + 38 }, lower: { y: v.lower + 40, k: v.cue, words: v.lower + 40 + 36 } }
  const yOf = (stave, pos) => S[stave].y - pos * 5
  const phraseAt = new Map()
  for (const p of score.parts) for (const f of p.phrases) if (f.letter) phraseAt.set(`${f.stave}${f.from}`, f)

  const names = [] // where the lower stave has a phrase's name above it
  let x = v.left
  const bars = score.bars.map((bar, index) => {
    const part = score.parts[bar.part]
    // ---- columns: every moment something is struck, spaced by time and then by the words below
    const lead = bar.first && !bar.pause ? 42 + Math.abs(key.sharps) * 10 + 38 : 0
    const times = [...new Set(staves.flatMap((s) => bar[s].notes.filter((n) => !n.whole).map((n) => n.at)))].sort((a, b) => a - b)
    const cols = [...times, 16]
    const pauses = new Set(staves.flatMap((s) => bar[s].notes.filter((n) => !n.degs).map((n) => n.at)))
    const gaps = cols.slice(0, -1).map((t, i) => step(cols[i + 1] - t, v.pocket) + (pauses.has(cols[i + 1]) ? 9 : 0))
    for (const s of staves) {
      bar[s].words.forEach((w, i) => {
        const a = cols.indexOf(w.at)
        const next = bar[s].words[i + 1]
        const b = next ? cols.indexOf(next.at) : cols.length - 1
        w.set = clip(w.text, v.lyric, v.pocket ? 116 : 150)
        w.width = widthOf(w.set, v.lyric)
        const need = w.width + (next ? 7 : -2)
        const have = gaps.slice(a, b).reduce((n, g) => n + g, 0)
        if (have < need) for (let g = a; g < b; g++) gaps[g] *= need / have
      })
    }
    const start = lead + 17
    let sum = gaps.reduce((n, g) => n + g, 0)
    const least = bar.pause ? 130 : v.pocket ? 104 : 124
    if (start + sum < least && gaps.length) {
      const grow = (least - start) / sum
      gaps.forEach((g, i) => (gaps[i] = g * grow))
      sum *= grow
    }
    const width = Math.round(Math.max(least + lead, start + sum) * 10) / 10
    const at = {}
    let cx = start
    cols.forEach((t, i) => {
      at[t] = cx
      cx += gaps[i] || 0
    })
    if (!times.length) at[0] = start

    // ---- the strokes, in the order they are written
    const ink = []
    const heads = [] // where the cursor finds the notes of the upper stave, for the slurs
    for (const s of staves) {
      const { y, k } = S[s]
      const base = y - 20
      if (lead) {
        const g = s === 'upper' ? stroke(TREBLE, 19, y - 10) : stroke(BASS, 14, y - 30)
        ink.push(g)
        if (s === 'lower') ink.push(dot(14 + 23.5, y - 35, 1.8), dot(14 + 23.5, y - 25, 1.8))
        const signs = (key.sharps > 0 ? SHARPS : FLATS)[s].slice(0, Math.abs(key.sharps))
        signs.forEach((pos, i) => {
          const sx = 49 + i * 10
          const sy = yOf(s, pos)
          if (key.sharps > 0) ink.push(line(sx - 1.8, sy - 12, sx - 1.8, sy + 14, 1.1), line(sx + 1.8, sy - 14, sx + 1.8, sy + 12, 1.1), line(sx - 4.6, sy - 2.6, sx + 4.6, sy - 5.8, 3), line(sx - 4.6, sy + 5.8, sx + 4.6, sy + 2.6, 3))
          else ink.push(line(sx - 3, sy - 21, sx - 3, sy + 7, 1.2), stroke(FLAT, sx - 3, sy))
        })
        ink.push(stroke(COMMON, 61 + signs.length * 10, base))
      }
      const { notes, words } = bar[s]
      const found = phraseAt.get(`${s}${index}`)
      if (found) {
        // above the lower stave; on a single stave there is room below the words instead
        const line = s === 'lower' ? y - 76 : v.top + 109
        const lx = lead ? 4 : 6
        ink.push({ k: 'letter', x: lx, y: line - 12, text: found.letter, len: 40 })
        const nx = lx + 17 + found.letter.length * 9
        if (found.dynamic) ink.push(word(nx, line, found.dynamic, 19, 'dynamic'))
        const size = v.pocket ? 18 : 15.5
        const name = clip(found.name, size, Math.max(84, Math.min(2, found.to - found.from) * (v.pocket ? 112 : 128) - 34))
        const from = nx + (found.dynamic ? (found.dynamic.length > 1 ? 24 : 14) : 0)
        ink.push(word(from, line, name, size, 'phrase'))
        if (s === 'lower') names.push([x, x + from + widthOf(name, size)])
      }

      const groups = beams(notes)
      const grouped = new Map(groups.flatMap((g) => g.map((n) => [n, g])))
      const shape = new Map() // group or note -> which way its stems point and where they end
      const posOf = (n) => n.degs.map((d) => key[s === 'upper' ? 'up' : 'down'][d])
      const stems = (list) => {
        const all = list.flatMap(posOf)
        const down = all.reduce((a, b) => a + b, 0) / all.length >= 4
        const dir = down ? 1 : -1
        const px = list.map((n) => at[n.at] + (down ? -5.7 : 5.7) * k)
        const py = list.map((n) => yOf(s, down ? Math.max(...posOf(n)) : Math.min(...posOf(n))))
        const tip = list.map((n) => yOf(s, down ? Math.min(...posOf(n)) : Math.max(...posOf(n))))
        const fine = list.some((n) => n.len === 1)
        const n = list.length
        const slope = n > 1 ? Math.max(-9, Math.min(9, (tip[n - 1] - tip[0]) * 0.5)) / (px[n - 1] - px[0]) : 0
        const reach = (n > 1 ? (fine ? 30 : 27) : 33) * k
        const from = tip.map((t, i) => t + dir * reach - slope * (px[i] - px[0]))
        const y0 = down ? Math.max(...from) : Math.min(...from)
        return { down, dir, px, py, end: px.map((q) => y0 + slope * (q - px[0])), slope }
      }
      const done = new Set()
      for (const n of notes) {
        const nx = at[n.at]
        if (!n.degs) {
          if (n.whole) {
            const mx = (lead + width) / 2 + (lead ? 0 : 1)
            ink.push(line(mx - 6, y - 27.5, mx + 6, y - 27.5, 5))
            if (bar.pause) ink.push(stroke(PAUSE, mx, y - 48), dot(mx, y - 50, 2.1))
          } else if (n.len === 8) ink.push(line(nx - 6, y - 22.5, nx + 6, y - 22.5, 5 * k))
          else ink.push(stroke(REST, nx, base, SP * k), stroke(REST_HOOK, nx, base, SP * k))
          continue
        }
        const g = grouped.get(n) || [n]
        if (!shape.has(g)) shape.set(g, n.len < 16 ? stems(g) : null)
        const st = shape.get(g)
        const i = g.indexOf(n)
        const pos = posOf(n)
        for (const p of pos) ink.push({ k: 'head', x: nx, y: yOf(s, p), s: SP * k, form: n.len === 16 ? 'whole' : n.len >= 8 ? 'open' : 'full', len: 12 })
        if (n.len === 6 || n.len === 12) for (const p of pos) ink.push(dot(nx + 10.5 * k, yOf(s, p) - (p % 2 ? 0 : 4.6), 1.7 * k))
        let high = Math.min(...pos.map((p) => yOf(s, p))) - 5 * k
        let deep = Math.max(...pos.map((p) => yOf(s, p))) + 5 * k
        if (st) {
          ink.push(line(st.px[i], st.py[i] + st.dir * -0.6, st.px[i], st.end[i], 1.35 * Math.max(k, 0.85)))
          if (g.length === 1) {
            if (n.len < 4) ink.push(stroke(st.down ? FLAG.map((p) => [p[0], -p[1], p[2]]) : FLAG, st.px[i], st.end[i], SP * k))
            else ink.push(dot(st.px[i], st.end[i], 1.1 * k)) // the ink pools where the pen stops
          }
          if (st.down) deep = Math.max(deep, st.end[i])
          else high = Math.min(high, st.end[i] - 2 * k)
        }
        if (n.accent) {
          const ay = Math.min(high, y - 40) - 8
          ink.push(stroke(ACCENT, nx, ay))
          high = ay - 5
        }
        heads.push({ s, x: nx, high, at: n.at, word: n.word, tie: n.tie })
        const was = notes[notes.indexOf(n) - 1]
        if (was?.tie) {
          const px = at[was.at]
          const under = st ? !st.down : true
          const ty = (under ? yOf(s, pos[0]) + 7 * k : yOf(s, pos[0]) - 7 * k)
          const bend = (under ? 5 : -5) * k
          ink.push({ ...stroke(smooth([[px + 4, ty, 0.3], [(px + nx) / 2, ty + bend, 2.2 * k], [nx - 4, ty, 0.3]], 7), 0, 0, 1) })
        }
        done.add(n)
        if (g.length > 1 && i === g.length - 1) {
          const thick = 5 * k
          const beam = (a, b, off) => {
            const Y = (q) => st.end[0] + st.slope * (q - st.px[0]) + off * -st.dir
            return { k: 'beam', x1: a, y1: Y(a), x2: b, y2: Y(b), h: thick, up: st.dir < 0, len: Math.abs(b - a) + 4 }
          }
          ink.push(beam(st.px[0] - 0.6, st.px[g.length - 1] + 0.6, 0))
          for (let a = 0; a < g.length; a++) {
            if (g[a].len !== 1 || (a && g[a - 1].len === 1)) continue
            let b = a
            while (g[b + 1]?.len === 1) b++
            ink.push(b > a ? beam(st.px[a] - 0.6, st.px[b] + 0.6, 7.6 * k) : beam(a ? st.px[a] - 9 * k : st.px[a], a ? st.px[a] : st.px[a] + 9 * k, 7.6 * k))
          }
        }
      }
      words.forEach((w) => {
        const wx = at[w.at] - 6
        ink.push({ ...word(wx, S[s].words, w.set, v.lyric, 'lyric'), sung: { stave: s, at: w.at } })
        const own = notes.filter((n) => n.word === words.indexOf(w) && n.degs)
        const to = at[own[own.length - 1].at] + 5
        if (to - (wx + w.width) > 16) ink.push(line(wx + w.width + 4, S[s].words, to, S[s].words, 0.8))
      })
    }
    const anchors = (times.length ? times : [0]).map((t) => [t, at[t]])
    const out = { index, x, width, lift: 0, slur: 0, lead, ink, heads, anchors, part: bar.part, first: bar.first, last: bar.last, end: index === score.bars.length - 1 }
    x += width
    return out
  })

  // a wide title widens the margin, so that it ends before the first movement's name begins
  const intro = score.parts[0].bars.length
  const short = bars[intro] ? Math.max(0, v.margin + v.wide + 36 - bars[intro].x) : 0
  if (short) {
    for (const b of bars) b.x += short
    for (const n of names) n.forEach((_, i) => (n[i] += short))
    x += short
  }

  // ---- a slur over each clause, no longer than three bars, written once its last note is there
  for (const s of staves) {
    if (s === 'lower' && v.pocket) continue
    let run = []
    const close = () => {
      const notes = run
      run = []
      if (notes.length < 3) return
      const a = notes[0]
      const b = notes[notes.length - 1]
      const home = bars[b.bar]
      const [xa, xb] = [a.x + 1, b.x - 1]
      let [ya, yb] = [a.high - 5, b.high - 5]
      const across = (n) => (n.x - xa) / (xb - xa)
      let lift = Math.min(17, 7 + (xb - xa) * 0.03)
      for (const n of notes.slice(1, -1)) {
        const t = across(n)
        lift = Math.max(lift, (ya + (yb - ya) * t - (n.high - 6)) / Math.max(0.3, 1 - (2 * t - 1) ** 4))
      }
      lift = Math.min(lift, 34)
      // where a bend would not clear a note near an end, that end goes up
      for (const n of notes.slice(1, -1)) {
        const t = across(n)
        const hit = ya + (yb - ya) * t - lift * (1 - (2 * t - 1) ** 4) - (n.high - 5)
        if (hit > 0 && t > 0.5) yb -= hit / t
        else if (hit > 0) ya -= hit / (1 - t)
      }
      const pts = Array.from({ length: 31 }, (_, i) => {
        const t = i / 30
        return [xa + (xb - xa) * t - home.x, ya + (yb - ya) * t - lift * (1 - (2 * t - 1) ** 4), 0.5 + 2.4 * Math.sin(Math.PI * t)]
      })
      // a name above the stave is worth more than a slur across it
      if (s === 'lower' && names.some(([p, q]) => p < xb && q > xa && pts.some((o) => o[0] + home.x < q + 4 && o[0] + home.x > p && o[1] < v.lower - 32))) return
      home.ink.push({ k: 'stroke', pts, len: Math.min(170, lengthOf(pts)) })
      // a bar number steps up out of its way
      if (s === 'upper') {
        for (let i = a.bar; i <= b.bar; i++) {
          const near = pts.filter((o) => o[0] + home.x > bars[i].x - 8 && o[0] + home.x < bars[i].x + 24).map((o) => o[1])
          if (near.length && Math.min(...near) - 5 < v.top - 11) [bars[i].lift, bars[i].slur] = [Math.min(...near) - 5 - (v.top - 11), b.bar]
        }
      }
    }
    let from = 0
    score.bars.forEach((bar, i) => {
      if (bar.first) close()
      const mine = bars[i].heads.filter((h) => h.s === s)
      const { words } = bar[s]
      if (!words.length) {
        close()
        return
      }
      if (!run.length) from = i
      words.forEach((w, n) => {
        for (const h of mine.filter((q) => q.word === n)) run.push({ ...h, x: h.x + bars[i].x, bar: i })
        if (w.end) {
          close()
          from = i
        }
      })
      if (i - from >= 2) close()
    })
    close()
  }

  // ---- the bar line, last
  const foot = score.two ? v.lower + 40 : v.top + 40
  for (const b of bars) {
    const e = b.width
    if (b.end) b.ink.push(line(e - 9, v.top, e - 9, foot, 1.4), line(e - 2.5, v.top, e - 2.5, foot, 5))
    else if (b.last) b.ink.push(line(e - 5, v.top, e - 5, foot, 1.4), line(e, v.top, e, foot, 1.4))
    else b.ink.push(line(e, v.top, e, foot, 1.4))
    if (b.index === 0) b.ink.unshift(line(0, v.top, 0, foot, 1.4))
    // when, within the writing of the bar, each stroke begins and ends: the pen keeps one speed
    let sum = 0
    b.ink.forEach((p) => {
      p.from = sum
      sum += p.len + 5
      p.to = sum - 3
    })
    b.long = sum
    delete b.heads
  }
  return { bars, left: v.left + short, width: x, foot, staves: staves.map((s) => S[s].y - 40) }
}
