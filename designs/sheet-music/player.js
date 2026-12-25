// Keeps time. The cursor stands at `t`, counted in bars; the pen writes one bar ahead of it, and what it
// has written stays. Everything on the strip that moves is moved from here, outside React.
import { outline } from './glyphs.js'
import { pitch } from './music.js'

const clamp = (n, a, b) => Math.max(a, Math.min(b, n))
const LEAD = 1 // bars the pen is ahead
const OPENING = 0.42 // bars a second for the very first one: the clef is worth watching

// Shows the first part (0 to 1) of one stroke, and says where its end is.
export function write(el, p, part) {
  el.style.visibility = part > 0 ? '' : 'hidden'
  if (part <= 0) return [p.x ?? p.x1 ?? p.pts[0][0], p.y ?? p.y1 ?? p.pts[0][1]]
  if (p.k === 'line') {
    const x = p.x1 + (p.x2 - p.x1) * part
    const y = p.y1 + (p.y2 - p.y1) * part
    el.setAttribute('x2', x)
    el.setAttribute('y2', y)
    return [x, y]
  }
  if (p.k === 'beam') {
    el.setAttribute('d', beamPath(p, part))
    return [p.x1 + (p.x2 - p.x1) * part, p.y1 + (p.y2 - p.y1) * part]
  }
  if (p.k === 'stroke') {
    const { d, tip } = outline(p.pts, part)
    el.setAttribute('d', d)
    return tip
  }
  if (p.k === 'head') el.setAttribute('transform', headAt(p, 0.35 + 0.65 * part))
  else if (p.k === 'dot') el.setAttribute('r', p.r * part)
  else el.style.opacity = part
  return [p.x + (p.k === 'word' ? part * p.text.length * p.size * 0.42 : 0), p.y]
}
export const headAt = (p, grow = 1) => `translate(${p.x.toFixed(2)} ${p.y}) scale(${(p.s * grow).toFixed(3)})`
export function beamPath(p, part = 1) {
  const x = p.x1 + (p.x2 - p.x1) * part
  const y = p.y1 + (p.y2 - p.y1) * part
  const h = p.up ? p.h : -p.h
  return `M${p.x1.toFixed(2)} ${p.y1.toFixed(2)}L${x.toFixed(2)} ${y.toFixed(2)}v${h}L${p.x1.toFixed(2)} ${(p.y1 + h).toFixed(2)}Z`
}

