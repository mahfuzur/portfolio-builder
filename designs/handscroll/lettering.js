// Writes a name with a brush. The letters are the typeface's own, in the person's own script: nothing is invented.
// Each letter is thinned to the line a brush tip would follow, the line is cut into strokes, and the strokes
// are gone over in order, pressing harder on the way down and lifting at the end.
import { clamp, drift } from './ink'

const N8 = [[0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1]]

// Zhang and Suen's thinning: peels a shape until one line of pixels is left.
function skeleton(ink, w, h) {
  const px = Uint8Array.from(ink)
  const off = N8.map(([x, y]) => y * w + x)
  for (let changed = true, round = 0; changed && round < 90; round++) {
    changed = false
    for (let half = 0; half < 2; half++) {
      const gone = []
      for (let y = 1; y < h - 1; y++) {
        for (let i = y * w + 1; i < y * w + w - 1; i++) {
          if (!px[i]) continue
          let n = 0
          let turns = 0
          for (let k = 0; k < 8; k++) {
            const a = px[i + off[k]]
            n += a
            if (!a && px[i + off[(k + 1) % 8]]) turns++
          }
          if (n < 2 || n > 6 || turns !== 1) continue
          const [t, r, b, l] = [px[i + off[0]], px[i + off[2]], px[i + off[4]], px[i + off[6]]]
          if (half ? t * r * l || t * b * l : t * r * b || r * b * l) continue
          gone.push(i)
        }
      }
      for (const i of gone) px[i] = 0
      if (gone.length) changed = true
    }
  }
  return px
}

// How far each pixel is from the edge of its letter: the radius of the brush there.
function depth(ink, w, h) {
  const d = new Float32Array(w * h)
  for (let i = 0; i < d.length; i++) d[i] = ink[i] ? 1e4 : 0
  const pass = (list, from, to, step) => {
    for (let i = from; i !== to; i += step) {
      if (!d[i]) continue
      for (const [o, c] of list) d[i] = Math.min(d[i], (d[i + o] ?? 0) + c)
    }
  }
  pass([[-1, 1], [-w, 1], [-w - 1, 1.41], [-w + 1, 1.41]], 0, d.length, 1)
  pass([[1, 1], [w, 1], [w + 1, 1.41], [w - 1, 1.41]], d.length - 1, -1, -1)
  return d
}

function strokesOf(line, w, h) {
  const seen = new Uint8Array(w * h)
  const near = (i) => N8.map(([x, y]) => i + y * w + x).filter((j) => line[j])
  const cells = []
  for (let i = w + 1; i < w * h - w - 1; i++) if (line[i]) cells.push(i)
  const knot = (i) => near(i).length > 2
  const xy = (i) => [i % w, Math.floor(i / w)]
  const parts = []
  const walk = (start, next) => {
    const path = [start, next]
    seen[next] = 1
    let here = next
    while (!knot(here)) {
      const on = near(here).filter((j) => j !== path.at(-2) && (!seen[j] || knot(j)) && !path.slice(-4).includes(j))
      if (!on.length) break
      const j = on.find(knot) ?? on[0]
      path.push(j)
      if (knot(j)) break
      seen[j] = 1
      here = j
    }
    return path
  }
  // from every loose end and every crossing first, then the closed rings that have neither
  for (const i of cells) {
    const n = near(i)
    if (n.length === 2) continue
    if (n.length < 2) {
      if (seen[i]) continue
      seen[i] = 1
      if (!n.length) parts.push([i, i])
    }
    for (const j of n) if (!seen[j] && !knot(j)) parts.push(walk(i, j))
  }
  for (const i of cells) {
    if (seen[i] || knot(i)) continue
    seen[i] = 1
    const j = near(i).find((q) => !seen[q])
    if (j !== undefined) parts.push([...walk(i, j), i])
  }
  let list = parts.map((p) => p.map(xy))
  // where strokes meet, the one that runs straight on is the same stroke
  const dir = (p, end) => {
    const q = end ? p.slice().reverse() : p
    const far = q[Math.min(q.length - 1, 7)]
    const l = Math.hypot(far[0] - q[0][0], far[1] - q[0][1]) || 1
    return [(far[0] - q[0][0]) / l, (far[1] - q[0][1]) / l]
  }
  for (let round = 0; round < 60; round++) {
    let best = null
    for (let a = 0; a < list.length; a++) {
      for (let b = a + 1; b < list.length; b++) {
        for (const ea of [0, 1]) {
          for (const eb of [0, 1]) {
            const p = ea ? list[a].at(-1) : list[a][0]
            const q = eb ? list[b].at(-1) : list[b][0]
            if (Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1]) > 4) continue
            if (list[a].length < 4 || list[b].length < 4) continue
            const [u, v] = [dir(list[a], ea), dir(list[b], eb)]
            const straight = -(u[0] * v[0] + u[1] * v[1])
            if (straight > 0.72 && (!best || straight > best.straight)) best = { a, b, ea, eb, straight }
          }
        }
      }
    }
    if (!best) break
    const A = best.ea ? list[best.a] : list[best.a].slice().reverse()
    const B = best.eb ? list[best.b].slice().reverse() : list[best.b]
    list = list.filter((_, i) => i !== best.a && i !== best.b)
    list.push([...A, ...B])
  }
  return list
}

