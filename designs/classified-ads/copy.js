// The copy desk: how a full sentence becomes something a person would pay for by the word.

const CJK = '\\u3040-\\u30ff\\u3400-\\u9fff\\uac00-\\ud7af'
const TOKEN = new RegExp(`(?:[${CJK}]|[^\\s${CJK}]+)\\s*`, 'gu')
const IS_CJK = new RegExp(`[${CJK}]`, 'u')

// Words, each with the space after it, so that joining them gives the text back. In scripts written
// without spaces every character is a word, and two of them count as one.
export const tokens = (text) => text.match(TOKEN) || []
const weight = (t) => (IS_CJK.test(t) ? 0.5 : 1)
export const count = (text) => Math.ceil(tokens(text).reduce((n, t) => n + weight(t), 0))

// a cut line must not end on one of these
const WEAK = /^(a|an|the|and|or|&|of|for|with|w\.|in|on|at|to|from|by|as|so|that|which|who|into|than|but|is|are|was|were|be|its|their|every)$/i

// The first `max` words. `rest` is what was left over.
export function take(text, max, tidy = true) {
  const all = tokens(text)
  let n = 0
  let i = 0
  while (i < all.length && n + weight(all[i]) <= max) n += weight(all[i++])
  if (i >= all.length) return { text, rest: '' }
  if (tidy) while (i > 1 && WEAK.test(all[i - 1].trim())) i--
  const kept = all.slice(0, i)
  return { text: tidy ? trimEnd(kept) : kept.join('').trim(), rest: all.slice(i).join('').trim() }
}

// Words joined up again, without a loose "of" or a comma at the end.
export function trimEnd(list) {
  let i = list.length
  while (i > 1 && WEAK.test(list[i - 1].trim())) i--
  return list.slice(0, i).join('').replace(/[\s.,;:…–—-]+$/u, '')
}

const oneLine = (text) => text.replace(/\s+/g, ' ').trim()

// The first sentence and what follows it.
export function firstSentence(text) {
  const line = oneLine(text)
  const m = line.match(/^.+?(?:[.!?…؟।]["”’)]?(?=\s|$)|[。！？])/u)
  return m ? [m[0], line.slice(m[0].length).trim()] : [line, '']
}

export const stop = (text) => (!text || /[.!?…。！？؟।:]["”’)]?$/u.test(text) ? text : `${text}.`)

const SHORT = [
  [/\band\b/g, '&'],
  [/\bwith\b/g, 'w.'],
  [/\byears\b/g, 'yrs'],
  [/\byear\b/g, 'yr'],
  [/\bmonths\b/g, 'mths'],
  [/\bweeks\b/g, 'wks'],
  [/\bkilomet(?:re|er)s?\b/g, 'km'],
  [/\bminutes\b/g, 'mins'],
  [/\bapproximately\b/g, 'approx.'],
  [/\bdepartment\b/g, 'dept'],
  [/\bincluding\b/g, 'incl.'],
  [/\bper cent\b|\bpercent\b/g, '%'],
]

// English only: drop the articles and the leading "I", and use the usual small-ad abbreviations.
// `run` is for text that carries on from words already printed.
export function clip(text, run = false) {
  let t = text.replace(/\b(?:a|an|the)\s+/g, '')
  if (!run)
    t = t
      .replace(/^(?:I am|I['’]m|We are|We['’]re)\s+(?=[a-z])/, '')
      .replace(/^(?:I|We)\s+(?=[a-z])/, '')
      .replace(/^(?:A|An|The)\s+/, '')
  for (const [a, b] of SHORT) t = t.replace(a, b)
  return run ? t : t.charAt(0).toUpperCase() + t.slice(1)
}

// Dropping "a" would ruin Spanish or French, so the clipping is only for text that looks English.
export function looksEnglish(text) {
  const n = text.split(/\s+/).filter(Boolean).length
  const hits = (text.match(/\b(?:the|of|and|with|for|in|to|that)\b/gi) || []).length
  return n > 0 && hits / n > 0.09
}

export { oneLine }
