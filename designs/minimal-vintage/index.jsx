import { Fragment, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { plainUrl } from '../../lib/format'
import { catalogue } from './archive'
import { fontVars } from './fonts'
import { chooseDrawings, Plate, Stamp } from './plates'
import s from './vintage.module.css'

const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i
const COLORS = ['cream', 'charcoal', 'brown', 'olive', 'buff']
const WIDE = '(min-width: 1100px)' // room for the slip in the margin
const NONE = { id: null, held: false }
const useBrowserLayout = typeof window === 'undefined' ? useEffect : useLayoutEffect
const media = (q) => window.matchMedia(q).matches

// A title past 28 characters steps down one size.
const size = (title) => (title.length > 28 ? s.long : '')

const Field = ({ label, children, quiet, tall }) => (
  <div className={tall ? `${s.field} ${s.tall}` : s.field} aria-hidden={quiet || undefined}>
    <dt>{label}</dt>
    <dd dir="auto">{children}</dd>
  </div>
)

const Refs = ({ list }) => (
  <ul className={s.refs}>
    {list.map((x) => (
      <li key={x.id}>
        <a href={`#${x.id}`} data-go={x.id}>
          {x.no && <span className={s.refNo}>{x.no}</span>} <span className={s.refName} dir="auto">{x.title}</span>
        </a>
      </li>
    ))}
  </ul>
)

// The buff card of an entry or a term. It is always in the page; only its opacity changes.
function Slip({ of: x, byId, on, held, onHold }) {
  const see = x.seeIds.map((id) => byId[id])
  const terms = (x.termIds || []).map((id) => byId[id])
  const isTerm = !x.no
  return (
    <div className={s.slip} data-slip={x.id} data-id={x.id} data-held={held || undefined} data-shown={on || undefined} role="group" aria-label={`Slip for ${x.title}`}>
      <p className={s.slipHead}>
        <span className={x.no ? s.slipNo : s.slipTerm} dir="auto">
          {x.no || x.title}
        </span>
        <span className={s.slipSeries}>{x.no ? `Series ${x.series.numeral}` : 'Term'}</span>
      </p>
      {x.no && (
        <p className={s.slipTitle} aria-hidden="true" dir="auto">
          {x.title}
        </p>
      )}
      <dl className={s.fields}>
        {isTerm && x.group && <Field label="Filed under">{x.group}</Field>}
        {(x.fields || []).map(([label, value]) => (
          <Field key={label} label={label}>
            {value}
          </Field>
        ))}
        {x.typed && <Field label="Dates">{x.typed}</Field>}
        {/* the same words stand whole in the entry itself, so they are not read out twice */}
        {x.text && (
          <Field label="Description" quiet tall>
            {x.text}
          </Field>
        )}
        {x.points?.length > 0 && (
          <Field label="Particulars" tall>
            <ul className={s.points}>
              {x.points.map((p, i) => (
                <li key={i}>{p}</li>
              ))}
            </ul>
          </Field>
        )}
        {x.url && (
          <Field label="Held at">
            <a className={s.typedLink} href={x.url}>
              {plainUrl(x.url)}
            </a>
          </Field>
        )}
        {terms.length > 0 && (
          <Field label="Terms">
            <Refs list={terms} />
          </Field>
        )}
      </dl>
      {see.length > 0 && (
        <div className={s.see}>
          <p className={s.seeLabel}>{isTerm ? 'Cited in' : 'See also'}</p>
          <Refs list={see} />
        </div>
      )}
      <button type="button" className={s.hold} aria-pressed={held} onClick={() => onHold(x.id)}>
        <span className={s.whenWide}>{held ? 'Let go of this slip' : 'Hold this slip'}</span>
        <span className={s.whenNarrow}>{held ? 'Put away' : 'Read slip'}</span>
      </button>
    </div>
  )
}

function Entry({ x, on, cited, held, byId, onHold, drawing }) {
  return (
    <article className={s.entry} data-id={x.id} data-kind={x.kind} data-on={on || undefined} data-cited={cited || undefined}>
      <p className={s.meta}>
        <span className={s.no}>{x.no}</span>
        <span className={s.cited} aria-hidden="true">
          cited
        </span>
        {x.when && <span className={s.when}>{x.when}</span>}
      </p>
      <div className={s.body}>
        <h3 className={`${s.title} ${size(x.title)}`} dir="auto">
          <a id={x.id} href={`#${x.id}`} data-own={x.id}>
            {x.title}
          </a>
        </h3>
        {x.sub && (
          <p className={s.sub} dir="auto">
            {x.sub}
          </p>
        )}
        {x.text && (
          <p className={s.text} dir="auto">
            {x.text}
          </p>
        )}
        {x.result && (
          <p className={s.result} dir="auto">
            {x.result}
          </p>
        )}
      </div>
      <div className={s.plate} aria-hidden="true">
        {x.kind === 'education' ? (
          <Stamp id={`${x.id}-s`} school={x.institution} when={x.when} />
        ) : (
          <Plate id={`${x.id}-p`} title={x.title} drawing={drawing} />
        )}
      </div>
      <Slip of={x} byId={byId} on={on} held={held} onHold={onHold} />
    </article>
  )
}

// One heading of the index with its terms. A term nothing cites is printed plainly.
function Group({ g, sel, cited, byId, onHold, drawing }) {
  const is = (x) => ({ 'data-on': sel.id === x.id || undefined, 'data-cited': cited.has(x.id) || undefined })
  const Name = g.seeIds.length ? 'a' : 'span'
  const own = g.seeIds.length ? { href: `#${g.id}`, 'data-own': g.id } : {}
  return (
    <article className={s.group} data-id={g.id} data-kind="group" {...is(g)}>
      <h3 className={s.groupName} dir="auto">
        <Name id={g.id} {...own}>
          {g.title}
        </Name>
      </h3>
      {g.terms.length > 0 && (
        <ul className={s.terms}>
          {g.terms.map((t) => {
            const nos = t.seeIds.map((id) => byId[id].no)
            return (
              <li key={t.id} className={s.term} {...(nos.length ? { 'data-id': t.id } : {})} {...is(t)}>
                {nos.length ? (
                  <a id={t.id} href={`#${t.id}`} data-own={t.id}>
                    <span dir="auto">{t.title}</span>{' '}
                    <span className={s.termNos}>
                      {nos.slice(0, 2).join(', ')}
                      {nos.length > 2 && ` +${nos.length - 2}`}
                    </span>
                  </a>
                ) : (
                  <span dir="auto">{t.title}</span>
                )}
              </li>
            )
          })}
        </ul>
      )}
      <div className={s.plate} aria-hidden="true">
        <Plate id={`${g.id}-p`} title={g.title} drawing={drawing} />
      </div>
      {[g, ...g.terms].map((x) => x.seeIds.length > 0 && <Slip key={x.id} of={x} byId={byId} on={sel.id === x.id} held={sel.held && sel.id === x.id} onHold={onHold} />)}
    </article>
  )
}

export default function MinimalVintage({ resume, settings }) {
  const archive = useMemo(() => catalogue(resume, settings), [resume, settings])
  const { dir, head, series, notes, contact, byId } = archive
  const drawings = useMemo(() => {
    const drawn = series.filter((x) => x.key !== 'education').flatMap((x) => x.items)
    const kinds = chooseDrawings(drawn.map((e) => e.title))
    return Object.fromEntries(drawn.map((e, i) => [e.id, kinds[i]]))
  }, [series])

  // the entry in focus, and whether its slip is held
  const [sel, setSel] = useState(NONE)
  const [live, setLive] = useState(false)
  const rootRef = useRef(null)
  const selRef = useRef(sel)
  const wait = useRef({ timer: 0, id: undefined })
  const hand = useRef({ x: 0, y: 0, toSlip: false })
  const quiet = useRef(0) // scrolling picks no entry before this time
  selRef.current = sel

  const choose = useCallback((id, held = false) => {
    clearTimeout(wait.current.timer)
    wait.current.id = undefined
    if (selRef.current.id === id && selRef.current.held === held) return
    selRef.current = { id, held }
    setSel(selRef.current)
  }, [])
  const hold = useCallback((id) => choose(id, !(selRef.current.id === id && selRef.current.held)), [choose])

  // go to another entry: the page fades out, and fades up again with that entry brought forward
  const go = useCallback(
    (id) => {
      const root = rootRef.current
      const jump = () => {
        const link = document.getElementById(id)
        if (!link) return
        const folded = link.closest('details')
        if (folded) folded.open = true
        const box = link.closest('[data-id]') || link
        const isSeries = id.startsWith('series-')
        quiet.current = performance.now() + 500
        box.scrollIntoView({ block: isSeries || !media(WIDE) ? 'start' : 'center', behavior: 'instant' })
        link.focus({ preventScroll: true })
        window.history.replaceState(window.history.state, '', `#${id}`)
        choose(isSeries ? null : id, !isSeries)
      }
      if (media('(prefers-reduced-motion: reduce)')) return jump()
      root.setAttribute('data-turning', '')
      setTimeout(() => {
        jump()
        root.removeAttribute('data-turning')
      }, 260)
    },
    [choose]
  )

  useEffect(() => {
    setLive(true)
    const before = document.body.style.background
    document.body.style.background = getComputedStyle(rootRef.current).getPropertyValue('--cream')
    // a link to one entry opens the page with that entry held
    const id = decodeURIComponent(window.location.hash.slice(1))
    if (id && byId[id]) {
      const folded = document.getElementById(id)?.closest('details')
      if (folded) folded.open = true
      ;(document.getElementById(id)?.closest('[data-id]'))?.scrollIntoView({ block: 'center', behavior: 'instant' })
      choose(id, true)
    }
    const timers = wait.current
    return () => {
      clearTimeout(timers.timer)
      document.body.style.background = before
    }
  }, [byId, choose])

  // Without a pointer the entry nearest the middle of the screen counts as hovered.
  useEffect(() => {
    const root = rootRef.current
    const entries = [...root.querySelectorAll('article[data-id]')]
    let frame = 0
    const pick = () => {
      frame = 0
      if (selRef.current.held || performance.now() < quiet.current) return
      if (media(WIDE) && !media('(hover: none)')) return
      const middle = window.innerHeight * 0.46
      let best = null
      let near = 70
      for (const el of entries) {
        const r = el.getBoundingClientRect()
        if (!r.height) continue
        const far = Math.max(r.top - middle, middle - r.bottom, 0)
        if (far < near) {
          near = far
          best = el
        }
      }
      choose(best ? best.dataset.id : null)
    }
    const ask = () => {
      if (!frame) frame = requestAnimationFrame(pick)
    }
    const first = setTimeout(ask, media('(prefers-reduced-motion: reduce)') ? 0 : 2300)
    const resized = () => {
      if (selRef.current.held && media(WIDE)) choose(null)
      ask()
    }
    window.addEventListener('scroll', ask, { passive: true })
    window.addEventListener('resize', resized)
    return () => {
      clearTimeout(first)
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', ask)
      window.removeEventListener('resize', resized)
    }
  }, [archive, choose])

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && selRef.current.id && choose(null)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [choose])

  // In the margin a slip starts level with its entry, moved up as far as needed to stay on the screen.
  // Held, it stays where it is while the page moves.
  useBrowserLayout(() => {
    if (!sel.id) return
    const slip = rootRef.current.querySelector(`[data-slip="${sel.id}"]`)
    if (!slip) return
    if (!media(WIDE)) {
      slip.style.cssText = ''
      slip.scrollTop = 0
      return
    }
    if (sel.held && slip.style.position === 'fixed') return
    slip.style.cssText = ''
    const from = slip.parentElement.getBoundingClientRect()
    const beside = rootRef.current.querySelector(`[data-id="${sel.id}"]:not([data-slip])`).getBoundingClientRect()
    const lowest = window.innerHeight - 24 - slip.offsetHeight
    const top = Math.max(24, Math.min(beside.top, lowest))
    slip.style.top = `${Math.round(top - from.top)}px`
    if (sel.held) {
      const r = slip.getBoundingClientRect()
      slip.style.cssText = `position:fixed;top:${r.top}px;left:${r.left}px;right:auto;inset-inline-end:auto`
    }
  }, [sel])

  // Pointer: a short wait before moving on, longer when the pointer is on its way to the slip.
  const later = (id, ms) => {
    if (wait.current.id === id) return
    clearTimeout(wait.current.timer)
    wait.current = { id, timer: setTimeout(() => choose(id), ms) }
  }
  const idAt = (el) => el.closest?.('[data-id]')?.dataset.id || null
  const onPointerMove = (e) => {
    const dx = (e.clientX - hand.current.x) * (dir === 'rtl' ? -1 : 1)
    const dy = Math.abs(e.clientY - hand.current.y)
    if (Math.abs(dx) + dy < 3) return
    hand.current = { x: e.clientX, y: e.clientY, toSlip: dx > dy * 0.35 }
  }
  const onPointerOver = (e) => {
    if (e.pointerType === 'touch' || sel.held) return
    const id = idAt(e.target)
    if (id === sel.id) {
      clearTimeout(wait.current.timer)
      wait.current.id = undefined
    } else later(id, !sel.id ? 30 : id === null ? 340 : hand.current.toSlip ? 300 : 60)
  }
  const onPointerLeave = (e) => e.pointerType !== 'touch' && !sel.held && sel.id && later(null, 340)

  const onFocus = (e) => {
    if (!e.target.matches(':focus-visible')) return
    const id = idAt(e.target)
    // the strip along the foot hides most of a slip's links, so a link that takes the focus opens it
    if (!media(WIDE) && e.target.matches('[data-slip] a')) {
      quiet.current = performance.now() + 500
      return choose(id, true)
    }
    if (id === selRef.current.id) return
    quiet.current = performance.now() + 500
    choose(id)
  }
  const onClick = (e) => {
    if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button) return
    const el = e.target
    const link = el.closest('a[data-go], a[data-own]')
    if (link) {
      e.preventDefault()
      if (link.dataset.go) go(link.dataset.go)
      else hold(link.dataset.own)
      return
    }
    if (el.closest('a, button, summary, [data-slip]')) return
    if (window.getSelection()?.toString()) return
    const id = idAt(el)
    if (id && byId[id]) hold(id)
    else if (sel.held) choose(null)
  }

  const cited = useMemo(() => {
    const x = sel.id && byId[sel.id]
    return new Set(x ? [...x.seeIds, ...(x.termIds || [])] : [])
  }, [sel.id, byId])

  const latest = Number.isInteger(settings?.latest) && settings.latest > 0 ? settings.latest : 12
  const style = {}
  for (const c of COLORS) if (HEX.test(settings?.colors?.[c] || '')) style[`--${c}`] = settings.colors[c]

  const entry = (x) => (
    <li key={x.id}>
      <Entry x={x} on={sel.id === x.id} cited={cited.has(x.id)} held={sel.held && sel.id === x.id} byId={byId} onHold={hold} drawing={drawings[x.id]} />
    </li>
  )
  const longest = Math.max(...head.name.split(/\s+/).map((w) => w.length))
  const nameSize = head.name.length > 46 || longest > 15 ? s.nameLong : head.name.length > 18 ? s.nameMid : ''
  const hasHeadSlip = head.fields.length + series.length > 0

  return (
    <div
      ref={rootRef}
      dir={dir}
      className={`${s.page} ${fontVars}`}
      style={style}
      data-live={live || undefined}
      data-active={sel.id ? '' : undefined}
      data-grain={settings?.grain === false ? undefined : ''}
      onPointerMove={onPointerMove}
      onPointerOver={onPointerOver}
      onPointerLeave={onPointerLeave}
      onFocus={onFocus}
      onClick={onClick}
    >
      <main className={s.sheet}>
        <header className={s.head}>
          <h1 className={`${s.name} ${nameSize}`} dir="auto">
            {head.name}
          </h1>
          <div className={`${s.note} ${s.after}`}>
            {head.line && (
              <p className={s.line} dir="auto">
                {head.line}
              </p>
            )}
            {head.scope.length > 0 && (
              <section className={s.scope}>
                <h2>Scope and content</h2>
                {head.scope.map((p, i) => (
                  <p key={i} dir="auto">
                    {p}
                  </p>
                ))}
              </section>
            )}
          </div>
          {hasHeadSlip && (
            <div className={`${s.finding} ${s.after}`}>
              {head.fields.length > 0 && (
                <dl className={s.fields}>
                  {head.fields.map(([label, value]) => (
                    <Field key={label} label={label}>
                      {value}
                    </Field>
                  ))}
                </dl>
              )}
              {series.length > 0 && (
                <nav aria-label="Arrangement">
                  <p className={s.seeLabel}>Arrangement</p>
                  <ol className={s.arrangement}>
                    {series.map((x) => (
                      <li key={x.id}>
                        <a href={`#${x.id}`} data-go={x.id}>
                          <span>{x.numeral}</span> <span className={s.arrName}>{x.name}</span> <span>{x.held}</span>
                        </a>
                      </li>
                    ))}
                  </ol>
                </nav>
              )}
            </div>
          )}
        </header>

        <div className={s.after}>
          {series.map((x) => {
            const rest = x.items.slice(latest)
            return (
              <section key={x.id} className={s.series} aria-labelledby={x.id}>
                <h2 id={x.id} tabIndex={-1} className={s.seriesName}>
                  <span className={s.numeral}>Series {x.numeral}</span> <span>{x.name}</span>
                  {x.range && <span className={s.range}>{x.range}</span>}
                </h2>
                {x.key === 'skills' ? (
                  <div className={s.index}>
                    {x.items.map((g) => (
                      <Group key={g.id} g={g} sel={sel} cited={cited} byId={byId} onHold={hold} drawing={drawings[g.id]} />
                    ))}
                  </div>
                ) : (
                  <>
                    <ol className={s.entries}>{x.items.slice(0, latest).map(entry)}</ol>
                    {rest.length > 0 && (
                      <details className={s.rest}>
                        <summary>
                          <span className={s.whenShut}>View full series, {rest.length} more</span>
                          <span className={s.whenOpen}>Show only the latest {latest}</span>
                        </summary>
                        <ol className={s.entries}>{rest.map(entry)}</ol>
                      </details>
                    )}
                  </>
                )}
              </section>
            )
          })}

          {notes.length > 0 && (
            <section className={s.notes} aria-label="Notes">
              {notes.map(([label, text]) => (
                <Fragment key={label}>
                  <h2>{label}</h2>
                  <div>
                    {text.map((p, i) => (
                      <p key={i} dir="auto">
                        {p}
                      </p>
                    ))}
                  </div>
                </Fragment>
              ))}
            </section>
          )}

          {contact.length > 0 && (
            <section className={s.enquiries} aria-labelledby="enquiries">
              <h2 id="enquiries">Enquiries</h2>
              <dl>
                {contact.map(([label, text, href], i) => (
                  <div key={i}>
                    <dt dir="auto">{label}</dt>
                    <dd>
                      <a href={href} dir="ltr">
                        {text}
                      </a>
                    </dd>
                  </div>
                ))}
              </dl>
            </section>
          )}
        </div>
      </main>
    </div>
  )
}
