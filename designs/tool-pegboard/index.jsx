import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { fonts } from './fonts'
import { model } from './model'
import { createEngine } from './engine'
import { Piece } from './Drawn'
import { Hook, Roll } from './Hooks'
import Clipboard, { Linked } from './Clipboard'
import Held from './Held'
import Plain from './Plain'
import { usePull } from './usePull'
import board from './board.module.css'
import s from './bench.module.css'

const NONE = { out: new Set(), bench: new Set() }
const MANY = 6 // more pieces than this stand three to a shelf on a tablet, not two

// Pieces fill the bench first; those that do not fit stand on a shorter shelf above it. For each width this
// says where the first full shelf starts and which pieces stand on the bench itself.
function shelves(i, n) {
  const out = {}
  // pieces on one shelf at desktop, tablet and phone width
  for (const [key, cols] of [['d', 5], ['t', n > MANY ? 3 : 2], ['p', 2]]) {
    const over = n % cols
    if (over && n > cols && i === over) out[`data-row-${key}`] = ''
    if (i >= n - Math.min(cols, n)) out[`data-bench-${key}`] = ''
  }
  return out
}

// Hooks in a row on a wide board: four to six, so that the last row is not left with one or two
function columns(n, rolls) {
  if (rolls) return 4 // a roll needs room for what is written in it
  if (n < 5) return 5
  const gap = (c) => (c - (n % c)) % c
  return [5, 6, 4].filter((c) => (n > 8 ? c > 4 : c <= n)).sort((a, b) => gap(a) - gap(b) || Math.abs(a - 5) - Math.abs(b - 5))[0]
}

function Drawer({ contact, pull }) {
  return (
    <div className={s.drawer}>
      <div className={s.inside} {...pull.state}>
        <ul ref={pull.inner}>
          {contact.map(([k, text, href], i) => (
            <li key={i}>
              <a href={href}>
                <small dir="auto">{k}</small>
                <span dir="auto">{text}</span>
              </a>
            </li>
          ))}
        </ul>
      </div>
      <button type="button" className={s.front} {...pull.grip}>
        <span className={s.plate}>Contact</span>
        <span className={s.handle} aria-hidden="true" />
      </button>
    </div>
  )
}

