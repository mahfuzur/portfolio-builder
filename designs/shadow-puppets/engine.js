// The puppeteer's hands. Holds where every puppet is, moves it, bends it, and says when a tableau is made.
//
// A puppet has a place along the paper (x, in pixels) and a distance from it (d: 0 against the paper, 1 at the lamp).
// Up and down on the screen is that distance: a puppet drawn up is drawn away, so its shadow grows and softens.
import { draw, drawShape, flow } from './outline'
import { joints, mix, POSES, stride } from './figure'

export const NEAR = 40 // pixels from its mark at which a puppet counts as standing on it
const FLOW = 700 // milliseconds for one silhouette to become another
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2)
const clamp = (v, a, b) => Math.min(b, Math.max(a, v))

// Critically damped following: no overshoot, whatever the frame rate.
function follow(from, to, v, time, dt, most = Infinity) {
  const omega = 2 / time
  const k = omega * dt
  const decay = 1 / (1 + k + 0.48 * k * k + 0.235 * k * k * k)
  const change = clamp(from - to, -most * time, most * time)
  const temp = (v + omega * change) * dt
  return [from - change + (change + temp) * decay, (v - omega * temp) * decay]
}

export function createEngine({ nodes, plan, neutral, lantern, chair, reduced, on }) {
  const puppets = {}
  let size = { width: 0, unit: 1, reach: 160 }
  let scene = 0
  let set = false
  let frame = 0
  let before = 0
  let words = neutral.tree

  for (const id of Object.keys(nodes)) {
    puppets[id] = {
      id, x: 0, tx: 0, vx: 0, d: 0, td: 0, vd: 0, s: 1, ts: 1, line: plan.line(id), face: 1, tface: 1, tilt: 0, vtilt: 0,
      at: 'wing', held: false, wood: 0, phase: 0, roll: 0, gait: 0,
      shape: neutral[id], goal: neutral[id], morph: null,
      pose: POSES.rest, from: POSES.rest, to: POSES.rest, bend: 1, last: '',
    }
  }
  const figure = puppets.figure
  const cast = () => plan.cast(scene)
  const mark = (id) => plan.mark(scene, id, size)

  const shapeFor = (id) => {
    if (!set || !cast().includes(id)) return neutral[id]
    const wanted = plan.shape(scene, id)
    return wanted === 'words' ? words : wanted || neutral[id]
  }
  const reshape = (p, goal) => {
    if (p.goal === goal) return
    p.goal = goal
    if (reduced()) {
      p.shape = goal
      p.morph = null
      paint(p, goal)
    } else p.morph = { at: flow(p.shape, goal), t: 0 }
  }
  const bend = (name) => {
    const to = POSES[name] || POSES.rest
    if (figure.to === to) return
    figure.from = figure.pose
    figure.to = to
    figure.bend = reduced() ? 1 : 0
    if (reduced()) figure.pose = to
  }
  const paint = (p, shape) => {
    const node = nodes[p.id].path
    if (node) node.setAttribute('d', shape === p.goal ? drawShape(shape) : draw(shape.outline) + shape.holes.map(draw).join(''))
  }

  // sends every puppet that is not in the visitor's hand to where it belongs
  function send(where) {
    for (const p of Object.values(puppets)) {
      const inCast = cast().includes(p.id)
      const m = inCast ? mark(p.id) : null
      p.ts = m ? m.s : plan.rest[p.id][2]
      p.tface = m ? m.face : plan.face(p.id)
      if (p.held) continue
      if (inCast && (where === 'mark' || p.at === 'mark')) {
        p.at = 'mark'
        p.tx = m.x
        p.td = 0
      } else if (inCast && p.at === 'wing') {
        p.at = 'wait'
        ;[p.tx, p.td] = plan.wait(p.id, size)
      } else if (inCast && p.at === 'wait') [p.tx, p.td] = plan.wait(p.id, size)
      else if (!inCast) {
        p.at = 'wing'
        ;[p.tx, p.td] = plan.wing(p.id, size)
      }
    }
  }
  const jump = () => {
    for (const p of Object.values(puppets)) if (!p.held) Object.assign(p, { x: p.tx, d: p.td, s: p.ts, face: p.tface, vx: 0, vd: 0, gait: 0, tilt: 0 })
  }

  function begin() {
    if (set) return
    set = true
    for (const id of cast()) {
      const p = puppets[id]
      if (p.held) continue
      const m = mark(id)
      p.at = 'mark'
      p.tx = m.x
      p.td = 0
    }
    dress()
    on.set(scene)
  }
  function end() {
    if (!set) return
    set = false
    dress()
    on.end()
  }
  function dress() {
    for (const p of Object.values(puppets)) if (p.id !== 'figure' || lantern) reshape(p, shapeFor(p.id))
    if (!lantern) bend(set ? plan.pose(scene) : 'rest')
  }
  const away = (p) => {
    const m = mark(p.id)
    return Math.hypot(p.x - m.x, p.d * size.reach)
  }
  function check() {
    const all = cast().map((id) => puppets[id])
    if (!set && all.every((p) => away(p) <= NEAR && (p.held || p.at === 'mark' || p.at === 'free'))) begin()
    else if (set && all.some((p) => (p.held || p.at === 'free') && away(p) > NEAR + 8)) end()
  }

  function cue(next, keep) {
    if (set) {
      set = false
      on.end()
    }
    scene = next
    // puppets stay where they stand; only the ones the scene has no use for go back to the wings
    for (const p of Object.values(puppets)) if (p.at === 'mark' || p.at === 'bow') p.at = 'free'
    if (keep) puppets[keep].at = 'free'
    send('stay')
    dress()
    if (reduced()) jump()
    wake()
  }

  function step(p, dt, time) {
    if (p.held) {
      p.vx = clamp((p.tx - p.x) / Math.max(dt, 0.008), -1400, 1400) * 0.4 + p.vx * 0.6
      p.x = p.tx
      p.d = p.td
    } else {
      const walks = p.id === 'figure' && !lantern
      ;[p.x, p.vx] = follow(p.x, p.tx, p.vx, walks ? 0.34 : 0.24, dt, walks ? Math.max(260, size.width * 0.36) : 1800)
      ;[p.d, p.vd] = follow(p.d, p.td, p.vd, walks ? 0.6 : 0.3, dt)
    }
    const k = 1 - Math.exp(-dt * 7)
    p.s += (p.ts - p.s) * k
    const lead = p.id === 'figure' && Math.abs(p.vx) > 40 ? Math.sign(p.vx) : p.tface
    p.face += (lead - p.face) * (1 - Math.exp(-dt * 11))
    // the card swings a little on its rod
    const lean = p.id === 'figure' ? 0.004 : 0.012
    p.vtilt += ((clamp(-p.vx * lean, -9, 9) - p.tilt) * 90 - p.vtilt * 11) * dt
    p.tilt += p.vtilt * dt
    if (p.morph) {
      p.morph.t = Math.min(1, p.morph.t + (dt * 1000) / FLOW)
      p.shape = p.morph.t === 1 ? p.goal : p.morph.at(ease(p.morph.t))
      if (p.morph.t === 1) p.morph = null
      paint(p, p.shape)
    }
    if (p.id === 'figure' && !lantern) {
      p.bend = Math.min(1, p.bend + (dt * 1000) / FLOW)
      p.pose = mix(p.from, p.to, ease(p.bend))
      const pace = Math.abs(p.vx)
      p.gait += (clamp(pace / 90, 0, 1) - p.gait) * (1 - Math.exp(-dt * 12))
      p.phase += (pace * dt) / (30 * size.unit * p.s)
      p.roll += ((p.vx * Math.sign(p.face || 1) * dt) / (38 * size.unit * p.s)) * 57.3
      if (p.at === 'bow') {
        if (p.bend === 1 && p.to === POSES.bow && time > p.until) bend('rest')
        else if (p.bend === 1 && p.to === POSES.rest && p.bowed) {
          p.at = 'mark'
          check()
        } else if (!p.bowed && Math.abs(p.x - p.tx) < 3) {
          p.bowed = true
          p.until = time + 1050
          bend('bow')
        }
      }
    }
    return p.held || p.morph || p.bend < 1 || p.gait > 0.01 || p.at === 'bow' || Math.abs(p.x - p.tx) > 0.2 || Math.abs(p.vx) > 2 || Math.abs(p.d - p.td) > 0.002 || Math.abs(p.s - p.ts) > 0.002 || Math.abs(p.face - p.tface) > 0.01 || Math.abs(p.tilt) > 0.05 || Math.abs(p.vtilt) > 0.5
  }

  function show(p) {
    const n = nodes[p.id]
    const u = size.unit
    const grow = p.s * (1 + p.d * 0.3)
    const face = Math.abs(p.face) < 0.08 ? 0.08 : p.face
    const lift = p.line * u + p.d * size.reach * 0.3
    const now = `translate3d(${p.x.toFixed(1)}px,${(-lift).toFixed(1)}px,0) rotate(${p.tilt.toFixed(2)}deg) scale(${(grow * face).toFixed(3)},${grow.toFixed(3)})`
    if (now === p.last && p.gait < 0.001 && p.bend === 1 && !p.moved) return
    p.moved = p.gait > 0.001 || p.bend < 1
    p.last = now
    n.body.style.transform = now
    n.body.style.filter = p.d > 0.01 ? `blur(${(p.d * 9).toFixed(1)}px)` : ''
    n.body.style.opacity = (1 - p.d * 0.46).toFixed(2)
    // the light that creeps round a shadow far from the paper makes it brown
    n.body.style.color = p.d > 0.01 ? `color-mix(in srgb, #6d3206 ${(p.d * 78).toFixed(0)}%, var(--shadow))` : ''
    const grip = plan.grip(p.id, size, p.x, p.s)
    if (n.grip) n.grip.style.transform = `translate3d(${grip.toFixed(1)}px,${(-p.d * size.reach).toFixed(1)}px,0)`
    if (n.parts) {
      const j = joints(p.gait > 0.01 ? stride(p.pose, p.phase, p.gait) : p.pose, chair, p.roll)
      for (const k in j.parts) n.parts[k]?.setAttribute('transform', j.parts[k])
      if (n.rod) {
        n.rod.setAttribute('x1', j.hand[0].toFixed(1))
        n.rod.setAttribute('y1', j.hand[1].toFixed(1))
        n.rod.setAttribute('x2', (j.hand[0] * 0.55 + 14).toFixed(1))
      }
    }
  }

  function tick(time) {
    const dt = Math.min(0.034, (time - before) / 1000 || 0.016)
    before = time
    let busy = false
    for (const p of Object.values(puppets)) {
      if (step(p, dt, time)) busy = true
      show(p)
    }
    if (figure.at !== 'bow') check()
    frame = busy ? requestAnimationFrame(tick) : 0
  }
  function wake() {
    if (frame) return
    before = performance.now()
    frame = requestAnimationFrame(tick)
  }

  return {
    // the paper has a new size: everything goes straight to where it belongs
    resize(next) {
      const old = size
      size = next
      send('stay')
      for (const p of Object.values(puppets)) {
        if (p.at === 'free' && old.width) p.tx = clamp((p.tx / old.width) * size.width, 0, size.width)
        p.last = ''
      }
      if (figure.at !== 'bow') jump()
      wake()
    },
    words(shape) {
      words = shape
      if (set) reshape(puppets.tree, shapeFor('tree'))
      wake()
    },
    start(first, walk) {
      scene = first
      send('mark')
      jump()
      set = true
      for (const p of Object.values(puppets)) p.goal = p.shape = shapeFor(p.id)
      if (!lantern) figure.pose = figure.from = figure.to = POSES[plan.pose(scene)]
      if (walk) {
        // the authored moment: in from the wing, away from the paper, then a bow
        set = false
        figure.x = plan.offstage(size)
        figure.d = 0.8
        figure.at = lantern ? 'mark' : 'bow'
        figure.bowed = false
        if (!lantern) figure.pose = figure.from = figure.to = POSES.rest
        for (const p of Object.values(puppets)) if (p.goal !== neutral[p.id]) reshape(p, neutral[p.id])
      }
      for (const p of Object.values(puppets)) p.last = ''
      wake()
    },
    cue,
    // puts every puppet of the scene on its mark
    place() {
      send('mark')
      if (reduced()) {
        jump()
        begin()
      }
      wake()
    },
    // the caption turned to another page of the same scene
    page() {
      if (set) dress()
      wake()
    },
    nudge(id, dx, dy) {
      const p = puppets[id]
      p.at = 'free'
      p.tx = clamp(p.tx + dx, 0, size.width)
      p.td = clamp(p.td - dy / size.reach, 0, 1)
      if (reduced()) jump()
      wake()
    },
    drop(id) {
      const p = puppets[id]
      const m = mark(id)
      p.at = 'mark'
      p.tx = m.x
      p.td = 0
      if (reduced()) jump()
      wake()
    },
    grab(id, x, y) {
      const p = puppets[id]
      if (p.at === 'bow') {
        bend('rest')
        on.end()
      }
      p.held = { x: x - p.x, y: y + p.d * size.reach }
      p.at = 'free'
      p.tx = p.x
      p.td = p.d
      wake()
    },
    drag(id, x, y) {
      const p = puppets[id]
      if (!p.held) return
      p.tx = clamp(x - p.held.x, -30, size.width + 30)
      p.td = clamp((p.held.y - y) / size.reach, 0, 1)
      wake()
    },
    release(id) {
      const p = puppets[id]
      if (!p.held) return
      p.held = false
      p.tx = clamp(p.tx, 24, size.width - 24)
      if (cast().includes(id) && away(p) <= NEAR) {
        p.at = 'mark'
        p.tx = mark(id).x
        p.td = 0
      } else if (!cast().includes(id)) send('stay')
      wake()
    },
    where: (id) => ({ dx: puppets[id].tx - mark(id).x, dy: puppets[id].td * size.reach }),
    stop() {
      cancelAnimationFrame(frame)
      frame = 0
    },
  }
}
