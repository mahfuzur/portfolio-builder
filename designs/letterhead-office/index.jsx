import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { fontVars } from './fonts'
import { isShort, makeDesk, sheets } from './memos'
import Memo from './Memo'
import { InkFilter } from './Stamp'
import Tools from './Tools'
import { useDesk } from './useDesk'
import s from './letterhead.module.css'

const useBrowserLayout = typeof window === 'undefined' ? useEffect : useLayoutEffect
const HEX = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i
const COLORS = ['desk', 'blotter', 'paper', 'ink', 'stamp', 'carbon']
const BAND = 15 // a pile thicker than this gets a band with its count
const FOOT = 74 // the foot of a sheet, kept free of typing
const TYPE = { cpl: 45, room: 16.4 } // before the size of the desk is known

export default function LetterheadOffice({ resume, settings }) {
  const { memos, head, rtl } = useMemo(() => makeDesk(resume, settings), [resume, settings])
  const count = memos.length
  const root = useRef(null)
  const [turned, setTurned] = useState({})
  const [today, setToday] = useState('')

  const say = useCallback(
    (i) => {
      const m = memos[i]
      return `Memo ${i + 1} of ${count}. To: ${m.to}. From: ${m.from}. ${m.date ? `Date: ${m.date}. ` : ''}Re: ${m.re}.`
    },
    [memos, count]
  )
  const desk = useDesk({ count, rtl, say })
  const { g, view, els } = desk
  const live = Boolean(g)
  const type = g?.type || TYPE
  const [trim, setTrim] = useState({})
  const [fonts, setFonts] = useState(0)
  const pages = useMemo(() => memos.map((m, i) => sheets(m, type, trim[i])), [memos, type.cpl, type.room, trim])

  // The split into sheets is first worked out by counting letters. Then the real sheets are measured, and one
  // whose text runs into the foot, where the stamp and the pencil notes go, hands lines on to the next sheet.
  useBrowserLayout(() => setTrim({}), [type.cpl, type.room, fonts])
  useBrowserLayout(() => {
    if (!g) return
    const more = {}
    els.current.forEach((el, i) => {
      const body = el?.querySelector(`.${s.body}`)
      if (!body) return
      const over = body.offsetTop + body.offsetHeight - (g.sheet.h - (memos[i].kind === 'phone' && pages[i].length === 1 ? 24 : FOOT))
      if (over > 0 && (trim[i] || 0) < type.room) more[i] = (trim[i] || 0) + Math.max(1, Math.floor(over / 23))
      const page = el.querySelector(`.${s.page}[data-front]`)
      if (page.scrollHeight > page.clientHeight + 30) el.dataset.long = ''
      else delete el.dataset.long
    })
    if (Object.keys(more).length) setTrim((t) => ({ ...t, ...more }))
    else desk.remeasure()
  }, [g, trim, fonts, turned])

  const colors = {}
  for (const k of COLORS) if (HEX.test(settings?.colors?.[k] || '')) colors[`--${k}`] = settings.colors[k]

  // the page behind the desk takes the desk's colour, so nothing else shows when it is pulled past its end
  useEffect(() => {
    const before = document.body.style.background
    document.body.style.background = getComputedStyle(root.current).getPropertyValue('--desk')
    return () => {
      document.body.style.background = before
    }
  }, [settings])

  // the date stamp says when this visitor received the introduction
  useEffect(() => {
    setToday(new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }))
  }, [])

  // sheets are measured once more when the typewriter face has arrived
  useEffect(() => {
    let on = true
    document.fonts?.ready.then(() => on && setFonts(1))
    return () => {
      on = false
    }
  }, [])
  const left = count - view.dealt.length
  const phone = g?.mode === 'phone'
  // the band is as long as the longest sheet still in the pile
  const thick = memos.some((m, i) => i >= view.dealt.length && ['intro', 'memo', 'carbon'].includes(m.kind) && !isShort(m, type)) ? 1 : 0.64
  const out = desk.paged ? Math.max(0, view.dealt.length - 1) : 0
  const pile = g && {
    left: g.pile.x - (g.sheet.w * g.desk) / 2,
    top: g.pile.y - (g.sheet.h * g.desk) / 2,
    width: g.sheet.w * g.desk,
    height: Math.min(g.sheet.h * g.desk, g.H - g.pile.y + (g.sheet.h * g.desk) / 2 - 4),
  }
  const hint = phone ? 'Swipe up for the next one.' : 'The rest is in the pile. Flick a sheet across.'

  return (
    <div
      ref={root}
      className={`${s.desk} ${fontVars}`}
      data-live={live ? '' : undefined}
      data-mode={g?.mode}
      data-low={phone && g.sheet.h < 540 ? '' : undefined}
      data-spread={view.spread ? '' : undefined}
      dir={rtl ? 'rtl' : 'ltr'}
      style={{ ...colors, ...(g && { '--sw': `${g.sheet.w}px`, '--sh': `${g.sheet.h}px`, '--pile-w': `${pile.width}px` }) }}
    >
      <InkFilter />
      <div ref={desk.stage} className={s.stage} onPointerDown={desk.onPointerDown}>
        <div className={s.blotter} aria-hidden="true">
          <i />
          <i />
          <i />
          <i />
          {/* blotting paper keeps a mirror image of what was signed on it */}
          <span className={s.ghost}>{head.initials}</span>
        </div>
        {settings?.deskTools !== false && <Tools />}

        {live && (
          <>
            <button
              type="button"
              data-pile=""
              data-empty={left ? undefined : ''}
              className={s.pile}
              style={pile}
              onClick={desk.onPile}
              aria-label={left ? `Deal the next memo. ${left} in the pile` : 'The pile is empty. Gather the memos'}
            >
              {!left && <span dir="ltr">That is all of it. Gather them up?</span>}
            </button>
            {count > BAND && left > 0 && (
              <div className={s.band} style={{ left: rtl ? pile.left + 6 : pile.left + pile.width - 32, top: pile.top, height: Math.min(pile.height, g.sheet.h * g.desk * thick) }} aria-hidden="true">
                <span>{left} memos</span>
              </div>
            )}
            {!view.dealt.length && <p className={s.chalk} dir="ltr">{phone ? 'Swipe the pile up' : 'Click the pile, or flick a sheet across'}</p>}
          </>
        )}

        <main className={s.papers}>
          {memos.map((m, i) => (
            <Memo
              key={m.id}
              refTo={(el) => {
                els.current[i] = el
              }}
              memo={m}
              index={i}
              head={head}
              pages={pages[i]}
              page={turned[i] || 0}
              live={live}
              buried={!view.dealt.includes(i) || (desk.paged && view.dealt[view.dealt.length - 1] !== i)}
              stamps={settings?.stamps !== false}
              short={isShort(m, type)}
              today={today}
              hint={i === 0 && count > 1 && live ? hint : ''}
              onTurn={() => setTurned((t) => ({ ...t, [i]: ((t[i] || 0) + 1) % pages[i].length }))}
            />
          ))}
        </main>

        {live && (
          <>
            {phone && (
              <button type="button" className={s.tray} onClick={desk.takeBack} disabled={!out} aria-label={out ? `Out-tray, ${out}. Take the last memo back` : 'Out-tray, empty'}>
                <span>Out{out > 0 && ` ${out}`}</span>
              </button>
            )}
            {count > 1 && (
              <div className={s.controls} role="group" aria-label="The pile">
                <button type="button" onClick={desk.dealAll}>
                  <span>Deal all</span>
                </button>
                <button type="button" onClick={desk.gather} aria-disabled={!view.dealt.length}>
                  <span>Gather</span>
                </button>
              </div>
            )}
          </>
        )}
        <p className={s.read} aria-live="polite">
          {view.said}
        </p>
      </div>
    </div>
  )
}
