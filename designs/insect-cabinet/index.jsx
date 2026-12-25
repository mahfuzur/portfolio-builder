import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { plainUrl } from '../../lib/format'
import { fonts } from './fonts'
import { model } from './model'
import { Drawings, Ghost, Grain, Knob, Specimen, Wallpaper } from './Specimen'
import s from './cabinet.module.css'

const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i
const COLOURS = ['wood', 'shadow', 'lining', 'brass', 'ink', 'green']
const useBeforePaint = typeof window === 'undefined' ? useEffect : useLayoutEffect

const press = (e) => {
  if (e.key !== ' ') return
  e.preventDefault()
  e.currentTarget.click()
}

function Front({ m, paper, live, linkRef }) {
  // a cabinet has two drawers at least: a spare one is a plain front with a knob
  const spare = Math.max(0, 2 - m.drawers.length)
  return (
    <section id="cabinet" className={s.front} style={{ '--n': m.drawers.length + spare }}>
      {paper && <Wallpaper edges={m.paper} />}
      <div className={s.top}>
        <header className={s.plate} style={{ '--one': m.size.one, '--two': m.size.two }} data-short={m.size.one <= 17 ? '' : undefined}>
          <i /><i /><i /><i />
          <h1 dir="auto">{m.name}</h1>
          {(m.label || m.where) && (
            <p>
              {m.label && <span dir="auto">{m.label}</span>}
              {m.where && <span dir="auto">{m.where}</span>}
            </p>
          )}
        </header>
        {m.card &&
          (m.card.back ? (
            <a className={s.propped} href="#about" ref={linkRef('about')} role={live ? 'button' : undefined} aria-expanded={live ? false : undefined} onKeyDown={live ? press : undefined}>
              <span dir="auto">{m.card.front}</span>
              <em>Turn the card over</em>
            </a>
          ) : (
            <p className={s.propped}>
              <span dir="auto">{m.card.front}</span>
            </p>
          ))}
      </div>

      <div className={s.case}>
        <div className={s.slab} />
        <ul className={s.drawers}>
          {m.drawers.map((d) => (
            <li key={d.id}>
              <a className={s.drawer} href={`#${d.id}`} ref={linkRef(d.id)} role={live ? 'button' : undefined} aria-expanded={live ? false : undefined} onKeyDown={live ? press : undefined}>
                <Grain seed={d.id} />
                <span className={s.holder}>
                  <span className={s.typed}>
                    <span className={s.title} dir="auto">
                      {d.title}
                      {d.numeral && ` ${d.numeral}`}
                    </span>
                    <span className={s.count}>
                      <bdi dir="ltr">
                        {d.count}
                        {d.when && `, ${d.when}`}
                      </bdi>
                    </span>
                  </span>
                  <span className={s.minis} data-kind={d.kind}>
                    {d.kind === 'slip' ? <Ghost edge={m.ghost} /> : minis(d).map((x) => <Specimen key={x.drawing.id} drawing={x.drawing} pinned={false} />)}
                  </span>
                </span>
                <Knob />
              </a>
            </li>
          ))}
          {Array.from({ length: spare }, (_, i) => (
            <li key={`spare-${i}`} className={s.drawer} data-spare="" aria-hidden="true">
              <Grain seed={`spare ${i}`} />
              <Knob />
            </li>
          ))}
        </ul>
        <div className={s.plinth}>
          <Grain seed="plinth" lines={6} />
        </div>
      </div>
      <div className={s.floor} />
    </section>
  )
}

// The few printed on the drawer's card: one of each family first.
function minis(d) {
  const firsts = d.items.filter((x, i) => d.items.findIndex((y) => y.family === x.family) === i)
  return [...firsts, ...d.items.filter((x) => !firsts.includes(x))].slice(0, d.kind === 'mite' ? 7 : 5)
}

