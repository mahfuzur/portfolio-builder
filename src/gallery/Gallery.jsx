// The catalogue: every design as a card, with search and filters kept in the address so a view can be shared.
import Link from 'next/link'
import { useRouter } from 'next/router'
import { useEffect, useMemo, useRef, useState } from 'react'
import Chip from './Chip'
import s from './gallery.module.css'

const COSTS = ['light', 'medium', 'heavy']
const START = { family: 'all', demo: false, cost: 'any', q: '' }

export default function Gallery({ cards, families, built }) {
  const router = useRouter()
  const [f, setF] = useState(START)
  const read = useRef(false)
  const timer = useRef(null)

  // take the filters from the address once it is known
  useEffect(() => {
    if (!router.isReady || read.current) return
    read.current = true
    const { family, demo, cost, q } = router.query
    setF({
      family: families.some((x) => x.key === family) ? family : 'all',
      demo: demo === '1',
      cost: COSTS.includes(cost) ? cost : 'any',
      q: typeof q === 'string' ? q : '',
    })
  }, [router.isReady, router.query, families])

  const write = (next) => {
    const query = {}
    if (next.family !== 'all') query.family = next.family
    if (next.demo) query.demo = '1'
    if (next.cost !== 'any') query.cost = next.cost
    if (next.q.trim()) query.q = next.q.trim()
    router.replace({ pathname: '/', query }, undefined, { shallow: true, scroll: false })
  }
  const set = (patch) => {
    const next = { ...f, ...patch }
    setF(next)
    clearTimeout(timer.current)
    // typing changes the address only once it pauses
    if ('q' in patch) timer.current = setTimeout(() => write(next), 400)
    else write(next)
  }
  useEffect(() => () => clearTimeout(timer.current), [])

  const counts = useMemo(() => {
    const n = {}
    for (const c of cards) n[c.family] = (n[c.family] || 0) + 1
    return n
  }, [cards])
  const familyName = useMemo(() => Object.fromEntries(families.map((x) => [x.key, x.name])), [families])

  const shown = useMemo(() => {
    const words = f.q.toLowerCase().split(/\s+/).filter(Boolean)
    return cards.filter((c) => {
      if (f.family !== 'all' && c.family !== f.family) return false
      if (f.demo && !built[c.slug]) return false
      if (f.cost !== 'any' && c.cost !== f.cost) return false
      if (!words.length) return true
      const hay = `${c.number} ${c.name} ${c.line} ${familyName[c.family]}`.toLowerCase()
      return words.every((w) => hay.includes(w))
    })
  }, [cards, f, built, familyName])

  const filtered = f.family !== 'all' || f.demo || f.cost !== 'any' || f.q.trim() !== ''

  return (
    <main className={s.main}>
      <section className={s.hero}>
        <h1>
          {cards.length} portfolio designs. Pick one, fill it with your résumé, host it for free.
        </h1>
        <p>
          {Object.keys(built).length} {Object.keys(built).length === 1 ? 'is' : 'are'} built so far and can be tried live. The rest are written briefs, being built one at a time.
        </p>
      </section>

      <section className={s.filters} aria-label="Filter the designs">
        <div className={s.filterRow}>
          <label className={s.search}>
            <span className={s.sr}>Search designs</span>
            <input type="search" value={f.q} onChange={(e) => set({ q: e.target.value })} placeholder="Search designs" autoComplete="off" />
          </label>
          <label className={s.check}>
            <input type="checkbox" checked={f.demo} onChange={(e) => set({ demo: e.target.checked })} />
            <span>Live demo only</span>
          </label>
          <div className={s.seg} role="group" aria-label="How hard the design works a visitor's device">
            <span className={s.segLabel}>Device load</span>
            {['any', ...COSTS].map((c) => (
              <button key={c} type="button" aria-pressed={f.cost === c} onClick={() => set({ cost: c })}>
                {c}
              </button>
            ))}
          </div>
        </div>
        <div className={s.families} role="group" aria-label="Family">
          <button type="button" aria-pressed={f.family === 'all'} onClick={() => set({ family: 'all' })}>
            All <span>{cards.length}</span>
          </button>
          {families.map((x) => (
            <button key={x.key} type="button" aria-pressed={f.family === x.key} onClick={() => set({ family: x.key })}>
              {x.name} <span>{counts[x.key]}</span>
            </button>
          ))}
        </div>
        <p className={s.count} aria-live="polite">
          {shown.length === cards.length ? `All ${cards.length} designs` : `${shown.length} of ${cards.length} designs`}
          {filtered && (
            <button type="button" className={s.clear} onClick={() => set(START)}>
              Clear filters
            </button>
          )}
        </p>
      </section>

      {shown.length > 0 ? (
        <ul className={s.grid}>
          {shown.map((c) => {
            const design = built[c.slug]
            return (
              <li key={c.slug}>
                <Link href={`/designs/${c.slug}`} prefetch={false} className={s.card}>
                  <div className={s.tile}>
                    {design?.preview ? (
                      <img src={design.preview.src} width={design.preview.width} height={design.preview.height} alt="" loading="lazy" />
                    ) : (
                      <Chip colors={c.colors} number={c.number} />
                    )}
                    {design && <span className={s.badge}>Live demo</span>}
                  </div>
                  <p className={s.meta}>
                    <span>{c.number}</span>
                    <span>{familyName[c.family]}</span>
                  </p>
                  <h2 className={s.name}>{c.name}</h2>
                  <p className={s.line}>{c.line}</p>
                </Link>
              </li>
            )
          })}
        </ul>
      ) : (
        <p className={s.none}>No design matches these filters.</p>
      )}
    </main>
  )
}
