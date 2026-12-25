import { useEffect, useMemo } from 'react'
import { build } from './model'
import { fontVars } from './fonts'
import { useWall } from './engine'
import Sheet from './Sheet'
import s from './poster.module.css'

const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i
const COLORS = { paper: '--paper', red: '--red', black: '--black', grey: '--grey', maroon: '--maroon' }

export default function ConstructivistPoster({ resume, settings }) {
  const { sheets, rtl } = useMemo(() => build(resume, settings), [resume, settings])
  const wall = useWall(sheets, rtl)
  const { live, still, at, line, go, now } = wall

  const colors = {}
  for (const [key, name] of Object.entries(COLORS)) {
    const value = settings?.colors?.[key]
    if (typeof value === 'string' && HEX.test(value)) colors[name] = value
  }
  const paper = colors['--paper'] || '#efe6d2'
  useEffect(() => {
    const before = document.body.style.background
    document.body.style.background = paper
    return () => {
      document.body.style.background = before
    }
  }, [paper])

  // tabbing into a sheet that is not up brings it up, with its proof uncovered
  const onFocus = (e) => {
    if (!live || !e.target.matches(':focus-visible')) return
    const sheet = e.target.closest('section')
    const i = sheets.findIndex((x) => x.id === sheet?.id)
    if (i < 0) return
    const proof = e.target.closest('[data-line]')
    const k = proof ? Number(proof.dataset.line) : i === now.current.at ? now.current.line : 0
    if (i !== now.current.at || k !== now.current.line || now.current.r < 1) go(i, k)
  }

  const parts = new Set()
  const crowded = sheets.length > 16
  return (
    <main
      ref={wall.root}
      className={`${s.root} ${fontVars}`}
      style={colors}
      dir={rtl ? 'rtl' : undefined}
      data-live={live || undefined}
      data-still={still || undefined}
      onFocus={onFocus}
    >
      <i ref={wall.probe} className={s.probe} />
      <div ref={wall.track} className={s.track}>
        <div ref={wall.stage} className={s.stage}>
          {sheets.map((sheet, i) => (
            <Sheet key={sheet.id} sheet={sheet} i={i} el={(n) => { wall.els.current[i] = n }} line={live ? (i === at ? line : 0) : -1} live={live} go={go} />
          ))}
          <i ref={wall.wedge} className={s.wipe} />
          <i className={s.grain} />
          {live && sheets.length > 1 && (
            <nav className={s.rail} aria-label="Sheets" data-crowded={crowded || undefined}>
              <ul>
                {sheets.map((sheet, i) => {
                  const more = parts.has(sheet.key)
                  parts.add(sheet.key)
                  const label = sheet.parts > 1 ? `${sheet.name}, sheet ${sheet.part} of ${sheet.parts}` : sheet.name
                  return (
                    <li key={sheet.id} data-more={more || undefined}>
                      <button type="button" onClick={() => go(i)} aria-label={label} aria-current={i === at ? 'true' : undefined} data-in={sheets[at]?.key === sheet.key || undefined}>
                        <i />
                        <span aria-hidden="true">{label}</span>
                      </button>
                    </li>
                  )
                })}
              </ul>
            </nav>
          )}
        </div>
      </div>
    </main>
  )
}
