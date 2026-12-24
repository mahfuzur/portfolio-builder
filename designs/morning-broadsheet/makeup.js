// The make-up desk. It measures every item by arithmetic, tries a handful of page plans and keeps the one
// whose columns come out most even. It runs the same during the build and in the browser, so the printed page
// is already made up before any script starts. Opening an article never moves an item to another column.
import { breakOff } from './edition'

// Headlines are fitted to the narrowest sheet of each grid and grow with it (the stylesheet scales them),
// so they never need a line more than planned. Running text does not scale: it is measured on a typical sheet.
const DRAWN = { 6: 1232, 4: 712, 2: 552, 1: 350 }
const TYPICAL = { 6: 1232, 4: 860, 2: 620, 1: 350 }
const GUTTER = 24
const across = (sheet, cols, span) => (cols === 1 ? sheet[1] : ((sheet[cols] + GUTTER) / cols) * Math.min(span, cols) - GUTTER)
export const headWidth = (cols, span) => across(DRAWN, cols, span)
const textWidth = (cols, span) => across(TYPICAL, cols, span)

// widths of the headline face, in ems, grouped by how wide a letter is
const WIDTHS = [
  [/[\u1100-\u11ff\u2e80-\ud7ff\uf900-\ufaff\uff00-\uff60]/, 1],
  [/[MWm@—%]/, 0.94],
  [/[DGHNOQUVXwK&]/, 0.8],
  [/[A-Z0689]/, 0.69],
  [/[bdhknpquv]/, 0.62],
  [/[iljtfIJ1.,:;'’|!()-]/, 0.35],
  [/\s/, 0.225],
]
const charWidth = (c) => WIDTHS.find(([re]) => re.test(c))?.[1] ?? 0.53
export const emWidth = (text) => [...text].reduce((n, c) => n + charWidth(c), 0)

function linesAt(text, size, width) {
  let lines = 1
  let x = 0
  for (const word of text.split(/\s+/)) {
    const w = emWidth(word) * size
    if (x && x + 0.225 * size + w > width) {
      lines++
      x = w
    } else x += (x ? 0.225 * size : 0) + w
    while (x > width) {
      lines++
      x -= width
    }
  }
  return lines
}

// A headline is set in up to three lines, then at the next size down.
export function fit(text, width, sizes, max = 3) {
  // the longest piece that cannot be broken; Chinese and Japanese may break after any letter
  const longest = Math.max(...text.split(/[\s-]+|(?<=[\u2e80-\ud7ff\uf900-\ufaff])/).map(emWidth))
  for (const size of sizes) {
    const lines = linesAt(text, size, width)
    if (lines <= max && longest * size <= width) return { size, lines }
  }
  const size = sizes[sizes.length - 1]
  return { size, lines: linesAt(text, size, width) }
}
const steps = (from, to) => {
  const out = []
  for (let s = from; s > to; s -= s > 40 ? 4 : s > 26 ? 2 : 1) out.push(s)
  return [...out, to]
}
export function headlineSize(a, cols, span, page) {
  const w = headWidth(cols, span) - (a.kind === 'project' ? 28 : 0)
  const wide = span > 1 || cols < 4
  if (a.kind === 'project') return fit(a.headline, w, wide ? steps(page === 2 ? 28 : 36, 20) : steps(23, 16))
  // size steps down with age, so the newest job is largest
  let top = wide ? Math.max(24, 42 - a.age * 4) : Math.max(19, 28 - a.age * 2)
  if (cols < 4 && a.newer) top = Math.min(top, headlineSize(a.newer, cols, span, page).size)
  return fit(a.headline, w, steps(top, wide ? 20 : 15))
}

export const roomFor = (span) => [0, 170, 300, 380][Math.min(span, 3)]

// On a touch screen links and "Continued" lines are at least 44 pixels tall, which a long index turns into
// half a column. makeUp sets this for the sheet in hand before anything is measured.
let touch = false

const textLines = (chars, width, size = 15) => Math.ceil((chars * size * (width < 260 ? 0.47 : 0.435)) / width)
function measure(item, cols, span, page) {
  if (item.kind === 'pair') return Math.max(...item.pair.map((it) => height(it, cols, 1, page)))
  const w = textWidth(cols, span)
  const col = textWidth(cols, 1)
  const caps = (t, width = w) => (t ? textLines(t.length, width, 14) * 17 + 6 : 0)
  if (item.kind === 'job' || item.kind === 'project') {
    const box = item.kind === 'project' ? 26 : 0
    const h = headlineSize(item, cols, span, page)
    const { shown } = breakOff(item.blocks, roomFor(span))
    const text = shown.reduce((n, b, i) => n + textLines(b.text.length + (i ? 6 : item.dateline.length * 1.2), w - box), 0)
    const more = touch && (shown.length < item.blocks.length || item.record.length > 0) ? 18 : 0
    return more + h.size * h.lines * 1.06 + caps(item.deck, w - box) + Math.max(text, item.dateline ? 1 : 0) * 20 + (box ? 128 : 74)
  }
  if (item.kind === 'inside') {
    const list = item.articles.length > 1 ? item.articles.reduce((n, a) => n + Math.max(touch ? 44 : 0, 5 + textLines(a.label.length + 3, col - 24) * 18), 34) : 0
    return 62 + list + item.skills.reduce((n, k) => n + 34 + textLines(k.keywords.join(', ').length, col - 22, 15) * 19, 0)
  }
  if (item.kind === 'notices') return 60 + item.entries.reduce((n, e) => n + 12 + textLines(e.name.length * 1.1 + e.text.length, w) * 20, 0)
  if (item.kind === 'side') return 80 + fit(item.headline, headWidth(cols, span), steps(22, 16)).lines * 23 + textLines(item.text.length, w) * 20 + (item.url ? (touch ? 50 : 30) : 0)
  return (item.kind === 'outlook' ? 124 : 60) + item.paras.reduce((n, p) => n + textLines(p.length, w) * 20, 0)
}

const known = new WeakMap()
function height(item, cols, span, page) {
  if (!known.has(item)) known.set(item, {})
  const k = `${cols}/${span}/${page}/${touch}`
  return (known.get(item)[k] ??= measure(item, cols, span, page))
}

// Lays items into the stacks of one plan, each where the page grows least.
function lay(plan, items, cols, page, rank) {
  const regions = plan.map((r) => {
    const top = r.top ? r.topHeight : 0
    const subs = r.sub.map((span) => ({ span, h: top, items: [] }))
    return { span: r.span, top: r.top, h: top, subs }
  })
  const stacks = regions.flatMap((r) => r.subs)
  const widest = Math.max(0, ...stacks.map((s) => s.span))
  let cost = 0
  for (const item of items) {
    const want = Math.min(item.kind === 'project' || item.kind === 'pair' || (item.kind === 'job' && item.age === 0 && page === 1) ? 2 : 1, cols < 4 ? 1 : 2)
    if (want > widest) return null
    let best = null
    for (const s of stacks) {
      if (s.span < want) continue
      const h = s.h + height(item, cols, s.span, page) + (s.span - want) * 90
      if (!best || h < best.h) best = { s, h }
    }
    cost += (best.s.span - want) * 700
    best.s.h += height(item, cols, best.s.span, page)
    best.s.items.push(item)
  }
  const tall = Math.max(...regions.map((r) => Math.max(r.h, ...r.subs.map((s) => s.h))))
  for (const r of regions) {
    if (!r.subs.length) cost += (tall - r.h) * r.span
    for (const s of r.subs) {
      cost += (tall - s.h) * s.span + (s.items.length ? 0 : 400)
      s.items.sort((a, b) => rank.get(a) - rank.get(b))
    }
  }
  return { regions, cost: cost + tall * 2 }
}

// Two short items may stand side by side in a two-column stack. These are the pairings worth trying.
function pairings(items, cols, page) {
  if (cols < 4 || !items.some((it) => it.kind === 'project')) return [items]
  const short = items.filter((it) => !['project', 'inside', 'notices'].includes(it.kind) && !(it.kind === 'job' && it.age === 0)).sort((a, b) => height(a, cols, 1, page) - height(b, cols, 1, page))
  const join = (...at) => {
    const pairs = at.map((i) => ({ kind: 'pair', id: `${short[i].id}+${short[i + 1].id}`, pair: [short[i], short[i + 1]].sort((a, b) => items.indexOf(a) - items.indexOf(b)) }))
    const used = new Set(pairs.flatMap((p) => p.pair))
    return [...items.filter((it) => !used.has(it)), ...pairs]
  }
  const out = [items]
  for (let i = 0; i + 1 < short.length; i++) {
    out.push(join(i))
    if (short.length < 9) for (let j = i + 2; j + 1 < short.length; j++) out.push(join(i, j))
  }
  return out
}

function best(plans, items, cols, page) {
  const place = (it) => (it.kind === 'notices' ? 999 : it.kind === 'pair' ? Math.min(...it.pair.map((x) => items.indexOf(x))) + 0.5 : items.indexOf(it))
  let win = null
  for (const set of pairings(items, cols, page)) {
    const rank = new Map(set.map((it) => [it, place(it)]))
    const orders = [set, [...set].sort((a, b) => height(b, cols, 1, page) - height(a, cols, 1, page))]
    for (const plan of plans)
      for (const order of orders) {
        const laid = lay(plan, order, cols, page, rank)
        if (laid && (!win || laid.cost < win.cost)) win = laid
      }
  }
  return win
}

const leadHeight = (ed, cols, span) => {
  const w = textWidth(cols, span >= 4 ? span / 2 : 1)
  const { shown } = breakOff(ed.lead.blocks, roomFor(3))
  const text = textLines((ed.lead.opening || '').length, w, 23) * 27 + shown.reduce((n, b) => n + textLines(b.text.length, w, 16.5) * 21 + (b.head ? 26 : 8), 0)
  return Math.max(290, text + 110)
}

// ways to divide a band as wide as the page
const FULL = {
  6: [[1, 1, 1, 1, 1, 1], [2, 1, 1, 1, 1], [2, 1, 1, 2], [2, 2, 1, 1], [2, 2, 2], [3, 3], [6]],
  4: [[1, 1, 1, 1], [2, 1, 1], [1, 1, 2], [2, 2], [4]],
  2: [[1, 1]],
}

export function makeUp(ed, cols, onTouch = false) {
  touch = onTouch
  const { lead, inside } = ed
  // a page two with only a couple of stories gets the standing items to keep it company
  const moved = cols > 2 && ed.two.length > 0 && ed.two.length < 4
  const items = [...ed.front, ...(moved ? [] : ed.standing)]
  const later = [...ed.two, ...(moved ? ed.standing : [])]

  let front
  if (cols === 1) front = [{ span: 1, top: [lead], subs: [{ span: 1, items: [inside, ...items].filter(Boolean) }] }]
  else {
    const boxed = inside ? { top: [inside], topHeight: height(inside, cols, 1, 1) } : {}
    // with one job or none the lead widens to four columns; on a four-column sheet only when it stands alone
    const alone = !inside && !items.length
    const span = cols === 6 ? (ed.counts.posts <= 1 ? 4 : 3) : cols === 4 ? (alone ? 4 : 3) : 2
    const led = { span, top: [lead], topHeight: leadHeight(ed, cols, span) }
    const under = { 4: [[2, 2], [2, 1, 1], [1, 1, 2], [1, 2, 1], [1, 1, 1, 1], [4], []], 3: [[2, 1], [1, 2], [1, 1, 1], [3], []], 2: [[1, 1], []] }[span]
    let plans
    if (cols === 2) plans = [[{ ...led, sub: [1, 1] }]]
    else if (cols === 4 && alone) plans = [[{ ...led, sub: [] }]]
    else if (cols === 4) plans = under.map((sub) => [{ ...led, sub }, { span: 1, ...boxed, sub: [1] }])
    else if (span === 4) plans = under.flatMap((sub) => [[{ ...led, sub }, { span: 1, sub: [1] }, { span: 1, ...boxed, sub: [1] }]])
    else {
      const first = items.findIndex((a) => a.kind === 'job')
      const big = first >= 0 ? items.splice(first, 1)[0] : null
      const second = big ? { top: [big], topHeight: height(big, 6, 2, 1) } : {}
      plans = under.flatMap((sub) => [[2], [1, 1]].map((sub2) => [{ ...led, sub }, { span: 2, ...second, sub: sub2 }, { span: 1, ...boxed, sub: [1] }]))
    }
    front = best(plans, cols === 2 && inside ? [inside, ...items] : items, cols, 1).regions
    if (cols === 4) {
      // four columns run long, so the later stories may start a second band across the whole page
      let win = best(plans, items, cols, 1)
      for (let k = 1; k < items.length; k++) {
        const upper = best(plans, items.slice(0, k), cols, 1)
        const lower = best(FULL[4].map((sub) => [{ span: 4, sub }]), items.slice(k), cols, 1)
        const cost = upper.cost + lower.cost
        if (cost < win.cost) win = { cost, regions: [...upper.regions, ...lower.regions.map((r) => ({ ...r, band: true }))] }
      }
      front = win.regions
    }
  }

  let two = null
  if (later.length) {
    if (cols === 1) two = [{ span: 1, subs: [{ span: 1, items: later }] }]
    else {
      const subs = FULL[cols]
      two = best(subs.map((sub) => [{ span: cols, sub }]), later, cols, 2).regions
    }
  }

  // which column each story starts in, for the index
  const at = new Map()
  ;[front, two].forEach((regions, p) => {
    let c = 1
    for (const r of regions || []) {
      if (c > cols) c = 1
      for (const it of r.top || []) at.set(it.id, [p + 1, c])
      let sc = c
      for (const s of r.subs) {
        for (const it of s.items) (it.pair || [it]).forEach((x, i) => at.set(x.id, [p + 1, sc + i]))
        sc += s.span
      }
      c += r.span
    }
  })
  return { front, two, at }
}
