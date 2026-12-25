// All movement of paper. Everything here is a one-off animation on top of the note's resting place,
// so when nothing may move, the note is simply there.
export const clamp = (v, a, b) => Math.min(Math.max(v, a), Math.max(a, b))
export const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

// from one place to another: peel, travel, overshoot by a few pixels, settle
export function fly(el, a, b, at, { delay = 0, ms = 600 } = {}) {
  const d = Math.hypot(b.x - a.x, b.y - a.y) || 1
  const over = Math.min(6, d * 0.08)
  const ox = ((b.x - a.x) / d) * over
  const oy = ((b.y - a.y) / d) * over
  const far = d > 260
  el.animate(
    [
      { transform: at(a), easing: 'ease-out' },
      ...(far ? [{ transform: at({ x: a.x, y: a.y - 10 }, a.r + 4), offset: 0.16, easing: 'cubic-bezier(.5,0,.3,1)' }] : []),
      { transform: at({ x: b.x + ox, y: b.y + oy }, b.r + (far ? 2 : 0)), offset: 0.76, easing: 'ease-in-out' },
      { transform: at({ x: b.x - ox * 0.35, y: b.y - oy * 0.35 }, b.r), offset: 0.9, easing: 'ease-in-out' },
      { transform: at(b) },
    ],
    { duration: ms, delay, fill: 'backwards' }
  )
}

// let go of a note: it drops from the hand to the wall, or shrinks onto the Keep strip
export function drop(el, from, to, cam, at) {
  if (to) {
    const a = { x: from.x + cam.x, y: from.y + cam.y }
    el.animate(
      [
        { transform: `${at(a, 4)} scale(1.06)`, easing: 'cubic-bezier(.5,0,.8,.6)' },
        { transform: `${at({ x: to.x, y: to.y + 6 }, to.r - 1)} scale(.985)`, offset: 0.5, easing: 'ease-out' },
        { transform: `${at({ x: to.x, y: to.y - 2 }, to.r + 0.4)} scale(1.006)`, offset: 0.78, easing: 'ease-in-out' },
        { transform: at(to) },
      ],
      { duration: 300 }
    )
    return
  }
  const r = el.getBoundingClientRect()
  const k = from.h / (r.height || 1)
  const x = from.x + from.w / 2 - r.left - r.width / 2
  const y = from.y + from.h / 2 - r.top - r.height / 2
  el.animate(
    [
      { transform: `translate(${x}px, ${y}px) rotate(4deg) scale(${k})`, easing: 'cubic-bezier(.4,0,.5,1)' },
      { transform: 'translate(0, 5px) rotate(-1deg) scale(.96)', offset: 0.62, easing: 'ease-out' },
      { transform: 'translate(0, -2px) scale(1.02)', offset: 0.84, easing: 'ease-in-out' },
      { transform: 'none' },
    ],
    { duration: 340 }
  )
}

// The opening: the wall is there, the cream note is pressed on last, and the notes around it shiver.
export function intro(els, places, cream, plane) {
  if (reduced()) return
  const c = places[cream]
  const cx = c.x + c.w / 2
  const cy = c.y + c.h / 2
  const PRESS = 760
  const runs = []
  const run = (el, frames, opts) => runs.push(el.animate(frames, opts))
  for (const [id, el] of els) {
    const body = el.firstElementChild
    if (!places[id] || !body) continue
    if (id === cream) {
      run(
        body,
        [
          { transform: 'translateY(-46px) rotate(-5deg) scale(1.5)', opacity: 0, easing: 'cubic-bezier(.6,0,.9,.5)' },
          { transform: 'translateY(-20px) rotate(-3deg) scale(1.28)', opacity: 1, offset: 0.4, easing: 'cubic-bezier(.6,0,.9,.6)' },
          { transform: 'scale(.975)', offset: 0.68, easing: 'ease-out' },
          { transform: 'scale(1.008)', offset: 0.86, easing: 'ease-in-out' },
          { transform: 'none' },
        ],
        { duration: 460, delay: PRESS - 310, fill: 'backwards' }
      )
      continue
    }
    const d = Math.hypot(places[id].x + places[id].w / 2 - cx, places[id].y + places[id].h / 2 - cy)
    run(body, [{ transform: 'translateY(-10px) scale(1.08)', opacity: 0 }, { transform: 'translateY(2px) scale(.99)', opacity: 1, offset: 0.7 }, { transform: 'none', opacity: 1 }], { duration: 240, delay: Math.min(260, d * 0.16), fill: 'backwards', easing: 'ease-out' })
    if (d > 900) continue
    const t = Math.max(0.5, 3.4 - d * 0.0032) * (places[id].x > c.x ? 1 : -1)
    run(body, [0, t, -t * 0.7, t * 0.45, -t * 0.2, 0].map((r) => ({ transform: `rotate(${r}deg)` })), { duration: 420, delay: PRESS + d * 0.16, easing: 'ease-in-out' })
  }
  return () => runs.forEach((r) => r.cancel())
}
