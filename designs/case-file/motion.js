// The two pieces of folding in this design. Both work on throwaway copies laid over the page: the
// real leaves are already in their final state underneath, so nothing is lost if a fold is cut short.
import s from './casefile.module.css'

const el = (cls, parent) => {
  const d = document.createElement('div')
  d.className = cls
  parent?.appendChild(d)
  return d
}
const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2)

// A copy of an element at its present size and place, measured from `origin`.
export function lift(node, origin) {
  const o = origin.getBoundingClientRect()
  const r = node.getBoundingClientRect()
  const copy = node.cloneNode(true)
  copy.querySelectorAll('[id]').forEach((n) => n.removeAttribute('id'))
  copy.removeAttribute('id')
  return { copy, x: r.left - o.left, y: r.top - o.top, w: r.width, h: r.height, scroll: node.scrollTop }
}
function lay(from, parent, x, y) {
  const c = from.copy.cloneNode(true)
  Object.assign(c.style, { position: 'absolute', left: `${x}px`, top: `${y}px`, width: `${from.w}px`, height: `${from.h}px`, margin: 0, animation: 'none' })
  parent.appendChild(c)
  if (from.scroll) c.scrollTop = from.scroll
  return c
}

const STRIPS = 7 // a leaf is cut into strips along the spine so that its free edge can curl

// One leaf hinged on the spine. `front` is seen before the turn, `back` after; either may be null
// (a plain divider). side: 1 when it starts past the spine (right, or below), -1 when it starts before it.
function hinged(scene, { front, back, axis, side, hinge, across, w, h }) {
  const long = axis === 'Y' ? w : h
  const step = long / STRIPS
  const strips = []
  let parent = scene
  for (let k = 0; k < STRIPS; k++) {
    const strip = el(s.strip, parent)
    const place = k === 0 ? hinge + (side < 0 ? -step : 0) : side * step
    Object.assign(
      strip.style,
      axis === 'Y'
        ? { left: `${place}px`, top: k ? 0 : `${across}px`, width: `${step + 0.6}px`, height: `${h}px`, transformOrigin: side > 0 ? '0 50%' : `${step}px 50%` }
        : { top: `${place}px`, left: k ? 0 : `${across}px`, height: `${step + 0.6}px`, width: `${w}px`, transformOrigin: side > 0 ? '50% 0' : `50% ${step}px` }
    )
    for (const [leaf, way, cls] of [
      [front, side, s.faceFront],
      [back, -side, axis === 'Y' ? s.faceBackY : s.faceBackX],
    ]) {
      const face = el(`${s.face} ${cls}`, strip)
      // which slice of the leaf this strip shows, counted outward from the spine
      const cut = way > 0 ? k * step : (leaf ? (axis === 'Y' ? leaf.w : leaf.h) : long) - (k + 1) * step
      if (leaf) lay(leaf, face, axis === 'Y' ? -cut : 0, axis === 'Y' ? 0 : -cut)
      el(s.shade, face)
    }
    strips.push(strip)
    parent = strip
  }
  const shades = strips.map((x) => [...x.querySelectorAll(`:scope > .${s.face} > .${s.shade}`)])
  // toward the reader, over the top of the file
  const sign = axis === 'Y' ? -side : side
  return (p, z) => {
    const lag = -sign * Math.sin(p * Math.PI) * 6.5
    strips.forEach((x, k) => {
      x.style.transform = k ? `rotate${axis}(${lag}deg)` : `translateZ(${z * (1 - 2 * p)}px) rotate${axis}(${sign * 180 * p - lag * 1.5}deg)`
      const dark = Math.sin(p * Math.PI)
      shades[k].forEach((d) => (d.style.opacity = dark * (0.4 - k * 0.035)))
    })
  }
}

