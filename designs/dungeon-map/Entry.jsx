// One entry of the key: what is said about a chamber. Past 120 words it is folded, with a button
// to read on.
import { useEffect, useRef, useState } from 'react'
import { plainUrl } from '../../lib/format'
import s from './map.module.css'

const FOLD = 120
const count = (t) => t.split(/\s+/).filter(Boolean).length

// an entry as a run of short pieces, in reading order
export function piecesOf(c) {
  const e = c.entry
  const out = []
  const say = (type, text, more) => text && out.push({ type, text, ...more })
  const body = (x) => {
    x.paras?.forEach((t) => say('text', t))
    x.points?.forEach((t) => say('point', t))
    say('tags', x.tags?.join(', '))
    if (x.url) out.push({ type: 'link', text: plainUrl(x.url), url: x.url })
  }
  const about = [c.side && c.off ? '' : e.role, c.side ? e.role && c.off && 'Side project' : e.when].filter(Boolean)
  say('role', about.join(' · '))
  body(e)
  e.list?.forEach((x) => {
    say('name', x.name)
    say('role', [x.role, x.when].filter(Boolean).join(' · '))
    say('text', x.line)
    body(x)
  })
  e.after?.forEach((t, i) => say('text', t, { rule: i === 0 && !!e.list?.length }))
  e.links?.forEach((l) => out.push({ type: 'link', head: l.kind, text: l.text, url: l.url }))
  e.next?.forEach((t, i) => say('text', t, { rule: i === 0 && !!e.links.length }))
  return out
}

function Piece({ p, side }) {
  if (p.type === 'link')
    return (
      <p className={s.link}>
        {p.head && <span>{p.head}</span>}
        <a href={p.url} dir="ltr">{p.text}</a>
      </p>
    )
  const kind = { role: s.role, tags: s.tags, point: s.point, text: s.text }[p.type]
  if (p.type === 'name') return <h4 className={s.name} dir={side}>{p.text}</h4>
  return <p className={p.rule ? `${kind} ${s.after}` : kind} dir={side}>{p.text}</p>
}

export default function Entry({ chamber, folds, fresh }) {
  const [all, setAll] = useState(false)
  const box = useRef(null)
  const wasOpen = useRef(false)
  const list = piecesOf(chamber)
  let shown = list
  if (folds && !all) {
    let sum = 0
    shown = []
    for (const p of list) {
      const n = count(p.text)
      if (sum + n > FOLD) {
        // a long paragraph is cut in the middle; anything else waits for the button
        const room = FOLD - sum
        if (p.type === 'text' && room > 20) shown.push({ ...p, text: `${p.text.split(/\s+/).slice(0, room).join(' ')}…` })
        break
      }
      sum += n
      shown.push(p)
    }
    while (shown.length && ['name', 'role'].includes(shown.at(-1).type) && shown.length < list.length) shown.pop()
  }
  const folded = shown.length < list.length || shown.at(-1)?.text !== list.at(-1)?.text

  // written a line at a time, the first time the chamber is entered
  useEffect(() => {
    if (!fresh || wasOpen.current || !box.current) return
    wasOpen.current = true
    const el = box.current
    const lines = Math.max(1, Math.round(el.offsetHeight / 25))
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const a = el.animate([{ clipPath: 'inset(0 0 100% 0)' }, { clipPath: 'inset(0 0 0 0)' }], { duration: Math.min(2600, lines * 130), easing: `steps(${lines}, start)`, delay: 180, fill: 'backwards' })
    return () => a.cancel()
  }, [fresh])

  if (!list.length) return null
  return (
    <div ref={box}>
      {shown.map((p, i) => (
        <Piece key={i} p={p} side="auto" />
      ))}
      {folded && (
        <button type="button" className={s.more} onClick={() => setAll(true)}>
          Read on
        </button>
      )}
    </div>
  )
}
