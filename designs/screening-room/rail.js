// Moving things: strips by whole cards, the page by whole shelves, both in 90 milliseconds.
const BEAT = 90
const still = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches
const running = new WeakMap()

function tween(key, from, to, set, done) {
  cancelAnimationFrame(running.get(key))
  if (still() || Math.abs(to - from) < 1) {
    set(to)
    return done?.()
  }
  const t0 = performance.now()
  const tick = (now) => {
    const k = Math.min(1, Math.max(0, (now - t0) / BEAT))
    set(from + (to - from) * k)
    if (k < 1) running.set(key, requestAnimationFrame(tick))
    else done?.()
  }
  running.set(key, requestAnimationFrame(tick))
}

export function scrollPage(y) {
  const max = document.documentElement.scrollHeight - window.innerHeight
  tween(window, window.scrollY, Math.min(max, Math.max(0, y)), (v) => window.scrollTo(0, v))
}

// a strip is a scroller holding one row; its items are the row's children, bar the count at the end
function measure(el) {
  const row = el.firstElementChild
  const items = [...row.children].filter((c) => !c.hasAttribute('data-end'))
  if (!items.length) return null
  const a = items[0].getBoundingClientRect()
  const b = items[1]?.getBoundingClientRect()
  const css = getComputedStyle(row)
  return {
    row,
    n: items.length,
    lead: parseFloat(css.paddingInlineStart) || 0,
    width: a.width,
    pitch: b ? Math.abs(b.left - a.left) : a.width,
    sign: css.direction === 'rtl' ? -1 : 1,
  }
}

// room is added after the last card so that the furthest shift is a whole number of cards too
export function pad(el) {
  const m = el && measure(el)
  if (!m) return
  m.row.style.paddingInlineEnd = ''
  const over = m.row.offsetWidth - el.clientWidth
  if (over > 4 && m.n > 1) {
    const extra = Math.ceil(over / m.pitch - 0.01) * m.pitch - over
    m.row.style.paddingInlineEnd = `${m.lead + Math.max(0, extra)}px`
  }
  el.toggleAttribute('data-runs', over > 4)
}

const heading = new WeakMap() // where a strip is going, while it is on its way

// brings card i into view, one whole card at a time
export function slide(el, i, now) {
  const m = el && measure(el)
  if (!m) return
  const from = Math.abs(el.scrollLeft)
  let first = Math.round((heading.get(el) ?? from) / m.pitch)
  const whole = Math.max(1, Math.floor((el.clientWidth - m.lead + (m.pitch - m.width)) / m.pitch))
  if (i < first) first = i
  else if (i > first + whole - 1) first = i - whole + 1
  const to = Math.min(first * m.pitch, el.scrollWidth - el.clientWidth)
  if (Math.abs(to - from) < 1) return
  const set = (v) => (el.scrollLeft = v * m.sign)
  if (now) return set(to)
  heading.set(el, to)
  el.style.scrollSnapType = 'none' // the browser's own snapping would fight the shift
  tween(el, from, to, set, () => {
    heading.delete(el)
    el.style.scrollSnapType = ''
  })
}

// pushing past the end: out a little, and straight back
export function bump(el, dir, axis = 'X') {
  if (!el || still()) return
  const sign = axis === 'X' && getComputedStyle(el).direction === 'rtl' ? -1 : 1
  el.animate([{ transform: `translate${axis}(${-20 * dir * sign}px)` }, { transform: 'none' }], { duration: BEAT, easing: 'linear' })
}

// the largest size at which a headline fits the box around it
export function fit(el) {
  if (!el) return
  const box = el.parentElement
  const css = getComputedStyle(el)
  const min = parseFloat(css.getPropertyValue('--min')) || 20
  const max = parseFloat(css.getPropertyValue('--max')) || 120
  el.style.overflowWrap = 'normal'
  const fits = (v) => {
    el.style.fontSize = `${v}px`
    return el.scrollHeight <= box.clientHeight + 1 && el.scrollWidth <= box.clientWidth + 1
  }
  let lo = min
  let hi = max
  if (!fits(min)) el.style.overflowWrap = 'anywhere'
  else {
    for (let k = 0; k < 9; k++) {
      const mid = (lo + hi) / 2
      if (fits(mid)) lo = mid
      else hi = mid
    }
  }
  el.style.fontSize = `${Math.floor(lo * 2) / 2}px`
}
