// The whole leaflet as an ordinary page: a flat step drawing above every list.
// This is what is sent from the server, so it needs neither scripts nor 3D.
import { useEffect, useRef } from 'react'
import Drawing from './Drawing'
import { Bands, Part, Stud } from './Lines'
import { inkOn } from './colors'
import s from './brick.module.css'

// at most three steps on the way, then the finished model
const frames = (n) => (n < 2 ? [] : n < 5 ? Array.from({ length: Math.min(3, n) }, (_, i) => (n === 4 ? [0, 1, 3][i] : i)) : [0, Math.floor(n / 2), n - 1])

export default function Plain({ model, onBuild }) {
  const { colors, sections } = model
  const top = useRef(null)
  const again = useRef(false)
  useEffect(() => {
    // coming here from the building table, the reader starts at the top
    if (onBuild && !again.current) {
      again.current = true
      window.scrollTo(0, 0)
      top.current?.focus({ preventScroll: true })
    }
  }, [onBuild])
  return (
    <main className={s.plain}>
      <header className={s.plainHead}>
        <h1 ref={top} tabIndex={-1} dir="auto">
          <span>{model.name}</span>
        </h1>
        <div className={s.plainIntro}>
          {(model.label || model.place) && <p className={s.label}>{[model.label, model.place].filter(Boolean).join(' · ')}</p>}
          {model.line && (
            <p className={s.lead} dir="auto">
              {model.line}
            </p>
          )}
          {onBuild && (
            <button type="button" className={s.brick} onClick={onBuild}>
              Go to the building table
            </button>
          )}
        </div>
      </header>
      {sections.map((sec) => {
        const list = sec.newestOnTop ? [...sec.parts].reverse() : sec.parts
        return (
          <section key={sec.key} className={s.plainPart} aria-labelledby={`plain-${sec.key}`}>
            <div className={s.plainArt}>
              <h2 id={`plain-${sec.key}`} className={s.title}>
                {sec.title}
              </h2>
              <p className={s.blurb}>{sec.blurb}</p>
              <div className={s.frames}>
                {frames(sec.parts.length).map((k) => (
                  <div key={k} className={s.frame}>
                    <b aria-hidden="true">{k + 1}</b>
                    <Drawing parts={sec.parts} step={k} colors={colors} />
                  </div>
                ))}
                <div className={`${s.frame} ${s.done}`}>
                  <Drawing parts={sec.parts} all="lit" colors={colors} />
                </div>
              </div>
            </div>
            {sec.key === 'skills' ? (
              <Bands parts={sec.parts} colors={colors} />
            ) : (
              <ol className={s.lines} reversed={sec.newestOnTop || undefined}>
                {list.map((p) => (
                  <li key={p.number}>
                    <Stud n={p.number} bg={colors[p.color]} ink={inkOn(colors[p.color])} />
                    <div>
                      <Part part={p} />
                    </div>
                  </li>
                ))}
              </ol>
            )}
          </section>
        )
      })}
      <div className={s.plateStrip} aria-hidden="true" />
    </main>
  )
}