// A running average, so that neither the line nor the width of the brush shakes.
const steady = (list, wide) =>
  list.map((_, i) => {
    const part = list.slice(Math.max(0, i - wide), i + wide + 1).sort((a, b) => a - b)
    return part[Math.floor((part.length - 1) * 0.4)]
  }).map((_, i, all) => {
    const part = all.slice(Math.max(0, i - wide), i + wide + 1)
    return part.reduce((a, b) => a + b, 0) / part.length
  })
const soften = (pts) =>
  pts.map((_, i) => {
    let [x, y, n] = [0, 0, 0]
    const reach = Math.min(5, i, pts.length - 1 - i)
    for (let k = -reach; k <= reach; k++) {
      x += pts[i + k][0]
      y += pts[i + k][1]
      n++
    }
    return [x / n, y / n]
  })

// words: [{ text, x, y }] in the order they are written, in CSS pixels on the canvas. Returns a function of time, 0 to 1.
export function letterer(canvas, words, { font, size, ratio, colour, rtl, middle }) {
  const ctx = canvas.getContext('2d')
  const W = canvas.width
  const H = canvas.height
  const sheet = document.createElement('canvas')
  const shown = document.createElement('canvas')
  sheet.width = shown.width = W
  sheet.height = shown.height = H
  const s = sheet.getContext('2d')
  const m = shown.getContext('2d')
  const small = 84 / size // the size at which letters are studied
  const all = []

  for (const word of words) {
    const set = (c, k) => {
      c.font = `${size * k}px ${font}`
      c.textBaseline = middle ? 'middle' : 'alphabetic'
      c.textAlign = middle ? 'center' : 'start'
      c.direction = rtl ? 'rtl' : 'ltr'
    }
    const probe = document.createElement('canvas')
    let p = probe.getContext('2d', { willReadFrequently: true })
    set(p, small)
    const wide = Math.ceil(p.measureText(word.text).width) + 60
    const tall = Math.ceil(84 * 2.4)
    if (wide > 6000) continue
    probe.width = wide
    probe.height = tall
    p = probe.getContext('2d', { willReadFrequently: true })
    set(p, small)
    const ox = middle ? wide / 2 : rtl ? wide - 30 : 30
    const oy = middle ? tall / 2 : 84 * 1.45
    p.fillText(word.text, ox, oy)
    const data = p.getImageData(0, 0, wide, tall).data
    const ink = new Uint8Array(wide * tall)
    for (let i = 0; i < ink.length; i++) ink[i] = data[i * 4 + 3] > 110 ? 1 : 0
    const far = depth(ink, wide, tall)
    const place = ([x, y]) => [((x - ox) / small + word.x) * ratio, ((y - oy) / small + word.y) * ratio]
    const found = strokesOf(skeleton(ink, wide, tall), wide, tall)
      .map((path) => {
        const rad = path.map(([x, y]) => far[y * wide + x])
        return { path: soften(path), rad: steady(rad, 9), left: Math.min(...path.map((q) => q[0])), right: Math.max(...path.map((q) => q[0])) }
      })
      .filter((q) => q.path.length > Math.max(...q.rad) * 1.15 || q.path.length <= 3)
    // letters that touch are one group; groups go in reading order, strokes in a group from the top
    found.sort((a, b) => a.left - b.left)
    const groups = []
    for (const q of found) {
      const g = groups.find((e) => q.left < e.right - 5 && q.right > e.left + 5)
      if (g) {
        g.list.push(q)
        g.left = Math.min(g.left, q.left)
        g.right = Math.max(g.right, q.right)
      } else groups.push({ left: q.left, right: q.right, list: [q] })
    }
    groups.sort((a, b) => (rtl ? b.right - a.right : a.left - b.left))
    const side = rtl ? -1 : 1
    for (const g of groups) {
      for (const q of g.list) {
        const [a, b] = [q.path[0], q.path.at(-1)]
        if (a[1] + side * a[0] * 0.55 > b[1] + side * b[0] * 0.55) {
          q.path.reverse()
          q.rad.reverse()
        }
      }
      g.list.sort((a, b) => a.path[0][1] + side * a.path[0][0] * 0.7 - (b.path[0][1] + side * b.path[0][0] * 0.7))
      for (const q of g.list) all.push({ pts: q.path.map(place), rad: q.rad.map((v) => (v / small) * ratio), n: q.path.length })
    }
    set(s, ratio)
    s.fillStyle = colour
    s.fillText(word.text, word.x * ratio, word.y * ratio)
  }
  if (!all.length) return null

  // go over every letter with the brush: a full stroke down, a light one across, a lifted end
  s.fillStyle = colour
  const widths = all.flatMap((q) => q.rad).sort((a, b) => a - b)
  const usual = widths[widths.length >> 1]
  const dense = words.some((x) => /[\p{Script=Han}\p{Script=Hangul}]/u.test(x.text))
  for (const [j, q] of all.entries()) {
    const { pts, rad } = q
    const last = pts.length - 1
    for (let i = 0; i <= last; i++) {
      const [x, y] = pts[i]
      const a = pts[Math.max(0, i - 6)]
      const b = pts[Math.min(last, i + 6)]
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1
      const down = Math.max(0, (b[1] - a[1]) / l)
      const t = last ? i / last : 0
      // heavier on the way down, light across, a foot where it is set down, a point where it leaves
      const swell = 0.62 * down * Math.sin(Math.PI * clamp(t * 0.8 + 0.18)) + 0.26 * clamp(1 - i / 11) - 0.3 * clamp(1 - (last - i) / 14) * (last > 24 ? 1 : 0) + 0.06 * drift(i * 0.07 + j * 7)
      const press = 0.98 + swell * (dense ? 0.45 : 1)
      s.beginPath()
      const wide = Math.min(rad[i], usual * 1.06) * press
      s.ellipse(x, y, wide, wide * 0.84, -0.7, 0, 7)
      s.fill()
    }
  }
  // where the brush was moving fast its hairs part and the paper shows through
  s.globalCompositeOperation = 'destination-out'
  s.lineCap = 'round'
  for (const [j, q] of all.entries()) {
    const last = q.pts.length - 1
    if (last < 26) continue
    for (let hair = 0; hair < 4; hair++) {
      const o = (hair - 1.5) * 0.44
      s.lineWidth = Math.max(0.5, q.rad[last >> 1] * 0.13)
      s.strokeStyle = 'rgba(0,0,0,.62)'
      s.beginPath()
      let open = false
      for (let i = Math.floor(last * 0.42); i < last * 0.95; i++) {
        const [x, y] = q.pts[i]
        const [u, v] = q.pts[Math.min(last, i + 2)]
        const l = Math.hypot(u - x, v - y) || 1
        const on = drift(i * 0.13 + hair * 31 + j * 11) > 0.42
        const px = x - ((v - y) / l) * q.rad[i] * o
        const py = y + ((u - x) / l) * q.rad[i] * o
        if (on && open) s.lineTo(px, py)
        else if (on) s.moveTo(px, py)
        open = on
      }
      s.stroke()
    }
  }

  const gap = 9
  const total = all.reduce((n, q) => n + q.n + gap, 0)
  let sum = 0
  for (const q of all) {
    q.from = sum / total
    q.to = (sum + q.n) / total
    q.done = 0
    sum += q.n + gap
  }
  m.lineCap = 'round'
  m.lineJoin = 'round'
  return (time) => {
    const t = clamp(time)
    ctx.clearRect(0, 0, W, H)
    if (t >= 1) return ctx.drawImage(sheet, 0, 0)
    for (const q of all) {
      if (t <= q.from || q.done >= q.pts.length - 1) continue
      const to = Math.round(clamp((t - q.from) / (q.to - q.from)) * (q.pts.length - 1))
      m.beginPath()
      for (let i = q.done; i <= to; i++) m.lineTo(q.pts[i][0], q.pts[i][1] + (i === q.done ? 0.01 : 0))
      m.lineWidth = Math.max(...q.rad) * 3.3
      m.stroke()
      q.done = to
    }
    ctx.drawImage(shown, 0, 0)
    ctx.globalCompositeOperation = 'source-in'
    ctx.drawImage(sheet, 0, 0)
    ctx.globalCompositeOperation = 'source-over'
  }
}
