// The film transport. One number, `pos`, says which frame is under the lens (2.5 is halfway between
// the third and the fourth); the glass, the strip and the crank are all drawn from it. Nothing runs
// while the film stands still.

const HAIR = 0.035 // how far the film runs past a frame before it backs up
const FOCUS = 300 // ms to sharpen
const HELD = 210 // ms without movement before a held film pulls itself into place
const clamp = (v, a, b) => Math.max(a, Math.min(b, v))
const ease = (t) => 1 - (1 - t) ** 3

export function createFilm({ screen, strip, colours, dir, onIndex, onRest, onMove, onCrank, tileOf, titleOf }) {
  const glass = screen.getContext('2d', { alpha: false })
  const film = strip.getContext('2d')
  let W = 1
  let H = 1
  let SW = 1
  let SH = 1
  let density = 1
  let thumb = { w: 100, h: 70, pitch: 110 }
  let n = 1
  let pos = 0
  let v = 0 // frames per second
  let mode = 'rest' // rest, drag, wind, back, focus, load
  let target = 0
  let pull = 10
  let hair = 0
  let origin = 0
  let since = 0 // when the present mode began
  let moved = 0 // when the hand last moved the film
  let shown = 0
  let raf = 0
  let last = 0
  let still = false
  let load = null
  let crank = 0
  const samples = [] // the hand's recent positions, for its speed on release

  /* ---- drawing ---- */
  function drawGlass(smear) {
    if (!glass) return
    const count = clamp(Math.ceil(smear / 14) + 1, smear > 1 ? 3 : 1, 11)
    const a = Math.floor(pos) - 1
    for (let k = 0; k < count; k++) {
      const off = count > 1 ? (k / (count - 1) - 0.5) * smear : 0
      glass.globalAlpha = 1 / (k + 1)
      for (let i = a; i <= a + 3; i++) {
        const x = Math.round((dir * (i - pos) * W + off) * 2) / 2
        if (x > W || x < -W) continue
        const t = i >= 0 && i < n ? tileOf(i) : null
        if (t) glass.drawImage(t.canvas, x, 0, W, H)
        else {
          glass.fillStyle = colours.film
          glass.fillRect(x, 0, W + 1, H)
        }
      }
    }
    // headlines are heavy enough to be read as they pass
    if (smear > 24) {
      glass.globalCompositeOperation = 'darken'
      glass.globalAlpha = 0.5
      for (let i = a; i <= a + 3; i++) {
        const t = i >= 0 && i < n ? tileOf(i) : null
        if (!t?.head) continue
        const { x, y, w, h } = t.head
        const at = dir * (i - pos) * W + x
        if (at > W || at + w < 0 || w < 2 || h < 2) continue
        for (const o of [-0.06, 0.06]) glass.drawImage(t.canvas, x, y, w, h, at + smear * o, y, w, h)
      }
      glass.globalCompositeOperation = 'source-over'
    }
    glass.globalAlpha = 1
  }

  function drawLeader(shift, smear) {
    glass.globalAlpha = 1
    glass.fillStyle = colours.leader
    glass.fillRect(0, 0, W, H)
    const step = W * 0.36
    const r = Math.min(W, H) * 0.055
    glass.fillStyle = '#fff'
    const passes = clamp(Math.ceil(smear / 9), 1, 8)
    glass.globalAlpha = 1 / passes ** 0.7
    for (let p = 0; p < passes; p++) {
      const off = passes > 1 ? (p / (passes - 1) - 0.5) * smear : 0
      for (let x = -step + (((shift + off) % step) + step) % step; x < W + step; x += step)
        for (const y of [0.17, 0.5, 0.83]) {
          glass.beginPath()
          glass.arc(x + (y === 0.5 ? step / 2 : 0), H * y, r, 0, 7)
          glass.fill()
        }
    }
    glass.globalAlpha = 1
  }

  function drawStrip(slide = 0) {
    if (!film) return
    film.setTransform(density, 0, 0, density, 0, 0)
    film.clearRect(0, 0, SW, SH)
    const { w, h, pitch } = thumb
    const y = (SH - h) / 2
    const mid = SW / 2 + slide * dir
    const left = mid + dir * (0 - pos) * pitch
    const right = mid + dir * (n - 1 - pos) * pitch
    const from = Math.min(left, right) - pitch / 2
    const to = Math.max(left, right) + pitch / 2
    // clear leader at both ends, dark film between them
    film.fillStyle = colours.leader
    film.globalAlpha = 0.34
    film.fillRect(0, 2, SW, SH - 4)
    film.globalAlpha = 1
    film.fillStyle = colours.film
    film.fillRect(from, 2, to - from, SH - 4)
    const p = SH > 90 ? 13 : 11
    const hw = p * 0.46
    const hh = SH > 90 ? 7 : 5
    const start = ((((mid - dir * pos * pitch) % p) + p) % p) - p
    film.fillStyle = colours.gate
    for (let x = start; x < SW + p; x += p) {
      film.fillRect(x, 6, hw, hh)
      film.fillRect(x, SH - 6 - hh, hw, hh)
    }
    // what somebody wrote on the leader
    film.fillStyle = colours.film
    film.globalAlpha = 0.85
    film.textBaseline = 'middle'
    film.font = `600 ${SH > 90 ? 24 : 19}px ${colours.face}`
    if ('letterSpacing' in film) film.letterSpacing = '2px'
    const [long, short] = titleOf()
    const room = SW / 2 - pitch / 2 - 60 // beside the first frame, when that is under the lens
    const write = (words, less, x, align) => {
      film.textAlign = align
      film.fillText(film.measureText(words).width < room ? words : less, x, SH / 2 + 1)
    }
    write(long, short, left - dir * (pitch / 2 + 22), dir > 0 ? 'right' : 'left')
    write('END OF REEL', 'END', right + dir * (pitch / 2 + 22), dir > 0 ? 'left' : 'right')
    film.globalAlpha = 1
    film.imageSmoothingQuality = 'high'
    const near = Math.round(pos)
    for (let i = 0; i < n; i++) {
      const x = mid + dir * (i - pos) * pitch - w / 2
      if (x > SW || x + w < 0) continue
      const t = tileOf(i)
      if (t) film.drawImage(t.canvas, t.page.x, t.page.y, t.page.w, t.page.h, x, y, w, h)
      else {
        film.fillStyle = colours.page
        film.fillRect(x, y, w, h)
      }
      // only the frame over the lamp is lit
      const lit = clamp(1 - Math.abs(i - pos), 0, 1)
      film.fillStyle = `rgba(12,13,12,${(0.5 * (1 - lit)).toFixed(3)})`
      film.fillRect(x, y, w, h)
      if (i === near && mode === 'rest') {
        film.fillStyle = 'rgba(240,167,58,0.1)'
        film.fillRect(x, y, w, h)
      }
    }
  }

  const speed = () => clamp(((Math.abs(v) * W) / 1000) * 30, 0, W * 0.8)

  /* ---- time ---- */
  function index() {
    const i = clamp(Math.round(pos), 0, n - 1)
    if (i !== shown) {
      shown = i
      onIndex(i)
    }
  }

  function turn(delta) {
    if (!delta) return
    crank += clamp(delta * 360, -40, 40)
    onCrank(crank * dir)
  }

  function begin() {
    if (!raf) {
      last = 0
      raf = requestAnimationFrame(tick)
    }
    if (mode !== 'rest') onMove(true)
  }

  function set(next, now = performance.now()) {
    mode = next
    since = now
  }

  // a critically damped pull towards a place, in small steps so that a slow machine draws the same curve
  function spring(to, w, dt) {
    for (let left = dt; left > 0; left -= 0.004) {
      const h = Math.min(0.004, left)
      v += (w * w * (to - pos) - 2 * w * v) * h
      pos += v * h
    }
  }

  function settle(now) {
    pos = target
    v = 0
    set('focus', now)
  }

  function tick(now) {
    raf = 0
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 0.016
    last = now
    const before = pos
    let smear = speed()

    if (mode === 'load') return ticking(now)
    if (mode === 'drag') {
      // the speed fades when the hand stops, and then the nearest frame pulls itself in
      const quiet = now - moved
      if (quiet > 40) v *= 0.8
      if (quiet > HELD) release(true)
    } else if (mode === 'wind') {
      spring(target + hair, pull, dt)
      if (Math.abs(target + hair - pos) < 0.011 && Math.abs(v) < 0.5) set('back', now)
    } else if (mode === 'back') {
      spring(target, 27, dt)
      if (Math.abs(target - pos) < 0.003 && Math.abs(v) < 0.12) settle(now)
    }
    if (before !== pos) turn(pos - before)
    index()

    if (mode === 'focus') {
      const t = clamp((now - since) / FOCUS, 0, 1)
      drawGlass(9 * (1 - ease(t)))
      screen.style.opacity = String(1 - t * t)
      drawStrip()
      if (t >= 1) return stop()
    } else {
      smear = Math.max(speed(), 9)
      screen.style.opacity = '1'
      screen.style.visibility = 'visible'
      drawGlass(smear)
      drawStrip()
    }
    raf = requestAnimationFrame(tick)
  }

  function stop() {
    set('rest')
    v = 0
    screen.style.visibility = 'hidden'
    drawStrip()
    onMove(false)
    onRest(shown)
  }

  /* ---- threading another reel: white, a leader with punched holes, and the first frame drops in ---- */
  const FADE = 140
  const WHITE = 210
  const LEADER = 560
  const DROP = 400
  function ticking(now) {
    const t = now - since
    screen.style.opacity = String(clamp(t / FADE, 0, 1))
    screen.style.visibility = 'visible'
    if (t < WHITE) {
      glass.globalAlpha = 1
      glass.fillStyle = '#fbfbf0'
      glass.fillRect(0, 0, W, H)
      drawStrip(-(t / WHITE) * SW)
    } else {
      if (!load.swapped) {
        load.swapped = true
        load.swap()
      }
      // the leader keeps running until the new frames have been painted
      if (!load.ready && t > WHITE + LEADER - 40 && t < 2500) since += 16
      const u = clamp((t - WHITE) / LEADER, 0, 1)
      const run = W * 2.6 * ease(u)
      const rate = W * 0.13 * (1 - u) ** 2
      drawLeader(-dir * run, rate)
      const d = clamp((t - WHITE - LEADER) / DROP, 0, 1)
      if (d > 0 && load.ready) {
        const back = 1 + 2.2 * (d - 1) ** 3 + 1.2 * (d - 1) ** 2 // runs past by a hair
        const y = -H * (1 - back)
        const tile = tileOf(clamp(Math.round(pos), 0, n - 1))
        const ghosts = d < 0.6 ? 4 : 1
        for (let k = 0; k < ghosts; k++) {
          glass.globalAlpha = 1 / (k + 1)
          if (tile) glass.drawImage(tile.canvas, 0, y - k * 14 * (1 - d), W, H)
        }
        glass.globalAlpha = 1
      }
      turn(0.05 * (1 - d))
      if (load.ready) drawStrip(SW * (1 - ease(clamp((t - WHITE) / (LEADER + DROP * 0.7), 0, 1))))
      if (d >= 1) {
        load = null
        target = pos
        settle(now)
      }
    }
    raf = requestAnimationFrame(tick)
  }

  /* ---- the hand ---- */
  function release(held = false) {
    if (mode !== 'drag') return
    const far = pos - origin
    // a slow pull lands where it was let go; a flick carries further the faster it is
    const throwing = held ? 0 : v
    let to = Math.round(pos + throwing * clamp(0.08 + (Math.abs(throwing) - 4) * 0.05, 0.08, 0.6))
    // a short pull is still one frame
    if (to === Math.round(origin) && Math.abs(far) > 0.1) to = Math.round(origin) + Math.sign(far)
    wind(clamp(to, 0, n - 1), Math.abs(throwing) > 3 ? 7.5 : 13)
  }

  function grab() {
    if (mode === 'load') return
    origin = mode === 'rest' || mode === 'focus' ? Math.round(pos) : pos
    samples.length = 0
    moved = performance.now()
    v = 0
    set('drag')
    if (!still) begin()
  }

  function wind(to, w = 12) {
    target = clamp(to, 0, n - 1)
    if (still || !glass) {
      const from = pos
      pos = target
      crank += (pos - from) * 360
      onCrank(crank * dir)
      set('rest')
      v = 0
      index()
      screen.style.visibility = 'hidden'
      drawStrip()
      onMove(false)
      onRest(shown)
      return
    }
    if (mode === 'load') return
    if (Math.abs(target - pos) < 0.001 && Math.abs(v) < 0.05) {
      if (mode === 'drag') stop()
      return
    }
    hair = Math.sign(target - pos) * HAIR
    pull = w
    set('wind')
    begin()
  }

  return {
    size(next) {
      ;({ W, H, SW, SH, density } = next)
      screen.width = Math.round(W)
      screen.height = Math.round(H)
      strip.width = Math.round(SW * density)
      strip.height = Math.round(SH * density)
      const h = SH - (SH > 90 ? 36 : 28)
      const w = clamp((h * next.page.w) / next.page.h, h * 0.6, h * 1.7)
      thumb = { h, w, pitch: w + 14 }
      if (mode === 'rest') drawStrip()
      return thumb
    },
    calm(value) {
      still = value
      if (still && mode !== 'rest') {
        if (mode === 'load' && !load.swapped) load.swap()
        pos = mode === 'load' ? pos : clamp(Math.round(target), 0, n - 1)
        load = null
        index()
        stop()
      }
    },
    frames(count, at) {
      n = count
      if (at !== undefined) {
        pos = clamp(at, 0, n - 1)
        shown = pos
        target = pos
      }
      if (mode === 'rest') drawStrip()
    },
    ready() {
      if (load) load.ready = true
      if (mode === 'rest') drawStrip()
    },
    redraw: () => mode === 'rest' && drawStrip(),
    // hands over to `swap` while the glass is white
    thread(swap) {
      if (still || !glass) {
        swap()
        drawStrip()
        onRest(shown)
        return
      }
      if (load && !load.swapped) {
        load.swap = swap
        return
      }
      load = { swap, swapped: false, ready: false }
      v = 0
      set('load')
      begin()
    },
    wind,
    step(by) {
      const from = mode === 'wind' || mode === 'back' ? target : Math.round(pos)
      wind(from + by, 13)
    },
    grab,
    // `by` in frames since the last call; `spin` is how far the crank went round, when the hand was on it
    drag(by, spin = by) {
      if (mode === 'load') return
      if (mode !== 'drag') grab()
      const now = performance.now()
      let next = pos + by
      // the end of the reel gives a little
      if (next < 0 || next > n - 1) next = pos + by * 0.25
      pos = clamp(next, -0.3, n - 0.7)
      moved = now
      samples.push([now, pos])
      while (samples.length > 2 && now - samples[0][0] > 90) samples.shift()
      const [t0, p0] = samples[0]
      if (now - t0 > 8) v = ((pos - p0) / (now - t0)) * 1000
      turn(spin)
      if (still) {
        index()
        const real = pos
        pos = clamp(Math.round(pos), 0, n - 1)
        drawStrip()
        pos = real
      } else begin()
    },
    release: () => {
      if (still && mode === 'drag') return wind(Math.round(pos))
      release(false)
    },
    pitch: () => ({ glass: W, strip: thumb.pitch }),
    dragging: () => mode === 'drag',
    loading: () => mode === 'load',
    // which frame lies at this distance from the gate
    under: (dx) => clamp(Math.round(pos + (dir * dx) / thumb.pitch), 0, n - 1),
    destroy() {
      cancelAnimationFrame(raf)
      raf = 0
      mode = 'rest'
    },
  }
}
