import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Bitter, Gochi_Hand, Neucha, Patrick_Hand } from 'next/font/google'
import { plainUrl } from '../../lib/format'
import { model } from './model'
import { contrast, pencils } from './pencil'
import { Plant, Seeds } from './plants'
import { Can, Gate } from './things'
import { Watering } from './watering'
import s from './garden.module.css'

const gochi = Gochi_Hand({ subsets: ['latin'], weight: '400', variable: '--gb-gochi', adjustFontFallback: false })
const bitter = Bitter({ subsets: ['latin'], weight: ['400', '700'], variable: '--gb-bitter' })
// Gochi Hand has Latin letters only. Two hands like it write the rest, fetched when a page needs them.
const patrick = Patrick_Hand({ subsets: ['latin-ext'], weight: '400', variable: '--gb-patrick', preload: false, adjustFontFallback: false })
const neucha = Neucha({ subsets: ['cyrillic'], weight: '400', variable: '--gb-neucha', preload: false, adjustFontFallback: false })
const FONTS = [gochi, bitter, patrick, neucha].map((x) => x.variable).join(' ')

const COLORS = { paper: '#e9dfc9', soil: '#5b4636', leaf: '#5f9a4a', deep: '#2f5d3a', tomato: '#d9503f', marigold: '#f0b23e' }
const SEASONS = ['early spring', 'spring', 'early summer', 'summer', 'harvest']
const SALAD = 44 // plants sown in a row whose length the résumé does not give

// "2026-12" as 2026.92. The page keeps the date it was built on until it is running, so both agree.
const today = () => {
  const d = new Date()
  return d.getFullYear() + d.getMonth() / 12
}
const firstNow = () => (typeof document !== 'undefined' && Number(document.querySelector('[data-garden-now]')?.dataset.gardenNow)) || today()

function palette(colors) {
  const c = { ...COLORS }
  for (const k of Object.keys(COLORS)) if (/^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(colors?.[k] || '')) c[k] = colors[k]
  // words are written in these pairs: a pair that cannot be read goes back to the brief's own
  if (contrast(c.deep, c.paper) < 4.5) Object.assign(c, { deep: COLORS.deep, paper: COLORS.paper })
  if (contrast(c.soil, c.paper) < 4.5) Object.assign(c, { soil: COLORS.soil, paper: COLORS.paper, deep: COLORS.deep })
  return c
}

// an address may turn over after an @ or a slash before it is cut anywhere else
const soft = (text) =>
  (text.match(/[^@/]*[@/]|[^@/]+$/g) || []).map((part, i) => (
    <Fragment key={i}>
      {i > 0 && <wbr />}
      {part}
    </Fragment>
  ))

const Out = ({ href, children }) => (
  <a className={s.link} href={href}>
    {children}
  </a>
)

