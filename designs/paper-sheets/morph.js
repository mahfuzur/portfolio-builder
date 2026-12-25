// One sheet of paper growing from the place it was touched until its corners reach the corners of
// the screen, and shrinking back. The sheet is a full-size view cut to four corners; those corners
// travel. The corners nearest the finger leave first, so the paper spreads out from under it.
export const OPEN = 350
export const CLOSE = 250
const DECEL = 'cubic-bezier(0.16, 0.84, 0.3, 1)'
const STEPS = 20

const REST = 'drop-shadow(0 1px 1px rgba(23, 28, 48, 0.28)) drop-shadow(0 2px 4px rgba(23, 28, 48, 0.14))'
const HIGH = 'drop-shadow(0 8px 10px rgba(23, 28, 48, 0.16)) drop-shadow(0 26px 32px rgba(23, 28, 48, 0.22))'

const polygon = (q) => `polygon(${q.map(([x, y]) => `${x.toFixed(1)}px ${y.toFixed(1)}px`).join(', ')})`
const turn = (x, y, a) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)]

// Where an element really lies: its centre, its own size, and how far it is turned.
function lie(el) {
  const m = new DOMMatrixReadOnly(getComputedStyle(el).transform)
  const box = el.getBoundingClientRect()
  return { x: box.left + box.width / 2, y: box.top + box.height / 2, w: el.offsetWidth, h: el.offsetHeight, a: Math.atan2(m.b, m.a) }
}

// The corners of the part of a sheet that shows. `hidden` is how much of each side lies under others.
function corners(p, { top = 0, left = 0, right = 0 } = {}) {
  const [l, r, t, b] = [-p.w / 2 + left, p.w / 2 - right, -p.h / 2 + top, p.h / 2]
  return [[l, t], [r, t], [r, b], [l, b]].map(([x, y]) => {
    const [dx, dy] = turn(x, y, p.a)
    return [p.x + dx, p.y + dy]
  })
}

// The first corner of a line of text and its angle, whether it is set level, turned, or upright.
function text(el, a, rtl) {
  const cs = getComputedStyle(el)
  const p = lie(el)
  const upright = cs.writingMode.startsWith('vertical')
  const [w, h] = upright ? [p.h, p.w] : [p.w, p.h]
  const angle = a + (upright ? Math.PI / 2 : 0)
  const [dx, dy] = turn((rtl ? 1 : -1) * (w / 2), -h / 2, angle)
  return { x: p.x + dx, y: p.y + dy, a: angle, size: parseFloat(cs.fontSize) }
}

// from: { el, hidden, label, target }   view: the elements of the full view
function plan(from, view, rtl) {
  const p = lie(from.el)
  const small = corners(p, from.hidden)
  const { width: w, height: h } = view.paper.getBoundingClientRect()
  const large = [[0, 0], [w, 0], [w, h], [0, h]]
  const target = view.paper.querySelector(`[data-target="${from.target || 'title'}"]`)
  // how the heading lies at the start, against where it ends. `k` is how much of that is left,
  // `down` the same for its height on the screen
  let title = () => 'none'
  if (target && from.label) {
    const a = text(from.label, p.a, rtl)
    const b = text(target, 0, rtl)
    title = (k, down = k) => `translate(${(a.x - b.x) * k}px, ${(a.y - b.y) * down}px) rotate(${a.a * k}rad) scale(${1 + (a.size / b.size - 1) * k})`
  }
  // the coloured strip of a white sheet becomes its top bar
  const band = view.paper.querySelector('[data-band]')
  const strip = from.el.querySelector('[data-strip-band]')
  let bar = () => 'none'
  if (band && strip) {
    const s = lie(strip)
    const b = band.getBoundingClientRect()
    bar = (k, down = k) =>
      `translate(${(s.x - b.left - b.width / 2) * k}px, ${(s.y - b.top - b.height / 2) * down}px) rotate(${p.a * k}rad) scale(${1 + (s.w / b.width - 1) * k}, ${1 + (s.h / b.height - 1) * k})`
  }
  return { p, small, large, target, title, band, bar }
}

