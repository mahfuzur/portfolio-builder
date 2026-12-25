// The shaking: 600 flakes, a white-out, and the air clearing from the top down.
// The engine paints the inside of the glass and moves the globe. It stops by itself once the last flake has landed.
import { buildScene } from './scenes'
import { project, paint, GROUND } from './solids'
import { mix, fade } from './colour'

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v))
const smooth = (v) => {
  const t = clamp(v)
  return t * t * (3 - 2 * t)
}

export function createGlobe(canvas, m, { onSwap, onState, onMove }) {
  const g = canvas.getContext('2d')
  if (!g) return null
  const { colors, stops } = m
  let R = 0, ratio = 1, still = false, awake = false, frame = 0, last = 0, clock = 0
  let shown = 0, target = 0, open = stops[0].entries[0]?.n ?? -1
  let picked = null // an entry chosen while its miniature was still on the way
  let phase = 'rest' // rest, hold, auto, clear or stir
  let held = 0 // seconds the press has lasted
  let falling = false // was snow still coming down when it began?
  let white = 0 // how thick the whirl is, and the height above which the air is clear again
  let line = -1
  let energy = 0, load = 0, length = 3, told = false, timer = 0
  let hover = 0, px = 0, py = 0
  const pose = { lift: 0, vl: 0, tilt: 0, vt: 0, yaw: 0 }
  let flakes = [], airborne = 0, layer = 1
  let scene = null, key = ''
  let ghost = null, ghostLeft = 0
  const night = colors.room, snow = colors.snow
  const thick = mix(snow, night, 0.05), veil = mix(snow, '#7fa0ba', 0.4), bright = mix(snow, '#ffffff', 0.5)

  // soft clumps that give the white-out something to whirl
  const puff = document.createElement('canvas')
  puff.width = puff.height = 128
  const shade = document.createElement('canvas')
  shade.width = shade.height = 128
  for (const [c, tone] of [[puff, bright], [shade, veil]]) {
    const q = c.getContext('2d')
    const f = q.createRadialGradient(64, 64, 0, 64, 64, 64)
    f.addColorStop(0, fade(tone, 0.55))
    f.addColorStop(0.5, fade(tone, 0.22))
    f.addColorStop(1, fade(tone, 0))
    q.fillStyle = f
    q.fillRect(0, 0, 128, 128)
  }
  const puffs = Array.from({ length: 22 }, (_, i) => ({ a: i * 2.399, r: 0.25 + 0.7 * Math.sqrt(((i * 7) % 22) / 22), y: -0.7 + (((i * 5) % 22) / 22) * 1.6, s: 0.5 + ((i * 3) % 7) * 0.08, dark: i % 3 === 0 }))

  // the same start on every visit
  let seed = 20187
  const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646
  const fresh = (up) => {
    const a = rnd() * 6.283, r = Math.sqrt(rnd()) * 0.86
    return { x: Math.cos(a) * r, z: Math.sin(a) * r, y: up ? -0.1 + rnd() * 0.95 : GROUND, vx: 0, vy: 0, vz: 0, size: 0.0042 + rnd() ** 2 * 0.0062, fall: 0.085 + rnd() * 0.17, sway: rnd() * 6.283, turn: rnd(), rest: !up }
  }
  const people = (n) => {
    if (flakes.length === n) return
    seed = 20187
    flakes = Array.from({ length: n }, (_, i) => fresh(!still && i < n * 0.09))
    airborne = flakes.filter((f) => !f.rest).length
  }

  const build = () => {
    const depth = still ? 1 : Math.round(clamp(layer, 0.25, 1) * 20) / 20
    const now = `${shown}/${open}/${depth}`
    if (now === key) return
    key = now
    scene = buildScene(stops[shown], open, depth, colors, m.rtl)
  }

  const floorAt = (x, z) => {
    let y = GROUND
    for (const l of scene.ledges) if (x > l[0] && x < l[1] && z > l[2] && z < l[3] && l[4] > y) y = l[4]
    return y
  }

  function drawFlakes(near) {
    const s = Math.sin(pose.yaw), c = Math.cos(pose.yaw)
    const dim = white > 0.6 && line > 0.2
    for (const tint of dim ? [0, 1] : [0]) {
      g.fillStyle = tint ? veil : bright
      g.strokeStyle = g.fillStyle
      g.beginPath()
      const streak = []
      for (const f of flakes) {
        if (f.rest || (dim && f.turn < 0.5) === !tint) continue
        const z = -f.x * s + f.z * c
        if (z > 0.05 !== near) continue
        const x = f.x * c + f.z * s, k = 5 / (5 - z)
        const X = x * k * R, Y = -(f.y * 0.969 - z * 0.247) * k * R, r = f.size * k * R
        const v = Math.hypot(f.vx, f.vy)
        if (v > 0.7) streak.push(X, Y, X - (f.vx * c + f.vz * s) * R * 0.018, Y + f.vy * R * 0.018, r)
        g.moveTo(X + r, Y)
        g.arc(X, Y, r, 0, 6.284)
      }
      g.fill()
      for (let i = 0; i < streak.length; i += 5) {
        g.lineWidth = streak[i + 4] * 1.5
        g.beginPath()
        g.moveTo(streak[i], streak[i + 1])
        g.lineTo(streak[i + 2], streak[i + 3])
        g.stroke()
      }
    }
  }

  function drawWhite() {
    if (white < 0.004) return
    const a = smooth(white)
    const edge = 0.42 // how soft the lower side of the clear air is
    const top = -(line + edge / 2) * R, low = -(line - edge / 2) * R
    if (line > 1.2) g.fillStyle = fade(thick, a)
    else {
      const f = g.createLinearGradient(0, top, 0, low)
      for (let i = 0; i <= 4; i++) f.addColorStop(i / 4, fade(thick, a * smooth(i / 4)))
      g.fillStyle = f
    }
    g.fillRect(-R, -R, R * 2, R * 2)
    for (const p of puffs) {
      const q = p.a + clock * 0.9 * (0.4 + energy)
      const x = Math.cos(q) * p.r, y = p.y + Math.sin(q * 0.7 + p.r * 5) * 0.12
      const k = a * smooth((line - y) / 0.4 + 0.65) * (0.55 + 0.45 * Math.sin(q))
      if (k < 0.02) continue
      g.globalAlpha = clamp(k)
      const w = p.s * R * 1.5
      g.drawImage(p.dark ? shade : puff, x * R - w / 2, -y * R - w * 0.38, w, w * 0.76)
    }
    g.globalAlpha = 1
  }

  const font = getComputedStyle(canvas).fontFamily
  function draw() {
    if (!R) return
    build()
    g.setTransform(ratio, 0, 0, ratio, canvas.width / 2, canvas.height / 2)
    g.clearRect(-R, -R, R * 2, R * 2)
    // the round edge is cut by the style sheet, which does it more smoothly than a canvas can
    const hidden = white > 0.995 && line > 1.2
    if (!hidden) {
      const all = project(scene, pose.yaw, R, colors)
      paint(g, all.slice(0, all.cut), font)
      drawFlakes(false)
      paint(g, all.slice(all.cut), font)
    }
    drawWhite()
    if (hidden) drawFlakes(false)
    drawFlakes(true)
    if (ghost && ghostLeft > 0) {
      g.setTransform(1, 0, 0, 1, 0, 0)
      g.globalAlpha = clamp(ghostLeft)
      g.drawImage(ghost, 0, 0)
      g.globalAlpha = 1
    }
    onMove(pose, energy)
  }

  const arrive = () => {
    if (shown !== target) {
      shown = target
      open = picked ?? stops[shown].entries[0]?.n ?? -1
    }
    picked = null
    onSwap(shown)
  }

  // the press is over: the new miniature is put in place while nothing can be seen
  const settle = () => {
    arrive()
    phase = 'clear'
    line = 1.3
    white = 1
    length = 2.3 + 4.2 * load
    onState('clear')
  }

  function step(dt) {
    clock += dt
    const full = m.hold / 1000
    if (phase === 'hold') {
      held += dt
      load = clamp((held - full) / 3)
      const slack = Math.min(0.3, full * 0.3)
      if (held > 0.16) energy += (clamp((held - 0.1) / (full * 0.8)) - energy) * Math.min(1, dt * 6)
      if (held > slack) {
        // rising out of a scene that was still clearing, or out of clear air
        if (white > 0.02 && line < 1.2) line = Math.min(1.3, line + dt * 3.4)
        else line = 1.3
        white = Math.min(1, white + dt / Math.max(0.35, full - slack))
      }
      if (!told && white >= 1 && line > 1.2) {
        told = true
        onState('white')
      }
    } else if (phase === 'auto') {
      held += dt
      energy += (1 - energy) * Math.min(1, dt * 5)
      line = white > 0.02 && line < 1.2 ? Math.min(1.3, line + dt * 3.4) : 1.3
      white = Math.min(1, white + dt / 0.6)
      if (white >= 1 && line > 1.2 && held > 0.75) {
        load = 0
        settle()
      }
    } else {
      energy *= Math.exp(-dt * (phase === 'stir' ? 2.6 : 1.7))
      if (energy < 0.004) energy = 0
      if (phase === 'stir') {
        white = Math.max(0, white - dt / 0.55)
        if (!white && !energy) phase = 'rest'
      } else if (phase === 'clear') {
        // slow at the top, where the roof comes out, and quicker over the ground
        line -= (dt / length) * 2.25
        if (line < -0.95) {
          white = 0
          phase = 'rest'
          onState('rest')
        }
      }
    }

    // flakes
    const lift = phase === 'hold' ? 0.12 * clamp(held / 0.3) + 0.5 * clamp((held - 0.25) / (full * 0.7)) + 0.4 * load : phase === 'auto' ? 0.62 : 0
    let up = 0
    const dir = px < -0.05 ? -1 : 1
    for (const f of flakes) {
      if (f.rest) {
        if (energy > 0.02 && f.turn < lift) {
          f.rest = false
          f.y += 0.01
          f.vy = 0.5 + rnd() * 0.9
        } else continue
      }
      up++
      if (energy > 0.03) {
        const r = Math.hypot(f.x, f.z) || 0.01, w = energy * (2.4 + f.turn * 2.4) * dir
        const round = f.sway + clock * 3.1
        const tx = f.z * w + Math.sin(round) * 0.5 * energy + px * 0.7 * energy
        const tz = -f.x * w + Math.cos(round * 1.3) * 0.5 * energy
        // up along the glass and down the middle; once the hand is gone the flakes are left hanging in the air
        const ty = energy * ((r > 0.42 ? 1.15 : -0.95) + Math.sin(round * 0.7) * 0.9 - py * 0.5) * (phase === 'hold' || phase === 'auto' ? 1 : 0.3) - f.fall
        const q = Math.min(1, dt * 5.5)
        f.vx += (tx - f.vx) * q
        f.vy += (ty - f.vy) * q
        f.vz += (tz - f.vz) * q
      } else {
        const q = Math.min(1, dt * 1.5)
        f.vx += (Math.sin(clock * 0.9 + f.sway) * 0.055 - f.vx) * q
        f.vz += (Math.cos(clock * 0.7 + f.sway) * 0.04 - f.vz) * q
        f.vy += (-f.fall * (f.drop || 1) - f.vy) * Math.min(1, dt * (f.drop ? 7 : 1.6))
      }
      f.x += f.vx * dt
      f.y += f.vy * dt
      f.z += f.vz * dt
      const far = Math.hypot(f.x, f.y, f.z)
      if (far > 0.95) {
        const k = 0.95 / far
        f.x *= k
        f.y *= k
        f.z *= k
        const out = (f.vx * f.x + f.vy * f.y + f.vz * f.z) / 0.9025
        if (out > 0) {
          f.vx -= f.x * out
          f.vy -= f.y * out
          f.vz -= f.z * out
        }
      }
      if (f.vy < 0 && f.y <= floorAt(f.x, f.z)) {
        if (energy > 0.12) {
          f.y = Math.max(f.y, GROUND)
          f.vy = 0.4 * energy
        } else {
          f.rest = true
          f.y = GROUND
          f.drop = 0
          up--
        }
      }
    }
    airborne = up
    const rested = 1 - up / flakes.length
    layer += (0.3 + 0.7 * rested ** 1.5 - layer) * Math.min(1, dt * 1.4)

    // the hand: a lift, a lean and a rattle
    const holding = phase === 'hold' && held > 0.1, auto = phase === 'auto'
    pose.vl += ((holding ? 1 : auto ? 0.7 : 0) - pose.lift) * dt * 130 - pose.vl * Math.min(1, dt * 13)
    pose.lift += pose.vl * dt
    pose.vt += ((holding ? px * 1.05 : auto ? Math.sin(held * 9) * 0.3 : 0) - pose.tilt) * dt * 90 - pose.vt * Math.min(1, dt * 11)
    pose.tilt += pose.vt * dt
    const look = holding ? px * 0.42 : hover * 0.13
    pose.yaw += (look - pose.yaw) * Math.min(1, dt * 5)
    pose.jx = energy && (holding || auto) ? Math.sin(clock * 43) * energy : 0
    pose.jr = energy && (holding || auto) ? Math.sin(clock * 37 + 1) * energy : 0
    return phase !== 'rest' || up > 0 || energy > 0 || Math.abs(pose.lift) + Math.abs(pose.vl) + Math.abs(pose.tilt) + Math.abs(pose.vt) > 0.003 || Math.abs(look - pose.yaw) > 0.002 || Math.abs(layer - 1) > 0.02
  }

  function tick(t) {
    frame = 0
    if (!awake) return
    let dt = last ? (t - last) / 1000 : 0.016
    last = t
    let more
    if (still) {
      ghostLeft -= dt / 0.45
      more = ghostLeft > 0
    } else {
      // a slow computer gets several small steps, so that nothing jumps
      dt = Math.min(dt, 0.25)
      while (dt > 0) {
        more = step(Math.min(dt, 0.034))
        dt -= 0.034
      }
    }
    draw()
    if (more) frame = requestAnimationFrame(tick)
    else {
      last = 0
      if (still) ghost = null
      else {
        layer = 1
        Object.assign(pose, { lift: 0, vl: 0, tilt: 0, vt: 0, jx: 0, jr: 0 })
        draw()
      }
    }
  }
  const wake = () => {
    if (awake && !frame) {
      last = 0
      frame = requestAnimationFrame(tick)
    }
  }

  // with reduced motion a scene gives way to the next in one soft fade
  const crossfade = () => {
    ghost = document.createElement('canvas')
    ghost.width = canvas.width
    ghost.height = canvas.height
    if (canvas.width) ghost.getContext('2d').drawImage(canvas, 0, 0)
    ghostLeft = 1
    arrive()
    onState('rest')
    wake()
  }

  return {
    press(next) {
      if (phase === 'hold') return
      target = next
      told = false
      held = 0
      if (still) {
        phase = 'hold'
        onState('hold')
        timer = setTimeout(() => {
          told = true
          onState('white')
        }, m.hold)
        return
      }
      // a press while the snow is coming down may only be a tap: see letGo
      falling = airborne > 0
      phase = 'hold'
      onState('hold')
      wake()
    },
    move(x, y) {
      px = clamp(x, -1, 1)
      py = clamp(y, -1, 1)
    },
    hover(x) {
      if (still) return
      hover = clamp(x, -1, 1)
      if (phase === 'rest') wake()
    },
    letGo() {
      if (phase !== 'hold') return
      px = py = 0
      if (still) {
        clearTimeout(timer)
        phase = 'rest'
        if (told) crossfade()
        else onState('soon')
        return
      }
      if (told) return settle()
      if (falling && held < 0.3) {
        // one tap on the glass: whatever is still in the air drops at once
        for (const f of flakes) if (!f.rest) f.drop = 7 + f.turn * 4
        energy = 0
        phase = white > 0 ? 'clear' : 'rest'
        length = 0.55
        if (phase === 'rest') onState('rest')
        return
      }
      phase = 'stir'
      onState('soon')
    },
    // straight to a stop, with no holding
    go(next) {
      target = next
      picked = null
      if (still) {
        clearTimeout(timer)
        phase = 'rest'
        return crossfade()
      }
      if (phase === 'hold') px = py = 0
      if (phase === 'clear' && line > 0.95) return settle()
      if (phase !== 'auto') {
        phase = 'auto'
        held = 0
        onState('auto')
      }
      wake()
    },
    light(n) {
      if (shown !== target && phase !== 'hold') return void (picked = n)
      open = n
      if (!frame) draw()
    },
    resize(r) {
      R = r
      ratio = Math.min(2, window.devicePixelRatio || 1)
      canvas.width = canvas.height = Math.round(r * 2 * ratio)
      people(r < 175 ? m.flakes.phone : m.flakes.wide)
      build()
      draw()
      wake()
    },
    still(v) {
      if (still === v) return
      still = v
      clearTimeout(timer)
      phase = 'rest'
      energy = white = hover = 0
      line = -1
      ghost = null
      ghostLeft = 0
      for (const f of flakes) f.rest = true
      layer = 1
      if (shown !== target) arrive()
      Object.assign(pose, { lift: 0, vl: 0, tilt: 0, vt: 0, yaw: 0, jx: 0, jr: 0 })
      draw()
    },
    awake(v) {
      awake = v
      if (v) wake()
      else {
        cancelAnimationFrame(frame)
        frame = 0
      }
    },
    destroy() {
      awake = false
      clearTimeout(timer)
      cancelAnimationFrame(frame)
    },
  }
}
