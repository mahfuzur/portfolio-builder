// Finds the person's own methods (the skills) in their own sentences.
//
// A method is found when all of its words stand together in the text. Endings are ignored, so "Waterfronts"
// finds "waterfront". A closing word that only says what kind of thing it is may be missing: "Planting design"
// finds "planted". "Grading and drainage" is two terms, and either will do. Nothing looser: a page reference
// says the method was used there, so a doubtful one is left out.

const TOKEN = /[\p{L}\p{N}][\p{L}\p{M}\p{N}+#]*(?:[.'’][\p{L}\p{N}][\p{L}\p{M}\p{N}+#]*)*/gu
const HEADS = new Set(['design', 'work', 'skill', 'management', 'development', 'planning', 'practice', 'method', 'technique'])
// words too common to stand for a method alone
const COMMON = new Set(
  'project people person team time product data web software system service business public general new site space hand work design quality process user customer client community content brand event change risk'.split(' ')
)

export function stem(word) {
  let w = word.toLowerCase().normalize('NFKD').replace(/\p{M}/gu, '')
  if (w.length > 3 && w.endsWith('s') && !w.endsWith('ss')) w = w.slice(0, -1)
  if (w.endsWith('ing') && w.length >= 7) w = w.slice(0, -3)
  else if (w.endsWith('ed') && w.length >= 6) w = w.slice(0, -2)
  else if (w.endsWith('e') && w.length >= 5) w = w.slice(0, -1)
  return w
}

const tokens = (text) => [...String(text).matchAll(TOKEN)].map((m) => ({ raw: m[0], stem: stem(m[0]), from: m.index, to: m.index + m[0].length }))

// "Grading and drainage" -> [[grad], [drainag]]
export function termsOf(name) {
  return String(name)
    .split(/\s*(?:,|;|\/|&|\(|\)|\band\b)\s*/i)
    .map(tokens)
    .filter((t) => t.length)
    .map((t) => {
      const plain = t.map((x) => x.stem)
      if (t.length > 1 && HEADS.has(plain[plain.length - 1]) && !COMMON.has(plain[0])) return t.slice(0, -1)
      return t
    })
    .filter((t) => t.length > 1 || !COMMON.has(t[0].stem))
}

// Short names such as "Go" or "R" must match letter for letter, or half the page would be a method.
const same = (a, b) => (a.raw.length <= 3 ? a.raw === b.raw : a.stem === b.stem)

// Splits a text into plain strings and { text, method } where a method not yet in `seen` is named.
export function mark(text, methods, seen) {
  const words = tokens(text)
  const hits = []
  for (const method of methods) {
    if (seen.has(method.id)) continue
    let hit = null
    for (const term of method.terms) {
      const at = words.findIndex((_, i) => term.every((t, k) => words[i + k] && same(t, words[i + k])))
      if (at < 0) continue
      const span = { from: words[at].from, to: words[at + term.length - 1].to, method }
      if (!hit || span.from < hit.from) hit = span
    }
    if (hit && !hits.some((h) => hit.from < h.to && h.from < hit.to)) {
      hits.push(hit)
      seen.add(method.id)
    }
  }
  if (!hits.length) return [text]
  hits.sort((a, b) => a.from - b.from)
  const out = []
  let at = 0
  for (const h of hits) {
    if (h.from > at) out.push(text.slice(at, h.from))
    out.push({ text: text.slice(h.from, h.to), method: h.method })
    at = h.to
  }
  if (at < text.length) out.push(text.slice(at))
  return out
}
