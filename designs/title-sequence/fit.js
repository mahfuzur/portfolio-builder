// Works out type sizes before the page is drawn, from a table of letter widths, so the first paint is already
// right and nothing jumps. All sizes are in hundredths of the frame's height, the unit papers.js draws in.

// Advance widths of Londrina Solid Black and of Jost Medium, in hundredths of an em.
const LONDRINA = {
  I: 26, J: 46, K: 46, L: 46, A: 43, B: 48, C: 49, D: 48, E: 48, F: 49, G: 48, H: 50, M: 50, N: 50, O: 48, P: 50, Q: 50, R: 52, S: 49, T: 44, U: 51,
  V: 44, W: 47, X: 44, Y: 44, Z: 47, 0: 51, 1: 37, 2: 50, 3: 49, 4: 47, 5: 50, 6: 50, 7: 48, 8: 49, 9: 51, '&': 56, '-': 52, '.': 19, ',': 19, '/': 41,
  "'": 19, '’': 21, '(': 31, ')': 31, '+': 45, ':': 21, '!': 22, '?': 45, ' ': 20, '–': 52,
}
const JOST = {
  a: 50, b: 59, c: 48, d: 59, e: 54, f: 31, g: 59, h: 54, i: 27, j: 26, k: 50, l: 25, m: 80, n: 55, o: 56, p: 59, q: 59, r: 37, s: 42, t: 27, u: 55,
  v: 48, w: 71, x: 47, y: 47, z: 49, 1: 47, 2: 60, 3: 58, 7: 56, '.': 31, ',': 31, '-': 22, "'": 29, '’': 30, ' ': 30, '/': 55, ':': 31,
}
const bare = (c) => c.normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
const wideGlyph = (c) => /[\u1100-\u11ff\u2e80-\u9fff\uac00-\ud7af\uf900-\ufaff\uff00-\uffef]/.test(c)
const measure = (table, other) => (text) => {
  let n = 0
  for (const c of text) n += table[bare(c)] ?? (wideGlyph(c) ? 102 : /\p{M}/u.test(c) ? 0 : other)
  return n / 100
}
export const ems = measure(LONDRINA, 70)
const emsText = measure(JOST, 62)

// Capitals and a condensed face exist for Latin only. Other scripts are set heavy instead.
export const isLatin = (text) => !/[^\u0000-\u024f\u1e00-\u1eff\u2000-\u206f\u20a0-\u20bf]/.test(text)
export const caps = (text) => text.toLocaleUpperCase('en')
const lead = (text) => (!isLatin(text) ? 1.12 : /[À-ÖØ-Þ\u0100-\u024f]/.test(caps(text)) ? 1.02 : 0.88)

// A title as pieces that stay whole. Lines may break between them: at spaces, after a hyphen, and inside a word too
// long for any line.
export function pieces(text) {
  const out = []
  for (const word of text.split(/\s+/).filter(Boolean)) {
    const parts = word.split(/(?<=[-/–])/).flatMap((p) => {
      const cs = [...p]
      if (cs.some(wideGlyph)) return cs
      return cs.length > 16 ? p.match(/.{1,11}/gu) : [p]
    })
    parts.forEach((t, i) => out.push({ t, space: i === 0 && out.length > 0 }))
  }
  return out
}

function wrap(parts, room, tail) {
  let lines = 1
  let x = 0
  for (let i = 0; i < parts.length; i++) {
    const w = ems(parts[i].t) + (i === parts.length - 1 ? tail : 0)
    if (w > room) return Infinity
    const gap = parts[i].space ? 0.22 : 0
    if (x && x + gap + w > room) {
      lines++
      x = w
    } else x += (x ? gap : 0) + w
  }
  return lines
}

