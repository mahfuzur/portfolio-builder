// Copyfitting. A page plan has fixed cells and a résumé can hold anything, so each block tries the
// five headline sizes from the largest down, pours in as much of its story as there is room for,
// always in whole lines, and says whether something had to stay out ("Read on").
const SMALLEST = 4

const px = (el) => {
  const st = getComputedStyle(el)
  return parseFloat(st.lineHeight) || parseFloat(st.fontSize) * 1.2
}
const lines = (el) => Math.round(el.getBoundingClientRect().height / px(el))
const bottom = (el) => el.getBoundingClientRect().bottom
const tooWide = (el) => el.scrollWidth > el.clientWidth + 1

// does the headline run into the shape in the corner? Its words are measured, not its box.
function meets(head, device) {
  if (!device) return false
  const d = device.getBoundingClientRect()
  const range = document.createRange()
  range.selectNodeContents(head)
  return [...range.getClientRects()].some((r) => r.bottom > d.top && r.right > d.left && r.left < d.right && r.width < head.clientWidth - 1)
}

function show(el) {
  el.hidden = false
  delete el.dataset.cut
  el.style.removeProperty('--lines')
}

function cut(el, n) {
  el.dataset.cut = ''
  el.style.setProperty('--lines', n)
}

// fills the space above the limit with as many items as fit
function pour(items, limit) {
  for (const el of items) {
    show(el)
    el.hidden = true
  }
  let seen = 0
  let told = false // a whole paragraph is on the page, so the block already makes sense
  for (const el of items) {
    el.hidden = false
    if (bottom(el) <= limit + 1) {
      seen += lines(el)
      if (el.dataset.item === 'text') told = true
      continue
    }
    const n = Math.floor((limit - el.getBoundingClientRect().top + 1) / px(el))
    if (el.tagName === 'P' && n >= 2) {
      cut(el, n)
      seen += n
    } else el.hidden = true
    return { all: false, enough: told || seen >= 3 }
  }
  return { all: true, enough: true }
}

function fitStory(block, head, items, floorOf) {
  const name = head.dataset.name !== undefined
  const most = name ? 99 : head.dataset.from === '0' ? 7 : 4
  const device = block.querySelector('[data-device]')
  const attempt = (step, button) => {
    block.toggleAttribute('data-cutoff', button)
    head.dataset.step = step
    show(head)
    const top = head.getBoundingClientRect().top
    const limit = floorOf()
    let whole = !block.querySelector('[data-report]') // a list of headlines always has its reports still to show
    if (step === SMALLEST && !name && lines(head) > 3) {
      cut(head, 3)
      whole = false
    }
    const poured = pour(items, limit)
    const height = head.getBoundingClientRect().height
    const ok = !meets(head, device) && !tooWide(head) && lines(head) <= most && height <= (limit - top) * (items.length ? 0.7 : 1)
    return { whole: ok && whole && poured.all, good: ok && poured.enough }
  }
  for (let step = Number(head.dataset.from); step < SMALLEST; step++) {
    if (attempt(step, false).whole) return
    if (attempt(step, true).good) {
      // one size smaller is a fair price for a story that then needs no "Read on"
      if (step + 1 < SMALLEST && attempt(step + 1, false).whole) return
      attempt(step, true)
      return
    }
  }
  if (!attempt(SMALLEST, false).whole) attempt(SMALLEST, true)
}

function fitList(block, head, floorOf) {
  const items = [...head.children]
  const fits = () => items.every((el) => bottom(el) <= floorOf() + 1 && !tooWide(el))
  items.forEach(show)
  block.removeAttribute('data-cutoff')
  head.removeAttribute('data-tight')
  for (let step = Number(head.dataset.from); step <= SMALLEST; step++) {
    head.dataset.step = step
    if (fits()) return
  }
  head.setAttribute('data-tight', '')
  if (fits()) return
  block.setAttribute('data-cutoff', '')
  head.removeAttribute('data-tight')
  const floor = floorOf()
  for (const el of items.slice(1)) if (bottom(el) > floor + 1) el.hidden = true
}

export function fit(grid) {
  for (const block of grid.children) {
    const inner = block.querySelector('[data-in]')
    if (!inner || !block.offsetParent) continue
    const head = inner.querySelector('[data-from]')
    const items = [...inner.querySelectorAll('[data-item]')]
    const list = head.tagName === 'UL'
    if (block.hasAttribute('data-open')) {
      // opened: the row grows with the story, so only the width counts
      block.removeAttribute('data-cutoff')
      head.removeAttribute('data-tight')
      ;[head, ...items, ...head.children].forEach(show)
      for (let step = Math.max(1, Number(head.dataset.from)); step <= SMALLEST; step++) {
        head.dataset.step = step
        if (list ? ![...head.children].some(tooWide) : !tooWide(head) && (lines(head) <= 4 || head.dataset.name !== undefined)) break
      }
      continue
    }
    const floorOf = () => inner.getBoundingClientRect().bottom - parseFloat(getComputedStyle(inner).paddingBottom)
    if (list) fitList(block, head, floorOf)
    else fitStory(block, head, items, floorOf)
  }
}
