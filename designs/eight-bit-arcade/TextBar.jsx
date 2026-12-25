// The text bar under the room. A line appears a tile at a time; one too long for the bar is dealt out in pages.
import { useEffect, useImperativeHandle, useLayoutEffect, useRef, useState } from 'react'
import { FRAME } from './engine'
import s from './game.module.css'

const JOINED = /[\u0590-\u08ff\u0900-\u0dff\u0e00-\u0eff]/ // scripts whose letters join or stack: shown word by word
const tiles = (t) => (JOINED.test(t) ? t.match(/\S+\s*|\s+/g) || [] : Array.from(t))

// Cuts the line into pieces that each fit the box, at words where it can.
function paginate(box, tag, text) {
  const probe = box.cloneNode(false)
  probe.style.visibility = 'hidden'
  box.parentNode.appendChild(probe)
  const label = document.createElement('b')
  label.textContent = tag ? `${tag} ` : ''
  const body = document.createElement('span')
  probe.append(label, body)
  const fits = (t) => {
    body.textContent = t
    return probe.scrollHeight <= probe.clientHeight + 1
  }
  const pages = []
  let rest = text
  while (rest && pages.length < 60) {
    if (fits(rest)) {
      pages.push(rest)
      break
    }
    let words = rest.match(/\S+\s*/g) || [rest]
    if (words.length < 3) words = Array.from(rest)
    let lo = 1
    let hi = words.length
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1
      if (fits(words.slice(0, mid).join('').trimEnd())) lo = mid
      else hi = mid - 1
    }
    pages.push(words.slice(0, lo).join('').trimEnd())
    rest = words.slice(lo).join('')
    label.textContent = ''
  }
  probe.remove()
  return pages.length ? pages : ['']
}

export default function TextBar({ line, size, still, more, handle }) {
  const box = useRef(null)
  const [state, setState] = useState({ pages: [''], page: 0, shown: 0 })
  const pageTiles = tiles(state.pages[state.page] || '')
  const done = state.shown >= pageTiles.length
  const last = state.page >= state.pages.length - 1

  useLayoutEffect(() => {
    setState({ pages: paginate(box.current, line.tag, line.text), page: 0, shown: still ? Infinity : 0 })
  }, [line, size, still])

  useEffect(() => {
    if (done) return
    const id = setInterval(() => setState((p) => ({ ...p, shown: p.shown + (JOINED.test(line.text) ? 1 : 3) })), FRAME)
    return () => clearInterval(id)
  }, [done, line, state.page])

  // true when the press was used up here: to finish the page, or to turn it
  useImperativeHandle(handle, () => () => {
    if (!done) setState((p) => ({ ...p, shown: Infinity }))
    else if (!last) setState((p) => ({ ...p, page: p.page + 1, shown: still ? Infinity : 0 }))
    else return false
    return true
  })

  const n = Math.min(state.shown, pageTiles.length)
  return (
    <div className={s.bar} dir="auto" aria-hidden="true">
      <p className={s.words} ref={box}>
        {line.tag && state.page === 0 && <b>{line.tag} </b>}
        <span>{pageTiles.slice(0, n).join('')}</span>
        <span className={s.unsaid}>{pageTiles.slice(n).join('')}</span>
      </p>
      {done && (!last || more) && <span className={s.turn}>{last ? more : '▼'}</span>}
    </div>
  )
}
