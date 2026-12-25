// The tune. Nothing is quoted and nothing is random: the letters of a title choose the holes,
// so the same words always punch the same pattern, in any script, and the result means nothing.
export const PITCHES = 20 // five notes to the octave, four octaves; each pitch has two teeth of the comb

const plain = (text) =>
  String(text || '')
    .normalize('NFKD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
export const words = (text) => plain(text).match(/[\p{L}\p{N}]+/gu) || []
const code = (c) => c.codePointAt(0)

// Walk through a text letter by letter. A word starts where its first letter says, and each letter after it
// steps up or down by at most two. `lo` and `hi` keep the walk inside its own part of the comb.
function walk(text, cols, voice, of) {
  const holes = []
  const span = 8
  const top = PITCHES - 1
  let i = 0
  for (const word of words(text)) {
    let at = null
    for (const c of word) {
      const lane = (voice + Math.floor(i / cols)) % of
      const hi = top - Math.round((lane * (top - span)) / Math.max(1, of - 1))
      const lo = hi - span
      if (at === null) at = lo + (code(c) % (span + 1))
      else at += [2, 1, -1, -2, 1, -1, 3, -1][code(c) % 8]
      // turn back at the edges
      if (at > hi) at = hi - (at - hi)
      if (at < lo) at = lo + (lo - at)
      at = Math.min(hi, Math.max(lo, at))
      holes.push({ col: i % cols, pitch: at })
      i++
    }
    i++ // a word space is a rest
  }
  return { holes, length: Math.max(0, i - 1) }
}

// The holes of one bar: { cols, holes: [{ col, pitch }] }
export function punch(bar, phone) {
  const first = bar.voices?.[0] || bar.title
  // the head of the band has one hole, which the first quarter turn plucks; a phone shows no other bar beside it,
  // so there the first letters of the title are punched ahead of it
  if (bar.kind === 'title' && phone) return { cols: 7, holes: walk(bar.title, 7, 0, 2).holes.filter((h, i) => i < 7 && h.pitch > 9) }
  if (bar.kind === 'title') return { cols: 1, holes: [{ col: 0, pitch: 7 + (code(words(first)[0] || 'a') % 6) }] }
  if (bar.kind === 'stair') {
    const n = bar.steps.length
    const rise = n < 2 ? 0 : Math.min(3, Math.floor(13 / (n - 1)))
    const low = n < 2 ? 9 : 4 + (code(words(bar.title)[0] || 'a') % Math.max(1, 14 - rise * (n - 1)))
    return { cols: n, holes: bar.steps.map((_, i) => ({ col: i, pitch: low + i * rise })) }
  }
  if (bar.kind === 'pair') {
    const sum = (text) => [...words(text).join('')].reduce((n, c) => n + code(c), 0)
    const low = 2 + (sum(bar.title) % 7)
    return { cols: 1, holes: [{ col: 0, pitch: low }, { col: 0, pitch: low + 5 + (sum(bar.voices[1] || bar.years) % 5) }] }
  }
  if (bar.kind === 'label') {
    // the last chord: the initials
    const holes = []
    words(bar.title).slice(0, 4).forEach((w, i) => holes.push({ col: 0, pitch: Math.min(19, 2 + i * 4 + (code(w) % 4)) }))
    return { cols: 1, holes }
  }
  // a note that goes on: the first letters of its next words, one at a time
  if (bar.turn) {
    const text = bar.blocks.map((b) => b.text).join(' ')
    const few = words(text).slice(0, 7)
    return { cols: Math.max(1, few.length), holes: few.map((w, i) => ({ col: i, pitch: 4 + ((code(w) + w.length) % 12) })) }
  }
  const voices = bar.voices.filter((v) => words(v).length)
  const most = bar.part === 'experience' ? 12 : 9
  const lengths = voices.map((v) => words(v).join(' ').length)
  const cols = Math.max(1, Math.min(most, Math.max(1, ...lengths)))
  // how many times the voices go round between them, so that each round gets its own part of the comb
  const rounds = lengths.map((n) => Math.ceil(n / cols))
  const of = Math.min(4, Math.max(2, rounds.reduce((a, b) => a + b, 0)))
  const seen = new Set()
  const holes = []
  let voice = 0
  voices.forEach((v, k) => {
    for (const h of walk(v, cols, voice, of).holes) {
      // paper between two holes in one column has to hold, so neighbours are not punched together
      const near = [h.pitch - 1, h.pitch, h.pitch + 1].some((q) => seen.has(`${h.col}:${q}`))
      if (near || holes.length > 47) continue
      seen.add(`${h.col}:${h.pitch}`)
      holes.push(h)
    }
    voice += rounds[k]
  })
  return { cols, holes }
}

// Five notes to the octave above a low note that the name decides.
const SCALE = [0, 2, 4, 7, 9]
export const root = (name) => 51 + (words(name).join('').length % 6)
export const midi = (base, pitch) => base + 12 * Math.floor(pitch / 5) + SCALE[pitch % 5]
