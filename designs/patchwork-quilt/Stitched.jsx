// The name in chain stitch and the sentence in running stitch.
// Both stay real text: the letters are the pencilled pattern on the cloth, and the thread is laid over them.
import { useEffect, useRef } from 'react'
import { steps, strokes } from './skeleton'
import { needleAt } from './Needle'
import s from './quilt.module.css'

const f = (n) => Math.round(n * 10) / 10

// pieces that may stand on a line of their own: words, parts after a hyphen, and slices of endless words
export function pieces(text) {
  const out = []
  for (const word of text.split(/\s+/).filter(Boolean)) {
    const parts = word.split(/(?<=[-–/])/u).flatMap((p) => {
      const chars = [...p]
      if (chars.length <= 18) return [p]
      const cut = []
      for (let i = 0; i < chars.length; i += 14) cut.push(chars.slice(i, i + 14).join(''))
      return cut
    })
    parts.forEach((p, i) => out.push({ text: p, space: i === parts.length - 1 }))
  }
  return out
}

const Words = ({ list }) =>
  list.map((w, i) => (
    <span key={i}>
      <span className={s.word} data-word>
        {w.text}
        <i />
      </span>
      {w.space && i < list.length - 1 && ' '}
    </span>
  ))

// one loop of the chain, drawn along the x axis
const link = (long, wide) => {
  const l = f(long * 1.32)
  const w = f(wide)
  return `M0 0C${f(l * 0.12)} ${-w} ${f(l * 0.95)} ${-w} ${l} 0C${f(l * 0.95)} ${w} ${f(l * 0.12)} ${w} 0 0Z`
}

function chain(points, size) {
  return steps(points, Math.max(5.4, size * 0.108), points.tied).map(([x, y, a, wide, step]) => {
    const w = Math.max(1.5, Math.min(wide * 0.56, size * 0.068))
    if (a === null) return { x, y, svg: `<g transform="translate(${f(x)} ${f(y)})"><circle r="${f(w * 1.25)}"/><path d="M${f(-w * 0.6)} ${f(w * 0.3)}A${f(w * 0.7)} ${f(w * 0.7)} 0 1 1 ${f(w * 0.6)} ${f(w * 0.3)}"/></g>` }
    return { x, y, svg: `<path transform="translate(${f(x)} ${f(y)}) rotate(${f((a * 180) / Math.PI)})" d="${link(step, w)}"/>` }
  })
}

function running(points, size) {
  const d = points.filter((_, i) => i % 3 === 0 || i === points.length - 1).map((p, i) => `${i ? 'L' : 'M'}${f(p[0])} ${f(p[1])}`).join('')
  return points.length < 3 ? `M${f(points[0][0] - 0.6)} ${f(points[0][1])}h1.2` : d
}

