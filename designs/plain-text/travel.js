// The one movement in this design. A title is lifted off the page word by word, exactly where it is
// printed, and set down where the same title is printed next. Nearly always the words keep their
// formation and move as one block; if the heavier heading does break a line elsewhere than the row did,
// each word still finds its own way.

const graphemes = (text) =>
  typeof Intl !== 'undefined' && Intl.Segmenter ? [...new Intl.Segmenter().segment(text)].map((x) => x.segment) : Array.from(text)

const boxOf = (node, from, to) => {
  const r = document.createRange()
  r.setStart(node, from)
  r.setEnd(node, to)
  return r.getClientRects()
}

// Where each word of a printed title is, and how it is set.
export function measure(line) {
  const words = []
  const walk = document.createTreeWalker(line, NodeFilter.SHOW_TEXT)
  while (walk.nextNode()) {
    const node = walk.currentNode
    const css = getComputedStyle(node.parentElement)
    const look = { fontWeight: css.fontWeight, color: css.color, fontSize: css.fontSize, letterSpacing: css.letterSpacing }
    for (const m of node.data.matchAll(/\S+/g)) {
      const rects = boxOf(node, m.index, m.index + m[0].length)
      if (!rects.length) continue
      let at = m.index
      const letters = graphemes(m[0]).map((text) => {
        const [box] = boxOf(node, at, at + text.length)
        at += text.length
        return { text, box: box || rects[0], look }
      })
      words.push({ text: m[0], box: rects[0], look, letters, broken: rects.length > 1 })
    }
  }
  return words
}

const set = ({ box, look }) => ({ transform: `translate(${box.left}px, ${box.top}px)`, ...look })

// Carries the words from one set of places to the other inside `air`. Returns the running animations,
// or null when the two titles are not the same words.
export function carry(from, to, air, timing) {
  if (!from.length || from.length !== to.length || from.some((x, i) => x.text !== to[i].text)) return null
  const moves = []
  from.forEach((a, i) => {
    const b = to[i]
    // a word broken over two lines at either end travels letter by letter
    const pairs = a.broken || b.broken ? a.letters.map((x, n) => [x, b.letters[n]]) : [[a, b]]
    for (const [x, y] of pairs) {
      const el = document.createElement('span')
      el.textContent = x.text
      el.style.lineHeight = `${x.box.height}px`
      air.append(el)
      moves.push(el.animate([set(x), set(y)], timing))
    }
  })
  return moves
}
