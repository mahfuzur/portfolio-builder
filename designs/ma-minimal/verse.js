// Sets a text as a verse: a few short lines broken where a reader would breathe.
// It runs during the build, so the lines are in the page before any script is.
// Widths are in em. The page gives a verse the same 16em at every screen width, so one setting fits all three.
export const MEASURE = 16
const WIDE = 1.6 // the space between skills, which are set without commas
const DOT = 1.3 // room kept on the last line for the dot that opens the rest

// Shippori Mincho's own advance widths for ASCII 32 to 126, in fiftieths of an em counted up from "0".
const ASCII = '=>CRK_Y:BBFN=><FJHJJIIKKKK:;VPVF]VTTWTRU\\DFYTcYWQXVQUYVcUVNFFFOONLMIMKBNO@<M@`PMNMFI@NLWMLHB=BS'
const CJK = /[\u1100-\u11ff\u2e80-\u9fff\uac00-\ud7af\uf900-\ufaff\uff00-\uff60]/
const width = (text) => {
  let w = 0
  for (const c of text) {
    const code = c.codePointAt(0)
    if (code >= 32 && code < 127) w += (ASCII.charCodeAt(code - 32) - 48) / 50
    else w += CJK.test(c) || code > 0x1f000 || c === '—' ? 1 : 0.6
  }
  return w
}

