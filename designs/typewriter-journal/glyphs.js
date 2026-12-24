// Every letter as it came off the machine: its own height on the line and its own weight of ink.
// The result is plain markup, set once and never touched by React again.

const RTL = /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufeff]/

export function hash(text) {
  let h = 2166136261
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619)
  return h >>> 0
}
export function random(seed) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }
const esc = (c) => c.replace(/[&<>"]/g, (x) => ESC[x])
// scripts whose letters join or stack: a word of these is struck whole
const JOINED = /[\u0600-\u109f\u1780-\u17ff\ufb50-\ufdff\ufe70-\ufeff]/

function letters(word) {
  if (JOINED.test(word)) return [word]
  const out = []
  for (const c of word) {
    const last = out.length - 1
    if (last >= 0 && (/[\p{M}\u200d\ufe0f\u{1f3fb}-\u{1f3ff}]/u.test(c) || out[last].endsWith('\u200d'))) out[last] += c
    else out.push(c)
  }
  return out
}

// `over` is the key struck on top afterwards: "_" underlines, "x" rejects.
export function glyphs(text, seed, over = '') {
  const rand = random(hash(`${seed}|${text}`))
  const rtl = RTL.test(text)
  let html = ''
  for (const token of text.split(/(\s+)/)) {
    if (!token) continue
    if (/^\s/.test(token)) {
      html += over ? `<span data-k="3n" data-o="${over}"> </span>` : ' '
      continue
    }
    // the key struck on top would turn the order of figures round in a right-to-left line
    const figures = over && rtl && /\d/.test(token) && !RTL.test(token)
    if (figures) html += '<span dir="ltr">'
    for (const c of letters(token)) {
      // a worn machine puts the same letter off by the same amount, and the hand adds a little more
      const worn = (hash(c) % 5) - 2
      const shift = Math.max(0, Math.min(6, Math.round(3 + worn * 0.55 + (rand() - 0.5) * 3.4)))
      const r = rand()
      const ink = r < 0.2 ? 'l' : r < 0.8 ? 'n' : r < 0.93 ? 'd' : 'h'
      const filled = /[eao]/.test(c) && rand() < (c === 'e' ? 0.3 : 0.08)
      html += `<span data-k="${shift}${ink}"${filled ? ' data-f' : ''}${over ? ` data-o="${over}"` : ''}>${esc(c)}</span>`
    }
    if (figures) html += '</span>'
  }
  return over ? `<span data-g dir="${rtl ? 'rtl' : 'ltr'}">${html}</span>` : html
}