// The largest size for a title in a box, and how far it is condensed: never below three quarters.
export function fitTitle(text, w, h, max, tail = 0) {
  const shown = isLatin(text) ? caps(text) : text
  const parts = pieces(shown)
  const lh = lead(text)
  let best = null
  for (const k of isLatin(text) ? [1, 0.87, 0.75] : [1]) {
    for (let z = max; z > 1.5; z *= 0.97) {
      if (wrap(parts, (w * 0.985) / (z * k), tail) * lh * z > h) continue
      if (!best || z * Math.sqrt(k) > best.z * Math.sqrt(best.k) * 1.02) best = { z, k, lh }
      break
    }
  }
  return best || { z: 1.5, k: 0.75, lh }
}

export function textLines(text, z, w) {
  const room = w / z
  let lines = 1
  let x = 0
  for (const word of text.split(/\s+/)) {
    const n = emsText(word) * 1.03
    if (x && x + 0.3 + n > room) {
      lines++
      x = 0
    }
    x += (x ? 0.3 : 0) + n
    if (x > room) {
      lines += Math.floor(x / room)
      x %= room
    }
  }
  return lines
}

// Type sizes of the three crops: the small lines, the running text, and the largest a title may be.
export const TYPE = {
  w: { kick: 4.7, sub: 5.4, body: 4.2, title: 31, least: 8 },
  s: { kick: 3.1, sub: 3.6, body: 2.8, title: 22, least: 6.4 },
  t: { kick: 3.9, sub: 4.3, body: 3.6, title: 22, least: 6.4 },
}
export const LEADING = 1.32

// Shares a box out between the lines of a credit. `ok` is false when there is too much to say.
export function fitBlock({ kick, title, subs = [], body = [], large = 1.25 }, box, crop) {
  const T = TYPE[crop]
  const fixed = (kick ? T.kick * 1.5 : 0) + subs.reduce((n, t) => n + textLines(t, T.sub, box.w) * T.sub * 1.25, 0) + (subs.length ? T.sub * 0.35 : 0)
  let out = null
  for (let g = body.length ? large : 1; g >= 0.999; g = Math.round((g - 0.05) * 100) / 100) {
    const b = T.body * g
    const text = body.reduce((n, t) => n + textLines(t, b, box.w) * b * LEADING + b * 0.55, 0)
    const room = box.h - fixed - text
    if (!title) {
      out = { b, z: 0, k: 1, lh: 1, ok: room >= 0 }
      if (out.ok) break
      continue
    }
    const t = fitTitle(title, box.w, Math.max(0, room), T.title)
    out = { ...t, b, ok: room > 0 && t.z >= T.least }
    if (t.z >= T.title * 0.62) break
  }
  return out
}

// Names of one department, each on its own line in the wide frame and run together in the upright ones.
export function fitNames(names, w, h, crop) {
  const [max, least] = { w: [13, 4.6], s: [9, 2.9], t: [9.5, 3.6] }[crop]
  const list = names.map((t) => (isLatin(t) ? caps(t) : t))
  for (let z = max; z >= least; z *= 0.97) {
    const room = w / z
    const lines = crop === 'w' ? list.reduce((n, t) => n + wrap(pieces(t), room, 0), 0) : wrap(pieces(list.join(' / ')), room, 0)
    if (lines * z * 1.07 <= h) return { z, ok: true }
  }
  return { z: least, ok: false }
}

// The name in two parts of like width, for a bar each. One word stays one part.
export function halves(name) {
  const p = pieces(name)
  let best = null
  for (let i = 1; i < p.length; i++) {
    const a = p.slice(0, i).map((x) => (x.space ? ' ' : '') + x.t).join('')
    const b = p.slice(i).map((x, n) => (n && x.space ? ' ' : '') + x.t).join('')
    const widest = Math.max(ems(caps(a)), ems(caps(b)))
    // between two words is a better place than after a hyphen
    const cost = widest * (p[i].space ? 1 : 1.3)
    if (!best || cost < best.cost) best = { a, b, widest, cost, space: p[i].space }
  }
  return best
}
