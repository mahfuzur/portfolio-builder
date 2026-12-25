import { useEffect, useMemo, useRef, useState } from 'react'
import Receipt from './Receipt'
import { fontVars } from './fonts'
import { usePrinter } from './printer'
import { monthNow, ring } from './till'
import { put, words } from './words'
import s from './receipt.module.css'

const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i
const COLORS = ['counter', 'paper', 'ink', 'faded', 'stripe', 'housing']

export default function TillReceipt({ resume, settings }) {
  const w = useMemo(() => words(settings?.words), [settings])
  const [live, setLive] = useState(false)
  const r = useMemo(() => ring(resume, settings, w, monthNow()), [resume, settings, w, live])
  // `run` counts the receipts printed so far; each is a new sheet of paper
  const [{ kind, run }, setJob] = useState({ kind: settings?.receipt === 'summary' ? 'summary' : 'itemised', run: 0 })

  const root = useRef(null)
  const track = useRef(null)
  const press = useRef(null)
  const paper = useRef(null)
  const stripe = useRef(null)
  const slot = useRef(null)
  const head = useRef(null)
  const blade = useRef(null)
  const cut = usePrinter({ root, track, press, paper, stripe, slot, head, blade, run })

  useEffect(() => setLive(true), [])

  const reprint = async () => {
    if (!(await cut()) || !root.current) return
    window.scrollTo({ top: 0, behavior: 'instant' })
    setJob((j) => ({ kind: j.kind === 'summary' ? 'itemised' : 'summary', run: j.run + 1 }))
  }

  const style = {}
  for (const k of COLORS) if (HEX.test(settings?.colors?.[k] || '')) style[`--${k}`] = settings.colors[k]

  // the page behind the design takes the counter's colour, for when it is pulled past its end
  useEffect(() => {
    const before = document.body.style.background
    document.body.style.background = getComputedStyle(root.current).getPropertyValue('--counter')
    return () => {
      document.body.style.background = before
    }
  }, [settings])

  const kinds = [
    ['itemised', w.itemised],
    ['summary', w.summary],
  ]

  return (
    <div ref={root} className={`${s.counter} ${fontVars}`} style={style} data-kind={kind}>
      <div className={s.lid} aria-hidden="true" />

      <div ref={track} className={s.track}>
        <div className={s.stage}>
          <main key={run} ref={press} className={s.press}>
            <div ref={paper} className={s.feed}>
              <div className={s.paper}>
                <div className={s.shade} aria-hidden="true" />
                <div className={s.sheet} aria-hidden="true" />
                <article className={s.print} dir={r.rtl ? 'rtl' : 'ltr'}>
                  <Receipt r={r} w={w} kind={kind} live={live} />
                </article>
                <div className={s.wear} aria-hidden="true" />
                <div ref={stripe} className={s.stripe} aria-hidden="true" />
              </div>
            </div>
          </main>
        </div>
      </div>

      <div className={s.housing}>
        <div ref={slot} className={s.slot} aria-hidden="true">
          <i ref={head} className={s.bar} />
          <i key={run} className={s.warm} />
        </div>
        <div ref={blade} className={s.blade} aria-hidden="true" />
        <div className={s.face}>
          <div className={s.lamps} aria-hidden="true">
            {kinds.map(([k, name]) => (
              <span key={k} className={s.lamp} data-on={k === kind || undefined}>
                {name}
              </span>
            ))}
          </div>
          <p className={s.hint} aria-hidden="true">
            {w.scroll}
          </p>
          <button type="button" className={s.key} aria-pressed={kind === 'summary'} onClick={reprint}>
            <span>
              {w.reprint}
              <span className={s.sr}> {w.asSummary}</span>
            </span>
          </button>
        </div>
      </div>
      <p className={s.sr} role="status">
        {run > 0 && put(w.printed, kinds.find(([k]) => k === kind)[1])}
      </p>
      {/* with scripts off the full receipt is simply there, and there is nothing to press */}
      <noscript>
        <style>{`.${s.key},.${s.lamps}{display:none!important}`}</style>
      </noscript>
    </div>
  )
}
