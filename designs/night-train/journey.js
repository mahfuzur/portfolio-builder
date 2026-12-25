// The railway line as arithmetic. Everything the visitor sees move is worked out here from one number,
// how far the page has been scrolled. Lengths along the line are in u: one u is a hundredth of the
// height of the window glass, so the same country fits every screen.

export const LEAD_IN = 420 // from where the page opens to the first nameboard
export const LEG = 500 // from one nameboard to the next
export const PLATFORM = 118 // half of a platform
export const SIGNAL = 142 // how far before the first nameboard the signal stands

// Speed over one leg: away gently, a short run, and then a long brake down to nothing.
const AWAY = 0.2
const BRAKE = 0.4
const GRIP = 1.5
const LAST = (1 - BRAKE) / (GRIP + 1)
const WHOLE = AWAY / 2 + (BRAKE - AWAY) + LAST

const clamp = (n, a = 0, b = 1) => Math.min(b, Math.max(a, n))

export function speed(t) {
  if (t <= 0 || t >= 1) return 0
  if (t < AWAY) return (t / AWAY) ** 2 * (3 - (2 * t) / AWAY)
  if (t < BRAKE) return 1
  return (1 - (t - BRAKE) / (1 - BRAKE)) ** GRIP
}

// The share of the leg covered at t: the area under the speed.
export function covered(t) {
  const x = clamp(t)
  if (x < AWAY) return (AWAY * ((x / AWAY) ** 3 - (x / AWAY) ** 4 / 2)) / WHOLE
  if (x < BRAKE) return (AWAY / 2 + x - AWAY) / WHOLE
  return (AWAY / 2 + BRAKE - AWAY + LAST * (1 - (1 - (x - BRAKE) / (1 - BRAKE)) ** (GRIP + 1))) / WHOLE
}

export const stopAt = (i) => LEAD_IN + i * LEG

// The timetable of the scroll. `over` is how much taller each platform is than the glass, in pixels.
export function plan({ count, screen, over }) {
  const parts = []
  let y = 0
  const add = (part) => {
    parts.push({ ...part, from: y })
    y += part.len
  }
  for (let i = 0; i < count; i++) {
    add({ i, run: true, len: screen * (i ? 1.55 : 1.45) })
    // about a screen of standing still, and longer for a platform that has more to read
    const last = i === count - 1
    add({ i, run: false, len: over[i] + screen * (last ? 0.45 : 0.9), rest: screen * 0.24, over: over[i] })
  }
  return { parts, length: Math.max(1, y) }
}

const partAt = (line, s) => line.parts.findLastIndex((p) => s >= p.from)

// Where the train is, and what it feels, at scroll position s.
export function ride(line, s) {
  const p = line.parts[Math.max(0, partAt(line, s))]
  if (!p) return { x: 0, lean: 0, stop: -1, held: false, reading: 0, leaving: false, along: 0 }
  const t = clamp((s - p.from) / p.len)
  const before = p.i ? stopAt(p.i - 1) : 0
  if (p.run) {
    return {
      x: before + (stopAt(p.i) - before) * covered(t),
      // what a glass of tea feels: how the speed is changing just now
      lean: clamp((speed(t + 0.05) - speed(t - 0.05)) * 10, -7, 7),
      stop: p.i,
      held: false,
      reading: 0,
      leaving: false,
      along: p.i - 1 + covered(t),
    }
  }
  const inside = s - p.from
  return { x: stopAt(p.i), lean: 0, stop: p.i, held: true, reading: clamp(inside - p.rest, 0, p.over), leaving: inside > p.rest + p.over + (p.len - p.over - p.rest) * 0.45, along: p.i }
}

// Scroll position at which stop i is reached, with `down` pixels of its platform already read.
export function arrive(line, i, down = 0) {
  const p = line.parts.find((x) => !x.run && x.i === i)
  if (!p) return 0
  return p.from + (down > 0 ? p.rest + Math.min(down, p.over) : Math.min(p.rest * 0.5, p.len * 0.2))
}

// The same place on another plan, for when the window changes its size.
export function carry(old, next, s) {
  const n = partAt(old, s)
  if (n < 0 || !next.parts[n]) return s
  const a = old.parts[n]
  const b = next.parts[n]
  return b.from + clamp((s - a.from) / a.len) * b.len
}
