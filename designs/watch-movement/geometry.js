// Shapes and measurements of the movement. The case is 1000 units across with its centre at 0,0.
// Angles are degrees clockwise from twelve o'clock; a wheel's tooth 0 points up when its angle is 0.
const RAD = Math.PI / 180
const n = (v) => String(Math.round(v * 10) / 10 + 0)
export const polar = (r, deg) => [r * Math.sin(deg * RAD), -r * Math.cos(deg * RAD)]
const pt = (r, deg) => polar(r, deg).map(n).join(' ')
const bearing = ([ax, ay], [bx, by]) => Math.atan2(bx - ax, ay - by) / RAD

export const MODULE = 3 // every wheel is cut to one tooth size, so any two can mesh
export const pitch = (teeth) => (teeth * MODULE) / 2

// ---------- the wheels, placed by their tooth counts ----------

export const COUNT = {
  sun: 86, // the great wheel under the largest bridge
  barrel: 66,
  slow: 66, // under the jewel bridges
  idler: 8,
  calendar: 72,
  ring: 246, // the teeth inside the calendar ring
  thirdPinion: 10,
  third: 36,
  escapePinion: 8,
  escape: 15,
  relayPinion: 10,
  relay: 30,
  under: 54, // drives the chronograph wheel
  ratchet: 52,
  transfer: 34,
  winder: 40,
}
export const TURN = 60 // degrees between two places

// The point at distance ra from a and rb from b, on the side that `side` picks.
function between(a, ra, b, rb, side) {
  const dx = b[0] - a[0]
  const dy = b[1] - a[1]
  const d = Math.hypot(dx, dy)
  const x = (d * d + ra * ra - rb * rb) / (2 * d)
  const h = Math.sqrt(Math.max(0, ra * ra - x * x)) * side
  return [a[0] + (dx * x - dy * h) / d, a[1] + (dy * x + dx * h) / d]
}

// dir is 1 when the movement turns clockwise and -1 for right-to-left scripts, where everything is mirrored.
export function layout(dir) {
  const P = Object.fromEntries(Object.entries(COUNT).map(([k, t]) => [k, pitch(t)]))
  const site = (k) => ((360 - TURN * k) % 360) * dir
  const barrel = polar(P.sun + P.barrel, 120 * dir)
  const balance = polar(232, 0)
  const third = polar(P.sun + P.thirdPinion, 32 * dir)
  const escape = between(third, P.third + P.escapePinion, balance, 98, -dir)
  const winder = polar(240, 60 * dir)
  const under = polar(228, 240 * dir)
  // the relay meshes with the great wheel and with the wheel under the chronograph: the law of cosines places it
  const a = P.sun + P.relayPinion
  const c = P.relay + P.under
  const open = Math.acos((a * a + 228 * 228 - c * c) / (2 * a * 228)) / RAD
  return {
    dir,
    site,
    at: {
      sun: [0, 0],
      barrel,
      slow: polar(P.sun + P.slow, 180),
      idler: polar(P.sun + P.idler, 300 * dir),
      calendar: polar(P.ring - P.calendar, 300 * dir),
      third,
      escape,
      balance,
      relay: polar(a, (240 + open) * dir),
      chrono: under,
      ratchet: barrel,
      transfer: between(winder, P.winder + P.transfer, barrel, P.transfer + P.ratchet, -dir),
      winder,
    },
    relayAt: 240 + open,
  }
}

// The angle wheel B must have so that its teeth sit in the gaps of wheel A, and the exact ratio with it.
export function meshed(posA, angleA, teethA, posB, teethB) {
  const f = bearing(posA, posB)
  return f + 180 - 180 / teethB + ((f - angleA) * teethA) / teethB
}
// The same for a wheel turning inside a toothed ring.
export function meshedInside(posA, angleA, teethA, teethRing) {
  const f = bearing([0, 0], posA)
  return f - 180 / teethRing - ((f - angleA) * teethA) / teethRing
}

// ---------- outlines ----------

const arc = (r, to, big, way = 1) => `A${n(r)} ${n(r)} 0 ${big ? 1 : 0} ${way} ${pt(r, to)}`
export const circle = (r) => `M0 ${n(-r)}A${n(r)} ${n(r)} 0 1 1 0 ${n(r)}A${n(r)} ${n(r)} 0 1 1 0 ${n(-r)}Z`

