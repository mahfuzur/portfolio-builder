// The day itself. It keeps two places on the arc: where the sun is, and where the sky is. The sky follows the sun and is
// never faster than the whole day in about three seconds, so no jump or quick drag can make the screen flash.
import { chance, clamp, smooth } from './chance'
import { MARGIN, paint } from './clouds'
import { css, mix } from './colour'
import { hourAt } from './model'

const FASTEST = 0.36 // of the arc, in a second
const FADE = 0.9 // seconds, the change from one sky to another when motion is reduced
const OPENING = 4.4 // seconds, the sunrise
const LIGHT = { small: -0.9, tower: -0.25, row: 0.8, streak: 0.8 }
const TONE = { small: 'morning', tower: 'noon', row: 'afternoon', streak: 'evening' }

export function createDay({ stage, canvas, sun, model, colours, drift, onShow }) {
  const c = canvas.getContext('2d')
  const { stops, marks } = model
  const D = { u: 0, sky: 0, from: 0, to: 0, t: 1, dur: 1, dragging: false, still: false, fade: 1, was: 0, open: 1, shown: -2, frame: 0, last: 0, time: 0, seen: true, geo: null, clouds: [], pick: {}, mist: [], stars: [] }

  // ---- what there is to draw in a window of this size
  function resize(geo, boxes) {
    D.geo = geo
    canvas.width = Math.round(geo.W * geo.dpr)
    canvas.height = Math.round(geo.H * geo.dpr)
    const old = D.clouds
    D.clouds = stops.flatMap((stop, s) =>
      boxes[s].map((box, i) => {
        const item = stop.items[i]
        const key = [stop.id, i, Math.round(box.w), Math.round(box.h)].join(' ')
        const kept = old.find((x) => x.key === key)
        const rand = chance(key)
        return { key, stop, s, i, item, box, made: kept?.made, born: kept?.born || 0, lit: kept?.lit ?? 1, phase: rand() * 6.28, pace: 0.8 + rand() * 0.5 }
      }),
    )
    const rand = chance(model.name)
    const n = Math.round(clamp((geo.W * geo.H) / 5200, 70, 260))
    D.stars = Array.from({ length: n }, () => {
      const y = rand() ** 1.35
      const big = rand()
      return { x: rand() * geo.W, y: y * geo.horizon, r: big > 0.95 ? 2 : big > 0.7 ? 1.35 : 0.95, a: (0.45 + rand() * 0.55) * (1 - y * 0.6), p: rand() * 6.28 }
    })
    const wide = Math.max(geo.W * 0.62, 460)
    D.mist = Array.from({ length: 13 }, (_, i) => {
      const k = i / 12
      const h = geo.horizon * (0.085 + rand() * 0.05)
      return { made: D.mist[i]?.made, w: wide * (0.8 + rand() * 0.5), h, x: ((i * 0.618 + 0.18) % 1) * geo.W, y: geo.horizon - h * 0.7 - geo.horizon * 0.2 * k ** 1.3, thin: 1 - 0.5 * k, side: i % 2 ? 1 : -1, high: rand(), phase: rand() * 6.28 }
    })
    wake()
  }

  // clouds are painted one in a frame, the ones that are wanted first
  function bake() {
    const near = [...D.clouds].filter((x) => !x.made).sort((a, b) => Math.abs(a.stop.u - D.sky) - Math.abs(b.stop.u - D.sky))[0]
    const bare = D.mist.find((x) => !x.made)
    if (bare && D.sky < 0.3) bare.made = paint('mist', bare.w, bare.h, `mist${D.mist.indexOf(bare)}`, { tone: colours.tones.mist }, 0.8)
    else if (near) {
      const { box, item, stop } = near
      const kind = { tower: 'heap', small: 'heap', row: 'ripple', streak: 'streak' }[stop.cloud]
      const options = { light: LIGHT[stop.cloud], tone: colours.tones[TONE[stop.cloud]], heads: item.heads, tall: stop.cloud === 'tower', letters: item.letters, size: box.size, parts: item.parts }
      near.made = paint(kind, box.w, box.h, item.seed, options, Math.max(1, D.geo.dpr))
      near.born = D.time
    } else return false
    return true
  }

  // ---- the state of the air at a place on the arc
  function sample(u) {
    const hour = hourAt(marks, u)
    const g = model.set
    const down = D.geo.down
    const night = smooth((u - g - (1 - g) * 0.3) / ((1 - g) * 0.6))
    return {
      colours: colours.at(hour),
      night,
      light: smooth(1 - clamp((u - g * 0.85) / (g * 0.3))),
      weights: stops.map((s) => smooth(1 - Math.abs(u - s.u) / (model.step * 0.78))),
      dawn: smooth(1 - u / (model.step * 0.8)),
      // shadows point away from the sun, long when it is low; the moon throws a faint one
      lean: u <= down ? 0.45 - 2.8 * (1 - (2 * Math.min(u, g)) / g) : 1.5,
      drop: u <= down ? 0.2 : 0.22,
      dark: u <= g ? 0.55 : u <= down ? 0.55 * (1 - (u - g) / (down - g)) : 0.3 * smooth((u - down) / ((1 - down) * 0.7)),
    }
  }

  function blend(a, b, t) {
    const n = (x, y) => x + (y - x) * t
    return {
      colours: a.colours.map((x, i) => mix(x, b.colours[i], t)),
      weights: a.weights.map((x, i) => n(x, b.weights[i])),
      // a shadow does not swing when motion is reduced: it goes and comes back
      lean: t < 0.5 ? a.lean : b.lean,
      drop: t < 0.5 ? a.drop : b.drop,
      dark: t < 0.5 ? a.dark * (1 - t * 2) : b.dark * (t * 2 - 1),
      night: n(a.night, b.night),
      light: n(a.light, b.light),
      dawn: n(a.dawn, b.dawn),
    }
  }

  function draw() {
    const { geo } = D
    const { W, H } = geo
    const opened = 1 - (1 - D.open) ** 2.4
    const air = D.fade < 1 ? blend(sample(D.was), sample(D.sky), smooth(D.fade)) : sample(D.sky)
    if (D.open < 1) air.colours = air.colours.map((x, i) => mix(colours.early[i], x, smooth(D.open * 1.25)))

    // sky, land and shadows are drawn by the page itself
    const st = stage.style
    air.colours.forEach((x, i) => st.setProperty(`--s${i}`, css(x)))
    st.setProperty('--ground', css(colours.ground(air.colours, air.light)))
    st.setProperty('--lean', air.lean.toFixed(3))
    st.setProperty('--drop', air.drop.toFixed(3))
    st.setProperty('--dark', air.dark.toFixed(3))
    st.setProperty('--line', css(mix(colours.land, colours.cloud, smooth(air.night * 1.2))))

    // the sun or the moon on the arc
    const moon = D.u > geo.down
    const lift = D.open < 1 ? (1 - opened) * geo.r * 2.1 : 0
    const x = geo.X(D.u)
    const y = geo.Y(D.u) + lift
    const px = model.rtl ? W - x : x
    sun.style.transform = `translate3d(${px.toFixed(1)}px,${y.toFixed(1)}px,0)`
    sun.dataset.moon = moon ? '1' : ''
    const high = clamp(geo.alt(D.u))
    st.setProperty('--sun', css(colours.sun(high)))

    c.setTransform(geo.dpr, 0, 0, geo.dpr, 0, 0)
    c.clearRect(0, 0, W, H)
    if (model.rtl) c.transform(-1, 0, 0, 1, W, 0)

    if (air.night > 0.01) {
      c.fillStyle = css(colours.cloud)
      const text = geo.pad + geo.measure
      for (const s of D.stars) {
        // fewer behind the words, none behind the links
        const b = geo.links
        if (s.x > b.x - 6 && s.x < b.x + b.w && s.y < H - b.bottom + 4 && s.y > H - b.bottom - b.h - 4) continue
        const quiet = s.x < text && s.y < geo.open ? 0.35 : 1
        const wink = D.still ? 1 : 0.82 + 0.18 * Math.sin(D.time * 0.5 + s.p)
        c.globalAlpha = air.night * s.a * quiet * wink
        c.beginPath()
        c.arc(s.x, s.y, s.r, 0, 6.2832)
        c.fill()
      }
      c.globalAlpha = 1
    }

    // the light round it, a wide one and a close one
    const glow = (radius, colour, a) => {
      const gr = c.createRadialGradient(x, y, 0, x, y, radius)
      gr.addColorStop(0, css(colour, a))
      gr.addColorStop(0.25, css(colour, a * 0.5))
      gr.addColorStop(0.6, css(colour, a * 0.12))
      gr.addColorStop(1, css(colour, 0))
      c.fillStyle = gr
      c.fillRect(x - radius, y - radius, radius * 2, radius * 2)
    }
    if (moon) {
      const up = smooth((D.u - geo.down) / (1 - geo.down))
      glow(geo.r * 6, colours.cloud, 0.2 * up)
    } else {
      const setting = smooth(1 - (D.u - geo.set) / (geo.down - geo.set))
      const warm = colours.shine(high * 0.7)
      glow(Math.min(W * 0.6, 720) * (D.u > geo.set * 0.8 ? 1 - 0.52 * smooth((D.u / geo.set - 0.8) / 0.2) : 1), warm, (0.62 - 0.32 * high) * setting * (0.6 + 0.4 * opened))
      glow(geo.r * 3.6, mix(colours.shine(high), colours.sun(high), 0.45), 0.85 * setting)
    }

    for (const cloud of D.clouds) {
      const w = air.weights[cloud.s]
      if (w < 0.004 || !cloud.made) continue
      const { box } = cloud
      const wave = D.time * (0.13 / Math.sqrt(box.sway / 20)) * cloud.pace * drift + cloud.phase
      const calm = D.still || !drift
      // it gathers from the windward side and thins out to the lee
      const wind = D.still ? 0 : clamp((D.sky - cloud.stop.u) / model.step, -1, 1) * 46
      const dx = (calm ? 0 : Math.sin(wave) * box.sway) + wind
      const dy = calm ? 0 : Math.sin(wave * 0.73 + 1) * Math.min(3, box.h * 0.04)
      const grown = 0.95 + 0.05 * smooth(w * 1.2)
      const bw = box.w * grown
      const bh = box.h * grown
      const bx = box.x + (box.w - bw) / 2 + dx - bw * MARGIN
      const by = box.y + (box.h - bh) + dy - bh * MARGIN
      const age = smooth((D.time - cloud.born) / 0.7)
      const sharp = smooth((w - 0.3) / 0.7)
      const soft = smooth(w / 0.55) * (1 - sharp)
      const tone = 0.7 + 0.3 * cloud.lit
      if (soft > 0.01) {
        c.globalAlpha = soft * age * tone
        c.drawImage(cloud.made.soft, bx, by, bw * (1 + 2 * MARGIN), bh * (1 + 2 * MARGIN))
      }
      if (sharp > 0.01) {
        c.globalAlpha = sharp * age * tone
        c.drawImage(cloud.made.sharp, bx, by, bw * (1 + 2 * MARGIN), bh * (1 + 2 * MARGIN))
      }
    }

    if (air.dawn > 0.01) {
      // at sunrise the mist stands high round the name, then sinks and parts to both sides
      const up = 1 - opened
      for (const m of D.mist) {
        if (!m.made) continue
        const dx = D.still || !drift ? 0 : Math.sin(D.time * 0.05 * drift + m.phase) * 38
        const mx = m.x + dx + (1 - air.dawn) * m.side * 90 - m.side * up * geo.W * 0.16
        const my = m.y - up * geo.horizon * (0.16 + 0.42 * m.high)
        c.globalAlpha = air.dawn * m.thin * (0.92 - 0.2 * up)
        c.drawImage(m.made.sharp, mx - m.w * (0.5 + MARGIN), my - m.h * MARGIN, m.w * (1 + 2 * MARGIN), m.h * (1 + 2 * MARGIN))
      }
    }
    c.globalAlpha = 1
  }

  // ---- moving
  const nearest = (u) => stops.reduce((best, s, i) => (Math.abs(s.u - u) < Math.abs(stops[best].u - u) ? i : best), 0)

  function step(now) {
    D.frame = 0
    if (!D.seen || !D.geo) return
    const dt = Math.min(0.05, (now - D.last) / 1000 || 0)
    const resting = !D.dragging && D.t >= 1 && D.sky === D.u && D.open >= 1 && D.fade >= 1
    // at rest thirty pictures a second are plenty for a cloud
    if (resting && now - D.last < 30 && D.last) {
      D.frame = requestAnimationFrame(step)
      return
    }
    D.last = now
    D.time += dt
    const baking = bake()
    if (D.t < 1) {
      D.t = Math.min(1, D.t + dt / D.dur)
      D.u = D.t < 1 ? D.from + (D.to - D.from) * smooth(D.t) : D.to
    }
    if (D.open < 1) D.open = Math.min(1, D.open + dt / OPENING)
    if (D.still) {
      if (D.fade < 1) D.fade = Math.min(1, D.fade + dt / FADE)
      else if (!D.dragging && D.sky !== D.u) {
        D.was = D.sky
        D.sky = D.u
        D.fade = 0
      }
    } else if (D.sky !== D.u) {
      const gap = D.u - D.sky
      const move = clamp(gap * (1 - Math.exp(-dt / 0.1)), -FASTEST * dt, FASTEST * dt)
      D.sky = Math.abs(gap) < 0.0008 ? D.u : D.sky + move
    }
    let changing = false
    for (const cloud of D.clouds) {
      const picked = cloud.stop.kind !== 'pick' || cloud.stop.items.length < 2 || (D.pick[cloud.stop.id] || 0) === cloud.i
      const to = picked ? 1 : 0
      if (cloud.lit !== to) {
        cloud.lit = D.still ? to : cloud.lit + clamp(to - cloud.lit, -dt * 3, dt * 3)
        changing = true
      }
    }
    draw()

    // words are only there near their hour, where the sky is right for them
    const at = nearest(D.sky)
    const show = Math.abs(stops[at].u - D.sky) < model.step * 0.2 && !(D.still && (D.dragging || D.fade < 0.5)) ? at : -1
    if (show !== D.shown) {
      D.shown = show
      onShow(show)
    }
    const quiet = D.still || !drift
    if (!quiet || baking || changing || D.t < 1 || D.sky !== D.u || D.open < 1 || D.fade < 1 || D.clouds.some((x) => D.time - x.born < 0.8)) D.frame = requestAnimationFrame(step)
  }

  function wake() {
    if (!D.frame && D.seen) {
      D.last = 0
      D.frame = requestAnimationFrame(step)
    }
  }

  return {
    resize,
    // travel to an hour that has a chapter
    go(i, { jump = false } = {}) {
      const to = stops[i].u
      D.dragging = false
      if (jump) {
        D.u = D.sky = D.to = to
        D.t = 1
        D.fade = 1
      } else if (D.still) {
        D.u = D.to = to
        D.t = 1
      } else {
        D.from = D.u
        D.to = to
        D.t = 0
        D.dur = clamp(0.8 + 2.9 * Math.abs(to - D.u), 0.6, 3.6)
      }
      wake()
    },
    // follow a hand
    drag(u) {
      D.dragging = true
      D.t = 1
      D.u = clamp(u)
      wake()
      return nearest(D.u)
    },
    let() {
      return nearest(D.u)
    },
    pick(id, i) {
      D.pick[id] = i
      wake()
    },
    still(on) {
      D.still = on
      if (on) D.open = 1
      wake()
    },
    open() {
      D.open = 0
      wake()
    },
    see(on) {
      D.seen = on
      if (on) wake()
    },
    stop() {
      D.seen = false
      cancelAnimationFrame(D.frame)
    },
  }
}
