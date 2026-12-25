// Fits writing into the regions of a sheet: smaller first, down to a floor of 15px, then shorter.
// What was cut is on the reverse. Returns the ids of the entries that were cut.
const over = (region) => {
  if (region.scrollWidth > region.clientWidth + 1) return true
  const home = region.getBoundingClientRect()
  return [...region.querySelectorAll('[data-trim]')].some((el) => {
    if (el.hidden) return false
    const r = el.getBoundingClientRect()
    return r.top < home.top - 1 || r.bottom > home.bottom + 1
  })
}

function shorten(el, region) {
  const full = el.dataset.full
  const words = full.split(/(?<=\s)/)
  const bits = words.length > 2 ? words : [...full]
  let lo = 0
  let hi = bits.length - 1
  while (lo < hi) {
    const mid = Math.ceil((lo + hi) / 2)
    el.textContent = `${bits.slice(0, mid).join('').replace(/[\s,;:.]+$/, '')}…`
    if (over(region)) hi = mid - 1
    else lo = mid
  }
  el.textContent = lo ? `${bits.slice(0, lo).join('').replace(/[\s,;:.]+$/, '')}…` : ''
  el.hidden = !lo
  if (!lo) return
  // the rest stays on the page for a screen reader
  const rest = document.createElement('span')
  rest.textContent = ` ${bits.slice(lo).join('')}`
  rest.dataset.off = ''
  rest.style.cssText = 'position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap'
  el.append(rest)
}

export function fitSheet(sheet) {
  const S = sheet.clientWidth
  const cut = new Set()
  const marked = [...sheet.querySelectorAll('[data-more]')]
  marked.forEach((r) => (r.dataset.more = 'room'))
  for (const region of sheet.querySelectorAll('[data-region]')) {
    const lines = [...region.querySelectorAll('[data-trim]')]
    for (const el of lines) {
      el.dataset.full ??= el.textContent
      if (el.textContent !== el.dataset.full) el.textContent = el.dataset.full
      el.hidden = false
    }
    const body = region.querySelector('[data-body]')
    if (body) body.style.paddingTop = ''
    const min = Number(region.dataset.min)
    const diamond = region.firstElementChild?.tagName === 'I'
    const big = Number(region.dataset.big || 1)
    let size = region.dataset.max ? S * Number(region.dataset.max) : Math.max(16, Math.min(19 * big, (S / 34) * big))
    const shrink = () => {
      region.style.fontSize = `${size}px`
      while (over(region) && size > min) {
        size = Math.max(min, size - (size > 24 ? 2 : 0.5))
        region.style.fontSize = `${size}px`
      }
    }
    delete region.dataset.break
    const start = size
    shrink()
    // whole words where they fit; a word that is wider than its place may be broken
    if (over(region) && [...region.querySelectorAll('[data-trim]')].some((el) => /\S{19}/.test(el.textContent))) {
      region.dataset.break = 'yes'
      size = start
      shrink()
    }
    if (over(region)) {
      if (region.dataset.id) cut.add(region.dataset.id)
      for (let i = lines.length - 1; i >= 0 && over(region); i--) shorten(lines[i], region)
    }
    // in a diamond the first lines are the shortest: move the writing down until it sits in the middle
    if (diamond && body) {
      const el = lines[0]
      const middle = region.getBoundingClientRect().top + region.clientHeight / 2
      let best = [Infinity, 0]
      for (let pad = 0; pad < region.clientHeight * 0.45; pad += 6) {
        body.style.paddingTop = `${pad}px`
        if (over(region)) break
        const range = document.createRange()
        range.selectNodeContents(el)
        const r = range.getBoundingClientRect()
        const off = Math.abs((r.top + r.bottom) / 2 - middle)
        if (off < best[0]) best = [off, pad]
      }
      body.style.paddingTop = `${best[1]}px`
    }
  }
  // the mark that there is more goes after the last part of an entry
  marked.forEach((r, i) => {
    const last = marked[i + 1]?.dataset.id !== r.dataset.id
    r.dataset.more = last && (r.dataset.extra || cut.has(r.dataset.id)) ? 'yes' : 'no'
  })
  return cut
}