export function gear(teeth, inside = false) {
  const r = pitch(teeth)
  const tip = inside ? r - MODULE * 0.95 : r + MODULE * 0.95
  const root = inside ? r + MODULE * 1.15 : r - MODULE * 1.15
  const step = 360 / teeth
  let d = ''
  for (let i = 0; i < teeth; i++) {
    const a = i * step
    d += `${i ? 'L' : 'M'}${pt(root, a - step * 0.3)}L${pt(r, a - step * 0.24)}L${pt(tip, a - step * 0.11)}L${pt(tip, a + step * 0.11)}L${pt(r, a + step * 0.24)}L${pt(root, a + step * 0.3)}`
  }
  return d + 'Z'
}

// Windows cut in a wheel, leaving straight arms `arm` wide between them.
export function windows(count, inner, outer, arm) {
  let d = ''
  const lo = Math.asin(arm / 2 / inner) / RAD
  const hi = Math.asin(arm / 2 / outer) / RAD
  const step = 360 / count
  for (let i = 0; i < count; i++) {
    const a = i * step
    const b = a + step
    d += `M${pt(outer, a + hi)}${arc(outer, b - hi, step - 2 * hi > 180)}L${pt(inner, b - lo)}${arc(inner, a + lo, step - 2 * lo > 180, 0)}Z`
  }
  return d
}

// A curved bar between two radii, `h` degrees to each side of `mid`.
export const band = (r0, r1, h, mid = 0) =>
  h >= 179.9 ? circle(r1) + circle(r0) : `M${pt(r1, mid - h)}${arc(r1, mid + h, h > 90)}L${pt(r0, mid + h)}${arc(r0, mid - h, h > 90, 0)}Z`

export const arcLine = (r, from, to) => `M${pt(r, from)}${arc(r, to, Math.abs(to - from) > 180, to > from ? 1 : 0)}`

// A bridge foot with an arm reaching in to a round boss at (0, -at).
export function cock(r0, r1, h, at, boss, wide, waist) {
  const edge = Math.asin((wide / 2 + 12) / r0) / RAD
  // a short arm gets a small curve into the foot
  const drop = Math.min(14, (r0 - at - boss * 0.8) * 0.45)
  return (
    `M${pt(r1, -h)}${arc(r1, h)}L${pt(r0, h)}${arc(r0, edge, false, 0)}` +
    `Q${n(wide / 2)} ${n(-r0 + 2)} ${n(wide / 2)} ${n(-r0 + drop)}` +
    `L${n(waist / 2)} ${n(-at - boss * 0.8)}` +
    `A${boss} ${boss} 0 1 1 ${n(-waist / 2)} ${n(-at - boss * 0.8)}` +
    `L${n(-wide / 2)} ${n(-r0 + drop)}Q${n(-wide / 2)} ${n(-r0 + 2)} ${pt(r0, -edge)}${arc(r0, -h, false, 0)}Z`
  )
}

// The largest bridge: a disc with arms, each ending in a round foot.
export function star(r, arms) {
  let d = ''
  arms.forEach(({ deg, tip, wide, boss }, i) => {
    const half = Math.asin((wide / 2 + 16) / r) / RAD
    const [ux, uy] = polar(1, deg)
    const p = (along, across) => `${n(ux * along - uy * across)} ${n(uy * along + ux * across)}`
    d += i ? arc(r, deg - half) : `M${pt(r, deg - half)}`
    const neck = Math.sqrt(boss * boss - (wide * wide) / 6.25)
    d += `Q${p(r + 1, -wide / 2)} ${p(r + 20, -wide / 2)}L${p(tip - neck, -wide / 2.5)}A${boss} ${boss} 0 1 1 ${p(tip - neck, wide / 2.5)}L${p(r + 20, wide / 2)}Q${p(r + 1, wide / 2)} ${pt(r, deg + half)}`
  })
  const first = arms[0]
  const half = Math.asin((first.wide / 2 + 16) / r) / RAD
  return d + arc(r, first.deg - half) + 'Z'
}

// A finger bridge hanging in from the foot, with a rounded end.
export function finger(r0, r1, mid, h) {
  const w = r0 * Math.sin(h * RAD)
  return `M${pt(r1, mid - h)}${arc(r1, mid + h)}L${pt(r0, mid + h)}A${n(w)} ${n(w)} 0 0 1 ${pt(r0, mid - h)}Z`
}

export function spiral(r0, r1, turns, twist = 0, steps = 24) {
  const all = Math.round(turns * steps)
  let d = ''
  for (let i = 0; i <= all; i++) {
    const t = i / all
    d += `${i ? 'L' : 'M'}${pt(r0 + (r1 - r0) * t, turns * 360 * t + twist * (1 - t))}`
  }
  return d
}

