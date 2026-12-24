// Text of any length has to sit on a fixed stage. These helpers estimate how
// much room a text takes, in scene units (--u), without touching the page, so
// the server and the browser always agree.

const CJK = /[\u1100-\u11ff\u2e80-\u9fff\ua960-\ua97f\uac00-\ud7ff\uf900-\ufaff\uff00-\uff60]/
const charW = (c) =>
  CJK.test(c) ? 1
  : /[\s]/.test(c) ? 0.24
  : /[ijlftrI.,;:'’|!()\-]/.test(c) ? 0.31
  : /[mwMW@—]/.test(c) ? 0.82
  : /[A-Z0-9&%]/.test(c) ? 0.6
  : 0.49
export const textW = (t) => [...t].reduce((a, c) => a + charW(c), 0)

// how many lines a paragraph needs in a column `w` ems wide
export function lines(text, w) {
  let n = 1
  let at = 0
  for (const word of text.split(/\s+/).filter(Boolean)) {
    const ww = textW(word)
    if (at && at + 0.24 + ww > w) {
      n++
      at = 0
    }
    if (ww > w) {
      // breaks inside the word (or anywhere, in scripts without spaces)
      const all = at + ww
      n += Math.floor(all / w)
      at = all % w
    } else at += (at ? 0.24 : 0) + ww
  }
  return n
}
export const tall = (paras, size, w, lh = 1.45, gap = 0.6) =>
  paras.reduce((a, p) => a + lines(p, (w / size) * 0.96) * lh * size, 0) + Math.max(0, paras.length - 1) * gap * size

export function sizeFor(paras, { w, h, max, min }) {
  for (let s = max; s > min; s -= 0.05) if (tall(paras, s, w) <= h) return Math.round(s * 100) / 100
  return min
}

// First sentence, and what is left
export function sentence(text) {
  const t = text.trim()
  const re = /[.!?…]["”’)]?(?=\s)|[。!?؟]/g
  let m
  while ((m = re.exec(t))) {
    const end = m.index + m[0].length
    if (end >= 24 || CJK.test(t[0])) return [t.slice(0, end), t.slice(end).trim()]
  }
  return [t, '']
}

// Keep whole sentences while they fit in every box, then whole words.
export function cut(paras, boxes) {
  const fits = (p) => boxes.every((b) => tall(p, b.min, b.w) <= b.h)
  if (fits(paras)) return { shown: paras, more: false }
  const shown = []
  for (const p of paras) {
    if (fits([...shown, p])) {
      shown.push(p)
      continue
    }
    let kept = ''
    let left = p
    while (left) {
      const [a, b] = sentence(left)
      const next = kept ? `${kept} ${a}` : a
      if (!fits([...shown, next])) break
      kept = next
      left = b
    }
    if (!kept && !shown.length) {
      const words = p.split(/(?<=\s)/)
      while (words.length > 1 && !fits([words.join('').trim() + '…'])) words.pop()
      kept = words.join('').trim()
      while (kept.length > 8 && !fits([kept + '…'])) kept = kept.slice(0, -4)
      kept += '…'
    }
    if (kept) shown.push(kept)
    break
  }
  return { shown, more: true }
}

// Breaks a name at its spaces into the lines that let it be largest.
// Each box is { w, h, max }: one for wide screens, one for phones.
// A `tablet` box takes the same lines and adds the size they have there.
export function layName(name, boxes, tablet) {
  const words = name.split(/\s+/).filter(Boolean)
  const size = (rows, b) => Math.min(b.max, b.w / Math.max(...rows.map((r, i) => textW(r) * 1.03 + (i ? 0.42 : 0))), b.h / (rows.length * 0.86 + 0.1))
  let best = null
  const upto = Math.min(words.length, 4)
  const walk = (rows, i) => {
    if (i === words.length) {
      const sizes = boxes.map((b) => size(rows, b))
      const score = Math.min(...sizes.map((s, k) => s / boxes[k].max)) - rows.length * 0.004 - (rows.length === 1 && words.length > 1 ? 0.02 : 0)
      if (!best || score > best.score) best = { rows, sizes, score }
      return
    }
    for (let j = i + 1; j <= words.length; j++) if (rows.length < upto) walk([...rows, words.slice(i, j).join(' ')], j)
  }
  if (words.length <= 9) walk([], 0)
  if (!best) best = { rows: [name], sizes: boxes.map((b) => size([name], b)) }
  // one endless word: never smaller than this, it breaks inside instead
  const all = tablet ? [...boxes, tablet] : boxes
  const sizes = tablet ? [...best.sizes, size(best.rows, tablet)] : best.sizes
  return { rows: best.rows, sizes: sizes.map((s, k) => Math.round(Math.max(s, all[k].max * 0.3) * 100) / 100) }
}
