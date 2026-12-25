// The loom: weaves the cloth downward as the page is scrolled.
//
// The cloth is ordinary page content and is always complete. Weaving only takes a cover away: a sheet of bare
// warp hangs in front of the part that is not woven yet, and its upper edge is the fell. The only thing drawn
// here is a strip of a few hundred pixels at the fell, with the shuttle, the yarn, the comb and the threads
// that shake. When nothing moves, nothing is drawn.
import { dark, mix, pale, ROW } from './weave'

const HEIGHT = 380 // of the drawn strip
const LANE = 34 // how far under the fell the shuttle runs
const REST = 96 // where the comb waits
const LINE = 0.67 // the fell stays about this far down the screen
const THROW = 150 // one crossing, in milliseconds
const NOTCH = 88 // plain weave waits for this much scroll before the next throw

const clamp = (v, a, b) => Math.max(a, Math.min(b, v))
const glide = (p) => (p < 0.5 ? 2 * p * p : 1 - (2 - 2 * p) ** 2 / 2)

export function startLoom({ rest, canvas, bare, colors, rtl, onYarn }) {
  const ctx = canvas.getContext('2d')
  if (!ctx) return null

  let W = 0 // the cloth
  let G = 0 // free space at each side of it
  let pitch = 3
  let top = 0 // of the part that is woven by scrolling, on the page
  let end = 0
  let first = 0 // the foot of the first pattern band
  let blocks = []
  let still = null // the picture of warp threads at rest
  let comb = null
  let fade = null

  let fell = 0
  let target = 0
  let side = rtl ? 1 : -1 // where the shuttle lies
  let pick = null
  let last = null // the throw before this one, whose yarn is being pulled straight
  let thrown = 0
  let hit = -1e4
  let press = 0
  let yarn = colors.wool
  let frame = 0
  let opened = false
  let timer = 0
  let before = 0

  // ---- measuring

  const locate = () => {
    const b = blocks.find((x) => fell < x.y + x.h) || blocks[blocks.length - 1]
    return b ? { el: b.el, part: clamp((fell - b.y) / b.h, 0, 1) } : null
  }

  function measure() {
    const at = blocks.length && fell > 0 ? locate() : null
    const box = rest.getBoundingClientRect()
    top = box.top + window.scrollY
    // a closed stripe still reports a size for what it hides, so that is left out
    blocks = [...rest.querySelectorAll('[data-rows]')]
      .filter((el) => !el.closest('details:not([open]) > :not(summary)'))
      .map((el) => {
        const r = el.getBoundingClientRect()
        return { el, y: r.top - box.top, h: r.height, rows: el.dataset.rows.split(',').map((c) => c || colors.wool) }
      })
      .filter((b) => b.h > 0)
    const tail = rest.querySelector('[data-end]')
    end = tail ? tail.getBoundingClientRect().top - box.top : box.height
    first = Math.min(end, blocks[0].y + blocks[0].h)
    // a change of width, or a stripe that was opened, moves the cloth: the fell keeps its place in the pattern
    if (at) {
      const b = blocks.find((x) => x.el === at.el)
      if (b) fell = b.y + at.part * b.h
    }
    const w = box.width
    const g = (canvas.offsetWidth - w) / 2
    const p = parseFloat(getComputedStyle(rest).getPropertyValue('--pitch')) || 3
    if (w !== W || g !== G || p !== pitch || !still) {
      W = w
      G = g
      pitch = p
      size()
    }
    aim()
    if (!frame) {
      cover()
      draw(performance.now())
    }
  }

  function layer(w, h, scale) {
    const c = document.createElement('canvas')
    c.width = Math.ceil(w * scale)
    c.height = Math.ceil(h * scale)
    const x = c.getContext('2d')
    x.scale(scale, scale)
    return [c, x]
  }

  function threads(x, move) {
    x.lineWidth = 1.15
    for (const back of [1, 0]) {
      x.beginPath()
      for (let i = back; i * pitch < W; i += 2) {
        const at = (i + 0.5) * pitch
        x.moveTo(at + (move ? move(0, at) : 0), 0)
        if (move) for (let y = 26; y < HEIGHT; y += 26) x.lineTo(at + move(y, at), y)
        x.lineTo(at, HEIGHT)
      }
      x.strokeStyle = back ? dark(colors.warp, 0.32) : colors.warp
      x.stroke()
    }
  }

  function size() {
    const scale = Math.min(2, window.devicePixelRatio || 1)
    canvas.width = Math.round((W + 2 * G) * scale)
    canvas.height = HEIGHT * scale
    ctx.setTransform(scale, 0, 0, scale, 0, 0)

    fade = ctx.createLinearGradient(0, HEIGHT - 150, 0, HEIGHT)
    fade.addColorStop(0, 'rgba(0,0,0,0)')
    fade.addColorStop(1, '#000')

    const [warp, x] = layer(W, HEIGHT, scale)
    x.fillStyle = colors.well
    x.fillRect(0, 0, W, HEIGHT)
    threads(x)
    still = warp

    // the comb: a bar as wide as the cloth, with a tooth in every second gap between threads
    const cw = W + 2 * Math.min(G, 14)
    const [bar, b] = layer(cw, 48, scale)
    const step = pitch * 2
    for (let i = (cw - W) / 2 + pitch; i < (cw + W) / 2; i += step) {
      b.fillStyle = '#6d4a28'
      b.fillRect(i - 0.8, 0, 1.6, 26)
      b.fillStyle = '#b98a55'
      b.fillRect(i - 0.8, 0, 0.7, 26)
    }
    const g = b.createLinearGradient(0, 22, 0, 44)
    g.addColorStop(0, '#c89a63')
    g.addColorStop(0.35, '#9c6d3d')
    g.addColorStop(1, '#5d3c20')
    b.fillStyle = 'rgba(15,9,5,.35)'
    b.beginPath()
    b.roundRect(1, 27, cw - 2, 20, 7)
    b.fill()
    b.fillStyle = g
    b.beginPath()
    b.roundRect(0, 22, cw, 20, 7)
    b.fill()
    b.strokeStyle = 'rgba(45,25,10,.28)'
    b.lineWidth = 1
    for (const [y, a] of [[28, 0.1], [33, 0.6], [37, 0.3]]) {
      b.beginPath()
      b.moveTo(8, y)
      b.bezierCurveTo(cw * 0.3, y - 2 + a * 3, cw * 0.6, y + 2 - a * 2, cw - 8, y)
      b.stroke()
    }
    comb = { bar, w: cw }
  }

  // ---- where the fell should be

  function aim() {
    const view = window.innerHeight
    const y = Math.max(0, window.scrollY)
    const max = document.documentElement.scrollHeight - view
    if (max < view * 0.3) target = end // a short cloth weaves itself: there is hardly anything to scroll
    else {
      const line = LINE * view - top
      let t = Math.min(y + line, first + y * 2.4)
      // the last of the scroll carries the fell from its place on the screen to the end of the cloth
      const missing = end - (max + line)
      if (missing > 0) t += missing * clamp(1 - (max - y) / (view * 0.6), 0, 1)
      if (max - y < 3) t = end
      target = Math.max(t, first)
    }
    target = clamp(target, 0, end)
    wake()
  }

  const rowAt = (y) => {
    const b = blocks.find((x) => y < x.y + x.h) || blocks[blocks.length - 1]
    return { b, striped: b.rows.length > 1, colour: b.rows[b.rows.length > 1 ? clamp(Math.floor((y - b.y) / ROW), 0, b.rows.length - 1) : 0] }
  }

  // chooses the next throw: how many rows it covers and how long it takes
  function next(now) {
    const above = Math.min(window.scrollY - top, target)
    if (fell < above) fell = above // what is above the screen is woven without being watched
    const gap = target - fell
    if (gap < 0.5) return
    const { b, striped, colour } = rowAt(fell + 0.5)
    const left = b.y + b.h - fell
    let h
    let time
    if (striped) {
      // pattern bands grow row by row, or several rows at a time when the reader is far ahead
      h = Math.min(ROW * (1 + Math.floor(gap / 34)), left)
      time = thrown < 3 ? 320 : gap > 170 ? 60 : 96
    } else {
      if (gap < Math.min(NOTCH, left) && target < end) return
      h = Math.min(gap, left, 150)
      time = gap > 260 ? 80 : THROW
    }
    if (left - h < 1) h = left
    pick = { h, time, start: now, from: side, colour }
    if (colour !== yarn) onYarn?.((yarn = colour))
  }

  // ---- drawing

  const shuttleLength = () => (W > 560 ? 138 : 92)

  function shuttle(x, y, lean) {
    const l = shuttleLength()
    const h = l * 0.17
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(lean)
    const hull = (dy) => {
      ctx.beginPath()
      ctx.moveTo(-l / 2, dy - 1)
      ctx.bezierCurveTo(-l * 0.34, dy - h * 0.62, -l * 0.18, dy - h / 2, 0, dy - h / 2)
      ctx.bezierCurveTo(l * 0.18, dy - h / 2, l * 0.34, dy - h * 0.62, l / 2, dy - 1)
      ctx.bezierCurveTo(l * 0.34, dy + h * 0.62, l * 0.18, dy + h / 2, 0, dy + h / 2)
      ctx.bezierCurveTo(-l * 0.18, dy + h / 2, -l * 0.34, dy + h * 0.62, -l / 2, dy - 1)
    }
    ctx.fillStyle = 'rgba(12,7,4,.42)'
    hull(7)
    ctx.fill()
    const g = ctx.createLinearGradient(0, -h / 2, 0, h / 2)
    g.addColorStop(0, '#e2b57c')
    g.addColorStop(0.45, '#bb8449')
    g.addColorStop(1, '#75491f')
    ctx.fillStyle = g
    hull(0)
    ctx.fill()
    // the hollow, and the yarn wound in it
    ctx.fillStyle = '#3a2413'
    ctx.beginPath()
    ctx.ellipse(0, 0, l * 0.27, h * 0.29, 0, 0, 7)
    ctx.fill()
    ctx.fillStyle = yarn
    ctx.beginPath()
    ctx.ellipse(0, 0, l * 0.22, h * 0.22, 0, 0, 7)
    ctx.fill()
    ctx.strokeStyle = mix(yarn, '#1a120c', 0.32)
    ctx.lineWidth = 0.8
    ctx.beginPath()
    for (let i = -4; i <= 4; i++) {
      const r = h * 0.21 * Math.sqrt(1 - (i / 5) ** 2)
      ctx.moveTo(i * l * 0.042 - 1.5, -r)
      ctx.lineTo(i * l * 0.042 + 1.5, r)
    }
    ctx.stroke()
    ctx.restore()
  }

  function thread(x0, y0, x1, y1, sag) {
    for (const [colour, width, dy] of [[dark(yarn, 0.55), 4.2, 1], [yarn, 3, 0], [pale(yarn, 0.3), 0.8, -0.7]]) {
      ctx.strokeStyle = colour
      ctx.lineWidth = width
      ctx.beginPath()
      ctx.moveTo(x0, y0 + dy)
      ctx.quadraticCurveTo((x0 + x1) / 2, (y0 + y1) / 2 + sag + dy, x1, y1 + dy)
      ctx.stroke()
    }
  }

  function draw(now) {
    const full = W + 2 * G
    const l = shuttleLength()
    const lay = l / 2 - (G > 20 ? 22 : -4) // from the edge of the cloth to the middle of a shuttle that waits
    const place = (s) => (s < 0 ? G + lay : G + W - lay)
    ctx.clearRect(0, 0, full, HEIGHT)

    const t = now - hit
    const shake = 2.6 * Math.exp(-t / 210)
    if (shake > 0.06) {
      ctx.save()
      ctx.beginPath()
      ctx.rect(G, 0, W, HEIGHT)
      ctx.clip()
      ctx.translate(G, 0)
      ctx.fillStyle = colors.well
      ctx.fillRect(0, 0, W, HEIGHT)
      // a wave that starts at the fell, runs down the threads and dies out before the strip ends
      threads(ctx, (y, x) => (y > t * 3 ? 0 : shake * Math.sin((Math.PI * y) / HEIGHT) * Math.sin(y * 0.034 - t * 0.05 + x * 0.006)))
      ctx.restore()
    } else ctx.drawImage(still, G, 0, W, HEIGHT)
    // the drawn strip goes over into the still threads under it without an edge
    ctx.globalCompositeOperation = 'destination-out'
    ctx.fillStyle = fade
    ctx.fillRect(0, HEIGHT - 150, full, 150)
    ctx.globalCompositeOperation = 'source-over'

    const p = pick ? clamp((now - pick.start) / pick.time, 0, 1) : 1
    const h = pick ? pick.h : 0
    const from = pick ? place(pick.from) : 0
    const x = pick ? from + (place(-pick.from) - from) * glide(p) : place(side)
    const y = LANE + (pick ? h * Math.min(1, p * 2.5) : 0)

    // the rows behind the shuttle are made: the cover opens there and the cloth shows
    let a = G
    let b = G
    if (pick) {
      const tail = p >= 1 ? (pick.from < 0 ? G + W : G) : clamp(x + pick.from * l * 0.3, G, G + W)
      if (pick.from < 0) b = tail
      else [a, b] = [tail, G + W]
      ctx.clearRect(a, 0, b - a, h)
    }
    // the cloth stands a little in front of the warp
    const shade = (x0, x1, at) => {
      if (x1 - x0 < 1) return
      const g = ctx.createLinearGradient(0, at, 0, at + 13)
      g.addColorStop(0, 'rgba(14,8,4,.62)')
      g.addColorStop(1, 'rgba(14,8,4,0)')
      ctx.fillStyle = g
      ctx.fillRect(x0, at, x1 - x0, 13)
    }
    shade(a, b, h)
    shade(G, a, 0)
    shade(b, G + W, 0)

    const lift = Math.max(press, pick && p > 0.7 ? ((p - 0.7) / 0.3) ** 2 : 0)
    ctx.drawImage(comb.bar, G + W / 2 - comb.w / 2, REST + h - (REST - 3) * lift, comb.w, 48)

    ctx.lineCap = 'round'
    if (last && now - last.at < 110) {
      const k = 1 - (now - last.at) / 110
      thread(G, 1.5, G + W, 1.5, 22 * k * k)
    }
    if (pick) {
      const x0 = pick.from < 0 ? G + 1 : G + W - 1
      thread(x0, 2 + h * Math.min(1, p * 2), x + pick.from * l * 0.12, y, 26 * Math.sin(Math.PI * Math.min(1, p * 1.1)))
    } else thread(side < 0 ? G + 1 : G + W - 1, 2, x - side * l * 0.05, y, 9)
    shuttle(x, y, pick ? (pick.from < 0 ? 0.02 : -0.02) : side * -0.05)
  }

  const cover = () => {
    canvas.style.transform = `translate3d(0,${fell}px,0)`
    bare.style.transform = `translate3d(0,${fell + (pick ? pick.h : 0)}px,0)`
  }

  // ---- time

  function step(now) {
    frame = 0
    // a slow frame can hold more than one throw
    for (let i = 0; i < 40; i++) {
      if (!pick) next(now)
      if (!pick || now < pick.start + pick.time) break
      const done = pick.start + pick.time
      fell += pick.h
      side = -pick.from
      thrown++
      last = { at: done }
      hit = done
      press = 1
      pick = null
      next(done)
    }
    if (now - hit > 0) press = Math.exp(-(now - hit) / 80)
    if (!pick && fell >= end - 0.5) return finish()
    cover()
    draw(now)
    if (pick || now - hit < 900) frame = requestAnimationFrame(step)
  }

  function wake() {
    if (opened && !frame) frame = requestAnimationFrame(step)
  }

  // the last row is in: the warp is cut from the loom and falls away, and the ends are the fringe
  function finish() {
    stop()
    fell = end
    rest.dataset.state = 'cut'
    timer = setTimeout(() => (rest.dataset.state = 'done'), 1100)
  }

  // the keyboard, or a search in the page, can reach words that are not woven yet
  function reach(e) {
    if (!e.target.matches('a, summary')) return // a whole section is focused by the ribbon, and that is only a jump
    const r = e.target.getBoundingClientRect()
    const y = Math.min(end, r.bottom + window.scrollY - top + 28)
    if (y > fell && r.top + window.scrollY - top < end) {
      pick = null
      fell = y
      wake()
    }
  }

  // a stripe that is opened is read now, so what it holds is woven at once, even below the fell
  function unfold(e) {
    if (!e.target.open) return
    measure()
    const y = Math.min(end, e.target.getBoundingClientRect().bottom + window.scrollY - top)
    if (y <= fell) return
    pick = null
    fell = y
    cover()
    draw(performance.now())
    wake()
  }

  const watch = new ResizeObserver(() => {
    if (rest.offsetWidth === W && rest.offsetHeight === before) return
    before = rest.offsetHeight
    measure()
  })

  function stop() {
    cancelAnimationFrame(frame)
    frame = 0
    clearTimeout(timer)
    opened = false
    watch.disconnect()
    window.removeEventListener('scroll', aim)
    window.removeEventListener('resize', measure)
    rest.removeEventListener('focusin', reach)
    rest.removeEventListener('toggle', unfold, true)
  }

  before = rest.offsetHeight
  measure()
  if (window.scrollY > 40) {
    // the page was opened part of the way down: that much is already cloth
    fell = target
    thrown = 9
  }
  rest.dataset.state = 'weaving'
  cover()
  watch.observe(rest)
  window.addEventListener('scroll', aim, { passive: true })
  window.addEventListener('resize', measure)
  rest.addEventListener('focusin', reach)
  rest.addEventListener('toggle', unfold, true)
  // the loom starts by itself once: the first pattern band, where a second colour enters the cloth
  timer = setTimeout(() => {
    opened = true
    wake()
  }, 700)

  return stop
}
