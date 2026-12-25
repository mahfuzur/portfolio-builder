// Types a block of text that is already in the page. The words are all there from the first moment, so
// screen readers get whole paragraphs, nothing moves and links are links; only the paint arrives letter by
// letter, through the CSS Custom Highlight API. A browser without it simply shows the text at once.
import s from './adventure.module.css'

// The highlight is called "told" in the stylesheet. CSS modules may or may not give that name a prefix;
// the class of the same name gets the same prefix, so both forms are registered.
const NAMES = [...new Set(['told', s.told])]
const STOP = /[.!?…:。！？؟]/
const PAUSE = 260 // at the end of a sentence

export const canType = () => typeof Highlight !== 'undefined' && Boolean(CSS.highlights)

// Returns a function that stops the typing.
export function tell(el, { speed, cursor, done }) {
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT)
  const nodes = []
  while (walker.nextNode()) nodes.push(walker.currentNode)
  // the moment each letter is due, in milliseconds
  const due = []
  let t = 0
  nodes.forEach((node, n) => {
    const text = node.data
    const beat = node.parentElement.closest('[data-beat]')
    if (beat && el.contains(beat) && !nodes.slice(0, n).some((m) => beat.contains(m))) t += Number(beat.dataset.beat)
    for (let i = 0; i < text.length; i++) {
      t += 1000 / speed
      due.push({ node, end: i + 1, t })
      if (STOP.test(text[i]) && /\s/.test(text[i + 1] || '')) t += PAUSE
    }
  })
  if (!due.length) {
    done()
    return () => {}
  }

  const range = document.createRange()
  range.setStart(nodes[0], 0)
  range.setEnd(nodes[0], 0)
  const highlight = new Highlight(range)
  for (const name of NAMES) CSS.highlights.set(name, highlight)
  el.dataset.telling = ''

  // the cursor stands after the last letter, on the side the script runs towards
  const letter = document.createRange()
  const point = ({ node, end }) => {
    if (!cursor) return
    letter.setStart(node, end - 1)
    letter.setEnd(node, end)
    const box = letter.getBoundingClientRect()
    if (!box.height) return
    const home = cursor.offsetParent.getBoundingClientRect()
    const left = /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufefc]/.test(node.data[end - 1])
    cursor.style.transform = `translate(${Math.round((left ? box.left - cursor.offsetWidth : box.right) - home.left)}px, ${Math.round(box.top - home.top)}px)`
    cursor.style.height = `${Math.round(box.height)}px`
    cursor.style.opacity = 1
  }

  let clock = 0
  let last = performance.now()
  let i = 0
  let frame = 0
  const stop = () => {
    cancelAnimationFrame(frame)
    for (const name of NAMES) CSS.highlights.delete(name)
    delete el.dataset.telling
    if (cursor) cursor.style.opacity = 0
  }
  const tick = (now) => {
    clock += Math.min(120, Math.max(0, now - last))
    last = now
    const from = i
    while (i < due.length && due[i].t <= clock) i++
    if (i > from) {
      range.setEnd(due[i - 1].node, due[i - 1].end)
      point(due[i - 1])
    }
    if (i < due.length) frame = requestAnimationFrame(tick)
    else {
      stop()
      done()
    }
  }
  frame = requestAnimationFrame(tick)
  return stop
}