export default function GardenBeds({ resume, settings }) {
  const [now, setNow] = useState(firstNow)
  const m = useMemo(() => model(resume, settings, now), [resume, settings, now])
  const vars = useMemo(() => pencils(palette(settings?.colors)), [settings])
  const harvest = settings?.season === 'harvest'

  const root = useRef(null)
  const can = useRef(null)
  const water = useRef(null)
  const engine = useRef(null)
  const still = useRef(false)
  const nudged = useRef(0)
  const [calm, setCalm] = useState(false)
  const [open, setOpen] = useState(() => new Set())
  const [seasons, setSeasons] = useState({})
  const [canState, setCanState] = useState('')
  const [held, setHeld] = useState(false)
  const [nudge, setNudge] = useState(false)

  const beds = [...m.work, ...m.projects, m.more, ...m.herbs, m.house].filter(Boolean)
  const crops = [...new Set([...beds.flatMap((b) => b.rows.map((r) => (r.count === 0 ? 'salad' : r.crop))), 'marigold'])]
  const done = calm || (beds.length > 0 && beds.every((b) => seasons[b.id] === 4))

  useEffect(() => {
    setNow(today())
    const before = document.body.style.background
    document.body.style.background = getComputedStyle(root.current).getPropertyValue('--paper')
    return () => {
      document.body.style.background = before
    }
  }, [vars])

  useEffect(() => {
    const e = new Watering(root.current, can.current, water.current, {
      still: () => still.current,
      open: (id, yes) =>
        setOpen((was) => {
          const next = new Set(was)
          if (yes) next.add(id)
          else next.delete(id)
          return next
        }),
      season: (id, n) => setSeasons((was) => ({ ...was, [id]: n })),
      can: setCanState,
      held: setHeld,
      nudge: () => {
        setNudge(true)
        clearTimeout(nudged.current)
        nudged.current = setTimeout(() => setNudge(false), 900)
      },
    })
    engine.current = e
    if (harvest) root.current.querySelectorAll('[data-row]').forEach((row) => e.set(row, 1))
    // with reduced motion the garden is simply grown
    const quiet = window.matchMedia('(prefers-reduced-motion: reduce)')
    const read = () => {
      still.current = quiet.matches
      setCalm(quiet.matches)
    }
    read()
    quiet.addEventListener('change', read)
    return () => {
      quiet.removeEventListener('change', read)
      clearTimeout(nudged.current)
      e.destroy()
    }
  }, [harvest])

  const growRow = useCallback((e) => {
    if (engine.current && !engine.current.wasWatering()) engine.current.growRow(e.currentTarget.closest('[data-row]'))
  }, [])
  const growBed = useCallback((e) => {
    if (engine.current && !engine.current.wasWatering()) engine.current.growBed(e.currentTarget.closest('[data-bed]'))
  }, [])

  const isOpen = (id) => calm || harvest || open.has(id)

  // ---------------------------------------------------------------- pieces
  const Head = (b, note) => {
    const season = calm ? 4 : seasons[b.id] || 0
    const label = `${b.name}${b.part ? `, ${b.part}` : ''}`
    return (
      <div className={s.head}>
        <h2 id={`gb-h-${b.id}`}>
          {b.name}
          {b.part && <small> {b.part}</small>}
        </h2>
        {note}
        <button type="button" data-grow="" className={s.grow} onClick={growBed} aria-disabled={season === 4} aria-label={season === 4 ? `${label}: fully grown` : `Grow ${label}`}>
          <span className={s.season}>{SEASONS[season]}</span>
          <span className={s.growWord}>{season === 4 ? 'grown' : 'grow'}</span>
        </button>
      </div>
    )
  }

  // how much a row has to say, in characters
  const size = (r) => [r.title, ...r.lines, ...r.points, ...(r.tags || []), r.url].join('').length

  const Mark = (r) => (
    <h3 className={s.mark}>
      <button type="button" onClick={growRow} aria-expanded={size(r) > 0 ? isOpen(r.id) : undefined} aria-controls={size(r) > 0 ? `gb-t-${r.id}` : undefined} dir="auto">
        <span className={s.markText}>{r.mark}</span>
        {r.sub && (
          <span className={s.markSub}>
            <bdi dir="ltr">{r.sub}</bdi>
          </span>
        )}
      </button>
    </h3>
  )

  const Slip = (r) => {
    if (!size(r)) return null
    return (
      <div className={s.fold}>
        <div className={s.slip} id={`gb-t-${r.id}`} data-slip="">
          {r.title && (
            <p className={s.title} dir="auto">
              {r.title}
            </p>
          )}
          {r.lines.map((t, i) => (
            <p key={i} dir="auto">
              {t}
            </p>
          ))}
          {r.points.length > 0 && (
            <ul className={s.points}>
              {r.points.map((t, i) => (
                <li key={i} dir="auto">
                  {t}
                </li>
              ))}
            </ul>
          )}
          {(r.tags?.length > 0 || r.url) && (
            <p className={s.foot}>
              {r.tags?.length > 0 && <span dir="auto">{r.tags.join(', ')}</span>}
              {r.url && <Out href={r.url}>{soft(plainUrl(r.url))}</Out>}
            </p>
          )}
        </div>
      </div>
    )
  }

  const Row = (b) => (r, k) => {
    const undated = r.count === 0
    const count = undated ? SALAD : r.count
    return (
      <div key={r.id} className={s.row} data-row={r.id} data-open={isOpen(r.id)} data-short={(b.kind === 'projects' ? size(r) < 130 : size(r) < 110 && r.count < 5) || undefined} data-undated={undated || undefined} style={b.kind === 'more' ? { '--say': Math.min(180, Math.max(65, size(r))) } : undefined}>
        {Mark(r)}
        <div className={s.drill} data-drill={undated ? '' : undefined}>
          {Array.from({ length: count }, (_, i) => (
            <Plant key={i} crop={undated ? 'salad' : r.crop} n={k * 9 + i + 1} fruit={r.fruit} s={s} />
          ))}
        </div>
        {Slip(r)}
      </div>
    )
  }

  // five rows or more, each with a word or two and hardly a plant: narrower screens pack them closer
  const sparse = (b) => b.rows.length > 4 && b.rows.every((r) => r.count > 0 && r.count < 4 && size(r) < 60)

  const Bed = (b, cls, note) => (
    <section key={b.id} data-sparse={sparse(b) || undefined} style={{ '--half': Math.ceil(b.rows.length / 2) }} className={`${s.bed} ${cls}`} data-bed={b.id} data-done={calm || seasons[b.id] === 4 || undefined} data-rows={b.rows.length} data-glass={b.kind === 'education' || undefined} aria-labelledby={`gb-h-${b.id}`}>
      <div className={s.wet} aria-hidden="true" />
      {Head(b, note)}
      <div className={s.rows}>{b.rows.map(Row(b))}</div>
    </section>
  )

  const Herbs = (b) => (
    <section key={b.id} className={`${s.bed} ${s.herbs}`} data-bed={b.id} data-done={calm || seasons[b.id] === 4 || undefined} aria-labelledby={`gb-h-${b.id}`}>
      <div className={s.wet} aria-hidden="true" />
      {Head(b)}
      <div className={s.rows}>
        {b.rows.map((g, k) => (
          <div key={g.id} className={s.group} data-row={g.id} data-open={isOpen(g.id)}>
            {g.name && (
              <h3>
                <button type="button" onClick={growRow} dir="auto">
                  {g.name}
                </button>
              </h3>
            )}
            <ul>
              {g.clumps.map((c, i) => (
                <li key={i} onClick={growRow}>
                  <Plant crop={g.crop} n={k * 9 + i + 1} s={s} />
                  <span className={s.tag} dir="auto">
                    {c}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </section>
  )

  const shed = (
    <section className={s.shed} aria-labelledby={m.links.length ? 'gb-h-shed' : undefined} aria-hidden={m.links.length ? undefined : true}>
      <div className={s.roof} aria-hidden="true" />
      <div className={s.door}>
        {m.links.length > 0 && (
          <>
            <h2 id="gb-h-shed">Contact</h2>
            <ul>
              {m.links.map((l, i) => (
                <li key={i}>
                  <a href={l.href}>
                    <span dir="auto">{l.label}</span>
                    <b dir="auto">{soft(l.text)}</b>
                  </a>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </section>
  )

  const right = m.herbs.length > 0 || Boolean(m.house)
  const middle = m.projects.length > 0 || Boolean(m.more)
  // nothing to chalk on its door and nothing beside it: the shed is only a part of the drawing
  // a handful of rows makes a small plot on the sheet, not a big one that is mostly soil
  const small = beds.reduce((sum, b) => sum + b.rows.length, 0) < 4
  const idle = !right && !m.more && !m.links.length && !m.note.length
  const two = m.links.length > 0 && m.house?.rows.length < 3 // small enough to stand side by side on a phone
  const len = [...m.name].length
  const long = len > 24
  const word = Math.max(1, ...(m.name.match(/[^\s-]+-?/g) || []).map((w) => [...w].length))
  const sub = [m.label, m.where].filter(Boolean)
  const g = `.${s.garden}`

  return (
    <div ref={root} className={`${s.garden} ${FONTS}`} dir={m.rtl ? 'rtl' : 'ltr'} style={vars} data-garden-now={now} data-can={canState || undefined} data-held={held || undefined} data-calm={calm || harvest || undefined}>
      <Seeds crops={crops} />
      {/* without scripts nothing can be watered, so the plan is drawn at harvest with every row open */}
      <noscript>
        <style>{`${g} .${s.plant}{--p:1!important}${g} .${s.slip}{clip-path:none!important;opacity:1!important;pointer-events:auto!important;-webkit-user-select:text!important;user-select:text!important}${g} .${s.fold}{grid-template-rows:1fr!important}${g} .${s.grow},${g} .${s.hint}{display:none!important}`}</style>
      </noscript>

      <main
        className={s.plot}
        data-right={right || undefined}
        data-work={m.work.length || undefined}
        data-middle={middle || undefined}
        data-two={two || undefined}
        data-long={long || undefined}
        data-idle={idle || undefined}
        data-small={small || undefined}
        data-aside={(!m.work.length && !m.projects.length && right) || undefined}
        data-dense={m.dense || undefined}
        data-clumps={m.clumps > 34 ? 'many' : m.clumps > 18 ? 'some' : undefined}
        data-lone={(m.work.length === 1 && m.work[0].rows.length === 1 && !middle && !right) || undefined}
      >
        <Gate className={s.gateway} />
        <div className={s.left}>
          <header className={s.gate}>
            <div className={s.signs}>
              <div className={s.pots} aria-hidden="true">
                <span>
                  <Plant crop="marigold" n={2} s={s} />
                </span>
                <span>
                  <Plant crop="marigold" n={5} s={s} />
                </span>
              </div>
              <div className={s.sign}>
                <h1 dir="auto" style={{ '--long': Math.max(0.55, Math.min(1, 42 / len)), '--word': Math.max(0.4, Math.min(1, 10.5 / word)) }}>
                  {m.name}
                </h1>
                {sub.length > 0 && (
                  <p className={s.role}>
                    {sub.map((t, i) => (
                      <span key={i} dir="auto">
                        {t}
                      </span>
                    ))}
                  </p>
                )}
                {m.line && (
                  <p className={s.line} dir="auto">
                    {m.line}
                  </p>
                )}
              </div>
              {beds.length > 0 && !calm && !harvest && (
                <div className={s.hint} data-nudge={nudge || undefined}>
                  <span className={s.rest} aria-hidden="true">
                    <Can className={s.canArt} />
                  </span>
                  <p>
                    {done ? (
                      <bdi>Everything is up.</bdi>
                    ) : (
                      <>
                        <bdi className={s.byMouse}>Hold the can over a bed.</bdi>
                        <bdi className={s.byTouch}>Hold a finger on a bed.</bdi>
                      </>
                    )}
                  </p>
                  <button type="button" className={s.all} onClick={() => (done ? engine.current?.clear() : engine.current?.growAll())}>
                    {done ? 'Back to spring' : 'Grow it all'}
                  </button>
                </div>
              )}
            </div>
            {m.note.length > 0 && (
              <section className={s.note} aria-labelledby="gb-h-about">
                <h2 id="gb-h-about">About</h2>
                {m.note.map((t, i) => (
                  <p key={i} dir="auto">
                    {t}
                  </p>
                ))}
              </section>
            )}
          </header>

          {(m.work.length > 0 || m.projects.length > 0) && (
            <div className={s.middle}>
              {m.work.length > 0 && (
                <div className={s.colA}>{m.work.map((b, i) => Bed(b, s.veg, m.dated && i === 0 && <span className={s.key}>one plant a year</span>))}</div>
              )}
              {m.projects.length > 0 && <div className={s.colB}>{m.projects.map((b) => Bed(b, s.fruits))}</div>}
            </div>
          )}
          {(m.more || !right) && (
            <div className={s.end}>
              {m.more && Bed(m.more, s.border)}
              {!right && shed}
            </div>
          )}
        </div>
        {right && (
          <div className={s.right}>
            {m.herbs.map(Herbs)}
            {m.house && Bed(m.house, s.house)}
            {shed}
          </div>
        )}
      </main>

      <div ref={can} className={s.can} aria-hidden="true">
        <canvas ref={water} width="320" height="320" />
        <Can className={s.canArt} />
      </div>
    </div>
  )
}
