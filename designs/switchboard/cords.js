// The cords: rope that has weight, and the plugs at its ends. Drawn on one canvas laid over the board.
//
// React says which socket each end belongs to (sync); this file moves it there, says when it has arrived
// (onHome), and lets a hand carry a plug about (onLift, onDrop). It measures the sockets from the page itself,
// so the board can be laid out by the stylesheet alone.

const N = 26 // points along a cord
const H = 1 / 120 // one step of the simulation, in seconds
const GRAVITY = 900
const LOOP = 150 // length of a cord that hangs on the shelf
const REACH = 38 // how near a carried plug must come to seat itself
const PULL = 7 // how far a press must travel before it is a carry

const clamp = (v, a, b) => Math.min(b, Math.max(a, v))
const mix = (a, b, t) => a + (b - a) * t

function shade(hex, by) {
  const h = hex.length === 4 ? hex.replace(/[0-9a-f]/gi, '$&$&') : hex
  const c = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16))
  return `rgb(${c.map((v) => Math.round(by < 0 ? v * (1 + by) : v + (255 - v) * by)).join(',')})`
}

export function strings({ root, canvas, cords: colors, brass, still, onHome, onLift, onDrop }) {
  const ctx = canvas.getContext('2d')
  let raf = 0
  let last = 0
  let bank = 0 // time not simulated yet
  let visible = true
  let width = 0
  let height = 0
  let held = null // the plug in the hand
  let grabbed = null // a press that may become a carry
  let carried = false
  let swung = false
  let rest = []
  let thick = 1 // cords are thinner on a narrow board, where they cross more labels
  let wanted = null

  const cords = colors.map((color, k) => ({
    k,
    color,
    light: shade(color, 0.42),
    dark: shade(color, -0.55),
    len: LOOP,
    pts: null,
    old: null,
    calm: 0,
    idle: 0, // seconds since either plug moved
    loose: 0, // seconds left of the first call's slow swinging
    ends: [0, 1].map((e) => ({ e, id: null, mode: 'rest', x: 0, y: 0, vx: 0, vy: 0, a: 0, seat: 0, bump: 1, home: true, hidden: false, set: false })),
  }))

  /* ------------------------------------------------------------ measuring */

  const spots = new Map() // socket id -> { x, y, hidden }
  function measure() {
    const r = root.getBoundingClientRect()
    if (Math.abs(r.width - width) > 0.5 || Math.abs(root.scrollHeight - height) > 0.5) {
      width = r.width
      height = root.scrollHeight
      thick = width <= 640 ? 0.68 : 1
      const dpr = Math.min(window.devicePixelRatio || 1, width * height > 1.6e6 ? 1.5 : 2)
      canvas.width = Math.round(width * dpr)
      canvas.height = Math.round(height * dpr)
      canvas.style.width = `${width}px`
      canvas.style.height = `${height}px`
      ctx?.setTransform(dpr, 0, 0, dpr, 0, 0)
    }
    spots.clear()
    for (const el of root.querySelectorAll('[data-socket]')) {
      const hole = el.querySelector('[data-hole]').getBoundingClientRect()
      const x = hole.left + hole.width / 2 - r.left
      let y = hole.top + hole.height / 2 - r.top
      // a socket scrolled out of its bank: the cord goes to the edge it left by
      const box = el.closest('[data-scroll]')?.getBoundingClientRect()
      let hidden = false
      if (box) {
        const top = box.top - r.top + 14
        const foot = box.bottom - r.top - 6
        hidden = y < top || y > foot
        y = clamp(y, top, foot)
      }
      spots.set(el.dataset.socket, { x, y, hidden, el })
    }
    rest = cords.map((c) =>
      [0, 1].map((e) => {
        const b = root.querySelector(`[data-rest="${c.k}-${e}"]`)?.getBoundingClientRect()
        return b ? { x: b.left + b.width / 2 - r.left, y: b.top - r.top } : { x: 0, y: 0 }
      })
    )
    for (const c of cords)
      for (const end of c.ends) {
        const t = goal(c, end)
        end.hidden = Boolean(t.hidden)
        // what has settled moves with the board, not after it
        if ((end.home || !end.set) && end.mode !== 'carry') {
          // the whole board was laid out afresh: hang the cord again, or it would be flung across
          if (end.set && Math.hypot(t.x - end.x, t.y - end.y) > 40) c.fresh = true
          end.x = t.x
          end.y = t.y
          end.set = true
        }
      }
    for (const c of cords)
      if (!c.pts || still || c.fresh) {
        lay(c)
        c.fresh = false
      }
    wake()
  }

  const goal = (c, end) => (end.mode === 'seat' && spots.get(end.id)) || rest[c.k]?.[end.e] || { x: 0, y: 0 }
  const tailLength = (end) => mix(end.mode === 'carry' ? 42 : 34, 25, end.seat)
  const tail = (end) => {
    const l = tailLength(end)
    return [end.x + Math.sin(end.a) * l, end.y + Math.cos(end.a) * l]
  }
  const wants = (c) => {
    const [[ax, ay], [bx, by]] = c.ends.map(tail)
    const d = Math.hypot(bx - ax, by - ay)
    if (c.ends.every((x) => x.mode === 'rest')) return Math.max(LOOP, d * 1.6)
    // a cord hung from above needs less slack than one drawn across
    // and one still being stretched from the shelf has little to spare
    const across = (Math.abs(bx - ax) / (d || 1)) * (c.ends.some((x) => x.mode === 'rest') ? 0.4 : 1)
    return Math.max(120, d * (1.03 + 0.07 * across) + 16 + 30 * across)
  }

  // a cord laid straight into its hanging curve, with nothing moving
  function lay(c) {
    c.len = wants(c)
    const [[ax, ay], [bx, by]] = c.ends.map(tail)
    const d = Math.hypot(bx - ax, by - ay)
    const flat = Math.max(20, Math.abs(bx - ax))
    // a cord between two heights has less room to sag
    const sag = Math.sqrt(0.375 * flat * Math.max(0, c.len - d)) + (c.len - d) * 0.25
    c.pts = Array.from({ length: N }, (_, i) => {
      const t = i / (N - 1)
      return [mix(ax, bx, t), mix(ay, by, t) + sag * 4 * t * (1 - t)]
    })
    c.old = c.pts.map((p) => [...p])
  }

  /* -------------------------------------------------------------- motion */

  function moveEnd(c, end, dt) {
    if (end.mode === 'carry') {
      const px = end.x
      end.x = mix(end.x, held.x, 1 - Math.exp(-dt * 38))
      end.y = mix(end.y, held.y, 1 - Math.exp(-dt * 38))
      end.vx = mix(end.vx, (end.x - px) / dt, 0.15)
      end.a = mix(end.a, clamp(end.vx * -0.0007, -0.6, 0.6), 1 - Math.exp(-dt * 9))
      end.seat = mix(end.seat, 0, 1 - Math.exp(-dt * 14))
      return true
    }
    const t = goal(c, end)
    const p = c.pts[end.e ? N - 5 : 4]
    let lean = 0
    if (end.mode === 'seat') lean = clamp(Math.atan2(p[0] - end.x, Math.max(24, p[1] - end.y)), -0.75, 0.75)
    end.a = mix(end.a, lean, 1 - Math.exp(-dt * 7))
    if (end.bump < 1) end.bump = Math.min(1, end.bump + dt / 0.34)
    if (end.home) {
      end.seat = mix(end.seat, end.mode === 'seat' ? 1 : 0, 1 - Math.exp(-dt * 22))
      return end.bump < 1
    }
    const dx = t.x - end.x
    const dy = t.y - end.y
    // quick, with a little over-reach
    end.vx += (dx * 190 - end.vx * 23) * dt
    end.vy += (dy * 190 - end.vy * 23) * dt
    end.x += end.vx * dt
    end.y += end.vy * dt
    if (Math.hypot(dx, dy) < 3 && Math.hypot(end.vx, end.vy) < 90) {
      end.x = t.x
      end.y = t.y
      end.vx = end.vy = 0
      end.home = true
      end.bump = 0
      if (end.mode === 'seat') onHome(c.k, end.e, end.id)
    }
    return true
  }

  function step(c, dt) {
    const busy = [moveEnd(c, c.ends[0], dt), moveEnd(c, c.ends[1], dt)].some(Boolean)
    const want = wants(c)
    c.len = mix(c.len, want, 1 - Math.exp(-dt * (want > c.len ? 9 : 4.5)))
    c.loose = Math.max(0, c.loose - dt)
    // left alone, a cord loses its swing after a few seconds, and the drawing can stop
    c.idle = busy ? 0 : c.idle + dt
    const keep = c.loose ? 0.998 : c.idle > 2.5 ? 0.98 : 0.9935
    const g = GRAVITY * dt * dt
    let fastest = 0
    for (let i = 1; i < N - 1; i++) {
      const p = c.pts[i]
      const o = c.old[i]
      const vx = (p[0] - o[0]) * keep
      const vy = (p[1] - o[1]) * keep
      fastest = Math.max(fastest, Math.abs(vx) + Math.abs(vy))
      o[0] = p[0]
      o[1] = p[1]
      p[0] += vx
      p[1] += vy + g
    }
    const [A, B] = c.ends.map(tail)
    // the board has edges
    for (let i = 1; i < N - 1; i++) c.pts[i][0] = clamp(c.pts[i][0], 7, width - 7)
    const seg = Math.max(c.len, Math.hypot(B[0] - A[0], B[1] - A[1]) * 1.01) / (N - 1)
    for (let k = 0; k < 16; k++) {
      c.pts[0][0] = A[0]
      c.pts[0][1] = A[1]
      c.pts[N - 1][0] = B[0]
      c.pts[N - 1][1] = B[1]
      for (let i = 0; i < N - 1; i++) {
        const a = c.pts[i]
        const b = c.pts[i + 1]
        const dx = b[0] - a[0]
        const dy = b[1] - a[1]
        const d = Math.hypot(dx, dy) || 1e-6
        const f = (d - seg) / d
        const wa = i === 0 ? 0 : i === N - 2 ? 1 : 0.5
        const wb = i === N - 2 ? 0 : i === 0 ? 1 : 0.5
        a[0] += dx * f * wa
        a[1] += dy * f * wa
        b[0] -= dx * f * wb
        b[1] -= dy * f * wb
      }
    }
    c.calm = busy || fastest > 0.03 || Math.abs(want - c.len) > 1 ? 0 : c.calm + dt
  }

  function frame(now) {
    raf = 0
    if (!visible) return
    const gone = last ? Math.min(0.05, (now - last) / 1000) : H
    last = now
    if (held) edge()
    bank += gone
    while (bank >= H) {
      for (const c of cords) if (c.calm < 0.4) step(c, H)
      bank -= H
    }
    draw()
    if (held || cords.some((c) => c.calm < 0.4)) raf = requestAnimationFrame(frame)
    else last = 0
  }
  function wake() {
    if (still) return draw()
    for (const c of cords) c.calm = 0
    if (!raf && visible) raf = requestAnimationFrame(frame)
  }

  /* -------------------------------------------------------------- drawing */

  function trace(pts, dx, dy) {
    ctx.beginPath()
    ctx.moveTo(pts[0][0] + dx, pts[0][1] + dy)
    for (let i = 1; i < N - 1; i++) {
      const p = pts[i]
      const q = pts[i + 1]
      const last = i === N - 2
      ctx.quadraticCurveTo(p[0] + dx, p[1] + dy, (last ? q[0] : (p[0] + q[0]) / 2) + dx, (last ? q[1] : (p[1] + q[1]) / 2) + dy)
    }
  }

  // cloth: short slanted threads all along, light and dark by turns
  function weave(c) {
    const threads = [new Path2D(), new Path2D()]
    const w = 3.6 * thick
    let left = 0
    let n = 0
    for (let i = 0; i < N - 1; i++) {
      const [ax, ay] = c.pts[i]
      const [bx, by] = c.pts[i + 1]
      const d = Math.hypot(bx - ax, by - ay) || 1e-6
      const ux = (bx - ax) / d
      const uy = (by - ay) / d
      let s = left
      for (; s < d; s += 3.6) {
        const x = ax + ux * s
        const y = ay + uy * s
        const t = threads[n++ % 2]
        t.moveTo(x - uy * w - ux * 2, y + ux * w - uy * 2)
        t.lineTo(x + uy * w + ux * 2, y - ux * w + uy * 2)
      }
      left = s - d
    }
    ctx.lineWidth = 1.3
    ctx.lineCap = 'butt'
    ctx.strokeStyle = c.light
    ctx.globalAlpha = 0.55
    ctx.stroke(threads[0])
    ctx.strokeStyle = c.dark
    ctx.globalAlpha = 0.6
    ctx.stroke(threads[1])
    ctx.globalAlpha = 1
  }

  function drawCord(c) {
    ctx.lineJoin = 'round'
    ctx.lineCap = 'round'
    for (const [w, a, o] of [
      [17, 0.13, 9],
      [12, 0.26, 7],
    ]) {
      trace(c.pts, o * 0.6, o)
      ctx.lineWidth = w * thick
      ctx.strokeStyle = `rgba(0,0,0,${a})`
      ctx.stroke()
    }
    trace(c.pts, 0, 0)
    ctx.lineWidth = 10 * thick
    ctx.strokeStyle = c.dark
    ctx.stroke()
    ctx.lineWidth = 8 * thick
    ctx.strokeStyle = c.color
    ctx.stroke()
    weave(c)
    // the light along its upper side
    trace(c.pts, -0.8 * thick, -2.2 * thick)
    ctx.lineWidth = 1.8 * thick
    ctx.strokeStyle = 'rgba(255,240,215,0.34)'
    ctx.stroke()
  }

  function drawPlug(c, end) {
    if (end.hidden && end.home) return
    const l = tailLength(end) + 4
    const push = end.bump < 1 ? Math.sin(end.bump * Math.PI * 2) * (1 - end.bump) : 0
    ctx.save()
    ctx.translate(end.x, end.y)
    ctx.rotate(-end.a)
    ctx.scale(1 - push * 0.13, 1 - push * 0.2)
    // shadow
    ctx.fillStyle = 'rgba(0,0,0,0.34)'
    ctx.beginPath()
    ctx.roundRect(-4, 3, 17, l + 3, 7)
    ctx.fill()
    // the tip, which goes into the board
    const tip = 21 * (1 - end.seat)
    if (tip > 1) {
      const g = ctx.createLinearGradient(-4, 0, 4, 0)
      g.addColorStop(0, shade(brass, -0.35))
      g.addColorStop(0.4, shade(brass, 0.6))
      g.addColorStop(1, shade(brass, -0.45))
      ctx.fillStyle = g
      ctx.fillRect(-3, -tip, 6, tip)
      ctx.beginPath()
      ctx.arc(0, -tip, 3.6, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = 'rgba(20,14,6,0.8)'
      ctx.fillRect(-3, -tip + 6, 6, 1.6)
    }
    // the black sleeve
    const s = ctx.createLinearGradient(-9, 0, 9, 0)
    s.addColorStop(0, '#0b0a08')
    s.addColorStop(0.3, '#57524a')
    s.addColorStop(0.42, '#2b2823')
    s.addColorStop(1, '#070605')
    ctx.fillStyle = s
    ctx.beginPath()
    ctx.moveTo(-8, 0)
    ctx.lineTo(8, 0)
    ctx.quadraticCurveTo(8.6, l * 0.6, 5.5, l)
    ctx.lineTo(-5.5, l)
    ctx.quadraticCurveTo(-8.6, l * 0.6, -8, 0)
    ctx.fill()
    ctx.strokeStyle = 'rgba(0,0,0,0.7)'
    ctx.lineWidth = 0.8
    ctx.stroke()
    // its brass collar
    const b = ctx.createLinearGradient(-9, 0, 9, 0)
    b.addColorStop(0, shade(brass, -0.4))
    b.addColorStop(0.35, shade(brass, 0.55))
    b.addColorStop(1, shade(brass, -0.5))
    ctx.fillStyle = b
    ctx.beginPath()
    ctx.roundRect(-9, -3.5, 18, 8, 2.5)
    ctx.fill()
    ctx.restore()
  }

  function draw() {
    if (ctx && width) {
      ctx.clearRect(0, 0, width, height)
      const up = (c) => (held && held.c === c ? 3 : c.ends.some((x) => x.mode !== 'rest') ? 1 : 0)
      for (const c of [...cords].sort((a, b) => up(a) - up(b) || a.k - b.k)) {
        if (!c.pts) continue
        drawCord(c)
        for (const end of c.ends) drawPlug(c, end)
      }
    }
    // the places where a resting plug can be taken hold of
    for (const c of cords)
      for (const end of c.ends) {
        const h = root.querySelector(`[data-handle="${c.k}-${end.e}"]`)
        if (!h) continue
        h.style.transform = `translate(${end.x - 22}px, ${end.y - 26}px)`
        h.style.visibility = end.mode === 'seat' ? 'hidden' : 'visible'
      }
  }

  /* ------------------------------------------------------------- the hand */

  const at = (e) => {
    const r = root.getBoundingClientRect()
    return [e.clientX - r.left, e.clientY - r.top]
  }
  // the nearest socket this plug could go into
  function near(x, y) {
    let best = null
    let least = REACH
    const partner = held.c.ends[1 - held.end.e]
    for (const [id, s] of spots) {
      if (s.hidden || (partner.mode === 'seat' && partner.id === id)) continue
      const d = Math.hypot(s.x - x, s.y - y)
      if (d < least) {
        least = d
        best = id
      }
    }
    return best
  }
  function point(id) {
    if (held.over === id) return
    if (held.over) spots.get(held.over)?.el.removeAttribute('data-near')
    if (id) spots.get(id).el.setAttribute('data-near', '')
    held.over = id
  }
  // a bank longer than its half moves when a plug is held at its edge
  function edge() {
    for (const box of root.querySelectorAll('[data-scroll]')) {
      const r = box.getBoundingClientRect()
      if (box.scrollHeight <= box.clientHeight + 1 || held.cx < r.left || held.cx > r.right || held.cy < r.top - 20 || held.cy > r.bottom + 20) continue
      if (held.cy < r.top + 36) box.scrollTop -= 6
      else if (held.cy > r.bottom - 36) box.scrollTop += 6
    }
  }

  function down(e) {
    if (e.button || !e.isPrimary) return
    carried = false
    const handle = e.target.closest?.('[data-handle]')
    const socket = e.target.closest?.('[data-socket]')
    let c
    let end
    if (handle) {
      const [k, n] = handle.dataset.handle.split('-').map(Number)
      c = cords[k]
      end = c.ends[n]
      e.preventDefault()
    } else if (socket)
      for (const x of cords) for (const y of x.ends) if (y.mode === 'seat' && y.id === socket.dataset.socket) [c, end] = [x, y]
    if (!end) return
    const [x, y] = at(e)
    grabbed = { c, end, id: e.pointerId, sx: e.clientX, sy: e.clientY, dx: end.x - x, dy: end.y - y, touch: e.pointerType === 'touch' }
  }
  function move(e) {
    if (!grabbed || e.pointerId !== grabbed.id) return
    if (!held) {
      if (Math.hypot(e.clientX - grabbed.sx, e.clientY - grabbed.sy) < PULL) return
      const { c, end } = grabbed
      held = { c, end, x: end.x, y: end.y, over: null }
      carried = true
      const was = end.mode === 'seat'
      end.mode = 'carry'
      end.home = false
      end.id = null
      end.hidden = false
      root.setAttribute('data-carrying', '')
      if (was) onLift(c.k, end.e)
      wake()
    }
    e.preventDefault()
    const [x, y] = at(e)
    held.x = x + grabbed.dx
    // a finger would cover the plug it carries
    held.y = y + grabbed.dy - (grabbed.touch ? 34 : 0)
    held.cx = e.clientX
    held.cy = e.clientY
    point(near(held.x, held.y))
    if (still) {
      held.end.x = held.x
      held.end.y = held.y
      held.end.seat = 0
      lay(held.c)
      draw()
    }
  }
  function up(e) {
    if (!grabbed || e.pointerId !== grabbed.id) return
    grabbed = null
    if (!held) return
    const { c, end } = held
    const id = e.type === 'pointercancel' ? null : held.over
    point(null)
    held = null
    root.removeAttribute('data-carrying')
    end.mode = 'rest'
    end.id = null
    end.home = false
    if (still) settleNow(c, end)
    wake()
    onDrop(c.k, end.e, id)
  }

  function settleNow(c, end) {
    const t = goal(c, end)
    Object.assign(end, { x: t.x, y: t.y, home: true, hidden: Boolean(t.hidden), seat: end.mode === 'seat' ? 1 : 0, a: 0 })
    lay(c)
    // both sleeves lean the way the cord leaves them
    for (const x of c.ends) if (x.mode === 'seat') x.a = clamp(Math.atan2(c.pts[x.e ? N - 5 : 4][0] - x.x, 60), -0.75, 0.75)
    lay(c)
  }

  /* ------------------------------------------------------------- the rest */

  function sync(pairs) {
    wanted = pairs
    if (!spots.size) return
    const news = []
    pairs.forEach((ends, k) =>
      ends.forEach((want, e) => {
        const c = cords[k]
        const end = c.ends[e]
        if (end.mode === 'carry') return
        const id = want ? want.id : null
        if (id === end.id && !(want && !want.home && end.home)) return
        end.id = id
        end.mode = id ? 'seat' : 'rest'
        end.home = false
        c.calm = 0
        if (still) {
          settleNow(c, end)
          if (id) news.push([k, e, id])
        }
      })
    )
    wake()
    for (const x of news) onHome(...x)
  }

  // The first completed call swings slowly, three times, before it hangs still.
  function swing(k) {
    if (swung || still) return
    swung = true
    const c = cords[k]
    const dir = Math.sign(c.pts[N - 1][0] - c.pts[0][0]) || 1
    c.loose = 5
    for (let i = 1; i < N - 1; i++) c.old[i][0] -= dir * Math.sin((Math.PI * i) / (N - 1)) * 2.8
    wake()
  }

  const remeasure = () => {
    measure()
    if (wanted) sync(wanted)
  }
  const ro = new ResizeObserver(remeasure)
  ro.observe(root)
  for (const el of root.querySelectorAll('[data-scroll]')) {
    ro.observe(el)
    el.addEventListener('scroll', measure, { passive: true })
  }
  const io = new IntersectionObserver(([x]) => {
    visible = x.isIntersecting
    if (visible) wake()
  })
  io.observe(root)
  document.fonts?.ready.then(remeasure)
  root.addEventListener('pointerdown', down)
  window.addEventListener('pointermove', move, { passive: false })
  window.addEventListener('pointerup', up)
  window.addEventListener('pointercancel', up)

  return {
    sync,
    swing,
    measure: remeasure,
    // true just after a carry, so that the click which ends it is not taken for a press
    wasCarry() {
      const was = carried
      carried = false
      return was
    },
    destroy() {
      cancelAnimationFrame(raf)
      ro.disconnect()
      io.disconnect()
      for (const el of root.querySelectorAll('[data-scroll]')) el.removeEventListener('scroll', measure)
      root.removeEventListener('pointerdown', down)
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      window.removeEventListener('pointercancel', up)
    },
  }
}
