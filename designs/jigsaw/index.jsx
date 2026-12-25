import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { fonts } from './fonts'
import { model } from './model'
import { chunks, clusters, fitName, makePlan, SIZES } from './plan'
import { Words } from './Print'
import Plain from './Plain'
import Table from './Table'
import s from './jigsaw.module.css'

// a low, wide window has no room for a lid along its lower edge
const modeOf = (w, h) => (w < 640 ? 'phone' : w < 1100 && h > 560 ? 'tablet' : 'desktop')

// Renders every text at the width it will be printed at, reads the heights, then cuts.
function Measure({ m, mode, onPlan }) {
  const box = useRef(null)
  const [fit, setFit] = useState(null)
  const list = useMemo(() => (fit ? clusters(m, mode, fit.big) : []), [m, mode, fit])
  const names = chunks(m.name, mode === 'phone')

  useEffect(() => {
    let on = true
    const read = () => {
      if (!on || !box.current) return
      const wide = [...box.current.querySelectorAll('[data-word]')].map((el) => el.getBoundingClientRect().width)
      setFit({ ...fitName(wide, SIZES[mode], mode === 'phone'), phone: mode === 'phone' })
    }
    // a font that never arrives must not keep the table empty
    const wait = new Promise((r) => setTimeout(r, 2500))
    Promise.race([document.fonts?.ready, wait]).then(read, read)
    return () => {
      on = false
    }
  }, [mode])

  useLayoutEffect(() => {
    if (!fit) return
    const tall = {}
    box.current.querySelectorAll('[data-block]').forEach((el) => (tall[el.dataset.block] = Math.ceil(el.getBoundingClientRect().height)))
    const skills = [...box.current.querySelectorAll('[data-skill]')].map((el) => Math.max(...[...el.children].map((k) => k.getBoundingClientRect().width)))
    onPlan({ plan: makePlan(m, mode, fit.big, list, tall, skills), px: fit })
  }, [fit, list, m, mode, onPlan])

  return (
    <div ref={box} className={s.measure} aria-hidden="true">
      <div>
        {names.map((w, i) => (
          <span key={i} data-word="" className={s.letters}>
            {w}
          </span>
        ))}
        {m.skills.map((k, i) => (
          <span key={i} data-skill="" className={s.skill}>
            <span>{k.name}</span>
            <small>{k.group}</small>
          </span>
        ))}
        {list.flatMap((c) =>
          c.rows.flatMap((r) =>
            r.blocks.map((b) => (
              <div key={b.id} data-block={b.id} style={{ width: b.w, display: 'flow-root' }}>
                <Words block={b} px={fit} stack={r.stack} />
              </div>
            )),
          ),
        )}
      </div>
    </div>
  )
}

export default function Jigsaw({ resume, settings }) {
  const m = useMemo(() => model(resume, settings), [resume, settings])
  const [mode, setMode] = useState(null)
  const [cutting, setCutting] = useState(null)
  const kept = useRef([])

  useEffect(() => {
    const see = () => setMode(modeOf(window.innerWidth, window.innerHeight))
    see()
    window.addEventListener('resize', see)
    return () => window.removeEventListener('resize', see)
  }, [])

  useEffect(() => {
    const before = document.body.style.background
    document.body.style.background = m.colors.oak
    return () => {
      document.body.style.background = before
    }
  }, [m.colors.oak])

  const onKeep = useCallback((ids) => (kept.current = ids), [])
  const ready = cutting && cutting.plan.mode === mode && cutting.m === m
  const onPlan = useCallback((x) => setCutting({ ...x, m, key: `${x.plan.mode}-${Date.now()}` }), [m])

  return (
    <div className={`${s.root} ${fonts}`} style={Object.fromEntries(Object.entries(m.colors).map(([k, v]) => [`--${k}`, v]))}>
      <noscript>
        <style>{'[data-jigsaw-plain]{animation:none!important;opacity:1!important}'}</style>
      </noscript>
      {!cutting && (
        <div className={s.plain} data-jigsaw-plain="">
          <Plain m={m} />
        </div>
      )}
      {mode && !ready && <Measure key={mode} m={m} mode={mode} onPlan={onPlan} />}
      {cutting && <Table key={cutting.key} m={cutting.m} plan={cutting.plan} px={cutting.px} kept={kept.current} onKeep={onKeep} />}
    </div>
  )
}
