// The headline. Letters are real text; every frame gives each one a place, a width, a height and a weight.
// Between two words the letters close into black bars, the bars are recounted, and they open into the next word.
import { advance, axes, measure, setWord, stateAt } from './measure'
import { breakInTwo } from './words'

const SIZE = 200 // the font size letters are drawn at before scaling
const CLOSE = 170
const COUNT = 150
const OPEN = 180 // the three together are the half second of a change
const lerp = (a, b, t) => a + (b - a) * t
const clamp = (v, a, b) => Math.min(b, Math.max(a, v))
const smooth = (t) => t * t * (3 - 2 * t)
const back = (t) => 1 + 2.2 * (t - 1) ** 3 + 1.2 * (t - 1) ** 2 // eases out a little past the end

// Speed in screens a second to squeeze. Slow is below nought (spread), fast is above (squeezed).
export function squeeze(v) {
  if (v < 0.03) return 0
  if (v < 1) return -Math.sin(Math.PI * v) * 0.95
  return Math.min(1.05, (v - 1) / 2.2)
}

export function createType(host, { texts, faces, css, still, speed }) {
  let W = 0
  let H = 0
  let top = 0
  let lines = null
  let words = [] // one per text: { lines, pieces, bars }
  let bars = [] // the pool of black bars
  let cur = 0
  let next = 0
  let phase = 'wait' // wait, rest, close, count, open
  let c = 1 // how far the current word is closed: 0 letters, 1 bars
  let from = 0 // c when closing began
  let t0 = 0
  let first = true
  let rects = [] // the bars as last drawn
  let begin = []
  let shown = 0 // how many bars are on screen while they are recounted
  let raf = 0
  let last = 0
  let dead = false
  const past = [] // [time, squeeze], so that a pull runs along the word letter by letter
  const st = [0, 0, 0, 0]

  const barWidth = (n) => (first ? Math.max(3, W * 0.006) : clamp((W / n) * 0.42, 3, W * 0.09))
  const slot = (i, n) => {
    const w = barWidth(n)
    return [(W * (i + 0.5)) / n - w / 2, w, top, H - top]
  }

  function addBars(n) {
    while (bars.length < n) {
      const el = document.createElement('i')
      el.className = css.bar
      host.append(el)
      bars.push(el)
    }
  }

  function build() {
    host.replaceChildren()
    bars = []
    words = texts.map((text) => {
      const w = setWord(text, lines, W, H - top)
      const group = document.createElement('div')
      group.className = css.word
      group.hidden = true
      let n = 0
      w.pieces = []
      w.lines.forEach((line) => {
        line.list.forEach((p, i) => {
          if (!p.bars) return
          const el = document.createElement('span')
          el.className = `${css.letter} ${faces[line.kind]}`
          el.textContent = p.t
          el.style.top = `${-line.base * SIZE}px`
          el.style.transformOrigin = `0 ${line.base * SIZE}px`
          group.append(el)
          w.pieces.push({ el, line, p, i, bar: n, s: 0, ds: 0, x: 0, w: 0 })
          n += p.bars
        })
      })
      w.bars = n
      w.el = group
      host.append(group)
      return w
    })
    addBars(Math.max(...words.map((w) => w.bars)))
  }

  function placeBar(i, x, w, y, h) {
    rects[i] = [x, w, y, h]
    const el = bars[i]
    if (w < 0.3) {
      el.style.visibility = 'hidden'
      return
    }
    el.style.visibility = 'visible'
    el.style.transform = `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px) scale(${w.toFixed(2)}, ${h.toFixed(2)})`
  }
  const hideBars = (n) => bars.forEach((el, i) => i >= n && (el.style.visibility = 'hidden'))

  // the current word, closed by c (a function when letters open one after another)
  function drawWord(word, closed) {
    // lines stand on one another from the bottom up, so the upper one is lifted when the lower one grows
    let foot = H
    const tops = []
    for (let l = word.lines.length - 1; l >= 0; l--) {
      const line = word.lines[l]
      let high = 0
      let x = -line.trim
      const mine = word.pieces.filter((q) => q.line === line)
      for (const [k, p] of line.list.entries()) {
        const q = mine.find((m) => m.i === k)
        // a space takes the squeeze of the letter before it
        const s = q ? q.s : mine.findLast((m) => m.i < k)?.s || 0
        stateAt(line, s, st)
        const w = advance(line, p, st[0], st[1]) * st[2]
        if (q) {
          q.x = x
          q.w = w
          q.wd = st[0]
          q.wg = st[1]
          q.sy = st[3]
          high = Math.max(high, st[3] * (line.asc + line.desc))
        }
        x += w
      }
      if (line.rtl) for (const q of mine) q.x = W - q.x - q.w
      tops[l] = foot
      foot -= high * line.air + word.gap
    }
    for (const q of word.pieces) {
      const { line, p } = q
      const e = typeof closed === 'function' ? closed(q) : closed
      const n = p.bars
      const reach = line.asc + line.desc
      const l = word.lines.indexOf(line)
      const y1 = lerp(tops[l], H, e)
      const h = lerp(q.sy * reach, H - top, e)
      let x0 = Infinity
      let x1 = -Infinity
      for (let j = 0; j < n; j++) {
        const at = line.rtl ? n - 1 - j : j
        const S = slot(line.rtl ? word.bars - 1 - (q.bar + j) : q.bar + j, word.bars)
        const bx = lerp(q.x + (q.w * at) / n, S[0], e)
        const bw = Math.max(1, lerp(q.w / n, S[1], e))
        x0 = Math.min(x0, bx)
        x1 = Math.max(x1, bx + bw)
        const ink = bw * smooth(clamp((e - 0.35) / 0.55, 0, 1))
        placeBar(q.bar + j, bx + (bw - ink) / 2, ink, y1 - h, h)
      }
      const fade = n === 1 ? (e > 0.93 ? 0 : 1) : 1 - smooth(clamp((e - 0.25) / 0.5, 0, 1))
      q.el.style.opacity = fade
      if (!fade) continue
      const k = clamp(e, 0, 1)
      const wd = lerp(q.wd, 50, k)
      const wg = lerp(q.wg, 900, k)
      const adv = Math.max(0.05, advance(line, p, wd, wg))
      const sy = h / reach
      q.el.style.fontVariationSettings = line.kind === 'plain' ? `"wght" ${wg.toFixed(0)}` : axes(wd, wg)
      q.el.style.transform = `translate(${x0.toFixed(2)}px, ${(y1 - line.desc * sy).toFixed(2)}px) scale(${((x1 - x0) / adv / SIZE).toFixed(4)}, ${(sy / SIZE).toFixed(4)})`
    }
    hideBars(word.bars)
  }

  const show = (i) => words.forEach((w, k) => (w.el.hidden = k !== i))

  // bars only: from the ones on screen to the next word's
  function drawCount(t) {
    const M = words[next].bars
    const N = begin.length
    const K = Math.max(M, N)
    addBars(K)
    const e = smooth(clamp(t, 0, 1))
    const now = []
    for (let k = 0; k < K; k++) {
      const a = begin[Math.floor((k * N) / K)]
      const b = slot(Math.floor((k * M) / K), M)
      now.push([0, 1, 2, 3].map((z) => lerp(a[z], b[z], e)))
    }
    now.forEach((r, k) => placeBar(k, ...r))
    hideBars(K)
    shown = K
  }

  function step(now, dt) {
    const target = still() ? 0 : squeeze(speed(dt, now))
    past.push([now, target])
    while (past.length > 2 && past[1][0] < now - 400) past.shift()
    let busy = Math.abs(target) > 0.002
    const word = words[cur]
    if (word) {
      let k = 0
      for (const q of word.pieces) {
        const when = now - Math.min(170, k++ * 16)
        let goal = past[0][1]
        for (const [t, v] of past) if (t <= when) goal = v
        const n = Math.max(1, Math.ceil(dt / 0.008))
        for (let i = 0; i < n; i++) {
          // a spring that goes a little past where it is sent
          q.ds += ((goal - q.s) * 190 - q.ds * 14.5) * (dt / n)
          q.s += q.ds * (dt / n)
        }
        if (Math.abs(q.s) > 0.002 || Math.abs(q.ds) > 0.02) busy = true
        else q.s = q.ds = 0
      }
    }
    return busy
  }

  function tick(now) {
    raf = 0
    if (dead || !lines) return
    const dt = clamp((now - last) / 1000, 0.001, 0.05)
    last = now
    let busy = step(now, dt)
    if (still()) {
      // reduced motion: words change by a cut and the axes stay where they are
      cur = next
      phase = 'rest'
      first = false
      for (const q of words[cur].pieces) q.s = q.ds = 0
      show(cur)
      drawWord(words[cur], 0)
      return
    }
    if (phase === 'wait') {
      show(-1)
      const n = words[cur].bars
      for (let i = 0; i < n; i++) placeBar(i, ...slot(i, n))
      hideBars(n)
      if (now - t0 > 420) {
        phase = 'open'
        cur = next
        t0 = now
        show(cur)
      }
      busy = true
    } else if (phase === 'close') {
      const t = (now - t0) / (CLOSE * Math.max(0.15, 1 - from))
      c = lerp(from, 1, clamp(t, 0, 1) ** 1.6)
      drawWord(words[cur], c)
      if (t >= 1) {
        phase = 'count'
        begin = rects.slice(0, words[cur].bars).sort((a, b) => a[0] - b[0])
        shown = begin.length
        show(-1)
        t0 = now
      }
      busy = true
    } else if (phase === 'count') {
      const t = (now - t0) / COUNT
      drawCount(t)
      if (t >= 1) {
        cur = next
        for (const q of words[cur].pieces) q.s = q.ds = 0
        phase = 'open'
        t0 = now
        show(cur)
        drawWord(words[cur], 1)
      }
      busy = true
    } else if (phase === 'open') {
      if (first) {
        // the opening: thin bars stand on the colour, then widen into the name one after another
        const n = words[cur].bars
        const wait = Math.min(45, 420 / n)
        drawWord(words[cur], (q) => 1 - back(clamp((now - t0 - q.bar * wait) / 760, 0, 1)))
        if (now - t0 > 760 + n * wait) {
          phase = 'rest'
          c = 0
          first = false
        }
      } else {
        const t = clamp((now - t0) / OPEN, 0, 1)
        c = 1 - back(t)
        drawWord(words[cur], c)
        if (t >= 1) {
          phase = 'rest'
          c = 0
        }
      }
      busy = true
    } else drawWord(words[cur], 0)
    if (busy) wake()
  }

  function wake() {
    if (raf || dead || !lines) return
    if (performance.now() - last > 100) last = performance.now() - 16
    raf = requestAnimationFrame(tick)
  }

  function size() {
    if (!lines || !host.clientWidth) return
    const w = host.clientWidth
    const h = host.clientHeight
    if (w === W && h === H && words.length) return
    W = w
    H = h
    top = parseFloat(getComputedStyle(host).getPropertyValue('--air')) || 0
    build()
    for (const word of words) {
      for (const line of word.lines) {
        // the side of a letter carries a little space; taken off, the line really runs from edge to edge
        const [wd, , sx] = stateAt(line, 0, [0, 0, 0, 0])
        line.trim = line.kind === 'latin' ? sx * lerp(0.008, 0.032, clamp((wd - 50) / 50, 0, 1)) : 0
        if (line.trim) for (const s of line.states) s[2] *= 1 + (2 * line.trim) / line.span
      }
    }
    rects = []
    if (phase !== 'wait') {
      cur = next
      phase = 'rest'
      first = false
      c = 0
      show(cur)
    }
    wake()
  }

  return {
    // read the letters again: at the start, and when a font arrives late
    read() {
      if (dead) return
      const all = new Set()
      for (const t of texts) {
        all.add(t)
        for (const x of breakInTwo(t) || []) all.add(x)
      }
      lines = measure(host, faces, [...all])
      if (phase === 'wait') t0 = performance.now()
      W = 0
      size()
    },
    size,
    wake,
    go(i) {
      if (i === next) return
      next = i
      if (still() || phase === 'wait' || phase === 'count' || phase === 'close') {
        if (phase === 'count') {
          begin = rects.slice(0, shown || begin.length).sort((a, b) => a[0] - b[0])
          t0 = performance.now()
        }
        return wake()
      }
      if (first) {
        first = false
        c = 0.5
      }
      from = clamp(c, 0, 1)
      phase = 'close'
      t0 = performance.now()
      wake()
    },
    // a small pull, when only the facts below have changed
    nudge() {
      if (still() || phase !== 'rest') return
      for (const q of words[cur].pieces) q.ds += 5
      wake()
    },
    stop() {
      dead = true
      cancelAnimationFrame(raf)
      host.replaceChildren()
    },
  }
}
