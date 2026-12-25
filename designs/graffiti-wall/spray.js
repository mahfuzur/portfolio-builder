// The can. It throws droplets at whatever is under it: bare wall, paper, or a stencil, where the paint goes on to the card
// in the colour of the cap and through the letters in black. It also knows how much of each stencil has been covered, lets the
// card fall when that is enough, and runs the drips. Nothing here is running while no paint is moving.
import { TAU, clamp, mix, rgba, sheet } from './draw'
import { EDGE, paintCard, readWords, writeWords } from './paper'

const TILE = 512
const CELL = 11 // a stencil is counted in squares this wide
const ENOUGH = 0.66 // of the letters
const BEAT = 8 // milliseconds of paint in one puff
const NOZZLE = [31, 21] // from the point being painted to the cap

export function createPaint({ marks, can, cone, colors, R, dpr, still, onDone, wall }) {
  const D = Math.min(dpr, 1.5)
  const tiles = new Map()
  const puffs = {}
  let things = []
  let tmp = sheet(256, 256, D)
  if (!tmp) return null
  let raf = 0
  let last = 0
  let hand = null // the visitor's own can: where it is, and whether it is spraying
  let owed = 0
  let autos = []
  let drips = []
  let shine = null
  let gone = false
  const pools = new Map() // how much paint stands on each patch of wall

  /* ---------- puffs of paint ---------- */

  // One puff, drawn once for each colour: a soft breath, eight different scatters of droplets, and a flat disc for still pages.
  function puff(color) {
    if (puffs[color]) return puffs[color]
    const n = 150
    const soft = sheet(n, n)
    const f = soft.x.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2)
    f.addColorStop(0, rgba(color, 0.62))
    f.addColorStop(0.35, rgba(color, 0.36))
    f.addColorStop(0.65, rgba(color, 0.07))
    f.addColorStop(1, rgba(color, 0))
    soft.x.fillStyle = f
    soft.x.fillRect(0, 0, n, n)
    const flat = sheet(n, n)
    flat.x.fillStyle = color
    flat.x.beginPath()
    flat.x.arc(n / 2, n / 2, n * 0.33, 0, TAU)
    flat.x.fill()
    const spots = Array.from({ length: 8 }, () => {
      const s = sheet(n, n, 2)
      s.x.fillStyle = color
      for (let i = 0; i < 80; i++) {
        const q = Math.min(0.49, Math.abs(Math.random() + Math.random() + Math.random() - 1.5) * 0.36) * n
        const a = Math.random() * TAU
        s.x.globalAlpha = 0.5 + Math.random() * 0.5
        s.x.beginPath()
        s.x.arc(n / 2 + Math.cos(a) * q, n / 2 + Math.sin(a) * q, 0.4 + Math.random() * Math.random() * 1.9, 0, TAU)
        s.x.fill()
      }
      return s.c
    })
    return (puffs[color] = { soft: soft.c, flat: flat.c, spots })
  }

  function throwAt(x, list, color, strength) {
    const p = puff(color)
    const calm = still()
    for (const s of list) {
      const r = R * 1.32 * (calm ? 1 : s.k)
      x.save()
      x.translate(s.x, s.y)
      if (calm) {
        x.drawImage(p.flat, -r, -r, r * 2, r * 2)
      } else {
        x.globalAlpha = clamp(s.a * strength * 0.3)
        x.drawImage(p.soft, -r, -r, r * 2, r * 2)
        x.globalAlpha = clamp(s.a * strength)
        x.rotate(s.turn)
        x.drawImage(p.spots[s.n], -r, -r, r * 2, r * 2)
      }
      x.restore()
    }
  }

  // a clean scratch sheet big enough for a patch of `w` by `h`
  function scratch(w, h) {
    if (w > tmp.w || h > tmp.h) tmp = sheet(Math.max(w, tmp.w) + 60, Math.max(h, tmp.h) + 60, D)
    tmp.x.setTransform(D, 0, 0, D, 0, 0)
    tmp.x.globalCompositeOperation = 'source-over'
    tmp.x.globalAlpha = 1
    tmp.x.clearRect(0, 0, tmp.w, tmp.h)
    return tmp
  }
  const from = (sheetTo, x, y, w, h) => sheetTo.x.drawImage(tmp.c, 0, 0, w * D, h * D, x, y, w, h)

  function tileAt(i, j) {
    const key = `${i},${j}`
    let t = tiles.get(key)
    if (!t) {
      t = sheet(TILE, TILE, D)
      t.c.style.cssText = `position:absolute;left:${i * TILE}px;top:${j * TILE}px;width:${TILE}px;height:${TILE}px`
      marks.append(t.c)
      tiles.set(key, t)
    }
    return t
  }

  const local = (t, x, y) => {
    const [dx, dy] = [x - t.x - t.w / 2, y - t.y - t.h / 2]
    const [c, s] = [Math.cos(t.rot), Math.sin(t.rot)]
    return [dx * c + dy * s + t.w / 2, -dx * s + dy * c + t.h / 2]
  }
  const world = (t, x, y) => {
    const [dx, dy] = [x - t.w / 2, y - t.h / 2]
    const [c, s] = [Math.cos(t.rot), Math.sin(t.rot)]
    return [dx * c - dy * s + t.x + t.w / 2, dx * s + dy * c + t.y + t.h / 2]
  }
  const covers = (t) => t.type === 'paper' || t.state === 'up'

  // put a patch of colour on the bare wall, but not on what hangs in front of it
  function onWall(x0, y0, w, h, draw) {
    const s = scratch(w, h)
    s.x.translate(-x0, -y0)
    draw(s.x)
    s.x.globalCompositeOperation = 'destination-out'
    for (const t of things) {
      if (!covers(t) || t.x > x0 + w + 20 || t.x + t.w < x0 - 20 || t.y > y0 + h + 20 || t.y + t.h < y0 - 20) continue
      s.x.save()
      s.x.translate(t.x + t.w / 2, t.y + t.h / 2)
      s.x.rotate(t.rot)
      s.x.fillRect(-t.w / 2, -t.h / 2, t.w, t.h)
      s.x.restore()
    }
    for (let j = Math.floor(y0 / TILE); j * TILE < y0 + h; j++)
      for (let i = Math.floor(x0 / TILE); i * TILE < x0 + w; i++) {
        if (i < 0 || j < 0 || i * TILE > wall.w || j * TILE > wall.h) continue
        from(tileAt(i, j), x0 - i * TILE, y0 - j * TILE, w, h)
      }
  }

  function lay(list, color) {
    if (!list.length) return
    const pad = R * 1.55
    const box = (pts) => {
      const xs = pts.map((p) => p.x)
      const ys = pts.map((p) => p.y)
      const [x0, y0] = [Math.floor(Math.min(...xs) - pad), Math.floor(Math.min(...ys) - pad)]
      return [x0, y0, Math.ceil(Math.max(...xs) + pad) - x0, Math.ceil(Math.max(...ys) + pad) - y0]
    }
    const [x0, y0, w, h] = box(list)
    onWall(x0, y0, w, h, (x) => throwAt(x, list, color, 0.85))

    for (const t of things) {
      if (!covers(t) || t.x > x0 + w || t.x + t.w < x0 || t.y > y0 + h || t.y + t.h < y0) continue
      const mine = list.map((s) => {
        const [x, y] = local(t, s.x, s.y)
        return { ...s, x, y }
      })
      const [lx, ly, lw, lh] = box(mine)
      if (t.type === 'paper') {
        // paper drinks the paint: the print still shows through
        if (!t.soak) {
          t.soak = sheet(t.w, t.h, D)
          t.soak.c.style.cssText = `position:absolute;left:0;top:0;width:${t.w}px;height:${t.h}px;mix-blend-mode:multiply;pointer-events:none`
          t.host.append(t.soak.c)
        }
        const s = scratch(lw, lh)
        s.x.translate(-lx, -ly)
        throwAt(s.x, mine, color, 0.8)
        from(t.soak, lx, ly, lw, lh)
        continue
      }
      if (!t.card) ready(t)
      const cut = (op) => {
        tmp.x.globalAlpha = 1
        tmp.x.globalCompositeOperation = op
        tmp.x.drawImage(t.mask.c, -EDGE, -EDGE, t.mask.w, t.mask.h)
      }
      let s = scratch(lw, lh)
      s.x.translate(-lx, -ly)
      throwAt(s.x, mine, color, 0.85)
      cut('destination-out')
      t.card.x.globalCompositeOperation = 'source-atop'
      from(t.card, lx + EDGE, ly + EDGE, lw, lh)
      t.card.x.globalCompositeOperation = 'source-over'
      s = scratch(lw, lh)
      s.x.translate(-lx, -ly)
      throwAt(s.x, mine, colors.ink, 1.5)
      cut('destination-in')
      from(t.ink, lx + EDGE, ly + EDGE, lw, lh)
      count(t, mine)
    }
  }

  /* ---------- the stencils ---------- */

  // cut the card, just before it comes into view
  function ready(t) {
    if (t.card || t.state !== 'up') return
    const [w, h] = [t.w + EDGE * 2, t.h + EDGE * 2]
    const held = t.el.style.transform
    t.el.style.transform = 'none'
    const words = readWords(t.words)
    t.el.style.transform = held
    t.mask = sheet(w, h, D)
    t.mask.x.translate(EDGE, EDGE)
    writeWords(t.mask.x, words, '#000')
    t.ink = sheet(w, h, D)
    t.card = sheet(w, h, D)
    paintCard(t.card, t.mask, t, colors)
    for (const s of [t.card, t.ink]) {
      s.c.style.cssText = `position:absolute;left:${-EDGE}px;top:${-EDGE}px;width:${w}px;height:${h}px;pointer-events:none`
      t.host.append(s.c)
    }
    // which squares have a piece of a letter in them
    const [cw, ch] = [Math.ceil(t.w / CELL), Math.ceil(t.h / CELL)]
    const need = new Uint8Array(cw * ch)
    let all = 0
    for (const v of words) {
      if (v.dot) continue
      const top = v.y - v.h * 0.55
      for (let j = Math.floor(top / CELL); j * CELL < v.y; j++)
        for (let i = Math.floor(v.x / CELL); i * CELL < v.x + v.w; i++) {
          if (i < 0 || j < 0 || i >= cw || j >= ch || need[j * cw + i]) continue
          need[j * cw + i] = 1
          all++
        }
    }
    t.count = { cw, ch, need, sum: new Float32Array(cw * ch), all, got: 0 }
  }
  function drop(t) {
    t.card?.c.remove()
    t.ink?.c.remove()
    t.card = t.ink = t.mask = t.count = null
    t.touched = false
  }

  function count(t, list) {
    const { cw, ch, need, sum } = t.count
    const reach = still() ? R * 0.85 : R
    t.touched = true
    for (const s of list) {
      for (let j = Math.max(0, Math.floor((s.y - reach) / CELL)); j <= Math.min(ch - 1, (s.y + reach) / CELL); j++)
        for (let i = Math.max(0, Math.floor((s.x - reach) / CELL)); i <= Math.min(cw - 1, (s.x + reach) / CELL); i++) {
          const d = Math.hypot((i + 0.5) * CELL - s.x, (j + 0.5) * CELL - s.y) / reach
          if (d >= 1) continue
          const k = j * cw + i
          const was = sum[k]
          sum[k] += (1 - d * d) * s.a * (still() ? 9 : 1)
          if (need[k] && was < 1.5 && sum[k] >= 1.5) t.count.got++
        }
    }
    if (t.state === 'up' && t.count.got >= t.count.all * ENOUGH && !autos.some((a) => a.t === t)) finish(t)
  }

  // the tape gives, the card falls, and the words are on the wall
  function finish(t, { quiet = false } = {}) {
    if (t.state !== 'up') return
    t.state = 'down'
    onDone(t.id)
    if (quiet || still() || !t.card) return drop(t)
    const { card, ink, mask, count: tally } = t
    card.x.setTransform(1, 0, 0, 1, 0, 0)
    card.x.globalCompositeOperation = 'destination-out'
    card.x.drawImage(mask.c, 0, 0)
    t.host.append(card.c)
    const way = Math.random() < 0.5 ? -1 : 1
    card.c.style.transformOrigin = way > 0 ? '4% 4%' : '96% 4%'
    const fall = card.c.animate(
      [
        { transform: 'none', easing: 'cubic-bezier(.3,0,.3,1)' },
        { transform: `rotate(${way * 7}deg)`, offset: 0.24, easing: 'cubic-bezier(.5,0,.5,1)' },
        { transform: `rotate(${way * 5}deg)`, offset: 0.36, easing: 'cubic-bezier(.5,0,.9,.6)' },
        { transform: `translate(${way * 26}px, ${wall.h - t.y + 80}px) rotate(${way * 21}deg)` },
      ],
      { duration: 1150, fill: 'forwards' }
    )
    fall.onfinish = () => card.c.remove()
    t.falling = fall
    // letters that took too much paint let it run
    const wet = []
    for (let j = 0; j < tally.ch; j++) for (let i = 0; i < tally.cw; i++) if (tally.need[j * tally.cw + i] && tally.sum[j * tally.cw + i] > 26 && !(j + 1 < tally.ch && tally.need[(j + 1) * tally.cw + i])) wet.push([i, j, tally.sum[j * tally.cw + i]])
    for (let n = 0; n < Math.min(6, wet.length / 7); n++) {
      const [i, j, much] = wet[Math.floor(Math.random() * wet.length)]
      const [x, y] = world(t, (i + 0.5) * CELL, j * CELL + 4)
      drips.push({ x, y, to: 14 + Math.min(46, much * 0.6) * Math.random(), gone: 0, r: 1.1 + Math.random() * 0.7, wait: 500 + Math.random() * 500, color: colors.ink })
    }
    // the sprayed letters hand over to the page's own text underneath them
    ink.c.animate([{ opacity: 1 }, { opacity: 1, offset: 0.6 }, { opacity: 0 }], { duration: 1500, fill: 'forwards' }).onfinish = () => ink.c.remove()
    t.card = t.ink = t.mask = t.count = null
    wake()
  }

  /* ---------- drips ---------- */

  function pool(list, color) {
    if (still()) return
    for (const s of list) {
      const key = `${Math.round(s.x / 16)},${Math.round(s.y / 16)}`
      const much = (pools.get(key) || 0) + s.a
      pools.set(key, much)
      if (much > 58) {
        pools.set(key, -90) // this patch has let go
        drips.push({ x: s.x + (Math.random() - 0.5) * R * 0.7, y: s.y + R * 0.25, to: 40 + Math.random() * 130, gone: 0, r: 1.6 + Math.random() * 1.3, wait: 900, color })
      }
    }
  }
  function run(d, dt) {
    if ((d.wait -= dt) > 0) return true
    const left = 1 - d.gone / d.to
    const step = Math.min(d.to - d.gone, Math.max(0.2, (0.09 * left + 0.012) * dt))
    const hit = things.find((t) => covers(t) && d.x > t.x && d.x < t.x + t.w && d.y > t.y && d.y < t.y + t.h)
    if (!hit)
      onWall(Math.floor(d.x - 6), Math.floor(d.y - 6), 12, Math.ceil(step + 14), (x) => {
        x.strokeStyle = x.fillStyle = d.color
        x.lineCap = 'round'
        x.lineWidth = d.r * (1.2 + left * 0.8)
        x.beginPath()
        x.moveTo(d.x, d.y)
        x.lineTo(d.x, d.y + step)
        x.stroke()
        if (left < 0.06) {
          x.beginPath()
          x.arc(d.x, d.y + step, d.r * 1.25, 0, TAU)
          x.fill()
        }
      })
    d.y += step
    d.gone += step
    return d.gone < d.to - 0.1
  }

  /* ---------- the can itself ---------- */

  let coneOn = false
  function breath(color) {
    const x = cone.getContext('2d')
    const k = cone.width / 80
    x.setTransform(k, 0, 0, k, 0, 0)
    x.clearRect(0, 0, 80, 80)
    if (!color || still()) return (coneOn = false)
    coneOn = true
    // the canvas starts 30px up and to the left of the point being painted
    const [nx, ny] = [30 + NOZZLE[0], 30 + NOZZLE[1]]
    const f = x.createLinearGradient(nx, ny, 30, 30)
    f.addColorStop(0, rgba(color, 0.75))
    f.addColorStop(1, rgba(color, 0.08))
    x.fillStyle = f
    x.beginPath()
    x.moveTo(nx, ny)
    x.lineTo(36, 6)
    x.quadraticCurveTo(6, 8, 10, 42)
    x.fill()
    x.fillStyle = color
    for (let i = 0; i < 34; i++) {
      const u = Math.random()
      const spread = u * 21
      x.globalAlpha = 0.9 - u * 0.4
      x.beginPath()
      x.arc(mix(nx, 28, u) + (Math.random() - 0.5) * spread * 1.6, mix(ny, 28, u) + (Math.random() - 0.5) * spread * 1.6, 0.5 + Math.random() * 1.1, 0, TAU)
      x.fill()
    }
    x.globalAlpha = 1
  }
  let canAt = [0, 0]
  function aim(x, y, on = false) {
    canAt = [x, y]
    can.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`
    if (on) can.dataset.on = ''
    else delete can.dataset.on
  }

  // no two puffs land in quite the same place or spread quite as far, so the edge stays soft however long the can lingers
  const puffAt = (x, y, a) => {
    const [turn, off] = [Math.random() * TAU, (Math.random() + Math.random() - 1) * R * 0.42]
    return { x: x + Math.cos(turn) * off, y: y + Math.sin(turn) * off, a, k: 0.72 + Math.random() * 0.42, turn: Math.random() * TAU, n: Math.floor(Math.random() * 8) }
  }

  function tick(now) {
    raf = 0
    if (gone) return
    const dt = Math.min(50, now - (last || now - 16))
    last = now
    let breathing = null

    if (hand?.on) {
      owed += dt
      const n = Math.floor(owed / BEAT)
      owed -= n * BEAT
      const list = []
      // the same paint is spread over however far the can has moved
      for (let i = 1; i <= n; i++) list.push(puffAt(mix(hand.px, hand.x, i / n), mix(hand.py, hand.y, i / n), 1))
      if (still() && !list.length) list.push(puffAt(hand.x, hand.y, 1))
      if (n) [hand.px, hand.py] = [hand.x, hand.y]
      lay(list, hand.color)
      pool(list, hand.color)
      breathing = hand.color
    }

    autos = autos.filter((a) => {
      if (a.t.state !== 'up') return false
      if ((a.wait -= dt) > 0) return true
      ready(a.t)
      const was = a.at
      a.at = Math.min(1, a.at + dt / a.ms)
      const n = Math.max(1, Math.ceil(((a.at - was) * a.long) / (R * 0.2)))
      const list = []
      for (let i = 1; i <= n; i++) {
        const [x, y] = world(a.t, ...a.path(mix(was, a.at, i / n)))
        list.push(puffAt(x, y, 1.5))
      }
      lay(list, a.color)
      const [x, y] = world(a.t, ...a.path(a.at))
      if (a.lead) {
        aim(x, y, true)
        breathing = a.color
      }
      if (a.at < 1) return true
      finish(a.t)
      if (a.lead) aim(x + 26, y + 18)
      return false
    })

    if (shine) {
      const was = shine.at
      shine.at = Math.min(1, was + dt / shine.ms)
      const e = shine.at < 0.5 ? 2 * shine.at ** 2 : 1 - (2 - 2 * shine.at) ** 2 / 2
      shine.draw(e)
      aim(...shine.path(e), true)
      breathing = '#ffffff'
      if (shine.at >= 1) {
        const { done } = shine
        shine = null
        breathing = null
        done()
      }
    }

    drips = drips.filter((d) => run(d, dt))
    if (breathing || coneOn) breath(breathing)
    if (hand?.on || autos.length || shine || drips.length) wake()
    else last = 0
  }
  function wake() {
    if (!raf && !gone) raf = requestAnimationFrame(tick)
  }

  return {
    set(list) {
      things.forEach(drop)
      things = list
    },
    // cut the cards that are about to be seen, and put away the untouched ones that are far off
    near(x, y, w, h) {
      for (const t of things) {
        if (t.type !== 'stencil' || t.state !== 'up') continue
        const away = Math.max(t.x - (x + w), x - (t.x + t.w), 0) / w + Math.max(t.y - (y + h), y - (t.y + t.h), 0) / h
        if (away < 0.7) ready(t)
        else if (away > 2.5 && t.card && !t.touched && !autos.some((a) => a.t === t)) drop(t)
      }
    },
    hit: (x, y) =>
      things.findLast((t) => {
        if (t.type !== 'stencil' || t.state !== 'up') return false
        const [a, b] = local(t, x, y)
        return a > 0 && b > 0 && a < t.w && b < t.h
      }),
    aim,
    get at() {
      return canAt
    },
    get busy() {
      return Boolean(autos.length || shine)
    },
    press(x, y, color) {
      hand = { x, y, px: x, py: y, on: true, color }
      owed = BEAT
      aim(x, y, true)
      wake()
    },
    drag(x, y) {
      if (!hand?.on) return
      // a long jump is laid in short stretches so that no patch grows large
      const far = Math.hypot(x - hand.x, y - hand.y)
      if (far > 260) [hand.px, hand.py] = [mix(hand.px, x, 1 - 260 / far), mix(hand.py, y, 1 - 260 / far)]
      ;[hand.x, hand.y] = [x, y]
      aim(x, y, true)
      wake()
    },
    release() {
      if (!hand?.on) return
      hand.on = false
      delete can.dataset.on
      wake()
    },
    // the can goes over a stencil by itself
    auto(id, { color, wait = 0, lead = true }) {
      const t = things.find((q) => q.id === id)
      if (!t || t.state !== 'up' || autos.some((a) => a.t === t)) return
      if (still()) return finish(t)
      const rows = Math.max(1, Math.round(t.h / (R * 1.25)))
      const inset = Math.min(R * 0.5, t.w * 0.1)
      const path = (u) => {
        const v = Math.min(u * rows, rows - 1e-6)
        const k = Math.floor(v)
        const f = v - k
        const across = k % 2 ? 1 - f : f
        return [mix(inset, t.w - inset, across), ((k + 0.5 + (f - 0.5) * 0.8) * t.h) / rows]
      }
      if (lead) autos.forEach((a) => (a.lead = false))
      autos.push({ t, path, at: 0, long: rows * t.w, ms: clamp(rows * 190 + 160, 520, 1500), wait, color, lead })
      wake()
    },
    finish(id, options) {
      const t = things.find((q) => q.id === id)
      if (t) finish(t, options)
    },
    light(o) {
      shine = { ...o, at: 0 }
      wake()
    },
    stopLight() {
      if (!shine) return
      const { done, draw } = shine
      shine = null
      draw(1)
      done(true)
    },
    clean() {
      tiles.forEach((t) => t.c.remove())
      tiles.clear()
      pools.clear()
      drips = []
      autos = []
      for (const t of things) {
        t.soak?.c.remove()
        t.soak = null
        if (t.type !== 'stencil') continue
        t.falling?.cancel()
        t.host.replaceChildren()
        t.card = t.ink = t.mask = t.count = null
        t.state = 'up'
      }
    },
    end() {
      gone = true
      cancelAnimationFrame(raf)
      things.forEach(drop)
      things.forEach((t) => {
        t.soak?.c.remove()
        t.host?.replaceChildren()
      })
      tiles.forEach((t) => t.c.remove())
      tiles.clear()
    },
  }
}
