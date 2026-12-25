// A very small modelling kit. The glass has a radius of 1 and its middle is 0,0,0; x runs right, y up, z towards the viewer.
// Miniatures are lists of things, a thing is a list of faces, and everything ends up as flat polygons.
// The same polygons are painted on the canvas and written as SVG for the picture that needs no script.
import { mix, fade } from './colour'

export const GROUND = -0.42
export const RIM = Math.sqrt(1 - GROUND * GROUND)
const PITCH = 0.25
const FAR = 5
const SUN = [-0.646, 0.692, 0.323]
const TAU = Math.PI * 2

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]
const up = (p, t) => [p[0], p[1] + t, p[2]]

// Faces of one thing, in its own coordinates, written down from the back to the front.
export function kit(snow) {
  const parts = []
  // `from` is a point inside the solid: the face is turned to look away from it
  const face = (p, c, from, more) => {
    const n = cross(sub(p[1], p[0]), sub(p[2], p[0]))
    parts.push({ t: 'face', p: from && dot(n, sub(p[0], from)) < 0 ? [...p].reverse() : p, c, ...more })
  }
  const k = {
    parts,
    face,
    // y is the underside, x and z the middle
    box(x, y, z, w, h, d, c, top) {
      const a = x - w / 2, b = x + w / 2, e = z - d / 2, f = z + d / 2, g = y + h, m = [x, y + h / 2, z]
      face([[a, y, e], [a, y, f], [a, g, f], [a, g, e]], c, m)
      face([[b, y, e], [b, y, f], [b, g, f], [b, g, e]], c, m)
      face([[a, y, f], [b, y, f], [b, g, f], [a, g, f]], c, m)
      face([[a, g, e], [a, g, f], [b, g, f], [b, g, e]], top || c, m)
    },
    // a flat shape standing up, seen from the front, with some thickness behind it
    plank(pts, z, thick, c) {
      const m = [pts.reduce((s, p) => s + p[0], 0) / pts.length, pts.reduce((s, p) => s + p[1], 0) / pts.length, z - thick / 2]
      pts.forEach((p, i) => {
        const q = pts[(i + 1) % pts.length]
        face([[p[0], p[1], z], [q[0], q[1], z], [q[0], q[1], z - thick], [p[0], p[1], z - thick]], c, m)
      })
      face(pts.map((p) => [p[0], p[1], z]), c, m)
    },
    // turned on a lathe: [radius, height] from the bottom up
    turn(x, y, z, line, c, n = 10, spin = 0) {
      const at = (r, h, i) => [x + Math.cos(spin + (i / n) * TAU) * r, y + h, z + Math.sin(spin + (i / n) * TAU) * r]
      for (let s = 0; s < line.length - 1; s++) {
        const [r0, h0] = line[s], [r1, h1] = line[s + 1]
        const tone = Array.isArray(c) ? c[s % c.length] : c
        const m = [x, y + (h0 + h1) / 2 - (r0 - r1) * 0.001, z]
        for (let i = 0; i < n; i++) {
          const p = r1 < 1e-4 ? [at(r0, h0, i), at(r0, h0, i + 1), [x, y + h1, z]] : r0 < 1e-4 ? [[x, y + h0, z], at(r1, h1, i + 1), at(r1, h1, i)] : [at(r0, h0, i), at(r0, h0, i + 1), at(r1, h1, i + 1), at(r1, h1, i)]
          face(p, tone, m)
        }
      }
      const [r, h] = line[line.length - 1]
      if (r > 1e-4) face(Array.from({ length: n }, (_, i) => at(r, h, i)), Array.isArray(c) ? c[c.length - 1] : c, [x, y + h - 1, z])
    },
    // a sloping board from the ridge (a to b) down to the eave (d to c)
    slab(a, b, c, d, thick, tone) {
      const low = [a, b, c, d].map((p) => up(p, -thick)), hi = [a, b, c, d]
      const m = lerp(lerp(a, c, 0.5), lerp(low[0], low[2], 0.5), 0.5)
      for (let i = 0; i < 4; i++) face([hi[i], hi[(i + 1) % 4], low[(i + 1) % 4], low[i]], tone, m)
      face(hi, tone, m)
    },
    // snow lying on such a board: thicker and further down the more of it has settled
    drift(a, b, c, d, seed = 0, most = 0.8) {
      const t = 0.008 + 0.026 * snow, n = 9, reach = most * (0.45 + 0.55 * snow)
      const edge = Array.from({ length: n + 1 }, (_, i) => {
        const u = i / n, r = reach * (0.86 + 0.14 * Math.sin(i * 2.1 + seed) + 0.08 * Math.sin(i * 0.9 + seed * 3))
        return lerp(lerp(a, d, r), lerp(b, c, r), u)
      })
      const hi = edge.map((p) => up(p, t))
      const m = lerp(a, c, 0.4)
      face([up(a, t), a, edge[0], hi[0]], '#snow', [b[0], b[1], b[2]])
      face([up(b, t), b, edge[n], hi[n]], '#snow', [a[0], a[1], a[2]])
      for (let i = 0; i < n; i++) face([edge[i], edge[i + 1], hi[i + 1], hi[i]], '#lip', m)
      parts.push({ t: 'face', p: [up(a, t), up(b, t), ...hi.reverse()], c: '#snow', both: true, n: cross(sub(b, a), sub(d, a)) })
    },
    // a gabled roof with its ridge along x or z; the gable ends are wall
    roof(x, y, z, w, h, d, tone, wall, along = 'x', over = 0.035, seed = 0) {
      const g = y + h, th = 0.022
      if (along === 'x') {
        const a = x - w / 2, b = x + w / 2, e = z - d / 2, f = z + d / 2, m = [x, y, z]
        face([[a, y, e], [a, y, f], [a, g, z]], wall, m)
        face([[b, y, e], [b, y, f], [b, g, z]], wall, m)
        const drop = (over / (d / 2)) * h
        const slope = (s) => [[a - over, g + th, z], [b + over, g + th, z], [b + over, y - drop + th, z + s * (d / 2 + over)], [a - over, y - drop + th, z + s * (d / 2 + over)]]
        // the far slope is never seen
        k.slab(...slope(1), th, tone)
        k.drift(...slope(1), seed)
      } else {
        const a = x - w / 2, b = x + w / 2, f = z + d / 2, m = [x, y, z]
        face([[a, y, f], [b, y, f], [x, g, f]], wall, m)
        const drop = (over / (w / 2)) * h
        const slope = (s) => [[x, g + th, z - d / 2 - over], [x, g + th, f + over], [x + s * (w / 2 + over), y - drop + th, f + over], [x + s * (w / 2 + over), y - drop + th, z - d / 2 - over]]
        k.slab(...slope(1), th, tone)
        k.slab(...slope(-1), th, tone)
        k.drift(...slope(1), seed + 1)
        k.drift(...slope(-1), seed)
      }
    },
    // snow on something flat
    cap(x, y, z, w, d, much = 1) {
      const t = (0.006 + 0.03 * snow) * much
      k.box(x, y, z, w * (0.94 + 0.08 * snow), t, d * (0.94 + 0.08 * snow), '#snow')
    },
    // a window, a door or a sign on the front (z) or the left side (x) of a box
    pane(x, y, z, w, h, c, { side, glow, bars } = {}) {
      const at = (u, v, o) => (side ? [x - o, y + v * h, z + (u - 0.5) * w] : [x + (u - 0.5) * w, y + v * h, z + o])
      const from = side ? [x + 1, y, z] : [x, y, z - 1]
      const quad = (u0, v0, u1, v1, o) => [at(u0, v0, o), at(u1, v0, o), at(u1, v1, o), at(u0, v1, o)]
      if (bars) {
        const g = 0.012 / w, q = 0.012 / h
        face(quad(-g, -q, 1 + g, 1 + q, 0.003), bars, from)
      }
      face(quad(0, 0, 1, 1, 0.005), c, from, glow ? { lit: true } : undefined)
      if (bars) {
        face(quad(0.46, 0, 0.54, 1, 0.007), bars, from)
        if (h > 0.07) face(quad(0, 0.47, 1, 0.53, 0.007), bars, from)
        face(quad(-0.14, -0.16 * (0.06 / h), 1.14, 0, 0.012), '#snow', from)
      }
      if (glow) k.glow(...at(0.5, 0.5, 0.02), Math.max(w, h) * 1.7, 0.5)
    },
    rod(a, b, w, c) {
      parts.push({ t: 'rod', p: [a, b], w, c })
    },
    // snow along the top of a branch or a rail
    rime(a, b, w) {
      if (snow > 0.3) parts.push({ t: 'rod', p: [up(a, w * 0.42), up(b, w * 0.42)], w: w * 0.6 * snow, c: '#snow' })
    },
    glow(x, y, z, r, a = 0.6, c = '#ffd27a') {
      parts.push({ t: 'glow', p: [x, y, z], r, a, c })
    },
    // a number painted on a board: its middle, and its height
    word(text, x, y, z, h, c) {
      parts.push({ t: 'word', text, p: [[x, y, z], [x + 1, y, z], [x, y + 1, z]], h, c })
    },
    pine(h, tone, trunk) {
      k.turn(0, 0, 0, [[h * 0.05, 0], [h * 0.045, h * 0.2]], trunk, 6)
      const tiers = [[0.31, 0.12, 0.46], [0.245, 0.37, 0.4], [0.17, 0.6, 0.4]]
      const n = 9
      tiers.forEach(([r, y0, th], q) => {
        k.turn(0, h * y0, 0, [[h * r, 0], [0, h * th]], tone, n, q * 0.5)
        const top = [0, h * (y0 + th) + 0.012 * snow, 0]
        const low = (i) => {
          const j = i % (n * 2), f = (j % 2 ? 0.34 : 0.62) * (0.5 + 0.5 * snow) + 0.07 * Math.sin(j * 2.7 + q)
          const a = q * 0.5 + (j / (n * 2)) * TAU, rr = h * r * f * (j % 2 ? 1.02 : 0.985)
          return [Math.cos(a) * rr, h * (y0 + th * (1 - f)) + 0.006 + 0.012 * snow, Math.sin(a) * rr]
        }
        for (let i = 0; i < n * 2; i++) face([top, low(i), low(i + 1)], '#snow', [0, h * y0, 0])
      })
    },
    // a tree without leaves
    bare(h, seed, tone) {
      let s = seed
      const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647)
      const limbs = []
      const grow = (a, dir, len, w, left) => {
        const b = [a[0] + dir[0] * len, a[1] + dir[1] * len, a[2] + dir[2] * len]
        limbs.push([a, b, w])
        if (!left) return
        const kids = left > 2 ? 3 : 2
        for (let i = 0; i < kids; i++) {
          const turn = ((i + 0.5) / kids - 0.5) * 1.9 + (rnd() - 0.5) * 0.5
          const d = [dir[0] + Math.sin(turn) * 0.8, dir[1] * 0.75 + 0.22, dir[2] + (rnd() - 0.5) * 0.9]
          const l = Math.hypot(...d)
          grow(i % 2 ? b : lerp(a, b, 0.86), d.map((v) => v / l), len * (0.62 + rnd() * 0.14), w * 0.6, left - 1)
        }
      }
      grow([0, 0, 0], [0.04, 1, 0], h * 0.36, h * 0.075, 4)
      limbs.forEach(([a, b, w]) => k.rod(a, b, w, tone))
      limbs.forEach(([a, b, w]) => w > 0.008 && Math.abs(b[1] - a[1]) < 0.86 * Math.hypot(...sub(b, a)) && k.rime(a, b, w))
    },
  }
  return k
}