export default function Stitched({ name, line, dir, sew }) {
  const box = useRef(null)
  const h1 = useRef(null)
  const para = useRef(null)
  const red = useRef(null)
  const dark = useRef(null)
  const needle = useRef(null)
  const played = useRef(false)
  const rtl = dir === 'rtl'
  const list = pieces(name)
  const longest = Math.max(3, ...list.map((w) => [...w.text].length))

  useEffect(() => {
    let frame = 0
    let gone = false
    let width = 0
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches

    // the text of each piece, followed by the thread
    const trace = (el) => {
      const css = getComputedStyle(el)
      const size = parseFloat(css.fontSize)
      const font = `${css.fontWeight} ${size}px ${css.fontFamily}`
      const from = box.current.getBoundingClientRect()
      return [...el.querySelectorAll('[data-word]')].map((w) => {
        const r = w.getBoundingClientRect()
        const base = w.querySelector('i').getBoundingClientRect().bottom - from.top
        const x = r.left - from.left
        return { size, list: strokes(w.firstChild.data, font, size, rtl).map((p) => Object.assign(p.map(([a, b, c]) => [a + x, b + base, c]), { tied: p.tied })) }
      })
    }

    const draw = () => {
      cancelAnimationFrame(frame)
      const el = h1.current
      // the largest size at which every piece fits its line and the name leaves room for the sentence
      el.style.fontSize = ''
      const most = box.current.clientHeight * (line ? 0.66 : 0.94)
      for (let i = 0; i < 24 && (el.scrollWidth > el.clientWidth + 1 || el.offsetHeight > most); i++) el.style.fontSize = `${parseFloat(getComputedStyle(el).fontSize) * 0.94}px`
      if (para.current) {
        para.current.style.fontSize = ''
        for (let i = 0; i < 6 && box.current.scrollHeight > box.current.clientHeight + 1; i++) para.current.style.fontSize = `${parseFloat(getComputedStyle(para.current).fontSize) * 0.95}px`
      }
      red.current.style.strokeWidth = Math.max(0.8, parseFloat(getComputedStyle(el).fontSize) * 0.02) // thread as thick as the letters are large
      const links = trace(el).flatMap((w) => w.list.flatMap((p) => chain(p, w.size)))
      if (!links.length) throw new Error('nothing to sew')
      red.current.innerHTML = links.map((l) => l.svg).join('')
      if (para.current)
        dark.current.setAttribute('d', trace(para.current).flatMap((w) => w.list.map((p) => running(p, w.size))).join(''))
      box.current.dataset.sewn = 'yes'

      if (still || !sew || played.current) {
        needle.current.style.display = 'none'
        played.current = true
        return
      }
      const nodes = [...red.current.children]
      nodes.forEach((n) => (n.style.visibility = 'hidden'))
      const total = Math.min(2600, 900 + links.length * 8)
      let shown = 0
      let t0
      needle.current.style.display = ''
      const tick = (t) => {
        t0 ??= t
        const at = Math.min(1, (t - t0) / total)
        const to = Math.round(at * links.length)
        for (; shown < to; shown++) nodes[shown].style.visibility = ''
        const l = links[Math.min(links.length - 1, shown)]
        needle.current.setAttribute('transform', `translate(${f(l.x)} ${f(l.y)}) rotate(${rtl ? 205 : -25})`)
        if (at < 1) frame = requestAnimationFrame(tick)
        else {
          played.current = true
          needle.current.style.display = 'none'
        }
      }
      frame = requestAnimationFrame(tick)
    }

    const safe = () => {
      if (gone || !box.current) return
      width = box.current.clientWidth
      try {
        draw()
      } catch {
        box.current.dataset.sewn = 'plain' // the letters themselves take the thread's colour
      }
    }
    const css = getComputedStyle(h1.current)
    const load = [document.fonts.load(`40px ${css.fontFamily}`, name)]
    if (para.current) load.push(document.fonts.load(`20px ${getComputedStyle(para.current).fontFamily}`, line))
    Promise.race([Promise.allSettled(load), new Promise((r) => setTimeout(r, 2500))]).then(safe)
    let wait
    const watch = new ResizeObserver(() => {
      if (!width || Math.abs(box.current.clientWidth - width) < 2) return
      clearTimeout(wait)
      wait = setTimeout(() => {
        played.current = true
        safe()
      }, 120)
    })
    watch.observe(box.current)
    return () => {
      gone = true
      clearTimeout(wait)
      cancelAnimationFrame(frame)
      watch.disconnect()
    }
  }, [name, line, rtl, sew])

  return (
    <div ref={box} className={s.stitched}>
      <h1 ref={h1} className={s.name} style={{ '--longest': longest }}>
        <Words list={list} />
      </h1>
      {line && (
        <p ref={para} className={s.line}>
          <Words list={pieces(line)} />
        </p>
      )}
      <svg aria-hidden="true">
        <g ref={red} className={s.chain} />
        <path ref={dark} className={s.running} />
        <g ref={needle} style={{ display: 'none' }}>
          {needleAt()}
        </g>
      </svg>
    </div>
  )
}
