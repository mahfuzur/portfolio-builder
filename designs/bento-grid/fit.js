// Cuts what a tile has no room for: whole lines, never half of one.
// Returns true when something was left out.
export function fit(body) {
  const items = [...body.querySelectorAll('[data-fit]')]
  for (const el of body.querySelectorAll('[data-group]')) el.hidden = false
  for (const el of items) {
    el.hidden = false
    el.style.cssText = ''
  }
  const room = body.clientHeight
  let cut = false
  for (const el of items) {
    if (cut) {
      el.hidden = true
      continue
    }
    if (el.offsetTop + el.offsetHeight <= room + 1) continue
    cut = true
    const line = parseFloat(getComputedStyle(el).lineHeight) || 20
    const lines = Math.floor((room - el.offsetTop + 2) / line)
    if (el.dataset.fit === 'whole' || lines < 1) el.hidden = true
    else el.style.cssText = `display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:${lines};overflow:hidden`
  }
  // a heading whose lines are all gone goes with them
  for (const g of body.querySelectorAll('[data-group]')) {
    g.hidden = [...g.querySelectorAll('[data-fit]')].every((el) => el.hidden)
  }
  return cut
}