export function createPlayer(score, tell) {
  const total = score.bars.length
  const live = new Map() // bars on the page: index -> { g, shown }
  let geo, view, nodes, sound
  let t = 0
  let pen = 0
  let cam = 0
  let playing = false
  let follow = true
  let reduced = false
  let frame = 0
  let before = 0
  let told = -1
  let heard = 0
  let started = false
  let lit = []
  let litKey = ''

  const bpm = (b) => score.parts[score.bars[clamp(b, 0, total - 1)].part].bpm
  const where = () => (reduced && t < total ? Math.floor(t + 1e-6) : t)

  function xAt(time) {
    if (time >= total) return geo.bars[total - 1].x + geo.bars[total - 1].width + 8
    const b = Math.floor(time)
    const bar = geo.bars[b]
    const at = (time - b) * 16
    const { anchors } = bar
    let i = anchors.length - 1
    while (i > 0 && anchors[i][0] > at) i--
    const [t0, x0] = anchors[i]
    const next = anchors[i + 1] || [16, bar.width + (geo.bars[b + 1] ? geo.bars[b + 1].anchors[0][1] : 0)]
    return bar.x + x0 + ((next[1] - x0) * (at - t0)) / (next[0] - t0)
  }

  function paintBar(index, entry) {
    const part = clamp(pen - index, 0, 1)
    if (entry.shown === part) return
    const { ink, long, x } = geo.bars[index]
    entry.g.style.visibility = part ? 'visible' : 'hidden'
    if (!part) {
      entry.shown = 0
      return
    }
    const now = part * long
    // strokes finished last time need no second look
    const was = entry.shown === undefined || entry.shown > part || !entry.shown ? -1 : entry.shown * long
    for (let i = 0; i < ink.length; i++) {
      const p = ink[i]
      if (p.to < was) continue
      if (was >= 0 && p.from > now) break
      const tip = write(entry.g.children[i], p, part === 1 ? 1 : clamp((now - p.from) / (p.to - p.from), 0, 1))
      if (now >= p.from && now <= p.to + 2) nodes.nib.style.translate = `${x + tip[0]}px ${tip[1]}px`
    }
    entry.shown = part
  }

  // The words being sung turn red.
  function light() {
    const time = where()
    const b = Math.floor(time)
    const g = live.get(b)?.g
    const words = ['upper', 'lower'].map((s) => {
      const now = score.bars[b]?.[s]?.words.filter((w) => w.at <= (time - b) * 16 + 0.01).pop()
      return now ? `${s}${now.at}` : ''
    })
    const key = !g || (!playing && t === 0) ? '' : `${b} ${words}`
    if (key === litKey && (!key || lit.every((el) => el.isConnected))) return
    litKey = key
    lit.forEach((el) => el.removeAttribute('data-now'))
    lit = key ? words.map((w) => w && g.querySelector(`[data-sung="${w}"]`)).filter(Boolean) : []
    lit.forEach((el) => el.setAttribute('data-now', ''))
  }

  // Sends the notes of the next moment to the sound, at their exact time.
  function strike() {
    const ahead = Math.min(total, t + (0.14 * bpm(Math.floor(t))) / 240)
    for (let b = Math.floor(heard); b < Math.min(total, Math.ceil(ahead + 0.001)); b++) {
      for (const s of score.two ? ['upper', 'lower'] : ['upper']) {
        const { notes } = score.bars[b][s]
        notes.forEach((n, i) => {
          const at = b + n.at / 16
          if (!n.degs || at < heard || at >= ahead || notes[i - 1]?.tie) return
          const beat = 60 / bpm(b) / 4
          const len = n.len + (n.tie ? notes[i + 1].len : 0)
          for (const d of n.degs) sound.play(pitch(score.key, s === 'upper', d), (at - t) * 16 * beat, len * beat, n.accent, s === 'lower')
        })
      }
    }
    heard = Math.max(heard, ahead)
  }

  function goal() {
    const x = xAt(where()) * view.k
    const home = xAt(0) * view.k
    const eye = view.w * (view.pocket ? 0.42 : 0.5)
    const hold = eye + Math.max(0, home - eye) * clamp(1 - t / 4, 0, 1)
    const most = nodes.strip.scrollWidth - view.w
    if (reduced) {
      const on = x - cam
      return clamp(on > view.w * 0.1 && on < view.w * 0.72 ? cam : t === 0 ? 0 : x - view.w * 0.16, 0, most)
    }
    return clamp(t >= total ? most : x - hold, 0, most)
  }

  function draw(still) {
    for (const [i, entry] of live) paintBar(i, entry)
    nodes.cursor.style.translate = `${xAt(where())}px 0`
    light()
    if (!still && follow) {
      const to = goal()
      cam = to
      nodes.strip.scrollLeft = cam
    }
  }

  function tick(now) {
    const dt = Math.min(0.1, (now - before) / 1000)
    before = now
    frame = 0
    if (playing) {
      const pace = bpm(Math.floor(t)) / 240
      // the cursor never overtakes the pen
      t = Math.max(t, Math.min(t + dt * pace, pen >= total ? total : pen - 0.06))
      if (sound) strike()
      if (t >= total) {
        t = total
        playing = false
        tell({ playing: false })
      }
    }
    // at rest it finishes the bar it is in
    const to = Math.min(total, playing ? t + LEAD : Math.ceil(t + LEAD - 1e-4))
    let writing = false
    if (pen < to) {
      const gap = to - pen
      if (gap > 2.4) pen = to - 2.4 // bars passed over are simply there
      const rate = pen < 1 && t < 1 ? OPENING : Math.max(bpm(Math.floor(pen)) / 240, Math.min(gap, 2.4) * 2.6)
      pen = Math.min(to, pen + rate * dt)
      if (to - pen < 0.002) pen = to
      writing = true
    }
    nodes.nib.dataset.on = writing && !reduced ? 'yes' : 'no'
    for (const [i, entry] of live) paintBar(i, entry)
    nodes.cursor.style.translate = `${xAt(where())}px 0`
    light()
    let moving = false
    if (follow) {
      const aim = goal()
      const off = aim - cam
      cam = reduced || Math.abs(off) < 0.3 ? aim : cam + off * (1 - Math.exp(-dt * 5))
      moving = Math.abs(aim - cam) > 0.3
      if (Math.abs(nodes.strip.scrollLeft - cam) > 0.05) {
        nodes.strip.scrollLeft = cam
        nodes.moved()
      }
    }
    report()
    if (playing || writing || moving) wake()
    else nodes.nib.dataset.on = 'no'
  }
  function report() {
    const b = Math.min(total, Math.floor(t + 1e-6))
    const inked = Math.ceil(pen)
    if (told === b * 10000 + inked) return
    told = b * 10000 + inked
    tell({ bar: b, inked })
  }
  function wake() {
    if (frame || !started) return
    frame = requestAnimationFrame(tick)
  }
  const run = () => {
    before = performance.now()
    wake()
  }

  return {
    get time() {
      return t
    },
    get playing() {
      return playing
    },
    start(calm) {
      reduced = calm
      if (calm) pen = total
      started = true
      draw(true)
      report()
      run()
    },
    place(g, v, n) {
      ;[geo, view, nodes] = [g, v, n]
      for (const entry of live.values()) entry.shown = undefined
      draw(!started)
    },
    mount(bar, g) {
      const { index } = bar
      const entry = { g, shown: undefined }
      live.set(index, entry)
      // after a change of size the bars arrive before the plan they belong to; they are painted when it comes
      if (geo?.bars[index] === bar) paintBar(index, entry)
      return () => live.get(index) === entry && live.delete(index)
    },
    play(on) {
      if (on && t >= total) t = 0
      playing = on
      heard = t
      follow = true
      tell({ playing: on })
      run()
    },
    seek(to) {
      t = clamp(to, 0, total)
      heard = t
      follow = true
      cam = nodes.strip.scrollLeft
      run()
    },
    // the visitor moves the page by hand: leave it where they put it
    hold(go) {
      follow = go
      cam = nodes.strip.scrollLeft
      if (go) run()
    },
    voice(s) {
      sound = s
      heard = t
    },
    stop() {
      cancelAnimationFrame(frame)
      frame = 0
      started = false
      playing = false
    },
  }
}