// The escape wheel: fifteen leaning teeth.
export function escapeWheel(teeth, root, tip, dir) {
  let d = ''
  const step = 360 / teeth
  for (let i = 0; i < teeth; i++) {
    const a = i * step
    d += `${i ? 'L' : 'M'}${pt(root, (a - step * 0.42) * dir)}L${pt(root + 1.5, (a - step * 0.12) * dir)}L${pt(tip - 2, (a + step * 0.02) * dir)}L${pt(tip, (a + step * 0.2) * dir)}L${pt(tip - 3.5, (a + step * 0.24) * dir)}L${pt(root, (a + step * 0.16) * dir)}`
  }
  return d + 'Z'
}

// The chronograph wheel: `teeth` places, a tall tooth where there is a project and a low stub where there is none.
export function tooth(teeth, i, root, tip, wide) {
  const a = (i * 360) / teeth
  const h = (180 / teeth) * wide
  return `M${pt(root, a - h)}L${pt(tip - 4, a - h * 0.62)}Q${pt(tip + 1, a - h * 0.5)} ${pt(tip, a)}Q${pt(tip + 1, a + h * 0.5)} ${pt(tip - 4, a + h * 0.62)}L${pt(root, a + h)}Z`
}

// ---------- lettering ----------

// How wide each capital of the engraving face is, in ems, near enough to fit a word to its place.
const WIDE = { I: 0.38, J: 0.38, M: 0.95, W: 1.1, O: 0.9, Q: 0.9, G: 0.85, H: 0.88, N: 0.89, D: 0.85, U: 0.83, E: 0.61, F: 0.57, L: 0.6, P: 0.62, S: 0.58, B: 0.66, ' ': 0.32, '-': 0.42, '.': 0.27, ',': 0.27, '’': 0.25, "'": 0.25, '&': 0.85, '@': 1 }
export const capsWidth = (text, track = 0.06) =>
  [...text.toUpperCase().normalize('NFD').replace(/\p{M}/gu, '')].reduce((w, c) => w + (WIDE[c] ?? 0.76) + track, 0)
// The note face in mixed case.
export const textWidth = (text, track = 0.05) => [...text].reduce((w, c) => w + (/[A-Zmw@W]/.test(c) ? 0.74 : /[iljt.,:'|/ ]/.test(c) ? 0.3 : 0.48) + track, 0)

// Breaks a line into `rows` rows as even as its words allow.
function wrap(words, limit) {
  const rows = []
  for (const w of words) {
    const last = rows[rows.length - 1]
    if (last !== undefined && capsWidth(`${last} ${w}`) <= limit) rows[rows.length - 1] = `${last} ${w}`
    else rows.push(w)
  }
  return rows
}

// Sets a line inside a round plate: the largest size at which every row fits its chord.
export function plateText(line, r) {
  const words = line.split(/\s+/).filter(Boolean)
  if (!words.length) return null
  for (let size = 29; size >= 11; size -= 0.5) {
    const lead = size * 1.24
    const widest = Math.max(...words.map((w) => capsWidth(w)))
    for (let tries = widest; tries <= (2 * r) / size; tries += 0.5) {
      const rows = wrap(words, tries)
      const fits = rows.every((row, i) => {
        const y = (i - (rows.length - 1) / 2) * lead
        const far = Math.abs(y) + size * 0.42
        return far < r && capsWidth(row) * size <= 2 * Math.sqrt(r * r - far * far)
      })
      if (fits) return { size, rows: rows.map((text, i) => ({ text, y: Math.round(((i - (rows.length - 1) / 2) * lead + size * 0.35) * 10) / 10 })) }
    }
  }
  return null
}

// Sets the name on the rim: parted at a space so that the pointer stands between two words, or below when it is one word.
export function rimName(name, r, below) {
  const words = name.split(/\s+/).filter(Boolean)
  const roomBelow = 200
  if (words.length < 2) {
    const w = capsWidth(name, 0.1)
    const size = Math.min(46, (roomBelow * RAD * r) / w)
    return size < 21 ? null : { size, below: name }
  }
  let best
  for (let i = 1; i < words.length; i++) {
    const a = words.slice(0, i).join(' ')
    const b = words.slice(i).join(' ')
    const long = Math.max(capsWidth(a, 0.1), capsWidth(b, 0.1))
    if (!best || long < best.long) best = { a, b, long }
  }
  const reach = 180 - 7 - below - 6
  const size = Math.min(46, (reach * RAD * r) / best.long)
  return size < 21 ? null : { size, before: best.a, after: best.b }
}