// What is printed on the sheet before it opens, copied so that it can fade while the paper grows.
function print(from, p, box) {
  const copy = from.el.cloneNode(true)
  copy.removeAttribute('id')
  copy.querySelectorAll('[id]').forEach((n) => n.removeAttribute('id'))
  copy.querySelectorAll('[data-travels]').forEach((n) => (n.style.visibility = 'hidden'))
  // from a strip, only the strip was in sight
  if (from.hidden?.top) copy.querySelector('[data-face]')?.remove()
  Object.assign(copy.style, {
    position: 'absolute',
    left: `${p.x - p.w / 2}px`,
    top: `${p.y - p.h / 2}px`,
    width: `${p.w}px`,
    height: `${p.h}px`,
    minHeight: '0',
    maxWidth: 'none',
    margin: '0',
    background: 'none',
    boxShadow: 'none',
    outline: 'none',
    transition: 'none',
    animation: 'none',
    translate: 'none',
    transform: `rotate(${p.a}rad)`,
  })
  box.replaceChildren(copy)
}

const run = (el, frames, duration, more) => el && el.animate(frames, { duration, easing: DECEL, fill: 'both', ...more })

function settle(anims, view, done) {
  let live = true
  const finish = (whole) => {
    if (!live) return
    live = false
    // after closing, the view is taken away as it stands: letting go first would flash it full size
    if (whole && done) return done()
    anims.forEach((a) => a?.cancel())
    view.print.replaceChildren()
  }
  // a timer as well: a hidden tab may never finish an animation
  const longest = Math.max(...anims.filter(Boolean).map((a) => a.effect.getComputedTiming().endTime))
  const timer = setTimeout(() => finish(true), longest + 400)
  Promise.all(anims.filter(Boolean).map((a) => a.finished)).then(() => (clearTimeout(timer), finish(true)), () => {})
  return () => {
    clearTimeout(timer)
    finish(false)
  }
}

export function open(from, view, { touch, rtl, calm }) {
  if (calm) return settle([run(view.lift, { opacity: [0, 1] }, 200)], view)
  const { p, small, large, target, title, band, bar } = plan(from, view, rtl)
  const [tx, ty] = touch || [p.x, p.y]
  const far = small.map(([x, y]) => Math.hypot(x - tx, y - ty))
  const most = Math.max(...far, 1)
  const ease = (t) => 1 - (1 - Math.min(1, t)) ** 3.4
  const gone = (i, n) => ease((n / STEPS) * (1 + 0.9 * (1 - far[i] / most)))
  const steps = (frame) => Array.from({ length: STEPS + 1 }, (_, n) => frame(n))
  const edges = steps((n) => ({
    clipPath: polygon(
      small.map(([x, y], i) => {
        const e = gone(i, n)
        return [x + (large[i][0] - x) * e, y + (large[i][1] - y) * e]
      })
    ),
  }))
  // the heading keeps its place against the corner it is nearest to, and rises no faster than the
  // slower of the two upper corners, so the sloping edge never cuts it
  const corner = rtl ? 1 : 0
  const ride = (path) => steps((n) => ({ transform: path(1 - gone(corner, n), 1 - Math.min(gone(0, n), gone(1, n))) }))
  print(from, p, view.print)
  return settle(
    [
      run(view.paper, edges, OPEN, { easing: 'linear' }),
      run(view.lift, { filter: [REST, HIGH] }, OPEN),
      run(target, ride(title), OPEN, { easing: 'linear' }),
      run(band, ride(bar), OPEN, { easing: 'linear' }),
      run(view.print, { opacity: [1, 0] }, 170, { easing: 'ease-out' }),
      ...view.rest(target).map((el) => run(el, { opacity: [0, 1], translate: ['0 18px', '0 0'] }, OPEN - 90, { delay: 90 })),
    ],
    view
  )
}

export function close(from, view, { rtl, calm }, done) {
  if (calm) return settle([run(view.lift, { opacity: [1, 0] }, 180)], view, done)
  // closing may start while the sheet is still opening: carry on from where the corners are
  const cut = getComputedStyle(view.paper).clipPath
  view.stop?.()
  const { p, small, large, target, title, band, bar } = plan(from, view, rtl)
  const start = cut.startsWith('polygon') ? cut : polygon(large)
  print(from, p, view.print)
  return settle(
    [
      run(view.paper, { clipPath: [start, polygon(small)] }, CLOSE),
      run(view.lift, { filter: [HIGH, REST] }, CLOSE),
      run(target, { transform: [title(0), title(1)] }, CLOSE),
      run(band, { transform: [bar(0), bar(1)] }, CLOSE),
      run(view.print, { opacity: [0, 1] }, 110, { delay: CLOSE - 110, easing: 'ease-in' }),
      ...view.rest(target).map((el) => run(el, { opacity: [1, 0] }, 110, { easing: 'ease-out' })),
    ],
    view,
    done
  )
}
