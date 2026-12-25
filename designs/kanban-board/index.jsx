import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Overpass_Mono, Public_Sans } from 'next/font/google'
import Card from './Card'
import Summary from './Summary'
import useDrag from './useDrag'
import { SHOWN, keyOf, model, span } from './model'
import s from './kanban.module.css'

const sans = Public_Sans({ subsets: ['latin', 'latin-ext'], variable: '--font-board' })
const mono = Overpass_Mono({ subsets: ['latin', 'latin-ext'], variable: '--font-board-mono' })

const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i
const PLAIN = ['board', 'card', 'ink', 'work', 'project', 'study']
const LABEL_COLORS = ['#f3cb5f', '#8fd0c8', '#cdb6ea', '#f4b3bf', '#a9c8f0', '#c5d977']
const OTHER = '#d5dbd1' // a label that belongs to no skill area
const PICKS = 'picks'
const useEarly = typeof window === 'undefined' ? useEffect : useLayoutEffect
const cardsOf = (n) => `${n} ${n === 1 ? 'card' : 'cards'}`

// column id -> card ids, for one way of hanging the board. Picked cards stay picked.
const hang = (view, picks) => ({
  ...Object.fromEntries(view.columns.map((c) => [c.id, c.cards.filter((id) => !picks.includes(id))])),
  [PICKS]: picks,
})
const fromHash = (cards) => {
  const raw = window.location.hash.match(/^#picks=(.+)$/)?.[1]
  if (!raw) return []
  const ids = raw.split(',').map((x) => {
    try {
      return decodeURIComponent(x)
    } catch {
      return ''
    }
  })
  return [...new Set(ids)].filter((id) => Object.hasOwn(cards, id))
}

export default function KanbanBoard({ resume, settings }) {
  const m = useMemo(() => model(resume, settings), [resume, settings])
  const [group, setGroup] = useState(m.views[settings?.group] ? settings.group : 'time')
  const [lists, setLists] = useState(() => hang(m.views[group], []))
  const [open, setOpen] = useState({})
  const [all, setAll] = useState({})
  const [menu, setMenu] = useState(null)
  const [lit, setLit] = useState(null)
  const [target, setTarget] = useState(null) // while a card is held: where it would land
  const [moving, setMoving] = useState(null) // a card moved with the keys, and the board before it
  const [landed, setLanded] = useState(null)
  const [said, setSaid] = useState('')
  const [shared, setShared] = useState(false)
  const [dealing, setDealing] = useState(settings?.deal !== false)
  const [active, setActive] = useState('')
  const root = useRef(null)
  const area = useRef(null)
  const ready = useRef(false)
  const refocus = useRef(null)
  const back = useRef(false) // just returned from the summary

  const view = m.views[group]
  const columns = useMemo(() => [...view.columns, { id: PICKS, title: m.picksTitle }], [view, m])
  const picks = lists[PICKS]
  const titleOf = (id) => columns.find((c) => c.id === id)?.title || ''

  const given = settings?.colors || {}
  const style = { '--n': view.columns.length }
  for (const k of PLAIN) if (HEX.test(given[k] || '')) style[`--${k}`] = given[k]
  const own = Array.isArray(given.labels) ? given.labels.filter((c) => HEX.test(c)) : []
  const palette = own.length ? own : LABEL_COLORS
  const colorOf = (i) => (i < 0 ? OTHER : palette[i % palette.length])

  // ---------- moving cards ----------

  const place = (id, to, index, quiet) => {
    const next = Object.fromEntries(Object.entries(lists).map(([k, v]) => [k, v.filter((x) => x !== id)]))
    next[to] = [...next[to].slice(0, index), id, ...next[to].slice(index)]
    // the pinned card heads its column wherever it hangs, except among the picks
    if (to !== PICKS && next[to].includes('about')) next[to] = ['about', ...next[to].filter((x) => x !== 'about')]
    const at = next[to].indexOf(id)
    if (to !== PICKS && at >= SHOWN) setAll((a) => ({ ...a, [to]: true }))
    setLists(next)
    setMenu(null)
    setLanded(id)
    if (!quiet) setSaid(`Moved to ${titleOf(to)}, position ${at + 1}: ${m.cards[id].title}`)
  }

  const { press, dropped } = useDrag({ root, ghostClass: s.ghost, onTarget: setTarget, onDrop: (id, col, index) => place(id, col, index) })

  const key = (e, id) => {
    if (e.key === 'Escape' && menu) {
      setMenu(null)
      return
    }
    if (e.ctrlKey || e.metaKey || e.altKey) return
    const letter = e.key.toLowerCase() === 'm'
    if (!moving) {
      if (!letter) return
      e.preventDefault()
      setMenu(null)
      setMoving({ id, before: lists })
      setSaid(`Arrow keys move it, Enter puts it down, Escape puts it back: ${m.cards[id].title}`)
      return
    }
    if (moving.id !== id) return
    const from = columns.findIndex((c) => lists[c.id].includes(id))
    const col = columns[from].id
    const at = lists[col].indexOf(id)
    if (letter || e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      setMoving(null)
      setSaid(`Put down in ${titleOf(col)}, position ${at + 1}: ${m.cards[id].title}`)
    } else if (e.key === 'Escape') {
      e.preventDefault()
      refocus.current = id
      setLists(moving.before)
      setMoving(null)
      setSaid(`Put back: ${m.cards[id].title}`)
    } else if (e.key.startsWith('Arrow')) {
      e.preventDefault()
      const side = { ArrowLeft: -1, ArrowRight: 1 }[e.key]
      refocus.current = id
      if (side) {
        const to = columns[from + (m.direction === 'rtl' ? -side : side)]
        if (to) place(id, to.id, Math.min(at, lists[to.id].length))
      } else {
        const to = at + (e.key === 'ArrowDown' ? 1 : -1)
        if (to >= 0 && to < lists[col].length) place(id, col, to)
      }
    }
  }

  const on = {
    press: (e, id) => {
      setMoving(null)
      press(e, id)
    },
    key,
    blur: (e, id) => moving?.id === id && e.relatedTarget && !e.currentTarget.contains(e.relatedTarget) && setMoving(null),
    click: (e, id) => {
      if (dropped() || e.target.closest('a, button, [data-text]')) return
      setOpen((o) => ({ ...o, [id]: !o[id] }))
    },
    fold: (id) => setOpen((o) => ({ ...o, [id]: !o[id] })),
    menu: (id) => !dropped() && setMenu((x) => (x === id ? null : id)),
    send: (id, to) => {
      refocus.current = id
      place(id, to, to === PICKS ? picks.length : 0)
    },
  }

  // a card that changes column is a new element, so the focus has to follow it
  useEffect(() => {
    const id = refocus.current
    if (!id) return
    refocus.current = null
    const card = root.current.querySelector(`[data-card="${id}"]`)
    const button = [...(card?.querySelectorAll('[data-grip], [data-moveto]') || [])].find((b) => b.offsetParent)
    button?.focus({ preventScroll: !moving })
  }, [lists, moving])

  useEffect(() => {
    if (!landed) return
    const t = setTimeout(() => setLanded(null), 260)
    return () => clearTimeout(t)
  }, [landed, lists])

  useEffect(() => {
    if (!said || moving) return
    const t = setTimeout(() => setSaid(''), 6000)
    return () => clearTimeout(t)
  }, [said, moving])

  // ---------- regrouping ----------

  const regroup = (next, kept = picks) => {
    setDealing(false)
    setGroup(next)
    setLists(hang(m.views[next], kept))
    setAll({})
    setMenu(null)
    setMoving(null)
    setSaid(`Grouped by ${m.views[next].name.toLowerCase()}: ${m.views[next].columns.map((c) => c.title).join(', ')}.`)
  }
  const plain = hang(view, [])
  const touched = Object.keys(lists).some((k) => (plain[k] || []).join() !== lists[k].join())

  // ---------- the picks: kept in this browser, and carried by the address of the summary ----------

  useEffect(() => {
    const read = () => {
      const ids = fromHash(m.cards)
      setShared(ids.length > 0)
      if (ids.length) setLists((l) => ({ ...Object.fromEntries(Object.entries(l).map(([k, v]) => [k, v.filter((x) => !ids.includes(x))])), [PICKS]: ids }))
      return ids.length > 0
    }
    if (!read()) {
      try {
        const kept = JSON.parse(window.localStorage.getItem(keyOf(m.name)) || '[]').filter((id) => Object.hasOwn(m.cards, id))
        if (kept.length) setLists((l) => ({ ...Object.fromEntries(Object.entries(l).map(([k, v]) => [k, v.filter((x) => !kept.includes(x))])), [PICKS]: kept }))
      } catch {
        // storage is closed or holds something else: start with no picks
      }
    }
    window.addEventListener('hashchange', read)
    return () => window.removeEventListener('hashchange', read)
  }, [m])

  useEffect(() => {
    if (!ready.current) {
      ready.current = true
      return
    }
    try {
      window.localStorage.setItem(keyOf(m.name), JSON.stringify(picks))
    } catch {
      // not kept, nothing else changes
    }
  }, [picks, m])

  const hash = `#picks=${picks.map(encodeURIComponent).join(',')}`
  const close = useCallback(() => {
    window.history.replaceState(window.history.state, '', window.location.pathname + window.location.search)
    back.current = true
    setShared(false)
  }, [])

  // ---------- the page around the board ----------

  useEffect(() => {
    const before = document.body.style.background
    const color = getComputedStyle(root.current).getPropertyValue('--board')
    const paint = () => (document.body.style.background = color)
    const bare = () => (document.body.style.background = before) // paper stays white
    paint()
    window.addEventListener('beforeprint', bare)
    window.addEventListener('afterprint', paint)
    return () => {
      window.removeEventListener('beforeprint', bare)
      window.removeEventListener('afterprint', paint)
      document.body.style.background = before
    }
  }, [])

  useEffect(() => {
    if (!dealing) return
    const t = setTimeout(() => setDealing(false), 1400)
    return () => clearTimeout(t)
  }, [dealing])

  // ---------- phone: one column at a time ----------

  const go = useCallback((id) => {
    const box = area.current
    const col = box?.querySelector(`[data-col="${id}"]`)
    if (!col) return
    const a = box.getBoundingClientRect()
    const c = col.getBoundingClientRect()
    const rtl = getComputedStyle(box).direction === 'rtl'
    box.scrollTo({ left: box.scrollLeft + (rtl ? c.right - a.right + 16 : c.left - a.left - 16), behavior: 'instant' })
  }, [])

  useEarly(() => {
    const phone = window.matchMedia('(max-width: 640px)')
    const box = area.current
    const tabBar = box.previousElementSibling
    if (shared) return
    let timer = 0
    let current = ''
    // the page is as tall as the column in view, not as the tallest one
    const fit = () => {
      if (!phone.matches) {
        box.style.height = ''
        return
      }
      const col = box.querySelector(`[data-col="${current}"]`)
      if (col) box.style.height = `${col.offsetHeight + 28}px`
    }
    const settle = () => {
      if (!phone.matches) return fit()
      const a = box.getBoundingClientRect()
      const rtl = getComputedStyle(box).direction === 'rtl'
      const gap = (el) => {
        const r = el.getBoundingClientRect()
        return Math.abs(rtl ? a.right - r.right - 16 : r.left - a.left - 16)
      }
      const near = [...box.querySelectorAll('[data-col]')].sort((x, y) => gap(x) - gap(y))[0]
      if (!near) return
      const changed = current && near.dataset.col !== current
      current = near.dataset.col
      setActive(current)
      fit()
      const tab = tabBar.children[[...box.querySelectorAll('[data-col]')].indexOf(near)].getBoundingClientRect()
      const bar = tabBar.getBoundingClientRect()
      if (tab.left < bar.left + 8) tabBar.scrollLeft += tab.left - bar.left - 8
      else if (tab.right > bar.right - 8) tabBar.scrollLeft += Math.min(tab.right - bar.right + 8, tab.left - bar.left - 8)
      // a new column is read from its top
      const tabs = tabBar.getBoundingClientRect()
      const top = box.getBoundingClientRect().top - tabs.height
      if (changed && top < -1) window.scrollBy({ top, behavior: 'instant' })
    }
    const scroll = () => {
      clearTimeout(timer)
      timer = setTimeout(settle, 90)
    }
    if (phone.matches) go(back.current ? PICKS : group === 'time' ? 'now' : view.columns[0].id)
    back.current = false
    settle()
    const watch = new ResizeObserver(fit)
    box.querySelectorAll('[data-col]').forEach((el) => watch.observe(el))
    box.addEventListener('scroll', scroll, { passive: true })
    phone.addEventListener('change', settle)
    return () => {
      clearTimeout(timer)
      watch.disconnect()
      box.removeEventListener('scroll', scroll)
      phone.removeEventListener('change', settle)
    }
  }, [group, view, shared, go])

  // ---------- drawing ----------

  // the opening deal: every card in sight leaves the stack at its own moment, oldest first
  const inSight = new Set(columns.flatMap((c) => (c.id === PICKS ? lists[c.id] : lists[c.id].slice(0, SHOWN))))
  const deal = m.deal.filter((id) => inSight.has(id))
  const step = Math.min(110, 700 / Math.max(1, deal.length))
  const momentOf = (id) => Math.round(220 + Math.max(0, deal.indexOf(id)) * step)

  const legend = m.legend.find((a) => a.id === lit)
  const skill = legend && (
    <>
      <b>{legend.name}</b>
      {legend.keywords.length > 0 && <>: {legend.keywords.join(', ')}</>}. {legend.count ? `On ${cardsOf(legend.count)}.` : 'On no card.'}
    </>
  )
  const light = (id) => {
    setSaid('')
    setLit(lit === id ? null : id)
  }
  const role = [m.label, m.where].filter(Boolean).join(', ')
  const views = Object.entries(m.views)
  // one heading that needs two lines gives every heading two, so that the trays stay level
  const tall = view.columns.some((c) => c.title.length > (view.columns.length > 3 ? 16 : 22))

  const column = (c) => {
    const ids = lists[c.id]
    const shown = c.id === PICKS || all[c.id] ? ids.length : SHOWN
    const cards = ids.map((id) => m.cards[id])
    const years = span(cards)
    const aimed = target?.col === c.id
    return (
      <section key={c.id} className={s.col} data-col={c.id} data-aimed={aimed || undefined} data-bare={!ids.length || undefined} aria-labelledby={`col-${c.id}`}>
        <header className={s.colHead}>
          <h2 id={`col-${c.id}`}>{c.title}</h2>
          <p>{[years, ids.length > 0 && cardsOf(ids.length)].filter(Boolean).join(', ')}</p>
        </header>
        <div className={s.tray}>
          <div className={s.scroll} data-scroll>
            {ids.length > 0 && (
              <ol className={s.list} aria-labelledby={`col-${c.id}`}>
                {cards.map((card, i) => (
                  <Card
                    key={card.id}
                    card={card}
                    open={Boolean(open[card.id])}
                    menu={menu === card.id}
                    places={columns.filter((x) => x.id !== c.id)}
                    lit={lit}
                    lifted={target?.id === card.id}
                    mark={aimed && target.mark?.id === card.id ? target.mark.side : ''}
                    moving={moving?.id === card.id}
                    landed={landed === card.id}
                    older={i >= shown}
                    delay={momentOf(card.id)}
                    colorOf={colorOf}
                    on={on}
                  />
                ))}
              </ol>
            )}
            {ids.length > shown && (
              <button type="button" className={s.older} onClick={() => setAll((a) => ({ ...a, [c.id]: true }))}>
                Show {ids.length - shown} older
              </button>
            )}
            {c.id === PICKS ? (
              <div className={s.spaces} data-first={!ids.length || undefined}>
                <p>{ids.length ? 'Room for more.' : 'Put the cards worth keeping here.'}</p>
                {(ids.length ? [1] : [1, 2, 3, 4, 5, 6]).map((n) => (
                  <i key={n} aria-hidden="true">
                    {ids.length + n}
                  </i>
                ))}
              </div>
            ) : (
              !ids.length && <p className={s.none}>No cards here.</p>
            )}
          </div>
          {c.id === PICKS && picks.length > 0 && (
            <button
              type="button"
              className={s.solid}
              onClick={() => {
                window.location.hash = hash
              }}
            >
              Make a one-page summary
            </button>
          )}
        </div>
      </section>
    )
  }

  return (
    <div ref={root} className={`${s.root} ${sans.variable} ${mono.variable}`} dir={m.direction} style={style} data-dealing={dealing || undefined} data-summary={shared || undefined} data-tall={tall || undefined} data-many={view.columns.length > 4 || undefined}>
      <noscript>
        <style dangerouslySetInnerHTML={{ __html: `.${s.story}{display:block!important}.${s.slot}{display:block!important}.${s.face}{display:block!important;-webkit-line-clamp:none!important}.${s.controls},.${s.hint},.${s.tabs},.${s.foot},.${s.grip},.${s.older},.${s.plus},.${s.col}[data-bare][data-col="picks"]{display:none!important}.${s.label}{display:block!important}.${s.head}{align-items:start!important}` }} />
      </noscript>

      <div className={s.board}>
        <header className={s.head}>
          <div className={s.who}>
            <h1 data-long={m.name.length > 24 || undefined}>{m.name}</h1>
            {role && <p>{role}</p>}
          </div>
          <p className={s.hint} data-said={said ? (said.startsWith('Grouped') ? 'grouped' : 'moved') : undefined} role="status">
            {said || skill || (
              <>
                <span className={s.byHand}>Pick up a card and put it where you like.</span>
                <span className={s.byButton}>Move the cards where you like.</span> Keep the ones that matter to you in {m.picksTitle}.
              </>
            )}
          </p>
          <div className={s.controls}>
            {views.length > 1 && (
              <div className={s.switch} role="group" aria-label="Group the board by">
                <span aria-hidden="true">Group by</span>
                {views.map(([k, v]) => (
                  <button key={k} type="button" aria-pressed={group === k} onClick={() => regroup(k)}>
                    {v.name}
                  </button>
                ))}
              </div>
            )}
            {m.legend.length > 0 && (
              <div className={s.legend} role="group" aria-label="Show the cards with a label">
                {m.legend.map((a) => (
                  <button key={a.id} type="button" aria-pressed={lit === a.id} onClick={() => light(a.id)}>
                    <span className={s.label} style={{ '--c': colorOf(a.id) }}>
                      {a.name}
                    </span>
                  </button>
                ))}
              </div>
            )}
            {touched && (
              <button type="button" className={s.plain} onClick={() => regroup(group, [])}>
                Start over
              </button>
            )}
          </div>
          {skill && <p className={s.about}>{skill}</p>}
          {m.legend.some((a) => a.keywords.length) && (
            <noscript>
              <ul className={s.plainSkills}>
                {m.legend.map((a) => (
                  <li key={a.id}>
                    {a.name}: {a.keywords.join(', ')}
                  </li>
                ))}
              </ul>
            </noscript>
          )}
        </header>

        <nav className={s.tabs} aria-label="Columns">
          {columns.map((c) => (
            <button key={c.id} type="button" aria-current={active === c.id || undefined} onClick={() => go(c.id)}>
              {c.title} <span>{lists[c.id].length}</span>
            </button>
          ))}
        </nav>

        <main ref={area} className={s.area}>
          <div className={s.trays} data-trays>
            {columns.slice(0, -1).map(column)}
          </div>
          {column(columns[columns.length - 1])}
          {dealing && (
            <div className={s.stack} aria-hidden="true">
              {[...deal].reverse().map((id) => (
                <div key={id} data-kind={m.cards[id].kind} style={{ '--at': `${momentOf(id)}ms`, '--i': deal.indexOf(id) }}>
                  <span>{m.cards[id].no || m.cards[id].tag}</span>
                  <b>{m.cards[id].title}</b>
                </div>
              ))}
            </div>
          )}
        </main>
      </div>

      {shared && <Summary m={m} cards={picks.map((id) => m.cards[id])} link={typeof window === 'undefined' ? '' : window.location.href.split('#')[0] + hash} colorOf={colorOf} onClose={close} />}
    </div>
  )
}