export default function ToolPegboard({ resume, settings }) {
  const m = useMemo(() => model(resume, settings), [resume, settings])
  const root = useRef(null)
  const engine = useRef(null)
  const [still, setStill] = useState(false)
  const [state, setState] = useState(NONE)
  const [shown, setShown] = useState(null) // the skill whose tag has been pulled in front
  const [held, setHeld] = useState(null)
  const [job, setJob] = useState(0)
  const [message, setMessage] = useState('')
  const drawer = usePull()

  useEffect(() => {
    const ask = window.matchMedia('(prefers-reduced-motion: reduce)')
    const see = () => setStill(ask.matches)
    see()
    ask.addEventListener('change', see)
    return () => ask.removeEventListener('change', see)
  }, [])

  useEffect(() => {
    const e = createEngine(root.current, { still, tell: setState })
    engine.current = e
    return () => {
      e.stop()
      engine.current = null
      setState(NONE)
    }
  }, [m, still])

  useEffect(() => {
    const before = document.body.style.background
    document.body.style.background = m.colors.ink
    return () => {
      document.body.style.background = before
    }
  }, [m.colors.ink])

  // a tag that was pulled in front goes back with Escape, or with a press anywhere else
  useEffect(() => {
    if (!shown) return
    const key = (e) => e.key === 'Escape' && setShown(null)
    const away = (e) => !e.target.closest?.(`[data-hook="${shown}"]`) && setShown(null)
    window.addEventListener('keydown', key)
    window.addEventListener('pointerdown', away)
    return () => {
      window.removeEventListener('keydown', key)
      window.removeEventListener('pointerdown', away)
    }
  }, [shown])

  const press = useCallback(
    (skill, keyboard) => {
      const away = state.bench.has(skill.id)
      if (keyboard || away) {
        engine.current?.toggle(skill.id)
        setShown(null)
        const where = skill.places.map((p) => p.name).join(', ')
        setMessage(away ? `${skill.name}, hung back.` : `${skill.name}, taken down.${where ? ` Used at ${where}.` : ''}`)
      } else {
        engine.current?.nudge(skill.id)
        setShown((x) => (x === skill.id ? null : skill.id))
      }
    },
    [state.bench],
  )

  // from the button on a tag, which goes away as the tool comes down
  const take = (skill) => {
    press(skill, true)
    root.current?.querySelector(`[data-body="${skill.id}"]`)?.focus({ preventScroll: true })
  }

  const go = (p) => {
    if (p.kind === 'piece') return setHeld({ kind: 'piece', id: p.id })
    setHeld(null)
    setJob(m.jobs.findIndex((j) => j.id === p.id))
    requestAnimationFrame(() => root.current?.querySelector('[data-body="clip"]')?.scrollIntoView({ block: 'center', behavior: still ? 'auto' : 'smooth' }))
  }

  const singles = m.hooks.filter((h) => !h.roll)
  const cols = columns(m.hooks.length, m.hooks.length > singles.length)
  const down = singles.filter((h) => state.bench.has(h.id))
  const anyAway = state.bench.size > 0
  const c = m.colors
  const style = { '--board': c.board, '--outline': c.outline, '--paint': c.paint, '--bench': c.bench, '--steel': c.steel, '--handle': c.handle, '--ink': c.ink }

  return (
    <div className={`${board.root} ${fonts}`} style={style} dir={m.rtl ? 'rtl' : undefined}>
      <noscript>
        <style>{'[data-pegboard]{display:none!important}'}</style>
        <Plain m={m} />
      </noscript>
      <div ref={root} className={board.scene} data-pegboard="">
        <main className={board.wall} data-watch="" data-bare={m.hooks.length ? undefined : ''} data-sparse={m.hooks.length + m.pieces.length ? undefined : ''} data-side={m.note || m.schools.length || m.jobs.length ? '' : undefined} data-unsigned={m.note ? undefined : ''}>
          <span className={board.panel} aria-hidden="true" />
          <header className={board.name}>
            <h1 dir="auto" style={{ '--wide': m.wide }}>
              {m.strips.map((t, i) => (
                <span key={i} className={board.tape}>
                  <span>{t}</span>{' '}
                </span>
              ))}
            </h1>
            {m.under.length > 0 && (
              <p className={board.under} dir="auto">
                <span className={board.tape}>
                  {m.under.map((t, i) => (
                    <span key={i}>{t}</span>
                  ))}
                </span>
              </p>
            )}
          </header>

          {m.note && (
            <aside className={board.note} aria-label="About">
              <p dir="auto">{m.note}</p>
              {m.noteMore && (
                <button type="button" onClick={() => setHeld({ kind: 'about' })}>
                  More about me
                </button>
              )}
            </aside>
          )}

          {m.hooks.length > 0 ? (
            <section className={board.skills}>
              <div className={board.lead}>
                <h2 className={board.stencil}>Skills</h2>
                {singles.length > 0 && (
                  <p dir="ltr">
                    <span className={board.mouse}>Take anything off its hook. The tag behind it says where it belongs.</span>
                    <span className={board.finger}>Tap anything for its tag. Or hold it, then drag.</span>
                  </p>
                )}
              </div>
              <ul className={board.hooks} style={{ '--cols': cols }} data-six={cols === 6 ? '' : undefined} data-n={m.hooks.length > 15 ? 'many' : undefined}>
                {m.hooks.map((h) =>
                  h.roll ? (
                    <Roll key={h.id} roll={h} />
                  ) : (
                    <Hook key={h.id} skill={h} out={state.out.has(h.id)} benched={state.bench.has(h.id)} shown={shown === h.id} onPress={press} onTake={take} onRead={(skill) => setHeld({ kind: 'skill', skill, id: skill.id })} />
                  ),
                )}
              </ul>
            </section>
          ) : (
            <div className={board.empty} aria-hidden="true">
              {Array.from({ length: m.pieces.length ? 5 : 10 }, (_, i) => (
                <span key={i} className={board.prong} />
              ))}
            </div>
          )}

          {m.schools.length > 0 && (
            <section className={board.education}>
              <h2 className={board.stencil}>Education</h2>
              <ul>
                {m.schools.map((e) => (
                  <li key={e.id} className={board.frame}>
                    <span className={board.wires} aria-hidden="true" />
                    <div dir="auto">
                      <h3>
                        <Linked href={!e.where && e.url}>{e.title}</Linked>
                      </h3>
                      {e.where && (
                        <p>
                          <Linked href={e.url}>{e.where}</Linked>
                        </p>
                      )}
                      {e.when && <p dir="ltr">{e.when}</p>}
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {m.jobs.length > 0 && (
            <section className={s.experience}>
              <h2 className={board.stencil}>Experience</h2>
              <Clipboard jobs={m.jobs} at={Math.min(job, m.jobs.length - 1)} setAt={setJob} still={still} onRead={(at) => setHeld({ kind: 'jobs', at })} />
            </section>
          )}

          {m.pieces.length > 0 && (
            <section className={s.projects}>
              <h2 className={board.stencil}>Projects</h2>
              <ul className={s.shelves} data-many={m.pieces.length > MANY ? '' : undefined}>
                {m.pieces.map((p, i) => (
                  <li key={p.id} {...shelves(i, m.pieces.length)}>
                    <button type="button" className={s.piece} data-body={p.id} data-grip="" onClick={() => setHeld({ kind: 'piece', id: p.id })}>
                      <Piece name={p.shape} />
                      <span className={s.ticket}>
                        <b dir="auto">{p.title}</b>
                        {(p.aside || p.when) && (
                          <small>
                            <bdi dir="ltr">{p.aside || p.when}</bdi>
                          </small>
                        )}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </main>

        <div className={s.bench} data-drawer={m.contact.length ? '' : undefined}>
          <div className={s.top} data-bench="" />
          <div className={s.apron}>
            {m.contact.length > 0 && <Drawer contact={m.contact} pull={drawer} />}
            <div className={s.taken} data-on={anyAway ? '' : undefined}>
              {anyAway && (
                <>
                  {down.length > 0 && (
                    <p>
                      On the bench: <span dir="auto">{down.slice(0, 4).map((h) => h.name).join(', ')}</span>
                      {down.length > 4 && ` and ${down.length - 4} more`}
                    </p>
                  )}
                  <button type="button" onClick={() => engine.current?.allHome()}>
                    Put everything back
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
        <p className={board.sr} aria-live="polite">
          {message}
        </p>
      </div>
      {held && <Held m={m} what={held} onClose={() => setHeld(null)} onGo={go} />}
    </div>
  )
}
