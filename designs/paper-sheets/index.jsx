import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { fontVars } from './fonts'
import { model } from './sheets'
import { Item, Name, Part, When } from './Parts'
import View from './View'
import s from './paper-sheets.module.css'

// Before the scripts run a strip is a link to its section further down the page; after, it is a button.
function Press({ live, to, ...rest }) {
  return live ? <button type="button" aria-haspopup="dialog" {...rest} /> : <a href={`#${to}`} {...rest} />
}

// Where a press landed. The keyboard has no place, so the sheet then opens evenly from its middle.
const spot = (e) => (e.detail > 0 || e.clientX || e.clientY ? [e.clientX, e.clientY] : null)

export default function PaperSheets({ resume, settings }) {
  const m = useMemo(() => model(resume, settings), [resume, settings])
  const ids = useMemo(() => m.sheets.map((x) => x.id), [m])
  const [order, setOrder] = useState(ids)
  const [live, setLive] = useState(false)
  const [dealing, setDealing] = useState(settings?.deal !== false)
  const [read, setRead] = useState([])
  // at most two: a sheet, and one smaller piece of paper from it
  const [stack, setStack] = useState([])
  const [closing, setClosing] = useState(null)
  const root = useRef(null)
  const refocus = useRef(null)

  const pile = order.length === ids.length && order.every((id) => ids.includes(id)) ? order : ids
  const sheets = pile.map((id) => m.sheets.find((x) => x.id === id))
  const top = stack[stack.length - 1]

  useEffect(() => {
    setLive(true)
    const timer = setTimeout(() => setDealing(false), 2600)
    const before = document.body.style.background
    document.body.style.background = m.table
    return () => {
      clearTimeout(timer)
      document.body.style.background = before
    }
  }, [m.table])

  // The paper a view grows from, and the part of it that shows.
  const origin = (view) => {
    const find = (q) => root.current?.querySelector(q)
    if (view.item) {
      const el = find(`[data-key="${view.item.key}"]`)
      return el && { el, label: el.querySelector('[data-label]') }
    }
    const el = find(`[data-sheet="${view.sheet.id}"]`)
    if (!el) return null
    const label = el.querySelector('[data-label]')
    if (view.sheet.id === 'contact') {
      const tuck = parseFloat(getComputedStyle(el).getPropertyValue('--tuck')) || 0
      return { el, label, hidden: m.rtl ? { right: tuck } : { left: tuck } }
    }
    if (el.dataset.slot !== '0') return { el, label, hidden: { top: el.offsetHeight - el.querySelector('[data-strip]').offsetHeight } }
    if (view.sheet.id === 'about') return { el, label: el.querySelector('h1'), target: 'name' }
    return { el, label }
  }

  const show = (view) => {
    if (closing) return
    setDealing(false)
    setStack((now) => [...now, view])
  }
  const openItem = (item, e) => show({ key: item.key, item, touch: spot(e) })

  const back = useCallback(() => {
    if (!top || closing) return
    // a sheet that has been read goes to the bottom of the pile
    if (top.sheet && top.sheet.id !== 'contact') {
      setOrder([...pile.filter((id) => id !== top.sheet.id), top.sheet.id])
      setRead((r) => [...new Set([...r, top.sheet.id])])
    }
    setClosing(top.key)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [top, closing, order])

  const closed = () => {
    refocus.current = top?.item ? `[data-key="${top.item.key}"]` : `[data-sheet="${top?.sheet.id}"] button`
    setStack((now) => now.slice(0, -1))
    setClosing(null)
  }
  useLayoutEffect(() => {
    if (!refocus.current) return
    root.current?.querySelector(refocus.current)?.focus({ preventScroll: true })
    refocus.current = null
  }, [stack])

  const everything = [...m.sheets.filter((x) => x.opens), ...(m.contact ? [m.contact] : [])]
  const n = sheets.length

  return (
    <div
      ref={root}
      className={`${s.table} ${fontVars}`}
      dir={m.rtl ? 'rtl' : 'ltr'}
      data-dealing={dealing || undefined}
      data-live={live || undefined}
      style={{ '--table': m.table, '--n': n, '--flip': m.rtl ? -1 : 1 }}
    >
      <main className={m.contact ? `${s.desk} ${s.hasTab}` : s.desk} inert={stack.length > 0}>
        <ul className={s.pile}>
          {sheets.map((x, i) => (
            <li
              key={x.id}
              className={`${s.sheet} ${s[`slot${i}`]} ${x.opens ? s.canOpen : ''}`}
              data-sheet={x.id}
              data-slot={i}
              style={{ ...x.tone, ...x.band, '--i': i }}
            >
              {x.opens && (
                <Press
                  live={live}
                  to={x.id}
                  className={s.press}
                  aria-label={[x.id === 'about' ? `${x.label} ${m.name}` : `${x.label}, ${x.note}`, read.includes(x.id) && 'read'].filter(Boolean).join(', ')}
                  onClick={(e) => live && show({ key: x.id, sheet: x, touch: spot(e) })}
                />
              )}
              {x.id === 'about' ? (
                <div className={s.front} data-face>
                  <Name as="h1" text={m.name} data-travels />
                  {m.line && (
                    <p className={s.line} dir="auto">
                      {m.line}
                    </p>
                  )}
                </div>
              ) : (
                <div className={s.face} data-face aria-hidden="true">
                  {x.face.big.map((t, k) => (
                    <p key={k} className={x.face.big.length > 1 ? s.several : s.single} dir="auto">
                      {t}
                    </p>
                  ))}
                  {(x.face.small || x.face.when) && (
                    <p className={s.small}>
                      {x.face.small && <span dir="auto">{x.face.small}</span>}
                      {x.face.when && <When className={s.since}>{x.face.when}</When>}
                    </p>
                  )}
                </div>
              )}
              <div className={s.strip} data-strip aria-hidden="true">
                {x.band && <span className={s.stripBand} data-strip-band data-travels />}
                <span className={s.label} data-label data-travels>
                  {x.label}
                </span>
                <span className={s.note} dir={x.id === 'about' ? 'auto' : 'ltr'}>
                  {x.note}
                </span>
              </div>
            </li>
          ))}
        </ul>
        {m.contact && (
          <div className={s.tab} data-sheet="contact" style={m.contact.tone}>
            <Press live={live} to="contact" className={s.press} aria-label={m.contact.label} onClick={(e) => live && show({ key: 'contact', sheet: m.contact, touch: spot(e) })} />
            <span className={s.tabLabel} data-label data-travels aria-hidden="true">
              {m.contact.label}
            </span>
          </div>
        )}
      </main>

      {/* Every sheet lying open, in order: the page when scripts fail, and what is printed. */}
      <div className={s.plain}>
        {everything.map((x) => (
          <section key={x.id} id={x.id} style={{ ...x.tone, ...x.band }} className={x.band ? s.bandedSection : undefined}>
            <h2 className={s.plainTitle}>{x.label}</h2>
            <Part sheet={x} name={m.name} />
          </section>
        ))}
      </div>

      {stack.map((v, i) => (
        <View
          key={v.key}
          title={v.item ? v.item.title : v.sheet.label}
          tone={v.item ? v.item.tone : v.sheet.tone}
          band={v.sheet?.band}
          inner={Boolean(v.item)}
          from={() => origin(v)}
          touch={v.touch}
          rtl={m.rtl}
          closing={closing === v.key}
          covered={i < stack.length - 1}
          onBack={back}
          onClosed={closed}
        >
          {v.item ? (
            <div className={`${s.body} ${s.fill}`} data-rest>
              <Item item={v.item} />
            </div>
          ) : (
            <Part sheet={v.sheet} name={m.name} open={openItem} />
          )}
        </View>
      ))}
    </div>
  )
}
