// The tune. A word always gives the same notes: its length picks one figure from the list below, its
// letters pick the pitches from a five-note scale. Nothing here is random and nothing is quoted.
//
// Time is counted in semiquavers: a crotchet is 4, a bar of four crotchets is 16. Every figure fills
// one or two whole beats, so whatever words fall together, a bar can be completed with rests.
import { letters, widthOf, words } from './text.js'

export const BAR = 16
const FIGURES = [[4], [4], [2, 2], [2, 2], [2, 1, 1], [4, 4], [4, 2, 2], [6, 2], [2, 2, 2, 2], [6, 1, 1], [2, 2, 2, 1, 1], [4, 1, 1, 2], [2, 1, 1, 2, 2]]
const figure = (n) => FIGURES[Math.min(n, FIGURES.length) - 1]
const WORDS = 3 // sung in one bar at most
const ROOM = 132 // and no wider than this, at the size of the full score
const LYRIC = 16
const STOP = /[.!?。！？؟]['"”’)]*$/

// The keys a score can stand in. `sharps` counts sharps, or flats when negative. `up` and `down` are the
// five notes of the scale on the upper and lower stave, counted in lines and spaces from the bottom line.
export const KEYS = {
  G: { tonic: 67, sharps: 1, up: [2, 3, 4, 6, 7], down: [0, 1, 2, 4, 5] },
  D: { tonic: 62, sharps: 2, up: [-1, 0, 1, 3, 4], down: [4, 5, 6, 8, 9], low: 50 },
  A: { tonic: 69, sharps: 3, up: [3, 4, 5, 7, 8], down: [1, 2, 3, 5, 6] },
  F: { tonic: 65, sharps: -1, up: [1, 2, 3, 5, 6], down: [-1, 0, 1, 3, 4] },
  Bb: { tonic: 70, sharps: -2, up: [4, 5, 6, 8, 9], down: [2, 3, 4, 6, 7] },
}
export const SCALE = [0, 2, 4, 7, 9]
const sum = (chars) => chars.reduce((n, c) => n + c.codePointAt(0), 0)
export const keyOf = (name) => Object.keys(KEYS)[sum(letters(name)) % 5]
export const pitch = (key, upper, degree) => KEYS[key].tonic + SCALE[degree] - (upper ? 0 : 24) + (!upper && KEYS[key].low ? 12 : 0)

// One word: its notes as [length, degree].
export function sing(word) {
  const l = letters(word)
  const f = figure(l.length)
  return f.map((len, i) => [len, sum(l.slice(Math.floor((i * l.length) / f.length), Math.max(Math.floor((i * l.length) / f.length) + 1, Math.floor(((i + 1) * l.length) / f.length)))) % 5])
}

const note = (at, len, degs, more) => ({ at, len, degs, ...more })
// Rests that fill a bar from a beat to its end, never hiding the middle of the bar.
function rests(at) {
  if (at >= BAR) return []
  if (at === 0) return [note(0, BAR, null, { whole: true })]
  if (at === 4) return [note(4, 4, null), note(8, 8, null)]
  return [note(at, BAR - at, null)]
}
export const silent = () => ({ notes: rests(0), words: [] })

// A text as bars. Whatever does not fit into `most` bars is left to the programme notes.
export function setText(text, most, loud) {
  const all = words(text)
  const bars = []
  let i = 0
  while (i < all.length && bars.length < most) {
    const notes = []
    const under = []
    let at = 0
    let room = ROOM
    while (i < all.length && under.length < WORDS) {
      const tune = sing(all[i])
      const len = tune.reduce((n, t) => n + t[0], 0)
      const wide = Math.min(widthOf(all[i], LYRIC), ROOM) + 8
      if (at + len > BAR || (under.length && wide > room)) break
      const end = /[.!?;:,。、！？،؛؟]['"”’)]*$/.test(all[i])
      under.push({ at, text: all[i], end: end || i === all.length - 1 })
      room -= wide
      tune.forEach(([n, deg], k) => {
        const more = { word: under.length - 1, first: k === 0, accent: loud && k === 0 }
        // a note that would run over the middle of the bar is written as two, tied
        if (at < 8 && at + n > 8 && at !== 0) {
          notes.push(note(at, 8 - at, [deg], { ...more, tie: true }), note(8, at + n - 8, [deg], { word: more.word }))
        } else notes.push(note(at, n, [deg], more))
        at += n
      })
      i++
    }
    bars.push({ notes: [...notes, ...rests(at)], words: under })
  }
  const last = bars[bars.length - 1]
  if (i < all.length && last) {
    // rather a whole sentence than the first word or two of the next
    const stop = all.slice(0, i).findLastIndex((w) => STOP.test(w)) + 1
    if (stop && i - stop < 3) return setText(all.slice(0, stop).join(' '), most, loud)
    const w = last.words[last.words.length - 1]
    w.text = `${w.text.replace(/[.,;:!?]+$/, '')} …`
    w.end = true
  }
  return bars
}

// Where a text is shorter than its movement, its own tune is worked out further, without words.
const turn = (bar, fn) => ({ notes: bar.notes.map((n) => ({ ...n, accent: false, degs: n.degs && fn(n.degs) })), words: [] })
const upside = (bar) => turn(bar, (d) => d.map((x) => 4 - x))
function backwards(bar) {
  const own = bar.notes.filter((n) => n.degs && !n.held)
  const degs = own.map((n) => n.degs)
  const flip = new Map(own.map((n, i) => [n, degs[degs.length - 1 - i]]))
  const notes = bar.notes.map((n) => ({ ...n, accent: false, degs: n.degs && flip.get(n) }))
  // a tie joins two notes of one pitch, so the second follows the first
  notes.forEach((n, i) => i && notes[i - 1].tie && (n.degs = notes[i - 1].degs))
  return { notes, words: [] }
}
function slower(bar) {
  const half = (from) => {
    const notes = bar.notes.filter((n) => n.at >= from && n.at < from + 8).map((n) => ({ ...n, accent: false, tie: false, whole: false, at: (n.at - from) * 2, len: Math.min(8, n.len) * 2 }))
    return notes.every((n) => !n.degs) ? null : { notes, words: [] }
  }
  return bar.notes[0].whole ? [] : [half(0), half(8)].filter(Boolean)
}

export function develop(bars, count) {
  const tune = bars.filter((b) => b.notes.some((n) => n.degs))
  if (!tune.length || count <= 0) return Array.from({ length: Math.max(0, count) }, silent)
  const more = []
  const back = count >= tune.length + 6 ? tune : [] // a long stretch comes home to the words
  const ways = [upside, backwards, slower, (b) => backwards(upside(b)), (b) => slower(upside(b))]
  for (let w = 0; more.length < count; w = (w + 1) % ways.length) more.push(...tune.flatMap(ways[w]))
  return [...more.slice(0, count - back.length), ...back]
}

// The close of a movement: the home chord, held for a bar.
export const cadence = (upper) => ({ notes: [note(0, BAR, upper ? [0, 2] : [0, 3])], words: [] })

// How the notes shorter than a crotchet are joined: within a beat, or across two when one word fills them with quavers.
export function beams(notes) {
  const groups = []
  for (const n of notes) {
    if (!n.degs || n.len >= 4) continue
    const g = groups[groups.length - 1]
    const p = g && g[g.length - 1]
    const next = p && p.at + p.len === n.at
    const beat = next && n.at >> 2 === g[0].at >> 2
    const even = next && n.at >> 3 === g[0].at >> 3 && [...g, n].every((x) => x.len === 2 && x.word === n.word)
    if (beat || even) g.push(n)
    else groups.push([n])
  }
  return groups
}