const WEAK = /^(a|an|the|of|to|in|on|at|by|for|and|or|but|with|from|into|my|our|your|their|its|that|which|this|these|is|are|was|i|we|as|so|every|no|not|new|\d[\d.,]*)$/i
const TURN = /^(and|or|but|that|which|who|with|for|from|to|into|in|on|at|by|of|so|as|where|when|while|without|across|after|before|until|is|are|was|were|has|have|can|will)$/i
const weak = (t) => WEAK.test(t) || TURN.test(t) // a line should not end on one of these
const SENTENCE = /[.!?…。！？]["'”’)»]*$/
const CLAUSE = /[,;:،、，；：–—]$/

// A token is a word (or one character of a script written without spaces) and the space before it.
function words(text) {
  const out = []
  for (const word of text.split(/\s+/).filter(Boolean)) {
    // Chinese and Japanese may break between any two characters, but not before a closing mark
    const parts = CJK.test(word) ? word.match(/[^\s\u1100-\u11ff\u2e80-\u9fff\uac00-\ud7af\uf900-\ufaff\uff00-\uff60]+|.[、。，！？：；」』）]*/gu) : [word]
    parts.forEach((t, i) => out.push({ t, w: width(t), gap: i ? 0 : 0.26, sep: i ? '' : ' ' }))
  }
  return out
}
const areas = (list) => list.map((t) => ({ t, w: width(t), gap: WIDE, sep: '\u2003 ' }))

const span = (tokens, a, b) => tokens.slice(a, b).reduce((w, k, i) => w + k.w + (i ? k.gap : 0), 0)
const join = (tokens) => tokens.map((k, i) => (i ? k.sep : '') + k.t).join('')

// How many lines the tokens need when each line is filled.
function need(tokens, room = 0) {
  let lines = 0
  let at = Infinity
  for (const k of tokens) {
    if (at + k.gap + k.w <= MEASURE) at += k.gap + k.w
    else {
      lines += Math.max(1, Math.ceil(k.w / MEASURE)) // a word longer than a line takes several
      at = k.w > MEASURE ? k.w % MEASURE : k.w
    }
  }
  return lines + (tokens.length && at + room > MEASURE ? 1 : 0)
}

// Breaks the tokens into exactly n lines, as even as the sense allows.
function set(tokens, n, room) {
  const count = tokens.length
  const even = span(tokens, 0, count) / n
  const best = Array.from({ length: n + 1 }, () => Array(count + 1).fill(null))
  best[0][0] = { cost: 0 }
  for (let line = 1; line <= n; line++)
    for (let to = line; to <= count; to++)
      for (let from = line - 1; from < to; from++) {
        const before = best[line - 1][from]
        if (!before) continue
        const w = span(tokens, from, to)
        const last = to === count
        if (w + (last ? room : 0) > MEASURE && to - from > 1) continue
        let cost = before.cost + 4 * ((w - even) / MEASURE) ** 2
        if (!last) {
          const end = tokens[to - 1].t
          if (weak(end)) cost += 0.6
          if (CLAUSE.test(end) || SENTENCE.test(end)) cost -= 0.3
          else if (TURN.test(tokens[to].t)) cost -= 0.12
        }
        if (!best[line][to] || cost < best[line][to].cost) best[line][to] = { cost, from }
      }
  if (!best[n][count]) return null
  const lines = []
  for (let line = n, to = count; line > 0; line--) {
    const { from } = best[line][to]
    lines.unshift(join(tokens.slice(from, to)))
    to = from
  }
  return lines
}

function lay(tokens, most, room = 0) {
  const least = need(tokens, room)
  const roomy = span(tokens, 0, tokens.length) > MEASURE * 0.45 * most ? most : least
  for (let n = Math.min(most, Math.max(least, roomy), tokens.length); n <= tokens.length; n++) {
    const lines = set(tokens, n, room)
    if (lines) return lines
  }
  return [join(tokens)]
}

// Where to stop when only `most` lines can show: at the end of a sentence if one fills enough of them,
// else at a comma, else before a word that starts a new thought.
function stop(tokens, most) {
  let best = 0
  let score = -Infinity
  for (let n = 1; n < tokens.length; n++) {
    if (need(tokens.slice(0, n), DOT) > most) break
    const end = tokens[n - 1].t
    let s = span(tokens, 0, n) / (MEASURE * most)
    if (SENTENCE.test(end)) s += 0.6
    else if (CLAUSE.test(end)) s += 0.35
    else if (weak(end)) s -= 0.6
    else if (TURN.test(tokens[n].t)) s += 0.15
    else if (n > 1 && WEAK.test(tokens[n - 2].t)) s -= 0.3 // "into planted | basins"
    if (n > 1 && /^(that|which|who|and|or|to|into)$/i.test(tokens[n - 2].t)) s -= 0.35 // "that looks | after"
    // do not leave a word or two of the sentence behind
    if (!SENTENCE.test(end) && tokens.slice(n, n + 2).some((k) => SENTENCE.test(k.t))) s -= 0.5
    if (s >= score) [best, score] = [n, s]
  }
  return best
}

function verse(tokens, most, more) {
  if (!tokens.length || most < 1) return { lines: [], rest: tokens }
  if (need(tokens, more ? DOT : 0) <= most) return { lines: lay(tokens, most, more ? DOT : 0), rest: [] }
  const n = stop(tokens, most)
  return n ? { lines: lay(tokens.slice(0, n), most, DOT), rest: tokens.slice(n) } : { lines: [], rest: tokens }
}

// `more` says that something follows behind the dot in any case.
export function setText(text, most, more) {
  const { lines, rest } = verse(words(text), most, more)
  return { lines, rest: join(rest) }
}
export function setAreas(list, most) {
  const { lines, rest } = verse(areas(list), most)
  return { lines, rest: rest.map((k) => k.t) }
}
export const setTitle = (text) => lay(words(text), 1)

// A name stands on one line, or on two when it is long, broken only between words.
// `em` is its widest line, from which the page works out how large it can be set.
const TIGHT = 0.015 // the CSS sets names this much closer
export function setName(name) {
  const tokens = words(name)
  const wide = (list) => span(list, 0, list.length)
  let lines = [tokens]
  if (tokens.length > 1 && wide(tokens) > 9.5) {
    const cuts = tokens.slice(1).map((_, i) => [tokens.slice(0, i + 1), tokens.slice(i + 1)])
    lines = cuts.reduce((a, b) => (Math.max(...b.map(wide)) < Math.max(...a.map(wide)) ? b : a))
  }
  const em = Math.max(...lines.map((l) => wide(l) - TIGHT * join(l).length))
  return { lines: lines.map(join), em: Math.max(1, Math.ceil(em * 100) / 100) }
}