// Shapes lying on the ground
export const ring = (x, z, rx, rz = rx, n = 22, wob = 0) =>
  Array.from({ length: n }, (_, i) => {
    const a = (i / n) * TAU, r = 1 + wob * Math.sin(i * 2.4 + x * 9)
    return [x + Math.cos(a) * rx * r, 0, z + Math.sin(a) * rz * r]
  })

const flat = (n) => {
  const l = Math.hypot(...n) || 1
  return [n[0] / l, n[1] / l, n[2] / l]
}

function tone(c, n, colors) {
  if (c[1] === 's' || c[1] === 'l') {
    if (c === '#lip') return mix(colors.snow, '#6f8ea8', 0.42)
    c = colors.snow
    const d = Math.max(0, dot(n, SUN))
    return mix(mix(c, '#5b7b96', 0.5), c, Math.min(1, 0.22 + 0.95 * d))
  }
  const d = Math.max(0, dot(n, SUN))
  return mix(mix(c, colors.room, 0.52), mix(c, '#ffffff', 0.08), Math.min(1, 0.26 + 0.86 * d))
}

const spin = (p, a) => (a ? [p[0] * Math.cos(a) + p[2] * Math.sin(a), p[1], -p[0] * Math.sin(a) + p[2] * Math.cos(a)] : p)