// The three labels of one specimen at reading size.
function Labels({ item, go }) {
  const { what, whatMore, where, url, results, notes, kin, skill } = item
  return (
    <div className={s.labels}>
      <div className={s.slip}>
        <h3 dir="auto">{what}</h3>
        {whatMore.map((t, i) => (
          <p key={i} dir="auto">{t}</p>
        ))}
      </div>
      {(where.length > 0 || url) && (
        <div className={s.slip}>
          {where.map((t, i) => (
            <p key={i} dir="auto">{t}</p>
          ))}
          {url && (
            <p>
              <a href={url}>{plainUrl(url)}</a>
            </p>
          )}
        </div>
      )}
      {(results.length > 0 || notes.length > 0) && (
        <div className={s.slip}>
          {notes.map((t, i) => (
            <p key={i} dir="auto">{t}</p>
          ))}
          {results.length > 0 && (
            <ul>
              {results.map((t, i) => (
                <li key={i} dir="auto">{t}</li>
              ))}
            </ul>
          )}
        </div>
      )}
      {go && kin.length > 0 && (
        <div className={s.kin}>
          <h4>{skill ? 'Named on the labels of' : 'Same pattern'}</h4>
          <ul>
            {kin.map((k) => (
              <li key={`${k.to}-${k.i}`}>
                <button type="button" onClick={() => go(k.to, k.i)}>
                  <Specimen drawing={k.drawing} pinned={false} />
                  <span dir="auto">
                    {k.what}
                    {k.where && <small>{k.where}</small>}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}

function Compartment({ item, i, chosen, active, live, onChoose, onFocus }) {
  const inner = (
    <>
      <Specimen drawing={item.drawing} />
      {live ? (
        <>
          <span className={s.sr}>{item.spoken}</span>
          <span className={s.tiny} aria-hidden="true">
            {item.tiny.map((t, n) => (
              <span key={n} dir="auto">{t}</span>
            ))}
          </span>
        </>
      ) : (
        <Labels item={item} />
      )}
    </>
  )
  if (!live) return <div className={s.cell}>{inner}</div>
  return (
    <button type="button" className={s.cell} data-at={i} tabIndex={active ? 0 : -1} aria-current={chosen || undefined} onClick={() => onChoose(i)} onFocus={() => onFocus(i)}>
      {inner}
    </button>
  )
}

// The drawer's own front, seen from above: the neighbours on either side and the knob that shuts it.
function Rail({ d, drawers, live }) {
  const at = drawers.indexOf(d)
  const to = (x, way) =>
    x ? (
      <a href={`#${x.id}`} data-way={way}>
        <span className={s.sr}>{way === 'up' ? 'Drawer above: ' : 'Drawer below: '}</span>
        <span dir="auto">
          {x.title}
          {x.numeral && ` ${x.numeral}`}
        </span>
      </a>
    ) : (
      <span />
    )
  return (
    <nav className={s.rail} aria-label="Drawers">
      {to(drawers[at - 1], 'up')}
      <a className={s.shut} href="#cabinet" role={live ? 'button' : undefined} aria-expanded={live ? true : undefined} onKeyDown={live ? press : undefined}>
        <Knob />
        <span>
          Shut<span className={s.sr}> the {d.title} drawer</span>
        </span>
      </a>
      {to(drawers[at + 1], 'down')}
    </nav>
  )
}

function Tray({ d, m, live, open, chosen, choose, dismiss, go, phone, boxRef, panelRef }) {
  const { items } = d
  const [active, setActive] = useState(0)
  const at = chosen ?? 0
  const sheet = phone && chosen !== undefined
  const big = items.length <= 6 // up to six specimens get a double compartment each
  const across = big ? 3 : 6
  const pad = (n) => (n - (items.length % n)) % n
  const series = d.kind === 'mite' ? items.reduce((out, item, i) => {
    const last = out[out.length - 1]
    if (last && last.group === item.group) last.list.push([item, i])
    else out.push({ group: item.group, name: item.groupName, list: [[item, i]] })
    return out
  }, []) : null

  const onKeyDown = (e) => {
    const cells = [...e.currentTarget.querySelectorAll('[data-at]')]
    const from = cells.indexOf(document.activeElement)
    if (from < 0 || e.altKey || e.ctrlKey || e.metaKey) return
    const back = m.rtl ? 'ArrowRight' : 'ArrowLeft'
    const on = m.rtl ? 'ArrowLeft' : 'ArrowRight'
    let next
    if (e.key === on) next = cells[from + 1]
    else if (e.key === back) next = cells[from - 1]
    else if (e.key === 'Home') next = cells[0]
    else if (e.key === 'End') next = cells[cells.length - 1]
    else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      // the nearest compartment of the next row, whatever the width of the tray
      const down = e.key === 'ArrowDown' ? 1 : -1
      const box = cells[from].getBoundingClientRect()
      const mid = box.left + box.width / 2
      let best = Infinity
      for (const c of cells) {
        const b = c.getBoundingClientRect()
        const dy = (b.top - box.top) * down
        if (dy < 8) continue
        const far = dy * 10 + Math.abs(b.left + b.width / 2 - mid)
        if (far < best) [best, next] = [far, c]
      }
    } else return
    e.preventDefault()
    next?.focus()
  }

  const cell = (item, i) => <Compartment item={item} i={i} chosen={chosen === i || (chosen === undefined && i === 0 && !phone)} active={active === i} live={live} onChoose={(n) => choose(d.id, n)} onFocus={setActive} />
  const name = `${d.title}${d.numeral ? ` ${d.numeral}` : ''}`

  return (
    <section id={d.id} className={s.tray} hidden={live && !open} aria-labelledby={`${d.id}-title`} data-kind={d.kind} data-few={live && big && d.kind !== 'mite' ? '' : undefined}>
      <div className={s.box} inert={sheet || undefined} ref={open ? boxRef : undefined}>
        <header className={s.head}>
          <h2 id={`${d.id}-title`} dir="auto">{name}</h2>
          <p>
            <bdi dir="ltr">{d.kind === 'slip' ? 'Where enquiries should be sent.' : d.note}</bdi>
          </p>
        </header>
        <div className={s.wood}>
          <div className={s.lining}>
            {d.kind === 'slip' ? (
              <Loan d={d} m={m} />
            ) : series ? (
              <ul className={s.series} onKeyDown={live ? onKeyDown : undefined} aria-label={name}>
                {series.map((g, gi) => (
                  <li key={gi} data-plain={g.name ? undefined : ''}>
                    {g.name && <h3 dir="auto">{g.name}</h3>}
                    <ul>
                      {g.list.map(([item, i]) => (
                        <li key={i}>{cell(item, i)}</li>
                      ))}
                    </ul>
                  </li>
                ))}
              </ul>
            ) : (
              <ul className={s.grid} data-one={live && items.length <= 3 ? '' : undefined} data-rows={Math.ceil(items.length / across)} onKeyDown={live ? onKeyDown : undefined} aria-label={name}>
                {items.map((item, i) => (
                  <li key={i} data-kin={items[i + 1]?.family === item.family ? '' : undefined}>
                    {cell(item, i)}
                  </li>
                ))}
                {Array.from({ length: pad(across) }, (_, i) => (
                  <li key={`empty-${i}`} className={s.empty} data-wide={i >= pad(3) ? '' : undefined} aria-hidden="true" />
                ))}
              </ul>
            )}
            <div className={s.glass} />
          </div>
          <Rail d={d} drawers={m.drawers} live={live} />
        </div>
      </div>

      {live && items.length > 0 && (
        <aside
          className={s.panel}
          ref={open ? panelRef : undefined}
          data-up={sheet ? '' : undefined}
          role={sheet ? 'dialog' : undefined}
          aria-modal={sheet || undefined}
          aria-label="Labels"
          tabIndex={-1}
        >
          <button type="button" className={s.dismiss} onClick={dismiss}>
            Put back
          </button>
          <Specimen key={at} drawing={items[at].drawing} />
          <Labels item={items[at]} go={go} />
        </aside>
      )}
    </section>
  )
}

function Loan({ d, m }) {
  return (
    <div className={s.loan}>
      <div className={s.form}>
        <h3>Loan slip</h3>
        <p className={s.from}>
          <span>From the cabinet of</span> <bdi>{m.name}</bdi>
        </p>
        <dl>
          {d.contact.map((c, i) => (
            <div key={i}>
              <dt dir="auto">{c.name}</dt>
              <dd>
                <a href={c.href} dir="ltr">{c.text}</a>
              </dd>
            </div>
          ))}
        </dl>
      </div>
      <div className={s.room}>
        <Ghost edge={m.ghost} />
        <div className={s.slip}>
          <h3>{d.next ? 'Room kept for' : 'Room for one more'}</h3>
          {d.next && <p dir="auto">{d.next}</p>}
        </div>
      </div>
    </div>
  )
}

function Reverse({ m, live, open, backRef }) {
  return (
    <section id="about" className={s.reverse} hidden={live && !open} aria-labelledby="about-title">
      <div className={s.card}>
        <h2 id="about-title" ref={backRef} tabIndex={-1} dir="auto">{m.name}</h2>
        <div className={s.lines}>
          {m.card.back.map((part, i) => (
            <div key={i} data-lead={part.head ? undefined : ''} data-long={part.text.join('').length > 420 ? '' : undefined}>
              {part.head && <h3>{part.head}</h3>}
              {part.text.map((t, n) => (
                <p key={n} dir="auto">{t}</p>
              ))}
            </div>
          ))}
        </div>
        <a className={s.turn} href="#cabinet" role={live ? 'button' : undefined} aria-expanded={live ? true : undefined} onKeyDown={live ? press : undefined}>
          Turn the card back
        </a>
      </div>
    </section>
  )
}

export default function InsectCabinet({ resume, settings }) {
  const m = useMemo(() => model(resume, settings), [resume, settings])
  const [live, setLive] = useState(false) // until scripts run, every drawer lies open below the cabinet
  const [view, setView] = useState('cabinet')
  const [chosen, setChosen] = useState({})
  const [phone, setPhone] = useState(false)
  const root = useRef(null)
  const links = useRef({})
  const box = useRef(null)
  const panel = useRef(null)
  const back = useRef(null)
  const moved = useRef(false) // true once the visitor has opened or shut something: only then does focus move
  const was = useRef('cabinet')

  const views = useMemo(() => new Set([...m.drawers.map((d) => d.id), ...(m.card?.back ? ['about'] : [])]), [m])

  useBeforePaint(() => {
    const read = () => {
      const id = decodeURIComponent(window.location.hash.slice(1))
      setView(views.has(id) ? id : 'cabinet')
    }
    const onHash = () => {
      moved.current = true
      read()
    }
    read()
    setLive(true)
    const narrow = window.matchMedia('(max-width: 639px)')
    const size = () => setPhone(narrow.matches)
    size()
    narrow.addEventListener('change', size)
    window.addEventListener('hashchange', onHash)
    return () => {
      narrow.removeEventListener('change', size)
      window.removeEventListener('hashchange', onHash)
    }
  }, [views])

  // one cut from the cabinet to a tray and back
  useBeforePaint(() => {
    if (!live) return
    const left = was.current
    was.current = view
    if (!moved.current || left === view) return
    window.scrollTo(0, 0)
    if (view === 'cabinet') links.current[left]?.focus()
    else if (view === 'about') back.current?.focus({ preventScroll: true })
    else if (chosen[view] !== undefined && phone) panel.current?.focus({ preventScroll: true })
    else (box.current?.querySelector(`[data-at="${chosen[view] ?? 0}"]`) || box.current?.querySelector('dl a'))?.focus({ preventScroll: true })
    // only a change of view moves the focus, not a change of specimen
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view, live])

  const choose = useCallback((id, i) => {
    setChosen((c) => ({ ...c, [id]: i }))
  }, [])
  // the labels must be in sight: the sheet takes the focus on a phone, elsewhere the page moves if it has to
  const now = chosen[view]
  useEffect(() => {
    if (now === undefined || !panel.current) return
    if (phone) {
      panel.current.scrollTop = 0
      panel.current.focus({ preventScroll: true })
    } else {
      const r = panel.current.getBoundingClientRect()
      if (r.top > window.innerHeight - 160) panel.current.scrollIntoView({ block: 'end' })
    }
  }, [now, phone])

  const dismiss = useCallback(() => {
    const i = chosen[view]
    setChosen((c) => ({ ...c, [view]: undefined }))
    // after the tray can be reached again
    setTimeout(() => box.current?.querySelector(`[data-at="${i ?? 0}"]`)?.focus({ preventScroll: true }), 0)
  }, [chosen, view])

  const go = useCallback((id, i) => {
    setChosen((c) => (id === view ? { ...c, [id]: i } : { ...c, [view]: undefined, [id]: i }))
    if (id !== view) window.location.hash = id
  }, [view])

  useEffect(() => {
    const onKey = (e) => {
      if (e.key !== 'Escape' || view === 'cabinet') return
      if (phone && chosen[view] !== undefined) dismiss()
      else window.location.hash = 'cabinet'
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [view, phone, chosen, dismiss])

  // the page behind takes the colour of the wall
  useEffect(() => {
    const before = document.body.style.background
    document.body.style.background = getComputedStyle(root.current).getPropertyValue('--wall')
    return () => {
      document.body.style.background = before
    }
  }, [settings])

  const style = {}
  for (const k of COLOURS) if (HEX.test(settings?.colors?.[k] || '')) style[`--${k}`] = settings.colors[k]
  const linkRef = (id) => (el) => {
    links.current[id] = el
  }

  return (
    <main ref={root} className={`${s.root} ${fonts}`} style={style} dir={m.rtl ? 'rtl' : 'ltr'} data-live={live ? '' : undefined} data-view={view}>
      <Drawings list={m.drawings} />
      <div hidden={live && view !== 'cabinet'}>
        <Front m={m} paper={settings?.wallpaper !== false} live={live} linkRef={linkRef} />
      </div>
      {m.card?.back && <Reverse m={m} live={live} open={view === 'about'} backRef={back} />}
      {m.drawers.map((d) => (
        <Tray key={d.id} d={d} m={m} live={live} open={view === d.id} chosen={chosen[d.id]} choose={choose} dismiss={dismiss} go={go} phone={phone} boxRef={box} panelRef={panel} />
      ))}
    </main>
  )
}
