// The catalogue: every design as a card, with search and filters kept in the address so a view can be shared.
import { useRouter } from 'next/router'
import { useEffect, useMemo, useRef, useState } from 'react'
import { agentPrompt } from '../../lib/agent-prompt.mjs'
import Card from './Card'
import Copy from './Copy'
import { Dots, Search, Tiles } from './Icons'
import { DENSITY } from './Shell'
import s from './gallery.module.css'

const COSTS = ['light', 'medium', 'heavy']
const START = { family: 'all', demo: false, cost: 'any', q: '' }

export default function Gallery({ cards, families, built }) {
  const router = useRouter()
  const [f, setF] = useState(START)
  const [compact, setCompact] = useState(false)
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

  // the card size chosen on an earlier visit is already on the page; show it in the switch
  useEffect(() => setCompact(document.documentElement.dataset.density === 'compact'), [])
  const size = (small) => {
    if (small) document.documentElement.dataset.density = 'compact'
    else delete document.documentElement.dataset.density
    try {
      if (small) localStorage.setItem(DENSITY, 'compact')
      else localStorage.removeItem(DENSITY)
    } catch {
      // storage can be switched off; the choice then lasts for this visit only
    }
    setCompact(small)
  }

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
  const ready = Object.keys(built).length
  const allBuilt = ready === cards.length
  const heading = !filtered ? 'All designs' : `${shown.length} of ${cards.length} designs`

  return (
    <main className={s.main}>
      <section className={s.hero}>
        <h1>Portfolio designs for every kind of résumé.</h1>
        <p>
          {allBuilt ? `${cards.length} open-source designs, each with a live demo.` : `${cards.length} open-source designs, ${ready} of them with a live demo so far.`} Pick one, add your résumé and host it for free.
        </p>
      </section>

      <section className={s.ask} aria-labelledby="ask">
        <div>
          <h2 id="ask">Have an AI agent? Give it your CV.</h2>
          <p>
            For Claude Code, Codex, Cursor or another agent with a terminal. It shows you your own details in finished designs and builds the one you pick. Each design’s page has a prompt for that design, and one for AI chat apps.
          </p>
        </div>
        <Copy text={agentPrompt()} label="Prompt for a coding agent" button="Copy the agent prompt" rows={4} quiet />
      </section>

      <div className={s.browse} id="designs">
        <aside className={s.side} aria-label="Filter the designs">
          <label className={s.search}>
            <span className={s.sr}>Search designs</span>
            <Search />
            <input type="search" value={f.q} onChange={(e) => set({ q: e.target.value })} placeholder="Search designs" autoComplete="off" />
          </label>

          <div className={s.families} role="group" aria-label="Family">
            <p className={s.sideLabel} aria-hidden="true">
              Family
            </p>
            <button type="button" aria-pressed={f.family === 'all'} onClick={() => set({ family: 'all' })}>
              All designs
            </button>
            {families.map((x) => (
              <button key={x.key} type="button" aria-pressed={f.family === x.key} onClick={() => set({ family: x.key })}>
                {x.name} <span>{counts[x.key]}</span>
              </button>
            ))}
          </div>

          <div className={s.more}>
            <label className={s.pick} title="How hard the design works a visitor's device">
              <span className={s.sideLabel} aria-hidden="true">
                Device load
              </span>
              <span className={s.sr}>Device load</span>
              <select value={f.cost} onChange={(e) => set({ cost: e.target.value })}>
                <option value="any">Any device load</option>
                {COSTS.map((c) => (
                  <option key={c} value={c}>
                    {c[0].toUpperCase() + c.slice(1)}
                  </option>
                ))}
              </select>
            </label>
            {!allBuilt && (
              <label className={s.check}>
                <input type="checkbox" checked={f.demo} onChange={(e) => set({ demo: e.target.checked })} />
                <span>Live demo only</span>
              </label>
            )}
          </div>
        </aside>

        <section className={s.results} aria-label="Designs">
          <div className={s.resultsBar}>
            <h2 aria-live="polite">{heading}</h2>
            {filtered && (
              <button type="button" className={s.clear} onClick={() => set(START)}>
                Clear filters
              </button>
            )}
            <div className={`${s.toggle} ${s.density}`} role="group" aria-label="Card size">
              <button type="button" aria-pressed={!compact} aria-label="Larger cards" title="Larger cards" onClick={() => size(false)}>
                <Tiles />
              </button>
              <button type="button" aria-pressed={compact} aria-label="Smaller cards" title="Smaller cards" onClick={() => size(true)}>
                <Dots />
              </button>
            </div>
          </div>

          {shown.length > 0 ? (
            <ul className={s.grid}>
              {shown.map((c) => (
                <Card key={c.slug} card={c} preview={built[c.slug]?.preview} built={Boolean(built[c.slug])} />
              ))}
            </ul>
          ) : (
            <p className={s.none}>No design matches these filters.</p>
          )}
        </section>
      </div>

      <section className={s.how} id="how">
        <h2>How it works</h2>
        <p className={s.howLead}>Every design is a small, self-contained page. You bring the words and the design does the rest.</p>
        <ol className={s.howSteps}>
          <li>
            <h3>Pick a design</h3>
            <p>Browse the catalogue and try a live demo at desktop, tablet and phone size.</p>
          </li>
          <li>
            <h3>Add your résumé</h3>
            <p>
              Put your details in <code>content/resume.json</code>. It follows the JSON Resume format, with a few optional extras.
            </p>
          </li>
          <li>
            <h3>Build and host</h3>
            <p>
              One command writes your site to the <code>out</code> folder, ready for any static host, free ones included.
            </p>
          </li>
        </ol>
      </section>
    </main>
  )
}