// Everything flat, in drawing order. Units: the glass has the radius `R`, y runs down.
export function project(scene, yaw, R, colors) {
  const out = []
  const cp = Math.cos(PITCH), sp = Math.sin(PITCH)
  const big = scene.scale || 1
  const eye = (p) => {
    const q = spin(p, yaw)
    const y = q[1] * cp - q[2] * sp, z = q[1] * sp + q[2] * cp
    const s = FAR / (FAR - z)
    return [q[0] * s * R, -y * s * R, s]
  }
  const sky = [mix(colors.room, '#5f8db3', 0.3), mix(colors.room, '#8fb8d6', 0.62), mix(colors.snow, '#8fb4cf', 0.6)]
  out.push({ t: 'poly', p: [[-R, -R], [R, -R], [R, R], [-R, R]], fill: { y0: -R, y1: R * 0.36, stops: [[0, sky[0]], [0.62, sky[1]], [1, sky[2]]] } })

  // far mounds, just inside the back of the glass
  for (const [x, w, h, k] of scene.hills || []) {
    const pts = []
    for (let i = 0; i <= 14; i++) {
      const u = (i / 14) * 2 - 1
      pts.push(eye([x + u * w, GROUND + h * Math.cos((u * Math.PI) / 2) ** 1.4 - 0.02, -0.62]))
    }
    out.push({ t: 'poly', p: pts, fill: mix(sky[2], colors.snow, k) })
  }

  // the ground, and the depth of snow under it seen through the front of the glass
  const disc = Array.from({ length: 49 }, (_, i) => eye([Math.cos((i / 48) * TAU) * RIM, GROUND, Math.sin((i / 48) * TAU) * RIM]))
  const y0 = -(GROUND * cp - RIM * sp) * R
  const front = disc.slice(0, 25)
  out.push({ t: 'poly', p: [[R, front[0][1]], ...front, [-R, front[24][1]], [-R, R], [R, R]], fill: { y0: y0 * 0.6, y1: R * 0.86, stops: [[0, mix(colors.snow, '#86a3ba', 0.3)], [1, mix(colors.snow, '#4c6a84', 0.72)]] } })
  out.push({ t: 'poly', p: disc, fill: { y0: -(GROUND * cp + RIM * sp) * R, y1: y0, stops: [[0, mix(colors.snow, '#93b2c9', 0.5)], [0.45, mix(colors.snow, '#a9c3d6', 0.2)], [1, colors.snow]] } })
  // tracks and shadows end where the glass does
  const lie = (p) => {
    const l = Math.min(1, RIM / (Math.hypot(p[0], p[2]) * big || 1)) * big
    return eye([p[0] * l, p[1] + GROUND, p[2] * l])
  }
  for (const f of scene.floor || []) out.push({ t: 'poly', p: f.p.map(lie), fill: f.shadow ? fade('#33506a', f.shadow) : f.c })

  const things = scene.things.map((t) => {
    const c = spin([t.x || 0, 0, t.z || 0], yaw)
    return { t, depth: c[2] + (t.lead || 0) }
  })
  things.sort((a, b) => a.depth - b.depth)
  // flakes at the back of the glass fall between the ground and the things
  out.cut = out.length
  for (const { t } of things) {
    const s = t.s || 1
    const place = (p) => {
      const q = spin(p, t.rot || 0)
      return [(q[0] * s + (t.x || 0)) * big, (q[1] * s + (t.y || 0)) * big + GROUND, (q[2] * s + (t.z || 0)) * big]
    }
    for (const f of t.parts) {
      if (f.t === 'face') {
        const w = f.p.map(place), p = w.map(eye)
        let area = 0
        for (let i = 0; i < p.length; i++) {
          const a = p[i], b = p[(i + 1) % p.length]
          area += a[0] * b[1] - b[0] * a[1]
        }
        if (!f.both && area >= 0) continue
        let n = f.n ? spin(f.n, t.rot || 0) : cross(sub(w[1], w[0]), sub(w[2], w[0]))
        if (f.n && n[1] < 0) n = n.map((v) => -v)
        out.push({ t: 'poly', p, fill: f.lit ? f.c : tone(f.c, flat(n), colors) })
      } else if (f.t === 'rod') {
        const a = eye(place(f.p[0])), b = eye(place(f.p[1]))
        out.push({ t: 'rod', a, b, w: f.w * s * big * R * a[2], c: f.c === '#snow' ? colors.snow : mix(f.c, colors.room, 0.16) })
      } else if (f.t === 'glow') {
        const a = eye(place(f.p))
        out.push({ t: 'glow', x: a[0], y: a[1], r: f.r * s * big * R * a[2], a: f.a, c: f.c })
      } else {
        const [o, x, y] = f.p.map((p) => eye(place(p)))
        const h = f.h
        out.push({ t: 'word', text: f.text, m: [((x[0] - o[0]) * h) / 20, ((x[1] - o[1]) * h) / 20, ((o[0] - y[0]) * h) / 20, ((o[1] - y[1]) * h) / 20, o[0], o[1]], c: f.c })
      }
    }
  }
  return out
}

