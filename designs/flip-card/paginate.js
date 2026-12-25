// Deals the atoms of a section out to faces. A face has a fixed height, and what does not fit goes to the
// next one. The heights come from a gauge: a real one that measures the page (`domGauge`), or a rough one
// that counts letters (`roughGauge`), used on the server for the plain page that needs no scripts.
import { CAPS } from './content'

export const WORDS = 50 // the most running text one face carries
const LONG = new Set(['text', 'point', 'group', 'quiet'])

// Where to break a text that has to stop before `end`: after a sentence if one ends late enough, otherwise
// between words. A list of words (skills, keywords) breaks after one of its marks.
function breakAt(text, end, isList) {
  let stop = end
  let words = 0
  for (const m of text.slice(0, end).matchAll(/\S+/gu)) {
    if (++words > WORDS) {
      stop = m.index
      break
    }
  }
  if (stop >= text.length) return text.length
  const head = text.slice(0, stop)
  const mark = isList ? head.search(/[,·] (?!.*[,·] )/) : -1
  if (mark > 0) return mark + 1
  let sentence = 0
  for (const m of head.matchAll(/[.!?؟।](?=\s)|[。！？]/gu)) sentence = m.index + 1
  if (sentence > stop * 0.5) return sentence
  if (/\s/.test(text[stop]) || /\s$/.test(head)) return stop
  const space = head.search(/\s\S*$/)
  return space > stop * 0.5 ? space : stop
}

// Returns a list of faces; each is a list of { atom, text, words, again }.
export function paginate(atoms, gauge, first = gauge.room) {
  const faces = []
  let face = null
  let left = 0
  let words = 0
  let count = {}
  let head = null

  const turn = () => {
    left = faces.length ? gauge.room : first
    face = []
    faces.push(face)
    words = 0
    count = {}
  }
  const put = (item, height) => {
    face.push(item)
    left -= height
  }
  // a new face in the middle of one job or project says again which one it is
  const carryOn = () => {
    turn()
    if (head) put({ atom: head, again: true }, gauge.height(head, true))
  }

  atoms.forEach((atom) => {
    const { kind } = atom
    if (kind === 'head') head = atom
    if (!face) turn()
    else if (atom.fresh || count[kind] >= CAPS[kind]) turn()

    if (kind === 'column') {
      let rest = atom.words
      let again = false
      while (rest.length) {
        if (count.column >= CAPS.column) turn()
        const n = Math.max(1, gauge.column(atom, rest, left))
        face.push({ atom, words: rest.slice(0, n), again })
        count.column = (count.column || 0) + 1
        rest = rest.slice(n)
        again = true
      }
      return
    }

    if (LONG.has(kind)) {
      let rest = atom.text
      let again = false
      while (rest) {
        const size = gauge.text(atom, rest, left, again)
        const n = rest.split(/\s+/).length
        if (size.whole && (words + n <= WORDS || (!words && n <= WORDS))) {
          put({ atom, text: rest, again, height: size.height }, size.height)
          words += n
          break
        }
        const only = face.length === 1 && face[0].atom.kind === 'head' ? face[0] : null
        const empty = !face.length || (only && (only.again || size.lines >= 2))
        // two lines of a paragraph is the least worth leaving behind; short things move on whole
        const splits = empty || (n > 24 && size.lines >= 3 && words < WORDS * 0.6)
        if (!splits) {
          // a line of keywords does not get a face to itself: the point before it comes along
          const before = face
          const last = before[before.length - 1]
          carryOn()
          if (kind === 'quiet' && head && last.atom.kind === 'point' && !last.again && before.length > 3) put(before.pop(), last.height)
          continue
        }
        const cut = Math.max(1, breakAt(rest, size.end, kind === 'group' || kind === 'quiet'))
        put({ atom, text: rest.slice(0, cut).trim(), again }, left)
        rest = rest.slice(cut).trim()
        again = true
        if (rest) carryOn()
      }
      count[kind] = (count[kind] || 0) + 1
      return
    }

    const height = gauge.height(atom, false)
    if (face.length && height > left) (head ? carryOn : turn)()
    put({ atom }, height)
    count[kind] = (count[kind] || 0) + 1
  })
  return faces
}