// Turns the file from the leaves in `before` to those in `after` ([first, second] copies).
// Returns a function that ends the turn at once.
export function turnLeaves(stage, { before, after, forward, gap, axis, mirrored }, done) {
  const scene = el(s.scene, stage)
  scene.setAttribute('aria-hidden', 'true')
  scene.inert = true
  // on the page the second leaf is right of (or below) the first, unless the script runs right to left
  const far = mirrored && axis === 'Y' ? -1 : 1
  const side = forward ? far : -far
  const [a, b] = before
  const [c, d] = after
  const still = forward ? a : b
  const w = Math.max(a.w, c.w)
  const h = axis === 'Y' ? Math.max(b.h, c.h, a.h, d.h) : Math.max(forward ? b.h : a.h, forward ? c.h : d.h)
  const hinge = axis === 'Y' ? (far > 0 ? d.x : c.x) : d.y
  scene.style.perspectiveOrigin = axis === 'Y' ? `${hinge}px 45%` : `50% ${hinge}px`
  // leaves above and below the spine can differ in height: keep the one lying still against the new spine
  lay(still, scene, still.x, axis === 'Y' ? still.y : forward ? hinge - still.h : hinge).style.transform = 'translateZ(-5px)'
  const cast = [el(s.cast, scene), el(s.cast, scene)]
  ;[c, d].forEach((x, i) => Object.assign(cast[i].style, { left: `${x.x}px`, top: `${x.y}px`, width: `${x.w}px`, height: `${x.h}px` }))

  const count = Math.min(3, gap)
  const turners = Array.from({ length: count }, (_, i) =>
    hinged(scene, {
      front: i === 0 ? (forward ? b : a) : null,
      back: i === count - 1 ? (forward ? c : d) : null,
      axis, side, hinge, w, h,
      across: axis === 'Y' ? Math.min(c.y, d.y) : c.x,
    })
  )
  // the spine itself may have moved along the page: let it travel there during the turn
  const slip = axis === 'X' ? b.y - d.y : 0
  const each = (p) => {
    cast.forEach((x) => (x.style.opacity = Math.sin(p * Math.PI) * 0.5))
    if (slip) stage.style.transform = p < 1 ? `translateY(${slip * (1 - p)}px)` : ''
  }
  return play(scene, 460, 75, turners, each, () => {
    stage.style.transform = ''
    done()
  })
}

// On a phone one leaf shows at a time: it lifts off over the edge of the screen, or comes back from there.
export function turnSingle(stage, { before, after, forward, mirrored }, done) {
  const scene = el(s.scene, stage)
  scene.setAttribute('aria-hidden', 'true')
  scene.inert = true
  if (!forward) lay(before, scene, before.x, before.y).style.transform = 'translateZ(-5px)'
  const leaf = forward ? before : after
  const side = mirrored ? -1 : 1
  const hinge = mirrored ? leaf.x + leaf.w : leaf.x
  scene.style.perspectiveOrigin = `${hinge}px 45%`
  const turner = hinged(scene, { front: leaf, back: null, axis: 'Y', side, hinge, across: leaf.y, w: leaf.w, h: leaf.h })
  return play(scene, 460, 0, [(p, z) => turner((forward ? p : 1 - p) * 0.52, z)], () => {}, done)
}

function play(scene, ms, stagger, turners, each, done) {
  const start = performance.now()
  const total = ms + stagger * (turners.length - 1)
  let frame
  const end = () => {
    cancelAnimationFrame(frame)
    scene.remove()
    done?.()
    done = null
  }
  const draw = (now) => {
    const t = Math.max(0, now - start)
    if (t >= total) return end()
    turners.forEach((turn, i) => turn(ease(Math.min(1, Math.max(0, (t - i * stagger) / ms))), turners.length - i))
    each(ease(t / total))
    frame = requestAnimationFrame(draw)
  }
  draw(start)
  return end
}

