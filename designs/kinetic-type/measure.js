// Letter widths, read once from the browser, and the sums that make a line of them fill its place.
import { breakInTwo, isLatin, isRtl, letters, pieces } from './words'

const WD = [50, 62, 75, 100, 125, 150] // stops on the width axis
const WG = [200, 350, 500, 650, 800, 900] // stops on the weight axis
const KERN = [50, 100] // widths at which pairs of letters are measured
const EM = 100 // size at which letters are measured

const lerp = (a, b, t) => a + (b - a) * t
const clamp = (v, a, b) => Math.min(b, Math.max(a, v))

// where v falls among the stops: [index, fraction]
function between(stops, v) {
  let i = 0
  while (i < stops.length - 2 && v > stops[i + 1]) i++
  return [i, clamp((v - stops[i]) / (stops[i + 1] - stops[i]), 0, 1)]
}

export const axes = (wd, wg) => `"wdth" ${wd.toFixed(1)}, "wght" ${wg.toFixed(0)}`

// Widths of every piece of every line, in ems. All elements go in first and are read after, so the page is laid out once.
export function measure(host, faces, texts) {
  const box = document.createElement('div')
  box.style.cssText = `position:absolute;left:0;top:0;visibility:hidden;font-size:${EM}px;line-height:1;white-space:pre;contain:layout`
  const jobs = []
  const seen = new Set()
  const add = (kind, t, wd, wg, into) => {
    const el = document.createElement('span')
    el.className = faces[kind]
    el.style.cssText = 'position:absolute;left:0;top:0;white-space:pre'
    el.style.fontVariationSettings = axes(wd, wg)
    el.textContent = t
    box.append(el)
    jobs.push([el, into])
  }
  const table = new Map() // `${kind}|${text}` -> widths[wd][wg]
  const kern = new Map()
  for (const line of texts) {
    const kind = isLatin(line) ? 'latin' : 'plain'
    const list = pieces(line)
    for (const { t } of list) {
      const key = `${kind}|${t}`
      if (seen.has(key)) continue
      seen.add(key)
      const w = WD.map(() => WG.map(() => 0))
      table.set(key, w)
      WD.forEach((wd, i) => {
        if (kind === 'plain' && i) return
        WG.forEach((wg, j) => add(kind, t, kind === 'plain' ? 100 : wd, wg, (px) => (w[i][j] = px / EM)))
      })
    }
    list.forEach(({ t }, i) => {
      const next = list[i + 1]
      const key = next && `${kind}|${t}|${next.t}`
      if (!next || !t.trim() || !next.t.trim() || kern.has(key)) return
      const pair = [0, 0]
      kern.set(key, pair)
      KERN.forEach((wd, j) => add(kind, t + next.t, kind === 'plain' ? 100 : wd, 800, (px) => (pair[j] = px / EM)))
    })
  }
  // the baseline of a line one em tall, for each face
  const base = {}
  for (const kind of ['latin', 'plain']) {
    const el = document.createElement('span')
    el.className = faces[kind]
    el.style.cssText = 'position:absolute;left:0;top:0'
    el.innerHTML = 'H<i style="display:inline-block;width:0;height:0"></i>'
    box.append(el)
    base[kind] = el
  }
  host.append(box)
  for (const [el, into] of jobs) into(parseFloat(getComputedStyle(el).width) || 0) // offsetWidth would round
  for (const kind of ['latin', 'plain']) base[kind] = base[kind].lastChild.offsetTop / EM

  // how far the letters reach above and below the baseline
  const pen = document.createElement('canvas').getContext('2d')
  const family = {}
  for (const kind of ['latin', 'plain']) {
    const el = box.querySelector(`.${CSS.escape(faces[kind])}`)
    if (el) family[kind] = getComputedStyle(el).fontFamily
  }
  const reach = (kind, t) => {
    pen.font = `800 ${EM}px ${family[kind]}`
    const m = pen.measureText(t)
    return [m.actualBoundingBoxAscent / EM, Math.max(0, m.actualBoundingBoxDescent / EM)]
  }
  box.remove()

  const lines = new Map()
  for (const line of new Set(texts)) {
    const kind = isLatin(line) ? 'latin' : 'plain'
    const list = pieces(line).map((p) => ({ ...p, w: table.get(`${kind}|${p.t}`), kern: [0, 0] }))
    list.forEach((p, i) => {
      const pair = list[i + 1] && kern.get(`${kind}|${p.t}|${list[i + 1].t}`)
      if (pair) p.kern = pair.map((w, j) => w - width(p, KERN[j], 800, kind) - width(list[i + 1], KERN[j], 800, kind))
    })
    const [asc, desc] = kind === 'latin' ? [reach(kind, 'H')[0], 0] : reach(kind, line)
    lines.set(line, {
      text: line,
      kind,
      rtl: isRtl(line),
      list,
      asc: asc || 0.7,
      desc,
      base: base[kind],
      marks: kind === 'latin' && /\p{M}/u.test(line.normalize('NFD')), // accents need air above the capitals
    })
  }
  return lines
}

