// Finds a skill's name in a text and says where it stands, so that every ball can quote its reason.

const TOKEN = /[\p{L}\p{M}\p{N}+#]+/gu
const SPACELESS = /[\p{sc=Han}\p{sc=Hiragana}\p{sc=Katakana}\p{sc=Thai}]/u
const stem = (w) => (/^[a-z]{4,}s$/.test(w) && !/ss$/.test(w) ? w.slice(0, -1) : w)
const plain = (w) => w.toLowerCase().normalize('NFKC')
const tokens = (t, f) => [...t.matchAll(TOKEN)].map((m) => ({ w: f(plain(m[0])), from: m.index, to: m.index + m[0].length }))

export const key = (t) => tokens(t, stem).map((x) => x.w).join(' ')
export const same = (a, b) => a === b || (key(a) !== '' && key(a) === key(b))
// "Grading and drainage" answers to itself and to each half
export const halves = (t) => t.split(/\s+(?:and|&|\+)\s+|\s*[,/&]\s*/i).map(key).filter(Boolean)

function phrase(text, name, f) {
  const want = tokens(name, f)
  if (!want.length) return null
  const have = tokens(text, f)
  for (let i = 0; i + want.length <= have.length; i++) if (want.every((x, j) => have[i + j].w === x.w)) return [have[i].from, have[i + want.length - 1].to]
  return null
}

// Where `name` is written in `text`: [from, to], or null. "Waterfronts" finds "waterfront".
// Names of three letters or fewer ("Go", "R") must match their capitals too. With `exact`, no plural is allowed for.
export function find(text, name, exact) {
  if (!text || !name) return null
  if (!exact && /^[\x21-\x7e]{1,3}$/.test(name)) {
    if (name === name.toLowerCase()) return null
    const safe = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    const m = new RegExp(`(^|[^\\p{L}\\p{N}])(${safe})(?![\\p{L}\\p{N}+#])`, 'u').exec(text)
    return m && [m.index + m[1].length, m.index + m[1].length + name.length]
  }
  if (SPACELESS.test(name)) {
    const at = Array.from(name).length > 1 ? text.indexOf(name) : -1
    return at < 0 ? null : [at, at + name.length]
  }
  return phrase(text, name, exact ? (w) => w : stem)
}

export const sentences = (t) => t.split(/\n+/).flatMap((line) => line.match(/.*?(?:[.!?؟](?=\s|$)|[。！？]|$)/gu) || []).map((x) => x.trim()).filter(Boolean)

// whole words where there are any, never more than `max` characters
export function cut(text, max) {
  const c = Array.from(text)
  if (c.length <= max) return text
  const head = c.slice(0, max - 1).join('')
  const word = head.replace(/\s+\S*$/, '')
  return (Array.from(word).length > max * 0.42 ? word.replace(/\s+(and|of|the|for|in|with|to)$/i, '') : head).replace(/[\s,;:.·&-]+$/, '') + '…'
}

const RTL = /[\p{sc=Arabic}\p{sc=Hebrew}\p{sc=Syriac}\p{sc=Thaana}]/gu
export const isRtl = (t) => (t.match(RTL) || []).length > (t.match(/\p{L}/gu) || []).length / 2