// An exhibit slides up out of its sleeve, then opens along its own creases: first sideways, then
// down. `sheet` is the account in its final place; `item` the drawn object in the sleeve.
// Played backwards it folds up again and drops into the sleeve.
export function unfold(holder, sheet, item, back, done) {
  const o = holder.getBoundingClientRect()
  const from = item.getBoundingClientRect()
  const { width: w, height: h } = sheet.getBoundingClientRect()
  const copy = { copy: sheet.cloneNode(true), w, h, scroll: sheet.scrollTop }
  copy.copy.removeAttribute('id')
  const scene = el(s.scene, holder)
  scene.setAttribute('aria-hidden', 'true')
  scene.inert = true
  const packet = el(s.packet, scene)
  Object.assign(packet.style, { width: `${w}px`, height: `${h}px` })

  const half = [w / 2, h / 2]
  const panel = (parent, col, row) => {
    const p = el(s.panel, parent)
    Object.assign(p.style, { left: col ? `${half[0]}px` : 0, top: row ? `${half[1]}px` : 0, width: `${half[0] + 0.5}px`, height: `${half[1] + 0.5}px` })
    lay(copy, el(`${s.face} ${s.faceFront}`, p), -col * half[0], -row * half[1])
    el(`${s.face} ${s.faceBackX} ${s.reverse}`, p)
    return p
  }
  const leftLow = panel(packet, 0, 1)
  panel(packet, 0, 0)
  const flap = el(s.flap, packet)
  flap.style.transformOrigin = `${half[0]}px 50%`
  const rightLow = panel(flap, 1, 1)
  panel(flap, 1, 0)
  const cover = el(`${s.face} ${s.faceBackY} ${s.packetCover}`, flap)
  Object.assign(cover.style, { left: `${half[0]}px`, width: `${half[0]}px`, height: `${half[1]}px` })
  cover.appendChild(item.cloneNode(true))

  // the packet is a quarter of the sheet; it starts at the size of the object, just above its sleeve
  const k = Math.min(from.width / half[0], from.height / half[1])
  const x = from.left - o.left + (from.width - half[0] * k) / 2
  const y = from.top - o.top + (from.height - half[1] * k) / 2
  const rise = from.height * 0.62
  const MS = 1040
  const run = (node, frames, a, b, easing = 'cubic-bezier(.4,0,.3,1)') =>
    node.animate(frames, { delay: a * MS, duration: (b - a) * MS, fill: 'both', easing })
  const at = (dy, sc) => `translate(${x}px, ${y + dy}px) scale(${sc})`
  const all = [
    run(item, [{ transform: 'translateY(0)' }, { transform: `translateY(-${rise}px)` }], 0, 0.24, 'cubic-bezier(.3,0,.2,1)'),
    run(item, [{ opacity: 1 }, { opacity: 0 }], 0.24, 0.25),
    run(scene, [{ opacity: 0 }, { opacity: 1 }], 0.235, 0.24), // on the scene: fading the packet itself would flatten its folds
    run(packet, [{ transform: at(-rise, k) }, { transform: 'translate(0,0) scale(1)' }], 0.24, 0.5),
    run(flap, [{ transform: 'rotateY(-180deg)' }, { transform: 'rotateY(0deg)' }], 0.42, 0.72),
    ...[leftLow, rightLow].map((p) => run(p, [{ transform: 'translateZ(-1px) rotateX(-180deg)' }, { transform: 'translateZ(0) rotateX(0deg)' }], 0.7, 1)),
  ]
  const real = [...holder.children].filter((n) => n !== scene)
  real.forEach((n) => (n.style.opacity = 0))
  let over = false
  const end = () => {
    if (over) return
    over = true
    real.forEach((n) => (n.style.opacity = ''))
    all.forEach((a) => a.cancel())
    scene.remove()
    done?.()
  }
  if (back) all.forEach((a) => {
    a.playbackRate = -1.7
    a.currentTime = MS
  })
  Promise.all(all.map((a) => a.finished)).then(end, () => {})
  return end
}