// ---------------------------------------------------------------- on a canvas
export function paint(g, list, font) {
  g.lineJoin = 'round'
  g.lineCap = 'round'
  for (const d of list) {
    if (d.t === 'poly') {
      g.beginPath()
      d.p.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])))
      g.closePath()
      if (typeof d.fill === 'string') {
        g.fillStyle = d.fill
        g.fill()
        // neighbours overlap by a hair, so no seams show between them
        if (d.fill[0] === '#') {
          g.strokeStyle = d.fill
          g.lineWidth = 0.6
          g.stroke()
        }
      } else {
        const f = g.createLinearGradient(0, d.fill.y0, 0, d.fill.y1)
        d.fill.stops.forEach(([at, c]) => f.addColorStop(at, c))
        g.fillStyle = f
        g.fill()
      }
    } else if (d.t === 'rod') {
      g.strokeStyle = d.c
      g.lineWidth = d.w
      g.beginPath()
      g.moveTo(d.a[0], d.a[1])
      g.lineTo(d.b[0], d.b[1])
      g.stroke()
    } else if (d.t === 'glow') {
      const f = g.createRadialGradient(d.x, d.y, 0, d.x, d.y, d.r)
      f.addColorStop(0, fade(d.c, d.a))
      f.addColorStop(0.4, fade(d.c, d.a * 0.35))
      f.addColorStop(1, fade(d.c, 0))
      g.fillStyle = f
      g.fillRect(d.x - d.r, d.y - d.r, d.r * 2, d.r * 2)
    } else {
      g.save()
      g.transform(...d.m)
      g.fillStyle = d.c
      g.font = `700 20px ${font}`
      g.textAlign = 'center'
      g.textBaseline = 'middle'
      g.fillText(d.text, 0, 1)
      g.restore()
    }
  }
}