function width(p, wd, wg, kind) {
  const [j, b] = between(WG, wg)
  if (kind === 'plain') return lerp(p.w[0][j], p.w[0][j + 1], b)
  const [i, a] = between(WD, wd)
  return lerp(lerp(p.w[i][j], p.w[i][j + 1], b), lerp(p.w[i + 1][j], p.w[i + 1][j + 1], b), a)
}

// one piece's advance in ems, tightened towards the piece after it
export const advance = (line, p, wd, wg) => width(p, wd, wg, line.kind) + lerp(p.kern[0], p.kern[1], clamp((wd - KERN[0]) / (KERN[1] - KERN[0]), 0, 1.6))

const total = (line, wd, wg) => line.list.reduce((n, p) => n + advance(line, p, wd, wg), 0) || 1

// The axis values from widest to narrowest, as one number from -1 to 2.
const path = (p) => (p < 0 ? [100 - 50 * p, 880 - 20 * p] : p < 1 ? [100 - 50 * p, 880 - 80 * p] : [50, 800 - 260 * (p - 1)])

function solve(f, lo, hi) {
  // f falls from lo to hi; find where it crosses zero
  for (let i = 0; i < 22; i++) {
    const mid = (lo + hi) / 2
    if (f(mid) > 0) lo = mid
    else hi = mid
  }
  return (lo + hi) / 2
}

const STATES = 53
const EDGE = 1.3

// A line set to fill W by H, and what it looks like at every degree of squeeze from -1.3 (spread) to 1.3 (squeezed).
function fit(line, W, H) {
  const reach = line.asc + line.desc
  const plain = line.kind === 'plain'
  let wd = 100
  let wg = 850
  let h
  let span = W
  if (plain) {
    h = (reach * W) / total(line, wd, wg)
    if (h > H) {
      span = Math.min(W, (1.25 * total(line, wd, wg) * H) / reach)
      h = H
    } else h = Math.min(H, h * 1.25)
  } else {
    const need = (reach * W) / H // ems the line may take if it is to be H tall
    const gap = (p) => total(line, ...path(p)) - need
    if (gap(-1) < 0) {
      ;[wd, wg] = path(-1)
      span = Math.min(W, (1.35 * total(line, wd, wg) * H) / reach)
      h = H
    } else if (gap(2) > 0) {
      ;[wd, wg] = path(2)
      h = Math.min(H, ((reach * W) / total(line, wd, wg)) * 1.6)
    } else {
      ;[wd, wg] = path(solve(gap, -1, 2))
      h = H
    }
  }
  const states = []
  for (let i = 0; i < STATES; i++) {
    const s = lerp(-EDGE, EDGE, i / (STATES - 1))
    const g = s > 0 ? lerp(wg, Math.min(wg, 270), Math.min(1, s)) : lerp(wg, 900, Math.min(1, -s))
    let sp
    let hh
    let d = wd
    if (plain) {
      // no width axis: the weight alone moves
      sp = (span * total(line, d, g)) / total(line, d, wg)
      hh = h
    } else {
      sp = span * (s > 0 ? 1 - 0.48 * s : 1 - 0.06 * s)
      hh = h * (s > 0 ? 1 + 0.24 * s : 1 + 0.2 * s)
      const need = (reach * sp) / hh
      // at rest this gives back the width the line was solved with
      d = 200 - solve((x) => total(line, 200 - x, g) - need, 50, 150)
    }
    states.push([d, g, sp / total(line, d, g), hh / reach])
  }
  return { ...line, h, span, states }
}

export function stateAt(line, s, out) {
  const x = ((clamp(s, -EDGE, EDGE) + EDGE) / (2 * EDGE)) * (STATES - 1)
  const i = Math.min(STATES - 2, Math.floor(x))
  const a = line.states[i]
  const b = line.states[i + 1]
  for (let k = 0; k < 4; k++) out[k] = lerp(a[k], b[k], x - i)
  return out
}

// A word past sixteen letters goes on two lines, and so does a name of two parts when the place for it is nearly square.
export function linesOf(text, W, H) {
  const n = letters(text).length
  const two = n > (W / H < 1.9 ? 9 : 16) ? breakInTwo(text) : null
  return two || [text]
}

export function setWord(text, lines, W, H) {
  const list = linesOf(text, W, H).map((t) => lines.get(t))
  const gap = list.length > 1 ? H * 0.035 : 0
  const air = list.map((l) => (l.marks ? 1.24 : 1))
  // a short line gets more of the height than a long one, up to twice as much
  const natural = list.map((l) => 1 / total(l, 75, 800))
  const most = Math.max(...natural)
  const part = natural.map((x) => Math.max(x / most, 0.5))
  const sum = part.reduce((a, b) => a + b, 0)
  let room = H - gap * (list.length - 1)
  const set = []
  // the longest line first: whatever height it cannot use goes to the other
  const order = list.map((_, i) => i).sort((a, b) => part[a] - part[b])
  let left = sum
  for (const i of order) {
    const share = (room * part[i]) / left
    set[i] = fit(list[i], W, share / air[i])
    set[i].air = air[i]
    room -= set[i].h * air[i]
    left -= part[i]
  }
  return { lines: set, gap }
}
