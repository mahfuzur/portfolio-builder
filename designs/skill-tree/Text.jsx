// The writing on the plates and in the drawer. The outline for visitors without scripts uses the same pieces.
import { useState } from 'react'
import s from './skill-tree.module.css'

export const LIMIT = 80 // words before a text is folded

const count = (t) => t.split(/\s+/).filter(Boolean).length + Math.floor((t.match(/[\p{sc=Han}\p{sc=Hiragana}\p{sc=Katakana}\p{sc=Thai}]/gu) || []).length / 2)

function clip(text, words) {
  let left = words
  let out = ''
  for (const w of text.split(/(\s+)/)) {
    if (w.trim() && (left -= Math.max(1, count(w))) < 0) break
    out += w
  }
  return out.replace(/[\s,;:]+$/, '')
}

export const Years = ({ children }) => (children ? <span className={s.years} dir="ltr">{children}</span> : null)

// Blocks of { title, text, point }, folded after eighty words.
export function Fold({ blocks, open: whole = false }) {
  const [open, setOpen] = useState(whole)
  const total = blocks.reduce((n, b) => n + count(b.text), 0)
  const folds = total > LIMIT + 12
  let left = open || !folds ? Infinity : LIMIT
  const shown = []
  for (const b of blocks) {
    if (left <= 0) break
    const n = count(b.text)
    shown.push(n > left ? { ...b, text: `${clip(b.text, left)}…` } : b)
    left -= n
  }
  const out = []
  shown.forEach((b, i) => {
    if (b.title) out.push(<h4 key={`h${i}`}>{b.title}</h4>)
    if (!b.point) out.push(<p key={i} dir="auto">{b.text}</p>)
    else if (!shown[i - 1]?.point) {
      const run = shown.slice(i)
      const end = run.findIndex((r) => !r.point)
      out.push(
        <ul key={i} className={s.points}>
          {(end < 0 ? run : run.slice(0, end)).map((r, j) => (
            <li key={j} dir="auto">{r.text}</li>
          ))}
        </ul>
      )
    }
  })
  return (
    <div className={s.prose}>
      {out}
      {folds && !whole && (
        <button type="button" className={s.more} aria-expanded={open} onClick={() => setOpen(!open)}>
          {open ? 'Fold it away' : 'Read the rest'}
        </button>
      )}
    </div>
  )
}

export const aboutBlocks = (tree) => [
  ...tree.about.summary.map((text) => ({ text })),
  ...tree.about.parts.flatMap(([title, list]) => list.map((text, i) => ({ title: i ? '' : title, text }))),
]
export const thingBlocks = (t) => [t.text && { text: t.text }, ...t.points.map((text) => ({ text, point: true }))].filter(Boolean)

const HEADS = { study: 'Learned at', job: 'Used at', project: 'Used for' }

// "Learned at", "Used at", "Used for": each name lights the shape of that job, course or project across the tree.
export function Uses({ tree, uses, onThing, titles }) {
  return ['study', 'job', 'project'].map((kind) => {
    const list = uses.map((u) => ({ ...u, t: tree.things[u.id] })).filter((u) => u.t.kind === kind)
    if (!list.length) return null
    return (
      <div key={kind} className={s.uses} data-kind={kind}>
        <h4>{(kind === 'job' && titles) || HEADS[kind]}</h4>
        <ul>
          {list.map(({ t, quote }) => {
            const inner = (
              <>
                <b dir="auto">{t.name}</b>
                {(t.role || t.when) && (
                  <span className={s.sub}>
                    {t.role && <span dir="auto">{t.role}</span>}
                    <Years>{t.when}</Years>
                  </span>
                )}
              </>
            )
            return (
              <li key={t.id}>
                {onThing ? (
                  <button type="button" onClick={() => onThing(t.id)}>
                    {inner}
                  </button>
                ) : (
                  inner
                )}
                {quote && (
                  <p className={s.quote} dir="auto">
                    {quote}
                  </p>
                )}
              </li>
            )
          })}
        </ul>
      </div>
    )
  })
}

const list = (names) => (names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`)

// The one line under a skill's name: where it stands, and why.
export function standing(tree, node) {
  const limb = tree.limbs.find((l) => l.id === node.limb)
  if (tree.from !== 'skills') return ''
  if (node.parent) {
    const base = limb.nodes.find((n) => n.id === node.parent)
    return `It stands on ${base.name} because ${list(node.shared.slice(0, 2).map((id) => tree.things[id].name))} called for both.`
  }
  if (node.uses.length) return ''
  const area = node.area && node.area !== limb.name ? node.area : ''
  if (area) return `From the area ${area}.`
  const others = limb.nodes.filter((n) => n !== node && n.kind === 'skill').slice(0, 3)
  return others.length ? `On the same limb as ${list(others.map((n) => n.name))}.` : ''
}
