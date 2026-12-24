// Moves the leaves. Each leaf goes from q = 0, lying on the unread side, to q = 1, lying on the read side.
// A paper leaf is a row of strips hinged to each other, so it bows as it is lifted; a cover is one stiff board.

export const STRIPS = 6
const PAGE = 500
const COVER = 1250
const RIFFLE = 330
const GAP = 72

const inOut = (t) => (t < 0.5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2)
// a cover is heavy: slow to leave, and it falls the last of the way
const heavy = (t) => (t < 0.6 ? 0.5 * (t / 0.6) ** 2.2 : 0.5 + 0.5 * (1 - (1 - (t - 0.6) / 0.4) ** 2))

export function pose(el, q, { rtl, z = 0 }) {
  const d = rtl ? 1 : -1
  const strips = el.querySelectorAll('[data-strip]')
  const bend = strips.length > 1 ? (Math.sin(q * Math.PI * 2) * 52) / (strips.length - 1) : 0
  // the root gives back half of what the strips add, so the leaf turns as a whole
  const root = q * 180 - (bend * (strips.length - 1)) / 2
  let angle = Math.min(180, Math.max(0, root))
  el.style.transform = `translateZ(${z}px) rotateY(${d * angle}deg)`
  const lit = []
  strips.forEach((s, i) => {
    if (i) {
      const next = Math.min(180, Math.max(0, angle + bend))
      s.style.transform = `rotateY(${d * (next - angle)}deg)`
      angle = next
    }
    lit.push(Math.sin((angle * Math.PI) / 180) * 0.46)
  })
  // paper greys as it stands up. Each strip runs from the tone it shares with one neighbour
  // to the tone it shares with the other, so the bow has no steps in it.
  strips.forEach((s, i) => {
    const near = i ? (lit[i - 1] + lit[i]) / 2 : lit[i]
    const far = i < lit.length - 1 ? (lit[i] + lit[i + 1]) / 2 : lit[i]
    s.style.setProperty('--near', near.toFixed(3))
    s.style.setProperty('--far', far.toFixed(3))
  })
  el.style.setProperty('--q', q.toFixed(3))
}

// The shadow a leaf throws on the page below it.
export function castOn(book, q) {
  if (!book) return
  const lift = Math.sin(q * Math.PI)
  book.style.setProperty('--cast-fore', q < 0.5 ? (lift * 0.55).toFixed(3) : (lift * 0.55 * (1 - q) * 2).toFixed(3))
  book.style.setProperty('--cast-back', q > 0.5 ? (lift * 0.55).toFixed(3) : (lift * 0.55 * q * 2).toFixed(3))
  book.style.setProperty('--reach', `${Math.round(Math.abs(Math.cos(q * Math.PI)) * 100)}%`)
}

// Runs a set of leaves to their ends. Returns a function that stops it.
export function run({ leaves, book, forward, rtl, from, onDone }) {
  const n = leaves.length
  let at = 0
  const plan = leaves.map(({ el, hard }) => {
    const ms = hard ? COVER : n > 1 ? RIFFLE : PAGE
    const start = at
    at += hard ? (forward ? 520 : 0) : GAP
    return { el, ms, start, ease: hard ? heavy : inOut }
  })
  // closing: the paper goes first and the cover follows
  const total = Math.max(...plan.map((p) => p.start + p.ms))
  const z = (i) => (forward ? n - i : i + 1) * 0.4
  const put = (t) => {
    let lead = 0
    plan.forEach((p, i) => {
      const k = p.ease(Math.min(1, Math.max(0, (t - p.start) / p.ms)))
      const begin = from ?? (forward ? 0 : 1)
      const q = begin + ((forward ? 1 : 0) - begin) * k
      pose(p.el, q, { rtl, z: z(i) })
      if (i === 0 || (k > 0 && k < 1)) lead = q
    })
    castOn(book, lead)
  }
  put(0)
  let raf = 0
  let t0 = 0
  const tick = (now) => {
    t0 ||= now
    const t = now - t0
    put(Math.min(t, total))
    if (t < total) raf = requestAnimationFrame(tick)
    else onDone()
  }
  raf = requestAnimationFrame(tick)
  return () => cancelAnimationFrame(raf)
}

// Lets go of a dragged leaf: it falls to whichever side it is nearer, or was thrown toward.
export function settle({ el, book, q, to, rtl, onDone }) {
  const ms = 120 + Math.abs(to - q) * 380
  let raf = 0
  let t0 = 0
  const tick = (now) => {
    t0 ||= now
    const t = Math.min(1, (now - t0) / ms)
    const at = q + (to - q) * (1 - (1 - t) ** 2)
    pose(el, at, { rtl })
    castOn(book, at)
    if (t < 1) raf = requestAnimationFrame(tick)
    else onDone()
  }
  raf = requestAnimationFrame(tick)
  return () => cancelAnimationFrame(raf)
}
