import s from './tape.module.css'

// The letters the two handwriting faces can write.
const LATIN = /^[\u0000-\u017f\u2010-\u2026\u20ac\u2122]*$/
const RTL = /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufefc]/
export const isRtl = (t) => RTL.test(t)

export const shorten = (t, max) => {
  const letters = [...String(t || '')]
  return letters.length <= max ? letters.join('') : `${letters.slice(0, max - 1).join('').replace(/\s+\S{0,12}$/, '')}…`
}

// Handwriting. Words in a script the pens cannot write are set in the system face, in biro blue.
export default function Hand({ children }) {
  const text = String(children || '')
  if (LATIN.test(text)) return text
  const runs = []
  for (const w of text.split(/(\s+)/)) {
    const last = runs[runs.length - 1]
    const sys = !LATIN.test(w)
    if (last && (last.sys === sys || !w.trim())) last.t += w
    else runs.push({ sys, t: w })
  }
  return runs.map((r, i) => (r.sys ? <span key={i} className={s.sys}>{r.t}</span> : r.t))
}

// How large a title can be written, in hundredths of the card's width: one long word and the whole line both have to fit.
export function fitTitle(text, { max, width = 86, lines = 1, min = 7 }) {
  const wide = (w) => [...w].reduce((n, c) => n + (!LATIN.test(c) ? (/[\u1100-\u11ff\u2e80-\ud7af\uf900-\ufaff]|[^\u0000-\uffff]/u.test(c) ? 0.62 : 0.4) : c === ' ' ? 0.62 : /[A-Zmw@\d]/.test(c) ? 0.47 : 0.35), 0)
  const words = String(text).split(/\s+|(?<=-)/)
  const longest = Math.max(...words.map(wide))
  const all = wide(String(text))
  const room = lines === 1 ? width : width * lines * 0.8
  return Math.max(min, Math.min(max, width / longest, room / all))
}
