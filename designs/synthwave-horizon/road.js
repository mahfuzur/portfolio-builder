// The road as numbers: how far along it every board stands, where the camera rests,
// the shape of the ground, and which part of the scroll is which part of the drive.
// Distances are in metres along the road; the ground's height depends on nothing else.
export const NEAR = 12 // from a resting point to the board it looks at
const RISE = 8 // height of a crest
const REACH = 66 // half its length
const LEAP = 172 // from the last resting point of one horizon to the first of the next

export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x))
export const mix = (a, b, t) => a + (b - a) * t
export const smooth = (a, b, x) => {
  const t = clamp((x - a) / (b - a))
  return t * t * (3 - 2 * t)
}

const STEP = { about: 20, experience: 20, projects: 32, skills: 24, education: 20, contact: 20 }

// Three layouts, chosen by the shape of the window: wide, tall (an upright tablet) and phone.
export function viewOf(W, H) {
  const kind = W <= 640 && H > W ? 'phone' : W / H < 1.05 ? 'tall' : 'wide'
  const fov = kind === 'phone' ? 56 : 50
  const f = H / 2 / Math.tan((fov * Math.PI) / 360)
  return {
    kind,
    W,
    H,
    f,
    eye: { wide: 2.6, tall: 2.9, phone: 4.2 }[kind], // the camera's height above the road
    yaw: { wide: 0.085, tall: 0.115, phone: 0 }[kind], // how far it turns to a board
    lane: { wide: 0, tall: 1.1, phone: 0 }[kind], // how far it pulls over to one
    sun: { wide: 0.255, tall: 0.25, phone: 0.215 }[kind], // the sun's radius, in radians
  }
}

// Where a board may stand on the screen at rest: a band of the height, and how it sits in that band.
const BAND = {
  wide: { side: [0.13, 0.74, 0.55], school: [0.3, 0.79, 1], skill: [0.235, 0.56, 0], contact: [0.235, 0.77, 0] },
  tall: { side: [0.24, 0.74, 0.6], project: [0.46, 0.8, 0.9], school: [0.36, 0.77, 1], skill: [0.215, 0.56, 0], contact: [0.24, 0.76, 0] },
  phone: { side: [0.205, 0.79, 0.35], project: [0.42, 0.82, 1], school: [0.3, 0.745, 1], skill: [0.215, 0.74, 0.1], contact: [0.215, 0.8, 0.1] },
}
// a window with little height gives nearly all of it to the board
const LOW = { side: [0.16, 0.92, 0.6], skill: [0.24, 0.86, 0], contact: [0.24, 0.95, 0], school: [0.2, 0.86, 1] }
export const bandOf = ({ kind, H }, item) => {
  const from = kind === 'wide' && H < 660 ? LOW : BAND[kind]
  return from[item] || from.side
}
export const CENTRED = { skill: true, contact: true }

export function widthOf(view, item, alone) {
  const { kind, W } = view
  if (kind === 'phone') return W - 32
  const centred = CENTRED[item]
  const want = { skill: 740, contact: 680, school: 380, project: 420, list: 480 }[item] || (alone ? 540 : 450)
  return Math.round(Math.min(want, centred ? W - 80 : W * (kind === 'tall' ? 0.56 : 0.42)))
}

// Every stop of the drive. Stop 0 is the opening, under the name.
export function planStops(model, view) {
  const stops = [{ d: 0, x: 0, side: 0, yaw: 0, level: view.kind === 'phone' ? 0.7 : 0.67, section: -1, item: -1 }]
  const crests = []
  let d = 0
  let side = model.rtl ? -1 : 1
  model.sections.forEach((sec, section) => {
    if (section === 0 && sec.id === 'about') d += 74
    else {
      crests.push({ at: d + 24 + REACH, reach: REACH, rise: RISE })
      d += LEAP
    }
    sec.items.forEach((it, item) => {
      if (item) d += STEP[sec.id]
      const centred = CENTRED[it.kind] || view.kind === 'phone' || (it.kind === 'list' && sec.id === 'skills')
      const s = centred ? 0 : side
      stops.push({
        d,
        side: s,
        lean: side, // which way its scenery goes when the board itself is in the middle
        x: s * view.lane,
        yaw: s * view.yaw,
        level: it.kind === 'skill' ? 0.68 : it.kind === 'contact' ? 0.74 : it.kind === 'school' && view.kind === 'phone' ? 0.5 : 0.62,
        section,
        item,
      })
      side = -side
    })
    // each horizon starts on the same side, so a visitor knows where to look first
    side = model.rtl ? -1 : 1
  })
  return { stops, crests }
}

export const groundAt = (crests, d) => {
  let y = 0
  for (const c of crests) {
    const t = (d - c.at) / c.reach
    if (t > -1 && t < 1) y += c.rise * (0.5 + 0.5 * Math.cos(Math.PI * t))
  }
  return y
}

// The steepest line of sight that still touches ground between `from` and `to`: what is under it is hidden.
export function skyline(crests, d, y, from, to) {
  let best = -Infinity
  const steps = 56
  for (let i = 0; i <= steps; i++) {
    const at = mix(from, to, i / steps)
    best = Math.max(best, (groundAt(crests, d + at) - y) / at)
  }
  return best
}

// Scroll: pixels for each leg, and the ease that lets the camera linger at both ends of it.
export function planScroll(stops, H, calm) {
  const at = [0]
  for (let i = 1; i < stops.length; i++) {
    const run = stops[i].d - stops[i - 1].d
    at.push(at[i - 1] + Math.round(H * (calm ? 0.7 : clamp(0.55 + run / 85, 0.78, 2.5))))
  }
  return at
}
export function legOf(at, y) {
  let i = 0
  while (i < at.length - 2 && y >= at[i + 1]) i++
  if (at.length < 2) return { i: 0, u: 0 }
  return { i, u: clamp((y - at[i]) / (at[i + 1] - at[i])) }
}
export const linger = (u) => {
  const t = clamp((u - 0.08) / 0.84)
  return mix(t, t * t * t * (t * (6 * t - 15) + 10), 0.86)
}