// Which face each job or project is told on.
export function indexOf(faces) {
  const at = {}
  faces.forEach((items, page) => items.forEach(({ atom, again }) => atom.id && !again && (at[atom.id] ??= page)))
  return at
}

// ---- a gauge that counts letters ----------------------------------------------------------------------
const LINE = 24
const PER_LINE = 50
const linesOf = (text) => Math.max(1, Math.ceil([...text].reduce((n, c) => n + (c > '\u2e80' ? 2.2 : 1), 0) / PER_LINE))
export const roughGauge = {
  room: 212,
  height(atom, again) {
    if (again) return 24
    if (atom.kind === 'job') return 26 * linesOf(`${atom.title} ${atom.by} ${atom.years}`) + 18
    if (atom.kind === 'project') return 54
    if (atom.kind === 'head') return 30 * linesOf(atom.title) + 22
    return 48
  },
  text(atom, text, room) {
    const extra = atom.over ? 28 : 8
    const lines = linesOf(text)
    const fit = Math.max(1, Math.floor((room - extra) / LINE))
    return { whole: lines <= fit, height: lines * LINE + extra, lines: fit, end: Math.floor((text.length * fit) / lines) }
  },
  column: (atom, words, room) => Math.floor((room - 26) / 24),
}

// ---- a gauge that measures ----------------------------------------------------------------------------
// `box` is a hidden element as wide as a face's text, set in the card's own type. It holds one empty
// paragraph of every kind of running text, and each fixed atom drawn once.
export function domGauge(box, room) {
  const find = (name) => box.querySelector(`[data-gauge="${name}"]`)
  const tall = (el) => (el ? Math.ceil(el.getBoundingClientRect().height) : 0)
  const key = new Map()
  const range = document.createRange()
  return {
    room,
    name: (atom, id) => key.set(atom, id),
    height: (atom, again) => tall(find(`${key.get(atom)}${again ? '-again' : ''}`)),
    text(atom, text, space, again) {
      const probe = find(`${atom.over && !again ? 'over-' : ''}${atom.kind}`)
      const el = probe.querySelector('[data-text]')
      el.textContent = text
      const height = tall(probe)
      const line = parseFloat(getComputedStyle(el).lineHeight)
      const extra = height - el.getBoundingClientRect().height
      const fit = Math.max(1, Math.floor((space - extra + 1) / line))
      if (height <= space + 1) return { whole: true, height, lines: fit, end: text.length }
      const node = el.firstChild
      const top = el.getBoundingClientRect().top
      // the first letter that stands below the last line there is room for
      const below = (i) => {
        let k = i
        while (k < text.length - 1 && /\s/.test(text[k])) k++
        range.setStart(node, k)
        range.setEnd(node, k + 1)
        const r = range.getBoundingClientRect()
        return (r.top + r.bottom) / 2 > top + fit * line
      }
      let lo = 1
      let hi = text.length
      while (lo < hi) {
        const mid = (lo + hi) >> 1
        if (below(mid)) hi = mid
        else lo = mid + 1
      }
      if (/[\udc00-\udfff]/.test(text[lo] || '')) lo--
      return { whole: false, height, lines: fit, end: lo }
    },
    column(atom, words, space) {
      const probe = find('column')
      const [name, list] = probe.children
      name.textContent = atom.name || '\u00a0'
      list.replaceChildren(
        ...words.map((w) => {
          const li = document.createElement('li')
          li.textContent = w
          return li
        })
      )
      const top = probe.getBoundingClientRect().top
      return [...list.children].filter((li) => li.getBoundingClientRect().bottom - top <= space + 1).length
    },
  }
}