// ---------------------------------------------------------------- as SVG, inside a box from -200 to 200
export function svg(list) {
  const r = (v) => Math.round(v * 10) / 10
  let defs = '', body = ''
  list.forEach((d, i) => {
    if (d.t === 'poly') {
      let fill = d.fill
      if (typeof fill !== 'string') {
        defs += `<linearGradient id="sg-${i}" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="${r(fill.y0)}" y2="${r(fill.y1)}">${fill.stops.map(([at, c]) => `<stop offset="${at}" stop-color="${c}"/>`).join('')}</linearGradient>`
        fill = `url(#sg-${i})`
      }
      body += `<path d="M${d.p.map((p) => `${r(p[0])} ${r(p[1])}`).join('L')}Z" fill="${fill}"${fill[0] === '#' ? ` stroke="${fill}" stroke-width=".5"` : ''}/>`
    } else if (d.t === 'rod') {
      body += `<path d="M${r(d.a[0])} ${r(d.a[1])}L${r(d.b[0])} ${r(d.b[1])}" stroke="${d.c}" stroke-width="${r(d.w)}" stroke-linecap="round"/>`
    } else if (d.t === 'glow') {
      defs += `<radialGradient id="sg-${i}"><stop offset="0" stop-color="${d.c}" stop-opacity="${d.a}"/><stop offset=".4" stop-color="${d.c}" stop-opacity="${r(d.a * 0.35)}"/><stop offset="1" stop-color="${d.c}" stop-opacity="0"/></radialGradient>`
      body += `<circle cx="${r(d.x)}" cy="${r(d.y)}" r="${r(d.r)}" fill="url(#sg-${i})"/>`
    } else {
      body += `<text transform="matrix(${d.m.map((v) => Math.round(v * 1000) / 1000).join(' ')})" font-size="20" font-weight="700" text-anchor="middle" dominant-baseline="central" fill="${d.c}">${d.text}</text>`
    }
  })
  return `<defs>${defs}</defs>${body}`
}
