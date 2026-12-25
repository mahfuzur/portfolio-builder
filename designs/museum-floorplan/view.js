// The view over the plan: where it is, and how it travels. It writes straight to the drawing, so
// React has nothing to do while it moves. A view is the point of the building in the middle of the
// window (x, y), the scale z, and the angle r the building is seen at; 0 is square to the window.
import { route, turn } from './building'

const clamp = (v, a, b) => Math.min(b, Math.max(a, v))
const mix = (a, b, t) => a + (b - a) * t

export function createView(svg, b, sheet) {
  const cam = svg.querySelector('[data-cam]')
  const pins = [...svg.querySelectorAll('[data-upright]')]
  const names = [...svg.querySelectorAll('[data-name]')].map((el) => {
    const r = b.rooms[Number(el.dataset.name)]
    // how far each stop in the room is from the middle, where the name is
    const near = b.stops.filter((q) => q.room === r).map((q) => ({ x: Math.abs(q.x - r.x - r.w / 2), y: Math.abs(q.y - r.y - r.h / 2 - (r.text.dy || 0)) }))
    return { el, w: r.text.w, h: r.text.h, roomW: r.w, roomH: r.h, near }
  })
  let size = { w: 1, h: 1, compact: false, finger: false }
  let at = { x: 0, y: 0, z: 1, r: b.tilt }
  let raf = 0

  const draw = () => {
    cam.setAttribute('transform', `translate(${size.w / 2} ${size.h / 2}) rotate(${at.r}) scale(${at.z}) translate(${-at.x} ${-at.y})`)
    // pins hold a size on the screen: small over the whole plan, a fingertip once in a room
    const px = clamp(26 * at.z, 20, size.finger ? 44 : 38)
    const pin = `rotate(${-at.r}) scale(${px / (26 * at.z)})`
    for (const p of pins) p.setAttribute('transform', pin)
    // so does the lettering, and a name that would no longer fit its room is left to the list of stops
    const k = clamp(16 * at.z, 10.5, size.compact ? 21 : 30) / (16 * at.z)
    for (const n of names) {
      const w = (n.w * k) / 2
      const h = (n.h * k) / 2
      const disc = px / 2 / at.z - 4
      const fits = w * 2 < n.roomW - 6 && h * 2 < n.roomH - 16 && !n.near.some((q) => q.x < w + disc && q.y < h + disc)
      n.el.setAttribute('transform', `scale(${k})`)
      n.el.style.visibility = fits ? 'visible' : 'hidden'
    }
  }

  const whole = (level) => {
    if (size.compact) {
      // on a phone the title is above the list, so the building has the window to itself, squared up
      const l = b.levels[level]
      const o = l.box
      const pad = 14
      const top = b.levels.length > 1 ? 48 : 0
      const z = Math.min((size.w - pad * 2) / o.w, (size.h - pad * 2 - top) / o.h, 1.5)
      return { x: o.x + o.w / 2, y: o.y + o.h / 2 - top / 2 / z, z, r: 0 }
    }
    const o = sheet.frames[level]
    const c = turn({ x: o.x + o.w / 2, y: o.y + o.h / 2 }, -b.tilt)
    return { ...c, z: Math.min(size.w / o.w, size.h / o.h, 1.6), r: b.tilt }
  }

  const stopAt = (stop) => {
    const o = stop.room
    const pad = size.compact ? 14 : 34
    const top = size.finger ? 56 : 0 // kept clear for the buttons over the plan
    const tall = size.h - top
    const fit = Math.min((size.w - 90) / (o.w + pad), (tall - (top ? 24 : 90)) / (o.h + pad))
    const z = clamp(fit, 1.72, size.compact ? 2.5 : 3.1)
    const axis = (p, a, len, view) => {
      const span = view / z
      if (len + pad * 2 <= span) return a + len / 2 + (p - a - len / 2) * 0.15
      return clamp(p, a - pad + span / 2, a + len + pad - span / 2)
    }
    return { x: axis(stop.x, o.x, o.w, size.w), y: axis(stop.y, o.y, o.h, tall) - top / 2 / z, z, r: 0 }
  }

  const cut = (to) => {
    cancelAnimationFrame(raf)
    at = { ...to }
    draw()
  }

  // Glides along `points` to `to`, easing off as it comes in.
  const glide = (to, points, ms, done) => {
    cancelAnimationFrame(raf)
    const from = { ...at }
    const path = [from, ...points, to]
    const lengths = path.slice(1).map((p, i) => Math.hypot(p.x - path[i].x, p.y - path[i].y))
    const total = lengths.reduce((a, c) => a + c, 0)
    const N = 90
    let xs = []
    let ys = []
    for (let i = 0; i <= N; i++) {
      let d = (total * i) / N
      let k = 0
      while (k < lengths.length - 1 && d > lengths[k]) d -= lengths[k++]
      const t = lengths[k] ? clamp(d / lengths[k], 0, 1) : 1
      xs.push(mix(path[k].x, path[k + 1].x, t))
      ys.push(mix(path[k].y, path[k + 1].y, t))
    }
    // take the corners off, leaving both ends where they are
    const soft = (v) => v.map((_, i) => {
      const w = Math.min(7, i, N - i)
      let n = 0
      for (let j = i - w; j <= i + w; j++) n += v[j]
      return n / (w * 2 + 1)
    })
    for (let i = 0; i < 2; i++) {
      xs = soft(xs)
      ys = soft(ys)
    }
    const heading = soft(soft(xs.map((x, i) => {
      const a = Math.max(0, i - 3)
      const c = Math.min(N, i + 3)
      const dx = xs[c] - xs[a]
      return dx / (Math.hypot(dx, ys[c] - ys[a]) || 1)
    })))
    const back = from.z >= to.z * 0.8 ? clamp((total - 260) / 1500, 0, 0.55) : 0
    const start = performance.now()
    const step = (now) => {
      const t = clamp((now - start) / ms, 0, 1)
      const e = 1 - Math.pow(1 - t * t * (3 - 2 * t), 1.7)
      const i = e * N
      const a = Math.min(N - 1, Math.floor(i))
      const lift = Math.sin(Math.PI * e)
      at = {
        x: mix(xs[a], xs[a + 1], i - a),
        y: mix(ys[a], ys[a + 1], i - a),
        z: Math.exp(mix(Math.log(from.z), Math.log(to.z), e)) * (1 - back * lift),
        r: mix(from.r, to.r, e) + 4 * heading[Math.round(i)] * lift,
      }
      if (t === 1) at = { ...to }
      draw()
      if (t < 1) raf = requestAnimationFrame(step)
      else done?.()
    }
    raf = requestAnimationFrame(step)
  }

  return {
    draw,
    cut,
    whole,
    stopAt,
    resize(next) {
      size = next
    },
    // From one room to a stop, through the doors between them.
    walk(from, stop, still, done) {
      const to = stopAt(stop)
      if (still) {
        cut(to)
        return done()
      }
      const { points } = route(from, stop.room)
      const far = [at, ...points, to].reduce((n, p, i, all) => (i ? n + Math.hypot(p.x - all[i - 1].x, p.y - all[i - 1].y) : 0), 0)
      glide(to, points, clamp(760 + far * 0.55, 900, 1900) + (at.r === to.r ? 0 : 300), done)
    },
    rise(level, still, done) {
      if (still) {
        cut(whole(level))
        return done?.()
      }
      glide(whole(level), [], 1000, done)
    },
    // Brings a pin that has the keyboard's attention into sight, without going to it.
    show(stop, still) {
      const p = turn({ x: (stop.x - at.x) * at.z, y: (stop.y - at.y) * at.z }, at.r)
      if (Math.abs(p.x) < size.w / 2 - 34 && Math.abs(p.y) < size.h / 2 - 34) return
      const to = { ...at, x: stop.x, y: stop.y }
      if (still) cut(to)
      else glide(to, [], 450)
    },
    drag(dx, dy, zoom = 1, px = 0, py = 0) {
      cancelAnimationFrame(raf)
      const z = clamp(at.z * zoom, 0.3, 5)
      const d = turn({ x: dx, y: dy }, -at.r)
      const p = turn({ x: px - size.w / 2, y: py - size.h / 2 }, -at.r)
      const reach = 260
      at = {
        ...at,
        z,
        x: clamp(at.x - d.x / at.z + p.x / at.z - p.x / z, Math.min(...b.levels.map((l) => l.box.x)) - reach, Math.max(...b.levels.map((l) => l.box.x + l.box.w)) + reach),
        y: clamp(at.y - d.y / at.z + p.y / at.z - p.y / z, -reach, Math.max(...b.levels.map((l) => l.box.y + l.box.h)) + reach),
      }
      draw()
    },
    stop: () => cancelAnimationFrame(raf),
  }
}
