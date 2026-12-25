// Moves the page from section to section, always onto a section's top rule.
//
// Touch screens get the browser's own scroll snapping: mandatory on a tablet, proximity on a phone.
// With a mouse or a trackpad the browser's version sends one notch of the wheel straight back to where
// it started, and it glides. So there the page finishes the move itself: always in the direction the
// visitor was going, in two hard steps, and never past something not yet seen.
const STEP = 60 // ms, the same beat as the arriving blocks
const REST = 140 // ms without scrolling before the page is taken to have stopped
const KEYS = ['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', ' ']

// Where a page that went from `from` to `y` should come to rest. `stops` are the scroll positions of
// the section tops, the first being 0; `view` is the height of the window.
export function restingPlace(from, y, stops, view, lip) {
  const way = y - from
  // it only just went past a section's top: that section was meant
  const passed = stops.find((t) => Math.abs(t - y) < 96 && (way > 0 ? t > from + 1 && t <= y : t < from - 1 && t >= y))
  if (passed !== undefined) return passed
  const i = stops.findLastIndex((t) => t <= y + 1)
  const [here, next] = [stops[i], stops[i + 1]]
  if (next === undefined || Math.abs(y - here) <= 1) return y
  const end = next + lip - view // from here on the next section's rule is in sight
  if (y < end) return y // in the middle of a long section: scroll freely
  if (end <= here + 96) {
    // The whole section fits the window: go on to the next. A longer move, such as the Page Down key, may have
    // crossed a top on the way; then take the nearer one, but never skip a section that was not seen to its end.
    const nearer = y - here < next - y ? here : next
    if (way < 0) return next < from - 1 ? nearer : here
    if (here <= from + 1) return next
    const first = !stops.some((t) => t > from + 1 && t < here)
    return first && next + lip > from + view ? here : nearer
  }
  // a long section: its last lines may still be being read when the next rule first appears
  const through = (y - end) / (next - end)
  if (way > 0) return through > 0.35 ? next : y
  return Math.max(here, end)
}

export function snapSections(page) {
  const root = document.documentElement
  const before = root.style.scrollSnapType
  const still = window.matchMedia('(prefers-reduced-motion: reduce)')
  const wide = window.matchMedia('(min-width: 720px) and (min-height: 600px)')
  const fine = window.matchMedia('(pointer: fine)')
  const byHand = () => !still.matches && wide.matches && fine.matches
  const set = () => {
    root.style.scrollSnapType = still.matches || byHand() ? 'none' : wide.matches ? 'y mandatory' : 'y proximity'
  }

  let from = window.scrollY // where the page last rested
  let asked = false // only wheels, swipes and scrolling keys are finished; links, search and focus land where they land
  let resting = 0
  let stepping = 0
  const go = (y) => window.scrollTo({ top: y, behavior: 'instant' })
  const settle = () => {
    const y = window.scrollY
    const start = from
    asked = false
    from = y
    const all = [...page.querySelectorAll('section')]
    if (y === start || !byHand() || !all.length) return
    const lip = parseFloat(getComputedStyle(all[0]).scrollMarginTop) || 0
    const last = root.scrollHeight - window.innerHeight
    const stops = [0, ...all.map((el) => Math.min(last, Math.round(el.getBoundingClientRect().top + y - lip)))]
    const to = restingPlace(start, y, stops, window.innerHeight, lip)
    if (Math.abs(to - y) < 2) return
    go(y + (to - y) / 2)
    stepping = setTimeout(() => go(to), STEP)
  }
  const onScroll = () => {
    if (!asked) {
      from = window.scrollY
      return
    }
    clearTimeout(resting)
    resting = setTimeout(settle, REST)
  }
  const onWheel = (e) => {
    if (!e.ctrlKey) asked = true
  }
  const onKey = (e) => {
    if (KEYS.includes(e.key) && !e.target.closest?.('button, input, textarea, select')) asked = true
  }

  set()
  const media = [still, wide, fine]
  media.forEach((q) => q.addEventListener('change', set))
  window.addEventListener('scroll', onScroll, { passive: true })
  window.addEventListener('wheel', onWheel, { passive: true })
  window.addEventListener('keydown', onKey)
  return () => {
    clearTimeout(resting)
    clearTimeout(stepping)
    media.forEach((q) => q.removeEventListener('change', set))
    window.removeEventListener('scroll', onScroll)
    window.removeEventListener('wheel', onWheel)
    window.removeEventListener('keydown', onKey)
    root.style.scrollSnapType = before
  }
}
